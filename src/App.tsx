import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { DEFAULT_FILTERS, type InventoryFilters } from './utils/filters';
import { ChatbotWidget } from './components/ChatbotWidget';
import { HomePage } from './components/HomePage';
import { SEOHead } from './components/SEOHead';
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
import { getCategoryBySlug, getGuideBySlug } from './seo/categoriesAndGuides';
import { resolveRouteSeoMeta, type PublicRouteView } from './seo/seoConfig';
import type { Discount, Order, Vehicle, WebsiteContent, WebsiteSettings } from './types';

// Code-split secondary & admin routes to minimize initial mobile JS bundle
const CatalogPage = lazy(() =>
  import('./components/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const VehicleDetailPage = lazy(() =>
  import('./components/VehicleDetailPage').then((m) => ({ default: m.VehicleDetailPage })),
);
const CategoryLandingPage = lazy(() =>
  import('./components/CategoryAndGuidePages').then((m) => ({ default: m.CategoryLandingPage })),
);
const GuidesHubPage = lazy(() =>
  import('./components/CategoryAndGuidePages').then((m) => ({ default: m.GuidesHubPage })),
);
const GuideDetailPage = lazy(() =>
  import('./components/CategoryAndGuidePages').then((m) => ({ default: m.GuideDetailPage })),
);
const ComparePage = lazy(() =>
  import('./components/ComparePage').then((m) => ({ default: m.ComparePage })),
);
const CartDrawer = lazy(() =>
  import('./components/CartAndCheckout').then((m) => ({ default: m.CartDrawer })),
);
const CheckoutPage = lazy(() =>
  import('./components/CartAndCheckout').then((m) => ({ default: m.CheckoutPage })),
);
const OrderConfirmationPage = lazy(() =>
  import('./components/OrderPages').then((m) => ({ default: m.OrderConfirmationPage })),
);
const OrderLookupPage = lazy(() =>
  import('./components/OrderPages').then((m) => ({ default: m.OrderLookupPage })),
);
const AboutPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.ContactPage })),
);
const FaqPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.FaqPage })),
);
const PurchaseProcessPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.PurchaseProcessPage })),
);
const PolicyPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.PolicyPage })),
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

function parsePathToRoute(pathname: string): PublicRouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/vehicles') return { name: 'vehicles' };
  if (clean.startsWith('/vehicles/')) {
    return { name: 'vehicle_detail', slug: decodeURIComponent(clean.slice('/vehicles/'.length)) };
  }
  if (clean.startsWith('/cars/')) {
    return { name: 'category', categorySlug: decodeURIComponent(clean.slice('/cars/'.length)) };
  }
  if (clean.startsWith('/category/')) {
    return { name: 'category', categorySlug: decodeURIComponent(clean.slice('/category/'.length)) };
  }
  if (clean === '/guides') return { name: 'guides' };
  if (clean.startsWith('/guides/')) {
    return { name: 'guide_detail', slug: decodeURIComponent(clean.slice('/guides/'.length)) };
  }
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
  return { name: 'not_found', attemptedPath: clean };
}

function readFiltersFromLocation(): InventoryFilters {
  const params = new URLSearchParams(window.location.search);
  return {
    ...DEFAULT_FILTERS,
    query: params.get('q') || '',
    make: params.get('make') || '',
    bodyStyle: params.get('bodyStyle') || '',
  };
}

export default function App() {
  const [route, setRoute] = useState<PublicRouteView>(() => parsePathToRoute(window.location.pathname));
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => build100Vehicles());
  const [vehiclesFromFirestore, setVehiclesFromFirestore] = useState(false);
  const [discounts, setDiscounts] = useState<Discount[]>(() => buildSeedDiscounts());
  const [settings, setSettings] = useState<WebsiteSettings>(() => buildDefaultSettings());
  const [content, setContent] = useState<WebsiteContent>(() => buildDefaultContent());

  const [filters, setFilters] = useState<InventoryFilters>(() => readFiltersFromLocation());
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

  const navigate = useCallback((next: PublicRouteView, urlPath: string) => {
    setRoute(next);
    setMobileMenuOpen(false);
    if (window.location.pathname + window.location.search !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateByUrl = useCallback(
    (url: string) => {
      const targetUrl = new URL(url, window.location.origin);
      const nextRoute = parsePathToRoute(targetUrl.pathname);
      if (nextRoute.name === 'vehicles') {
        const make = targetUrl.searchParams.get('make') || '';
        const q = targetUrl.searchParams.get('q') || '';
        const bodyStyle = targetUrl.searchParams.get('bodyStyle') || '';
        setFilters({ ...DEFAULT_FILTERS, make, query: q, bodyStyle });
      }
      navigate(nextRoute, `${targetUrl.pathname}${targetUrl.search}`);
    },
    [navigate],
  );

  const handleNavLinkClick = (e: MouseEvent<HTMLAnchorElement>, next: PublicRouteView, urlPath: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(next, urlPath);
  };

  useEffect(() => {
    const unsubVehicles = subscribePublishedVehicles((list, fromFs) => {
      setVehicles(list);
      setVehiclesFromFirestore(fromFs);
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

    return () => {
      unsubVehicles();
      unsubDiscounts();
      unsubSettings();
      unsubContent();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
      setFilters(readFiltersFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const hasFilterQuery =
    route.name === 'vehicles' &&
    Boolean(
      filters.query ||
        filters.make ||
        filters.model ||
        filters.minYear ||
        filters.maxYear ||
        filters.maxPrice ||
        filters.maxMileage ||
        filters.condition ||
        filters.bodyStyle ||
        filters.fuelType ||
        filters.transmission ||
        window.location.search,
    );

  const seoMeta = useMemo(
    () =>
      resolveRouteSeoMeta({
        route,
        vehicles,
        settings,
        content,
        hasFilterQuery,
      }),
    [route, vehicles, settings, content, hasFilterQuery],
  );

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

  const activeDetailVehicle =
    route.name === 'vehicle_detail'
      ? vehicles.find((v) => v.slug === route.slug || v.id === route.slug)
      : undefined;

  const activeCategory = route.name === 'category' ? getCategoryBySlug(route.categorySlug) : undefined;
  const activeGuide = route.name === 'guide_detail' ? getGuideBySlug(route.slug) : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101214]">
      <SEOHead meta={seoMeta} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#101214] focus:text-white focus:rounded-lg focus:text-xs"
      >
        Skip to main content
      </a>

      {/* Slim Dismissible Promo Banner (only on public routes) */}
      {route.name !== 'admin' && content.promoBannerEnabled && !promoDismissed && content.promoBannerText && (
        <div className="bg-[#101214] text-white px-4 py-2 text-xs flex items-center justify-center gap-4">
          <span className="truncate">{content.promoBannerText}</span>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss promotional banner"
            className="text-white/80 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Bar: [Brand Wordmark] — [Single-Line Crawlable Nav Links] — [Cart Primary Action] (NO Sign Up) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E6E6E2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => handleNavLinkClick(e, { name: 'home' }, '/')}
            className="font-[var(--font-display)] text-xl font-bold tracking-tight text-[#101214] whitespace-nowrap shrink-0"
          >
            Crestline <span className="text-[#047857]">Cars</span>
          </a>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
            <a
              href="/vehicles"
              onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'vehicles' || route.name === 'category' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Inventory
            </a>
            <a
              href="/compare"
              onClick={(e) => handleNavLinkClick(e, { name: 'compare' }, '/compare')}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'compare' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Compare{compareVehicles.length > 0 ? ` (${compareVehicles.length})` : ''}
            </a>
            <a
              href="/purchase-process"
              onClick={(e) => handleNavLinkClick(e, { name: 'purchase_process' }, '/purchase-process')}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'purchase_process' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              How It Works
            </a>
            <a
              href="/guides"
              onClick={(e) => handleNavLinkClick(e, { name: 'guides' }, '/guides')}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'guides' || route.name === 'guide_detail' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              Buying Guides
            </a>
            <a
              href="/about"
              onClick={(e) => handleNavLinkClick(e, { name: 'about' }, '/about')}
              className={`hover:text-[#101214] transition-colors whitespace-nowrap shrink-0 ${
                route.name === 'about' ? 'text-[#101214] font-semibold' : ''
              }`}
            >
              About Us
            </a>
          </nav>

          {/* Primary Action (Cart) + Mobile Menu Trigger — NO Sign Up button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cart ({cartVehicles.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-[#E6E6E2] text-[#101214] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer with Crawlable Anchors */}
        {mobileMenuOpen && (
          <nav aria-label="Mobile navigation" className="md:hidden border-t border-[#E2E2DF] bg-white px-4 py-3 flex flex-col gap-2 text-sm font-medium">
            <a href="/vehicles" onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')} className="py-2">
              Inventory
            </a>
            <a href="/compare" onClick={(e) => handleNavLinkClick(e, { name: 'compare' }, '/compare')} className="py-2">
              Compare ({compareVehicles.length})
            </a>
            <a href="/purchase-process" onClick={(e) => handleNavLinkClick(e, { name: 'purchase_process' }, '/purchase-process')} className="py-2">
              How It Works
            </a>
            <a href="/guides" onClick={(e) => handleNavLinkClick(e, { name: 'guides' }, '/guides')} className="py-2">
              Buying Guides
            </a>
            <a href="/order-status" onClick={(e) => handleNavLinkClick(e, { name: 'order_status' }, '/order-status')} className="py-2">
              Order Status &amp; Shipping Code
            </a>
            <a href="/contact" onClick={(e) => handleNavLinkClick(e, { name: 'contact' }, '/contact')} className="py-2">
              Contact Us
            </a>
            <a href="/admin" onClick={(e) => handleNavLinkClick(e, { name: 'admin' }, '/admin')} className="py-2 text-[#1D4ED8]">
              Administrator Portal
            </a>
          </nav>
        )}
      </header>

      {/* Main Content Landmark */}
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-[#52575E]">
              Loading page...
            </div>
          }
        >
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
                const params = new URLSearchParams();
                if (next.make) params.set('make', next.make);
                if (next.query) params.set('q', next.query);
                const qs = params.toString();
                navigate({ name: 'vehicles' }, qs ? `/vehicles?${qs}` : '/vehicles');
              }}
              onNavigateUrl={navigateByUrl}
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
              onNavigateUrl={navigateByUrl}
            />
          )}

          {route.name === 'category' && (
            activeCategory ? (
              <CategoryLandingPage
                category={activeCategory}
                vehicles={vehicles}
                discounts={discounts}
                cartIds={cartIds}
                compareIds={compareIds}
                onNavigateUrl={navigateByUrl}
                onViewDetails={(v) => navigate({ name: 'vehicle_detail', slug: v.slug }, `/vehicles/${v.slug}`)}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                onToggleCompare={toggleCompare}
              />
            ) : (
              <div className="max-w-3xl mx-auto px-4 py-16 text-center">
                <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 space-y-4">
                  <h1 className="text-xl font-bold text-[#111315]">Vehicle Category Not Found</h1>
                  <p className="text-sm text-[#52575E]">Explore all available vehicles in our inventory.</p>
                  <a
                    href="/vehicles"
                    onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')}
                    className="inline-block px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold"
                  >
                    Browse All Vehicles
                  </a>
                </div>
              </div>
            )
          )}

          {route.name === 'vehicle_detail' && (
            activeDetailVehicle ? (
              <VehicleDetailPage
                vehicle={activeDetailVehicle}
                allVehicles={vehicles}
                discounts={discounts}
                settings={settings}
                cartIds={cartIds}
                compareIds={compareIds}
                onNavigateUrl={navigateByUrl}
                onViewDetails={(v) => navigate({ name: 'vehicle_detail', slug: v.slug }, `/vehicles/${v.slug}`)}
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
                <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 space-y-4">
                  <h1 className="text-xl font-bold text-[#111315]">Vehicle Listing Unavailable</h1>
                  <p className="text-sm text-[#52575E]">
                    This vehicle may have been sold, reserved, or removed from public inventory.
                  </p>
                  <a
                    href="/vehicles"
                    onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')}
                    className="inline-block px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold"
                  >
                    Browse Available Vehicles
                  </a>
                </div>
              </div>
            )
          )}

          {route.name === 'guides' && <GuidesHubPage onNavigateUrl={navigateByUrl} />}

          {route.name === 'guide_detail' && (
            activeGuide ? (
              <GuideDetailPage guide={activeGuide} onNavigateUrl={navigateByUrl} />
            ) : (
              <div className="max-w-3xl mx-auto px-4 py-16 text-center">
                <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 space-y-4">
                  <h1 className="text-xl font-bold text-[#111315]">Buying Guide Not Found</h1>
                  <a
                    href="/guides"
                    onClick={(e) => handleNavLinkClick(e, { name: 'guides' }, '/guides')}
                    className="inline-block px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold"
                  >
                    View All Buying Guides
                  </a>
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

          {route.name === 'not_found' && (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center">
              <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 space-y-4">
                <h1 className="text-2xl font-bold text-[#111315]">Page Not Found</h1>
                <p className="text-sm text-[#52575E]">
                  The page <span className="font-mono">{route.attemptedPath}</span> could not be found on Crestline Cars.
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <a
                    href="/"
                    onClick={(e) => handleNavLinkClick(e, { name: 'home' }, '/')}
                    className="px-5 py-2.5 rounded-lg border border-[#DCDCD7] text-sm font-semibold text-[#111315]"
                  >
                    Go to Homepage
                  </a>
                  <a
                    href="/vehicles"
                    onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')}
                    className="px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold"
                  >
                    Browse Vehicles
                  </a>
                </div>
              </div>
            </div>
          )}
        </Suspense>
      </main>

      {/* Crawlable Semantic Footer */}
      {route.name !== 'admin' && (
        <footer className="bg-[#111315] text-white/85 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
            <div className="space-y-2.5">
              <div className="text-base font-bold text-white">{settings.businessName}</div>
              <p className="text-white/75 leading-relaxed">{settings.tagline}</p>
              <p className="text-white/75">{settings.address}</p>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Vehicles &amp; Categories</div>
              <nav aria-label="Footer vehicle links" className="flex flex-col gap-1.5">
                <a href="/vehicles" onClick={(e) => handleNavLinkClick(e, { name: 'vehicles' }, '/vehicles')} className="hover:text-white">
                  Browse All Vehicles
                </a>
                <a href="/cars/suvs-for-sale" onClick={(e) => handleNavLinkClick(e, { name: 'category', categorySlug: 'suvs-for-sale' }, '/cars/suvs-for-sale')} className="hover:text-white">
                  SUVs for Sale
                </a>
                <a href="/cars/sedans-for-sale" onClick={(e) => handleNavLinkClick(e, { name: 'category', categorySlug: 'sedans-for-sale' }, '/cars/sedans-for-sale')} className="hover:text-white">
                  Sedans for Sale
                </a>
                <a href="/cars/pickup-trucks-for-sale" onClick={(e) => handleNavLinkClick(e, { name: 'category', categorySlug: 'pickup-trucks-for-sale' }, '/cars/pickup-trucks-for-sale')} className="hover:text-white">
                  Pickup Trucks for Sale
                </a>
                <a href="/compare" onClick={(e) => handleNavLinkClick(e, { name: 'compare' }, '/compare')} className="hover:text-white">
                  Compare Vehicles
                </a>
              </nav>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Company &amp; Buying Guides</div>
              <nav aria-label="Footer company links" className="flex flex-col gap-1.5">
                <a href="/guides" onClick={(e) => handleNavLinkClick(e, { name: 'guides' }, '/guides')} className="hover:text-white">
                  Used Car Buying Guides
                </a>
                <a href="/purchase-process" onClick={(e) => handleNavLinkClick(e, { name: 'purchase_process' }, '/purchase-process')} className="hover:text-white">
                  Purchase Process
                </a>
                <a href="/order-status" onClick={(e) => handleNavLinkClick(e, { name: 'order_status' }, '/order-status')} className="hover:text-white">
                  Order Status &amp; Shipping Code
                </a>
                <a href="/about" onClick={(e) => handleNavLinkClick(e, { name: 'about' }, '/about')} className="hover:text-white">
                  About Us
                </a>
                <a href="/faq" onClick={(e) => handleNavLinkClick(e, { name: 'faq' }, '/faq')} className="hover:text-white">
                  Frequently Asked Questions
                </a>
                <a href="/policies/refund" onClick={(e) => handleNavLinkClick(e, { name: 'policy_refund' }, '/policies/refund')} className="hover:text-white">
                  Refund &amp; Cancellation Policy
                </a>
                <a href="/policies/terms" onClick={(e) => handleNavLinkClick(e, { name: 'policy_terms' }, '/policies/terms')} className="hover:text-white">
                  Terms &amp; Conditions
                </a>
                <a href="/policies/privacy" onClick={(e) => handleNavLinkClick(e, { name: 'policy_privacy' }, '/policies/privacy')} className="hover:text-white">
                  Privacy Policy
                </a>
              </nav>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-white">Direct Contact</div>
              <p>WhatsApp: {settings.whatsappNumber}</p>
              <p>Telephone: {settings.phoneNumber}</p>
              <p>Email: {settings.email}</p>
              <div className="pt-2 flex flex-col gap-1.5">
                <a href="/contact" onClick={(e) => handleNavLinkClick(e, { name: 'contact' }, '/contact')} className="text-white/85 hover:text-white underline">
                  Contact Sales Desk
                </a>
                <a href="/admin" onClick={(e) => handleNavLinkClick(e, { name: 'admin' }, '/admin')} className="text-white/75 hover:text-white underline">
                  Administrator Dashboard
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 py-4 px-4 text-center text-[11px] text-white/65">
            © {new Date().getFullYear()} {settings.businessName}. All rights reserved. Prices listed in USD; payments coordinated directly with our sales desk.
          </div>
        </footer>
      )}

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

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
