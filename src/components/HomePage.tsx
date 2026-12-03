import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Discount, Vehicle, WebsiteContent, WebsiteSettings } from '../types';
import { buildWhatsAppUrl, formatUSD, getPrimaryImage } from '../utils/format';
import { DEFAULT_FILTERS, type InventoryFilters } from './CatalogPage';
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
  onGoProcess: () => void;
  onGoContact: () => void;
  onGoFaq: () => void;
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
  onGoProcess,
  onGoContact,
  onGoFaq,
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

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.publicationStatus === 'Published' && v.availability === 'Available'),
    [vehicles],
  );

  // Featured pool for the 5-Photo Editorial Mosaic (mirrors Screenshots 1 & 2)
  const featuredPool = useMemo(() => {
    const f = availableVehicles.filter((v) => v.featured);
    return f.length >= 5 ? f : availableVehicles.slice(0, 8);
  }, [availableVehicles]);

  const activeHeroVehicle = featuredPool[featuredOffset % Math.max(1, featuredPool.length)] || availableVehicles[0];
  const mosaicRightTiles = useMemo(() => {
    if (!activeHeroVehicle) return [];
    const others: Array<{ url: string; label: string; vehicle: Vehicle }> = [];
    // Include secondary gallery shots of the hero vehicle + adjacent featured cars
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
      // 'featured' default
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
            <Search className="w-4 h-4 text-[#71767C] absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search for cars"
              placeholder="Search for cars (ex. BMW, Audi, Toyota, Ford, Porsche)..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-24 py-2.5 text-sm bg-[#F1F1EE] border border-[#E6E6E2] rounded-lg text-[#101214] placeholder:text-[#71767C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setPage(1);
                }}
                className="absolute right-20 text-xs text-[#71767C] hover:text-[#101214] px-2 cursor-pointer"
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

      {/* Signature 5-Photo Featured Editorial Mosaic (Matches Screenshots 1 & 2) */}
      {activeHeroVehicle && (
        <section aria-label="Featured Vehicle Showcase" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 rounded-2xl overflow-hidden">
            {/* Large Primary Hero Tile */}
            <div
              onClick={() => onViewDetails(activeHeroVehicle)}
              className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:h-[400px] bg-[#101214] overflow-hidden cursor-pointer group"
            >
              <img
                src={getPrimaryImage(activeHeroVehicle)}
                alt={`${activeHeroVehicle.year} ${activeHeroVehicle.make} ${activeHeroVehicle.model}`}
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
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight drop-shadow-sm text-balance">
                  {activeHeroVehicle.year} {activeHeroVehicle.make} {activeHeroVehicle.model} {activeHeroVehicle.trim}
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-white/85">
                  {activeHeroVehicle.transmission} · {activeHeroVehicle.fuelType} · {Math.round(activeHeroVehicle.mileage / 1000)}k Miles
                </p>
              </div>

              {/* Bottom-left Price Tag */}
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#101214]/90 backdrop-blur-sm text-white text-sm">
                <span className="text-white/75 text-xs">{activeHeroVehicle.condition}</span>
                <span className="text-white/35" aria-hidden="true">·</span>
                <span className="font-mono font-bold text-base tabular-nums">
                  {formatUSD(activeHeroVehicle.price)}
                </span>
              </div>
            </div>

            {/* Right 2x2 Mosaic Tiles */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 relative lg:h-[400px]">
              {mosaicRightTiles.map((tile, idx) => (
                <div
                  key={`${tile.vehicle.id}-${idx}`}
                  onClick={() => onViewDetails(tile.vehicle)}
                  className="relative h-40 lg:h-full bg-[#ECECE8] overflow-hidden cursor-pointer group"
                >
                  <img
                    src={tile.url}
                    alt={tile.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <span className="absolute bottom-2.5 left-2.5 right-10 text-[11px] font-medium text-white truncate">
                    {tile.label}
                  </span>
                </div>
              ))}

              {/* Carousel Prev / Next Controls (Bottom Right, matching Screenshots 1 & 2) */}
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
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Toolbar matching Screenshots 3–11 */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6">
          {/* Left: Heading + Dropdown Filter Chips */}
          <div className="flex flex-wrap items-center gap-2.5 relative">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101214] tracking-tight mr-2">
              Vehicles
            </h2>

            {/* Years Filter */}
            <div className="relative">
              <button
                type="button"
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

          {/* Right: Underline Sort Tabs matching Screenshots */}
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
                      : 'border-transparent text-[#6B7280] hover:text-[#101214]'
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
            <p className="mt-1 text-xs text-[#5C616B]">Reset filters to browse all 100 curated listings.</p>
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
              <p className="text-xs text-[#5C616B] tabular-nums">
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

      {/* Luxury Purchase Process & Direct Coordination Band */}
      <section className="bg-[#FAF9F6] border-t border-[#E6E6E2] py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Direct Dealer Ordering · Zero Online Card Entry</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight text-balance">
              {content.heroHeadline}
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
              {content.heroSubheadline}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">01. Reserve via Order</div>
                <p className="mt-1 text-xs text-[#5C616B]">Submit your order form to generate a verified order number immediately.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">02. Direct Payment Desk</div>
                <p className="mt-1 text-xs text-[#5C616B]">Receive verified instructions from our team on WhatsApp or email.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E6E6E2]">
                <div className="text-xs font-bold text-[#101214]">03. External Shipping Code</div>
                <p className="mt-1 text-xs text-[#5C616B]">Get your assigned shipping code once payment is confirmed.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#101214] text-white rounded-2xl p-7 space-y-4">
            <h3 className="text-lg font-bold">Need help choosing or arranging delivery?</h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Speak directly with our sales desk for vehicle history checks, multi-car orders, or international export shipping details.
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
              <button
                type="button"
                onClick={() => onSearchInventory(DEFAULT_FILTERS)}
                className="px-4 py-2.5 rounded-lg border border-white/20 text-white text-xs font-medium hover:bg-white/10 cursor-pointer"
              >
                Full Filter View
              </button>
            </div>
            <div className="pt-2 flex items-center gap-4 text-xs text-white/70">
              <button type="button" onClick={onGoProcess} className="hover:text-white underline cursor-pointer">
                Purchase Process
              </button>
              <button type="button" onClick={onGoContact} className="hover:text-white underline cursor-pointer">
                Contact Form
              </button>
              <button type="button" onClick={onGoFaq} className="hover:text-white underline cursor-pointer">
                FAQs
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
