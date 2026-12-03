import type { Discount, Vehicle } from '../types';

export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMileage(miles: number): string {
  if (miles <= 50) {
    return `${miles.toLocaleString('en-US')} mi (Delivery)`;
  }
  return `${miles.toLocaleString('en-US')} mi`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildWhatsAppUrl(rawNumber: string, message: string): string {
  const digits = rawNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getPrimaryImage(vehicle: Vehicle): string {
  return vehicle.images.find((i) => i.isPrimary)?.url || vehicle.images[0]?.url || '';
}

export function getBestAutoDiscountForVehicle(
  vehicle: Vehicle,
  discounts: Discount[],
): { discountedPrice: number; savings: number; appliedDiscount: Discount | null } {
  const now = Date.now();
  let bestSavings = 0;
  let bestDiscount: Discount | null = null;

  for (const d of discounts) {
    if (!d.active) continue;
    if (d.expiresAt && new Date(d.expiresAt).getTime() < now) continue;
    // Show public all-customer offers directly on cards; first-time buyer promo shows in checkout/banner
    if (d.eligibility !== 'All Customers') continue;
    if (d.applicableVehicleIds.length > 0 && !d.applicableVehicleIds.includes(vehicle.id)) continue;

    let amt = d.type === 'percentage' ? Math.round((vehicle.price * d.value) / 100) : d.value;
    if (d.maxDiscountAmount > 0) amt = Math.min(amt, d.maxDiscountAmount);
    amt = Math.min(amt, vehicle.price);

    if (amt > bestSavings) {
      bestSavings = amt;
      bestDiscount = d;
    }
  }

  return {
    discountedPrice: vehicle.price - bestSavings,
    savings: bestSavings,
    appliedDiscount: bestDiscount,
  };
}

export async function compressImageFile(
  file: File,
  maxWidth = 1400,
  quality = 0.82,
): Promise<{ dataUrl: string; sizeBytes: number }> {
  const imgDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image data.'));
    image.src = imgDataUrl;
  });

  let width = img.width;
  let height = img.height;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas compression unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = file.type === 'image/png' ? 'image/jpeg' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const compressedUrl = canvas.toDataURL(outputMime, quality);
  const base64Length = compressedUrl.split(',')[1]?.length ?? 0;
  const sizeBytes = Math.round((base64Length * 3) / 4);
  return { dataUrl: compressedUrl, sizeBytes };
}
