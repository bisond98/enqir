import { useState, useEffect, useMemo, useContext, useRef } from "react";
import { motion } from "framer-motion";
import { CategoryDoodle } from "../components/categoryDoodles";
import { getCategoryHeaderImage } from "@/constants/categoryHeaderImages";
import { DealPairCategoryDoodle } from "../components/dealPairCategoryDoodle";
import { Card, CardHeader, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Eye, MessageSquare, Rocket, ShoppingBag, ArrowRight, TrendingUp, Users, Activity, Plus, RefreshCw, ArrowLeft, Bookmark, CheckCircle, Clock, Lock, AlertTriangle, Trash2, ShoppingCart, UserCheck, MapPin, Tag, ChevronDown, LayoutDashboard, FileText, Reply, ArrowLeftRight, ChevronLeft, ChevronRight, CalendarIcon, Sparkles, Flame, IndianRupee, BadgeCheck, Phone, Share2, MoreHorizontal } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { NotificationContext } from "../contexts/NotificationContext";
import { cn } from "../lib/utils";
import { profileDisplayName, trustedName } from "../lib/userDisplayName";
import { db } from "../firebase";
import { collection, query, where, doc, updateDoc, deleteDoc, orderBy, getDocs, getDoc, onSnapshot, limit, serverTimestamp, arrayRemove, documentId } from "firebase/firestore";
import VerifiedUser from "../components/VerifiedUser";
import ShareMenu from "../components/ShareMenu";
import { buildEnquiryShareText, buildRegionalEnquiryPoster, buildWantedCard, buildEnquiryStatusTitle } from "../lib/enquiryShare";
import { toast } from "../hooks/use-toast";
import { useUsage } from "../contexts/UsageContext";
import { Crown } from "lucide-react";
import CountdownTimer from "../components/CountdownTimer";
import { fadeInUp, staggerContainer } from "../lib/motion";
import PaymentPlanSelector from "../components/PaymentPlanSelector";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { PAYMENT_PLANS, getUpgradeOptions } from "../config/paymentPlans";
import { savePaymentRecord, updateUserPaymentPlan } from "../services/paymentService";
import { X } from "lucide-react";
import CallNumberPopup from "@/components/CallNumberPopup";
import ScamAlertOverlay from "@/components/ScamAlertOverlay";
import { LoadingAnimation } from "../components/LoadingAnimation";
import { listMyListings, listResponsesForSeller } from "../modules/sell/services/sellDb";
import { fetchPrivateContact } from "@/services/privateData";
import SellerDashboard from "../modules/sell/pages/SellerDashboard";
import type { SellListing, SellListingResponse } from "../modules/sell/types";
import { computeUserMatches, type UserMatches } from "../modules/sell/services/matchEngine";

function CallSellerTelButton({ listing }: { listing: SellListing }) {
  const [number, setNumber] = useState('');
  const hasNumber = !!(listing && ((listing as any).hasMobileNumber ?? (listing.mobileNumber && String(listing.mobileNumber).trim())));
  useEffect(() => {
    let cancelled = false;
    setNumber('');
    if (!hasNumber || !listing?.id) return;
    if (listing.mobileNumber) { setNumber(String(listing.mobileNumber)); return; }
    fetchPrivateContact('listing', listing.id, 'mobileNumber', listing.id).then((value) => {
      if (!cancelled && value) setNumber(String(value));
    });
    return () => { cancelled = true; };
  }, [listing?.id, hasNumber, listing?.mobileNumber]);
  if (!number) return null;
  return (
    <a
      href={`tel:${number.replace(/[^\d+]/g, '')}`}
      aria-label="Call seller"
      title="Call seller"
      onClick={(e) => e.stopPropagation()}
      className="group/call flex h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0 items-center justify-center !rounded-full !border-0 !bg-blue-600 hover:!bg-blue-700 !text-white ring-[8px] ring-blue-100 !shadow-[0_10px_24px_-14px_rgba(37,99,235,0.9)] active:!shadow-[0_10px_24px_-14px_rgba(37,99,235,0.9)] !transition-colors !duration-150 touch-manipulation select-none"
    >
      <Phone className="h-9 w-9 sm:h-10 sm:w-10 group-hover/call:scale-110 transition-transform" />
    </a>
  );
}

interface Enquiry {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  location?: string;
  status: 'pending' | 'live' | 'rejected' | 'completed' | 'deal_closed';
  userId: string;
  createdAt: any;
  responses: number;
  likes: number;
  shares: number;
  views: number;
  adminNotes?: string;
  userLikes?: string[];
  isUrgent?: boolean;
  deadline?: any;
  isPremium?: boolean;
  selectedPlanId?: string;
  selectedPlanPrice?: number;
  dealClosed?: boolean;
  dealClosedAt?: any;
  dealClosedBy?: string;
  mobileNumber?: string | null;
}

interface SellerSubmission {
  id: string;
  enquiryId: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  title: string;
  message: string;
  price: string;
  notes: string;
  imageUrls: string[];
  imageNames: string[];
  imageCount: number;
  govIdType: string;
  govIdNumber: string;
  govIdUrl: string;
  govIdFileName: string;
  isIdentityVerified: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  updatedAt: any;
  buyerViewed: boolean;
  chatEnabled: boolean;
}

const Dashboard = () => {
  const { user, isProfileVerified } = useAuth();

  // Timeout wrapper so one stalled Firestore read can never block the whole
  // dashboard load (the fetch below is a long sequential chain).
  const withTimeout = async <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
  const location = useLocation();
  const { canPostEnquiry, incrementEnquiries, getRemainingEnquiries, usageStats, purchasePremiumEnquiry } = useUsage();
  const notificationContext = useContext(NotificationContext);
  const createNotification = notificationContext?.createNotification || (async () => {
    console.warn('NotificationContext not available');
  });
  const navigate = useNavigate();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [allEnquiriesForStats, setAllEnquiriesForStats] = useState<Enquiry[]>([]);
  const [sellerSubmissions, setSellerSubmissions] = useState<SellerSubmission[]>([]);
  const [enquiryResponses, setEnquiryResponses] = useState<{[key: string]: SellerSubmission[]}>({});
  const [responsesSummary, setResponsesSummary] = useState<SellerSubmission[]>([]);
  // Which sell-response card has its 3-dot overflow menu open (holds the delete action)
  const [openSellResponseMenu, setOpenSellResponseMenu] = useState<string | null>(null);

  const [responsesReady, setResponsesReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const isInitialLoad = useRef(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState<string | null>(null);
  const [selectedResponseIndex, setSelectedResponseIndex] = useState<{[key: string]: number}>({});
  const [savedEnquiries, setSavedEnquiries] = useState<Enquiry[]>([]);
  const [savedListings, setSavedListings] = useState<SellListing[]>([]);
  const [showPaymentSelector, setShowPaymentSelector] = useState(false);
  const [selectedEnquiryForUpgrade, setSelectedEnquiryForUpgrade] = useState<Enquiry | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [deletedEnquiries, setDeletedEnquiries] = useState<Set<string>>(new Set()); // Track deleted enquiry IDs
  // Share — one menu instance, anchored to whichever card's Share button was tapped
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  // Which enquiry card has its 3-dot overflow menu open (holds the delete action)
  const [openEnquiryMenu, setOpenEnquiryMenu] = useState<string | null>(null);
  const [shareMenuEnquiryId, setShareMenuEnquiryId] = useState<string | null>(null);
  const shareAnchorRef = useRef<HTMLElement | null>(null);
  const shareEnquiry = useMemo(
    () => (shareMenuEnquiryId ? enquiries.find((e) => e.id === shareMenuEnquiryId) ?? null : null),
    [enquiries, shareMenuEnquiryId]
  );
  // Call Buyer — popup shows the buyer's number directly (Connect already paid on the response form)
  const [showCallPopup, setShowCallPopup] = useState(false);
  // Scam-alert caution overlay — shown before Call/Chat on responded enquiries (seller side);
  // shared component handles countdown, hold-to-pause bar and per-enquiry dont-show-again
  // action 'submitted' = one-time post-submission notice: closing it must NOT navigate anywhere
  // (navigating into the buyer's responses page from here left the seller on a page that
  // stalls loading — closing the notice should simply return the seller to the dashboard)
  const [scamAlertPending, setScamAlertPending] = useState<null | { action: 'call' | 'chat' | 'submitted'; enquiryId: string; sellerId: string }>(null);
  const continueScamAlertAction = () => {
    if (!scamAlertPending) return;
    if (scamAlertPending.action === 'submitted') {
      // Post-submission notice only — stay on the dashboard
      setScamAlertPending(null);
      return;
    }
    if (scamAlertPending.action === 'call') {
      const respondedEnquiry = respondedEnquiriesById[scamAlertPending.enquiryId];
      const enquiryMobile = respondedMobiles[scamAlertPending.enquiryId]
        || (respondedEnquiry?.mobileNumber && String(respondedEnquiry.mobileNumber).trim() ? String(respondedEnquiry.mobileNumber).trim() : null);
      if (enquiryMobile) {
        setCallPopupNumber(enquiryMobile);
        setShowCallPopup(true);
      }
    } else {
      // Seller-side Chat: open the seller's own detail view (My Responses) and
      // highlight this submission — never the buyer-only responses page, which
      // a seller cannot use and which previously stalled on an infinite loader
      const submission = sellerSubmissions.find(s => s.enquiryId === scamAlertPending.enquiryId);
      navigate('/my-responses', submission ? { state: { highlightSubmissionId: submission.id } } : undefined);
    }
    setScamAlertPending(null);
  };
  const [callPopupNumber, setCallPopupNumber] = useState<string | null>(null);
  // Enquiries the user responded to (buyers' enquiries) — keyed by id, used for the Call button lookup
  const [respondedEnquiriesById, setRespondedEnquiriesById] = useState<{ [key: string]: Enquiry }>({});
  const [respondedMobiles, setRespondedMobiles] = useState<{ [key: string]: string }>({});
  useEffect(() => {
    if (!user) return;
    Object.keys(respondedEnquiriesById || {}).forEach((enquiryId) => {
      const legacy = respondedEnquiriesById[enquiryId]?.mobileNumber;
      if (respondedMobiles[enquiryId]) return;
      if (legacy && String(legacy).trim()) {
        setRespondedMobiles(prev => prev[enquiryId] ? prev : { ...prev, [enquiryId]: String(legacy).trim() });
        return;
      }
      fetchPrivateContact('enquiry', enquiryId, 'mobileNumber').then((value) => {
        if (value) setRespondedMobiles(prev => prev[enquiryId] ? prev : { ...prev, [enquiryId]: value });
      });
    });
  }, [respondedEnquiriesById, user, respondedMobiles]);
  const [, forceUpdate] = useState({});
  const [sellListings, setSellListings] = useState<SellListing[]>([]);
  const [sellResponses, setSellResponses] = useState<SellListingResponse[]>([]);
  const [sellListingsReady, setSellListingsReady] = useState(false);
  const [interestListings, setInterestListings] = useState<SellListing[]>([]);
  const [hiddenInterestIds, setHiddenInterestIds] = useState<Set<string>>(new Set());
  const [enquiryView, setEnquiryView] = useState<'enquiries' | 'interests' | 'saved'>('enquiries');
  // Which interests card has its 3-dot overflow menu open (holds the delete action)
  const [openInterestMenu, setOpenInterestMenu] = useState<string | null>(null);
  // Close any tile's 3-dot menu on an outside tap. A fixed overlay would sit above the
  // cards' animated transforms, so the tap is tracked on the document instead.
  useEffect(() => {
    if (!openInterestMenu && !openEnquiryMenu && !openSellResponseMenu) return;
    const close = () => {
      setOpenInterestMenu(null);
      setOpenEnquiryMenu(null);
      setOpenSellResponseMenu(null);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [openInterestMenu, openEnquiryMenu, openSellResponseMenu]);
  const [viewMode, setViewMode] = useState<'buyer' | 'seller' | 'matches'>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlMode = urlParams.get('mode');
      if (urlMode === 'buyer' || urlMode === 'seller' || urlMode === 'listings' || urlMode === 'matches') {
        localStorage.setItem('dashboardViewMode', urlMode);
        return urlMode === 'listings' ? 'seller' : urlMode; // legacy ?mode=listings → Sell tab
      }
      const saved = localStorage.getItem('dashboardViewMode');
      if (saved === 'buyer' || saved === 'seller' || saved === 'matches') return saved;
      if (saved === 'listings') return 'seller'; // legacy saved value
      return 'buyer';
    }
    return 'buyer';
  });
  // Sell tab sub-view: Responses | Listings (same pattern as Enquiries/Interests/Saved)
  const [sellerView, setSellerView] = useState<'responses' | 'listings'>(() => {
    if (typeof window !== 'undefined') {
      const urlMode = new URLSearchParams(window.location.search).get('mode');
      if (urlMode === 'listings') return 'listings';
      if (localStorage.getItem('dashboardViewMode') === 'listings') return 'listings';
    }
    return 'responses';
  });

  // Just submitted a response? Remember which enquiry's tile to scroll to once
  // the submission tiles are on screen (set by SellerResponse's redirect).
  const [highlightResponseEnquiryId, setHighlightResponseEnquiryId] = useState<string | null>(null);
  useEffect(() => {
    const navState = location.state as any;
    if (navState && typeof navState.highlightEnquiryId === 'string') {
      setHighlightResponseEnquiryId(navState.highlightEnquiryId);
    }
  }, [location.state]);

  // "i" on a Calls tile: open the dashboard on the matching toggle and scroll
  // to the card that number came from. Falls back to the section toggle when
  // the card isn't on screen (the top cards are what these views render).
  const [callTileTarget, setCallTileTarget] = useState<{
    mode: 'buyer' | 'seller';
    view: 'enquiries' | 'responses' | 'listings';
    enquiryId?: string;
    listingId?: string;
  } | null>(null);
  useEffect(() => {
    const navState = location.state as any;
    const target = navState?.scrollToCallTile;
    if (!target) return;
    setCallTileTarget(target);
    setViewMode(target.mode);
    localStorage.setItem('dashboardViewMode', target.mode);
    if (target.view === 'enquiries') setEnquiryView('enquiries');
    else setSellerView(target.view);
  }, [location.state]);

  useEffect(() => {
    if (!callTileTarget) return;
    const targetId =
      callTileTarget.view === 'enquiries'
        ? `dash-enquiry-${callTileTarget.enquiryId}`
        : callTileTarget.view === 'responses'
          ? `dash-response-${callTileTarget.enquiryId}`
          : `dash-listing-${callTileTarget.listingId}`;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      const card = document.getElementById(targetId);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        clearInterval(timer);
        return;
      }
      if (attempts >= 20) {
        document
          .getElementById('dashboard-sub-toggle')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [callTileTarget, enquiryView, sellerView, sellListingsReady]);

  // "Your Enquiry" on an enquiry page opens the dashboard with that tile in view.
  const [scrollToEnquiryId, setScrollToEnquiryId] = useState<string | null>(null);
  useEffect(() => {
    const navState = location.state as any;
    if (navState && typeof navState.scrollToEnquiryId === 'string') {
      setScrollToEnquiryId(navState.scrollToEnquiryId);
      setViewMode('buyer');
    }
  }, [location.state]);

  useEffect(() => {
    if (!scrollToEnquiryId) return;
    // The buyer's list loads after mount, so poll briefly for the tile.
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      const el = document.getElementById(`dash-enquiry-${scrollToEnquiryId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        clearInterval(timer);
      } else if (attempts > 40) {
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [scrollToEnquiryId]);

  // A just-published listing opens the dashboard on My Listings and scrolls
  // to its tile (same hand-off as the calls-tile helper above).
  const [scrollToListingId, setScrollToListingId] = useState<string | null>(null);
  useEffect(() => {
    const navState = location.state as any;
    if (typeof navState?.scrollToListingId === 'string') {
      setScrollToListingId(navState.scrollToListingId);
      setViewMode('seller');
      setSellerView('listings');
    }
  }, [location.state]);

  useEffect(() => {
    if (!highlightResponseEnquiryId || !responsesReady) return;
    const el = document.getElementById(`dash-response-${highlightResponseEnquiryId}`);
    if (!el) return;
    const timer = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 400);
    return () => clearTimeout(timer);
  }, [highlightResponseEnquiryId, responsesReady, responsesSummary]);

  // Match engine state (AI matches between enquiries & listings)
  const [userMatches, setUserMatches] = useState<UserMatches | null>(null);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState(false);
  // Red-dot indicator on the Matches toggle (count > 0 = unread matches waiting)
  const [matchDotCount, setMatchDotCount] = useState<number | null>(null);
  // Unread counts for the Buy / Sell / AI toggle badges (styled like MyChats)
  const [buyUnreadCount, setBuyUnreadCount] = useState(0);
  const [sellUnreadCount, setSellUnreadCount] = useState(0);
  // Responses sub-toggle badge: submissions newer than last viewed
  const [responsesUnread, setResponsesUnread] = useState(0);
  // Listing chats that still hold unread messages (thread key + latest message
  // time) — used to open/scroll the Listings sub-view and clear the badge.
  const [sellUnreadThreads, setSellUnreadThreads] = useState<{ key: string; latest: number }[]>([]);
  const matchScanRef = useRef<Promise<UserMatches> | null>(null);
  // Guards the one-time jump that happens when the page is opened from the
  // header dashboard notification.
  const autoDashboardOpenedRef = useRef(false);

  const [listingPage, setListingPage] = useState(0);
  const LISTINGS_PER_PAGE = 6;
  const listingTotalPages = Math.ceil(sellListings.length / LISTINGS_PER_PAGE);
  const listingPaginated = sellListings.slice(listingPage * LISTINGS_PER_PAGE, (listingPage + 1) * LISTINGS_PER_PAGE);

  const [showScrollIndicator, setShowScrollIndicator] = useState(true);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // After a successful response submission (flagged by SellerResponse), show the
  // one-time scam-alert caution popup for that submission
  useEffect(() => {
    try {
      const flagged = sessionStorage.getItem('scamAlertAfterSubmit');
      if (flagged) {
        sessionStorage.removeItem('scamAlertAfterSubmit');
        const parsed = JSON.parse(flagged);
        if (parsed?.enquiryId && parsed?.sellerId) {
          setScamAlertPending({ action: 'submitted', enquiryId: parsed.enquiryId, sellerId: String(parsed.sellerId) });
        }
      }
    } catch {}
  }, []);

  // Hide scroll indicator when user scrolls
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setShowScrollIndicator(false);
        setHasScrolled(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Auto-hide after 5 seconds if user hasn't scrolled
    const timer = setTimeout(() => {
      if (!hasScrolled) {
        setShowScrollIndicator(false);
      }
    }, 5000);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timer);
    };
  }, [hasScrolled]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlMode = urlParams.get('mode');
    if (urlMode === 'buyer' || urlMode === 'seller' || urlMode === 'listings' || urlMode === 'matches') {
      setViewMode(urlMode === 'listings' ? 'seller' : urlMode);
      if (urlMode === 'listings') setSellerView('listings');
      localStorage.setItem('dashboardViewMode', urlMode === 'listings' ? 'seller' : urlMode);
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    } else {
      const saved = localStorage.getItem('dashboardViewMode');
      if (saved && (saved === 'buyer' || saved === 'seller' || saved === 'matches') && saved !== viewMode) {
        setViewMode(saved);
      } else if (saved === 'listings') {
        setViewMode('seller');
        setSellerView('listings');
      }
    }
  }, []);

  // Shared scanner so the dot check and the Matches tab never double-fetch.
  // Failures are NEVER cached — the ref is cleared so the next open retries.
  const scanMatches = (uid: string): Promise<UserMatches> => {
    if (!matchScanRef.current) {
      matchScanRef.current = computeUserMatches(uid).catch((err) => {
        matchScanRef.current = null; // allow retry on next open
        throw err;
      });
    }
    return matchScanRef.current;
  };

  // Load AI matches when the Matches view is opened.
  // Cancel-proof by design: NO effect-cleanup gates — loading/error states are
  // ALWAYS settled, even if the effect re-runs (periodic refresh) mid-scan.
  // 25s timeout guard: on slow/hung connections, show the error state with a
  // Try Again button instead of an endless spinner.
  const loadMatches = (uid: string) => {
    setMatchesLoading(true);
    setMatchesError(false);
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('matches-timeout')), 25000)
    );
    Promise.race([scanMatches(uid), timeout])
      .then((m) => { setUserMatches(m); setMatchDotCount(0); })
      .catch(() => { matchScanRef.current = null; setMatchesError(true); })
      .finally(() => { setMatchesLoading(false); });
  };

  useEffect(() => {
    if (viewMode !== 'matches' || !user?.uid || userMatches || matchesError) return;
    loadMatches(user.uid);
  }, [viewMode, user?.uid, userMatches, matchesError]);

  // Red-dot indicator: lightweight scan on dashboard load so the Matches
  // toggle can show a dot/badge when matches are waiting (without opening it)
  // ⚡ Smoothness: deferred until the dashboard's critical data has painted
  // (previously it fired at mount, competing with the first fetch and delaying
  // first paint). Results and cancellation behavior are unchanged.
  useEffect(() => {
    if (!user?.uid || userMatches) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const runScan = () => {
      scanMatches(user.uid!)
        .then((m) => { if (!cancelled) setMatchDotCount(m.forNeeds.length + m.forListings.length); })
        .catch(() => { if (!cancelled) setMatchDotCount(0); });
    };
    if (responsesReady) {
      // Critical data is on screen — wait two idle frames so the page finishes
      // painting, then run the scan without janking the UI.
      timer = setTimeout(() => requestAnimationFrame(runScan), 50);
    }
    // If responses aren't ready yet, the effect re-runs when they are.
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [user?.uid, userMatches, responsesReady]);

  // Seen it — clear the indicator once the Matches tab content has loaded
  useEffect(() => {
    if (viewMode === 'matches' && userMatches) setMatchDotCount(0);
  }, [viewMode, userMatches]);

  // Buy badge: enquiries with unread responses (same localStorage pattern as hasUnreadResponses)
  useEffect(() => {
    if (!user?.uid) { setBuyUnreadCount(0); return; }
    let count = 0;
    for (const enquiry of enquiries) {
      const responses = enquiryResponses[enquiry.id] || [];
      if (responses.length === 0) continue;
      const viewedKey = `responses_viewed_${user.uid}_${enquiry.id}`;
      const lastViewedTime = localStorage.getItem(viewedKey);
      if (!lastViewedTime) { count++; continue; }
      const viewedTime = parseInt(lastViewedTime, 10);
      if (isNaN(viewedTime)) { count++; continue; }
      const hasNew = responses.some((response: any) => {
        const t = response.createdAt?.toDate ? response.createdAt.toDate().getTime() : (response.createdAt ? new Date(response.createdAt).getTime() : 0);
        return t > viewedTime;
      });
      if (hasNew) count++;
    }
    setBuyUnreadCount(count);
  }, [user?.uid, enquiries, enquiryResponses]);

  // Sell badge: listing chats with messages newer than last viewed (same pattern as MyChats hasNotification)
  useEffect(() => {
    if (!user?.uid) { setSellUnreadCount(0); return; }
    let cancelled = false;
    const loadSellUnread = async () => {
      try {
        const chatQuery = query(
          collection(db, 'chatMessages'),
          where('enquiryId', '>=', 'sell_listing_'),
          where('enquiryId', '<', 'sell_listing\uf8ff')
        );
        const snap = await getDocs(chatQuery);
        // Group by thread using the SAME thread key as MyChats: enquiryId_sellerId
        // (every sell-chat message carries a sellerId field). Building the key from
        // sender/recipient instead made read-markers unfindable → badge never showed.
        const threadLatest = new Map<string, number>();
        snap.docs.forEach(d => {
          const data = d.data();
          if (!data.enquiryId || !data.sellerId || data.isSystemMessage) return;
          // Only threads I actually participate in — never count other people's chats
          if (data.senderId !== user.uid && data.recipientId !== user.uid && data.sellerId !== user.uid) return;
          const t = data.timestamp?.toDate ? data.timestamp.toDate().getTime() : (data.timestamp?.seconds ? data.timestamp.seconds * 1000 : 0);
          if (!t) return;
          const key = `${data.enquiryId}_${data.sellerId}`;
          const cur = threadLatest.get(key) || 0;
          if (t > cur) threadLatest.set(key, t);
        });
        const unreadThreads: { key: string; latest: number }[] = [];
        threadLatest.forEach((latest, key) => {
          const readKey = `chat_read_${user.uid}_${key}`;
          const lastViewed = localStorage.getItem(readKey);
          if (!lastViewed) { unreadThreads.push({ key, latest }); return; }
          if (latest > parseInt(lastViewed, 10)) unreadThreads.push({ key, latest });
        });
        if (!cancelled) {
          setSellUnreadCount(unreadThreads.length);
          setSellUnreadThreads(unreadThreads);
        }
      } catch {
        if (!cancelled) setSellUnreadCount(0);
      }
    };
    loadSellUnread();
    const refresh = () => loadSellUnread();
    window.addEventListener('chatViewed', refresh);
    window.addEventListener('dashboardUpdated', refresh);
    return () => {
      cancelled = true;
      window.removeEventListener('chatViewed', refresh);
      window.removeEventListener('dashboardUpdated', refresh);
    };
  }, [user?.uid]);

  // Responses sub-toggle badge: submissions newer than last viewed
  useEffect(() => {
    if (!user?.uid || !sellerSubmissions.length) { setResponsesUnread(0); return; }
    let count = 0;
    for (const s of sellerSubmissions) {
      const key = `response_viewed_${user.uid}_${s.id}`;
      const viewed = localStorage.getItem(key);
      if (!viewed) { count++; continue; }
      const t = s.createdAt?.toDate ? s.createdAt.toDate().getTime() : (s.createdAt ? new Date(s.createdAt).getTime() : 0);
      if (t > parseInt(viewed, 10) || isNaN(parseInt(viewed, 10))) count++;
    }
    setResponsesUnread(count);
  }, [user?.uid, sellerSubmissions]);

  const handleToggleView = (mode: 'buyer' | 'seller' | 'matches') => {
    setViewMode(mode);
    localStorage.setItem('dashboardViewMode', mode);
    if (mode === 'matches') setShowScrollIndicator(false);
  };

  const deleteResponse = async (submissionId: string) => {
    if (window.confirm('Are you sure you want to delete this response? This action cannot be undone.')) {
      try {
        await deleteDoc(doc(db, 'sellerSubmissions', submissionId));
        toast({ title: 'Response Deleted', description: 'Your response has been removed successfully.' });
      } catch (error) {
        console.error('Error deleting response:', error);
        toast({ title: 'Error', description: 'Failed to delete response. Please try again.', variant: 'destructive' });
      }
    }
  };

  // Check if user is admin
  useEffect(() => {
    if (user?.email === 'admin@example.com') {
      setIsAdmin(true);
    }
  }, [user]);

  // Fetch user profile for verification status
  useEffect(() => {
    if (!user?.uid) return;

    const fetchUserProfile = async () => {
      try {
        const profileDoc = await getDoc(doc(db, 'userProfiles', user.uid));
        if (profileDoc.exists()) {
          setUserProfile(profileDoc.data());
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
      }
    };

    fetchUserProfile();
  }, [user?.uid]);

  // Fetch saved enquiries with real-time updates
  useEffect(() => {
    if (!user?.uid) return;

    let unsubscribeSaved: (() => void) | null = null;

    const setupSavedEnquiriesListener = async () => {
      try {
        // Set up real-time listener for saved enquiries
        const profileRef = doc(db, 'profiles', user.uid);
        
        unsubscribeSaved = onSnapshot(
          profileRef, 
          async (snapshot) => {
            try {
              const savedIds = snapshot.exists() ? (snapshot.data()?.savedEnquiries || []) : [];
              
              if (savedIds.length === 0) {
                setSavedEnquiries([]);
                return;
              }

          // Fetch saved enquiries in parallel (already optimized with Promise.all)
          const savedPromises = savedIds.map(async (enquiryId: string) => {
            try {
              const enquiryDoc = await getDoc(doc(db, 'enquiries', enquiryId));
              if (enquiryDoc.exists()) {
                return { id: enquiryDoc.id, ...enquiryDoc.data() } as Enquiry;
              }
              return null;
            } catch (error) {
              console.error(`Error fetching saved enquiry ${enquiryId}:`, error);
              return null;
            }
          });

          // Parallel fetch is already optimal - Promise.all handles batching
          const savedData = (await Promise.all(savedPromises)).filter((e): e is Enquiry => e !== null);
          // Sort by order in savedIds array (most recently saved is at the end, so reverse to show latest first)
          const sortedSavedData = savedData.sort((a, b) => {
            const indexA = savedIds.indexOf(a.id);
            const indexB = savedIds.indexOf(b.id);
            // Reverse order: higher index (more recent) comes first
            return indexB - indexA;
          });
          setSavedEnquiries(sortedSavedData);
            } catch (error) {
              console.error('Error processing saved enquiries snapshot:', error);
            }
          },
          (error) => {
            // Handle Firestore listener errors gracefully (including CORS)
            if (error?.message?.includes('CORS') || error?.message?.includes('Access-Control-Allow-Origin')) {
              console.warn('Firestore CORS error in saved enquiries listener. Real-time updates may be limited.');
            } else {
              console.error('Error listening to saved enquiries:', error);
            }
          }
        );
      } catch (error) {
        console.error('Error setting up saved enquiries listener:', error);
      }
    };

    setupSavedEnquiriesListener();

    // Cleanup listener on unmount
    return () => {
      if (unsubscribeSaved) {
        unsubscribeSaved();
      }
    };
  }, [user?.uid]);

  /**
   * CRITICAL: fetchDashboardData - Loads "Your Responses" card data instantly
   * 
   * DO NOT MODIFY THIS FUNCTION WITHOUT TESTING:
   * - Must set responsesReady(true) ONLY after data is loaded
   * - Must set responsesSummary with actual data
   * - Error handling with fallback query (no orderBy) is required
   * - Keep this synchronous/await pattern for instant loading
   */
  const fetchDashboardData = async (isRefresh = false) => {
    if (!user) {
      setLoading(false);
      setResponsesReady(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    }
    
    // Reset responses ready state when starting fetch
    if (!isRefresh) {
      setResponsesReady(false);
    }
    
    console.log('Dashboard: Starting to fetch data for user:', user.uid);

    // Initialize variables outside try block so they're accessible in catch
    let enquiriesData: Enquiry[] = [];
    let submissionsData: SellerSubmission[] = [];
    
    try {
      console.log('Dashboard: Fetching initial data in parallel');

      // PARALLEL FETCH: Fetch enquiries and seller submissions simultaneously
      const [enquiriesResult, sellerSubmissionsSnapshot] = await Promise.all([
        // Fetch enquiries with error handling
        (async () => {
          try {
            // Try with orderBy first
            const enquiriesSnapshot = await withTimeout(getDocs(query(
                collection(db, 'enquiries'),
                where('userId', '==', user.uid),
                orderBy('createdAt', 'desc')
                // Removed limit to show all user's enquiries (matching My Enquiries page)
            )), 10000, 'Enquiries fetch');
            const data: Enquiry[] = [];
            enquiriesSnapshot.forEach((doc) => {
              data.push({ id: doc.id, ...doc.data() } as Enquiry);
            });
            return data;
          } catch (orderByError: any) {
            // If index error, fallback to query without orderBy
            if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
              console.warn('Dashboard: Index missing, using fallback query without orderBy');
              const allEnquiriesSnapshot = await withTimeout(getDocs(query(
                  collection(db, 'enquiries'),
                  where('userId', '==', user.uid)
              )), 10000, 'Enquiries fallback fetch');
              const data: Enquiry[] = [];
              allEnquiriesSnapshot.forEach((doc) => {
                data.push({ id: doc.id, ...doc.data() } as Enquiry);
              });
              // Sort in JavaScript (no limit - show all enquiries)
              data.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
                return dateB.getTime() - dateA.getTime();
              });
              return data; // Return all enquiries, not limited to 10
            } else {
              throw orderByError;
            }
          }
        })(),
        // Fetch seller submissions without orderBy to avoid index requirement, sort in JavaScript
        withTimeout(getDocs(query(
          collection(db, 'sellerSubmissions'),
          where('sellerId', '==', user.uid)
        )), 10000, 'Submissions fetch')
      ]);

      // Process parallel results
      enquiriesData = enquiriesResult;
      setEnquiries(enquiriesData);

      // Process seller submissions immediately
      submissionsData = [];
      sellerSubmissionsSnapshot.forEach((doc) => {
        const submission = { id: doc.id, ...doc.data() } as SellerSubmission;
        submission.userProfileVerified = isProfileVerified;
        submissionsData.push(submission);
      });

      // Dedupe submissions by enquiryId (keep the newest) — prevents the same
      // enquiry showing twice when a duplicate submission document exists.
      {
        const timeVal = (s: SellerSubmission) => {
          const t = s.createdAt?.toDate ? s.createdAt.toDate() : (s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt));
          return t && !isNaN(t.getTime()) ? t.getTime() : 0;
        };
        const byEnquiry = new Map<string, SellerSubmission>();
        for (const s of submissionsData) {
          const existing = byEnquiry.get(s.enquiryId);
          if (!existing || timeVal(s) > timeVal(existing)) {
            byEnquiry.set(s.enquiryId, s);
          }
        }
        submissionsData = Array.from(byEnquiry.values());
      }
      
      // ⚡ First paint — at this point BOTH critical datasets (the user's
      // enquiries and their submissions) are loaded, so show them now instead
      // of waiting for the expiry/deleted batch round-trip below (up to 8s
      // more on a slow connection; previously the whole page stayed on the
      // loading screen until that finished, then went empty on timeout).
      // The expiry-aware re-sort below re-runs the moment that check lands.
      submissionsData.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });
      setSellerSubmissions(submissionsData);
      setResponsesSummary(submissionsData);
      setResponsesReady(true);
      setLoading(false);

      // Fetch enquiry data for each response to check expiration and deletion (combined for efficiency)
      const enquiryIds = [...new Set(submissionsData.map(s => s.enquiryId))];
      const enquiryDataMap: {[key: string]: Enquiry} = {};
      const deletedSet = new Set<string>();
      
      // Combined fetch: check both existence and get data in BATCHED `in` queries
      // (10 ids per query — Firestore's max) instead of one getDoc per enquiry.
      // This was the page's worst N+1: 30 responses = 30 round trips before render.
      await (async () => {
        const idBatches: string[][] = [];
        for (let i = 0; i < enquiryIds.length; i += 10) {
          idBatches.push(enquiryIds.slice(i, i + 10));
        }
        // Returns true if the batched path handled everything (even partially);
        // false = a batch query itself failed, so fall back to per-id reads below.
        const runBatches = async () => {
          await Promise.all(idBatches.map(async (batch) => {
            const snap = await getDocs(query(collection(db, 'enquiries'), where(documentId(), 'in', batch)));
            const found = new Set<string>();
            snap.forEach((d) => {
              found.add(d.id);
              enquiryDataMap[d.id] = { id: d.id, ...d.data() } as Enquiry;
            });
            batch.forEach((id) => {
              if (!found.has(id)) {
                deletedSet.add(id);
                console.log('🔍 Dashboard: Enquiry deleted:', id);
              }
            });
          }));
        };
        try {
          await withTimeout(runBatches(), 8000, 'Enquiry batch check');
        } catch (error) {
          console.warn('Dashboard: batched enquiry check failed, falling back to per-id reads', error);
          await Promise.all(
            enquiryIds.filter((id) => !enquiryDataMap[id] && !deletedSet.has(id)).map(async (enquiryId) => {
              try {
                const enquiryDoc = await withTimeout(getDoc(doc(db, 'enquiries', enquiryId)), 8000, `Enquiry ${enquiryId} check`);
                if (!enquiryDoc.exists()) {
                  deletedSet.add(enquiryId);
                  console.log('🔍 Dashboard: Enquiry deleted:', enquiryId);
                } else {
                  const enquiryData = { id: enquiryDoc.id, ...enquiryDoc.data() } as Enquiry;
                  enquiryDataMap[enquiryId] = enquiryData;
                }
              } catch (err) {
                console.error('Error fetching/checking enquiry:', enquiryId, err);
                deletedSet.add(enquiryId);
              }
            })
          );
        }
      })();
      
      setDeletedEnquiries(deletedSet);
      // Store buyers' enquiries (fetched for deletion/expiry checks) so the Call button can read their mobileNumber
      setRespondedEnquiriesById(enquiryDataMap);
      
      // Sort by live first, then deleted, then expired (each group sorted by date - newest first)
      const now = new Date();
      const isEnquiryExpired = (enquiryId: string) => {
        const enquiry = enquiryDataMap[enquiryId];
        if (!enquiry || !enquiry.deadline) return false;
        try {
          let deadlineDate: Date;
          if (enquiry.deadline && typeof enquiry.deadline === 'object' && 'toDate' in enquiry.deadline) {
            deadlineDate = (enquiry.deadline as any).toDate();
          } else if (typeof enquiry.deadline === 'string' || typeof enquiry.deadline === 'number') {
            deadlineDate = new Date(enquiry.deadline);
          } else if (enquiry.deadline instanceof Date) {
            deadlineDate = enquiry.deadline;
          } else {
            return false;
          }
          if (!deadlineDate || isNaN(deadlineDate.getTime())) return false;
          return deadlineDate.getTime() < now.getTime();
        } catch {
          return false;
        }
      };

      submissionsData.sort((a, b) => {
        const aDeleted = deletedSet.has(a.enquiryId);
        const bDeleted = deletedSet.has(b.enquiryId);
        const aExpired = isEnquiryExpired(a.enquiryId);
        const bExpired = isEnquiryExpired(b.enquiryId);
        
        // Determine status priority: 0 = live, 1 = deleted, 2 = expired
        const getStatusPriority = (deleted: boolean, expired: boolean) => {
          if (deleted) return 1;
          if (expired) return 2;
          return 0; // live
        };
        
        const aPriority = getStatusPriority(aDeleted, aExpired);
        const bPriority = getStatusPriority(bDeleted, bExpired);
        
        // Sort by priority: live (0) first, then deleted (1), then expired (2)
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }
        
        // If both are same status, sort by createdAt (newest first)
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });
      
      // Don't merge enquiryDataMap into enquiries - enquiryDataMap contains enquiries user responded to,
      // not enquiries user created. Only enquiries with userId === user.uid should be in enquiries state.
      // The enquiryDataMap is only used for checking deletion/expiration status, not for displaying.
      
      console.log('Dashboard: ✅ Seller submissions loaded from fetchDashboardData:', submissionsData.length);
      console.log('Dashboard: Setting seller submissions state NOW');
      setSellerSubmissions(submissionsData);
      setResponsesSummary(submissionsData);
      console.log('Dashboard: Deleted enquiries:', Array.from(deletedSet));
      
      // Set ready after successfully loading critical data (before fetching responses)
      setResponsesReady(true);
      console.log('Dashboard: ✅ responsesSummary state updated with', submissionsData.length, 'items - responsesReady set to true');

      // Load responses to user's enquiries in background (non-blocking)
      // This allows the page to render faster while responses load
      const responsePromises = enquiriesData.map(async (enquiry) => {
        try {
          // Try with orderBy first, fallback to simple query
          try {
            const responsesQuery = query(
              collection(db, 'sellerSubmissions'),
              where('enquiryId', '==', enquiry.id),
              orderBy('createdAt', 'desc'),
              limit(20)
            );
            const snap = await getDocs(responsesQuery);
            const responses: SellerSubmission[] = [];
            snap.forEach((d) => responses.push({ id: d.id, ...d.data() } as SellerSubmission));
            return { enquiryId: enquiry.id, responses };
          } catch (orderByError: any) {
            // Fallback to query without orderBy
            if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
              const responsesQuery = query(
                collection(db, 'sellerSubmissions'),
                where('enquiryId', '==', enquiry.id)
              );
              const snap = await getDocs(responsesQuery);
              const responses: SellerSubmission[] = [];
              snap.forEach((d) => responses.push({ id: d.id, ...d.data() } as SellerSubmission));
              // Sort in JavaScript
              responses.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
                return dateB.getTime() - dateA.getTime();
              });
              return { enquiryId: enquiry.id, responses: responses.slice(0, 20) };
            }
            throw orderByError;
          }
        } catch (e) {
          return { enquiryId: enquiry.id, responses: [] as SellerSubmission[] };
        }
      });
      
      // Don't await - let this run in background
      Promise.all(responsePromises).then((responsesResults) => {
        const initialMap: {[key: string]: SellerSubmission[]} = {};
        responsesResults.forEach(({ enquiryId, responses }) => {
          initialMap[enquiryId] = responses;
        });
        setEnquiryResponses(initialMap);
        console.log('Dashboard: Responses to enquiries loaded');
      }).catch((error) => {
        console.error('Dashboard: Error loading responses to enquiries:', error);
      });

      console.log('Dashboard: Critical data loaded, page can render now');
      setRefreshing(false);
      // responsesReady already set above when data was loaded
      
    } catch (error: any) {
      console.error('Dashboard: Error fetching initial data:', error);
      setRefreshing(false);
      setLoading(false);
      
      // Even on error, try to show what we have
      // This prevents infinite loading if there's a partial failure
      if (enquiriesData.length > 0 || submissionsData.length > 0) {
        setResponsesReady(true);
        console.log('Dashboard: Partial data loaded, showing what we have');
      } else {
        // Keep responsesReady as false on complete failure
        setResponsesReady(false);
        setResponsesSummary([]);
      }
      
      // "Failed to Load Dashboard Data" notification intentionally not shown
      // (by request). Error handling/recovery above is unchanged.

    }
  };

  // Manual refresh function
  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  // Set up real-time listeners for dashboard data
  useEffect(() => {
    if (!user) {
      isInitialLoad.current = true; // Reset for next user
      return;
    }

    let unsubscribeEnquiries: (() => void) | null = null;
    let unsubscribeSubmissions: (() => void) | null = null;
    let unsubscribeChats: (() => void) | null = null;
    const responseUnsubscribers: {[key: string]: (() => void)} = {};

    // Initial data fetch - fetch everything immediately
    const setupDashboard = async () => {
      // Only show loading on initial load, not when dependencies change
      if (isInitialLoad.current) {
        setLoading(true);
        isInitialLoad.current = false;
      }
      setResponsesReady(false); // Ensure it starts as false
      setResponsesSummary([]); // Clear any stale data
      
      // Add timeout to ensure loading doesn't hang forever
      const loadingTimeout = setTimeout(() => {
        console.warn('Dashboard: Loading timeout - setting loading to false');
        setLoading(false);
      }, 10000); // 10 second timeout
      
      try {
        // Fetch initial data including seller submissions IMMEDIATELY
        await fetchDashboardData();
        
        // Clear timeout since we completed successfully
        clearTimeout(loadingTimeout);
        
        // Verify data was loaded
        console.log('Dashboard: setupDashboard complete, responsesReady should be true now');
        
        // Set loading to false immediately after critical data is fetched (before setting up listeners)
        // Response fetching continues in background
        setLoading(false);
      } catch (error) {
        // Clear timeout on error
        clearTimeout(loadingTimeout);
        console.error('Dashboard: Error in setupDashboard:', error);
        setLoading(false);
        setResponsesReady(false);
        return;
      }
      
      // Set up real-time listener for seller submissions AFTER initial fetch completes
      // Query without orderBy to avoid index requirement, sort in JavaScript instead
      const sellerSubmissionsQuery = query(
        collection(db, 'sellerSubmissions'),
        where('sellerId', '==', user.uid)
      );
      
      // Use a flag to skip the first snapshot (which might be empty or duplicate)
      let isInitialSnapshot = true;
      unsubscribeSubmissions = onSnapshot(sellerSubmissionsQuery, (snapshot) => {
        const submissionsData: SellerSubmission[] = [];
        
        snapshot.forEach((doc) => {
          const submission = { id: doc.id, ...doc.data() } as SellerSubmission;
          submission.userProfileVerified = isProfileVerified;
          submissionsData.push(submission);
        });
        
        // Skip first snapshot to avoid overriding initial fetch data
        if (isInitialSnapshot) {
          isInitialSnapshot = false;
          console.log('Dashboard: Skipping initial snapshot, data already loaded');
          // Still update if there are changes (new submissions added)
          if (snapshot.docChanges().length > 0) {
            console.log('Dashboard: Initial snapshot has changes, updating anyway');
            // Continue processing below
          } else {
            return;
          }
        }
        
        // Check which enquiries are deleted (for real-time updates)
        const enquiryIds = [...new Set(submissionsData.map(s => s.enquiryId))];
        const deletedSet = new Set<string>();
        
        // Check each enquiry to see if it exists and fetch data for expiration checks
        // (batched `in` queries — 10 ids per query — instead of one getDoc each)
        const enquiryDataMap: {[key: string]: Enquiry} = {};
        (async () => {
          const idBatches: string[][] = [];
          for (let i = 0; i < enquiryIds.length; i += 10) {
            idBatches.push(enquiryIds.slice(i, i + 10));
          }
          const runBatches = async () => {
            await Promise.all(idBatches.map(async (batch) => {
              const snap = await getDocs(query(collection(db, 'enquiries'), where(documentId(), 'in', batch)));
              const found = new Set<string>();
              snap.forEach((d) => {
                found.add(d.id);
                enquiryDataMap[d.id] = { id: d.id, ...d.data() } as Enquiry;
              });
              batch.forEach((id) => {
                if (!found.has(id)) {
                  deletedSet.add(id);
                  console.log('🔍 Dashboard: Enquiry deleted (realtime):', id);
                }
              });
            }));
          };
          try {
            await runBatches();
          } catch (error) {
            console.warn('Dashboard: realtime batched check failed, falling back to per-id reads', error);
            await Promise.all(
              enquiryIds.filter((id) => !enquiryDataMap[id] && !deletedSet.has(id)).map(async (enquiryId) => {
                try {
                  const enquiryDoc = await getDoc(doc(db, 'enquiries', enquiryId));
                  if (!enquiryDoc.exists()) {
                    deletedSet.add(enquiryId);
                    console.log('🔍 Dashboard: Enquiry deleted (realtime):', enquiryId);
                  } else {
                    enquiryDataMap[enquiryId] = { id: enquiryDoc.id, ...enquiryDoc.data() } as Enquiry;
                  }
                } catch (error) {
                  console.error('Error checking enquiry:', enquiryId, error);
                  deletedSet.add(enquiryId);
                }
              })
            );
          }
        })().then(() => {
          setDeletedEnquiries(deletedSet);
          // Store buyers' enquiries (fetched for deletion/expiry checks) so the Call button can read their mobileNumber
          setRespondedEnquiriesById(enquiryDataMap);
          
          // Sort by live first, then deleted, then expired (each group sorted by date - newest first)
          const now = new Date();
          const isEnquiryExpired = (enquiryId: string) => {
            const enquiry = enquiryDataMap[enquiryId];
            if (!enquiry || !enquiry.deadline) return false;
            try {
              let deadlineDate: Date;
              if (enquiry.deadline && typeof enquiry.deadline === 'object' && 'toDate' in enquiry.deadline) {
                deadlineDate = (enquiry.deadline as any).toDate();
              } else if (typeof enquiry.deadline === 'string' || typeof enquiry.deadline === 'number') {
                deadlineDate = new Date(enquiry.deadline);
              } else if (enquiry.deadline instanceof Date) {
                deadlineDate = enquiry.deadline;
              } else {
                return false;
              }
              if (!deadlineDate || isNaN(deadlineDate.getTime())) return false;
              return deadlineDate.getTime() < now.getTime();
            } catch {
              return false;
            }
          };

          submissionsData.sort((a, b) => {
            const aDeleted = deletedSet.has(a.enquiryId);
            const bDeleted = deletedSet.has(b.enquiryId);
            const aExpired = isEnquiryExpired(a.enquiryId);
            const bExpired = isEnquiryExpired(b.enquiryId);
            
            // Determine status priority: 0 = live, 1 = deleted, 2 = expired
            const getStatusPriority = (deleted: boolean, expired: boolean) => {
              if (deleted) return 1;
              if (expired) return 2;
              return 0; // live
            };
            
            const aPriority = getStatusPriority(aDeleted, aExpired);
            const bPriority = getStatusPriority(bDeleted, bExpired);
            
            // Sort by priority: live (0) first, then deleted (1), then expired (2)
            if (aPriority !== bPriority) {
              return aPriority - bPriority;
            }
            
            // If both are same status, sort by createdAt (newest first)
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
            return dateB.getTime() - dateA.getTime();
          });
          
          console.log('Dashboard: Seller submissions updated (realtime):', submissionsData.length);
          setSellerSubmissions(submissionsData);
          setResponsesSummary(submissionsData);
          console.log('Dashboard: Deleted enquiries (realtime):', Array.from(deletedSet));
          
          // Don't merge enquiryDataMap into enquiries - enquiryDataMap contains enquiries user responded to,
          // not enquiries user created. Only enquiries with userId === user.uid should be in enquiries state.
          // The enquiryDataMap is only used for checking deletion/expiration status.
        });
        
        setResponsesReady(true);
      }, (error) => {
        // Handle Firestore listener errors gracefully (including CORS and index errors)
        if (error?.message?.includes('CORS') || error?.message?.includes('Access-Control-Allow-Origin') || error?.code === 'failed-precondition') {
          // Silently handle CORS and index errors - these are expected and don't affect functionality
          // The query will work without orderBy, sorting is done in JavaScript
          return;
        } else {
          console.error('Error in seller submissions listener:', error);
        }
      });
      
      // Loading already set to false after initial fetch above
      
      // Now set up real-time listener for user's enquiries
      // Try with orderBy first, fallback to query without orderBy if index is missing
      const setupEnquiriesListener = () => {
        const enquiriesQueryWithOrder = query(
          collection(db, 'enquiries'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
          // Removed limit to show all user's enquiries (matching My Enquiries page)
        );
        
        const handleSnapshot = (snapshot: any) => {
          const enquiriesData: Enquiry[] = [];
          const now = new Date();
          
          snapshot.forEach((doc: any) => {
            const data = doc.data();
            
            // Check if enquiry has expired
            let isExpired = false;
            if (data.deadline) {
              const deadlineDate = data.deadline.toDate ? data.deadline.toDate() : new Date(data.deadline);
              isExpired = deadlineDate < now;
            }
            
            // Include all enquiries except pending payment
            // Show all statuses: pending, live, rejected, completed, deal_closed
            if (data.status !== 'pending_payment') {
              enquiriesData.push({ id: doc.id, ...data } as Enquiry);
            }
          });
          
          // Sort by createdAt to ensure latest first
          enquiriesData.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
            return dateB.getTime() - dateA.getTime(); // Descending order (latest first)
          });
          
          setEnquiries(enquiriesData);
          
          // For stats, use the enquiries we already have (non-blocking background fetch for complete stats)
          // Set initial stats from current data immediately
          setAllEnquiriesForStats(enquiriesData);
          
          // Fetch ALL enquiries for accurate stats in background (non-blocking)
          const allEnquiriesQuery = query(
            collection(db, 'enquiries'),
            where('userId', '==', user.uid)
          );
          
          // Don't block - let this run in background
          getDocs(allEnquiriesQuery).then((snapshot) => {
            const allEnquiriesData: Enquiry[] = [];
            const now = new Date();
            
            snapshot.forEach((doc) => {
              const data = doc.data();
              
              // Check if enquiry has expired
              let isExpired = false;
              if (data.deadline) {
                const deadlineDate = data.deadline.toDate ? data.deadline.toDate() : new Date(data.deadline);
                isExpired = deadlineDate < now;
              }
              
              // Include all enquiries except pending payment
              if (data.status !== 'pending_payment') {
                allEnquiriesData.push({ id: doc.id, ...data } as Enquiry);
              }
            });
            
            setAllEnquiriesForStats(allEnquiriesData);
          }).catch((error) => {
            console.error('Error fetching all enquiries for stats:', error);
            // Keep using the limited enquiries for stats (already set above)
          });
          
          // Clean up old response listeners for enquiries that are no longer in the list
          Object.keys(responseUnsubscribers).forEach((enquiryId) => {
            if (!enquiriesData.some(e => e.id === enquiryId)) {
              // Enquiry no longer exists, clean up its listener
              if (responseUnsubscribers[enquiryId]) {
                responseUnsubscribers[enquiryId]();
                delete responseUnsubscribers[enquiryId];
              }
            }
          });
          
          // Set up real-time listeners for each enquiry
          enquiriesData.forEach((enquiry) => {
            // Skip if listener already exists for this enquiry
            if (responseUnsubscribers[enquiry.id]) {
              return;
            }
            
            try {
              const responsesQuery = query(
                collection(db, 'sellerSubmissions'),
                where('enquiryId', '==', enquiry.id)
              );
              
              // Set up real-time listener for this enquiry's responses
              const unsubscribe = onSnapshot(
                responsesQuery,
                (snapshot) => {
                  const responses: SellerSubmission[] = [];
                  snapshot.forEach((doc) => {
                    responses.push({ id: doc.id, ...doc.data() } as SellerSubmission);
                  });
                  
                  // Update the responses map for this specific enquiry
                  setEnquiryResponses((prev) => ({
                    ...prev,
                    [enquiry.id]: responses
                  }));
                  
                  console.log(`Dashboard: Real-time update - ${responses.length} responses for enquiry ${enquiry.id}`);
                },
                (error) => {
                  console.error(`Error in real-time listener for enquiry ${enquiry.id}:`, error);
                }
              );
              
              responseUnsubscribers[enquiry.id] = unsubscribe;
            } catch (error) {
              console.error('Error setting up response listener for enquiry:', enquiry.id, error);
            }
          });
        };
        
        // Try with orderBy first
        unsubscribeEnquiries = onSnapshot(enquiriesQueryWithOrder, handleSnapshot, (error: any) => {
          // If index error, fallback to query without orderBy
          if (error?.code === 'failed-precondition' || error?.message?.includes('index')) {
            console.warn('Dashboard: Index missing for enquiries, using fallback query without orderBy');
            const enquiriesQueryFallback = query(
              collection(db, 'enquiries'),
              where('userId', '==', user.uid)
            );
            
            unsubscribeEnquiries = onSnapshot(enquiriesQueryFallback, (snapshot) => {
              handleSnapshot(snapshot);
            }, (fallbackError: any) => {
              // Handle Firestore listener errors gracefully (including CORS)
              if (fallbackError?.message?.includes('CORS') || fallbackError?.message?.includes('Access-Control-Allow-Origin')) {
                console.warn('Firestore CORS error in enquiries listener. Real-time updates may be limited.');
                return;
              } else {
                console.error('Error in enquiries listener (fallback):', fallbackError);
              }
            });
          } else if (error?.message?.includes('CORS') || error?.message?.includes('Access-Control-Allow-Origin')) {
            // Silently handle CORS errors
            console.warn('Firestore CORS error in enquiries listener. Real-time updates may be limited.');
            return;
          } else {
            console.error('Error in enquiries listener:', error);
          }
        });
      };
      
      setupEnquiriesListener();

      // Set up real-time listener for chat messages
      try {
        const chatQuery = query(
          collection(db, 'chats'),
          where('participants', 'array-contains', user.uid)
        );
        
        unsubscribeChats = onSnapshot(
          chatQuery, 
          (snapshot) => {
            try {
              snapshot.docChanges().forEach((change) => {
                try {
                  if (change.type === 'modified') {
                    const chatData = change.doc.data();
                    if (!chatData || !chatData.lastMessage || !chatData.enquiryId) return;
                    
                    const lastMessage = chatData.lastMessage;
                    
                  if (lastMessage && lastMessage.senderId !== user.uid && chatData.enquiryId) {
                    // Only notify if this message is genuinely NEW (last 2 min).
                    // Stale snapshot re-fires were resurrecting cleared
                    // notifications on every reload.
                    const msgTime = lastMessage.timestamp?.toMillis?.()
                      ?? (lastMessage.timestamp ? new Date(lastMessage.timestamp).getTime() : 0);
                    if (msgTime && Date.now() - msgTime > 2 * 60 * 1000) return;
                    
                    // Create notification for new chat message
                    createNotification('new_chat', {
                      title: '💬 New Message',
                      message: `${trustedName(lastMessage.senderName) || 'Someone'}: ${(lastMessage.text || '').substring(0, 50)}${(lastMessage.text || '').length > 50 ? '...' : ''}`,
                      priority: 'medium',
                      actionUrl: `/enquiry/${chatData.enquiryId}/responses`,
                      actionText: 'Open Chat'
                    });
                  }
                  }
                } catch (error) {
                  console.error('Error processing chat change:', error);
                }
              });
            } catch (error) {
              console.error('Error processing chat snapshot:', error);
            }
          },
          (error) => {
            // Handle Firestore listener errors gracefully (including CORS)
            if (error?.message?.includes('CORS') || error?.message?.includes('Access-Control-Allow-Origin')) {
              console.warn('Firestore CORS error in chat listener. Real-time updates may be limited.');
              // Don't crash - just log the warning
            } else {
              console.error('Firestore chat listener error:', error);
            }
          }
        );
      } catch (error) {
        console.error('Error setting up chat listener:', error);
      }
    };

    // Call the setup function
    setupDashboard().catch(error => {
      console.error('Dashboard setup error:', error);
      setLoading(false);
    });

    return () => {
      if (unsubscribeEnquiries) unsubscribeEnquiries();
      if (unsubscribeSubmissions) unsubscribeSubmissions();
      if (unsubscribeChats) unsubscribeChats();
      // Clean up all response listeners
      Object.values(responseUnsubscribers).forEach(unsub => unsub());
    };
  }, [user, createNotification, isProfileVerified]);

  // Real-time sell listings and buyer responses for the Listings tab:
  // onSnapshot keeps the dashboard in sync as soon as a listing is published.
  useEffect(() => {
    if (!user) return;
    let listingsSnap: any[] = [];
    let responsesSnap: any[] = [];
    let gotListings = false;
    let gotResponses = false;
    const publish = () => {
      const ls = listingsSnap
        .filter((l) => l.status === 'live' || l.status === 'draft' || l.status === 'expired')
        .sort((a, b) => (b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0));
      const rs = responsesSnap
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setSellListings(ls as SellListing[]);
      setSellResponses(rs as SellListingResponse[]);
      setSellListingsReady(true);
    };
    const unsubListings = onSnapshot(
      query(collection(db, 'sell_listings'), where('sellerId', '==', user.uid)),
      (snap) => {
        listingsSnap = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        gotListings = true;
        if (gotResponses) publish();
      },
      (err) => { console.error('Failed to listen to sell listings:', err); setSellListingsReady(true); },
    );
    const unsubResponses = onSnapshot(
      query(collection(db, 'sell_listing_responses'), where('sellerId', '==', user.uid)),
      (snap) => {
        responsesSnap = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        gotResponses = true;
        if (gotListings) publish();
      },
      (err) => { console.error('Failed to listen to sell responses:', err); setSellListingsReady(true); },
    );
    return () => {
      unsubListings();
      unsubResponses();
    };
  }, [user?.uid]);

  // Fetch listings the user has messaged about (interest listings)
  useEffect(() => {
    if (!user?.uid) return;
    let cancelled = false;
    const loadInterestListings = async () => {
      try {
        // Get all chat messages where user is the buyer (senderId = user.uid and enquiryId starts with sell_listing_)
        const chatQuery = query(
          collection(db, "chatMessages"),
          where("senderId", "==", user.uid)
        );
        const chatSnap = await getDocs(chatQuery);
        
        // Extract unique listing IDs from sell_listing_ chats
        const listingIds = new Set<string>();
        chatSnap.docs.forEach(doc => {
          const data = doc.data();
          if (data.enquiryId && data.enquiryId.startsWith("sell_listing_")) {
            const listingId = data.enquiryId.replace("sell_listing_", "");
            listingIds.add(listingId);
          }
        });
        
        if (listingIds.size === 0) {
          if (!cancelled) setInterestListings([]);
          return;
        }
        
        // Fetch listing details for each unique ID (skip listings owned by the user - messaging your own listing isn't an interest)
        const listings: SellListing[] = [];
        for (const lid of listingIds) {
          const listingDoc = await getDoc(doc(db, "sell_listings", lid));
          if (listingDoc.exists() && listingDoc.data().status === "live" && listingDoc.data().sellerId !== user.uid) {
            listings.push({ id: listingDoc.id, ...listingDoc.data() } as SellListing);
          }
        }
        
        if (!cancelled) setInterestListings(listings);
      } catch (err) {
        console.error("Failed to load interest listings:", err);
      }
    };
    loadInterestListings();
    return () => { cancelled = true; };
  }, [user?.uid]);

  // Load/remove hidden interest cards (persisted per user in localStorage)
  useEffect(() => {
    if (!user?.uid) { setHiddenInterestIds(new Set()); return; }
    try {
      const raw = localStorage.getItem(`hiddenInterests_${user.uid}`);
      if (raw) setHiddenInterestIds(new Set(JSON.parse(raw)));
    } catch {}
  }, [user?.uid]);

  // Real-time listener for saved LISTINGS (profiles.savedListings) - same pattern as savedEnquiries
  useEffect(() => {
    if (!user?.uid) { setSavedListings([]); return; }
    const profileRef = doc(db, 'profiles', user.uid);
    const unsub = onSnapshot(profileRef, async (snap) => {
      try {
        const ids: string[] = snap.exists() ? (snap.data()?.savedListings || []) : [];
        if (ids.length === 0) { setSavedListings([]); return; }
        // Most recently saved first (same ordering as saved enquiries)
        const results = await Promise.all([...ids].reverse().map(async (lid) => {
          try {
            const ld = await getDoc(doc(db, 'sell_listings', lid));
            return ld.exists() ? ({ id: ld.id, ...ld.data() } as SellListing) : null;
          } catch { return null; }
        }));
        setSavedListings(results.filter((l): l is SellListing => l !== null));
      } catch (err) {
        console.error('Error loading saved listings:', err);
      }
    }, (err) => {
      console.error('Error listening to saved listings:', err);
    });
    return () => unsub();
  }, [user?.uid]);

  // Remove a saved listing from profiles.savedListings
  const removeSavedListing = async (listingId: string) => {
    setSavedListings(prev => prev.filter(l => l.id !== listingId));
    if (!user?.uid) return;
    try {
      await updateDoc(doc(db, 'profiles', user.uid), { savedListings: arrayRemove(listingId) });
    } catch (err) {
      console.error('Failed to remove saved listing:', err);
    }
  };

  const removeInterest = (listingId: string) => {
    setHiddenInterestIds(prev => {
      const next = new Set(prev);
      next.add(listingId);
      try { if (user?.uid) localStorage.setItem(`hiddenInterests_${user.uid}`, JSON.stringify([...next])); } catch {}
      return next;
    });
    toast({ title: "Removed from Interests" });
  };

  const visibleInterestListings = useMemo(
    () => interestListings.filter((l) => !hiddenInterestIds.has(l.id)),
    [interestListings, hiddenInterestIds]
  );

  // Opened from the header dashboard icon while there were unread items: land on
  // the main toggle + sub-toggle that actually hold them, scroll there, and
  // clear those notifications so the visit counts as seen. On an equal number of
  // notifications, the section whose item arrived first wins.
  useEffect(() => {
    if (autoDashboardOpenedRef.current) return;
    if (!(location.state as { fromDashboardNotification?: boolean } | null)?.fromDashboardNotification) return;
    if (!user?.uid) return;

    const MAX_MS = Number.MAX_SAFE_INTEGER;
    const toMs = (v: any) =>
      v?.toDate ? v.toDate().getTime() : (v ? new Date(v).getTime() : 0);

    // Buy → Enquiries: enquiries with responses newer than the stored view stamp
    const unreadEnquiryIds: string[] = [];
    let firstEnquiryMs = MAX_MS;
    for (const enquiry of enquiries) {
      const responses = enquiryResponses[enquiry.id] || [];
      if (responses.length === 0) continue;
      const viewed = localStorage.getItem(`responses_viewed_${user.uid}_${enquiry.id}`);
      const viewedMs = viewed ? parseInt(viewed, 10) : NaN;
      const latest = responses.reduce((max: number, r: any) => Math.max(max, toMs(r.createdAt)), 0);
      if (!viewed || isNaN(viewedMs) || latest > viewedMs) {
        unreadEnquiryIds.push(enquiry.id);
        if (latest > 0) firstEnquiryMs = Math.min(firstEnquiryMs, latest);
      }
    }

    // Buy → Interests: listings messaged about beyond the last seen count
    const interestsViewed = parseInt(localStorage.getItem(`interests_viewed_${user.uid}`) || '0', 10);
    const interestsUnread = Math.max(0, visibleInterestListings.length - (isNaN(interestsViewed) ? 0 : interestsViewed));

    // Sell → Responses: own submissions newer than the stored view stamp
    const unreadSubmissionIds: string[] = [];
    let firstSubmissionMs = MAX_MS;
    for (const submission of sellerSubmissions) {
      const viewed = localStorage.getItem(`response_viewed_${user.uid}_${submission.id}`);
      const viewedMs = viewed ? parseInt(viewed, 10) : NaN;
      const time = toMs(submission.createdAt);
      if (!viewed || isNaN(viewedMs) || time > viewedMs) {
        unreadSubmissionIds.push(submission.id);
        if (time > 0) firstSubmissionMs = Math.min(firstSubmissionMs, time);
      }
    }

    // Sell → Listings: listing chats with unread messages
    const firstListingMs = sellUnreadThreads.reduce((min, t) => Math.min(min, t.latest), MAX_MS);

    const groups = [
      {
        mode: 'buyer' as const,
        sub: 'enquiries' as const,
        count: unreadEnquiryIds.length,
        first: firstEnquiryMs,
        dismiss: () => {
          unreadEnquiryIds.forEach(id => localStorage.setItem(`responses_viewed_${user.uid}_${id}`, String(Date.now())));
          setBuyUnreadCount(0);
          window.dispatchEvent(new CustomEvent('responseViewed', { detail: { enquiryId: unreadEnquiryIds[0] } }));
        },
      },
      {
        mode: 'buyer' as const,
        sub: 'interests' as const,
        count: interestsUnread,
        first: MAX_MS,
        dismiss: () => {
          localStorage.setItem(`interests_viewed_${user.uid}`, String(visibleInterestListings.length));
        },
      },
      {
        mode: 'seller' as const,
        sub: 'responses' as const,
        count: unreadSubmissionIds.length,
        first: firstSubmissionMs,
        dismiss: () => {
          unreadSubmissionIds.forEach(id => localStorage.setItem(`response_viewed_${user.uid}_${id}`, String(Date.now())));
          setResponsesUnread(0);
        },
      },
      {
        mode: 'seller' as const,
        sub: 'listings' as const,
        count: sellUnreadThreads.length,
        first: firstListingMs,
        dismiss: () => {
          sellUnreadThreads.forEach(t => localStorage.setItem(`chat_read_${user.uid}_${t.key}`, String(Date.now())));
          setSellUnreadCount(0);
          setSellUnreadThreads([]);
          window.dispatchEvent(new CustomEvent('chatViewed'));
        },
      },
    ].filter(group => group.count > 0);

    if (groups.length === 0) return;

    const best = groups.reduce((a, b) => {
      if (b.count !== a.count) return b.count > a.count ? b : a;
      return b.first < a.first ? b : a;
    });

    autoDashboardOpenedRef.current = true;
    localStorage.setItem('dashboardViewMode', best.mode);
    setViewMode(best.mode);
    if (best.mode === 'buyer') setEnquiryView(best.sub as 'enquiries' | 'interests');
    else setSellerView(best.sub as 'responses' | 'listings');
    best.dismiss();
    window.dispatchEvent(new CustomEvent('dashboardUpdated'));

    window.setTimeout(() => {
      document.getElementById('dashboard-sub-toggle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 250);
  }, [
    location.state,
    user?.uid,
    enquiries,
    enquiryResponses,
    sellerSubmissions,
    sellUnreadThreads,
    visibleInterestListings,
  ]);

  // Add visibility change listener to refresh data when user returns to tab
  useEffect(() => {
    let visibilityTimeout: number | undefined;
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        if (visibilityTimeout) window.clearTimeout(visibilityTimeout);
        visibilityTimeout = window.setTimeout(() => {
          console.log('Dashboard: Page became visible (debounced), refreshing data');
          fetchDashboardData(true);
        }, 500);
      }
    };

    // Add storage event listener to detect data clearing
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith('pal')) {
        console.log('Dashboard: Storage cleared, refreshing data');
        fetchDashboardData(true);
      }
    };

    // Add custom event listener for data clearing
    const handleDataCleared = () => {
      console.log('Dashboard: Data cleared event received, refreshing data');
      fetchDashboardData(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('palDataCleared', handleDataCleared);
    
    // Add periodic refresh every 30 seconds to ensure data is up to date
    const refreshInterval = setInterval(() => {
      if (user && !document.hidden) {
        console.log('Dashboard: Periodic refresh');
        fetchDashboardData(true);
      }
    }, 30000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('palDataCleared', handleDataCleared);
      clearInterval(refreshInterval);
      if (visibilityTimeout) window.clearTimeout(visibilityTimeout);
    };
  }, [user]);

  // Handle deleting an enquiry
  const handleDeleteEnquiry = async (enquiryId: string) => {
    try {
      // Delete the enquiry document
      await deleteDoc(doc(db, 'enquiries', enquiryId));
      
      // Remove from local state
      setEnquiries(prev => prev.filter(e => e.id !== enquiryId));
      
      // Remove responses for this enquiry
      setEnquiryResponses(prev => {
        const newResponses = { ...prev };
        delete newResponses[enquiryId];
        return newResponses;
      });
      
      toast({
        title: "Enquiry Deleted",
        description: "Your enquiry has been successfully deleted.",
        variant: "default",
      });
      
    } catch (error) {
      console.error('Error deleting enquiry:', error);
      toast({
        title: "Error",
        description: "Failed to delete enquiry. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle payment plan selection for upgrades
  // Note: Payment is already processed in PaymentPlanSelector via Razorpay
  // This function just updates the UI after successful payment
  const handlePlanSelect = async (planId: string, price: number) => {
    if (!selectedEnquiryForUpgrade || !user) return;
    
    try {
      setUpgradeLoading(selectedEnquiryForUpgrade.id);
      
      const plan = PAYMENT_PLANS.find(p => p.id === planId);
      if (!plan) throw new Error('Plan not found');
      
      // Payment was already processed via Razorpay in PaymentPlanSelector
      // Just update the enquiry to reflect the new plan
      await updateDoc(doc(db, 'enquiries', selectedEnquiryForUpgrade.id), {
        selectedPlanId: planId,
        selectedPlanPrice: price,
        isPremium: price > 0,
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      setEnquiries(prev => prev.map(e => 
        e.id === selectedEnquiryForUpgrade.id 
          ? { ...e, selectedPlanId: planId, selectedPlanPrice: price, isPremium: price > 0 }
          : e
      ));
      
      // Close modal
      setShowPaymentSelector(false);
      setSelectedEnquiryForUpgrade(null);
      setUpgradeLoading(null);
      
      toast({
        title: "Payment Successful! 🎉",
        description: `Your enquiry has been upgraded to ${plan.name} plan.`,
        variant: "default",
      });
      
    } catch (error) {
      console.error('Error updating enquiry after payment:', error);
      setUpgradeLoading(null);
      toast({
        title: "Update Failed",
        description: "Payment was successful but there was an error updating the enquiry. Please refresh the page.",
        variant: "destructive",
      });
    }
  };

  // Handle upgrade button click
  const handleUpgradeClick = (enquiry: Enquiry, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEnquiryForUpgrade(enquiry);
    setCurrentPlan(enquiry.selectedPlanId || 'free');
    setShowPaymentSelector(true);
  };

  // Helper function to check if enquiry has unread responses
  const hasUnreadResponses = (enquiryId: string) => {
    if (!user) return false;
    
    const responses = enquiryResponses[enquiryId] || [];
    if (responses.length === 0) return false;

    const viewedKey = `responses_viewed_${user.uid}_${enquiryId}`;
    const lastViewedTime = localStorage.getItem(viewedKey);

    // Never viewed = has unread
    if (!lastViewedTime) return true;

    const viewedTime = parseInt(lastViewedTime, 10);
    if (isNaN(viewedTime)) return true; // Invalid timestamp = treat as unread
    
    // Check if ANY response is newer than viewed time
    return responses.some((response: any) => {
      const responseTime = response.createdAt?.toDate
        ? response.createdAt.toDate().getTime()
        : (response.createdAt ? new Date(response.createdAt).getTime() : 0);
      return responseTime > viewedTime;
    });
  };

  // Listen for response viewed events to update badges in real-time
  useEffect(() => {
    const handleResponseViewed = (e?: any) => {
      const detail = e?.detail;
      console.log(`🔄 Dashboard: Event received for enquiry ${detail?.enquiryId}`);
      // Immediate update - localStorage is already updated
      forceUpdate({});
    };

    window.addEventListener('responseViewed', handleResponseViewed);

    return () => {
      window.removeEventListener('responseViewed', handleResponseViewed);
    };
  }, []);

  // Force immediate update when component mounts or becomes visible
  useEffect(() => {
    // Force update on mount to ensure badges are accurate
    console.log('🔄 Dashboard: Component mounted/updated, refreshing badges');
    forceUpdate({});
    
    // Also trigger header badge update
    window.dispatchEvent(new CustomEvent('dashboardUpdated'));
  }, [location.pathname]); // Re-check whenever route changes

  // Force update when page becomes visible (user navigates back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('🔄 Dashboard: Page visible, refreshing badges');
        forceUpdate({});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, []);

  // Response limit functions based on payment plans
  const getVisibleResponses = (enquiryId: string) => {
    const responses = enquiryResponses[enquiryId] || [];
    const enquiry = enquiries.find(e => e.id === enquiryId);
    
    if (!enquiry) return responses;
    
    // Get the selected plan for this enquiry
    const selectedPlanId = enquiry.selectedPlanId || 'free';
    
    // Debug logging
    console.log('🔍 Dashboard getVisibleResponses DEBUG:', {
      enquiryId,
      totalResponses: responses.length,
      selectedPlanId,
      isPremiumUser: usageStats.premiumSubscription,
      isPremiumEnquiry: enquiry.isPremium,
      userEmail: user?.email,
      enquiryTitle: enquiry.title,
      enquiryBudget: enquiry.budget
    });
    
    // Determine response limit based on plan
    let responseLimit = 2; // Default free plan
    
    switch (selectedPlanId) {
      case 'free':
        responseLimit = 2;
        break;
      case 'basic':
        responseLimit = 5;
        break;
      case 'standard':
        responseLimit = 10;
        break;
      case 'premium':
      case 'pro':
        responseLimit = -1; // Unlimited
        break;
      default:
        responseLimit = 2; // Default to free
    }
    
    // If unlimited, return all responses
    if (responseLimit === -1) {
      console.log('✅ Showing all responses (unlimited plan)');
      return responses;
    }
    
    // Return limited responses based on plan
    const limitedResponses = responses.slice(0, responseLimit);
    const lockedCount = Math.max(0, responses.length - responseLimit);
    console.log(`📊 PLAN LIMIT RESULT:`, {
      plan: selectedPlanId,
      limit: responseLimit,
      visible: limitedResponses.length,
      locked: lockedCount,
      total: responses.length,
      status: lockedCount > 0 ? 'LIMITED' : 'ALL_VISIBLE'
    });
    return limitedResponses;
  };

  const getLockedResponses = (enquiryId: string) => {
    return [];
  };

  const getRemainingResponseCount = (enquiryId: string) => {
    const responses = enquiryResponses[enquiryId] || [];
    const visibleResponses = getVisibleResponses(enquiryId);
    return Math.max(0, responses.length - visibleResponses.length);
  };

  const toggleResponseView = (enquiryId: string, responseIndex: number) => {
    setSelectedResponseIndex(prev => ({
      ...prev,
      [enquiryId]: responseIndex
    }));
  };

  // Test function for premium plan limits - can be called from browser console
  // Moved to after helper functions are defined
  useEffect(() => {
    const testPremiumPlanLimits = () => {
      try {
        console.log('🧪 TESTING PREMIUM PLAN LIMITS:');
        console.log('================================');
        
        enquiries.forEach(enquiry => {
          const responses = enquiryResponses[enquiry.id] || [];
          const visibleResponses = getVisibleResponses(enquiry.id);
          const lockedResponses = getLockedResponses(enquiry.id);
          
          console.log(`\n📋 Enquiry: "${enquiry.title}"`);
          console.log(`   Plan: ${enquiry.selectedPlanId || 'free'}`);
          console.log(`   Total Responses: ${responses.length}`);
          console.log(`   Visible: ${visibleResponses.length}`);
          console.log(`   Locked: ${lockedResponses.length}`);
          console.log(`   Status: ${lockedResponses.length > 0 ? 'LIMITED' : 'ALL_VISIBLE'}`);
        });
        
        console.log('\n✅ Test completed! Check the results above.');
      } catch (error) {
        console.error('Error in testPremiumPlanLimits:', error);
      }
    };

    // Make test function available globally for console testing
    (window as any).testPremiumPlanLimits = testPremiumPlanLimits;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enquiries, enquiryResponses, getVisibleResponses, getLockedResponses]);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 px-4 py-6 space-y-4">
          <div className="h-8 w-1/3 rounded bg-gray-200 skeleton-shimmer" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 space-y-2 shadow-sm">
                <div className="h-4 w-2/3 rounded bg-gray-200 skeleton-shimmer" />
                <div className="h-4 w-1/2 rounded bg-gray-200 skeleton-shimmer" />
                <div className="h-4 w-1/3 rounded bg-gray-200 skeleton-shimmer" />
              </div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
        {/* Scroll Indicator - Mobile Only */}
        {showScrollIndicator && (
          <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 sm:hidden pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center"
            >
              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <ChevronDown className="h-8 w-8 text-gray-600 drop-shadow-lg" />
              </motion.div>
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="text-[10px] text-gray-600 font-medium mt-1"
              >
                Scroll down
              </motion.div>
            </motion.div>
          </div>
        )}

        {/* Header - Matching Profile/Seller Form Background - Full Width */}
        <div className="bg-black text-white py-6 sm:py-12 lg:py-16 relative overflow-visible">
          <div className="max-w-4xl mx-auto px-1 sm:px-4 lg:px-8 relative z-10">
            {/* Spacer Section to Match Dashboard/Profile */}
            <div className="mb-4 sm:mb-6">
              <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate('/'); }}
                  className="p-2 sm:p-2 hover:bg-white/10 rounded-xl transition-colors relative z-50"
            >
                  <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </Button>
                  <Button
                    onClick={handleRefresh}
                    disabled={refreshing}
                  variant="ghost"
                    size="sm"
                  className="h-6 w-6 sm:h-7 sm:w-7 rounded-full transition-all duration-300 hover:scale-110 active:scale-95 hover:bg-white/10 p-1"
                    title="Refresh Dashboard Data"
                  >
                  <RefreshCw className={`h-3 w-3 sm:h-3.5 sm:w-3.5 text-white ${refreshing ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>
              
            {/* Dashboard Heading in Black Header */}
            <div className="flex justify-center items-center mb-4 sm:mb-6 pt-6 sm:pt-8">
              <h1 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-black text-white tracking-tighter text-center drop-shadow-2xl inline-flex items-center gap-2 dashboard-header-no-emoji">
                      <LayoutDashboard className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0 text-blue-400" />
                      <span className="bg-gradient-to-r from-white via-white to-blue-300 bg-clip-text text-transparent">Dashboard.</span>
              </h1>
            </div>
            
            {/* Content Card - Black Background */}
            <div className="bg-black rounded-lg p-4 sm:p-6 lg:p-8">
              <div className="text-center">
                <div className="flex justify-center items-center gap-3 sm:gap-4 mb-3 sm:mb-4 lg:mb-5">
                    <h2 className="text-[10px] sm:text-xs lg:text-sm font-bold text-white tracking-tight inline-flex items-center gap-2 sm:gap-3 dashboard-header-no-emoji">
                    <VerifiedUser 
                      name={profileDisplayName(userProfile)}
                      isVerified={userProfile?.isProfileVerified || false}
                      className="text-[10px] sm:text-xs lg:text-sm font-bold text-white"
                    />
                    </h2>
                  </div>
                  {/* 3-Way Toggle: Buy | Sell | Listings */}
                    <div className="inline-flex items-center bg-white rounded-full p-1 gap-1 !border-[1.5px] !border-black !shadow-none">
                      {([
                        { key: 'buyer' as const, label: 'Buy', icon: ShoppingCart, activeColor: '!bg-blue-600 !text-white', unread: buyUnreadCount },
                        { key: 'seller' as const, label: 'Sell', icon: Reply, activeColor: '!bg-blue-600 !text-white', unread: sellUnreadCount },
                        { key: 'matches' as const, label: 'AI', icon: Sparkles, activeColor: '!bg-blue-600 !text-white', unread: matchDotCount || 0 },
                      ]).map(({ key, label, icon: Icon, activeColor, unread }) => (
                        <motion.button
                          key={key}
                          type="button"
                          onClick={() => handleToggleView(key)}
                          className={cn(
                            'relative flex items-center gap-1.5 sm:gap-2 px-7 sm:px-9 lg:px-10 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold !transition-all !duration-150 whitespace-nowrap touch-manipulation select-none origin-center',
                            viewMode === key
                              ? `${activeColor} z-10`
                              : 'text-black hover:text-black hover:bg-gray-100'
                          )}
                          whileTap={{ scale: 0.95 }}
                          animate={viewMode === key ? { scale: 1.13, y: -1 } : { scale: 1, y: 0 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        >
                          <Icon className="h-3 w-3" />
                          <span>{label}</span>
                          {unread > 0 && (
                            <motion.span
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8px] font-black rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 border border-white shadow-sm z-10 pointer-events-none"
                              initial={{ scale: 0 }}
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            >
                              {unread > 9 ? '9+' : unread}
                            </motion.span>
                          )}
                        </motion.button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

        {/* Content - Inside Container */}
        <div className="max-w-6xl mx-auto px-1 sm:px-6 pt-8 sm:pt-2 pb-2 sm:pb-8">
          {/* Quick Action Cards */}
          <div className="flex flex-col gap-3 sm:gap-6 lg:gap-8 mb-0">
            {/* Enquiries Card - Buyer View Only */}
            {viewMode === 'buyer' && (
            <Card 
              className="group cursor-pointer border-0 shadow-none hover:shadow-none transition-all duration-500 overflow-hidden bg-white hover:bg-gradient-to-br hover:from-blue-50 hover:to-blue-100 rounded-2xl sm:rounded-3xl relative lg:w-full lg:max-w-full"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/my-enquiries');
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              
              {/* Professional Header - Matching Dashboard Style */}
              <div className="relative bg-black rounded-t-2xl sm:rounded-t-3xl lg:rounded-t-2xl xl:rounded-t-3xl p-2 sm:p-6 lg:p-5 xl:p-6 overflow-visible flex items-end justify-center min-h-[80px] sm:min-h-[140px] lg:min-h-[130px] xl:min-h-[150px] pb-6 sm:pb-16 lg:pb-14 xl:pb-16">
                <div className="w-full flex flex-col items-center justify-center gap-2 sm:gap-4 lg:gap-3 xl:gap-4">
                  {/* Content Card - Black Background with Centered Title */}
                  <div className="bg-black border border-black rounded-lg p-3 sm:p-5 lg:p-4 xl:p-5 w-full">
                    <div className="text-center">
                      <h2 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-semibold text-white tracking-tighter text-center drop-shadow-2xl inline-flex items-center justify-center gap-2 dashboard-header-no-emoji mb-1">
                        {enquiryView === 'interests' ? (
                          <ShoppingBag className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                        ) : enquiryView === 'saved' ? (
                          <Bookmark className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                        ) : (
                          <FileText className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                        )}
                        {enquiryView === 'interests' ? 'Interests' : enquiryView === 'saved' ? 'Saved' : 'Your Enquiries'}
                      </h2>
                      <p className="text-[8px] sm:text-[10px] lg:text-[9px] xl:text-[10px] text-gray-400 leading-snug">
                        {enquiryView === 'interests'
                          ? "Products you messaged the seller about"
                          : enquiryView === 'saved'
                          ? "Enquiries you bookmarked for later"
                          : "Track your needs; We won't be tracking you."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <CardContent className="p-4 sm:p-6 lg:p-5 xl:p-6 lg:pb-4 xl:pb-5 relative z-10">
                {/* Enquiries / Interests / Saved toggle - styled like Buy/Sell/Listings toggle */}
                <div id="dashboard-sub-toggle" className="flex justify-center bg-black -mx-4 sm:-mx-6 lg:-mx-5 xl:-mx-6 -mt-4 sm:-mt-6 lg:-mt-5 xl:-mt-6 px-4 sm:px-6 lg:px-5 xl:px-6 pt-4 sm:pt-6 lg:pt-5 xl:pt-6 pb-5 sm:pb-6 mb-6 sm:mb-8">
                  <div className="inline-flex items-center w-full bg-white rounded-full p-1 gap-1 !border-[1.5px] !border-black !shadow-none">
                    {([
                      { key: 'enquiries' as const, label: 'Enquiries', unread: buyUnreadCount },
                      { key: 'interests' as const, label: 'Interests', unread: visibleInterestListings.length > 0 && localStorage.getItem(`interests_viewed_${user?.uid}`) === null ? visibleInterestListings.length : (visibleInterestListings.length > parseInt(localStorage.getItem(`interests_viewed_${user?.uid}`) || '0', 10) ? visibleInterestListings.length - parseInt(localStorage.getItem(`interests_viewed_${user?.uid}`) || '0', 10) : 0) },
                      { key: 'saved' as const, label: 'Saved', unread: (savedEnquiries.length + savedListings.length) > parseInt(localStorage.getItem(`saved_viewed_${user?.uid}`) || '0', 10) ? (savedEnquiries.length + savedListings.length) - parseInt(localStorage.getItem(`saved_viewed_${user?.uid}`) || '0', 10) : 0 },
                    ]).map(({ key, label, unread }) => (
                      <motion.button
                        key={key}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEnquiryView(key);
                          localStorage.setItem(key === 'interests' ? `interests_viewed_${user?.uid}` : key === 'saved' ? `saved_viewed_${user?.uid}` : `enquiries_viewed_${user?.uid}`, String(key === 'interests' ? visibleInterestListings.length : key === 'saved' ? savedEnquiries.length + savedListings.length : buyUnreadCount));
                          if (key === 'enquiries') setBuyUnreadCount(0);
                        }}
                        whileTap={{ scale: 0.95 }}
                        animate={enquiryView === key ? { scale: 1.03 } : { scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        className={cn(
                          'relative flex items-center justify-center gap-1.5 sm:gap-2 flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold !transition-all !duration-200 whitespace-nowrap touch-manipulation select-none',
                          enquiryView === key
                            ? '!bg-blue-600 !text-white'
                            : 'text-black hover:bg-gray-100'
                        )}
                      >
                        <span>{label}</span>
                        {unread > 0 && (
                          <motion.span
                            className="absolute -top-1.5 -right-1 bg-red-500 text-white text-[8px] font-black rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 border border-white shadow-sm z-10 pointer-events-none"
                            initial={{ scale: 0 }}
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            {unread > 9 ? '9+' : unread}
                          </motion.span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Professional Enquiry Cards Section */}
                {enquiryView === 'enquiries' && (
                <div className="mb-6 sm:mb-12 lg:mb-8">
                  {/* Empty State - Professional */}
                  {enquiries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 sm:py-20 lg:py-24 px-6 lg:px-8 bg-gradient-to-br from-gray-50 via-white to-gray-50/50 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] border-2 border-dashed border-gray-300/60">
                      <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full mb-5 sm:mb-6 lg:mb-8 shadow-lg flex-shrink-0">
                        <Plus className="h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 text-blue-600" />
                  </div>
                      <h5 className="text-lg sm:text-2xl lg:text-3xl font-bold text-black mb-2.5 sm:mb-3 lg:mb-4 tracking-tight text-center">No Enquiries Yet</h5>
                      <p className="text-xs sm:text-sm lg:text-base text-black text-center max-w-md lg:max-w-lg mb-8 sm:mb-10 lg:mb-12 leading-relaxed px-4">
                        Start by posting your first enquiry.
                      </p>
                      <Button
                        onClick={() => navigate('/post-enquiry')}
                        className="relative overflow-hidden group border-[0.5px] border-black bg-gradient-to-b from-blue-600 to-blue-700 text-white font-black text-sm sm:text-base lg:text-lg px-8 sm:px-10 lg:px-12 py-3.5 sm:py-4 lg:py-5 rounded-xl lg:rounded-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center shadow-[0_8px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] active:shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] hover:from-blue-700 hover:to-blue-800"
                      >
                        {/* Physical button depth effect */}
                        <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-xl lg:rounded-2xl pointer-events-none" />
                        {/* Shimmer effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
                        <Plus className="h-5 w-5 lg:h-6 lg:w-6 mr-2 flex-shrink-0 group-hover:scale-110 transition-transform relative z-10" />
                        <span className="relative z-10">Post Your First Enquiry</span>
                      </Button>
                  </div>
                  ) : (
                    <div className="space-y-3 sm:space-y-4 lg:space-y-5">
                      {(() => {
                        const now = new Date();
                        const isExpired = (e: Enquiry) => {
                          if (!e.deadline) return false;
                          const d = e.deadline.toDate ? e.deadline.toDate() : new Date(e.deadline);
                          return d < now;
                        };
                        // Ensure live first (newest), then expired (newest)
                        const toDate = (v: any) => v?.toDate ? v.toDate() : new Date(v);
                        const liveAll = enquiries.filter(e => !isExpired(e)).sort((a,b)=> toDate(b.createdAt).getTime()-toDate(a.createdAt).getTime());
                        const expiredAll = enquiries.filter(e => isExpired(e)).sort((a,b)=> toDate(b.createdAt).getTime()-toDate(a.createdAt).getTime());
                        const active = liveAll.slice(0, 3);
                        const expired = expiredAll.slice(0, 3 - active.length);
                        const ordered = [...active, ...expired];
                        return ordered.map((enquiry) => {
                        const allResponses = enquiryResponses[enquiry.id] || [];
                        // Count only approved responses to match what's shown on responses page
                        const approvedResponses = allResponses.filter((r: SellerSubmission) => r.status === 'approved');
                        const responseCount = approvedResponses.length || 0;
                        const visibleResponses = getVisibleResponses(enquiry.id);
                        const lockedResponses = getLockedResponses(enquiry.id);
                        const remainingCount = getRemainingResponseCount(enquiry.id);
                          const expiredFlag = isExpired(enquiry);
                          // Admin withheld this enquiry — show the reason and freeze
                          // the tile (no opening, no menus) until it's released.
                          const withheldFlag = (enquiry as any).withheld === true;
                        
                        // Get plan display info
                        const getPlanDisplay = () => {
                          if (enquiry.selectedPlanId) {
                            switch (enquiry.selectedPlanId) {
                              case 'free': return { name: 'Free Plan', price: '₹0' };
                              case 'basic': return { name: 'Basic Plan', price: '₹99' };
                              case 'standard': return { name: 'Standard Plan', price: '₹199' };
                              case 'premium': return { name: 'Premium Plan', price: '₹499' };
                              case 'pro': return { name: 'Pro Plan', price: '₹1,499' };
                              default: return { name: 'Paid Plan', price: '₹0' };
                            }
                          } else if (enquiry.isPremium) {
                            return { name: 'Premium Plan', price: '₹0' };
                          } else {
                            return { name: 'Free Plan', price: '₹0' };
                          }
                        };

                        const planInfo = getPlanDisplay();

                        return (
                          <motion.div
                            key={enquiry.id}
                            id={`dash-enquiry-${enquiry.id}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            className={`group relative rounded-[28px] sm:rounded-[40px] overflow-hidden transition-all duration-300 w-full min-h-[280px] sm:min-h-[318px] lg:min-h-[316px] xl:min-h-[352px] ${
                              expiredFlag
                                ? 'opacity-50 grayscale bg-gray-50 border-0 shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)] cursor-not-allowed'
                                : 'bg-white border-0 shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)] hover:shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.11),2px_0_0_0_rgba(17,24,39,0.11),0_4px_0_0_rgba(17,24,39,0.16),0_10px_16px_-8px_rgba(17,24,39,0.20)] cursor-pointer transform hover:-translate-y-1.5'
                            }`}
                            onClick={(expiredFlag || withheldFlag) ? (e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              return false;
                            } : (e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              navigate('/my-enquiries', {
                                state: { highlightId: enquiry.id },
                              });
                            }}
                          >
                            {/* Overlay to block taps when expired — it must not eat scroll gestures,
                                so it swallows the click only and leaves touch-action to the browser */}
                            {expiredFlag && (
                              <div 
                                className="absolute inset-0 z-[9999] cursor-not-allowed bg-transparent" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  return false;
                                }}
                                style={{ pointerEvents: 'auto', touchAction: 'pan-y' }}
                              />
                            )}
                            {/* Withheld by admin: explains why and blocks every tap until released */}
                            {withheldFlag && (
                              <div
                                className="absolute inset-0 z-[9999] flex items-end justify-center bg-white/70 backdrop-blur-[1px] px-3 pb-5 sm:pb-6 cursor-not-allowed"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  return false;
                                }}
                                style={{ pointerEvents: 'auto', touchAction: 'pan-y' }}
                              >
                                <div className="flex flex-col items-center gap-2.5 sm:gap-3">
                                  <span className="flex h-32 w-32 sm:h-40 sm:w-40 flex-shrink-0 items-center justify-center rounded-full bg-red-600 px-3 text-center text-[10px] sm:text-xs font-black uppercase tracking-wide leading-tight text-white">
                                    Withheld by admin due to security reasons
                                  </span>
                                  <span className="inline-block rounded-full bg-green-600 px-3 py-1.5 sm:px-4 sm:py-2 text-center text-[9px] sm:text-[10px] font-bold leading-tight text-white">
                                    We will make it live after a thorough verification
                                  </span>
                                </div>
                              </div>
                            )}
                            {/* Premium Header with Sophisticated Design */}
                            <div className={`relative bg-gradient-to-br from-black via-black to-gray-900 px-4 sm:px-5 lg:px-3.5 xl:px-4 pr-14 py-4 sm:py-5 min-h-[84px] sm:min-h-[96px] flex items-center ${
                              expiredFlag ? 'opacity-70' : ''
                            }`}>
                              {/* Photographic backdrop inside the black header */}
                              <div
                                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                                style={{ backgroundImage: `url('${getCategoryHeaderImage(enquiry.category)}')` }}
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/35" />
                              {/* 3-dot with the delete pop-up, at the header's right corner */}
                              <div className="absolute right-1 top-1/2 z-20 -translate-y-1/2" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  aria-label="Delete enquiry"
                                  aria-haspopup="menu"
                                  aria-expanded={openEnquiryMenu === enquiry.id}
                                  title="More options"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    if (expiredFlag || withheldFlag) return;
                                    setOpenEnquiryMenu(openEnquiryMenu === enquiry.id ? null : enquiry.id);
                                  }}
                                  disabled={expiredFlag || withheldFlag}
                                  className="flex items-center justify-center border-0 bg-transparent p-0 text-white/70 hover:text-white transition-colors touch-manipulation select-none disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                                {openEnquiryMenu === enquiry.id && (
                                  <div role="menu" className="absolute right-0 top-6 z-30 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_6px_16px_-6px_rgba(17,24,39,0.35)]">
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        e.preventDefault();
                                        setOpenEnquiryMenu(null);
                                        if (!expiredFlag && window.confirm(`Are you sure you want to delete the enquiry "${enquiry.title}"? This cannot be undone.`)) {
                                          handleDeleteEnquiry(enquiry.id);
                                        }
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[12px] font-bold !text-[#800020] hover:bg-gray-50 transition-colors"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                              {/* Category doodle, inked white straight onto the black header */}
                              <div className="pointer-events-none absolute left-0 top-1/2 z-0 -translate-y-1/2">
                                <CategoryDoodle
                                  category={enquiry.category}
                                  className="block h-10 w-auto sm:h-14 [&_*]:[stroke:#fff] [&_*]:[fill:transparent] [&_*]:[stroke-width:2] [&_*]:[opacity:1]"
                                />
                              </div>
                              {/* Elegant pattern overlay */}
                              <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,.1)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px]"></div>
                              
                              {/* Shine effect on hover */}
                              <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-gradient-to-r from-transparent via-white to-transparent transform -skew-x-12 transition-opacity duration-500"></div>
                              
                              <div className="relative flex w-full flex-1 items-center justify-between gap-3 pl-[96px] sm:gap-4 sm:pl-[116px] lg:gap-4 xl:gap-4">
                                {/* Title Section with Better Typography */}
                                <div className="flex-1 min-w-0 pr-2 sm:pr-3 lg:pr-3 xl:pr-3">
                                  <div className="flex items-center gap-2.5 sm:gap-3 lg:gap-3 xl:gap-3 mb-2.5 lg:mb-2 xl:mb-2">
                                    <h5 className={`text-sm sm:text-lg lg:text-xs xl:text-sm font-bold leading-snug tracking-tight truncate ${
                                      expiredFlag ? 'text-gray-400' : 'text-white drop-shadow-sm'
                                    } hidden`}>
                                  {enquiry.title}
                                </h5>
                                    {/* Show verified badge if: 
                                        1. User has profile-level verification (applies to all enquiries), OR
                                        2. This specific enquiry has ID images (enquiry-specific verification) */}
                                    {((userProfile?.isProfileVerified || 
                                       userProfile?.isVerified || 
                                       userProfile?.trustBadge || 
                                       userProfile?.isIdentityVerified) || 
                                      (enquiry as any).idFrontImage || (enquiry as any).idBackImage) && (
                                      <div className={`flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 lg:w-5 lg:h-5 xl:w-6 xl:h-6 rounded-full flex-shrink-0 !shadow-none ${
                                        expiredFlag ? 'bg-gray-500' : 'bg-blue-500'
                                }`}>
                                        <CheckCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-3 lg:w-3 xl:h-3.5 xl:w-3.5 text-white" />
                              </div>
                                    )}
                                  </div>
                                  
                                  {/* Status Badge - More Refined */}
                              {expiredFlag && (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 lg:px-3 xl:px-3 py-1 sm:py-1.5 lg:py-1 xl:py-1 bg-red-50 border border-red-200 rounded-md mt-0.5">
                                      <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse"></span>
                                      <span className="text-[10px] sm:text-xs lg:text-xs xl:text-xs text-red-200 font-semibold tracking-wide">Expired</span>
                                    </div>
                              )}
                            </div>
                            
                                {/* Deadline Badge */}
                                {enquiry.deadline && (() => {
                                  let deadlineDate: Date;
                                  try {
                                    if (typeof enquiry.deadline === 'object' && 'toDate' in enquiry.deadline) {
                                      deadlineDate = (enquiry.deadline as any).toDate();
                                    } else {
                                      deadlineDate = new Date(enquiry.deadline);
                                    }
                                    if (isNaN(deadlineDate.getTime())) return null;
                                    return (
                                      <Badge className="absolute right-7 sm:right-8 top-1/2 z-10 flex -translate-y-1/2 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full !shadow-none border border-red-900 bg-red-800 text-white flex-shrink-0 whitespace-nowrap">
                                        <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                        <span className="text-[9px] sm:text-[11px] font-bold whitespace-nowrap tracking-wide">
                                          {deadlineDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                        </span>
                                      </Badge>
                                    );
                                  } catch {
                                    return null;
                                  }
                                })()}
                              </div>
                            </div>
                            
                            {/* Premium Content Area with Better Structure */}
                            <div className="relative bg-white p-3.5 sm:p-4 overflow-visible min-h-[212px] sm:min-h-[236px] lg:min-h-[240px] xl:min-h-[260px]">
                              {/* Subtle background texture */}
                              <div className="absolute inset-0 opacity-[0.02] bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.1),transparent_70%)] pointer-events-none"></div>
                              
                              {/* Soft curved base, like a card foot */}
                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24 rounded-b-[28px] sm:rounded-b-[40px] bg-gradient-to-t from-gray-100 to-transparent" />

                              {/* Enquiry title — large, bold, left aligned */}
                              <div className="relative z-10 mt-4 sm:mt-5 mb-3 text-center">
                                <h5 className={`block w-fit max-w-full mx-auto text-center rounded-xl bg-white border-0 px-4 py-1.5 sm:py-2 font-chip font-black text-lg sm:text-xl leading-snug tracking-tight truncate ${
                                  expiredFlag ? 'text-gray-500' : 'text-gray-900'
                                }`}>
                                  {enquiry.title}
                                </h5>
                              </div>
                              
                              {/* Enquiry Details Section - Visible on all screens, wider on mobile */}

                              {/* Share + Delete Buttons - Desktop Only */}
                                  <div className="relative hidden">
                                    {/* Share — right of Delete, same green round share as the enquiry detail page */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        e.preventDefault();
                                        shareAnchorRef.current = e.currentTarget;
                                        setShareMenuEnquiryId(enquiry.id);
                                        setShareMenuOpen(true);
                                      }}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      aria-label="Share enquiry"
                                      title="Share"
                                      className="flex h-14 w-14 sm:h-16 sm:w-16 flex-shrink-0 items-center justify-center rounded-full bg-green-600 text-white ring-[6px] ring-green-100 transition-colors hover:bg-green-700 active:scale-95 touch-manipulation shadow-[0_8px_20px_-12px_rgba(22,163,74,0.9)]"
                                    >
                                      <Share2 className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.8} />
                                    </button>
                                  </div>
                                  


                              {/* Spacer to maintain card height */}
                              <div className="mb-2 sm:mb-3"></div>

                              {/* Plan Notice - Hidden since all listings are now paid */}
                              {(() => {
                                return null;
                              })()}

                              {/* Premium Action Buttons - Perfectly Aligned */}
                              <div 
                                className="flex flex-col items-stretch gap-2 relative z-10 pt-3 sm:pt-4"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                }}
                              >
                              <Button
                                variant="outline" 
                                size="sm" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  if (!expiredFlag) {
                                    navigate('/my-enquiries', {
                                      state: { highlightId: enquiry.id }
                                    });
                                  }
                                }}
                                  disabled={expiredFlag}
                                  className="w-[86%] sm:w-[80%] mx-auto flex-shrink-0 !border !border-gray-200 !ring-0 !ring-offset-0 !outline-none !rounded-full !bg-gradient-to-b !from-white !to-gray-50 hover:!from-white hover:!to-gray-100 !text-black px-5 sm:px-6 py-3.5 sm:py-4 h-auto tracking-tight !shadow-[0_8px_20px_-12px_rgba(17,24,39,0.45)] active:!translate-y-[1px] !transition-all !duration-150 disabled:!opacity-50 disabled:!cursor-not-allowed flex !items-center !justify-between !gap-3 !relative !overflow-visible disabled:grayscale touch-manipulation select-none"
                              >
                                  <Eye className="h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 relative z-10" strokeWidth={1.7} />
                                  <span className="h-8 w-px bg-gray-300 flex-shrink-0 relative z-10" />
                                  <span className="flex-1 text-left text-base sm:text-lg font-black tracking-tight whitespace-nowrap relative z-10">
                                    {responseCount} {responseCount === 1 ? 'Response' : 'Responses'}
                                  </span>
                                  {responseCount > 0 && (
                                    <span className={`flex items-center justify-center h-10 w-10 sm:h-11 sm:w-11 flex-shrink-0 rounded-full text-white text-base font-black relative z-10 shadow-md ${hasUnreadResponses(enquiry.id) && !expiredFlag ? 'bg-red-800' : 'bg-red-700/90'}`}>
                                      {responseCount}
                                    </span>
                                  )}
                              </Button>
                              
                                {/* Share + Delete Buttons - Mobile/Tablet Only */}
                                <div className="relative flex items-center justify-end w-full pt-5 pr-1 sm:pt-7 sm:pr-2">
                                  {/* Share — pushed to the right edge of the row (detail page's green round share) */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      shareAnchorRef.current = e.currentTarget;
                                      setShareMenuEnquiryId(enquiry.id);
                                      setShareMenuOpen(true);
                                    }}
                                    onPointerDown={(e) => e.stopPropagation()}
                                    aria-label="Share enquiry"
                                    title="Share"
                                    className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-green-600 text-white ring-[6px] ring-green-100 transition-colors hover:bg-green-700 active:scale-95 touch-manipulation shadow-[0_8px_20px_-12px_rgba(22,163,74,0.9)]"
                                  >
                                    <Share2 className="h-6 w-6" strokeWidth={1.8} />
                                  </button>
                                </div>
                            </div>
                            </div>
                          </motion.div>
                        );
                        })
                      })()}

                      {/* Share menu for the enquiry card's Share button (portal-based) */}
                      {shareEnquiry && (
                        <ShareMenu
                          open={shareMenuOpen}
                          // Keep the enquiry id while the menu closes: WhatsApp Status opens the
                          // status-card studio inside ShareMenu, and unmounting it would drop it.
                          onClose={() => setShareMenuOpen(false)}
                          anchorRef={shareAnchorRef}
                          title={buildEnquiryStatusTitle(shareEnquiry)}
                          text={buildEnquiryShareText(shareEnquiry, `${window.location.origin}/enquiry/${shareEnquiry.id}`)}
                          url={`${window.location.origin}/enquiry/${shareEnquiry.id}`}
                          imageUrl={(shareEnquiry as any).referenceImages?.[0]}
                          wanted={buildWantedCard(shareEnquiry)}
                          regional={buildRegionalEnquiryPoster(shareEnquiry)}
                        />
                      )}

                      {/* View All Button - Professional Design */}
                {enquiries.length > 3 && (
                        <div className="flex justify-center pt-5 sm:pt-7 lg:pt-8 mt-5 sm:mt-6 lg:mt-8 border-t-2 border-gray-200/60">
                          <Button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              navigate('/my-enquiries'); 
                            }} 
                            aria-label="View All Enquiries"
                            title="View All Enquiries"
                            className="!p-0 !w-16 !h-16 sm:!w-20 sm:!h-20 !rounded-full !bg-gradient-to-r !from-pal-blue !to-blue-600 hover:!from-blue-500 hover:!to-blue-700 !text-white !border-0 relative transition-all !duration-200 hover:scale-[1.04] active:scale-[0.95] flex items-center justify-center flex-shrink-0 touch-manipulation select-none"
                          >
                            <ChevronRight className="!h-7 !w-7 sm:!h-9 sm:!w-9 relative z-10" />
                    </Button>
                  </div>
                )}
                    </div>
                  )}
                </div>
                )}

                {/* Interests view - cards render here inside the card, like the enquiry cards */}
                {enquiryView === 'interests' && (
                  <div className="mb-6 sm:mb-12 lg:mb-8">
                    {visibleInterestListings.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 px-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border-2 border-dashed border-gray-300/60">
                        <ShoppingBag className="h-10 w-10 text-gray-300 mb-2" />
                        <p className="text-xs text-gray-500 font-medium">No interests yet — message a seller about a listing</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {visibleInterestListings.map((listing) => (
                          <motion.div
                            key={listing.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            className="group relative rounded-[28px] sm:rounded-[40px] overflow-hidden bg-white border-0 shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)] hover:shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.11),2px_0_0_0_rgba(17,24,39,0.11),0_4px_0_0_rgba(17,24,39,0.16),0_10px_16px_-8px_rgba(17,24,39,0.20)] cursor-pointer transform hover:-translate-y-1.5 hover:scale-[1.01] w-full min-h-[280px] sm:min-h-[318px] lg:min-h-[316px] xl:min-h-[352px]"
                            onClick={(e) => { e.stopPropagation(); e.preventDefault(); navigate(`/sell/listing/${listing.id}`); }}
                          >
                            {/* Premium Black Header */}
                            <div className="relative flex items-center bg-gradient-to-br from-black via-black to-gray-900 px-4 pr-14 py-4 sm:py-5 min-h-[84px] sm:min-h-[96px]">
                              {/* Category photo backdrop, faded into the black header */}
                              <div
                                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                                style={{ backgroundImage: `url('${getCategoryHeaderImage(listing.category)}')` }}
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/35" />
                              {/* 3-dot with the remove pop-up, at the header's right corner */}
                              <div className="absolute right-1 top-1/2 z-20 -translate-y-1/2" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  aria-label="Remove from interests"
                                  aria-haspopup="menu"
                                  aria-expanded={openInterestMenu === listing.id}
                                  title="More options"
                                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpenInterestMenu(openInterestMenu === listing.id ? null : listing.id); }}
                                  className="flex items-center justify-center border-0 bg-transparent p-0 text-white/70 hover:text-white transition-colors touch-manipulation select-none"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                                {openInterestMenu === listing.id && (
                                  <div role="menu" className="absolute right-0 top-6 z-30 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_6px_16px_-6px_rgba(17,24,39,0.35)]">
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpenInterestMenu(null); removeInterest(listing.id); }}
                                      className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[12px] font-bold !text-[#800020] hover:bg-gray-50 transition-colors"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Category doodle, inked white straight onto the black header */}
                              <div className="pointer-events-none absolute left-0 top-1/2 z-0 -translate-y-1/2">
                                <CategoryDoodle
                                  category={listing.category}
                                  className="block h-10 w-auto sm:h-14 [&_*]:[stroke:#fff] [&_*]:[fill:transparent] [&_*]:[stroke-width:2] [&_*]:[opacity:1]"
                                />
                              </div>
                              {/* Listed date, just left of the 3-dot menu */}
                              {listing.createdAt && (() => {
                                // kept clear of the 3-dot menu on the right
                                try {
                                  const raw: any = listing.createdAt;
                                  const d = raw?.toDate ? raw.toDate() : new Date(raw);
                                  if (isNaN(d.getTime())) return null;
                                  return (
                                    <Badge className="absolute right-12 sm:right-14 top-1/2 z-10 flex -translate-y-1/2 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full !shadow-none border border-red-900 bg-red-800 text-white flex-shrink-0 whitespace-nowrap">
                                      <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                      <span className="text-[9px] sm:text-[11px] font-bold whitespace-nowrap tracking-wide">
                                        {d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                      </span>
                                    </Badge>
                                  );
                                } catch {
                                  return null;
                                }
                              })()}
                              <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,.1)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px]"></div>
                              <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-gradient-to-r from-transparent via-white to-transparent transform -skew-x-12 transition-opacity duration-500"></div>
                            </div>

                            {/* White Content Area */}
                            <div className="relative flex flex-col px-5 pt-4 pb-2.5 sm:px-6 sm:pt-5 sm:pb-3 overflow-visible min-h-[212px] sm:min-h-[236px] lg:min-h-[240px] xl:min-h-[260px]">
                              <div className="relative z-10 text-center mt-2 sm:mt-2.5 mb-1.5">
                                <h5 className="block w-fit max-w-full mx-auto text-center rounded-xl bg-white text-black border-0 px-4 py-1.5 sm:py-2 font-chip font-black text-lg sm:text-xl font-['Plus_Jakarta_Sans'] font-bold leading-snug tracking-tight truncate text-gray-900 leading-tight mb-2">
                                  {listing.title}
                                </h5>
                                <p className="mt-1.5 inline-flex items-center justify-center rounded-xl bg-white text-black border-0 px-3 py-1 sm:py-1.5 font-chip font-black text-[13px] sm:text-base leading-snug tracking-tight shadow-[0_-1.5px_0_0_rgba(17,24,39,0.12),-1.5px_0_0_0_rgba(17,24,39,0.12),1.5px_0_0_0_rgba(17,24,39,0.12),0_1.5px_0_0_rgba(17,24,39,0.12),0_8px_12px_-6px_rgba(17,24,39,0.18)]">
                                  {(listing as any).priceType === 'discussion' ? "Open to discussion" : listing.price ? `₹${listing.price.toLocaleString("en-IN")}` : "Price on request"}
                                </p>
                                {listing.location && (
                                  <p className="inline-flex items-center justify-center rounded-md bg-gray-100 border border-gray-200 px-1.5 py-px text-[7px] sm:text-[8px] font-chip font-semibold text-gray-500 uppercase tracking-wide gap-0.5 mt-1 shadow-[0_-1px_0_0_rgba(17,24,39,0.08),-1px_0_0_0_rgba(17,24,39,0.08),1px_0_0_0_rgba(17,24,39,0.08),0_1px_0_0_rgba(17,24,39,0.08)]">
                                    <MapPin className="h-1.5 w-1.5 flex-shrink-0 text-gray-400" />
                                    {listing.location}
                                  </p>
                                )}
                              </div>

                              {/* Spacer to maintain card height */}
                              <div className="flex-1 min-h-[12px]"></div>

                              {/* Chat centred with the call button when the seller listed a number */}
                              <div className="relative flex items-center justify-center gap-4 pt-3" onClick={(e) => e.stopPropagation()}>
                                <CallSellerTelButton listing={listing} />
                                <Link
                                  to={`/sell/listing/${listing.id}/chat/${user?.uid}`}
                                  aria-label="Chat with Seller"
                                  title="Chat with Seller"
                                  className="group/chat flex h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0 items-center justify-center !rounded-full !border-0 !bg-emerald-600 hover:!bg-emerald-700 !text-white ring-[8px] ring-emerald-100 !shadow-[0_10px_24px_-14px_rgba(22,163,74,0.9)] active:!shadow-[0_10px_24px_-14px_rgba(22,163,74,0.9)] !transition-colors !duration-150 touch-manipulation select-none"
                                >
                                  <MessageSquare className="h-9 w-9 sm:h-10 sm:w-10 group-hover/chat:scale-110 transition-transform" />
                                </Link>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Saved view - saved enquiries + saved LISTINGS (products saved from listing pages) */}
                {enquiryView === 'saved' && (
                  <div className="mb-6 sm:mb-12 lg:mb-8">
                    {savedListings.length > 0 && (
                      <div className="mb-5">
                        <div className="mb-3 flex items-end justify-between gap-3 border-b border-gray-200 pb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-black text-white">
                              <Bookmark className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-[15px] sm:text-base font-black tracking-tight leading-tight text-black">Saved listings</h3>
                                                          </div>
                          </div>
                          <span className="flex-shrink-0 whitespace-nowrap text-[10px] font-bold text-gray-600">{savedListings.length} saved</span>
                        </div>
                        <div className="space-y-3 max-h-[250px] overflow-y-auto snap-y snap-proximity rounded-2xl p-1.5 -mx-2 sm:-mx-3 lg:-mx-4 xl:-mx-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full">
                          {savedListings.map((listing) => (
                            <div key={listing.id} onClick={() => navigate(`/sell/listing/${listing.id}`)} className="bg-white border-[0.5px] border-black rounded-xl p-3 shadow-sm hover:shadow-md transition-all snap-start cursor-pointer">
                              <div className="flex items-center gap-2 min-w-0">
                                <h4 className="text-sm font-bold text-black truncate min-w-0">{listing.title}</h4>
                                <span className="flex-shrink-0 inline-flex items-center text-[9px] font-black text-white bg-red-600 border-[0.5px] border-black rounded-md px-1.5 py-0.5 uppercase tracking-wide">For Sale</span>
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="text-[10px] font-black text-black bg-white border-0 rounded-lg px-1.5 py-0.5 font-chip shadow-[0_-0.5px_0_0_rgba(17,24,39,0.10),-0.5px_0_0_0_rgba(17,24,39,0.10),0.5px_0_0_0_rgba(17,24,39,0.10),0_0.5px_0_0_rgba(17,24,39,0.10)]">{(listing as any).priceType === 'discussion' ? 'Open to discussion' : listing.price ? `₹${listing.price.toLocaleString('en-IN')}` : 'Price on request'}</span>
                                {listing.location && <span className="text-[10px] font-black text-black bg-white border-0 rounded-lg px-1.5 py-0.5 font-chip shadow-[0_-0.5px_0_0_rgba(17,24,39,0.10),-0.5px_0_0_0_rgba(17,24,39,0.10),0.5px_0_0_0_rgba(17,24,39,0.10),0_0.5px_0_0_rgba(17,24,39,0.10)]">• {listing.location}</span>}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); navigate(`/sell/listing/${listing.id}`); }}
                                className="w-full mt-2 !border-0 !bg-blue-600 hover:!bg-blue-700 !text-white text-[10px] font-black !rounded-2xl h-8 !shadow-none active:!shadow-none !transition-colors !duration-150 touch-manipulation select-none"
                              >
                                Buy
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {savedEnquiries.length === 0 && savedListings.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 px-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border-2 border-dashed border-gray-300/60">
                        <Bookmark className="h-10 w-10 text-gray-300 mb-2" />
                        <p className="text-xs text-gray-500 font-medium">Nothing saved yet — tap Save on any enquiry or listing</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {savedEnquiries.length > 0 && (
                          <div className="mb-3 flex items-end justify-between gap-3 border-b border-gray-200 pb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-black text-white">
                                <Bookmark className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <h3 className="text-[15px] sm:text-base font-black tracking-tight leading-tight text-black">Saved enquiries</h3>
                                                              </div>
                            </div>
                            <span className="flex-shrink-0 whitespace-nowrap text-[10px] font-bold text-gray-600">{savedEnquiries.length} saved</span>
                          </div>
                        )}
                        <div className="space-y-3 max-h-[250px] overflow-y-auto snap-y snap-proximity rounded-2xl p-1.5 -mx-2 sm:-mx-3 lg:-mx-4 xl:-mx-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full">
                        {savedEnquiries.slice(0, 5).map((enquiry) => (
                          <div key={enquiry.id} onClick={() => navigate(`/enquiry/${enquiry.id}`)} className="bg-white border-[0.5px] border-black rounded-xl p-3 shadow-sm hover:shadow-md transition-all snap-start cursor-pointer">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="flex-shrink-0 inline-flex items-center text-[9px] font-black text-white bg-red-600 border-[0.5px] border-black rounded-md px-1.5 py-0.5 uppercase tracking-wide">Need</span>
                              <h4 className="text-sm font-bold text-black truncate min-w-0">{enquiry.title}</h4>
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <Badge variant="secondary" className="text-[9px] px-2 py-0.5 bg-white text-black border-0 rounded-lg font-chip font-black shadow-[0_-0.5px_0_0_rgba(17,24,39,0.10),-0.5px_0_0_0_rgba(17,24,39,0.10),0.5px_0_0_0_rgba(17,24,39,0.10),0_0.5px_0_0_rgba(17,24,39,0.10)]">{enquiry.category}</Badge>
                              <span className="text-[10px] font-black text-black bg-white border-0 rounded-lg px-1.5 py-0.5 font-chip shadow-[0_-0.5px_0_0_rgba(17,24,39,0.10),-0.5px_0_0_0_rgba(17,24,39,0.10),0.5px_0_0_0_rgba(17,24,39,0.10),0_0.5px_0_0_rgba(17,24,39,0.10)]">₹{enquiry.budget?.toLocaleString('en-IN')}</span>
                              {enquiry.location && <span className="text-[10px] font-black text-black bg-white border-0 rounded-lg px-1.5 py-0.5 font-chip shadow-[0_-0.5px_0_0_rgba(17,24,39,0.10),-0.5px_0_0_0_rgba(17,24,39,0.10),0.5px_0_0_0_rgba(17,24,39,0.10),0_0.5px_0_0_rgba(17,24,39,0.10)]">• {enquiry.location}</span>}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => { e.stopPropagation(); navigate(`/enquiry/${enquiry.id}`); }}
                              className="w-full mt-2 !border-0 !bg-green-500 hover:!bg-green-600 !text-white text-[10px] font-black !rounded-2xl h-8 !shadow-none active:!shadow-none !transition-colors !duration-150 touch-manipulation select-none"
                            >
                              Connect
                            </Button>
                          </div>
                        ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
            )}

            {/* Responses Card - Seller View Only */}
            {viewMode === 'seller' && (
            <Card 
              className="group cursor-pointer border-0 shadow-none hover:shadow-none transition-all duration-500 overflow-hidden bg-white hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100 rounded-2xl sm:rounded-3xl relative lg:w-full lg:max-w-full"
              onClick={(e) => {
                e.stopPropagation();
                if (sellerView === 'responses') navigate('/my-responses');
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              
              {/* Professional Header - Matching Dashboard Style */}
              <div className="relative bg-black rounded-t-2xl sm:rounded-t-3xl lg:rounded-t-2xl xl:rounded-t-3xl p-2 sm:p-6 lg:p-5 xl:p-6 overflow-visible flex items-end justify-center min-h-[80px] sm:min-h-[140px] lg:min-h-[130px] xl:min-h-[150px] pb-6 sm:pb-16 lg:pb-14 xl:pb-16">
                <div className="w-full flex flex-col items-center justify-center gap-2 sm:gap-4 lg:gap-3 xl:gap-4">
                  {/* Header Section with Title - Centered */}
                  <div className="text-center w-full flex items-center justify-center mt-4 sm:mt-10 lg:mt-8 xl:mt-10">
                    <h2 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-semibold text-white tracking-tighter text-center drop-shadow-2xl inline-flex items-center gap-2 dashboard-header-no-emoji">
                      {sellerView === 'listings' ? (
                        <LayoutDashboard className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                      ) : (
                        <Reply className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                      )}
                      {sellerView === 'listings' ? 'My Listings' : 'Your Responses'}
                    </h2>
                  </div>
                  
                  {/* Content Card - Black Background */}
                  <div className="bg-black border border-black rounded-lg p-2 sm:p-4 lg:p-3 xl:p-4 w-full">
                    <div className="text-center">
                      <p className="text-[8px] sm:text-[10px] lg:text-[9px] xl:text-[10px] text-white leading-snug">
                        {sellerView === 'listings' ? 'Manage your sell listings and track responses.' : 'Track your reply to the enquiries'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <CardContent className="p-0 relative z-10">
                {/* Responses | Listings toggle - styled like Enquiries/Interests/Saved toggle */}
                <div id="dashboard-sub-toggle" className="flex justify-center bg-black px-4 sm:px-6 lg:px-5 xl:px-6 pt-4 sm:pt-6 lg:pt-5 xl:pt-6 pb-5 sm:pb-6">
                  <div className="inline-flex items-center w-full bg-white rounded-full p-1 sm:p-1.5 gap-1 !border-[1.5px] !border-black !shadow-none">
                    {([
                      { key: 'responses' as const, label: 'Responses', unread: responsesUnread },
                      { key: 'listings' as const, label: 'Listings', unread: sellUnreadCount },
                    ]).map(({ key, label, unread }) => (
                      <motion.button
                        key={key}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSellerView(key);
                          if (key === 'responses') setResponsesUnread(0);
                          if (key === 'listings') setSellUnreadCount(0);
                        }}
                        whileTap={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        className={cn(
                          'relative flex items-center justify-center gap-2 flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold !transition-all !duration-200 whitespace-nowrap touch-manipulation select-none',
                          sellerView === key
                            ? '!bg-blue-600 !text-white'
                            : 'text-black hover:bg-gray-100'
                        )}
                      >
                        <span className="relative z-10">{label}</span>
                        {unread > 0 && (
                          <motion.span
                            className="absolute -top-1.5 -right-1 bg-red-500 text-white text-[8px] font-black rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 border border-white shadow-sm z-10 pointer-events-none"
                            initial={{ scale: 0 }}
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            {unread > 9 ? '9+' : unread}
                          </motion.span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Responses-only content — Listings sub-view renders SellerDashboard below */}
                {sellerView === 'listings' ? (
                  <SellerDashboard
                    minimal
                    focusListingId={callTileTarget?.view === 'listings' ? callTileTarget.listingId : scrollToListingId || undefined}
                  />
                ) : (
                <>
                <div className="px-4 sm:px-6 lg:px-5 xl:px-6 pt-6 sm:pt-7 pb-4 sm:pb-6">

                {/* Professional Submissions Section */}
                <div className="mb-4 sm:mb-6 lg:mb-5 xl:mb-6">
                  {/* Section Header */}
                  <div className="flex items-center gap-2.5 sm:gap-3 lg:gap-2.5 xl:gap-3 mb-3 sm:mb-4 lg:mb-3 xl:mb-4">
                  </div>
                  
                  {!responsesReady ? (
                    <div className="flex flex-col items-center justify-center py-8 sm:py-12 lg:py-8 xl:py-10 px-4 bg-gradient-to-br from-gray-50 to-white rounded-xl sm:rounded-2xl lg:rounded-xl xl:rounded-2xl border border-dashed border-black">
                      <div className="flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 bg-blue-100 rounded-full mb-3 sm:mb-4 lg:mb-3 xl:mb-4 shadow-md">
                        <RefreshCw className="h-6 w-6 sm:h-8 sm:w-8 lg:h-7 lg:w-7 xl:h-8 xl:w-8 text-black animate-spin" />
                      </div>
                      <p className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-600 font-medium">Loading your submissions...</p>
                    </div>
                  ) : responsesSummary.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 sm:py-12 lg:py-8 xl:py-10 px-4 bg-gradient-to-br from-gray-50 to-white rounded-xl sm:rounded-2xl lg:rounded-xl xl:rounded-2xl border border-dashed border-black">
                      <div className="flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 bg-gray-100 rounded-full mb-3 sm:mb-4 lg:mb-3 xl:mb-4 shadow-md">
                        <MessageSquare className="h-6 w-6 sm:h-8 sm:w-8 lg:h-7 lg:w-7 xl:h-8 xl:w-8 text-gray-400" />
                      </div>
                      <p className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-600 font-medium">No submissions yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3 sm:space-y-4 lg:space-y-3 xl:space-y-3.5">
                      {responsesSummary.slice(0, 3).map((submission) => {
                        const isEnquiryDeleted = deletedEnquiries.has(submission.enquiryId);
                        // Check if enquiry is expired or deal closed - must fetch if not in state
                        const enquiry = enquiries.find(e => e.id === submission.enquiryId);
                        // Jobs enquiries get their own hand-drawn doodle in the tile header.
                        // The responded enquiry (not the user's own list) carries its category.
                        const respondedEnquiry = respondedEnquiriesById[submission.enquiryId] || enquiry;
                        const respondedCategory = String(respondedEnquiry?.category || '').toLowerCase();
                        const isDealClosed = (() => {
                          if (!enquiry) return false;
                          return enquiry.status === 'deal_closed' || enquiry.dealClosed === true;
                        })();
                        const isEnquiryExpired = (() => {
                          if (!enquiry || !enquiry.deadline || isDealClosed) return false;
                          try {
                            const now = new Date();
                            let deadlineDate: Date;
                            if (enquiry.deadline && typeof enquiry.deadline === 'object' && 'toDate' in enquiry.deadline) {
                              deadlineDate = (enquiry.deadline as any).toDate();
                            } else if (typeof enquiry.deadline === 'string' || typeof enquiry.deadline === 'number') {
                              deadlineDate = new Date(enquiry.deadline);
                            } else if (enquiry.deadline instanceof Date) {
                              deadlineDate = enquiry.deadline;
                            } else {
                              return false;
                            }
                            if (!deadlineDate || isNaN(deadlineDate.getTime())) return false;
                            return deadlineDate.getTime() < now.getTime();
                          } catch (error) {
                            console.error('Error checking expiry for enquiry:', submission.enquiryId, error);
                            return false;
                          }
                        })();
                        return (
                        <motion.div
                          key={submission.id}
                          id={`dash-response-${submission.enquiryId}`}
                          style={{ willChange: 'transform, opacity' }}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`group relative rounded-[28px] sm:rounded-[40px] overflow-hidden transition-all duration-300 min-h-[230px] sm:min-h-[248px] lg:min-h-[252px] xl:min-h-[272px] ${
                            isEnquiryDeleted || isEnquiryExpired || isDealClosed
                              ? 'opacity-50 grayscale pointer-events-none bg-gray-50 border-0 shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)]'
                              : 'bg-white border-0 hover:border-0 shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)] hover:-translate-y-[2px] hover:shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.11),2px_0_0_0_rgba(17,24,39,0.11),0_4px_0_0_rgba(17,24,39,0.16),0_10px_16px_-8px_rgba(17,24,39,0.20)] cursor-pointer'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (!isEnquiryDeleted && !isEnquiryExpired && !isDealClosed) {
                              navigate('/my-responses', {
                                state: { highlightSubmissionId: submission.id }
                              });
                            }
                          }}
                        >
                          {/* Premium Header with Sophisticated Design */}
                          <div className={`relative flex items-center bg-gradient-to-br from-black via-black to-gray-900 px-4 pr-14 py-4 sm:py-5 min-h-[84px] sm:min-h-[96px] ${
                            isEnquiryDeleted || isEnquiryExpired || isDealClosed ? 'opacity-70' : ''
                          }`}>
                            {/* Category photo backdrop, faded into the black header */}
                            <div
                              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                              style={{ backgroundImage: `url('${getCategoryHeaderImage(respondedCategory || enquiry?.category)}')` }}
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/35" />
                            {/* 3-dot with the delete pop-up, at the header's right edge */}
                            <div className="absolute right-1 top-1/2 z-20 -translate-y-1/2" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                aria-label="Delete response"
                                aria-haspopup="menu"
                                aria-expanded={openSellResponseMenu === submission.id}
                                title="More options"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  if (isEnquiryDeleted || isEnquiryExpired) return;
                                  setOpenSellResponseMenu(openSellResponseMenu === submission.id ? null : submission.id);
                                }}
                                disabled={isEnquiryDeleted || isEnquiryExpired}
                                className="flex items-center justify-center border-0 bg-transparent p-0 text-white/70 hover:text-white transition-colors touch-manipulation select-none disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                              {openSellResponseMenu === submission.id && (
                                <div role="menu" className="absolute right-0 top-6 z-30 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_6px_16px_-6px_rgba(17,24,39,0.35)]">
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      setOpenSellResponseMenu(null);
                                      if (!isEnquiryDeleted && !isEnquiryExpired) {
                                        deleteResponse(submission.id);
                                      }
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[12px] font-bold !text-[#800020] hover:bg-gray-50 transition-colors"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Category doodle, inked white straight onto the black header */}
                            <div className="pointer-events-none absolute left-0 top-1/2 z-0 -translate-y-1/2">
                              <CategoryDoodle
                                category={respondedCategory}
                                className="block h-10 w-auto sm:h-14 [&_*]:[stroke:#fff] [&_*]:[fill:transparent] [&_*]:[stroke-width:2] [&_*]:[opacity:1]"
                              />
                            </div>
                            {/* Elegant pattern overlay */}
                            <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,.1)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px]"></div>
                            
                            {/* Shine effect on hover */}
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-gradient-to-r from-transparent via-white to-transparent transform -skew-x-12 transition-opacity duration-500"></div>
                            
                            <div className="relative flex min-w-0 flex-1 flex-col gap-2 pl-14 sm:gap-2.5 sm:pl-16 lg:gap-2 xl:gap-2.5">
                              <div className="flex w-full items-center justify-end gap-2 sm:gap-3 lg:gap-2.5 xl:gap-3">
                                <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2 flex-shrink-0">
                                  {((submission as any).isProfileVerified || (submission as any).userVerified || submission.isIdentityVerified) && (
                                    <div className="flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 lg:w-4.5 lg:h-4.5 xl:w-5 xl:h-5 rounded-full flex-shrink-0 shadow-lg ring-2 ring-white/20 bg-blue-500">
                                      <CheckCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-2.5 lg:w-2.5 xl:h-3 xl:w-3 text-white" />
                                    </div>
                                  )}
                                {/* Enquiry Deleted Badge */}
                                {isEnquiryDeleted && (
                                  <Badge className="text-[9px] sm:text-xs lg:text-[8px] xl:text-[9px] px-2 sm:px-2.5 lg:px-2 xl:px-2.5 py-0.5 sm:py-1 lg:py-0.5 xl:py-0.5 bg-red-500/25 text-red-200 border border-red-400/40 whitespace-nowrap backdrop-blur-sm !shadow-none">
                                    Enquiry Deleted
                                  </Badge>
                                )}
                                {/* Deal Closed Badge */}
                                {!isEnquiryDeleted && isDealClosed && (
                                  <Badge className="text-[9px] sm:text-xs lg:text-[8px] xl:text-[9px] px-2 sm:px-2.5 lg:px-2 xl:px-2.5 py-0.5 sm:py-1 lg:py-0.5 xl:py-0.5 bg-purple-500/25 text-purple-200 border border-purple-400/40 whitespace-nowrap backdrop-blur-sm !shadow-none">
                                    Deal Closed
                                  </Badge>
                                )}
                                {/* Enquiry Expired Badge */}
                                {!isEnquiryDeleted && !isDealClosed && isEnquiryExpired && (
                                  <Badge className="text-[9px] sm:text-xs lg:text-[8px] xl:text-[9px] px-2 sm:px-2.5 lg:px-2 xl:px-2.5 py-0.5 sm:py-1 lg:py-0.5 xl:py-0.5 bg-orange-500/25 text-orange-200 border border-orange-400/40 whitespace-nowrap backdrop-blur-sm !shadow-none">
                                    Enquiry Expired
                                  </Badge>
                                )}
                              {/* Status indicator — approved shows a green live dot instead of a text badge */}
                                {submission.status === 'approved' ? (
                                  !isEnquiryDeleted && !isDealClosed && !isEnquiryExpired && (
                                    <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-emerald-500 border border-black !shadow-none flex-shrink-0" title="Live" />
                                  )
                                ) : (
                                  <Badge className={`text-[10px] sm:text-xs lg:text-[9px] xl:text-[10px] px-2 sm:px-2.5 lg:px-2 xl:px-2.5 py-0.5 sm:py-1 lg:py-0.5 xl:py-0.5 whitespace-nowrap backdrop-blur-sm !shadow-none ${
                                    submission.status === 'pending'
                                      ? 'bg-amber-500/30 text-amber-50 border-amber-400/40'
                                      : 'bg-red-500/30 text-red-50 border-red-400/40'
                                  }`}>
                                    {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                                  </Badge>
                                )}
                                {/* Submitted date & time — small, at the header's right edge */}
                                <span className="inline-flex min-w-0 flex-shrink-0 items-center gap-1.5 rounded-full border border-red-900 bg-red-800 px-2.5 py-1">
                                  <Clock className="h-3 w-3 flex-shrink-0 text-white" />
                                  <span className="text-[9px] sm:text-[10px] font-bold text-white truncate">
                                    {submission.createdAt?.toDate ? submission.createdAt.toDate().toLocaleString() : 'N/A'}
                                  </span>
                                </span>
                              </div>
                              </div>

                            </div>
                          </div>
                          
                          {/* Premium Content Area */}
                          <div className="relative p-3 sm:p-4 min-h-[196px] sm:min-h-[212px] lg:min-h-[218px] xl:min-h-[234px]">
                            {/* Subtle background texture */}
                            <div className="absolute inset-0 opacity-[0.02] bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.1),transparent_70%)] pointer-events-none"></div>
                            
                            <div className="relative z-10 space-y-1.5 sm:space-y-1.5">
                              {/* Submission Status */}
                              <div className="flex items-center gap-2 sm:gap-2.5 lg:gap-2 xl:gap-2.5">
                                {isEnquiryDeleted ? (
                                  <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2 px-2.5 sm:px-3 lg:px-2.5 xl:px-3 py-1 sm:py-1.5 lg:py-1 xl:py-1.5 bg-red-50 border border-red-200 rounded-lg lg:rounded-md xl:rounded-lg">
                                    <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-3.5 lg:w-3.5 xl:h-4 xl:w-4 text-red-600 flex-shrink-0" />
                                    <span className="text-xs sm:text-sm lg:text-xs xl:text-sm font-black text-red-900">
                                      Enquiry has been deleted
                                    </span>
                                  </div>
                                ) : isEnquiryExpired ? (
                                  <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2 px-2.5 sm:px-3 lg:px-2.5 xl:px-3 py-1 sm:py-1.5 lg:py-1 xl:py-1.5 bg-orange-50 border border-orange-200 rounded-lg lg:rounded-md xl:rounded-lg">
                                    <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-3.5 lg:w-3.5 xl:h-4 xl:w-4 text-orange-600 flex-shrink-0" />
                                    <span className="text-xs sm:text-sm lg:text-xs xl:text-sm font-black text-orange-900">
                                      Enquiry expired - no longer active
                                    </span>
                                  </div>
                                ) : (
                                  <div className="relative flex w-full items-start justify-center gap-1.5 sm:gap-2 pt-5 sm:pt-6 text-center">
                                    <h5 className={`relative z-10 block w-fit max-w-full mx-auto text-center rounded-xl bg-white border-0 px-4 py-1.5 sm:py-2 font-chip font-black text-lg sm:text-xl leading-snug tracking-tight truncate ${
                                      submission.status === 'approved' ? 'text-gray-900' : 'text-amber-900'
                                    }`}>
                                {submission.title}
                              </h5>
                                  </div>
                              )}
                            </div>

                            {/* Details preview removed — placeholder keeps the tile size unchanged */}
                              <div className="hidden items-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2 px-2.5 sm:px-3 lg:px-2.5 xl:px-3 py-1.5 sm:py-2 lg:py-1.5 xl:py-2 bg-gray-50/80 border border-gray-200/60 rounded-lg lg:rounded-md xl:rounded-lg" aria-hidden="true">
                                <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-3.5 lg:w-3.5 xl:h-4 xl:w-4 text-black flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs text-black font-bold truncate">
                                    placeholder
                                  </span>
                              </div>
                            </div>

                            {/* Action Buttons */}
                              <div className="grid grid-cols-1 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 lg:gap-2 xl:gap-2.5 relative z-10 pt-8 sm:pt-10 flex-wrap lg:flex-nowrap">
                                {/* Call + Chat — side by side, Call first */}
                                <div className="flex flex-col gap-2 w-full sm:w-auto">
                                <div className="flex items-center justify-center gap-3 sm:gap-4 w-full">
                                {submission.status === 'approved' && !isEnquiryDeleted && !isEnquiryExpired && (() => {
                                  const respondedEnquiry = respondedEnquiriesById[submission.enquiryId];
                                  const enquiryMobile = respondedMobiles[submission.enquiryId]
                                    || (respondedEnquiry?.mobileNumber && String(respondedEnquiry.mobileNumber).trim() ? String(respondedEnquiry.mobileNumber).trim() : null);
                                  if (!enquiryMobile) return null;
                                  return (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setScamAlertPending({ action: 'call', enquiryId: submission.enquiryId, sellerId: String(submission.sellerId) });
                                      }}
                                      aria-label="Call"
                                      title="Call"
                                      className="flex-shrink-0 !border-0 !bg-blue-600 hover:!bg-blue-700 !text-white !p-0 !h-20 !w-20 !min-h-20 !min-w-20 sm:!h-24 sm:!w-24 sm:!min-h-24 sm:!min-w-24 !rounded-full ring-[8px] ring-blue-100 !shadow-[0_10px_24px_-14px_rgba(37,99,235,0.9)] active:!shadow-[0_10px_24px_-14px_rgba(37,99,235,0.9)] active:scale-95 !transition-transform !duration-150 group/call flex items-center justify-center touch-manipulation select-none"
                                    >
                                      <Phone className="!h-9 !w-9 sm:!h-10 sm:!w-10 relative z-10 group-hover/call:scale-110 transition-transform" />
                                    </Button>
                                  );
                                })()}
                                {submission.status === 'approved' && !isEnquiryDeleted && !isEnquiryExpired && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setScamAlertPending({ action: 'chat', enquiryId: submission.enquiryId, sellerId: String(submission.sellerId) });
                                  }}
                                  aria-label="Chat"
                                  title="Chat"
                                  className="flex-shrink-0 !border-0 !bg-emerald-600 hover:!bg-emerald-700 !text-white !p-0 !h-20 !w-20 !min-h-20 !min-w-20 sm:!h-24 sm:!w-24 sm:!min-h-24 sm:!min-w-24 !rounded-full ring-[8px] ring-emerald-100 !shadow-[0_10px_24px_-14px_rgba(22,163,74,0.9)] active:!shadow-[0_10px_24px_-14px_rgba(22,163,74,0.9)] active:scale-95 !transition-transform !duration-150 group/chat flex items-center justify-center touch-manipulation select-none"
                                >
                                  <MessageSquare className="!h-9 !w-9 sm:!h-10 sm:!w-10 relative z-10 group-hover/chat:scale-110 transition-transform" />
                                </Button>
                              )}
                                </div>
                                </div>
                              
                            </div>
                          </div>
                        </div>
                        </motion.div>
                      );
                      })}
                    </div>
                  )}
                </div>

                {responsesSummary.length > 3 && (
                  <div className="flex justify-center pt-3 sm:pt-4 lg:pt-3 xl:pt-4 mt-3 sm:mt-4 lg:mt-3 xl:mt-4">
                    <Button 
                      variant="outline" 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('/my-responses');
                      }} 
                      className="group/btn border border-black bg-white hover:bg-gray-50 hover:border-black text-gray-700 hover:text-gray-900 font-bold text-xs sm:text-sm lg:text-xs xl:text-sm px-6 sm:px-8 lg:px-6 xl:px-7 py-2.5 sm:py-3 lg:py-2.5 xl:py-3 h-auto sm:h-10 lg:h-9 xl:h-10 rounded-xl lg:rounded-lg xl:rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center"
                    >
                      <span className="mr-2 tracking-tight">Show More</span>
                      <ArrowRight className="h-4 w-4 sm:h-4 sm:w-4 lg:h-3.5 lg:w-3.5 xl:h-4 xl:w-4 group-hover/btn:translate-x-1 transition-transform flex-shrink-0" />
                    </Button>
                  </div>
                )}
                </div>
                </>
                )}
              </CardContent>
            </Card>
            )}

        </div>

        {/* AI Matches View */}
        {viewMode === 'matches' && (
          <div className="max-w-6xl mx-auto px-1 sm:px-6 pt-2 sm:pt-4 pb-8 sm:pb-12">
            <Card className="group border-0 shadow-none hover:shadow-none transition-all duration-500 overflow-hidden bg-white rounded-2xl sm:rounded-3xl relative lg:w-full lg:max-w-full">
              <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

              {/* Header - matching other dashboard views */}
              <div className="relative bg-black rounded-t-2xl sm:rounded-t-3xl p-2 sm:p-6 lg:p-5 xl:p-6 overflow-visible flex items-end justify-center min-h-[80px] sm:min-h-[140px] lg:min-h-[130px] pb-6 sm:pb-16 lg:pb-14">
                <div className="w-full flex flex-col items-center justify-center gap-2 sm:gap-4 lg:gap-3">
                  <div className="text-center w-full flex items-center justify-center mt-4 sm:mt-10 lg:mt-8">
                    <h2 className="text-lg sm:text-2xl lg:text-3xl font-semibold text-white tracking-tighter text-center drop-shadow-2xl inline-flex items-center gap-2 dashboard-header-no-emoji">
                      <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0" />
                      AI Matches
                    </h2>
                  </div>
                  <div className="bg-black border border-black rounded-lg p-2 sm:p-4 lg:p-3 w-full">
                    <div className="text-center">
                      <p className="text-[8px] sm:text-[10px] lg:text-[9px] text-white leading-snug">
                        Listings matching your needs · Buyers matching your listings.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content */}
              <CardContent className="p-3 sm:p-6 lg:p-5 xl:p-6">
                {matchesLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-bold text-gray-500">Finding your matches…</p>
                  </div>
                ) : matchesError ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <Sparkles className="h-8 w-8 text-gray-300" />
                    <p className="text-xs font-bold text-gray-500">Couldn't load matches. Check your connection.</p>
                    <button
                      type="button"
                      onClick={() => { matchScanRef.current = null; setMatchesError(false); }}
                      className="text-xs font-black text-white bg-blue-600 hover:bg-blue-700 border border-black rounded-xl px-5 py-2 shadow-[0_4px_0_0_rgba(37,99,235,0.3)] active:shadow-[0_1px_0_0_rgba(37,99,235,0.3)] active:translate-y-0.5 transition-all"
                    >
                      Try Again
                    </button>
                  </div>
                ) : !userMatches ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <Sparkles className="h-8 w-8 text-gray-300" />
                    <p className="text-xs font-bold text-gray-500">No matches yet</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Section 1: For your needs */}
                    <div>
                      <h3 className="w-fit mx-auto text-sm font-black text-white bg-black mb-3 flex items-center justify-center gap-2 rounded-md px-3 py-1.5">
                        <Flame className="h-4 w-4 text-red-600" />
                        For Your Needs
                        <span className="text-[10px] font-black text-black bg-white rounded-full px-2 py-0.5">{userMatches.forNeeds.length}</span>
                      </h3>
                      {userMatches.forNeeds.length === 0 ? (
                        <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                          No listings match your enquiries yet. We keep watching — you'll get a notification the moment one appears.
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {userMatches.forNeeds.slice(0, 10).map((m) => (
                            <button
                              key={m.listingId + m.enquiryId}
                              onClick={() => navigate(`/sell/listing/${m.listingId}`, { state: { from: location.pathname + location.search, viewMode } })}
                              className="text-left !border-[1.5px] !border-black !rounded-2xl p-3 bg-white !shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] !transition-all !duration-150 touch-manipulation select-none"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-black text-black truncate">{m.listing?.title || 'Listing'}</p>
                                  <p className="text-[10px] font-bold text-gray-500 truncate">matches your: "{m.enquiry?.title}"</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                {m.listing?.price != null && (
                                  <span className="text-[10px] font-black bg-black text-white rounded-full px-2 py-0.5 inline-flex items-center"><IndianRupee className="h-2.5 w-2.5" />{Number(m.listing.price).toLocaleString('en-IN')}</span>
                                )}
                                {m.listing?.location && <span className="text-[10px] font-bold text-black bg-white border border-black rounded-full px-2 py-0.5 inline-flex items-center gap-1"><MapPin className="h-2.5 w-2.5" />{m.listing.location}</span>}
                              </div>
                              {m.reasons.length > 0 && (
                                <p className="text-[9px] text-gray-500 font-semibold mt-2 truncate">✓ {m.reasons.slice(0, 3).join(' · ')}</p>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Section 2: For your listings */}
                    <div>
                      <h3 className="w-fit mx-auto text-sm font-black text-white bg-black mb-3 flex items-center justify-center gap-2 rounded-md px-3 py-1.5">
                        <Users className="h-4 w-4 text-blue-600" />
                        For Your Listings
                        <span className="text-[10px] font-black text-black bg-white rounded-full px-2 py-0.5">{userMatches.forListings.length}</span>
                      </h3>
                      {userMatches.forListings.length === 0 ? (
                        <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                          No buyer enquiries match your listings yet. New enquiries trigger instant alerts.
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {userMatches.forListings.slice(0, 10).map((m) => (
                            <button
                              key={m.listingId + m.enquiryId}
                              onClick={() => navigate(`/enquiry/${m.enquiryId}`, { state: { from: location.pathname + location.search, viewMode } })}
                              className="text-left !border-[1.5px] !border-black !rounded-2xl p-3 bg-white !shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] !transition-all !duration-150 touch-manipulation select-none"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-black text-black truncate">{m.enquiry?.title || 'Enquiry'}</p>
                                  <p className="text-[10px] font-bold text-gray-500 truncate">needs your: "{m.listing?.title}"</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                {m.enquiry?.budget && <span className="text-[10px] font-black bg-black text-white rounded-full px-2 py-0.5 inline-flex items-center"><IndianRupee className="h-2.5 w-2.5" />{String(m.enquiry.budget).replace(/[^0-9]/g, '') ? Number(String(m.enquiry.budget).replace(/[^0-9]/g, '')).toLocaleString('en-IN') : String(m.enquiry.budget)}</span>}
                                {m.enquiry?.location && <span className="text-[10px] font-bold text-black bg-white border border-black rounded-full px-2 py-0.5 inline-flex items-center gap-1"><MapPin className="h-2.5 w-2.5" />{m.enquiry.location}</span>}
                              </div>
                              {m.reasons.length > 0 && (
                                <p className="text-[9px] text-gray-500 font-semibold mt-2 truncate">✓ {m.reasons.slice(0, 3).join(' · ')}</p>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Payment Plan Selector Modal for Upgrades */}
        {showPaymentSelector && selectedEnquiryForUpgrade && (
          <Dialog open={showPaymentSelector} onOpenChange={setShowPaymentSelector}>
            <DialogContent className="!max-w-5xl !w-[calc(100vw-2rem)] sm:!w-full !max-h-[95vh] sm:!max-h-[90vh] !p-4 sm:!p-6 md:!p-8 !border-4 !border-black !bg-white !shadow-[0_8px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] !rounded-2xl sm:!rounded-3xl" style={{ backgroundColor: 'white', zIndex: 100 }}>
              {/* Physical button depth effect */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-2xl sm:rounded-3xl pointer-events-none" />
              
              <DialogHeader className="mb-4 sm:mb-6 md:mb-8 relative z-10 mt-8 sm:mt-10 md:mt-12">
                <DialogTitle className="text-xs sm:text-sm md:text-base lg:text-lg font-black text-center mb-2 sm:mb-3 md:mb-4 flex flex-col items-center justify-center gap-4 sm:gap-5 md:gap-6 lg:gap-8 text-black">
                  <div className="flex items-center justify-center w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 lg:w-40 lg:h-40 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full border-4 sm:border-6 border-black shadow-[0_6px_0_0_rgba(0,0,0,0.3)] flex-shrink-0">
                    <Crown className="h-10 w-10 sm:h-14 sm:w-14 md:h-18 md:w-18 lg:h-20 lg:w-20 text-black flex-shrink-0" />
                  </div>
                  <span className="break-words mt-2 sm:mt-3 md:mt-4">Upgrade Plan for "{selectedEnquiryForUpgrade.title}"</span>
                </DialogTitle>
                <DialogDescription className="text-center text-[9px] sm:text-[10px] md:text-xs text-gray-700 leading-relaxed font-semibold mt-6 sm:mt-8 md:mt-10">
                  Upgrade to unlock more curated, verified sellers.
                </DialogDescription>
              </DialogHeader>
              
              <div className="mt-2 sm:mt-3 md:mt-4 relative z-10">
                <PaymentPlanSelector
                  currentPlanId={currentPlan}
                  enquiryId={selectedEnquiryForUpgrade.id}
                  userId={user?.uid || ''}
                  onPlanSelect={handlePlanSelect}
                  isUpgrade={true}
                  enquiryCreatedAt={selectedEnquiryForUpgrade.createdAt}
                  className="max-w-4xl mx-auto w-full"
                  user={user}
                />
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Scam Alert caution overlay — shows before Call/Chat for sellers */}
        {scamAlertPending && (
          <ScamAlertOverlay
            dismissKey={`${scamAlertPending.enquiryId}:${scamAlertPending.sellerId}`}
            onContinue={continueScamAlertAction}
          />
        )}

        {/* Call Buyer Popup — tap number to make the real call */}
        {showCallPopup && callPopupNumber && (
          <CallNumberPopup number={callPopupNumber} onClose={() => setShowCallPopup(false)} />
        )}
        </div>
      </div>
    </Layout>
  );

};

export default Dashboard;