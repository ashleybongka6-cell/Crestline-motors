import { GitCompareArrows, ShoppingBag, X } from 'lucide-react';
import type { Discount, Vehicle } from '../types';
import { formatMileage, formatUSD, getBestAutoDiscountForVehicle, getPrimaryImage } from '../utils/format';

interface ComparePageProps {
  vehicles: Vehicle[];
  discounts: Discount[];
  cartIds: string[];
  onRemoveCompare: (vehicleId: string) => void;
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBrowseAll: () => void;
}

export function ComparePage({
  vehicles,
  discounts,
  cartIds,
  onRemoveCompare,
  onViewDetails,
  onAddToCart,
  onBrowseAll,
}: ComparePageProps) {
  if (vehicles.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-10">
          <GitCompareArrows className="w-8 h-8 text-[#5C6066] mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-[#111315]">Compare Vehicles Side by Side</h1>
          <p className="mt-2 text-sm text-[#5C6066] max-w-md mx-auto">
            Select up to 3 vehicles from our inventory using the Compare button on any listing card to evaluate specifications, mileage, and USD pricing together.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] cursor-pointer"
          >
            Browse Vehicle Inventory
          </button>
        </div>
      </div>
    );
  }

  const rows: Array<{ label: string; render: (v: Vehicle) => string }> = [
    { label: 'Listed Price (USD)', render: (v) => formatUSD(v.price) },
    {
      label: 'Promotional Price',
      render: (v) => {
        const { discountedPrice, savings } = getBestAutoDiscountForVehicle(v, discounts);
        return savings > 0 ? `${formatUSD(discountedPrice)} (-${formatUSD(savings)})` : formatUSD(v.price);
      },
    },
    { label: 'Condition', render: (v) => v.condition },
    { label: 'Model Year', render: (v) => String(v.year) },
    { label: 'Mileage', render: (v) => formatMileage(v.mileage) },
    { label: 'Body Style', render: (v) => v.bodyStyle },
    { label: 'Engine & Fuel', render: (v) => v.fuelType },
    { label: 'Transmission', render: (v) => v.transmission },
    { label: 'Drivetrain', render: (v) => v.drivetrain },
    { label: 'Exterior / Interior', render: (v) => `${v.exteriorColor} / ${v.interiorColor}` },
    { label: 'Doors / Seats', render: (v) => `${v.doors} doors · ${v.seats} seats` },
    { label: 'Availability', render: (v) => v.availability },
    { label: 'Inspection', render: (v) => v.inspectionInfo || 'Confirmed on request' },
    { label: 'Warranty', render: (v) => v.warrantyInfo || 'Confirmed on request' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E2DF]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111315]">Vehicle Comparison</h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            Comparing {vehicles.length} of 3 maximum vehicles side by side.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseAll}
          className="px-4 py-2 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] cursor-pointer whitespace-nowrap shrink-0"
        >
          Add Another Vehicle
        </button>
      </div>

      <div className="mt-6 bg-white border border-[#E2E2DF] rounded-xl overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E2DF]">
              <th className="w-48 p-5 text-xs font-semibold text-[#5C6066] align-bottom">Specification</th>
              {vehicles.map((v) => {
                const inCart = cartIds.includes(v.id);
                const avail = v.availability === 'Available' && v.publicationStatus === 'Published';
                return (
                  <th key={v.id} className="p-5 align-top border-l border-[#EFEFED]">
                    <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#EFEFED] mb-3">
                      <img
                        src={getPrimaryImage(v)}
                        alt={`${v.year} ${v.make} ${v.model}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveCompare(v.id)}
                        aria-label={`Remove ${v.make} ${v.model} from comparison`}
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 text-[#111315] hover:bg-white border border-[#E2E2DF] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-[#111315]">
                      {v.year} {v.make} {v.model}
                    </div>
                    <div className="text-xs font-normal text-[#5C6066] mt-0.5">{v.trim}</div>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewDetails(v)}
                        className="px-3 py-1.5 rounded-lg border border-[#E2E2DF] text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] cursor-pointer"
                      >
                        Details
                      </button>
                      {avail && (
                        <button
                          type="button"
                          onClick={() => onAddToCart(v)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" aria-hidden="true" />
                          <span>{inCart ? 'In Cart' : 'Add'}</span>
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.label} className={idx % 2 === 0 ? 'bg-[#FAFAF9]' : 'bg-white'}>
                <td className="p-4 text-xs font-medium text-[#5C6066] border-t border-[#EFEFED]">
                  {row.label}
                </td>
                {vehicles.map((v) => (
                  <td
                    key={v.id}
                    className="p-4 text-sm text-[#111315] border-t border-l border-[#EFEFED] tabular-nums"
                  >
                    {row.render(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
