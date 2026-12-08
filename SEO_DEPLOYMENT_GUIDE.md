# Crestline Cars — SEO Deployment & Operations Guide

**Target Domain:** https://crestlinecars.com/  
**Firebase Project ID:** `ai-studio-applet-webapp-3c951`  
**Firestore Database ID:** `ai-studio-crestlinecars-3bedaf96-829e-4065-8218-83157818a946`  
**Hosting Plan:** Firebase Hosting (Spark Free Tier)

---

## 1. Pre-Deployment Backup & Readiness Checklist

1. Confirm clean Git commit or local archive backup before deploying (`git status` / branch tag).
2. Confirm Firebase target project in `.firebaserc` matches `ai-studio-applet-webapp-3c951`.
3. Do **NOT** modify `firestore.rules`, Firebase Auth settings, or paid billing settings during routine SEO hosting deploys.
4. Run lint and production prerender build:
   ```bash
   npm run lint
   npm run build
   ```
5. Verify `dist/` output:
   - `dist/robots.txt` exists and references `Sitemap: https://crestlinecars.com/sitemap.xml`
   - `dist/sitemap.xml` contains canonical `https://crestlinecars.com/` URLs (no `/admin`, `/checkout`, `/order-status`)
   - `dist/404.html` exists with `<meta name="robots" content="noindex, nofollow" />`
   - `dist/index.html`, `dist/vehicles/*/index.html`, `dist/cars/*/index.html`, and `dist/guides/*/index.html` exist.

---

## 2. Deploying to Firebase Hosting (Spark Plan)

Deploy **only** Firebase Hosting static artifacts (`public: "dist"` defined in `firebase.json`):

```bash
firebase deploy --only hosting --project ai-studio-applet-webapp-3c951
```

### Important Spark Hosting & Inventory Refresh Note
- `scripts/prerender-seo.ts` queries currently published vehicles from Firestore at build time.
- Whenever you add, unpublish, or permanently remove vehicles via `/admin`, re-run `npm run build && firebase deploy --only hosting` so newly published vehicle pages receive static prerendered HTML + updated entries in `sitemap.xml`, and removed vehicles automatically drop out of static hosting to return HTTP `404` (`dist/404.html`).

### Domain & `www` Canonical Redirect Setup
- In **Firebase Console > Hosting > Custom Domains**, ensure:
  - `crestlinecars.com` is configured as the primary connected custom domain.
  - `www.crestlinecars.com` is configured as a **Redirect** to `https://crestlinecars.com` (HTTP 301).
  - Do not add conflicting client-side domain redirects that could cause loops.

---

## 3. Google Search Console & Rich Results Verification

After deploying to `https://crestlinecars.com/`:
1. Open **Google Search Console** for the `sc-domain:crestlinecars.com` property.
2. Submit `https://crestlinecars.com/sitemap.xml` under **Sitemaps**.
3. Run **URL Inspection** on:
   - `https://crestlinecars.com/`
   - `https://crestlinecars.com/vehicles`
   - `https://crestlinecars.com/cars/suvs-for-sale`
   - A representative vehicle URL (`https://crestlinecars.com/vehicles/<slug>`)
   - Verify HTML rendered source, canonical URL, and `index, follow` status.
4. Validate structured data via **https://search.google.com/test/rich-results** and **https://validator.schema.org/**.
5. Re-run **PageSpeed Insights** (mobile & desktop) on `/`, `/vehicles`, and a `/vehicles/<slug>` detail page to measure updated Core Web Vitals (LCP, INP, CLS).

---

## 4. Google Analytics 4 (Recommended Next Step — Requires Owner Approval)

GA4 (`measurementId` in `firebase-applet-config.json` is currently `""`) is **not** injected yet. Before enabling GA4 or consent banners, confirm your target GA4 Measurement ID (`G-XXXXXXXXXX`) and privacy preference, then add anonymized non-PII event tracking for:
- `view_item` (vehicle detail page)
- `search` / `filter_inventory`
- `contact_whatsapp_click`
- `generate_lead` (enquiry or purchase order submission without customer email/phone values).

---

## 5. Rollback Procedure

If any issue appears after deploying Hosting:
1. Open **Firebase Console > Hosting > Release History**.
2. Click the menu on the previous healthy release and choose **Rollback**.
3. Or re-deploy the prior verified build commit locally with `firebase deploy --only hosting`.
