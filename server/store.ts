import fs from 'fs';
import path from 'path';
import type {
  AuditLogEntry,
  DatabaseSchema,
  Discount,
  Vehicle,
  WebsiteContent,
  WebsiteSettings,
} from '../src/types.ts';
import { build100Vehicles } from './vehicles100.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'crestline-db.json');

const HERO_IMG = '/src/assets/images/hero_crestline_showroom_1796129751369.jpg';
const SUV_WHITE_IMG = '/src/assets/images/car_compact_hybrid_suv_1796129751680.jpg';
const SEDAN_GRAY_IMG = '/src/assets/images/car_executive_sedan_1796129751721.jpg';
const PICKUP_BLACK_IMG = '/src/assets/images/car_crew_pickup_truck_1796129752613.jpg';
const LUX_CROSSOVER_IMG = '/src/assets/images/car_luxury_crossover_suv_1796129753862.jpg';
const INTERIOR_IMG = '/src/assets/images/car_interior_cockpit_1796129752999.jpg';

const nowIso = (): string => new Date().toISOString();

function buildSeedDiscounts(): Discount[] {
  const ts = nowIso();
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

function buildDefaultSettings(): WebsiteSettings {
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

function buildDefaultContent(): WebsiteContent {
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

function buildInitialDb(): DatabaseSchema {
  const ts = nowIso();
  const today = ts.slice(0, 10);
  const vehicles: Vehicle[] = build100Vehicles();
  const initialLogs: AuditLogEntry[] = [
    {
      id: 'audit-init-1',
      action: 'Inventory Seeded',
      entityType: 'Vehicle',
      entityId: 'catalog',
      details: 'Initialized Crestline Cars catalog with 100 vehicles priced between $2,000 and $8,500.',
      actor: 'System',
      timestamp: ts,
    },
  ];
  return {
    adminAuth: {},
    vehicles,
    discounts: buildSeedDiscounts(),
    customers: [],
    orders: [],
    enquiries: [],
    auditLogs: initialLogs,
    settings: buildDefaultSettings(),
    content: buildDefaultContent(),
    mediaAssets: [
      {
        id: 'media-seed-1',
        filename: 'hero_crestline_showroom.jpg',
        url: HERO_IMG,
        sizeBytes: 245000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
      {
        id: 'media-seed-2',
        filename: 'car_compact_hybrid_suv.jpg',
        url: SUV_WHITE_IMG,
        sizeBytes: 198000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
      {
        id: 'media-seed-3',
        filename: 'car_executive_sedan.jpg',
        url: SEDAN_GRAY_IMG,
        sizeBytes: 204000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
      {
        id: 'media-seed-4',
        filename: 'car_crew_pickup_truck.jpg',
        url: PICKUP_BLACK_IMG,
        sizeBytes: 211000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
      {
        id: 'media-seed-5',
        filename: 'car_luxury_crossover_suv.jpg',
        url: LUX_CROSSOVER_IMG,
        sizeBytes: 201000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
      {
        id: 'media-seed-6',
        filename: 'car_interior_cockpit.jpg',
        url: INTERIOR_IMG,
        sizeBytes: 229000,
        mimeType: 'image/jpeg',
        uploadedAt: ts,
      },
    ],
    analytics: {
      totalVisits: 1,
      vehicleViews: {},
      dailyVisits: { [today]: 1 },
      topSearchTerms: {},
    },
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirectories();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;

      // Upgrade legacy 8-car seed to the 100-car ($2,000-$8,500) catalog while preserving orders/auth/settings
      const hasLegacySeedOnly =
        parsed.vehicles.length < 50 ||
        parsed.vehicles.every((v) => v.isSample && v.price > 8500);
      if (hasLegacySeedOnly) {
        parsed.vehicles = build100Vehicles();
        parsed.discounts = buildSeedDiscounts();
        parsed.settings.showSampleInventoryNotice = false;
        parsed.settings.tagline = 'Curated Enthusiast & Daily Driver Vehicles ($2,000 – $8,500)';
        parsed.content.heroHeadline = 'Curated enthusiast & daily-driver vehicles, priced transparently.';
        parsed.content.heroSubheadline =
          'Explore 100 inspected sedans, SUVs, trucks, wagons, and coupes between $2,000 and $8,500. Submit a purchase order with zero online card entry and coordinate directly with our sales desk.';
        parsed.content.promoBannerEnabled = false;
        parsed.auditLogs.unshift({
          id: `audit-upgrade-${Date.now()}`,
          action: 'Catalog Upgraded to 100 Vehicles',
          entityType: 'Vehicle',
          entityId: 'catalog',
          details: 'Replaced starter sample listings with 100 vehicles priced between $2,000 and $8,500.',
          actor: 'System',
          timestamp: nowIso(),
        });
        saveDb(parsed);
      }

      cachedDb = parsed;
      return cachedDb;
    } catch {
      const fresh = buildInitialDb();
      saveDb(fresh);
      return fresh;
    }
  }
  const initial = buildInitialDb();
  saveDb(initial);
  return initial;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDirectories();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function recordAudit(
  db: DatabaseSchema,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>,
): void {
  db.auditLogs.unshift({
    ...entry,
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
}
