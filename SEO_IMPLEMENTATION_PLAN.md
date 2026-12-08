# Crestline Cars — Prioritized SEO Implementation Plan

**Target Domain:** https://crestlinecars.com/  
**Hosting Constraint:** Firebase Hosting (Spark Free Plan) + Existing Vite React App & Express Preview Server (`server.ts`)

---

## Recommended Architecture Within Firebase Spark Limitations

Because **Firebase Spark (Free)** provides static CDN hosting (`firebase.json`) and Firestore/Auth, full on-demand Cloud Functions / Cloud Run server-side rendering (SSR) is not available without upgrading to Firebase Blaze. To deliver fast, indexable, valid HTML to search engines with **zero paid infrastructure**, Crestline Cars uses a **Hybrid Static Prerendering + Live Firestore Hydration Architecture**:

1. **Build-Time Static Prerendering (`scripts/prerender-seo.ts`):**
   - Runs automatically after `vite build` (`npm run build`).
   - Fetches public `publicationStatus == 'Published'` vehicles, public `settings/main`, and public `content/main` from Firestore via the public read-only REST API (never exposing admin tokens or private collections), with deterministic fallback to `src/data/catalog100.ts`.
   - Emits per-route static HTML directories (`/index.html`, `/vehicles/index.html`, `/cars/<category>/index.html`, `/guides/<slug>/index.html`, `/vehicles/<slug>/index.html`, `/about/index.html`, `/contact/index.html`, `/faq/index.html`, `/purchase-process/index.html`, `/policies/*/index.html`) containing:
     - Route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, `<meta name="robots">`, Open Graph, Twitter Card tags
     - Accurate Schema.org JSON-LD (`AutoDealer`, `Organization`, `WebSite`, `Product`+`Offer`, `BreadcrumbList`, `FAQPage`, `Article`)
     - Meaningful initial semantic HTML inside `<div id="root">` (H1, H2s, specifications, crawlable `<a>` links, primary `<img>`) matching React output cleanly.
   - Generates `dist/sitemap.xml` and `dist/robots.txt`, plus `dist/404.html` (`noindex, nofollow`).
2. **Client-Side React Hydration & Live Updates (`SEOHead.tsx` + Firestore `onSnapshot`):**
   - Removing the blocking `loading` screen in `src/App.tsx` ensures immediate paint with zero content flicker.
   - `SEOHead.tsx` keeps `<head>` metadata, canonicals, `robots` directives (including `noindex` on filtered inventory query states and private routes), and JSON-LD synchronized on SPA navigation and live Firestore updates.
3. **Firebase Hosting Configuration (`firebase.json`) & Express Server Parity (`server.ts`):**
   - `firebase.json` configures `cleanUrls: true`, `trailingSlash: false`, asset caching (`max-age=31536000, immutable`), security headers, `X-Robots-Tag: noindex, nofollow` on `/admin`, `/checkout`, `/cart`, `/order-status`, and permanent `/category/*` -> `/cars/*` redirects.
   - *Spark Trade-off Note:* Static prerendering covers every vehicle published at build time. Any vehicle newly added via `/admin` after the last build renders client-side if SPA fallback rewrite is enabled, OR triggers a static rebuild/deploy for instant pre-rendered HTML and strict HTTP 404 on unknown URLs. `server.ts` handles both dynamically using live Firestore REST reads when running under Node/Express.

---

## Prioritized Implementation Roadmap

| Priority | Phase | Tasks | Dependencies | Status |
|---|---|---|---|---|
| **P0** | Foundation & Docs | Complete codebase audit, keyword map, content plan, and implementation plan | Inspection | In Progress |
| **P0** | Rendering & Non-Blocking App | Remove blocking pre-hydration loader in `App.tsx`; implement build-time static prerenderer `scripts/prerender-seo.ts` | Audit | Pending |
| **P0** | Metadata & Canonicals | Create `src/seo/seoConfig.ts` and `src/components/SEOHead.tsx` with canonical `https://crestlinecars.com/`, OG/Twitter cards, and private/filter `noindex` rules | P0 Plan | Pending |
| **P0** | Robots & Sitemap | Create `public/robots.txt`, unified sitemap generator reading live Firestore REST public vehicles, exclude `/order-status` & private routes | P0 Config | Pending |
| **P1** | Crawlable Internal Linking | Convert `VehicleCard`, hero mosaic, mobile drawer, and footer `<button>`/`<div onClick>` navigation to semantic `<a href>` links + add `<main>` & skip link | P0 | Pending |
| **P1** | Homepage SEO | Restructure `HomePage.tsx` with a single U.S.-focused H1 (`Find Affordable New and Used Cars for Sale`), H2 category/brand/why-choose/FAQ sections | P0 Metadata | Pending |
| **P1** | Vehicle Detail Page SEO | Add HTML breadcrumbs, related vehicles internal links, `Product`/`Vehicle`/`Offer`/`BreadcrumbList` JSON-LD, descriptive alts, LCP `fetchPriority`, `Sold` handling, 404 `noindex` | P1 Linking | Pending |
| **P1** | Structured Data & Redirects | Embed factual JSON-LD (`AutoDealer`, `Organization`, `WebSite`, `FAQPage`, `BreadcrumbList`, `Article`) and configure `firebase.json` + `server.ts` redirects/404s | P0 | Pending |
| **P2** | Category Landing Pages | Build dedicated `/cars/:slug` pages (`suvs-for-sale`, `sedans-for-sale`, `pickup-trucks-for-sale`, `luxury-cars-for-sale`, `affordable-used-cars`, `low-mileage-used-cars`) | P1 Linking | Pending |
| **P2** | Buyer Guides (Content SEO) | Add `/guides` & 4 original, accurate U.S. buyer guides with internal links to categories and inventory | P2 Categories | Pending |
| **P2** | Performance & Accessibility | Route-based `React.lazy` code splitting (isolate `AdminDashboard` & checkout), Vite chunk tuning, async Google Fonts, explicit image dimensions, WCAG AA contrast fixes | P1 | Pending |
| **P3** | Verification & Deployment Guide | Run TypeScript lint, production build, prerender verification, non-JS HTML checks, sitemap/robots validation, live HTTP checks, and author `SEO_TEST_REPORT.md` & `SEO_DEPLOYMENT_GUIDE.md` | All | Pending |
