import type {
  Discount,
  OrderItem,
  UploadedMediaAsset,
  Vehicle,
  VehicleBodyStyle,
  VehicleCondition,
  WebsiteContent,
  WebsiteSettings,
} from '../types';

export const HERO_IMG = '/src/assets/images/hero_crestline_showroom_1796129751369.jpg';
export const SUV_WHITE_IMG = '/src/assets/images/car_compact_hybrid_suv_1796129751680.jpg';
export const SEDAN_GRAY_IMG = '/src/assets/images/car_executive_sedan_1796129751721.jpg';
export const PICKUP_BLACK_IMG = '/src/assets/images/car_crew_pickup_truck_1796129752613.jpg';
export const LUX_CROSSOVER_IMG = '/src/assets/images/car_luxury_crossover_suv_1796129753862.jpg';
export const INTERIOR_IMG = '/src/assets/images/car_interior_cockpit_1796129752999.jpg';

const LOCATIONS = [
  'Portland, OR 97209',
  'Seattle, WA 98101',
  'San Diego, CA 92103',
  'Austin, TX 78701',
  'Denver, CO 80202',
  'Scottsdale, AZ 85251',
  'Chicago, IL 60611',
  'Atlanta, GA 30309',
  'Charlotte, NC 28202',
  'Miami, FL 33131',
  'Boston, MA 02116',
  'Salt Lake City, UT 84103',
];

const COLORS: Array<[string, string]> = [
  ['Obsidian Black', 'Charcoal Perforated Leather'],
  ['Titanium Silver', 'Black Nappa Leather'],
  ['Daytona Gray Metallic', 'Espresso Brown Leather'],
  ['Wind Chill Pearl', 'Ash Leather'],
  ['Mineral White Metallic', 'Cognac Dakota Leather'],
  ['Midnight Blue Metallic', 'Stone Beige Leather'],
  ['Graphite Slate', 'Onyx Alcantara'],
  ['Alpine White', 'Saddle Tan Leather'],
];

const CATALOG_TEMPLATES: Array<{
  make: string;
  model: string;
  trims: string[];
  bodyStyle: VehicleBodyStyle;
  fuelType: string;
  transmissions: string[];
  drivetrain: string;
  yearMin: number;
  yearMax: number;
  basePrice: number;
}> = [
  {
    make: 'BMW',
    model: '328i',
    trims: ['xDrive Sport Line', 'M Sport Sedan', 'Luxury Package'],
    bodyStyle: 'Sedan',
    fuelType: '2.0L TwinPower Turbo',
    transmissions: ['8-Speed Automatic', '6-Speed Manual'],
    drivetrain: 'All-Wheel Drive (xDrive)',
    yearMin: 2011,
    yearMax: 2017,
    basePrice: 6800,
  },
  {
    make: 'BMW',
    model: '535i',
    trims: ['M Sport', 'Executive Package', 'xDrive Sedan'],
    bodyStyle: 'Sedan',
    fuelType: '3.0L Inline-6 Turbo',
    transmissions: ['8-Speed Automatic'],
    drivetrain: 'Rear-Wheel Drive',
    yearMin: 2011,
    yearMax: 2016,
    basePrice: 7900,
  },
  {
    make: 'Mercedes-Benz',
    model: 'E350',
    trims: ['4MATIC Luxury', 'Sport Sedan', 'Avantgarde Wagon'],
    bodyStyle: 'Wagon',
    fuelType: '3.5L V6',
    transmissions: ['7-Speed Automatic'],
    drivetrain: '4MATIC AWD',
    yearMin: 2008,
    yearMax: 2014,
    basePrice: 7400,
  },
  {
    make: 'Mercedes-Benz',
    model: 'C300',
    trims: ['4MATIC Sport', 'Luxury Line', 'AMG Styling'],
    bodyStyle: 'Sedan',
    fuelType: '2.0L Turbo Inline-4',
    transmissions: ['7-Speed Automatic'],
    drivetrain: '4MATIC AWD',
    yearMin: 2012,
    yearMax: 2017,
    basePrice: 7600,
  },
  {
    make: 'Audi',
    model: 'A4',
    trims: ['2.0T quattro Premium Plus', 'S-Line Prestige', 'Titanium Edition'],
    bodyStyle: 'Sedan',
    fuelType: '2.0L TFSI Turbo',
    transmissions: ['6-Speed Manual', '8-Speed Tiptronic'],
    drivetrain: 'quattro AWD',
    yearMin: 2011,
    yearMax: 2017,
    basePrice: 6400,
  },
  {
    make: 'Audi',
    model: 'Q5',
    trims: ['3.0T quattro Premium Plus', '2.0T S-Line', 'Prestige'],
    bodyStyle: 'Luxury Crossover',
    fuelType: '3.0L Supercharged V6',
    transmissions: ['8-Speed Automatic'],
    drivetrain: 'quattro AWD',
    yearMin: 2011,
    yearMax: 2016,
    basePrice: 7850,
  },
  {
    make: 'Lexus',
    model: 'IS 350',
    trims: ['F Sport', 'Luxury Package', 'AWD Touring'],
    bodyStyle: 'Sedan',
    fuelType: '3.5L V6',
    transmissions: ['6-Speed Automatic'],
    drivetrain: 'Rear-Wheel Drive',
    yearMin: 2008,
    yearMax: 2014,
    basePrice: 7200,
  },
  {
    make: 'Lexus',
    model: 'RX 350',
    trims: ['AWD Luxury', 'Touring Edition', 'F Sport'],
    bodyStyle: 'Luxury Crossover',
    fuelType: '3.5L V6',
    transmissions: ['6-Speed Automatic'],
    drivetrain: 'All-Wheel Drive',
    yearMin: 2009,
    yearMax: 2015,
    basePrice: 7950,
  },
  {
    make: 'Toyota',
    model: 'RAV4',
    trims: ['Limited AWD', 'XLE Hybrid', 'SE Sport'],
    bodyStyle: 'SUV',
    fuelType: 'Hybrid / 2.5L Inline-4',
    transmissions: ['eCVT Automatic', '6-Speed Automatic'],
    drivetrain: 'All-Wheel Drive',
    yearMin: 2010,
    yearMax: 2017,
    basePrice: 6900,
  },
  {
    make: 'Toyota',
    model: 'Camry',
    trims: ['XLE Hybrid', 'SE Nightshade', 'XSE V6'],
    bodyStyle: 'Hybrid & EV',
    fuelType: 'Hybrid',
    transmissions: ['eCVT Automatic'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2012,
    yearMax: 2018,
    basePrice: 6200,
  },
  {
    make: 'Toyota',
    model: 'Tacoma',
    trims: ['SR5 Access Cab 4x4', 'TRD Off-Road', 'PreRunner V6'],
    bodyStyle: 'Pickup Truck',
    fuelType: '4.0L V6',
    transmissions: ['5-Speed Automatic', '6-Speed Manual'],
    drivetrain: '4WD / 4x4',
    yearMin: 2004,
    yearMax: 2012,
    basePrice: 7800,
  },
  {
    make: 'Honda',
    model: 'CR-V',
    trims: ['EX-L AWD', 'Touring', 'SE AWD'],
    bodyStyle: 'SUV',
    fuelType: '2.4L i-VTEC',
    transmissions: ['Automatic', 'CVT Automatic'],
    drivetrain: 'Real Time AWD',
    yearMin: 2010,
    yearMax: 2016,
    basePrice: 6300,
  },
  {
    make: 'Honda',
    model: 'Accord',
    trims: ['EX-L V6 Coupe', 'Touring Sedan', 'Sport 6-Speed'],
    bodyStyle: 'Coupe',
    fuelType: '3.5L V6',
    transmissions: ['6-Speed Manual', '6-Speed Automatic'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2009,
    yearMax: 2016,
    basePrice: 5400,
  },
  {
    make: 'Ford',
    model: 'F-150',
    trims: ['XLT SuperCrew 4x4', 'Lariat FX4', 'STX Extended Cab'],
    bodyStyle: 'Pickup Truck',
    fuelType: '5.0L V8 / 3.5L EcoBoost',
    transmissions: ['6-Speed Automatic'],
    drivetrain: '4WD / 4x4',
    yearMin: 2006,
    yearMax: 2014,
    basePrice: 7700,
  },
  {
    make: 'Ford',
    model: 'Ranger',
    trims: ['XLT 4x4 SuperCab', 'FX4 Off-Road', 'Sport'],
    bodyStyle: 'Pickup Truck',
    fuelType: '4.0L V6',
    transmissions: ['5-Speed Manual', '5-Speed Automatic'],
    drivetrain: '4WD / 4x4',
    yearMin: 2002,
    yearMax: 2011,
    basePrice: 4650,
  },
  {
    make: 'Subaru',
    model: 'Outback',
    trims: ['3.6R Limited', '2.5i Touring', 'Premium AWD'],
    bodyStyle: 'Wagon',
    fuelType: '2.5L Boxer / 3.6L H6',
    transmissions: ['CVT Automatic', '6-Speed Manual'],
    drivetrain: 'Symmetrical AWD',
    yearMin: 2011,
    yearMax: 2017,
    basePrice: 5800,
  },
  {
    make: 'Subaru',
    model: 'WRX',
    trims: ['Premium Hatchback', 'Limited AWD', 'Base 5-Speed'],
    bodyStyle: 'Hatchback',
    fuelType: '2.5L Turbo Flat-4',
    transmissions: ['5-Speed Manual'],
    drivetrain: 'Symmetrical AWD',
    yearMin: 2008,
    yearMax: 2014,
    basePrice: 7500,
  },
  {
    make: 'Volvo',
    model: 'XC70',
    trims: ['3.2 AWD Premier', 'T6 Platinum', 'Climate Package'],
    bodyStyle: 'Wagon',
    fuelType: '3.2L Inline-6',
    transmissions: ['6-Speed Automatic'],
    drivetrain: 'All-Wheel Drive',
    yearMin: 2009,
    yearMax: 2015,
    basePrice: 5900,
  },
  {
    make: 'Porsche',
    model: 'Cayenne',
    trims: ['S V8 AWD', 'GTS TipTronic', 'Base 3.6L'],
    bodyStyle: 'Luxury Crossover',
    fuelType: '4.8L V8 / 3.6L V6',
    transmissions: ['6-Speed Tiptronic', '8-Speed Tiptronic'],
    drivetrain: 'All-Wheel Drive',
    yearMin: 2006,
    yearMax: 2012,
    basePrice: 8200,
  },
  {
    make: 'Porsche',
    model: 'Boxster',
    trims: ['Base 5-Speed', '2.7L Roadster', 'S 6-Speed'],
    bodyStyle: 'Convertible',
    fuelType: '2.7L Flat-6',
    transmissions: ['5-Speed Manual', '6-Speed Manual'],
    drivetrain: 'Rear-Wheel Drive',
    yearMin: 2000,
    yearMax: 2006,
    basePrice: 8350,
  },
  {
    make: 'Land Rover',
    model: 'Range Rover Sport',
    trims: ['HSE Luxury', 'Supercharged', 'GT Limited'],
    bodyStyle: 'SUV',
    fuelType: '5.0L V8',
    transmissions: ['6-Speed Automatic'],
    drivetrain: '4WD / Terrain Response',
    yearMin: 2008,
    yearMax: 2013,
    basePrice: 7650,
  },
  {
    make: 'Mini',
    model: 'Cooper S',
    trims: ['John Cooper Works', 'Chili Pack', 'Hardtop Turbo'],
    bodyStyle: 'Hatchback',
    fuelType: '1.6L Turbo Inline-4',
    transmissions: ['6-Speed Manual', '6-Speed Automatic'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2007,
    yearMax: 2015,
    basePrice: 4950,
  },
  {
    make: 'Acura',
    model: 'TL',
    trims: ['SH-AWD Technology', 'Type-S', 'Advance Package'],
    bodyStyle: 'Sedan',
    fuelType: '3.7L V6',
    transmissions: ['6-Speed Manual', '6-Speed Automatic'],
    drivetrain: 'SH-AWD',
    yearMin: 2007,
    yearMax: 2014,
    basePrice: 5750,
  },
  {
    make: 'Infiniti',
    model: 'G37',
    trims: ['S Coupe 6MT', 'x AWD Sedan', 'Journey'],
    bodyStyle: 'Coupe',
    fuelType: '3.7L V6',
    transmissions: ['6-Speed Manual', '7-Speed Automatic'],
    drivetrain: 'Rear-Wheel Drive',
    yearMin: 2008,
    yearMax: 2013,
    basePrice: 6650,
  },
  {
    make: 'Mazda',
    model: 'MX-5 Miata',
    trims: ['Grand Touring PRHT', 'Club Sport', 'Touring 6MT'],
    bodyStyle: 'Convertible',
    fuelType: '2.0L Inline-4',
    transmissions: ['6-Speed Manual', '5-Speed Manual'],
    drivetrain: 'Rear-Wheel Drive',
    yearMin: 2006,
    yearMax: 2014,
    basePrice: 7100,
  },
  {
    make: 'Volkswagen',
    model: 'GTI',
    trims: ['Autobahn DSG', 'Driver Edition 6MT', 'SE 4-Door'],
    bodyStyle: 'Hatchback',
    fuelType: '2.0L TSI Turbo',
    transmissions: ['6-Speed DSG', '6-Speed Manual'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2010,
    yearMax: 2016,
    basePrice: 6150,
  },
  {
    make: 'Chevrolet',
    model: 'Silverado 1500',
    trims: ['LT Crew Cab 4x4', 'Z71 Off-Road', 'LS Extended'],
    bodyStyle: 'Pickup Truck',
    fuelType: '5.3L V8',
    transmissions: ['6-Speed Automatic'],
    drivetrain: '4WD / 4x4',
    yearMin: 2007,
    yearMax: 2013,
    basePrice: 7300,
  },
  {
    make: 'Nissan',
    model: 'Leaf',
    trims: ['SL Electric', 'SV Plus', 'S Hatchback'],
    bodyStyle: 'Hybrid & EV',
    fuelType: '100% Electric',
    transmissions: ['Single-Speed Direct Drive'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2015,
    yearMax: 2020,
    basePrice: 5250,
  },
  {
    make: 'Hyundai',
    model: 'Sonata Hybrid',
    trims: ['Limited Ultimate', 'SE Hybrid', 'Blue Trim'],
    bodyStyle: 'Hybrid & EV',
    fuelType: 'Hybrid',
    transmissions: ['6-Speed Automatic'],
    drivetrain: 'Front-Wheel Drive',
    yearMin: 2014,
    yearMax: 2019,
    basePrice: 4850,
  },
  {
    make: 'GMC',
    model: 'Sierra 1500',
    trims: ['SLE Crew Cab 4x4', 'Denali AWD', 'All-Terrain'],
    bodyStyle: 'Pickup Truck',
    fuelType: '5.3L V8 / 6.2L V8',
    transmissions: ['6-Speed Automatic'],
    drivetrain: '4WD / 4x4',
    yearMin: 2007,
    yearMax: 2013,
    basePrice: 7900,
  },
];

function selectImagesForBodyStyle(bodyStyle: VehicleBodyStyle, index: number) {
  let primary = SEDAN_GRAY_IMG;
  if (bodyStyle === 'SUV') {
    primary = index % 2 === 0 ? SUV_WHITE_IMG : HERO_IMG;
  } else if (bodyStyle === 'Luxury Crossover') {
    primary = index % 2 === 0 ? LUX_CROSSOVER_IMG : HERO_IMG;
  } else if (bodyStyle === 'Pickup Truck') {
    primary = PICKUP_BLACK_IMG;
  } else if (bodyStyle === 'Sedan' || bodyStyle === 'Coupe' || bodyStyle === 'Convertible') {
    primary = index % 3 === 0 ? HERO_IMG : SEDAN_GRAY_IMG;
  } else if (bodyStyle === 'Wagon' || bodyStyle === 'Hatchback' || bodyStyle === 'Hybrid & EV') {
    primary = index % 2 === 0 ? SUV_WHITE_IMG : SEDAN_GRAY_IMG;
  }
  return [
    {
      id: `img-${index}-1`,
      url: primary,
      label: 'Exterior Three-Quarter Gallery',
      isPrimary: true,
      sortOrder: 0,
    },
    {
      id: `img-${index}-2`,
      url: INTERIOR_IMG,
      label: 'Cabin & Cockpit Detail',
      isPrimary: false,
      sortOrder: 1,
    },
    {
      id: `img-${index}-3`,
      url: HERO_IMG,
      label: 'Showroom Profile',
      isPrimary: false,
      sortOrder: 2,
    },
  ];
}

export function build100Vehicles(): Vehicle[] {
  const baseTime = 1764700000000;
  const vehicles: Vehicle[] = [];

  for (let i = 0; i < 100; i++) {
    const tpl = CATALOG_TEMPLATES[i % CATALOG_TEMPLATES.length];
    const cycle = Math.floor(i / CATALOG_TEMPLATES.length);

    const yearSpan = Math.max(1, tpl.yearMax - tpl.yearMin + 1);
    const year = tpl.yearMin + ((i * 3 + cycle) % yearSpan);
    const trim = tpl.trims[(i + cycle) % tpl.trims.length];
    const transmission = tpl.transmissions[(i + cycle) % tpl.transmissions.length];
    const [exteriorColor, interiorColor] = COLORS[(i * 5 + cycle) % COLORS.length];
    const location = LOCATIONS[(i * 7 + cycle) % LOCATIONS.length];

    // Strict price range $2,000 to $8,500
    const priceJitter = ((i * 419 + cycle * 613) % 3900) - 2100;
    const rawPrice = Math.round((tpl.basePrice + priceJitter) / 50) * 50;
    const price = Math.max(2000, Math.min(8500, rawPrice));

    const mileage = 28000 + ((100 - (price - 2000) / 80) * 650 + ((i * 1739) % 24000));
    const roundedMileage = Math.round(mileage / 100) * 100;

    const condition: VehicleCondition = 'Fairly Used';
    const featured = i < 8 || i % 11 === 0;
    const createdDate = new Date(baseTime - i * 3600 * 1000 * 5).toISOString();
    const highlight = `${(roundedMileage / 1000).toFixed(0)}k Miles, ${tpl.fuelType}, ${transmission}, ${tpl.drivetrain}`;

    const slugBase = `${year}-${tpl.make}-${tpl.model}-${trim}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    vehicles.push({
      id: `veh-clc-${String(i + 1).padStart(3, '0')}`,
      slug: `${slugBase}-${String(i + 1).padStart(3, '0')}`,
      make: tpl.make,
      model: tpl.model,
      year,
      trim,
      mileage: roundedMileage,
      condition,
      bodyStyle: tpl.bodyStyle,
      fuelType: tpl.fuelType,
      transmission,
      drivetrain: tpl.drivetrain,
      exteriorColor,
      interiorColor,
      doors: tpl.bodyStyle === 'Coupe' || tpl.bodyStyle === 'Convertible' ? 2 : 4,
      seats: tpl.bodyStyle === 'Convertible' ? 2 : tpl.bodyStyle === 'Coupe' ? 4 : 5,
      vin: `CLC${year}${tpl.make.slice(0, 3).toUpperCase()}${String(104800 + i * 37)}`,
      location,
      price,
      availability: 'Available',
      publicationStatus: 'Published',
      featured,
      isSample: false,
      description: `${year} ${tpl.make} ${tpl.model} ${trim} finished in ${exteriorColor} over ${interiorColor}. Highlighted by ${highlight}, clean title documentation, and multi-point Crestline inspection prior to listing.`,
      warrantyInfo: 'Optional third-party powertrain protection summary available upon enquiry.',
      vehicleHistoryInfo: `Odometer verified at ${roundedMileage.toLocaleString('en-US')} miles. Clean US title ready for transfer or export coordination.`,
      inspectionInfo: 'Mechanical, braking, suspension, and fluid diagnostics completed by Crestline Cars.',
      images: selectImagesForBodyStyle(tpl.bodyStyle, i),
      createdAt: createdDate,
      updatedAt: createdDate,
    });
  }

  return vehicles;
}

export function buildSeedDiscounts(): Discount[] {
  const ts = new Date().toISOString();
  const nextYear = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return [
    {
      id: 'disc-first-time',
      code: 'FIRSTDRIVE250',
      title: 'First-Time Buyer Allowance',
      description: '$250 purchase credit for individuals buying their first vehicle with Crestline Cars.',
      type: 'fixed',
      value: 250,
      maxDiscountAmount: 250,
      eligibility: 'First-Time Buyers',
      applicableVehicleIds: [],
      combinable: false,
      expiresAt: nextYear,
      active: true,
      createdAt: ts,
    },
    {
      id: 'disc-hybrid-spring',
      code: 'CRESTLINE5PCT',
      title: 'Curated Collection Savings',
      description: '5% promotional savings (up to $400) on qualifying sedans, hybrids, and crossovers.',
      type: 'percentage',
      value: 5,
      maxDiscountAmount: 400,
      eligibility: 'All Customers',
      applicableVehicleIds: [],
      combinable: false,
      expiresAt: nextYear,
      active: true,
      createdAt: ts,
    },
  ];
}

export function buildDefaultSettings(): WebsiteSettings {
  return {
    businessName: 'Crestline Cars',
    tagline: 'Curated Enthusiast & Daily Driver Vehicles ($2,000 – $8,500)',
    whatsappNumber: '+1 971-519-4697',
    phoneNumber: '+1 971-519-4697',
    email: 'sales@crestlinecars.com',
    address: 'Portland, Oregon · United States (Nationwide & International Export Inquiries)',
    operatingHours: 'Monday – Saturday, 9:00 AM – 6:30 PM PST',
    primaryMarket: 'United States',
    secondaryMarketNotes: 'International export enquiries welcome subject to destination port and shipping availability.',
    externalShippingName: 'Global Auto Logistics Portal (Configurable)',
    externalShippingUrl: 'https://shipping.crestlinecars-partner.example',
    shippingCodeFormatHint: 'CLC-SHIP-XXXX-XXXX',
    shippingInstructions:
      'Once Crestline Cars confirms your payment and assigns your shipping code, open the external shipping partner portal above and enter your shipping code exactly as shown to monitor dispatch and transit.',
    includeShippingInTotal: false,
    showSampleInventoryNotice: false,
  };
}

export function buildDefaultContent(): WebsiteContent {
  return {
    heroHeadline: 'Curated enthusiast & daily-driver vehicles, priced transparently.',
    heroSubheadline:
      'Explore 100 inspected sedans, SUVs, trucks, wagons, and coupes between $2,000 and $8,500. Submit a purchase order with zero online card entry and coordinate directly with our sales desk.',
    promoBannerText: 'First-Time Buyer Credit: Save $250 on your first vehicle order with code FIRSTDRIVE250.',
    promoBannerEnabled: false,
    aboutHeadline: 'Direct automotive sales built on transparent inspection and personal coordination.',
    aboutBody:
      'Crestline Cars serves first-time vehicle buyers, enthusiasts seeking well-kept classics and modern sports sedans, and international buyers looking for inspected US-market vehicles priced between $2,000 and $8,500. Every purchase order is handled personally by our team so you verify availability, payment instructions, and shipping codes directly.',
    purchaseProcessIntro:
      'Our ordering workflow separates vehicle selection from payment and shipping so every buyer receives direct human verification at every milestone.',
    faqs: [
      {
        id: 'faq-1',
        question: 'Does submitting a purchase order charge my card or complete payment?',
        answer:
          'No. Crestline Cars does not process online payments or collect card, bank, gift card, or crypto wallet credentials on this website. Submitting a purchase order generates a unique order number and notifies our sales team so we can provide payment instructions directly via WhatsApp or email.',
      },
      {
        id: 'faq-2',
        question: 'When is a vehicle officially reserved or marked sold?',
        answer:
          'Adding a vehicle to your cart does not reserve it. Once your purchase order is submitted, our team reviews availability, coordinates payment with you, and manually marks payment as confirmed after independent verification.',
      },
      {
        id: 'faq-3',
        question: 'How and when do I receive my shipping code?',
        answer:
          'Shipping codes are only generated or assigned after Crestline Cars has independently verified and confirmed your payment. Once issued, your code appears on your Order Status page alongside the link and instructions for the external shipping website.',
      },
      {
        id: 'faq-4',
        question: 'Are shipping charges included in my cart total?',
        answer:
          'No. Unless explicitly configured and agreed with our team, shipping is arranged separately based on your city, country, and delivery destination.',
      },
      {
        id: 'faq-5',
        question: 'Do you sell to international customers outside the United States?',
        answer:
          'Yes. While our primary market is the United States, international buyers can submit enquiries or purchase orders specifying their country and destination port so our team can confirm export and shipping feasibility.',
      },
    ],
  };
}

export function buildSeedMediaAssets(): UploadedMediaAsset[] {
  const ts = new Date().toISOString();
  return [
    { id: 'media-seed-1', filename: 'hero_crestline_showroom.jpg', url: HERO_IMG, sizeBytes: 245000, mimeType: 'image/jpeg', uploadedAt: ts },
    { id: 'media-seed-2', filename: 'car_compact_hybrid_suv.jpg', url: SUV_WHITE_IMG, sizeBytes: 198000, mimeType: 'image/jpeg', uploadedAt: ts },
    { id: 'media-seed-3', filename: 'car_executive_sedan.jpg', url: SEDAN_GRAY_IMG, sizeBytes: 204000, mimeType: 'image/jpeg', uploadedAt: ts },
    { id: 'media-seed-4', filename: 'car_crew_pickup_truck.jpg', url: PICKUP_BLACK_IMG, sizeBytes: 211000, mimeType: 'image/jpeg', uploadedAt: ts },
    { id: 'media-seed-5', filename: 'car_luxury_crossover_suv.jpg', url: LUX_CROSSOVER_IMG, sizeBytes: 201000, mimeType: 'image/jpeg', uploadedAt: ts },
    { id: 'media-seed-6', filename: 'car_interior_cockpit.jpg', url: INTERIOR_IMG, sizeBytes: 229000, mimeType: 'image/jpeg', uploadedAt: ts },
  ];
}

function isValidDiscountForVehicle(discount: Discount, vehicleId: string, isFirstTimeBuyer: boolean): boolean {
  if (!discount.active) return false;
  if (discount.expiresAt && new Date(discount.expiresAt).getTime() < Date.now()) return false;
  if (discount.eligibility === 'First-Time Buyers' && !isFirstTimeBuyer) return false;
  if (discount.applicableVehicleIds.length > 0 && !discount.applicableVehicleIds.includes(vehicleId)) {
    return false;
  }
  return true;
}

function computeVehicleDiscount(price: number, discount: Discount): number {
  let raw = discount.type === 'percentage' ? Math.round((price * discount.value) / 100) : discount.value;
  if (discount.maxDiscountAmount > 0) {
    raw = Math.min(raw, discount.maxDiscountAmount);
  }
  return Math.max(0, Math.min(raw, price));
}

export function computeOrderTotals(
  vehicles: Vehicle[],
  allDiscounts: Discount[],
  requestedCodes: string[],
  isFirstTimeBuyer: boolean,
): {
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  appliedCodes: string[];
} {
  const normalizedCodes = requestedCodes
    .map((c) => c.trim().toUpperCase())
    .filter((c, i, arr) => Boolean(c) && arr.indexOf(c) === i);

  const selectedDiscounts = allDiscounts.filter(
    (d) => d.active && normalizedCodes.includes(d.code.toUpperCase()),
  );

  const usableDiscounts: Discount[] = [];
  for (const d of selectedDiscounts) {
    if (usableDiscounts.length === 0) {
      usableDiscounts.push(d);
    } else if (d.combinable && usableDiscounts.every((prev) => prev.combinable)) {
      usableDiscounts.push(d);
    }
  }

  const appliedCodeSet = new Set<string>();
  const items: OrderItem[] = vehicles.map((v) => {
    let itemDiscount = 0;
    for (const disc of usableDiscounts) {
      if (isValidDiscountForVehicle(disc, v.id, isFirstTimeBuyer)) {
        const amt = computeVehicleDiscount(v.price - itemDiscount, disc);
        if (amt > 0) {
          itemDiscount += amt;
          appliedCodeSet.add(disc.code);
        }
      }
    }
    itemDiscount = Math.min(itemDiscount, v.price);
    const primaryImage = v.images.find((img) => img.isPrimary)?.url ?? v.images[0]?.url ?? '';
    return {
      vehicleId: v.id,
      make: v.make,
      model: v.model,
      year: v.year,
      trim: v.trim,
      vin: v.vin,
      listedPrice: v.price,
      discountApplied: itemDiscount,
      finalPrice: v.price - itemDiscount,
      imageUrl: primaryImage,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.listedPrice, 0);
  const discountTotal = items.reduce((sum, item) => sum + item.discountApplied, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.finalPrice, 0);

  return {
    items,
    subtotal,
    discountTotal,
    totalAmount,
    appliedCodes: Array.from(appliedCodeSet),
  };
}
