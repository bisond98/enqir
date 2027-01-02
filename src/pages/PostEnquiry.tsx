import { Fragment, useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getCountryFlag } from "@/lib/countryFlag";
import { moneyKind, moneyLabel, responderNoun } from "@/lib/salaryWording";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { TravelDateField } from "@/components/TravelDateField";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import worldMapSvg from "@/assets/World_map_-_low_resolution.svg";
import { MapLocationPickerLazy as MapLocationPicker, preloadMapLocationPicker } from "@/components/MapLocationPickerLazy";
import { RotatingHint } from "@/components/RotatingHint";
import type { MapLocationAddress } from "@/types/mapLocation";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarIcon, Shield, CheckCircle, ArrowLeft, Crown, Send, Upload, ChevronDown, X, Bot, Loader2, Pen, Rocket, Check, Briefcase, User, Wrench, Tractor, Landmark, Palette, Car, Baby, BookOpen, Flower2, Bike, Users, Smartphone, Trophy, HardHat, GraduationCap, Monitor, Headphones, Film, PartyPopper, Shirt, UtensilsCrossed, Gamepad2, Building2, HeartPulse, Droplet, Sofa, ShieldCheck, Gem, Scale, Megaphone, Stamp, HandHeart, PawPrint, Factory, Home, Truck, Zap, Lock, MapPin, Mic, Camera, Dumbbell, TreePine, FileText, Sparkles, MoreHorizontal, Music, ChevronRight, ChevronLeft, IndianRupee, Search, Type, AlignLeft, LayoutGrid, Package, Tag, CheckCircle2, LogIn, UserPlus, UserSearch, Phone, Fuel, Footprints, Globe, Watch, Laptop, Plane } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { useUsage } from "@/contexts/UsageContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { matchesForEnquiry, notifyMatch, type MatchItem } from "@/modules/sell/services/matchEngine";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { friendlyError } from "@/utils/friendlyError";
import { isDefaultPinAddress, isValidSavedMapLocation } from "@/lib/reverseGeocode";
import { useAuth } from "@/contexts/AuthContext";
import { splitE164Phone, formatNationalForInput } from "@/lib/phonePrefill";
import { displayNameForUser } from "@/lib/userDisplayName";
import { db } from "@/firebase";
import { collection, serverTimestamp, query, limit, getDocs, updateDoc, doc, onSnapshot, getDoc, setDoc } from "firebase/firestore";
import { firestoreWrite } from "@/lib/firestoreSafe";
import { uploadToCloudinaryPrivate, uploadToCloudinaryUnsigned } from "@/integrations/cloudinary";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import { realtimeAI } from "@/services/ai/realtimeAI";
import VerificationStatus from "@/components/VerificationStatus";
import TimeLimitSelector from "@/components/TimeLimitSelector";
import { PAYMENT_PLANS, PaymentPlan, getPostingFee } from "@/config/paymentPlans";
import { PET_TYPES, PET_TRAINING_OPTIONS, petBreedsFor, OFFICE_SUPPLIES_SUBCATEGORIES } from "@/constants/petsCatalog";
import { APP_CATEGORIES, filterCategoriesBySearch, BLOOD_GROUPS, ACCOMMODATION_SUBTYPES, GENDER_RELEVANT_ACCOMMODATION_TYPES, ACCOMMODATION_GENDER_OPTIONS, REPAIR_SERVICE_TYPES, CLEANING_SERVICE_TYPES, ELECTRONICS_SUBCATEGORIES, AGRICULTURE_SUBCATEGORIES, ANTIQUES_SUBCATEGORIES, APPLIANCE_SUBCATEGORIES, ART_SUBCATEGORIES, ARTIST_SUBCATEGORIES, BABY_KIDS_SUBCATEGORIES, BAGS_LUGGAGE_SUBCATEGORIES, BEAUTY_SUBCATEGORIES, BICYCLES_SUBCATEGORIES, CAR_ACCESSORIES_SUBCATEGORIES, BOOKS_SUBCATEGORIES, CHILDCARE_SUBCATEGORIES, COLLECTIBLES_SUBCATEGORIES, CONSTRUCTION_SUBCATEGORIES, CONSULTATION_SUBCATEGORIES, EDUCATION_SUBCATEGORIES, STUDY_ABROAD_COUNTRIES, ENTERTAINMENT_SUBCATEGORIES, EVENTS_SUBCATEGORIES, FASHION_SUBCATEGORIES, FITNESS_SUBCATEGORIES, FOOD_SUBCATEGORIES, FURNITURE_SUBCATEGORIES, GAMING_SUBCATEGORIES, GARDEN_SUBCATEGORIES, GOVERNMENT_SUBCATEGORIES, HEALTH_SUBCATEGORIES, HOME_SUBCATEGORIES, HUMAN_RESOURCES_SUBCATEGORIES, INDUSTRIAL_SUBCATEGORIES, INSURANCE_SUBCATEGORIES, JEWELLERY_SUBCATEGORIES, KITCHEN_DINING_SUBCATEGORIES, LEGAL_SUBCATEGORIES, MARKETING_SUBCATEGORIES, MEDICAL_EQUIPMENT_SUBCATEGORIES, MEMORABILIA_SUBCATEGORIES, DIECAST_MODEL_TYPES, DIECAST_MODELS_SUBCATEGORY, MOTORCYCLE_ACCESSORIES_SUBCATEGORIES, MUSICAL_ACCESSORIES_SUBCATEGORIES, MUSICAL_INSTRUMENTS_SUBCATEGORIES, MUSICAL_SERVICES_SUBCATEGORIES, NON_PROFIT_SUBCATEGORIES, PHOTOGRAPHY_SUBCATEGORIES, REAL_ESTATE_SERVICES_SUBCATEGORIES, RENEWABLE_ENERGY_SUBCATEGORIES, SECURITY_SUBCATEGORIES, SOUVENIRS_SUBCATEGORIES, SPORTS_SUBCATEGORIES, TECHNOLOGY_SUBCATEGORIES, TOOLS_EQUIPMENT_SUBCATEGORIES, TRANSPORTATION_SUBCATEGORIES, TRAVEL_SUBCATEGORIES, TUTORING_SUBCATEGORIES, VINTAGE_SUBCATEGORIES, WASTE_MANAGEMENT_SUBCATEGORIES, WEDDING_SUBCATEGORIES, DIGITAL_IT_SUBCATEGORIES } from "@/constants/categories";
import { THRIFT_GENDERS, THRIFT_TYPES, thriftItemsFor, thriftSizesFor } from "@/constants/thriftClothing";
import { categoriesRequireImage } from "@/lib/imageRequiredCategories";
import { MOBILE_OTHER, getMobileModels } from "@/constants/mobileCatalog";
import { getBicycleBrands, getBicycleModels, BICYCLE_FRAME_TYPES, BICYCLE_PART_TYPES, BICYCLE_ACCESSORY_TYPES, BICYCLE_STORAGE_TYPES, BICYCLE_REPAIR_TYPES } from "@/constants/bicycleCatalog";
import { CAR_BRANDS, BIKE_BRANDS, MOBILE_BRANDS, SNEAKER_BRANDS, VEHICLE_BRANDS, VEHICLE_TYPES, getVehicleBrandsForType, CAR_COLORS, CAR_COLOR_HEX } from "@/modules/sell/categoryBrands";
import { getCarModels, getCarVariants } from "@/constants/carCatalog";
import { getBikeModels } from "@/constants/bikeCatalog";
import { VEHICLE_MODEL_OTHER, getVehicleModels } from "@/constants/vehicleCatalog";
import { AUDIO_BRAND_OPTIONS, AUDIO_OTHER, getAudioModels } from "@/constants/audioCatalog";
import { CATEGORY_TILE_IMAGES, CATEGORY_TILE_SCRIM } from "@/constants/categoryTileImages";

// Description limits — every category shares one description field.
// Cap is 8000 words; MAX_DESC_CHARS is only a hard safety ceiling so a paste of
// unbroken text can't grow without bound (60k chars ≈ 60 KB, well inside
// Firestore's 1 MiB document limit).
const MAX_DESC_WORDS = 8000;
const MAX_DESC_CHARS = 60000;
const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
const withinDescLimit = (text: string) => text.length <= MAX_DESC_CHARS && countWords(text) <= MAX_DESC_WORDS;
import { getSneakerBrandLogoUrl } from "@/lib/sneakerBrandLogos";
import { getCarBrandLogoUrl, getBikeBrandLogoUrl } from "@/lib/carBrandLogos";
import { YearPicker } from "@/components/YearPicker";
import { SNEAKER_SIZES_ADULTS, SNEAKER_SIZES_KIDS } from "@/modules/sell/categoryDetails";
import { SNEAKER_AUDIENCES, getSneakerBrands, getSneakerModels } from "@/constants/sneakerCatalog";
import {
  LAPTOP_BRAND_OPTIONS,
  LAPTOP_OTHER,
  getLaptopModels,
  getLaptopProcessors,
  getLaptopStorageOptions,
} from "@/constants/laptopCatalog";
import { CAMERA_BRAND_OPTIONS, CAMERA_OTHER, getCameraModels } from '@/constants/cameraCatalog';
import { WATCH_BRAND_OPTIONS, WATCH_OTHER, getWatchModels } from '@/constants/watchCatalog';
import { processPayment, savePaymentRecord, updateUserPaymentPlan } from "@/services/paymentService";
import { createEnquiryWithPrivateContact } from "@/services/enquiryCreation";
import { verifyIdNumberMatch } from '@/services/ai/idVerification';
import { improveDescription, isVehicleCategory } from '@/services/ai/descriptionAssistant';
import { canAutoScroll, canAutoFocus, resetAutoScrollGuard, revealNewElement, revealNewPageTop, revealNewStep, revealStepTop } from '@/utils/autoScrollGuard';
import { prefetchCategoryTiles } from '@/utils/prefetchCategoryTiles';
import { sortAlpha } from '@/lib/sortAlpha';
import { useToast } from "@/components/ui/use-toast";
import { LoadingAnimation } from "@/components/LoadingAnimation";
// 2D doodles (buyer cartoon, price tag, coin, stars) — shared components in
// @/components/doodles, used as light background decorations on wizard steps.
import { EnquiryHeaderDoodles, MagnifierDoodle, DealFlowSketch } from "@/components/doodles";
// PRO PLAN - KEPT FOR FUTURE UPDATES
// import { getUserPaymentPlan, hasProEnquiriesRemaining, decrementProEnquiriesRemaining, getProEnquiriesRemaining } from "@/services/paymentService";

const STEPS = [
  { key: 'title', label: 'What are you looking for?' },
  { key: 'category', label: 'What Are You Looking For?', description: 'Pick what fits best' },
  { key: 'description', label: 'Description', description: 'Tell sellers more' },
  { key: 'location', label: 'Location', description: 'Where do you need it?' },
  { key: 'budget', label: 'Budget', description: 'Set your numbers' },
  { key: 'deadline', label: 'Deadline & Notes', description: 'When do you need it?' },
  { key: 'extras', label: 'Photos & Verify', description: 'Finish strong' },
] as const;

// Rotating "What are you looking for?" placeholder hints — question lines that fit
// the title tab, rolled down by the same kw-roll-down/kw-roll-out animations as the
// marketplace search bar
const NEED_HINTS: string[] = [
  'What do you need?…',
  'What would you like to buy?',
  'What would you like to have?',
  'What would you like to experience?',
  'What are you looking for?',
  'What do you want to find today?',
];

// Rotating placeholder hints for the category search field.
const CATEGORY_SEARCH_HINTS: string[] = [
  'Search for your best-matching category',
  'Search for what you are looking for.',
  'Search matching keywords',
  "Can't find it? Try another keyword.",
];

// Example needs that tick along under the title field — visual only, plain
// pills with no click handlers.
const EXAMPLE_CHIPS = [
  { Icon: Briefcase, label: 'Remote Job' },
  { Icon: Building2, label: 'Apartment' },
  { Icon: Smartphone, label: 'Smartphone' },
  { Icon: Laptop, label: 'Laptop' },
  { Icon: Bike, label: 'Bike' },
  { Icon: Car, label: 'Car' },
  { Icon: Camera, label: 'Camera' },
  { Icon: Sofa, label: 'Sofa' },
  { Icon: Headphones, label: 'Headphones' },
  { Icon: Music, label: 'Guitar' },
  { Icon: Watch, label: 'Watch' },
  { Icon: Home, label: 'House Rent' },
  { Icon: Wrench, label: 'Repair' },
  { Icon: PawPrint, label: 'Pet' },
];

// Dart landing in a bullseye — the icon set has no dart glyph, so this one is
// drawn by hand in the same 24px stroke / round-cap style.
const DartTargetIcon = ({ className = '' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {/* target: red outer ring, white inner ring, red centre */}
    <circle cx="7.8" cy="16.2" r="5.7" stroke="#000000" />
    <circle cx="7.8" cy="16.2" r="2.5" fill="#000000" stroke="#000000" />
    <circle cx="7.8" cy="16.2" r="0.85" fill="#000000" stroke="none" />
    {/* dart shaft running into the bullseye */}
    <path d="M22.6 1.4 9.9 14.1" />
    {/* dart flight: two pairs of feathers at the tail */}
    <path d="M22.6 1.4 18.1 2.3" />
    <path d="M22.6 1.4 21.7 5.9" />
    <path d="M20.5 3.5 17.4 4.3" />
    <path d="M20.5 3.5 19.9 6.5" />
    {/* dart point dug into the centre */}
    <path d="M7.8 16.2 10.8 15 9 13.2Z" fill="currentColor" stroke="none" />
  </svg>
);

// Job-related categories show "Salary Expected" instead of "Budget"
const isJobEnquiry = (cats: string[], legacy?: string) =>
  [...cats, legacy ?? ''].some((c) => c && (c === 'jobs' || c === 'job' || c.toLowerCase().includes('job')));

// Category-specific worked examples shown in the description help box.
// Falls back to a generic example built from the category label.
const DESCRIPTION_EXAMPLES: Record<string, string> = {
  'audio-headphones': 'Sony WH-1000XM4 headphones, 1 year old, good condition, with case and cable.',
  'mobiles': 'iPhone 13, 128GB, good battery health, with box and charger.',
  'laptops': 'Dell Inspiron, i5, 8GB RAM, 512GB SSD, good condition.',
  'car': 'Honda City 2019, 45,000 km, good condition, with RC and insurance.',
  'bike': 'Royal Enfield Classic 350, 2021, 12,000 km, good condition, with documents.',
  'bicycles': 'Hero Sprint mountain bike, 2 years old, good condition.',
  'electronics': 'Samsung 43-inch smart TV, 2 years old, good working condition, with remote and box.',
  'furniture': 'Wooden 3-seater sofa, 1 year old, good condition, with cushions.',
  'home': 'Modular kitchen set, good condition, with fittings.',
  'fashion': 'Zara jacket, size M, like new, with tags.',
  'watches': 'Titan analogue watch, 1 year old, good condition, with box.',
  'bags-luggage': 'American Tourister suitcase, 24 inch, good condition.',
  'camera': 'Canon EOS 1500D with 18-55mm lens, good condition, with bag.',
  'gaming': 'PlayStation 5, 1 year old, good condition, with 2 controllers.',
  'musical-instruments': 'Yamaha acoustic guitar, good condition, with case.',
  'sports-outdoor': 'Yonex badminton racket, good condition, with cover.',
  'pet': 'Labrador puppy, 2 months, vaccinated, with papers.',
  'pets': 'Labrador puppy, 2 months, vaccinated, with papers.',
  'baby-kids': 'Baby stroller, 6 months old, good condition.',
  'books-publications': 'NCERT Class 12 Physics textbook, good condition.',
  'jewelry-accessories': 'Gold-plated necklace, good condition, with box.',
  'tools-equipment': 'Bosch drill machine, good condition, with bits.',
  'appliances': 'Samsung 1.5 ton AC, 2 years old, good condition, with remote.',
  'real-estate': '2BHK flat near metro, 900 sqft, semi-furnished, ready to move.',
  'accommodations': 'Private room in PG, AC, food included, near college.',
  'travel-tourism': 'Need a taxi from Kochi to Bangalore on 25 Dec for 2 people.',
  'transportation-logistics': 'Goods transport from Kochi to Chennai, 500 kg, by 20 Dec.',
  'jobs': 'Frontend developer, 2-3 years experience, React and TypeScript.',
  'human-resources': 'Frontend developer, 2-3 years experience, React and TypeScript.',
  'service': 'Experienced plumber, 5 years experience, available weekends, with own tools.',
  'cleaning-services': 'Deep cleaning for 2BHK flat, includes kitchen and bathrooms.',
  'education-training': 'Maths tuition for Class 10, 3 days a week.',
  'health-beauty': 'Dermatology consultation, acne treatment, 3 sessions.',
  'fitness-gym-equipment': 'Treadmill, 1 year old, good condition.',
  'photography': 'Wedding photography package, 8 hours, edited photos.',
  'events-entertainment': 'DJ for birthday party, 4 hours, with sound system.',
  'wedding-events': 'Wedding decorator, full hall, flowers and lights.',
  'food-beverage': 'Catering for 100 people, veg and non-veg, by 15 Dec.',
  'thrift': 'Levi\'s jeans, size 32, good condition.',
  'antiques': 'Antique wooden clock, 50 years old, working.',
  'art': 'Oil painting, 2x3 ft, framed.',
  'collectibles': 'Die-cast Ferrari model, 1:18 scale, mint condition.',
  'souvenir': 'Kerala souvenir magnet set, new.',
  'vintage': 'Vintage radio, 1970s, working condition.',
  'memorabilia': 'Signed cricket bat, good condition.',
};
const getDescriptionExample = (cats: string[], subcategory?: string): string => {
  const key = (cats || []).find((c) => c && DESCRIPTION_EXAMPLES[c]);
  if (key) return DESCRIPTION_EXAMPLES[key];
  const isTutoring = (cats || []).some((c) => c && (c === 'tutoring-lessons' || c.toLowerCase().includes('tutoring')));
  if (isTutoring) {
    if (subcategory) return `${subcategory} flexible timings, with study materials.`;
    return 'Tutoring & Lessons flexible timings, with study materials.';
  }
  const first = (cats || []).find(Boolean) || '';
  const label = APP_CATEGORIES.find((c) => c.value === first)?.label || first || 'item';
  return `${label} item, good condition, with accessories.`;
};

const ENQUIRY_STORAGE_KEY = 'post_enquiry_draft';


// ✨ AI description assistant — golden sparkle icon (no background) inside the
// textarea's bottom-right corner. Same style as the respond form's AI button.

// Every answer on the enquiry preview wears the same pill as the location and
// description chips: white capsule, red round glyph, soft depth.
const PreviewChip = ({ icon: Icon, children, label, multiline, strokeWidth = 2.2 }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; label?: string; children: React.ReactNode; multiline?: boolean; strokeWidth?: number }) => (
  <span className="inline-flex min-h-[56px] max-w-full items-center gap-2 rounded-[16px] border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1.5 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
    <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-[#DC2626] text-white">
      <Icon className="h-3.5 w-3.5 text-white" strokeWidth={strokeWidth} />
    </span>
    <span className="min-w-0 flex-1">
      {label && <span className="block text-[9.5px] font-semibold leading-[1.2] text-[#0B1730]">{label}</span>}
      <span className={`block break-words text-[11.5px] font-medium leading-[1.25] text-[#080D19] ${multiline ? 'whitespace-pre-wrap leading-relaxed' : ''}`}>{children}</span>
    </span>
  </span>
);

const AiDescriptionBar = ({ onRun, generating }: { onRun: () => void; generating: boolean }) => (
  <button
    type="button"
    onClick={onRun}
    disabled={generating}
    aria-label="AI description assistant"
    className="absolute right-3 bottom-3 z-10 flex items-center justify-center transition-opacity hover:opacity-80 disabled:opacity-60 touch-manipulation bg-transparent"
    style={{ width: 22, height: 22, minWidth: 22, minHeight: 22, padding: 0 }}
  >
    {generating ? (
      <Loader2 className="h-3 w-3 text-black animate-spin" />
    ) : (
      <Sparkles
        className="h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
        style={{
          color: '#F5B301',
          fill: '#F5B301',
          filter: 'drop-shadow(0 0 4px rgba(245,179,1,0.55))',
        }}
      />
    )}
  </button>
);


// Manual gearbox: H-pattern shifter gate (no ring, so it matches the fuel glyph)
const GearShifterIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 5.5v13M12 5.5v13M18 5.5v8.5M6 14h12" />
    <circle cx="6" cy="4.6" r="1.7" fill="currentColor" stroke="none" />
    <circle cx="12" cy="4.6" r="1.7" fill="currentColor" stroke="none" />
    <circle cx="18" cy="4.6" r="1.7" fill="currentColor" stroke="none" />
    <circle cx="6" cy="19.4" r="1.7" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19.4" r="1.7" fill="currentColor" stroke="none" />
  </svg>
);

// Three illustrations for the "how it works" strip on the first tab:
// a person with a plus badge, a laptop with an enquiry note, a tick badge.
const ProcessGlyph = ({ kind, className = "" }: { kind: 'post' | 'verify' | 'connect'; className?: string }) => {
  if (kind === 'post') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="29" cy="24.5" r="9.5" fill="#111827" />
        <path d="M12 50.5c0-9.2 7.6-15 17-15s17 5.8 17 15z" fill="#111827" />
        <circle cx="47.5" cy="45.5" r="9" fill="#2f7cf6" stroke="#fff" strokeWidth="2.2" />
        <path d="M47.5 41.5v8M43.5 45.5h8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'verify') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        {/* screen */}
        <rect x="11" y="19" width="42" height="28" rx="3" fill="#fff" stroke="#0f172a" strokeWidth="1" />
        {/* browser chrome */}
        <path d="M11.5 25.5h41" stroke="#0f172a" strokeWidth="0.8" />
        <circle cx="15.8" cy="22.4" r=".7" fill="#0f172a" />
        <circle cx="18.8" cy="22.4" r=".7" fill="#0f172a" />
        <circle cx="21.8" cy="22.4" r=".7" fill="#0f172a" />
        {/* wordmark on the screen */}
        <text
          x="32"
          y="39.5"
          textAnchor="middle"
          fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
          fontSize="8.5"
          fontWeight="700"
          fill="#0f172a"
          letterSpacing="-0.2"
        >
          enqir.in
        </text>
        {/* base */}
        <path d="M6 49.5h52l-3.5 4.2H9.5z" fill="#0f172a" opacity="0.9" />
        {/* enquiry note badge */}
        <rect x="37.5" y="10.5" width="16" height="14" rx="3.5" fill="#2f7cf6" />
        <path d="M41.5 15.5h8M41.5 19h5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M20 33.5l7.5 7.5L44 24" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// Mobile scroll pill — subscribes to scroll on its own so the huge wizard
// does not re-render on every scroll event. rAF-coalesced, visual only.
function MobileScrollPill() {
  const fillRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (fillRef.current) fillRef.current.style.transform = `translateY(${ratio * 64}px)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div
      aria-hidden="true"
      className="sm:hidden pointer-events-none fixed right-1 top-1/2 -translate-y-1/2 z-40 h-24 w-1 rounded-full bg-black/10 overflow-hidden"
    >
      <div
        ref={fillRef}
        className="w-full h-8 rounded-full bg-black/45 transition-transform duration-150 ease-out"
        style={{ transform: 'translateY(0px)' }}
      />
    </div>
  );
}

export default function PostEnquiry() {
  // Version: 3.0 - Multi-step wizard (matching sell listing flow)
  const { user, isProfileVerified, profileVerificationStatus, loading: authLoading, savedPhone, savedFullName, savedUsername, sendPhoneOTP, verifyPhoneOTP } = useAuth();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  // Phone-auth (OTP) users have NO email and often no displayName. Passing
  // undefined into addDoc makes Firestore throw "Unsupported field value:
  // undefined" BEFORE the write — which failed every paid enquiry posted
  // from a phone account (payment taken, enquiry never saved).
  const safeUserEmail = user?.email ?? null;
  // Username → saved full name → clean auth displayName → #userXXXX (never an
  // email prefix). Must always be a non-empty string: undefined would make
  // Firestore reject the write before it happens.
  const safeUserName = displayNameForUser(user, savedFullName, savedUsername);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('PostEnquiry v2.1 loaded - Categories: Business, Personal, Service at top');
    }
  }, []);


  
  // Debug profile verification status
  // Helper function to determine if user is verified
  // Both manual and AI verification should work the same way
  const isUserVerified = isProfileVerified || 
                        profileVerificationStatus === 'approved' || 
                        profileVerificationStatus === 'verified' ||
                        profileVerificationStatus === 'completed';
  
  useEffect(() => {
    console.log('🔍 PostEnquiry Debug:', {
      isProfileVerified,
      profileVerificationStatus,
      isUserVerified,
      authLoading,
      userId: user?.uid,
      shouldShowID: !isUserVerified
    });
    
    // PRO PLAN STATUS CHECK - KEPT FOR FUTURE UPDATES
    // Check if user has Pro plan with remaining enquiries
    /* const checkProStatus = async () => {
      if (user?.uid) {
        const hasRemaining = await hasProEnquiriesRemaining(user.uid);
        const remainingCount = await getProEnquiriesRemaining(user.uid);
        
        console.log('✅ Pro Status Check:', { hasRemaining, remainingCount });
        
        setHasProRemaining(hasRemaining);
        setProRemainingCount(remainingCount);
        
        // If user has Pro enquiries remaining, auto-select Premium plan (not Pro)
        // because Pro enquiries automatically get premium features
        if (hasRemaining) {
          const premiumPlan = PAYMENT_PLANS.find(plan => plan.id === 'premium');
          if (premiumPlan) {
            setSelectedPlan(premiumPlan);
          }
        }
      }
    };
    
    checkProStatus();
    
    // Also check Pro status when page gains focus (user returns from upgrade)
    const handleFocus = () => {
      console.log('📍 Page focused, rechecking Pro status...');
      checkProStatus();
    };
    
    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    }; */
  }, [isProfileVerified, profileVerificationStatus, isUserVerified, authLoading, user?.uid]);
  const { canPostEnquiry, incrementEnquiries, getRemainingEnquiries } = useUsage();
  const { createNotification } = useNotifications();
  const navigate = useNavigate();
const BUDGET_STEP = 4;
const DEADLINE_STEP = 5;
  const totalSteps = STEPS.length;
  const [step, setStep] = useState(() => {
    // If returning from profile verification, jump to last step
    const draft = localStorage.getItem(ENQUIRY_STORAGE_KEY);
    if (draft) return STEPS.length - 1;
    return 0;
  });
  const [animDir, setAnimDir] = useState<'up' | 'down'>('up');
  const [catPage, setCatPage] = useState(0);
  const [catSearch, setCatSearch] = useState('');
  // The category the user last moved forward with. Answers on the other tabs
  // are only dropped when Next is pressed with a *different* category, so a
  // trip back to the category tab without changing it loses nothing.
  const committedCategoryRef = useRef('');
  const CATS_PER_PAGE = 10;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // Blood: the group picked on the Description step (blood category only).
  const [bloodGroup, setBloodGroup] = useState("");
  const [category, setCategory] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  // Blood asks carry no budget: the tab is hidden and its step skipped.
  const isBloodEnquiry = category === 'blood' || selectedCategories.includes('blood');
  const [categoriesPopoverOpen, setCategoriesPopoverOpen] = useState(false);
  const [categoriesSheetOpen, setCategoriesSheetOpen] = useState(false);
  const [budget, setBudget] = useState("");
  // When true, the buyer selected "Open to discussion" instead of a specific budget
  const [budgetOpenToDiscussion, setBudgetOpenToDiscussion] = useState(false);
  const [location, setLocation] = useState("");
  // Precise map location (lat/lng + structured address) picked from the map picker
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [mapLocation, setMapLocation] = useState<MapLocationAddress | null>(null);
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [fromMapLocation, setFromMapLocation] = useState<MapLocationAddress | null>(null);
  const [toMapLocation, setToMapLocation] = useState<MapLocationAddress | null>(null);
  const [deadline, setDeadline] = useState<Date | null>(null);
  // Travel enquiries: departure and arrival dates (shown once a subcategory is picked).
  const [travelDeparture, setTravelDeparture] = useState<Date | null>(null);
  const [travelArrival, setTravelArrival] = useState<Date | null>(null);
  const [travelPreference, setTravelPreference] = useState('');
  const [travelPreferenceOther, setTravelPreferenceOther] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<PaymentPlan | null>(() => PAYMENT_PLANS.find(p => p.id === 'premium') || null);
  const [notes, setNotes] = useState("");
  // Vehicle details (brand/year/variant + transmission/fuel for cars) — filled when a vehicle category is selected
  // `type` is the body type (truck, lorry, pickup …) for the Vehicles category, so
  // `variant` is free to hold the real model — the same split as the sell form.
  const [vehicleDetails, setVehicleDetails] = useState<{ listingType: string; type: string; brand: string; model: string; year: string; variant: string; transmission: string; fuelType: string; color: string }>({ listingType: 'For Sale', type: '', brand: '', model: '', year: '', variant: '', transmission: '', fuelType: '', color: '' });
  // Mobile details (brand/RAM/memory) — filled when the mobiles category is selected
  const [mobileDetails, setMobileDetails] = useState<{ brand: string; model: string; ram: string; memory: string }>({ brand: '', model: '', ram: '', memory: '' });
  // Bicycles: type -> brand -> model plus the year and parts pickers, all on the
  // Description step (the Sell form keeps these on Title).
  const [bicycleDetails, setBicycleDetails] = useState<{
    subcategory: string; brand: string; model: string; year: string;
    frames: string; parts: string; accessories: string; storage: string; repair: string;
  }>({ subcategory: '', brand: '', model: '', year: '', frames: '', parts: '', accessories: '', storage: '', repair: '' });
  // Laptop details (brand -> model -> processor -> storage) — filled when the laptops category is selected
  const [laptopDetails, setLaptopDetails] = useState<{ brand: string; model: string; processor: string; storage: string }>({ brand: '', model: '', processor: '', storage: '' });
  // Camera details (brand -> model) — filled when the Camera category is selected
  const [cameraDetails, setCameraDetails] = useState<{ brand: string; model: string }>({ brand: '', model: '' });
  const [cameraCustom, setCameraCustom] = useState<{ model: string }>({ model: '' });
  // Audio & Headphones details (brand -> model) — filled when that category is selected
  const [audioDetails, setAudioDetails] = useState<{ brand: string; model: string }>({ brand: '', model: '' });
  const [audioCustom, setAudioCustom] = useState<{ brand: string; model: string }>({ brand: '', model: '' });
  // Free text for a model / processor / storage that is not in the catalogue
  const [laptopCustom, setLaptopCustom] = useState<{ model: string; processor: string; storage: string }>({ model: '', processor: '', storage: '' });
  // Watches details (brand -> model) — filled when the watches category is selected
  const [watchDetails, setWatchDetails] = useState<{ brand: string; model: string }>({ brand: '', model: '' });
  const [watchCustom, setWatchCustom] = useState<{ brand: string; model: string }>({ brand: '', model: '' });
  // Sneaker details — gender leads, then only that gender's brands/models show.
  const [sneakerBrand, setSneakerBrand] = useState('');
  const [sneakerModel, setSneakerModel] = useState('');
  // Audience is derived from the gender (Kids swaps the size scale).
  const [sneakerAudience, setSneakerAudience] = useState<'Adults' | 'Kids'>('Adults');
  const [sneakerSize, setSneakerSize] = useState('');
  // Job enquiry direction: employer hiring vs seeker looking for work (jobs category only)
  const [jobDirection, setJobDirection] = useState<'hiring' | 'seeking' | ''>('');
  // Job-specific extra fields
  const [jobSkills, setJobSkills] = useState('');
  const [jobDetails, setJobDetails] = useState<{ experience: string; jobType: string; workMode: string; education: string; stream: string }>({ experience: '', jobType: '', workMode: '', education: '', stream: '' });
  // Real-estate capsule details (land/buildings/house/other) — number + unit per capsule
  const [estateDetails, setEstateDetails] = useState<{ landArea: string; landUnit: string; builtUpArea: string; builtUpUnit: string; houseArea: string; houseUnit: string; houseBhk: string }>({ landArea: '', landUnit: 'Cents', builtUpArea: '', builtUpUnit: 'Sqft', houseArea: '', houseUnit: 'Sqft', houseBhk: '' });
  // Which real-estate capsule is selected (only one big capsule shows at a time)
  const [estateType, setEstateType] = useState<'land' | 'built' | 'house' | 'flat' | 'villa' | 'other' | ''>('');
  // Real-estate deal type: Buy / Rent / Lease
  const [estateDealType, setEstateDealType] = useState<'' | 'Buy' | 'Rent' | 'Lease'>('Buy');
  // Accommodations: subtype + gender preference (shared-living subtypes only)
  const [accommodationType, setAccommodationType] = useState('');
  // Thrift-only description dropdowns (Gender -> Type -> Item)
  const [thriftGender, setThriftGender] = useState('');
  const [thriftType, setThriftType] = useState('');
  const [thriftItem, setThriftItem] = useState('');
  const [thriftSize, setThriftSize] = useState('');
  // Thrift gates these dropdowns and their saved details
  const isThriftEnquiry = selectedCategories.includes('thrift') || (category || '').toLowerCase() === 'thrift';
  const [accommodationGender, setAccommodationGender] = useState<'' | 'any' | 'male' | 'female' | 'mixed'>('');
  // Whether the stay allows pets — Yes / No dropdown on the accommodation tab
  const [accommodationPetFriendly, setAccommodationPetFriendly] = useState<'' | 'yes' | 'no'>('');
  // Repair services: what kind of repair/fix is needed (service category)
  const [repairType, setRepairType] = useState('');
  // Subcategory for the main categories that have their own list (Electronics,
  // Agriculture). The list follows the chosen category and a switch clears it.
  const [subcategory, setSubcategory] = useState('');
  const [tutoringMode, setTutoringMode] = useState('');
  const [studyAbroadCountry, setStudyAbroadCountry] = useState('');
  const [carAccessoryBrand, setCarAccessoryBrand] = useState('');
  const [motorcycleAccessoryBrand, setMotorcycleAccessoryBrand] = useState('');
  // Die-cast / scale-model type — only for the Collectibles subcategory
  // "Die-Cast Models & Miniatures", shown under it on the description tab.
  const [diecastType, setDiecastType] = useState('');
  const isElectronics = selectedCategories.includes('electronics') || (category || '').toLowerCase() === 'electronics';
  // Laptops: the description step cascades brand -> model -> processor -> storage,
  // each list narrowed by the choice above it. Switching category clears the chain.
  const isLaptop =
    selectedCategories.some((c) => (c || '').toLowerCase().includes('laptop')) ||
    (category || '').toLowerCase().includes('laptop');
  const laptopModelValue = laptopDetails.model === LAPTOP_OTHER ? laptopCustom.model.trim() : laptopDetails.model;
  const laptopProcessorValue = laptopDetails.processor === LAPTOP_OTHER ? laptopCustom.processor.trim() : laptopDetails.processor;
  const laptopStorageValue = laptopDetails.storage === LAPTOP_OTHER ? laptopCustom.storage.trim() : laptopDetails.storage;
  // Each list ends with "Other", which opens a text box, so a model, chip or
  // size the catalogue does not know about can still be recorded.
  const laptopModelOptions = !laptopDetails.brand
    ? []
    : laptopDetails.brand === LAPTOP_OTHER
      ? [LAPTOP_OTHER]
      : [...getLaptopModels(laptopDetails.brand), LAPTOP_OTHER];
  const laptopProcessors = laptopDetails.brand
    ? [...getLaptopProcessors(laptopDetails.brand), LAPTOP_OTHER]
    : [];
  const laptopStorageOptions = laptopDetails.brand
    ? [...getLaptopStorageOptions(laptopDetails.brand, laptopModelValue), LAPTOP_OTHER]
    : [];
  // Watches: brand -> model only, the model list follows the chosen brand.
  const isWatch =
    selectedCategories.some((c) => (c || '').toLowerCase() === 'watches') ||
    (category || '').toLowerCase() === 'watches';
  const watchBrandValue = watchDetails.brand === WATCH_OTHER ? watchCustom.brand.trim() : watchDetails.brand;
  const watchModelValue = watchDetails.model === WATCH_OTHER ? watchCustom.model.trim() : watchDetails.model;
  // "Other" sits at the end of both lists so an unlisted brand or model can be
  // typed in; a custom brand has no catalogue models, so only "Other" is offered.
  const watchBrandOptions = [...WATCH_BRAND_OPTIONS, WATCH_OTHER];
  const watchModelOptions = !watchDetails.brand
    ? []
    : watchDetails.brand === WATCH_OTHER
      ? [WATCH_OTHER]
      : [...getWatchModels(watchDetails.brand), WATCH_OTHER];
  const isCamera =
    selectedCategories.some((c) => (c || '').toLowerCase() === 'camera') ||
    (category || '').toLowerCase() === 'camera';
  const cameraModelValue = cameraDetails.model === CAMERA_OTHER ? cameraCustom.model.trim() : cameraDetails.model;
  const cameraModelOptions = !cameraDetails.brand
    ? []
    : cameraDetails.brand === CAMERA_OTHER
      ? [CAMERA_OTHER]
      : [...getCameraModels(cameraDetails.brand), CAMERA_OTHER];
  // Audio & Headphones: brand -> model only, the model list follows the brand.
  const isAudio =
    selectedCategories.some((c) => (c || '').toLowerCase() === 'audio-headphones') ||
    (category || '').toLowerCase() === 'audio-headphones';
  const audioBrandValue = audioDetails.brand === AUDIO_OTHER ? audioCustom.brand.trim() : audioDetails.brand;
  const audioModelValue = audioDetails.model === AUDIO_OTHER ? audioCustom.model.trim() : audioDetails.model;
  // "Other" sits at the end of both lists so an unlisted brand or model can be
  // typed in; a custom brand has no catalogue models, so only "Other" is offered.
  const audioModelOptions = !audioDetails.brand
    ? []
    : audioDetails.brand === AUDIO_OTHER
      ? [AUDIO_OTHER]
      : [...getAudioModels(audioDetails.brand), AUDIO_OTHER];
  const isAgriculture =
    selectedCategories.includes('agriculture-farming') ||
    (category || '').toLowerCase().includes('agricultur');
  const isAntiques = selectedCategories.includes('antiques') || (category || '').toLowerCase() === 'antiques';
  const isAppliances =
    selectedCategories.includes('appliances') || (category || '').toLowerCase() === 'appliances';
  const isArt = selectedCategories.includes('art') || (category || '').toLowerCase() === 'art';
  const isArtists =
    selectedCategories.includes('artists') ||
    (category || '').toLowerCase() === 'artists';
  const isBabyKids =
    selectedCategories.includes('baby-kids') ||
    (category || '').toLowerCase().includes('baby');
  const isCarAccessories =
    selectedCategories.includes('car-accessories') ||
    (category || '').toLowerCase().includes('car-accessories');
  const isBagsLuggage =
    selectedCategories.includes('bags-luggage') ||
    (category || '').toLowerCase().includes('bag');
  const isBeauty =
    selectedCategories.includes('beauty-products') || (category || '').toLowerCase() === 'beauty-products';
  const isBicycles = selectedCategories.includes('bicycles') || (category || '').toLowerCase() === 'bicycles';
  const isBooks =
    selectedCategories.includes('books-publications') ||
    (category || '').toLowerCase().includes('book');
  const isChildcare =
    selectedCategories.includes('childcare-family') ||
    (category || '').toLowerCase().includes('childcare');
  const isCollectibles =
    selectedCategories.includes('collectibles') || (category || '').toLowerCase() === 'collectibles';
  const isConstruction =
    selectedCategories.includes('construction-renovation') ||
    (category || '').toLowerCase().includes('construction');
  const isConsultation =
    selectedCategories.includes('consultation') ||
    (category || '').toLowerCase() === 'consultation';
  const isEducation =
    selectedCategories.includes('education-training') ||
    (category || '').toLowerCase().includes('education');
  const isEntertainment =
    selectedCategories.includes('entertainment-media') ||
    (category || '').toLowerCase().includes('entertainment');
  const isEvents = selectedCategories.includes('events-entertainment') || (category || '').toLowerCase() === 'events-entertainment';
  const isFashion = selectedCategories.includes('fashion') || (category || '').toLowerCase() === 'fashion';
  const isFitness =
    selectedCategories.includes('fitness-gym-equipment') ||
    (category || '').toLowerCase().includes('fitness');
  const isFood =
    selectedCategories.includes('food-beverage') || (category || '').toLowerCase() === 'food-beverage';
  // Food makers and specialists (e.g. Appam & Puttu Makers) are people, so
  // their money tab asks for a salary instead of a budget.
  const moneyCtx = { subcategory, jobType: jobDetails.jobType, jobDirection, listingType: estateDealType };
  const salaryWording = moneyKind(category, selectedCategories, subcategory, moneyCtx) === 'salary';
  const budgetLabel = moneyLabel(category, selectedCategories, subcategory, moneyCtx);
  const responderRole = responderNoun(category, selectedCategories, subcategory, moneyCtx);
  const isFurniture = selectedCategories.includes('furniture') || (category || '').toLowerCase() === 'furniture';
  const isGaming =
    selectedCategories.includes('gaming-recreation') || (category || '').toLowerCase().startsWith('gaming');
  const isGarden =
    selectedCategories.includes('garden-outdoor') || (category || '').toLowerCase().includes('garden');
  const isGovernment =
    selectedCategories.includes('government-public') ||
    (category || '').toLowerCase().includes('government');
  const isHealth = selectedCategories.includes('health-beauty') || (category || '').toLowerCase() === 'health-beauty';
  const isBlood = selectedCategories.includes('blood') || (category || '').toLowerCase() === 'blood';
  const isHome = selectedCategories.includes('home') || (category || '').toLowerCase() === 'home';
  const isHumanResources =
    selectedCategories.includes('human-resources') ||
    (category || '').toLowerCase() === 'human-resources';
  const isIndustrial =
    selectedCategories.includes('raw-materials-industrial') ||
    (category || '').toLowerCase().includes('industrial');
  const isInsurance =
    selectedCategories.includes('insurance-services') ||
    (category || '').toLowerCase().includes('insurance');
  const isJewellery =
    selectedCategories.includes('jewelry-accessories') ||
    (category || '').toLowerCase().includes('jewel');
  const isKitchenDining =
    selectedCategories.includes('kitchen-dining') ||
    (category || '').toLowerCase() === 'kitchen-dining';
  const isLegal =
    selectedCategories.includes('legal-financial') ||
    (category || '').toLowerCase().includes('legal');
  const isMarketing =
    selectedCategories.includes('marketing-advertising') ||
    (category || '').toLowerCase().includes('marketing');
  const isMotorcycleAccessories =
    selectedCategories.includes('motorcycle-accessories') ||
    (category || '').toLowerCase().includes('motorcycle-accessories');
  const isMedicalEquipment =
    selectedCategories.includes('medical-equipment') ||
    (category || '').toLowerCase().includes('medical');
  const isMemorabilia =
    selectedCategories.includes('memorabilia') ||
    (category || '').toLowerCase().includes('memorabil');
  const isMusicalAccessories =
    selectedCategories.includes('musical-accessories') ||
    (category || '').toLowerCase().includes('musical-accessor');
  const isMusicalInstruments =
    selectedCategories.includes('musical-instruments') ||
    (category || '').toLowerCase().includes('instrument');
  const isMusicalServices =
    selectedCategories.includes('musical-services') ||
    (category || '').toLowerCase().includes('musical-servic');
  const isNonProfit =
    selectedCategories.includes('non-profit-charity') ||
    (category || '').toLowerCase().includes('profit');
  const isPhotographyServices =
    selectedCategories.includes('photography') ||
    (category || '').toLowerCase() === 'photography';
  const isRealEstateServices =
    selectedCategories.includes('real-estate-services') ||
    (category || '').toLowerCase() === 'real-estate-services';
  const isRenewableEnergy =
    selectedCategories.includes('renewable-energy') ||
    (category || '').toLowerCase() === 'renewable-energy';
  // Both the catalogue key (security-safety) and the wall's legacy "security" map here
  const isSecurity =
    selectedCategories.some((c) => (c || '').toLowerCase().includes('security')) ||
    (category || '').toLowerCase().includes('security');
  const isSouvenirs =
    selectedCategories.some((c) => (c || '').toLowerCase().includes('souvenir')) ||
    (category || '').toLowerCase().includes('souvenir');
  const isSports =
    selectedCategories.includes('sports-outdoor') ||
    (category || '').toLowerCase() === 'sports';
  const isTechnology =
    selectedCategories.includes('technology') ||
    (category || '').toLowerCase() === 'technology';
  const isToolsEquipment =
    selectedCategories.includes('tools-equipment') ||
    (category || '').toLowerCase() === 'tools-equipment';
  const isTransportation =
    selectedCategories.includes('transportation-logistics') ||
    (category || '').toLowerCase().includes('transportation');
  const isTravel =
    selectedCategories.includes('travel-tourism') ||
    (category || '').toLowerCase().includes('travel');
  // Travel and Transportation enquiries do not use the single `location`
  // field: the From and To pins on the globe are the location. Fall back to
  // them everywhere else (validation, progress, preview chip, saved data).
  const isRouteLocation = isTravel || isTransportation;
  const travelRouteText = [fromLocation.trim(), toLocation.trim()].filter(Boolean).join(' to ');
  const effectiveLocation = location.trim() || (isRouteLocation ? travelRouteText : '');
  // Travel swaps the last two content tabs: Location (From/To pins) comes
  // before Description. Other categories keep Description, then Location.
  const isLocationStep = step === (isTravel ? 2 : 3);
  // Warm the Leaflet map chunk as soon as the Location tab is on screen,
  // while the browser is idle, so tapping the globe opens the map at once.
  useEffect(() => {
    if (!isLocationStep) return;
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    if ('requestIdleCallback' in window) {
      idleId = (window as any).requestIdleCallback(() => preloadMapLocationPicker(), { timeout: 900 });
    } else {
      timerId = setTimeout(() => preloadMapLocationPicker(), 150);
    }
    return () => {
      if (idleId !== undefined && 'cancelIdleCallback' in window) (window as any).cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [isLocationStep]);
  const isDescriptionStep = step === (isTravel ? 3 : 2);
  const currentStepMeta: { label: string; description?: string } =
    isTravel && step === 2
      ? { label: STEPS[3].label, description: STEPS[3].description }
      : isTravel && step === 3
      ? { label: STEPS[2].label, description: STEPS[2].description }
      : { label: step === 4 ? budgetLabel : STEPS[step].label, description: (STEPS[step] as { description?: string }).description };
  // The Description box opens with an editable "Need " already typed at the top.
  useEffect(() => {
    if (!isDescriptionStep) return;
    if (isJobEnquiry(selectedCategories, category)) {
      setDescription((prev) => (prev === 'Need ' || prev === 'Need' ? '' : prev));
      return;
    }
    setDescription((prev) => (prev.trim() ? prev : 'Need '));
  }, [isDescriptionStep, selectedCategories, category]);
  const isTutoring =
    selectedCategories.includes('tutoring-lessons') ||
    (category || '').toLowerCase().includes('tutoring');

  // Tutoring: when the mode is Online or Offline, show it right after "Need"
  // (e.g. "Need ONLINE") instead of adding a separate bullet point.
  useEffect(() => {
    if (!isDescriptionStep || !isTutoring) return;
    if (tutoringMode === 'Online' || tutoringMode === 'Offline') {
      setDescription((prev) => {
        const lines = prev.split('\n');
        if (/^Need\s*$/i.test(lines[0].trim()) || /^Need\s+(Online|Offline)$/i.test(lines[0].trim())) {
          lines[0] = `Need ${tutoringMode.toUpperCase()}`;
          return lines.join('\n');
        }
        return prev;
      });
    } else {
      setDescription((prev) => {
        const lines = prev.split('\n');
        if (/^Need\s+(Online|Offline)$/i.test(lines[0].trim())) {
          lines[0] = 'Need';
          return lines.join('\n');
        }
        return prev;
      });
    }
  }, [isDescriptionStep, isTutoring, tutoringMode]);

  const isVintage =
    selectedCategories.includes('vintage') ||
    (category || '').toLowerCase() === 'vintage';
  const isWasteManagement =
    selectedCategories.includes('waste-management') ||
    (category || '').toLowerCase().includes('waste');
  const isWedding =
    selectedCategories.includes('wedding-events') ||
    (category || '').toLowerCase().includes('wedding');
  const isPets =
    selectedCategories.includes('pets') ||
    (category || '').toLowerCase() === 'pets';
  const isOfficeSupplies =
    selectedCategories.includes('office-supplies') ||
    (category || '').toLowerCase() === 'office-supplies';
  const isDigitalIT =
    selectedCategories.includes('digital-it-services') ||
    (category || '').toLowerCase().includes('digital-it');
  const subcategoryOptions = isDigitalIT
    ? DIGITAL_IT_SUBCATEGORIES
    : isElectronics
    ? ELECTRONICS_SUBCATEGORIES
    : isAgriculture
      ? AGRICULTURE_SUBCATEGORIES
      : isAntiques
        ? ANTIQUES_SUBCATEGORIES
        : isAppliances
          ? APPLIANCE_SUBCATEGORIES
          : isArt
            ? ART_SUBCATEGORIES
            : isArtists
              ? ARTIST_SUBCATEGORIES
              : isBabyKids
              ? BABY_KIDS_SUBCATEGORIES
              : isBagsLuggage
                ? BAGS_LUGGAGE_SUBCATEGORIES
                : isCarAccessories
                  ? CAR_ACCESSORIES_SUBCATEGORIES
                  : isBeauty
                  ? BEAUTY_SUBCATEGORIES
                  : isBicycles
                    ? BICYCLES_SUBCATEGORIES
                    : isBooks
                      ? BOOKS_SUBCATEGORIES
                      : isChildcare
                        ? CHILDCARE_SUBCATEGORIES
                        : isCollectibles
                          ? COLLECTIBLES_SUBCATEGORIES
                          : isConstruction
                            ? CONSTRUCTION_SUBCATEGORIES
                            : isConsultation
                              ? CONSULTATION_SUBCATEGORIES
                              : isEducation
                              ? EDUCATION_SUBCATEGORIES
                              : isEntertainment
                                ? ENTERTAINMENT_SUBCATEGORIES
                                : isEvents
                                  ? EVENTS_SUBCATEGORIES
                                  : isFashion
                                    ? FASHION_SUBCATEGORIES
                                    : isFitness
                                      ? FITNESS_SUBCATEGORIES
                                      : isFood
                                        ? FOOD_SUBCATEGORIES
                                        : isFurniture
                                          ? FURNITURE_SUBCATEGORIES
                                          : isGaming
                                            ? GAMING_SUBCATEGORIES
                                            : isGarden
                                              ? GARDEN_SUBCATEGORIES
                                              : isGovernment
                                                ? GOVERNMENT_SUBCATEGORIES
                                                : isHealth
                                                  ? HEALTH_SUBCATEGORIES
                                                  : isHome
                                                    ? HOME_SUBCATEGORIES
                                                    : isHumanResources
                                                      ? HUMAN_RESOURCES_SUBCATEGORIES
                                                      : isIndustrial
                                                      ? INDUSTRIAL_SUBCATEGORIES
                                                      : isInsurance
                                                        ? INSURANCE_SUBCATEGORIES
                                                        : isJewellery
                                                          ? JEWELLERY_SUBCATEGORIES
                                                          : isKitchenDining
                                                            ? KITCHEN_DINING_SUBCATEGORIES
                                                            : isLegal
                                                              ? LEGAL_SUBCATEGORIES
                                                              : isMarketing
                                                                ? MARKETING_SUBCATEGORIES
                                                                : isMotorcycleAccessories
                                                                  ? MOTORCYCLE_ACCESSORIES_SUBCATEGORIES
                                                                  : isMedicalEquipment
                                                                  ? MEDICAL_EQUIPMENT_SUBCATEGORIES
                                                                  : isMemorabilia
                                                                    ? MEMORABILIA_SUBCATEGORIES
                                                                    : isMusicalAccessories
                                                                      ? MUSICAL_ACCESSORIES_SUBCATEGORIES
                                                                      : isMusicalInstruments
                                                                        ? MUSICAL_INSTRUMENTS_SUBCATEGORIES
                                                                        : isMusicalServices
                                                                          ? MUSICAL_SERVICES_SUBCATEGORIES
                                                                          : isNonProfit
                                                                            ? NON_PROFIT_SUBCATEGORIES
                                                                            : isPhotographyServices
                                                                              ? PHOTOGRAPHY_SUBCATEGORIES
                                                                              : isRealEstateServices
                                                                                ? REAL_ESTATE_SERVICES_SUBCATEGORIES
                                                                                : isRenewableEnergy
                                                                                  ? RENEWABLE_ENERGY_SUBCATEGORIES
                                                                                  : isSecurity
                                                                                    ? SECURITY_SUBCATEGORIES
                                                                                    : isSouvenirs
                                                                                      ? SOUVENIRS_SUBCATEGORIES
                                                                                      : isSports
                                                                                        ? SPORTS_SUBCATEGORIES
                                                                                        : isTechnology
                                                                                          ? TECHNOLOGY_SUBCATEGORIES
                                                                                          : isToolsEquipment
                                                                                            ? TOOLS_EQUIPMENT_SUBCATEGORIES
                                                                                            : isTransportation
                                                                                              ? TRANSPORTATION_SUBCATEGORIES
                                                                                              : isTravel
                                                                                                ? TRAVEL_SUBCATEGORIES
                                                                                                : isTutoring
                                                                                                  ? TUTORING_SUBCATEGORIES
                                                                                                  : isVintage
                                                                                                    ? VINTAGE_SUBCATEGORIES
                                                                                                    : isWasteManagement
                                                                                                      ? WASTE_MANAGEMENT_SUBCATEGORIES
                                                                                                      : isWedding
                                                                                                        ? WEDDING_SUBCATEGORIES
                                                                                                        : isPets
                                                                                                          ? PET_TYPES
                                                                                                          : isOfficeSupplies
                                                                                                            ? OFFICE_SUPPLIES_SUBCATEGORIES
                                                                                                            : null;
  // Pets cascade: the pet type drives the breed list, and the training pick
  // belongs to that pet, so a new pet type clears both.
  const [petBreed, setPetBreed] = useState('');
  const [petTraining, setPetTraining] = useState('');
  useEffect(() => {
    setSubcategory('');
    setTutoringMode('');
    setStudyAbroadCountry('');
    setDiecastType('');
    setPetBreed('');
    setPetTraining('');
  }, [isDigitalIT, isPets, isOfficeSupplies, isElectronics, isAgriculture, isAntiques, isAppliances, isArt, isBabyKids, isBagsLuggage, isBeauty, isBicycles, isBooks, isChildcare, isCollectibles, isConstruction, isEducation, isEntertainment, isEvents, isFashion, isFitness, isFood, isFurniture, isGaming, isGarden, isGovernment, isHealth, isHome, isIndustrial, isInsurance, isJewellery, isKitchenDining, isLegal, isMarketing, isMedicalEquipment, isMemorabilia, isMusicalAccessories, isMusicalInstruments, isMusicalServices, isNonProfit, isPhotographyServices, isRealEstateServices, isRenewableEnergy, isSecurity, isSouvenirs, isSports, isTechnology, isToolsEquipment, isTransportation, isTravel, isTutoring, isVintage, isWasteManagement, isWedding]);
  // Leaving the Travel category clears its dates and preference.
  useEffect(() => {
    if (!isTravel) {
      setTravelDeparture(null);
      setTravelArrival(null);
      setTravelPreference('');
      setTravelPreferenceOther('');
    }
  }, [isTravel]);
  const isAccommodationEnquiry = (cats: string[], legacy?: string) =>
    [...cats, legacy ?? ''].some((c) => c && c.toLowerCase().includes('accommodation'));
  const isAccom = isAccommodationEnquiry(selectedCategories, category);
  // Cleaning services: which cleaning types (cleaning-services category, multi-select)
  const [cleaningTypes, setCleaningTypes] = useState<string[]>([]);
  // The newest cleaning chip is scrolled into view under the field.
  const cleaningChipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = cleaningChipsRef.current;
    if (row) row.scrollLeft = row.scrollWidth;
  }, [cleaningTypes]);
  const isCleaning = selectedCategories.includes('cleaning-services') || category === 'cleaning-services';
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  // PRO PLAN - KEPT FOR FUTURE UPDATES
  // const [hasProRemaining, setHasProRemaining] = useState(false);
  // const [proRemainingCount, setProRemainingCount] = useState(0);
  const [paymentLoading, setPaymentLoading] = useState(false);
  // Payment money captured (Razorpay checkout returned success) — the button
  // switches to a "Posting…" spinner from this instant, while verification
  // and enquiry creation are still running in the background.
  const [paymentCaptured, setPaymentCaptured] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'form' | 'processing' | 'success' | 'failed'>('form');
  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    name: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Design-preview mode: /post-enquiry?preview=success renders the success
  // screen without auth/payment (countdown frozen) — used only for styling previews
  const isPreviewSuccess = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'success';
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [idFrontImage, setIdFrontImage] = useState<File | null>(null);
  const [idBackImage, setIdBackImage] = useState<File | null>(null);
  const [idFrontUrl, setIdFrontUrl] = useState("");
  const [idBackUrl, setIdBackUrl] = useState("");
  const [idUploadLoading, setIdUploadLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [formProgress, setFormProgress] = useState(0);
  const [submittedEnquiryId, setSubmittedEnquiryId] = useState<string | null>(null);
  // AI match engine: listings matching the just-posted enquiry (success screen strip)
  const [postMatches, setPostMatches] = useState<MatchItem[] | null>(null);
  const [enquiryStatus, setEnquiryStatus] = useState<string>('pending');
  const [isEnquiryApproved, setIsEnquiryApproved] = useState(false);
  const [isPaymentSuccessful, setIsPaymentSuccessful] = useState(false);
  // Successful payment awaiting enquiry creation — enables one-click recovery if creation fails
  const [successfulPayment, setSuccessfulPayment] = useState<{ transactionId: string; planId: string; price?: number } | null>(null);
  // When true, the post button creates the enquiry WITHOUT charging again (payment already verified)
  const [recoverablePayment, setRecoverablePayment] = useState(false);
  
  // Trust Badge Verification States (matching SellerResponse)
  const [govIdType, setGovIdType] = useState("");
  const [govIdNumber, setGovIdNumber] = useState("");
  const [govIdUrl, setGovIdUrl] = useState("");
  const [verifyingId, setVerifyingId] = useState(false);
  const [verificationCountdown, setVerificationCountdown] = useState(60);
  const [totalElapsedSeconds, setTotalElapsedSeconds] = useState(0);
  const [idVerificationResult, setIdVerificationResult] = useState<{matches: boolean; error?: string; extractedNumber?: string} | null>(null);
  const [idErrors, setIdErrors] = useState<{[key: string]: string}>({});
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const idVerificationCardRef = useRef<HTMLDivElement>(null);
  const inlineVerificationRef = useRef<HTMLDivElement>(null);
  const locationStepRef = useRef<HTMLDivElement>(null);
  const locationGlobeRef = useRef<HTMLButtonElement>(null);
  // Description tab: the container with the category dropdowns, and the
  // "-value" point lines this form added to the description last time.
  const descriptionStepRef = useRef<HTMLDivElement>(null);
  const autoDescPointsRef = useRef<string[]>([]);
  const { toast } = useToast();

  const createEnquirySecurely = async (enquiryData: Record<string, unknown>): Promise<string> => {
    if (!user?.uid) {
      throw new Error("Enquiry creation requires a signed-in user.");
    }
    return createEnquiryWithPrivateContact(enquiryData, user.uid);
  };

  // Session-drop handling: no toast — the sign-in prompt below speaks for itself.
  const sessionToastShown = useRef(false);
  const enquiryImageInputRef = useRef<HTMLInputElement>(null);
  const postButtonRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (authLoading) return;                 // wait for session restore to settle
    if (sessionToastShown.current) return;   // once per page open
    sessionToastShown.current = true;
    if (user && !navigator.onLine) {
      toast({
        title: 'No internet connection',
        description: 'You are offline. Reconnect to post your enquiry.',
        variant: 'destructive',
      });
    }
  }, [authLoading, user?.uid, toast]);

  // Build AI-assistant input from whatever the user has filled so far
  const aiDescriptionInput = (): Parameters<typeof improveDescription>[0] => ({
    title,
    category,
    categories: selectedCategories,
    budget,
    location: mapLocation?.city || location,
    deadline,
    notes,
    vehicleDetails,
    mobileDetails,
  });

  // ✨ Grammar-correct & polish typed text in place — instant, local, no API.
  // Empty box: nothing to correct, no-op (the AI never writes the description
  // for the buyer and never inserts enquiry details).
  const runDescriptionAI = () => {
    if (!description.trim() || description.trim() === 'Need') return;
    setAiGenerating(true);
    // Brief delay so the tap feels responsive but the state change renders
    setTimeout(() => {
      try {
        const { suggestion } = improveDescription(description, aiDescriptionInput());
        if (suggestion) setDescription(suggestion.split(/\s+/).slice(0, MAX_DESC_WORDS).join(' ').slice(0, MAX_DESC_CHARS));
      } catch {
        // keep the user's text untouched on failure
      } finally {
        setAiGenerating(false);
      }
    }, 250);
  };

  
  // Reference images (optional for buyers, up to 5)
  const [referenceImageUrls, setReferenceImageUrls] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Contact mobile number (optional) — shown only to paid users via the call popup
  // Prefilled from the signed-in user's OTP number (editable, draft-restore wins)
  const [mobileNumber, setMobileNumber] = useState("");
  // Country code for the mobile number (default: India +91)
  const [countryCode, setCountryCode] = useState("+91");

  // The account's OTP-verified number. Only a verified number may reach an
  // enquiry (details + call popup); a typed/edited number has to be verified
  // before it can replace this one.
  const [verifiedMobileCode, setVerifiedMobileCode] = useState("");
  const [verifiedMobileNational, setVerifiedMobileNational] = useState("");
  const [otpStage, setOtpStage] = useState(false);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [otpListeners, setOtpListeners] = useState(["", "", "", "", "", ""]);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [confirmingOtp, setConfirmingOtp] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(60);
  const otpBoxRefs = useRef<Array<HTMLInputElement | null>>([]);

  // What the enquiry is allowed to carry — always the verified number.
  const verifiedMobileValue = verifiedMobileNational
    ? `${verifiedMobileCode} ${verifiedMobileNational}`
    : null;
  const typedMobileNational = mobileNumber.trim();
  const typedMobileDigits = typedMobileNational.replace(/\D/g, "");
  const expectedMobileDigits = countryCode === "+91" ? 10 : 8;
  const typedMobileIsVerified =
    !!verifiedMobileNational &&
    countryCode === verifiedMobileCode &&
    typedMobileDigits === verifiedMobileNational.replace(/\D/g, "");
  // Verify is offered only for a complete number that isn't verified yet.
  const showMobileVerify =
    !typedMobileIsVerified && typedMobileDigits.length >= expectedMobileDigits;

  // Send an OTP to the number currently in the field.
  const handleEnquiryOtpSend = async () => {
    if (!user) return;
    const expectedLen = countryCode === "+91" ? 10 : 8;
    if (typedMobileDigits.length < expectedLen) {
      toast({ title: "Invalid number", description: "Enter a valid mobile number first.", variant: "destructive" });
      return;
    }
    setSendingOtp(true);
    try {
      const result = await sendPhoneOTP(`${countryCode}${typedMobileDigits}`);
      if (result?.error) return;
      setVerificationId(result.verificationId || null);
      setOtpListeners(["", "", "", "", "", ""]);
      setResendSeconds(60);
      setOtpStage(true);
      setTimeout(() => {
        if (!canAutoFocus()) return;
        otpBoxRefs.current[0]?.focus();
      }, 100);
    } finally {
      setSendingOtp(false);
    }
  };

  // Correct OTP = the number becomes the account's verified number, so every
  // enquiry (and the call popup) may use it from now on.
  const handleEnquiryOtpConfirm = async () => {
    const code = otpListeners.join("");
    if (code.length < 6) {
      toast({ title: "Incomplete OTP", description: "Enter all 6 digits.", variant: "destructive" });
      return;
    }
    if (!verificationId) {
      toast({ title: "Session expired", description: "Request a new OTP.", variant: "destructive" });
      setOtpStage(false);
      return;
    }
    setConfirmingOtp(true);
    try {
      const result = await verifyPhoneOTP(code, verificationId);
      if (result?.error) return;
      const national = mobileNumber.trim();
      setVerifiedMobileCode(countryCode);
      setVerifiedMobileNational(national);
      try {
        if (user) {
          await firestoreWrite(
            setDoc(doc(db, "userProfiles", user.uid, "private", "profile"), {
              phone: national.replace(/\D/g, ""),
              countryCode,
              phoneVerified: true,
              updatedAt: serverTimestamp(),
            }, { merge: true }),
            "Enquiry phone verify profile write"
          );
        }
      } catch (writeError) {
        console.error("Phone verified but profile save failed:", writeError);
      }
      await user?.reload().catch(() => {});
      setOtpListeners(["", "", "", "", "", ""]);
      setOtpStage(false);
      setVerificationId(null);
    } catch (error) {
      console.error("Enquiry OTP confirm flow failed:", error);
    } finally {
      setConfirmingOtp(false);
    }
  };

  const setEnquiryOtpDigit = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setOtpListeners((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) otpBoxRefs.current[index + 1]?.focus();
  };

  const handleEnquiryOtpPaste = (e: React.ClipboardEvent) => {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    setOtpListeners(digits.split("").concat(Array(6 - digits.length).fill("")));
    otpBoxRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  // Countdown the resend timer while the OTP boxes are open
  useEffect(() => {
    if (!otpStage || resendSeconds <= 0) return;
    const id = setInterval(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [otpStage, resendSeconds]);

  // Auto-fill the contact number from the signed-in user's phone-auth (OTP)
  // number. Only fills an empty field, so restored drafts and user edits win.
  useEffect(() => {
    const phoneToUse = user?.phoneNumber || savedPhone || '';
    if (!phoneToUse) return;
    const split = splitE164Phone(phoneToUse);
    if (!split) return;
    const national = formatNationalForInput(split.national, split.code);
    // The account's number is the verified one (it was OTP-verified at sign-in).
    if (!verifiedMobileNational) {
      setVerifiedMobileCode(split.code);
      setVerifiedMobileNational(national);
    }
    if (!mobileNumber) {
      setCountryCode(split.code);
      setMobileNumber(national);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.phoneNumber, savedPhone]);
  
  // AI Location suggestions
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);

  const [aiGenerating, setAiGenerating] = useState(false);

  // A tab that holds exactly ONE dropdown stretches it across the row: a lone
  // picker is that tab's main control, so it fills the form card's width instead
  // of hugging its label as a small chip.
  //
  // Tabs with two or more dropdowns (brand + model, education + stream …) never
  // reach the stretching rule and keep their own even widths untouched.
  useEffect(() => {
    const root = document.querySelector('.enq-form');
    if (!root) return;
    const selects = Array.from(root.querySelectorAll('select')) as HTMLSelectElement[];
    // Clear leftovers from an earlier pass so switching category or step
    // re-measures from the normal width instead of keeping a stale small box.
    selects.forEach((el) => {
      el.style.width = '';
      el.style.height = '';
      el.style.fontSize = '';
      el.style.paddingLeft = '';
      el.style.paddingRight = '';
      if (el.parentElement) {
        el.parentElement.style.width = '';
        el.parentElement.style.marginLeft = '';
        el.parentElement.style.marginRight = '';
      }
    });
    // Tabs with several dropdowns keep their normal even widths.
    if (selects.length !== 1) return;
    const el = selects[0];
    const wrapper = el.parentElement;
    if (!wrapper) return;
    // The contact-number country-code picker shares its row with the number
    // input. Hugging here would shrink the row to the code's text and squeeze
    // the input away, so that row keeps its normal layout.
    if (wrapper.querySelector('input')) return;
    // Fields marked data-no-hug keep their full width (stay type and the
    // gender dropdown under it read as normal selects, not chips).
    if (wrapper.closest('[data-no-hug]')) return;
    // The budget tab's "Not fixed yet? … Click here" picker is a compact
    // capsule that hugs the right edge of its row.
    if (el.id === 'enquiry-budget-option') {
      wrapper.style.width = '212px';
      el.style.width = '100%';
      wrapper.style.marginLeft = 'auto';
      wrapper.style.marginRight = '0';
      return;
    }
    // The tab's only picker takes the whole row, so it lines up with the
    // description box instead of floating as a short capsule.
    wrapper.style.width = '100%';
    el.style.width = '100%';
    wrapper.style.marginLeft = '0';
    wrapper.style.marginRight = '0';
  });

  // A fresh visit always starts with auto-reveal available; the guard then
  // switches every automatic jump off for good once the phone is touched.
  useEffect(() => {
    resetAutoScrollGuard();
    prefetchCategoryTiles();
  }, []);

  // Reveal the current step's header (#step-top) whenever the form loads or the
  // user moves to another step — on mobile and desktop — so the icon and the
  // "What are you looking for?" heading are always in view. On mobile it also
  // re-reveals when the on-screen keyboard opens. This is the single owner of
  // step scrolling, and it stays off once the user has scrolled or touched.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 640;
    // Load and every step change open the tab on its heading. A step change is
    // a deliberate move to a new tab, not the page wandering under the finger,
    // so revealNewStep re-arms the guard and places the title at the top. The
    // first touch, swipe or key on the new tab stops every later jump, so the
    // tab stays where the user put it. Before this, a step change kept the
    // previous tab's scroll offset: the Description tab opened sitting on the
    // big empty textarea with its heading scrolled off above it.
    // Called straight away rather than from requestAnimationFrame: a tab that
    // is not visible never runs animation frames, which silently skipped the
    // reveal. revealStepTop retries until the heading exists, so a form that
    // mounts later (sign-in restore) is still covered.
    // The title tab opens at the top of the page so the black header stays in
    // view; revealing #step-top here scrolled it off on load.
    // Every tab opens at the very top of the page, so the black header — which
    // names the step and carries the progress bar — is always in view.
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Keyboard handling below is mobile-only.
    if (!isMobile) return;
    const vv = (window as any).visualViewport as VisualViewport | undefined;
    if (!vv) return;
    let lastHeight = vv.height;
    const onResize = () => {
      // React only to keyboard OPEN (viewport shrinks). Re-revealing when the
      // keyboard CLOSES yanked the page back up while the user was reading the
      // form — the random up/down jumps reported on mobile.
      const shrink = lastHeight - vv.height; // >0 keyboard opening, <0 closing
      lastHeight = vv.height;
      if (shrink <= 40) return;
      // Only while this tab still belongs to the wizard.
      if (!canAutoScroll()) return;
      const el = document.getElementById('step-top');
      if (el) {
        const r = el.getBoundingClientRect();
        // Skip when the header is already fully visible — re-centering it is
        // what made the page jump up and down on its own.
        if (r.top >= 0 && r.bottom <= window.innerHeight) return;
      }
      revealStepTop('step-top', 10);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, [step]);


  // Scroll to ID verification card when verification is successful
  useEffect(() => {
    if (idVerificationResult?.matches && idVerificationCardRef.current) {
      setTimeout(() => {
        if (!canAutoScroll()) return;
        idVerificationCardRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'center'
        });
      }, 100);
    }
  }, [idVerificationResult?.matches]);

  // Countdown timer for verification
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (verifyingId) {
      interval = setInterval(() => {
        setTotalElapsedSeconds((prev) => {
          const newTotal = prev + 1;
          
          if (newTotal >= 120) {
            return 120;
          }
          
          if (newTotal === 60) {
            setVerificationCountdown(60);
          }
          
          if (newTotal < 60) {
            setVerificationCountdown(60 - newTotal);
          } else {
            setVerificationCountdown(120 - newTotal);
          }
          
          return newTotal;
        });
      }, 1000);
    } else {
      setVerificationCountdown(60);
      setTotalElapsedSeconds(0);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [verifyingId]);

  // Calculate form completion progress
  useEffect(() => {
    const requiredFields = [
      title.trim(),
      description.trim(),
      (selectedCategories.length > 0 || category.trim()),
      budget.trim() || budgetOpenToDiscussion,
      effectiveLocation,
      deadline !== null
    ];
    const completed = requiredFields.filter(field => field).length;
    const progress = (completed / requiredFields.length) * 100;
    setFormProgress(progress);      }, [title, description, selectedCategories, category, budget, budgetOpenToDiscussion, effectiveLocation, deadline, jobDirection, jobSkills]);

  // Listen for the moment Razorpay captures the payment money (fired from
  // the checkout handler before backend verification completes) so the post
  // button can show a "Posting…" spinner right away.
  useEffect(() => {
    const onCaptured = () => setPaymentCaptured(true);
    window.addEventListener('enqir_payment_captured', onCaptured);
    return () => window.removeEventListener('enqir_payment_captured', onCaptured);
  }, []);

  // Restore form from localStorage if returning from profile verification
  useEffect(() => {
    const draft = localStorage.getItem(ENQUIRY_STORAGE_KEY);
    if (draft) {
      try {
        const d = JSON.parse(draft);
        if (d.title) setTitle(d.title);
        if (d.description) setDescription(d.description);
        if (d.selectedCategories) {
          setSelectedCategories(d.selectedCategories.slice(0, 1));
          committedCategoryRef.current = d.selectedCategories[0] ?? '';
        }
        if (d.budget) setBudget(d.budget);
        if (d.budgetOpenToDiscussion) setBudgetOpenToDiscussion(true);
        if (d.location && !isDefaultPinAddress(d.location)) setLocation(d.location);
        if (isValidSavedMapLocation(d.mapLocation)) setMapLocation(d.mapLocation);
        if (d.deadline) setDeadline(new Date(d.deadline));
        if (d.travelDeparture) setTravelDeparture(new Date(d.travelDeparture));
        if (d.travelArrival) setTravelArrival(new Date(d.travelArrival));
        if (d.travelPreference) setTravelPreference(d.travelPreference);
        if (d.travelPreferenceOther) setTravelPreferenceOther(d.travelPreferenceOther);
        if (d.fromLocation) setFromLocation(d.fromLocation);
        if (d.toLocation) setToLocation(d.toLocation);
        if (isValidSavedMapLocation(d.fromMapLocation)) setFromMapLocation(d.fromMapLocation);
        if (isValidSavedMapLocation(d.toMapLocation)) setToMapLocation(d.toMapLocation);
        if (d.notes) setNotes(d.notes);
        if (d.vehicleDetails) setVehicleDetails((prev) => ({ ...prev, ...d.vehicleDetails }));
        if (d.mobileDetails) setMobileDetails({ brand: '', model: '', ram: '', memory: '', ...d.mobileDetails });
        if (d.bicycleDetails) setBicycleDetails((v) => ({ ...v, ...d.bicycleDetails }));
        if (d.laptopDetails) setLaptopDetails(d.laptopDetails);
        if (d.laptopCustom) setLaptopCustom(d.laptopCustom);
        if (d.watchDetails) setWatchDetails(d.watchDetails);
        if (d.watchCustom) setWatchCustom(d.watchCustom);
        if (d.estateDetails) setEstateDetails(d.estateDetails);
        if (d.estateType) setEstateType(d.estateType);
        if (d.estateDealType) setEstateDealType(d.estateDealType);
        if (d.jobDirection) setJobDirection(d.jobDirection);
        if (d.jobSkills) setJobSkills(d.jobSkills);
        if (d.jobDetails) setJobDetails(d.jobDetails);
        if (d.accommodationType) setAccommodationType(d.accommodationType);
        if (d.accommodationGender) setAccommodationGender(d.accommodationGender);
        if (d.accommodationPetFriendly) setAccommodationPetFriendly(d.accommodationPetFriendly);
        if (d.thriftGender) setThriftGender(d.thriftGender);
        if (d.thriftType) setThriftType(d.thriftType);
        if (d.thriftItem) setThriftItem(d.thriftItem);
        if (d.thriftSize) setThriftSize(d.thriftSize);
        if (d.repairType) setRepairType(d.repairType);
        if (d.subcategory) setSubcategory(d.subcategory);
        if (d.studyAbroadCountry) setStudyAbroadCountry(d.studyAbroadCountry);
        if (d.petBreed) setPetBreed(d.petBreed);
        if (d.petTraining) setPetTraining(d.petTraining);
        if (Array.isArray(d.cleaningTypes)) setCleaningTypes(d.cleaningTypes);
        if (d.sneakerAudience) setSneakerAudience(d.sneakerAudience);
        if (d.sneakerModel) setSneakerModel(String(d.sneakerModel));
        if (d.sneakerSize) setSneakerSize(d.sneakerSize);
        if (d.referenceImageUrls) setReferenceImageUrls(d.referenceImageUrls);
        if (d.mobileNumber) setMobileNumber(d.mobileNumber);
        if (d.selectedPlanId) {
          const plan = PAYMENT_PLANS.find(p => p.id === d.selectedPlanId);
          if (plan) setSelectedPlan(plan);
        }
      } catch {}
      localStorage.removeItem(ENQUIRY_STORAGE_KEY);
      // Desktop lands on the publish button after a restore; on mobile that
      // jump pushed the "What are you looking for?" heading out of view, so
      // there we keep the form at its first step instead.
      if (window.innerWidth >= 640) {
        setTimeout(() => {
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        }, 300);
      }
    }
  }, []);

  // Description tab: every category dropdown pick becomes a "-value" point in
  // the Description box. Changing a pick replaces its point, clearing removes
  // it, and text the buyer typed is never touched. The blood group select has
  // its own description wording, so it is left alone.
  useEffect(() => {
    if (!isDescriptionStep) return;
    const root = descriptionStepRef.current;
    if (!root) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      const points: string[] = [];
      const seen = new Set<string>();
      root.querySelectorAll<HTMLSelectElement>('select').forEach((sel) => {
        if (sel.id === 'enquiry-blood-group') return;
        if (sel.id === 'enquiry-tutoring-mode') return;
        // Job direction is shown as a chip on the enquiry detail page, not as
        // a description point.
        if ((sel.getAttribute('aria-label') || '').trim() === 'Job direction') return;
        // Only dropdowns the buyer actually picked from (not default values).
        if (sel.dataset.descPoint !== '1') return;
        const value = sel.value.trim();
        if (!value || value === 'Other') return;
        // Dropdown name: its placeholder option ("Brand", "Model", "Year" …),
        // else its aria-label, so the point reads "• Brand- Tata". A dropdown
        // whose placeholder is the generic "Select" (e.g. "Choose a type")
        // has no name, so only the picked value is shown.
        const placeholderName = (Array.from(sel.options).find((o) => o.value === '')?.text ?? '').trim();
        const ariaName = (sel.getAttribute('aria-label') || '').trim();
        // Generic pickers ("Select", and the car/vehicle "For sale or rent"
        // pill) show only the picked value: "• To Buy" / "• To Rent".
        const hasNoName = /^select(\s|$)/i.test(placeholderName) || (!placeholderName && ariaName === 'For sale or rent');
        const rawName = hasNoName ? '' : (placeholderName || ariaName);
        // Drop the leading "Your" from auto-loaded job labels (e.g. "Your experience").
        const normalizedName = /^your\s+/i.test(rawName)
          ? rawName.replace(/^your\s+/i, '').replace(/^./, (ch) => ch.toUpperCase())
          : rawName;
        const name = sel.id === 'enquiry-study-abroad-country' ? 'Country preference' : normalizedName;
        const label = (sel.options[sel.selectedIndex]?.text ?? '').trim();
        if (!label) return;
        // Solid round bullet before the dropdown name (replaces the old "-").
        const point = name ? `● ${name}- ${label}` : `● ${label}`;
        if (!seen.has(point)) {
          seen.add(point);
          points.push(point);
        }
      });
      const prev = autoDescPointsRef.current;
      if (prev.length === points.length && prev.every((p, i) => p === points[i])) return;
      setDescription((old) => {
        const lines = old.split('\n');
        // Drop the points this helper added before (exact matches only).
        for (const p of prev) {
          const idx = lines.lastIndexOf(p);
          if (idx !== -1) lines.splice(idx, 1);
        }
        while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
        const added: string[] = [];
        for (const p of points) {
          if (!lines.some((l) => l.trim() === p)) {
            lines.push(p);
            added.push(p);
          }
        }
        autoDescPointsRef.current = added;
        const next = lines.join('\n');
        return withinDescLimit(next)
          ? next
          : next.split(/\s+/).slice(0, MAX_DESC_WORDS).join(' ').slice(0, MAX_DESC_CHARS);
      });
    };
    const onChange = (e: Event) => {
      if (e.target instanceof HTMLSelectElement) e.target.dataset.descPoint = '1';
      // Wait for React to finish cascading updates (a new brand clears model, …).
      clearTimeout(timer);
      timer = setTimeout(sync, 0);
    };
    root.addEventListener('change', onChange);
    return () => {
      root.removeEventListener('change', onChange);
      clearTimeout(timer);
    };
  }, [isDescriptionStep]);

  // Step validation
  const canAdvanceFromStep = (s: number): boolean => {
     switch (s) {
       case 0:
         if (!title.trim()) {
           toast({ title: 'Add a title', description: 'Buyers need a clear name.', variant: 'destructive' as any });
           return false;
         }
         return true;
       case 1:
         // The category tab can be skipped — goNext picks "Other" automatically.
         return true;
      case 2:
      case 3: {
        // Travel shows Location first (step 2), then Description (step 3).
        if (s === (isTravel ? 3 : 2)) {
          if (!description.trim()) {
            toast({ title: 'Add a description', description: 'A few sentences help sellers decide.', variant: 'destructive' as any });
            return false;
          }
          return true;
        }
        if (isRouteLocation) {
          if (!fromLocation.trim() || !toLocation.trim()) {
            toast({ title: 'Add both locations', description: 'Tap the globe and pick both From and To.', variant: 'destructive' as any });
            return false;
          }
          return true;
        }
        if (!location.trim()) {
          toast({ title: 'Add a location', description: 'Where do you need this?', variant: 'destructive' as any });
          return false;
        }
        return true;
      }
      case 4:
        if (!budget.trim() && !budgetOpenToDiscussion) {
          const jLabel = jobDirection === 'hiring' ? 'salary offered' : 'expected salary';
          const jobWording = isJobEnquiry(selectedCategories, category);
          toast({
            title: jobWording ? `Add ${jLabel}` : `Add ${budgetLabel.toLowerCase()}`,
            description: jobWording
              ? `Set your ${jLabel} in INR.`
              : `Set your ${budgetLabel.toLowerCase()} in INR, or pick "Open to discussion".`,
            variant: 'destructive' as any,
          });
          return false;
        }
        return true;
      case 5:
        if (!deadline) {
          toast({ title: 'Set a deadline', description: 'Every enquiry needs a deadline.', variant: 'destructive' as any });
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const goNext = () => {
    if (!canAdvanceFromStep(step)) return;
    // Moving forward out of the category tab with a different category drops
    // every answer from the other tabs; with the same category nothing changes.
    if (step === 1) {
      let nextCategory = selectedCategories[0] ?? '';
      if (!nextCategory) {
        // Skipped the category tab: file the enquiry under "Other".
        nextCategory = 'other';
        setSelectedCategories(['other']);
      }
      if (nextCategory !== committedCategoryRef.current) {
        // The first category a form is given never wipes anything —
        // there is nothing committed yet to compare against.
        if (committedCategoryRef.current) resetFormAnswers();
        committedCategoryRef.current = nextCategory;
      }
    }
    setAnimDir('up');
    setStep((prev) => {
      let next = prev + 1;
      while (next < totalSteps - 1 && isBloodEnquiry && next === 4) next += 1;
      return Math.min(next, totalSteps - 1);
    });
  };

  const goBack = () => {
    setAnimDir('down');
    setStep((prev) => {
      let next = prev - 1;
      while (next > 0 && isBloodEnquiry && next === 4) next -= 1;
      return Math.max(next, 0);
    });
  };

  // Real-time ID number validation
  const validateIdNumber = (value: string, type: string) => {
    if (!type) return;
    
    const cleanIdNumber = value.replace(/[\s-]/g, '').toUpperCase();
    
    if (!cleanIdNumber) {
      setErrors(prev => ({ ...prev, govIdNumber: "" }));
      return;
    }
    
    let error = "";
    
    if (type === 'aadhaar') {
      if (!/^\d+$/.test(cleanIdNumber)) {
        error = "Aadhaar number must contain only digits";
      } else if (cleanIdNumber.length !== 12) {
        error = `Aadhaar number must be exactly 12 digits (current: ${cleanIdNumber.length})`;
      }
    } else if (type === 'pan') {
      if (cleanIdNumber.length !== 10) {
        error = `PAN must be exactly 10 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanIdNumber)) {
        error = "PAN format: 5 letters + 4 digits + 1 letter (e.g., ABCDE1234F)";
      }
    } else if (type === 'passport') {
      if (cleanIdNumber.length !== 8) {
        error = `Passport number must be exactly 8 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z]{1}[0-9]{7}$/.test(cleanIdNumber)) {
        error = "Passport format: 1 letter + 7 digits (e.g., A1234567)";
      }
    } else if (type === 'driving_license') {
      if (cleanIdNumber.length < 10 || cleanIdNumber.length > 15) {
        error = `Driving License must be 10-15 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z0-9]+$/.test(cleanIdNumber)) {
        error = "Driving License must contain only letters and numbers";
      }
    } else if (type === 'voter_id') {
      if (cleanIdNumber.length !== 10) {
        error = `Voter ID must be exactly 10 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z0-9]+$/.test(cleanIdNumber)) {
        error = "Voter ID must contain only letters and numbers";
      }
    }
    
    if (error) {
      setErrors(prev => ({ ...prev, govIdNumber: error }));
    } else {
      setErrors(prev => ({ ...prev, govIdNumber: "" }));
    }
  };

  const handlePayment = async () => {
    if (!selectedPlan || !user?.uid) return;
    
    // Prevent double submission
    if (loading || paymentLoading || isSubmitted) {
      console.warn('⚠️ Payment blocked: Already processing or already submitted');
      return;
    }
    
    setPaymentStep('processing');
    setPaymentLoading(true);
    const feePlan = { ...selectedPlan, price: getPostingFee(budget) };
    
    try {
      // Process payment using payment service
      const paymentResult = await processPayment(
        'temp-enquiry-id', // Will be updated after enquiry is created
        user.uid,
        feePlan,
        paymentDetails
      );
      
      // Check if payment actually succeeded
      if (!paymentResult.success) {
        throw new Error(paymentResult.error || 'Payment failed');
      }
      
      console.log('✅ Razorpay payment completed successfully:', paymentResult.transactionId);
      setPaymentStep('success');
      
      // Submit enquiry after successful payment
      setTimeout(async () => {
        // Prevent double submission
        if (isSubmitted) {
          console.warn('⚠️ Enquiry creation blocked: Already submitted');
          setPaymentLoading(false);
          setShowPaymentModal(false);
          return;
        }
        
        try {
          setLoading(true);
          
          // Create enquiry data
          const enquiryData: any = {
            title: title.trim(),
            description: description.trim(),
            category: selectedCategories.length > 0 ? selectedCategories[0] : 'other',
            categories: selectedCategories.length > 0 ? selectedCategories : ['other'],
            budget: budget ? parseFloat(budget.replace(/[^\d]/g, '')) : null,
            budgetOpenToDiscussion: !budget && budgetOpenToDiscussion,
            latitude: mapLocation?.latitude ?? null,
            longitude: mapLocation?.longitude ?? null,
            mapAddress: mapLocation ?? null,
            deadline: deadline,
            isUrgent: deadline ? (() => {
              const now = new Date();
              const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
              return diffHours < 72;
            })() : false,
            status: "live",
            isPremium: selectedPlan.price > 0,
            selectedPlanId: selectedPlan.id,
            selectedPlanPrice: feePlan.price,
            paymentStatus: "completed",
            createdAt: serverTimestamp(),
            userId: user?.uid,
            userEmail: safeUserEmail,
            userName: safeUserName,
            notes: notes.trim() || null,
            mobileNumber: verifiedMobileNational || null,
            details: {
              ...(vehicleDetails.type && { vehicleType: vehicleDetails.type }),
          ...(vehicleDetails.brand && { brand: vehicleDetails.brand }),
              ...(vehicleDetails.year && { year: vehicleDetails.year }),
              ...(vehicleDetails.variant && { variant: vehicleDetails.variant }),
              ...(vehicleDetails.transmission && { transmission: vehicleDetails.transmission }),
              ...(vehicleDetails.fuelType && { fuelType: vehicleDetails.fuelType }),
              ...(vehicleDetails.color && { color: vehicleDetails.color }),
              ...(mobileDetails.brand && { mobileBrand: mobileDetails.brand }),
            ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
              ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
              ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
              ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
              ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
              ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
              ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
              ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
              ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
              ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
              ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
              ...(sneakerBrand && { sneakerBrand }),
              ...((sneakerAudience || sneakerSize || sneakerModel) && { sneakerAudience, ...(sneakerSize && { sneakerSize }), ...(sneakerModel && { sneakerModel }) }),
              ...(mobileDetails.ram && { ram: mobileDetails.ram }),
              ...(mobileDetails.memory && { memory: mobileDetails.memory }),
              ...(jobDirection && { jobDirection }),
              ...(jobSkills.trim() && { skills: jobSkills.trim() }),
              ...(jobDetails.experience && { experience: jobDetails.experience }),
              ...(jobDetails.jobType && { jobType: jobDetails.jobType }),
              ...(jobDetails.workMode && { workMode: jobDetails.workMode }),
              ...(jobDetails.education && { education: jobDetails.education }),
              ...(jobDetails.stream.trim() && { stream: jobDetails.stream.trim() }),
            },
            governmentIdFront: null,
            governmentIdBack: null,
            isUserVerified: isUserVerified,
            profileVerificationStatus: profileVerificationStatus
          };

          // Add reference images if any exist
          const validReferenceImages1 = referenceImageUrls.filter(url => url.trim() !== "");
          if (validReferenceImages1.length > 0) {
            enquiryData.referenceImages = validReferenceImages1;
          }

          // Add enquiry to database
          const enquiryId = await createEnquirySecurely(enquiryData);
          console.log('Premium enquiry saved successfully with ID:', enquiryId);
          // Notify users who liked this enquiry's categories (non-blocking)
          import('@/services/categoryNotifications').then(({ notifyNewEnquiry }) =>
            notifyNewEnquiry({
              categories: Array.isArray(enquiryData.categories) && enquiryData.categories.length > 0 ? enquiryData.categories : [enquiryData.category],
              authorId: enquiryData.userId,
              title: enquiryData.title,
              targetUrl: `/enquiry/${enquiryId}`,
            })
          ).catch(() => {});

          // AI Match engine: scan live listings for this need (non-blocking)
          matchesForEnquiry({
            id: enquiryId,
            title: enquiryData.title,
            description: enquiryData.description,
            category: enquiryData.category,
            categories: enquiryData.categories,
            budget: String(enquiryData.budget ?? ''),
            location: enquiryData.location,
            userId: enquiryData.userId,
          }).then((matches) => {
            setPostMatches(matches);
            if (matches.length > 0) {
              notifyMatch({ userId: user.uid, side: 'buyer', count: matches.length, topScore: matches[0].score, listingTitle: matches[0].listing?.title, targetUrl: `/sell/listing/${matches[0].listingId}` }).catch(() => {});
            }
          }).catch(() => {});

          // Save payment record with actual enquiry ID
          const paymentRecordId = await savePaymentRecord(
            enquiryId,
            user.uid,
            feePlan,
            paymentResult.transactionId || ''
          );
          
          // Update user payment plan
          await updateUserPaymentPlan(user.uid, selectedPlan.id, paymentRecordId, enquiryId);
          
          // PRO PLAN LOGIC - KEPT FOR FUTURE UPDATES
          // If Pro plan was selected, refresh Pro status and count
          // if (selectedPlan.id === 'pro') {
          //   const hasRemaining = await hasProEnquiriesRemaining(user.uid);
          //   const remainingCount = await getProEnquiriesRemaining(user.uid);
          //   setHasProRemaining(hasRemaining);
          //   setProRemainingCount(remainingCount);
          //   // Trigger a window event to refresh Layout component's Pro badge
          //   window.dispatchEvent(new Event('payment-success'));
          // }
          
          setSubmittedEnquiryId(enquiryId);
          setEnquiryStatus('live');
          setIsEnquiryApproved(true);
          
          // Mark as submitted
          incrementEnquiries();
          setIsSubmitted(true);
          setIsPaymentSuccessful(true);
          
        toast({
          title: "Payment Successful! 🎉",
          description: "Awesome! Your premium enquiry is now live and ready to get responses!",
          variant: "success",
        });
          
        } catch (error) {
          console.error('Error creating premium enquiry:', error);
          toast({
            title: "Error",
            description: "Failed to create enquiry. Please try again.",
            variant: "destructive",
          });
        } finally {
          setLoading(false);
        }
        
        setPaymentLoading(false);
        setShowPaymentModal(false);
        setPaymentStep('form');
        setPaymentDetails({ cardNumber: '', expiryDate: '', cvv: '', name: '' });
      }, 1000);
      
    } catch (error) {
      console.error('Payment failed:', error);
      setPaymentStep('failed');
      setPaymentLoading(false);
    }
  };

  const resetPaymentModal = () => {
    setPaymentStep('form');
    setPaymentLoading(false);
    setPaymentCaptured(false);
    setPaymentDetails({ cardNumber: '', expiryDate: '', cvv: '', name: '' });
    setShowPaymentModal(false);
  };

  // Direct payment handler - skips custom card form, goes straight to Razorpay checkout
  const handleDirectPayment = async (): Promise<void> => {
    // Recovery mode: payment already succeeded but enquiry wasn't created.
    // Skip Razorpay entirely and create the enquiry now — no new charge.
    if (recoverablePayment && successfulPayment && !loading && !isSubmitted) {
      console.log('🔁 Recovery mode: creating paid enquiry without new payment...');
      const basePlan = selectedPlan || PAYMENT_PLANS.find(p => p.id === successfulPayment.planId) || PAYMENT_PLANS.find(p => p.id === 'premium');
      const plan = basePlan ? { ...basePlan, price: successfulPayment.price ?? getPostingFee(budget) } : undefined;
      if (!plan || !user) return;
      try {
        setLoading(true);
        const enquiryData: any = {
          title: title.trim(),
          description: description.trim(),
          category: selectedCategories.length > 0 ? selectedCategories[0] : 'other',
          categories: selectedCategories.length > 0 ? selectedCategories : ['other'],
          budget: budget ? parseFloat(budget.replace(/[^\d]/g, '')) : null,
          budgetOpenToDiscussion: !budget && budgetOpenToDiscussion,
          location: effectiveLocation,
          deadline: deadline,
          isUrgent: deadline ? (() => {
            const now = new Date();
            const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
            return diffHours < 72;
          })() : false,
          status: "live",
          isPremium: plan.price > 0,
          selectedPlanId: plan.id,
          selectedPlanPrice: plan.price,
          paymentStatus: "completed",
          createdAt: serverTimestamp(),
          userId: user.uid,
          userEmail: safeUserEmail,
          userName: safeUserName,
          notes: notes.trim() || null,
          mobileNumber: verifiedMobileValue,
          details: {
            ...(vehicleDetails.type && { vehicleType: vehicleDetails.type }),
          ...(vehicleDetails.brand && { brand: vehicleDetails.brand }),
            ...(vehicleDetails.year && { year: vehicleDetails.year }),
            ...(vehicleDetails.variant && { variant: vehicleDetails.variant }),
            ...(vehicleDetails.transmission && { transmission: vehicleDetails.transmission }),
            ...(vehicleDetails.fuelType && { fuelType: vehicleDetails.fuelType }),
              ...(vehicleDetails.color && { color: vehicleDetails.color }),
            ...(mobileDetails.brand && { mobileBrand: mobileDetails.brand }),
            ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
            ...(sneakerBrand && { sneakerBrand }),
            ...((sneakerAudience || sneakerSize || sneakerModel) && { sneakerAudience, ...(sneakerSize && { sneakerSize }), ...(sneakerModel && { sneakerModel }) }),
            ...(mobileDetails.ram && { ram: mobileDetails.ram }),
            ...(mobileDetails.memory && { memory: mobileDetails.memory }),
            ...(jobDirection && { jobDirection }),
            ...(jobSkills.trim() && { skills: jobSkills.trim() }),
            ...((estateDealType && selectedCategories.includes('real-estate')) && { listingType: estateDealType }),
            ...(accommodationType && { accommodationType }),
            ...(accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType) && { genderPreference: accommodationGender || 'any' }),
          ...(accommodationType && accommodationPetFriendly && { petFriendly: accommodationPetFriendly === 'yes' }),
            ...(isThriftEnquiry && thriftGender && { thriftGender }),
            ...(isThriftEnquiry && thriftType && { thriftType }),
            ...(isThriftEnquiry && thriftItem && { thriftItem }),
            ...(isThriftEnquiry && thriftSize && { thriftSize }),
            ...(repairType && { repairType }),
            ...(subcategory && subcategoryOptions && { subcategory }),
            ...(isTutoring && subcategory && subcategory !== 'Driving Lessons & Training' && tutoringMode && { tutoringMode }),
            ...(isEducation && subcategory === 'Study Abroad & International Education' && studyAbroadCountry && { studyAbroadCountry }),
          ...(isTravel && travelDeparture && { departureDate: travelDeparture.toISOString() }),
          ...(isTravel && travelArrival && { arrivalDate: travelArrival.toISOString() }),
          ...(isTravel && travelPreference && { travelPreference }),
          ...(isTravel && travelPreference === 'Other' && travelPreferenceOther && { travelPreferenceOther }),
          ...(isRouteLocation && fromLocation && { fromLocation }),
          ...(isRouteLocation && toLocation && { toLocation }),
          ...(isRouteLocation && fromMapLocation && { fromMapAddress: fromMapLocation }),
          ...(isRouteLocation && toMapLocation && { toMapAddress: toMapLocation }),
              ...(isCarAccessories && carAccessoryBrand && { brand: carAccessoryBrand }),
              ...(isMotorcycleAccessories && motorcycleAccessoryBrand && { brand: motorcycleAccessoryBrand }),
            ...(diecastType && { diecastType }),
            ...(isPets && petBreed && { petBreed }),
            ...(isPets && petTraining && { petTraining }),
          ...(isBlood && bloodGroup && { bloodGroup }),
            ...(isBlood && bloodGroup && { bloodGroup }),
            ...(laptopDetails.brand && { laptopBrand: laptopDetails.brand }),
            ...(laptopModelValue && { laptopModel: laptopModelValue }),
            ...(watchBrandValue && { watchBrand: watchBrandValue }),
            ...(watchModelValue && { watchModel: watchModelValue }),
            ...(cameraDetails.brand && { cameraBrand: cameraDetails.brand }),
            ...(cameraModelValue && { cameraModel: cameraModelValue }),
            ...(audioBrandValue && { audioBrand: audioBrandValue }),
            ...(audioModelValue && { audioModel: audioModelValue }),
            ...(laptopProcessorValue && { laptopProcessor: laptopProcessorValue }),
            ...(laptopStorageValue && { laptopStorage: laptopStorageValue }),
            ...(cleaningTypes.length > 0 && { cleaningTypes: cleaningTypes.join(', ') }),
            ...(estateDetails.landArea.trim() && { landArea: `${estateDetails.landArea.trim()} ${estateDetails.landUnit}` }),
            ...(estateDetails.builtUpArea.trim() && { builtUpArea: `${estateDetails.builtUpArea.trim()} ${estateDetails.builtUpUnit}` }),
            ...(estateDetails.houseArea.trim() && { houseArea: `${estateDetails.houseArea.trim()} ${estateDetails.houseUnit}` }),
            ...(estateDetails.houseBhk && { houseBhk: estateDetails.houseBhk }),
          },
          governmentIdFront: null,
          governmentIdBack: null,
          isUserVerified: isUserVerified,
          profileVerificationStatus: profileVerificationStatus
        };
        const validImages = referenceImageUrls.filter(url => url.trim() !== "");
        if (validImages.length > 0) enquiryData.referenceImages = validImages;
        const enquiryId = await createEnquirySecurely(enquiryData);
        // Non-blocking bookkeeping (see main path comment)
        await savePaymentRecord(
          enquiryId,
          user.uid,
          plan,
          successfulPayment.transactionId
        )
          .then((paymentRecordId) => updateUserPaymentPlan(user.uid, plan.id, paymentRecordId, enquiryId))
          .catch((err) => console.error('⚠️ Payment bookkeeping failed (enquiry is still live):', err));
        setSubmittedEnquiryId(enquiryId);
        setEnquiryStatus('live');
        setIsEnquiryApproved(true);
        incrementEnquiries();
        setIsSubmitted(true);
        setIsPaymentSuccessful(true);
        setRecoverablePayment(false);
        setSuccessfulPayment(null);
        toast({
          title: "Enquiry Posted! 🎉",
          description: "Recovered your payment — enquiry is now live. You were not charged again.",
          variant: "success",
        });
      } catch (error) {
        console.error('Recovery creation failed:', error);
        toast({
          title: "Still couldn't save",
          description: friendlyError(error, "Please try again in a moment — you will not be charged again."),
          variant: "destructive",
          duration: 12000,
        });
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!selectedPlan || !user?.uid) {
      console.error('❌ Cannot process payment: Missing plan or user', { selectedPlan, user: !!user });
      toast({
        title: "Error",
        description: "Please select a plan and ensure you're signed in.",
        variant: "destructive",
      });
      return;
    }
    
    // Prevent double submission
    if (loading || paymentLoading || isSubmitted) {
      console.warn('⚠️ Payment blocked: Already processing or already submitted', { loading, paymentLoading, isSubmitted });
      return;
    }
    
    const feePlan = { ...selectedPlan, price: getPostingFee(budget) };
    console.log('🚀 Starting direct payment process...', {
      planId: feePlan.id,
      planPrice: feePlan.price,
      userId: user.uid
    });
    
    setPaymentLoading(true);
    
    try {
      // Process payment directly with Razorpay (no custom card form needed - Razorpay has its own)
      console.log('💳 Calling processPayment...');
      
      // Start payment process - Razorpay will open in a popup
      const paymentPromise = processPayment(
        'temp-enquiry-id', // Will be updated after enquiry is created
        user.uid,
        feePlan,
        {
          // Use user's info from Firebase auth - Razorpay will show its own card form
          name: displayNameForUser(user, savedFullName, savedUsername),
          email: user.email || '',
          contact: '', // Optional
        }
      );
      
      // Keep the button locked for the ENTIRE payment flow — Razorpay checkout,
      // verification, and enquiry creation. It must not re-enable until the
      // success page shows. (Previously a 1s timeout re-enabled it early.)
      
      // Wait for payment to complete
      const paymentResult = await paymentPromise;
      
      console.log('📊 Payment result received:', paymentResult);
      
      // Check if payment actually succeeded
      if (!paymentResult.success) {
        console.error('❌ Payment failed:', paymentResult.error);
        throw new Error(paymentResult.error || 'Payment failed');
      }
      
      console.log('✅ Razorpay payment completed successfully:', paymentResult.transactionId);
      
      // Remember the successful payment so the enquiry can be recovered
      // without charging again if creation fails
      setSuccessfulPayment({ transactionId: paymentResult.transactionId || '', planId: feePlan.id, price: feePlan.price });
      
      // Create enquiry immediately after successful payment
      // Prevent double submission
      if (isSubmitted) {
        console.warn('⚠️ Enquiry creation blocked: Already submitted');
        setPaymentLoading(false);
        return;
      }
      
      let enquiryData: any;
      try {
        setLoading(true);
        
        // Create enquiry data (declared outside try so the retry catch can reuse it)
        enquiryData = {
          title: title.trim(),
          description: description.trim(),
          category: selectedCategories.length > 0 ? selectedCategories[0] : 'other',
          categories: selectedCategories.length > 0 ? selectedCategories : ['other'],
          budget: budget ? parseFloat(budget.replace(/[^\d]/g, '')) : null,
          budgetOpenToDiscussion: !budget && budgetOpenToDiscussion,
          location: effectiveLocation,
          deadline: deadline,
          isUrgent: deadline ? (() => {
            const now = new Date();
            const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
            return diffHours < 72;
          })() : false,
          status: "live",
          isPremium: selectedPlan.price > 0,
          selectedPlanId: selectedPlan.id,
          selectedPlanPrice: feePlan.price,
          paymentStatus: "completed",
          createdAt: serverTimestamp(),
          userId: user?.uid,
          userEmail: safeUserEmail,
          userName: safeUserName,
          notes: notes.trim() || null,
          mobileNumber: verifiedMobileValue,
          details: {
            ...(vehicleDetails.type && { vehicleType: vehicleDetails.type }),
          ...(vehicleDetails.brand && { brand: vehicleDetails.brand }),
            ...(vehicleDetails.year && { year: vehicleDetails.year }),
            ...(vehicleDetails.variant && { variant: vehicleDetails.variant }),
            ...(vehicleDetails.transmission && { transmission: vehicleDetails.transmission }),
            ...(vehicleDetails.fuelType && { fuelType: vehicleDetails.fuelType }),
              ...(vehicleDetails.color && { color: vehicleDetails.color }),
            ...(mobileDetails.brand && { mobileBrand: mobileDetails.brand }),
            ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
            ...(sneakerBrand && { sneakerBrand }),
            ...((sneakerAudience || sneakerSize || sneakerModel) && { sneakerAudience, ...(sneakerSize && { sneakerSize }), ...(sneakerModel && { sneakerModel }) }),
            ...(mobileDetails.ram && { ram: mobileDetails.ram }),
            ...(mobileDetails.memory && { memory: mobileDetails.memory }),
            ...(jobDirection && { jobDirection }),
            ...(jobSkills.trim() && { skills: jobSkills.trim() }),
            ...((estateDealType && selectedCategories.includes('real-estate')) && { listingType: estateDealType }),
          ...(accommodationType && { accommodationType }),
          ...(accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType) && { genderPreference: accommodationGender || 'any' }),
          ...(accommodationType && accommodationPetFriendly && { petFriendly: accommodationPetFriendly === 'yes' }),
          ...(repairType && { repairType }),
          ...(subcategory && subcategoryOptions && { subcategory }),
            ...(isTutoring && subcategory && subcategory !== 'Driving Lessons & Training' && tutoringMode && { tutoringMode }),
          ...(isEducation && subcategory === 'Study Abroad & International Education' && studyAbroadCountry && { studyAbroadCountry }),
          ...(isTravel && travelDeparture && { departureDate: travelDeparture.toISOString() }),
          ...(isTravel && travelArrival && { arrivalDate: travelArrival.toISOString() }),
          ...(isTravel && travelPreference && { travelPreference }),
          ...(isTravel && travelPreference === 'Other' && travelPreferenceOther && { travelPreferenceOther }),
          ...(isRouteLocation && fromLocation && { fromLocation }),
          ...(isRouteLocation && toLocation && { toLocation }),
          ...(isRouteLocation && fromMapLocation && { fromMapAddress: fromMapLocation }),
          ...(isRouteLocation && toMapLocation && { toMapAddress: toMapLocation }),
              ...(isCarAccessories && carAccessoryBrand && { brand: carAccessoryBrand }),
              ...(isMotorcycleAccessories && motorcycleAccessoryBrand && { brand: motorcycleAccessoryBrand }),
          ...(diecastType && { diecastType }),
          ...(isPets && petBreed && { petBreed }),
          ...(isPets && petTraining && { petTraining }),
          ...(isBlood && bloodGroup && { bloodGroup }),
          ...(laptopDetails.brand && { laptopBrand: laptopDetails.brand }),
          ...(laptopModelValue && { laptopModel: laptopModelValue }),
          ...(watchBrandValue && { watchBrand: watchBrandValue }),
          ...(watchModelValue && { watchModel: watchModelValue }),
          ...(cameraDetails.brand && { cameraBrand: cameraDetails.brand }),
          ...(cameraModelValue && { cameraModel: cameraModelValue }),
          ...(audioBrandValue && { audioBrand: audioBrandValue }),
          ...(audioModelValue && { audioModel: audioModelValue }),
          ...(laptopProcessorValue && { laptopProcessor: laptopProcessorValue }),
          ...(laptopStorageValue && { laptopStorage: laptopStorageValue }),
          ...(cleaningTypes.length > 0 && { cleaningTypes: cleaningTypes.join(', ') }),
          ...(estateDetails.landArea.trim() && { landArea: `${estateDetails.landArea.trim()} ${estateDetails.landUnit}` }),
            ...(estateDetails.builtUpArea.trim() && { builtUpArea: `${estateDetails.builtUpArea.trim()} ${estateDetails.builtUpUnit}` }),
            ...(estateDetails.houseArea.trim() && { houseArea: `${estateDetails.houseArea.trim()} ${estateDetails.houseUnit}` }),
            ...(estateDetails.houseBhk && { houseBhk: estateDetails.houseBhk }),
          },
          governmentIdFront: null,
          governmentIdBack: null,
          isUserVerified: isUserVerified,
          profileVerificationStatus: profileVerificationStatus
        };

        // Add reference images if any exist
        const validReferenceImages2 = referenceImageUrls.filter(url => url.trim() !== "");
        if (validReferenceImages2.length > 0) {
          enquiryData.referenceImages = validReferenceImages2;
        }

        // Add enquiry to database
        const enquiryId = await createEnquirySecurely(enquiryData);
        console.log('Premium enquiry saved successfully with ID:', enquiryId);
        
        // Save payment record + update plan — non-blocking bookkeeping.
        // The enquiry is LIVE and paid for; never let record-keeping
        // failures (rules, network) make the user think posting failed.
        await savePaymentRecord(
          enquiryId,
          user.uid,
          selectedPlan,
          paymentResult.transactionId || ''
        )
          .then((paymentRecordId) => updateUserPaymentPlan(user.uid, selectedPlan.id, paymentRecordId, enquiryId))
          .catch((err) => console.error('⚠️ Payment bookkeeping failed (enquiry is still live):', err));
        
        setSubmittedEnquiryId(enquiryId);
        setEnquiryStatus('live');
        setIsEnquiryApproved(true);
        
        // Mark as submitted
        incrementEnquiries();
        setIsSubmitted(true);
        setIsPaymentSuccessful(true);
        
        toast({
          title: "Payment Successful! 🎉",
          description: "Awesome! Your premium enquiry is now live and ready to get responses!",
          variant: "success",
        });
        
      } catch (error) {
        console.error('Error creating premium enquiry:', error);
        // One retry after a short wait (transient Firestore issues)
        try {
          console.log('🔁 Retrying premium enquiry creation...');
          await new Promise(r => setTimeout(r, 1500));
          const retryId = await createEnquirySecurely(enquiryData);
          console.log('✅ Retry succeeded — premium enquiry saved with ID:', retryId);
          // Non-blocking bookkeeping (see main path comment)
          await savePaymentRecord(
            retryId,
            user.uid,
            selectedPlan,
            paymentResult.transactionId || ''
          )
            .then((paymentRecordId) => updateUserPaymentPlan(user.uid, selectedPlan.id, paymentRecordId, retryId))
            .catch((err) => console.error('⚠️ Payment bookkeeping failed (enquiry is still live):', err));
          setSubmittedEnquiryId(retryId);
          setEnquiryStatus('live');
          setIsEnquiryApproved(true);
          incrementEnquiries();
          setIsSubmitted(true);
          setIsPaymentSuccessful(true);
          setRecoverablePayment(false);
          toast({
            title: "Payment Successful! 🎉",
            description: "Your premium enquiry is now live and ready to get responses!",
            variant: "success",
          });
        } catch (retryError) {
          console.error('Enquiry creation failed after retry:', retryError);
          // Payment succeeded but enquiry creation failed — DON'T make the user
          // pay again. Enable one-click recovery via the post button.
          setRecoverablePayment(true);
          toast({
            title: "Payment received — enquiry not saved",
            description: friendlyError(retryError, "Tap the post button again — you will NOT be charged again."),
            variant: "destructive",
            duration: 12000,
          });
        }
      } finally {
        setLoading(false);
        setPaymentLoading(false);
        setPaymentCaptured(false);
      }
      
    } catch (error) {
      console.error('❌ Payment failed:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        selectedPlan,
        userId: user?.uid
      });
      setPaymentCaptured(false);
      const errorMsg = error instanceof Error ? error.message.toLowerCase() : '';
      const isCancelled = errorMsg.includes('cancel') || errorMsg.includes('user closed');
      
      toast({
        title: isCancelled 
          ? "Payment Cancelled 🚫" 
          : "Oops! Payment Didn't Go Through 💳",
        description: isCancelled
          ? "No worries! You cancelled it - your money stays safe. Come back when ready!"
          : "Something went wrong with the payment. Don't worry, your money is safe! Give it another shot?",
        variant: isCancelled ? "cancelled" : "destructive",
      });
      setPaymentLoading(false);
    }
  };

  const handleSubmitAfterPayment = async () => {
    // Prevent double submission
    if (loading || isSubmitted) {
      console.warn('⚠️ Submit after payment blocked: Already submitting or already submitted');
      return;
    }
    
    try {
      setLoading(true);
      
      // Create enquiry data
      const enquiryData: any = {
        title: title.trim(),
        description: description.trim(),
        category: selectedCategories.length > 0 ? selectedCategories[0] : 'other',
        categories: selectedCategories.length > 0 ? selectedCategories : ['other'],
        budget: budget ? parseFloat(budget.replace(/[^\d]/g, '')) : null,
        budgetOpenToDiscussion: !budget && budgetOpenToDiscussion,
        location: effectiveLocation,
        deadline: deadline,
        isUrgent: deadline ? (() => {
          const now = new Date();
          const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
          return diffHours < 72;
        })() : false,
        status: "pending", // Start as pending for admin verification
        isPremium: selectedPlan.price > 0,
        selectedPlanId: selectedPlan.id,
        selectedPlanPrice: getPostingFee(budget),
        paymentStatus: "completed",
        createdAt: serverTimestamp(),
        userId: user?.uid,
        userEmail: safeUserEmail,
        userName: safeUserName,
        notes: notes.trim() || null,
        mobileNumber: verifiedMobileValue,            details: {
              ...(vehicleDetails.type && { vehicleType: vehicleDetails.type }),
          ...(vehicleDetails.brand && { brand: vehicleDetails.brand }),
              ...(vehicleDetails.year && { year: vehicleDetails.year }),
              ...(vehicleDetails.variant && { variant: vehicleDetails.variant }),
              ...(vehicleDetails.transmission && { transmission: vehicleDetails.transmission }),
              ...(vehicleDetails.fuelType && { fuelType: vehicleDetails.fuelType }),
              ...(vehicleDetails.color && { color: vehicleDetails.color }),
              ...(mobileDetails.brand && { mobileBrand: mobileDetails.brand }),
            ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
              ...(mobileDetails.model && { mobileModel: mobileDetails.model }),
              ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
              ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
              ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
              ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
              ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
              ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
              ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
              ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
              ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
            ...(bicycleDetails.subcategory && { bicycleType: bicycleDetails.subcategory }),
            ...(bicycleDetails.brand && { bicycleBrand: bicycleDetails.brand }),
            ...(bicycleDetails.model && { bicycleModel: bicycleDetails.model }),
            ...(bicycleDetails.year && { bicycleYear: bicycleDetails.year }),
            ...(bicycleDetails.frames && { bicycleFrames: bicycleDetails.frames }),
            ...(bicycleDetails.parts && { bicycleParts: bicycleDetails.parts }),
            ...(bicycleDetails.accessories && { bicycleAccessories: bicycleDetails.accessories }),
            ...(bicycleDetails.storage && { bicycleStorage: bicycleDetails.storage }),
            ...(bicycleDetails.repair && { bicycleRepair: bicycleDetails.repair }),
              ...(sneakerBrand && { sneakerBrand }),
              ...((sneakerAudience || sneakerSize || sneakerModel) && { sneakerAudience, ...(sneakerSize && { sneakerSize }), ...(sneakerModel && { sneakerModel }) }),
              ...(mobileDetails.ram && { ram: mobileDetails.ram }),
              ...(mobileDetails.memory && { memory: mobileDetails.memory }),
              ...((estateDealType && selectedCategories.includes('real-estate')) && { listingType: estateDealType }),
          ...(accommodationType && { accommodationType }),
          ...(accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType) && { genderPreference: accommodationGender || 'any' }),
          ...(accommodationType && accommodationPetFriendly && { petFriendly: accommodationPetFriendly === 'yes' }),
          ...(repairType && { repairType }),
          ...(subcategory && subcategoryOptions && { subcategory }),
            ...(isTutoring && subcategory && subcategory !== 'Driving Lessons & Training' && tutoringMode && { tutoringMode }),
          ...(isEducation && subcategory === 'Study Abroad & International Education' && studyAbroadCountry && { studyAbroadCountry }),
          ...(isTravel && travelDeparture && { departureDate: travelDeparture.toISOString() }),
          ...(isTravel && travelArrival && { arrivalDate: travelArrival.toISOString() }),
          ...(isTravel && travelPreference && { travelPreference }),
          ...(isTravel && travelPreference === 'Other' && travelPreferenceOther && { travelPreferenceOther }),
          ...(isRouteLocation && fromLocation && { fromLocation }),
          ...(isRouteLocation && toLocation && { toLocation }),
          ...(isRouteLocation && fromMapLocation && { fromMapAddress: fromMapLocation }),
          ...(isRouteLocation && toMapLocation && { toMapAddress: toMapLocation }),
              ...(isCarAccessories && carAccessoryBrand && { brand: carAccessoryBrand }),
              ...(isMotorcycleAccessories && motorcycleAccessoryBrand && { brand: motorcycleAccessoryBrand }),
          ...(diecastType && { diecastType }),
          ...(isPets && petBreed && { petBreed }),
          ...(isPets && petTraining && { petTraining }),
          ...(isBlood && bloodGroup && { bloodGroup }),
          ...(laptopDetails.brand && { laptopBrand: laptopDetails.brand }),
          ...(laptopModelValue && { laptopModel: laptopModelValue }),
          ...(watchBrandValue && { watchBrand: watchBrandValue }),
          ...(watchModelValue && { watchModel: watchModelValue }),
          ...(cameraDetails.brand && { cameraBrand: cameraDetails.brand }),
          ...(cameraModelValue && { cameraModel: cameraModelValue }),
          ...(audioBrandValue && { audioBrand: audioBrandValue }),
          ...(audioModelValue && { audioModel: audioModelValue }),
          ...(laptopProcessorValue && { laptopProcessor: laptopProcessorValue }),
          ...(laptopStorageValue && { laptopStorage: laptopStorageValue }),
          ...(cleaningTypes.length > 0 && { cleaningTypes: cleaningTypes.join(', ') }),
          ...(estateDetails.landArea.trim() && { landArea: `${estateDetails.landArea.trim()} ${estateDetails.landUnit}` }),
              ...(estateDetails.builtUpArea.trim() && { builtUpArea: `${estateDetails.builtUpArea.trim()} ${estateDetails.builtUpUnit}` }),
              ...(estateDetails.houseArea.trim() && { houseArea: `${estateDetails.houseArea.trim()} ${estateDetails.houseUnit}` }),
              ...(estateDetails.houseBhk && { houseBhk: estateDetails.houseBhk }),
            },
        governmentIdFront: null,
        governmentIdBack: null,
        isUserVerified: isUserVerified,
        profileVerificationStatus: profileVerificationStatus
      };

      // Add reference images if any exist
      const validReferenceImages3 = referenceImageUrls.filter(url => url.trim() !== "");
      if (validReferenceImages3.length > 0) {
        enquiryData.referenceImages = validReferenceImages3;
      }

      // Add enquiry to database
      const enquiryId = await createEnquirySecurely(enquiryData);
      console.log('Premium enquiry saved successfully with ID:', enquiryId);
      console.log('Premium enquiry data:', enquiryData);
      // AI Match engine (non-blocking)
      matchesForEnquiry({
        id: enquiryId,
        title: enquiryData.title,
        description: enquiryData.description,
        category: enquiryData.category,
        categories: enquiryData.categories,
        budget: String(enquiryData.budget ?? ''),
        location: enquiryData.location,
        userId: enquiryData.userId,
      }).then((matches) => {
        setPostMatches(matches);
        if (matches.length > 0) {
          notifyMatch({ userId: user.uid, side: 'buyer', count: matches.length, topScore: matches[0].score, listingTitle: matches[0].listing?.title, targetUrl: `/sell/listing/${matches[0].listingId}` }).catch(() => {});
        }
      }).catch(() => {});
      setSubmittedEnquiryId(enquiryId);
      setEnquiryStatus('pending');
      setIsEnquiryApproved(false);
      
      // Mark as submitted
      incrementEnquiries();
      setIsSubmitted(true);
      setIsPaymentSuccessful(true);
      
        toast({
          title: "Payment Successful! 🎉",
          description: "Awesome! Your premium enquiry is being processed and will be live soon!",
          variant: "success",
        });
      
      // Process through AI approval system (same as free submission)
      console.log('🤖 Processing premium enquiry through AI approval system...');
      
      try {
        const { enquiryApprovalAI } = await import('@/services/ai/enquiryApproval');
        
        const enquiryForAI = {
          id: enquiryId,
          title: enquiryData.title,
          description: enquiryData.description,
          category: enquiryData.category,
          budget: enquiryData.budget,
          location: enquiryData.location,
          deadline: enquiryData.deadline,
          isPremium: true,
          userId: user.uid,
          createdAt: enquiryData.createdAt
        };
        
        const aiApproved = await enquiryApprovalAI.processEnquiry(enquiryId, enquiryForAI);
        
        if (aiApproved) {
          // AI approved - update status to live
          await updateDoc(doc(db, "enquiries", enquiryId), {
            status: 'live',
            adminNotes: 'AI Approved - High quality enquiry'
          });
          setEnquiryStatus('live');
          setIsEnquiryApproved(true);
          
          console.log('✅ Premium enquiry approved by AI');
        } else {
          // AI rejected - keep as pending for manual review
          setEnquiryStatus('pending');
          console.log('📋 Premium enquiry sent to manual review');
        }
        
      } catch (error) {
        console.error('❌ AI processing failed for premium enquiry:', error);
        setEnquiryStatus('pending');
      }
      
      // Wait a moment to show completion
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error('Error creating premium enquiry:', error);
      toast({
        title: "Error",
        description: "Failed to create enquiry. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Redirect to sign in if not authenticated.
  // IMPORTANT: wait for auth to finish restoring the session on page load —
  // `user` is null for the first moment while Firebase reads IndexedDB, and
  // redirecting then looked like a random sign-out after every reload.
  useEffect(() => {
    if (!authLoading && !user) {
      // Saved return path so login always comes back to the post form.
      sessionStorage.setItem('returnAfterSignIn', '/post-enquiry');
      navigate('/signin', { 
        replace: true,
        state: { 
          message: 'Please sign in to post an enquiry',
          redirectTo: '/post-enquiry'
        }
      });
      return;
    }
  }, [authLoading, user, navigate]);


  // Test database connection on component mount
  useEffect(() => {
    const testDatabaseConnection = async () => {
      try {
        console.log('Testing database connection...');
        const testQuery = query(collection(db, "enquiries"), limit(1));
        const testSnapshot = await getDocs(testQuery);
        console.log('Database connection successful, found', testSnapshot.size, 'documents');
      } catch (error) {
        console.error('Database connection failed:', error);
        alert('Database connection failed. Please check your internet connection and try again.');
      }
    };
    
    if (user) {
      testDatabaseConnection();
    }
  }, [user]);

  // REAL-TIME LISTENER for enquiry status updates (works for both free and premium)
  useEffect(() => {
    if (!submittedEnquiryId) {
      console.log('❌ No submittedEnquiryId, skipping real-time listener setup');
      return;
    }

    console.log('🚀 Setting up REAL-TIME listener for enquiry:', submittedEnquiryId);
    console.log('🚀 This works for BOTH free and premium submissions');
    
    // Scroll to top when success page loads
    window.scrollTo(0, 0);
    
    const enquiryRef = doc(db, "enquiries", submittedEnquiryId);
    let pollInterval: NodeJS.Timeout;
    let hasNavigatedFlag = false;
    let pollCount = 0;
    let lastStatus = 'pending';
    
    // More frequent polling for faster response
    pollInterval = setInterval(async () => {
      pollCount++;
      console.log(`🔄 POLLING ATTEMPT #${pollCount} for enquiry:`, submittedEnquiryId);
      
      if (hasNavigatedFlag) {
        console.log('🛑 Navigation already triggered, stopping polling');
        clearInterval(pollInterval);
        return;
      }
      
      try {
        const docSnap = await getDoc(enquiryRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const currentStatus = data.status;
          console.log('🔄 POLLING CHECK #' + pollCount + ' - Current status:', currentStatus, 'Previous:', lastStatus);
          
          // Update last status for comparison
          lastStatus = currentStatus;
          setEnquiryStatus(currentStatus);
          
          if (currentStatus === 'live' || currentStatus === 'approved') {
            hasNavigatedFlag = true;
            setIsEnquiryApproved(true);
            console.log('✅✅✅ ENQUIRY APPROVED! Auto-navigating to live enquiries page...');
            console.log('✅✅✅ Status changed from pending to', currentStatus);
            
            // Clear the polling interval immediately
            clearInterval(pollInterval);
            
            // Show success message
            toast({
              title: "Enquiry Approved! 🎉",
              description: "Your enquiry is now live and visible to sellers!",
            });
            
            // Navigate immediately without delay
            console.log('🚀🚀🚀 NAVIGATING TO DASHBOARD WITH BUYER MODE NOW...');
            navigate("/dashboard?mode=buyer", { state: { scrollToEnquiryId: submittedEnquiryId } });
            
          } else if (currentStatus === 'rejected') {
            hasNavigatedFlag = true;
            console.log('❌❌❌ ENQUIRY REJECTED! Auto-navigating to dashboard...');
            
            // Clear the polling interval immediately
            clearInterval(pollInterval);
            
            // Show rejection message
            toast({
              title: "Enquiry Rejected",
              description: "Your enquiry was not approved. Check your dashboard for details.",
              variant: "destructive",
            });
            
            // Navigate immediately without delay
            console.log('🚀🚀🚀 NAVIGATING TO DASHBOARD WITH BUYER MODE NOW...');
            navigate("/dashboard?mode=buyer");
            
          } else {
            // Update status without navigating
            console.log('📊 Status update:', currentStatus, '(no navigation needed)');
          }
        } else {
          console.log('❌ Document not found for enquiry:', submittedEnquiryId);
        }
      } catch (error) {
        console.error('❌ Error in polling check #' + pollCount + ':', error);
      }
    }, 1000); // Check every 1 second for even faster response

    // Cleanup on unmount
    return () => {
      console.log('🧹 Cleaning up enquiry status listener and polling');
      clearInterval(pollInterval);
    };
  }, [submittedEnquiryId, navigate]); // Only depend on submittedEnquiryId and navigate

  // Show loading or redirect if not authenticated.
  // IMPORTANT: while Firebase is restoring the persisted session (first few
  // hundred ms after an app/tab open), `user` is null but the user may well
  // be signed in — show a neutral loading state, NOT a sign-in prompt, and
  // never auto-redirect. Once loading settles and there's genuinely no user,
  // redirect to sign-in.
  const notAuth = !user && authLoading ? (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <LoadingAnimation message="Loading" showBackButton={false} />
        </div>
      </div>
    </Layout>
  ) : !user ? (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <LoadingAnimation message="Redirecting to sign in" showBackButton={false} />
        </div>
      </div>
    </Layout>
  ) : null;
  // NOTE: the `if (!user) return notAuth;` guard lives further down (just before
  // the success-screen return) — it must come AFTER every hook in this component,
  // otherwise the hook count differs between the pre-auth render and the
  // signed-in render and React throws "Rendered more hooks than during the
  // previous render" the moment the auth listener fires.

  // Categories — shared unified list, identical to the Sell form
  // (Main categories on top, one category can be selected below).
  let categories = APP_CATEGORIES;
  
  // Category icon mapping
  const categoryIcons: Record<string, any> = {
    "business": Briefcase,
    "personal": User,
    "service": Wrench,
    "agriculture-farming": Tractor,
    "antiques": Landmark,
    "art": Palette,
    "automobile": Car,
    "car": Car,
    "bike": Bike,
    "mobiles": Smartphone,
    "laptops": Monitor,
    "audio-headphones": Headphones,
    "watches": Watch,
    "furniture": Sofa,
    "vehicles": Car,
    "baby-kids": Baby,
    "bags-luggage": Briefcase,
    "books-publications": BookOpen,
    "beauty-products": Flower2,
    "bicycles": Bike,
    "childcare-family": Users,
    "collectibles": Trophy,
    "construction-renovation": HardHat,
    "digital-it-services": Monitor,
    "education-training": GraduationCap,
    "electronics-gadgets": Monitor,
    "entertainment-media": Film,
    "events-entertainment": PartyPopper,
    "fashion-apparel": Shirt,
    "food-beverage": UtensilsCrossed,
    "gaming-recreation": Gamepad2,
    "government-public": Building2,
    "health-beauty": HeartPulse,
    "blood": Droplet,
    "home-furniture": Sofa,
    "insurance-services": ShieldCheck,
    "jobs": Briefcase,
    "jewelry-accessories": Gem,
    "legal-financial": Scale,
    "marketing-advertising": Megaphone,
    "memorabilia": Stamp,
    "non-profit-charity": HandHeart,
    "pets": PawPrint,
    "raw-materials-industrial": Factory,
    "real-estate": Home,
    "real-estate-services": Home,
    "renewable-energy": Zap,
    "security-safety": Lock,
    "sneakers": Footprints,
    "souvenir": MapPin,
    "sports-outdoor": Dumbbell,
    "technology": Monitor,
    "thrift": Shirt,
    "transportation-logistics": Truck,
    "travel-tourism": MapPin,
    "vintage": Landmark,
    "waste-management": Factory,
    "wedding-events": PartyPopper,
    "musical-instruments": Mic,
    "tools-equipment": Wrench,
    "appliances": Sofa,
    "photography-cameras": Camera,
    "camera": Camera,
    "photography": Camera,
    "fitness-gym-equipment": Dumbbell,
    "kitchen-dining": UtensilsCrossed,
    "garden-outdoor": TreePine,
    "office-supplies": FileText,
    "cleaning-services": Sparkles,
    "musical-services": Mic,
    "tutoring-lessons": GraduationCap,
    "medical-equipment": HeartPulse,
    "musical-accessories": Music,
    "other": MoreHorizontal,
  };

  // Category tiles that carry a wallpaper photo behind the icon and label
  const categoryTileImages = CATEGORY_TILE_IMAGES;

  // Keep Business and Service at top, then pin Car, Motorcycle, Electronics,
  // Mobiles, Events, Real Estate, Beauty, Home, Construction and Consultation
  // to the first slide, then sort the rest alphabetically.
  const pinnedCategoryValues = ['car', 'bike', 'electronics', 'mobiles', 'events-entertainment', 'real-estate', 'beauty-products', 'home', 'construction-renovation', 'consultation'];
  const mainCategories = categories.filter(cat => ['business', 'service'].includes(cat.value));
  const otherCategories = categories.filter(cat => !['business', 'service', 'other'].includes(cat.value));
  const otherCategory = categories.find(cat => cat.value === 'other');
  const pinnedCategories = pinnedCategoryValues
    .map((v) => otherCategories.find((c) => c.value === v))
    .filter(Boolean) as typeof categories;
  const remainingCategories = otherCategories
    .filter((c) => !pinnedCategoryValues.includes(c.value))
    .sort((a, b) => a.label.localeCompare(b.label));
  categories = [
    ...mainCategories,
    ...pinnedCategories,
    ...remainingCategories,
    otherCategory,
  ].filter(Boolean);
  
  // Debug: Verify categories are sorted correctly (v2.0)
  if (typeof window !== 'undefined') {
    console.log('PostEnquiry v2.0 - Categories sorted:', categories.slice(0, 5).map(c => c.label));
    console.log('Total categories:', categories.length);
  }

  const remainingEnquiries = getRemainingEnquiries();

  // Wipes every answer the user filled on the form tabs. Called only when the
  // user moves forward from the category tab with a different category, so
  // answers typed for the old category can't ride along into the new enquiry
  // and show up on its detail page. Photos, mobile verification and the chosen
  // plan are deliberately left alone — they are not category answers.
  const resetFormAnswers = () => {
    setTitle('');
    setDescription('');
    setBudget('');
    setBudgetOpenToDiscussion(false);
    setLocation('');
    setMapLocation(null);
    setFromLocation('');
    setToLocation('');
    setFromMapLocation(null);
    setToMapLocation(null);
    autoDescPointsRef.current = [];
    setDeadline(null);
    setNotes('');
    setSubcategory('');
    setBloodGroup('');
    setVehicleDetails({ listingType: 'For Sale', type: '', brand: '', model: '', year: '', variant: '', transmission: '', fuelType: '', color: '' });
    setMobileDetails({ brand: '', model: '', ram: '', memory: '' });
    setBicycleDetails({ subcategory: '', brand: '', model: '', year: '', frames: '', parts: '', accessories: '', storage: '', repair: '' });
    setLaptopDetails({ brand: '', model: '', processor: '', storage: '' });
    setLaptopCustom({ model: '', processor: '', storage: '' });
    setCameraDetails({ brand: '', model: '' });
    setCameraCustom({ model: '' });
    setAudioDetails({ brand: '', model: '' });
    setAudioCustom({ brand: '', model: '' });
    setWatchDetails({ brand: '', model: '' });
    setWatchCustom({ brand: '', model: '' });
    setSneakerBrand('');
    setSneakerAudience('Adults');
    setSneakerSize('');
    setJobDirection('');
    setJobSkills('');
    setJobDetails({ experience: '', jobType: '', workMode: '', education: '', stream: '' });
    setEstateDetails({ landArea: '', landUnit: 'Cents', builtUpArea: '', builtUpUnit: 'Sqft', houseArea: '', houseUnit: 'Sqft', houseBhk: '' });
    setEstateType('');
    setEstateDealType('Buy');
    setAccommodationType('');
    setAccommodationGender('');
    setAccommodationPetFriendly('');
    setThriftGender('');
    setThriftType('');
    setThriftItem('');
    setThriftSize('');
    setRepairType('');
    setCleaningTypes([]);
    setLocationSuggestions([]);
    setShowLocationSuggestions(false);
    setErrors({});
  };

  // Handle category selection — only ONE category can be selected at a time
  // (tapping another category replaces the current one; tapping the selected
  // one deselects it).
  const handleCategoryToggle = (categoryValue: string) => {
    // Picking a category only records the choice: nothing is cleared here.
    // The answers are dropped when Next is pressed from this tab with a
    // category that differs from committedCategoryRef.
    setSelectedCategories(prev =>
      prev.includes(categoryValue) ? [] : [categoryValue]
    );
  };

  // AI Location suggestions function
  const generateLocationSuggestions = (input: string) => {
    const commonLocations = [
      // --- States & Union Territories ---
      "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
      "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
      // --- Major Cities ---
      "Mumbai", "Delhi", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Surat", "Pune", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Pimpri-Chinchwad", "Patna", "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad", "Meerut", "Rajkot", "Kalyan-Dombivali", "Vasai-Virar", "Varanasi", "Srinagar", "Aurangabad", "Navi Mumbai", "Solapur", "Vijayawada", "Ranchi", "Chandigarh", "Mysore", "Jodhpur", "Guwahati", "Jabalpur", "Gwalior", "Noida", "Coimbatore", "Kochi", "Bhubaneswar", "Dehradun", "Amritsar", "Allahabad", "Howrah", "Rourkela", "Dhanbad", "Asansol", "Nanded", "Kolhapur", "Ajmer", "Guntur", "Salem", "Warangal", "Udaipur", "Tiruchirappalli", "Kozhikode", "Thrissur", "Alappuzha", "Vellore", "Tirunelveli", "Kollam", "Kottayam", "Palakkad", "Malappuram", "Kannur", "Pathanamthitta", "Ernakulam", "Wayanad", "Idukki",
      // --- Sample Districts/Towns (add more as needed) ---
      "Aligarh", "Ambala", "Bareilly", "Belgaum", "Bhavnagar", "Bilaspur", "Cuttack", "Durgapur", "Gaya", "Gorakhpur", "Hubli", "Jamnagar", "Jhansi", "Kakinada", "Kharagpur", "Kurnool", "Mathura", "Moradabad", "Muzaffarnagar", "Muzaffarpur", "Nellore", "Panipat", "Rohtak", "Saharanpur", "Sangli", "Shimla", "Siliguri", "Tirupati", "Ujjain", "Vellore", "Vijayanagaram", "Yamunanagar",
      // --- Global/Remote/Anywhere ---
      "Anywhere", "Everywhere", "Remote", "Work from Home", "Online", "Virtual", "Global", "International"
    ];
    
    if (!input.trim()) {
      setLocationSuggestions([]);
      return;
    }
    
    const filtered = commonLocations.filter(loc => 
      loc.toLowerCase().includes(input.toLowerCase())
    ).slice(0, 12); // Show up to 12 suggestions
    
    setLocationSuggestions(filtered);
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocation(value);
    // A typed place replaces any earlier map pin so the saved point can never
    // disagree with the location text.
    setMapLocation(null);
    generateLocationSuggestions(value);
    setShowLocationSuggestions(true);
  };

  const selectLocation = (selectedLocation: string) => {
    setLocation(selectedLocation);
    setMapLocation(null);
    setShowLocationSuggestions(false);
    setLocationSuggestions([]);
  };

  // Handle reference image upload (batch, matching CreateListing style)
  const [referenceUploadProgresses, setReferenceUploadProgresses] = useState<number[]>([]);

  const onAddReferenceImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (referenceImageUrls.length >= 5) {
      toast({ title: 'Image limit reached', description: 'You can upload up to 5 images only.', variant: 'destructive' });
      return;
    }
    setUploadingImages(true);
    try {
      const urls: string[] = [];
      const remainingSlots = 5 - referenceImageUrls.length;
      const selectedFiles = Array.from(files).slice(0, remainingSlots);

      // Add placeholder progress entries
      const startIdx = referenceImageUrls.length;
      setReferenceUploadProgresses(prev => [...prev, ...selectedFiles.map(() => 0)]);

      for (let i = 0; i < selectedFiles.length; i++) {
        // Simulate progress
        const progressInterval = setInterval(() => {
          setReferenceUploadProgresses(prev => {
            const next = [...prev];
            const idx = startIdx + i;
            if (next[idx] < 90) next[idx] = next[idx] + Math.floor(Math.random() * 15) + 5;
            return next;
          });
        }, 200);

        const url = await uploadToCloudinaryUnsigned(selectedFiles[i], 2, true);

        clearInterval(progressInterval);
        setReferenceUploadProgresses(prev => {
          const next = [...prev];
          next[startIdx + i] = 100;
          return next;
        });
        urls.push(url);
      }
      if (files.length > selectedFiles.length) {
        toast({ title: 'Only 5 images allowed', description: `Only ${remainingSlots} more image${remainingSlots === 1 ? '' : 's'} could be added — extra selected images were skipped.` });
      }
      setReferenceImageUrls(prev => [...prev, ...urls].slice(0, 5));
      // Clear progress after a short delay
      setTimeout(() => setReferenceUploadProgresses([]), 1000);
    } catch {
      toast({ title: 'Upload failed', description: 'Could not upload one or more images.', variant: 'destructive' });
      setReferenceUploadProgresses([]);
    } finally {
      setUploadingImages(false);
    }
  };

  // Remove reference image
  const removeReferenceImage = (index: number) => {
    setReferenceImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleManualStatusCheck = async () => {
    console.log('🧪 MANUAL TEST: Checking enquiry status...');
    try {
      const enquiryRef = doc(db, "enquiries", submittedEnquiryId);
      const docSnap = await getDoc(enquiryRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log('🧪 MANUAL TEST: Current status:', data.status);
        console.log('🧪 MANUAL TEST: Full data:', data);
        toast({
          title: "Manual Check Complete",
          description: `Status: ${data.status}`,
        });
      } else {
        console.log('🧪 MANUAL TEST: Document not found');
        toast({
          title: "Document Not Found",
          description: "Enquiry document not found in database",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('🧪 MANUAL TEST ERROR:', error);
      toast({
        title: "Check Failed",
        description: "Error checking enquiry status",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent double submission - CRITICAL FIX
    if (loading || isSubmitted) {
      console.warn('⚠️ Submission blocked: Already submitting or already submitted');
      return;
    }
    
    console.log('🚀 FORM SUBMITTED! 🚀');
    console.log('Form submission started');
    console.log('Form data:', { title, description, category, budget, location, deadline, notes });
    console.log('ID images:', { idFrontImage: !!idFrontImage, idBackImage: !!idBackImage });
    console.log('Current loading state:', loading);
    console.log('Current selectedPlan:', selectedPlan);
    
    if (!user) {
      alert('Please sign in to post an enquiry.');
      return;
    }
    
    // Payment required for all enquiries (no free tier)

    // Validate required fields
    if (!title.trim() || !description.trim() || (selectedCategories.length === 0 && !category) || (!isBloodEnquiry && !budget.trim() && !budgetOpenToDiscussion) || !effectiveLocation) {
      alert('Please fill in all required fields (title, description, categories, budget, location).');
      return;
    }

    // Reference images are optional for all enquiries — sellers respond without needing a buyer photo.
    // (Previously required for physical-item categories like cars, bikes, mobiles.)

    // ALL enquiries require ₹10 Razorpay payment before posting
    // handleDirectPayment manages its own loading/error states
    console.log('💳 Opening Razorpay checkout - ₹10 payment required for all enquiries');
    console.log('💳 Plan details:', { id: selectedPlan?.id, name: selectedPlan?.name, price: selectedPlan?.price });
    
    try {
      await handleDirectPayment();
    } catch (error) {
      console.error('❌ Error in handleDirectPayment:', error);
    }
    // Always return — handleDirectPayment creates the enquiry on success
    // and shows error toasts on failure. Never post without payment.
    return;
    
    // PRO PLAN LOGIC - KEPT FOR FUTURE UPDATES
    // If premium option is selected AND user doesn't have Pro remaining, show payment modal first
    // Pro users with remaining enquiries get premium features automatically without payment
    // if (selectedPlan && selectedPlan.price > 0 && !hasProRemaining) {
    //   console.log('💳 Opening payment modal for premium enquiry (Pro depleted or no Pro plan)');
    //   setShowPaymentModal(true);
    //   return; // Don't submit enquiry yet
    // }
    // If Pro user has remaining enquiries, skip payment and proceed directly
    // if (hasProRemaining) {
    //   console.log(`🎯 Pro user with ${proRemainingCount} enquiries remaining - skipping payment, proceeding directly`);
    // }

    // ID images are only needed for non-verified users
    // Trust badge verified users don't need to upload ID
    
    try {
      
      let idFrontUrlFinal = null;
      let idBackUrlFinal = null;
      let idFrontPublicIdFinal = null;
      let idBackPublicIdFinal = null;
      
      // 🚀 CRITICAL FIX: Check for ID upload attempt BEFORE upload processing
      // This ensures trust badge shows even if upload fails silently in production
      const hasIdUploadAttempt = !!(idFrontImage || idBackImage || idFrontUrl || idBackUrl);
      
      // Only process ID upload for non-verified users
      // Check if ID URL is already set (from trust badge verification) or if we need to upload
      if (!isUserVerified && hasIdUploadAttempt) {
        console.log('Starting ID image upload for non-verified user...');
        setIdUploadLoading(true);
        setUploadStage('Uploading ID documents...');
        setUploadProgress(0);
        try {
          // Use existing URL if available (from trust badge verification), otherwise upload the image
          if (idFrontUrl) {
            console.log('Front ID URL already exists, using existing URL');
            idFrontUrlFinal = idFrontUrl; // Use existing URL from state
            setUploadProgress(25);
          } else if (idFrontImage) {
            setUploadStage('Uploading front ID to Cloudinary...');
            setUploadProgress(25);
            const uploadedFront = await uploadToCloudinaryPrivate(idFrontImage);
            idFrontUrlFinal = uploadedFront.url;
            idFrontPublicIdFinal = uploadedFront.publicId;
            console.log('Front ID uploaded to Cloudinary');
          }
          
          // Back image is optional - only upload if provided
          if (idBackUrl) {
            console.log('Back ID URL already exists, using existing URL');
            idBackUrlFinal = idBackUrl; // Use existing URL from state
            setUploadProgress(50);
          } else if (idBackImage) {
            setUploadStage('Uploading back ID to Cloudinary...');
            setUploadProgress(50);
            const uploadedBack = await uploadToCloudinaryPrivate(idBackImage);
            idBackUrlFinal = uploadedBack.url;
            idBackPublicIdFinal = uploadedBack.publicId;
            console.log('Back ID uploaded to Cloudinary');
          }
          
          setUploadProgress(75);
          setUploadStage('ID documents uploaded successfully!');
        } catch (uploadError: any) {
          console.error('Error uploading ID documents:', uploadError);
          const errorMessage = uploadError instanceof Error 
            ? uploadError.message 
            : `Failed to upload ID documents: ${uploadError}`;
          
          setUploadStage(`Upload failed: ${errorMessage}`);
          setIdUploadLoading(false);
          
          // Show user-friendly error toast
          toast({
            title: "Upload Failed 📤",
            description: errorMessage,
            variant: "destructive",
          });
          
          // 🚀 CRITICAL FIX: Don't throw error - continue with enquiry creation
          // Trust badge will still show because hasIdUploadAttempt is true
          // This ensures enquiry is created even if upload fails in production
          console.warn('⚠️ ID upload failed, but continuing with enquiry creation. Trust badge will still show.');
          // DO NOT throw uploadError - let enquiry be created with trust badge
        }
      } else if (isProfileVerified) {
        console.log('User is verified - skipping ID upload');
        setUploadStage('User verified - no ID upload needed');
        setUploadProgress(100);
      } else {
        console.log('No ID images to upload');
        setUploadStage('No ID images provided');
        setUploadProgress(100);
      }
      
      console.log('Now saving to Firestore...');
      setUploadStage('Saving enquiry to database...');
      setUploadProgress(90);
      
      // PRO PLAN AUTO-ENQUIRY LOGIC - KEPT FOR FUTURE UPDATES
      // Determine if this is a Pro auto-enquiry and decrement count
      // let isAutoProEnquiry = false;
      // if (hasProRemaining) {
      //   isAutoProEnquiry = true;
      //   // Decrement Pro count
      //   await decrementProEnquiriesRemaining(user.uid);
      //   // Refresh Pro status and count
      //   const remainingCount = await getProEnquiriesRemaining(user.uid);
      //   const hasRemaining = await hasProEnquiriesRemaining(user.uid);
      //   setProRemainingCount(remainingCount);
      //   setHasProRemaining(hasRemaining);
      //   // Trigger event to refresh Layout component's Pro badge
      //   window.dispatchEvent(new Event('payment-success'));
      // }
      const isAutoProEnquiry = false; // Always false now since Pro is disabled
      
      // Only include government ID fields if they exist
      const enquiryData: any = {
        title: title.trim(),
        description: description.trim(),
        category: selectedCategories.length > 0 ? selectedCategories[0] : 'other', // Primary category (first selected)
        categories: selectedCategories.length > 0 ? selectedCategories : ['other'], // All selected categories
        budget: budget ? parseFloat(budget.replace(/[^\d]/g, '')) : null,
        budgetOpenToDiscussion: !budget && budgetOpenToDiscussion,
        location: effectiveLocation,
        deadline: deadline,
        isUrgent: deadline ? (() => {
          const now = new Date();
          const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
          return diffHours < 72; // Less than 3 days is considered urgent
        })() : false,
        status: selectedPlan && selectedPlan.price > 0 ? "pending_payment" : (isUserVerified ? "live" : "pending"),
        isPremium: isAutoProEnquiry || (selectedPlan ? selectedPlan.price > 0 : false),
        selectedPlanId: isAutoProEnquiry ? 'premium' : (selectedPlan?.id || 'free'), // Pro enquiries get premium features
        selectedPlanPrice: isAutoProEnquiry ? 0 : (selectedPlan?.price || 0), // No charge for Pro auto-enquiries
        isAutoProEnquiry: isAutoProEnquiry, // Flag to identify Pro auto-enquiries
        paymentStatus: selectedPlan && selectedPlan.price > 0 ? "pending" : "completed",
        createdAt: serverTimestamp(),
        userId: user.uid,
        responses: 0,
        likes: 0,
        shares: 0,
        views: 0,
        userLikes: [],
        notes: notes.trim(),
        details: {
          ...(vehicleDetails.type && { vehicleType: vehicleDetails.type }),
          ...(vehicleDetails.brand && { brand: vehicleDetails.brand }),
          ...(vehicleDetails.year && { year: vehicleDetails.year }),
          ...(vehicleDetails.variant && { variant: vehicleDetails.variant }),
          ...(vehicleDetails.transmission && { transmission: vehicleDetails.transmission }),
          ...(vehicleDetails.fuelType && { fuelType: vehicleDetails.fuelType }),
              ...(vehicleDetails.color && { color: vehicleDetails.color }),
          ...(mobileDetails.brand && { mobileBrand: mobileDetails.brand }),
          ...(sneakerBrand && { sneakerBrand }),
          ...((sneakerAudience || sneakerSize || sneakerModel) && { sneakerAudience, ...(sneakerSize && { sneakerSize }), ...(sneakerModel && { sneakerModel }) }),
          ...(mobileDetails.ram && { ram: mobileDetails.ram }),
          ...(mobileDetails.memory && { memory: mobileDetails.memory }),
          ...(jobDirection && { jobDirection }),
          ...(jobSkills.trim() && { skills: jobSkills.trim() }),
          ...(jobDetails.experience && { experience: jobDetails.experience }),
          ...(jobDetails.jobType && { jobType: jobDetails.jobType }),
          ...(jobDetails.workMode && { workMode: jobDetails.workMode }),
          ...(jobDetails.education && { education: jobDetails.education }),
          ...(jobDetails.stream.trim() && { stream: jobDetails.stream.trim() }),
          ...((estateDealType && selectedCategories.includes('real-estate')) && { listingType: estateDealType }),
          ...(accommodationType && { accommodationType }),
          ...(accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType) && { genderPreference: accommodationGender || 'any' }),
          ...(accommodationType && accommodationPetFriendly && { petFriendly: accommodationPetFriendly === 'yes' }),
          ...(repairType && { repairType }),
          ...(subcategory && subcategoryOptions && { subcategory }),
            ...(isTutoring && subcategory && subcategory !== 'Driving Lessons & Training' && tutoringMode && { tutoringMode }),
          ...(isEducation && subcategory === 'Study Abroad & International Education' && studyAbroadCountry && { studyAbroadCountry }),
          ...(isTravel && travelDeparture && { departureDate: travelDeparture.toISOString() }),
          ...(isTravel && travelArrival && { arrivalDate: travelArrival.toISOString() }),
          ...(isTravel && travelPreference && { travelPreference }),
          ...(isTravel && travelPreference === 'Other' && travelPreferenceOther && { travelPreferenceOther }),
          ...(isRouteLocation && fromLocation && { fromLocation }),
          ...(isRouteLocation && toLocation && { toLocation }),
          ...(isRouteLocation && fromMapLocation && { fromMapAddress: fromMapLocation }),
          ...(isRouteLocation && toMapLocation && { toMapAddress: toMapLocation }),
              ...(isCarAccessories && carAccessoryBrand && { brand: carAccessoryBrand }),
              ...(isMotorcycleAccessories && motorcycleAccessoryBrand && { brand: motorcycleAccessoryBrand }),
          ...(diecastType && { diecastType }),
          ...(isPets && petBreed && { petBreed }),
          ...(isPets && petTraining && { petTraining }),
          ...(isBlood && bloodGroup && { bloodGroup }),
          ...(laptopDetails.brand && { laptopBrand: laptopDetails.brand }),
          ...(laptopModelValue && { laptopModel: laptopModelValue }),
          ...(watchBrandValue && { watchBrand: watchBrandValue }),
          ...(watchModelValue && { watchModel: watchModelValue }),
          ...(cameraDetails.brand && { cameraBrand: cameraDetails.brand }),
          ...(cameraModelValue && { cameraModel: cameraModelValue }),
          ...(audioBrandValue && { audioBrand: audioBrandValue }),
          ...(audioModelValue && { audioModel: audioModelValue }),
          ...(laptopProcessorValue && { laptopProcessor: laptopProcessorValue }),
          ...(laptopStorageValue && { laptopStorage: laptopStorageValue }),
          ...(cleaningTypes.length > 0 && { cleaningTypes: cleaningTypes.join(', ') }),
          ...(estateDetails.landArea.trim() && { landArea: `${estateDetails.landArea.trim()} ${estateDetails.landUnit}` }),
          ...(estateDetails.builtUpArea.trim() && { builtUpArea: `${estateDetails.builtUpArea.trim()} ${estateDetails.builtUpUnit}` }),
          ...(estateDetails.houseArea.trim() && { houseArea: `${estateDetails.houseArea.trim()} ${estateDetails.houseUnit}` }),
          ...(estateDetails.houseBhk && { houseBhk: estateDetails.houseBhk }),
        },
        userVerified: isUserVerified, // Pass verification status to AI
        isProfileVerified: isUserVerified,
        // 🛡️ PROTECTED: Trust Badge Fix - userProfileVerified field is REQUIRED for trust badge display in enquiry cards
        // 🚀 CRITICAL FIX: Set immediately based on ID upload attempt, BEFORE upload processing
        // This ensures trust badge ALWAYS shows if ID was uploaded, regardless of upload success/failure
        // DO NOT REMOVE OR MODIFY THIS FIELD - It's checked in Landing.tsx trust badge condition
        userProfileVerified: isUserVerified || hasIdUploadAttempt // Set immediately when ID detected
      };

      // Only add government ID fields if they exist
      // If ID images are uploaded through the form, mark this enquiry as verified
      // 🛡️ PROTECTED: Trust Badge Production Fix - DO NOT REMOVE OR MODIFY
      // This fix ensures trust badge shows even if Cloudinary upload fails silently in production
      
      // 🚀 CRITICAL FIX: Ensure flags are set even if upload failed or returned null
      // This is a safety net to ensure trust badge always shows when ID was attempted
      if (hasIdUploadAttempt) {
        enquiryData.isProfileVerified = true;
        enquiryData.userVerified = true;
        enquiryData.userProfileVerified = true;
        console.log('✅ ID upload detected - trust badge flags set');
      }
      
      // Add ID image URLs if upload succeeded
      if (idFrontUrlFinal || idBackUrlFinal) {
        if (idFrontUrlFinal) {
          enquiryData.idFrontImage = idFrontUrlFinal;
          if (idFrontPublicIdFinal) enquiryData.idFrontImagePublicId = idFrontPublicIdFinal;
        }
        if (idBackUrlFinal) {
          enquiryData.idBackImage = idBackUrlFinal;
          if (idBackPublicIdFinal) enquiryData.idBackImagePublicId = idBackPublicIdFinal;
        }
      }
      
      // Add reference images if any exist
      const validReferenceImages = referenceImageUrls.filter(url => url.trim() !== "");
      if (validReferenceImages.length > 0) {
        enquiryData.referenceImages = validReferenceImages;
      }
      
      console.log('Saving enquiry data:', enquiryData);
      
      // Final check before submission to prevent duplicates
      if (isSubmitted) {
        console.warn('⚠️ Duplicate submission prevented: Already submitted');
        setLoading(false);
        return;
      }
      
      try {
        const enquiryId = await createEnquirySecurely(enquiryData);
        console.log('Enquiry saved successfully with ID:', enquiryId);
        // Notify users who liked this enquiry's categories (non-blocking)
        import('@/services/categoryNotifications').then(({ notifyNewEnquiry }) =>
          notifyNewEnquiry({
            categories: Array.isArray(enquiryData.categories) && enquiryData.categories.length > 0 ? enquiryData.categories : [enquiryData.category],
            authorId: enquiryData.userId,
            title: enquiryData.title,
            targetUrl: `/enquiry/${enquiryId}`,
          })
        ).catch(() => {});
        // AI Match engine (non-blocking)
        matchesForEnquiry({
          id: enquiryId,
          title: enquiryData.title,
          description: enquiryData.description,
          category: enquiryData.category,
          categories: enquiryData.categories,
          budget: String(enquiryData.budget ?? ''),
          location: enquiryData.location,
          userId: enquiryData.userId,
        }).then((matches) => {
          setPostMatches(matches);
          if (matches.length > 0) {
            notifyMatch({ userId: user.uid, side: 'buyer', count: matches.length, topScore: matches[0].score, listingTitle: matches[0].listing?.title, targetUrl: `/sell/listing/${matches[0].listingId}` }).catch(() => {});
          }
        }).catch(() => {});
        // Mark as submitted immediately after successful creation to prevent duplicates
        setIsSubmitted(true);
        setSubmittedEnquiryId(enquiryId);
        setEnquiryStatus('pending');
        setIsEnquiryApproved(false);
        setUploadProgress(100);
        setUploadStage('Enquiry submitted successfully!');
        
        // This code should not be reached for premium enquiries
        // Premium enquiries are handled before this point
        
        // Process through AI approval system for free enquiries
        console.log('🤖 Processing free enquiry through AI approval system...');
        
        try {
          const { enquiryApprovalAI } = await import('@/services/ai/enquiryApproval');
          
          const enquiryForAI = {
            id: enquiryId,
            title: enquiryData.title,
            description: enquiryData.description,
            category: enquiryData.category,
            budget: enquiryData.budget,
            location: enquiryData.location,
            deadline: enquiryData.deadline,
            isPremium: false,
            userId: user.uid,
            createdAt: enquiryData.createdAt
          };
          
          const aiApproved = await enquiryApprovalAI.processEnquiry(enquiryId, enquiryForAI);
          
          if (aiApproved) {
            // AI approved - update status to live
            await updateDoc(doc(db, "enquiries", enquiryId), {
              status: 'live',
              adminNotes: 'AI Approved - High quality enquiry'
            });
            setEnquiryStatus('live');
            setIsEnquiryApproved(true);
            
            console.log('✅ Free enquiry approved by AI');
            
            toast({
              title: "Enquiry Posted Successfully! 🎉",
              description: "Your enquiry is now live and visible to sellers.",
              variant: "default",
            });
          } else {
            // AI rejected or flagged - keep as pending for manual review
            setEnquiryStatus('pending');
            console.log('📋 Free enquiry sent to manual review');
            
            // Check if it was flagged as duplicate
            const enquiryDoc = await getDoc(doc(db, "enquiries", enquiryId));
            const enquiryStatus = enquiryDoc.data();
            
            if (enquiryStatus?.isDuplicate) {
              toast({
                title: "Duplicate Detected",
                description: "Your enquiry appears similar to existing ones. It's under review by our team.",
                variant: "default",
              });
            } else {
              toast({
                title: "Under Review",
                description: "Your enquiry is being reviewed. You'll be notified once it's approved.",
                variant: "default",
              });
            }
          }
          
        } catch (error) {
          console.error('❌ AI processing failed for free enquiry:', error);
          setEnquiryStatus('pending');
          
          toast({
            title: "Enquiry Submitted",
            description: "Your enquiry is being reviewed. You'll be notified once it's approved.",
            variant: "default",
          });
        }
        
        // Wait a moment to show completion
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        incrementEnquiries();
        setIsSubmitted(true);
        
        // DISABLED: Create notification for enquiry submission to prevent flooding
        // try {
        //   await createNotification('enquiry_update', {
        //     title: 'Enquiry Submitted Successfully! 🎉',
        //     message: isUserVerified 
        //       ? 'Your enquiry is now live and visible to sellers!' 
        //       : 'Your enquiry has been submitted and is under review. You will be notified when it goes live!',
        //     priority: 'high',
        //     actionUrl: '/my-enquiries',
        //     actionText: 'View My Enquiries'
        //   });
        // } catch (notificationError) {
        //   console.error('Failed to create notification:', notificationError);
        // }
        
        // 🤖 AI Processing - Skip for verified users, they're already auto-approved
        if (isUserVerified) {
          console.log('✅ Trust Badge User: Enquiry automatically approved and made live!');
          // Auto-navigate verified users to dashboard with buyer mode and focus the new tile.
          setTimeout(() => {
            navigate("/dashboard?mode=buyer", { state: { scrollToEnquiryId: enquiryId } });
          }, 3000);
        } else {
          // Process the enquiry with AI in real-time (non-blocking)
          console.log('🤖 PostEnquiry: Starting AI processing for enquiry:', enquiryId, 'User verified:', isProfileVerified);
          realtimeAI.processEnquirySubmission(enquiryId, enquiryData)
            .then((result) => {
              if (result.success) {
                console.log('✅ AI: Enquiry auto-approved and made live instantly!');
              } else if (result.action === 'flagged') {
                console.log('⏳ AI: Enquiry flagged for manual review');
              } else {
                console.log('❌ AI: Enquiry auto-rejected');
              }
            })
            .catch((error) => {
              console.error('🤖 AI: Error processing enquiry:', error);
              // AI processing failure doesn't affect user experience
            });
        }
        
        // Don't reset form immediately - show verification status first
        // setTitle("");
        // setDescription("");
        // setCategory("");
        // setBudget("");
        // setLocation("");
        // setDeadline(null);
        // setNotes("");
        // setIdFrontImage(null);
        // setIdBackImage(null);
      } catch (dbError) {
        console.error('Error saving to Firestore:', dbError);
        throw new Error(`Failed to save enquiry to database: ${dbError}`);
      }
    } catch (err: any) {
      console.error('Error submitting enquiry:', err);
      alert(`${friendlyError(err, 'Failed to submit your enquiry. Please try again.')}`);
    } finally {
      setLoading(false);
      setIdUploadLoading(false);
      setUploadProgress(0);
      setUploadStage('');
    }
  };

  // Scroll to top when success page is shown
  useEffect(() => {
    if (isSubmitted) {
      window.scrollTo(0, 0);
    }
  }, [isSubmitted]);

  // When posting starts, bring the Posting… spinner into view with only the
  // scroll needed to show it.
  useEffect(() => {
    if (!(loading || paymentCaptured || paymentLoading || idUploadLoading)) return;
    const el = postButtonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.top < 0 || rect.bottom > vh) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, paymentCaptured, paymentLoading, idUploadLoading]);

  // Auth guard — placed after ALL hooks so every render runs the same number
  // of them (see note above).
  if (!user) return notAuth;

  if (isSubmitted || isPreviewSuccess) {
    return (
      <Layout>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
                     <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
            {/* Header Section - Gray Background */}
            <div className="mb-4 sm:mb-6">
              <div className="bg-black rounded-lg p-4 sm:p-6">
                <div className="text-center">
                  <div className="mx-auto p-3 sm:p-4 bg-white/10 rounded-full w-fit mb-3 sm:mb-4">
                    <Rocket className="h-8 w-8 sm:h-12 sm:w-12 text-green-400" />
                  </div>
                  <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
                    Enquiry Sent for Verification
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed px-2">
                    Our AI system will review your enquiry and make it live shortly
                  </p>
                </div>
              </div>
            </div>

            {/* Main Content Card */}
            <Card className="border-2 border-blue-200 shadow-sm rounded-xl sm:rounded-2xl overflow-hidden mb-4 sm:mb-6">
              {/* AI Processing Status - Card Header */}
              <div className="bg-black px-3 sm:px-4 py-3 sm:py-4">
                <div className="flex items-center justify-center gap-2 sm:gap-3">
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-green-500 rounded-full animate-pulse flex-shrink-0"></div>
                  <Bot className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm sm:text-base font-semibold text-white">
                    AI Processing Active
                  </span>
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-green-500 rounded-full animate-pulse flex-shrink-0"></div>
                </div>
              </div>
              
              {/* Card Content */}
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-3 sm:space-y-4 text-center">
                  <div className="space-y-1.5 sm:space-y-2">
                    <p className="text-xs sm:text-sm font-medium text-green-700">
                      Auto-redirect when approved
                    </p>
                    <p className="text-[10px] sm:text-xs text-green-600">
                      Watching for updates every second
                    </p>
                  </div>
                  
                  {/* Privacy Statement */}
                  <div className="pt-3 sm:pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-center gap-2 text-gray-700">
                      <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 flex-shrink-0" />
                      <p className="text-xs sm:text-sm font-medium">
                        Your personal details remain private
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Link to="/enquiries" className="flex-1">
                <Button 
                  variant="default" 
                  className="w-full h-11 sm:h-10 text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white min-h-[44px]"
                >
                  Browse Other Enquiries
                </Button>
              </Link>
              <Link to="/dashboard" className="flex-1">
                <Button 
                  variant="outline" 
                  className="w-full h-11 sm:h-10 text-sm sm:text-base font-semibold border-gray-300 min-h-[44px]"
                >
                  View My Dashboard
                </Button>
              </Link>
            </div>
            
            {/* Debug info */}
            {submittedEnquiryId && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg text-left">
                <p className="text-sm text-gray-700 mb-3 font-semibold">
                  🔍 Debug Information
                </p>
                <div className="space-y-1 text-xs text-gray-600">
                  <p><strong>Enquiry ID:</strong> {submittedEnquiryId}</p>
                  <p><strong>Current Status:</strong> {enquiryStatus}</p>
                  <p><strong>Real-time monitoring:</strong> {submittedEnquiryId ? '✅ Active' : '❌ Inactive'}</p>
                  <p><strong>isSubmitted:</strong> {isSubmitted ? '✅ True' : '❌ False'}</p>
                  <p><strong>isEnquiryApproved:</strong> {isEnquiryApproved ? '✅ True' : '❌ False'}</p>
                </div>
                
                {/* Manual test button */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleManualStatusCheck}
                    className="w-full"
                  >
                    🧪 Manual Status Check
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className={`min-h-screen ${
        !isSubmitted
          ? 'bg-slate-300'
          : 'bg-gradient-to-br from-slate-50 via-white to-slate-50'
      }`}>
        {/* Mobile scroll pill — a short, thin handle on the right edge instead of
            the full-height system scrollbar. */}
        <MobileScrollPill />
        {/* Header - Matching Live Enquiries - Full Width */}
        <div className="bg-[#05070d] text-white py-6 sm:py-12 lg:py-16 relative overflow-visible flex items-center">
          {/* Restrained blue bloom in the top-right corner, like the reference hero. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_130%_at_100%_0%,rgba(47,124,246,0.38),rgba(47,124,246,0.10)_38%,transparent_62%)]"
          />
          {/* Mural doodle filling the whole black header behind the text.
              Absolutely positioned, so the header keeps exactly its height. */}
          <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden text-white/[0.05]">
            <EnquiryHeaderDoodles className="absolute inset-0 h-full w-full" />
          </div>
          {/* Back button — sits in the header's top-left corner, outside the
              centred row, so it can never pull the heading off centre. */}
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              // Inside the wizard: step back a tab (same as the bottom Back
              // button). On the first tab: leave the form.
              if (!isSubmitted && step > 0) {
                goBack();
                return;
              }
              window.history.back();
            }}
            className="absolute left-2 top-2 sm:left-4 sm:top-4 p-2 hover:bg-white/10 rounded-xl transition-colors z-50"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
          </Button>
          {/* Heading row. Every tab carries the same hero lockup: title, a line
              of reassurance and the step bar, all left aligned. */}
          <div className="max-w-4xl mx-auto px-4 sm:px-4 lg:px-8 relative z-10 flex w-full items-center justify-center min-h-[117px] sm:min-h-[44px]">
            {/* One lockup on every tab — left-aligned title, a line of
                reassurance and the step bar underneath — so the header keeps
                exactly the same size and the bar never moves. */}
            <div className="relative w-full max-w-[340px] min-w-0 flex-1 text-left">
              <h1 className="text-[clamp(20px,5.6vw,23px)] font-bold leading-[1.15] tracking-[-0.02em] text-white dashboard-header-no-emoji min-w-0">
                {step === 0 ? (
                  <>Post Your <span className="text-[#2f7cf6]">Enquiry.</span></>
                ) : (
                  <>
                    {currentStepMeta.label}
                    {!/[?.!]$/.test(currentStepMeta.label) && <span className="text-[#2f7cf6]">.</span>}
                  </>
                )}
              </h1>
              <p className="mt-1.5 whitespace-nowrap text-[8.5px] sm:text-[11px] font-normal leading-4 tracking-[-0.01em] text-white/65">
                {step === 0
                  ? "Tell us what you're looking for — and let verified sellers reach out to you."
                  : currentStepMeta.description ?? ''}
              </p>
              {/* Step progress — the bar alone, under the reassurance line.
                  Absolutely placed so the heading and subtitle keep their exact
                  positions and the header keeps its height. */}
              <div className="absolute inset-x-0 top-full mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${((step + 1) / (isBloodEnquiry ? totalSteps - 1 : totalSteps)) * 100}%`,
                    backgroundColor: '#15803d'
                  }}
                />
              </div>
            </div>
          </div>
          </div>

                 <div className={`relative z-10 max-w-7xl mx-auto ${step === 6 ? 'px-0 sm:px-6' : 'px-2 sm:px-6'} lg:px-8 -mt-4 sm:-mt-6 pb-6 sm:pb-8 lg:pb-10`}>
          {/* Success Message - Enhanced Professional Design */}
          {isSubmitted && (
            <Card className="border-2 border-green-200 shadow-lg mb-6 sm:mb-8 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-green-50 to-white overflow-hidden">
              <CardContent className="p-6 sm:p-8 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-5 shadow-lg">
                  <Rocket className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-green-800 mb-2 sm:mb-3">
                  Enquiry Posted Successfully! 🎉
                </h3>
                <p className="text-sm sm:text-base text-green-700 mb-6 sm:mb-7 max-w-md mx-auto">
                  Sent for verification - You'll get notified
                </p>

                {/* AI Match engine: instant matches for this need */}
                {postMatches && postMatches.length > 0 && (
                  <div className="mb-6 max-w-xl mx-auto text-left">
                    <div className="bg-white border-[1.5px] border-black rounded-2xl p-4 shadow-[0_4px_0_0_rgba(0,0,0,0.12)]">
                      <p className="text-xs font-black text-black mb-3 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                        🔥 We already found {postMatches.length} {postMatches.length === 1 ? 'listing' : 'listings'} matching your need
                      </p>
                      <div className="space-y-2">
                        {postMatches.slice(0, 3).map((m) => (
                          <Link
                            key={m.listingId}
                            to={`/sell/listing/${m.listingId}`}
                            className="flex items-center justify-between gap-2 border border-gray-200 rounded-xl px-3 py-2.5 hover:border-black transition-colors bg-gray-50"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-black text-black truncate">{m.listing?.title || 'Listing'}</p>
                              <p className="text-[10px] font-bold text-gray-500 truncate">{m.reasons.slice(0, 2).join(' · ')}</p>
                            </div>
                            <span className={`flex-shrink-0 text-[10px] font-black text-white rounded-full px-2 py-1 ${m.score >= 85 ? 'bg-emerald-600' : 'bg-blue-600'}`}>{m.score}%</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                  <Link to="/dashboard">
                    <Button className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all duration-200">
                      View Dashboard
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsSubmitted(false)}
                    className="border-2 border-green-300 text-green-700 hover:bg-green-50 px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-semibold transition-all duration-200"
                  >
                    Post Another Enquiry
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Main Form - Multi-step wizard (matching sell listing) */}
          {!isSubmitted && (
            <Card className="enq-form relative -top-3 border border-white rounded-3xl !bg-white shadow-[0_20px_44px_-30px_rgba(15,23,42,0.18)] hover:shadow-[0_20px_44px_-30px_rgba(15,23,42,0.18)] overflow-hidden">

                              {/* pt keeps the inputs exactly where they were when the progress
                    bar sat above them; the bar itself now lives under the card. */}
                <CardContent className={`relative ${isDescriptionStep && selectedCategories.includes('real-estate') ? 'pb-10' : 'pb-6'} flex flex-col ${step === 0 ? 'pt-6 sm:pt-7' : 'pt-1 sm:pt-2'}`}>
                {/* The card is left clean: the old doodle watermark that sat
                    behind the form fields has been removed. */}
                {/* Step icon retired by request. What is left is an invisible
                    spacer, trimmed twice now so every tab's title sits a little
                    higher than it did with the icon in place. */}
                <div id="step-top" className="scroll-mt-3">
                  <div aria-hidden="true" className="mx-auto mb-0 h-1 w-1 sm:h-2 sm:w-2" />
                </div>

                {/* No tab carries an in-card headline: the black header names the
                    step, so every tab opens straight on its field. */}


                {/* Step Content */}
                <div key={step} className="enquiry-wizard space-y-4" style={{ animation: animDir === "up" ? "stepSlideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1)" : "stepSlideDown 0.35s cubic-bezier(0.22, 1, 0.36, 1)" }}>

                  {/* Step 0: Title */}
                  {step === 0 && (
                    <div className="relative space-y-3 max-w-xl mx-auto w-full">
                      <p className="flex items-center gap-2 text-[15px] sm:text-base font-semibold text-slate-900 text-left">
                        <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-red-600" />
                        Need
                      </p>
                      <div className="relative">
                      {/* Decorative magnifier inside the field — the input keeps
                          its own value, focus and handlers untouched. */}
                      <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="enquiry-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder=""
                        className="rounded-full h-16 min-h-[48px] w-full !text-[17px] font-bold bg-white border border-slate-200 !border-b-2 !border-b-slate-400 hover:border-slate-300 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-500/10 transition-all duration-200 min-touch pl-12 pr-5 placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px] text-black"
                        maxLength={1000}
                        autoFocus={canAutoFocus()}
                      />
                      {/* Rotating placeholder — dull question lines roll down inside the input box every 3s.
                          Kept in its own small component so its timer does not re-render the form. */}
                      <div className="absolute inset-0 z-10 overflow-hidden pointer-events-none rounded-full" aria-hidden="true">
                        <RotatingHint
                          visible={!title}
                          hints={NEED_HINTS}
                          intervalMs={3000}
                          keyPrefix="need-hint"
                          outClassName="kw-roll-out absolute inset-0 flex items-center justify-start pl-11 pr-5 leading-tight text-[11px] font-semibold text-gray-400"
                          inClassName="kw-roll-down absolute inset-0 flex items-center justify-start pl-11 pr-5 leading-tight text-[11px] font-semibold text-gray-400"
                        />
                      </div>
                      </div>

                      {/* Example needs — quiet, non-interactive chips under the
                          field (plain spans, nothing to click). */}
                                              <div className="enq-chip-marquee pt-0.5">
                        <div className="enq-chip-track flex w-max items-center gap-1 pr-2">
                        {[...EXAMPLE_CHIPS, ...EXAMPLE_CHIPS].map(({ Icon, label }, i) => (
                          <span
                            key={`${label}-${i}`}
                            aria-hidden={i >= EXAMPLE_CHIPS.length ? true : undefined}
                            className="inline-flex h-[26px] select-none items-center gap-1 whitespace-nowrap rounded-full bg-[#eaedf2] px-1.5 text-[9.5px] font-semibold text-slate-900"
                          >
                            <Icon aria-hidden="true" className="h-2.5 w-2.5 flex-shrink-0 text-black" fill="currentColor" strokeWidth={1.4} />
                            {label}
                          </span>
                        ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 1: Category (swipeable horizontal pages) */}
                  {step === 1 && (() => {
                    const filteredCategories = filterCategoriesBySearch(categories, catSearch);
                    // Every category keeps its place in the grid — picking one only
                    // lights it up as selected, it never jumps to the top.
                    const isSearching = catSearch.trim().length > 0;
                    const totalPages = Math.ceil(filteredCategories.length / CATS_PER_PAGE);
                    const pagedCategories = isSearching
                      ? filteredCategories
                      : filteredCategories.slice(catPage * CATS_PER_PAGE, (catPage + 1) * CATS_PER_PAGE);
                    return (
                      <div className="max-w-2xl mx-auto w-full">
                        {/* Search bar */}
                        <div className="mb-4">
                          <div className="relative">
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                              <Search className="h-4 w-4 text-black flex-shrink-0" />
                            </div>
                            <input
                              id="category-search"
                              type="text"
                              value={catSearch}
                              onChange={(e) => { setCatSearch(e.target.value); setCatPage(0); }}
                              placeholder=""
                              className="rounded-full h-16 min-h-[48px] w-full !text-[17px] font-bold bg-white border border-slate-200 !border-b-2 !border-b-slate-400 hover:border-slate-300 focus-visible:border-black focus-visible:border-2 focus:outline-none transition-all duration-200 min-touch pl-12 pr-10 placeholder:text-gray-400 placeholder:font-semibold placeholder:text-[11px] text-black"
                              style={{ paddingLeft: '2.75rem' }}
                            />
                            <div className="absolute inset-0 z-10 overflow-hidden pointer-events-none rounded-full" aria-hidden="true">
                              <RotatingHint
                                visible={!catSearch}
                                hints={CATEGORY_SEARCH_HINTS}
                                intervalMs={3000}
                                keyPrefix="cat-search-hint"
                                outClassName="kw-roll-out absolute inset-0 flex items-center justify-start pl-11 pr-10 leading-tight text-[11px] font-semibold text-gray-900"
                                inClassName="kw-roll-down absolute inset-0 flex items-center justify-start pl-11 pr-10 leading-tight text-[11px] font-semibold text-gray-900"
                              />
                            </div>
                            {catSearch && (
                              <button
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); setCatSearch(''); }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-black transition-colors"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        {/* Category Grid */}
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                          {pagedCategories.map((cat) => {
                            const Icon = categoryIcons[cat.value] ?? LayoutGrid;
                            const selected = selectedCategories.includes(cat.value);
                            const isDisabled = false;
                            const tileImage = categoryTileImages[cat.value];
                            return (
                              <button
                                key={cat.value}
                                type="button"
                                onClick={() => !isDisabled && handleCategoryToggle(cat.value)}
                                className={cn(
                                  'relative overflow-hidden flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 sm:p-4 min-h-[104px] sm:min-h-[118px] text-center transition-all touch-manipulation',
                                  selected
                                    ? 'border-black bg-blue-600 text-white shadow-none'
                                    : isDisabled
                                      ? 'opacity-40 border-black/20 bg-white text-black'
                                      : 'border-black/20 bg-white text-black hover:border-black hover:bg-slate-50 shadow-[0_3px_0_0_rgba(0,0,0,0.08)]'
                                )}
                              >
                                {tileImage && (
                                  <>
                                    {/* Category wallpaper, faded only where the label sits so the title stays readable */}
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 bg-cover bg-center brightness-100 saturate-[0.95]"
                                      style={{ backgroundImage: `url('${tileImage}')` }}
                                    />
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        'pointer-events-none absolute inset-0',
                                        selected
                                          ? 'bg-gradient-to-t from-blue-700 via-blue-600/85 to-blue-600/45'
                                          : CATEGORY_TILE_SCRIM
                                      )}
                                    />
                                  </>
                                )}
                                <div className={cn(
                                  'relative z-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl border',
                                  selected
                                    ? 'border-white/30 bg-white/10'
                                    : tileImage
                                      ? 'border-white/25 bg-white/10 text-white backdrop-blur-[2px]'
                                      : 'border-black/10 bg-slate-50'
                                )}>
                                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />

                                </div>
                                <span className={cn('relative z-10 mt-1 translate-y-1 sm:translate-y-1.5 text-[10px] sm:text-xs font-black leading-tight', tileImage && 'text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]')}>{cat.label}</span>
                                {selected && <Check className="relative z-10 h-4 w-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* No results message */}
                        {isSearching && pagedCategories.length === 0 && (
                          <div className="text-center py-6">
                            <div className="flex flex-col items-center gap-2 mt-2">
                              <span className="text-[11px] font-bold text-black">Please choose</span>
                              {(() => {
                                const Icon = categoryIcons['other'] ?? LayoutGrid;
                                const selected = selectedCategories.includes('other');
                                const isDisabled = false;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => !isDisabled && handleCategoryToggle('other')}
                                    className={cn(
                                      'flex flex-col items-center gap-2 rounded-xl border-2 p-3 sm:p-4 text-center transition-all touch-manipulation',
                                      selected
                                        ? 'border-black bg-blue-600 text-white shadow-none'
                                        : isDisabled
                                          ? 'opacity-40 border-black/20 bg-white text-black'
                                          : 'border-black/20 bg-white text-black hover:border-black hover:bg-slate-50 shadow-[0_3px_0_0_rgba(0,0,0,0.08)]'
                                    )}
                                  >
                                    <div className={cn(
                                      'flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl border',
                                      selected ? 'border-white/30 bg-white/10' : 'border-black/10 bg-slate-50'
                                    )}>
                                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
                                    </div>
                                    <span className="text-[10px] sm:text-xs font-black leading-tight">Other</span>
                                    {selected && <Check className="h-4 w-4 shrink-0" />}
                                  </button>
                                );
                              })()}
                            </div>
                          </div>
                        )}

                        {/* Swipe hint */}
                        {!isSearching && totalPages > 1 && (
                          <p className="text-[8px] text-slate-400 text-center mt-2">
                            Swipe or tap arrows for more categories
                          </p>
                        )}                        {/* Pagination — same quiet Prev / Next pills as the Sell form */}
                        {!isSearching && totalPages > 1 && (
                          <div className="flex items-center justify-center gap-3 mt-4">
                            <button
                              type="button"
                              onClick={() => setCatPage(p => Math.max(0, p - 1))}
                              disabled={catPage === 0}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-black disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" /> Prev
                            </button>
                            <span className="text-[11px] font-bold text-gray-500">{catPage + 1} / {totalPages}</span>
                            <button
                              type="button"
                              onClick={() => setCatPage(p => Math.min(totalPages - 1, p + 1))}
                              disabled={catPage === totalPages - 1}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-black disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                            >
                              Next <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Step 2: Description */}
                  {isDescriptionStep && (
                    <div ref={descriptionStepRef} className="space-y-2 max-w-lg mx-auto w-full">
                      {/* Writing help above the field — the title tab's trust-row
                          rhythm (three solid icons, hairlines, label + note) plus
                          one worked example. Static markup, nothing to click. */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-400 px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        <div className="flex items-stretch justify-between">
                          {[
                            { Icon: FileText, title: 'Include', note: 'Specs, condition' },
                            { Icon: CheckCircle2, title: 'Skip', note: 'No contacts' },
                            { Icon: Sparkles, title: 'Why it helps', note: 'Better matches' },
                          ].map(({ Icon, title, note }, i) => (
                            <Fragment key={title}>
                              {i > 0 && <span aria-hidden="true" className="h-6 w-px flex-shrink-0 self-center bg-slate-200" />}
                              <div className="flex min-w-0 flex-1 items-center justify-start gap-1 px-0.5">
                                <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black" fill="currentColor" strokeWidth={1.2} />
                                <span className="min-w-0 text-left">
                                  <span className="block truncate whitespace-nowrap text-[9px] font-semibold leading-[1.15] text-black">{title}</span>
                                  <span className="block truncate whitespace-nowrap text-[7.5px] font-normal leading-[1.15] text-black">{note}</span>
                                </span>
                              </div>
                            </Fragment>
                          ))}
                        </div>
                        <p className="mt-2.5 border-t border-white/40 pt-2 text-[9.5px] leading-snug text-white">
                          <span className="font-semibold text-white">Example: </span>
                          <span className="italic">“{getDescriptionExample(selectedCategories, subcategory)}”</span>
                        </p>
                      </div>


                      {/* 'Need' floating label above the title input (step 1) is handled on the title step; here it refers to the enquiry itself */}
                      {/* Job direction — To hire / To apply in the same pill the
                          toggle used, so the control keeps its size. */}
                      {isJobEnquiry(selectedCategories, category) && (
                        <div className="mb-4 flex justify-center">
                          {/* When no direction is picked yet this pill is the only
                              pick on the tab, so it spans the full width; choosing
                              a direction reveals the job details below and the pill
                              shrinks back to its compact size. */}
                          <div className={`relative flex items-center bg-white rounded-full p-1 sm:p-1.5 border border-black shadow-[0_4px_0_0_rgba(0,0,0,0.15)] ${jobDirection ? 'inline-flex' : 'w-full'}`}>
                            <select
                              aria-label="Job direction"
                              value={jobDirection}
                              onChange={(e) => {
                                const v = e.target.value as 'hiring' | 'seeking' | '';
                                setJobDirection(v);
                                // Applying starts with a clean slate: the hiring-side
                                // picks and typed details are dropped.
                                if (v === 'seeking') {
                                  setJobDetails({ experience: '', jobType: '', workMode: '', education: '', stream: '' });
                                  setJobSkills('');
                                }
                              }}
                              className={`job-direction-pill appearance-none rounded-full pl-5 pr-11 py-2.5 text-xs font-black text-center [text-align-last:center] focus:outline-none focus:ring-1 focus:ring-black ${jobDirection ? 'job-direction-on text-white' : 'w-full text-black'}`}
                            >
                              <option value="">To hire / To apply</option>
                              <option value="hiring">To hire</option>
                              <option value="seeking">To apply</option>
                            </select>
                            <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                          </div>
                        </div>
                      )}
                      {/* Job details — education, stream, experience, job type and
                          skills: the same set and the same pill styling the Sell
                          form's Jobs category uses, worded for the direction. */}
                      {isJobEnquiry(selectedCategories, category) && jobDirection && (() => {
                        const isHiring = jobDirection === 'hiring';
                        const box = "w-full appearance-none !rounded-2xl !h-12 sm:!h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200";
                        const filledBox = "!text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none";
                        const selCls = (val: string) => `${box} ${val ? `text-[11px] sm:text-xs ${filledBox}` : 'text-[11px] font-semibold text-gray-900'}`;
                        const schoolLevel = ['10th pass', '12th pass'].includes(jobDetails.education);
                        return (
                          <div className="mb-8 space-y-3">
                            <div className="relative">
                              <select
                                value={jobDetails.education}
                                onChange={(e) => setJobDetails(v => ({ ...v, education: e.target.value, stream: ['10th pass', '12th pass'].includes(e.target.value) ? '' : v.stream }))}
                                className={selCls(jobDetails.education)}
                              >
                                <option value="">{isHiring ? 'Education needed' : 'Your education'}</option>
                                {['10th pass', '12th pass', 'ITI', 'Diploma', 'Graduate', 'Post Graduate', 'PhD', 'Other'].map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                            {!!jobDetails.education && !schoolLevel && (
                              <div className="relative">
                                <Input
                                  type="text"
                                  maxLength={35}
                                  value={jobDetails.stream}
                                  onChange={(e) => setJobDetails(v => ({ ...v, stream: e.target.value.slice(0, 35) }))}
                                  placeholder="Stream — e.g., B.Tech CSE"
                                  className={`${box} placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px] ${jobDetails.stream ? `text-[11px] sm:text-xs ${filledBox}` : 'text-[11px] font-semibold text-gray-900'}`}
                                />
                              </div>
                            )}
                            <div className="relative">
                              <select
                                value={jobDetails.experience}
                                onChange={(e) => setJobDetails(v => ({ ...v, experience: e.target.value }))}
                                className={selCls(jobDetails.experience)}
                              >
                                <option value="">{isHiring ? 'Experience needed' : 'Your experience'}</option>
                                {['Fresher', '0-1 year', '1-3 years', '3-5 years', '5-10 years', '10+ years'].map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                            <div className="relative">
                              <select
                                value={jobDetails.jobType}
                                onChange={(e) => setJobDetails(v => ({ ...v, jobType: e.target.value }))}
                                className={selCls(jobDetails.jobType)}
                              >
                                <option value="">{isHiring ? 'Job type' : 'Job type you suggest'}</option>
                                {['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'].map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                            <Input
                              type="text"
                              maxLength={80}
                              value={jobSkills}
                              onChange={(e) => setJobSkills(e.target.value)}
                              placeholder={isHiring ? 'Skills required' : 'Your skills'}
                              className={`${box} skills-hint !py-0 !text-[11px] ${jobSkills ? filledBox : 'font-semibold text-gray-900'}`}
                            />
                          </div>
                        );
                      })()}
                      {/* Accommodation details — subtype dropdown + gender preference (accommodations category only) */}
                      {isAccom && (
                        <div className="mb-4">
                          <div className="relative" data-no-hug="stay-type">
                          <select
                            aria-label="Stay type"
                            value={accommodationType}
                            onChange={(e) => {
                              setAccommodationType(e.target.value);
                              // Reset gender when switching to a subtype where it doesn't apply
                              if (!GENDER_RELEVANT_ACCOMMODATION_TYPES.has(e.target.value)) setAccommodationGender('any');
                            }}
                            className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-4 ${!accommodationType ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none'}`}
                          >
                            <option value="">Stay type</option>
                            {ACCOMMODATION_SUBTYPES.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                          </div>
                          <div className="h-3" aria-hidden="true" />
                          {/* Gender preference — shared-living subtypes only, a
                              dropdown like the stay type above it: Any / Male
                              only / Female only / Mixed. */}
                          {accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType) && (
                            <div className="mt-3">
                              <div className="relative" data-no-hug="gender">
                                <select
                                  aria-label="Gender preference"
                                  value={accommodationGender}
                                  onChange={(e) => setAccommodationGender(e.target.value as 'any' | 'male' | 'female' | 'mixed')}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-10 ${accommodationGender ? 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none' : 'text-[11px] font-semibold text-gray-900'}`}
                                >
                                  <option value="" className="bg-white text-black">Gender</option>
                                  {ACCOMMODATION_GENDER_OPTIONS.map(({ value, label }) => (
                                    <option key={value} value={value} className="bg-white text-black">{label}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                              </div>
                              <div className="h-3" aria-hidden="true" />
                            </div>
                          )}
                          {/* Pets allowed — Yes / No, shown for every stay type.
                              It sits straight under the staying pick, using only
                              the spacer above it, so the two dropdowns read as one
                              pair instead of drifting apart. */}
                          <div className="mt-0">
                            <div className="relative" data-no-hug="pet-friendly">
                              <select
                                aria-label="Pet friendly"
                                value={accommodationPetFriendly}
                                onChange={(e) => setAccommodationPetFriendly(e.target.value as '' | 'yes' | 'no')}
                                className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-10 ${!accommodationPetFriendly ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none'}`}
                              >
                                <option value="">Pet friendly</option>
                                <option value="yes" className="bg-white text-black">Yes</option>
                                <option value="no" className="bg-white text-black">No</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                            <div className="h-3" aria-hidden="true" />
                          </div>
                        </div>
                      )}
                      {/* Cleaning services — multi-select cleaning types (cleaning-services category) */}
                      {isCleaning && (
                        <div className="mb-4">
                          {/* Native dropdown that adds each pick to a chip list, so
                              several cleaning types can be chosen in one field. */}
                          <div className="relative">
                            <select
                              value=""
                              onChange={(e) => {
                                const v = e.target.value;
                                if (!v) return;
                                setCleaningTypes((prev) => (prev.includes(v) ? prev : [...prev, v]));
                              }}
                              className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-9 text-[11px] font-semibold text-gray-900 ${cleaningTypes.length > 0 ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none !text-white' : ''}`}
                              >
                                <option value="">Add cleaning type</option>
                                {[...CLEANING_SERVICE_TYPES, 'All cleaning', 'Other'].map((t) => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                            <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${cleaningTypes.length > 0 ? 'text-white' : 'text-gray-800'}`} />
                          </div>
                          {cleaningTypes.length > 0 && (
                            <div ref={cleaningChipsRef}
                            className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                              {cleaningTypes.map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setCleaningTypes((prev) => prev.filter((v) => v !== t))}
                                  className="inline-flex shrink-0 !min-h-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-gray-800"
                                >
                                  {t}
                                  <X className="h-2.5 w-2.5" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {/* Repair services — service-type dropdown above the description (repair-services / service category) */}
                      {(selectedCategories.includes('service') || category === 'service') && (() => {
                        const REPAIR_TYPES = REPAIR_SERVICE_TYPES;
                        return (
                          <div className="relative mb-4">
                            <select
                              value={repairType}
                              onChange={(e) => setRepairType(e.target.value)}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!repairType ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none'}`}
                            >
                              <option value="">Select</option>
                              {sortAlpha(REPAIR_TYPES).map((t) => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                          </div>
                        );
                      })()}
                      {/* Laptop details — brand -> model -> processor -> storage.
                          Each dropdown only offers what the pick above it comes in,
                          and every list ends with "Other" for anything unlisted. */}
                      {isLaptop && (
                        <div className="mb-4">
                          <div className="grid grid-cols-2 gap-3">
                            {([
                              { key: 'brand' as const, placeholder: 'Brand', value: laptopDetails.brand, options: LAPTOP_BRAND_OPTIONS, disabled: false },
                              { key: 'model' as const, placeholder: 'Model', value: laptopDetails.model, options: laptopModelOptions, disabled: !laptopDetails.brand },
                              { key: 'processor' as const, placeholder: 'Processor', value: laptopDetails.processor, options: laptopProcessors, disabled: !laptopDetails.brand },
                              { key: 'storage' as const, placeholder: 'Storage', value: laptopDetails.storage, options: laptopStorageOptions, disabled: !laptopModelValue },
                            ]).map((field) => (
                              <div key={field.key} className="relative min-w-0">
                                <select
                                  value={field.value}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (field.key === 'brand') {
                                      setLaptopDetails({ brand: v, model: '', processor: '', storage: '' });
                                      setLaptopCustom({ model: '', processor: '', storage: '' });
                                    } else if (field.key === 'model') setLaptopDetails((prev) => ({ ...prev, model: v, storage: '' }));
                                    else if (field.key === 'processor') setLaptopDetails((prev) => ({ ...prev, processor: v }));
                                    else setLaptopDetails((prev) => ({ ...prev, storage: v }));
                                  }}
                                  disabled={field.disabled}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border border-black focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 pl-4 pr-9 disabled:shadow-none ${!field.value ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs text-black'} ${field.disabled ? 'bg-slate-100' : 'bg-white'}${field.value ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Cancel</option>
                                  {sortAlpha(field.options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                {/* Empty box: the list's top entry is "Cancel", but the
                                    box itself keeps naming the field. */}
                                {!field.value && (
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-900 pointer-events-none">
                                    {field.placeholder}
                                  </span>
                                )}
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                          </div>
                          {/* Anything the list does not cover is typed in here */}
                          {laptopDetails.model === LAPTOP_OTHER && (
                            <Input
                              value={laptopCustom.model}
                              onChange={(e) => setLaptopCustom((c) => ({ ...c, model: e.target.value }))}
                              placeholder="Exact model name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                          {laptopDetails.processor === LAPTOP_OTHER && (
                            <Input
                              value={laptopCustom.processor}
                              onChange={(e) => setLaptopCustom((c) => ({ ...c, processor: e.target.value }))}
                              placeholder="Exact processor (e.g., Intel Core i5-13500H)"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                          {laptopDetails.storage === LAPTOP_OTHER && (
                            <Input
                              value={laptopCustom.storage}
                              onChange={(e) => setLaptopCustom((c) => ({ ...c, storage: e.target.value }))}
                              placeholder="Exact storage (e.g., 3 TB)"
                              maxLength={20}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                        </div>
                      )}
                      {/* Watch details — brand -> model, same cascade as laptops.
                          The model list only ever shows models that brand makes. */}
                      {isWatch && (
                        <div className="mb-4">
                          <div className="grid grid-cols-2 gap-3">
                            {([
                              { key: 'brand' as const, placeholder: 'Brand', value: watchDetails.brand, options: watchBrandOptions, disabled: false },
                              { key: 'model' as const, placeholder: 'Model', value: watchDetails.model, options: watchModelOptions, disabled: !watchDetails.brand },
                            ]).map((field) => (
                              <div key={field.key} className="relative min-w-0">
                                <select
                                  value={field.value}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (field.key === 'brand') {
                                      setWatchDetails({ brand: v, model: '' });
                                      setWatchCustom({ brand: '', model: '' });
                                    } else setWatchDetails((prev) => ({ ...prev, model: v }));
                                  }}
                                  disabled={field.disabled}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border border-black focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 pl-4 pr-9 disabled:shadow-none ${!field.value ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs text-black'} ${field.disabled ? 'bg-slate-100' : 'bg-white'}${(field.value) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Cancel</option>
                                  {sortAlpha(field.options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                {!field.value && (
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-900 pointer-events-none">
                                    {field.placeholder}
                                  </span>
                                )}
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                          </div>
                          {watchDetails.brand === WATCH_OTHER && (
                            <Input
                              value={watchCustom.brand}
                              onChange={(e) => setWatchCustom((c) => ({ ...c, brand: e.target.value }))}
                              placeholder="Exact brand name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                          {watchDetails.model === WATCH_OTHER && (
                            <Input
                              value={watchCustom.model}
                              onChange={(e) => setWatchCustom({ model: e.target.value })}
                              placeholder="Exact model name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                        </div>
                      )}
                      {/* Camera details — brand -> model, same cascade as laptops. */}
                      {isCamera && (
                        <div className="mb-4">
                          <div className="grid grid-cols-2 gap-3">
                            {([
                              { key: 'brand' as const, placeholder: 'Brand', value: cameraDetails.brand, options: CAMERA_BRAND_OPTIONS, disabled: false },
                              { key: 'model' as const, placeholder: 'Model', value: cameraDetails.model, options: cameraModelOptions, disabled: !cameraDetails.brand },
                            ]).map((field) => (
                              <div key={field.key} className="relative min-w-0">
                                <select
                                  value={field.value}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (field.key === 'brand') {
                                      setCameraDetails({ brand: v, model: '' });
                                      setCameraCustom({ model: '' });
                                    } else setCameraDetails((prev) => ({ ...prev, model: v }));
                                  }}
                                  disabled={field.disabled}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border border-black focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 pl-4 pr-9 disabled:shadow-none ${!field.value ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs text-black'} ${field.disabled ? 'bg-slate-100' : 'bg-white'}${(field.value) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Cancel</option>
                                  {sortAlpha(field.options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                {!field.value && (
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-900 pointer-events-none">
                                    {field.placeholder}
                                  </span>
                                )}
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                          </div>
                          {cameraDetails.model === CAMERA_OTHER && (
                            <Input
                              value={cameraCustom.model}
                              onChange={(e) => setCameraCustom({ model: e.target.value })}
                              placeholder="Exact model name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                        </div>
                      )}
                      {/* Audio & Headphones details — brand -> model, same cascade as cameras. */}
                      {isAudio && (
                        <div className="mb-4">
                          <div className="grid grid-cols-2 gap-3">
                            {([
                              { key: 'brand' as const, placeholder: 'Brand', value: audioDetails.brand, options: AUDIO_BRAND_OPTIONS, disabled: false },
                              { key: 'model' as const, placeholder: 'Model', value: audioDetails.model, options: audioModelOptions, disabled: !audioDetails.brand },
                            ]).map((field) => (
                              <div key={field.key} className="relative min-w-0">
                                <select
                                  value={field.value}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (field.key === 'brand') {
                                      setAudioDetails({ brand: v, model: '' });
                                      setAudioCustom((c) => ({ ...c, model: '' }));
                                    } else setAudioDetails((prev) => ({ ...prev, model: v }));
                                  }}
                                  disabled={field.disabled}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border border-black focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 pl-4 pr-9 disabled:shadow-none ${!field.value ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs text-black'} ${field.disabled ? 'bg-slate-100' : 'bg-white'}${(field.value) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value=""></option>
                                  {sortAlpha(field.options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                {!field.value && (
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-900 pointer-events-none">
                                    {field.placeholder}
                                  </span>
                                )}
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                          </div>
                          {audioDetails.brand === AUDIO_OTHER && (
                            <Input
                              value={audioCustom.brand}
                              onChange={(e) => setAudioCustom((c) => ({ ...c, brand: e.target.value }))}
                              placeholder="Exact brand name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                          {audioDetails.model === AUDIO_OTHER && (
                            <Input
                              value={audioCustom.model}
                              onChange={(e) => setAudioCustom((c) => ({ ...c, model: e.target.value }))}
                              placeholder="Exact model name"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 mt-3 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                        </div>
                      )}
                      {/* Pets — training is its own pick and comes first, before the
                          pet type it applies to. */}
                      {isPets && (
                        <div className="mb-4">
                          <div className="relative">
                            <select
                              id="enquiry-pet-training"
                              aria-label="Choose training"
                              value={petTraining}
                              onChange={(e) => setPetTraining(e.target.value)}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${petTraining
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                            >
                              <option value="">Trainings</option>
                              {sortAlpha(PET_TRAINING_OPTIONS).map((t) => (
                                <option key={t} value={t} className="bg-white text-black">{t}</option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${petTraining ? 'bg-white text-black' : 'bg-black text-white'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>
                        </div>
                      )}
                      {/* Blood: the group the enquiry is for, picked on the
                          Description step. Stored as details.bloodGroup. */}
                      {isBlood && (
                        <div className="mb-4">
                          <div className="relative">
                            <select
                              id="enquiry-blood-group"
                              aria-label="Choose a blood group"
                              value={bloodGroup}
                              onChange={(e) => {
                                const group = e.target.value;
                                setBloodGroup(group);
                                // The pick names the enquiry — "Need A+ blood type".
                                setTitle(group ? `Need ${group} blood type` : '');
                                // And writes the requirement into the description box;
                                // anything the buyer typed there is left alone.
                                const line = group ? `Needed ${group} blood type` : '';
                                setDescription((prev) =>
                                  !prev.trim() || prev.trim() === 'Need' || /^Needed .+ blood type$/.test(prev.trim()) ? line : prev
                                );
                              }}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${bloodGroup
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                            >
                              <option value="">Blood group</option>
                              {BLOOD_GROUPS.map((g) => (
                                <option key={g} value={g} className="bg-white text-black">{g}</option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${bloodGroup ? 'bg-white text-black' : 'bg-black text-white'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>
                        </div>
                      )}
                      {/* Subcategory — Electronics / Agriculture (description step).
                          Bicycles skip it: their own "Bicycle type" picker below
                          already carries the same list and drives brand/model. */}
                      {subcategoryOptions && !isBicycles && (
                        <div className="mb-4 space-y-1">
                          <div className="relative flex-1">
                            <select
                              id="enquiry-subcategory"
                              aria-label="Choose a type"
                              value={subcategory}
                              onChange={(e) => {
                                setSubcategory(e.target.value);
                                setTutoringMode('');
                                setStudyAbroadCountry('');
                                // A new pet type owns a different breed list. Training
                                // stands on its own, so it is left alone.
                                setPetBreed('');
                                // Only the die-cast subcategory has a type list.
                                setDiecastType('');
                              }}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${subcategory
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                            >
                              <option value="">{isPets ? 'Pets' : 'Select'}</option>
                              {sortAlpha(subcategoryOptions).map((s) => (
                                <option key={s} value={s} className="bg-white text-black">{s}</option>
                              ))}
                            </select>
                            {/* Soft round handle on the right — hints that the pill opens a list */}
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${subcategory ? 'bg-white text-black' : 'bg-black text-white'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>

                          {isEducation && subcategory === 'Study Abroad & International Education' && (
                            <div className="relative flex-1">
                              <select
                                id="enquiry-study-abroad-country"
                                aria-label="Country"
                                value={studyAbroadCountry}
                                onChange={(e) => setStudyAbroadCountry(e.target.value)}
                                className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${studyAbroadCountry
                                  ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                  : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                              >
                                <option value="">Country</option>
                                {STUDY_ABROAD_COUNTRIES.map((c) => (
                                  <option key={c} value={c} className="bg-white text-black">{getCountryFlag(c) ? `${getCountryFlag(c)} ${c}` : c}</option>
                                ))}
                              </select>
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${studyAbroadCountry ? 'bg-white text-black' : 'bg-black text-white'}`}
                              >
                                <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                              </span>
                            </div>
                          )}

                          {isTutoring && subcategory && subcategory !== 'Driving Lessons & Training' && (
                            <div className="mb-4 space-y-1">
                              <div className="relative flex-1">
                                <select
                                  id="enquiry-tutoring-mode"
                                  aria-label="Choose a mode"
                                  value={tutoringMode}
                                  onChange={(e) => setTutoringMode(e.target.value)}
                                  className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${tutoringMode
                                    ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                    : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                                >
                                  <option value="">Mode</option>
                                  {['Online', 'Offline', 'Both'].map((m) => (
                                    <option key={m} value={m} className="bg-white text-black">{m}</option>
                                  ))}
                                </select>
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${tutoringMode ? 'bg-white text-black' : 'bg-black text-white'}`}
                                >
                                  <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                                </span>
                              </div>
                            </div>
                          )}

                          {(isCarAccessories || isMotorcycleAccessories) && (
                            <div className="relative flex-1">
                              <select
                                value={isCarAccessories ? carAccessoryBrand : motorcycleAccessoryBrand}
                                onChange={(e) => isCarAccessories ? setCarAccessoryBrand(e.target.value) : setMotorcycleAccessoryBrand(e.target.value)}
                                className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${(isCarAccessories ? carAccessoryBrand : motorcycleAccessoryBrand)
                                  ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                  : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                              >
                                <option value="">{isCarAccessories ? 'Car Brand' : 'Bike Brand'}</option>
                                {(isCarAccessories ? CAR_BRANDS : BIKE_BRANDS).filter(b => b !== 'Other').map((b) => (
                                  <option key={b} value={b} className="bg-white text-black">{b}</option>
                                ))}
                                <option value="Other" className="bg-white text-black">Other</option>
                              </select>
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${(isCarAccessories ? carAccessoryBrand : motorcycleAccessoryBrand) ? 'bg-white text-black' : 'bg-black text-white'}`}
                              >
                                <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      {/* Travel — departure and arrival dates and travel preference once a subcategory is picked. */}
                      {isTravel && (
                        <div className="mb-12 space-y-2">
                          <div className="relative">
                            <select
                              id="enquiry-travel-preference"
                              aria-label="Travel preference"
                              value={travelPreference}
                              onChange={(e) => {
                                setTravelPreference(e.target.value);
                                if (e.target.value !== 'Other') setTravelPreferenceOther('');
                              }}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${travelPreference
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-black bg-black text-xs sm:text-sm font-bold text-white hover:bg-gray-900 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-white/20'}`}
                            >
                              <option value="">Travel preference</option>
                              {['Air', 'Bus', 'Cruiser', 'Railway', 'Rented car', 'Ship', 'Taxi', 'Other'].map((p) => (
                                <option key={p} value={p} className="bg-white text-black">{p}</option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${travelPreference ? 'bg-white text-black' : 'bg-white text-black'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>
                          {travelPreference === 'Other' && (
                            <Input
                              value={travelPreferenceOther}
                              onChange={(e) => setTravelPreferenceOther(e.target.value)}
                              placeholder="Specify other preference"
                              maxLength={60}
                              className="w-full rounded-[12px] h-12 sm:h-14 text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                            />
                          )}
                          <div className="grid grid-cols-2 gap-2 sm:gap-3">
                            <TravelDateField
                              label="Departure"
                              value={travelDeparture}
                              onChange={(d) => {
                                setTravelDeparture(d);
                                if (d && travelArrival && travelArrival < d) setTravelArrival(null);
                              }}
                            />
                            <TravelDateField
                              label="Return"
                              value={travelArrival}
                              minDate={travelDeparture}
                              onChange={setTravelArrival}
                            />
                          </div>
                        </div>
                      )}
                      {isTravel && <div className="h-6 sm:h-8" aria-hidden="true" />}
                      {/* Pets — breed follows the picked pet type (Dog → dog breeds,
                          Cat → cat breeds). */}
                      {isPets && subcategory && petBreedsFor(subcategory).length > 0 && (
                        <div className="mb-4">
                          <div className="relative">
                            <select
                              id="enquiry-pet-breed"
                              aria-label={subcategory === 'Pet Food & Supplies' ? 'Choose a supply type' : 'Choose a breed'}
                              value={petBreed}
                              onChange={(e) => setPetBreed(e.target.value)}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${petBreed
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                            >
                              <option value="">
                                {subcategory === 'Pet Food & Supplies' ? 'Supply type' : subcategory === 'Fish' ? 'Fish type' : subcategory === 'Bird' ? 'Bird species' : 'Breed'}
                              </option>
                              {petBreedsFor(subcategory).map((b) => (
                                <option key={b} value={b} className="bg-white text-black">{b}</option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${petBreed ? 'bg-white text-black' : 'bg-black text-white'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>
                        </div>
                      )}
                      {/* Die-cast & scale models — the type list belongs to the
                          Collectibles subcategory "Die-Cast Models & Miniatures". */}
                      {isCollectibles && subcategory === DIECAST_MODELS_SUBCATEGORY && (
                        <div className="mb-4">
                          <div className="relative">
                            <select
                              id="enquiry-diecast-type"
                              aria-label="Choose a die-cast or scale-model type"
                              value={diecastType}
                              onChange={(e) => setDiecastType(e.target.value)}
                              className={`w-full appearance-none rounded-full h-12 sm:h-14 pl-5 pr-14 text-left border-2 transition-all duration-200 focus:outline-none ${diecastType
                                ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-sm sm:text-base font-bold text-white focus-visible:ring-3 focus-visible:ring-white/50'
                                : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 text-xs sm:text-sm font-bold text-slate-900 hover:border-slate-300 hover:to-slate-100 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15'}`}
                            >
                              <option value="">Select type</option>
                              {sortAlpha(DIECAST_MODEL_TYPES).map((t) => (
                                <option key={t} value={t} className="bg-white text-black">{t}</option>
                              ))}
                            </select>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute right-2 top-1/2 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full transition-colors duration-200 ${diecastType ? 'bg-white text-black' : 'bg-black text-white'}`}
                            >
                              <ChevronDown className="chev-badge h-4 w-4" strokeWidth={2.5} />
                            </span>
                          </div>
                        </div>
                      )}
                      {/* Vehicle details — brand/year/variant above the description when a vehicle category is selected */}
                      {(() => {
                        const isCarLike = selectedCategories.some(c => ['car', 'automobile', 'vehicles'].includes(c));
                        const isBike = selectedCategories.includes('bike');
                        const isBikeOnly = isBike && !isCarLike;
                        // Car keeps a free-text trim (VXI, ZXI); the generic Vehicles / truck
                        // categories get the body-type picker instead.
                        const isCar = selectedCategories.includes('car');
                        // Cars cascade: the model list belongs to the picked brand, the
                        // variant list belongs to that brand + model pair.
                        const carModelOptions = vehicleDetails.brand && vehicleDetails.brand !== 'Other'
                          ? getCarModels(vehicleDetails.brand)
                          : [];
                        const carVariantOptions = vehicleDetails.brand && vehicleDetails.model && vehicleDetails.model !== 'Other'
                          ? getCarVariants(vehicleDetails.brand, vehicleDetails.model)
                          : [];
                        // Bikes cascade too: only the maker's own models are listed.
                        const bikeModelOptions = vehicleDetails.brand && vehicleDetails.brand !== 'Other'
                          ? getBikeModels(vehicleDetails.brand)
                          : [];
                        const isTruckLike = !isCar && selectedCategories.some(c => ['automobile', 'vehicles'].includes(c));
                        if (!isCarLike && !isBike) return null;
                        // Brand sits first for Car/Motorcycle and last for Vehicles, so it is
                        // built once and placed by the field order below.
                        // A picked brand shows its logo in the dropdown instead of the
                        // name — a motorcycle's own mark, never the car's.
                        const pickedBrandLogo = vehicleDetails.brand && vehicleDetails.brand !== 'Other'
                          ? (isBike ? getBikeBrandLogoUrl(vehicleDetails.brand) : getCarBrandLogoUrl(vehicleDetails.brand))
                          : null;
                        const brandField = (
                          <div className="flex-1 min-w-0">
                            <div className="relative">
                              <select
                                value={vehicleDetails.brand}
                                onChange={(e) => setVehicleDetails(v => ({ ...v, brand: e.target.value, model: '', variant: '', transmission: '', fuelType: '', color: '' }))}
                                className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.brand ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.brand) ? ` !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 ${pickedBrandLogo ? '!text-transparent' : '!text-white'} !border-blue-700 !shadow-none` : ''}`}
                              >
                                <option value="">Brand</option>
                                {(isBikeOnly
                                  ? BIKE_BRANDS.filter(b => b !== 'Other')
                                  : isCar
                                    ? CAR_BRANDS.filter(b => b !== 'Other')
                                    : isTruckLike
                                      ? getVehicleBrandsForType(vehicleDetails.type).filter(b => b !== 'Other')
                                      : VEHICLE_BRANDS.filter(b => b !== 'Other')).map((b) => (
                                  <option key={b} value={b}>{b}</option>
                                ))}
                                <option value="Other">Other</option>
                              </select>
                              {pickedBrandLogo && (
                                <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pr-8">
                                  {/* White backing so dark marks (Maserati, Lamborghini, Aston Martin) read on the blue pill. */}
                                  <span className="flex h-8 max-w-[78%] items-center justify-center rounded-full bg-white px-2">
                                    <img
                                      decoding="async"
                                      src={pickedBrandLogo}
                                      alt=""
                                      loading="lazy"
                                      className="h-6 w-auto max-w-full object-contain"
                                    />
                                  </span>
                                </span>
                              )}
                              <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${vehicleDetails.brand ? 'text-white' : 'text-gray-500'}`} />
                            </div>
                            <div className="h-3">
                            </div>
                          </div>
                        );
                        const yearField = (
                          <div className={`min-w-0 ${isBike && !isCarLike ? 'basis-full flex justify-center' : 'flex-1'}`}>
                            {/* The wrapper carries the width, so the box is exactly as
                                big as a 4-digit year needs — nothing can stretch it. */}
                            <div className={isBike && !isCarLike ? 'w-24' : 'w-full'}>
                              {/* Cars and bikes pick the year from the list; trucks keep
                                  the 4-digit box. */}
                              {isCar || isBike ? (
                                <YearPicker
                                  value={vehicleDetails.year}
                                  onChange={(year) => setVehicleDetails(v => ({ ...v, year }))}
                                  ariaLabel="Year"
                                  chevronClassName={isBike && !isCarLike ? 'right-2 h-3 w-3' : 'right-3 h-4 w-4'}
                                  className={(picked) => `w-full appearance-none font-medium border-[1.5px] border-gray-800 bg-white focus-visible:border-black focus:outline-none transition-all duration-200 ${isBike && !isCarLike ? 'rounded-full !h-10 !min-h-0 pl-1 pr-5 text-center [text-align-last:center]' : 'rounded-[10px] h-12 sm:h-14 pl-4 pr-9'} ${picked ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none text-[11px] font-bold' : 'text-[10px] font-semibold text-black'}`}
                                />
                              ) : (
                                /* Commercial vehicles: the same picker, so every year
                                    in the app is chosen the same way. */
                                <YearPicker
                                  value={vehicleDetails.year}
                                  onChange={(year) => setVehicleDetails(v => ({ ...v, year }))}
                                  ariaLabel="Year"
                                  chevronClassName="right-3 h-4 w-4"
                                  className={(picked) => `w-full appearance-none rounded-[10px] h-12 sm:h-14 pl-4 pr-9 font-medium border-[1.5px] border-gray-800 focus-visible:border-black focus:outline-none transition-all duration-200 placeholder:font-semibold placeholder:text-[11px] ${picked ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : 'bg-white text-black text-[10px] font-semibold'}`}
                                />
                              )}
                            </div>
                            <div className="h-3">
                            </div>
                          </div>
                        );
                        const carVariantField = isCar && (
                          <div className="flex-1 min-w-0">
                            <div className="relative">
                              {carVariantOptions.length > 0 ? (
                                <select
                                  value={vehicleDetails.variant}
                                  onChange={(e) => setVehicleDetails(v => ({ ...v, variant: e.target.value }))}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-3 pr-9 ${!vehicleDetails.variant ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.variant) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Variant</option>
                                  {sortAlpha(carVariantOptions).map((v) => (
                                    <option key={v} value={v}>{v}</option>
                                  ))}
                                  <option value="Other">Other</option>
                                </select>
                              ) : (
                                <Input
                                  id="enquiry-variant"
                                  type="text"
                                  maxLength={40}
                                  value={vehicleDetails.variant}
                                  onChange={(e) => setVehicleDetails(v => ({ ...v, variant: e.target.value }))}
                                  placeholder="Variant"
                                  className="w-full rounded-[16px] h-12 sm:h-14 min-h-[48px] text-sm sm:text-base font-medium border-2 border-gray-800 bg-white focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black pl-3 pr-3 text-black placeholder:text-black placeholder:font-semibold placeholder:text-[11px]"
                                />
                              )}
                              {carVariantOptions.length > 0 && (
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              )}
                            </div>
                            <div className="h-3">
                            </div>
                          </div>
                        );
                        return (
                          <div className={`mb-6 ${isCar ? 'car-pill no-field-border' : ''} ${isBike && !isCarLike ? 'bike-capsule' : ''}`}>
                            {/* For sale or rent — the first pick, above every other dropdown */}
                            <div className="mb-3 w-full">
                              <div className="relative">
                                <select
                                  value={vehicleDetails.listingType}
                                  onChange={(e) => setVehicleDetails(v => ({ ...v, listingType: e.target.value }))}
                                  aria-label="For sale or rent"
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 border-2 px-4 pr-10 font-bold transition-all duration-200 focus:outline-none focus-visible:ring-3 focus-visible:ring-black/15 text-[11px] sm:text-xs ${vehicleDetails.listingType ? 'border-blue-700 bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-none' : 'border-black bg-black text-white'}`}
                                >
                                  <option value="For Sale">To Buy</option>
                                  <option value="For Rent">To Rent</option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white" strokeWidth={2.5} />
                              </div>
                            </div>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              {/* Type — body type (truck, lorry, pickup …); first slot in Vehicles */}
                              {isTruckLike && (
                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <select
                                      value={vehicleDetails.type}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, type: e.target.value, brand: '', variant: '' }))}
                                      className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.type ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs !font-bold text-black'}${(vehicleDetails.type) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                    >
                                      <option value="">Type</option>
                                      {sortAlpha(VEHICLE_TYPES).map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                      ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                                  </div>
                                  <div className="h-3">
                                  </div>
                                </div>
                              )}
                              {/* Brand — first slot for Car / Motorcycle, last slot for Vehicles */}
                              {!isTruckLike && brandField}
                              {/* Model — cars only; the list is whatever that maker sells,
                                  and picking one narrows the variants below. */}
                              {isCar && (
                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <select
                                      value={vehicleDetails.model}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, model: e.target.value, variant: '', transmission: '', fuelType: '', color: '' }))}
                                      className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.model ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.model) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                    >
                                      <option value="">Model</option>
                                      {carModelOptions.map((m) => (
                                        <option key={m} value={m}>{m}</option>
                                      ))}
                                      <option value="Other">Other</option>
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                                  </div>
                                  <div className="h-3">
                                  </div>
                                </div>
                              )}
                              {/* Model — motorcycles only; the list belongs to the
                                  picked maker and sits beside Brand. */}
                              {isBike && !isCarLike && (
                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <select
                                      value={vehicleDetails.model}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, model: e.target.value, variant: '' }))}
                                      disabled={!bikeModelOptions.length && vehicleDetails.brand === 'Other'}
                                      className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.model ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.model) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                    >
                                      <option value="">Model</option>
                                      {bikeModelOptions.map((m) => (
                                        <option key={m} value={m}>{m}</option>
                                      ))}
                                      <option value="Other">Other</option>
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                                  </div>
                                  <div className="h-3">
                                  </div>
                                </div>
                              )}
                              {/* Year — trucks and bikes keep it in the first row;
                                  cars move it down beside Variant (see below). */}
                              {!isCar && yearField}
                              {isTruckLike && brandField}
                            </div>
                            {/* Model — real models of the picked maker (Signa 2823.K, Yodha 2.0 …) */}
                            {isTruckLike && (() => {
                              const models = getVehicleModels(vehicleDetails.brand, vehicleDetails.type);
                              if (models.length === 0) {
                                return (
                                  <div className="mt-3">
                                    <Input
                                      type="text"
                                      maxLength={40}
                                      value={vehicleDetails.variant}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, variant: e.target.value }))}
                                      placeholder={vehicleDetails.brand ? 'Variant (enter model)' : 'Variant (select brand first)'}
                                      className="w-full rounded-[12px] h-12 sm:h-14 min-h-[48px] text-sm sm:text-base font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 bg-white focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 pl-4 pr-4 text-black placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
                                    />
                                  </div>
                                );
                              }
                              return (
                                <div className="relative mt-3">
                                  <select
                                    value={vehicleDetails.variant}
                                    onChange={(e) => setVehicleDetails(v => ({ ...v, variant: e.target.value }))}
                                    className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.variant ? 'text-[10px] text-black font-semibold' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.variant) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                  >
                                    <option value="">Variant</option>
                                    {models.map((m) => (
                                      <option key={m} value={m}>{m}</option>
                                    ))}
                                    <option value={VEHICLE_MODEL_OTHER}>Other</option>
                                  </select>
                                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                                </div>
                              );
                            })()}
                            {/* Year / Variant — second row on cars, two per line */}
                            {isCar && (
                              <div className="flex items-start justify-between gap-3 mt-3">
                                {yearField}
                                {carVariantField}
                              </div>
                            )}
                            {/* Transmission / Fuel Type / Ownership — cars & automobiles only */}
                            {isCarLike && (
                              <div className="flex items-start justify-between gap-3 mt-3">
                                {/* Transmission — the widest of the three */}
                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <select
                                      value={vehicleDetails.transmission}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, transmission: e.target.value }))}
                                      aria-label="Transmission"
                                      className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-9 transition-all duration-200 ${vehicleDetails.transmission ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : '!bg-black !bg-none !border-black'} ${!vehicleDetails.transmission ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs !font-bold !text-white'}`}
                                    >
                                      <option value="">Transmission</option>
                                      {['Manual', 'Automatic'].map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                      ))}
                                    </select>
                                    {!vehicleDetails.transmission && (
                                      <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pr-6">
                                        <GearShifterIcon className={`h-5 w-5 text-white`} />
                                      </span>
                                    )}
                                    <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-white`} strokeWidth={2.5} />
                                  </div>
                                  <div className="h-3">
                                  </div>
                                </div>
                                {/* Fuel Type — the narrowest of the three */}
                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <select
                                      value={vehicleDetails.fuelType}
                                      onChange={(e) => setVehicleDetails(v => ({ ...v, fuelType: e.target.value }))}
                                      aria-label="Fuel type"
                                      className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-9 transition-all duration-200 ${vehicleDetails.fuelType ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : '!bg-black !bg-none !border-black'} ${!vehicleDetails.fuelType ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs !font-bold !text-white'}`}
                                    >
                                      <option value="">Fuel</option>
                                      {['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid', 'LPG'].map((f) => (
                                        <option key={f} value={f}>{f}</option>
                                      ))}
                                    </select>
                                    {!vehicleDetails.fuelType && (
                                      <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pr-6">
                                        <Fuel className={`h-5 w-5 text-white`} strokeWidth={2.25} aria-hidden="true" />
                                      </span>
                                    )}
                                    <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-white`} strokeWidth={2.5} />
                                  </div>
                                  <div className="h-3">
                                  </div>
                                </div>
                              </div>
                            )}
                            {isCarLike && (
                              <div className="mt-0.5">
                                <div className="relative">
                                  <select
                                    value={vehicleDetails.color}
                                    onChange={(e) => setVehicleDetails(v => ({ ...v, color: e.target.value }))}
                                    aria-label="Colour"
                                    className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!vehicleDetails.color ? 'text-[10px] text-transparent' : 'text-[11px] sm:text-xs text-black'}${(vehicleDetails.color) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : '!bg-black !bg-none !border-black'}`}
                                  >
                                    <option value="">Colour</option>
                                    {CAR_COLORS.map((c) => (
                                      <option key={c} value={c}>{c}</option>
                                    ))}
                                  </select>
                                  {!vehicleDetails.color && (
                                    <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pr-6">
                                      <span className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full" style={{ background: 'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #14b8a6, #3b82f6, #6366f1, #a855f7, #ec4899, #ef4444)' }} />
                                      <span className="relative text-[10px] font-black uppercase tracking-wide text-white drop-shadow">Colours</span>
                                    </span>
                                  )}
                                  <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-white`} strokeWidth={2.5} />
                                </div>
                                <div className="h-3">
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Mobile details — brand/RAM/memory above the description when the mobiles category is selected */}
                      {selectedCategories.includes('mobiles') && (() => {
                        const RAM_OPTIONS = ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB', '16+ GB'];
                        const MEMORY_OPTIONS = ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '1 TB+'];
                        return (
                          <div className="mb-6">
                            <div className="flex items-start justify-between gap-3">
                              {/* Brand */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={mobileDetails.brand}
                                  onChange={(e) => setMobileDetails(v => ({ ...v, brand: e.target.value, model: '' }))}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!mobileDetails.brand ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs text-black'}${(mobileDetails.brand) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Brand</option>
                                  {MOBILE_BRANDS.map((b) => (
                                    <option key={b} value={b}>{b}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                              {/* Model — follows the picked brand */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={mobileDetails.model}
                                  onChange={(e) => setMobileDetails(v => ({ ...v, model: e.target.value }))}
                                  disabled={!mobileDetails.brand}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 pl-4 pr-9 ${!mobileDetails.model ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs text-black'} ${mobileDetails.brand ? 'bg-white' : 'bg-slate-100'}${(mobileDetails.model) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Model</option>
                                  {(mobileDetails.brand === MOBILE_OTHER
                                    ? [MOBILE_OTHER]
                                    : [...getMobileModels(mobileDetails.brand), MOBILE_OTHER]).map((m) => (
                                    <option key={m} value={m}>{m}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            </div>
                            <div className="flex items-start justify-between gap-3 mt-3">
                              {/* RAM */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={mobileDetails.ram}
                                  onChange={(e) => setMobileDetails(v => ({ ...v, ram: e.target.value }))}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!mobileDetails.ram ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs text-black'}${(mobileDetails.ram) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">RAM</option>
                                  {sortAlpha(RAM_OPTIONS).map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                              {/* Memory (storage) */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={mobileDetails.memory}
                                  onChange={(e) => setMobileDetails(v => ({ ...v, memory: e.target.value }))}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9 ${!mobileDetails.memory ? 'text-[11px] font-semibold text-gray-900' : 'text-[11px] sm:text-xs text-black'}${(mobileDetails.memory) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="">Memory</option>
                                  {sortAlpha(MEMORY_OPTIONS).map((m) => (
                                    <option key={m} value={m}>{m}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Bicycles — type -> brand -> model, the year and the parts
                          pickers, all on the Description step in this form. */}
                      {selectedCategories.includes('bicycles') && (() => {
                        const BICYCLE_CLS = "w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-2 border-gray-800 focus-visible:border-black focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-0 bg-white pl-4 pr-9";
                        // The empty state is the dropdown's placeholder ("Frames &
                        // framesets", "Parts & components"…), so it is set smaller
                        // than a picked value to keep the long labels inside the box.
                        const selCls = (val: string) => `${BICYCLE_CLS} ${!val ? 'text-[10px] font-semibold tracking-tight text-gray-900' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700'} `;
                        const brandList = getBicycleBrands(bicycleDetails.subcategory);
                        const modelList = getBicycleModels(bicycleDetails.brand);
                        const setB = (patch: Partial<typeof bicycleDetails>) => setBicycleDetails((v) => ({ ...v, ...patch }));
                        const pickers: { key: keyof typeof bicycleDetails; label: string; options: string[]; disabled?: boolean }[] = [
                          { key: 'subcategory', label: 'Bicycle type', options: [...BICYCLES_SUBCATEGORIES] },
                          { key: 'brand', label: 'Brand', options: brandList, disabled: !bicycleDetails.subcategory },
                          { key: 'model', label: 'Model', options: modelList, disabled: !bicycleDetails.brand },
                        ];
                        return (
                          <div className="mb-6 space-y-3">
                            {/* Type + Brand share the top row; Model takes the
                                full width underneath, centred on the same grid. */}
                            <div className="grid grid-cols-2 gap-3">
                            {pickers.slice(0, 2).map((p) => (
                              <div key={p.key} className="relative">
                                <select
                                  value={bicycleDetails[p.key]}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (p.key === 'subcategory') setB({ subcategory: v, brand: '', model: '' });
                                    else if (p.key === 'brand') setB({ brand: v, model: '' });
                                    else setB({ model: v });
                                  }}
                                  disabled={p.disabled}
                                  className={`${selCls(bicycleDetails[p.key])} ${p.disabled ? 'bg-slate-100' : ''}`}
                                >
                                  <option value="">{p.label}</option>
                                  {sortAlpha(p.options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                            </div>
                            {/* Model — one Brand-sized picker, centred under the row */}
                            <div className="grid grid-cols-4 gap-3">
                              {pickers.slice(2).map((p) => (
                                <div key={p.key} className="relative col-span-2 col-start-2">
                                  <select
                                    value={bicycleDetails[p.key]}
                                    onChange={(e) => setB({ model: e.target.value })}
                                    disabled={p.disabled}
                                    className={`${selCls(bicycleDetails[p.key])} ${p.disabled ? 'bg-slate-100' : ''}`}
                                  >
                                    <option value="">{p.label}</option>
                                    {sortAlpha(p.options).map((o) => (
                                      <option key={o} value={o}>{o}</option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                                </div>
                              ))}
                            </div>
                            {/* Year — a Brand-sized dropdown, centred like Model, with
                                the same space above it as below it. */}
                            <div className="grid grid-cols-6 gap-3" style={{ marginTop: '1.75rem' }}>
                            <div className="relative col-span-2 col-start-3">
                              <YearPicker
                                value={bicycleDetails.year}
                                onChange={(year) => setB({ year })}
                                ariaLabel="Year"
                                chevronClassName="right-3 h-4 w-4"
                                className={(picked) => `${selCls(picked ? '2020' : '')} !rounded-full text-center`}
                              />
                            </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2" style={{ marginTop: '1.75rem' }}>
                            {([
                              ['frames', 'Frames & framesets', BICYCLE_FRAME_TYPES],
                              ['parts', 'Parts & components', BICYCLE_PART_TYPES],
                              ['accessories', 'Accessories', BICYCLE_ACCESSORY_TYPES],
                              ['storage', 'Storage & carriers', BICYCLE_STORAGE_TYPES],
                              ['repair', 'Maintenance', BICYCLE_REPAIR_TYPES],
                            ] as [keyof typeof bicycleDetails, string, string[]][]).map(([key, label, options]) => (
                              <div
                                key={key}
                                className={key === 'repair' ? "relative col-span-2" : "relative"}
                                style={key === 'repair' ? { width: 'calc(50% - 0.25rem)', justifySelf: 'center' } : undefined}
                              >
                                <select
                                  value={bicycleDetails[key]}
                                  onChange={(e) => setB({ [key]: e.target.value } as Partial<typeof bicycleDetails>)}
                                  className={selCls(bicycleDetails[key])}
                                >
                                  <option value="">{label}</option>
                                  {sortAlpha(options).map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            ))}
                            </div>
                          </div>
                        );
                      })()}
                      {/* Sneaker details — Adults or Kids first, then the brand,
                          model and the size scale that matches (kids listings only
                          offer kids models and kids sizes). */}
                      {selectedCategories.includes('sneakers') && (() => {
                        const audience = sneakerAudience || 'Adults';
                        const sizeList = audience === 'Kids' ? SNEAKER_SIZES_KIDS : SNEAKER_SIZES_ADULTS;
                        const brandOptions = getSneakerBrands(audience);
                        const modelOptions = sneakerBrand ? getSneakerModels(sneakerBrand, audience) : [];
                        const pillCls = (filled: boolean) => `w-full appearance-none rounded-full h-9 sm:h-10 font-semibold text-[8px] text-center [text-align-last:center] border-2 focus:outline-none focus:ring-1 focus:ring-black focus:ring-offset-0 bg-white pl-3 pr-8 ${filled ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : 'border-black text-gray-900 text-[8px] font-semibold'}`;
                        return (
                          <div className="mb-6">
                            <div className="flex items-start justify-between gap-3">
                              {/* Adults / Kids — drives the brand, model and size lists */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={audience}
                                  onChange={(e) => {
                                    setSneakerAudience(e.target.value as 'Adults' | 'Kids');
                                    setSneakerBrand('');
                                    setSneakerModel('');
                                    setSneakerSize('');
                                  }}
                                  aria-label="Sneaker audience"
                                  className={pillCls(true)}
                                >
                                  {SNEAKER_AUDIENCES.map((a) => (
                                    <option key={a} value={a}>{a}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                              {/* Brand — every brand for adults, only kids makers for kids;
                                  the picked brand shows its logo inside the button. */}
                              <div className="flex-[2] min-w-0 relative">
                                {(() => {
                                  const sneakerLogo = sneakerBrand ? getSneakerBrandLogoUrl(sneakerBrand) : null;
                                  return (
                                    <>
                                      <select
                                        value={sneakerBrand}
                                        onChange={(e) => { setSneakerBrand(e.target.value); setSneakerModel(''); }}
                                        aria-label="Sneaker brand"
                                        className={`${pillCls(!!sneakerBrand)} ${sneakerLogo ? 'pl-10' : ''}`}
                                      >
                                        <option value="">Brand</option>
                                        {sortAlpha(brandOptions).map((b) => (
                                          <option key={b} value={b}>{b}</option>
                                        ))}
                                        <option value="Other">Other</option>
                                      </select>
                                      {sneakerLogo && (
                                        <img decoding="async" src={sneakerLogo}
                                          alt=""
                                          className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 object-contain pointer-events-none"
                                          loading="lazy"
                                        />
                                      )}
                                    </>
                                  );
                                })()}
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            </div>
                            <div className="flex items-start justify-between gap-3 mt-2">
                              {/* Model — the brand's adult range, or its kids models */}
                              <div className="flex-[2] min-w-0 relative">
                                <select
                                  value={sneakerModel}
                                  disabled={!sneakerBrand}
                                  onChange={(e) => setSneakerModel(e.target.value)}
                                  aria-label="Sneaker model"
                                  className={`${pillCls(!!sneakerModel)} ${!sneakerBrand ? 'bg-slate-100 text-gray-400' : ''}`}
                                >
                                  <option value="">Model</option>
                                  {modelOptions.map((m) => (
                                    <option key={m} value={m}>{m}</option>
                                  ))}
                                  <option value="Other">Other</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                              {/* Size — kids scale for Kids, adult scale for Adults */}
                              <div className="flex-1 min-w-0 relative">
                                <select
                                  value={sneakerSize}
                                  onChange={(e) => setSneakerSize(e.target.value)}
                                  aria-label="Sneaker size"
                                  className={pillCls(!!sneakerSize)}
                                >
                                  <option value="">Size</option>
                                  {sizeList.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Thrift — Gender -> Type -> Item, above the description; each level appears once its parent is picked */}
                      {isThriftEnquiry && (
                        <div className="mb-4 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="relative">
                              <select
                                value={thriftGender}
                                onChange={(e) => { setThriftGender(e.target.value); setThriftType(''); setThriftItem(''); setThriftSize(''); }}
                                className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200 ${!thriftGender ? 'text-[11px] font-semibold text-gray-900 font-semibold' : 'text-[11px] sm:text-xs text-black'}${(thriftGender) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                              >
                                <option value="" disabled>Select gender</option>
                                {THRIFT_GENDERS.map((g) => <option key={g.value} value={g.label}>{g.label}</option>)}
                                <option value="">Cancel</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                            {thriftGender && (
                              <div className="relative">
                                <select
                                  value={thriftType}
                                  onChange={(e) => { setThriftType(e.target.value); setThriftItem(''); setThriftSize(''); }}
                                  className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200 ${!thriftType ? 'text-[11px] font-semibold text-gray-900 font-semibold' : 'text-[11px] sm:text-xs text-black'}${(thriftType) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                >
                                  <option value="" disabled>Select type</option>
                                  {sortAlpha(THRIFT_TYPES).map((t) => <option key={t} value={t}>{t}</option>)}
                                  <option value="">Cancel</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                              </div>
                            )}
                          </div>
                          {thriftGender && thriftType && (
                            <div className="relative">
                              <select
                                value={thriftItem}
                                onChange={(e) => setThriftItem(e.target.value)}
                                className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200 ${!thriftItem ? 'text-[11px] font-semibold text-gray-900 font-semibold' : 'text-[11px] sm:text-xs text-black'}${(thriftItem) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                              >
                                <option value="" disabled>Select item</option>
                                {thriftItemsFor(thriftGender, thriftType).map((item) => <option key={item} value={item}>{item}</option>)}
                                <option value="">Cancel</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                          )}
                          {thriftGender && thriftType && thriftSizesFor(thriftType).length > 0 && (
                            <div className="relative">
                              <select
                                value={thriftSize}
                                onChange={(e) => setThriftSize(e.target.value)}
                                className={`w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200 ${!thriftSize ? 'text-[11px] font-semibold text-gray-900 font-semibold' : 'text-[11px] sm:text-xs text-black'}${(thriftSize) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                              >
                                <option value="" disabled>Select size</option>
                                {thriftSizesFor(thriftType).map((sz) => <option key={sz} value={sz}>{sz}</option>)}
                                <option value="">Cancel</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                            </div>
                          )}
                        </div>
                      )}
                      {/* Real-estate — selection buttons + big capsules above the description (real-estate only, not services) */}
                      {selectedCategories.includes('real-estate') && (() => {
                        const LAND_UNITS = ['Cents', 'Acre', 'Hectare'];
                        const BUILT_UNITS = ['Sqft'];
                        const HOUSE_UNITS = ['Sqft'];
                        const BHK_OPTIONS = ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK'];
                        const TYPES: { key: 'land' | 'built' | 'house' | 'flat' | 'villa' | 'other'; label: string }[] = [
                          { key: 'land', label: 'Land / Plot' },
                          { key: 'built', label: 'Buildings / Commercial' },
                          { key: 'house', label: 'House' },
                          { key: 'flat', label: 'Flat' },
                          { key: 'villa', label: 'Villa' },
                          { key: 'other', label: 'Others' },
                        ];
                        const unit = estateDetails.landUnit;
                        const units = LAND_UNITS;
                        const areaVal = estateType === 'land' ? estateDetails.landArea : estateType === 'built' ? estateDetails.builtUpArea : estateDetails.houseArea;
                        const setArea = (val: string) => setEstateDetails(v => ({ ...v, landArea: estateType === 'land' ? val : v.landArea, builtUpArea: estateType === 'built' ? val : v.builtUpArea, houseArea: estateType === 'house' || estateType === 'flat' || estateType === 'villa' ? val : v.houseArea }));
                        const setUnit = (val: string) => setEstateDetails(v => ({ ...v, landUnit: estateType === 'land' ? val : v.landUnit, builtUpUnit: estateType === 'built' ? val : v.builtUpUnit, houseUnit: estateType === 'house' || estateType === 'flat' || estateType === 'villa' ? val : v.houseUnit }));
                        return (
                          <div className="mb-6 space-y-2">
                            {/* Deal type dropdown — Buy / Rent / Lease; LOCKED once a property type is chosen (matches the sell form's dropdown). */}
                            <div className="flex justify-center mb-0">
                              <div className="relative w-full max-w-xs">
                                <select
                                  value={estateDealType}
                                  disabled={!!estateType}
                                  onChange={(e) => { if (!estateType) setEstateDealType(e.target.value as typeof estateDealType); }}
                                  className={cn(
                                    'w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200',
                                    !estateDealType ? 'text-[10px] text-gray-700 font-semibold' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none',
                                    estateDealType && '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none',
                                    !!estateType && 'opacity-60 cursor-not-allowed'
                                  )}
                                >
                                  <option value="" disabled hidden>Select deal type</option>
                                  {(['Buy', 'Rent', 'Lease'] as const).map((dt) => (
                                    <option key={dt} value={dt}>{dt}</option>
                                  ))}
                                  <option value="">Cancel</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                              </div>
                            </div>
                            {/* Property type dropdown — Land / Plot, Buildings / Commercial, House / Flat, Others (matches the sell form's dropdown). */}
                            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2 self-start">
                              <div className="relative w-full max-w-xs">
                                <select
                                  value={estateType}
                                  onChange={(e) => {
                                    const next = e.target.value as typeof estateType;
                                    if (!next) {
                                      // Clearing the dropdown resets the selected type's saved data (same as the old Clear button)
                                      if (estateType === 'land') setEstateDetails(v => ({ ...v, landArea: '' }));
                                      else if (estateType === 'built') setEstateDetails(v => ({ ...v, builtUpArea: '' }));
                                      else if (estateType === 'house' || estateType === 'flat' || estateType === 'villa') setEstateDetails(v => ({ ...v, houseArea: '', houseBhk: '' }));
                                    }
                                    setEstateType(next);
                                  }}
                                  className={cn(
                                    'w-full appearance-none rounded-2xl h-12 sm:h-14 font-medium border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 focus-visible:border-black focus:outline-none focus:ring-3 focus:ring-black/15 bg-white pl-4 pr-10 transition-all duration-200',
                                    !estateType ? 'text-[10px] text-gray-700 font-semibold' : 'text-[11px] sm:text-xs !text-white !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !border-blue-700 !shadow-none',
                                    estateType && '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none'
                                  )}
                                >
                                  <option value="" disabled hidden>Select property type</option>
                                  {[...TYPES].sort((a, b) => a.label.localeCompare(b.label)).map((t) => (
                                    <option key={t.key} value={t.key}>{t.label}</option>
                                  ))}
                                  <option value="">Cancel</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                              </div>
                            </div>
                            {/* Two separate capsules — number input + unit dropdown (only for non-Other types) */}
                            {estateType && estateType !== 'other' && (
                              <div className="flex items-center justify-center gap-2">
                                <input
                                  id="enquiry-area"
                                  type="text"
                                  inputMode="numeric"
                                  value={areaVal}
                                  onChange={(e) => setArea(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))}
                                  placeholder={(estateType === 'house' || estateType === 'flat' || estateType === 'villa') ? '1000 sqft' : estateType === 'built' ? '10000 sqft / 25 acres..' : '25 acres..'}
                                  style={{ outline: 'none' }}
                                  className="w-28 sm:w-32 shrink-0 min-w-0 h-12 sm:h-14 rounded-full border-2 border-gray-400 bg-white text-center text-sm sm:text-base font-bold text-black outline-none focus:border-[3px] focus:border-gray-900 px-3 placeholder:text-[10px] placeholder:text-slate-400 placeholder:font-semibold"
                                />
                                {estateType === 'land' && (
                                  <div className="relative flex-shrink-0">
                                    <select
                                      value={unit}
                                      onChange={(e) => setUnit(e.target.value)}
                                      className={`h-12 sm:h-14 rounded-full border-2 border-gray-400 bg-white text-center text-xs sm:text-sm font-bold text-black outline-none focus:border-[3px] focus:border-gray-900 appearance-none pl-4 pr-8 cursor-pointer${(unit) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`}
                                      style={{ textAlignLast: 'center', outline: 'none' } as React.CSSProperties}
                                    >
                                      {units.map((u) => <option key={u} value={u}>{u}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                                  </div>
                                )}
                                {(estateType === 'house' || estateType === 'flat' || estateType === 'villa') && (
                                  <div className="relative flex-shrink-0">
                                    <select
                                      value={estateDetails.houseBhk}
                                      onChange={(e) => setEstateDetails(v => ({ ...v, houseBhk: e.target.value }))}
                                      className={cn('h-12 sm:h-14 rounded-full border-2 border-gray-400 bg-white text-center text-xs sm:text-sm font-bold outline-none focus:border-[3px] focus:border-gray-900 appearance-none pl-4 pr-8 cursor-pointer', !estateDetails.houseBhk ? 'text-gray-900 font-semibold' : 'text-black', estateDetails.houseBhk && '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none')}
                                      style={{ textAlignLast: 'center', outline: 'none' } as React.CSSProperties}
                                    >
                                      <option value="">BHK</option>
                                      {BHK_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-800 pointer-events-none" />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {selectedCategories.includes('real-estate') && estateType && (
                        <>
                          <div className="relative !mt-8">
                            <Textarea
                              id="enquiry-desc"
                              value={description}
                              onChange={(e) => {
                                if (withinDescLimit(e.target.value)) setDescription(e.target.value);
                              }}
                              placeholder="Specifications, requirements, timeline..."
                              maxLength={MAX_DESC_CHARS}
                              className="wizard-desc-box rounded-2xl min-h-[140px] sm:min-h-[168px] font-read !text-[14px] font-normal leading-relaxed tracking-[-0.004em] text-gray-900 bg-white border border-slate-200 !border-b-2 !border-b-slate-300 focus-visible:border-black focus-visible:ring-2 focus-visible:ring-black/10 transition-all duration-200 min-touch pl-4 pr-14 py-3.5 placeholder:text-gray-500 placeholder:font-normal placeholder:text-[12px] resize-y"
                              autoFocus={canAutoFocus()}
                            />
                          </div>
                        </>
                      )}
                      {!selectedCategories.includes('real-estate') && (
                        <>
                          {/* Pets: breathing room between the pet picks and the
                              description box below. */}
                          {/* !mt-10 beats the step container's space-y-4, which
                              otherwise pins every sibling to a 1rem gap. */}
                          <div className={isPets || isJobEnquiry(selectedCategories, category) ? 'relative !mt-10' : 'relative'}>
                            <Textarea
                              id="enquiry-desc"
                              value={description}
                              onChange={(e) => {
                                if (withinDescLimit(e.target.value)) setDescription(e.target.value);
                              }}
                              placeholder={
                                isEducation && subcategory === 'Study Abroad & International Education'
                                  ? 'Course you need, preferred university, intake, budget, and country preference...'
                                  : isJobEnquiry(selectedCategories, category) && jobDirection === 'hiring'
                                  ? 'Explain the role, responsibilities, and nature of the work. Specify the required skills, qualifications, experience, and expectations.'
                                  : isJobEnquiry(selectedCategories, category) && jobDirection === 'seeking'
                                  ? 'Describe your skills, strengths, technical abilities, and areas of expertise in detail. Detail your previous roles, responsibilities, achievements, and relevant work experience.'
                                  : 'Specifications, requirements, timeline...'
                              }
                              maxLength={MAX_DESC_CHARS}
                              className={`wizard-desc-box rounded-2xl min-h-[140px] sm:min-h-[168px] font-read !text-[14px] font-normal leading-relaxed tracking-[-0.004em] text-gray-900 bg-white border border-slate-200 !border-b-2 !border-b-slate-300 focus-visible:border-black focus-visible:ring-2 focus-visible:ring-black/10 transition-all duration-200 min-touch pl-4 pr-14 py-3.5 placeholder:text-gray-500 placeholder:font-normal placeholder:text-[12px] resize-y`}
                              autoFocus={canAutoFocus()}
                            />
                          </div>
                        </>
                      )}

                    </div>
                  )}

                  {/* Step 3: Location — map-pin only; the search bar above
                      "Where do you want it?" was removed per request */}
                  {isLocationStep && (
                    <div ref={locationStepRef} className="max-w-xl mx-auto w-full space-y-2 pb-0">
                      {/* Quiet guidance card — same two-part rhythm as the
                          Description tab. Plain markup, nothing to click. */}
                      <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-slate-400 px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        {[
                          { Icon: MapPin, title: 'Pin the area', note: 'Sellers gauge the distance.' },
                          { Icon: Lock, title: 'Stay private', note: 'No street address is shown.' },
                        ].map(({ Icon, title, note }) => (
                          <div key={title} className="flex min-w-0 items-start gap-2">
                            <span className="mt-px flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-black">
                              <Icon aria-hidden="true" className="h-3 w-3" fill="currentColor" strokeWidth={1.2} />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[10px] font-bold leading-tight text-black">{title}</span>
                              <span className="mt-0.5 block text-[9px] leading-snug text-black">{note}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                      {/* Pin precise location on a map */}
                      <button
                        ref={locationGlobeRef}
                        type="button"
                        onClick={() => setMapPickerOpen(true)}
                        onPointerEnter={preloadMapLocationPicker}
                        onTouchStart={preloadMapLocationPicker}
                        onFocus={preloadMapLocationPicker}
                        className="relative top-3 mx-auto flex h-56 w-56 sm:h-64 sm:w-64 items-center justify-center overflow-hidden !rounded-full !border-[1.5px] !border-black bg-[radial-gradient(circle_at_32%_26%,#2f78b4_0%,#1f5686_34%,#143c5f_68%,#0a2439_100%)] px-5 transition-all duration-200 hover:scale-105 active:scale-95 shadow-[inset_-8px_-10px_20px_rgba(4,20,36,0.50),inset_3px_3px_10px_rgba(0,0,0,0.15),0_10px_24px_-8px_rgba(6,20,35,0.45)] touch-manipulation select-none"
                      >
                        {/* Globe surface: the same sliding world map the home For Sale
                            globe uses, drifting inside the blue disc. */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
                        >
                          <span className="sale-globe-map opacity-55">
                            <img loading="lazy" decoding="async" src={worldMapSvg} alt="" draggable={false} />
                            <img loading="lazy" decoding="async" src={worldMapSvg} alt="" draggable={false} />
                          </span>
                        </span>
                        {/* Sphere shading: soft dark rim, no white shine. */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_24%,rgba(0,0,0,0)_0%,rgba(3,14,26,0.10)_50%,rgba(2,10,20,0.34)_82%,rgba(1,6,12,0.50)_100%)]"
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                          {isRouteLocation ? (
                            fromLocation.trim() || toLocation.trim() ? (
                              <div className="w-full px-5 flex flex-col items-center justify-center gap-3 font-chip text-[11px] sm:text-xs font-bold leading-tight text-white tracking-tight text-center">
                                {fromLocation.trim() && (
                                  <span className="flex w-full flex-col items-center gap-0.5">
                                    <span className="text-[9px] uppercase tracking-[0.08em] opacity-80">From</span>
                                    <span className="flex w-full items-center justify-center gap-1"><MapPin className="h-3 w-3 flex-shrink-0" /><span className="truncate">{fromLocation}</span></span>
                                  </span>
                                )}
                                {toLocation.trim() && (
                                  <span className="flex w-full flex-col items-center gap-0.5">
                                    <span className="text-[9px] uppercase tracking-[0.08em] opacity-80">To</span>
                                    <span className="flex w-full items-center justify-center gap-1"><MapPin className="h-3 w-3 flex-shrink-0" /><span className="truncate">{toLocation}</span></span>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <p className="w-full px-1 font-chip text-[11px] sm:text-xs font-bold leading-tight text-white tracking-tight text-center">click</p>
                            )
                          ) : (
                            <p className="w-full px-1 font-chip text-[11px] sm:text-xs font-bold leading-tight text-white tracking-tight text-center">
                              {mapLocation
                                ? ([mapLocation.city, mapLocation.state].filter(Boolean).join(', ') || mapLocation.formatted_address || `${mapLocation.latitude.toFixed(4)}, ${mapLocation.longitude.toFixed(4)}`)
                                : 'click'}
                            </p>
                          )}
                        </div>
                      </button>

                      <MapLocationPicker
                        open={mapPickerOpen}
                        onOpenChange={(o) => setMapPickerOpen(o)}
                        title={isRouteLocation ? "" : "Where do you want it?"}
                        travelMode={isRouteLocation}
                        onSelectFrom={isRouteLocation ? (lat, lng, addr) => { setFromMapLocation(addr); setFromLocation(addr.formatted_address || addr.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`); revealNewElement(locationGlobeRef.current); } : undefined}
                        onSelectTo={isRouteLocation ? (lat, lng, addr) => { setToMapLocation(addr); setToLocation(addr.formatted_address || addr.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`); revealNewElement(locationGlobeRef.current); } : undefined}
                        defaultLocation={mapLocation ? { lat: mapLocation.latitude, lng: mapLocation.longitude } : undefined}
                        initialPlaceLabel={!isRouteLocation ? location : null}
                        initialFrom={isRouteLocation ? { label: fromLocation, position: fromMapLocation ? [fromMapLocation.latitude, fromMapLocation.longitude] : null } : null}
                        initialTo={isRouteLocation ? { label: toLocation, position: toMapLocation ? [toMapLocation.latitude, toMapLocation.longitude] : null } : null}
                        onSelect={(lat, lng, addr) => {
                          setMapLocation(addr);
                          // Prefill the search box with the pin's city/address so both stay in sync
                          const text = addr.formatted_address || addr.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                          setLocation(text);
                          setShowLocationSuggestions(false);
                          // The map sheet leaves the page scrolled mid-form. A
                          // chosen pin is a deliberate move, so re-arm the reveal
                          // and bring the globe back into view on every screen
                          // size once the area has landed.
                          revealNewElement(locationGlobeRef.current);
                        }}
                      />
                    </div>
                  )}

                  {/* Step 4: Budget / Salary Expected */}
                  {step === 4 && (
                    <div className="max-w-md mx-auto w-full space-y-4">
                      {/* Quiet guidance — the same compact card as the other tabs,
                          worded for money. Plain markup, nothing to click. */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-400 px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        <div className="flex items-stretch justify-between">
                          {[
                            { Icon: IndianRupee, title: 'An estimate', note: 'Exact not needed' },
                            { Icon: Scale, title: 'Negotiable', note: 'Sellers can counter' },
                          ].map(({ Icon, title, note }, i) => (
                            <Fragment key={title}>
                              {i > 0 && <span aria-hidden="true" className="h-6 w-px flex-shrink-0 self-center bg-slate-200" />}
                              <div className="flex min-w-0 flex-1 items-center justify-start gap-1 px-0.5">
                                <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black" fill="currentColor" strokeWidth={1.2} />
                                <span className="min-w-0 text-left">
                                  <span className="block truncate whitespace-nowrap text-[9px] font-semibold leading-[1.15] text-black">{title}</span>
                                  <span className="block truncate whitespace-nowrap text-[7.5px] font-normal leading-[1.15] text-black">{note}</span>
                                </span>
                              </div>
                            </Fragment>
                          ))}
                        </div>
                      </div>
                      <div className="relative -top-6 space-y-2">
                        {/* Heading hidden by request; it keeps its space so the
                            field and the picker under it stay exactly put. */}
                        <Label htmlFor="enquiry-budget" aria-hidden="true" className="invisible text-[9px] sm:text-[10px] font-bold text-black flex items-center gap-1.5">
                          <IndianRupee className="h-3.5 w-3.5" />
                          {budgetLabel} (INR)
                        </Label>
                        <div className="relative">
                          <IndianRupee aria-hidden="true" className={`pointer-events-none absolute left-4 top-1/2 z-20 h-4 w-4 -translate-y-1/2 ${budgetOpenToDiscussion ? 'text-white' : 'text-slate-400'}`} />
                          <Input
                            id="enquiry-budget"
                            value={budgetOpenToDiscussion ? 'Open to discussion' : budget}
                            readOnly={budgetOpenToDiscussion}
                            onChange={(e) => {
                              if (budgetOpenToDiscussion) return;
                              const value = e.target.value.replace(/[^\d,]/g, '');
                              const numericValue = value.replace(/,/g, '');
                              if (numericValue === '' || /^\d+$/.test(numericValue)) {
                                const formattedValue = numericValue === '' ? '' : parseInt(numericValue).toLocaleString('en-IN');
                                setBudget(formattedValue);
                                if (formattedValue) setBudgetOpenToDiscussion(false);
                              }
                            }}
                            placeholder={`${budgetLabel} (INR)`}
                            inputMode="decimal"
                            className={`rounded-full h-16 min-h-[48px] w-full font-bold focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-500/10 transition-all duration-200 min-touch pl-12 pr-5 placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px] ${budgetOpenToDiscussion ? 'border !border-blue-500 !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !text-[12px]' : 'bg-white text-black border border-slate-200 !border-b-2 !border-b-slate-400 hover:border-slate-300 !text-[17px]'}`}
                            autoFocus={canAutoFocus()}
                          />
                        </div>
                      </div>
                      {/* Open to discussion — alternative to entering a specific budget */}
                      <div className="relative -top-6 sm:-top-4 w-full">
                        {/* Same picker as the car category's Brand / Model dropdowns:
                            a black capsule, centred text, soft depth, and the arrow
                            in a black disc inside a white ring. */}
                        <div className="relative w-full">
                          <select
                            id="enquiry-budget-option"
                            value={budgetOpenToDiscussion ? 'open-to-discussion' : 'close'}
                            onChange={(e) => {
                              if (e.target.value === 'open-to-discussion') {
                                setBudgetOpenToDiscussion(true);
                                setBudget("");
                              } else {
                                // Cancel clears the choice and leaves the field empty.
                                setBudgetOpenToDiscussion(false);
                              }
                            }}
                            className={`w-full appearance-none rounded-full h-12 sm:h-14 text-center [text-align-last:center] font-semibold text-[10px] pl-5 pr-14 focus:outline-none transition-all duration-200 ${budgetOpenToDiscussion ? '!bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !shadow-none text-[11px] sm:text-xs font-bold' : 'bg-black text-white'}`}
                          >
                            {/* Cancel is the un-picked state and sits above the pick,
                                so the dropdown has exactly two rows and no blank one.
                                No colour classes: a styled option would repaint the
                                closed capsule white. */}
                            <option value="close">Cancel</option>
                            <option value="open-to-discussion">Open to discussion</option>
                          </select>
                          {/* Empty-state caption sits centred in the capsule, like the
                              "Brand" / "Model" labels. Hidden once a value is picked. */}
                          {/* A <div>, not a <span>: the wizard styles every
                              aria-hidden span beside a select as the arrow's white
                              disc, which painted a white box over this capsule. */}
                          {!budgetOpenToDiscussion && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 rounded-full bg-black pr-12 text-[10px] font-semibold text-white">
                              <span>Not fixed yet?</span>
                              <span>Click here</span>
                            </div>
                          )}
                          <ChevronDown
                            strokeWidth={2.75}
                            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 box-content h-3.5 w-3.5 rounded-full border-[5px] border-white bg-black p-[7px] text-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 5: Deadline & Notes */}
                  {step === 5 && (
                    <div className="max-w-lg mx-auto w-full space-y-6">
                      {/* Quiet guidance — the same compact card as the other tabs.
                          Plain markup, nothing to click. */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-400 px-2.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        <div className="flex items-stretch justify-between">
                          {[
                            { Icon: CalendarIcon, title: 'Be realistic', note: 'When you need it' },
                            { Icon: HandHeart, title: 'Flexible timing', note: 'Sellers can plan' },
                          ].map(({ Icon, title, note }, i) => (
                            <Fragment key={title}>
                              {i > 0 && <span aria-hidden="true" className="h-6 w-px flex-shrink-0 self-center bg-slate-200" />}
                              <div className="flex min-w-0 flex-1 items-center justify-start gap-1 px-0.5">
                                <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black" fill="currentColor" strokeWidth={1.2} />
                                <span className="min-w-0 text-left">
                                  <span className="block truncate whitespace-nowrap text-[9px] font-semibold leading-[1.15] text-black">{title}</span>
                                  <span className="block truncate whitespace-nowrap text-[7.5px] font-normal leading-[1.15] text-black">{note}</span>
                                </span>
                              </div>
                            </Fragment>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <TimeLimitSelector value={deadline} onChange={setDeadline} className="w-full" />
                      </div>
                                          </div>
                  )}

                  {/* Step 6: Photos & Verify */}
                  {step === 6 && (
                    <div className="max-w-7xl mx-auto w-full space-y-10">
                      {/* Quiet guidance — the same compact card as the other tabs. */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-400 px-2.5 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                        <div className="flex items-stretch justify-between">
                          {[
                            { Icon: Camera, title: 'Clear photos', note: 'Builds trust' },
                            { Icon: ShieldCheck, title: 'Verify once', note: 'Faster approval' },
                          ].map(({ Icon, title, note }, i) => (
                            <Fragment key={title}>
                              {i > 0 && <span aria-hidden="true" className="h-6 w-px flex-shrink-0 self-center bg-slate-200" />}
                              <div className="flex min-w-0 flex-1 items-center justify-start gap-1 px-0.5">
                                <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black" fill="currentColor" strokeWidth={1.2} />
                                <span className="min-w-0 text-left">
                                  <span className="block truncate whitespace-nowrap text-[9px] font-semibold leading-[1.15] text-black">{title}</span>
                                  <span className="block truncate whitespace-nowrap text-[7.5px] font-normal leading-[1.15] text-black">{note}</span>
                                </span>
                              </div>
                            </Fragment>
                          ))}
                        </div>
                      </div>
                      {/* Reference Images (matching CreateListing style) */}
                      <div className="space-y-2">
                        {isJobEnquiry(selectedCategories, category) ? (
                          <Label className="text-[9px] sm:text-[10px] font-bold text-black flex items-center gap-1.5">
                            <Upload className="h-3 w-3" />
                            {jobDirection === 'seeking' ? 'Upload your Resume' : 'Workspace, etc.'}
                          </Label>
                        ) : (
                          <Label className="text-[9px] sm:text-[10px] font-bold text-black flex items-center gap-1.5">
                            <Upload className="h-3 w-3" />
                            Do you have any pictures?
                          </Label>
                        )}
                        {referenceImageUrls.length > 0 && (
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            {referenceImageUrls.map((url, i) => (
                              <div key={i} className="relative group">
                                <img loading="lazy" decoding="async" src={url} alt={`Image ${i+1}${(estateType) ? ' !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 !text-white !border-blue-700 !shadow-none' : ''}`} className="w-full h-20 object-cover rounded-lg border border-black/10" />
                                <button
                                  type="button"
                                  onClick={() => removeReferenceImage(i)}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                                >✕</button>
                              </div>
                            ))}
                          </div>
                        )}
                        {referenceImageUrls.length < 5 && (
                          <div className="rounded-xl">
                            <input
                              id="enquiry-ref-images"
                              ref={enquiryImageInputRef}
                              type="file"
                              multiple={referenceImageUrls.length < 4}
                              accept="image/*"
                              onChange={(e) => { onAddReferenceImages(e.target.files); if (enquiryImageInputRef.current) enquiryImageInputRef.current.value = ''; }}
                              disabled={uploadingImages || referenceImageUrls.length >= 5}
                              className="hidden"
                            />
                            <label
                              htmlFor="enquiry-ref-images"
                              className="block w-full text-center !rounded-xl !border-0 !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 hover:!from-blue-500 hover:!to-blue-700 !text-white transition-all !duration-200 !shadow-none hover:!shadow-none active:!shadow-none !text-base sm:!text-lg font-bold h-14 sm:h-16 flex items-center justify-center cursor-pointer touch-manipulation select-none"
                            >
                              {isJobEnquiry(selectedCategories, category) && jobDirection === 'seeking'
                                ? (referenceImageUrls.length === 0 ? 'Choose File' : 'Add More Files')
                                : (referenceImageUrls.length === 0 ? 'Reference' : 'Add More References')}
                            </label>
                            <div className="mt-2 flex justify-end">
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8.5px] font-semibold leading-none text-slate-500">
                                {referenceImageUrls.length}/5
                              </span>
                            </div>
                            {uploadingImages && referenceUploadProgresses.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {referenceUploadProgresses.map((p, i) => (
                                  <div key={i} className="w-full bg-gray-200 rounded-full h-1.5">
                                    <div
                                      className="bg-green-500 h-1.5 rounded-full transition-all duration-200"
                                      style={{ width: `${p}%` }}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>



                      {/* Enquiry Preview */}
                      <div className="-mx-2 -mt-1 overflow-hidden rounded-2xl border border-black bg-white sm:-mx-6">
                        <div className="flex items-center justify-between gap-3 bg-black px-4 py-2.5 sm:px-5">
                          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white">
                            Preview
                          </p>
                          <span className="h-1.5 w-1.5 rounded-full bg-white/60" aria-hidden="true" />
                        </div>
                        <div className="space-y-3.5 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
                        {/* Every answer, top to bottom in the order the tabs ask
                            for it: Title → Category → Description (and the picks
                            that sit on that tab) → Location → Budget → Deadline
                            & Notes → Photos & Verify. */}
                        {/* The title wears the same pill, one size up. */}
                        <div className="px-1 text-center">
                          <p className="break-words text-[17px] font-extrabold leading-[1.25] tracking-[-0.02em] text-[#080D19] sm:text-[19px]">{title || 'Your enquiry title'}</p>
                          <span aria-hidden="true" className="mx-auto mt-2 block h-[2px] w-9 rounded-full bg-[#B3121F]" />
                        </div>
                        <div className="flex flex-wrap items-start gap-1.5">
                          {/* Tab 1 — Category */}
                          {selectedCategories.map(c => {
                            const cat = categories.find(item => item.value === c);
                            return cat ? (<PreviewChip key={c} icon={Tag}>{cat.label}</PreviewChip>) : null;
                          })}
                          {/* Tab 2 — job answers, then every detail pick in the order
                              those pickers appear on the Description tab. */}
                          {isJobEnquiry(selectedCategories, category) && jobDirection === 'seeking' && (
                            <>
                              <PreviewChip icon={User} label="Status">Open To Work</PreviewChip>
                              {jobDetails.education && <PreviewChip icon={GraduationCap} label="Education">{jobDetails.education}</PreviewChip>}
                              {jobDetails.stream.trim() && <PreviewChip icon={BookOpen} label="Stream">{jobDetails.stream}</PreviewChip>}
                              {jobSkills.trim() && <PreviewChip icon={Sparkles} label="Skills">{jobSkills}</PreviewChip>}
                              {jobDetails.experience && <PreviewChip icon={Briefcase} label="Experience">{jobDetails.experience}</PreviewChip>}
                              {jobDetails.jobType && <PreviewChip icon={Briefcase} label="Job Type">{jobDetails.jobType}</PreviewChip>}
                              {jobDetails.workMode && <PreviewChip icon={Globe} label="Work Mode">{jobDetails.workMode}</PreviewChip>}
                            </>
                          )}
                          {isJobEnquiry(selectedCategories, category) && jobDirection === 'hiring' && (
                            <>
                              <PreviewChip icon={User} label="Looking to">Hire</PreviewChip>
                              {jobDetails.experience && <PreviewChip icon={Briefcase} label="Experience Required">{jobDetails.experience}</PreviewChip>}
                              {jobDetails.jobType && <PreviewChip icon={Briefcase} label="Job Type">{jobDetails.jobType}</PreviewChip>}
                              {jobDetails.workMode && <PreviewChip icon={Globe} label="Work Mode">{jobDetails.workMode}</PreviewChip>}
                            </>
                          )}
                          {(selectedCategories.includes('service') || category === 'service') && repairType && (
                            <PreviewChip icon={Wrench} label="Repair">{repairType}</PreviewChip>
                          )}
                          {laptopDetails.brand && <PreviewChip icon={Monitor} label="Laptop brand">{laptopDetails.brand}</PreviewChip>}
                          {laptopModelValue && <PreviewChip icon={Monitor} label="Laptop model">{laptopModelValue}</PreviewChip>}
                          {laptopProcessorValue && <PreviewChip icon={Zap} label="Processor">{laptopProcessorValue}</PreviewChip>}
                          {laptopStorageValue && <PreviewChip icon={Package} label="Storage">{laptopStorageValue}</PreviewChip>}
                          {cameraDetails.brand && <PreviewChip icon={Camera} label="Camera brand">{cameraDetails.brand}</PreviewChip>}
                          {cameraModelValue && <PreviewChip icon={Camera} label="Camera model">{cameraModelValue}</PreviewChip>}
                          {audioBrandValue && <PreviewChip icon={Headphones} label="Headphones brand">{audioBrandValue}</PreviewChip>}
                          {audioModelValue && <PreviewChip icon={Headphones} label="Headphones model">{audioModelValue}</PreviewChip>}
                          {watchBrandValue && <PreviewChip icon={Watch} label="Watch brand">{watchBrandValue}</PreviewChip>}
                          {watchModelValue && <PreviewChip icon={Watch} label="Watch model">{watchModelValue}</PreviewChip>}
                          {isPets && petTraining && <PreviewChip icon={GraduationCap} label="Training">{petTraining}</PreviewChip>}
                          {subcategoryOptions && !isBicycles && subcategory && <PreviewChip icon={LayoutGrid} label="Type">{subcategory}</PreviewChip>}
                          {isTravel && travelDeparture && <PreviewChip icon={CalendarIcon} label="Departure">{format(travelDeparture, 'dd MMM yyyy')}</PreviewChip>}
                          {isTravel && travelArrival && <PreviewChip icon={CalendarIcon} label="Return">{format(travelArrival, 'dd MMM yyyy')}</PreviewChip>}
                          {isTravel && travelPreference && <PreviewChip icon={Plane} label="Travel preference">{travelPreference === 'Other' && travelPreferenceOther ? `Other: ${travelPreferenceOther}` : travelPreference}</PreviewChip>}
                          {diecastType && <PreviewChip icon={LayoutGrid} label="Die-cast type">{diecastType}</PreviewChip>}
                          {isPets && petBreed && (
                            <PreviewChip icon={PawPrint} label={subcategory === 'Pet Food & Supplies' ? 'Supply type' : subcategory === 'Fish' ? 'Fish type' : subcategory === 'Bird' ? 'Bird species' : 'Breed'}>{petBreed}</PreviewChip>
                          )}
                          {vehicleDetails.type && <PreviewChip icon={Truck} label="Vehicle type">{vehicleDetails.type}</PreviewChip>}
                          {vehicleDetails.brand && <PreviewChip icon={Car} label="Vehicle brand">{vehicleDetails.brand}</PreviewChip>}
                          {vehicleDetails.model && <PreviewChip icon={Car} label="Vehicle model">{vehicleDetails.model}</PreviewChip>}
                          {vehicleDetails.year && <PreviewChip icon={CalendarIcon} label="Vehicle year">{vehicleDetails.year}</PreviewChip>}
                          {vehicleDetails.variant && <PreviewChip icon={Tag} label="Variant">{vehicleDetails.variant}</PreviewChip>}
                          {vehicleDetails.transmission && <PreviewChip icon={GearShifterIcon} label="Transmission">{vehicleDetails.transmission}</PreviewChip>}
                          {vehicleDetails.fuelType && <PreviewChip icon={Fuel} label="Fuel">{vehicleDetails.fuelType}</PreviewChip>}
                          {mobileDetails.brand && <PreviewChip icon={Smartphone} label="Mobile brand">{mobileDetails.brand}</PreviewChip>}
                          {mobileDetails.model && <PreviewChip icon={Smartphone} label="Mobile model">{mobileDetails.model}</PreviewChip>}
                          {mobileDetails.ram && <PreviewChip icon={Package} label="RAM">{mobileDetails.ram}</PreviewChip>}
                          {mobileDetails.memory && <PreviewChip icon={Package} label="Memory">{mobileDetails.memory}</PreviewChip>}
                          {bicycleDetails.subcategory && <PreviewChip icon={Bike} label="Bicycle type">{bicycleDetails.subcategory}</PreviewChip>}
                          {bicycleDetails.brand && <PreviewChip icon={Bike} label="Bicycle brand">{bicycleDetails.brand}</PreviewChip>}
                          {bicycleDetails.model && <PreviewChip icon={Bike} label="Bicycle model">{bicycleDetails.model}</PreviewChip>}
                          {bicycleDetails.year && <PreviewChip icon={CalendarIcon} label="Bicycle year">{bicycleDetails.year}</PreviewChip>}
                          {bicycleDetails.frames && <PreviewChip icon={Bike} label="Frames">{bicycleDetails.frames}</PreviewChip>}
                          {bicycleDetails.parts && <PreviewChip icon={Bike} label="Parts">{bicycleDetails.parts}</PreviewChip>}
                          {bicycleDetails.accessories && <PreviewChip icon={Bike} label="Accessories">{bicycleDetails.accessories}</PreviewChip>}
                          {bicycleDetails.storage && <PreviewChip icon={Package} label="Storage & carriers">{bicycleDetails.storage}</PreviewChip>}
                          {bicycleDetails.repair && <PreviewChip icon={Wrench} label="Maintenance">{bicycleDetails.repair}</PreviewChip>}
                          {selectedCategories.includes('sneakers') && <PreviewChip icon={Footprints} label="Sneakers for">{sneakerAudience}</PreviewChip>}
                          {sneakerBrand && <PreviewChip icon={Footprints} label="Sneaker brand">{sneakerBrand}</PreviewChip>}
                          {sneakerModel && <PreviewChip icon={Footprints} label="Sneaker model">{sneakerModel}</PreviewChip>}
                          {sneakerSize && <PreviewChip icon={Footprints} label="Sneaker size">{sneakerSize}</PreviewChip>}
                          {thriftGender && <PreviewChip icon={Shirt} label="Thrift for">{thriftGender}</PreviewChip>}
                          {thriftType && <PreviewChip icon={Shirt} label="Thrift type">{thriftType}</PreviewChip>}
                          {thriftItem && <PreviewChip icon={Shirt} label="Thrift item">{thriftItem}</PreviewChip>}
                          {thriftSize && <PreviewChip icon={Footprints} label="Thrift size">{thriftSize}</PreviewChip>}
                          {selectedCategories.includes('real-estate') && estateDealType && (
                            <PreviewChip icon={Scale} label="Looking to">{estateDealType}</PreviewChip>
                          )}
                          {selectedCategories.includes('real-estate') && estateType && (
                            <PreviewChip icon={Home} label="Property">
                              {({ land: 'Land / Plot', built: 'Buildings / Commercial', house: 'House', flat: 'Flat', villa: 'Villa', other: 'Others' } as Record<string, string>)[estateType] || estateType}
                            </PreviewChip>
                          )}
                          {selectedCategories.includes('real-estate') && estateDetails.landArea.trim() && (
                            <PreviewChip icon={Home} label="Land / Plot">{estateDetails.landArea.trim() + ' ' + estateDetails.landUnit}</PreviewChip>
                          )}
                          {selectedCategories.includes('real-estate') && estateDetails.builtUpArea.trim() && (
                            <PreviewChip icon={Home} label="Buildings / Commercial">{estateDetails.builtUpArea.trim() + ' ' + estateDetails.builtUpUnit}</PreviewChip>
                          )}
                          {selectedCategories.includes('real-estate') && estateDetails.houseArea.trim() && (
                            <PreviewChip icon={Home} label={estateType === 'villa' ? 'Villa' : 'House / Flat'}>{estateDetails.houseArea.trim() + ' ' + estateDetails.houseUnit + (estateDetails.houseBhk ? ' · ' + estateDetails.houseBhk : '')}</PreviewChip>
                          )}
                          {isAccom && accommodationType && (
                            <PreviewChip icon={Home}>
                              {(() => {
                                const subtypeLabel = ACCOMMODATION_SUBTYPES.find(s => s.value === accommodationType)?.label ?? accommodationType;
                                const genderPrefix = accommodationType && GENDER_RELEVANT_ACCOMMODATION_TYPES.has(accommodationType)
                                  ? ACCOMMODATION_GENDER_OPTIONS.find(g => g.value === accommodationGender)?.label
                                  : undefined;
                                return genderPrefix && genderPrefix !== 'Any' ? `${genderPrefix} ${subtypeLabel}` : subtypeLabel;
                              })()}
                            </PreviewChip>
                          )}
                          {isAccom && accommodationType && ACCOMMODATION_GENDER_OPTIONS.find(g => g.value === accommodationGender)?.label === 'Any' && (
                            <PreviewChip icon={Users} label="Gender">Any</PreviewChip>
                          )}
                          {isAccom && accommodationType && accommodationPetFriendly && (
                            <PreviewChip icon={PawPrint} label="Pets allowed">{accommodationPetFriendly === 'yes' ? 'Yes' : 'No'}</PreviewChip>
                          )}
                          {isCleaning && cleaningTypes.length > 0 && (
                            <PreviewChip icon={Sparkles}>{cleaningTypes.join(', ')}</PreviewChip>
                          )}
                          {/* Tab 2 — the description box, last on that tab */}
                          {description.trim() && (
                            <span className="inline-flex min-h-[56px] max-w-full items-center gap-2 rounded-[16px] border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1.5 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                              <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-[#DC2626] text-white">
                                <FileText className="h-3.5 w-3.5 text-white" strokeWidth={2.2} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[9.5px] font-semibold leading-[1.2] text-[#0B1730]">Description</span>
                                <span className="block whitespace-pre-wrap break-words text-left text-[11.5px] font-medium leading-[1.25] text-[#080D19]">{description}</span>
                              </span>
                            </span>
                          )}
                          {/* Tab 3 — Location */}
                          <PreviewChip icon={MapPin}>{isRouteLocation ? (travelRouteText || '—') : (location || '—')}</PreviewChip>
                          {/* Tab 4 — Budget / Salary */}
                          {!isBloodEnquiry && (
                            <PreviewChip icon={IndianRupee} label={budgetLabel} strokeWidth={3.2}>
                              {budget ? '₹' + budget : budgetOpenToDiscussion ? 'Open to discussion' : '—'}
                            </PreviewChip>
                          )}
                          {/* Tab 5 — Deadline & Notes */}
                          {deadline && (
                            <PreviewChip icon={CalendarIcon} label="Deadline">
                              {deadline.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </PreviewChip>
                          )}
                          {notes.trim() && <PreviewChip icon={AlignLeft} label="Notes">{notes}</PreviewChip>}
                          {/* Tab 6 — Photos & Verify */}
                          {referenceImageUrls.length > 0 && (
                            <PreviewChip icon={Camera} label="Photos">{referenceImageUrls.length + ' added'}</PreviewChip>
                          )}
                        </div>
                        </div>
                      </div>

                      {/* Profile Verification */}
                      {!authLoading && !isUserVerified && (
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              localStorage.setItem(ENQUIRY_STORAGE_KEY, JSON.stringify({
                                title, description, selectedCategories, budget, budgetOpenToDiscussion, location, vehicleDetails, mobileDetails, laptopDetails, laptopCustom, watchDetails, watchCustom, estateDetails, estateType, estateDealType,
                                deadline: deadline?.toISOString(), notes,
                                travelDeparture: travelDeparture?.toISOString(), travelArrival: travelArrival?.toISOString(),
                                travelPreference, travelPreferenceOther,
                                fromLocation, toLocation, fromMapLocation, toMapLocation, mapLocation,
                                referenceImageUrls, mobileNumber, selectedPlanId: selectedPlan?.id, jobDirection, jobSkills, jobDetails, accommodationType, subcategory, accommodationGender, accommodationPetFriendly, thriftGender, thriftType, thriftItem, thriftSize, sneakerBrand, sneakerAudience, sneakerSize, cleaningTypes
                              }));
                              navigate('/profile?returnTo=/post-enquiry');
                            }}
                            className="w-full flex items-center gap-3 p-3 sm:p-4 !rounded-xl !border-0 !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 hover:!from-blue-500 hover:!to-blue-700 transition-all !duration-200 group !shadow-none hover:!shadow-none active:!shadow-none touch-manipulation select-none"
                          >
                            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                              <ShieldCheck className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="text-sm sm:text-base font-bold text-white">Trust badge <span className="text-[9px] sm:text-[10px] font-normal text-blue-200">(Optional)</span></p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-white/70 flex-shrink-0" />
                          </button>
                        </div>
                      )}
                      {!authLoading && isUserVerified && (
                        <div>
                          <div className="w-full flex items-center gap-3 p-3 sm:p-4 rounded-xl bg-[#1a2744]">
                            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                              <CheckCircle className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="text-xs sm:text-sm font-bold text-white">Profile Verified ✓</p>
                              <p className="text-[10px] sm:text-[11px] text-blue-100">Your enquiry will show a trust badge.</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Contact Mobile Number (optional) — shown only to paid users via the call icon popup */}
                <div className={step === totalSteps - 1 ? 'mt-6' : 'hidden'}>
                  <Label htmlFor="enquiry-mobile" className="text-[9px] sm:text-[10px] font-bold text-black flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 fill-black text-black" strokeWidth={2.5} aria-label="Mobile Number" />
                    <span className="text-[8px] font-bold text-slate-700">Visible only to {responderRole === 'applicant' ? 'applicants' : `${responderRole}s`} who unlocked your enquiry.</span>
                  </Label>
                  <div className="flex gap-1.5 mt-1.5">
                    {/* India only — the country code is fixed, not selectable */}
                    <span
                      aria-label="Country code India +91"
                      className="!h-[60px] !w-[60px] shrink-0 inline-flex items-center justify-center !rounded-full !border !border-black bg-slate-100 text-black !text-[10px] !font-bold select-none !shadow-none"
                    >
                      🇮🇳 +91
                    </span>
                    <input
                      id="enquiry-mobile"
                      type="tel"
                      inputMode="tel"
                      value={mobileNumber}
                      onChange={(e) => {
                        // Digits and spaces only (country code handled by the dropdown); India +91 limited to 10 digits
                        const digitsOnly = e.target.value.replace(/[^\d ]/g, '');
                        if (countryCode === '+91') {
                          const digitCount = digitsOnly.replace(/ /g, '').length;
                          if (digitCount >= 10 && e.target.value.length > mobileNumber.length && !/\d/.test(e.target.value.slice(-1))) return;
                          setMobileNumber(digitsOnly.replace(/(\d{5})(?=\d)/g, '$1 ').slice(0, 11));
                        } else {
                          setMobileNumber(digitsOnly);
                        }
                      }}
                      maxLength={countryCode === '+91' ? 11 : 14}
                      placeholder={'Enter your phone number'}
                      className={`!h-[60px] ${showMobileVerify ? '!w-[190px]' : 'flex-1'} min-w-0 px-5 !rounded-full !border !border-slate-200 !border-b-2 !border-b-slate-400 bg-white text-black !text-[15px] !font-bold placeholder:!text-gray-900 placeholder:!font-semibold placeholder:!text-[11px] focus:outline-none transition-all !duration-200 touch-manipulation`}
                    />
                    {/* Verify only for a complete number that isn't the verified one */}
                    {showMobileVerify && (
                      <Button
                        type="button"
                        onClick={handleEnquiryOtpSend}
                        disabled={sendingOtp || confirmingOtp}
                        className="!h-[60px] shrink-0 !px-4 !text-[11px] !font-black !bg-black hover:!bg-gray-900 !text-white !rounded-full !border-0 disabled:!opacity-60 inline-flex items-center gap-1"
                      >
                        {sendingOtp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Shield className="h-3.5 w-3.5" />}
                        Verify
                      </Button>
                    )}
                  </div>

                  {/* OTP boxes — appear under the number after Verify is clicked */}
                  {otpStage && (
                    <div className="mt-2 rounded-2xl border-[1.5px] border-black bg-slate-50 p-3 space-y-3 shadow-[0_3px_0_0_rgba(0,0,0,0.14)]">
                      <p className="text-[11px] font-bold text-gray-700">
                        Enter the 6-digit code sent to {countryCode} {mobileNumber.trim()}
                      </p>
                      <div className="flex gap-1.5" onPaste={handleEnquiryOtpPaste}>
                        {otpListeners.map((d, i) => (
                          <input
                            key={i}
                            ref={(el) => { otpBoxRefs.current[i] = el; }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={d}
                            aria-label={`OTP digit ${i + 1}`}
                            onChange={(e) => setEnquiryOtpDigit(i, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Backspace" && !d && i > 0) otpBoxRefs.current[i - 1]?.focus();
                            }}
                            className="w-9 h-11 text-center text-sm font-bold border-[1.5px] border-slate-200 !border-b-2 !border-b-slate-400 rounded-xl bg-white focus:outline-none focus-visible:border-black"
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={handleEnquiryOtpSend}
                          disabled={resendSeconds > 0 || sendingOtp}
                          className="text-[11px] font-bold text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                        >
                          {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend OTP"}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setOtpStage(false); setOtpListeners(["", "", "", "", "", ""]); }}
                          className="text-[11px] font-bold text-slate-500"
                        >
                          Cancel
                        </button>
                      </div>
                      <Button
                        type="button"
                        onClick={handleEnquiryOtpConfirm}
                        disabled={confirmingOtp || otpListeners.join("").length < 6}
                        className="!w-full !h-10 !text-xs !bg-black hover:!bg-gray-900 !text-white !font-black !rounded-2xl !border-0 disabled:!opacity-60"
                      >
                        {confirmingOtp && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Confirm OTP
                      </Button>
                    </div>
                  )}
                </div>

                {/* recaptcha anchor for Firebase phone auth (required, invisible) */}
                <div id="recaptcha-container" aria-hidden="true" />

                {/* Navigation Buttons — Back hugs the left corner, Next/submit hugs the right (both breakpoints); first tab has no Back, so Next stays right */}
                <div className={`${step === 4 ? '-mt-2' : 'mt-5'} flex items-center gap-4 pt-2 px-0.5 sm:px-2 ${step > 0 ? 'justify-between' : 'justify-end'}`}>
                  {/* First tab: a quiet promise sits to the left of the Next circle */}
                  {step === 0 && (
                    <p className="flex flex-1 min-w-0 items-center gap-1 whitespace-nowrap text-[8.5px] sm:text-[10px] font-bold leading-none text-slate-900">
                      <Search className="h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0" strokeWidth={3} />
                      <span className="truncate">Explain exactly what you're looking for</span>
                    </p>
                  )}
                  {/* Back circle — hidden entirely on the first tab (was a dead, disabled button there) */}
                  {step > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={goBack}
                      aria-label="Back"
                      className={`!p-0 ${step === totalSteps - 1 ? '!w-12 !h-12 sm:!w-14 sm:!h-14' : '!w-16 !h-16 sm:!w-20 sm:!h-20'} !rounded-full !bg-gradient-to-b !from-gray-100 !via-gray-200 !to-gray-300 hover:!via-gray-200 hover:!to-gray-400 !text-gray-900 !border-0 relative transition-all !duration-200 hover:scale-[1.04] active:scale-[0.95] flex items-center justify-center flex-shrink-0 touch-manipulation select-none`}
                    >
                      <ChevronLeft className={`${step === totalSteps - 1 ? '!h-5 !w-5 sm:!h-6 sm:!w-6' : '!h-7 !w-7 sm:!h-9 sm:!w-9'} relative z-10`} />
                    </Button>
                  )}
                  {step < totalSteps - 1 ? (
                    <Button type="button" onClick={goNext} disabled={step === 0 && !title.trim()} aria-label="Next" className="!p-0 !w-16 !h-16 sm:!w-20 sm:!h-20 !rounded-full !bg-gradient-to-r !from-pal-blue !to-blue-600 hover:!from-blue-500 hover:!to-blue-700 !text-white !border-0 relative transition-all !duration-200 hover:scale-[1.04] active:scale-[0.95] flex items-center justify-center flex-shrink-0 touch-manipulation select-none disabled:!opacity-40 disabled:!cursor-not-allowed disabled:hover:!scale-100">
                      <ChevronRight className="!h-7 !w-7 sm:!h-9 sm:!w-9 relative z-10" />
                    </Button>
                  ) : (
                    <div ref={postButtonRef} className="flex-1 min-w-0">
                      <Button
                        type="button"
                        onClick={() => handleSubmit(new Event('submit') as any)}
                        disabled={loading || idUploadLoading || paymentLoading}
                        className="!w-full !h-16 !text-lg !font-black !bg-blue-600 !bg-gradient-to-b !from-blue-500 !to-blue-700 hover:!from-blue-500 hover:!to-blue-700 !text-white !rounded-xl !border-0 relative overflow-hidden transition-all !duration-200 !shadow-none hover:!shadow-none active:!shadow-none disabled:!opacity-50 disabled:!cursor-not-allowed disabled:!translate-y-0 touch-manipulation select-none flex items-center justify-center"
                      >
                        <span className="relative z-10 inline-flex items-center justify-center gap-2">
                          {(loading || paymentCaptured) && (
                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin flex-shrink-0" />
                          )}
                          {paymentLoading && !paymentCaptured
                            ? 'Opening Razorpay…'
                            : (loading || paymentCaptured)
                            ? 'Posting…'
                            : recoverablePayment
                            ? 'Post My Enquiry (already paid)'
                            : 'Post Enquiry'}
                        </span>
                      </Button>
                    </div>
                  )}
                </div>


              </CardContent>
            </Card>
          )}

          {/* Step progress now lives in the header on every tab, so nothing
              renders below the card here. */}

          {/* Title and Description tabs — three reassurances and the three-step
              picture of what happens after posting, sitting under the card and
              above the phone doodle. Decorative: no state, no handlers. */}
          {!isSubmitted && (step === 0 || isDescriptionStep) && (
            <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
              <div className="mx-auto max-w-3xl">
                <div className="mx-auto grid max-w-xl grid-cols-3 items-center gap-x-1">
                  {[
                    { Icon: ShieldCheck, title: 'Verified Users', note: 'Real People', iconColor: 'text-blue-600' },
                    { Icon: HandHeart, title: 'Trusted Deals', note: 'Buy & Sell Safely', iconColor: 'text-black' },
                    { Icon: Zap, title: 'Fast Responses', note: 'Get Replies Quickly', iconColor: 'text-[#FFD700]' },
                  ].map(({ Icon, title, note, iconColor }) => (
                    <div key={title} className="flex min-w-0 items-center justify-center gap-1">
                      <Icon aria-hidden="true" className={`h-3.5 w-3.5 flex-shrink-0 ${iconColor} sm:h-4 sm:w-4`} fill="currentColor" strokeWidth={1.2} />
                      <span className="min-w-0 text-left">
                        <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] text-slate-900 sm:text-[10.5px]">{title}</span>
                        <span className="block whitespace-nowrap text-[8px] font-normal leading-[1.25] text-slate-500 sm:text-[9px]">{note}</span>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-7 sm:mt-9">
                  <div className="flex items-start justify-between gap-1">
                    {[
                      { kind: 'post' as const, title: 'Real Demand', circle: 'bg-[#eef4ff]', disc: 'h-[36px] w-[36px] sm:h-[42px] sm:w-[42px]', size: 'h-[24px] w-[24px] sm:h-[28px] sm:w-[28px]' },
                      { kind: 'verify' as const, title: 'Verified Responses', circle: 'bg-white', disc: 'h-[136px] w-[136px] sm:h-48 sm:w-48', size: 'h-[126px] w-[126px] sm:h-[172px] sm:w-[172px]' },
                      { kind: 'connect' as const, title: 'Connect Safe', circle: 'bg-[#2f7cf6]', disc: 'h-[32px] w-[32px] sm:h-[38px] sm:w-[38px]', size: 'h-[17px] w-[17px] sm:h-[20px] sm:w-[20px]' },
                    ].map(({ kind, title, circle, disc, size }, i) => (
                      <Fragment key={title}>
                        {i > 0 && (
                          <ChevronRight
                            aria-hidden="true"
                            className="mt-[28px] sm:mt-[38px] h-4 w-4 flex-shrink-0 text-slate-300"
                            strokeWidth={2}
                          />
                        )}
                        <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
                          <span className="flex h-[136px] items-center justify-center sm:h-48">
                            <span
                              className={`flex flex-shrink-0 items-center justify-center rounded-full ${disc} ${circle}`}
                            >
                              <ProcessGlyph kind={kind} className={size} />
                            </span>
                          </span>
                          <p className="whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] tracking-[-0.02em] text-slate-800 sm:text-[11px]">
                            {title}
                          </p>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Real-time Verification Status */}
          {submittedEnquiryId && (
            <Card className="mt-6 sm:mt-8 border-2 border-green-200 bg-gradient-to-br from-green-50 via-white to-green-50/30 rounded-2xl sm:rounded-3xl shadow-xl overflow-hidden">
              <CardContent className="p-6 sm:p-8">
                <div className="text-center mb-5 sm:mb-6">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <span className="text-2xl sm:text-3xl">🎉</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-green-800 mb-3">
                    {isPaymentSuccessful ? "Payment Successful!" : "Enquiry Submitted Successfully!"}
                  </h3>
                  <p className="text-sm sm:text-base text-green-700 max-w-2xl mx-auto leading-relaxed">
                    {isPaymentSuccessful 
                      ? "Your premium enquiry is now under review. Check the status below:"
                      : isUserVerified
                        ? "Your enquiry is automatically approved and live thanks to your trust badge!"
                        : "Your enquiry is being processed by AI. Check the status below:"
                    }
                  </p>
                </div>

                {/* Real-time Status Display - Enhanced */}
                <div className="bg-white border-2 border-green-200 rounded-xl p-5 sm:p-6 mb-5 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${
                      enquiryStatus === 'live' || enquiryStatus === 'approved' 
                        ? 'bg-gradient-to-br from-green-500 to-green-600' 
                        : enquiryStatus === 'rejected'
                        ? 'bg-gradient-to-br from-red-500 to-red-600'
                        : 'bg-gradient-to-br from-yellow-500 to-yellow-600'
                    }`}>
                      {enquiryStatus === 'live' || enquiryStatus === 'approved' ? (
                        <Rocket className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
                      ) : enquiryStatus === 'rejected' ? (
                        <X className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
                      ) : (
                        <div className="w-5 h-5 sm:w-6 sm:h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-base sm:text-lg text-slate-800 mb-1.5">
                        {enquiryStatus === 'live' || enquiryStatus === 'approved' 
                          ? '✅ Enquiry Approved!' 
                          : enquiryStatus === 'rejected'
                          ? '❌ Enquiry Rejected'
                          : '⏳ Processing...'
                        }
                      </h4>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {enquiryStatus === 'live' || enquiryStatus === 'approved' 
                          ? 'Your enquiry is now live and visible to sellers!'
                          : enquiryStatus === 'rejected'
                          ? 'Your enquiry was not approved. Please check the requirements and try again.'
                          : 'Our AI is reviewing your enquiry. This usually takes a few seconds...'
                        }
                      </p>
                    </div>
                  </div>
                  
                  {/* Real-time status indicator - Enhanced */}
                  <div className="mt-4 pt-4 border-t border-green-200 flex items-center justify-center">
                    <div className="flex items-center space-x-2.5 text-xs sm:text-sm text-slate-600 font-medium">
                      <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse shadow-sm"></div>
                      <span>Real-time updates active</span>
                    </div>
                  </div>
                </div>
                
                {/* Debug: Manual status check button - Enhanced */}
                <div className="mt-4 text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (submittedEnquiryId) {
                        try {
                          const enquiryRef = doc(db, "enquiries", submittedEnquiryId);
                          const docSnap = await getDoc(enquiryRef);
                          if (docSnap.exists()) {
                            const data = docSnap.data();
                            console.log('Manual status check:', data.status);
                            setEnquiryStatus(data.status);
                            toast({
                              title: "Status Check",
                              description: `Current status: ${data.status}`,
                            });
                          }
                        } catch (error) {
                          console.error('Manual status check failed:', error);
                        }
                      }
                    }}
                    className="text-xs sm:text-sm border-2 border-slate-300 hover:border-slate-400 rounded-lg px-4 py-2"
                  >
                    Check Status Manually
                  </Button>
                </div>
                
                <div className="mt-6 sm:mt-8 text-center flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubmittedEnquiryId(null);
                      setEnquiryStatus('pending');
                      setIsEnquiryApproved(false);
                      setIsPaymentSuccessful(false);
                      // Reset form
                      setTitle("");
                      setDescription("");
                      autoDescPointsRef.current = [];
                      setCategory("");
                      setBudget("");
                      setLocation("");
                      setDeadline(null);
                      setSelectedPlan(null);
                      setNotes("");
                      setIdFrontImage(null);
                      setIdBackImage(null);
                      // Clear reference images
                      setReferenceImageUrls([]);
                      setReferenceUploadProgresses([]);
                    }}
                    className="border-2 border-green-300 text-green-700 hover:bg-green-50 px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-semibold transition-all duration-200"
                  >
                    Submit Another
                  </Button>
                  <Button
                    onClick={() => navigate("/enquiries")}
                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  >
                    View Live Enquiries
                  </Button>
                </div>

                {/* Auto-navigate when approved */}
                {(enquiryStatus === 'live' || enquiryStatus === 'approved') && (
                  <div className="mt-3 text-center">
                    <p className="text-xs text-green-600">
                      Redirecting to live enquiries page in 3 seconds...
                    </p>
                  </div>
                )}
                
                {/* Auto-navigate when rejected */}
                {enquiryStatus === 'rejected' && (
                  <div className="mt-3 text-center">
                    <p className="text-xs text-red-600">
                      Redirecting to dashboard in 3 seconds...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Upgrade Prompt — hidden for now (₹10 paid enquiries unlock everything).
              Kept intact for future credit-based plans; flip `false` to re-enable. */}
          {false && showUpgrade && (
            <UpgradePrompt
              type="enquiry"
              onUpgrade={() => {
                setShowUpgrade(false);
                // In real app, this would activate premium features
                alert('Premium features activated! You can now post unlimited enquiries.');
              }}
            />
          )}
        </div>

        {/* Photos & Verify tab: three reassurances and a small checklist strip,
            sitting under the card and above the phone doodle. Decorative only. */}
        {!isSubmitted && step === 6 && (
          <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
            <div className="mx-auto max-w-3xl">
              <div className="mx-auto grid max-w-xl grid-cols-3 items-center gap-x-1">
                {[
                  { Icon: Camera, title: 'Real photos', note: 'Clear and lit' },
                  { Icon: ShieldCheck, title: 'ID private', note: 'Never shown' },
                  { Icon: Zap, title: 'Goes live', note: 'After review' },
                ].map(({ Icon, title, note }) => (
                  <div key={title} className="flex min-w-0 items-center justify-center gap-1">
                    <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black sm:h-4 sm:w-4" fill="currentColor" strokeWidth={1.2} />
                    <span className="min-w-0 text-left">
                      <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] text-slate-900 sm:text-[10.5px]">{title}</span>
                      <span className="block whitespace-nowrap text-[8px] font-normal leading-[1.25] text-slate-500 sm:text-[9px]">{note}</span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Checklist strip: photos, verify, then it goes live */}
              <div aria-hidden="true" className="mt-7 sm:mt-9">
                <div className="relative">
                  <div className="absolute left-[16.666%] right-[16.666%] top-[13px] h-[2px] rounded-full bg-slate-200" />
                  <div className="relative flex items-start justify-between">
                    {[
                      { label: 'Photos', note: 'Optional', done: true },
                      { label: 'Verify', note: 'Trust badge', done: true },
                      { label: 'Post', note: 'After review', done: false },
                    ].map((s) => (
                      <div key={s.label} className="flex w-1/3 flex-col items-center">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${s.done ? 'border-[#15803d] bg-[#15803d]' : 'border-slate-300 bg-white'}`}>
                          <Check aria-hidden="true" className={`h-3 w-3 ${s.done ? 'text-white' : 'text-slate-300'}`} strokeWidth={3.5} />
                        </span>
                        <span className="mt-1.5 text-[9.5px] font-bold leading-tight text-slate-900">{s.label}</span>
                        <span className="text-[8px] leading-tight text-slate-500">{s.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Location tab: three reassurances and a small distance strip, sitting
            under the card and above the phone doodle. Decorative only — the pin
            and its map picker are untouched. */}
        {!isSubmitted && isLocationStep && (
          <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
            <div className="mx-auto max-w-3xl">
              <div className="mx-auto grid max-w-xl grid-cols-3 items-center gap-x-1">
                {[
                  { Icon: MapPin, title: 'Pin the area', note: 'Just the locality' },
                  { Icon: Lock, title: 'Stay private', note: 'No house number' },
                  { Icon: Home, title: 'Local only', note: 'Nearby sellers' },
                ].map(({ Icon, title, note }) => (
                  <div key={title} className="flex min-w-0 items-center justify-center gap-1">
                    <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black sm:h-4 sm:w-4" fill="currentColor" strokeWidth={1.2} />
                    <span className="min-w-0 text-left">
                      <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] text-slate-900 sm:text-[10.5px]">{title}</span>
                      <span className="block whitespace-nowrap text-[8px] font-normal leading-[1.25] text-slate-500 sm:text-[9px]">{note}</span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Distance strip: how far the enquiry travels from your pin */}
              <div aria-hidden="true" className="mt-7 sm:mt-9">
                <div className="relative h-4">
                  <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-slate-200" />
                  <div className="absolute left-0 right-[50%] top-1/2 h-[6px] -translate-y-1/2 rounded-full bg-[#15803d]" />
                  <span className="absolute left-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-[#15803d]" />
                  <span className="absolute right-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-slate-300" />
                  <span className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#15803d] shadow-[0_1px_3px_rgba(15,23,42,0.25)]" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between text-[8px] leading-tight text-slate-500">
                  <span>Your area</span>
                  <span className="text-[9px] font-bold text-slate-900">Nearby</span>
                  <span>City wide</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Budget tab: three reassurances and a small price-range strip, sitting
            under the card and above the phone doodle. Decorative only — the
            budget field and the open-to-discussion picker stay as they are. */}
        {!isSubmitted && step === 4 && (
          <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
            <div className="mx-auto max-w-3xl">
              <div className="mx-auto grid max-w-xl grid-cols-3 items-center gap-x-1">
                {[
                  { Icon: IndianRupee, title: 'Set a ballpark', note: 'Not binding' },
                  { Icon: Scale, title: 'Talk price', note: 'Sellers counter' },
                  { Icon: CheckCircle2, title: 'Best fit', note: 'Inside range' },
                ].map(({ Icon, title, note }) => (
                  <div key={title} className="flex min-w-0 items-center justify-center gap-1">
                    <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black sm:h-4 sm:w-4" fill="currentColor" strokeWidth={1.2} />
                    <span className="min-w-0 text-left">
                      <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] text-slate-900 sm:text-[10.5px]">{title}</span>
                      <span className="block whitespace-nowrap text-[8px] font-normal leading-[1.25] text-slate-500 sm:text-[9px]">{note}</span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Range strip: a quiet rail with the comfortable band shaded in */}
              <div aria-hidden="true" className="mt-7 sm:mt-9">
                <div className="relative h-4">
                  <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-slate-200" />
                  <div className="absolute left-[30%] right-[30%] top-1/2 h-[6px] -translate-y-1/2 rounded-full bg-[#15803d]" />
                  <span className="absolute left-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-slate-300" />
                  <span className="absolute right-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-slate-300" />
                  <span className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#15803d] shadow-[0_1px_3px_rgba(15,23,42,0.25)]" />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between text-[8px] leading-tight text-slate-500">
                  <span>Too low</span>
                  <span className="text-[9px] font-bold text-slate-900">Your range</span>
                  <span>Too high</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Deadline tab: three reassurances and a small timeline, sitting under
            the card and above the phone doodle. Decorative only — no state, no
            handlers — and themed around timing rather than the posting flow. */}
        {!isSubmitted && step === 5 && (
          <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
            <div className="mx-auto max-w-3xl">
              <div className="mx-auto grid max-w-xl grid-cols-3 items-center gap-x-1">
                {[
                  { Icon: CalendarIcon, title: 'Pick a date', note: 'Plan ahead' },
                  { Icon: Zap, title: 'Clear urgency', note: 'Fast replies' },
                  { Icon: CheckCircle2, title: 'Close on time', note: 'No loose ends' },
                ].map(({ Icon, title, note }) => (
                  <div key={title} className="flex min-w-0 items-center justify-center gap-1">
                    <Icon aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-black sm:h-4 sm:w-4" fill="currentColor" strokeWidth={1.2} />
                    <span className="min-w-0 text-left">
                      <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-[1.2] text-slate-900 sm:text-[10.5px]">{title}</span>
                      <span className="block whitespace-nowrap text-[8px] font-normal leading-[1.25] text-slate-500 sm:text-[9px]">{note}</span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Timing strip: today → your deadline → the deal */}
              <div aria-hidden="true" className="mt-7 sm:mt-9">
                <div className="relative">
                  {/* Rail runs dot-centre to dot-centre: each third is 33.3%, so the
                      outer dots sit at 16.66% and 83.3% at any screen width. */}
                  <div className="absolute left-[16.666%] right-[16.666%] top-[13px] h-[2px] rounded-full bg-slate-200" />
                  <div className="relative flex items-start justify-between">
                    {[
                      { label: 'Today', note: 'You post', done: false },
                      { label: 'Deadline', note: 'You decide', done: false },
                      { label: 'Deal', note: 'On time', done: true },
                    ].map((s, i) => (
                      <div key={s.label} className="flex w-1/3 flex-col items-center">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${s.done ? 'border-[#15803d] bg-[#15803d]' : i === 1 ? 'border-[#15803d] bg-white' : 'border-slate-300 bg-white'}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${s.done ? 'bg-white' : i === 1 ? 'bg-[#15803d]' : 'bg-slate-400'}`} />
                        </span>
                        <span className="mt-1.5 text-[9.5px] font-bold leading-tight text-slate-900">{s.label}</span>
                        <span className="text-[8px] leading-tight text-slate-500">{s.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Phones only, Budget and Deadline tabs: a quiet safety card filling the
            space the sketch used to take. Decorative, plain markup. */}
        {!isSubmitted && (step === 4 || step === 5) && (
          <div className="sm:hidden px-4 pt-16 pb-2">
            <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: ShieldCheck, title: 'Verified', note: 'Real people' },
                  { Icon: Lock, title: 'Private', note: 'Contacts hidden' },
                  { Icon: Stamp, title: 'Precise', note: 'Exact ask' },
                ].map(({ Icon, title, note }) => (
                  <div key={title} className="flex min-w-0 flex-col items-center gap-1 text-center">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-50">
                      <Icon aria-hidden="true" className="h-3.5 w-3.5 text-black" fill="currentColor" strokeWidth={1.2} />
                    </span>
                    <span className="block w-full truncate whitespace-nowrap text-[9px] font-semibold leading-[1.15] text-slate-900">{title}</span>
                    <span className="block w-full truncate whitespace-nowrap text-[7.5px] font-normal leading-[1.15] text-slate-500">{note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Phones only: the sketch sits directly under the form card, using the
            space that used to run empty down to the footer. The Budget and
            Deadline tabs carry their own strips instead, so it is skipped there. */}
        {step !== 4 && step !== 5 && (
          <div className={`sm:hidden px-4 text-gray-900 ${isLocationStep ? 'pt-6' : 'pt-4'}`}>
            <DealFlowSketch className="w-full h-auto" />
          </div>
        )}
      </div>

      {/* Simplified Payment Modal */}
      {showPaymentModal && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPaymentModal(false);
              }
            }}
          >
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">💳 Test Payment</h2>
                <button 
                  onClick={() => setShowPaymentModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                <p className="font-semibold text-blue-800">Amount: ₹{selectedPlan?.price || 0}</p>
                <p className="text-sm text-blue-600">
                  {selectedPlan?.name || 'Premium Enquiry'}
                </p>
                <p className="text-xs text-blue-500 mt-1">
                  🧪 Test Mode - Payment will always succeed
                </p>
              </div>

              <div className="space-y-3 mb-4">
                <input 
                  type="text" 
                  placeholder="Card Number: 1234 5678 9012 3456"
                  value={paymentDetails.cardNumber}
                  onChange={(e) => setPaymentDetails(prev => ({ ...prev, cardNumber: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded text-xs sm:text-base"
                />
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="MM/YY"
                    value={paymentDetails.expiryDate}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\D/g, ''); // Remove non-digits
                      if (value.length >= 2) {
                        value = value.slice(0, 2) + '/' + value.slice(2, 4);
                      }
                      setPaymentDetails(prev => ({ ...prev, expiryDate: value }));
                    }}
                    maxLength={5}
                    className="flex-1 p-2 border border-gray-300 rounded text-xs sm:text-base"
                  />
                  <input 
                    type="text" 
                    placeholder="CVV"
                    value={paymentDetails.cvv}
                    onChange={(e) => setPaymentDetails(prev => ({ ...prev, cvv: e.target.value }))}
                    className="flex-1 p-2 border border-gray-300 rounded text-xs sm:text-base"
                  />
                </div>
                <input 
                  type="text" 
                  placeholder="Cardholder Name"
                  value={paymentDetails.name}
                  onChange={(e) => setPaymentDetails(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded text-xs sm:text-base"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentStep('form');
                    setPaymentDetails({ cardNumber: '', expiryDate: '', cvv: '', name: '' });
                  }}
                  className="flex-1 py-2 px-4 bg-gray-500 text-white rounded hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePayment}
                  disabled={paymentLoading || !paymentDetails.cardNumber || !paymentDetails.expiryDate || !paymentDetails.cvv || !paymentDetails.name}
                  className="flex-1 py-2 px-4 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                >
                  {paymentLoading ? 'Processing...' : 'Pay Now'}
                </button>
            </div>
          </div>
        </div>
      )}

    </Layout>
  );
};