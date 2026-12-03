import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  PackageCheck,
  Search,
} from 'lucide-react';
import {
  lookupOrderFromFirestore,
  submitEnquiryToFirestore,
  type LookupResult,
} from '../services/firestoreService';
import type { Order, WebsiteSettings } from '../types';
import { buildWhatsAppUrl, formatDateTime, formatUSD } from '../utils/format';

interface OrderConfirmationPageProps {
  order: Partial<Order>;
  settings: WebsiteSettings;
  onTrackOrder: (orderNumber: string, email: string) => void;
  onBrowseAll: () => void;
  onOpenChatWithOrder: (orderNumber: string, email: string) => void;
}

export function OrderConfirmationPage({
  order,
  settings,
  onTrackOrder,
  onBrowseAll,
  onOpenChatWithOrder,
}: OrderConfirmationPageProps) {
  const orderNumber = order.orderNumber || '';
  const customerEmail = order.customerSnapshot?.email || '';
  const waMsg = `Hello Crestline Cars, I just submitted Purchase Order ${orderNumber} for ${formatUSD(order.totalAmount || 0)}. Please share payment instructions and next steps.`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFEFED]">
          <div>
            <p className="text-xs font-semibold text-[#059669]">Purchase Order Received</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#111315] font-mono tabular-nums">
              Order {orderNumber}
            </h1>
            <p className="mt-1 text-sm text-[#5C6066]">
              Submitted on {formatDateTime(order.createdAt || '')}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-[#5C6066]">Payment Status</div>
            <div className="mt-0.5 text-sm font-semibold text-[#B45309]">
              {order.paymentStatus || 'Awaiting Payment'}
            </div>
            <div className="text-xs text-[#5C6066] mt-1">
              Order Status: <strong className="text-[#111315]">{order.orderStatus}</strong>
            </div>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-3">
          <Clock className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-[#78350F]">
            <strong>Payment has not been received or verified yet.</strong> Submitting an order generates your unique order reference and holds the vehicle pending verification, but payment is never processed on this website. Please contact Crestline Cars below to receive direct payment instructions.
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <a
            href={buildWhatsAppUrl(settings.whatsappNumber, waMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Coordinate Payment on WhatsApp ({settings.whatsappNumber})</span>
          </a>

          <button
            type="button"
            onClick={() => onOpenChatWithOrder(orderNumber, customerEmail)}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg border border-[#E2E2DF] bg-white text-sm font-semibold text-[#111315] hover:bg-[#F8F8F7] transition-colors cursor-pointer"
          >
            <span>Ask Website Assistant About Order</span>
          </button>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-[#111315] mb-3">Vehicles & Amount Due</h2>
          <div className="border border-[#E2E2DF] rounded-lg divide-y divide-[#EFEFED]">
            {(order.items || []).map((item) => (
              <div key={item.vehicleId} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#111315]">
                    {item.year} {item.make} {item.model} ({item.trim})
                  </div>
                  <div className="text-xs text-[#5C6066] font-mono">VIN / Ref: {item.vin}</div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-sm font-semibold text-[#111315]">{formatUSD(item.finalPrice)}</div>
                  {item.discountApplied > 0 && (
                    <div className="text-xs text-[#059669]">Saved {formatUSD(item.discountApplied)}</div>
                  )}
                </div>
              </div>
            ))}
            <div className="p-4 bg-[#F8F8F7] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#111315]">Total Amount Due (USD · Excludes Shipping)</span>
              <span className="font-mono text-lg font-bold text-[#111315] tabular-nums">
                {formatUSD(order.totalAmount || 0)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] text-xs text-[#5C6066]">
          <strong className="text-[#111315]">Shipping Code Status:</strong> Not yet issued. Once Crestline Cars independently verifies your payment and marks this order as <em>Payment Confirmed</em>, our administrator will assign your shipping code and provide instructions for the external shipping website ({settings.externalShippingName}).
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[#EFEFED]">
          <button
            type="button"
            onClick={() => onTrackOrder(orderNumber, customerEmail)}
            className="px-4 py-2.5 rounded-lg bg-[#111315] text-white text-xs font-semibold hover:bg-[#23272B] cursor-pointer"
          >
            View Live Order & Shipping-Code Page
          </button>
          <button
            type="button"
            onClick={onBrowseAll}
            className="px-4 py-2.5 rounded-lg border border-[#E2E2DF] text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] cursor-pointer"
          >
            Return to Vehicle Inventory
          </button>
        </div>
      </div>
    </div>
  );
}

interface OrderLookupPageProps {
  settings: WebsiteSettings;
  initialOrderNumber?: string;
  initialEmail?: string;
}

export function OrderLookupPage({
  settings,
  initialOrderNumber = '',
  initialEmail = '',
}: OrderLookupPageProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [email, setEmail] = useState(initialEmail);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundSuccess, setRefundSuccess] = useState('');

  const handleLookup = async (e?: React.FormEvent, overrideNum?: string, overrideEmail?: string) => {
    if (e) e.preventDefault();
    const numToUse = (overrideNum ?? orderNumber).trim();
    const emailToUse = (overrideEmail ?? email).trim();
    if (!numToUse || !emailToUse) return;
    setLoading(true);
    setError('');
    setRefundSuccess('');
    try {
      const data = await lookupOrderFromFirestore(numToUse, emailToUse, settings);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to retrieve order.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result?.order.orderNumber || !refundReason.trim()) return;
    try {
      await submitEnquiryToFirestore({
        customerName: result.order.customerSnapshot?.fullName || 'Verified Buyer',
        email: email.trim(),
        phone: '',
        country: result.order.customerSnapshot?.deliveryDestination || '',
        subject: `Cancellation / Refund Request — ${result.order.orderNumber}`,
        orderNumber: result.order.orderNumber,
        message: refundReason.trim(),
        channel: 'Refund Request',
      });
      setRefundSuccess('Your cancellation/refund request has been recorded for administrator review.');
      setRefundOpen(false);
      setRefundReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    }
  };

  const order = result?.order;
  const paymentConfirmed =
    order?.paymentStatus === 'Payment Confirmed' ||
    order?.orderStatus === 'Shipping code assigned';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#111315]">Order Status & Shipping Code Lookup</h1>
        <p className="mt-1 text-sm text-[#5C6066]">
          Enter your unique Crestline Cars Order Number and the Email Address used at submission to view verified payment status and your external shipping code.
        </p>

        <form onSubmit={(e) => handleLookup(e)} className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label htmlFor="lookup-num" className="block text-xs font-medium text-[#5C6066] mb-1">
              Order Number
            </label>
            <input
              id="lookup-num"
              type="text"
              required
              placeholder="CLC-2026-12345"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="lookup-email" className="block text-xs font-medium text-[#5C6066] mb-1">
              Order Email Address
            </label>
            <input
              id="lookup-email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? '...' : 'Lookup'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2 text-sm text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {refundSuccess && (
          <div className="mt-4 p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#166534]">
            {refundSuccess}
          </div>
        )}
      </div>

      {order && (
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFEFED]">
            <div>
              <div className="text-xs text-[#5C6066]">Verified Order Record</div>
              <h2 className="text-xl font-bold font-mono text-[#111315] tabular-nums">{order.orderNumber}</h2>
              <div className="text-xs text-[#5C6066] mt-0.5">
                Buyer: {order.customerSnapshot?.fullName} · Destination: {order.customerSnapshot?.deliveryDestination}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-[#5C6066]">Order Status</div>
              <div className="text-sm font-semibold text-[#111315]">{order.orderStatus}</div>
              <div className="text-xs mt-1">
                Payment:{' '}
                <span className={paymentConfirmed ? 'font-semibold text-[#059669]' : 'font-semibold text-[#B45309]'}>
                  {order.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {paymentConfirmed && order.shippingCode && result?.externalShipping ? (
            <div className="p-5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-3">
              <div className="flex items-center gap-2 text-[#059669]">
                <PackageCheck className="w-5 h-5" aria-hidden="true" />
                <h3 className="text-base font-semibold">Shipping Code Assigned</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="text-xs text-[#166534]">Your Shipping Code</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-[#111315] select-all">
                    {order.shippingCode}
                  </div>
                  <div className="text-xs text-[#166534] mt-1">
                    Assigned: {formatDateTime(order.shippingCodeAssignedAt || '')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#166534]">External Shipping Website</div>
                  <div className="mt-0.5 text-sm font-semibold text-[#111315]">
                    {result.externalShipping.name}
                  </div>
                  <a
                    href={result.externalShipping.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                  >
                    <span>Open External Shipping Website</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#166534] pt-2 border-t border-[#BBF7D0]">
                <strong>Tracking Instructions:</strong> {result.externalShipping.instructions} (Note: Crestline Cars does not host live shipment tracking or tracking maps on this site.)
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
                {paymentConfirmed ? <CheckCircle2 className="w-4 h-4 text-[#059669]" /> : <Clock className="w-4 h-4 text-[#B45309]" />}
                <span>
                  {paymentConfirmed
                    ? 'Payment Confirmed — Shipping Code Pending Assignment'
                    : 'Awaiting Payment Verification & Shipping Code'}
                </span>
              </div>
              <p className="text-xs text-[#5C6066] leading-relaxed">
                {paymentConfirmed
                  ? 'Your payment has been verified. Our team is preparing your external shipping code and will update this page shortly.'
                  : 'A shipping code can only be generated after Crestline Cars verifies your payment directly. Contact our sales team on WhatsApp to complete payment arrangements.'}
              </p>
              {!paymentConfirmed && (
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    `Hello Crestline Cars, I am checking payment instructions for Order ${order.orderNumber}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Contact via WhatsApp ({settings.whatsappNumber})</span>
                </a>
              )}
            </div>
          )}

          <div className="border border-[#E2E2DF] rounded-lg divide-y divide-[#EFEFED]">
            {(order.items || []).map((item) => (
              <div key={item.vehicleId} className="p-4 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-semibold text-[#111315]">
                    {item.year} {item.make} {item.model}
                  </span>{' '}
                  <span className="text-[#5C6066]">({item.trim})</span>
                </div>
                <span className="font-mono font-semibold text-[#111315] tabular-nums">
                  {formatUSD(item.finalPrice)}
                </span>
              </div>
            ))}
            <div className="p-4 bg-[#F8F8F7] flex items-center justify-between text-sm font-bold text-[#111315]">
              <span>Total Purchase Amount (USD)</span>
              <span className="font-mono tabular-nums">{formatUSD(order.totalAmount || 0)}</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111315] mb-3">Order Status Timeline</h3>
            <div className="space-y-2.5">
              {(order.statusHistory || []).map((h, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 py-2 border-b border-[#EFEFED] text-xs">
                  <div>
                    <span className="font-semibold text-[#111315]">{h.status}</span>
                    <span className="text-[#5C6066]"> · {h.paymentStatus}</span>
                    <p className="text-[#5C6066] mt-0.5">{h.note}</p>
                  </div>
                  <span className="font-mono text-[#71767C] tabular-nums shrink-0">{formatDateTime(h.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#EFEFED] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setRefundOpen((o) => !o)}
              className="text-xs font-medium text-[#5C6066] hover:text-[#111315] underline cursor-pointer"
            >
              Request Cancellation or Refund
            </button>
          </div>

          {refundOpen && (
            <form onSubmit={handleRefundSubmit} className="p-4 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] space-y-3">
              <label htmlFor="refund-reason" className="block text-xs font-semibold text-[#111315]">
                Reason for Cancellation or Refund Request
              </label>
              <textarea
                id="refund-reason"
                rows={3}
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Describe your request under our published Refund & Cancellation Policy..."
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Request
                </button>
                <button
                  type="button"
                  onClick={() => setRefundOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
