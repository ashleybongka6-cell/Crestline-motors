import type { Vehicle } from '../types';
import { BUYER_GUIDES, SEO_CATEGORIES, SITE_ORIGIN } from './categoriesAndGuides';

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: string;
}

export function buildSitemapEntries(vehicles: Vehicle[]): SitemapUrlEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const publishedVehicles = vehicles.filter((v) => v.publicationStatus === 'Published');

  const entries: SitemapUrlEntry[] = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_ORIGIN}/vehicles`, lastmod: today, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/compare`, lastmod: today, changefreq: 'weekly', priority: '0.6' },
    { loc: `${SITE_ORIGIN}/purchase-process`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_ORIGIN}/about`, lastmod: today, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_ORIGIN}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_ORIGIN}/faq`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_ORIGIN}/guides`, lastmod: today, changefreq: 'weekly', priority: '0.7' },
    { loc: `${SITE_ORIGIN}/policies/refund`, lastmod: today, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_ORIGIN}/policies/terms`, lastmod: today, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_ORIGIN}/policies/privacy`, lastmod: today, changefreq: 'monthly', priority: '0.4' },
  ];

  // Category pages with >= 1 active published vehicle
  for (const cat of SEO_CATEGORIES) {
    const count = publishedVehicles.filter((v) => v.availability === 'Available' && cat.matches(v)).length;
    if (count > 0) {
      entries.push({
        loc: `${SITE_ORIGIN}/cars/${encodeURIComponent(cat.slug)}`,
        lastmod: today,
        changefreq: 'daily',
        priority: '0.85',
      });
    }
  }

  // Editorial buyer guides
  for (const guide of BUYER_GUIDES) {
    entries.push({
      loc: `${SITE_ORIGIN}/guides/${encodeURIComponent(guide.slug)}`,
      lastmod: guide.updatedAt,
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  // Published vehicle detail pages (deduplicated)
  const seen = new Set<string>(entries.map((e) => e.loc));
  for (const v of publishedVehicles) {
    if (!v.slug) continue;
    const loc = `${SITE_ORIGIN}/vehicles/${encodeURIComponent(v.slug)}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: (v.updatedAt || today).slice(0, 10),
      changefreq: v.availability === 'Available' ? 'daily' : 'weekly',
      priority: v.availability === 'Available' ? '0.8' : '0.5',
    });
  }

  return entries;
}

export function renderSitemapXml(entries: SitemapUrlEntry[]): string {
  const urlNodes = entries.map((e) => {
    const parts = [`  <url>`, `    <loc>${xmlEscape(e.loc)}</loc>`];
    if (e.lastmod) parts.push(`    <lastmod>${xmlEscape(e.lastmod)}</lastmod>`);
    if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
    if (e.priority) parts.push(`    <priority>${e.priority}</priority>`);
    parts.push(`  </url>`);
    return parts.join('\n');
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes.join('\n')}\n</urlset>\n`;
}
