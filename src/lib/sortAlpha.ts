const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** True for any "Other" catch-all entry ("Other", "Other ...", "Others"). */
const isOtherOption = (value: string) => /^others?\b/i.test(value.trim());

/** True for a list of years, which arrives newest-first and stays that way. */
const isYearList = (list: readonly string[]) => list.every((v) => /^\d{4}$/.test(v.trim()));

/**
 * A-Z ordering for dropdown options, case-insensitive.
 *
 * Every "Other ..." catch-all is pinned to the end of the list so the real
 * choices stay together at the top of a long dropdown. Sorting is stable and
 * never mutates the source array.
 */
export function sortAlpha<T extends string>(list: readonly T[] | undefined | null): T[] {
  if (!list || list.length === 0) return [];
  // Years are chronological, not words: sorting them would open the picker at
  // 1800. Their given order is already the one people want.
  if (isYearList(list)) return [...list];
  return [...list].sort((a, b) => {
    const aOther = isOtherOption(a);
    const bOther = isOtherOption(b);
    if (aOther !== bOther) return aOther ? 1 : -1;
    return collator.compare(a, b);
  });
}
