import type { Vehicle, VehicleBodyStyle, VehicleCondition } from '../src/types.ts';

const HERO_IMG = '/src/assets/images/hero_crestline_showroom_1796129751369.jpg';
const SUV_WHITE_IMG = '/src/assets/images/car_compact_hybrid_suv_1796129751680.jpg';
const SEDAN_GRAY_IMG = '/src/assets/images/car_executive_sedan_1796129751721.jpg';
const PICKUP_BLACK_IMG = '/src/assets/images/car_crew_pickup_truck_1796129752613.jpg';
const LUX_CROSSOVER_IMG = '/src/assets/images/car_luxury_crossover_suv_1796129753862.jpg';
const INTERIOR_IMG = '/src/assets/images/car_interior_cockpit_1796129752999.jpg';

interface VehicleBlueprint {
  make: string;
  model: string;
  trim: string;
  year: number;
  bodyStyle: VehicleBodyStyle;
  fuelType: string;
  transmission: string;
  drivetrain: string;
  mileage: number;
  price: number;
  exteriorColor: string;
  interiorColor: string;
  location: string;
  condition: VehicleCondition;
  highlight: string;
}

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
  let secondary = INTERIOR_IMG;
  if (bodyStyle === 'SUV') {
    primary = index % 2 === 0 ? SUV_WHITE_IMG : HERO_IMG;
    secondary = INTERIOR_IMG;
  } else if (bodyStyle === 'Luxury Crossover') {
    primary = index % 2 === 0 ? LUX_CROSSOVER_IMG : HERO_IMG;
    secondary = INTERIOR_IMG;
  } else if (bodyStyle === 'Pickup Truck') {
    primary = PICKUP_BLACK_IMG;
    secondary = INTERIOR_IMG;
  } else if (bodyStyle === 'Sedan' || bodyStyle === 'Coupe' || bodyStyle === 'Convertible') {
    primary = index % 3 === 0 ? HERO_IMG : SEDAN_GRAY_IMG;
    secondary = INTERIOR_IMG;
  } else if (bodyStyle === 'Wagon' || bodyStyle === 'Hatchback' || bodyStyle === 'Hybrid & EV') {
    primary = index % 2 === 0 ? SUV_WHITE_IMG : SEDAN_GRAY_IMG;
    secondary = INTERIOR_IMG;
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
      url: secondary,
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
  const baseTime = Date.now();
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

    // Realistic mileage proportional to price & age (28k to 118k mi)
    const mileage = 28000 + ((100 - (price - 2000) / 80) * 650 + ((i * 1739) % 24000));
    const roundedMileage = Math.round(mileage / 100) * 100;

    const condition: VehicleCondition = 'Fairly Used';
    const featured = i < 8 || i % 11 === 0;
    const createdDate = new Date(baseTime - i * 3600 * 1000 * 5).toISOString();

    const bp: VehicleBlueprint = {
      make: tpl.make,
      model: tpl.model,
      trim,
      year,
      bodyStyle: tpl.bodyStyle,
      fuelType: tpl.fuelType,
      transmission,
      drivetrain: tpl.drivetrain,
      mileage: roundedMileage,
      price,
      exteriorColor,
      interiorColor,
      location,
      condition,
      highlight: `${(roundedMileage / 1000).toFixed(0)}k Miles, ${tpl.fuelType}, ${transmission}, ${tpl.drivetrain}`,
    };

    const slugBase = `${bp.year}-${bp.make}-${bp.model}-${bp.trim}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    vehicles.push({
      id: `veh-clc-${String(i + 1).padStart(3, '0')}`,
      slug: `${slugBase}-${String(i + 1).padStart(3, '0')}`,
      make: bp.make,
      model: bp.model,
      year: bp.year,
      trim: bp.trim,
      mileage: bp.mileage,
      condition: bp.condition,
      bodyStyle: bp.bodyStyle,
      fuelType: bp.fuelType,
      transmission: bp.transmission,
      drivetrain: bp.drivetrain,
      exteriorColor: bp.exteriorColor,
      interiorColor: bp.interiorColor,
      doors: bp.bodyStyle === 'Coupe' || bp.bodyStyle === 'Convertible' ? 2 : 4,
      seats: bp.bodyStyle === 'Convertible' ? 2 : bp.bodyStyle === 'Coupe' ? 4 : 5,
      vin: `CLC${bp.year}${bp.make.slice(0, 3).toUpperCase()}${String(104800 + i * 37)}`,
      location: bp.location,
      price: bp.price,
      availability: 'Available',
      publicationStatus: 'Published',
      featured,
      isSample: false,
      description: `${bp.year} ${bp.make} ${bp.model} ${bp.trim} finished in ${bp.exteriorColor} over ${bp.interiorColor}. Highlighted by ${bp.highlight}, clean title documentation, and multi-point Crestline inspection prior to listing.`,
      warrantyInfo: 'Optional third-party powertrain protection summary available upon enquiry.',
      vehicleHistoryInfo: `Odometer verified at ${bp.mileage.toLocaleString('en-US')} miles. Clean US title ready for transfer or export coordination.`,
      inspectionInfo: 'Mechanical, braking, suspension, and fluid diagnostics completed by Crestline Cars.',
      images: selectImagesForBodyStyle(bp.bodyStyle, i),
      createdAt: createdDate,
      updatedAt: createdDate,
    });
  }

  return vehicles;
}
