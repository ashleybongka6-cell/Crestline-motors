import { useMemo, useState, type MouseEvent } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { SEO_CATEGORIES } from '../seo/categoriesAndGuides';
import type { Discount, Vehicle } from '../types';
import { DEFAULT_FILTERS, type InventoryFilters } from '../utils/filters';
import { VehicleCard } from './VehicleCard';

export { DEFAULT_FILTERS, type InventoryFilters };

interface CatalogPageProps {
  vehicles: Vehicle[];
  discounts: Discount[];
  filters: InventoryFilters;
  onChangeFilters: (next: InventoryFilters) => void;
  cartIds: string[];
  compareIds: string[];
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBuyNow: (vehicle: Vehicle) => void;
  onToggleCompare: (vehicle: Vehicle) => void;
  onNavigateUrl?: (url: string) => void;
}

const PAGE_SIZE = 24;

export function CatalogPage({
  vehicles,
  discounts,
  filters,
  onChangeFilters,
  cartIds,
  compareIds,
  onViewDetails,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onNavigateUrl,
}: CatalogPageProps) {
  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || !onNavigateUrl) return;
    e.preventDefault();
    onNavigateUrl(url);
  };
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Only published & available vehicles are presented as available for purchase (PRD 5.2)
  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.publicationStatus === 'Published' && v.availability === 'Available'),
    [vehicles],
  );

  const uniqueMakes = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.make))).sort(),
    [availableVehicles],
  );
  const uniqueModels = useMemo(() => {
    const base = filters.make
      ? availableVehicles.filter((v) => v.make === filters.make)
      : availableVehicles;
    return Array.from(new Set(base.map((v) => v.model))).sort();
  }, [availableVehicles, filters.make]);
  const uniqueBodyStyles = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.bodyStyle))).sort(),
    [availableVehicles],
  );
  const uniqueFuels = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.fuelType))).sort(),
    [availableVehicles],
  );
  const uniqueTransmissions = useMemo(
    () => Array.from(new Set(availableVehicles.map((v) => v.transmission))).sort(),
    [availableVehicles],
  );

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minY = filters.minYear ? Number(filters.minYear) : null;
    const maxY = filters.maxYear ? Number(filters.maxYear) : null;
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;
    const maxM = filters.maxMileage ? Number(filters.maxMileage) : null;

    const list = availableVehicles.filter((v) => {
      if (q) {
        const hay = `${v.year} ${v.make} ${v.model} ${v.trim} ${v.bodyStyle} ${v.fuelType} ${v.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.make && v.make !== filters.make) return false;
      if (filters.model && v.model !== filters.model) return false;
      if (filters.condition && v.condition !== filters.condition) return false;
      if (filters.bodyStyle && v.bodyStyle !== filters.bodyStyle) return false;
      if (filters.fuelType && v.fuelType !== filters.fuelType) return false;
      if (filters.transmission && v.transmission !== filters.transmission) return false;
      if (minY !== null && v.year < minY) return false;
      if (maxY !== null && v.year > maxY) return false;
      if (maxP !== null && v.price > maxP) return false;
      if (maxM !== null && v.mileage > maxM) return false;
      return true;
    });

    list.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'year_desc':
          return b.year - a.year;
        case 'mileage_asc':
          return a.mileage - b.mileage;
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return list;
  }, [availableVehicles, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const updateFilter = <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => {
    setPage(1);
    onChangeFilters({
      ...filters,
      [key]: value,
      ...(key === 'make' ? { model: '' } : {}),
    });
  };

  const clearFilters = () => {
    setPage(1);
    onChangeFilters(DEFAULT_FILTERS);
  };

  const hasActiveFilters =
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
        filters.transmission,
    );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E2DF]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111315] tracking-tight">
            {filters.bodyStyle ? `${filters.bodyStyle} Inventory` : 'Available Vehicle Inventory'}
          </h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            Showing <span className="font-mono font-semibold text-[#111315] tabular-nums">{filtered.length}</span>{' '}
            available {filtered.length === 1 ? 'vehicle' : 'vehicles'} priced between $2,000 and $8,500.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters'}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-[#52575E]">
            <span>Sort:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value as InventoryFilters['sortBy'])}
              className="px-3 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] focus:outline-none focus:ring-2 focus:ring-[#047857]"
            >
              <option value="recent">Recently Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="year_desc">Year: Newest First</option>
              <option value="mileage_asc">Mileage: Lowest First</option>
            </select>
          </label>
        </div>
      </div>

      {/* Crawlable Category Landing Shortcuts */}
      <nav aria-label="Vehicle Categories" className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {SEO_CATEGORIES.map((cat) => (
          <a
            key={cat.slug}
            href={`/cars/${cat.slug}`}
            onClick={(e) => handleLink(e, `/cars/${cat.slug}`)}
            className="px-3 py-1.5 rounded-lg border border-[#DCDCD7] bg-white text-[#101214] hover:border-[#047857] hover:text-[#047857] transition-colors font-medium"
          >
            {cat.name}
          </a>
        ))}
      </nav>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 bg-white border border-[#E2E2DF] rounded-xl p-5 space-y-4 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111315]">Refine Search</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            )}
          </div>

          <div>
            <label htmlFor="filter-query" className="block text-xs font-medium text-[#5C6066] mb-1">
              Keyword
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#71767C] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="filter-query"
                type="text"
                placeholder="Make, model, trim..."
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-sm border border-[#E2E2DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label htmlFor="filter-make" className="block text-xs font-medium text-[#5C6066] mb-1">Make / Brand</label>
              <select
                id="filter-make"
                value={filters.make}
                onChange={(e) => updateFilter('make', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">All Brands</option>
                {uniqueMakes.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-model" className="block text-xs font-medium text-[#5C6066] mb-1">Model</label>
              <select
                id="filter-model"
                value={filters.model}
                onChange={(e) => updateFilter('model', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">All Models</option>
                {uniqueModels.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-body" className="block text-xs font-medium text-[#5C6066] mb-1">Body Style</label>
              <select
                id="filter-body"
                value={filters.bodyStyle}
                onChange={(e) => updateFilter('bodyStyle', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">All Body Styles</option>
                {uniqueBodyStyles.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-condition" className="block text-xs font-medium text-[#5C6066] mb-1">Condition</label>
              <select
                id="filter-condition"
                value={filters.condition}
                onChange={(e) => updateFilter('condition', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">New & Fairly Used</option>
                <option value="New">New</option>
                <option value="Fairly Used">Fairly Used</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="filter-min-year" className="block text-xs font-medium text-[#5C6066] mb-1">Min Year</label>
                <input
                  id="filter-min-year"
                  type="number"
                  placeholder="2000"
                  value={filters.minYear}
                  onChange={(e) => updateFilter('minYear', e.target.value)}
                  className="w-full px-2.5 py-2 text-sm border border-[#E2E2DF] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
                />
              </div>
              <div>
                <label htmlFor="filter-max-year" className="block text-xs font-medium text-[#5C6066] mb-1">Max Year</label>
                <input
                  id="filter-max-year"
                  type="number"
                  placeholder="2026"
                  value={filters.maxYear}
                  onChange={(e) => updateFilter('maxYear', e.target.value)}
                  className="w-full px-2.5 py-2 text-sm border border-[#E2E2DF] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-[#5C6066] mb-1">Max Price (USD)</label>
              <select
                id="filter-max-price"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">All ($2,000 – $8,500)</option>
                <option value="3500">Up to $3,500</option>
                <option value="5000">Up to $5,000</option>
                <option value="6500">Up to $6,500</option>
                <option value="8500">Up to $8,500</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-max-mileage" className="block text-xs font-medium text-[#5C6066] mb-1">Max Mileage</label>
              <select
                id="filter-max-mileage"
                value={filters.maxMileage}
                onChange={(e) => updateFilter('maxMileage', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <option value="">Any Mileage</option>
                <option value="50000">Under 50,000 mi</option>
                <option value="75000">Under 75,000 mi</option>
                <option value="100000">Under 100,000 mi</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-fuel" className="block text-xs font-medium text-[#5C6066] mb-1">Fuel Type</label>
              <select
                id="filter-fuel"
                value={filters.fuelType}
                onChange={(e) => updateFilter('fuelType', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="">All Fuel Types</option>
                {uniqueFuels.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-trans" className="block text-xs font-medium text-[#5C6066] mb-1">Transmission</label>
              <select
                id="filter-trans"
                value={filters.transmission}
                onChange={(e) => updateFilter('transmission', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="">All Transmissions</option>
                {uniqueTransmissions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </aside>

        {/* Inventory Grid */}
        <div className="lg:col-span-9">
          {paginated.length === 0 ? (
            <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 text-center">
              <h3 className="text-lg font-semibold text-[#111315]">No matching vehicles found</h3>
              <p className="mt-2 text-sm text-[#5C6066] max-w-md mx-auto">
                Adjust or clear your active search filters to browse all currently available Crestline Cars listings.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 px-4 py-2 rounded-lg bg-[#111315] text-white text-xs font-medium hover:bg-[#23272B] cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginated.map((vehicle, idx) => (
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
                    prioritizeImage={idx < 3}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between border-t border-[#E2E2DF] pt-5">
                  <span className="text-xs text-[#5C6066] tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3.5 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3.5 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
