import { useEffect, useMemo, useRef, useState } from 'react';
import CallNumberPopup from '@/components/CallNumberPopup';
import ScamAlertOverlay from '@/components/ScamAlertOverlay';
import { createPortal } from 'react-dom';
import { Link, useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import SellShell from '../components/SellShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { getListing, listResponsesForListing, createListingResponse, softDeleteListing } from '../services/sellDb';
import type { SellListing, SellListingResponse } from '../types';
import { MapPin, Calendar, IndianRupee, MessageSquare, MessageCircle, ChevronLeft, ChevronRight, ChevronDown, X, Send, UserCircle, User, ArrowLeft, Sparkles, CheckCircle, Mic, Paperclip, Play, Pause, AlertTriangle, Bookmark, Flag, Sofa, Joystick, Fuel, Phone, BadgeCheck, Clock, MoreHorizontal, LayoutDashboard, Trash2, FileText, CalendarDays, Gauge, Car, Cog, ShieldAlert, Tag, Briefcase, Home, Smartphone, Wrench, Layers, Boxes, Mail } from 'lucide-react';
import ShareButton from '../components/ShareButton';
import { WhatsAppIcon, InstagramIcon, FacebookIcon } from '@/components/BrandIcons';
import { LoadingAnimation } from '@/components/LoadingAnimation';
import { db } from '@/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, collection, query, where, getDocs } from 'firebase/firestore';
import { suggestEnquiriesForListing } from '../services/aiMatching';
import { processPayment } from '@/services/paymentService';
import { fetchPrivateContact } from '@/services/privateData';
import { PAYMENT_PLANS, getPostingFee } from '@/config/paymentPlans';
import { uploadToCloudinaryAuto } from '@/integrations/cloudinary';
import { getCarBrandLogoUrl, getBikeBrandLogoUrl } from '@/lib/carBrandLogos';
import { getMobileBrandLogoUrl } from '@/lib/mobileBrandLogos';
import { getAudioBrandLogoUrl } from '@/lib/audioBrandLogos';
import { getSneakerBrandLogoUrl } from '@/lib/sneakerBrandLogos';
import { friendlyError } from '@/utils/friendlyError';
import { getCountryFlag } from '@/lib/countryFlag';
import { usesSalaryWording, needsNewUsedCondition } from '@/lib/salaryWording';
import { useContext } from 'react';
import { displayNameForUser, shortUserId } from '@/lib/userDisplayName';
import { NotificationContext } from '@/contexts/NotificationContext';


function formatPrice(l: SellListing) {
  const fmt = (n: number) => n.toLocaleString('en-IN');
  if ((l as any).priceType === 'discussion') return 'Open to discussion';
  if (l.priceType === 'range') return `₹${fmt(l.priceMin ?? 0)} – ₹${fmt(l.priceMax ?? 0)}`;
  return l.price ? `₹${fmt(l.price)}` : '₹—';
}

/** Same amount the seller used for the fee: fixed price, higher range price, or 0 for discussion. */
function listingFeeAmount(l: SellListing) {
  if ((l as any).priceType === 'discussion') return 0;
  if (l.priceType === 'range') return Math.max(Number(l.priceMax ?? 0) || 0, Number(l.priceMin ?? 0) || 0);
  return Number(l.price ?? 0) || 0;
}

/** Responder pays the same fee as the seller: ₹10 up to ₹10,00,000, ₹20 above. */
function getListingPaymentPlan(l: SellListing) {
  const base = PAYMENT_PLANS.find(p => p.id === 'premium');
  return base ? { ...base, price: getPostingFee(listingFeeAmount(l)) } : undefined;
}

/** Manual gearbox glyph — H gate with 1/2/3/4, for Transmission. */
function GearLeverGlyph({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="11" strokeWidth="1.7" />
      <path d="M11 12.6v6.2" strokeWidth="1.5" />
      <path d="M13 12.6v6.2" strokeWidth="1.5" />
      <path d="M15 12.6v6.2" strokeWidth="1.5" />
      <path d="M17 12.6v6.2" strokeWidth="1.5" />
      <path d="M11 15.7h6" strokeWidth="1.5" />
      <text x="7" y="10" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">1</text>
      <text x="11.4" y="10" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">3</text>
      <text x="15.9" y="10" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">5</text>
      <text x="7" y="24" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">2</text>
      <text x="11.4" y="24" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">4</text>
      <text x="15.9" y="24" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">6</text>
      <text x="19.6" y="10" fontSize="4.6" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">R</text>
    </svg>
  );
}

/** Overview-strip glyph, chosen from the spec it labels (no new data). */
function OverviewGlyph({ label }: { label: string }) {
  const cls = 'h-[14px] w-[14px] text-white';
  switch (label) {
    case 'Year': return <CalendarDays className={cls} strokeWidth={1.9} />;
    case 'Transmission': return <GearLeverGlyph className="h-[14px] w-[14px] text-white" />;
    case 'KM Driven': return <Gauge className={cls} strokeWidth={1.9} />;
    case 'BHK':
    case 'Area': return <Home className={cls} strokeWidth={1.9} />;
    case 'Salary':
    case 'Experience': return <Briefcase className={cls} strokeWidth={1.9} />;
    default: return <Fuel className={cls} strokeWidth={1.9} />;
  }
}

/** Spec-card glyph for a listing detail key; falls back to a neutral tag. */
function SpecGlyph({ field }: { field: string }) {
  const cls = 'h-[14px] w-[14px]';
  const stroke = 1.9;
  switch (field) {
    case 'accidentHistory': return <ShieldAlert className={cls} strokeWidth={stroke} />;
    case 'registrationState': return <MapPin className={cls} strokeWidth={stroke} />;
    case 'year': return <Wrench className={cls} strokeWidth={stroke} />;
    case 'kmsDriven': return <Gauge className={cls} strokeWidth={stroke} />;
    case 'variant': return <Car className={cls} strokeWidth={stroke} />;
    case 'fuel': return <Fuel className={cls} strokeWidth={stroke} />;
    case 'fuelType': return <Fuel className={cls} strokeWidth={stroke} />;
    case 'transmission': return <GearLeverGlyph className="h-4 w-4 text-white" />;
    case 'posted': return <CalendarDays className={cls} strokeWidth={stroke} />;
    case 'condition': return <CheckCircle className={cls} strokeWidth={stroke} />;
    case 'model':
    case 'variantModel': return <Smartphone className={cls} strokeWidth={stroke} />;
    case 'processor': return <Layers className={cls} strokeWidth={stroke} />;
    case 'storage':
    case 'memory':
    case 'ram': return <Boxes className={cls} strokeWidth={stroke} />;
    case 'warranty': return <BadgeCheck className={cls} strokeWidth={stroke} />;
    default: return <Tag className={cls} strokeWidth={stroke} />;
  }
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

/** Human-readable time left for a Food & Beverage listing deadline. */
function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, savedFullName, savedUsername } = useAuth();
  // Display name: username → saved full name → clean displayName → #userXXXX (never email prefix)
  const myName = displayNameForUser(user, savedFullName, savedUsername);
  const notificationCtx = useContext(NotificationContext);
  const [listing, setListing] = useState<SellListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState<SellListingResponse[]>([]);
  const [message, setMessage] = useState('Is it still available?');
  const [offeredPrice, setOfferedPrice] = useState('');
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState(false);
  // "Show More / Show Less" for the description card (display only).
  const [descOpen, setDescOpen] = useState(false);
  // Title fit: one line keeps its size; two or more lines shrink it. The width is
  // measured with a hidden copy at the BASE size, so the smaller size can never
  // feed back into the measurement and flip back and forth.
  const [titleLines, setTitleLines] = useState(1);
  const titleMeasureRef = useRef<HTMLSpanElement>(null);
  // The photo section stays put while the details card scrolls over it, so this
  // page needs the page's own scrollport to drive position: sticky.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('listing-sticky-scroll');
    return () => root.classList.remove('listing-sticky-scroll');
  }, []);

  // Once the card has scrolled up over the photo it gets a visible edge.
  const [cardScrolled, setCardScrolled] = useState(false);
  useEffect(() => {
    // Coalesce scroll events to one check per frame and update only on change.
    let raf = 0;
    let last = false; // matches the useState(false) initial value
    const update = () => {
      raf = 0;
      const next = window.scrollY > 0;
      if (next !== last) {
        last = next;
        setCardScrolled(next);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);


  useEffect(() => {
    const el = titleMeasureRef.current;
    if (!el) return;
    const measure = () => {
      const cs = window.getComputedStyle(el);
      const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.12;
      setTitleLines(Math.max(1, Math.round(el.offsetHeight / lineHeight)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [listing?.title, listing?.category]);

  // Overflow (⋯) menu — holds Save & Flag; opened from the header and the card
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [deletingListing, setDeletingListing] = useState(false);
  // Fixed screen coords for the ⋯ menu, so the card's overflow can't clip it.
  const [moreMenuPos, setMoreMenuPos] = useState<{ top: number; left: number } | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreMenuOpen) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if ((t as Element).closest?.('[data-more-btn]')) return;
      if (moreBtnRef.current?.contains(t) || moreMenuRef.current?.contains(t)) return;
      setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [moreMenuOpen]);

  // The menu is position:fixed, so dismiss it when the page scrolls or resizes
  // instead of letting it drift away from the button that opened it.
  useEffect(() => {
    if (!moreMenuOpen) return;
    const close = () => setMoreMenuOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [moreMenuOpen]);

  // Load initial saved state and toggle saved listings in profiles.savedListings (same pattern as savedEnquiries)
  useEffect(() => {
    if (!user || !id) return;
    let cancelled = false;
    getDoc(doc(db, 'profiles', user.uid)).then(snap => {
      if (!cancelled) {
        const ids: string[] = snap.data()?.savedListings || [];
        setSaved(ids.includes(id));
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [user?.uid, id]);

  // Owner-only: delete straight from the ⋯ panel (same soft-delete the seller
  // dashboard uses), then leave the page so the deleted listing is never shown.
  const handleDeleteListing = async () => {
    if (!listing || !isOwner || deletingListing) return;
    const confirmed = window.confirm('Delete this listing? It will be removed from the marketplace.');
    if (!confirmed) return;
    setDeletingListing(true);
    try {
      await softDeleteListing(listing.id);
      toast({ title: 'Listing deleted', description: 'Your listing has been removed from the marketplace.' });
      navigate('/sell/dashboard', { replace: true });
    } catch (error) {
      setDeletingListing(false);
      toast({ title: 'Could not delete listing', description: friendlyError(error), variant: 'destructive' });
    }
  };

  // Same back behavior the shell uses: return where the buyer came from,
  // otherwise fall back to the marketplace.
  const goBack = () => {
    const from = (location.state as any)?.from;
    if (from) {
      navigate(from);
    } else if ((window.history.state as any)?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/sell/marketplace');
    }
  };

  const toggleSave = async () => {
    if (!user || !id) { setSaved(v => !v); return; }
    const next = !saved;
    setSaved(next);
    try {
      await updateDoc(doc(db, 'profiles', user.uid), next
        ? { savedListings: arrayUnion(id) }
        : { savedListings: arrayRemove(id) }
      );
    } catch (err) {
      console.error('Failed to update saved listings:', err);
      setSaved(!next);
    }
  };
  // Opens the ⋯ menu under whichever trigger was tapped (header or card)
  const openMoreMenu = (rect: DOMRect) => {
    if (moreMenuOpen) {
      setMoreMenuOpen(false);
      return;
    }
    const width = 192;
    const menuHeight = 176; // 3 rows incl. padding (owner: Save / Panel / Delete)
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const opensUp = rect.bottom + menuHeight + 8 > window.innerHeight && rect.top > menuHeight + 8;
    const desiredTop = opensUp ? rect.top - menuHeight - 6 : rect.bottom + 6;
    const top = Math.max(8, Math.min(desiredTop, window.innerHeight - menuHeight - 8));
    setMoreMenuPos({ top, left });
    setMoreMenuOpen(true);
  };
  const [paymentDone, setPaymentDone] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [showAllImages, setShowAllImages] = useState(false);
  // The full-screen image viewer is state only, so the browser/device Back used
  // to leave the listing entirely. While it is open we own one history entry,
  // so Back closes the viewer and lands the user back on this same listing.
  const closeImageViewer = () => {
    setShowAllImages(false);
    if ((window.history.state as { listingImageViewer?: boolean } | null)?.listingImageViewer) {
      window.history.back();
    }
  };
  useEffect(() => {
    if (!showAllImages) return;
    window.history.pushState({ ...(window.history.state || {}), listingImageViewer: true }, '');
    const onPop = () => setShowAllImages(false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [showAllImages]);
  // Swipe left/right on a real touch screen to move through the photos, the
  // same gesture as the arrow buttons.
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeConsumedRef = useRef(false);
  const handleViewerTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0];
    swipeConsumedRef.current = false;
    if (touch) swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const handleViewerTouchEnd = (event: React.TouchEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const images = listing?.images;
    if (!start || !images || images.length < 2) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Ignore taps and vertical drags; only a deliberate horizontal flick counts.
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    swipeConsumedRef.current = true;
    setActiveImage((prev) =>
      dx < 0
        ? (prev === images.length - 1 ? 0 : prev + 1)
        : (prev === 0 ? images.length - 1 : prev - 1),
    );
  };
  const [responsePage, setResponsePage] = useState(0);
  const RESPONSES_PER_PAGE = 5;
  const [searchParams] = useSearchParams();
  const targetBuyerId = searchParams.get('buyer');

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  // 0–100, drives the green progress ring around the play button.
  const [voiceProgress, setVoiceProgress] = useState(0);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  // File attachment state
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [attachedPreviews, setAttachedPreviews] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [fileUploadProgresses, setFileUploadProgresses] = useState<number[]>([]);
  const [voiceUploadProgress, setVoiceUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);


  // Scroll to the targeted buyer response after loading
  useEffect(() => {
    if (targetBuyerId && responses.length > 0) {
      // Find which page the target response is on and navigate there first
      const targetIndex = responses.findIndex(r => r.buyerId === targetBuyerId);
      if (targetIndex >= 0) {
        const targetPage = Math.floor(targetIndex / RESPONSES_PER_PAGE);
        setResponsePage(targetPage);
      }
      // Wait for page to render, then scroll
      const timer = setTimeout(() => {
        const el = document.getElementById(`response-${targetBuyerId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [targetBuyerId, responses]);

  // Coming back here after signing in from "Sign in to message" / "Call
  // Seller": the return path carries #message-seller, so open the page on the
  // connect-seller section instead of the top.
  useEffect(() => {
    if (!user || !listing) return;
    if (window.location.hash !== '#message-seller') return;
    const timer = setTimeout(() => {
      const el = document.getElementById('message-seller');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 600);
    return () => clearTimeout(timer);
  }, [user, listing]);

  const isOwner = useMemo(() => !!user && !!listing && listing.sellerId === user.uid, [user, listing]);
  const chatUnlocked = useMemo(() => !!user && responses.some(r => r.buyerId === user.uid), [user, responses]);
  const [sellerProfile, setSellerProfile] = useState<any>(null);

  // Food & Beverage deadline: parse once, then tick every second so the header
  // can show a live reverse countdown while the listing is still active.
  const deadlineMs = useMemo(() => {
    const d: any = listing?.deadline;
    if (!d) return null;
    const ms = d?.toMillis ? d.toMillis() : new Date(d).getTime();
    return Number.isFinite(ms) ? ms : null;
  }, [listing]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (deadlineMs == null) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadlineMs]);

  // Call seller — premium feature integrated with Connect (same ₹10 payment unlocks both)
  const [callPaid, setCallPaid] = useState(false); // paid via call icon this session (connect unlock is per-response)
  const [responsesLoaded, setResponsesLoaded] = useState(false);
  const [showCallPopup, setShowCallPopup] = useState(false);
  // Scam-alert caution overlay — shows before entering chat room / number popup (after Connect payment
  // or on unlocked clicks); shared component handles countdown, hold-to-pause bar and per-listing dont-show-again
  const [scamAlertPending, setScamAlertPending] = useState<null | { action: 'call' | 'chat' }>(null);
  const continueScamAlertAction = () => {
    if (!scamAlertPending || !listing) return;
    if (scamAlertPending.action === 'call') {
      setShowCallPopup(true);
    } else {
      navigate(`/sell/listing/${listing.id}/chat/${user?.uid}`);
    }
    setScamAlertPending(null);
  };
  const [callingPayment, setCallingPayment] = useState(false);

  const listingHasNumber = !!(listing && ((listing as any).hasMobileNumber ?? (listing.mobileNumber && String(listing.mobileNumber).trim())));
  const [sellerNumber, setSellerNumber] = useState('');
  useEffect(() => {
    let cancelled = false;
    setSellerNumber('');
    if (!listing || !user || user.uid === listing.sellerId || !listingHasNumber) return;
    fetchPrivateContact('listing', listing.id, 'mobileNumber', listing.id).then((value) => {
      if (cancelled) return;
      if (value) setSellerNumber(String(value));
      else if (listing.mobileNumber) setSellerNumber(String(listing.mobileNumber));
    });
    return () => { cancelled = true; };
  }, [listing?.id, (listing as any)?.hasMobileNumber, listing?.mobileNumber, listing?.sellerId, user?.uid, listingHasNumber, responses.length]);

  const handleCallClick = async () => {
    if (!user) {
      sessionStorage.setItem('returnAfterSignIn', window.location.pathname + '#message-seller');
      navigate('/signin');
      return;
    }
    if (!listing) return;
    // Seller never added a number — tell the user to use chat (before any payment)
    if (!listingHasNumber) {
      toast({ title: 'No number available', description: "User didn't put the number, use chat.", variant: 'destructive' });
      return;
    }
    // Already unlocked via Connect (has a response = paid) or paid via call icon → caution popup first, then number
    if (chatUnlocked || callPaid) {
      setScamAlertPending({ action: 'call' });
      return;
    }
    // Not unlocked → open Razorpay ₹10 (same premium that unlocks Connect)
    setCallingPayment(true);
    try {
      const plan = getListingPaymentPlan(listing);
      if (!plan) {
        toast({ title: 'Error', description: 'Payment plan not found.', variant: 'destructive' });
        setCallingPayment(false);
        return;
      }
      const result = await processPayment(listing.id, user.uid, plan, {
        name: displayNameForUser(user, savedFullName, savedUsername),
        email: user.email || '',
        contact: '',
      });
      if (!result.success) {
        toast({ title: 'Payment Unsuccessful', description: result.error || 'Payment failed.', variant: 'destructive' });
        setCallingPayment(false);
        return;
      }
      setCallPaid(true);
      // Caution popup first, then the number popup on dismiss
      setScamAlertPending({ action: 'call' });

      // Persist the paid connect so the seller sees it in Buyer Responses
      // even when the buyer never writes a message (call-only connect).
      if (listing.sellerId && listing.sellerId !== user.uid && !responses.some(r => r.buyerId === user.uid)) {
        try {
          await createListingResponse({
            listingId: listing.id,
            sellerId: listing.sellerId,
            buyerId: user.uid,
            buyerName: myName,
            message: '',
            type: 'connect',
          } as any);
          // Refresh the list so the seller's Buyer Responses updates
          listResponsesForListing(listing.id).then(setResponses).catch(() => {});
        } catch (connectErr) {
          console.error('Failed to save connect response:', connectErr);
        }
      }

      // Realtime notification to the seller: buyer is interested (paid via call/connect)
      if (listing.sellerId && listing.sellerId !== user.uid) {
        try {
          await notificationCtx?.createNotificationForUser(listing.sellerId, 'call', {
            title: '🎯 New Interested Buyer on Your Listing!',
            message: `${myName} is interested in "${listing.title}" — check Buyer Responses to chat or share your number.`,
            priority: 'high',
            actionUrl: `/sell/listing/${listing.id}`,
            actionText: 'View Listing',
          });
        } catch {}
      }
      // Receipt notification to the buyer
      try {
        await notificationCtx?.createNotification(user.uid, 'payment', {
          title: '✅ Call Unlocked',
          message: `Payment successful. You can now call the seller about "${listing.title}".`,
          priority: 'medium',
          actionUrl: `/sell/listing/${listing.id}`,
          actionText: 'View Listing',
        });
      } catch {}
    } catch (err: any) {
      console.error('Call payment failed:', err);
      toast({ title: 'Payment Failed', description: err?.message || 'Something went wrong.', variant: 'destructive' });
    } finally {
      setCallingPayment(false);
    }
  };

  useEffect(() => {
    if (!listing?.sellerId) return;
    getDoc(doc(db, 'userProfiles', listing.sellerId)).then(snap => {
      if (snap.exists()) setSellerProfile(snap.data());
    }).catch(() => {});
  }, [listing?.sellerId]);

  useEffect(() => {
    const run = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const l = await getListing(id);
        setListing(l);
        if (l) {
          listResponsesForListing(l.id).then(rs => { setResponses(rs); setResponsesLoaded(true); });
        }
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  // Backfill: buyers who paid via the call icon before the connect-response feature
  // shipped have a payment record but no response doc — create the missing
  // "Interested" tile (once) when they revisit the listing.
  useEffect(() => {
    if (!user || !listing || !listing.sellerId || listing.sellerId === user.uid) return;
    if (!responsesLoaded) return; // wait until responses have loaded
    if (responses.some(r => r.buyerId === user.uid)) return; // already has a response
    let cancelled = false;
    (async () => {
      try {
        const paysSnap = await getDocs(query(
          collection(db, 'payments'),
          where('enquiryId', '==', listing.id),
          where('userId', '==', user.uid)
        ));
        if (cancelled || paysSnap.empty) return;
        await createListingResponse({
          listingId: listing.id,
          sellerId: listing.sellerId,
          buyerId: user.uid,
          buyerName: myName,
          message: '',
          type: 'connect',
        } as any);
        if (!cancelled) listResponsesForListing(listing.id).then(setResponses).catch(() => {});
      } catch (err) {
        console.error('Failed to backfill connect response:', err);
      }
    })();
    return () => { cancelled = true; };
  }, [user, listing, responses, responsesLoaded]);

  // Voice recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setVoiceBlob(blob);
        setVoicePreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch {
      toast({ title: 'Microphone access denied', description: 'Please allow microphone access to record voice messages.', variant: 'destructive' });
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const playPauseVoice = () => {
    if (!voicePreviewUrl) return;
    if (isPlayingVoice) {
      voiceAudioRef.current?.pause();
      setIsPlayingVoice(false);
    } else {
      const audio = new Audio(voicePreviewUrl);
      voiceAudioRef.current = audio;
      audio.ontimeupdate = () => {
        if (audio.duration) setVoiceProgress((audio.currentTime / audio.duration) * 100);
      };
      audio.onended = () => { setIsPlayingVoice(false); setVoiceProgress(0); };
      audio.play();
      setIsPlayingVoice(true);
    }
  };

  const clearVoice = () => {
    setVoiceBlob(null);
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    setVoicePreviewUrl(null);
    setRecordingTime(0);
    setIsPlayingVoice(false);
    setVoiceProgress(0);
  };

  const formatRecordingTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // File attachment functions
  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (attachedFiles.length + files.length > 5) {
      toast({ title: 'Max 5 files', description: 'You can attach up to 5 files only.', variant: 'destructive' });
    }
    const allowed = files.slice(0, 5 - attachedFiles.length);
    setAttachedFiles(prev => [...prev, ...allowed]);
    // Generate previews for images
    allowed.forEach(f => {
      if (f.type.startsWith('image/')) {
        const url = URL.createObjectURL(f);
        setAttachedPreviews(prev => [...prev, url]);
      } else {
        setAttachedPreviews(prev => [...prev, '']);
      }
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachedFile = (index: number) => {
    if (attachedPreviews[index]) URL.revokeObjectURL(attachedPreviews[index]);
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
    setAttachedPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const submitResponse = async () => {
    if (!user || !listing) {
      toast({ title: 'Sign in required', description: 'Please sign in to message the seller.', variant: 'destructive' });
      return;
    }
    const hasContent = message.trim() || offeredPrice.trim() || voiceBlob || attachedFiles.length > 0;
    if (!hasContent) {
      toast({ title: "Input required", description: "Enter a message, price, voice note, or attachment.", variant: "destructive" });
      return;
    }
    setSending(true);
    setUploadingMedia(true);
    setPaymentDone(false);
    try {
      // Check if user already has a response on this listing (already paid), or paid via the call icon (integrated premium — call payment unlocks Connect too)
      const alreadyPaid = responses.some(r => r.buyerId === user.uid) || callPaid;
      console.log(alreadyPaid ? '✅ Chat already unlocked — skipping payment' : '💳 First message — opening Razorpay checkout');

      if (!alreadyPaid) {
        const messagePlan = getListingPaymentPlan(listing);
        if (!messagePlan) {
          toast({ title: 'Error', description: 'Payment plan not found.', variant: 'destructive' });
          setSending(false);
          return;
        }

        const paymentResult = await processPayment(
          listing.id,
          user.uid,
          messagePlan,
          {
            name: displayNameForUser(user, savedFullName, savedUsername),
            email: user.email || '',
            contact: '',
          }
        );

        if (!paymentResult.success) {
          console.error('❌ Payment failed:', paymentResult.error);
          toast({
            title: 'Payment Unsuccessful',
            description: paymentResult.error || 'Payment failed. Message not sent.',
            variant: 'destructive',
          });
          setSending(false);
          return;
        }
      }

      // Payment confirmed — warn the buyer not to press back while we upload/send
      setPaymentDone(true);

      // Upload voice note to Cloudinary (only if present)
      let voiceUrl: string | undefined;
      if (voiceBlob && voiceBlob.size > 0) {
        setVoiceUploadProgress(10);
        const voiceInterval = setInterval(() => {
          setVoiceUploadProgress(prev => prev < 90 ? prev + Math.floor(Math.random() * 15) + 5 : prev);
        }, 200);
        const voiceFile = new File([voiceBlob], 'voice-note.webm', { type: 'audio/webm' });
        voiceUrl = await uploadToCloudinaryAuto(voiceFile);
        clearInterval(voiceInterval);
        setVoiceUploadProgress(100);
      }

      // Upload attached files to Cloudinary (only if present)
      const attachments: { url: string; name: string; type: string }[] = [];
      if (attachedFiles.length > 0) {
        setFileUploadProgresses(attachedFiles.map(() => 0));
        for (let i = 0; i < attachedFiles.length; i++) {
          const f = attachedFiles[i];
          // Simulate progress
          const progressInterval = setInterval(() => {
            setFileUploadProgresses(prev => {
              const next = [...prev];
              if (next[i] < 90) next[i] = next[i] + Math.floor(Math.random() * 15) + 5;
              return next;
            });
          }, 200);
          const url = await uploadToCloudinaryAuto(f);
          clearInterval(progressInterval);
          setFileUploadProgresses(prev => {
            const next = [...prev];
            next[i] = 100;
            return next;
          });
          attachments.push({ url, name: f.name, type: f.type });
        }
        setTimeout(() => setFileUploadProgresses([]), 1000);
      }

      console.log('✅ Proceeding to send message...');
      console.log('📤 Sending listing response:', { listingId: listing.id, sellerId: listing.sellerId, buyerId: user.uid });
      await createListingResponse({
        listingId: listing.id,
        sellerId: listing.sellerId,
        buyerId: user.uid,
        buyerName: myName,
        message: message.trim(),
        offeredPrice: offeredPrice.trim() ? Number(offeredPrice) : null,
        voiceUrl,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      console.log('✅ Listing response sent successfully');

      // Realtime notification to the seller: new buyer response on the listing
      if (listing.sellerId && listing.sellerId !== user.uid) {
        try {
          await notificationCtx?.createNotificationForUser(listing.sellerId, 'new_response', {
            title: '🎯 New Buyer Response on Your Listing!',
            message: `${myName} responded to "${listing.title}"${offeredPrice.trim() ? ` with an offer of ₹${Number(offeredPrice).toLocaleString('en-IN')}` : ''}`,
            priority: 'high',
            actionUrl: `/sell/listing/${listing.id}/chat/${user.uid}`,
            actionText: 'Open Chat',
          });
        } catch {}
      }
      // Receipt notification to the buyer (payment success → response unlocked)
      try {
        await notificationCtx?.createNotification(user.uid, 'payment', {
          title: '✅ Response Sent & Connect Unlocked',
          message: `Your response to "${listing.title}" was sent successfully.`,
          priority: 'medium',
          actionUrl: `/sell/listing/${listing.id}`,
          actionText: 'View Listing',
        });
      } catch {}
      toast({ title: 'Sent', description: 'Your message was sent to the seller.' });
      setMessage('Is it still available?');
      setOfferedPrice('');
      clearVoice();
      setAttachedFiles([]);
      setAttachedPreviews([]);
      setFileUploadProgresses([]);
      setVoiceUploadProgress(0);
      // Caution popup first, then enter the chat room on dismiss
      setScamAlertPending({ action: 'chat' });
    } catch (err: any) {
      console.error('❌ Failed to send listing response:', err.code, err.message);
      toast({ title: 'Failed', description: friendlyError(err, 'Could not send your message. Please try again.'), variant: 'destructive' });
    } finally {
      setSending(false);
      setUploadingMedia(false);
      setPaymentDone(false);
    }
  };

  const [matches, setMatches] = useState<Array<{ enquiry: any; score: number }> | null>(null);
  const [loadingMatches, setLoadingMatches] = useState(false);

  useEffect(() => {
    const run = async () => {
      if (!listing) return;
      setLoadingMatches(true);
      try {
        const m = await suggestEnquiriesForListing(listing, { threshold: 0.8, max: 5 });
        setMatches(m);
      } finally {
        setLoadingMatches(false);
      }
    };
    run();
  }, [listing]);

  if (loading) {
    return (
      <SellShell title="For Sale" hidePanel compactHeader enquirySizedHeader hideQuickNav>
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 py-6 space-y-4">
          <div className="aspect-square sm:aspect-[4/3] rounded-2xl bg-gray-200 skeleton-shimmer" />
          <div className="space-y-2">
            <div className="h-6 w-2/3 rounded bg-gray-200 skeleton-shimmer" />
            <div className="h-4 w-1/3 rounded bg-gray-200 skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded bg-gray-200 skeleton-shimmer" />
          </div>
          <div className="rounded-2xl bg-white p-4 space-y-2 shadow-sm">
            <div className="h-4 w-full rounded bg-gray-200 skeleton-shimmer" />
            <div className="h-4 w-5/6 rounded bg-gray-200 skeleton-shimmer" />
            <div className="h-4 w-4/6 rounded bg-gray-200 skeleton-shimmer" />
          </div>
        </div>
      </SellShell>
    );
  }

  // A deadline listing whose deadline has passed is unavailable to
  // buyers even if the background sweep hasn't flipped its status yet.
  const deadlinePassed = deadlineMs != null && deadlineMs <= nowMs;

  if (!listing || listing.status !== 'live' || deadlinePassed) {
    const expired = !!listing && (deadlinePassed || listing.status === 'expired');
    return (
      <SellShell title="For Sale" hidePanel compactHeader enquirySizedHeader hideQuickNav>
        <Card className="border-0 rounded-2xl bg-[#FBF3E2] transition-all duration-300 !shadow-[0_-2px_0_0_rgba(17,24,39,0.07),-2px_0_0_0_rgba(17,24,39,0.09),2px_0_0_0_rgba(17,24,39,0.09),0_2px_0_0_rgba(17,24,39,0.15),0_6px_12px_-6px_rgba(17,24,39,0.18)] hover:-translate-y-[2px] hover:!shadow-[0_-2px_0_0_rgba(17,24,39,0.09),-2px_0_0_0_rgba(17,24,39,0.12),2px_0_0_0_rgba(17,24,39,0.12),0_3px_0_0_rgba(17,24,39,0.18),0_10px_18px_-8px_rgba(17,24,39,0.24)]">
          <CardContent className="py-16 text-center">
            <p className="text-sm font-semibold text-gray-700">
              {expired
                ? (isOwner
                    ? "This listing's deadline has passed. Buyers can no longer see it — publish a new listing when you're ready."
                    : "This listing's deadline has passed — it's no longer available.")
                : 'Listing not found or no longer available.'}
            </p>
            <Link to="/sell/marketplace">
              <Button className="mt-4 bg-black text-white border border-black font-black rounded-xl" variant="default">
                Browse Marketplace
              </Button>
            </Link>
          </CardContent>
        </Card>
      </SellShell>
    );
  }

  const detailsRec = (listing.details || {}) as Record<string, string>;
  // Header says what the listing actually offers: rent/lease for property and
  // stays, "Available" for jobs, and "For Sale" for everything else.
  const dealType = (detailsRec.listingFor || '').trim();
  const isDealCategory = ['real-estate', 'real-estate-services', 'accommodations'].includes(listing.category || '');
  const headerTitle =
    listing.category === 'jobs'
      ? 'Available'
      : isDealCategory && dealType === 'Rent'
        ? 'For Rent'
        : isDealCategory && dealType === 'Lease'
          ? 'For Lease'
          : 'For Sale';

  return (
    <SellShell title={headerTitle} hidePanel compactHeader enquirySizedHeader hideQuickNav hideHeader>
      {paymentDone && sending && createPortal(
        <div className="fixed inset-0 z-[999] overflow-y-auto bg-slate-50">
          <LoadingAnimation message="Creating Chat Room" showBackButton={false} className="min-h-screen" />
          {/* Warning — bottom centre, animated icon */}
          <div className="fixed inset-x-0 bottom-5 sm:bottom-8 flex items-center justify-center pointer-events-none">
            <div className="flex items-center justify-center gap-2 sm:gap-3 px-3 py-1.5">
              <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 flex-shrink-0 animate-bounce drop-shadow-[0_2px_4px_rgba(220,38,38,0.4)]" />
              <span className="text-base sm:text-2xl font-black text-black tracking-wide">Do not press back</span>
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Call popup — shows the seller's number; tapping it makes the real call */}
      {showCallPopup && (sellerNumber || listing?.mobileNumber) && createPortal(
        <CallNumberPopup
          number={sellerNumber || String(listing.mobileNumber || '')}
          onClose={() => setShowCallPopup(false)}
        />,
        document.body
      )}
      {/* Scam Alert caution overlay — shows before entering chat room / number popup */}
      {scamAlertPending && (
        <ScamAlertOverlay
          dismissKey={listing?.id || ''}
          onContinue={continueScamAlertAction}
        />
      )}
      {/* Marketplace header — navy band, back, enqir.in logo, share & save */}
      <div className="relative overflow-hidden bg-black px-4 pb-0 pt-0 md:min-h-[97px] md:pb-14 md:pt-[calc(env(safe-area-inset-top)+10px)]">
        <div className="relative z-10 hidden items-center justify-between md:flex">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full border border-white/25 bg-white/[0.06] text-white transition-transform active:scale-95"
          >
            <ArrowLeft className="h-[15px] w-[15px]" strokeWidth={2.1} />
          </button>
          {/* Same lockup as the Marketplace band: blue tag glyph + gradient title.
              Phones show this heading in the white header above instead. */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
            <h1 className="inline-flex items-center gap-2 text-lg font-black tracking-tighter text-white drop-shadow-2xl dashboard-header-no-emoji">
              <Tag className="h-3 w-3 flex-shrink-0 text-blue-400" />
              <span className="bg-gradient-to-r from-white via-white to-blue-300 bg-clip-text text-transparent">For Sale.</span>
            </h1>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 pb-28 md:-mt-20">
        {/* Unified Listing Card — image + details in one card, single border around the whole block */}
        <div className="relative">
        {/* Image Gallery */}
        {listing.images && listing.images.length > 0 && (
          <div className="sticky top-14 z-0 sm:top-20">
            <div
              className="relative -mx-4 overflow-hidden rounded-b-[24px] bg-[#0B1220] shadow-[0_18px_36px_-24px_rgba(8,13,25,0.55)] touch-pan-y sm:mx-0 sm:rounded-[24px]"
              onTouchStart={handleViewerTouchStart}
              onTouchEnd={handleViewerTouchEnd}
              onTouchCancel={() => { swipeStartRef.current = null; }}
            >
              <img loading="lazy" decoding="async" src={listing.images[activeImage]}
                alt={listing.title}
                className="h-auto max-h-[35vh] w-full cursor-zoom-in object-cover object-center"
                onClick={() => {
                  // A horizontal swipe changes the photo; it must not also open the viewer.
                  if (swipeConsumedRef.current) { swipeConsumedRef.current = false; return; }
                  setShowAllImages(true);
                }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/30" />

              {/* Bare previous control, shown only once the first photo is behind us. */}
              {listing.images.length > 1 && activeImage > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveImage((p) => Math.max(0, p - 1))}
                  aria-label="Previous photo"
                  className="absolute left-2 top-[42%] grid -translate-y-1/2 place-items-center text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] transition-transform active:scale-95"
                >
                  <ChevronLeft className="h-[24px] w-[24px]" strokeWidth={2.6} />
                </button>
              )}

              {/* Small next-photo control — swipes and the thumbnails still work. */}
              {listing.images.length > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveImage((p) => (p === listing.images.length - 1 ? 0 : p + 1))}
                  aria-label="Next photo"
                  className="absolute right-2 top-[42%] grid -translate-y-1/2 place-items-center text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] transition-transform active:scale-95"
                >
                  <ChevronRight className="h-[24px] w-[24px]" strokeWidth={2.6} />
                </button>
              )}
            </div>

            {/* Thumbnail strip with the photo counter sitting beside it, off the image. */}
            <div className="mt-3 flex items-center gap-2">
              {listing.images.length > 1 && (
                <div className="mx-auto flex min-w-0 gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {listing.images.map((url, idx) => (
                    <button
                      key={url}
                      onClick={() => setActiveImage(idx)}
                      aria-label={`Photo ${idx + 1}`}
                      className={`relative h-[44px] w-[64px] flex-shrink-0 overflow-hidden rounded-[12px] bg-white transition-all ${
                        idx === activeImage
                          ? 'shadow-[0_4px_10px_-6px_rgba(0,0,0,0.45)]'
                          : 'opacity-60'
                      }`}
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src={url}
                        alt=""
                        className={`h-full w-full object-cover ${idx === activeImage ? '' : 'blur-[0.7px]'}`}
                      />
                      {idx === activeImage && (
                        <span className="pointer-events-none absolute bottom-1 right-1 rounded-full bg-black/60 px-1.5 py-[2px] text-[9px] font-semibold leading-none text-white">
                          {idx + 1}/{listing.images.length}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {/* Single-photo listings get the counter here; with a strip, each
                  thumbnail carries its own n/total label. */}
              {listing.images.length === 1 && (
                <span className="ml-auto shrink-0 rounded-full border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1 text-[11px] font-bold leading-none tabular-nums text-[#0B1730]">
                  1 / 1
                </span>
              )}
            </div>
          </div>
        )}

        {/* Listing Details — inside the same unified card */}
        <div className="relative">
          <div className="px-0 pt-5 pb-8 sm:pt-7">
            {/* Card holding the title and every detail under it, down to the share row */}
            <div className={`relative z-10 -mx-4 rounded-[24px] bg-white px-4 pb-3 pt-2 transition-colors duration-200 sm:mx-0 sm:px-5`}>
            {/* Border overlay: keeps the sides and top, but hides the bottom corner border */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 bottom-8 z-20 rounded-t-[24px] border-x-[2px] border-t-[4px] transition-colors duration-200 ${cardScrolled ? 'border-black' : 'border-white'}`}
            />
            {/* Bottom border under the share / more buttons — same soft white border and shadow as the About tile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-8 rounded-b-[24px] border-x-[3px] border-b-[3px] border-white shadow-[0_4px_12px_rgba(20,40,80,0.06)]"
            />
            {/* Title + price */}
            <div className="relative w-full">

              <div className="mt-1 flex items-start gap-3">
                <div className="relative min-w-0 flex-1">
                  {/* Hidden copy at the base size: measures the real line count. */}
                  <span
                    ref={titleMeasureRef}
                    aria-hidden="true"
                    className="pointer-events-none invisible absolute inset-x-0 top-0 pl-1 text-[28px] font-bold leading-[1.12] tracking-[-0.025em] sm:text-[30px]"
                  >
                    {listing.category === 'jobs' ? 'Job ' : ''}
                    {listing.category === 'cleaning-services' && listing.title && listing.title.length > 60
                      ? `${listing.title.slice(0, 56)}${listing.title.slice(-4)}....`
                      : listing.title}
                  </span>
                  <div className="flex items-start gap-2">
                    <h2 className={`min-w-0 pl-1 font-bold leading-[1.12] tracking-[-0.025em] text-[#080D19] ${titleLines >= 2 ? 'text-[23px] sm:text-[25px]' : 'text-[28px] sm:text-[30px]'}`}>
                      {listing.category === 'jobs' && (
                        <span className="mr-2 inline-flex items-center rounded-full bg-[#EAF2FF] px-2.5 py-1 align-middle text-[11px] font-bold uppercase tracking-wide text-[#0866F5]">
                          Job
                        </span>
                      )}
                      {/* Cleaning listings can name a whole list of services, which overflows
                          a title line — a long one keeps its first words plus the last four
                          letters and a "...." marker. */}
                      {listing.category === 'cleaning-services' && listing.title && listing.title.length > 60
                        ? `${listing.title.slice(0, 56)}${listing.title.slice(-4)}....`
                        : listing.title}
                      {sellerProfile?.isProfileVerified && (
                        <span
                          className="ml-1 inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-[#0866F5] align-middle"
                          title="ID Verified"
                          aria-label="ID Verified"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" className="h-[9px] w-[9px] text-white" aria-hidden="true">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </span>
                      )}
                    </h2>
                  </div>
                </div>

                <div className="w-px shrink-0 self-stretch bg-[#E2E8F0]" />

                {/* A three-line title drops the price to the second line. */}
                <div className={`flex max-w-[46%] shrink-0 flex-col items-end text-right ${titleLines >= 3 ? 'mt-[26px] sm:mt-[28px]' : ''}`}>
                  {(listing as any).priceType === 'discussion' && (
                    <span className="mb-0.5 flex items-center gap-1 self-center text-[#64748B]">
                      <IndianRupee className="h-[11px] w-[11px]" strokeWidth={2.4} aria-hidden="true" />
                      <span className="text-[9px] font-bold uppercase tracking-[0.06em]">{usesSalaryWording(listing.category, (listing as any).categories, (listing as any).details?.subcategory, (listing as any).details) ? 'Salary Offered' : 'Price'}</span>
                    </span>
                  )}
                  <p className={`${(listing as any).priceType === 'discussion' ? 'text-[15px]' : 'text-[29px]'} font-['Inter',sans-serif] font-extrabold leading-[1.05] tracking-[-0.035em] text-[#080D19]`}>
                    {(listing as any).priceType === 'discussion' ? 'Open to discussion' : formatPrice(listing)}
                  </p>
                </div>
              </div>
              {/* Location — centred under the title and the amount, with the pin. */}
              {listing.location && (
                <div className="mt-4 flex w-full items-center gap-2 rounded-[16px] border-[3px] border-white bg-[#F7FAFC] px-2.5 py-2 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#DC2626] text-white">
                    <MapPin className="h-[13px] w-[13px]" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <p className="min-w-0 flex-1 break-words text-left text-[11.5px] font-semibold leading-[1.35] text-[#0B1730]">{listing.location}</p>
                </div>
              )}
              {/* Every selected cleaning type, so nothing is lost when the title is
                  shortened. */}
              {listing.category === 'cleaning-services' && (() => {
                const types = String(((listing.details || {}) as Record<string, unknown>).cleaningTypes || '')
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean);
                if (types.length === 0) return null;
                return (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {types.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center rounded-full border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#3B4A63]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                );
              })()}
              {deadlineMs != null && !deadlinePassed && (
                <div className="mt-2 flex w-full items-center gap-2 rounded-[16px] border-[3px] border-white bg-[#991B1B] px-2.5 py-2 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-[#991B1B]">
                    <Clock className="h-[13px] w-[13px]" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <p className="min-w-0 flex-1 break-words text-left text-[11.5px] font-semibold leading-[1.35] text-white">Expires in {formatRemaining(deadlineMs - nowMs)}</p>
                </div>
              )}
            </div>


            {/* Detailed information — every remaining spec as a card */}
            {(() => {
              const detailLabels: Record<string, string> = {
                transmission: 'Transmission',
                fuel: 'Fuel type',
                year: 'Year of manufacture',
                kmsDriven: 'KM driven',
                ownership: '',
                accidentHistory: 'Accident history',
                registrationState: 'Registration',
                vehicleType: 'Type',
                variant: 'Variant',
                brand: 'Brand',
                mobileBrand: 'Brand',
                model: 'Model',
                processor: 'Processor',
                ram: 'RAM',
                memory: 'Memory',
                storage: 'Storage',
                warranty: 'Warranty',
                facing: 'Facing',
                furnishing: 'Furnishing',
                sneakerBrand: 'Brand',
                sneakerAudience: '',
                sneakerModel: 'Model',
                sneakerSize: 'Size',
                salaryPeriod: 'Salary',
                education: 'Education',
                stream: 'Stream',
                experience: 'Experience required',
                cleaningTypes: 'Cleaning',
                bicycleFrames: 'Frames',
                bicycleParts: 'Parts',
                bicycleAccessories: 'Accessories',
                bicycleStorage: 'Storage',
                bicycleRepair: 'Repair',
                jobType: 'Job type',
                workMode: 'Work mode',
                skills: 'Skills required',
                serviceMode: 'Service mode',
                repairType: 'Service type',
                accommodationType: 'Stay type',
                petFriendly: 'Pet friendly',
                productCondition: 'Condition',
                visibleDamage: 'Visible damage',
                damageType: 'Damage',
                damageSeverity: 'Severity',
                functionalStatus: 'Working',
                thriftGender: 'For',
                thriftType: 'Type',
                thriftItem: 'Item',
                thriftSize: 'Size',
                diecastType: 'Die-cast type',
                departureDate: 'Departure',
                arrivalDate: 'Return',
                studyAbroadCountry: 'Country preference',
              };
              // The leading specs (year, fuel, transmission…) join the same chip grid
              // as the rest, so every row has a chip on the left and on the right.
              const allDetailEntries = Object.entries(listing.details || {}).filter(([, v]) => !!v);
              const overviewOrder: Array<[string, string]> = [
                ['year', 'Year'],
                ['fuel', 'Fuel Type'],
                ['fuelType', 'Fuel Type'],
                ['transmission', 'Transmission'],
                ['kmsDriven', 'KM Driven'],
                ['houseBhk', 'BHK'],
                ['builtUpArea', 'Area'],
                ['houseArea', 'Area'],
                ['salaryPeriod', 'Salary'],
                ['experience', 'Experience'],
              ];
              const overviewPick: Array<{ key: string; label: string; value: string }> = [];
              for (const [key, label] of overviewOrder) {
                if (overviewPick.length >= 3) break;
                const entry = allDetailEntries.find(([k]) => k === key);
                if (!entry) continue;
                if (overviewPick.some((p) => p.label === label)) continue;
                overviewPick.push({ key, label, value: String(entry[1]) });
              }
              const overviewKeys = overviewPick.map((p) => p.key);
              const entries = Object.entries(listing.details || {}).filter(
                ([key, val]) => !!val && !key.includes('Area') && !['listingFor', 'houseBhk', 'cleaningTypes'].includes(key) && !overviewKeys.includes(key),
              );
              const cards = entries.map(([key, val], i) => {
                const label = key in detailLabels ? detailLabels[key] : '';
                const brandLogo = key === 'sneakerBrand' ? getSneakerBrandLogoUrl(String(val))
                  : key === 'mobileBrand' || (key === 'brand' && ['mobiles', 'laptops'].includes(listing.category || '')) ? getMobileBrandLogoUrl(String(val))
                  // Audio & Headphones picks resolve to their own brand marks.
                  : key === 'brand' && listing.category === 'audio-headphones' ? getAudioBrandLogoUrl(String(val))
                  : key === 'brand' ? (listing.category === 'bike' ? getBikeBrandLogoUrl(String(val)) : getCarBrandLogoUrl(String(val))) : null;
                return {
                  key: `${key}-${i}`,
                  field: key,
                  // A brand speaks for itself — the logo replaces the label.
                  label: brandLogo ? '' : label,
                  value: key === 'departureDate' || key === 'arrivalDate'
                    ? new Date(String(val)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                    : key === 'studyAbroadCountry'
                    ? `${getCountryFlag(String(val))} ${String(val)}`.trim()
                    : key === 'petFriendly' ? (val === true || val === 'true' ? 'Yes' : 'No') : String(val),
                  brandLogo,
                };
              });
              const conditionCtx = ((listing as any).details || {}) as Record<string, unknown>;
              if (!listing.condition || !needsNewUsedCondition(listing.category, (listing as any).categories, conditionCtx.subcategory, conditionCtx)) {
                // no condition card for these categories — same rule as before
              } else {
                cards.unshift({
                  key: 'condition',
                  field: 'condition',
                  label: 'Condition',
                  value: listing.condition,
                  brandLogo: null,
                });
              }
              const posted = formatPostedDate(listing.createdAt);
              if (posted) {
                cards.push({ key: 'posted', field: 'posted', label: 'Posted on', value: posted, brandLogo: null });
              }
              // Leading specs lead the same grid, left and right.
              cards.unshift(
                ...overviewPick.map((p) => ({ key: `ov-${p.key}`, field: p.key, label: p.label, value: p.value, brandLogo: null })),
              );
              if (cards.length === 0) return null;
              return (
                <div className="mt-2 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                  {cards.map((card, index) => (
                    <div
                      key={card.key}
                      className={`flex min-h-[56px] items-center gap-2 rounded-[16px] border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1.5 shadow-[0_4px_12px_rgba(20,40,80,0.06)] ${cards.length % 2 === 1 && index === cards.length - 1 ? 'min-[360px]:col-span-2 min-[360px]:w-[calc(50%-0.25rem)] min-[360px]:justify-self-center' : ''}`}
                    >
                      <span
                        className={`grid shrink-0 place-items-center rounded-full ${card.brandLogo ? 'h-9 w-9 bg-white ring-1 ring-inset ring-[#E5EAF2]' : 'h-6 w-6 bg-[#DC2626] text-white'}`}
                      >
                        {card.brandLogo ? (
                          <img decoding="async" loading="lazy" src={card.brandLogo} alt="" className="h-6 w-auto max-w-[30px] object-contain" />
                        ) : (
                          <SpecGlyph field={card.field} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        {card.label && (
                          <p className="text-[9.5px] font-semibold leading-[1.2] text-[#0B1730]">{card.label}</p>
                        )}
                        <p className="break-words text-[11.5px] font-medium leading-[1.25] text-[#080D19]">{card.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Tags — kept as the listing entered them */}
            {listing.tags && listing.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {listing.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-full border-[3px] border-white bg-[#F7FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#3B4A63]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Description — the whole story, with Show More only when it's long */}
            {listing.description && (
              <div className="mt-3 flex min-h-[170px] flex-col justify-center rounded-[24px] border-[3px] border-white bg-[#F7FAFC] p-5 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                <div className="flex items-center gap-3">
                  <FileText className="h-[22px] w-[22px] shrink-0 text-[#0B1730]" strokeWidth={2} />
                  <h3 className="min-w-0 truncate font-jakarta text-[15px] font-extrabold leading-tight tracking-[-0.01em] text-[#080D19]">
                    About this {listing.title}
                  </h3>
                </div>
                <p
                  className={`mt-3.5 whitespace-pre-wrap break-words font-read text-[12px] font-semibold leading-[1.6] text-[#080D19] ${descOpen ? '' : 'line-clamp-4'}`}
                >
                  {(() => {
                    const lines = listing.description.split('\n');
                    return lines.map((line, i) => {
                      const m = line.match(/^(\s*)[•●\-*]\s+(.*)$/);
                      return (
                        <span key={i}>
                          {m ? (<><span className="-ml-[1em] inline-flex w-[1em] items-center justify-center align-middle"><span className="inline-block h-2 w-2 rounded-full bg-current" /></span>{m[2]}</>) : line}
                          {i < lines.length - 1 ? '\n' : ''}
                        </span>
                      );
                    });
                  })()}
                </p>
                {listing.description.length > 160 && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setDescOpen((v) => !v)}
                      aria-expanded={descOpen}
                      className="read-more-toggle inline-flex items-center gap-1 text-[14px] font-semibold text-[#0866F5]"
                    >
                      {descOpen ? 'Show Less' : 'Show More'}
                      <ChevronDown className={`h-4 w-4 transition-transform ${descOpen ? 'rotate-180' : ''}`} strokeWidth={2.2} />
                    </button>
                  </div>
                )}
              </div>
            )}

              {/* Posted by — seller's profile pic (or person icon) beside username / #userXXXX — matches the enquiry detail page */}
              <div className="mt-10 sm:mt-12 mb-4 flex items-center justify-end gap-1.5 pr-1">
                <button
                  type="button"
                  onClick={() => navigate(`/user/${listing.sellerId}`)}
                  aria-label="View seller's profile"
                  className="inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full transition-opacity hover:opacity-80 active:scale-[0.98]"
                >
                  <span className="w-9 h-9 rounded-full border-[1.5px] border-black overflow-hidden bg-white flex items-center justify-center flex-shrink-0">
                    {sellerProfile?.profilePicture ? (
                      <img loading="lazy" decoding="async" src={sellerProfile.profilePicture} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5 text-black" />
                    )}
                  </span>
                  <span className="min-w-0 truncate text-[9px] sm:text-[10px] font-semibold text-gray-900">
                    Posted by {sellerProfile?.username?.trim() || shortUserId(listing.sellerId)}
                  </span>
                </button>
              </div>

              <div className="w-full flex items-center justify-between mt-8 mb-6 gap-4">
                {isOwner && (
                  <span className="inline-flex items-center gap-1 text-[9px] font-black text-white bg-blue-600 border border-black rounded-full px-3 py-1">
                    <BadgeCheck className="h-3 w-3 text-white" />
                    Your Listing
                  </span>
                )}
                <div className="relative w-full flex flex-row-reverse items-center justify-between gap-2.5 sm:w-auto sm:flex-col sm:items-start sm:justify-start sm:mx-0 sm:ml-auto">
                  {/* Share & more-actions sit under the posted-by row. */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span aria-hidden="true" className="pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#34E27A] to-[#128C7E] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)]">
                      <WhatsAppIcon className="h-[9px] w-[9px] text-white" />
                    </span>
                    <span aria-hidden="true" className="pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)]">
                      <InstagramIcon className="h-[9px] w-[9px] text-white" />
                    </span>
                    <span aria-hidden="true" className="pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#3B8BFF] to-[#0B5ED7] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)]">
                      <FacebookIcon className="h-[9px] w-[9px] text-white" />
                    </span>
                    <span aria-hidden="true" className="pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B6B] to-[#C62828] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)]">
                      <Mail className="h-[9px] w-[9px] text-white" strokeWidth={2.4} />
                    </span>
                    <ShareButton
                      listing={listing}
                      className="[&>svg]:!h-[22px] [&>svg]:!w-[22px] [&>svg]:!text-white !text-white !bg-black hover:!bg-black !w-14 !h-14 !p-0 !rounded-full !border !border-black !shadow-[0_8px_20px_-8px_rgba(0,0,0,0.65)] active:!scale-95 !transition-all !duration-150 flex items-center justify-center touch-manipulation"
                    />
                  </div>
              {/* More actions — plain black dots beside the title */}
              <button
                ref={moreBtnRef}
                data-more-btn
                onClick={(e) => openMoreMenu(e.currentTarget.getBoundingClientRect())}
                aria-label="More actions"
                aria-expanded={moreMenuOpen}
                title="More"
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-[1.5px] border-black bg-white text-black transition-colors hover:bg-neutral-100 active:scale-95 touch-manipulation"
              >
                <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={2.2} />
              </button>
                  {/* Dim + blur the page behind the ⋯ menu, like the share popup */}
                  {moreMenuOpen && (
                    <div
                      data-more-menu-backdrop
                      className="fixed inset-0 z-[60] bg-black/20 backdrop-blur-[3px]"
                      onClick={() => setMoreMenuOpen(false)}
                      aria-hidden="true"
                    />
                  )}

                  {moreMenuOpen && moreMenuPos && createPortal(
                    <div
                      ref={moreMenuRef}
                      data-more-menu
                      style={{ position: 'fixed', top: moreMenuPos.top, left: moreMenuPos.left, zIndex: 9999, maxHeight: 'calc(100vh - 16px)' }}
                      className="w-48 overflow-y-auto rounded-2xl border-2 border-black bg-white py-1 shadow-[0_6px_0_0_rgba(0,0,0,0.25)]"
                    >
                      <button
                        onClick={() => { toggleSave(); setMoreMenuOpen(false); }}
                        aria-label={saved ? 'Remove from saved' : 'Save listing'}
                        className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left text-xs font-semibold text-black hover:bg-gray-50 border-b border-slate-200 transition-colors min-h-[44px]"
                      >
                        <Bookmark className={`h-4 w-4 flex-shrink-0 ${saved ? 'fill-black' : ''}`} />
                        {saved ? 'Remove from saved' : 'Save listing'}
                      </button>
                      <button
                        onClick={() => { setMoreMenuOpen(false); navigate('/sell/dashboard', { state: { from: location.pathname + location.search } }); }}
                        aria-label="Open seller panel"
                        className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left text-xs font-semibold text-black hover:bg-gray-50 border-b border-slate-200 transition-colors min-h-[44px]"
                      >
                        <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
                        Panel
                      </button>
                      {isOwner && listing && (
                        <button
                          onClick={handleDeleteListing}
                          disabled={deletingListing}
                          aria-label="Delete listing"
                          className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left text-xs font-bold text-red-600 hover:bg-red-50 border-b border-slate-200 transition-colors min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="h-4 w-4 flex-shrink-0" />
                          {deletingListing ? 'Deleting…' : 'Delete listing'}
                        </button>
                      )}
                      {!isOwner && listing?.sellerId && (
                        <button
                          onClick={() => { setMoreMenuOpen(false); navigate(`/report-user/${listing.sellerId}?listingId=${listing.id}`); }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-3 text-left text-xs font-semibold text-black hover:bg-gray-50 transition-colors min-h-[44px]"
                        >
                          <Flag className="h-4 w-4 flex-shrink-0 text-red-600" />
                          Flag / Report
                        </button>
                      )}
                    </div>,
                    document.body
                  )}
                </div>
              </div>
            </div>
              {/* Message Seller — integrated inside the main card (not for the owner) */}
              {!isOwner && (chatUnlocked ? (
                <div className="mt-4 w-full space-y-2">
                  {listingHasNumber && (
                    <button
                      type="button"
                      onClick={handleCallClick}
                      className="relative w-full !h-14 !text-lg !font-black !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-2xl !border-[0.5px] !border-black !shadow-none active:!shadow-none !transition-colors !duration-150 touch-manipulation select-none flex items-center justify-center"
                    >
                      <Phone className="h-4 w-4 text-white mr-2" />
                      <span>Call Seller</span>
                    </button>
                  )}
                  <Button
                    variant="outline"
                    className="relative w-full !h-14 !text-lg !font-black !bg-emerald-700 hover:!bg-emerald-800 !text-white !rounded-2xl !border-[0.5px] !border-emerald-800 transition-colors duration-150"
                    onClick={() => setScamAlertPending({ action: 'chat' })}
                  >
                    <MessageSquare className="h-4 w-4 mr-2 relative z-10" />
                    <span className="relative z-10">Continue Messaging</span>
                  </Button>
                </div>
              ) : (
                <div id="message-seller">
                  <MessageSellerInline
                    offeredPrice={offeredPrice}
                    setOfferedPrice={setOfferedPrice}
                    message={message}
                    setMessage={setMessage}
                    isRecording={isRecording}
                    startRecording={startRecording}
                    stopRecording={stopRecording}
                    attachedFiles={attachedFiles}
                    attachedPreviews={attachedPreviews}
                    fileUploadProgresses={fileUploadProgresses}
                    uploadingMedia={uploadingMedia}
                    voiceUploadProgress={voiceUploadProgress}
                    voicePreviewUrl={voicePreviewUrl}
                    playPauseVoice={playPauseVoice}
                    clearVoice={clearVoice}
                    isPlayingVoice={isPlayingVoice}
                    voiceProgress={voiceProgress}
                    recordingTime={recordingTime}
                    fileInputRef={fileInputRef}
                    handleFileAttach={handleFileAttach}
                    removeAttachedFile={removeAttachedFile}
                    sending={sending}
                    user={user}
                    formatRecordingTime={formatRecordingTime}
                    submitResponse={submitResponse}
                    navigate={navigate}
                    listingId={listing.id}
                    callButton={listingHasNumber ? (
                      <button
                        type="button"
                        onClick={handleCallClick}
                        disabled={callingPayment}
                        aria-label={callingPayment ? 'Opening payment' : 'Call Seller'}
                        title={callingPayment ? 'Opening payment…' : 'Call Seller'}
                        className="relative !h-14 !w-14 !p-0 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-full !border-[0.5px] !border-black !shadow-none active:!shadow-none !transition-colors !duration-150 disabled:!opacity-50 touch-manipulation select-none flex items-center justify-center"
                      >
                        <Phone className="h-5 w-5 text-white" />
                      </button>
                    ) : null}
                  />
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* Buyer Responses (Owner Only) */}
        {isOwner && (() => {
          const totalPages = Math.ceil(responses.length / RESPONSES_PER_PAGE);
          const pagedResponses = responses.slice(responsePage * RESPONSES_PER_PAGE, (responsePage + 1) * RESPONSES_PER_PAGE);
          return (
          <div className="border-[0.5px] border-black/40 rounded-2xl overflow-hidden">
            <div className="bg-black p-3">
              <div className="flex items-center gap-2">
                <UserCircle className="h-4 w-4 text-white" />
                <h3 className="text-sm font-bold font-chip text-white">Buyer Responses ({responses.length})</h3>
              </div>
            </div>
            <div className="p-4 space-y-2">
              {responses.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-6">No responses yet.</p>
              )}
              {pagedResponses.map((r) => (
                <Link
                  key={r.id}
                  to={`/sell/listing/${listing?.id}/chat/${r.buyerId}`}
                  id={`response-${r.buyerId}`}
                  className={`block rounded-2xl p-3 !border-[1.5px] !border-black !shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] !transition-all !duration-150 hover:bg-gray-50 touch-manipulation select-none ${r.buyerId === targetBuyerId ? 'bg-yellow-50' : 'bg-white'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold font-chip text-gray-400 uppercase">{r.buyerName || 'Buyer'}</p>
                      {r.type === 'connect' ? (
                        <p className="text-xs font-chip font-bold text-green-600 mt-0.5">Interested</p>
                      ) : (
                        <p className="text-xs font-chip text-gray-700 line-clamp-2 mt-0.5">{r.message}</p>
                      )}
                      {r.offeredPrice != null && (
                        <span className="inline-flex items-center gap-0.5 text-sm font-bold font-chip text-black mt-1.5">
                          <IndianRupee className="h-3.5 w-3.5" />{r.offeredPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <span className="flex-shrink-0 mt-3 w-7 h-7 bg-green-600 rounded-lg flex items-center justify-center"><MessageSquare className="h-3.5 w-3.5 text-white" /></span>
                  </div>
                </Link>
              ))}
              {/* Prev / Next pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setResponsePage(p => Math.max(0, p - 1))}
                    disabled={responsePage === 0}
                    className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-black disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
                  >
                    <ChevronLeft className="h-3 w-3" /> Prev
                  </button>
                  <span className="text-[10px] font-bold text-gray-500">{responsePage + 1} / {totalPages}</span>
                  <button
                    onClick={() => setResponsePage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={responsePage >= totalPages - 1}
                    className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-black disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
                  >
                    Next <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
          );
        })()}


      </div>


      {/* Full-screen image viewer */}
      {showAllImages && listing.images && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <div className="flex items-center justify-between p-3">
            <p className="text-white text-xs font-medium">
              {activeImage + 1} / {listing.images.length}
            </p>
            <button
              onClick={closeImageViewer}
              className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center"
            >
              <X className="h-4 w-4 text-white" />
            </button>
          </div>
          <div
            className="flex-1 flex items-center justify-center px-4 touch-pan-y"
            onTouchStart={handleViewerTouchStart}
            onTouchEnd={handleViewerTouchEnd}
          >
            <button
              onClick={() => setActiveImage((prev) => (prev === 0 ? listing.images.length - 1 : prev - 1))}
              className="absolute left-3 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"
            >
              <ChevronLeft className="h-5 w-5 text-white" />
            </button>
            <img loading="lazy" decoding="async" src={listing.images[activeImage]}
              alt={listing.title}
              className="max-w-full max-h-full object-contain"
            />
            <button
              onClick={() => setActiveImage((prev) => (prev === listing.images.length - 1 ? 0 : prev + 1))}
              className="absolute right-3 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"
            >
              <ChevronRight className="h-5 w-5 text-white" />
            </button>
          </div>
        </div>
      )}
    </SellShell>
  );
}

/* Integrated Message Seller — Your Price, Chat with Seller, Connect (inside main card, under save/flag/share) */
function MessageSellerInline({
  offeredPrice, setOfferedPrice, message, setMessage,
  isRecording, startRecording, stopRecording,
  attachedFiles, attachedPreviews, fileUploadProgresses,
  uploadingMedia, voiceUploadProgress,
  voicePreviewUrl, playPauseVoice, clearVoice, isPlayingVoice, voiceProgress,
  recordingTime, fileInputRef, handleFileAttach, removeAttachedFile,
  sending, user, submitResponse, navigate, listingId, callButton, formatRecordingTime,
}: any) {
  // On a phone the card floats above the bottom nav while its own place is off
  // screen, and sits back in the page when the buyer scrolls to that place.
  const [scrolled, setScrolled] = useState(false);
  // True while the card's own slot is on screen, so the card sits in the page
  // instead of floating. The slot marker keeps the place measurable even when
  // the card itself is pinned.
  const [inSlot, setInSlot] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  // Height kept at the card's place while the card is pinned, so the page
  // does not jump when it lifts off.
  const [slotHeight, setSlotHeight] = useState(0);
  // Plays the rise animation only when the card pins while its own place is
  // off screen. At the landing line it swaps over silently so it never jumps.
  const [pinAnim, setPinAnim] = useState(false);
  const inSlotRef = useRef(false);
  const scrolledRef = useRef(false);
  // Long press on the play button asks before deleting the recorded note.
  const [showDeleteVoice, setShowDeleteVoice] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const holdFired = useRef(false);
  const startHold = () => {
    holdFired.current = false;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      holdFired.current = true;
      setShowDeleteVoice(true);
    }, 550);
  };
  const cancelHold = () => {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };
  useEffect(() => {
    let rafId = 0;
    let lastHeight = 0;
    const update = () => {
      rafId = 0;
      const scrolledNext = window.scrollY > 40;
      const el = slotRef.current;
      const card = cardRef.current;
      // Read layout before any writes, once per animation frame.
      const h = card?.offsetHeight ?? 0;
      const vh = window.innerHeight;
      let top = 0;
      if (el) {
        top = el.getBoundingClientRect().top;
        // Top edge of the floating card. When the card's own place reaches
        // this line, the in-page position equals the floating position, so the
        // swap between the two happens at the same pixel — no jump, no flicker.
        const landLine = vh - 64 - (h || lastHeight || 0);
        let nextInSlot = inSlotRef.current;
        if (nextInSlot) {
          if (top < 0 || top > landLine + 4) nextInSlot = false;
        } else if (top >= 0 && top <= landLine - 4) {
          nextInSlot = true;
        }
        if (nextInSlot !== inSlotRef.current) {
          inSlotRef.current = nextInSlot;
          setInSlot(nextInSlot);
          // Rise in only when the place is off screen (below or above).
          if (!nextInSlot) setPinAnim(top < 0 || top > vh);
        }
      }
      if (scrolledNext !== scrolledRef.current) {
        scrolledRef.current = scrolledNext;
        setScrolled(scrolledNext);
        // First lift-off: play the rise animation only if the card's place is
        // off screen. Within the landing zone it appears in place directly.
        if (scrolledNext && !inSlotRef.current) setPinAnim(top < 0 || top > vh);
      }
      if (h && h !== lastHeight) {
        lastHeight = h;
        setSlotHeight(h);
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  const pinned = scrolled && !inSlot;
  // Without a call button the chat box shrinks and sits beside the message
  // button, so the card keeps one row instead of two.
  const hasCall = Boolean(callButton);
  return (
    <div className="mt-4 space-y-4">
      {/* Divider — tiny app icons, hidden from view (invisible) so the layout keeps its spacing */}
      <div className="mb-2 sm:mb-3 flex justify-center invisible" aria-hidden="true">
        {Array.from({ length: 2 }).flatMap((_, rep) =>
          [Sparkles, CheckCircle, BadgeCheck, IndianRupee, MessageSquare, MessageCircle, Phone, MapPin, Calendar, Fuel, Bookmark, Flag, UserCircle].map((Icon, i) => (
            <Icon
              key={rep * 13 + i}
              className="h-2 w-2 shrink-0"
              fill="black"
              stroke="black"
              strokeWidth={3.25}
            />
          ))
        )}
      </div>
      {/* Inputs, message box and call button sit inside one padded block, so
          none of them touch the card borders. */}
      {/* Zero-height marker that holds the card's place in the page */}
      <div ref={slotRef} aria-hidden="true" className="h-0" />
      {/* Holds the card's height in the page while it floats, so nothing jumps */}
      {pinned && <div aria-hidden="true" style={{ height: slotHeight }} />}
      {/* Same soft card as the Description tile above it. */}
      <div
        ref={cardRef}
        className={`space-y-3 px-4 pb-4 pt-3 rounded-[24px] bg-white border border-[#C6D0E0] ${pinned ? `max-lg:fixed max-lg:inset-x-3 max-lg:bottom-[64px] max-lg:z-40 max-lg:mx-auto max-lg:max-w-[520px] ${pinAnim ? 'connect-footer-in' : ''}` : ''}`}>
      <div className="text-left mb-1 sm:mb-2">
        <h3 className="text-xs sm:text-sm lg:text-base font-bold tracking-tight leading-none font-heading text-black">
          <span className="flex items-center justify-start gap-1.5 sm:gap-2 whitespace-nowrap">
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-blue-600 shrink-0"><Phone className="w-2 h-2 text-white" strokeWidth={2.5} /></span>
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-emerald-600 shrink-0"><MessageSquare className="w-2 h-2 text-white" strokeWidth={2.5} /></span>
            <span>Connect Seller</span>
          </span>
        </h3>
      </div>
      <div className={hasCall ? 'space-y-3' : 'flex items-start gap-2'}>
      <div className={hasCall ? '' : 'flex-1 min-w-0'}>
        {/* Label removed from view but kept in place, so the box does not move up. */}
        <Label className="invisible text-[7px] font-semibold text-gray-500 uppercase mb-1 mt-2 block" aria-hidden="true">Chat with Seller</Label>
        <div className="relative">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message to the seller…"
            maxLength={250}
            rows={hasCall ? 3 : 1}
            style={{
              paddingRight: voicePreviewUrl ? 104 : 80,
              ...(hasCall ? {} : { minHeight: '52px', height: '52px' }),
            }}
            className="text-sm rounded-[12px] min-h-[92px] w-full font-medium bg-gray-300 border-0 border-none shadow-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:bg-gray-300 transition-colors duration-200 min-touch pr-20 touch-manipulation p-3 placeholder:text-gray-500 placeholder:font-semibold placeholder:text-[11px] text-slate-900 resize-none"
          />
          {/* Voice & Attach icons — right side. A recorded note adds its round
              play button to this same row, left of the mic, so nothing overlaps. */}
          {/* Long press on the play button asks to delete the note */}
          {showDeleteVoice && (
            <div className="absolute bottom-12 right-2 z-30 w-56 rounded-xl border border-[#E0E7F0] bg-white p-3 shadow-[0_10px_24px_rgba(20,40,80,0.18)]">
              <p className="mb-2 text-[11px] font-semibold text-black">Delete this voice note?</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { clearVoice(); setShowDeleteVoice(false); }}
                  className="h-9 flex-1 rounded-lg bg-red-600 text-[11px] font-bold text-white"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteVoice(false)}
                  className="h-9 flex-1 rounded-lg bg-gray-100 text-[11px] font-bold text-black"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            {voicePreviewUrl && (
              <button
                type="button"
                onClick={() => {
                  if (holdFired.current) { holdFired.current = false; return; }
                  playPauseVoice();
                }}
                onTouchStart={startHold}
                onTouchEnd={cancelHold}
                onTouchCancel={cancelHold}
                onTouchMove={cancelHold}
                onMouseDown={startHold}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onContextMenu={(e) => e.preventDefault()}
                aria-label={isPlayingVoice ? 'Pause voice note' : 'Play voice note'}
                title={`Voice note (${formatRecordingTime(recordingTime)})`}
                className="relative mr-1 flex !h-6 !w-6 !min-h-0 !min-w-0 shrink-0 select-none items-center justify-center rounded-full bg-black text-white touch-manipulation"
              >
                {/* Green ring shows how much of the note has played */}
                <svg viewBox="0 0 36 36" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={`${(Number(voiceProgress) || 0) * 1.0053} 100.53`}
                  />
                </svg>
                {isPlayingVoice ? <Pause className="relative z-[1] h-2.5 w-2.5" /> : <Play className="relative z-[1] h-2.5 w-2.5 ml-[1px]" />}
              </button>
            )}
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              title={isRecording ? 'Stop recording' : 'Record voice message'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'text-black hover:bg-gray-100'}`}
            >
              <Mic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={attachedFiles.length >= 5}
              title={`Attach files (${attachedFiles.length}/5)`}
              className="w-8 h-8 rounded-full flex items-center justify-center text-black hover:bg-gray-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple={attachedFiles.length < 4}
            accept="image/*,application/pdf,.doc,.docx"
            className="hidden"
            onChange={handleFileAttach}
          />
        </div>
        {/* The recorded note shows only as the round play button inside the box;
            this slim line just reports the upload while it runs. */}
        {voicePreviewUrl && uploadingMedia && voiceUploadProgress > 0 && voiceUploadProgress < 100 && (
          <div className="mt-1 w-full bg-gray-200 rounded-full h-1">
            <div className="bg-black h-1 rounded-full transition-all duration-200" style={{ width: `${voiceUploadProgress}%` }} />
          </div>
        )}
        {/* Attached file previews — up to five thumbnails always sit in one
            row, so a full set never wraps and never pushes the buttons. */}
        {attachedFiles.length > 0 && (
          <div className="mt-2 flex justify-center gap-1">
            {attachedFiles.map((f: File, i: number) => (
              <div key={i} className="relative group flex w-[18%] max-w-14 flex-col items-center justify-start">
                {attachedPreviews[i] ? (
                  <img loading="lazy" decoding="async" src={attachedPreviews[i]} alt={f.name} className="w-full aspect-square object-cover rounded-lg border border-black/10" />
                ) : (
                  <div className="w-full aspect-square rounded-lg border border-black/10 bg-gray-50 flex items-center justify-center">
                    <span className="text-[8px] font-bold text-gray-500 text-center px-1 truncate w-full">{f.name.split('.').pop()?.toUpperCase()}</span>
                  </div>
                )}
                {uploadingMedia && fileUploadProgresses[i] !== undefined && fileUploadProgresses[i] < 100 && (
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-0.5">
                    <div className="bg-black h-1 rounded-full transition-all duration-200" style={{ width: `${fileUploadProgresses[i]}%` }} />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachedFile(i)}
                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[8px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                >✕</button>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Call on the left, message on the right — both round, icon only */}
      <div className={hasCall ? 'flex items-center justify-center gap-6' : 'flex shrink-0 items-center pt-[22px]'}>
        {/* Message-only listings put the button beside the chat box */}
        {callButton}
        <Button
          variant="outline"
          aria-label={user ? (sending ? 'Sending message' : 'Send message') : 'Sign in to message'}
          title={user ? (sending ? 'Sending…' : 'Message') : 'Sign in to message'}
          className="relative !h-14 !w-14 !p-0 !bg-emerald-700 hover:!bg-emerald-800 !text-white !rounded-full !border-0 !overflow-hidden transition-all !duration-200 !shadow-none hover:!shadow-none active:!shadow-none disabled:!opacity-50 disabled:!cursor-not-allowed disabled:!translate-y-0 touch-manipulation select-none flex items-center justify-center"
          onClick={() => { if (user) { submitResponse(); } else { sessionStorage.setItem('returnAfterSignIn', window.location.pathname + '#message-seller'); navigate('/signin'); } }}
          disabled={sending}
        >
          <Send className="h-5 w-5 relative z-10" />
        </Button>
      </div>
      </div>
      </div>
    </div>
  );
}
