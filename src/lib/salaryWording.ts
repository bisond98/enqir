// Money wording for an enquiry or listing.
//
// Jobs already use salary words ("Salary Expected" / "Salary Offered").
// In the Food category, the maker and specialist subcategories are people who
// make a dish (Appam & Puttu Makers, Idli & Dosa Makers, sweet makers, ...),
// not goods. For these the money field also asks for a Salary, not a Budget.

const PEOPLE_SUBCATEGORY = /\b(makers?|specialists?|specialit(?:y|ies)|grillers?)\b/i;

const isJobCategory = (id: string) => id === 'jobs' || id === 'job' || id.includes('job');

const isFoodCategory = (id: string) => id === 'food-beverage' || id === 'food' || id.startsWith('food-');

/** True for a food subcategory that names people (a maker or a specialist). */
export const isFoodMakerSubcategory = (subcategory?: unknown): boolean =>
  PEOPLE_SUBCATEGORY.test(String(subcategory ?? ''));

/**
 * True when the amount field should read "Salary" instead of "Budget".
 * Works with the stored slug ("food-beverage", "jobs") or display names.
 */
export const usesSalaryWording = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown
): boolean => {
  const ids = [category, ...(categories || [])]
    .filter(Boolean)
    .map((c) => String(c).toLowerCase());
  if (ids.some(isJobCategory)) return true;
  return ids.some(isFoodCategory) && isFoodMakerSubcategory(subcategory);
};
