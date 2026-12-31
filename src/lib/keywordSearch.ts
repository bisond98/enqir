// Add-up for plain keyword search (4+ letters) on Marketplace and Live
// Enquiries. It does not parse or change any old filter — it only builds a
// wider text haystack (brand, chips, fact rows, etc.) and ranks title hits
// above every other text hit.

/** Every readable string inside a detail object (brand, year, fuel, chips…). */
export function collectDetailText(value: unknown, depth = 0): string {
  if (value == null || depth > 4) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map((v) => collectDetailText(v, depth + 1)).join(' ');
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>)
      .map((v) => collectDetailText(v, depth + 1))
      .join(' ');
  }
  return '';
}

export const keywordTokens = (query: string): string[] =>
  query.trim().toLowerCase().split(/\s+/).filter(Boolean);

/** True when every word of the query is inside the text (part of a word counts). */
export function keywordMatchesText(text: string, query: string): boolean {
  const tokens = keywordTokens(query);
  if (tokens.length === 0) return false;
  const hay = text.toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

/** Title hit — ranked first. */
export function keywordTitleHit(title: unknown, query: string): boolean {
  if (!query.trim()) return false;
  return keywordMatchesText(String(title ?? ''), query);
}

/** All listing text a detail page shows: title, description, details, chips, place, tags. */
export function listingKeywordText(listing: any): string {
  const parts = [
    listing?.title,
    listing?.description,
    listing?.category,
    Array.isArray(listing?.categories) ? listing.categories.join(' ') : listing?.categories,
    Array.isArray(listing?.tags) ? listing.tags.join(' ') : listing?.tags,
    listing?.location,
    listing?.condition,
    collectDetailText(listing?.details),
  ];
  return parts.map((p) => String(p ?? '')).join(' ');
}

/** All enquiry text a detail page shows: title, description, details, chips, place, category. */
export function enquiryKeywordText(enquiry: any): string {
  const parts = [
    enquiry?.title,
    enquiry?.description,
    enquiry?.category,
    Array.isArray(enquiry?.categories) ? enquiry.categories.join(' ') : enquiry?.categories,
    Array.isArray(enquiry?.tags) ? enquiry.tags.join(' ') : enquiry?.tags,
    enquiry?.location,
    collectDetailText(enquiry?.details),
  ];
  return parts.map((p) => String(p ?? '')).join(' ');
}
