import type { Vehicle, WebsiteContent, WebsiteSettings } from '../types';
import { getPrimaryImage } from '../utils/format';
import { getCategoryBySlug, getGuideBySlug, SITE_ORIGIN } from './categoriesAndGuides';

export type PublicRouteView =
  | { name: 'home' }
  | { name: 'vehicles' }
  | { name: 'category'; categorySlug: string }
  | { name: 'vehicle_detail'; slug: string }
  | { name: 'guides' }
  | { name: 'guide_detail'; slug: string }
  | { name: 'compare' }
  | { name: 'checkout' }
  | { name: 'order_confirmation' }
  | { name: 'order_status' }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'faq' }
  | { name: 'purchase_process' }
  | { name: 'policy_refund' }
  | { name: 'policy_terms' }
  | { name: 'policy_privacy' }
  | { name: 'admin' }
  | { name: 'not_found'; attemptedPath: string };

export interface ResolvedSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article' | 'product';
  ogImage: string;
  jsonLd: Record<string, unknown>[];
}

export const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/hero_crestline_showroom_1796129751369.jpg';

export function buildCanonicalUrl(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return clean === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${clean}`;
}

export function resolveAbsoluteImageUrl(imgPath: string): string {
  if (!imgPath) return `${SITE_ORIGIN}${DEFAULT_OG_IMAGE_PATH}`;
  if (imgPath.startsWith('http://') || imgPath.startsWith('https://')) return imgPath;
  if (imgPath.startsWith('data:')) return `${SITE_ORIGIN}${DEFAULT_OG_IMAGE_PATH}`;
  const clean = imgPath.startsWith('/') ? imgPath : `/${imgPath}`;
  return `${SITE_ORIGIN}${clean}`;
}

function mapSchemaAvailability(availability: Vehicle['availability']): string {
  if (availability === 'Available') return 'https://schema.org/InStock';
  if (availability === 'Reserved') return 'https://schema.org/LimitedAvailability';
  return 'https://schema.org/OutOfStock';
}

function buildOrganizationSchema(settings: WebsiteSettings): Record<string, unknown> {
  return {
    '@type': ['Organization', 'AutoDealer'],
    '@id': `${SITE_ORIGIN}/#organization`,
    name: settings.businessName || 'Crestline Cars',
    url: `${SITE_ORIGIN}/`,
    description:
      'Automotive dealership platform offering new and fairly used low-mileage vehicles priced between $2,000 and $8,500 in the United States.',
    telephone: settings.phoneNumber,
    email: settings.email,
    areaServed: {
      '@type': 'Country',
      name: settings.primaryMarket || 'United States',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Portland',
      addressRegion: 'OR',
      addressCountry: 'US',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: settings.phoneNumber,
      email: settings.email,
      contactType: 'sales',
      areaServed: 'US',
      availableLanguage: ['English'],
    },
  };
}

function buildWebSiteSchema(settings: WebsiteSettings): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: settings.businessName || 'Crestline Cars',
    url: `${SITE_ORIGIN}/`,
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_ORIGIN}/vehicles?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

function buildBreadcrumbSchema(items: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function resolveRouteSeoMeta(params: {
  route: PublicRouteView;
  vehicles: Vehicle[];
  settings: WebsiteSettings;
  content: WebsiteContent;
  hasFilterQuery?: boolean;
}): ResolvedSeoMeta {
  const { route, vehicles, settings, content, hasFilterQuery = false } = params;
  const businessName = settings.businessName || 'Crestline Cars';
  const orgSchema = buildOrganizationSchema(settings);
  const websiteSchema = buildWebSiteSchema(settings);

  const defaultOgImage = resolveAbsoluteImageUrl(DEFAULT_OG_IMAGE_PATH);

  // Non-indexable / private routes
  if (
    route.name === 'admin' ||
    route.name === 'checkout' ||
    route.name === 'order_confirmation' ||
    route.name === 'order_status' ||
    route.name === 'not_found'
  ) {
    const titleMap: Record<string, string> = {
      admin: `Administrator Portal | ${businessName}`,
      checkout: `Submit Purchase Order | ${businessName}`,
      order_confirmation: `Order Confirmation | ${businessName}`,
      order_status: `Order Status & Shipping Code | ${businessName}`,
      not_found: `Page Not Found | ${businessName}`,
    };
    const pathMap: Record<string, string> = {
      admin: '/admin',
      checkout: '/checkout',
      order_confirmation: '/order-status',
      order_status: '/order-status',
      not_found: route.name === 'not_found' ? route.attemptedPath || '/404' : '/404',
    };
    return {
      title: titleMap[route.name] || businessName,
      description: `${businessName} private account or order management page.`,
      canonicalUrl: buildCanonicalUrl(pathMap[route.name]),
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [],
    };
  }

  if (route.name === 'home') {
    const published = vehicles.filter((v) => v.publicationStatus === 'Published' && v.availability === 'Available');
    const faqEntities = (content.faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    }));
    const itemList = {
      '@type': 'ItemList',
      name: 'Featured Vehicles Available at Crestline Cars',
      numberOfItems: Math.min(12, published.length),
      itemListElement: published.slice(0, 12).map((v, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_ORIGIN}/vehicles/${v.slug}`,
        name: `${v.year} ${v.make} ${v.model} ${v.trim}`.trim(),
      })),
    };
    const graph: Record<string, unknown>[] = [orgSchema, websiteSchema, itemList];
    if (faqEntities.length > 0) {
      graph.push({ '@type': 'FAQPage', mainEntity: faqEntities });
    }

    return {
      title: `Affordable New & Used Cars for Sale in USA | ${businessName}`,
      description:
        'Explore new and fairly used low-mileage cars at Crestline Cars ($2,000–$8,500). Compare specifications, view real mileage, and coordinate purchase orders directly.',
      canonicalUrl: buildCanonicalUrl('/'),
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }],
    };
  }

  if (route.name === 'vehicles') {
    const canonical = buildCanonicalUrl('/vehicles');
    return {
      title: `Used & New Cars for Sale ($2,000–$8,500) | ${businessName}`,
      description:
        'Filter and compare curated used sedans, SUVs, pickup trucks, hybrids, and crossovers priced between $2,000 and $8,500 at Crestline Cars.',
      canonicalUrl: canonical,
      robots: hasFilterQuery ? 'noindex, follow' : 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Inventory', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'category') {
    const cat = getCategoryBySlug(route.categorySlug);
    if (!cat) {
      return {
        title: `Category Not Found | ${businessName}`,
        description: `Browse available vehicles in the Crestline Cars inventory.`,
        canonicalUrl: buildCanonicalUrl('/vehicles'),
        robots: 'noindex, follow',
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLd: [],
      };
    }
    const canonical = buildCanonicalUrl(`/cars/${cat.slug}`);
    const matched = vehicles.filter(
      (v) => v.publicationStatus === 'Published' && v.availability === 'Available' && cat.matches(v),
    );
    return {
      title: cat.seoTitle,
      description: cat.metaDescription,
      canonicalUrl: canonical,
      robots: matched.length > 0 ? 'index, follow' : 'noindex, follow',
      ogType: 'website',
      ogImage: matched[0] ? resolveAbsoluteImageUrl(getPrimaryImage(matched[0])) : defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Inventory', url: `${SITE_ORIGIN}/vehicles` },
              { name: cat.name, url: canonical },
            ]),
            {
              '@type': 'ItemList',
              name: cat.h1,
              numberOfItems: Math.min(24, matched.length),
              itemListElement: matched.slice(0, 24).map((v, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                url: `${SITE_ORIGIN}/vehicles/${v.slug}`,
                name: `${v.year} ${v.make} ${v.model} ${v.trim}`.trim(),
              })),
            },
          ],
        },
      ],
    };
  }

  if (route.name === 'vehicle_detail') {
    const veh = vehicles.find((v) => v.slug === route.slug || v.id === route.slug);
    if (!veh || veh.publicationStatus !== 'Published') {
      return {
        title: `Vehicle Listing Unavailable | ${businessName}`,
        description: `This vehicle listing is no longer available. Browse active vehicles at ${businessName}.`,
        canonicalUrl: buildCanonicalUrl(`/vehicles/${route.slug}`),
        robots: 'noindex, nofollow',
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLd: [],
      };
    }

    const canonical = buildCanonicalUrl(`/vehicles/${veh.slug}`);
    const fullTitle = `${veh.year} ${veh.make} ${veh.model}${veh.trim ? ` ${veh.trim}` : ''}`;
    const primaryImg = resolveAbsoluteImageUrl(getPrimaryImage(veh));
    const categorySlug =
      veh.bodyStyle === 'SUV' || veh.bodyStyle === 'Luxury Crossover'
        ? 'suvs-for-sale'
        : veh.bodyStyle === 'Sedan'
        ? 'sedans-for-sale'
        : veh.bodyStyle === 'Pickup Truck'
        ? 'pickup-trucks-for-sale'
        : veh.bodyStyle === 'Hybrid & EV'
        ? 'hybrids-for-sale'
        : '';

    const breadcrumbs = [
      { name: 'Home', url: `${SITE_ORIGIN}/` },
      { name: 'Inventory', url: `${SITE_ORIGIN}/vehicles` },
      ...(categorySlug
        ? [{ name: veh.bodyStyle, url: `${SITE_ORIGIN}/cars/${categorySlug}` }]
        : []),
      { name: fullTitle, url: canonical },
    ];

    const vehicleSchema = {
      '@type': ['Vehicle', 'Product'],
      '@id': `${canonical}#vehicle`,
      name: fullTitle,
      description: veh.description,
      url: canonical,
      sku: veh.id,
      vehicleIdentificationNumber: veh.vin,
      brand: {
        '@type': 'Brand',
        name: veh.make,
      },
      manufacturer: {
        '@type': 'Organization',
        name: veh.make,
      },
      model: veh.model,
      vehicleModelDate: String(veh.year),
      bodyType: veh.bodyStyle,
      color: veh.exteriorColor,
      vehicleInteriorColor: veh.interiorColor,
      fuelType: veh.fuelType,
      vehicleTransmission: veh.transmission,
      driveWheelConfiguration: veh.drivetrain,
      numberOfDoors: veh.doors,
      seatingCapacity: veh.seats,
      mileageFromOdometer: {
        '@type': 'QuantitativeValue',
        value: veh.mileage,
        unitCode: 'SMI',
      },
      itemCondition:
        veh.condition === 'New'
          ? 'https://schema.org/NewCondition'
          : 'https://schema.org/UsedCondition',
      image: veh.images.slice(0, 6).map((img) => resolveAbsoluteImageUrl(img.url)),
      offers: {
        '@type': 'Offer',
        url: canonical,
        priceCurrency: 'USD',
        price: veh.price,
        availability: mapSchemaAvailability(veh.availability),
        itemCondition:
          veh.condition === 'New'
            ? 'https://schema.org/NewCondition'
            : 'https://schema.org/UsedCondition',
        seller: { '@id': `${SITE_ORIGIN}/#organization` },
      },
    };

    return {
      title: `${fullTitle} for Sale (${veh.mileage.toLocaleString()} mi) | ${businessName}`,
      description: `Explore this ${fullTitle} at ${businessName} for $${veh.price.toLocaleString()}. ${veh.mileage.toLocaleString()} miles, ${veh.transmission}, ${veh.drivetrain}. Status: ${veh.availability}.`,
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'product',
      ogImage: primaryImg,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [orgSchema, buildBreadcrumbSchema(breadcrumbs), vehicleSchema],
        },
      ],
    };
  }

  if (route.name === 'guides') {
    const canonical = buildCanonicalUrl('/guides');
    return {
      title: `Used Car Buying Guides & Inspection Tips | ${businessName}`,
      description:
        'Practical U.S. used car buying guides covering inspection checklists, low-mileage selection, total ownership budgets, and direct dealer ordering.',
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Buying Guides', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'guide_detail') {
    const guide = getGuideBySlug(route.slug);
    if (!guide) {
      return {
        title: `Guide Not Found | ${businessName}`,
        description: `Read U.S. vehicle buying resources at ${businessName}.`,
        canonicalUrl: buildCanonicalUrl('/guides'),
        robots: 'noindex, follow',
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLd: [],
      };
    }
    const canonical = buildCanonicalUrl(`/guides/${guide.slug}`);
    return {
      title: guide.seoTitle,
      description: guide.metaDescription,
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'article',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Buying Guides', url: `${SITE_ORIGIN}/guides` },
              { name: guide.title, url: canonical },
            ]),
            {
              '@type': 'Article',
              headline: guide.title,
              description: guide.metaDescription,
              datePublished: guide.publishedAt,
              dateModified: guide.updatedAt,
              image: [defaultOgImage],
              author: {
                '@type': 'Organization',
                name: `${businessName} Editorial Team`,
              },
              publisher: { '@id': `${SITE_ORIGIN}/#organization` },
              mainEntityOfPage: canonical,
            },
          ],
        },
      ],
    };
  }

  if (route.name === 'compare') {
    const canonical = buildCanonicalUrl('/compare');
    return {
      title: `Compare Vehicles Side by Side | ${businessName}`,
      description:
        'Compare up to three Crestline Cars listings side by side across USD price, mileage, condition, drivetrain, transmission, and inspection details.',
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Compare Vehicles', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'about') {
    const canonical = buildCanonicalUrl('/about');
    return {
      title: `About ${businessName} | Direct U.S. Automotive Sales`,
      description:
        'Learn how Crestline Cars curates inspected new and fairly used low-mileage vehicles between $2,000 and $8,500 with personal sales coordination.',
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'About Us', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'contact') {
    const canonical = buildCanonicalUrl('/contact');
    return {
      title: `Contact ${businessName} Sales Desk | WhatsApp, Phone & Email`,
      description: `Reach ${businessName} directly via WhatsApp (${settings.whatsappNumber}), telephone, or email (${settings.email}) for vehicle enquiries, inspections, or delivery details.`,
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Contact Us', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'faq') {
    const canonical = buildCanonicalUrl('/faq');
    const faqEntities = (content.faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    }));
    return {
      title: `Frequently Asked Questions | ${businessName}`,
      description:
        'Answers on purchase order submission, direct dealer payment instructions, reservation status, international export enquiries, and shipping code issuance.',
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'FAQ', url: canonical },
            ]),
            ...(faqEntities.length > 0 ? [{ '@type': 'FAQPage', mainEntity: faqEntities }] : []),
          ],
        },
      ],
    };
  }

  if (route.name === 'purchase_process') {
    const canonical = buildCanonicalUrl('/purchase-process');
    return {
      title: `How Purchasing Works | ${businessName}`,
      description:
        'Four transparent steps from browsing vehicles and submitting a purchase order to direct payment verification and external shipping-code fulfillment.',
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@graph': [
            orgSchema,
            buildBreadcrumbSchema([
              { name: 'Home', url: `${SITE_ORIGIN}/` },
              { name: 'Purchase Process', url: canonical },
            ]),
          ],
        },
      ],
    };
  }

  if (route.name === 'policy_refund') {
    const canonical = buildCanonicalUrl('/policies/refund');
    return {
      title: `Refund & Cancellation Policy | ${businessName}`,
      description: `Review ${businessName} cancellation rules prior to payment verification and formal refund procedures after order confirmation.`,
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [],
    };
  }

  if (route.name === 'policy_terms') {
    const canonical = buildCanonicalUrl('/policies/terms');
    return {
      title: `Terms & Conditions | ${businessName}`,
      description: `Terms governing vehicle listings, direct payment coordination, reservation rules, and external shipping at ${businessName}.`,
      canonicalUrl: canonical,
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      jsonLd: [],
    };
  }

  // policy_privacy
  const canonical = buildCanonicalUrl('/policies/privacy');
  return {
    title: `Privacy Policy | ${businessName}`,
    description: `How ${businessName} collects purchase order enquiry details safely while excluding online payment card or banking credential entry.`,
    canonicalUrl: canonical,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: defaultOgImage,
    jsonLd: [],
  };
}
