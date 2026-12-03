/**
 * Model photo library for the enquiry Story poster.
 *
 * A poster shows, in order: the photo the buyer attached to the enquiry, then
 * the model photo registered here, and with neither it draws the cream card
 * without a photo band. Keys are `brand|model` (case and spacing are ignored),
 * values are any URL the card can load — a file under /public or a CDN link.
 *
 * Add an entry per model as its picture is ready, e.g.
 *   { 'mitsubishi|pajero sfx': '/model-images/mitsubishi-pajero-sfx.jpg' }
 */
const images: Record<string, string> = {};

/** Normalise a brand/model pair into the registry key. */
export const modelImageKey = (brand?: string, model?: string): string =>
  `${(brand || '').trim()}|${(model || '').trim()}`
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** Registered picture for a brand/model, if one has been added yet. */
export const modelImageUrl = (brand?: string, model?: string): string | null => {
  if (!brand || !model) return null;
  const exact = images[modelImageKey(brand, model)];
  if (exact) return exact;
  // A brand-wide picture is the fallback for a model that has no shot yet.
  return images[modelImageKey(brand, '')] ?? null;
};

export default images;
