import { useState, type MouseEvent } from 'react';
import { Car, Check, GitCompareArrows, ShoppingBag } from 'lucide-react';
import type { Discount, Vehicle } from '../types';
import { formatUSD, getBestAutoDiscountForVehicle, getPrimaryImage } from '../utils/format';

interface VehicleCardProps {
  vehicle: Vehicle;
  discounts: Discount[];
  inCart: boolean;
  inCompare: boolean;
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBuyNow: (vehicle: Vehicle) => void;
  onToggleCompare: (vehicle: Vehicle) => void;
  prioritizeImage?: boolean;
}

export function VehicleCard({
  vehicle,
  discounts,
  inCart,
  inCompare,
  onViewDetails,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  prioritizeImage = false,
}: VehicleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const primaryImage = getPrimaryImage(vehicle);
  const { discountedPrice, savings } = getBestAutoDiscountForVehicle(vehicle, discounts);
  const isAvailable = vehicle.availability === 'Available' && vehicle.publicationStatus === 'Published';
  const shortMiles = `${Math.round(vehicle.mileage / 1000)}k mi`;
  const detailHref = `/vehicles/${encodeURIComponent(vehicle.slug)}`;
  const fullTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`.trim();

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onViewDetails(vehicle);
  };

  return (
    <article className="group flex flex-col">
      {/* Photo Container matching 16:10 proportions with crawlable anchor */}
      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#ECECE8] border border-[#E6E6E2]">
        <a
          href={detailHref}
          onClick={handleLinkClick}
          aria-label={`View ${fullTitle} priced at ${formatUSD(discountedPrice)}`}
          className="block h-full w-full"
        >
          {!imgFailed && primaryImage ? (
            <img
              src={primaryImage}
              alt={`${fullTitle} — ${vehicle.condition} ${vehicle.bodyStyle} with ${vehicle.mileage.toLocaleString()} miles`}
              width={640}
              height={400}
              referrerPolicy="no-referrer"
              loading={prioritizeImage ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={prioritizeImage ? 'high' : 'auto'}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EFEFED] to-[#E2E2DF] text-[#52575E] p-4 text-center">
              <Car className="w-7 h-7 opacity-60" aria-hidden="true" />
              <span className="text-xs font-medium">{vehicle.year} {vehicle.make} {vehicle.model}</span>
            </div>
          )}

          {/* Top-right subtle Featured label */}
          {vehicle.featured && (
            <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-white/95 text-[#101214] text-[10px] font-semibold tracking-wider uppercase shadow-sm">
              Featured
            </span>
          )}

          {/* Bottom-left crisp dark Price + Mileage bar */}
          <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#101214]/90 backdrop-blur-sm text-white text-xs tabular-nums">
            <span className="text-white/80">{shortMiles}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span className="font-mono font-semibold tracking-tight">
              {formatUSD(discountedPrice)}
            </span>
            {savings > 0 && (
              <span className="font-mono text-[10px] text-white/65 line-through">
                {formatUSD(vehicle.price)}
              </span>
            )}
          </div>
        </a>
      </div>

      {/* Editorial Metadata Block */}
      <div className="pt-3 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-bold text-[#101214] leading-snug line-clamp-2">
              <a
                href={detailHref}
                onClick={handleLinkClick}
                className="hover:text-[#047857] transition-colors"
              >
                {fullTitle}
              </a>
            </h3>
            <button
              type="button"
              onClick={() => onToggleCompare(vehicle)}
              aria-pressed={inCompare}
              aria-label={inCompare ? `Remove ${fullTitle} from comparison` : `Compare ${fullTitle}`}
              title={inCompare ? 'Comparing' : 'Compare'}
              className={`shrink-0 p-1 rounded-md transition-colors cursor-pointer ${
                inCompare
                  ? 'text-[#047857] bg-[#ECFDF5]'
                  : 'text-[#52575E] hover:text-[#101214] hover:bg-[#F3F4F6]'
              }`}
            >
              {inCompare ? <Check className="w-4 h-4" aria-hidden="true" /> : <GitCompareArrows className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>

          <p className="mt-1 text-[13px] text-[#4B5563] leading-snug line-clamp-2">
            <span className="font-semibold text-[#047857]">{vehicle.condition}</span>
            <span className="mx-1.5 text-[#6B7280]" aria-hidden="true">·</span>
            <span>
              {vehicle.fuelType}, {vehicle.transmission}, {vehicle.drivetrain}
            </span>
          </p>
        </div>

        <div className="pt-1 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#52575E] truncate">
            {vehicle.location || 'Portland, OR 97209'}
          </span>

          {isAvailable ? (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => (inCart ? onBuyNow(vehicle) : onAddToCart(vehicle))}
                className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  inCart ? 'text-[#101214]' : 'text-[#047857] hover:text-[#065F46]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{inCart ? 'Order' : 'Buy Now'}</span>
              </button>
            </div>
          ) : (
            <span className="text-[#52575E] font-medium shrink-0">{vehicle.availability}</span>
          )}
        </div>
      </div>
    </article>
  );
}
