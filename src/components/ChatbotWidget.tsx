import { useEffect, useRef, useState } from 'react';
import { MessageCircle, MessageSquare, Send, X } from 'lucide-react';
import { lookupOrderFromFirestore } from '../services/firestoreService';
import type { Discount, Vehicle, WebsiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatbotWidgetProps {
  vehicles: Vehicle[];
  discounts: Discount[];
  settings: WebsiteSettings;
  open: boolean;
  onToggleOpen: (open: boolean) => void;
  prefillMessage?: string;
  onClearPrefill?: () => void;
  initialOrderNumber?: string;
  initialEmail?: string;
  onGoContact: () => void;
}

export function ChatbotWidget({
  vehicles,
  discounts,
  settings,
  open,
  onToggleOpen,
  prefillMessage,
  onClearPrefill,
  initialOrderNumber = '',
  initialEmail = '',
  onGoContact,
}: ChatbotWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: `Welcome to ${settings.businessName}. Ask me about vehicle availability, specifications, USD pricing, how to place an order, or your verified order status. For direct payment instructions, our team is ready on WhatsApp (${settings.whatsappNumber}).`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [email, setEmail] = useState(initialEmail);
  const [showOrderContext, setShowOrderContext] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialOrderNumber) setOrderNumber(initialOrderNumber);
    if (initialEmail) setEmail(initialEmail);
  }, [initialOrderNumber, initialEmail]);

  useEffect(() => {
    if (prefillMessage && open) {
      setInput(prefillMessage);
      onClearPrefill?.();
    }
  }, [prefillMessage, open, onClearPrefill]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      let verifiedOrderContext = 'No verified order lookup was supplied in this session.';
      const cleanOrd = orderNumber.trim();
      const cleanEmail = email.trim();
      if (cleanOrd && cleanEmail) {
        try {
          const lookup = await lookupOrderFromFirestore(cleanOrd, cleanEmail, settings);
          verifiedOrderContext = JSON.stringify({
            orderNumber: lookup.order.orderNumber,
            orderStatus: lookup.order.orderStatus,
            paymentStatus: lookup.order.paymentStatus,
            totalAmountUSD: lookup.order.totalAmount,
            shippingCode: lookup.order.shippingCode ?? 'Pending payment confirmation',
            externalShippingPortal: lookup.externalShipping?.url ?? null,
          });
        } catch {
          verifiedOrderContext =
            'Customer provided an Order Number and Email, but no matching order record was found.';
        }
      }

      const compactInventory = vehicles
        .filter((v) => v.publicationStatus === 'Published')
        .slice(0, 100)
        .map((v) => ({
          id: v.id,
          title: `${v.year} ${v.make} ${v.model} ${v.trim}`,
          priceUSD: v.price,
          mileage: v.mileage,
          bodyStyle: v.bodyStyle,
          fuelType: v.fuelType,
          transmission: v.transmission,
          drivetrain: v.drivetrain,
          availability: v.availability,
        }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          inventory: compactInventory,
          discounts: discounts.filter((d) => d.active),
          settings,
          verifiedOrderContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text:
              data.error ||
              `I could not complete that request. Please message our team directly on WhatsApp at ${settings.whatsappNumber}.`,
          },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Connection interrupted. You can contact our sales team directly on WhatsApp (${settings.whatsappNumber}) or via our Contact page.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = [
    'Which SUVs or hybrids are currently available?',
    'How do I place an order and pay?',
    'When do I receive my shipping code?',
  ];

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2.5">
      {open && (
        <section
          aria-label="Crestline Cars Website Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] bg-white border border-[#E2E2DF] rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#111315] text-white flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">{settings.businessName} Assistant</h2>
              <p className="text-[11px] text-white/75">Inventory, orders & shipping-code help</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowOrderContext((v) => !v)}
                className="px-2 py-1 rounded text-[11px] bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                {showOrderContext ? 'Hide Order ID' : 'Link Order'}
              </button>
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Close assistant"
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showOrderContext && (
            <div className="p-3 bg-[#F8F8F7] border-b border-[#E2E2DF] grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Order # (CLC-...)"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono uppercase border border-[#E2E2DF] rounded-md bg-white"
              />
              <input
                type="email"
                placeholder="Order Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-[#E2E2DF] rounded-md bg-white"
              />
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#F8F8F7] border border-[#E2E2DF] text-[#111315]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-3.5 py-2 text-xs bg-[#F8F8F7] border border-[#E2E2DF] text-[#5C6066]">
                  Checking live records...
                </div>
              </div>
            )}
          </div>

          {messages.length <= 2 && (
            <div className="px-4 py-2 border-t border-[#EFEFED] flex flex-wrap gap-1.5 bg-[#FAFAF9]">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="px-2.5 py-1 rounded-md border border-[#E2E2DF] bg-white text-[11px] text-[#383B40] hover:bg-[#F8F8F7] cursor-pointer text-left"
                >
                  {qp}
                </button>
              ))}
            </div>
          )}

          <div className="px-4 py-2 border-t border-[#EFEFED] bg-[#F8F8F7] flex items-center justify-between gap-2 text-[11px]">
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                `Hello ${settings.businessName}, I would like assistance with a vehicle or payment instructions.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#059669] hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WhatsApp Sales ({settings.whatsappNumber})</span>
            </a>
            <button
              type="button"
              onClick={() => {
                onToggleOpen(false);
                onGoContact();
              }}
              className="font-medium text-[#111315] hover:underline cursor-pointer"
            >
              Contact Form
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-[#E2E2DF] flex items-center gap-2 bg-white"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a car, order, or shipping code..."
              className="flex-1 px-3 py-2 text-xs border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-lg bg-[#059669] text-white hover:bg-[#047857] disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      <div className="flex items-center gap-2">
        <a
          href={buildWhatsAppUrl(
            settings.whatsappNumber,
            `Hello ${settings.businessName}, I have a question about a vehicle listing.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact Crestline Cars on WhatsApp"
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold shadow-lg hover:bg-[#047857] transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => onToggleOpen(!open)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111315] text-white text-xs font-semibold shadow-lg hover:bg-[#23272B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>{open ? 'Close Assistant' : 'Ask Crestline'}</span>
        </button>
      </div>
    </div>
  );
}
