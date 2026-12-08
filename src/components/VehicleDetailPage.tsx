import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Maximize2,
  MessageCircle,
  Share2,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { Discount, Vehicle, WebsiteSettings } from '../types';
import {
  buildWhatsAppUrl,
  formatMileage,
  formatUSD,
  getBestAutoDiscountForVehicle,
} from '../utils/format';
import { VehicleCard } from './VehicleCard';

interface VehicleDetailPageProps {
  vehicle: Vehicle;
  allVehicles: Vehicle[];
  discounts: Discount[];
  settings: WebsiteSettings;
  cartIds: string[];
  compareIds: string[];
  onNavigateUrl: (url: string) => void;
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBuyNow: (vehicle: Vehicle) => void;
  onToggleCompare: (vehicle: Vehicle) => void;
  onOpenChatbotWithVehicle: (vehicle: Vehicle) => void;
  onSubmitEnquiry: (payload: {
    customerName: string;
    email: string;
    phone: string;
    country: string;
    subject: string;
    vehicleId: string;
    message: string;
    channel: 'Vehicle Enquiry';
  }) => Promise<void>;
}

export function VehicleDetailPage({
  vehicle,
  allVehicles,
  discounts,
  settings,
  cartIds,
  compareIds,
  onNavigateUrl,
  onViewDetails,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onOpenChatbotWithVehicle,
  onSubmitEnquiry,
}: VehicleDetailPageProps) {
  const sortedImages = [...vehicle.images].sort((a, b) => a.sortOrder - b.sortOrder);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryEmail, setEnquiryEmail] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquiryCountry, setEnquiryCountry] = useState('United States');
  const [enquiryMessage, setEnquiryMessage] = useState(
    `Hello Crestline Cars, I would like more details about the ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.trim}).`,
  );
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');
  const [enquirySent, setEnquirySent] = useState(false);

  const inCart = cartIds.includes(vehicle.id);
  const inCompare = compareIds.includes(vehicle.id);
  const { discountedPrice, savings, appliedDiscount } = getBestAutoDiscountForVehicle(vehicle, discounts);
  const isAvailable = vehicle.availability === 'Available' && vehicle.publicationStatus === 'Published';
  const activeImg = sortedImages[selectedIdx] || sortedImages[0];

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateUrl(url);
  };

  useEffect(() => {
    setSelectedIdx(0);
  }, [vehicle.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && sortedImages.length > 1) {
        setSelectedIdx((prev) => (prev + 1) % sortedImages.length);
      }
      if (e.key === 'ArrowLeft' && sortedImages.length > 1) {
        setSelectedIdx((prev) => (prev - 1 + sortedImages.length) % sortedImages.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, sortedImages.length]);

  const relatedVehicles = useMemo(() => {
    const pool = allVehicles.filter(
      (v) => v.id !== vehicle.id && v.publicationStatus === 'Published' && v.availability === 'Available',
    );
    const sameStyle = pool.filter((v) => v.bodyStyle === vehicle.bodyStyle || v.make === vehicle.make);
    return (sameStyle.length >= 4 ? sameStyle : pool).slice(0, 4);
  }, [allVehicles, vehicle.id, vehicle.bodyStyle, vehicle.make]);

  const categoryHref =
    vehicle.bodyStyle === 'SUV' || vehicle.bodyStyle === 'Luxury Crossover'
      ? '/cars/suvs-for-sale'
      : vehicle.bodyStyle === 'Sedan'
      ? '/cars/sedans-for-sale'
      : vehicle.bodyStyle === 'Pickup Truck'
      ? '/cars/pickup-trucks-for-sale'
      : vehicle.bodyStyle === 'Hybrid & EV'
      ? '/cars/hybrids-for-sale'
      : '/vehicles';

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/vehicles/${vehicle.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setShareCopied(false);
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryError('');
    setEnquiryBusy(true);
    try {
      await onSubmitEnquiry({
        customerName: enquiryName,
        email: enquiryEmail,
        phone: enquiryPhone,
        country: enquiryCountry,
        subject: `Vehicle Enquiry: ${vehicle.year} ${vehicle.make} ${vehicle.model}`,
        vehicleId: vehicle.id,
        message: enquiryMessage,
        channel: 'Vehicle Enquiry',
      });
      setEnquirySent(true);
    } catch (err) {
      setEnquiryError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setEnquiryBusy(false);
    }
  };

  const whatsappText = `Hello Crestline Cars, I am interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} (Listed at ${formatUSD(discountedPrice)}). Could you confirm availability and purchase details?`;

  const specs: Array<{ label: string; value: string }> = [
    { label: 'Make', value: vehicle.make },
    { label: 'Model', value: vehicle.model },
    { label: 'Model Year', value: String(vehicle.year) },
    { label: 'Trim / Variant', value: vehicle.trim || 'Standard' },
    { label: 'Mileage', value: formatMileage(vehicle.mileage) },
    { label: 'Condition', value: vehicle.condition },
    { label: 'Body Style', value: vehicle.bodyStyle },
    { label: 'Engine & Fuel', value: vehicle.fuelType },
    { label: 'Transmission', value: vehicle.transmission },
    { label: 'Drivetrain', value: vehicle.drivetrain },
    { label: 'Exterior Color', value: vehicle.exteriorColor },
    { label: 'Interior Color', value: vehicle.interiorColor },
    { label: 'Doors / Seats', value: `${vehicle.doors} doors · ${vehicle.seats} seats` },
    { label: 'VIN / Reference', value: vehicle.vin },
  ];

  const fullVehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`.trim();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div>
        {/* Semantic Crawlable Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#52575E]">
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#101214] hover:underline">
              Home
            </a>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <a href="/vehicles" onClick={(e) => handleLink(e, '/vehicles')} className="inline-flex items-center gap-1 hover:text-[#101214] hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inventory</span>
            </a>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <a href={categoryHref} onClick={(e) => handleLink(e, categoryHref)} className="hover:text-[#101214] hover:underline">
              {vehicle.bodyStyle}
            </a>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-medium text-[#101214]">{fullVehicleTitle}</span>
          </nav>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {shareCopied ? <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" /> : <Share2 className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{shareCopied ? 'Link Copied' : 'Share Listing'}</span>
          </button>
        </div>

        {/* Main Split: Gallery Left + Contiguous Purchase Module Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Image Gallery + Full Specs */}
          <div className="lg:col-span-7 space-y-8">
            <div className="bg-white border border-[#E2E2DF] rounded-xl overflow-hidden">
              <div className="relative aspect-[4/3] w-full bg-[#EFEFED]">
                {activeImg ? (
                  <img
                    src={activeImg.url}
                    alt={`${fullVehicleTitle} — ${activeImg.label} at Crestline Cars`}
                    width={960}
                    height={720}
                    fetchPriority="high"
                    decoding="sync"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center text-[#52575E] gap-2">
                    <Car className="w-10 h-10 opacity-50" aria-hidden="true" />
                    <span className="text-sm">No image uploaded</span>
                  </div>
                )}

                {activeImg && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Open full-screen gallery"
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111315]/85 text-white text-xs font-medium hover:bg-[#111315] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Full Screen</span>
                  </button>
                )}

                {sortedImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() => setSelectedIdx((prev) => (prev - 1 + sortedImages.length) % sortedImages.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-white/90 text-[#111315] border border-[#E2E2DF] hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() => setSelectedIdx((prev) => (prev + 1) % sortedImages.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-white/90 text-[#111315] border border-[#E2E2DF] hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              {sortedImages.length > 0 && (
                <div className="p-3 bg-white border-t border-[#EFEFED] flex items-center gap-3 overflow-x-auto">
                  {sortedImages.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      aria-label={`Show photo ${idx + 1}: ${img.label}`}
                      onClick={() => setSelectedIdx(idx)}
                      className={`relative shrink-0 w-24 aspect-[4/3] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        idx === selectedIdx
                          ? 'border-[#047857] ring-2 ring-[#047857]/25'
                          : 'border-[#E2E2DF] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={`${fullVehicleTitle} thumbnail: ${img.label}`}
                        width={160}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Vehicle Description & Transparency Notes */}
            <section className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#111315]">Vehicle Overview</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#383B40]">{vehicle.description}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#EFEFED]">
                <div>
                  <h3 className="text-xs font-semibold text-[#111315]">Inspection Summary</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52575E]">
                    {vehicle.inspectionInfo || 'Inspection details confirmed by Crestline Cars upon request.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#111315]">Vehicle History</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52575E]">
                    {vehicle.vehicleHistoryInfo || 'Title and mileage disclosure shared prior to order confirmation.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#111315]">Warranty Coverage</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52575E]">
                    {vehicle.warrantyInfo || 'Contact sales desk for applicable coverage terms.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Technical Specifications Table */}
            <section className="bg-white border border-[#E2E2DF] rounded-xl p-6">
              <h2 className="text-lg font-semibold text-[#111315] mb-4">Technical Specifications</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {specs.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-2 border-b border-[#EFEFED]">
                    <dt className="text-xs text-[#52575E]">{row.label}</dt>
                    <dd className="text-sm font-medium text-[#111315] text-right tabular-nums">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {/* Right: Sticky Contiguous Purchase Module */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white border border-[#E2E2DF] rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 text-xs text-[#52575E]">
                <span>{vehicle.condition} · {vehicle.bodyStyle}</span>
                <span
                  className={`font-semibold ${
                    vehicle.availability === 'Available'
                      ? 'text-[#15803D]'
                      : vehicle.availability === 'Reserved'
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]'
                  }`}
                >
                  {vehicle.availability}
                </span>
              </div>

              <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#111315] tracking-tight text-balance">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h1>
              <p className="mt-1 text-sm text-[#52575E]">{vehicle.trim} · {formatMileage(vehicle.mileage)}</p>

              {/* Price Display */}
              <div className="mt-5 pt-5 border-t border-[#EFEFED]">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-3xl font-bold text-[#111315] tabular-nums">
                    {formatUSD(discountedPrice)}
                  </span>
                  {savings > 0 && (
                    <span className="font-mono text-base text-[#52575E] line-through tabular-nums">
                      {formatUSD(vehicle.price)}
                    </span>
                  )}
                </div>
                {appliedDiscount && (
                  <p className="mt-1 text-xs font-medium text-[#15803D]">
                    Includes {appliedDiscount.title} ({appliedDiscount.code}): save {formatUSD(savings)}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#52575E]">
                  USD listed vehicle price. Shipping is arranged separately based on your delivery destination.
                </p>
              </div>

              {/* Primary Actions */}
              <div className="mt-6 space-y-3">
                {isAvailable ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onBuyNow(vehicle)}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      <span>Buy Now — Submit Purchase Order</span>
                    </button>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => onAddToCart(vehicle)}
                        className="px-4 py-2.5 rounded-lg border border-[#E2E2DF] bg-white text-xs font-semibold text-[#111315] hover:bg-[#F8F8F7] transition-colors cursor-pointer"
                      >
                        {inCart ? 'Added to Cart' : 'Add to Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCompare(vehicle)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          inCompare
                            ? 'border-[#111315] bg-[#111315] text-white'
                            : 'border-[#E2E2DF] bg-white text-[#111315] hover:bg-[#F8F8F7]'
                        }`}
                      >
                        <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{inCompare ? 'In Compare' : 'Compare'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] text-sm text-[#383B40]">
                    This vehicle is currently marked <strong>{vehicle.availability}</strong> and cannot be ordered at this time. Contact our team or browse similar stock below.
                  </div>
                )}
              </div>

              {/* Direct Business Communication */}
              <div className="mt-6 pt-5 border-t border-[#EFEFED] space-y-2.5">
                <a
                  href={buildWhatsAppUrl(settings.whatsappNumber, whatsappText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#101214] text-white text-xs font-semibold hover:bg-[#23272B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Chat on WhatsApp ({settings.whatsappNumber})</span>
                </a>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen((o) => !o)}
                    className="px-3 py-2.5 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] transition-colors cursor-pointer"
                  >
                    Ask a Question
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChatbotWithVehicle(vehicle)}
                    className="px-3 py-2.5 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] transition-colors cursor-pointer"
                  >
                    Ask Assistant
                  </button>
                </div>
              </div>

              {/* Payment & Reservation Clarity Notice */}
              <div className="mt-5 p-3.5 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-[#52575E]">
                  No online card entry required. Submitting an order generates an order reference so Crestline Cars can confirm availability and provide direct payment instructions.
                </p>
              </div>
            </div>

            {/* Inline Ask a Question Form */}
            {enquiryOpen && (
              <div className="bg-white border border-[#E2E2DF] rounded-xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#111315]">Vehicle Enquiry</h3>
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(false)}
                    aria-label="Close enquiry form"
                    className="text-[#52575E] hover:text-[#111315] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {enquirySent ? (
                  <div className="p-4 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
                    Thank you. Your enquiry about the {vehicle.year} {vehicle.make} {vehicle.model} has been recorded. Our sales team will respond shortly.
                  </div>
                ) : (
                  <form onSubmit={handleEnquirySubmit} className="space-y-3">
                    {enquiryError && (
                      <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                        {enquiryError}
                      </div>
                    )}
                    <input
                      type="text"
                      required
                      aria-label="Full Name"
                      placeholder="Full Name"
                      value={enquiryName}
                      onChange={(e) => setEnquiryName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="email"
                        required
                        aria-label="Email Address"
                        placeholder="Email Address"
                        value={enquiryEmail}
                        onChange={(e) => setEnquiryEmail(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
                      />
                      <input
                        type="tel"
                        aria-label="Phone or WhatsApp"
                        placeholder="Phone / WhatsApp"
                        value={enquiryPhone}
                        onChange={(e) => setEnquiryPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Country"
                      placeholder="Country"
                      value={enquiryCountry}
                      onChange={(e) => setEnquiryCountry(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
                    />
                    <textarea
                      rows={3}
                      required
                      aria-label="Enquiry Message"
                      value={enquiryMessage}
                      onChange={(e) => setEnquiryMessage(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
                    />
                    <button
                      type="submit"
                      disabled={enquiryBusy}
                      className="w-full py-2.5 rounded-lg bg-[#111315] text-white text-xs font-semibold hover:bg-[#23272B] disabled:opacity-50 cursor-pointer"
                    >
                      {enquiryBusy ? 'Sending...' : 'Send Vehicle Enquiry'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Similar Vehicles Section (Internal Linking & Zero Dead-End Pages) */}
      {relatedVehicles.length > 0 && (
        <section aria-label="Similar Vehicles Available" className="pt-8 border-t border-[#E6E6E2]">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-[#101214]">Similar Vehicles You May Like</h2>
            <a
              href={categoryHref}
              onClick={(e) => handleLink(e, categoryHref)}
              className="text-xs font-semibold text-[#047857] hover:underline"
            >
              Browse {vehicle.bodyStyle}s
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedVehicles.map((rel) => (
              <VehicleCard
                key={rel.id}
                vehicle={rel}
                discounts={discounts}
                inCart={cartIds.includes(rel.id)}
                inCompare={compareIds.includes(rel.id)}
                onViewDetails={onViewDetails}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activeImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vehicle photo lightbox"
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-4">
            <span className="text-sm font-medium">
              {vehicle.year} {vehicle.make} {vehicle.model} — {activeImg.label} ({selectedIdx + 1} / {sortedImages.length})
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full-screen viewer"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative w-full max-w-5xl aspect-[16/10] flex items-center justify-center">
            <img
              src={activeImg.url}
              alt={`${fullVehicleTitle} — ${activeImg.label}`}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded-lg"
            />
            {sortedImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous fullscreen image"
                  onClick={() => setSelectedIdx((prev) => (prev - 1 + sortedImages.length) % sortedImages.length)}
                  className="absolute left-3 p-3 rounded-lg bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next fullscreen image"
                  onClick={() => setSelectedIdx((prev) => (prev + 1) % sortedImages.length)}
                  className="absolute right-3 p-3 rounded-lg bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
