import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import SellShell from '../components/SellShell';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SELL_CATEGORIES, SELL_LOCATIONS } from '../constants';
import { NO_CONDITION_CATEGORIES } from '@/constants/categories';
import { listMarketplace, expireOverdueListings } from '../services/sellDb';
import { parseNLSearch, isNLSearchQuery, type NLFilters } from '../services/nlSearch';
import type { SellListing } from '../types';
import { MapPin, Tag, IndianRupee, ImageOff, Search, SlidersHorizontal, X, Map, Navigation, LayoutGrid, List, CheckCircle, Smartphone, Laptop, Headphones, Sofa, Home, Shirt, Car, Wrench, Sprout, Palette, Gem, Baby, Briefcase, BookOpen, Music, Gamepad2, Utensils, Dumbbell, PawPrint, Camera, Building2, Scale,  Megaphone, Recycle, Stethoscope, Shield, Gift, Zap, Package, Truck, Plane, ShoppingBag, Hammer, Sparkles, Heart, User, Bookmark, Footprints, ChevronRight } from 'lucide-react';
import ShareButton from '../components/ShareButton';
import { MapLocationPickerLazy as MapLocationPicker } from '@/components/MapLocationPickerLazy';
import { RotatingHint } from '@/components/RotatingHint';
import type { MapLocationAddress, SortReferenceLocation } from '@/types/mapLocation';
import { haversineKm } from '@/lib/haversine';
import { loadNearestRadiusKm, saveNearestRadiusKm } from '@/lib/nearestRadiusStorage';
import { geocodeLocationText } from '@/lib/geocodeText';
import { reverseGeocodeToMapLocation } from '@/lib/reverseGeocode';
import { db } from '@/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { fetchProfilesByUids } from '@/lib/profileCache';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingAnimation } from '@/components/LoadingAnimation';
import { locationDistrictLabel, locationMatchTier } from '@/lib/regionalListingPoster';
import { keywordTitleHit } from '@/lib/keywordSearch';

// Category icon mapping
const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  'electronics': Zap,
  'mobiles': Smartphone,
  'car': Car,
  'bike': Zap,
  'laptops': Laptop,
  'furniture': Sofa,
  'home': Home,
  'fashion': Shirt,
  'vehicles': Car,
  'services': Wrench,
  'agriculture-farming': Sprout,
  'antiques': Gem,
  'art': Palette,
  'baby-kids': Baby,
  'bags-luggage': ShoppingBag,
  'beauty-products': Sparkles,
  'bicycles': Zap,
  'books-publications': BookOpen,
  'business': Briefcase,
  'childcare-family': Baby,
  'collectibles': Gem,
  'construction-renovation': Hammer,
  'education-training': BookOpen,
  'entertainment-media': Music,
  'events-entertainment': Music,
  'food-beverage': Utensils,
  'gaming-recreation': Gamepad2,
  'government-public': Shield,
  'health-beauty': Stethoscope,
  'insurance-services': Shield,
  'jobs': Briefcase,
  'jewelry-accessories': Gem,
  'legal-financial': Scale,
  'marketing-advertising': Megaphone,
  'digital-it-services': Laptop,
  'audio-headphones': Headphones,
  'memorabilia': Gift,
  'musical-instruments': Music,
  'musical-accessories': Music,
  'musical-services': Music,
  'non-profit-charity': Heart,
  'office-supplies': Briefcase,
  'personal': User,
  'pets': PawPrint,
  'photography-cameras': Camera,
  'camera': Camera,
  'photography': Camera,
  'fitness-gym-equipment': Dumbbell,
  'garden-outdoor': Sprout,
  'kitchen-dining': Utensils,
  'raw-materials-industrial': Package,
  'real-estate': Building2,
  'real-estate-services': Building2,
  'renewable-energy': Zap,
  'cleaning-services': Sparkles,
  'security-safety': Shield,
  'sneakers': Footprints,
  'souvenir': Gift,
  'sports-outdoor': Dumbbell,
  'thrift': ShoppingBag,
  'technology': Laptop,
  'tools-equipment': Wrench,
  'transportation-logistics': Truck,
  'travel-tourism': Plane,
  'tutoring-lessons': BookOpen,
  'vintage': Gem,
  'waste-management': Recycle,
  'wedding-events': Heart,
  'medical-equipment': Stethoscope,
  'appliances': Sofa,
  'other': Tag,
};

// Icon shown when a listing has no images — uses the listing's first
// selected category (primary), falling back to its `category` field.
function ListingCategoryIcon({ listing, className }: { listing: SellListing; className: string }) {
  const cats = (listing as any).categories;
  const first = (Array.isArray(cats) && cats[0]) || listing.category;
  const Icon = (first && CATEGORY_ICONS[first]) || Tag;
  return <Icon className={className} strokeWidth={1.75} />;
}

// Saved map point of a listing, or null when it is missing/empty (null and
// undefined must not turn into 0,0 through Number()).
function listingCoords(l: SellListing): { lat: number; lng: number } | null {
  const rawLat = (l as any).latitude;
  const rawLng = (l as any).longitude;
  if (rawLat === null || rawLat === undefined || rawLat === '' || rawLng === null || rawLng === undefined || rawLng === '') return null;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

function formatPrice(l: SellListing) {
  const fmt = (n: number) => n.toLocaleString('en-IN');
  if ((l as any).priceType === 'discussion') return 'Open to discussion';
  if (l.priceType === 'range') return `₹${fmt(l.priceMax ?? l.priceMin ?? 0)}`;
  return l.price ? `₹${fmt(l.price)}` : '₹—';
}

function formatPostedDate(dateString: any): string {
  try {
    let date: Date;
    if (dateString?.toDate && typeof dateString.toDate === 'function') {
      date = dateString.toDate();
    } else if (dateString?.seconds !== undefined) {
      date = new Date(dateString.seconds * 1000 + (dateString.nanoseconds || 0) / 1000000);
    } else if (dateString instanceof Date) {
      date = dateString;
    } else if (typeof dateString === 'string' || typeof dateString === 'number') {
      date = new Date(dateString);
    } else {
      return '';
    }
    if (!date || isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

// Rotating search-placeholder hints — the original NL example first, then category keywords
const SEARCH_HINTS: string[] = [
  'Search listings…',
  'Search listings… or try "used car under 2 lakh"',
  ...SELL_CATEGORIES.map((c) => `Search listings… or try "${c.label.toLowerCase()}"`),
];

export default function Marketplace() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState<string>('all');
  const [location, setLocation] = useState<string>('all');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [trustBadgeOnly, setTrustBadgeOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<SellListing[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [shuffledListings, setShuffledListings] = useState<SellListing[]>([]);
  const { user } = useAuth();
  const [savedListingIds, setSavedListingIds] = useState<Set<string>>(new Set());

  // "Near me" radius filter (mirrors the EnquiryWall nearest flow):
  // nearRef = applied filter; nearDraft = location chosen but not yet submitted
  const [nearRef, setNearRef] = useState<SortReferenceLocation | null>(null);
  const [nearDraft, setNearDraft] = useState<SortReferenceLocation | null>(null);
  const [nearStep, setNearStep] = useState(false);
  const [nearPickerOpen, setNearPickerOpen] = useState(false);
  const [nearRadiusKm, setNearRadiusKm] = useState<number>(() => loadNearestRadiusKm());
  const [nearLocating, setNearLocating] = useState(false);
  const [nearGeoError, setNearGeoError] = useState<string | null>(null);
  const [nearPlace, setNearPlace] = useState('');

  // Natural-language search: parsed suggestion (live) + auto-applied structured overlay
  const [nlFilters, setNlFilters] = useState<NLFilters | null>(null);
  const [nlSuggestion, setNlSuggestion] = useState<NLFilters | null>(null);
  const nlSuppressRef = useRef<string | null>(null);

  // Keyword add-up: plain 4+ letter search with no natural-language sentence
  // ("car in kochi" stays on the old NL flow). It only adds brand/detail
  // matches and the place → district → state → India order.
  const searchTrimmed = search.trim();
  const parsedPreview = useMemo(() => parseNLSearch(search), [search]);

  // Load user's saved listing IDs (profiles.savedListings - same store as the listing page save)
  useEffect(() => {
    if (!user?.uid) { setSavedListingIds(new Set()); return; }
    let cancelled = false;
    getDoc(doc(db, 'profiles', user.uid)).then(snap => {
      if (!cancelled) setSavedListingIds(new Set((snap.data()?.savedListings || []) as string[]));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [user?.uid]);

  const toggleSaveListing = async (e: React.MouseEvent, listingId: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user) {
      sessionStorage.setItem('returnAfterSignIn', window.location.pathname);
      navigate('/signin');
      return;
    }
    const isSaved = savedListingIds.has(listingId);
    setSavedListingIds(prev => {
      const next = new Set(prev);
      if (isSaved) next.delete(listingId); else next.add(listingId);
      return next;
    });
    try {
      await updateDoc(doc(db, 'profiles', user.uid), isSaved
        ? { savedListings: arrayRemove(listingId) }
        : { savedListings: arrayUnion(listingId) }
      );
    } catch (err) {
      console.error('Failed to update saved listings:', err);
      setSavedListingIds(prev => {
        const next = new Set(prev);
        if (isSaved) next.add(listingId); else next.delete(listingId);
        return next;
      });
    }
  };

  // Scroll to top on page change
  const prevPage = useRef(page);
  useEffect(() => {
    if (page !== prevPage.current) {
      prevPage.current = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [page]);

  // Auto-shuffle listings every 5 minutes when no filters/search
  const noFiltersActive = search.trim() === '' && category === 'all' && location === 'all' && !nearRef;

  // Seller profiles for trust badge
  const [sellerProfiles, setSellerProfiles] = useState<Record<string, any>>({});

  useEffect(() => {
    if (listings.length === 0) return;
    const uniqueIds = Array.from(new Set(listings.map(l => l.sellerId).filter(Boolean))) as string[];
    const fetchProfiles = async () => {
      // Shared TTL cache — repeated loads / silent refreshes skip Firestore for
      // sellers we've already resolved, instead of a fresh getDoc per seller.
      const profiles = await fetchProfilesByUids(uniqueIds);
      setSellerProfiles(profiles);
    };
    fetchProfiles();
  }, [listings]);

  // Location popup
  const [locPopupOpen, setLocPopupOpen] = useState(false);
  const [locPopupPos, setLocPopupPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [locSearch, setLocSearch] = useState('');
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const locPopupRef = useRef<HTMLDivElement>(null);

  // Location-only filter (no category, text, budget, trust badge or near-me):
  // do not hide other places — fetch all and order chosen place → district →
  // state → India on the client.
  const locationOnly = location !== 'all' && category === 'all' && search.trim() === ''
    && priceMin.trim() === '' && priceMax.trim() === '' && !trustBadgeOnly && !nearRef;
  // "car"/"cars" is a 3-letter keyword, but it still gets the full keyword
  // search and location widening like "car in kochi" does.
  const carKeywordOnly = /^cars?$/i.test(search.trim());

  // `silent` = background refresh (focus/timer): refresh the grid in place
  // without flashing the loading spinner over results the user is reading.
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      // AI NL-search family: car ↔ vehicles share one bucket so neither hides the other
      const CATEGORY_FAMILY: Record<string, string[]> = { car: ['car', 'vehicles'], vehicles: ['car', 'vehicles'] };
      const parsed = parseNLSearch(search);
      const q = search.trim();
      // Plain 4+ letter keyword search (not a parsed NL sentence) — additive only.
      const isKeywordAddUp = (q.length >= 4 || carKeywordOnly) && !(parsed && isNLSearchQuery(q, parsed));
      const cats = CATEGORY_FAMILY[category];
      // When the dropdown is 'all' but the parser detected a category from the
      // text (e.g. searching "bike"), honor it — otherwise the stripped text
      // query is empty and every listing matches.
      const parsedCats = parsed?.category ? (CATEGORY_FAMILY[parsed.category] ?? [parsed.category]) : undefined;
      const effectiveCats = cats ?? parsedCats;
      // Text query = residual keywords only (the sentence minus what the parser
      // extracted), so "toyota car under 100000" doesn't text-match itself to zero.
      const textQuery = isKeywordAddUp ? q : (parsed?.search ?? search);
      // With a location filter picked and a search active, keep other places and
      // order them place → district → state → India on the client (e.g. "car at
      // kochi" widens to Ernakulam, then Kerala, then India).
      const softLocation = location !== 'all' && (locationOnly || q.length >= 4 || carKeywordOnly);
      const data = await listMarketplace({
        search: textQuery,
        matchAllDetails: isKeywordAddUp,
        categories: effectiveCats,
        category: effectiveCats ? undefined : category === 'all' ? undefined : category,
        location: softLocation || location === 'all' ? undefined : location,
        // Instant first paint from the persistent local cache — re-entry and
        // slow networks show last session's results immediately, then the
        // server read below refreshes them.
        onCache: (cached) => setListings(cached),
      });
      setListings(data);
      return true;
    } catch (err: any) {
      console.error('Marketplace load error:', err);
      setError(err?.message || 'Failed to load listings');
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, category, location, locationOnly, carKeywordOnly]);

  // Silent refresh: keep listings current without the spinner/flicker of a
  // full reload — refresh when the tab regains focus/visibility and every 60s
  // while visible. Reuses the exact same load path, so filters/search are
  // preserved and no state is reset.
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; }, [load]);
  const loadInFlightRef = useRef(false);
  useEffect(() => {
    const silentRefresh = async () => {
      if (document.hidden || loadInFlightRef.current) return;
      loadInFlightRef.current = true;
      try {
        await loadRef.current(true);
      } finally {
        loadInFlightRef.current = false;
      }
    };
    const onFocus = () => { if (!document.hidden) silentRefresh(); };
    const onVisibility = () => { if (!document.hidden) silentRefresh(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = setInterval(silentRefresh, 60000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setPage(0);
    load();
    // ⏱️ Watchdog: if the query hangs (stuck long-poll / corrupted offline
    // cache), stop the spinner after 12s instead of showing “Searching…” forever.
    const watchdog = setTimeout(() => setLoading(false), 12000);
    return () => clearTimeout(watchdog);
  }, [search, category, location]);

  // Background sweep: flip overdue deadline listings (food / jobs /
  // agriculture) to 'expired'. Fire-and-forget — the client-side deadline
  // filter in listMarketplace keeps buyers away from overdue listings even
  // before the sweep lands.
  useEffect(() => {
    expireOverdueListings().catch(() => {});
  }, []);

  // Live natural-language search: parse while typing and AUTO-APPLY (debounced) —
  // results progress as the sentence takes shape, no extra Apply click needed.
  useEffect(() => {
    const q = search.trim();
    if (q.length < 4) { setNlSuggestion(null); setNlFilters(null); return; }
    const t = setTimeout(() => {
      const parsed = parseNLSearch(q);
      // Only sentence-like queries engage the AI layer — plain keywords stay pure text search
      if (!parsed || !isNLSearchQuery(q, parsed)) { setNlSuggestion(null); setNlFilters(null); return; }
      setNlSuggestion(parsed);
      if (nlSuppressRef.current === q) return; // user dismissed the overlay for this exact text
      nlSuppressRef.current = null;
      setNlFilters(parsed);
      if (parsed.category && parsed.category !== category) setCategory(parsed.category);
      if (parsed.location && parsed.location !== location) { setLocation(parsed.location); setLocSearch(parsed.location); }
      if (parsed.priceMin) setPriceMin(parsed.priceMin);
      if (parsed.priceMax) setPriceMax(parsed.priceMax);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Shuffle effect: every 5 minutes when no filters/search active
  useEffect(() => {
    if (!noFiltersActive || listings.length <= 1) {
      setShuffledListings(listings);
      return;
    }
    const shuffle = (arr: SellListing[]) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    setShuffledListings(shuffle(listings));
    const timer = setInterval(() => setShuffledListings(shuffle(listings)), 300000);
    return () => clearInterval(timer);
  }, [listings, noFiltersActive]);

  // Auto-detect category from search term
  const detectedCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || q.length < 2) return null;
    return SELL_CATEGORIES.find(c => c.label.toLowerCase().includes(q) || q.includes(c.label.toLowerCase()))?.value ?? null;
  }, [search]);

  // Suggested category badge shown when search matches a category but filter isn't set
  const showCategorySuggestion = detectedCategory && category !== detectedCategory;

  const canSearch = search.trim().length === 0 || search.trim().length >= 2;

  // Structured-details / condition check applied on top of the fetched results.
  // Soft matching: a listing MISSING a detail (older listings have details: null)
  // still counts as a possible match; only a present-but-different value excludes it.
  const nlMatches = useCallback((l: SellListing): boolean => {
    if (!nlFilters) return true;
    const d = (l.details ?? {}) as Record<string, string>;
    if (nlFilters.condition && l.condition !== nlFilters.condition) return false;
    const w = nlFilters.details;
    const eq = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
    if (w.brand && eq(d.brand, w.brand) === false && d.brand) return false;
    if (w.transmission && d.transmission && !eq(d.transmission, w.transmission)) return false;
    if (w.fuel && d.fuel && !eq(d.fuel, w.fuel)) return false;
    if (w.year && d.year && d.year !== w.year) return false;
    if (w.ownership && d.ownership && !eq(d.ownership, w.ownership)) return false;
    if (w.ram && d.ram && d.ram !== w.ram) return false;
    if (w.storage && d.storage && d.storage !== w.storage) return false;
    if (w.bhk && d.bhk && d.bhk !== w.bhk) return false;
    if (w.kmsDriven) {
      const kms = parseInt(String(d.kmsDriven ?? '').replace(/[^0-9]/g, ''), 10);
      const wantKm = parseInt(w.kmsDriven, 10);
      if (!isNaN(kms) && !isNaN(wantKm) && kms > wantKm) return false;
    }
    return true;
  }, [nlFilters]);

  // How strongly a listing matches the parsed details (exact fields = higher score).
  // Used to rank: hard matches first, soft (missing-details) matches after.
  const nlStrength = useCallback((l: SellListing): number => {
    if (!nlFilters) return 0;
    const d = (l.details ?? {}) as Record<string, string>;
    const w = nlFilters.details;
    let score = 0;
    const eq = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
    if (w.brand && eq(d.brand, w.brand)) score += 3;
    if (w.transmission && eq(d.transmission, w.transmission)) score += 1;
    if (w.fuel && eq(d.fuel, w.fuel)) score += 1;
    if (w.year && d.year === w.year) score += 1;
    if (nlFilters.condition && l.condition === nlFilters.condition) score += 1;
    return score;
  }, [nlFilters]);

  // Categories that are effectively the same family in this app (cars get listed
  // under both 'car' and 'vehicles') — sibling categories pass the category filter.
  const CATEGORY_SIBLINGS: Record<string, string[]> = { car: ['vehicles'], vehicles: ['car'] };

  // Effective price of a listing used for budget filtering (range → its max number).
  const listingPrice = (l: SellListing): number => {
    if (l.priceType === 'range') return l.priceMax ?? l.priceMin ?? l.price ?? 0;
    return l.price ?? l.priceMin ?? l.priceMax ?? 0;
  };

  const minVal = priceMin ? Math.max(0, parseFloat(priceMin.replace(/[^0-9]/g, ''))) : null;
  const maxVal = priceMax ? Math.max(0, parseFloat(priceMax.replace(/[^0-9]/g, ''))) : null;
  const budgetActive = minVal !== null || maxVal !== null;
  const hasFilters = category !== 'all' || location !== 'all' || budgetActive || trustBadgeOnly || !!nearRef;

  // Show Indian-style thousand separators (e.g. 1,00,000) while typing.
  const toInr = (raw: string): string => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (!digits) return '';
    return Number(digits).toLocaleString('en-IN');
  };



  // Choose on map
  const handleMapSelect = useCallback((_lat: number, _lng: number, address: MapLocationAddress) => {
    const city = address.city || address.state || 'Other';
    setLocation(city);
    setLocSearch(city);
    setMapPickerOpen(false);
    setLocPopupOpen(false);
    load();
  }, [load]);

  // "Use my location": ask the browser for permission, then place the radius
  // step at the user's GPS point (reverse-geocoded for a readable address).
  const handleUseMyLocation = useCallback(() => {
    setNearGeoError(null);
    if (!navigator.geolocation) {
      setNearGeoError('Your browser does not support location.');
      return;
    }
    if (window.isSecureContext === false) {
      setNearGeoError('Location needs a secure (https) connection.');
      return;
    }
    setNearLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let formatted: string | null = null;
        let place = '';
        try {
          const addr = await reverseGeocodeToMapLocation(lat, lng);
          formatted = addr.formatted_address || [addr.city, addr.state, addr.country].filter(Boolean).join(', ') || null;
          place = addr.city || (formatted ? formatted.split(',')[0].trim() : '');
        } catch {}
        setNearRef({ lat, lng, formatted_address: formatted });
        setNearPlace(place);
        setNearDraft(null);
        setNearStep(false);
        setNearLocating(false);
        setLocPopupOpen(false);
      },
      (err) => {
        setNearLocating(false);
        setNearGeoError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow it in your browser settings or choose on map.'
            : err.code === err.TIMEOUT
              ? 'Could not get your location in time. Try again or choose on map.'
              : 'Could not get your location. Try again or choose on map.',
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }, []);

  // Close popup on outside click
  useEffect(() => {
    if (!locPopupOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (locPopupRef.current && !locPopupRef.current.contains(e.target as Node)) {
        setLocPopupOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [locPopupOpen]);

  const filteredLocations = useMemo(() => {
    if (!locSearch) return SELL_LOCATIONS.filter(l => l !== 'Other');
    return SELL_LOCATIONS.filter(l => l !== 'Other' && l.toLowerCase().includes(locSearch.toLowerCase()));
  }, [locSearch]);

  const activeLocationLabel = nearRef
    ? (nearPlace || 'Near me')
    : location === 'all' ? 'Locations' : location;

  // Apply budget (min/max) and trust-badge filters on top of the fetched results.
  const budgetFilteredListings = useMemo(() => {
    const base = noFiltersActive ? shuffledListings : listings;
    if (!budgetActive && !trustBadgeOnly) return base;
    return base.filter((l) => {
      if (budgetActive) {
        const p = listingPrice(l);
        if (minVal !== null && p < minVal) return false;
        if (maxVal !== null && p > maxVal) return false;
      }
      if (trustBadgeOnly && !sellerProfiles[l.sellerId]?.isProfileVerified) return false;
      return true;
    });
  }, [noFiltersActive, shuffledListings, listings, budgetActive, trustBadgeOnly, minVal, maxVal, sellerProfiles]);

  // Apply the near-me radius filter on top of fetched results, closest first.
  // Runs after budget/trust filtering so it composes with every existing filter.
  // Listings without map-pin coordinates fall back to geocoding their saved
  // text location (async, cached); unknowns are hidden while a radius is active.
  const [textCoordMap, setTextCoordMap] = useState<Record<string, { lat: number; lng: number } | null>>({});
  // Coordinates of the chosen Location filter, so listings close to it come
  // first inside the same tier (e.g. Mannarkkad -> Ernakulam before
  // Thiruvananthapuram).
  const [chosenCoords, setChosenCoords] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    if (location === 'all') { setChosenCoords(null); return; }
    let cancelled = false;
    geocodeLocationText(location).then((c) => { if (!cancelled) setChosenCoords(c); });
    return () => { cancelled = true; };
  }, [location]);
  useEffect(() => {
    if (!nearRef && !chosenCoords) return;
    // Unique location texts that still need a map point. Keep the raw text
    // for geocoding and a normalised key for lookups.
    const missing: Record<string, string> = {};
    for (const l of budgetFilteredListings) {
      // Near me uses the saved map point; a chosen Location ranks by the
      // place name shown on the card, so its text is geocoded too.
      if (nearRef && listingCoords(l)) continue;
      const raw = (l.location || '').trim();
      const key = raw.toLowerCase();
      if (!key || textCoordMap[key] !== undefined || Object.prototype.hasOwnProperty.call(missing, key)) continue;
      missing[key] = raw;
    }
    const entries = Object.entries(missing);
    if (entries.length === 0) return;
    let cancelled = false;
    (async () => {
      // Save each point as soon as it arrives, so the order improves live
      // instead of waiting for every lookup to finish.
      for (const [key, raw] of entries.slice(0, 40)) {
        if (cancelled) return;
        const coords = await geocodeLocationText(raw);
        if (cancelled) return;
        setTextCoordMap((prev) => (prev[key] !== undefined ? prev : { ...prev, [key]: coords }));
      }
    })();
    return () => { cancelled = true; };
  }, [nearRef, chosenCoords, budgetFilteredListings, textCoordMap]);

  // Near me never hides listings: order them nearest first, then the user's
  // district, then their state, then the rest (same tier order as keyword
  // location ranking). Inside a tier, closer listings come first.
  const radiusFilteredListings = useMemo(() => {
    if (!nearRef) return budgetFilteredListings;
    const ranked: Array<{ l: SellListing; dist: number; tier: number }> = [];
    for (const l of budgetFilteredListings) {
      let coords = listingCoords(l);
      if (!coords) {
        const key = (l.location || '').trim().toLowerCase();
        const textCoords = key ? textCoordMap[key] : null;
        if (textCoords) coords = textCoords;
      }
      const dist = coords ? haversineKm(nearRef.lat, nearRef.lng, coords.lat, coords.lng) : Number.POSITIVE_INFINITY;
      const tier = nearPlace
        ? locationMatchTier(l.location || '', nearPlace)
        : (Number.isFinite(dist) ? 0 : 3);
      ranked.push({ l, dist, tier });
    }
    return ranked.sort((a, b) => a.tier - b.tier || a.dist - b.dist).map((x) => x.l);
  }, [budgetFilteredListings, nearRef, nearPlace, textCoordMap]);

  // When the search names "car", real Car listings come before the sibling
  // Vehicles category, then two-wheelers, then the rest.
  const carPriority = searchTrimmed.length > 0 && (category === 'all' || category === 'car')
    && (parsedPreview?.category === 'car' || detectedCategory === 'car' || nlFilters?.category === 'car');
  const carRank = (l: SellListing) => (
    l.category === 'car' ? 0
      : CATEGORY_SIBLINGS.car.includes(l.category) ? 1
        : ['bike', 'motorcycle', 'motorcycles'].includes(l.category) ? 2
          : 3
  );

  // Search + location order: chosen place first, then its district, then state,
  // then the rest of India; inside each group title hits come before the rest.
  // Applies to plain keywords and natural-language searches like "car at kochi".
  const locationRankActive = location !== 'all' && (searchTrimmed.length >= 4 || carKeywordOnly || locationOnly);
  const keywordListings = useMemo(() => {
    if (!locationRankActive) return radiusFilteredListings;
    const q = searchTrimmed;
    const center = nearRef ? { lat: nearRef.lat, lng: nearRef.lng } : chosenCoords;
    const distFromCenter = (l: SellListing) => {
      if (!center) return Number.POSITIVE_INFINITY;
      const saved = listingCoords(l);
      const key = (l.location || '').trim().toLowerCase();
      const textCoords = (key ? textCoordMap[key] : null) || null;
      // For a chosen Location, place-name distance decides order (same as the
      // word shown on the card); GPS "near me" uses the saved map point.
      const coords = nearRef ? (saved || textCoords) : (textCoords || saved);
      return coords ? haversineKm(center.lat, center.lng, coords.lat, coords.lng) : Number.POSITIVE_INFINITY;
    };
    const sorted = radiusFilteredListings
      .map((l, i) => ({ l, i }))
      .sort((a, b) => {
        // For a "car" search, Car listings come first, then Vehicles, then
        // two-wheelers, then the rest; inside each, place order applies.
        const rankDiff = (carPriority ? carRank(a.l) - carRank(b.l) : 0);
        if (rankDiff !== 0) return rankDiff;
        const tierDiff = locationMatchTier(String(a.l.location ?? ''), location)
          - locationMatchTier(String(b.l.location ?? ''), location);
        if (tierDiff !== 0) return tierDiff;
        // Inside a tier, listings nearer to the chosen location come first.
        const da = distFromCenter(a.l);
        const db = distFromCenter(b.l);
        if (da !== db) return da - db;
        const titleDiff = (keywordTitleHit(a.l.title, q) ? 0 : 1) - (keywordTitleHit(b.l.title, q) ? 0 : 1);
        if (titleDiff !== 0) return titleDiff;
        return a.i - b.i;
      })
      .map((x) => x.l);
    return sorted;
  }, [radiusFilteredListings, locationRankActive, location, locationOnly, carKeywordOnly, searchTrimmed, carPriority, carRank, nearRef, chosenCoords, textCoordMap]);

  const displayListings = useMemo(
    () => {
      const applyCar = (list: SellListing[]) => (carPriority ? [...list].sort((a, b) => carRank(a) - carRank(b)) : list);
      const center = nearRef ? { lat: nearRef.lat, lng: nearRef.lng } : chosenCoords;
      const distanceTo = (l: SellListing) => {
        if (!center) return Number.POSITIVE_INFINITY;
        const saved = listingCoords(l);
        const key = (l.location || '').trim().toLowerCase();
        const textCoords = (key ? textCoordMap[key] : null) || null;
        const coords = nearRef ? (saved || textCoords) : (textCoords || saved);
        return coords ? haversineKm(center.lat, center.lng, coords.lat, coords.lng) : Number.POSITIVE_INFINITY;
      };
      const tierCmp = (a: SellListing, b: SellListing) => {
        if (!locationRankActive) return 0;
        return locationMatchTier(String(a.location ?? ''), location) - locationMatchTier(String(b.location ?? ''), location);
      };
      const distCmp = (a: SellListing, b: SellListing) => {
        if (!locationRankActive && !nearRef) return 0;
        const da = distanceTo(a);
        const db = distanceTo(b);
        return da === db ? 0 : da - db;
      };
      const strengthCmp = (a: SellListing, b: SellListing) =>
        (carPriority ? carRank(a) - carRank(b) : 0) || tierCmp(a, b) || distCmp(a, b) || nlStrength(b) - nlStrength(a);
      if (!nlFilters) return applyCar(keywordListings);
      let filtered = keywordListings.filter(nlMatches);
      const wantCat = nlFilters.category;
      const siblings = wantCat ? (CATEGORY_SIBLINGS[wantCat] ?? []) : [];
      if (nearRef) {
        // Radius + search combined: strict — only listings matching the search
        // within the radius. No "related" non-matches from outside the radius.
        filtered = filtered.filter((l) => l.category === wantCat || siblings.includes(l.category));
        return applyCar(filtered.sort(strengthCmp));
      }
      const matches = filtered.filter((l) => l.category === wantCat || siblings.includes(l.category));
      if (matches.length === 0) {
        // No real matches for the requested category: show nothing rather than
        // dressing up unrelated listings (e.g. an iPhone) as "related" results.
        return [];
      }
      // Search alone with at least one match: matches first, related below (original behavior)
      const related = filtered.filter((l) => !(l.category === wantCat || siblings.includes(l.category)));
      return [
        ...matches.sort(strengthCmp),
        ...related.sort(strengthCmp),
      ];
    },
    [keywordListings, radiusFilteredListings, nlFilters, nlMatches, nlStrength, nearRef, carPriority, carRank, locationRankActive, location, chosenCoords, textCoordMap]
  );
  const perPage = viewMode === 'grid' ? 12 : 10;
  const totalPages = Math.ceil(displayListings.length / perPage);
  const pagedListings = displayListings.slice(page * perPage, (page + 1) * perPage);

  // Grid tiles keep the save button at the tile's top-left, but a long price
  // chip (₹1,00,000 and up) would run underneath it. Only those tiles move the
  // save button down beside the title, so the amount stays fully readable.
  const [stackedSaveIds, setStackedSaveIds] = useState<Set<string>>(new Set());
  useLayoutEffect(() => {
    if (viewMode !== 'grid') return;
    const measure = () => {
      const overlapping = new Set<string>();
      document.querySelectorAll<HTMLElement>('[data-tile]').forEach((tile) => {
        const chip = tile.querySelector<HTMLElement>('[data-price-chip]');
        const id = tile.dataset.tile;
        if (!id || !chip) return;
        // top-left save slot: 4px inset + 44px touch target + 4px gap
        if (chip.getBoundingClientRect().left < tile.getBoundingClientRect().left + 52) overlapping.add(id);
      });
      setStackedSaveIds((prev) =>
        prev.size === overlapping.size && [...overlapping].every((id) => prev.has(id)) ? prev : overlapping,
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [viewMode, pagedListings]);

  // The search section stays put while the grid card scrolls over it, so this
  // page needs the page's own scrollport to drive position: sticky.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('listing-sticky-scroll');
    return () => root.classList.remove('listing-sticky-scroll');
  }, []);

  // Keep the current page in range when filters shrink the result set.
  useEffect(() => {
    if (page > Math.max(0, totalPages - 1)) setPage(Math.max(0, totalPages - 1));
  }, [totalPages, page]);

  return (
    <SellShell title="Marketplace" compactHeader filterOpen={filterOpen} onToggleFilter={() => setFilterOpen(v => !v)}>
      <MapLocationPicker
        open={mapPickerOpen}
        onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        title="Choose location on map"
      />
      <MapLocationPicker
        open={nearPickerOpen}
        autoLocate
        onOpenChange={setNearPickerOpen}
        title="Use your location"
        onSelect={(lat, lng, addr) => {
          const loc: SortReferenceLocation = {
            lat,
            lng,
            formatted_address: addr.formatted_address,
          };
          // Show the radius step inside the location popup instead of applying immediately
          setNearDraft(loc);
          setNearStep(true);
          setNearPickerOpen(false);
          setLocPopupOpen(true);
        }}
      />

      {/* Search & Filters — stays put while the grid card scrolls over it */}
      <div className={`sticky top-14 ${locPopupOpen ? 'z-30' : 'z-0'} -mx-2.5 space-y-3 bg-black px-2.5 pb-4 pt-2 max-sm:mb-4 sm:static sm:mx-0 sm:mb-8 sm:bg-transparent sm:p-0 sm:pt-0`}>
        {/* Filter Panel: Adjust budget + trust badge — opens from the header Filter toggle */}
        {filterOpen && (
          <div className="border-[1.5px] border-black !rounded-2xl bg-gradient-to-br from-white to-slate-50/50 !shadow-[0_8px_0_0_rgba(0,0,0,0.15)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-black text-black tracking-tight flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Adjust budget
              </h3>
              <button onClick={() => setFilterOpen(false)} className="p-1 rounded-lg hover:bg-black/5 text-gray-400 hover:text-black transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Dual-range budget slider + Min–Max inputs — visual only, same filter state */}
            {(() => {
              const RANGE_MAX = 1000000;
              const toSlider = (v: string) => {
                const n = parseFloat(v.replace(/[^0-9.]/g, ''));
                return isNaN(n) ? 0 : Math.min(RANGE_MAX, n);
              };
              const minVal = toSlider(priceMin);
              const maxVal = (() => {
                const n = parseFloat(priceMax.replace(/[^0-9.]/g, ''));
                return isNaN(n) ? RANGE_MAX : Math.max(minVal, Math.min(RANGE_MAX, n));
              })();
              const fmt = (n: number) => '₹' + n.toLocaleString('en-IN');
              const pct = (n: number) => (n / RANGE_MAX) * 100;
              return (
                <div>
                  {/* Value pills above the track */}
                  <div className="relative h-6 mb-1">
                    <span
                      className="absolute -translate-x-1/2 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] sm:text-[10px] font-black whitespace-nowrap"
                      style={{ left: `${pct(minVal)}%` }}
                    >{fmt(minVal)}</span>
                    <span
                      className="absolute -translate-x-1/2 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] sm:text-[10px] font-black whitespace-nowrap"
                      style={{ left: `${pct(maxVal)}%` }}
                    >{maxVal >= RANGE_MAX ? 'Any' : fmt(maxVal)}</span>
                  </div>
                  {/* Track with filled range */}
                  <div className="relative h-6 flex items-center">
                    <div className="absolute inset-x-0 h-1.5 bg-gray-200 rounded-full" />
                    <div
                      className="absolute h-1.5 bg-blue-600 rounded-full"
                      style={{ left: `${pct(minVal)}%`, width: `${pct(maxVal) - pct(minVal)}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={RANGE_MAX}
                      step={500}
                      value={minVal}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setPriceMin(n === 0 ? '' : String(n));
                      }}
                      aria-label="Minimum price"
                      className="absolute inset-x-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-[0_2px_6px_rgba(0,0,0,0.25)] [&::-webkit-slider-thumb]:cursor-grab active:[&::-webkit-slider-thumb]:cursor-grabbing [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:shadow-[0_2px_6px_rgba(0,0,0,0.25)] [&::-moz-range-thumb]:cursor-grab"
                    />
                    <input
                      type="range"
                      min={0}
                      max={RANGE_MAX}
                      step={500}
                      value={maxVal}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setPriceMax(n >= RANGE_MAX ? '' : String(n));
                      }}
                      aria-label="Maximum price"
                      className="absolute inset-x-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-[0_2px_6px_rgba(0,0,0,0.25)] [&::-webkit-slider-thumb]:cursor-grab active:[&::-webkit-slider-thumb]:cursor-grabbing [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:shadow-[0_2px_6px_rgba(0,0,0,0.25)] [&::-moz-range-thumb]:cursor-grab"
                    />
                  </div>
                  <div className="flex justify-between text-[8px] sm:text-[9px] text-gray-400 font-semibold mt-0.5">
                    <span>₹0</span>
                    <span>₹5L</span>
                    <span>₹10L</span>
                  </div>
                  {/* Min–Max inputs */}
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wide mb-1 block">Min (₹)</label>
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-black/50 z-10" />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={toInr(priceMin)}
                          onChange={(e) => setPriceMin(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="e.g., 5,000"
                          style={{ paddingLeft: '2.25rem', paddingRight: '0.5rem' }}
                          className="w-full h-10 sm:h-11 text-sm font-bold border-[1.5px] border-black !rounded-xl bg-gradient-to-br from-white to-slate-50/50 shadow-[0_4px_0_0_rgba(0,0,0,0.15)] focus:outline-none focus:border-[4px] placeholder:text-gray-400 placeholder:font-normal placeholder:text-[10px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wide mb-1 block">Max (₹)</label>
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-black/50 z-10" />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={toInr(priceMax)}
                          onChange={(e) => setPriceMax(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="e.g., 50,000"
                          style={{ paddingLeft: '2.25rem', paddingRight: '0.5rem' }}
                          className="w-full h-10 sm:h-11 text-sm font-bold border-[1.5px] border-black !rounded-xl bg-gradient-to-br from-white to-slate-50/50 shadow-[0_4px_0_0_rgba(0,0,0,0.15)] focus:outline-none focus:border-[4px] placeholder:text-gray-400 placeholder:font-normal placeholder:text-[10px]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
            <p className="text-[9px] text-gray-500 -mt-2">Applies on top of your current search, category, and tags.</p>

            {/* Trust badge toggle */}
            <div className={`flex items-center justify-between gap-3 py-2 px-3 border-t border-black/10 rounded-xl transition-colors ${trustBadgeOnly ? 'bg-blue-50' : ''}`}>
              <button
                type="button"
                onClick={() => setTrustBadgeOnly(v => !v)}
                className="text-left flex-1 cursor-pointer"
              >
                <p className={`text-xs font-black ${trustBadgeOnly ? 'text-blue-700' : 'text-black'}`}>Trust badge sellers only</p>
                <p className="text-[9px] text-gray-500">Show only verified sellers</p>
              </button>
              <Switch checked={trustBadgeOnly} onCheckedChange={setTrustBadgeOnly} thumbClassName="data-[state=unchecked]:!bg-black" className="flex-shrink-0 !h-6 !w-11 !min-h-0 !min-w-0 !border-2 !border-black data-[state=checked]:!bg-blue-600" />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setPriceMin(''); setPriceMax(''); setTrustBadgeOnly(false); }}
                className="flex items-center justify-center gap-1 px-3 py-2 text-[10px] font-bold text-black bg-white border border-black !rounded-xl hover:bg-gray-50 transition-colors"
              >
                Reset
              </button>
              <button
                onClick={() => setFilterOpen(false)}
                className="flex-1 h-10 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-black text-xs sm:text-sm rounded-xl border border-black !shadow-[0_6px_0_0_rgba(37,99,235,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] hover:!shadow-[0_4px_0_0_rgba(37,99,235,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] active:!shadow-[0_2px_0_0_rgba(37,99,235,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] active:!translate-y-[2px] transition-all duration-200"
              >
                <Search className="h-4 w-4 mr-1.5" />Show results
              </button>
            </div>
          </div>
        )}

        {/* Filter Row: Categories + Location — equal size on mobile */}
        <div className="flex gap-2">
          <div className="flex-1">
            <Select value={category} onValueChange={(v) => { setCategory(v); }}>
              <SelectTrigger className="relative h-[50px] sm:h-[54px] text-sm sm:text-base !border-0 !rounded-2xl focus:!border-0 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 !bg-[#0055cc] hover:!bg-[#0047ab] !text-white !duration-150 overflow-hidden font-bold touch-manipulation transition-colors duration-150">
                <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5 text-white" />
                <SelectValue placeholder="Categories" />
              </SelectTrigger>
              <SelectContent className="!rounded-2xl !border-black !shadow-[0_4px_0_0_rgba(0,0,0,0.2)] bg-white">
                <SelectItem value="all" className="!rounded-xl !font-black text-black focus:bg-black/5 focus:text-black mb-0.5 !shadow-[0_2px_0_0_rgba(0,0,0,0.1)] hover:!shadow-[0_4px_0_0_rgba(0,0,0,0.15)] !transition-all !duration-150">Categories</SelectItem>
                {SELL_CATEGORIES.map((c) => {
                  const Icon = CATEGORY_ICONS[c.value] || Tag;
                  return (
                    <SelectItem key={c.value} value={c.value} className="!rounded-xl !font-black text-black focus:bg-black/5 focus:text-black mb-0.5 !shadow-[0_2px_0_0_rgba(0,0,0,0.1)] hover:!shadow-[0_4px_0_0_rgba(0,0,0,0.15)] !transition-all !duration-150">
                      <span className="flex items-center gap-2"><Icon className="h-3.5 w-3.5 text-black" /> {c.label}</span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 relative">
            <button
              onClick={(e) => {
                if (!locPopupOpen) {
                  // Open exactly under the button, kept inside the screen.
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const width = Math.min(288, window.innerWidth - 16);
                  const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
                  setLocPopupPos({ top: r.bottom + 4, left, width });
                }
                setLocPopupOpen(!locPopupOpen);
              }}
              className="relative w-full h-[50px] sm:h-[54px] flex items-center text-sm sm:text-base !border-0 !rounded-2xl !bg-[#0055cc] hover:!bg-[#0047ab] !text-white transition-colors duration-150 px-3 gap-1.5 overflow-hidden touch-manipulation"
            >
              <MapPin className="h-3.5 w-3.5 text-white flex-shrink-0" />
              <span className="flex-1 text-center truncate text-white font-bold">
                {activeLocationLabel}
              </span>
            </button>

            {/* Location Popup */}
            {locPopupOpen && (
              <div
                ref={locPopupRef}
                onClick={(e) => e.stopPropagation()}
                style={{ position: 'fixed', top: locPopupPos?.top, left: locPopupPos?.left, width: locPopupPos?.width, zIndex: 100 }}
                className="bg-white border-[1.5px] border-black rounded-xl shadow-[0_8px_0_0_rgba(0,0,0,0.2)] overflow-hidden"
              >
                {/* Search */}
                <div className="p-3 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={locSearch}
                      onChange={(e) => setLocSearch(e.target.value)}
                      placeholder="Search location…"
                      style={{ paddingLeft: '40px', paddingRight: '12px', overflowX: 'auto' }}
                      className="w-full h-9 text-xs bg-gray-50 border-[1.5px] border-black rounded-xl text-black whitespace-nowrap outline-none focus:outline-none focus:border-[4px] focus:border-black focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none focus:shadow-none transition-all duration-300"
                    />
                  </div>
                </div>

                {/* Near me (radius filter) — mirrors the EnquiryWall nearest flow */}
                {nearStep && nearDraft ? (
                  <div className="p-3 border-b border-gray-100 space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wide text-gray-500 text-center">
                      Show listings within
                    </p>
                    <div className="flex items-center justify-center gap-1.5">
                      {([5, 10, 25] as const).map((km) => (
                        <button
                          key={km}
                          type="button"
                          onClick={() => { setNearRadiusKm(km); saveNearestRadiusKm(km); }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black transition-all ${
                            nearRadiusKm === km
                              ? 'bg-blue-600 text-white border border-blue-700 shadow-[0_2px_0_0_rgba(37,99,235,0.35)]'
                              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {km} km
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNearRef(nearDraft);
                        setNearStep(false);
                        setNearDraft(null);
                        setLocPopupOpen(false);
                      }}
                      className="w-full h-9 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl border border-black transition-colors"
                    >
                      <Search className="h-3.5 w-3.5" /> Submit
                    </button>
                  </div>
                ) : (
                  <>
                {/* Choose on Map */}
                <div className="p-3 border-b border-gray-100">
                  <button
                    onClick={() => { setMapPickerOpen(true); }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-black bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Map className="h-4 w-4" />
                    Choose on map
                  </button>
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={nearLocating}
                    className="mt-2 w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-white bg-green-700 border border-green-800 rounded-lg hover:bg-green-800 transition-colors disabled:opacity-70"
                  >
                    <Navigation className={`h-4 w-4 text-white ${nearLocating ? 'animate-pulse' : ''}`} />
                    {nearLocating ? 'Getting your location…' : 'Use my location'}
                  </button>
                  {nearGeoError && (
                    <p className="mt-1.5 text-[10px] font-semibold text-red-600 leading-snug">{nearGeoError}</p>
                  )}
                </div>
                  </>
                )}

                {/* Search Suggestions */}
                {locSearch && (
                  <div className="max-h-48 overflow-y-auto">
                    {filteredLocations.map((loc) => (
                      <button
                        key={loc}
                        onClick={() => { setLocation(loc); setLocSearch(loc); setLocPopupOpen(false); load(); }}
                        className={`w-full text-left px-4 py-2.5 text-xs hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors flex items-center justify-between ${location === loc ? 'font-bold bg-gray-50' : ''}`}
                      >
                        <span>{loc}</span>
                      </button>
                    ))}
                    {!SELL_LOCATIONS.some(l => l.toLowerCase() === locSearch.toLowerCase()) && (
                      <button
                        onClick={() => { setLocation(locSearch); setLocPopupOpen(false); load(); }}
                        className="w-full text-left px-4 py-2.5 text-xs hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors text-gray-500 italic"
                      >
                        Use "{locSearch}"
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Search + Filter + view toggle — aligned on one line, same as Live Enquiries */}
        <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black pointer-events-none z-10" strokeWidth={3} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              // Apply immediately on Enter (no debounce wait) and trigger the fetch
              const parsed = parseNLSearch(search);
              if (parsed && isNLSearchQuery(search, parsed)) {
                nlSuppressRef.current = null;
                setNlFilters(parsed);
                if (parsed.category && parsed.category !== category) setCategory(parsed.category);
                if (parsed.location && parsed.location !== location) { setLocation(parsed.location); setLocSearch(parsed.location); }
                if (parsed.priceMin) setPriceMin(parsed.priceMin);
                if (parsed.priceMax) setPriceMax(parsed.priceMax);
              }
              load();
            }}
            aria-label="Search listings"
            className="relative pl-10 pr-10 min-h-[48px] h-[50px] sm:h-[54px] text-sm sm:text-base font-medium font-medium bg-white border-[1.5px] border-black rounded-[12px] focus:outline-none focus:border-black focus:ring-3 focus:ring-black/15 focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 focus-visible:ring-offset-0 transition-all duration-200 placeholder:text-[11px] placeholder:text-gray-400 placeholder:font-semibold text-slate-900 text-left overflow-hidden"
          />
          {/* Rotating placeholder — category hints roll down from the top every 2s.
              Own component so its timer does not re-render the page. */}
          <div className="absolute inset-0 z-10 overflow-hidden pointer-events-none rounded-[12px]" aria-hidden="true">
            <RotatingHint
              visible={!search}
              hints={SEARCH_HINTS}
              intervalMs={2000}
              keyPrefix="hint"
              outClassName="kw-roll-out absolute inset-0 flex items-center justify-start pl-10 pr-12 sm:pr-14 leading-tight text-[11px] font-semibold text-gray-400"
              inClassName="kw-roll-down absolute inset-0 flex items-center justify-start pl-10 pr-12 sm:pr-14 leading-tight text-[11px] font-semibold text-gray-400"
            />
          </div>
          {search && (
            <button onClick={() => { setSearch(''); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black z-20" aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter — same line as the search bar (matches Live Enquiries) */}
        <button
          type="button"
          onClick={() => setFilterOpen(v => !v)}
          aria-label="Filter"
          className={`shrink-0 w-11 h-11 flex items-center justify-center rounded-full relative overflow-hidden transition-all duration-150 touch-manipulation select-none bg-gradient-to-b ${filterOpen ? 'from-[#d7d7d7] to-[#c7c7c7] text-gray-600 shadow-[inset_0_2px_5px_rgba(0,0,0,0.30),0_1px_0_rgba(255,255,255,0.65)]' : 'from-[#f2f2f2] to-[#e2e2e2] text-black shadow-[inset_0_1px_2px_rgba(0,0,0,0.22),0_1px_0_rgba(255,255,255,0.9),0_3px_6px_rgba(0,0,0,0.12)] hover:brightness-[1.02]'}`}
        >
          <SlidersHorizontal className="h-4 w-4 relative z-10" />
        </button>

        {/* Neumorphic list/grid sliding toggle — same line as the search bar */}
        <button
          type="button"
          role="switch"
          aria-checked={viewMode === 'grid'}
          aria-label="Toggle list and grid view"
          onClick={() => { setViewMode(viewMode === 'list' ? 'grid' : 'list'); setPage(0); }}
          className="relative shrink-0 h-8 w-[62px] rounded-full p-[3px] touch-manipulation bg-gradient-to-b from-[#f2f2f2] to-[#e2e2e2] shadow-[inset_0_1px_2px_rgba(0,0,0,0.22),0_1px_0_rgba(255,255,255,0.9),0_3px_6px_rgba(0,0,0,0.12)]"
        >
          {/* Inactive icon — shown on the open side of the track */}
          {viewMode === 'list' ? (
            <LayoutGrid className="absolute right-[9px] top-1/2 -translate-y-1/2 h-3 w-3 text-black" strokeWidth={2.25} />
          ) : (
            <List className="absolute left-[9px] top-1/2 -translate-y-1/2 h-3 w-3 text-black" strokeWidth={2.25} />
          )}
          {/* Sliding thumb — carries the active icon */}
          <div className={`absolute top-1/2 -translate-y-1/2 h-[34px] w-[34px] rounded-full bg-white flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.9),inset_0_-1px_2px_rgba(0,0,0,0.05)] transition-all duration-200 ease-out ${viewMode === 'list' ? 'left-[3px]' : 'left-[25px]'}`}>
            {viewMode === 'list' ? (
              <List className="h-3.5 w-3.5 text-black" strokeWidth={2.5} />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5 text-black" strokeWidth={2.5} />
            )}
          </div>
        </button>
        </div>

        {/* AI natural-language filters: chips of what was understood (auto-applied) */}
        {(nlSuggestion || nlFilters) && (
          <div className="flex items-center gap-1.5 flex-wrap -mt-1">
            <Sparkles className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
            {(nlFilters ?? nlSuggestion)!.chips.map((chip) => (
              <span key={chip} className="text-[10px] font-black text-white bg-black border border-black rounded-full px-2.5 py-1">{chip}</span>
            ))}
            {nlFilters ? (
              <button
                onClick={() => { nlSuppressRef.current = search.trim(); setNlFilters(null); }}
                className="text-gray-400 hover:text-black"
                title="Turn off AI filtering for this search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="text-[10px] font-bold text-gray-400 ml-0.5">detecting…</span>
            )}
          </div>
        )}

        {/* Auto-detected category suggestion */}
        {showCategorySuggestion && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-400">Did you mean:</span>
            <button
              onClick={() => { setCategory(detectedCategory!); }}
              className="text-[10px] font-bold text-black bg-gray-100 border border-black/20 rounded-full px-2.5 py-1 hover:bg-gray-200 transition-colors"
            >
              {SELL_CATEGORIES.find(c => c.value === detectedCategory)?.label}
            </button>
          </div>
        )}

        {/* Search + View Toggle */}
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              onClick={() => { setCategory('all'); setLocation('all'); setLocSearch(''); setSearch(''); setPriceMin(''); setPriceMax(''); setTrustBadgeOnly(false); setNearRef(null); setNearDraft(null); setNearStep(false); nlSuppressRef.current = null; setNlFilters(null); setNlSuggestion(null); }}
              className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold text-white bg-[#7a1c1c] border border-black/60 rounded-full hover:bg-[#8f2323] transition-colors flex-shrink-0"
            >
              <X className="h-3 w-3" />Clear filters
            </button>
          )}
        {/* Search button — original flex-1 position, restyled only */}
          <button
            className="relative flex-1 h-[50px] sm:h-[54px] !bg-[#0055cc] hover:!bg-[#0047ab] !text-white !rounded-2xl !font-black text-[15px] sm:text-base tracking-wide !duration-150 touch-manipulation select-none disabled:!opacity-50 transition-colors duration-150"
            onClick={() => load()}
            disabled={!canSearch || loading}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Searching…
                </>
              ) : (
                <>
                  <Search className="h-[18px] w-[18px]" strokeWidth={2.5} />
                  Search
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-3">
        {loading && !error && displayListings.length === 0 && (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-3 rounded-2xl border border-black/10 bg-white p-3 animate-pulse">
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-gray-200 shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 w-2/3 rounded bg-gray-200" />
                  <div className="h-3 w-1/2 rounded bg-gray-200" />
                  <div className="h-3 w-1/3 rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && displayListings.length === 0 && (
          <div className="text-center py-10 border-2 border-dashed border-red-200 rounded-2xl">
            <p className="text-sm font-bold text-red-500 mb-2">{error}</p>
            <Button variant="outline" onClick={() => load()} className="border-black text-xs">Retry</Button>
          </div>
        )}

        {!loading && !error && displayListings.length === 0 && (
          <div className="text-center py-10 border-2 border-dashed border-black/10 rounded-2xl">
            <ImageOff className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-500 mb-1">No listings found.</p>
            <p className="text-xs text-gray-400">Try a different search or filter.</p>
          </div>
        )}

        {/* LIST VIEW */}
        {viewMode === 'list' && pagedListings.map((l) => (
          <div key={l.id} onClick={(e) => { if (!e.defaultPrevented) navigate(`/sell/listing/${l.id}`); }} className="block border border-black/45 rounded-2xl hover:border-black/70 hover:shadow-md transition-all bg-white shadow-[0_2px_0_0_rgba(0,0,0,0.05)] cursor-pointer">
            <div className="flex gap-3 p-3">
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                {l.images?.[0] ? (
                  <img src={l.images[0]} alt="" loading="lazy" decoding="async" className="w-20 h-20 sm:w-24 sm:h-24 !rounded-2xl object-cover !border-[0.5px] !border-black/20 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)]" />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 !rounded-2xl bg-gray-100 flex items-center justify-center !border-[0.5px] !border-black/20 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)]">
                    <ListingCategoryIcon listing={l} className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400" />
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => toggleSaveListing(e, l.id)}
                    aria-label={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                    title={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                    className="p-0.5 rounded-lg transition-all active:scale-95 hover:bg-gray-100"
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${savedListingIds.has(l.id) ? 'fill-black text-black' : 'text-gray-500 hover:text-black'}`} />
                  </button>
                  <ShareButton listing={l} />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-black text-black text-sm truncate flex items-center gap-1">
                    {l.title}
                    {sellerProfiles[l.sellerId]?.isProfileVerified && (
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-500 flex-shrink-0"><CheckCircle className="h-2.5 w-2.5 text-white" /></span>
                    )}
                  </h3>
                  {(l.price != null || (l as any).priceType === 'discussion') && (
                    (l as any).priceType === 'discussion' ? (
                      <span className="relative text-[9px] sm:text-xs font-black text-white bg-red-600 border border-black !rounded-xl px-2 py-1 flex-shrink-0 -mt-1 max-w-[9rem] truncate inline-flex items-center gap-0.5">
                        <IndianRupee className="h-2.5 w-2.5 sm:h-3 sm:w-3 flex-shrink-0" />
                        Open to discussion
                      </span>
                    ) : (
                      <span className="relative text-base sm:text-lg font-black text-white bg-red-600 border border-black !rounded-2xl px-4 py-2 flex-shrink-0 -mt-1">
                        {formatPrice(l)}
                      </span>
                    )
                  )}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">{l.description && l.description.length > 20 ? l.description.slice(0, 20) + '......' : l.description}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {['real-estate', 'real-estate-services'].includes(l.category) && l.details?.listingFor && (
                    <span className={`text-[9px] font-black text-white !rounded-2xl px-2.5 py-1 flex-shrink-0 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)] ${l.details.listingFor === 'Rent' ? 'bg-emerald-600' : l.details.listingFor === 'Lease' ? 'bg-purple-600' : 'bg-blue-600'}`}>
                      FOR {l.details.listingFor.toUpperCase()}
                    </span>
                  )}
                  <span className="text-[9px] font-black text-black bg-white border border-black !rounded-2xl px-2.5 py-1 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)] flex items-center gap-0.5 max-w-full overflow-hidden">
                    <MapPin className="h-2.5 w-2.5 text-red-500 flex-shrink-0" /><span className="truncate">{l.location && l.location.length > 15 ? l.location.slice(0, 15) + '...' : l.location}</span>
                  </span>
                  {l.details?.year && (
                    <span className="text-[9px] font-black text-black bg-white border border-black !rounded-2xl px-2.5 py-1 flex-shrink-0 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)]">
                      {l.details.year}
                    </span>
                  )}
                  {l.details?.kmsDriven ? (
                    <span className="text-[9px] font-black text-black bg-white border border-black !rounded-2xl px-2.5 py-1 flex-shrink-0 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)]">
                      {l.details.kmsDriven} km
                    </span>
                  ) : !l.details?.year && formatPostedDate(l.createdAt) && (
                    <span className="text-[9px] font-black text-black bg-white border border-black !rounded-2xl px-2.5 py-1 flex-shrink-0 !shadow-[0_6px_0_0_rgba(0,0,0,0.15)]">
                      Posted on {formatPostedDate(l.createdAt)}
                    </span>
                  )}
                </div>
                {l.tags?.length > 0 && (
                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {l.tags.slice(0, 3).map((t) => (
                      <span key={t} className="text-[8px] text-gray-400 flex items-center gap-0.5">
                        <Tag className="h-2 w-2" />{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* GRID VIEW — one card that scrolls up over the search section */}
        {viewMode === 'grid' && (
          <div className="relative z-10 -mx-2.5 rounded-[24px] border border-black bg-black p-2 pb-2 sm:mx-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {pagedListings.map((l) => (
              <div key={l.id} data-tile={l.id} onClick={(e) => { if (!e.defaultPrevented) navigate(`/sell/listing/${l.id}`); }} className="relative block rounded-2xl border border-black bg-gradient-to-b from-white to-gray-50 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_3px_0_0_rgba(0,0,0,0.85),0_12px_20px_-8px_rgba(15,23,42,0.45)] transition-all duration-200 cursor-pointer overflow-visible hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_4px_0_0_rgba(0,0,0,0.85),0_16px_26px_-8px_rgba(15,23,42,0.5)] active:translate-y-[2px] active:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_1px_0_0_rgba(0,0,0,0.85),0_4px_8px_-4px_rgba(15,23,42,0.4)]">
                {!stackedSaveIds.has(l.id) && (
                  <div className="absolute top-1 left-1 z-10">
                    <button
                      onClick={(e) => toggleSaveListing(e, l.id)}
                      aria-label={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                      title={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                      className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center active:scale-95 transition-all"
                    >
                      <Bookmark className={`h-2.5 w-2.5 ${savedListingIds.has(l.id) ? 'fill-black text-black' : 'text-gray-600'}`} />
                    </button>
                  </div>
                )}
                <div className="relative -mx-px -mt-px p-0">
                {l.images?.[0] ? (
                  <img src={l.images[0]} alt="" loading="lazy" decoding="async" className="w-full aspect-square object-cover !rounded-t-2xl !rounded-b-none !border-0 !shadow-none" />
                ) : (
                  <div className="w-full aspect-square !rounded-t-2xl bg-gray-100 flex items-center justify-center !border-0 !shadow-none">
                    <ListingCategoryIcon listing={l} className="h-12 w-12 sm:h-14 sm:w-14 text-gray-400" />
                  </div>
                )}
                {stackedSaveIds.has(l.id) ? (
                  /* Wide price chip would overlap a top-left save — stack save above share instead */
                  <div className="absolute bottom-1 right-1 z-10 flex flex-col items-center gap-1">
                    <button
                      onClick={(e) => toggleSaveListing(e, l.id)}
                      aria-label={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                      title={savedListingIds.has(l.id) ? 'Remove from saved' : 'Save listing'}
                      className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center active:scale-95 transition-all"
                    >
                      <Bookmark className={`h-2.5 w-2.5 ${savedListingIds.has(l.id) ? 'fill-black text-black' : 'text-gray-600'}`} />
                    </button>
                    <span className="translate-x-1"><ShareButton listing={l} className="!flex !h-[18px] !w-[18px] !min-h-0 !min-w-0 items-center justify-center !rounded-full !border !border-white !bg-white/95 !p-0 !text-black !shadow-[0_1px_2px_rgba(0,0,0,0.22)] [&>svg]:!h-2.5 [&>svg]:!w-2.5" /></span>
                  </div>
                ) : (
                  <div className="absolute bottom-1 right-1 z-10">
                    <span className="translate-x-1"><ShareButton listing={l} className="!flex !h-[18px] !w-[18px] !min-h-0 !min-w-0 items-center justify-center !rounded-full !border !border-white !bg-white/95 !p-0 !text-black !shadow-[0_1px_2px_rgba(0,0,0,0.22)] [&>svg]:!h-2.5 [&>svg]:!w-2.5" /></span>
                  </div>
                )}
                </div>
                {(l.price != null || (l as any).priceType === 'discussion') && (
                  <div className="absolute top-2 right-2 z-10" data-price-chip="">
                    {(l as any).priceType === 'discussion' ? (
                      <span className="text-[9px] sm:text-xs font-black text-white bg-red-600 border border-black !rounded-xl px-2 py-1 max-w-[9rem] truncate inline-flex items-center gap-1">
                        <IndianRupee className="h-3 w-3 sm:h-3.5 sm:w-3.5 flex-shrink-0" strokeWidth={2.5} />
                        Open to discussion
                      </span>
                    ) : (
                      <span className="text-base sm:text-lg font-black text-white bg-red-600 border border-black !rounded-2xl px-4 py-2 inline-flex items-center gap-1 tabular-nums">
                        <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" strokeWidth={2.5} />
                        {formatPrice(l).replace(/^₹/, '')}
                      </span>
                    )}
                  </div>
                )}
                <div className="p-2.5">
                  <div className="flex items-start gap-1">
                    <h3 className="font-black text-black text-xs line-clamp-2 break-words flex-1 flex items-start gap-1">
                      {l.title}
                      {sellerProfiles[l.sellerId]?.isProfileVerified && (
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-blue-500 flex-shrink-0"><CheckCircle className="h-2 w-2 text-white" /></span>
                      )}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    {['real-estate', 'real-estate-services'].includes(l.category) && l.details?.listingFor && (
                      <span className={`text-[8px] font-black text-white !rounded-2xl px-2 py-0.5 flex-shrink-0 ${l.details.listingFor === 'Rent' ? 'bg-emerald-600' : l.details.listingFor === 'Lease' ? 'bg-purple-600' : 'bg-blue-600'}`}>
                        FOR {l.details.listingFor.toUpperCase()}
                      </span>
                    )}
                    {l.details?.listingType === 'For Rent' && (
                      <span className="text-[8px] font-black text-white bg-emerald-600 !rounded-2xl px-2 py-0.5 flex-shrink-0">
                        FOR RENT
                      </span>
                    )}
                    <span className="text-[8px] font-black text-black bg-white border border-black !rounded-2xl px-1.5 py-0.5 inline-flex items-center gap-0.5 max-w-full overflow-hidden">
                      <MapPin className="h-1.5 w-1.5 text-red-500 flex-shrink-0" /><span className="truncate">{(() => { const place = locationDistrictLabel(l.location); return place.length > 15 ? place.slice(0, 15) + '...' : place; })()}</span>
                    </span>

                  </div>
                  {l.details?.year && (
                    <span className="text-[8px] font-black text-black bg-white border border-black !rounded-2xl px-2 py-0.5 inline-flex items-center gap-0.5 mt-1.5">
                      {l.details.year}
                    </span>
                  )}
                  {l.details?.kmsDriven ? (
                    <span className="text-[8px] font-black text-black bg-white border border-black !rounded-2xl px-2 py-0.5 inline-flex items-center gap-0.5 mt-1.5">
                      {l.details.kmsDriven} km
                    </span>
                  ) : !l.details?.year && formatPostedDate(l.createdAt) && (
                    <span className="text-[8px] font-black text-black bg-white border border-black !rounded-2xl px-2 py-0.5 inline-flex items-center gap-0.5 mt-1.5">
                      Posted on {formatPostedDate(l.createdAt)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          </div>
        )}

        {/* Pagination Previous / Next buttons */}
        {displayListings.length > perPage && (
          <div className="flex justify-center gap-3 pt-2 pb-4">
            {page > 0 && (
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                className="min-w-[130px] flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-black text-xs sm:text-sm rounded-xl px-5 py-2.5 transition-colors duration-200"
              >
                ← Previous
              </button>
            )}
            {page < totalPages - 1 && (
              <button
                onClick={() => setPage(p => p + 1)}
                aria-label="Next page"
                className="w-10 h-10 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors duration-200"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={3} />
              </button>
            )}
          </div>
        )}
      </div>
    </SellShell>
  );
}
