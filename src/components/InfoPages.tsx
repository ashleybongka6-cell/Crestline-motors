import { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { WebsiteContent, WebsiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';

interface AboutPageProps {
  content: WebsiteContent;
  settings: WebsiteSettings;
  onBrowseAll: () => void;
}

export function AboutPage({ content, settings, onBrowseAll }: AboutPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-8 space-y-4">
        <p className="text-xs font-semibold text-[#1D4ED8]">About {settings.businessName}</p>
        <h1 className="text-3xl font-bold text-[#111315] text-balance">{content.aboutHeadline}</h1>
        <p className="text-[15px] leading-relaxed text-[#383B40]">{content.aboutBody}</p>
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#EFEFED] text-xs text-[#5C6066]">
          <div>
            <div className="font-semibold text-[#111315]">Primary Market</div>
            <div className="mt-1">{settings.primaryMarket} (USD)</div>
          </div>
          <div>
            <div className="font-semibold text-[#111315]">International Buyers</div>
            <div className="mt-1">{settings.secondaryMarketNotes}</div>
          </div>
          <div>
            <div className="font-semibold text-[#111315]">Operating Hours</div>
            <div className="mt-1">{settings.operatingHours}</div>
          </div>
        </div>
        <div className="pt-4">
          <button
            type="button"
            onClick={onBrowseAll}
            className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
          >
            Explore Vehicle Inventory
          </button>
        </div>
      </div>
    </div>
  );
}

interface ContactPageProps {
  settings: WebsiteSettings;
  onSubmitEnquiry: (payload: {
    customerName: string;
    email: string;
    phone: string;
    country: string;
    subject: string;
    message: string;
    channel: 'Contact Form';
  }) => Promise<void>;
}

export function ContactPage({ settings, onSubmitEnquiry }: ContactPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('United States');
  const [subject, setSubject] = useState('Vehicle Availability & Payment Coordination');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmitEnquiry({
        customerName,
        email,
        phone,
        country,
        subject,
        message,
        channel: 'Contact Form',
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl font-bold text-[#111315]">Contact Crestline Cars</h1>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            Reach our sales team directly for vehicle inspections, international export enquiries, payment instructions, or order support.
          </p>

          <div className="space-y-4 pt-2 text-sm">
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, 'Hello Crestline Cars, I would like to speak with the sales team.')}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-lg bg-[#15803D] text-white font-semibold hover:bg-[#166534] transition-colors"
            >
              <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div>
                <div>WhatsApp Sales Desk</div>
                <div className="text-xs font-normal opacity-90">{settings.whatsappNumber}</div>
              </div>
            </a>

            <div className="flex items-start gap-3 text-[#383B40]">
              <Phone className="w-4 h-4 text-[#5C6066] mt-1 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#111315]">Telephone</div>
                <div>{settings.phoneNumber}</div>
              </div>
            </div>

            <div className="flex items-start gap-3 text-[#383B40]">
              <Mail className="w-4 h-4 text-[#5C6066] mt-1 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#111315]">Email</div>
                <div>{settings.email}</div>
              </div>
            </div>

            <div className="flex items-start gap-3 text-[#383B40]">
              <MapPin className="w-4 h-4 text-[#5C6066] mt-1 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#111315]">Location & Hours</div>
                <div>{settings.address}</div>
                <div className="text-xs text-[#5C6066] mt-0.5">{settings.operatingHours}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#111315]">Send a Customer Enquiry</h2>
          <p className="mt-1 text-sm text-[#5C6066]">
            Our administrators review every enquiry and follow up through your chosen contact channel.
          </p>

          {sent ? (
            <div className="mt-6 p-5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#166534]">
              Thank you for contacting Crestline Cars. Your enquiry has been recorded and assigned to our sales desk.
              <button
                type="button"
                onClick={() => setSent(false)}
                className="block mt-3 text-xs font-semibold underline cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-[#5C6066] mb-1">Full Name *</label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-[#5C6066] mb-1">Email *</label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium text-[#5C6066] mb-1">Phone / WhatsApp</label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="c-country" className="block text-xs font-medium text-[#5C6066] mb-1">Country</label>
                  <input
                    id="c-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="c-subject" className="block text-xs font-medium text-[#5C6066] mb-1">Subject</label>
                <input
                  id="c-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-medium text-[#5C6066] mb-1">Message *</label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us which vehicle you are interested in or ask about delivery to your country..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E2E2DF] rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Sending Enquiry...' : 'Submit Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqPage({ content }: { content: WebsiteContent }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111315]">Frequently Asked Questions</h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            Clear answers on ordering, direct payment coordination, and external shipping codes.
          </p>
        </div>
        <div className="divide-y divide-[#EFEFED]">
          {content.faqs.map((f) => (
            <div key={f.id} className="py-5">
              <h2 className="text-base font-semibold text-[#111315]">{f.question}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5C6066]">{f.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PurchaseProcessPage({
  content,
  settings,
  onBrowseAll,
}: {
  content: WebsiteContent;
  settings: WebsiteSettings;
  onBrowseAll: () => void;
}) {
  const steps = [
    {
      num: '01.',
      title: 'Browse, Compare & Submit a Purchase Order',
      body: 'Explore new and fairly used low-mileage vehicles, inspect full specifications, and submit a purchase order with your contact and delivery destination details. Your unique order number is issued immediately.',
    },
    {
      num: '02.',
      title: 'Direct Payment Coordination via WhatsApp or Chatbot',
      body: `Crestline Cars does not collect card or bank credentials on this website. Contact our sales desk via WhatsApp (${settings.whatsappNumber}) or our website assistant with your order number to receive verified payment instructions.`,
    },
    {
      num: '03.',
      title: 'Independent Payment Verification',
      body: 'Once you complete payment through the agreed method, our team independently verifies receipt of funds and updates your order status to Payment Confirmed.',
    },
    {
      num: '04.',
      title: 'Shipping-Code Assignment & External Tracking',
      body: `After payment confirmation, Crestline Cars generates or assigns your shipping code. You can view your code anytime on the Order Status page and enter it on ${settings.externalShippingName} (${settings.externalShippingUrl}) to monitor your delivery.`,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-8">
        <h1 className="text-3xl font-bold text-[#111315]">How Purchasing Works at Crestline Cars</h1>
        <p className="mt-2 text-sm text-[#5C6066] max-w-2xl leading-relaxed">{content.purchaseProcessIntro}</p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => (
            <div key={s.num} className="p-6 rounded-xl border border-[#E2E2DF] bg-[#F8F8F7]">
              <div className="font-mono text-xs font-semibold text-[#1D4ED8]">{s.num}</div>
              <h2 className="mt-2 text-base font-semibold text-[#111315]">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5C6066]">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={onBrowseAll}
            className="px-5 py-3 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
          >
            Start Browsing Vehicles
          </button>
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({
  type,
  settings,
  onGoOrderLookup,
}: {
  type: 'refund' | 'terms' | 'privacy';
  settings: WebsiteSettings;
  onGoOrderLookup: () => void;
}) {
  if (type === 'refund') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-8 space-y-5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111315]">Refund & Cancellation Policy</h1>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>1. Cancellation Before Payment Verification:</strong> Because Crestline Cars does not process online payments on the website, any unverified purchase order in <em>Awaiting confirmation</em> or <em>Awaiting payment</em> status may be cancelled without fee by submitting a cancellation request via the Order Status page or contacting {settings.whatsappNumber}.
          </p>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>2. Requests After Payment Verification:</strong> If payment has been confirmed and you need to request a cancellation or refund prior to vehicle dispatch, submit a formal Refund Request using your Order Number and Email Address. Approved refunds are processed back through the verified coordination channel in accordance with applicable law and signed sale terms.
          </p>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>3. Shipping Arrangements:</strong> Once a shipping code has been assigned and handover to the external carrier has occurred, cancellation or return logistics are subject to carrier terms and documented inspection status.
          </p>
          <button
            type="button"
            onClick={onGoOrderLookup}
            className="px-4 py-2.5 rounded-lg bg-[#111315] text-white text-xs font-semibold cursor-pointer"
          >
            Submit Cancellation / Refund Request on Order Lookup
          </button>
        </div>
      </div>
    );
  }

  if (type === 'terms') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-8 space-y-5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111315]">Terms & Conditions</h1>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>Vehicle Listings & Availability:</strong> All vehicles displayed on {settings.businessName} are listed in USD and subject to prior sale. Adding a vehicle to a cart does not reserve it; reservation occurs upon valid purchase order submission and confirmation.
          </p>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>Payment Coordination:</strong> Crestline Cars does not collect payment card numbers, banking credentials, gift card codes, or cryptocurrency wallet credentials through this website. Payment instructions are provided solely by authorized Crestline Cars representatives.
          </p>
          <p className="text-sm text-[#5C6066] leading-relaxed">
            <strong>External Shipping:</strong> Delivery and shipment tracking take place exclusively through the designated external shipping service ({settings.externalShippingName}) using the shipping code issued after payment verification.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-[#E2E2DF] rounded-xl p-8 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#111315]">Privacy Policy</h1>
        <p className="text-sm text-[#5C6066] leading-relaxed">
          <strong>Information We Collect:</strong> When you submit a purchase order or customer enquiry, {settings.businessName} collects your name, email address, phone number, city, country, and delivery destination strictly to process your vehicle purchase order and coordinate communication.
        </p>
        <p className="text-sm text-[#5C6066] leading-relaxed">
          <strong>Payment Credential Exclusion:</strong> We do not collect, store, or process credit card numbers, bank passwords, or financial login credentials on this website.
        </p>
        <p className="text-sm text-[#5C6066] leading-relaxed">
          <strong>Customer Data Protection:</strong> Order records and customer contact details are restricted to authorized {settings.businessName} administrators and require matching order verification credentials for status lookup.
        </p>
      </div>
    </div>
  );
}
