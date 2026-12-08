import { useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { SEO_CATEGORIES } from '../seo/categoriesAndGuides';
import type { Discount, Vehicle, WebsiteContent, WebsiteSettings } from '../types';
import { buildWhatsAppUrl, formatUSD, getPrimaryImage } from '../utils/format';
import { DEFAULT_FILTERS, type InventoryFilters } from '../utils/filters';
import { VehicleCard } from './VehicleCard';

interface HomePageProps {
  vehicles: Vehicle[];
  discounts: Discount[];
  settings: WebsiteSettings;
  content: WebsiteContent;
  cartIds: string[];
  compareIds: string[];
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBuyNow: (vehicle: Vehicle) => void;
  onToggleCompare: (vehicle: Vehicle) => void;
  onSearchInventory: (nextFilters: InventoryFilters) => void;
  onNavigateUrl: (url: string) => void;
  onOpenChat: () => void;
}

type SortTab = 'featured' | 'recent' | 'price_asc' | 'mileage_asc' | 'under_5000';

const HOME_PAGE_SIZE = 24;

export function HomePage({
  vehicles,
  discounts,
  settings,
  content,
  cartIds,
  compareIds,
  onViewDetails,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onSearchInventory,
  onNavigateUrl,
  onOpenChat,
}: HomePageProps) {
  const [featuredOffset, setFeaturedOffset] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [selectedYearRange, setSelectedYearRange] = useState('');
  const [selectedTransmission, setSelectedTransmission] = useState('');
  const [selectedBodyStyle, setSelectedBodyStyle] = useState('');
  const [selectedMake, setSelectedMake] = useState('');
  const [selectedPriceCap, setSelectedPriceCap] = useState('');
  const [sortTab, setSortTab] = useState<SortTab>('featured');
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateUrl(url);
  };

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.publicationStatus === 'Published' && v.availability === 'Available'),
    [vehicles],
  );

  // Featured pool for the 5-Photo Editorial Mosaic
  const featuredPool = useMemo(() => {
    const f = availableVehicles.filter((v) => v.featured);
    return f.length >= 5 ? f : availableVehicles.slice(0, 8);
  }, [availableVehicles]);

  const activeHeroVehicle = featuredPool[featuredOffset % Math.max(1, featuredPool.length)] || availableVehicles[0];
  const mosaicRightTiles = useMemo(() => {
    if (!activeHeroVehicle) return [];
    const others: Array<{ url: string; label: string; vehicle: Vehicle }> = [];
    if (activeHeroVehicle.images[1]) {
      others.push({
        url: activeHeroVehicle.images[1].url,
        label: 'Cabin & Cockpit',
        vehicle: activeHeroVehicle,
      });
    }
    for (let i = 1; i <= 4; i++) {
      if (others.length >= 4) break;
      const v = featuredPool[(featuredOffset + i) % featuredPool.length];
      if (v) {
        others.push({
          url: getPrimaryImage(v),
          label: `${v.year} ${v.make} ${v.model} · ${formatUSD(v.price)}`,
          vehicle: v,
        });
      }
    }
    return others.slice(0, 4);
  }, [activeHeroVehicle, featuredPool, featuredOffset]);

  const uniqueMakes = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.make))).sort(),
    [availableVehicles],
  );
  const uniqueTransmissions = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.transmission))).sort(),
    [availableVehicles],
  );
  const uniqueBodyStyles = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.bodyStyle))).sort(),
    [availableVehicles],
  );

  const filteredVehicles = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const list = availableVehicles.filter((v) => {
      if (q) {
        const hay = `${v.year} ${v.make} ${v.model} ${v.trim} ${v.bodyStyle} ${v.fuelType} ${v.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedMake && v.make !== selectedMake) return false;
      if (selectedBodyStyle && v.bodyStyle !== selectedBodyStyle) return false;
      if (selectedTransmission && v.transmission !== selectedTransmission) return false;
      if (selectedPriceCap && v.price > Number(selectedPriceCap)) return false;
      if (selectedYearRange === '2015+' && v.year < 2015) return false;
      if (selectedYearRange === '2010-2014' && (v.year < 2010 || v.year > 2014)) return false;
      if (selectedYearRange === 'pre-2010' && v.year >= 2010) return false;
      if (sortTab === 'under_5000' && v.price > 5000) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortTab === 'price_asc' || sortTab === 'under_5000') return a.price - b.price;
      if (sortTab === 'mileage_asc') return a.mileage - b.mileage;
      if (sortTab === 'recent') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [
    availableVehicles,
    searchInput,
    selectedMake,
    selectedBodyStyle,
    selectedTransmission,
    selectedPriceCap,
    selectedYearRange,
    sortTab,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / HOME_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleVehicles = filteredVehicles.slice((safePage - 1) * HOME_PAGE_SIZE, safePage * HOME_PAGE_SIZE);

  const resetAllFilters = () => {
    setSearchInput('');
    setSelectedYearRange('');
    setSelectedTransmission('');
    setSelectedBodyStyle('');
    setSelectedMake('');
    setSelectedPriceCap('');
    setSortTab('featured');
    setPage(1);
    setOpenPopover(null);
  };

  const hasFilters = Boolean(
    searchInput || selectedYearRange || selectedTransmission || selectedBodyStyle || selectedMake || selectedPriceCap,
  );

  const togglePopover = (name: string) => {
    setOpenPopover((prev) => (prev === name ? null : name));
  };

  return (
    <div className="bg-white">
      {/* Sub-Header Editorial Search Ribbon */}
      <div className="border-b border-[#E6E6E2] bg-[#FAF9F6]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
            }}
            className="flex-1 max-w-2xl relative flex items-center"
          >
            <Search className="w-4 h-4 text-[#52575E] absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search for cars"
              placeholder="Search for cars (ex. BMW, Audi, Toyota, Ford, Porsche)..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-24 py-2.5 text-sm bg-[#F1F1EE] border border-[#E6E6E2] rounded-lg text-[#101214] placeholder:text-[#52575E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setPage(1);
                }}
                className="absolute right-20 text-xs text-[#52575E] hover:text-[#101214] px-2 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 px-3.5 py-1.5 rounded-md bg-[#101214] text-white text-xs font-semibold hover:bg-[#23272B] cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex items-center justify-between md:justify-end gap-4 text-xs text-[#4B5563]">
            <span className="tabular-nums">
              <strong className="text-[#101214]">{availableVehicles.length}</strong> curated vehicles · <strong className="text-[#047857]">$2,000 – $8,500</strong>
            </span>
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, `Hello ${settings.businessName}, I am browsing your inventory.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#047857] hover:underline whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WhatsApp Desk</span>
            </a>
          </div>
        </div>
      </div>

      {/* Primary Semantic H1 Dealership Intro */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight text-balance">
            Find Affordable New and Used Cars for Sale
          </h1>
          <p className="mt-1 text-sm font-normal text-[#4B5563] max-w-2xl">
            Browse inspected low-mileage sedans, SUVs, pickup trucks, hybrids, and crossovers across the United States priced from $2,000 and above.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a
            href="/cars/suvs-for-sale"
            onClick={(e) => handleLink(e, '/cars/suvs-for-sale')}
            className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-[#101214] hover:border-[#047857] hover:text-[#047857] font-medium"
          >
            SUVs
          </a>
          <a
            href="/cars/sedans-for-sale"
            onClick={(e) => handleLink(e, '/cars/sedans-for-sale')}
            className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-[#101214] hover:border-[#047857] hover:text-[#047857] font-medium"
          >
            Sedans
          </a>
          <a
            href="/cars/pickup-trucks-for-sale"
            onClick={(e) => handleLink(e, '/cars/pickup-trucks-for-sale')}
            className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-[#101214] hover:border-[#047857] hover:text-[#047857] font-medium"
          >
            Pickup Trucks
          </a>
          <a
            href="/cars/low-mileage-used-cars"
            onClick={(e) => handleLink(e, '/cars/low-mileage-used-cars')}
            className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-[#101214] hover:border-[#047857] hover:text-[#047857] font-medium"
          >
            Low Mileage
          </a>
        </div>
      </section>

      {/* Signature 5-Photo Featured Editorial Mosaic with Crawlable Anchor Links */}
      {activeHeroVehicle && (
        <section aria-label="Featured Vehicle Showcase" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 rounded-2xl overflow-hidden">
            {/* Large Primary Hero Tile */}
            <a
              href={`/vehicles/${encodeURIComponent(activeHeroVehicle.slug)}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onViewDetails(activeHeroVehicle);
              }}
              className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:h-[400px] bg-[#101214] overflow-hidden block group"
            >
              <img
                src={getPrimaryImage(activeHeroVehicle)}
                alt={`${activeHeroVehicle.year} ${activeHeroVehicle.make} ${activeHeroVehicle.model} ${activeHeroVehicle.trim} — Featured Vehicle at Crestline Cars`}
                width={960}
                height={600}
                fetchPriority="high"
                decoding="sync"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/45" />

              {/* Top-left Featured Marker */}
              <div className="absolute top-4 left-4">
                <span className="px-2.5 py-1 rounded bg-white/95 text-[#101214] text-[11px] font-bold tracking-wider uppercase">
                  Featured
                </span>
              </div>

              {/* Top-right Headline & Trim Spec */}
              <div className="absolute top-4 right-4 left-24 text-right text-white">
                <h2 className="text-lg sm:text-2xl font-bold tracking-tight drop-shadow-sm text-balance">
                  {activeHeroVehicle.year} {activeHeroVehicle.make} {activeHeroVehicle.model} {activeHeroVehicle.trim}
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-white/85">
                  {activeHeroVehicle.transmission} · {activeHeroVehicle.fuelType} · {Math.round(activeHeroVehicle.mileage / 1000)}k Miles
                </p>
              </div>

              {/* Bottom-left Price Tag */}
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#101214]/90 backdrop-blur-sm text-white text-sm">
                <span className="text-white/80 text-xs">{activeHeroVehicle.condition}</span>
                <span className="text-white/35" aria-hidden="true">·</span>
                <span className="font-mono font-bold text-base tabular-nums">
                  {formatUSD(activeHeroVehicle.price)}
                </span>
              </div>
            </a>

            {/* Right 2x2 Mosaic Tiles */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 relative lg:h-[400px]">
              {mosaicRightTiles.map((tile, idx) => (
                <a
                  key={`${tile.vehicle.id}-${idx}`}
                  href={`/vehicles/${encodeURIComponent(tile.vehicle.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onViewDetails(tile.vehicle);
                  }}
                  className="relative h-40 lg:h-full bg-[#ECECE8] overflow-hidden block group"
                >
                  <img
                    src={tile.url}
                    alt={`${tile.label} — Crestline Cars`}
                    width={480}
                    height={300}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <span className="absolute bottom-2.5 left-2.5 right-10 text-[11px] font-medium text-white truncate">
                    {tile.label}
                  </span>
                </a>
              ))}

              {/* Carousel Prev / Next Controls */}
              {featuredPool.length > 1 && (
                <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-lg p-1 shadow-md border border-[#E6E6E2]">
                  <button
                    type="button"
                    aria-label="Previous featured vehicle"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFeaturedOffset((prev) => (prev - 1 + featuredPool.length) % featuredPool.length);
                    }}
                    className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#101214] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured vehicle"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFeaturedOffset((prev) => (prev + 1) % featuredPool.length);
                    }}
                    className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#101214] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Inventory Section: Filter Popovers + Underline Sort Tabs + 4-Column Luxury Grid */}
      <section aria-label="Explore Our Available Cars" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6">
          {/* Left: Heading + Dropdown Filter Chips */}
          <div className="flex flex-wrap items-center gap-2.5 relative">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101214] tracking-tight mr-2">
              Explore Our Available Cars
            </h2>

            {/* Years Filter */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'years'}
                onClick={() => togglePopover('years')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedYearRange
                    ? 'border-[#101214] bg-[#101214] text-white'
                    : 'border-[#DCDCD7] bg-white text-[#101214] hover:border-[#101214]'
                }`}
              >
                <span>{selectedYearRange || 'Years'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openPopover === 'years' && (
                <div className="absolute left-0 mt-1.5 w-44 bg-white border border-[#E6E6E2] rounded-xl shadow-xl p-1.5 z-30 text-xs">
                  {[
                    { label: 'All Years', val: '' },
                    { label: '2015 & Newer', val: '2015+' },
                    { label: '2010 – 2014', val: '2010-2014' },
                    { label: '2009 & Older', val: 'pre-2010' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSelectedYearRange(opt.val);
                        setPage(1);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] text-[#101214] cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Transmission Filter */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'transmission'}
                onClick={() => togglePopover('transmission')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedTransmission
                    ? 'border-[#101214] bg-[#101214] text-white'
                    : 'border-[#DCDCD7] bg-white text-[#101214] hover:border-[#101214]'
                }`}
              >
                <span>{selectedTransmission || 'Transmission'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openPopover === 'transmission' && (
                <div className="absolute left-0 mt-1.5 w-52 max-h-64 overflow-y-auto bg-white border border-[#E6E6E2] rounded-xl shadow-xl p-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTransmission('');
                      setPage(1);
                      setOpenPopover(null);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] font-medium cursor-pointer"
                  >
                    All Transmissions
                  </button>
                  {uniqueTransmissions.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSelectedTransmission(t);
                        setPage(1);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Body Style Filter */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'bodyStyle'}
                onClick={() => togglePopover('bodyStyle')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedBodyStyle
                    ? 'border-[#101214] bg-[#101214] text-white'
                    : 'border-[#DCDCD7] bg-white text-[#101214] hover:border-[#101214]'
                }`}
              >
                <span>{selectedBodyStyle || 'Body Style'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openPopover === 'bodyStyle' && (
                <div className="absolute left-0 mt-1.5 w-48 bg-white border border-[#E6E6E2] rounded-xl shadow-xl p-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBodyStyle('');
                      setPage(1);
                      setOpenPopover(null);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] font-medium cursor-pointer"
                  >
                    All Body Styles
                  </button>
                  {uniqueBodyStyles.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setSelectedBodyStyle(b);
                        setPage(1);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Make Filter */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'make'}
                onClick={() => togglePopover('make')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedMake
                    ? 'border-[#101214] bg-[#101214] text-white'
                    : 'border-[#DCDCD7] bg-white text-[#101214] hover:border-[#101214]'
                }`}
              >
                <span>{selectedMake || 'Make'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openPopover === 'make' && (
                <div className="absolute left-0 mt-1.5 w-48 max-h-64 overflow-y-auto bg-white border border-[#E6E6E2] rounded-xl shadow-xl p-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMake('');
                      setPage(1);
                      setOpenPopover(null);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] font-medium cursor-pointer"
                  >
                    All Makes
                  </button>
                  {uniqueMakes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSelectedMake(m);
                        setPage(1);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price Filter */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'price'}
                onClick={() => togglePopover('price')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedPriceCap
                    ? 'border-[#101214] bg-[#101214] text-white'
                    : 'border-[#DCDCD7] bg-white text-[#101214] hover:border-[#101214]'
                }`}
              >
                <span>{selectedPriceCap ? `Up to $${Number(selectedPriceCap).toLocaleString()}` : 'Price'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openPopover === 'price' && (
                <div className="absolute left-0 mt-1.5 w-44 bg-white border border-[#E6E6E2] rounded-xl shadow-xl p-1.5 z-30 text-xs">
                  {[
                    { label: 'All ($2,000 – $8,500)', val: '' },
                    { label: 'Up to $3,500', val: '3500' },
                    { label: 'Up to $5,000', val: '5000' },
                    { label: 'Up to $6,500', val: '6500' },
                    { label: 'Up to $8,500', val: '8500' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSelectedPriceCap(opt.val);
                        setPage(1);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-[#047857] hover:underline px-1 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Right: Underline Sort Tabs */}
          <div className="flex items-center gap-5 overflow-x-auto border-b border-[#EFEFED] lg:border-b-0 pb-1 lg:pb-0 text-xs font-medium">
            {[
              { id: 'featured', label: 'Featured' },
              { id: 'recent', label: 'Newly listed' },
              { id: 'under_5000', label: 'Under $5,000' },
              { id: 'mileage_asc', label: 'Lowest mileage' },
              { id: 'price_asc', label: 'Lowest price' },
            ].map((t) => {
              const active = sortTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSortTab(t.id as SortTab);
                    setPage(1);
                  }}
                  className={`pb-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#101214] text-[#101214] font-semibold'
                      : 'border-transparent text-[#52575E] hover:text-[#101214]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Column Vehicle Grid */}
        {visibleVehicles.length === 0 ? (
          <div className="p-12 rounded-xl border border-[#E6E6E2] bg-[#FAF9F6] text-center">
            <h3 className="text-base font-semibold text-[#101214]">No vehicles match your active filters</h3>
            <p className="mt-1 text-xs text-[#52575E]">Reset filters to browse all curated listings.</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 px-4 py-2 rounded-lg bg-[#101214] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Vehicles
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
              {visibleVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  discounts={discounts}
                  inCart={cartIds.includes(vehicle.id)}
                  inCompare={compareIds.includes(vehicle.id)}
                  onViewDetails={onViewDetails}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>

            {/* Clean Pagination Bar */}
            <div className="mt-12 pt-6 border-t border-[#E6E6E2] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-[#52575E] tabular-nums">
                Showing {(safePage - 1) * HOME_PAGE_SIZE + 1}–{Math.min(safePage * HOME_PAGE_SIZE, filteredVehicles.length)} of{' '}
                <strong className="text-[#101214]">{filteredVehicles.length}</strong> available vehicles
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 420, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-xs font-medium text-[#101214] disabled:opacity-40 hover:border-[#101214] cursor-pointer"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => {
                      setPage(pNum);
                      window.scrollTo({ top: 420, behavior: 'smooth' });
                    }}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                      pNum === safePage
                        ? 'bg-[#101214] text-white'
                        : 'border border-[#DCDCD7] text-[#101214] hover:border-[#101214]'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 420, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] text-xs font-medium text-[#101214] disabled:opacity-40 hover:border-[#101214] cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Browse Vehicles by Category & Brand (Crawlable Internal Links) */}
      <section aria-label="Browse Vehicles by Category and Brand" className="border-t border-[#E6E6E2] bg-white py-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-[#101214]">Browse Vehicles by Category</h2>
                <p className="mt-1 text-xs text-[#52575E]">
                  Explore dedicated U.S. inventory categories curated between $2,000 and $8,500.
                </p>
              </div>
              <a
                href="/vehicles"
                onClick={(e) => handleLink(e, '/vehicles')}
                className="text-xs font-semibold text-[#047857] hover:underline inline-flex items-center gap-1"
              >
                <span>All Vehicles</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SEO_CATEGORIES.map((cat) => {
                const count = availableVehicles.filter((v) => cat.matches(v)).length;
                if (count === 0) return null;
                return (
                  <a
                    key={cat.slug}
                    href={`/cars/${cat.slug}`}
                    onClick={(e) => handleLink(e, `/cars/${cat.slug}`)}
                    className="p-4 rounded-xl border border-[#E6E6E2] bg-[#FAF9F6] hover:border-[#047857] transition-colors flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#101214]">{cat.name}</span>
                      <span className="text-xs font-mono font-semibold text-[#047857] tabular-nums">{count}</span>
                    </div>
                    <p className="text-xs text-[#4B5563] line-clamp-2">{cat.metaDescription}</p>
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#101214] mb-4">Browse Cars by Brand</h2>
            <div className="flex flex-wrap gap-2">
              {uniqueMakes.map((make) => (
                <a
                  key={make}
                  href={`/vehicles?make=${encodeURIComponent(make)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onSearchInventory({ ...DEFAULT_FILTERS, make });
                  }}
                  className="px-3.5 py-2 rounded-lg border border-[#DCDCD7] bg-white text-xs font-medium text-[#101214] hover:border-[#047857] hover:text-[#047857] transition-colors"
                >
                  {make}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Crestline Cars & Direct Coordination Band */}
      <section aria-label="Why Choose Crestline Cars" className="bg-[#FAF9F6] border-t border-[#E6E6E2] py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Direct Dealer Ordering · Zero Online Card Entry</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight text-balance">
              Why Choose Crestline Cars?
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
              {content.heroSubheadline}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">01. Reserve via Order</div>
                <p className="mt-1 text-xs text-[#52575E]">Submit your order form to generate a verified order number immediately.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">02. Direct Payment Desk</div>
                <p className="mt-1 text-xs text-[#52575E]">Receive verified instructions from our team on WhatsApp or email.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">03. External Shipping Code</div>
                <p className="mt-1 text-xs text-[#52575E]">Get your assigned shipping code once payment is confirmed.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#101214] text-white rounded-2xl p-7 space-y-4">
            <h3 className="text-lg font-bold">Need help choosing or arranging delivery?</h3>
            <p className="text-xs text-white/80 leading-relaxed">
              Speak directly with our sales desk for vehicle inspection notes, multi-car orders, or delivery details across the United States and export ports.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={buildWhatsAppUrl(settings.whatsappNumber, `Hello ${settings.businessName}, I would like assistance with a vehicle.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp {settings.whatsappNumber}</span>
              </a>
              <button
                type="button"
                onClick={onOpenChat}
                className="px-4 py-2.5 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20 cursor-pointer"
              >
                Ask Assistant
              </button>
              <a
                href="/vehicles"
                onClick={(e) => handleLink(e, '/vehicles')}
                className="px-4 py-2.5 rounded-lg border border-white/20 text-white text-xs font-medium hover:bg-white/10"
              >
                Full Filter View
              </a>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-white/80">
              <a href="/purchase-process" onClick={(e) => handleLink(e, '/purchase-process')} className="hover:text-white underline">
                Purchase Process
              </a>
              <a href="/guides" onClick={(e) => handleLink(e, '/guides')} className="hover:text-white underline">
                Buying Guides
              </a>
              <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-white underline">
                Contact Form
              </a>
              <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-white underline">
                FAQs
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Homepage FAQs Section */}
      {content.faqs && content.faqs.length > 0 && (
        <section aria-label="Frequently Asked Questions" className="bg-white border-t border-[#E6E6E2] py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl sm:text-2xl font-bold text-[#101214]">Frequently Asked Questions</h2>
              <a
                href="/faq"
                onClick={(e) => handleLink(e, '/faq')}
                className="text-xs font-semibold text-[#047857] hover:underline"
              >
                View All FAQs
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {content.faqs.slice(0, 4).map((faq) => (
                <div key={faq.id} className="p-5 rounded-xl border border-[#E6E6E2] bg-[#FAF9F6] space-y-1.5">
                  <h3 className="text-sm font-bold text-[#101214]">{faq.question}</h3>
                  <p className="text-xs text-[#4B5563] leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
