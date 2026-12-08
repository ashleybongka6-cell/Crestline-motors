import { useEffect } from 'react';
import type { ResolvedSeoMeta } from '../seo/seoConfig';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SEOHead({ meta }: { meta: ResolvedSeoMeta }) {
  useEffect(() => {
    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);

    upsertLink('canonical', meta.canonicalUrl);

    upsertMeta('property', 'og:type', meta.ogType);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', meta.canonicalUrl);
    upsertMeta('property', 'og:image', meta.ogImage);
    upsertMeta('property', 'og:site_name', 'Crestline Cars');

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', meta.ogImage);

    // Update JSON-LD structured data script cleanly
    const existingScript = document.getElementById('crestline-seo-jsonld');
    if (meta.jsonLd.length === 0) {
      if (existingScript) existingScript.remove();
      return;
    }

    const scriptEl =
      (existingScript as HTMLScriptElement | null) ||
      (() => {
        const s = document.createElement('script');
        s.id = 'crestline-seo-jsonld';
        s.type = 'application/ld+json';
        document.head.appendChild(s);
        return s;
      })();

    scriptEl.textContent = JSON.stringify(
      meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd,
    );
  }, [meta]);

  return null;
}
