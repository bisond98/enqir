// Money wording for an enquiry or listing.
//
// Three labels are used everywhere an amount is shown:
//   Buyer's Budget  — goods and products
//   User's Budget   — services, rentals, travel, property, freelance work
//   Salary Offered  — jobs, services, food makers and people-hiring work
//
// Jobs with jobType === 'Freelance' use User's Budget instead of Salary.

import { APP_CATEGORIES } from '@/constants/categories';

export type MoneyKind = 'salary' | 'buyer' | 'user';

const norm = (value: unknown): string =>
  String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const normSet = (items: string[]): Set<string> => new Set(items.map(norm));

const CATEGORY_LOOKUP = new Map<string, string>();
for (const category of APP_CATEGORIES) {
  CATEGORY_LOOKUP.set(norm(category.value), category.value);
  CATEGORY_LOOKUP.set(norm(category.label), category.value);
}

const categorySlug = (raw: unknown): string | null => {
  const key = norm(raw);
  if (!key) return null;
  const known = CATEGORY_LOOKUP.get(key);
  if (known) return known;
  if (key === 'job' || key.startsWith('job ')) return 'jobs';
  if (key === 'service' || key === 'services') return 'service';
  if (key === 'food' || key === 'foods' || key === 'food beverage') return 'food-beverage';
  if (key === 'car' || key === 'cars') return 'car';
  if (key === 'property' || key === 'properties' || key === 'real estate') return 'real-estate';
  if (key === 'wedding' || key === 'weddings') return 'wedding-events';
  if (key === 'cleaning service' || key === 'cleaning services') return 'cleaning-services';
  if (key === 'transport' || key === 'transportation') return 'transportation-logistics';
  if (key === 'travel' || key === 'tourism') return 'travel-tourism';
  return null;
};

const PEOPLE_SUBCATEGORY = /\b(makers?|specialists?|specialit(?:y|ies)|grillers?)\b/i;

/** True for a food subcategory that names people (a maker or a specialist). */
export const isFoodMakerSubcategory = (subcategory?: unknown): boolean =>
  PEOPLE_SUBCATEGORY.test(String(subcategory ?? ''));

const USER_DEFAULT_CATEGORIES = normSet([
  'business',
  'personal',
  'service',
  'cleaning-services',
  'jobs',
  'other',
  'human-resources',
  'artists',
  'musical-services',
  'photography',
  'real-estate',
  'real-estate-services',
  'travel-tourism',
  'transportation-logistics',
  'tutoring-lessons',
  'education-training',
  'consultation',
  'digital-it-services',
  'events-entertainment',
  'entertainment-media',
  'marketing-advertising',
  'legal-financial',
  'insurance-services',
  'non-profit-charity',
  'government-public',
  'accommodations',
  'childcare-family',
  'wedding-events',
  'health-beauty',
  'waste-management',
  'security-safety',
  'construction-renovation',
  'renewable-energy',
]);

const SALARY_SUBCATEGORIES = normSet([
  // Construction / industrial work
  'Construction Labour & Workforce',
  // Food / catering people
  'Catering & Wedding Food Services',
  // Security people
  'Bodyguards & Personal Protection Services',
  'Manpower Security & Guard Services',
  // Childcare people
  'Babysitting Services',
  'Nanny & Au Pair Services',
  'Newborn Care Services',
  'Infant Care Services',
  // Health practitioners / trainers
  'Doctors & Medical Specialists',
  'Home Healthcare & Nursing Services',
  'Personal Trainer',
  'Dietitian',
  'Nutritionist',
  'Fitness Trainer',
  'Yoga Instructor',
  'Health Coach',
  // Government hiring
  'Government Jobs & Recruitment',
]);

const USER_SUBCATEGORIES = normSet([
  // Home services
  'Home Repair & Maintenance',
  'Pest Control & Home Hygiene',
  'Home Moving, Packing & Relocation',
  'Home Rental & Household Services',
  // Furniture services
  'Furniture Restoration & Repair',
  'Furniture Rental & Leasing',
  // Fashion services
  'Tailoring & Custom-Made Clothing',
  'Fashion Design & Styling Services',
  'Fashion Modelling & Talent',
  // Gaming services
  'Esports & Competitive Gaming',
  'Game Development & Design',
  'Game Testing & Quality Assurance',
  'Gaming Content Creation & Streaming',
  'Gaming Tournaments & Events',
  'Gaming Coaching & Training',
  'Gaming Lounges & Centres',
  'Gaming Cafés & Esports Arenas',
  'Game Rental & Equipment Leasing',
  // Fitness services
  'Gym Setup, Installation & Maintenance',
  'Gym Equipment Rental & Leasing',
  'Personal Training & Fitness Coaching',
  'Group Fitness & Workout Classes',
  'Yoga, Pilates & Meditation Services',
  'Dance Fitness & Aerobics',
  'CrossFit & Functional Fitness Training',
  'Strength & Conditioning Coaching',
  'Sports Performance & Athletic Training',
  'Fitness Centres & Gym Memberships',
  "Women's Fitness & Training",
  'Senior Fitness & Mobility Training',
  // Garden services
  'Garden Maintenance & Landscaping Services',
  'Tree Care & Arboriculture',
  // Agriculture services
  'Agricultural Consultancy & Services',
  'Soil Testing & Agricultural Laboratories',
  'Waste Management & Composting',
  // Industrial services
  'Factory Maintenance & Repair Services',
  'Industrial Installation & Commissioning',
  'Industrial Engineering & Consultancy',
  'Industrial Equipment Rental & Leasing',
  'Industrial Scrap, Recycling & Waste Management',
  'Industrial Training & Technical Services',
  // Construction services
  'Architects & Architectural Services',
  'Civil & Structural Engineering',
  'Interior Designers & Consultants',
  'Building Contractors & Construction Companies',
  'Construction Project Management',
  'Electrical & Plumbing Contractors',
  'Carpentry, Masonry & Fabrication Services',
  'Painting, Flooring & Finishing Services',
  'HVAC & Fire Safety Services',
  'Solar & Renewable Energy Installation',
  'Land Surveying & Soil Testing',
  'Demolition & Site Clearance',
  'Construction Equipment Rental & Leasing',
  'Building Maintenance & Facility Management',
  // Security services
  'Cybersecurity & Data Protection',
  'Disaster & Emergency Security Solutions',
  'Event & Crowd Security Management',
  'Information Security & Network Protection',
  'Locksmith & Lock Repair Services',
  'Private Investigation & Detective Services',
  'Security Alarm Installation & Maintenance',
  'Security Consulting & Risk Assessment',
  'Security Training & Safety Personnel Certification',
  'Transport, Cash & Asset Security',
]);

const BUYER_SUBCATEGORIES = normSet([
  // Components / products that sit inside service categories
  'Fashion Fabrics & Textiles',
  'Wedding & Bridal Wear',
  // Construction materials and machinery
  'Building Materials & Supplies',
  'Cement, Concrete & Aggregates',
  'Bricks, Blocks & Stone',
  'Steel, Metal & Fabrication',
  'Timber & Wood Materials',
  'Roofing & Waterproofing Materials',
  'Flooring, Tiles & Wall Finishes',
  'Doors, Windows & Glass',
  'Plumbing & Sanitary Supplies',
  'Electrical Materials & Supplies',
  'Paints, Coatings & Construction Chemicals',
  'Hardware & Building Fittings',
  'Construction Machinery & Heavy Equipment',
  'Earthmoving & Excavation Equipment',
  'Cranes & Lifting Equipment',
  'Concrete & Road Construction Machinery',
  'Scaffolding, Shuttering & Formwork',
  'Construction Tools & Power Tools',
  'Surveying & Measuring Equipment',
  'Construction Safety Equipment',
  // Wedding products
  'Bridal Wear & Groom Wear',
  'Jewellery & Wedding Accessories',
  'Wedding Jewellery & Accessories',
  'Wedding Cakes, Desserts & Return Gifts',
  'Wedding Invitations & Printing',
  'Digital Wedding Invitations & E-Invites',
  // Security products
  'Access Control & Biometric Security',
  'Alarm Systems & Intrusion Detection',
  'CCTV & Video Surveillance',
  'Fire Detection & Security Systems',
  'Home & Residential Security',
  'Industrial & Factory Security',
  'Mobile & Vehicle Security Systems',
  'Security Equipment & Protective Devices',
  'Security Fencing, Barriers & Perimeter Protection',
  'Security Automation & Smart Surveillance',
  // Renewable energy products
  'Biogas & Biomass Energy Systems',
  'Energy Storage & Battery Systems',
  'Geothermal Energy Systems',
  'Hydropower & Micro-Hydro Systems',
  'Inverters, Controllers & Power Management',
  'Solar Panels & Photovoltaic Systems',
  'Solar Pumps & Agricultural Energy Solutions',
  'Solar Water Heaters & Heating Systems',
  'Solar Street Lights & Outdoor Lighting',
  'Solar System Accessories & Components',
  'Tidal & Wave Energy Systems',
  'Wind Energy Systems & Turbines',
  // Health products
  'Medicines & Pharmaceutical Products',
  'Medical Equipment & Devices',
  'Surgical Instruments & Supplies',
  'Mobility & Assistive Healthcare Products',
  'Pharmacies & Medical Stores',
]);

/**
 * Classify an amount into the kind of wording it should use.
 */
export const moneyKind = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): MoneyKind => {
  const d = (details || {}) as Record<string, unknown>;
  const dids = [category, ...(categories || [])]
    .map(categorySlug)
    .filter((id): id is string => !!id);
  const has = (id: string) => dids.includes(id);

  const subRaw = subcategory ?? d.subcategory;
  const sub = norm(subRaw);
  const subText = String(subRaw ?? '');

  if (has('jobs')) {
    const jobType = norm(d.jobType ?? d.job_type ?? d.employmentType);
    if (jobType === 'freelance' || jobType === 'freelancer' || jobType === 'freelancing') {
      return 'user';
    }
    return 'salary';
  }

  if (has('service') || has('cleaning-services')) return 'salary';

  if ((has('food-beverage') || has('food')) && isFoodMakerSubcategory(subText)) {
    return 'salary';
  }

  if (has('real-estate')) {
    const deal = norm(d.listingType ?? d.listingFor ?? d.dealType);
    return deal.startsWith('buy') ? 'buyer' : 'user';
  }

  if (sub && SALARY_SUBCATEGORIES.has(sub)) return 'salary';
  if (sub && BUYER_SUBCATEGORIES.has(sub)) return 'buyer';
  if (sub && USER_SUBCATEGORIES.has(sub)) return 'user';

  if (dids.some((id) => USER_DEFAULT_CATEGORIES.has(norm(id)))) return 'user';
  return 'buyer';
};

/** Full label used beside the amount everywhere in the app. */
export const moneyLabel = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): string => {
  const kind = moneyKind(category, categories, subcategory, details);
  if (kind === 'salary') {
    const direction = norm((details as Record<string, unknown> | null | undefined)?.jobDirection ?? (details as Record<string, unknown> | null | undefined)?.jobListingFor);
    if (direction === 'seeking' || direction === 'to apply') return 'Salary Expected';
    return 'Salary Offered';
  }
  return kind === 'user' ? "User's Budget" : "Buyer's Budget";
};

// Categories whose Condition tab uses a wear grade instead of New / Used.
const GRADED_CONDITION_CATEGORIES = normSet(['antiques', 'vintage', 'thrift']);
// Categories that never ask New / Used: jobs, services, property, rentals,
// travel, live things and food (dishes and makers).
const NEVER_NEW_USED_CATEGORIES = normSet([
  'jobs',
  'service',
  'cleaning-services',
  'real-estate',
  'pets',
  'blood',
  'food-beverage',
  'accommodations',
  'travel-tourism',
  'education-training',
  'tutoring-lessons',
  'childcare-family',
  'transportation-logistics',
  'events-entertainment',
  'entertainment-media',
  'marketing-advertising',
  'legal-financial',
  'insurance-services',
  'digital-it-services',
  'consultation',
  'artists',
  'photography',
  'musical-services',
  'government-public',
  'non-profit-charity',
  'human-resources',
  'waste-management',
  'business',
  'personal',
  'other',
]);

/**
 * True when the Condition tab should show the New / Used selection.
 * Physical products (Buyer's Budget) get it; jobs, services, property,
 * rentals, travel, food and live things do not. Thrift, Antiques and Vintage
 * use their own grade tab instead of New / Used.
 */
export const needsNewUsedCondition = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): boolean => {
  const dids = [category, ...(categories || [])]
    .map(categorySlug)
    .filter((id): id is string => !!id);
  if (!dids.length) return false;
  if (dids.some((id) => GRADED_CONDITION_CATEGORIES.has(norm(id)))) return false;
  if (dids.some((id) => NEVER_NEW_USED_CATEGORIES.has(norm(id)))) return false;
  return moneyKind(category, categories, subcategory, details) === 'buyer';
};

export type ResponderRole = 'seller' | 'provider' | 'applicant';

/**
 * Who responds to an enquiry, by category:
 *   goods (Buyer's Budget) → seller
 *   services, work, rentals, travel, property rent → provider
 *   jobs → applicant
 */
export const responderNoun = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): ResponderRole => {
  const d = (details || {}) as Record<string, unknown>;
  const dids = [category, ...(categories || [])]
    .map(categorySlug)
    .filter((id): id is string => !!id);
  if (dids.includes('jobs')) return 'applicant';
  const sub = norm(subcategory ?? d.subcategory);
  if (
    (dids.includes('human-resources') || dids.includes('government-public')) &&
    /\b(jobs?|recruit\w*|hiring|careers?|placement\w*|vacanc\w*|employment)\b/.test(sub)
  ) {
    return 'applicant';
  }
  // Service-style subcategory names inside product categories (for example
  // Agriculture → Agricultural Consultancy & Services) are answered by providers.
  if (sub && /\b(consult\w*|services?|repair|rental|leasing|installation|maintenance|training|coaching|tutoring|photography|videography)\b/.test(sub)) {
    return 'provider';
  }
  return moneyKind(category, categories, subcategory, details) === 'buyer' ? 'seller' : 'provider';
};

export type ListingAudience = 'buyer' | 'provider' | 'applicant';

/**
 * Who can act on a listing, by category:
 *   goods → buyer, services / work / rentals → provider, jobs → applicant.
 */
export const listingAudienceNoun = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): ListingAudience => {
  const d = (details || {}) as Record<string, unknown>;
  const dids = [category, ...(categories || [])]
    .map(categorySlug)
    .filter((id): id is string => !!id);
  // A property for Sale is answered by buyers; Rent / Lease by providers.
  const deal = norm(d.listingType ?? d.listingFor ?? d.dealType);
  if (dids.includes('real-estate') && /^(sale|sell|buy|buying|sold|purchase)\b/.test(deal)) return 'buyer';
  const role = responderNoun(category, categories, subcategory, details);
  return role === 'seller' ? 'buyer' : role;
};

export type UploadKind = 'resume' | 'product' | 'images';

/**
 * Wording for the upload field in the response form.
 *   Jobs → resume, goods (Buyer's Budget) → product images,
 *   services / work / food makers → images.
 */
export const uploadKind = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): UploadKind => {
  const dids = [category, ...(categories || [])]
    .map(categorySlug)
    .filter((id): id is string => !!id);
  if (dids.includes('jobs')) return 'resume';
  return moneyKind(category, categories, subcategory, details) === 'buyer' ? 'product' : 'images';
};

/**
 * True when the amount field should read "Salary" instead of "Budget"/"Price".
 * Works with the stored slug ("food-beverage", "jobs") or display names.
 */
export const usesSalaryWording = (
  category?: string | null,
  categories?: Array<string | null | undefined> | null,
  subcategory?: unknown,
  details?: Record<string, unknown> | null
): boolean => moneyKind(category, categories, subcategory, details) === 'salary';
