import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  build100Vehicles,
  buildDefaultSettings,
  buildSeedDiscounts,
} from './src/data/catalog100.ts';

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

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // ========================
  // PUBLIC SEO & SITEMAP
  // ========================
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL?.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;
    const staticPaths = [
      '/',
      '/vehicles',
      '/compare',
      '/purchase-process',
      '/order-status',
      '/about',
      '/contact',
      '/faq',
      '/policies/refund',
      '/policies/terms',
      '/policies/privacy',
    ];
    const publishedVehicles = build100Vehicles();
    const urls = [
      ...staticPaths.map((p) => `<url><loc>${baseUrl}${p}</loc></url>`),
      ...publishedVehicles.map(
        (v) =>
          `<url><loc>${baseUrl}/vehicles/${encodeURIComponent(v.slug)}</loc><lastmod>${v.updatedAt.slice(0, 10)}</lastmod></url>`,
      ),
    ];
    res.header('Content-Type', 'application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
    );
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
  // VITE / STATIC SERVING
  // ========================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crestline Cars server listening on http://localhost:${PORT}`);
  });
}

startServer();
