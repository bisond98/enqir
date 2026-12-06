// Car brand logo resolver — resolves brand names to logo images.
//
// Car marques resolve to a locally stored mark in public/logos. Those files are
// the car-logos-dataset artwork cropped to its bounding box and normalised to a
// 160px height, so every logo fills the pill at the same visual size instead of
// floating small inside a padded canvas.
//
// Bike and other brands without a local file fall back to two free CDN sources:
//  1. vehiclespecs/brand-logos via jsDelivr — full-color brand logos (SVG).
//     https://cdn.jsdelivr.net/gh/vehiclespecs/brand-logos@main/<slug>-logo.svg
//  2. Simple Icons via cdn.simpleicons.org — monochrome brand marks (SVG).
//     https://cdn.simpleicons.org/<slug>
//
// BRAND_MISSING lists brands verified absent from ALL sources; those get no
// logo (callers fall back to whatever they render without one).

const LOCAL_BASE = '/logos';

/** Local trimmed logos: brand (lowercase) -> file name in public/logos. */
const LOCAL: Record<string, string> = {
  'alfa romeo': 'alfa-romeo',
  'austin': 'austin',
  'cadillac': 'cadillac',
  'chrysler': 'chrysler',
  'gmc': 'gmc',
  'hillman': 'hillman',
  'ineos': 'ineos',
  'jaecoo': 'jaecoo',
  'morris': 'morris',
  'omoda': 'omoda',
  'rover': 'rover',
  'saab': 'saab',
  'simca': 'simca',
  'sipani': 'sipani',
  'standard': 'standard',
  'triumph': 'triumph',
  'vauxhall': 'vauxhall',
  'wolseley': 'wolseley',
  'bugatti': 'bugatti',
  'dodge': 'dodge',
  'hummer': 'hummer',
  'koenigsegg': 'koenigsegg',
  'lotus': 'lotus',
  'maybach': 'maybach',
  'pagani': 'pagani',
  'shelby': 'shelby',
  'wiesmann': 'wiesmann',
  'ashok leyland': 'ashok-leyland',
  'aston martin': 'aston-martin',
  'audi': 'audi',
  'audi rs': 'audi-rs',
  'bentley': 'bentley',
  'bmw': 'bmw',
  'bmw m': 'bmw-m',
  'bharatbenz': 'bharatbenz',
  'byd': 'byd',
  'chevrolet': 'chevrolet',
  'citroën': 'citroen',
  'daewoo': 'daewoo',
  'daf': 'daf',
  'datsun': 'datsun',
  'eicher': 'eicher',
  'ferrari': 'ferrari',
  'fiat': 'fiat',
  'force': 'force',
  'ford': 'ford',
  'freightliner': 'freightliner',
  'hindustan motors': 'hindustan-motors',
  'hino': 'hino',
  'honda': 'honda',
  'hyundai': 'hyundai',
  'international': 'international',
  'isuzu': 'isuzu',
  'iveco': 'iveco',
  'jaguar': 'jaguar',
  'jeep': 'jeep',
  'kamaz': 'kamaz',
  'kenworth': 'kenworth',
  'kia': 'kia',
  'lamborghini': 'lamborghini',
  'land rover': 'land-rover',
  'lexus': 'lexus',
  'mack': 'mack',
  'mahindra': 'mahindra',
  'man': 'man',
  'maruti suzuki': 'maruti-suzuki',
  'maserati': 'maserati',
  'mclaren': 'mclaren',
  'mercedes-amg': 'mercedes-amg',
  'mercedes-benz': 'mercedes-benz',
  'mg': 'mg',
  'mini': 'mini',
  'mitsubishi': 'mitsubishi',
  'mitsubishi fuso': 'mitsubishi',
  'nissan': 'nissan',
  'opel': 'opel',
  'peugeot': 'peugeot',
  'peterbilt': 'peterbilt',
  'porsche': 'porsche',
  'premier': 'premier',
  'renault': 'renault',
  'scania': 'scania',
  'rolls-royce': 'rolls-royce',
  'san motors': 'san-motors',
  'skoda': 'skoda',
  'sml isuzu': 'isuzu',
  'tata': 'tata',
  'tesla': 'tesla',
  'toyota': 'toyota',
  'ud trucks': 'ud-trucks',
  'vinfast': 'vinfast',
  'volkswagen': 'volkswagen',
  'volvo': 'volvo',

  // Farm, construction and commercial makes
  'ace': 'ace',
  'altigreen': 'altigreen',
  'bajaj': 'bajaj',
  'bobcat': 'bobcat',
  'case': 'case',
  'claas': 'claas',
  'deutz-fahr': 'deutz-fahr',
  'doosan': 'doosan',
  'escorts': 'escorts',
  'etrio': 'etrio',
  'euler motors': 'euler-motors',
  'farmtrac': 'farmtrac',
  'hitachi': 'hitachi',
  'jbm auto': 'jbm-auto',
  'kobelco': 'kobelco',
  'komatsu': 'komatsu',
  'kubota': 'kubota',
  'liugong': 'liugong',
  'massey ferguson': 'massey-ferguson',
  'new holland': 'new-holland',
  'olectra': 'olectra',
  'piaggio': 'piaggio',
  'powertrac': 'powertrac',
  'sany': 'sany',
  'schwing stetter': 'schwing-stetter',
  'sonalika': 'sonalika',
  'swaraj': 'swaraj',
  'switch mobility': 'switch-mobility',
  'tafe': 'tafe',
  'takeuchi': 'takeuchi',
  'xcmg': 'xcmg',
  'yanmar': 'yanmar',
};

const FULL_COLOR_BASE = 'https://cdn.jsdelivr.net/gh/vehiclespecs/brand-logos@main';

/** Verified full-color logos on jsDelivr (vehiclespecs/brand-logos). */
const FULL_COLOR: Record<string, string> = {
  'suzuki': 'suzuki',
};

/** Verified monochrome marks on Simple Icons (used when nothing else has one). */
const MONO: Record<string, string> = {
  'caterpillar': 'caterpillar',
  'jcb': 'jcb',
  'john deere': 'johndeere',
  'ktm': 'ktm',
  // Motorcycle brands (verified on Simple Icons)
  'ducati': 'ducati',
  'suzuki': 'suzuki',
};

/** Verified missing on every CDN — resolve to null immediately. */
const BRAND_MISSING = new Set([
  // Motorcycle brands missing from both CDNs
  'ather',
  'bajaj',
  'benelli',
  'harley-davidson',
  'hero',
  'jawa',
  'kawasaki',
  'ola electric',
  'revolt',
  'royal enfield',
  'tvs',
  'um',
  'yezdi',
]);

/**
 * Motorcycle marks, kept apart from the car set: a two-wheeler brand is not
 * always its car brand. Honda's bikes wear the red wing, cars the H.
 */
const BIKE_LOCAL: Record<string, string> = {
  // Two wheeler marks live in public/logos/bikes; the value includes its
  // extension because the sourced artwork is a mix of PNG and SVG.
  ampere: 'ampere.svg',
  aprilia: 'aprilia.png',
  ather: 'ather.png',
  bajaj: 'bajaj.png',
  benelli: 'benelli.png',
  bgauss: 'bgauss.png',
  cfmoto: 'cfmoto.png',
  'harley-davidson': 'harley-davidson.png',
  hero: 'hero.png',
  honda: 'honda.png',
  husqvarna: 'husqvarna.png',
  indian: 'indian.png',
  jawa: 'jawa.png',
  'joy e-bike': 'joy-e-bike.png',
  kawasaki: 'kawasaki.png',
  keeway: 'keeway.png',
  'kinetic green': 'kinetic-green.png',
  komaki: 'komaki.png',
  matter: 'matter.svg',
  'moto guzzi': 'moto-guzzi.png',
  'moto morini': 'moto-morini.png',
  odysse: 'odysse.png',
  okinawa: 'okinawa.png',
  'ola electric': 'ola-electric.png',
  revolt: 'revolt.svg',
  river: 'river.png',
  'royal enfield': 'royal-enfield.png',
  'simple energy': 'simple-energy.svg',
  tork: 'tork.png',
  tvs: 'tvs.png',
  ultraviolette: 'ultraviolette.png',
  um: 'um.png',
  vespa: 'vespa.png',
  voge: 'voge.png',
  yamaha: 'yamaha.png',
  yezdi: 'yezdi.png',
};

/**
 * Initials tile for the last few brands with no mark on any usable source.
 * Drawn inline so the picker always shows something instead of an empty pill.
 */
function initialsTile(brand: string): string {
  const letters = brand
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" rx="14" fill="#111111"/>' +
    '<text x="32" y="42" font-family="Helvetica,Arial,sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">' +
    letters +
    '</text></svg>';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Returns a logo URL for a brand, or null when no logo is available.
 * Prefers the locally trimmed mark, then the CDN sources.
 */
export function getCarBrandLogoUrl(brand: string | null | undefined): string | null {
  if (!brand) return null;
  const key = brand.trim().toLowerCase();
  if (!key || key === 'other' || BRAND_MISSING.has(key)) return null;

  const local = LOCAL[key];
  if (local) return `${LOCAL_BASE}/${local}.png`;

  const full = FULL_COLOR[key];
  if (full) return `${FULL_COLOR_BASE}/${full}-logo.svg`;

  const mono = MONO[key];
  if (mono) return `https://cdn.simpleicons.org/${mono}`;

  return null;
}

/**
 * Logo for a motorcycle brand. Uses the two-wheeler marks first, then the
 * shared CDN marks (KTM, Ducati, Suzuki), and only then a car mark for brands
 * whose bike and car logos really are the same (Triumph). Honda is the one
 * brand that must never borrow the car logo.
 */
export function getBikeBrandLogoUrl(brand: string | null | undefined): string | null {
  if (!brand) return null;
  const key = brand.trim().toLowerCase();
  if (!key || key === 'other') return null;

  const bike = BIKE_LOCAL[key];
  if (bike) return `${LOCAL_BASE}/bikes/${bike}`;

  const mono = MONO[key];
  if (mono) return `https://cdn.simpleicons.org/${mono}`;

  const full = FULL_COLOR[key];
  if (full) return `${FULL_COLOR_BASE}/${full}-logo.svg`;

  // The car H is not the bike wing, so Honda stops here rather than mislead.
  if (key === 'honda') return null;

  // Brands that share one mark across bikes and cars (BMW's roundel, Triumph's
  // wordmark) reuse the car file.
  const car = LOCAL[key];
  if (car) return `${LOCAL_BASE}/${car}.png`;

  // BSA, QJ Motor, Zontes, Bounce, PURE EV and Hero Electric have no mark of
  // their own on any source we can use, so they get initials rather than a
  // blank pill (Hero Electric must not borrow Hero Cycles' logo).
  return initialsTile(brand.trim());
}
