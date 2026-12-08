import type { Vehicle } from '../types';

export const SITE_ORIGIN = 'https://crestlinecars.com';

export interface SeoCategoryDef {
  slug: string;
  name: string;
  shortLabel: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  intro: string;
  highlights: string[];
  matches: (v: Vehicle) => boolean;
}

export const SEO_CATEGORIES: SeoCategoryDef[] = [
  {
    slug: 'suvs-for-sale',
    name: 'SUVs for Sale',
    shortLabel: 'SUVs',
    h1: 'Used & New SUVs for Sale in USA',
    seoTitle: 'Used SUVs for Sale Under $8,500 | Crestline Cars',
    metaDescription:
      'Browse inspected compact, midsize, and AWD SUVs for sale at Crestline Cars between $2,000 and $8,500. Compare mileage, specs, and place a purchase order online.',
    intro:
      'Explore all-wheel-drive crossovers, family utilities, and rugged 4WD SUVs selected for practical everyday driving across the United States. Each SUV includes full drivetrain, mileage, and condition details prior to order submission.',
    highlights: [
      'AWD and 4WD utility options from Toyota, Honda, Subaru, Ford, Land Rover, and Lexus',
      'Transparent USD pricing strictly within $2,000 – $8,500',
      'Direct sales coordination via WhatsApp desk without entering card details online',
    ],
    matches: (v) => v.bodyStyle === 'SUV' || v.bodyStyle === 'Luxury Crossover',
  },
  {
    slug: 'sedans-for-sale',
    name: 'Sedans for Sale',
    shortLabel: 'Sedans',
    h1: 'Affordable & Executive Sedans for Sale',
    seoTitle: 'Used Sedans for Sale in USA ($2,000–$8,500) | Crestline Cars',
    metaDescription:
      'Shop reliable commuter and sport sedans for sale at Crestline Cars. Compare Toyota, Honda, BMW, Audi, Mercedes-Benz, and Lexus sedans with verified mileage.',
    intro:
      'Discover fuel-efficient commuter sedans and German or Japanese sport sedans priced transparently under $8,500. Compare side by side on wheelbase comfort, transmission type, fuel economy, and mileage.',
    highlights: [
      'Both automatic and 6-speed enthusiast manual transmissions available',
      'Clean specs across Toyota Camry, Honda Accord, BMW 3-Series/5-Series, Audi A4, and Lexus IS',
      'Full inspection summary and history notes listed on every vehicle page',
    ],
    matches: (v) => v.bodyStyle === 'Sedan',
  },
  {
    slug: 'pickup-trucks-for-sale',
    name: 'Pickup Trucks for Sale',
    shortLabel: 'Pickup Trucks',
    h1: 'Pickup Trucks for Sale Under $8,500',
    seoTitle: 'Used Pickup Trucks for Sale | Crestline Cars',
    metaDescription:
      'Find dependable Ford, Toyota, Nissan, Chevrolet, and GMC pickup trucks for sale at Crestline Cars. Inspect 4x4 drivetrain specs, mileage, and USD pricing.',
    intro:
      'Review crew-cab and extended-cab pickup trucks ready for work, towing, or outdoor utility across the United States. Every truck listing displays bed configuration, engine type, drivetrain, and VIN reference upfront.',
    highlights: [
      '4x4 and RWD configurations from Ford F-150, Toyota Tacoma, Chevrolet Silverado, GMC Sierra, and Nissan Frontier',
      'Clear mileage and interior seating specifications for crew and work use',
      'Nationwide U.S. coordination and international port export enquiries welcomed',
    ],
    matches: (v) => v.bodyStyle === 'Pickup Truck',
  },
  {
    slug: 'luxury-cars-for-sale',
    name: 'Luxury Cars for Sale',
    shortLabel: 'Luxury Cars',
    h1: 'Affordable Used Luxury Cars & Crossovers for Sale',
    seoTitle: 'Affordable Used Luxury Cars for Sale | Crestline Cars',
    metaDescription:
      'Explore pre-owned BMW, Mercedes-Benz, Audi, Lexus, Porsche, Acura, Infiniti, and Volvo vehicles priced under $8,500 at Crestline Cars.',
    intro:
      'Step into well-maintained European and Japanese luxury sedans, crossovers, wagons, and grand tourers priced below $8,500. Each vehicle includes trim package, leather interior notes, and documented specifications.',
    highlights: [
      'Curated luxury marques including BMW, Mercedes-Benz, Audi, Lexus, Porsche, Volvo, and Acura',
      'Detailed trim level disclosures (M Sport, 4MATIC, quattro, F Sport, S-Line)',
      'Zero online payment entry — verify inspection details directly with our desk before paying',
    ],
    matches: (v) =>
      ['BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche', 'Land Rover', 'Acura', 'Infiniti', 'Volvo'].includes(v.make) ||
      v.bodyStyle === 'Luxury Crossover',
  },
  {
    slug: 'hybrids-for-sale',
    name: 'Hybrid & EV Vehicles for Sale',
    shortLabel: 'Hybrids & EVs',
    h1: 'Used Hybrid & Electric Vehicles for Sale',
    seoTitle: 'Used Hybrid & Electric Cars for Sale | Crestline Cars',
    metaDescription:
      'Save at the pump with inspected used hybrid sedans, crossovers, and plug-in models at Crestline Cars priced between $2,000 and $8,500.',
    intro:
      'Compare fuel-saving hybrid hatchbacks and crossovers designed for high-efficiency commuting and lower running costs across U.S. highways and cities.',
    highlights: [
      'Verified hybrid powertrain specs and eCVT / hybrid transmission details',
      'Inspect exterior, cabin, and odometer readings prior to ordering',
      'Eligible for promotional purchase credits where active',
    ],
    matches: (v) => v.bodyStyle === 'Hybrid & EV' || v.fuelType.toLowerCase().includes('hybrid'),
  },
  {
    slug: 'affordable-used-cars',
    name: 'Affordable Used Cars Under $5,500',
    shortLabel: 'Under $5,500',
    h1: 'Affordable Used Cars for Sale Under $5,500',
    seoTitle: 'Affordable Used Cars Under $5,500 in USA | Crestline Cars',
    metaDescription:
      'Shop inspected budget-friendly used cars under $5,500 at Crestline Cars. Transparent pricing starting at $2,800 with direct dealer order verification.',
    intro:
      'Value-focused buyers can browse dependable sedans, hatchbacks, wagons, and compact crossovers priced at $5,500 or less without hidden online processing fees.',
    highlights: [
      'Every listed car priced cleanly at or below $5,500 USD',
      'Full mechanical specification sheet, VIN reference, and direct contact access',
      'Ideal for first-time U.S. drivers and budget commuter upgrades',
    ],
    matches: (v) => v.price <= 5500,
  },
  {
    slug: 'low-mileage-used-cars',
    name: 'Low-Mileage Used Cars',
    shortLabel: 'Low Mileage',
    h1: 'Low-Mileage Fairly Used Cars for Sale',
    seoTitle: 'Low-Mileage Used Cars for Sale in USA | Crestline Cars',
    metaDescription:
      'Find clean, low-mileage fairly used vehicles under 60,000 miles at Crestline Cars. Compare specs, condition, and order safely with zero card entry online.',
    intro:
      'Explore vehicles with lower odometer readings across sedans, SUVs, hatchbacks, and enthusiast coupes. Filter by drivetrain or compare up to three low-mileage contenders side by side.',
    highlights: [
      'Fairly used and select vehicles under 60,000 documented miles',
      'Side-by-side comparison table built directly into Crestline Cars',
      'Transparent reservation and external shipping-code fulfillment once payment is verified',
    ],
    matches: (v) => v.mileage <= 60000,
  },
];

export function getCategoryBySlug(slug: string): SeoCategoryDef | undefined {
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  return SEO_CATEGORIES.find((c) => c.slug === clean);
}

export interface BuyerGuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BuyerGuide {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  summary: string;
  sections: BuyerGuideSection[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const BUYER_GUIDES: BuyerGuide[] = [
  {
    slug: 'how-to-choose-a-reliable-used-car',
    title: 'How to Choose a Reliable Used Car Under $8,500',
    seoTitle: 'How to Choose a Reliable Used Car Under $8,500 | Crestline Cars',
    metaDescription:
      'Learn practical steps to evaluate engine type, drivetrain, mileage, and total budget when shopping for a dependable used vehicle in the United States.',
    publishedAt: '2026-11-12',
    updatedAt: '2026-12-08',
    readTime: '5 min read',
    summary:
      'Shopping in the $2,000 to $8,500 bracket gives buyers wide choices across sedans, SUVs, and pickups—provided you match the vehicle architecture to your daily driving needs.',
    sections: [
      {
        heading: '1. Match Body Style and Drivetrain to Your Roads',
        paragraphs: [
          'Start with how and where you drive most often. Front-wheel-drive sedans and hybrids typically offer lower fuel and tire replacement costs for highway commuting, while all-wheel-drive SUVs and 4x4 trucks add ground clearance and traction in snow or gravel states.',
          'Rather than stretching your budget solely for badge prestige, prioritize clean mechanical fundamentals and interior comfort you will appreciate every day.',
        ],
        bullets: [
          'Daily city & highway commutes: consider midsize sedans or hybrids with straightforward 4-cylinder engines.',
          'Winter climates or family gear: compare compact and luxury AWD crossovers.',
          'Utility hauling & towing: inspect 4x4 pickup trucks with documented drivetrain and cab seating specs.',
        ],
      },
      {
        heading: '2. Compare Specifications Side by Side',
        paragraphs: [
          'Looking at two or three contenders together reveals trade-offs immediately: one model year newer with higher mileage versus a slightly older car with fewer miles and stronger equipment.',
          'On Crestline Cars, every listing includes standardized specifications—model year, mileage, transmission, drivetrain, exterior/interior materials, doors, seats, and VIN reference—so you can line up up to three vehicles in our comparison tool.',
        ],
      },
      {
        heading: '3. Plan Total Budget Beyond the Sticker Price',
        paragraphs: [
          'Leave room in your budget for routine maintenance items (fluids, brake pads, wiper blades, tires) as well as destination delivery or transport costs depending on your city or state.',
          'With vehicles transparently priced between $2,000 and $8,500, verifying final delivery charges directly with our sales desk ensures there are zero surprises after submitting an order.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Browse Affordable Cars Under $5,500', href: '/cars/affordable-used-cars' },
      { label: 'Explore Used Sedans for Sale', href: '/cars/sedans-for-sale' },
      { label: 'Compare Vehicles Side by Side', href: '/compare' },
    ],
  },
  {
    slug: 'what-to-check-before-buying-a-used-vehicle',
    title: 'What to Check Before Buying a Used Vehicle',
    seoTitle: 'What to Check Before Buying a Used Vehicle | Crestline Cars',
    metaDescription:
      'A practical pre-purchase checklist covering VIN verification, mileage records, transmission behavior, exterior condition, and safe dealer payment verification.',
    publishedAt: '2026-11-18',
    updatedAt: '2026-12-08',
    readTime: '6 min read',
    summary:
      'Taking ten minutes to verify key vehicle details and communication steps before finalizing a purchase prevents costly misunderstandings.',
    sections: [
      {
        heading: '1. Confirm VIN, Trim Level, and Mileage Alignment',
        paragraphs: [
          'Every vehicle detail page on Crestline Cars lists the specific model year, trim variant, mileage, and VIN/reference number. Double-checking the VIN and trim code confirms the engine displacement, transmission, and drivetrain match what you expect.',
        ],
      },
      {
        heading: '2. Review Inspection, History, and Coverage Disclosures',
        paragraphs: [
          'Look closely at the Inspection Summary, Vehicle History, and Warranty Coverage sections on the listing page. Honest disclosure of wear items and condition notes allows you to ask targeted questions before placing a reservation.',
        ],
        bullets: [
          'Ask the sales desk about recent fluid, tire, or brake service notes.',
          'Confirm whether title and odometer disclosures are ready prior to payment.',
          'Clarify shipping timeline and destination requirements if ordering out of state or internationally.',
        ],
      },
      {
        heading: '3. Verify Payment & Reservation Safety',
        paragraphs: [
          'Never share debit cards, credit card numbers, banking logins, or cryptocurrency wallet credentials inside unverified website chat widgets or random web forms. Crestline Cars collects zero payment credentials online: submitting a purchase order creates an official order reference (`CLC-YYYY-NNNNN`), and payment coordination happens directly with authorized staff via WhatsApp or email.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Read How Purchasing Works', href: '/purchase-process' },
      { label: 'Browse Full Vehicle Inventory', href: '/vehicles' },
      { label: 'Contact Crestline Cars Sales Desk', href: '/contact' },
    ],
  },
  {
    slug: 'benefits-of-low-mileage-used-cars',
    title: 'Benefits of Buying a Low-Mileage Fairly Used Car',
    seoTitle: 'Benefits of Buying a Low-Mileage Used Car | Crestline Cars',
    metaDescription:
      'Discover why low-mileage fairly used vehicles offer strong depreciation savings, remaining mechanical lifespan, and lower entry costs compared to brand-new cars.',
    publishedAt: '2026-11-24',
    updatedAt: '2026-12-08',
    readTime: '4 min read',
    summary:
      'Well-kept low-mileage vehicles combine modern safety and comfort engineering with steep upfront depreciation savings.',
    sections: [
      {
        heading: 'Avoiding the Steepest Depreciation Curve',
        paragraphs: [
          'New passenger cars lose a substantial share of their retail sticker price within their first few years on the road. Selecting a fairly used vehicle with restrained mileage lets the original owner absorb that initial depreciation while you step into the car at a fraction of original MSRP.',
        ],
      },
      {
        heading: 'Lower Mechanical Wear Across Major Systems',
        paragraphs: [
          'Fewer miles traveled generally translates into less cumulative wear on suspension bushings, alternators, transmissions, seat bolsters, and interior switchgear—especially when paired with clean service habits.',
        ],
        bullets: [
          'Stronger remaining component life compared to ultra-high-mileage alternatives',
          'Access to higher trims (AWD, leather seating, turbo or V6 engines) within an $8,500 cap',
          'Clearer resale value if you decide to upgrade in a few years',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Shop Low-Mileage Used Cars', href: '/cars/low-mileage-used-cars' },
      { label: 'Browse Affordable Luxury Cars', href: '/cars/luxury-cars-for-sale' },
      { label: 'View All Available Vehicles', href: '/vehicles' },
    ],
  },
  {
    slug: 'used-vs-new-car-guide',
    title: 'Used Car vs. New Car: Value, Depreciation & Specifications',
    seoTitle: 'Used Car vs New Car: What Should You Consider? | Crestline Cars',
    metaDescription:
      'Compare buying a fairly used vehicle versus a new car across upfront cost, vehicle segments, fuel technology, and delivery flexibility.',
    publishedAt: '2026-12-01',
    updatedAt: '2026-12-08',
    readTime: '5 min read',
    summary:
      'Deciding between a new vehicle and a fairly used model comes down to upfront budget efficiency, intended ownership length, and feature priorities.',
    sections: [
      {
        heading: 'Upfront Cost & Insurance Savings',
        paragraphs: [
          'Buying a fairly used car between $2,000 and $8,500 allows many U.S. buyers to avoid multi-year auto loan interest altogether. Insurance premiums and registration fees are also frequently lower on pre-owned cars than on brand-new showroom vehicles.',
        ],
      },
      {
        heading: 'Feature-Per-Dollar Advantage',
        paragraphs: [
          'At a fixed budget under $8,500, used shoppers can select between practical compact hybrids, all-wheel-drive wagons, midsize SUVs, or full-size pickup trucks—options that would cost multiples more when bought brand new.',
        ],
      },
      {
        heading: 'When New or Nearly-New Makes Sense',
        paragraphs: [
          'If your priority is zero prior ownership history or factory-fresh interior condition, filter our inventory by condition (`New` vs `Fairly Used`) or ask our sales desk about current low-mileage arrivals.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explore Hybrids & Fuel-Efficient Cars', href: '/cars/hybrids-for-sale' },
      { label: 'Browse SUVs for Sale', href: '/cars/suvs-for-sale' },
      { label: 'Read Buying FAQs', href: '/faq' },
    ],
  },
];

export function getGuideBySlug(slug: string): BuyerGuide | undefined {
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  return BUYER_GUIDES.find((g) => g.slug === clean);
}
