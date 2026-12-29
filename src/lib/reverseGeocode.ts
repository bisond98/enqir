import type { MapLocationAddress } from "@/types/mapLocation";

function buildReverseUrl(lat: number, lng: number): string {
  const q = `format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
  // Dev: Vite proxies to Nominatim with a valid User-Agent. Prod: direct (Nominatim allows browser CORS for API).
  if (import.meta.env.DEV) {
    return `/api/nominatim/reverse?${q}`;
  }
  return `https://nominatim.openstreetmap.org/reverse?${q}`;
}

function pickAddressField(
  addr: Record<string, string | undefined> | undefined,
  keys: string[]
): string | null {
  if (!addr) return null;
  for (const k of keys) {
    const v = addr[k];
    if (v && String(v).trim()) return String(v).trim();
  }
  return null;
}

/** Reverse-geocode lat/lng into city/state/country/formatted_address. */
export async function reverseGeocodeToMapLocation(lat: number, lng: number): Promise<MapLocationAddress> {
  const url = buildReverseUrl(lat, lng);
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "Accept-Language": "en",
    },
  });
  if (!res.ok) {
    throw new Error(`Geocoding failed (${res.status})`);
  }
  const data = (await res.json()) as {
    display_name?: string;
    address?: Record<string, string | undefined>;
  };
  const addr = data.address;
  const city =
    pickAddressField(addr, ["city", "town", "village", "hamlet", "municipality", "suburb"]) ??
    null;
  const state = pickAddressField(addr, ["state", "region", "province"]) ?? null;
  const country = pickAddressField(addr, ["country"]) ?? null;
  const formatted = (data.display_name && data.display_name.trim()) || null;

  return {
    latitude: lat,
    longitude: lng,
    city,
    state,
    country,
    formatted_address: formatted,
  };
}

export interface PlaceSearchResult {
  label: string;
  lat: number;
  lng: number;
}

function buildSearchUrl(query: string): string {
  const q = `format=jsonv2&addressdetails=0&limit=5&q=${encodeURIComponent(query)}`;
  // Dev: Vite proxies to Nominatim with a valid User-Agent. Prod: direct (Nominatim allows browser CORS for API).
  if (import.meta.env.DEV) {
    return `/api/nominatim/search?${q}`;
  }
  return `https://nominatim.openstreetmap.org/search?${q}`;
}

/** Forward-geocode a free-text place query into up to 5 candidate locations. */
export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url = buildSearchUrl(trimmed);
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "Accept-Language": "en",
    },
  });
  if (!res.ok) {
    throw new Error(`Place search failed (${res.status})`);
  }
  const data = (await res.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;
  return data
    .map((row) => ({
      label: (row.display_name || "").trim(),
      lat: Number(row.lat),
      lng: Number(row.lon),
    }))
    .filter((r) => r.label && Number.isFinite(r.lat) && Number.isFinite(r.lng));
}

// The app's default map pin (center of India, 20.5937/78.9629) reverse-geocodes
// to this fixed address. It is not any user's real location — flag it so stale
// form drafts (or anything else storing the string) can never re-inject it.
const DEFAULT_PIN_ADDRESS = 'wadgaon, hirdi, samudrapur, wardha, maharashtra, india';
const DEFAULT_PIN_TOKENS = ['wadgaon', 'hirdi', 'samudrapur', 'wardha'];

/** True when `text` is the fake address produced by the default center-of-India
 *  pin — either an exact match or the same locality chain with formatting drift. */
export function isDefaultPinAddress(text: string | null | undefined): boolean {
  if (!text) return false;
  const t = text.trim().toLowerCase();
  if (!t) return false;
  if (t === DEFAULT_PIN_ADDRESS) return true;
  return DEFAULT_PIN_TOKENS.every((tok) => t.includes(tok));
}

const DEFAULT_PIN_LAT = 20.5937;
const DEFAULT_PIN_LNG = 78.9629;

/** True only for a real, in-range, non-default map point (e.g. from a saved draft).
 *  Rejects NaN/out-of-range values, the (0,0) null island, and the centre-of-India
 *  factory pin so a stale draft can never re-show a made-up location. */
export function isValidSavedMapLocation(
  ml: Partial<MapLocationAddress> | null | undefined
): ml is MapLocationAddress {
  if (!ml) return false;
  const { latitude, longitude } = ml;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return false;
  }
  if (Math.abs(latitude - DEFAULT_PIN_LAT) < 0.005 && Math.abs(longitude - DEFAULT_PIN_LNG) < 0.005) {
    return false;
  }
  if (isDefaultPinAddress(ml.formatted_address)) return false;
  return true;
}
