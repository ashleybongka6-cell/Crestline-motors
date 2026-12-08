import fs from 'fs';
import path from 'path';
import { BUYER_GUIDES, SEO_CATEGORIES, SITE_ORIGIN } from '../src/seo/categoriesAndGuides.ts';
import { fetchPublicSiteData } from '../src/seo/firestorePublicRest.ts';
import { resolveRouteSeoMeta, type PublicRouteView, type ResolvedSeoMeta } from '../src/seo/seoConfig.ts';
import { buildSitemapEntries, renderSitemapXml } from '../src/seo/sitemap.ts';
import type { Vehicle, WebsiteContent, WebsiteSettings } from '../src/types.ts';

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function injectHeadAndBody(
  baseHtml: string,
  meta: ResolvedSeoMeta,
  bodyHtml: string,
): string {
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

  // Strip default placeholder meta/title block in dist/index.html and insert route-specific tags
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+name="robots"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, '')
    .replace(/<script\s+id="crestline-seo-jsonld"[^>]*>[\s\S]*?<\/script>/gi, '');

  html = html.replace('</head>', `    ${headBlock}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
  return html;
}

function renderShell(innerHtml: string, settings: WebsiteSettings): string {
  return `
<div class="min-h-screen flex flex-col bg-white text-[#101214]">
  <header class="border-b border-[#E6E6E2] bg-white">
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
      <a href="/" class="text-xl font-bold text-[#101214]">Crestline <span class="text-[#047857]">Cars</span></a>
      <nav aria-label="Main navigation" class="flex items-center gap-6 text-sm font-medium text-[#4B5563]">
        <a href="/vehicles">Inventory</a>
        <a href="/compare">Compare</a>
        <a href="/purchase-process">How It Works</a>
        <a href="/guides">Buying Guides</a>
        <a href="/about">About Us</a>
        <a href="/contact">Contact</a>
      </nav>
    </div>
  </header>
  <main id="main-content" class="flex-1">${innerHtml}</main>
  <footer class="bg-[#111315] text-white/80 py-10 px-4">
    <div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6 text-xs">
      <div><strong>${escHtml(settings.businessName)}</strong><p>${escHtml(settings.tagline)}</p><p>${escHtml(settings.address)}</p></div>
      <div><strong>Inventory</strong><br/><a href="/vehicles">All Vehicles</a> · <a href="/cars/suvs-for-sale">SUVs</a> · <a href="/cars/sedans-for-sale">Sedans</a> · <a href="/cars/pickup-trucks-for-sale">Pickup Trucks</a></div>
      <div><strong>Resources</strong><br/><a href="/guides">Buying Guides</a> · <a href="/faq">FAQ</a> · <a href="/purchase-process">Purchase Process</a> · <a href="/policies/refund">Refund Policy</a></div>
      <div><strong>Direct Contact</strong><p>WhatsApp: ${escHtml(settings.whatsappNumber)} · Email: ${escHtml(settings.email)}</p></div>
    </div>
  </footer>
</div>`;
}

function renderVehicleCardsHtml(vehicles: Vehicle[]): string {
  return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">${vehicles
    .map((v) => {
      const img = v.images.find((i) => i.isPrimary)?.url || v.images[0]?.url || '';
      const title = `${v.year} ${v.make} ${v.model} ${v.trim}`.trim();
      return `<article class="border border-[#E6E6E2] rounded-xl p-3">
        <a href="/vehicles/${encodeURIComponent(v.slug)}">
          ${img ? `<img src="${escHtml(img)}" alt="${escHtml(title)} — ${escHtml(v.condition)} ${escHtml(v.bodyStyle)} for sale at Crestline Cars" width="640" height="400" loading="lazy" />` : ''}
          <h3>${escHtml(title)}</h3>
        </a>
        <p>$${v.price.toLocaleString()} · ${v.mileage.toLocaleString()} mi · ${escHtml(v.condition)} · ${escHtml(v.transmission)} · ${escHtml(v.drivetrain)}</p>
        <p>${escHtml(v.location || 'Portland, OR')}</p>
      </article>`;
    })
    .join('\n')}</div>`;
}

function buildRouteBodyHtml(
  route: PublicRouteView,
  vehicles: Vehicle[],
  settings: WebsiteSettings,
  content: WebsiteContent,
): string {
  const publishedAvailable = vehicles.filter(
    (v) => v.publicationStatus === 'Published' && v.availability === 'Available',
  );

  if (route.name === 'home') {
    const categoryLinks = SEO_CATEGORIES.map(
      (c) => `<li><a href="/cars/${escHtml(c.slug)}">${escHtml(c.name)}</a></li>`,
    ).join('');
    const faqsHtml = (content.faqs || [])
      .map((f) => `<div><h3>${escHtml(f.question)}</h3><p>${escHtml(f.answer)}</p></div>`)
      .join('');
    return renderShell(
      `<section class="max-w-[1440px] mx-auto px-4 py-8 space-y-6">
        <h1>Find Affordable New and Used Cars for Sale</h1>
        <p>${escHtml(content.heroSubheadline)}</p>
        <h2>Explore Our Available Cars</h2>
        ${renderVehicleCardsHtml(publishedAvailable.slice(0, 24))}
        <h2>Browse Vehicles by Category</h2>
        <ul>${categoryLinks}</ul>
        <h2>Why Choose Crestline Cars?</h2>
        <p>${escHtml(content.aboutBody)}</p>
        <h2>Frequently Asked Questions</h2>
        ${faqsHtml}
      </section>`,
      settings,
    );
  }

  if (route.name === 'vehicles') {
    return renderShell(
      `<section class="max-w-[1440px] mx-auto px-4 py-8 space-y-6">
        <h1>Available New & Used Vehicle Inventory ($2,000–$8,500)</h1>
        <p>Showing ${publishedAvailable.length} curated vehicles priced transparently in USD.</p>
        ${renderVehicleCardsHtml(publishedAvailable.slice(0, 36))}
      </section>`,
      settings,
    );
  }

  if (route.name === 'category') {
    const cat = SEO_CATEGORIES.find((c) => c.slug === route.categorySlug);
    if (!cat) {
      return renderShell(`<h1>Category Not Found</h1><a href="/vehicles">Browse All Vehicles</a>`, settings);
    }
    const list = publishedAvailable.filter((v) => cat.matches(v));
    return renderShell(
      `<section class="max-w-[1440px] mx-auto px-4 py-8 space-y-6">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/vehicles">Inventory</a> &gt; <span>${escHtml(cat.name)}</span></nav>
        <h1>${escHtml(cat.h1)}</h1>
        <p>${escHtml(cat.intro)}</p>
        <ul>${cat.highlights.map((h) => `<li>${escHtml(h)}</li>`).join('')}</ul>
        ${renderVehicleCardsHtml(list)}
      </section>`,
      settings,
    );
  }

  if (route.name === 'vehicle_detail') {
    const v = vehicles.find((item) => item.slug === route.slug || item.id === route.slug);
    if (!v || v.publicationStatus !== 'Published') {
      return renderShell(
        `<section class="max-w-3xl mx-auto px-4 py-12"><h1>Vehicle Listing Unavailable</h1><p>This listing has been removed or is no longer published.</p><a href="/vehicles">Browse Available Vehicles</a></section>`,
        settings,
      );
    }
    const fullTitle = `${v.year} ${v.make} ${v.model} ${v.trim}`.trim();
    const img = v.images.find((i) => i.isPrimary)?.url || v.images[0]?.url || '';
    const related = publishedAvailable
      .filter((other) => other.id !== v.id && (other.bodyStyle === v.bodyStyle || other.make === v.make))
      .slice(0, 4);

    return renderShell(
      `<article class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/vehicles">Inventory</a> &gt; <span>${escHtml(fullTitle)}</span></nav>
        <h1>${escHtml(v.year + ' ' + v.make + ' ' + v.model)}</h1>
        <p>${escHtml(v.trim)} · ${v.mileage.toLocaleString()} miles · ${escHtml(v.condition)} · Status: ${escHtml(v.availability)}</p>
        <p>Price: $${v.price.toLocaleString()} USD</p>
        ${img ? `<img src="${escHtml(img)}" alt="${escHtml(fullTitle)} for sale at Crestline Cars" width="960" height="720" />` : ''}
        <h2>Vehicle Overview</h2>
        <p>${escHtml(v.description)}</p>
        <h2>Technical Specifications</h2>
        <dl>
          <dt>Make</dt><dd>${escHtml(v.make)}</dd>
          <dt>Model</dt><dd>${escHtml(v.model)}</dd>
          <dt>Year</dt><dd>${v.year}</dd>
          <dt>Mileage</dt><dd>${v.mileage.toLocaleString()} miles</dd>
          <dt>Condition</dt><dd>${escHtml(v.condition)}</dd>
          <dt>Body Style</dt><dd>${escHtml(v.bodyStyle)}</dd>
          <dt>Fuel / Engine</dt><dd>${escHtml(v.fuelType)}</dd>
          <dt>Transmission</dt><dd>${escHtml(v.transmission)}</dd>
          <dt>Drivetrain</dt><dd>${escHtml(v.drivetrain)}</dd>
          <dt>Exterior Color</dt><dd>${escHtml(v.exteriorColor)}</dd>
          <dt>Interior Color</dt><dd>${escHtml(v.interiorColor)}</dd>
          <dt>VIN / Reference</dt><dd>${escHtml(v.vin)}</dd>
        </dl>
        ${related.length > 0 ? `<section><h2>Similar Vehicles Available</h2>${renderVehicleCardsHtml(related)}</section>` : ''}
      </article>`,
      settings,
    );
  }

  if (route.name === 'guides') {
    return renderShell(
      `<section class="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <h1>Used Car Buying Guides & Resources</h1>
        <ul>${BUYER_GUIDES.map((g) => `<li><a href="/guides/${escHtml(g.slug)}"><h2>${escHtml(g.title)}</h2></a><p>${escHtml(g.summary)}</p></li>`).join('')}</ul>
      </section>`,
      settings,
    );
  }

  if (route.name === 'guide_detail') {
    const guide = BUYER_GUIDES.find((g) => g.slug === route.slug);
    if (!guide) {
      return renderShell(`<h1>Guide Not Found</h1><a href="/guides">All Buying Guides</a>`, settings);
    }
    return renderShell(
      `<article class="max-w-4xl mx-auto px-4 py-12 space-y-6">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/guides">Buying Guides</a> &gt; <span>${escHtml(guide.title)}</span></nav>
        <h1>${escHtml(guide.title)}</h1>
        <p>${escHtml(guide.summary)}</p>
        ${guide.sections
          .map(
            (s) =>
              `<section><h2>${escHtml(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${escHtml(p)}</p>`).join('')}${
                s.bullets ? `<ul>${s.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''
              }</section>`,
          )
          .join('')}
        <section><h2>Helpful Links</h2><ul>${guide.relatedLinks
          .map((l) => `<li><a href="${escHtml(l.href)}">${escHtml(l.label)}</a></li>`)
          .join('')}</ul></section>
      </article>`,
      settings,
    );
  }

  if (route.name === 'about') {
    return renderShell(
      `<section class="max-w-4xl mx-auto px-4 py-12"><h1>${escHtml(content.aboutHeadline)}</h1><p>${escHtml(content.aboutBody)}</p><a href="/vehicles">Explore Vehicle Inventory</a></section>`,
      settings,
    );
  }

  if (route.name === 'contact') {
    return renderShell(
      `<section class="max-w-4xl mx-auto px-4 py-12"><h1>Contact Crestline Cars</h1><p>WhatsApp: ${escHtml(settings.whatsappNumber)} | Phone: ${escHtml(settings.phoneNumber)} | Email: ${escHtml(settings.email)}</p><p>${escHtml(settings.address)}</p></section>`,
      settings,
    );
  }

  if (route.name === 'faq') {
    return renderShell(
      `<section class="max-w-4xl mx-auto px-4 py-12"><h1>Frequently Asked Questions</h1>${(content.faqs || [])
        .map((f) => `<div><h2>${escHtml(f.question)}</h2><p>${escHtml(f.answer)}</p></div>`)
        .join('')}</section>`,
      settings,
    );
  }

  if (route.name === 'purchase_process') {
    return renderShell(
      `<section class="max-w-4xl mx-auto px-4 py-12"><h1>How Purchasing Works at Crestline Cars</h1><p>${escHtml(content.purchaseProcessIntro)}</p><a href="/vehicles">Browse Available Vehicles</a></section>`,
      settings,
    );
  }

  if (route.name === 'compare') {
    return renderShell(
      `<section class="max-w-4xl mx-auto px-4 py-12"><h1>Compare Vehicles Side by Side</h1><p>Compare up to three Crestline Cars listings across USD price, mileage, drivetrain, transmission, and condition.</p><a href="/vehicles">Browse Inventory</a></section>`,
      settings,
    );
  }

  if (route.name === 'policy_refund' || route.name === 'policy_terms' || route.name === 'policy_privacy') {
    const title =
      route.name === 'policy_refund'
        ? 'Refund & Cancellation Policy'
        : route.name === 'policy_terms'
        ? 'Terms & Conditions'
        : 'Privacy Policy';
    return renderShell(`<section class="max-w-4xl mx-auto px-4 py-12"><h1>${title}</h1></section>`, settings);
  }

  if (route.name === 'not_found') {
    return renderShell(
      `<section class="max-w-3xl mx-auto px-4 py-16 text-center"><h1>Page Not Found</h1><p>The page you requested does not exist on Crestline Cars.</p><a href="/vehicles">Browse Available Vehicles</a></section>`,
      settings,
    );
  }

  return '';
}

function writeRouteHtml(distDir: string, urlPath: string, html: string): void {
  if (urlPath === '/') {
    fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
    return;
  }
  const cleanRel = urlPath.replace(/^\/+|\/+$/g, '');
  const targetDir = path.join(distDir, cleanRel);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

async function main() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const templatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found. Run vite build before prerendering.');
  }
  const baseHtml = fs.readFileSync(templatePath, 'utf8');

  const { vehicles, settings, content, source } = await fetchPublicSiteData();
  const publishedVehicles = vehicles.filter((v) => v.publicationStatus === 'Published');

  const routesToPrerender: Array<{ path: string; route: PublicRouteView }> = [
    { path: '/', route: { name: 'home' } },
    { path: '/vehicles', route: { name: 'vehicles' } },
    { path: '/compare', route: { name: 'compare' } },
    { path: '/about', route: { name: 'about' } },
    { path: '/contact', route: { name: 'contact' } },
    { path: '/faq', route: { name: 'faq' } },
    { path: '/purchase-process', route: { name: 'purchase_process' } },
    { path: '/guides', route: { name: 'guides' } },
    { path: '/policies/refund', route: { name: 'policy_refund' } },
    { path: '/policies/terms', route: { name: 'policy_terms' } },
    { path: '/policies/privacy', route: { name: 'policy_privacy' } },
    { path: '/admin', route: { name: 'admin' } },
    { path: '/checkout', route: { name: 'checkout' } },
    { path: '/order-status', route: { name: 'order_status' } },
  ];

  for (const cat of SEO_CATEGORIES) {
    routesToPrerender.push({
      path: `/cars/${cat.slug}`,
      route: { name: 'category', categorySlug: cat.slug },
    });
  }

  for (const guide of BUYER_GUIDES) {
    routesToPrerender.push({
      path: `/guides/${guide.slug}`,
      route: { name: 'guide_detail', slug: guide.slug },
    });
  }

  for (const v of publishedVehicles) {
    if (!v.slug) continue;
    routesToPrerender.push({
      path: `/vehicles/${v.slug}`,
      route: { name: 'vehicle_detail', slug: v.slug },
    });
  }

  let count = 0;
  for (const item of routesToPrerender) {
    const meta = resolveRouteSeoMeta({
      route: item.route,
      vehicles,
      settings,
      content,
    });
    const bodyHtml = buildRouteBodyHtml(item.route, vehicles, settings, content);
    const outHtml = injectHeadAndBody(baseHtml, meta, bodyHtml);
    writeRouteHtml(distDir, item.path, outHtml);
    count++;
  }

  // Generate dist/404.html with explicit noindex
  const notFoundMeta = resolveRouteSeoMeta({
    route: { name: 'not_found', attemptedPath: '/404' },
    vehicles,
    settings,
    content,
  });
  const notFoundHtml = injectHeadAndBody(
    baseHtml,
    notFoundMeta,
    buildRouteBodyHtml({ name: 'not_found', attemptedPath: '/404' }, vehicles, settings, content),
  );
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  // Generate dist/sitemap.xml & ensure dist/robots.txt
  const sitemapEntries = buildSitemapEntries(vehicles);
  const sitemapXml = renderSitemapXml(sitemapEntries);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\nDisallow: /cart\nDisallow: /order-status\nDisallow: /api/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `[prerender-seo] Generated ${count} routes + 404.html + sitemap.xml (${sitemapEntries.length} URLs) + robots.txt from ${source} data.`,
  );
}

main().catch((err) => {
  console.error('[prerender-seo] Failed:', err);
  process.exit(1);
});
