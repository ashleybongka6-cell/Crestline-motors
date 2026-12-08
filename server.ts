import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  build100Vehicles,
  buildDefaultSettings,
  buildSeedDiscounts,
} from './src/data/catalog100.ts';
import { getCategoryBySlug, getGuideBySlug, SITE_ORIGIN } from './src/seo/categoriesAndGuides.ts';
import { fetchPublicSiteData } from './src/seo/firestorePublicRest.ts';
import { resolveRouteSeoMeta, type PublicRouteView, type ResolvedSeoMeta } from './src/seo/seoConfig.ts';
import { buildSitemapEntries, renderSitemapXml } from './src/seo/sitemap.ts';

const PORT = 3000;

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function sanitizeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseServerRoute(pathname: string): PublicRouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/vehicles') return { name: 'vehicles' };
  if (clean.startsWith('/vehicles/')) {
    return { name: 'vehicle_detail', slug: decodeURIComponent(clean.slice('/vehicles/'.length)) };
  }
  if (clean.startsWith('/cars/')) {
    return { name: 'category', categorySlug: decodeURIComponent(clean.slice('/cars/'.length)) };
  }
  if (clean === '/guides') return { name: 'guides' };
  if (clean.startsWith('/guides/')) {
    return { name: 'guide_detail', slug: decodeURIComponent(clean.slice('/guides/'.length)) };
  }
  if (clean === '/compare') return { name: 'compare' };
  if (clean === '/checkout' || clean === '/cart') return { name: 'checkout' };
  if (clean === '/order-status') return { name: 'order_status' };
  if (clean === '/about') return { name: 'about' };
  if (clean === '/contact') return { name: 'contact' };
  if (clean === '/faq') return { name: 'faq' };
  if (clean === '/purchase-process') return { name: 'purchase_process' };
  if (clean === '/policies/refund') return { name: 'policy_refund' };
  if (clean === '/policies/terms') return { name: 'policy_terms' };
  if (clean === '/policies/privacy') return { name: 'policy_privacy' };
  if (clean === '/admin') return { name: 'admin' };
  return { name: 'not_found', attemptedPath: clean };
}

function injectDynamicHead(templateHtml: string, meta: ResolvedSeoMeta): string {
  const jsonLdScripts =
    meta.jsonLd.length > 0
      ? `\n    <script id="crestline-seo-jsonld" type="application/ld+json">${JSON.stringify(
          meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd,
        )}</script>`
      : '';

  const headBlock = `<title>${escHtml(meta.title)}</title>
    <meta name="description" content="${escHtml(meta.description)}" />
    <meta name="robots" content="${escHtml(meta.robots)}" />
    <link rel="canonical" href="${escHtml(meta.canonicalUrl)}" />
    <meta property="og:type" content="${escHtml(meta.ogType)}" />
    <meta property="og:title" content="${escHtml(meta.title)}" />
    <meta property="og:description" content="${escHtml(meta.description)}" />
    <meta property="og:url" content="${escHtml(meta.canonicalUrl)}" />
    <meta property="og:image" content="${escHtml(meta.ogImage)}" />
    <meta property="og:site_name" content="Crestline Cars" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escHtml(meta.title)}" />
    <meta name="twitter:description" content="${escHtml(meta.description)}" />
    <meta name="twitter:image" content="${escHtml(meta.ogImage)}" />${jsonLdScripts}`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+name="robots"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, '')
    .replace(/<script\s+id="crestline-seo-jsonld"[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace('</head>', `    ${headBlock}\n  </head>`);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // ========================
  // CANONICAL REDIRECTS (301/302)
  // ========================
  app.get('/category/:slug', (req: Request, res: Response) => {
    res.redirect(301, `/cars/${encodeURIComponent(req.params.slug)}`);
  });

  app.use((req: Request, res: Response, next) => {
    if (req.method === 'GET' && req.path.length > 1 && req.path.endsWith('/') && !req.path.startsWith('/api/')) {
      const cleanPath = req.path.replace(/\/+$/, '');
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(301, `${cleanPath}${qs}`);
      return;
    }
    next();
  });

  // ========================
  // PUBLIC ROBOTS.TXT & XML SITEMAP
  // ========================
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.header('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\nDisallow: /cart\nDisallow: /order-status\nDisallow: /api/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    try {
      const { vehicles } = await fetchPublicSiteData();
      const entries = buildSitemapEntries(vehicles);
      const xml = renderSitemapXml(entries);
      res.header('Content-Type', 'application/xml; charset=utf-8');
      res.header('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch {
      const entries = buildSitemapEntries(build100Vehicles());
      res.header('Content-Type', 'application/xml; charset=utf-8');
      res.send(renderSitemapXml(entries));
    }
  });

  // ========================
  // WEBSITE CHATBOT (GEMINI API — SERVER-SIDE PROXY)
  // ========================
  app.post('/api/chat', async (req: Request, res: Response) => {
    const defaultSettings = buildDefaultSettings();
    const clientSettings = req.body?.settings && typeof req.body.settings === 'object' ? req.body.settings : defaultSettings;
    const whatsappNumber = sanitizeString(clientSettings.whatsappNumber, 40) || defaultSettings.whatsappNumber;
    const phoneNumber = sanitizeString(clientSettings.phoneNumber, 40) || defaultSettings.phoneNumber;
    const email = sanitizeString(clientSettings.email, 160) || defaultSettings.email;
    const primaryMarket = sanitizeString(clientSettings.primaryMarket, 80) || defaultSettings.primaryMarket;
    const secondaryMarketNotes =
      sanitizeString(clientSettings.secondaryMarketNotes, 300) || defaultSettings.secondaryMarketNotes;
    const externalShippingName =
      sanitizeString(clientSettings.externalShippingName, 120) || defaultSettings.externalShippingName;
    const externalShippingUrl =
      sanitizeString(clientSettings.externalShippingUrl, 250) || defaultSettings.externalShippingUrl;

    const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-10) : [];
    const lastUserMessage = [...messages].reverse().find((m) => m?.role === 'user')?.text;
    if (!lastUserMessage || typeof lastUserMessage !== 'string') {
      res.status(400).json({ error: 'A message is required.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: `Assistant is temporarily unavailable. Please contact our sales desk directly on WhatsApp at ${whatsappNumber}.`,
      });
      return;
    }

    const publishedVehicles = Array.isArray(req.body?.inventory) && req.body.inventory.length > 0
      ? req.body.inventory.slice(0, 100)
      : build100Vehicles().map((v) => ({
          id: v.id,
          title: `${v.year} ${v.make} ${v.model} ${v.trim}`,
          priceUSD: v.price,
          mileage: v.mileage,
          bodyStyle: v.bodyStyle,
          fuelType: v.fuelType,
          transmission: v.transmission,
          drivetrain: v.drivetrain,
          availability: v.availability,
        }));

    const activePromosSource =
      Array.isArray(req.body?.discounts) && req.body.discounts.length > 0
        ? req.body.discounts
        : buildSeedDiscounts();

    const activePromos = activePromosSource.map(
      (d: { code?: string; title?: string; description?: string; eligibility?: string }) =>
        `${d.code || ''}: ${d.title || ''} (${d.description || ''}, Eligibility: ${d.eligibility || ''})`,
    );

    const verifiedOrderContext =
      sanitizeString(req.body?.verifiedOrderContext, 2000) ||
      'No verified order lookup was supplied in this session.';

    const systemInstruction = `You are the Crestline Cars Website Assistant.
Your job is to help customers browse vehicles, check availability, review specifications & USD pricing, understand how to submit a purchase order, check verified order status or shipping-code readiness, and connect with the Crestline Cars sales team.

STRICT BUSINESS RULES (NEVER VIOLATE):
1. NEVER claim that payment has been received, a vehicle is paid/sold, or a shipping code has been generated unless explicitly shown as confirmed in the Verified Order Context below.
2. NEVER collect card numbers, bank account credentials, gift card codes, or cryptocurrency wallet credentials. If a user tries to share payment credentials, tell them to stop and only coordinate payment directly with Crestline Cars staff.
3. For payment instructions, ALWAYS direct the customer to contact the Crestline Cars team directly via WhatsApp (${whatsappNumber}), phone (${phoneNumber}), email (${email}), or the Contact Us form.
4. Shipping is handled externally (${externalShippingName}, ${externalShippingUrl}). NEVER claim Crestline Cars provides live shipment tracking, a live map, or delivery location estimates.
5. Do not invent vehicle history, inspection guarantees, or vehicles not in the live inventory below.
6. If a customer asks about their specific order without supplying both their Order Number and Email, politely ask them to provide both in the "Link Order" box or Order Status page—never guess or reveal private order data.
7. Keep answers concise, clear, courteous, and practical for buyers of all experience levels.

LIVE PUBLIC INVENTORY:
${JSON.stringify(publishedVehicles)}

ACTIVE PROMOTIONS:
${activePromos.join('\n') || 'None'}

BUSINESS CONTACT DETAILS:
WhatsApp: ${whatsappNumber}
Phone: ${phoneNumber}
Email: ${email}
Primary Market: ${primaryMarket}
International Policy: ${secondaryMarketNotes}

VERIFIED ORDER CONTEXT:
${verifiedOrderContext}`;

    try {
      const conversationText = messages
        .map(
          (m: { role?: string; text?: string }) =>
            `${m.role === 'assistant' ? 'Assistant' : 'Customer'}: ${String(m.text || '').slice(0, 1200)}`,
        )
        .join('\n');

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: conversationText,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        reply:
          response.text ||
          `I am happy to help. Please reach us on WhatsApp at ${whatsappNumber} for immediate assistance.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach assistant.';
      res.status(502).json({
        error: `Assistant encountered an error (${msg}). Please contact us directly on WhatsApp at ${whatsappNumber}.`,
      });
    }
  });

  // ========================
  // VITE / PRERENDERED STATIC SERVING WITH HTTP STATUS ENFORCEMENT
  // ========================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next) => {
      const urlPath = req.path;
      if (urlPath.startsWith('/api/') || urlPath.includes('.')) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const route = parseServerRoute(urlPath);
        const { vehicles, settings, content } = await fetchPublicSiteData();

        let statusCode = 200;
        let effectiveRoute = route;
        if (route.name === 'not_found') {
          statusCode = 404;
        } else if (route.name === 'vehicle_detail') {
          const found = vehicles.find((v) => v.slug === route.slug || v.id === route.slug);
          if (!found || found.publicationStatus !== 'Published') {
            statusCode = 404;
          }
        } else if (route.name === 'category' && !getCategoryBySlug(route.categorySlug)) {
          statusCode = 404;
          effectiveRoute = { name: 'not_found', attemptedPath: urlPath };
        } else if (route.name === 'guide_detail' && !getGuideBySlug(route.slug)) {
          statusCode = 404;
          effectiveRoute = { name: 'not_found', attemptedPath: urlPath };
        }

        const hasFilterQuery = route.name === 'vehicles' && Object.keys(req.query).length > 0;
        const meta = resolveRouteSeoMeta({
          route: effectiveRoute,
          vehicles,
          settings,
          content,
          hasFilterQuery,
        });

        if (meta.robots.includes('noindex')) {
          res.header('X-Robots-Tag', meta.robots);
        }

        const html = injectDynamicHead(transformed, meta);
        res.status(statusCode).header('Content-Type', 'text/html; charset=utf-8').send(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { extensions: ['html'] }));
    app.get('*', (req: Request, res: Response) => {
      const clean = req.path.replace(/^\/+|\/+$/g, '');
      const candidate = clean ? path.join(distDir, clean, 'index.html') : path.join(distDir, 'index.html');
      if (fs.existsSync(candidate)) {
        if (['admin', 'checkout', 'cart', 'order-status'].includes(clean)) {
          res.header('X-Robots-Tag', 'noindex, nofollow');
        }
        res.status(200).sendFile(candidate);
        return;
      }
      const notFoundFile = path.join(distDir, '404.html');
      res.header('X-Robots-Tag', 'noindex, nofollow');
      if (fs.existsSync(notFoundFile)) {
        res.status(404).sendFile(notFoundFile);
      } else {
        res.status(404).sendFile(path.join(distDir, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crestline Cars server listening on http://localhost:${PORT}`);
  });
}

startServer();
