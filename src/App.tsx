import { useCallback, useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer, CheckoutPage } from './components/CartAndCheckout';
import { CatalogPage, DEFAULT_FILTERS, type InventoryFilters } from './components/CatalogPage';
import { ChatbotWidget } from './components/ChatbotWidget';
import { ComparePage } from './components/ComparePage';
import { HomePage } from './components/HomePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage, PurchaseProcessPage } from './components/InfoPages';
import { OrderConfirmationPage, OrderLookupPage } from './components/OrderPages';
import { VehicleDetailPage } from './components/VehicleDetailPage';
import {
  submitEnquiryToFirestore,
  subscribeActiveDiscounts,
  subscribeContent,
  subscribePublishedVehicles,
  subscribeSettings,
} from './services/firestoreService';
import {
  build100Vehicles,
  buildDefaultContent,
  buildDefaultSettings,
  buildSeedDiscounts,
} from './data/catalog100';
import type { Discount, Order, Vehicle, WebsiteContent, WebsiteSettings } from './types';

type RouteView =
  | { name: 'home' }
  | { name: 'vehicles' }
  | { name: 'vehicle_detail'; slug: string }
  | { name: 'compare' }
  | { name: 'checkout' }
  | { name: 'order_confirmation' }
  | { name: 'order_status' }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'faq' }
  | { name: 'purchase_process' }
  | { name: 'policy_refund' }
  | { name: 'policy_terms' }
  | { name: 'policy_privacy' }
  | { name: 'admin' };

function parsePathToRoute(pathname: string): RouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/vehicles') return { name: 'vehicles' };
  if (clean.startsWith('/vehicles/')) {
    return { name: 'vehicle_detail', slug: decodeURIComponent(clean.slice('/vehicles/'.length)) };
  }
  if (clean.startsWith('/category/')) return { name: 'vehicles' };
  if (clean === '/compare') return { name: 'compare' };
  if (clean === '/checkout' || clean === '/cart') return { name: 'checkout' };
  if (clean === '/order-status') return { name: 'order_status' };
  if (clean === '/about') return { name: 'about' };
  if (clean === '/contact') return { name: 'contact' };
  if (clean === '/faq') return { name: 'faq' };
  if (clean === '/purchase-process') return { name: 'purchase_process' };
  if (clean === '/policies/refund') return { name: 'policy_refund' };
  if (clean === '/policies/terms') return { name: 'policy_terms' };
  if (clean === '/policies/privacy') return { name: 'policy_privacy' };
  if (clean === '/admin') return { name: 'admin' };
  return { name: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<RouteView>(() => parsePathToRoute(window.location.pathname));
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => build100Vehicles());
  const [vehiclesFromFirestore, setVehiclesFromFirestore] = useState(false);
  const [discounts, setDiscounts] = useState<Discount[]>(() => buildSeedDiscounts());
  const [settings, setSettings] = useState<WebsiteSettings>(() => buildDefaultSettings());
  const [content, setContent] = useState<WebsiteContent>(() => buildDefaultContent());
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState<InventoryFilters>(DEFAULT_FILTERS);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<Partial<Order> | null>(null);
  const [lookupPrefill, setLookupPrefill] = useState<{ orderNumber: string; email: string }>({
    orderNumber: '',
    email: '',
  });

  const [chatOpen, setChatOpen] = useState(false);
  const [chatPrefill, setChatPrefill] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const navigate = useCallback((next: RouteView, urlPath: string) => {
    setRoute(next);
    setMobileMenuOpen(false);
    if (window.location.pathname !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    let vehiclesLoaded = false;
    const unsubVehicles = subscribePublishedVehicles((list, fromFs) => {
      setVehicles(list);
      setVehiclesFromFirestore(fromFs);
      if (!vehiclesLoaded) {
        vehiclesLoaded = true;
        setLoading(false);
      }
    });
    const unsubDiscounts = subscribeActiveDiscounts((list) => {
      setDiscounts(list);
    });
    const unsubSettings = subscribeSettings((nextSettings) => {
      setSettings(nextSettings);
    });
    const unsubContent = subscribeContent((nextContent) => {
      setContent(nextContent);
    });

    const fallbackTimer = setTimeout(() => setLoading(false), 1800);

    return () => {
      clearTimeout(fallbackTimer);
      unsubVehicles();
      unsubDiscounts();
      unsubSettings();
      unsubContent();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // SEO Dynamic Page Titles & Descriptions (PRD 10.3)
  useEffect(() => {
    const baseName = settings?.businessName || 'Crestline Cars';
    let title = `${baseName} — New & Low-Mileage Vehicles`;
    if (route.name === 'vehicles') title = `Vehicle Inventory | ${baseName}`;
    if (route.name === 'compare') title = `Compare Vehicles | ${baseName}`;
    if (route.name === 'checkout') title = `Submit Purchase Order | ${baseName}`;
    if (route.name === 'order_status') title = `Order Status & Shipping Code | ${baseName}`;
    if (route.name === 'about') title = `About Us | ${baseName}`;
    if (route.name === 'contact') title = `Contact Us | ${baseName}`;
    if (route.name === 'faq') title = `Frequently Asked Questions | ${baseName}`;
    if (route.name === 'purchase_process') title = `Purchase Process | ${baseName}`;
    if (route.name === 'admin') title = `Admin Dashboard | ${baseName}`;
    if (route.name === 'vehicle_detail') {
      const veh = vehicles.find((v) => v.slug === route.slug || v.id === route.slug);
      if (veh) title = `${veh.year} ${veh.make} ${veh.model} (${veh.trim}) | ${baseName}`;
    }
    document.title = title;
  }, [route, settings, vehicles]);

  const addToCart = (vehicle: Vehicle) => {
    if (vehicle.availability !== 'Available' || vehicle.publicationStatus !== 'Published') {
      showToast('This vehicle is not available for purchase.');
      return;
    }
    if (!cartIds.includes(vehicle.id)) {
      setCartIds((prev) => [...prev, vehicle.id]);
      showToast(`Added ${vehicle.year} ${vehicle.make} ${vehicle.model} to cart.`);
    }
    setCartOpen(true);
  };

  const buyNow = (vehicle: Vehicle) => {
    if (vehicle.availability !== 'Available' || vehicle.publicationStatus !== 'Published') {
      showToast('This vehicle is not available for purchase.');
      return;
    }
    if (!cartIds.includes(vehicle.id)) {
      setCartIds((prev) => [...prev, vehicle.id]);
    }
    setCartOpen(false);
    navigate({ name: 'checkout' }, '/checkout');
  };

  const toggleCompare = (vehicle: Vehicle) => {
    if (compareIds.includes(vehicle.id)) {
      setCompareIds((prev) => prev.filter((id) => id !== vehicle.id));
      showToast(`Removed ${vehicle.make} ${vehicle.model} from compare.`);
    } else {
      if (compareIds.length >= 3) {
        showToast('You can compare up to 3 vehicles at once.');
        return;
      }
      setCompareIds((prev) => [...prev, vehicle.id]);
      showToast(`Added ${vehicle.make} ${vehicle.model} to compare.`);
    }
  };

  const handleSubmitEnquiry = async (payload: {
    customerName: string;
    email: string;
    phone: string;
    country: string;
    subject: string;
    vehicleId?: string;
    message: string;
    channel: 'Contact Form' | 'Vehicle Enquiry' | 'Chatbot' | 'Refund Request';
  }) => {
    const veh = payload.vehicleId ? vehicles.find((v) => v.id === payload.vehicleId) : undefined;
    await submitEnquiryToFirestore({
      ...payload,
      vehicleTitle: veh ? `${veh.year} ${veh.make} ${veh.model}` : undefined,
    });
  };

  const cartVehicles = vehicles.filter(
    (v) => cartIds.includes(v.id) && v.availability === 'Available' && v.publicationStatus === 'Published',
  );
  const compareVehicles = vehicles.filter((v) => compareIds.includes(v.id));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F8F7] text-sm text-[#5C6066]">
        Loading Crestline Cars...
      </div>
    );
  }

  const activeDetailVehicle =
    route.name === 'vehicle_detail'
      ? vehicles.find((v) => v.slug === route.slug || v.id === route.slug)
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101214]">
      {/* Slim Dismissible Promo Banner (only on public routes) */}
      {route.name !== 'admin' && content.promoBannerEnabled && !promoDismissed && content.promoBannerText && (
        <div className="bg-[#101214] text-white px-4 py-2 text-xs flex items-center justify-center gap-4">
          <span className="truncate">{content.promoBannerText}</span>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss promotional banner"
            className="text-white/70 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Bar Contract: [Brand Wordmark] — [5 Single-Line Nav Links] — [Cart Primary Action] (NO Sign Up) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E6E6E2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark Only */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate({ name: 'home' }, '/');
            }}
            className="font-[var(--font-display)] text-xl font-bold tracking-tight text-[#101214] whitespace-nowrap shrink-0"
          >
            Crestline <span className="text-[#059669]">Cars</span>
          </a>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
            <a
              href="/vehicles"
              onClick={(e) => {
                e.preventDefault();
                navigate({ name: 'vehicles' }, '/vehicles');
              }}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'vehicles' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Inventory
            </a>
            <a
              href="/compare"
              onClick={(e) => {
                e.preventDefault();
                navigate({ name: 'compare' }, '/compare');
              }}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'compare' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Compare{compareVehicles.length > 0 ? ` (${compareVehicles.length})` : ''}
            </a>
            <a
              href="/purchase-process"
              onClick={(e) => {
                e.preventDefault();
                navigate({ name: 'purchase_process' }, '/purchase-process');
              }}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'purchase_process' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              How It Works
            </a>
            <a
              href="/order-status"
              onClick={(e) => {
                e.preventDefault();
                navigate({ name: 'order_status' }, '/order-status');
              }}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'order_status' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Order Status
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate({ name: 'about' }, '/about');
              }}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'about' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              About Us
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action (Cart) + Mobile Menu Trigger — NO Sign Up button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cart ({cartVehicles.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg border border-[#E6E6E2] text-[#101214] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#E2E2DF] bg-white px-4 py-3 flex flex-col gap-2 text-sm font-medium">
            <button type="button" onClick={() => navigate({ name: 'vehicles' }, '/vehicles')} className="text-left py-2">
              Inventory
            </button>
            <button type="button" onClick={() => navigate({ name: 'compare' }, '/compare')} className="text-left py-2">
              Compare ({compareVehicles.length})
            </button>
            <button type="button" onClick={() => navigate({ name: 'purchase_process' }, '/purchase-process')} className="text-left py-2">
              How It Works
            </button>
            <button type="button" onClick={() => navigate({ name: 'order_status' }, '/order-status')} className="text-left py-2">
              Order Status & Shipping Code
            </button>
            <button type="button" onClick={() => navigate({ name: 'contact' }, '/contact')} className="text-left py-2">
              Contact Us
            </button>
            <button type="button" onClick={() => navigate({ name: 'admin' }, '/admin')} className="text-left py-2 text-[#1D4ED8]">
              Administrator Portal
            </button>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {route.name === 'home' && (
          <HomePage
            vehicles={vehicles}
            discounts={discounts}
            settings={settings}
            content={content}
            cartIds={cartIds}
            compareIds={compareIds}
            onViewDetails={(v) => navigate({ name: 'vehicle_detail', slug: v.slug }, `/vehicles/${v.slug}`)}
            onAddToCart={addToCart}
            onBuyNow={buyNow}
            onToggleCompare={toggleCompare}
            onSearchInventory={(next) => {
              setFilters(next);
              navigate({ name: 'vehicles' }, '/vehicles');
            }}
            onGoProcess={() => navigate({ name: 'purchase_process' }, '/purchase-process')}
            onGoContact={() => navigate({ name: 'contact' }, '/contact')}
            onGoFaq={() => navigate({ name: 'faq' }, '/faq')}
            onOpenChat={() => setChatOpen(true)}
          />
        )}

        {route.name === 'vehicles' && (
          <CatalogPage
            vehicles={vehicles}
            discounts={discounts}
            filters={filters}
            onChangeFilters={setFilters}
            cartIds={cartIds}
            compareIds={compareIds}
            onViewDetails={(v) => navigate({ name: 'vehicle_detail', slug: v.slug }, `/vehicles/${v.slug}`)}
            onAddToCart={addToCart}
            onBuyNow={buyNow}
            onToggleCompare={toggleCompare}
          />
        )}

        {route.name === 'vehicle_detail' && (
          activeDetailVehicle ? (
            <VehicleDetailPage
              vehicle={activeDetailVehicle}
              discounts={discounts}
              settings={settings}
              inCart={cartIds.includes(activeDetailVehicle.id)}
              inCompare={compareIds.includes(activeDetailVehicle.id)}
              onBack={() => navigate({ name: 'vehicles' }, '/vehicles')}
              onAddToCart={addToCart}
              onBuyNow={buyNow}
              onToggleCompare={toggleCompare}
              onOpenChatbotWithVehicle={(v) => {
                setChatPrefill(`Tell me more about the ${v.year} ${v.make} ${v.model} (${v.trim}) and how I can place an order.`);
                setChatOpen(true);
              }}
              onSubmitEnquiry={handleSubmitEnquiry}
            />
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center">
              <div className="bg-white border border-[#E2E2DF] rounded-xl p-10">
                <h1 className="text-xl font-bold text-[#111315]">Vehicle Listing Unavailable</h1>
                <p className="mt-2 text-sm text-[#5C6066]">
                  This vehicle may have been sold, reserved, or removed from public inventory.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'vehicles' }, '/vehicles')}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Browse Available Vehicles
                </button>
              </div>
            </div>
          )
        )}

        {route.name === 'compare' && (
          <ComparePage
            vehicles={compareVehicles}
            discounts={discounts}
            cartIds={cartIds}
            onRemoveCompare={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onViewDetails={(v) => navigate({ name: 'vehicle_detail', slug: v.slug }, `/vehicles/${v.slug}`)}
            onAddToCart={addToCart}
            onBrowseAll={() => navigate({ name: 'vehicles' }, '/vehicles')}
          />
        )}

        {route.name === 'checkout' && (
          <CheckoutPage
            vehicles={cartVehicles}
            discounts={discounts}
            settings={settings}
            onRemoveVehicle={(id) => setCartIds((prev) => prev.filter((x) => x !== id))}
            onBackToInventory={() => navigate({ name: 'vehicles' }, '/vehicles')}
            onOrderSuccess={(order, orderedVehicleIds) => {
              setConfirmedOrder(order);
              setCartIds([]);
              if (!vehiclesFromFirestore) {
                setVehicles((prev) =>
                  prev.map((v) => (orderedVehicleIds.includes(v.id) ? { ...v, availability: 'Reserved' } : v)),
                );
              }
              navigate({ name: 'order_confirmation' }, '/order-status');
            }}
          />
        )}

        {route.name === 'order_confirmation' && confirmedOrder && (
          <OrderConfirmationPage
            order={confirmedOrder}
            settings={settings}
            onTrackOrder={(num, em) => {
              setLookupPrefill({ orderNumber: num, email: em });
              navigate({ name: 'order_status' }, '/order-status');
            }}
            onBrowseAll={() => navigate({ name: 'vehicles' }, '/vehicles')}
            onOpenChatWithOrder={(num, em) => {
              setLookupPrefill({ orderNumber: num, email: em });
              setChatPrefill(`Please check the status of my order ${num}.`);
              setChatOpen(true);
            }}
          />
        )}

        {route.name === 'order_status' && (
          <OrderLookupPage
            settings={settings}
            initialOrderNumber={lookupPrefill.orderNumber}
            initialEmail={lookupPrefill.email}
          />
        )}

        {route.name === 'about' && (
          <AboutPage
            content={content}
            settings={settings}
            onBrowseAll={() => navigate({ name: 'vehicles' }, '/vehicles')}
          />
        )}

        {route.name === 'contact' && (
          <ContactPage settings={settings} onSubmitEnquiry={handleSubmitEnquiry} />
        )}

        {route.name === 'faq' && <FaqPage content={content} />}

        {route.name === 'purchase_process' && (
          <PurchaseProcessPage
            content={content}
            settings={settings}
            onBrowseAll={() => navigate({ name: 'vehicles' }, '/vehicles')}
          />
        )}

        {route.name === 'policy_refund' && (
          <PolicyPage
            type="refund"
            settings={settings}
            onGoOrderLookup={() => navigate({ name: 'order_status' }, '/order-status')}
          />
        )}
        {route.name === 'policy_terms' && (
          <PolicyPage
            type="terms"
            settings={settings}
            onGoOrderLookup={() => navigate({ name: 'order_status' }, '/order-status')}
          />
        )}
        {route.name === 'policy_privacy' && (
          <PolicyPage
            type="privacy"
            settings={settings}
            onGoOrderLookup={() => navigate({ name: 'order_status' }, '/order-status')}
          />
        )}

        {route.name === 'admin' && (
          <AdminDashboard
            onPublicDataChanged={() => {}}
            onExitAdmin={() => navigate({ name: 'home' }, '/')}
          />
        )}
      </div>

      {/* Footer */}
      {route.name !== 'admin' && (
        <footer className="bg-[#111315] text-white/80 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
            <div className="space-y-2.5">
              <div className="text-base font-bold text-white">{settings.businessName}</div>
              <p className="text-white/65 leading-relaxed">{settings.tagline}</p>
              <p className="text-white/65">{settings.address}</p>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Vehicles & Orders</div>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => navigate({ name: 'vehicles' }, '/vehicles')} className="text-left hover:text-white cursor-pointer">
                  Browse All Vehicles
                </button>
                <button type="button" onClick={() => navigate({ name: 'compare' }, '/compare')} className="text-left hover:text-white cursor-pointer">
                  Compare Vehicles
                </button>
                <button type="button" onClick={() => navigate({ name: 'purchase_process' }, '/purchase-process')} className="text-left hover:text-white cursor-pointer">
                  Purchase Process
                </button>
                <button type="button" onClick={() => navigate({ name: 'order_status' }, '/order-status')} className="text-left hover:text-white cursor-pointer">
                  Order Status & Shipping Code
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Company & Policies</div>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => navigate({ name: 'about' }, '/about')} className="text-left hover:text-white cursor-pointer">
                  About Us
                </button>
                <button type="button" onClick={() => navigate({ name: 'faq' }, '/faq')} className="text-left hover:text-white cursor-pointer">
                  Frequently Asked Questions
                </button>
                <button type="button" onClick={() => navigate({ name: 'policy_refund' }, '/policies/refund')} className="text-left hover:text-white cursor-pointer">
                  Refund & Cancellation Policy
                </button>
                <button type="button" onClick={() => navigate({ name: 'policy_terms' }, '/policies/terms')} className="text-left hover:text-white cursor-pointer">
                  Terms & Conditions
                </button>
                <button type="button" onClick={() => navigate({ name: 'policy_privacy' }, '/policies/privacy')} className="text-left hover:text-white cursor-pointer">
                  Privacy Policy
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Direct Contact</div>
              <p>WhatsApp: {settings.whatsappNumber}</p>
              <p>Telephone: {settings.phoneNumber}</p>
              <p>Email: {settings.email}</p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'admin' }, '/admin')}
                  className="text-white/70 hover:text-white underline cursor-pointer"
                >
                  Administrator Dashboard
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 py-4 px-4 text-center text-[11px] text-white/55">
            © {new Date().getFullYear()} {settings.businessName}. All rights reserved. Prices listed in USD; payments coordinated directly with our sales desk.
          </div>
        </footer>
      )}

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        vehicles={cartVehicles}
        discounts={discounts}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onRemoveVehicle={(id) => setCartIds((prev) => prev.filter((x) => x !== id))}
        onProceedToOrder={() => navigate({ name: 'checkout' }, '/checkout')}
        onBrowseAll={() => navigate({ name: 'vehicles' }, '/vehicles')}
      />

      {/* Chatbot & WhatsApp Floating Support */}
      {route.name !== 'admin' && (
        <ChatbotWidget
          vehicles={vehicles}
          discounts={discounts}
          settings={settings}
          open={chatOpen}
          onToggleOpen={setChatOpen}
          prefillMessage={chatPrefill}
          onClearPrefill={() => setChatPrefill('')}
          initialOrderNumber={lookupPrefill.orderNumber}
          initialEmail={lookupPrefill.email}
          onGoContact={() => navigate({ name: 'contact' }, '/contact')}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 px-4 py-2.5 rounded-lg bg-[#111315] text-white text-xs font-medium shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
