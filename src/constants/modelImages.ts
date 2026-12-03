/**
 * Model photo library for the enquiry Story poster.
 *
 * A poster shows, in order: the photo the buyer attached to the enquiry, then
 * the model photo registered here, and with neither it draws the cream card
 * without a photo band. Keys are `brand|model`; matching ignores case, spacing
 * and punctuation, and falls back to a brand-only key, then to any registered
 * model of that brand whose name overlaps the requested one.
 *
 * Photos are stored in `public/model-images/` and their licences and authors
 * are recorded in `public/model-images/CREDITS.md` — CC BY-SA images must keep
 * that attribution.
 */
const images: Record<string, string> = {
  'mitsubishi|pajero sfx': '/model-images/mitsubishi__pajero-sfx.jpg',
  'toyota|land cruiser prado': '/model-images/toyota__land-cruiser-prado.jpg',
  'toyota|prado': '/model-images/toyota__land-cruiser-prado.jpg',
  'toyota|prado j120': '/model-images/toyota__land-cruiser-prado.jpg',
  'maruti suzuki|swift': '/model-images/maruti-suzuki__swift.jpg',
};

const norm = (s?: string) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Normalise a brand/model pair into a registry key. */
export const modelImageKey = (brand?: string, model?: string): string =>
  `${norm(brand)}|${norm(model)}`;

/** Registered picture for a brand/model, if one has been added yet. */
export const modelImageUrl = (brand?: string, model?: string): string | null => {
  const b = norm(brand);
  if (!b) return null;
  const m = norm(model);

  const exact = images[`${b}|${m}`];
  if (exact) return exact;

  // Brand-wide picture, used when the model itself has no shot yet.
  const brandWide = images[`${b}|`];
  if (brandWide) return brandWide;

  // Close enough: a registered model of this brand whose name overlaps the
  // one asked for ("Prado J120" ↔ "Land Cruiser Prado").
  if (m) {
    const wanted = m.split(' ').filter(Boolean);
    for (const [key, url] of Object.entries(images)) {
      const [kb, km] = key.split('|');
      if (kb !== b || !km) continue;
      const have = km.split(' ').filter(Boolean);
      const shared = wanted.some((t) => have.includes(t));
      if (shared || km.includes(m) || m.includes(km)) return url;
    }
  }

  return null;
};

export default images;
