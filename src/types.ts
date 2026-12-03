export type VehicleCondition = 'New' | 'Fairly Used';

export type VehicleBodyStyle =
  | 'SUV'
  | 'Sedan'
  | 'Pickup Truck'
  | 'Luxury Crossover'
  | 'Hybrid & EV'
  | 'Coupe'
  | 'Wagon'
  | 'Convertible'
  | 'Hatchback';

export type VehicleAvailability = 'Available' | 'Reserved' | 'Sold';

export type VehiclePublicationStatus = 'Published' | 'Draft' | 'Archived';

export interface VehicleImage {
  id: string;
  url: string;
  label: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Vehicle {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  mileage: number;
  condition: VehicleCondition;
  bodyStyle: VehicleBodyStyle;
  fuelType: string;
  transmission: string;
  drivetrain: string;
  exteriorColor: string;
  interiorColor: string;
  doors: number;
  seats: number;
  vin: string;
  location?: string;
  price: number;
  availability: VehicleAvailability;
  reservedOrderId?: string;
  publicationStatus: VehiclePublicationStatus;
  featured: boolean;
  isSample: boolean;
  description: string;
  warrantyInfo: string;
  vehicleHistoryInfo: string;
  inspectionInfo: string;
  images: VehicleImage[];
  createdAt: string;
  updatedAt: string;
}

export type DiscountType = 'percentage' | 'fixed';
export type DiscountEligibility = 'All Customers' | 'First-Time Buyers';

export interface Discount {
  id: string;
  code: string;
  title: string;
  description: string;
  type: DiscountType;
  value: number;
  maxDiscountAmount: number;
  eligibility: DiscountEligibility;
  applicableVehicleIds: string[];
  combinable: boolean;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  createdAt: string;
}

export type OrderStatus =
  | 'Awaiting confirmation'
  | 'Awaiting payment'
  | 'Payment under review'
  | 'Payment confirmed'
  | 'Order confirmed'
  | 'Shipping code pending'
  | 'Shipping code assigned'
  | 'Cancelled'
  | 'Refund requested'
  | 'Refund approved'
  | 'Refunded';

export type PaymentStatus =
  | 'Awaiting Payment'
  | 'Payment Under Review'
  | 'Payment Confirmed'
  | 'Refund Requested'
  | 'Refund Approved'
  | 'Refunded';

export interface OrderItem {
  vehicleId: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  vin: string;
  listedPrice: number;
  discountApplied: number;
  finalPrice: number;
  imageUrl: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  note: string;
  actor: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  lookupKey?: string;
  customerId?: string;
  customerSnapshot: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
    city: string;
    deliveryDestination: string;
  };
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  appliedDiscountCodes: string[];
  contactPreference: 'WhatsApp' | 'Email' | 'Phone';
  isFirstTimeBuyer: boolean;
  customerNotes: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentVerifiedAt?: string;
  shippingCode?: string;
  shippingCodeAssignedAt?: string;
  shippingCodeSentAt?: string;
  adminNotes: string;
  cancellationReason?: string;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type EnquiryStatus = 'New' | 'In Progress' | 'Resolved';

export interface Enquiry {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  country: string;
  subject: string;
  vehicleId?: string;
  vehicleTitle?: string;
  orderNumber?: string;
  channel: 'Contact Form' | 'Vehicle Enquiry' | 'Chatbot' | 'Refund Request';
  message: string;
  status: EnquiryStatus;
  assignedAdmin?: string;
  adminReplyNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: 'Vehicle' | 'Order' | 'ShippingCode' | 'Discount' | 'Enquiry' | 'Settings' | 'Content' | 'Media' | 'Auth';
  entityId: string;
  details: string;
  actor: string;
  timestamp: string;
}

export interface WebsiteSettings {
  businessName: string;
  tagline: string;
  whatsappNumber: string;
  phoneNumber: string;
  email: string;
  address: string;
  operatingHours: string;
  primaryMarket: string;
  secondaryMarketNotes: string;
  externalShippingName: string;
  externalShippingUrl: string;
  shippingCodeFormatHint: string;
  shippingInstructions: string;
  includeShippingInTotal: boolean;
  showSampleInventoryNotice: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface WebsiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  promoBannerText: string;
  promoBannerEnabled: boolean;
  aboutHeadline: string;
  aboutBody: string;
  purchaseProcessIntro: string;
  faqs: FaqItem[];
}

export interface UploadedMediaAsset {
  id: string;
  filename: string;
  url: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
}

export interface VisitorStats {
  totalVisits: number;
  vehicleViews: Record<string, number>;
  dailyVisits: Record<string, number>;
  topSearchTerms: Record<string, number>;
}

export interface DatabaseSchema {
  adminAuth: {
    passwordHash?: string;
    passwordSalt?: string;
    claimedAt?: string;
  };
  vehicles: Vehicle[];
  discounts: Discount[];
  customers: Customer[];
  orders: Order[];
  enquiries: Enquiry[];
  auditLogs: AuditLogEntry[];
  settings: WebsiteSettings;
  content: WebsiteContent;
  mediaAssets: UploadedMediaAsset[];
  analytics: VisitorStats;
}
