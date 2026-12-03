import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  build100Vehicles,
  buildDefaultContent,
  buildDefaultSettings,
  buildSeedDiscounts,
  buildSeedMediaAssets,
  computeOrderTotals,
} from '../data/catalog100';
import type {
  AuditLogEntry,
  Customer,
  Discount,
  Enquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  UploadedMediaAsset,
  Vehicle,
  WebsiteContent,
  WebsiteSettings,
} from '../types';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function containsProhibitedPaymentCredentials(text: string): boolean {
  const digitsOnly = text.replace(/[\s-]/g, '');
  return /\d{13,19}/.test(digitsOnly);
}

export async function sha256LookupKey(orderNumber: string, email: string): Promise<string> {
  const input = `${orderNumber.trim().toUpperCase()}::${email.trim().toLowerCase()}`;
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizeVehicle(raw: Record<string, unknown>, id: string): Vehicle {
  return {
    id,
    slug: String(raw.slug || id),
    make: String(raw.make || ''),
    model: String(raw.model || ''),
    year: Number(raw.year || 2015),
    trim: String(raw.trim || ''),
    mileage: Number(raw.mileage || 0),
    condition: raw.condition === 'New' ? 'New' : 'Fairly Used',
    bodyStyle: (raw.bodyStyle as Vehicle['bodyStyle']) || 'Sedan',
    fuelType: String(raw.fuelType || 'Gasoline'),
    transmission: String(raw.transmission || 'Automatic'),
    drivetrain: String(raw.drivetrain || 'AWD'),
    exteriorColor: String(raw.exteriorColor || ''),
    interiorColor: String(raw.interiorColor || ''),
    doors: Number(raw.doors || 4),
    seats: Number(raw.seats || 5),
    vin: String(raw.vin || ''),
    location: typeof raw.location === 'string' ? raw.location : undefined,
    price: Number(raw.price || 0),
    availability: (raw.availability as Vehicle['availability']) || 'Available',
    reservedOrderId: typeof raw.reservedOrderId === 'string' ? raw.reservedOrderId : undefined,
    publicationStatus: (raw.publicationStatus as Vehicle['publicationStatus']) || 'Published',
    featured: Boolean(raw.featured),
    isSample: Boolean(raw.isSample),
    description: String(raw.description || ''),
    warrantyInfo: String(raw.warrantyInfo || ''),
    vehicleHistoryInfo: String(raw.vehicleHistoryInfo || ''),
    inspectionInfo: String(raw.inspectionInfo || ''),
    images: Array.isArray(raw.images) ? (raw.images as Vehicle['images']) : [],
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };
}

function normalizeDiscount(raw: Record<string, unknown>, id: string): Discount {
  return {
    id,
    code: String(raw.code || ''),
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    type: raw.type === 'fixed' ? 'fixed' : 'percentage',
    value: Number(raw.value || 0),
    maxDiscountAmount: Number(raw.maxDiscountAmount || 0),
    eligibility: raw.eligibility === 'First-Time Buyers' ? 'First-Time Buyers' : 'All Customers',
    applicableVehicleIds: Array.isArray(raw.applicableVehicleIds) ? (raw.applicableVehicleIds as string[]) : [],
    combinable: Boolean(raw.combinable),
    expiresAt: String(raw.expiresAt || ''),
    active: Boolean(raw.active),
    createdAt: toIsoString(raw.createdAt),
  };
}

function normalizeOrder(raw: Record<string, unknown>, id: string): Order {
  const snap = (raw.customerSnapshot as Record<string, unknown>) || {};
  return {
    id,
    orderNumber: String(raw.orderNumber || ''),
    lookupKey: typeof raw.lookupKey === 'string' ? raw.lookupKey : undefined,
    customerSnapshot: {
      fullName: String(snap.fullName || ''),
      email: String(snap.email || ''),
      phone: String(snap.phone || ''),
      country: String(snap.country || ''),
      city: String(snap.city || ''),
      deliveryDestination: String(snap.deliveryDestination || ''),
    },
    items: Array.isArray(raw.items) ? (raw.items as Order['items']) : [],
    subtotal: Number(raw.subtotal || 0),
    discountTotal: Number(raw.discountTotal || 0),
    totalAmount: Number(raw.totalAmount || 0),
    appliedDiscountCodes: Array.isArray(raw.appliedDiscountCodes) ? (raw.appliedDiscountCodes as string[]) : [],
    contactPreference: (raw.contactPreference as Order['contactPreference']) || 'WhatsApp',
    isFirstTimeBuyer: Boolean(raw.isFirstTimeBuyer),
    customerNotes: String(raw.customerNotes || ''),
    orderStatus: (raw.orderStatus as OrderStatus) || 'Awaiting confirmation',
    paymentStatus: (raw.paymentStatus as PaymentStatus) || 'Awaiting Payment',
    paymentVerifiedAt: typeof raw.paymentVerifiedAt === 'string' ? raw.paymentVerifiedAt : undefined,
    shippingCode: typeof raw.shippingCode === 'string' ? raw.shippingCode : undefined,
    shippingCodeAssignedAt: typeof raw.shippingCodeAssignedAt === 'string' ? raw.shippingCodeAssignedAt : undefined,
    shippingCodeSentAt: typeof raw.shippingCodeSentAt === 'string' ? raw.shippingCodeSentAt : undefined,
    adminNotes: String(raw.adminNotes || ''),
    cancellationReason: typeof raw.cancellationReason === 'string' ? raw.cancellationReason : undefined,
    statusHistory: Array.isArray(raw.statusHistory) ? (raw.statusHistory as Order['statusHistory']) : [],
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };
}

function normalizeEnquiry(raw: Record<string, unknown>, id: string): Enquiry {
  return {
    id,
    customerName: String(raw.customerName || ''),
    email: String(raw.email || ''),
    phone: String(raw.phone || ''),
    country: String(raw.country || ''),
    subject: String(raw.subject || ''),
    vehicleId: typeof raw.vehicleId === 'string' ? raw.vehicleId : undefined,
    vehicleTitle: typeof raw.vehicleTitle === 'string' ? raw.vehicleTitle : undefined,
    orderNumber: typeof raw.orderNumber === 'string' ? raw.orderNumber : undefined,
    channel: (raw.channel as Enquiry['channel']) || 'Contact Form',
    message: String(raw.message || ''),
    status: (raw.status as Enquiry['status']) || 'New',
    assignedAdmin: typeof raw.assignedAdmin === 'string' ? raw.assignedAdmin : undefined,
    adminReplyNote: typeof raw.adminReplyNote === 'string' ? raw.adminReplyNote : undefined,
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };
}

function normalizeSettings(raw: Record<string, unknown>): WebsiteSettings {
  const def = buildDefaultSettings();
  return {
    businessName: String(raw.businessName || def.businessName),
    tagline: String(raw.tagline ?? def.tagline),
    whatsappNumber: String(raw.whatsappNumber || def.whatsappNumber),
    phoneNumber: String(raw.phoneNumber ?? def.phoneNumber),
    email: String(raw.email ?? def.email),
    address: String(raw.address ?? def.address),
    operatingHours: String(raw.operatingHours ?? def.operatingHours),
    primaryMarket: String(raw.primaryMarket ?? def.primaryMarket),
    secondaryMarketNotes: String(raw.secondaryMarketNotes ?? def.secondaryMarketNotes),
    externalShippingName: String(raw.externalShippingName ?? def.externalShippingName),
    externalShippingUrl: String(raw.externalShippingUrl ?? def.externalShippingUrl),
    shippingCodeFormatHint: String(raw.shippingCodeFormatHint ?? def.shippingCodeFormatHint),
    shippingInstructions: String(raw.shippingInstructions ?? def.shippingInstructions),
    includeShippingInTotal: Boolean(raw.includeShippingInTotal ?? def.includeShippingInTotal),
    showSampleInventoryNotice: Boolean(raw.showSampleInventoryNotice ?? def.showSampleInventoryNotice),
  };
}

function normalizeContent(raw: Record<string, unknown>): WebsiteContent {
  const def = buildDefaultContent();
  return {
    heroHeadline: String(raw.heroHeadline || def.heroHeadline),
    heroSubheadline: String(raw.heroSubheadline ?? def.heroSubheadline),
    promoBannerText: String(raw.promoBannerText ?? def.promoBannerText),
    promoBannerEnabled: Boolean(raw.promoBannerEnabled ?? def.promoBannerEnabled),
    aboutHeadline: String(raw.aboutHeadline ?? def.aboutHeadline),
    aboutBody: String(raw.aboutBody ?? def.aboutBody),
    purchaseProcessIntro: String(raw.purchaseProcessIntro ?? def.purchaseProcessIntro),
    faqs: Array.isArray(raw.faqs) ? (raw.faqs as WebsiteContent['faqs']) : def.faqs,
  };
}

// =======================================
// PUBLIC SUBSCRIPTIONS & LOOKUPS
// =======================================

export function subscribePublishedVehicles(
  onData: (vehicles: Vehicle[], fromFirestore: boolean) => void,
): Unsubscribe {
  const q = query(collection(db, 'vehicles'), where('publicationStatus', '==', 'Published'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(build100Vehicles(), false);
        return;
      }
      const list = snapshot.docs
        .map((d) => normalizeVehicle(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'vehicles');
    },
  );
}

export function subscribeActiveDiscounts(onData: (discounts: Discount[]) => void): Unsubscribe {
  const q = query(collection(db, 'discounts'), where('active', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(buildSeedDiscounts());
        return;
      }
      const now = Date.now();
      const list = snapshot.docs
        .map((d) => normalizeDiscount(d.data() as Record<string, unknown>, d.id))
        .filter((d) => !d.expiresAt || new Date(d.expiresAt).getTime() >= now);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'discounts');
    },
  );
}

export function subscribeSettings(onData: (settings: WebsiteSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData(buildDefaultSettings());
        return;
      }
      onData(normalizeSettings(snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/main');
    },
  );
}

export function subscribeContent(onData: (content: WebsiteContent) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'content', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData(buildDefaultContent());
        return;
      }
      onData(normalizeContent(snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'content/main');
    },
  );
}

export interface SubmitOrderInput {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  deliveryDestination: string;
  contactPreference: 'WhatsApp' | 'Email' | 'Phone';
  isFirstTimeBuyer: boolean;
  discountCodes: string[];
  customerNotes: string;
  selectedVehicles: Vehicle[];
  activeDiscounts: Discount[];
}

export async function submitPurchaseOrderToFirestore(input: SubmitOrderInput): Promise<Partial<Order>> {
  const fullName = clampStr(input.fullName, 120);
  const email = clampStr(input.email, 160).toLowerCase();
  const phone = clampStr(input.phone, 50);
  const country = clampStr(input.country, 100);
  const city = clampStr(input.city, 100);
  const deliveryDestination = clampStr(input.deliveryDestination, 200) || `${city}, ${country}`.slice(0, 200) || 'United States';
  const customerNotes = clampStr(input.customerNotes, 1000);

  if (!fullName || !email || !phone || !country || !city) {
    throw new Error('Full name, email, phone number, country, and city are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (containsProhibitedPaymentCredentials(customerNotes)) {
    throw new Error(
      'Do not enter card numbers, bank credentials, or payment details on the website. Payment is arranged directly with our team.',
    );
  }
  if (input.selectedVehicles.length === 0) {
    throw new Error('Please select at least one available vehicle to submit a purchase order.');
  }

  // Verify live Firestore vehicle availability if seeded in Firestore
  const firestoreVehiclesToReserve: string[] = [];
  for (const v of input.selectedVehicles) {
    const vRef = doc(db, 'vehicles', v.id);
    let snap;
    try {
      snap = await getDoc(vRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `vehicles/${v.id}`);
    }
    if (snap.exists()) {
      const live = snap.data() as Record<string, unknown>;
      if (live.publicationStatus !== 'Published' || live.availability !== 'Available') {
        throw new Error(`${v.year} ${v.make} ${v.model} is no longer available (${String(live.availability || 'Unavailable')}).`);
      }
      firestoreVehiclesToReserve.push(v.id);
    }
  }

  const calc = computeOrderTotals(
    input.selectedVehicles,
    input.activeDiscounts,
    input.discountCodes,
    input.isFirstTimeBuyer,
  );

  const year = new Date().getFullYear();
  const randNum = Math.floor(10000 + Math.random() * 90000);
  const orderNumber = `CLC-${year}-${randNum}`;
  const orderId = sanitizeId(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const lookupKey = await sha256LookupKey(orderNumber, email);
  const nowIso = new Date().toISOString();

  const historyEntry = {
    status: 'Awaiting confirmation' as OrderStatus,
    paymentStatus: 'Awaiting Payment' as PaymentStatus,
    note: 'Purchase order submitted by customer. Payment has not been received or verified yet.',
    actor: 'Customer',
    timestamp: nowIso,
  };

  const batch = writeBatch(db);

  batch.set(doc(db, 'orders', orderId), {
    id: orderId,
    orderNumber,
    lookupKey,
    customerSnapshot: {
      fullName,
      email,
      phone,
      country,
      city,
      deliveryDestination,
    },
    items: calc.items,
    subtotal: calc.subtotal,
    discountTotal: calc.discountTotal,
    totalAmount: calc.totalAmount,
    appliedDiscountCodes: calc.appliedCodes,
    contactPreference: input.contactPreference,
    isFirstTimeBuyer: input.isFirstTimeBuyer,
    customerNotes,
    orderStatus: 'Awaiting confirmation',
    paymentStatus: 'Awaiting Payment',
    adminNotes: '',
    statusHistory: [historyEntry],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const buyerFirstName = clampStr(fullName.split(' ')[0] || fullName, 80) || 'Customer';
  batch.set(doc(db, 'order_lookups', lookupKey), {
    orderId,
    orderNumber,
    buyerFirstName,
    deliveryDestination,
    items: calc.items,
    subtotal: calc.subtotal,
    discountTotal: calc.discountTotal,
    totalAmount: calc.totalAmount,
    appliedDiscountCodes: calc.appliedCodes,
    contactPreference: input.contactPreference,
    orderStatus: 'Awaiting confirmation',
    paymentStatus: 'Awaiting Payment',
    statusHistory: [historyEntry],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const vid of firestoreVehiclesToReserve) {
    batch.update(doc(db, 'vehicles', vid), {
      availability: 'Reserved',
      reservedOrderId: orderId,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }

  return {
    id: orderId,
    orderNumber,
    items: calc.items,
    subtotal: calc.subtotal,
    discountTotal: calc.discountTotal,
    totalAmount: calc.totalAmount,
    appliedDiscountCodes: calc.appliedCodes,
    orderStatus: 'Awaiting confirmation',
    paymentStatus: 'Awaiting Payment',
    contactPreference: input.contactPreference,
    customerSnapshot: {
      fullName,
      email,
      phone,
      country,
      city,
      deliveryDestination,
    },
    statusHistory: [historyEntry],
    createdAt: nowIso,
  };
}

export interface LookupResult {
  order: Partial<Order>;
  externalShipping: {
    name: string;
    url: string;
    instructions: string;
  } | null;
}

export async function lookupOrderFromFirestore(
  orderNumber: string,
  email: string,
  settings: WebsiteSettings,
): Promise<LookupResult> {
  const cleanNum = clampStr(orderNumber, 40).toUpperCase();
  const cleanEmail = clampStr(email, 160).toLowerCase();
  if (!cleanNum || !cleanEmail) {
    throw new Error('Please provide both your Order Number and the Email Address used on the order.');
  }

  const lookupKey = await sha256LookupKey(cleanNum, cleanEmail);
  let snap;
  try {
    snap = await getDoc(doc(db, 'order_lookups', lookupKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `order_lookups/${lookupKey}`);
  }

  if (!snap.exists()) {
    throw new Error('No matching order was found for that Order Number and Email Address.');
  }

  const data = snap.data() as Record<string, unknown>;
  const orderStatus = String(data.orderStatus || 'Awaiting confirmation') as OrderStatus;
  const paymentStatus = String(data.paymentStatus || 'Awaiting Payment') as PaymentStatus;

  const paymentConfirmed =
    paymentStatus === 'Payment Confirmed' ||
    orderStatus === 'Payment confirmed' ||
    orderStatus === 'Order confirmed' ||
    orderStatus === 'Shipping code pending' ||
    orderStatus === 'Shipping code assigned';

  const shippingCode = paymentConfirmed && typeof data.shippingCode === 'string' ? data.shippingCode : undefined;
  const shippingCodeAssignedAt =
    paymentConfirmed && typeof data.shippingCodeAssignedAt === 'string' ? data.shippingCodeAssignedAt : undefined;

  return {
    order: {
      id: String(data.orderId || ''),
      orderNumber: String(data.orderNumber || cleanNum),
      items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
      subtotal: Number(data.subtotal || 0),
      discountTotal: Number(data.discountTotal || 0),
      totalAmount: Number(data.totalAmount || 0),
      appliedDiscountCodes: Array.isArray(data.appliedDiscountCodes) ? (data.appliedDiscountCodes as string[]) : [],
      orderStatus,
      paymentStatus,
      paymentVerifiedAt: typeof data.paymentVerifiedAt === 'string' ? data.paymentVerifiedAt : undefined,
      shippingCode,
      shippingCodeAssignedAt,
      contactPreference: (data.contactPreference as Order['contactPreference']) || 'WhatsApp',
      customerSnapshot: {
        fullName: String(data.buyerFirstName || ''),
        email: cleanEmail,
        phone: '',
        country: '',
        city: '',
        deliveryDestination: String(data.deliveryDestination || ''),
      },
      statusHistory: Array.isArray(data.statusHistory) ? (data.statusHistory as Order['statusHistory']) : [],
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    },
    externalShipping:
      paymentConfirmed && shippingCode
        ? {
            name: settings.externalShippingName,
            url: settings.externalShippingUrl,
            instructions: settings.shippingInstructions,
          }
        : null,
  };
}

export async function submitEnquiryToFirestore(payload: {
  customerName: string;
  email: string;
  phone: string;
  country: string;
  subject: string;
  vehicleId?: string;
  vehicleTitle?: string;
  orderNumber?: string;
  message: string;
  channel: 'Contact Form' | 'Vehicle Enquiry' | 'Chatbot' | 'Refund Request';
}): Promise<string> {
  const customerName = clampStr(payload.customerName, 120);
  const email = clampStr(payload.email, 160).toLowerCase();
  const phone = clampStr(payload.phone, 50);
  const country = clampStr(payload.country, 100);
  const subject = clampStr(payload.subject, 160) || 'Vehicle & Purchase Enquiry';
  const message = clampStr(payload.message, 1500);

  if (!customerName || !email || !message) {
    throw new Error('Name, email, and message are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (containsProhibitedPaymentCredentials(message)) {
    throw new Error('For your security, do not submit card numbers or banking credentials through enquiry forms.');
  }

  const enquiryId = sanitizeId(`enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const docPayload: Record<string, unknown> = {
    id: enquiryId,
    customerName,
    email,
    phone,
    country,
    subject,
    channel: payload.channel,
    message,
    status: 'New',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (payload.vehicleId) docPayload.vehicleId = clampStr(payload.vehicleId, 128);
  if (payload.vehicleTitle) docPayload.vehicleTitle = clampStr(payload.vehicleTitle, 160);
  if (payload.orderNumber) docPayload.orderNumber = clampStr(payload.orderNumber, 40);

  try {
    await setDoc(doc(db, 'enquiries', enquiryId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `enquiries/${enquiryId}`);
  }

  return enquiryId;
}

// =======================================
// ADMIN OPERATIONS (Google Auth Verified)
// =======================================

export async function verifyAdminAccess(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified || !email) return false;
  if (email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL) {
    try {
      const adminRef = doc(db, 'admins', uid);
      const snap = await getDoc(adminRef);
      if (!snap.exists()) {
        await setDoc(adminRef, {
          uid,
          email: email.toLowerCase(),
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Admin bootstrap email still passes isAdmin() in firestore.rules
    }
    return true;
  }

  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
  }
}

export async function logAuditToFirestore(
  action: string,
  entityType: AuditLogEntry['entityType'],
  entityId: string,
  details: string,
): Promise<void> {
  const actor = auth.currentUser?.email || 'Administrator';
  const id = sanitizeId(`audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      action: clampStr(action, 120) || 'Admin Action',
      entityType,
      entityId: clampStr(entityId, 128) || 'system',
      details: clampStr(details, 800),
      actor: clampStr(actor, 120),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `auditLogs/${id}`);
  }
}

export interface AdminSnapshotData {
  vehicles: Vehicle[];
  orders: Order[];
  customers: Customer[];
  enquiries: Enquiry[];
  discounts: Discount[];
  settings: WebsiteSettings;
  content: WebsiteContent;
  mediaAssets: UploadedMediaAsset[];
  auditLogs: AuditLogEntry[];
}

export async function fetchAllAdminData(): Promise<AdminSnapshotData> {
  try {
    const [vehSnap, ordSnap, enqSnap, discSnap, setSnap, contSnap, medSnap, audSnap] = await Promise.all([
      getDocs(collection(db, 'vehicles')),
      getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'))),
      getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'))),
      getDocs(collection(db, 'discounts')),
      getDoc(doc(db, 'settings', 'main')),
      getDoc(doc(db, 'content', 'main')),
      getDocs(query(collection(db, 'mediaAssets'), orderBy('uploadedAt', 'desc'))),
      getDocs(query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(200))),
    ]);

    const vehicles = vehSnap.docs
      .map((d) => normalizeVehicle(d.data() as Record<string, unknown>, d.id))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const orders = ordSnap.docs.map((d) => normalizeOrder(d.data() as Record<string, unknown>, d.id));
    const enquiries = enqSnap.docs.map((d) => normalizeEnquiry(d.data() as Record<string, unknown>, d.id));
    const discounts = discSnap.docs.map((d) => normalizeDiscount(d.data() as Record<string, unknown>, d.id));
    const settings = setSnap.exists() ? normalizeSettings(setSnap.data() as Record<string, unknown>) : buildDefaultSettings();
    const content = contSnap.exists() ? normalizeContent(contSnap.data() as Record<string, unknown>) : buildDefaultContent();

    const mediaAssets: UploadedMediaAsset[] = medSnap.docs.map((d) => {
      const r = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        filename: String(r.filename || ''),
        url: String(r.url || ''),
        sizeBytes: Number(r.sizeBytes || 0),
        mimeType: String(r.mimeType || 'image/jpeg'),
        uploadedAt: toIsoString(r.uploadedAt),
      };
    });

    const auditLogs: AuditLogEntry[] = audSnap.docs.map((d) => {
      const r = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        action: String(r.action || ''),
        entityType: (r.entityType as AuditLogEntry['entityType']) || 'Vehicle',
        entityId: String(r.entityId || ''),
        details: String(r.details || ''),
        actor: String(r.actor || ''),
        timestamp: toIsoString(r.timestamp),
      };
    });

    // Derive unique customer directory from orders
    const customerMap = new Map<string, Customer>();
    for (const o of orders) {
      const em = o.customerSnapshot.email.toLowerCase();
      if (!customerMap.has(em)) {
        customerMap.set(em, {
          id: em,
          fullName: o.customerSnapshot.fullName,
          email: o.customerSnapshot.email,
          phone: o.customerSnapshot.phone,
          country: o.customerSnapshot.country,
          city: o.customerSnapshot.city,
          createdAt: o.createdAt,
        });
      }
    }

    return {
      vehicles,
      orders,
      customers: Array.from(customerMap.values()),
      enquiries,
      discounts,
      settings,
      content,
      mediaAssets,
      auditLogs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_collections');
  }
}

export async function seedFirestoreCatalog(forceReseed = false): Promise<{ vehiclesSeeded: number }> {
  try {
    const existingVehSnap = await getDocs(collection(db, 'vehicles'));
    const existingOrdersSnap = await getDocs(collection(db, 'orders'));
    const setSnap = await getDoc(doc(db, 'settings', 'main'));
    const contSnap = await getDoc(doc(db, 'content', 'main'));
    const discSnap = await getDocs(collection(db, 'discounts'));
    const mediaSnap = await getDocs(collection(db, 'mediaAssets'));

    // Determine any vehicle IDs already tied to existing orders so availability stays synced
    const vehicleStateFromOrders = new Map<string, { availability: Vehicle['availability']; orderId: string }>();
    for (const od of existingOrdersSnap.docs) {
      const o = od.data() as Record<string, unknown>;
      const items = Array.isArray(o.items) ? (o.items as Array<{ vehicleId?: string }>) : [];
      const orderStatus = String(o.orderStatus || '');
      const paymentStatus = String(o.paymentStatus || '');
      for (const item of items) {
        if (!item.vehicleId) continue;
        if (paymentStatus === 'Payment Confirmed') {
          vehicleStateFromOrders.set(item.vehicleId, { availability: 'Sold', orderId: od.id });
        } else if (orderStatus !== 'Cancelled' && orderStatus !== 'Refunded') {
          vehicleStateFromOrders.set(item.vehicleId, { availability: 'Reserved', orderId: od.id });
        }
      }
    }

    let vehiclesSeeded = 0;
    if (forceReseed || existingVehSnap.size < 50) {
      const catalog = build100Vehicles();
      const existingIds = new Set(existingVehSnap.docs.map((d) => d.id));
      const toWrite = forceReseed ? catalog : catalog.filter((v) => !existingIds.has(v.id));

      for (let i = 0; i < toWrite.length; i += 400) {
        const chunk = toWrite.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const v of chunk) {
          const orderLink = vehicleStateFromOrders.get(v.id);
          const payload: Record<string, unknown> = {
            id: v.id,
            slug: clampStr(v.slug, 140),
            make: clampStr(v.make, 80),
            model: clampStr(v.model, 80),
            year: Math.round(v.year),
            trim: clampStr(v.trim, 80),
            mileage: Math.round(v.mileage),
            condition: v.condition,
            bodyStyle: v.bodyStyle,
            fuelType: clampStr(v.fuelType, 60),
            transmission: clampStr(v.transmission, 60),
            drivetrain: clampStr(v.drivetrain, 60),
            exteriorColor: clampStr(v.exteriorColor, 60),
            interiorColor: clampStr(v.interiorColor, 60),
            doors: Math.round(v.doors),
            seats: Math.round(v.seats),
            vin: clampStr(v.vin, 40),
            price: Math.round(v.price),
            availability: orderLink ? orderLink.availability : v.availability,
            publicationStatus: v.publicationStatus,
            featured: v.featured,
            isSample: false,
            description: clampStr(v.description, 2500),
            warrantyInfo: clampStr(v.warrantyInfo, 500),
            vehicleHistoryInfo: clampStr(v.vehicleHistoryInfo, 500),
            inspectionInfo: clampStr(v.inspectionInfo, 500),
            images: v.images.slice(0, 20),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (v.location) payload.location = clampStr(v.location, 100);
          if (orderLink) payload.reservedOrderId = orderLink.orderId;
          batch.set(doc(db, 'vehicles', v.id), payload);
        }
        await batch.commit();
        vehiclesSeeded += chunk.length;
      }
    }

    if (!setSnap.exists()) {
      await saveSettingsToFirestore(buildDefaultSettings(), false);
    }
    if (!contSnap.exists()) {
      await saveContentToFirestore(buildDefaultContent(), false);
    }
    if (discSnap.empty) {
      const seeds = buildSeedDiscounts();
      const batch = writeBatch(db);
      for (const d of seeds) {
        batch.set(doc(db, 'discounts', d.id), {
          id: d.id,
          code: d.code,
          title: d.title,
          description: d.description,
          type: d.type,
          value: d.value,
          maxDiscountAmount: d.maxDiscountAmount,
          eligibility: d.eligibility,
          applicableVehicleIds: d.applicableVehicleIds,
          combinable: d.combinable,
          expiresAt: d.expiresAt,
          active: d.active,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    if (mediaSnap.empty) {
      const mediaSeeds = buildSeedMediaAssets();
      const batch = writeBatch(db);
      for (const m of mediaSeeds) {
        batch.set(doc(db, 'mediaAssets', m.id), {
          id: m.id,
          filename: m.filename,
          url: m.url,
          sizeBytes: m.sizeBytes,
          mimeType: m.mimeType,
          uploadedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    if (vehiclesSeeded > 0) {
      await logAuditToFirestore(
        'Inventory Seeded',
        'Vehicle',
        'catalog',
        `Seeded ${vehiclesSeeded} Crestline Cars vehicles ($2,000–$8,500) to Firestore.`,
      );
    }

    return { vehiclesSeeded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'vehicles');
  }
}

export async function createVehicleInFirestore(v: Omit<Vehicle, 'id' | 'slug' | 'createdAt' | 'updatedAt'>): Promise<Vehicle> {
  const make = clampStr(v.make, 80);
  const model = clampStr(v.model, 80);
  const year = Math.round(Number(v.year));
  const price = Math.round(Number(v.price));
  if (!make || !model || !Number.isFinite(year) || year < 1950 || !Number.isFinite(price) || price <= 0) {
    throw new Error('Valid make, model, year, and USD price are required.');
  }

  const id = sanitizeId(`veh-${slugify(make)}-${slugify(model)}-${Date.now().toString(36)}`);
  const slug = clampStr(`${year}-${slugify(make)}-${slugify(model)}-${Math.random().toString(36).slice(2, 6)}`, 140);

  const payload: Record<string, unknown> = {
    id,
    slug,
    make,
    model,
    year,
    trim: clampStr(v.trim, 80) || 'Standard',
    mileage: Math.max(0, Math.round(Number(v.mileage) || 0)),
    condition: v.condition === 'New' ? 'New' : 'Fairly Used',
    bodyStyle: v.bodyStyle || 'SUV',
    fuelType: clampStr(v.fuelType, 60) || 'Gasoline',
    transmission: clampStr(v.transmission, 60) || 'Automatic',
    drivetrain: clampStr(v.drivetrain, 60) || 'AWD',
    exteriorColor: clampStr(v.exteriorColor, 60) || 'Unspecified',
    interiorColor: clampStr(v.interiorColor, 60) || 'Unspecified',
    doors: Math.max(1, Math.min(6, Math.round(Number(v.doors) || 4))),
    seats: Math.max(1, Math.min(12, Math.round(Number(v.seats) || 5))),
    vin: clampStr(v.vin, 40) || 'Provided upon enquiry',
    price,
    availability: v.availability || 'Available',
    publicationStatus: v.publicationStatus || 'Published',
    featured: Boolean(v.featured),
    isSample: Boolean(v.isSample),
    description: clampStr(v.description, 2500),
    warrantyInfo: clampStr(v.warrantyInfo, 500),
    vehicleHistoryInfo: clampStr(v.vehicleHistoryInfo, 500),
    inspectionInfo: clampStr(v.inspectionInfo, 500),
    images: (v.images || []).slice(0, 20),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (v.location) payload.location = clampStr(v.location, 100);

  try {
    await setDoc(doc(db, 'vehicles', id), payload);
    await logAuditToFirestore('Vehicle Created', 'Vehicle', id, `Added ${year} ${make} ${model} ($${price.toLocaleString()}).`);
    const nowIso = new Date().toISOString();
    return {
      ...(payload as unknown as Vehicle),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `vehicles/${id}`);
  }
}

export async function updateVehicleInFirestore(
  vehicleId: string,
  patch: Partial<Vehicle>,
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.make !== undefined) cleanPatch.make = clampStr(patch.make, 80);
  if (patch.model !== undefined) cleanPatch.model = clampStr(patch.model, 80);
  if (patch.year !== undefined) cleanPatch.year = Math.round(Number(patch.year));
  if (patch.trim !== undefined) cleanPatch.trim = clampStr(patch.trim, 80);
  if (patch.mileage !== undefined) cleanPatch.mileage = Math.max(0, Math.round(Number(patch.mileage)));
  if (patch.condition !== undefined) cleanPatch.condition = patch.condition;
  if (patch.bodyStyle !== undefined) cleanPatch.bodyStyle = patch.bodyStyle;
  if (patch.fuelType !== undefined) cleanPatch.fuelType = clampStr(patch.fuelType, 60);
  if (patch.transmission !== undefined) cleanPatch.transmission = clampStr(patch.transmission, 60);
  if (patch.drivetrain !== undefined) cleanPatch.drivetrain = clampStr(patch.drivetrain, 60);
  if (patch.exteriorColor !== undefined) cleanPatch.exteriorColor = clampStr(patch.exteriorColor, 60);
  if (patch.interiorColor !== undefined) cleanPatch.interiorColor = clampStr(patch.interiorColor, 60);
  if (patch.doors !== undefined) cleanPatch.doors = Math.round(Number(patch.doors));
  if (patch.seats !== undefined) cleanPatch.seats = Math.round(Number(patch.seats));
  if (patch.vin !== undefined) cleanPatch.vin = clampStr(patch.vin, 40);
  if (patch.location !== undefined) cleanPatch.location = clampStr(patch.location, 100);
  if (patch.price !== undefined) cleanPatch.price = Math.round(Number(patch.price));
  if (patch.availability !== undefined) cleanPatch.availability = patch.availability;
  if (patch.publicationStatus !== undefined) cleanPatch.publicationStatus = patch.publicationStatus;
  if (patch.featured !== undefined) cleanPatch.featured = Boolean(patch.featured);
  if (patch.isSample !== undefined) cleanPatch.isSample = Boolean(patch.isSample);
  if (patch.description !== undefined) cleanPatch.description = clampStr(patch.description, 2500);
  if (patch.warrantyInfo !== undefined) cleanPatch.warrantyInfo = clampStr(patch.warrantyInfo, 500);
  if (patch.vehicleHistoryInfo !== undefined) cleanPatch.vehicleHistoryInfo = clampStr(patch.vehicleHistoryInfo, 500);
  if (patch.inspectionInfo !== undefined) cleanPatch.inspectionInfo = clampStr(patch.inspectionInfo, 500);
  if (patch.images !== undefined) cleanPatch.images = patch.images.slice(0, 20);

  try {
    await updateDoc(doc(db, 'vehicles', vehicleId), cleanPatch);
    await logAuditToFirestore('Vehicle Updated', 'Vehicle', vehicleId, `Updated vehicle ${vehicleId}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vehicles/${vehicleId}`);
  }
}

export async function deleteVehicleInFirestore(v: Vehicle, activeOrders: Order[]): Promise<void> {
  const linked = activeOrders.find(
    (o) => o.items.some((i) => i.vehicleId === v.id) && !['Cancelled', 'Refunded'].includes(o.orderStatus),
  );
  if (linked) {
    throw new Error(`Cannot delete vehicle linked to active order ${linked.orderNumber}. Archive or unpublish it instead.`);
  }
  try {
    await deleteDoc(doc(db, 'vehicles', v.id));
    await logAuditToFirestore('Vehicle Deleted', 'Vehicle', v.id, `Deleted ${v.year} ${v.make} ${v.model}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vehicles/${v.id}`);
  }
}

export async function updateOrderInFirestore(
  order: Order,
  updates: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
    adminNotes?: string;
    note?: string;
  },
): Promise<void> {
  const nowIso = new Date().toISOString();
  const nextPaymentStatus = updates.paymentStatus ?? order.paymentStatus;
  let nextOrderStatus = updates.orderStatus ?? order.orderStatus;
  const adminNotes = updates.adminNotes !== undefined ? clampStr(updates.adminNotes, 1500) : order.adminNotes;
  const note = clampStr(updates.note, 400) || 'Order record updated by administrator.';

  let paymentVerifiedAt = order.paymentVerifiedAt;
  if (nextPaymentStatus === 'Payment Confirmed' && !paymentVerifiedAt) {
    paymentVerifiedAt = nowIso;
    if (!updates.orderStatus) {
      nextOrderStatus = 'Payment confirmed';
    }
  }

  const nextHistory = [
    ...order.statusHistory,
    {
      status: nextOrderStatus,
      paymentStatus: nextPaymentStatus,
      note,
      actor: auth.currentUser?.email || 'Administrator',
      timestamp: nowIso,
    },
  ].slice(-50);

  const batch = writeBatch(db);
  const orderPatch: Record<string, unknown> = {
    orderStatus: nextOrderStatus,
    paymentStatus: nextPaymentStatus,
    adminNotes,
    statusHistory: nextHistory,
    updatedAt: serverTimestamp(),
  };
  if (paymentVerifiedAt) orderPatch.paymentVerifiedAt = paymentVerifiedAt;
  batch.update(doc(db, 'orders', order.id), orderPatch);

  const lookupKey = order.lookupKey || (await sha256LookupKey(order.orderNumber, order.customerSnapshot.email));
  const lookupRef = doc(db, 'order_lookups', lookupKey);
  const lookupPatch: Record<string, unknown> = {
    orderStatus: nextOrderStatus,
    paymentStatus: nextPaymentStatus,
    statusHistory: nextHistory,
    updatedAt: serverTimestamp(),
  };
  if (paymentVerifiedAt) lookupPatch.paymentVerifiedAt = paymentVerifiedAt;
  batch.update(lookupRef, lookupPatch);

  // Sync linked vehicle availability
  for (const item of order.items) {
    const vRef = doc(db, 'vehicles', item.vehicleId);
    const vSnap = await getDoc(vRef);
    if (!vSnap.exists()) continue;
    if (nextPaymentStatus === 'Payment Confirmed') {
      batch.update(vRef, {
        availability: 'Sold',
        updatedAt: serverTimestamp(),
      });
    } else if (nextOrderStatus === 'Cancelled' || nextOrderStatus === 'Refunded') {
      batch.update(vRef, {
        availability: 'Available',
        reservedOrderId: deleteField(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    await logAuditToFirestore(
      'Order Status Updated',
      'Order',
      order.orderNumber,
      `Order ${order.orderNumber} -> Status: ${nextOrderStatus}, Payment: ${nextPaymentStatus}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

function generateShippingCodeString(existingOrders: Order[]): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    let part1 = '';
    let part2 = '';
    for (let i = 0; i < 4; i++) {
      part1 += chars[Math.floor(Math.random() * chars.length)];
      part2 += chars[Math.floor(Math.random() * chars.length)];
    }
    code = `CLC-SHIP-${part1}-${part2}`;
  } while (existingOrders.some((o) => o.shippingCode === code));
  return code;
}

export async function assignShippingCodeInFirestore(
  order: Order,
  allOrders: Order[],
  settings: WebsiteSettings,
  customCode?: string,
  markSent = true,
): Promise<string> {
  if (order.paymentStatus !== 'Payment Confirmed') {
    throw new Error(
      'Payment must be verified and marked "Payment Confirmed" before a shipping code can be generated or assigned.',
    );
  }

  const code = clampStr(customCode || '', 60).toUpperCase() || generateShippingCodeString(allOrders);
  const nowIso = new Date().toISOString();
  const nextHistory = [
    ...order.statusHistory,
    {
      status: 'Shipping code assigned' as OrderStatus,
      paymentStatus: order.paymentStatus,
      note: `Shipping code ${code} assigned${markSent ? ' and marked sent to customer' : ''}. External portal: ${settings.externalShippingName}.`,
      actor: auth.currentUser?.email || 'Administrator',
      timestamp: nowIso,
    },
  ].slice(-50);

  const batch = writeBatch(db);
  const orderPatch: Record<string, unknown> = {
    shippingCode: code,
    shippingCodeAssignedAt: nowIso,
    orderStatus: 'Shipping code assigned',
    statusHistory: nextHistory,
    updatedAt: serverTimestamp(),
  };
  if (markSent) orderPatch.shippingCodeSentAt = nowIso;
  batch.update(doc(db, 'orders', order.id), orderPatch);

  const lookupKey = order.lookupKey || (await sha256LookupKey(order.orderNumber, order.customerSnapshot.email));
  batch.update(doc(db, 'order_lookups', lookupKey), {
    shippingCode: code,
    shippingCodeAssignedAt: nowIso,
    orderStatus: 'Shipping code assigned',
    statusHistory: nextHistory,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    await logAuditToFirestore('Shipping Code Assigned', 'ShippingCode', order.orderNumber, `Assigned shipping code ${code} to order ${order.orderNumber}.`);
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateEnquiryInFirestore(
  enquiryId: string,
  updates: { status?: Enquiry['status']; assignedAdmin?: string; adminReplyNote?: string },
): Promise<void> {
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status) patch.status = updates.status;
  if (updates.assignedAdmin !== undefined) patch.assignedAdmin = clampStr(updates.assignedAdmin, 80);
  if (updates.adminReplyNote !== undefined) patch.adminReplyNote = clampStr(updates.adminReplyNote, 1000);

  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), patch);
    await logAuditToFirestore('Enquiry Updated', 'Enquiry', enquiryId, `Enquiry ${enquiryId} marked ${updates.status || 'updated'}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${enquiryId}`);
  }
}

export async function createDiscountInFirestore(input: {
  code: string;
  title: string;
  description: string;
  type: 'fixed' | 'percentage';
  value: number;
  maxDiscountAmount: number;
  eligibility: 'All Customers' | 'First-Time Buyers';
  combinable: boolean;
  expiresAt: string;
}): Promise<void> {
  const code = clampStr(input.code, 32).toUpperCase();
  const title = clampStr(input.title, 100);
  if (!code || !title) {
    throw new Error('Discount code and title are required.');
  }
  const id = sanitizeId(`disc-${Date.now()}`);
  const payload: Record<string, unknown> = {
    id,
    code,
    title,
    description: clampStr(input.description, 400),
    type: input.type === 'fixed' ? 'fixed' : 'percentage',
    value: Math.max(0, Number(input.value) || 0),
    maxDiscountAmount: Math.max(0, Number(input.maxDiscountAmount) || 0),
    eligibility: input.eligibility === 'First-Time Buyers' ? 'First-Time Buyers' : 'All Customers',
    applicableVehicleIds: [],
    combinable: Boolean(input.combinable),
    expiresAt: clampStr(input.expiresAt, 30),
    active: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'discounts', id), payload);
    await logAuditToFirestore('Discount Created', 'Discount', code, `Created promotional offer ${code} (${title}).`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `discounts/${id}`);
  }
}

export async function updateDiscountInFirestore(
  discountId: string,
  patch: Partial<Discount>,
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {};
  if (patch.active !== undefined) cleanPatch.active = Boolean(patch.active);
  if (patch.title !== undefined) cleanPatch.title = clampStr(patch.title, 100);
  if (patch.description !== undefined) cleanPatch.description = clampStr(patch.description, 400);
  if (patch.code !== undefined) cleanPatch.code = clampStr(patch.code, 32).toUpperCase();

  try {
    await updateDoc(doc(db, 'discounts', discountId), cleanPatch);
    await logAuditToFirestore('Discount Updated', 'Discount', discountId, `Updated promotional offer ${discountId}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `discounts/${discountId}`);
  }
}

export async function deleteDiscountInFirestore(discount: Discount): Promise<void> {
  try {
    await deleteDoc(doc(db, 'discounts', discount.id));
    await logAuditToFirestore('Discount Deleted', 'Discount', discount.code, `Deleted promotional offer ${discount.code}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `discounts/${discount.id}`);
  }
}

export async function saveSettingsToFirestore(settings: WebsiteSettings, writeAudit = true): Promise<void> {
  const payload = {
    businessName: clampStr(settings.businessName, 100) || 'Crestline Cars',
    tagline: clampStr(settings.tagline, 200),
    whatsappNumber: clampStr(settings.whatsappNumber, 40) || '+1 971-519-4697',
    phoneNumber: clampStr(settings.phoneNumber, 40),
    email: clampStr(settings.email, 160),
    address: clampStr(settings.address, 250),
    operatingHours: clampStr(settings.operatingHours, 120),
    primaryMarket: clampStr(settings.primaryMarket, 80),
    secondaryMarketNotes: clampStr(settings.secondaryMarketNotes, 300),
    externalShippingName: clampStr(settings.externalShippingName, 120),
    externalShippingUrl: clampStr(settings.externalShippingUrl, 250),
    shippingCodeFormatHint: clampStr(settings.shippingCodeFormatHint, 60),
    shippingInstructions: clampStr(settings.shippingInstructions, 600),
    includeShippingInTotal: Boolean(settings.includeShippingInTotal),
    showSampleInventoryNotice: Boolean(settings.showSampleInventoryNotice),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'main'), payload);
    if (writeAudit) {
      await logAuditToFirestore(
        'Website Settings Updated',
        'Settings',
        'main',
        `Updated contact/shipping configuration (WhatsApp: ${payload.whatsappNumber}).`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/main');
  }
}

export async function saveContentToFirestore(content: WebsiteContent, writeAudit = true): Promise<void> {
  const payload = {
    heroHeadline: clampStr(content.heroHeadline, 200) || 'Crestline Cars',
    heroSubheadline: clampStr(content.heroSubheadline, 600),
    promoBannerText: clampStr(content.promoBannerText, 200),
    promoBannerEnabled: Boolean(content.promoBannerEnabled),
    aboutHeadline: clampStr(content.aboutHeadline, 240),
    aboutBody: clampStr(content.aboutBody, 2000),
    purchaseProcessIntro: clampStr(content.purchaseProcessIntro, 600),
    faqs: (content.faqs || []).slice(0, 30),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'content', 'main'), payload);
    if (writeAudit) {
      await logAuditToFirestore('Website Content Updated', 'Content', 'main', 'Updated storefront copy & FAQs.');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'content/main');
  }
}

export async function saveMediaAssetToFirestore(
  filename: string,
  dataUrl: string,
  mimeType: string,
): Promise<UploadedMediaAsset> {
  if (dataUrl.length > 580000) {
    throw new Error('Compressed image exceeds Firestore asset limit. Please use a smaller image.');
  }
  const id = sanitizeId(`media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const cleanName = clampStr(filename, 160) || 'vehicle-image.jpg';
  const sizeBytes = Math.min(580000, Math.round(dataUrl.length * 0.75));

  try {
    await setDoc(doc(db, 'mediaAssets', id), {
      id,
      filename: cleanName,
      url: dataUrl,
      sizeBytes,
      mimeType: clampStr(mimeType, 40) || 'image/jpeg',
      uploadedAt: serverTimestamp(),
    });
    await logAuditToFirestore('Image Uploaded', 'Media', id, `Uploaded ${cleanName} (${Math.round(sizeBytes / 1024)} KB).`);
    return {
      id,
      filename: cleanName,
      url: dataUrl,
      sizeBytes,
      mimeType,
      uploadedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${id}`);
  }
}

export async function deleteMediaAssetInFirestore(asset: UploadedMediaAsset): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaAssets', asset.id));
    await logAuditToFirestore('Image Deleted', 'Media', asset.id, `Removed media asset ${asset.filename}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${asset.id}`);
  }
}
