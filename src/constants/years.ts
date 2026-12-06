// Years offered by the year pickers (bicycles, cars): newest first, down to
// 1800 so a vintage find still has its year in the list. Kept out of the A-Z
// sort — see sortAlpha() — because the order is chronological, not alphabetic.
export const YEAR_OPTIONS: string[] = (() => {
  const thisYear = new Date().getFullYear();
  return Array.from({ length: thisYear - 1800 + 1 }, (_, i) => String(thisYear - i));
})();
