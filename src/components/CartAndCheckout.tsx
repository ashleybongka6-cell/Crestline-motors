import { useMemo, useState } from 'react';
import { ArrowLeft, Info, ShieldAlert, ShoppingBag, Trash2, X } from 'lucide-react';
import { computeOrderTotals } from '../data/catalog100';
import { submitPurchaseOrderToFirestore } from '../services/firestoreService';
import type { Discount, Order, Vehicle, WebsiteSettings } from '../types';
import { formatMileage, formatUSD, getPrimaryImage } from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  vehicles: Vehicle[];
  discounts: Discount[];
  settings: WebsiteSettings;
  onClose: () => void;
  onRemoveVehicle: (vehicleId: string) => void;
  onProceedToOrder: () => void;
  onBrowseAll: () => void;
}

export function CartDrawer({
  open,
  vehicles,
  settings,
  onClose,
  onRemoveVehicle,
  onProceedToOrder,
  onBrowseAll,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = vehicles.reduce((sum, v) => sum + v.price, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E2E2DF] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E2DF]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#111315]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#111315]">
              Vehicle Cart ({vehicles.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-2 rounded-lg text-[#5C6066] hover:text-[#111315] hover:bg-[#F8F8F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {vehicles.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-[#5C6066]">Your cart is currently empty.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseAll();
                }}
                className="mt-4 px-4 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] cursor-pointer"
              >
                Explore Available Vehicles
              </button>
            </div>
          ) : (
            vehicles.map((v) => (
              <div key={v.id} className="flex gap-3.5 pb-4 border-b border-[#EFEFED]">
                <img
                  src={getPrimaryImage(v)}
                  alt={`${v.year} ${v.make} ${v.model}`}
                  referrerPolicy="no-referrer"
                  className="w-24 aspect-[4/3] object-cover rounded-lg bg-[#EFEFED] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111315] truncate">
                      {v.year} {v.make} {v.model}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveVehicle(v.id)}
                      aria-label={`Remove ${v.make} ${v.model}`}
                      className="text-[#71767C] hover:text-[#B91C1C] cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#5C6066] mt-0.5">
                    {v.trim} · {formatMileage(v.mileage)}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[#5C6066]">Unit Qty: 1 (Unique VIN)</span>
                    <span className="font-mono font-semibold text-[#111315] tabular-nums">
                      {formatUSD(v.price)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {vehicles.length > 0 && (
          <div className="p-6 border-t border-[#E2E2DF] bg-[#F8F8F7] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5C6066]">Vehicle Subtotal</span>
                <span className="font-mono font-semibold text-[#111315] tabular-nums">{formatUSD(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#5C6066]">
                <span>Shipping</span>
                <span>{settings.includeShippingInTotal ? 'Configured on order' : 'Excluded (arranged separately)'}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E2E2DF] text-base font-bold text-[#111315]">
                <span>Estimated Order Total</span>
                <span className="font-mono tabular-nums">{formatUSD(subtotal)}</span>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#5C6066]">
              Adding vehicles to your cart does not reserve them or collect payment. Submit a purchase order to receive direct payment instructions.
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToOrder();
              }}
              className="w-full py-3 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
            >
              Proceed to Purchase Order Form
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface CheckoutPageProps {
  vehicles: Vehicle[];
  discounts: Discount[];
  settings: WebsiteSettings;
  onRemoveVehicle: (vehicleId: string) => void;
  onBackToInventory: () => void;
  onOrderSuccess: (order: Partial<Order>, orderedVehicleIds: string[]) => void;
}

export function CheckoutPage({
  vehicles,
  discounts,
  settings,
  onRemoveVehicle,
  onBackToInventory,
  onOrderSuccess,
}: CheckoutPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('United States');
  const [city, setCity] = useState('');
  const [deliveryDestination, setDeliveryDestination] = useState('');
  const [contactPreference, setContactPreference] = useState<'WhatsApp' | 'Email' | 'Phone'>('WhatsApp');
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const combinedCodes = useMemo(() => {
    const autoCodes = discounts
      .filter((d) => d.active && (d.eligibility === 'All Customers' || (isFirstTimeBuyer && d.eligibility === 'First-Time Buyers')))
      .map((d) => d.code);
    return Array.from(new Set([...selectedCodes, ...autoCodes]));
  }, [discounts, selectedCodes, isFirstTimeBuyer]);

  const preview = useMemo(() => {
    if (vehicles.length === 0) return null;
    return computeOrderTotals(vehicles, discounts, combinedCodes, isFirstTimeBuyer);
  }, [vehicles, discounts, combinedCodes, isFirstTimeBuyer]);

  const handleApplyPromo = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    if (!selectedCodes.includes(clean)) {
      setSelectedCodes((prev) => [...prev, clean]);
    }
    setPromoInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await submitPurchaseOrderToFirestore({
        fullName,
        email,
        phone,
        country,
        city,
        deliveryDestination,
        contactPreference,
        isFirstTimeBuyer,
        discountCodes: combinedCodes,
        customerNotes,
        selectedVehicles: vehicles,
        activeDiscounts: discounts,
      });
      onOrderSuccess(
        order,
        vehicles.map((v) => v.id),
      );
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Unable to submit purchase order.';
      if (msg.startsWith('{') && msg.includes('"operationType"')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          msg = parsed.error || 'Unable to save purchase order. Please verify your details and try again.';
        } catch {
          // keep original message
        }
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (vehicles.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-10">
          <h1 className="text-2xl font-bold text-[#111315]">Purchase Order Form</h1>
          <p className="mt-2 text-sm text-[#5C6066]">
            Select at least one available vehicle before submitting a purchase order.
          </p>
          <button
            type="button"
            onClick={onBackToInventory}
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-medium hover:bg-[#047857] cursor-pointer"
          >
            Browse Vehicles
          </button>
        </div>
      </div>
    );
  }

  const subtotal = preview?.subtotal ?? vehicles.reduce((s, v) => s + v.price, 0);
  const discountTotal = preview?.discountTotal ?? 0;
  const totalAmount = preview?.totalAmount ?? subtotal;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        type="button"
        onClick={onBackToInventory}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C6066] hover:text-[#111315] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Inventory</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#111315]">Submit Purchase Order</h1>
            <p className="mt-1 text-sm text-[#5C6066]">
              Provide your contact and delivery destination details to generate an official Crestline Cars order number.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs leading-relaxed text-[#383B40]">
              <strong className="text-[#111315]">Direct Payment Coordination Policy:</strong> This website never processes online payments or collects card numbers, bank passwords, gift card codes, or crypto wallet credentials. Submitting this order does not mean payment has been received or that the vehicle has been sold—our sales team will contact you directly to provide payment instructions.
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="po-name" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Full Name *
              </label>
              <input
                id="po-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label htmlFor="po-email" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Email Address *
              </label>
              <input
                id="po-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label htmlFor="po-phone" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Phone / WhatsApp Number *
              </label>
              <input
                id="po-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555-019-2834"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label htmlFor="po-country" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Country *
              </label>
              <input
                id="po-country"
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="United States"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label htmlFor="po-city" className="block text-xs font-semibold text-[#111315] mb-1.5">
                City / State *
              </label>
              <input
                id="po-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Seattle, WA"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="po-dest" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Delivery Destination (Port / Street / City for separate shipping coordination)
              </label>
              <input
                id="po-dest"
                type="text"
                value={deliveryDestination}
                onChange={(e) => setDeliveryDestination(e.target.value)}
                placeholder="Optional if same as City & Country"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label htmlFor="po-pref" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Preferred Contact Method
              </label>
              <select
                id="po-pref"
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value as 'WhatsApp' | 'Email' | 'Phone')}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
                <option value="Phone">Phone Call</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#111315] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFirstTimeBuyer}
                  onChange={(e) => setIsFirstTimeBuyer(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E2E2DF] text-[#059669] focus:ring-[#059669]"
                />
                <span>I am a first-time vehicle buyer</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="po-notes" className="block text-xs font-semibold text-[#111315] mb-1.5">
                Additional Notes (Do not include card or banking details)
              </label>
              <textarea
                id="po-notes"
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Share preferred delivery timeline, export destination questions, or inspection questions."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting Purchase Order...' : `Submit Purchase Order (${formatUSD(totalAmount)})`}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-[#111315]">Order Summary</h2>

          <div className="space-y-3">
            {vehicles.map((v) => {
              const linePreview = preview?.items.find((i) => i.vehicleId === v.id);
              const lineFinal = linePreview?.finalPrice ?? v.price;
              const lineDisc = linePreview?.discountApplied ?? 0;
              return (
                <div key={v.id} className="flex items-start gap-3 pb-3 border-b border-[#EFEFED]">
                  <img
                    src={getPrimaryImage(v)}
                    alt={`${v.year} ${v.make} ${v.model}`}
                    referrerPolicy="no-referrer"
                    className="w-20 aspect-[4/3] rounded-lg object-cover bg-[#EFEFED] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#111315] truncate">
                        {v.year} {v.make} {v.model}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemoveVehicle(v.id)}
                        className="text-xs text-[#71767C] hover:text-[#B91C1C] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-[#5C6066]">{v.trim} · {formatMileage(v.mileage)}</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold text-[#111315] tabular-nums">
                        {formatUSD(lineFinal)}
                      </span>
                      {lineDisc > 0 && (
                        <span className="font-mono text-xs text-[#71767C] line-through tabular-nums">
                          {formatUSD(v.price)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <label htmlFor="promo-code" className="block text-xs font-medium text-[#5C6066] mb-1.5">
              Promotional Code
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code"
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="e.g. FIRSTDRIVE250"
                className="flex-1 px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-4 py-2 rounded-lg border border-[#E2E2DF] bg-[#F8F8F7] text-xs font-semibold text-[#111315] hover:bg-[#EFEFED] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {preview?.appliedCodes && preview.appliedCodes.length > 0 && (
              <p className="mt-1.5 text-xs text-[#059669]">
                Applied offers: {preview.appliedCodes.join(', ')}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E2E2DF] space-y-2 text-sm">
            <div className="flex justify-between text-[#5C6066]">
              <span>Vehicle Subtotal</span>
              <span className="font-mono tabular-nums">{formatUSD(subtotal)}</span>
            </div>
            {discountTotal > 0 && (
              <div className="flex justify-between text-[#059669]">
                <span>Promotional Discounts</span>
                <span className="font-mono tabular-nums">-{formatUSD(discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C6066]">
              <span>Shipping Charges</span>
              <span>{settings.includeShippingInTotal ? 'Configured separately' : 'Not included'}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E2E2DF] text-base font-bold text-[#111315]">
              <span>Total Vehicle Purchase Amount</span>
              <span className="font-mono tabular-nums">{formatUSD(totalAmount)}</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] flex items-start gap-2 text-xs text-[#5C6066]">
            <Info className="w-4 h-4 text-[#5C6066] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Shipping arrangements and any international export fees are confirmed directly with our team after order submission.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
