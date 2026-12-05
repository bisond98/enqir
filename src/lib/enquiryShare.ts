import { ACCOMMODATION_SUBTYPES } from '@/constants/categories';
import type { WantedData } from '@/components/StatusCardStudio';
import { modelImageUrl } from '@/constants/modelImages';

interface ShareableEnquiry {
  id?: string;
  title: string;
  budget?: number;
  budgetOpenToDiscussion?: boolean;
  location?: string;
  deadline?: any;
  isUrgent?: boolean;
  category?: string;
  categories?: string[];
  details?: any;
}

const formatBudget = (budget?: number): string | null => {
  if (!budget || budget <= 0) return null;
  return `₹${budget.toLocaleString('en-IN')}`;
};

const formatDeadline = (deadline: any): string | null => {
  if (!deadline) return null;
  try {
    const d = deadline.toDate ? deadline.toDate() : new Date(deadline);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    const days = Math.ceil((d.getTime() - now.getTime()) / 86_400_000);
    if (days > 1) return `within ${days} days`;
    if (days === 1) return 'by tomorrow';
    if (days === 0) return 'today';
    return `by ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  } catch {
    return null;
  }
};

/** Job enquiries talk about salary, not budget. */
const isJobEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c && (c === 'jobs' || c === 'job' || c.toLowerCase().includes('job'))
  );

/** Real-estate enquiries (rent/buy/lease aware). */
const isEstateEnquiry = (enquiry: ShareableEnquiry): boolean =>
  ['real-estate', 'real-estate-services'].includes(enquiry.category || '') ||
  (enquiry.categories || []).some((c) => ['real-estate', 'real-estate-services'].includes(c));

/** Thrift enquiries are second-hand wants, not ordinary product buys. */
const isThriftEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c === 'thrift' || (c || '').toLowerCase().includes('thrift')
  );

/** Pet enquiries read more naturally with "price range" than "budget". */
const isPetEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c && c.toLowerCase().includes('pet')
  );

/** Blood enquiries are always urgent — the ask is for a donor right now. */
const isBloodEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c === 'blood' || (c || '').toLowerCase().includes('blood')
  );

/** Accommodation enquiries are stays — rent-style wording fits best. */
const isAccommodationEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c && c.toLowerCase().includes('accommodation')
  );

/**
 * Show the district and state (e.g. "Ernakulam, Kerala") of a location in
 * shares — never the country or pin code. Falls back to whatever place names
 * remain; if nothing but the country remains, no location is shown.
 */
const locationStateOnly = (location?: string): string | null => {
  if (!location) return null;
  const parts = location.split(',').map((s) => s.trim()).filter(Boolean);
  // Skip the country and bare pin codes — keep the last two place names
  // (district, state) so shares say where it is, not just the state.
  const names = parts.filter((p) => p.toLowerCase() !== 'india' && !/^\d{4,8}$/.test(p));
  return names.length ? names.slice(-2).join(', ') : null;
};

/**
 * Category-aware money line:
 *   Jobs hiring   → 💰 Salary: ₹50,000
 *   Jobs seeking  → 💰 Expected salary: ₹50,000
 *   Estate rent   → 💰 Rent: ₹25,000/month
 *   Estate lease  → 💰 Lease terms: ₹X
 *   Estate buy    → 💰 Budget: ₹1,00,000
 *   Pets          → 💰 Price range: ₹X
 *   Everything else → 💰 Buyer's budget: ₹X
 */
/**
 * Category-aware money label (without the amount):
 *   Jobs hiring   → Salary
 *   Jobs seeking  → Expected salary
 *   Estate rent   → Rent
 *   Estate lease  → Lease terms
 *   Estate buy    → Budget
 *   Pets          → Price range
 *   Accommodation → Rent
 *   Everything else → Buyer's budget
 */
const moneyLabel = (enquiry: ShareableEnquiry): string => {
  if (isJobEnquiry(enquiry)) {
    return enquiry.details?.jobDirection === 'seeking' ? 'Expected salary' : 'Salary';
  }
  if (isEstateEnquiry(enquiry)) {
    const t = enquiry.details?.listingType;
    if (t === 'Rent') return 'Rent budget';
    if (t === 'Lease') return 'Lease terms';
    return 'Budget'; // Buy and unknown → budget
  }
  if (isAccommodationEnquiry(enquiry)) return 'Rent budget';
  if (isPetEnquiry(enquiry)) return 'Price range';
  return "Buyer's budget";
};

/** Rent-style labels get a per-month suffix on the amount. */
const moneyLabelIsMonthly = (enquiry: ShareableEnquiry): boolean => {
  if (isEstateEnquiry(enquiry) && enquiry.details?.listingType === 'Rent') return true;
  return isAccommodationEnquiry(enquiry);
};

const moneyLine = (enquiry: ShareableEnquiry): string | null => {
  // Open-to-discussion budget → keep the label, swap the amount (₹ symbol included)
  if (enquiry.budgetOpenToDiscussion) {
    return `💰 ${moneyLabel(enquiry)}: ₹ Open to discussion`;
  }

  const budget = formatBudget(enquiry.budget);
  if (!budget) return null;

  const label = moneyLabel(enquiry);
  const amount = moneyLabelIsMonthly(enquiry) ? `${budget}/month` : budget;
  return `💰 ${label}: ${amount}`;
};

/**
 * Deal-type suffix for real-estate enquiries — makes rent/buy/lease explicit in shares.
 * Reads `details.listingType` ("Buy" | "Rent" | "Lease") saved by PostEnquiry.
 */
const estateDealSuffix = (enquiry: ShareableEnquiry): string => {
  if (!isEstateEnquiry(enquiry)) return '';

  const listingType = enquiry.details?.listingType;
  if (listingType === 'Rent') return ' for rent';
  if (listingType === 'Lease') return ' for lease';
  if (listingType === 'Buy') return ' for buy';
  return '';
};

/**
 * Product spec chips — the needful details buyers/sellers look for, mirroring
 * the chips shown on the enquiry detail page (vehicle, mobile, sneaker, job,
 * estate, stay and service specs).
 */
const chipLines = (enquiry: ShareableEnquiry): string[] => {
  const d: any = enquiry.details || {};
  const lines: string[] = [];

  // Vehicles — brand / variant / year / fuel / transmission
  if (d.brand) {
    const bits = [d.brand, d.variant, d.year ? `${d.year} model` : null, d.fuelType, d.transmission].filter(Boolean);
    lines.push(`🚗 ${bits.join(' · ')}`);
  }

  // Mobiles — brand / RAM / storage
  if (d.mobileBrand) {
    const bits = [d.mobileBrand, d.ram ? `${d.ram} RAM` : null, d.memory].filter(Boolean);
    lines.push(`📱 ${bits.join(' · ')}`);
  }

  // Sneakers — brand / size / audience
  if (d.sneakerBrand || d.sneakerSize) {
    const bits = [d.sneakerBrand, d.sneakerSize ? `Size ${d.sneakerSize}` : null, d.sneakerAudience].filter(Boolean);
    lines.push(`👟 ${bits.join(' · ')}`);
  }

  // Jobs — skills / experience / type / mode (+ education for seekers)
  if (d.skills || d.experience || d.jobType || d.workMode) {
    const bits = [d.skills, d.experience ? `${d.experience} experience` : null, d.jobType, d.workMode].filter(Boolean);
    lines.push(`🧰 ${bits.join(' · ')}`);
  }
  if (d.education) {
    lines.push(`🎓 ${[d.education, d.stream].filter(Boolean).join(' · ')}`);
  }

  // Real estate — land / buildings / house areas
  if (d.landArea || d.builtUpArea || d.houseArea) {
    const bits = [
      d.landArea ? `Land: ${d.landArea}` : null,
      d.builtUpArea ? `Buildings: ${d.builtUpArea}` : null,
      d.houseArea ? `House: ${d.houseBhk ? `${d.houseBhk} · ` : ''}${d.houseArea}` : null,
    ].filter(Boolean);
    lines.push(`🏠 ${bits.join(' · ')}`);
  }

  // Accommodation — readable stay type
  if (d.accommodationType) {
    const label = ACCOMMODATION_SUBTYPES.find((s) => s.value === d.accommodationType)?.label ?? d.accommodationType;
    lines.push(`🛏 Stay type: ${label}`);
  }

  // Repairs / services
  if (d.repairType) {
    lines.push(`🔧 Service type: ${d.repairType}`);
  }

  return lines;
};

/**
 * Category-aware share text — sells the *need*, not the description.
 *
 * Products/vehicles example:
 *   🔎 WANTED: Hyundai Verna Fluidic 2011–2017 model
 *   💰 Buyer's budget: ₹5,00,000 | @ Visakhapatnam
 *   ⏰ Needed within 12 days
 *   Can you supply this? Respond here 👇
 *
 * Real-estate (rent) example:
 *   🔎 WANTED: 2 bhk House at Bombay for rent
 *   💰 Rent budget: ₹1,00,000/month | @ Kurla West, Mumbai
 *   ⏰ Needed within 14 days
 *   Have a property like this? Respond here 👇
 *
 * Jobs — hiring:
 *   👋 HIRING: Barista
 *   💰 Salary: ₹50,000 | @ Mannarkkad, Palakkad
 *   ⏰ Needed by tomorrow
 *   Apply or refer someone 👇
 *
 * Jobs — seeking:
 *   💼 SEEKING WORK: Barista
 *   💰 Expected salary: ₹50,000 | @ Mannarkkad, Palakkad
 *   ⏰ Available by tomorrow
 *   Hiring for this role? Respond here 👇
 */
export const buildEnquiryShareText = (enquiry: ShareableEnquiry, url: string): string => {
  const parts: string[] = [];
  const job = isJobEnquiry(enquiry);
  const seeking = job && enquiry.details?.jobDirection === 'seeking';
  // A blood ask always carries URGENT, whether or not the poster flagged it
  const urgent = enquiry.isUrgent || isBloodEnquiry(enquiry);

  // Headline: jobs get direction-specific prefixes; everything else is WANTED
  if (seeking) {
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}💼 SEEKING WORK: ${enquiry.title}`);
  } else if (job) {
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}👋 HIRING: ${enquiry.title}`);
  } else if (isThriftEnquiry(enquiry)) {
    // Thrift wants read as a hunt for a second-hand find, not a plain WANTED ad
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}LOOKING TO THRIFT: ${enquiry.title}`);
  } else {
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}🔎 WANTED: ${enquiry.title}${estateDealSuffix(enquiry)}`);
  }

  const facts: string[] = [];
  const money = moneyLine(enquiry);
  if (money) facts.push(money);
  if (enquiry.location) {
    const state = locationStateOnly(enquiry.location);
    if (state) facts.push(`📍 ${state}`);
  }
  if (facts.length) parts.push(facts.join(' | '));

  // Needful spec chips (brand/variant/RAM/skills/areas/stay type…)
  parts.push(...chipLines(enquiry));

  // Job seekers "available" by a date; buyers "need" it
  const deadline = formatDeadline(enquiry.deadline);
  if (deadline) parts.push(seeking ? `⏰ Available ${deadline}` : `⏰ Needed ${deadline}`);

  // CTA per category
  let cta = 'Can you supply this? Respond here 👇';
  if (job) cta = seeking ? 'Hiring for this role? Respond here 👇' : 'Apply or refer someone 👇';
  else if (isEstateEnquiry(enquiry) && enquiry.details?.listingType === 'Rent') cta = 'Have a property like this? Respond here 👇';
  else if (isAccommodationEnquiry(enquiry)) cta = 'Have a place like this? Respond here 👇';
  parts.push(cta);

  // Gender preference is important context for shared stays — mention it
  if (isAccommodationEnquiry(enquiry)) {
    const gp = enquiry.details?.genderPreference;
    if (gp === 'male') parts.push('♂ Male only');
    else if (gp === 'female') parts.push('♀ Female only');
    else if (gp === 'mixed') parts.push('⚭ Mixed');
  }
  parts.push(url);

  return parts.join('\n');
};

/** "within 21 days" → "Within 21 days". */
const sentenceCase = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/**
 * Facts for the Wanted story poster — the full-photo enquiry card. Built only
 * for vehicle enquiries (a brand is always picked there), so every other kind
 * of enquiry keeps the posters it already had. Returns null when the enquiry
 * has nothing to draw a vehicle card from.
 */
export const buildWantedCard = (enquiry: ShareableEnquiry): WantedData | null => {
  const d: any = enquiry.details || {};
  if (!d.brand || !enquiry.title) return null;

  const place = locationStateOnly(enquiry.location) || undefined;
  const budget = enquiry.budgetOpenToDiscussion
    ? 'Open to discussion'
    : formatBudget(enquiry.budget) || null;
  const needed = formatDeadline(enquiry.deadline);
  const year = d.year ? String(d.year) : null;

  // The right-hand column shows the budget, or the year when the budget takes
  // the blue tile instead.
  const figure = budget
    ? { label: "Buyer's budget", value: budget }
    : year
      ? { label: 'Model year', value: year }
      : undefined;

  const accent = needed
    ? { label: 'Needed', value: sentenceCase(needed), icon: 'clock' as const }
    : budget && year
      ? { label: "Buyer's budget", value: budget }
      : undefined;

  const chips: NonNullable<WantedData['chips']> = [];
  const make = [d.brand, d.model].filter(Boolean).join(' · ');
  // (vehicles save the model in `variant`)
  if (make) chips.push({ label: 'Make', value: make, icon: 'car' });
  if (year) chips.push({ label: 'Model year', value: year, icon: 'calendar' });
  if (d.engine) chips.push({ label: 'Engine', value: String(d.engine), icon: 'engine' });
  const fuel = [d.fuelType, d.transmission].filter(Boolean).join(' · ');
  if (fuel) chips.push({ label: 'Fuel · Gearbox', value: fuel, icon: 'fuel' });

  const model = d.variant || enquiry.title;

  return {
    title: enquiry.title,
    location: place,
    lead: d.brand,
    rest: place ? `${model} wanted in ${place}` : `${model} wanted`,
    figure,
    accent,
    chips: chips.slice(0, 3),
  };
};

/**
 * The picture the Wanted poster draws: the buyer's own attachment first, then
 * the registered model photo. Null means no photo — the card draws plain.
 */
export const wantedPhoto = (enquiry: any): string | undefined => {
  const attached = enquiry?.referenceImages?.[0];
  if (attached) return attached;
  const d = enquiry?.details || {};
  return modelImageUrl(d.brand, d.variant || d.model) ?? undefined;
};
