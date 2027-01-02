import { ACCOMMODATION_SUBTYPES, APP_CATEGORIES } from '@/constants/categories';
import type { WantedData } from '@/components/StatusCardStudio';
import type { RegionalPosterData } from '@/lib/regionalListingPoster';
import { modelImageUrl } from '@/constants/modelImages';
import { resolveRegion, LABELS } from '@/lib/regionalListingPoster';
import { localizePosterText } from '@/lib/indicTransliteration';
import { moneyLabel as resolveMoneyLabel } from '@/lib/salaryWording';
import type { PosterLang as LangKey } from '@/lib/indicTransliteration';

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

/** Travel / Transportation enquiries label the budget as the user's budget. */
const isTravelEnquiry = (enquiry: ShareableEnquiry): boolean =>
  [enquiry.category, ...(enquiry.categories || [])].some((c) => {
    const id = (c || '').toLowerCase();
    return id.includes('travel') || id.includes('transport');
  });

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

/** From and To text saved on a Travel / Transportation enquiry (else null). */
export const travelRouteEnds = (enquiry: any): { from: string; to: string } | null => {
  const d = enquiry?.details || {};
  const from = String(d.fromLocation || enquiry?.fromLocation || '').trim();
  const to = String(d.toLocation || enquiry?.toLocation || '').trim();
  if (!from && !to) return null;
  return { from, to };
};

/**
 * Short name of one route end for status cards. In India → the state only.
 * Outside India → the country name.
 */
const routeShortPlace = (
  text: string,
  mapAddress?: { state?: string | null; country?: string | null } | null
): string | null => {
  const state = String(mapAddress?.state || '').trim();
  const country = String(mapAddress?.country || '').trim();
  if (country) {
    if (country.toLowerCase() !== 'india') return country;
    if (state) return state;
  }
  const raw = (text || '').trim();
  if (!raw) return null;
  const stripPin = (s: string) => s.replace(/\s*\b\d{5,6}\b\s*$/, '').trim();
  const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
  const placeParts = parts.filter((p) => !/^\d{4,8}$/.test(p));
  if (!placeParts.length) return null;
  const last = placeParts[placeParts.length - 1];
  if (last.toLowerCase() === 'india') {
    // In India → the part before the country is the state.
    for (let i = placeParts.length - 2; i >= 0; i -= 1) {
      const name = stripPin(placeParts[i]);
      if (name) return name;
    }
    return null;
  }
  // Outside India → the last part is the country.
  return stripPin(last);
};

/**
 * Short route line for status cards: states when both ends are in India,
 * country name for any end outside India.
 */
export const travelRouteShortLine = (enquiry: any): string | null => {
  const ends = travelRouteEnds(enquiry);
  if (!ends) return null;
  const d = enquiry?.details || {};
  const from = routeShortPlace(ends.from, d.fromMapAddress);
  const to = routeShortPlace(ends.to, d.toMapAddress);
  if (!from && !to) return null;
  if (from && to) return `From: ${from} → To: ${to}`;
  return from ? `From: ${from}` : `To: ${to}`;
};

/**
 * Category-aware money line:
 *   Jobs hiring   → 💰 Salary: ₹50,000
 *   Jobs seeking  → 💰 Expected salary: ₹50,000
 *   Estate rent   → 💰 Rent: ₹25,000/month
 *   Estate lease  → 💰 Lease terms: ₹X
 *   Estate buy    → 💰 Budget: ₹1,00,000
 *   Pets          → 💰 Price range: ₹X
 *   Travel / Transport → 💰 User's budget: ₹X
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
 *   Travel / Transport → User's budget
 *   Everything else → Buyer's budget
 */
const moneyLabel = (enquiry: ShareableEnquiry): string =>
  resolveMoneyLabel(
    enquiry.category,
    enquiry.categories,
    enquiry.details?.subcategory,
    enquiry.details as Record<string, unknown> | undefined
  );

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
  } else if (isBloodEnquiry(enquiry)) {
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}🔎 NEED: ${enquiry.title}${estateDealSuffix(enquiry)}`);
  } else {
    parts.push(`${urgent ? '⚡ URGENT — ' : ''}🔎 WANTED: ${enquiry.title}${estateDealSuffix(enquiry)}`);
  }

  const facts: string[] = [];
  const money = moneyLine(enquiry);
  if (money) facts.push(money);
  const routeLine = travelRouteShortLine(enquiry);
  if (routeLine) {
    facts.push(`📍 ${routeLine}`);
  } else if (enquiry.location) {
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

/** Delivery-mode text for a tutoring enquiry, or '' when not applicable. */
export const enquiryTutoringModeText = (enquiry: ShareableEnquiry): string => {
  const isTutoring = [enquiry.category, ...(enquiry.categories || [])].some(
    (c) => c && (c === 'tutoring-lessons' || String(c).toLowerCase().includes('tutoring'))
  );
  if (!isTutoring) return '';
  const mode = (enquiry.details || {}).tutoringMode;
  if (!mode) return '';
  return mode === 'Both' ? 'Online & Offline' : String(mode);
};

/** Status-card title for an enquiry: tutoring mode before the title. */
export const buildEnquiryStatusTitle = (enquiry: ShareableEnquiry): string => {
  const modeText = enquiryTutoringModeText(enquiry);
  const title = enquiry.title || '';
  return modeText ? `${modeText} ${title}`.trim() : title;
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

  const place = travelRouteShortLine(enquiry) || locationStateOnly(enquiry.location) || undefined;
  const budget = enquiry.budgetOpenToDiscussion
    ? 'Open to discussion'
    : formatBudget(enquiry.budget) || null;
  const needed = formatDeadline(enquiry.deadline);
  const year = d.year ? String(d.year) : null;
  const budgetLabel = moneyLabel(enquiry);

  // The right-hand column shows the budget, or the year when the budget takes
  // the blue tile instead.
  const figure = budget
    ? { label: budgetLabel, value: budget }
    : year
      ? { label: 'Model year', value: year }
      : undefined;

  const accent = needed
    ? { label: 'Needed', value: sentenceCase(needed), icon: 'clock' as const }
    : budget && year
      ? { label: budgetLabel, value: budget }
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
    title: buildEnquiryStatusTitle(enquiry),
    location: place,
    lead: d.brand,
    rest: place ? `${model} wanted in ${place}` : `${model} wanted`,
    figure,
    accent,
    chips: chips.slice(0, 3),
  };
};

/** Regional-language headline for an enquiry poster. */
const ENQUIRY_HEADLINE: Record<string, string> = {
  en: 'Wanted',
  hi: 'चाहिए',
  te: 'కావాలి',
  ta: 'வேண்டும்',
  kn: 'ಬೇಕು',
  ml: 'ആവശ്യമുണ്ട്',
  mr: 'हवे आहे',
  gu: 'જોઈએ',
  bn: 'চাই',
  or: 'ଚାହିଁ',
  pa: 'ਚਾਹੀਦਾ',
  as: 'লাগে',
  ne: 'चाहिन्छ',
  kok: 'हवे',
  mni: 'চাই',
  ur: 'درکار',
};

/** Fully-translated CTA phrases for the enquiry poster capsule. */
const CTA_TRANSLATIONS: Record<string, Partial<Record<LangKey, string>>> = {
  'Can you supply this? Respond here →': {
    en: 'Can you supply this? Respond here →',
    hi: 'क्या आप यह दे सकते हैं? यहाँ जवाब दें →',
    te: 'మీరు దీన్ని సరఫరా చేయగలరా? ఇక్కడ స్పందించండి →',
    ta: 'இதை நீங்கள் வழங்க முடியுமா? இங்கே பதிலளிக்கவும் →',
    kn: 'ನೀವು ಇದನ್ನು ಪೂರೈಸಬಹುದೇ? ಇಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ →',
    ml: 'നൽകാൻ കഴിയുമോ? ഇവിടെ മറുപടി നൽകുക →',
    mr: 'तुम्ही हे पुरवू शकता? इथे उत्तर द्या →',
    gu: 'શું તમે આ પૂરું પાડી શકો છો? અહીં જવાબ આપો →',
    bn: 'আপনি কি এটি সরবরাহ করতে পারেন? এখানে উত্তর দিন →',
    or: 'ଆପଣ ଏହା ଯୋଗାଇ ପାରିବେ କି? ଏଠାରେ ଉତ୍ତର ଦିଅନ୍ତୁ →',
    pa: 'ਕੀ ਤੁਸੀਂ ਇਹ ਸਪਲਾਈ ਕਰ ਸਕਦੇ ਹੋ? ਇੱਥੇ ਜਵਾਬ ਦਿਓ →',
    as: 'আপুনি ইয়াক যোগান ধৰিব পাৰেনে? ইয়াত উত্তৰ দিয়ক →',
    ne: 'के तपाईं यो आपूर्ति गर्न सक्नुहुन्छ? यहाँ जवाफ दिनुहोस् →',
    kok: 'तुमी हें पुरवूं येता? हांगा जाप दियात →',
    mni: 'আপনি এইটো যোগান ধৰিব পাৰেনে? ইয়াত উত্তৰ দিয়ক →',
    ur: 'کیا آپ یہ فراہم کر سکتے ہیں؟ یہاں جواب دیں →',
  },
  'Hiring for this role? Respond here →': {
    en: 'Hiring for this role? Respond here →',
    hi: 'इस भूमिका के लिए भर्ती? यहाँ जवाब दें →',
    te: 'ఈ పాత్ర కోసం నియామకం? ఇక్కడ స్పందించండి →',
    ta: 'இந்த பாத்திரத்திற்கு பணியமர்த்தலா? இங்கே பதிலளிக்கவும் →',
    kn: 'ಈ ಪಾತ್ರಕ್ಕೆ ನೇಮಕ? ಇಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ →',
    ml: 'ഈ റോളിലേക്ക് നിയമനം? ഇവിടെ മറുപടി നൽകുക →',
    mr: 'या भूमिकेसाठी भरती? इथे उत्तर द्या →',
    gu: 'આ ભૂમિકા માટે ભરતી? અહીં જવાબ આપો →',
    bn: 'এই ভূমিকার জন্য নিয়োগ? এখানে উত্তর দিন →',
    or: 'ଏହି ଭୂମିକା ପାଇଁ ନିଯୁକ୍ତି? ଏଠାରେ ଉତ୍ତର ଦିଅନ୍ତୁ →',
    pa: 'ਇਸ ਭੂਮਿਕਾ ਲਈ ਭਰਤੀ? ਇੱਥੇ ਜਵਾਬ ਦਿਓ →',
    as: 'এই ভূমিকাৰ বাবে নিয়োগ? ইয়াত উত্তৰ দিয়ক →',
    ne: 'यस भूमिकाका लागि भर्ती? यहाँ जवाफ दिनुहोस् →',
    kok: 'हे पदाखातीर भरती? हांगा जाप दियात →',
    mni: 'এই ভূমিকাৰ বাবে নিয়োগ? ইয়াত উত্তৰ দিয়ক →',
    ur: 'اس کردار کے لیے بھرتی؟ یہاں جواب دیں →',
  },
  'Apply or refer someone →': {
    en: 'Apply or refer someone →',
    hi: 'आवेदन करें या किसी को रेफर करें →',
    te: 'దరఖాస్తు చేయండి లేదా ఎవరినైనా సిఫార్సు చేయండి →',
    ta: 'விண்ணப்பிக்கவும் அல்லது யாரையாவது பரிந்துரைக்கவும் →',
    kn: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಥವಾ ಯಾರನ್ನಾದರೂ ಶಿಫಾರಸು ಮಾಡಿ →',
    ml: 'അപേക്ഷിക്കുക അല്ലെങ്കിൽ ആരെയെങ്കിലും റഫർ ചെയ്യുക →',
    mr: 'अर्ज करा किंवा कोणाला तरी रेफर करा →',
    gu: 'અરજી કરો અથવા કોઈને રેફર કરો →',
    bn: 'আবেদন করুন বা কাউকে রেফার করুন →',
    or: 'ଆବେଦନ କରନ୍ତୁ କିମ୍ବା କାହାକୁ ରେଫର କରନ୍ତୁ →',
    pa: 'ਅਰਜ਼ੀ ਦਿਓ ਜਾਂ ਕਿਸੇ ਨੂੰ ਰੈਫਰ ਕਰੋ →',
    as: 'আবেদন কৰক বা কোনোবাক ৰেফাৰ কৰক →',
    ne: 'आवेदन गर्नुहोस् वा कसैलाई रेफर गर्नुहोस् →',
    kok: 'अर्ज करात वा कोणाक तरी रेफर करात →',
    mni: 'আবেদন কৰক বা কোনোবাক ৰেফাৰ কৰক →',
    ur: 'درخواست دیں یا کسی کو ریفر کریں →',
  },
  'Have a property like this? Respond here →': {
    en: 'Have a property like this? Respond here →',
    hi: 'ऐसी संपत्ति है? यहाँ जवाब दें →',
    te: 'ఇలాంటి ఆస్తి ఉందా? ఇక్కడ స్పందించండి →',
    ta: 'இதுபோன்ற சொத்து உள்ளதா? இங்கே பதிலளிக்கவும் →',
    kn: 'ಇಂತಹ ಆಸ್ತಿ ಇದೆಯೇ? ಇಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ →',
    ml: 'ഇതുപോലെ ഒരു സ്വത്തുണ്ടോ? ഇവിടെ മറുപടി നൽകുക →',
    mr: 'अशी मालमत्ता आहे? इथे उत्तर द्या →',
    gu: 'આવી મિલકત છે? અહીં જવાબ આપો →',
    bn: 'এমন সম্পত্তি আছে? এখানে উত্তর দিন →',
    or: 'ଏପରି ସମ୍ପତ୍ତି ଅଛି କି? ଏଠାରେ ଉତ୍ତର ଦିଅନ୍ତୁ →',
    pa: 'ਅਜਿਹੀ ਜਾਇਦਾਦ ਹੈ? ਇੱਥੇ ਜਵਾਬ ਦਿਓ →',
    as: 'এনে সম্পত্তি আছে নে? ইয়াত উত্তৰ দিয়ক →',
    ne: 'यस्तो सम्पत्ति छ? यहाँ जवाफ दिनुहोस् →',
    kok: 'अशी मालमत्ता आसा? हांगा जाप दियात →',
    mni: 'এনে সম্পত্তি আছে নে? ইয়াত উত্তৰ দিয়ক →',
    ur: 'ایسی جائیداد ہے؟ یہاں جواب دیں →',
  },
  'Have a place like this? Respond here →': {
    en: 'Have a place like this? Respond here →',
    hi: 'ऐसी जगह है? यहाँ जवाब दें →',
    te: 'ఇలాంటి స్థలం ఉందా? ఇక్కడ స్పందించండి →',
    ta: 'இதுபோன்ற இடம் உள்ளதா? இங்கே பதிலளிக்கவும் →',
    kn: 'ಇಂತಹ ಸ್ಥಳ ಇದೆಯೇ? ಇಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ →',
    ml: 'ഇതുപോലെ ഒരു സ്ഥലമുണ്ടോ? ഇവിടെ മറുപടി നൽകുക →',
    mr: 'अशी जागा आहे? इथे उत्तर द्या →',
    gu: 'આવું સ્થળ છે? અહીં જવાબ આપો →',
    bn: 'এমন জায়গা আছে? এখানে উত্তর দিন →',
    or: 'ଏପରି ସ୍ଥାନ ଅଛି କି? ଏଠାରେ ଉତ୍ତର ଦିଅନ୍ତୁ →',
    pa: 'ਅਜਿਹੀ ਥਾਂ ਹੈ? ਇੱਥੇ ਜਵਾਬ ਦਿਓ →',
    as: 'এনে স্থান আছে নে? ইয়াত উত্তৰ দিয়ক →',
    ne: 'यस्तो ठाउँ छ? यहाँ जवाफ दिनुहोस् →',
    kok: 'अशें स्थळ आसा? हांगा जाप दियात →',
    mni: 'এনে স্থান আছে নে? ইয়াত উত্তৰ দিয়ক →',
    ur: 'ایسی جگہ ہے؟ یہاں جواب دیں →',
  },
};

/**
 * Regional-language version of the enquiry share poster (same cream layout as
 * the For Sale poster, with regional text). Reuses RegionalPosterData so it
 * renders through the existing drawRegionalPoster.
 */
export const buildRegionalEnquiryPoster = (enquiry: ShareableEnquiry): RegionalPosterData => {
  const { lang, place: regionPlace, salary, deadline: deadlineLabel, day: dayWord, month: monthWord } = resolveRegion(enquiry.location || '');
  const place = travelRouteShortLine(enquiry) || regionPlace;
  const details: any = enquiry.details || {};

  // Headline (Wanted / Hiring / Seeking work / Looking to thrift).
  const job = isJobEnquiry(enquiry);
  const seeking = job && details.jobDirection === 'seeking';
  const thrift = isThriftEnquiry(enquiry);
  const blood = isBloodEnquiry(enquiry);
  let headlineEn = 'Wanted';
  if (seeking) headlineEn = 'Seeking work';
  else if (job) headlineEn = 'Hiring';
  else if (thrift) headlineEn = 'Looking to thrift';
  else if (blood) headlineEn = 'Need';
  const headline = seeking || job || thrift || blood
    ? localizePosterText(headlineEn, lang)
    : (ENQUIRY_HEADLINE[lang] || ENQUIRY_HEADLINE.en);

  // Brand line only — the category appears in English in the facts row.
  const brand = details.brand?.trim() ? details.brand.trim() : '';
  const catValue = enquiry.category || (enquiry.categories && enquiry.categories[0]) || '';
  const categoryLabel =
    APP_CATEGORIES.find((c) => c.value === catValue)?.label
    || (catValue ? catValue.charAt(0).toUpperCase() + catValue.slice(1).toLowerCase() : '');

  // Money line. The budget label and "Open to discussion" stay in English
  // even on the regional poster.
  const moneyLabelEn = moneyLabel(enquiry);
  let money = '—';
  if (enquiry.budgetOpenToDiscussion) {
    money = 'Open to discussion';
  } else if (enquiry.budget && enquiry.budget > 0) {
    money = '₹' + Number(enquiry.budget).toLocaleString('en-IN');
    if (moneyLabelIsMonthly(enquiry)) money = money + '/' + monthWord;
  }

  // Facts.
  const facts: { label: string; value: string }[] = [];
  const deadline = formatDeadline(enquiry.deadline);
  if (deadline) {
    const localizedDeadline = sentenceCase(deadline)
      .replace(/\bmonths?\b/gi, monthWord)
      .replace(/\bdays?\b/gi, dayWord);
    facts.push({
      label: deadlineLabel,
      value: localizedDeadline,
      red: true,
    });
  }
  const labels = LABELS[lang] || LABELS.en;
  if (details.year) {
    facts.push({ label: labels.year, value: String(details.year) });
  }

  // CTA.
  let ctaEn = 'Can you supply this? Respond here →';
  if (job) ctaEn = seeking ? 'Hiring for this role? Respond here →' : 'Apply or refer someone →';
  else if (isEstateEnquiry(enquiry) && details.listingType === 'Rent') ctaEn = 'Have a property like this? Respond here →';
  else if (isAccommodationEnquiry(enquiry)) ctaEn = 'Have a place like this? Respond here →';
  const cta = CTA_TRANSLATIONS[ctaEn]?.[lang] || localizePosterText(ctaEn, lang);

  return {
    forSale: headline,
    headlineColor: '#D92D20',
    headlineTopRight: true,
    place,
    brand,
    category: categoryLabel || undefined,
    title: buildEnquiryStatusTitle(enquiry),
    priceLabel: /salary/i.test(moneyLabelEn) ? salary : moneyLabelEn,
    price: money,
    facts: facts.slice(0, 2),
    cta,
    language: lang,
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
