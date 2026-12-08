import firebaseConfig from '../../firebase-applet-config.json';
import {
  build100Vehicles,
  buildDefaultContent,
  buildDefaultSettings,
} from '../data/catalog100';
import type { Vehicle, WebsiteContent, WebsiteSettings } from '../types';

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function decodeValue(val: FirestoreValue | undefined): unknown {
  if (!val || 'nullValue' in val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((v) => decodeValue(v));
  }
  if ('mapValue' in val) {
    return decodeFields(val.mapValue.fields || {});
  }
  return undefined;
}

function decodeFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v);
  }
  return out;
}

function docIdFromName(name: string): string {
  const parts = name.split('/');
  return parts[parts.length - 1] || '';
}

export interface PublicSiteData {
  vehicles: Vehicle[];
  settings: WebsiteSettings;
  content: WebsiteContent;
  source: 'firestore' | 'fallback';
}

export async function fetchPublicSiteData(): Promise<PublicSiteData> {
  const fallbackVehicles = build100Vehicles();
  const fallbackSettings = buildDefaultSettings();
  const fallbackContent = buildDefaultContent();

  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId) {
    return {
      vehicles: fallbackVehicles,
      settings: fallbackSettings,
      content: fallbackContent,
      source: 'fallback',
    };
  }

  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents`;
  const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : '';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const [vehRes, setRes, contRes] = await Promise.all([
      fetch(`${base}:runQuery${keyParam}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'vehicles' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'publicationStatus' },
                op: 'EQUAL',
                value: { stringValue: 'Published' },
              },
            },
            limit: 500,
          },
        }),
        signal: controller.signal,
      }),
      fetch(`${base}/settings/main${keyParam}`, { signal: controller.signal }),
      fetch(`${base}/content/main${keyParam}`, { signal: controller.signal }),
    ]);

    clearTimeout(timeout);

    let vehicles = fallbackVehicles;
    let source: 'firestore' | 'fallback' = 'fallback';

    if (vehRes.ok) {
      const rows = (await vehRes.json()) as Array<{
        document?: { name: string; fields?: Record<string, FirestoreValue> };
      }>;
      const decoded: Vehicle[] = [];
      for (const row of rows) {
        if (!row.document?.fields) continue;
        const r = decodeFields(row.document.fields);
        const id = String(r.id || docIdFromName(row.document.name));
        decoded.push({
          id,
          slug: String(r.slug || id),
          make: String(r.make || ''),
          model: String(r.model || ''),
          year: Number(r.year || 2015),
          trim: String(r.trim || ''),
          mileage: Number(r.mileage || 0),
          condition: r.condition === 'New' ? 'New' : 'Fairly Used',
          bodyStyle: (r.bodyStyle as Vehicle['bodyStyle']) || 'Sedan',
          fuelType: String(r.fuelType || 'Gasoline'),
          transmission: String(r.transmission || 'Automatic'),
          drivetrain: String(r.drivetrain || 'AWD'),
          exteriorColor: String(r.exteriorColor || ''),
          interiorColor: String(r.interiorColor || ''),
          doors: Number(r.doors || 4),
          seats: Number(r.seats || 5),
          vin: String(r.vin || ''),
          location: typeof r.location === 'string' ? r.location : undefined,
          price: Number(r.price || 0),
          availability: (r.availability as Vehicle['availability']) || 'Available',
          publicationStatus: (r.publicationStatus as Vehicle['publicationStatus']) || 'Published',
          featured: Boolean(r.featured),
          isSample: Boolean(r.isSample),
          description: String(r.description || ''),
          warrantyInfo: String(r.warrantyInfo || ''),
          vehicleHistoryInfo: String(r.vehicleHistoryInfo || ''),
          inspectionInfo: String(r.inspectionInfo || ''),
          images: Array.isArray(r.images) ? (r.images as Vehicle['images']) : [],
          createdAt: String(r.createdAt || new Date().toISOString()),
          updatedAt: String(r.updatedAt || new Date().toISOString()),
        });
      }
      if (decoded.length > 0) {
        vehicles = decoded.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        source = 'firestore';
      }
    }

    let settings = fallbackSettings;
    if (setRes.ok) {
      const sDoc = (await setRes.json()) as { fields?: Record<string, FirestoreValue> };
      if (sDoc.fields) {
        const raw = decodeFields(sDoc.fields);
        settings = {
          ...fallbackSettings,
          ...(raw as Partial<WebsiteSettings>),
        };
      }
    }

    let content = fallbackContent;
    if (contRes.ok) {
      const cDoc = (await contRes.json()) as { fields?: Record<string, FirestoreValue> };
      if (cDoc.fields) {
        const raw = decodeFields(cDoc.fields);
        content = {
          ...fallbackContent,
          ...(raw as Partial<WebsiteContent>),
        };
      }
    }

    return { vehicles, settings, content, source };
  } catch {
    return {
      vehicles: fallbackVehicles,
      settings: fallbackSettings,
      content: fallbackContent,
      source: 'fallback',
    };
  }
}
