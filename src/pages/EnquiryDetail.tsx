import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ACCOMMODATION_SUBTYPES } from '@/constants/categories';
import { Separator } from '@/components/ui/separator';
import { LoadingAnimation } from '@/components/LoadingAnimation';
import { withTimeout } from '@/lib/firestoreSafe';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  DollarSign, 
  Tag, 
  Clock, 
  User, 
  Shield, 
  MessageSquare,
  Share2,
  Crown,
  CheckCircle,
  AlertTriangle,
  IndianRupee,
  Bookmark,
  ImageIcon,
  FileText,
  Flag,
  Fuel,
  Search,
  MessageCircle,
  Mail,
  ChevronRight,
  MoreHorizontal,
  Check,
  Dog,
  Home,
  Users,
  Ruler,
  Briefcase,
  GraduationCap,
  PawPrint,
  HardDrive,
  Award,
  Sparkles,
  Settings2,
  Building2,
  Wifi,
  Utensils,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { shortUserId } from '@/lib/userDisplayName';
import ShareMenu from '@/components/ShareMenu';
import { WhatsAppIcon, InstagramIcon, FacebookIcon } from '@/components/BrandIcons';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/firebase';
import { doc, getDoc, updateDoc, increment, arrayUnion, arrayRemove, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import CountdownTimer from '@/components/CountdownTimer';
import { getCarBrandLogoUrl } from '@/lib/carBrandLogos';
import { getMobileBrandLogoUrl } from '@/lib/mobileBrandLogos';
import { getSneakerBrandLogoUrl } from '@/lib/sneakerBrandLogos';
import { getAudioBrandLogoUrl } from '@/lib/audioBrandLogos';
import PaymentPlanSelector from '@/components/PaymentPlanSelector';
import ImageLightbox from '@/components/ImageLightbox';
import EnquiryLocationMap from '@/components/EnquiryLocationMap';
import { getCountryFlag } from '@/lib/countryFlag';
import { usesSalaryWording } from '@/lib/salaryWording';
import { CATEGORY_TILE_IMAGES } from '@/constants/categoryTileImages';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PAYMENT_PLANS, getUpgradeOptions } from '@/config/paymentPlans';
import { buildEnquiryShareText, buildWantedCard, buildRegionalEnquiryPoster, wantedPhoto, travelRouteEnds } from '@/lib/enquiryShare';
import { format } from 'date-fns';
import { isDefaultPinAddress, searchPlaces } from '@/lib/reverseGeocode';

interface Enquiry {
  id: string;
  title: string;
  description: string;
  category: string;
  categories: string[];
  budget: number;
  /** True when the buyer selected "Open to discussion" instead of a specific budget */
  budgetOpenToDiscussion?: boolean;
  location: string;
  fromLocation?: string;
  toLocation?: string;
  /** Map point the poster picked (PostEnquiry saves `mapAddress` alongside the address text). */
  mapAddress?: {
    latitude: number;
    longitude: number;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    formatted_address?: string | null;
  } | null;
  latitude?: number | null;
  longitude?: number | null;
  formatted_address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  deadline: any;
  status: 'pending' | 'live' | 'rejected' | 'completed';
  createdAt: any;
  userId: string;
  responses: number;
  likes: number;
  shares: number;
  views: number;
  userLikes: string[];
  isPremium: boolean;
  isUrgent: boolean;
  notes?: string;
  adminNotes?: string;
  approvedAt?: any;
  approvedBy?: string;
  approvalMethod?: string;
  aiNotes?: string;
  userProfileVerified?: boolean;
  isIdentityVerified?: boolean;
  selectedPlanId?: string;
  referenceImages?: string[];
  idFrontImage?: string;
  idBackImage?: string;
  isProfileVerified?: boolean;
  userVerified?: boolean;
  details?: { brand?: string; year?: string; variant?: string; transmission?: string; fuelType?: string; mobileBrand?: string; mobileModel?: string; ram?: string; memory?: string; jobDirection?: string; skills?: string; experience?: string; jobType?: string; workMode?: string; education?: string; stream?: string; listingType?: string; landArea?: string; builtUpArea?: string; houseArea?: string; houseBhk?: string; subcategory?: string; studyAbroadCountry?: string; diecastType?: string; petBreed?: string; petTraining?: string; bloodGroup?: string; laptopBrand?: string; laptopModel?: string; laptopProcessor?: string; laptopStorage?: string; cameraBrand?: string; cameraModel?: string; audioBrand?: string; audioModel?: string; sneakerBrand?: string; sneakerAudience?: string; sneakerModel?: string; sneakerSize?: string; fromLocation?: string; toLocation?: string; departureDate?: string; arrivalDate?: string; fromMapAddress?: { latitude?: number | null; longitude?: number | null; city?: string | null; state?: string | null; country?: string | null; formatted_address?: string | null } | null; toMapAddress?: { latitude?: number | null; longitude?: number | null; city?: string | null; state?: string | null; country?: string | null; formatted_address?: string | null } | null } | null;
}

interface UserProfile {
  displayName: string;
  email: string;
  isVerified: boolean;
  isProfileVerified?: boolean;
  trustBadge?: boolean;
  isIdentityVerified?: boolean;
  profilePicture?: string;
  location?: string;
  joinedAt: any;
}

// Helper to get visible responses for premium logic
function getVisibleResponses(enquiry: Enquiry | null, user: any, responses: any[]) {
  if (!enquiry || !user) return [];
  if (user.uid === enquiry.userId) {
    // Get the selected plan for this enquiry
    const selectedPlanId = enquiry.selectedPlanId || 'free';
    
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
      return responses;
    }
    
    // Return limited responses based on plan
    return responses.slice(0, responseLimit);
  }
  return responses.filter(r => r.sellerId === user.uid);
}

const EnquiryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);
  const [savedEnquiries, setSavedEnquiries] = useState<string[]>([]);
  const [showPaymentSelector, setShowPaymentSelector] = useState(false);
  // The Connect block stays fixed above the bottom nav on a phone. It never
  // returns into the page flow.
  const [connectCardHeight, setConnectCardHeight] = useState(0);
  // The Connect card only lifts above the footer after a small scroll.
  const [connectScrolled, setConnectScrolled] = useState(false);

  // The card stops floating once the site footer comes into view.
  const [connectAtFooter, setConnectAtFooter] = useState(false);
  // Swiping the floating card left shrinks it to a round blue button.
  const [connectCollapsed, setConnectCollapsed] = useState(false);
  const connectTouchX = useRef(0);
  const connectCardRef = useRef<HTMLDivElement | null>(null);
  // Marker for the card's own place in the page, just under "Posted by".
  const connectSlotRef = useRef<HTMLDivElement | null>(null);
  // Keeps the float/land switch from flickering near the threshold.
  const connectAtFooterRef = useRef(false);
  // Keeps the lift/drop switch from flickering on a small scroll bounce.
  const connectScrolledRef = useRef(false);
  // Phone check, so the Connect card can be locked above the footer with a
  // plain inline position (no page ancestor can affect it).
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = () => setIsPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // The black header stays put while the detail card scrolls over it, so this
  // page needs the page's own scrollport to drive position: sticky.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('listing-sticky-scroll');
    return () => root.classList.remove('listing-sticky-scroll');
  }, []);
  // Full-location popup — opened from the Location card below the description
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  // Fallback point for enquiries posted before map coordinates were stored —
  // resolved from the address text so every enquiry can show a real map.
  const [geocodedMapPoint, setGeocodedMapPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  // Poster's profile — powers the "Posted by" line (username, else #userXXXX)
  const [posterProfile, setPosterProfile] = useState<any>(null);
  // Full-screen image currently open (reference image tapped by the viewer)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadEnquiryDetails();
  }, [id]);

  // Live listener on the poster's userProfiles doc for the "Posted by" line —
  // a profile picture uploaded moments ago shows up without a page refresh.
  useEffect(() => {
    if (!enquiry?.userId) return;
    const unsubscribe = onSnapshot(
      doc(db, 'userProfiles', enquiry.userId),
      (snap) => setPosterProfile(snap.exists() ? snap.data() : null),
      () => {} // listener errors are non-fatal — falls back to the person icon
    );
    return unsubscribe;
  }, [enquiry?.userId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Coming back from sign-in via the Connect (Buyer) button: open the page
  // scrolled down to that button instead of the top.
  useEffect(() => {
    if (!user) return;
    if (window.location.hash !== '#connect-buyer') return;
    const timer = setTimeout(() => {
      const el = document.getElementById('connect-buyer');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 600);
    return () => clearTimeout(timer);
  }, [user, enquiry]);

  // Update meta tags for social sharing when enquiry loads
  useEffect(() => {
    if (!enquiry) return;

    const url = `${window.location.origin}/enquiry/${enquiry.id}`;
    const title = `${enquiry.title} | Enqir.in`;
    const description = enquiry.description || 'View this enquiry on Enqir.in - AI-powered demand-driven marketplace';
    
    // Use enquiry's first reference image if available, otherwise use enqir.in default og-image
    // ALWAYS use enqir.in domain for og-image to ensure correct branding (never lovable)
    let image = '';
    if (enquiry.referenceImages && enquiry.referenceImages.length > 0) {
      image = enquiry.referenceImages[0];
    } else {
      // Always use enqir.in domain for default og-image (black and white branding)
      // This ensures no lovable branding appears, even on localhost
      image = 'https://enqir.in/og-image.png';
    }

    // Update or create meta tags
    const updateMetaTag = (property: string, content: string, isProperty = true) => {
      const selector = isProperty ? `meta[property="${property}"]` : `meta[name="${property}"]`;
      let meta = document.querySelector(selector) as HTMLMetaElement;
      if (!meta) {
        meta = document.createElement('meta');
        if (isProperty) {
          meta.setAttribute('property', property);
        } else {
          meta.setAttribute('name', property);
        }
        document.head.appendChild(meta);
      }
      if (content) {
        meta.setAttribute('content', content);
      } else {
        // Remove meta tag if content is empty
        meta.remove();
      }
    };

    // Update Open Graph tags
    updateMetaTag('og:title', title);
    updateMetaTag('og:description', description);
    updateMetaTag('og:url', url);
    updateMetaTag('og:type', 'website');
    updateMetaTag('og:site_name', 'Enqir.in');
    // Always set og:image - use enquiry image if available, otherwise use enqir.in default
    updateMetaTag('og:image', image);
    updateMetaTag('og:image:width', '1200');
    updateMetaTag('og:image:height', '630');
    updateMetaTag('og:image:alt', enquiry.referenceImages && enquiry.referenceImages.length > 0 ? enquiry.title : 'Enqir.in - AI-powered demand-driven marketplace');

    // Update Twitter tags
    updateMetaTag('twitter:card', 'summary_large_image', false);
    updateMetaTag('twitter:title', title, false);
    updateMetaTag('twitter:description', description, false);
    updateMetaTag('twitter:image', image, false);

    // Update page title
    document.title = title;

    // Cleanup function to restore default meta tags
    return () => {
      updateMetaTag('og:title', 'Enqir.in - AI-powered demand-driven marketplace');
      updateMetaTag('og:description', 'Connecting verified buyers and sellers through trusted, curated demand and supply.');
      updateMetaTag('og:url', window.location.origin);
      // Always use enqir.in domain for default og-image (never lovable)
      updateMetaTag('og:image', 'https://enqir.in/og-image.png');
      document.title = 'Enqir.in';
    };
  }, [enquiry]);

  // Load saved enquiries
  useEffect(() => {
    if (!user?.uid) return;

    const loadSavedEnquiries = async () => {
      try {
        const userProfile = await getDoc(doc(db, 'profiles', user.uid));
        if (userProfile.exists()) {
          const data = userProfile.data();
          setSavedEnquiries(data.savedEnquiries || []);
        }
      } catch (error) {
        console.error('Error loading saved enquiries:', error);
      }
    };

    loadSavedEnquiries();
  }, [user?.uid]);

  const loadEnquiryDetails = async () => {
    try {
      setLoading(true);
      
      // OPTIMIZATION: Fetch enquiry details first (required for everything else)
      const enquiryDoc = await withTimeout(getDoc(doc(db, 'enquiries', id!)), 12000, 'Enquiry read');
      if (!enquiryDoc.exists()) {
        toast({
          title: "Enquiry Not Found",
          description: "This enquiry may have been removed or doesn't exist.",
          variant: "destructive",
        });
        navigate('/enquiries');
        return;
      }

      const enquiryData = { id: enquiryDoc.id, ...enquiryDoc.data() } as Enquiry;
      setEnquiry(enquiryData);
      setCurrentPlan(enquiryData.selectedPlanId || 'free');

      // OPTIMIZATION: Run view count increment and user profile fetch in parallel (non-blocking)
      // Don't wait for these - let them complete in background
      const backgroundTasks = [];

      // View count increment (non-blocking)
      backgroundTasks.push(
        updateDoc(doc(db, 'enquiries', id!), {
          views: increment(1)
        }).catch((viewError) => {
        console.warn('Failed to increment view count:', viewError);
        // Don't show error to user for view count increment failure
        })
      );

      // Fetch user profile in parallel (non-blocking)
      if (enquiryData.userId) {
        backgroundTasks.push(
          (async () => {
            try {
        // Try 'userProfiles' first (same as EnquiryWall)
        let userDoc = await getDoc(doc(db, 'userProfiles', enquiryData.userId));
        if (!userDoc.exists()) {
          // Fallback to 'profiles' collection
          userDoc = await getDoc(doc(db, 'profiles', enquiryData.userId));
        }
        if (userDoc.exists()) {
          setUserProfile({ ...userDoc.data() } as UserProfile);
        }
            } catch (profileError) {
              console.warn('Failed to load user profile:', profileError);
              // Don't block page load if profile fails
            }
          })()
        );
      }

      // Fire all background tasks but don't wait for them
      Promise.all(backgroundTasks).catch(() => {
        // Silently handle any background task errors
      });

      // Page is ready to render immediately after enquiry data loads
      setLoading(false);

    } catch (error: any) {
      console.error('Error loading enquiry details:', error);
      
      // Handle specific error types
      if (error?.code === 'permission-denied') {
        toast({
          title: "Sign in for free to sell",
          description: "You already found the demand!",
          variant: "default",
          className: "bg-white border-black border-8 text-black shadow-lg max-w-sm mx-auto sm:max-w-md",
          action: (
            <button 
              onClick={() => {
                // Come back to this enquiry page after signing in.
                sessionStorage.setItem('returnAfterSignIn', window.location.pathname + window.location.search);
                navigate('/signin');
              }}
              className="bg-black hover:bg-gray-900 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
            >
              Sign In
            </button>
          ),
        });
      } else if (error?.code === 'not-found') {
        toast({
          title: "Enquiry Not Found",
          description: "This enquiry may have been removed or doesn't exist.",
          variant: "destructive",
        });
        navigate('/enquiries');
      } else {
        toast({
          title: "Error",
          description: "Failed to load enquiry details. Please try again.",
          variant: "destructive",
        });
      }
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !enquiry) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to save enquiries.",
        variant: "destructive",
      });
      return;
    }

    try {
      const userRef = doc(db, 'profiles', user.uid);
      const userDoc = await getDoc(userRef);
      
      // Toggle saved state
      if (savedEnquiries.includes(enquiry.id)) {
        // Remove from saved
        setSavedEnquiries(savedEnquiries.filter(id => id !== enquiry.id));
        
        // Update user's saved enquiries in Firestore
        if (userDoc.exists()) {
          await updateDoc(userRef, {
            savedEnquiries: arrayRemove(enquiry.id)
          });
        } else {
          await setDoc(userRef, {
            savedEnquiries: []
          });
        }
        
        toast({
          title: "Removed from Saved",
          description: "This enquiry has been removed from your saved list.",
        });
      } else {
        // Add to saved
        setSavedEnquiries([...savedEnquiries, enquiry.id]);
        
        // Update user's saved enquiries in Firestore
        if (userDoc.exists()) {
          await updateDoc(userRef, {
            savedEnquiries: arrayUnion(enquiry.id)
          });
        } else {
          await setDoc(userRef, {
            savedEnquiries: [enquiry.id]
          });
        }
        
        toast({
          title: "Saved!",
          description: "This enquiry has been saved to your list.",
        });
      }
    } catch (error) {
      console.error('Error updating save:', error);
      toast({
        title: "Error",
        description: "Failed to save enquiry. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRespond = () => {
    if (!user) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to respond to this enquiry.",
        variant: "destructive",
      });
      // After signing in, come back to this enquiry page, scrolled to this
      // Connect (Buyer) button.
      sessionStorage.setItem('returnAfterSignIn', window.location.pathname + window.location.search + '#connect-buyer');
      navigate('/signin');
      return;
    }

    setResponding(true);
    navigate(`/respond/${enquiry?.id}`);
  };

  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const shareBtnRef = useRef<HTMLButtonElement>(null);

  // Overflow (⋯) menu — holds Save & Flag under the share button
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreMenuOpen) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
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

  const openShareMenu = async (anchor?: HTMLElement | null) => {
    if (!enquiry) return;
    // The tile's share button anchors the same menu, so it opens under whichever
    // button was tapped instead of jumping back to the header's icon.
    if (anchor) shareBtnRef.current = anchor as HTMLButtonElement;
    // Keep the existing share-count behavior from the old direct-share flow
    try {
      await updateDoc(doc(db, 'enquiries', enquiry.id), { shares: increment(1) });
      setEnquiry(prev => prev ? { ...prev, shares: (prev.shares || 0) + 1 } : null);
    } catch (err) {
      console.error('Error updating share count:', err);
    }
    setShareMenuOpen(true);
  };

  const handleShare = async () => {
    if (!enquiry) return;
    
    try {
      // Update share count
      await updateDoc(doc(db, 'enquiries', enquiry.id), {
        shares: increment(1)
      });
      
      setEnquiry(prev => prev ? { ...prev, shares: (prev.shares || 0) + 1 } : null);
      
      const url = `${window.location.origin}/enquiry/${enquiry.id}`;
      const shareText = buildEnquiryShareText(enquiry, url);
      const shareData = {
        title: enquiry.title,
        text: shareText,
        url: url
      };
      
      // Try Web Share API first (works on mobile and modern browsers)
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
          await navigator.share(shareData);
          toast({
            title: "Shared!",
            description: "Enquiry shared successfully.",
          });
          return;
        } catch (shareError: any) {
          // User cancelled or share failed, fall through to clipboard
          if (shareError.name !== 'AbortError') {
            console.log('Web Share API failed, trying clipboard:', shareError);
          } else {
            // User cancelled, don't show error
            return;
          }
        }
      }
      
      // Fallback to clipboard API
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          toast({
            title: "Link Copied!",
            description: "Enquiry link has been copied to your clipboard.",
          });
          return;
        } catch (clipboardError) {
          console.log('Clipboard API failed, using fallback:', clipboardError);
        }
      }
      
      // Final fallback: Show URL in a prompt or create a temporary input
      const input = document.createElement('input');
      input.value = url;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      input.style.pointerEvents = 'none';
      document.body.appendChild(input);
      input.select();
      input.setSelectionRange(0, 99999); // For mobile devices
      
      try {
        const successful = document.execCommand('copy');
        document.body.removeChild(input);
        
        if (successful) {
          toast({
            title: "Link Copied!",
            description: "Enquiry link has been copied to your clipboard.",
          });
        } else {
          // Show URL in toast for manual copying
          toast({
            title: "Copy Link",
            description: url,
            duration: 10000,
          });
        }
      } catch (fallbackError) {
        document.body.removeChild(input);
        // Show URL in toast for manual copying
        toast({
          title: "Copy Link",
          description: url,
          duration: 10000,
        });
      }
    } catch (err) {
      console.error('Error sharing enquiry:', err);
      toast({
        title: "Error",
        description: "Failed to share enquiry. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle payment plan selection for upgrades
  const handlePlanSelect = async (planId: string, price: number) => {
    if (!enquiry || !user) return;
    
    try {
      const plan = PAYMENT_PLANS.find(p => p.id === planId);
      if (!plan) throw new Error('Plan not found');
      
      // Payment was already processed via Razorpay in PaymentPlanSelector
      // Just update the enquiry to reflect the new plan
      await updateDoc(doc(db, 'enquiries', enquiry.id), {
        selectedPlanId: planId,
        selectedPlanPrice: price,
        isPremium: price > 0,
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      setEnquiry({ ...enquiry, selectedPlanId: planId, isPremium: price > 0 });
      setShowPaymentSelector(false);
      
      toast({
        title: "Payment Successful! 🎉",
        description: `Your enquiry has been upgraded to ${plan.name} plan.`,
      });
      
      // Reload the page to reflect the updated plan
      window.location.reload();
      
    } catch (error) {
      console.error('Error updating plan:', error);
      toast({
        title: "Update Failed",
        description: "Payment was successful but there was an error updating the enquiry. Please refresh the page.",
        variant: "destructive"
      });
    }
  };

  // Handle upgrade button click
  const handleUpgradeClick = () => {
    if (!enquiry) return;
    setCurrentPlan(enquiry.selectedPlanId || 'free');
    setShowPaymentSelector(true);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Recently';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDeadlineShort = (deadline: any) => {
    if (!deadline) return null;
    try {
      const deadlineDate = deadline.toDate ? deadline.toDate() : new Date(deadline);
      // Format as MM/DD/YYYY (e.g., 12/3/2024)
      const month = deadlineDate.getMonth() + 1;
      const day = deadlineDate.getDate();
      const year = deadlineDate.getFullYear();
      return `${month}/${day}/${year}`;
    } catch (error) {
      console.error('Error formatting deadline:', error);
      return null;
    }
  };

  const formatDeadlineReadable = (deadline: any) => {
    if (!deadline) return null;
    try {
      const deadlineDate = deadline.toDate ? deadline.toDate() : new Date(deadline);
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const month = months[deadlineDate.getMonth()];
      const day = deadlineDate.getDate();
      const year = deadlineDate.getFullYear();
      return `${month} ${day}, ${year}`;
    } catch (error) {
      console.error('Error formatting deadline:', error);
      return null;
    }
  };

  const formatBudget = (budget: number) => {
    const formatted = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(budget);
    // Intl runs the rupee mark straight into the digits; a hair of air between
    // the symbol and the amount reads better at display size.
    return formatted.replace('₹', '₹ ');
  };

  // Job-category enquiries label the amount "Salary" instead of "Budget" (detail page only)
  const isJobCatEnquiry = String(enquiry?.category || '').toLowerCase().includes('job')
    || (enquiry?.categories || []).some(c => String(c).toLowerCase().includes('job'));
  // Travel / Transportation enquiries label the amount "User's budget".
  const isTravelCatEnquiry = String(enquiry?.category || '').toLowerCase().includes('travel')
    || String(enquiry?.category || '').toLowerCase().includes('transport')
    || (enquiry?.categories || []).some(c => {
      const id = String(c).toLowerCase();
      return id.includes('travel') || id.includes('transport');
    });
  // Food maker / specialist subcategories are people too, so they use Salary.
  const isFoodMakerCatEnquiry = usesSalaryWording(enquiry?.category, enquiry?.categories, (enquiry as any)?.details?.subcategory);
  const budgetLabel = isJobCatEnquiry || isFoodMakerCatEnquiry ? 'Salary' : isTravelCatEnquiry ? "User's budget" : 'Budget';
  // Goods categories where the person posting is really the buyer, so their CTA
  // reads "Connect Buyer". Jobs, services, property and everything else keep the
  // plain "Connect" label. Both the stored slug (tools-equipment) and the display
  // label (Tools & Equipment) are covered — older docs store either form.
  const BUYER_CTA_CATEGORIES = new Set([
    // Vehicles
    'car', 'cars', 'vehicle', 'vehicles', 'automobile', 'automobiles',
    'bike', 'bikes', 'motorcycle', 'motorcycles', 'motorbike', 'motorbikes',
    // Goods
    'antiques', 'appliances', 'bicycles', 'electronics', 'electronics-gadgets',
    'furniture', 'home-furniture', 'jewelry', 'jewellery', 'jewelry-accessories',
    'laptops', 'laptop', 'medical-equipment', 'medical-equipments', 'memorabilia',
    'mobiles', 'mobile', 'musical-accessories', 'musical-instruments', 'pets',
    'sneakers', 'sneaker', 'souvenir', 'souvenirs', 'technology', 'thrift',
    'tools-equipment', 'tools-and-equipment',
  ]);
  const normalizeBuyerCategory = (value: unknown) =>
    String(value ?? '')
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const isBuyerCatEnquiry = [enquiry?.category, ...(enquiry?.categories || [])]
    .filter(Boolean)
    .some((c) => BUYER_CTA_CATEGORIES.has(normalizeBuyerCategory(c)));
  // No reference image => editorial stacked layout (single card, hairline rows)
  // Both variants use the editorial stacked card; an enquiry with a reference
  // image simply keeps that image beside the title.
  // Category wallpaper behind the enquiry hero: resolve every category the
  // enquiry carries (plus aliases for the common free-text labels) against the
  // shared category image set, and fall back to the neutral header photo.
  const HERO_CATEGORY_ALIASES: Record<string, string> = {
    property: 'real-estate',
    properties: 'real-estate',
    'real-estate-services': 'real-estate',
    commercial: 'real-estate',
    'commercial-space': 'real-estate',
    'commercial-property': 'real-estate',
    'shop-space': 'real-estate',
    restaurant: 'food-beverage',
    food: 'food-beverage',
    hotels: 'travel-tourism',
    hotel: 'travel-tourism',
    'event-services': 'events-entertainment',
    'home-services': 'service',
    'corporate': 'business',
    job: 'jobs',
    'part-time': 'jobs',
    'full-time': 'jobs',
  };
  const heroSlugs = [
    enquiry?.category,
    ...(enquiry?.categories || []),
    (enquiry as any)?.details?.subcategory,
    (enquiry as any)?.details?.propertyType,
  ]
    .map((c) => normalizeBuyerCategory(c))
    .filter(Boolean)
    .flatMap((slug) => [HERO_CATEGORY_ALIASES[slug] || slug, HERO_CATEGORY_ALIASES[slug]].filter(Boolean) as string[]);
  const heroImage = heroSlugs.map((slug) => CATEGORY_TILE_IMAGES[slug]).find(Boolean)
    || '/images/headers/property.jpg';
  // Hero title scale: short titles keep the reference size, long ones drop a
  // step so they do not run to four or five lines.
  const heroTitleLength = String(enquiry?.title ?? '').trim().length;
  const heroTitleSizeCls = heroTitleLength > 52
    ? 'text-[24px] leading-[31px] tracking-[-1px] min-[412px]:text-[27px] min-[412px]:leading-[35px]'
    : heroTitleLength > 34
      ? 'text-[27px] leading-[34px] tracking-[-1.1px] min-[412px]:text-[31px] min-[412px]:leading-[38px]'
      : 'text-[32px] leading-[39px] tracking-[-1.3px] min-[412px]:text-[36px] min-[412px]:leading-[42px]';
  const plainLayout = true;
  // Divider between rows is an inset hairline (via ::before) so it stops short
  // of the card's left and right edges instead of running edge to edge.
  // Same tile look as the For Sale detail page: 3px white border, light tile and a soft shadow.
  const plainTile3dCls = 'border-[3px] border-white shadow-[0_4px_12px_rgba(20,40,80,0.06)]';
  const plainShellCls = `relative mx-3 mt-3 rounded-[16px] bg-[#F7FAFC] px-3.5 py-4 ${plainTile3dCls} `
  const plainRowCls = `flex items-center gap-3.5 ${plainShellCls}`;
  // Detail sections stack their label chip above the icon + value row, so the
  // heading never collides with the icon on short rows.
  const plainSectionCls = `flex flex-col ${plainShellCls}`;
  const isEnquiryOwner = Boolean(user && enquiry && enquiry.userId === user.uid);
  // Floating only between the first small scroll and the site footer.

  // Measure the fixed card once, so a spacer can hold its space in the page.
  // Runs at most once per animation frame, and moves the floating card with a
  // direct style write — no React re-render per scroll frame, so the pop-up
  // stays smooth while scrolling.
  useEffect(() => {
    let rafId = 0;
    let lastHeight = 0;
    const measure = () => {
      rafId = 0;
      const y = window.scrollY;
      const slot = connectSlotRef.current;
      let fullyVisible = false;
      const card = connectCardRef.current;
      const h = card?.offsetHeight ?? 0;
      if (slot) {
        const rect = slot.getBoundingClientRect();
        // The floating card's bottom edge sits 64 px above the viewport.
        const fixedBottom = window.innerHeight - 64;
        // Measure the card's own place in the flow (slot top + 20px top margin
        // + card height). Using the slot alone made short pages look visible
        // from the start, so the button never lifted while scrolling.
        fullyVisible = rect.top + h + 20 <= fixedBottom + 1;
        const outOfView = rect.top > window.innerHeight - 8;
        // Hysteresis: land once the place is fully seen, and float again only
        // after the place has left the screen. No flicker, so no second pop.
        if (!connectAtFooterRef.current && fullyVisible) {
          connectAtFooterRef.current = true;
          setConnectAtFooter(true);
        } else if (connectAtFooterRef.current && outOfView) {
          connectAtFooterRef.current = false;
          setConnectAtFooter(false);
        }
      }
      // Hysteresis on the scroll gate, so a small bounce at the top cannot
      // lift and drop the card twice in a row. Float only when the card's own
      // place is NOT already on screen: on a short enquiry the place is visible
      // from the start, so the card must never pop up and drop back at once.
      if (!connectScrolledRef.current && y > 24 && !fullyVisible) {
        connectScrolledRef.current = true;
        setConnectScrolled(true);
      } else if (connectScrolledRef.current && y < 12) {
        connectScrolledRef.current = false;
        setConnectScrolled(false);
      }
      if (h && h !== lastHeight) {
        lastHeight = h;
        setConnectCardHeight(h);
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enquiry?.id, isEnquiryOwner]);
  // Label chips match the "for sale" detail page: borderless white chips with a
  // solid extruded edge (no outline), so the detail pages share one chip language.
  const labelChip3d = 'shadow-[0_-1px_0_0_rgba(17,24,39,0.06),-1px_0_0_0_rgba(17,24,39,0.06),1px_0_0_0_rgba(17,24,39,0.06),0_2px_0_0_rgba(17,24,39,0.12),0_6px_10px_-6px_rgba(17,24,39,0.16)]';
  // Section sub-headings (Description, Budget, Location, Deadline...) wear the
  // For Sale detail page's bordered red label chip, so both detail pages read
  // the same way.
  const sectionLabelCls = 'section-label';
  // Nudged left of the text column, but kept off the card's left border.
  const plainLabelCls = sectionLabelCls;
  const pillLabelCls = sectionLabelCls;
  const discCls = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600';
  const glyphCls = 'text-white';

  // Map point saved with the enquiry (PostEnquiry stores `mapAddress`); older
  // enquiries only kept the address text, so we geocode that as a fallback.
  const savedMapPoint = enquiry?.mapAddress ?? null;
  const savedLat = savedMapPoint?.latitude ?? enquiry?.latitude ?? null;
  const savedLng = savedMapPoint?.longitude ?? enquiry?.longitude ?? null;
  const hasSavedPoint =
    typeof savedLat === 'number' && Number.isFinite(savedLat) &&
    typeof savedLng === 'number' && Number.isFinite(savedLng);
  const enquiryAddressText = (
    savedMapPoint?.formatted_address ||
    enquiry?.formatted_address ||
    [savedMapPoint?.city, savedMapPoint?.state, savedMapPoint?.country].filter(Boolean).join(', ') ||
    enquiry?.location ||
    ''
  ).trim();

  useEffect(() => {
    if (hasSavedPoint || enquiryAddressText.length < 3 || isDefaultPinAddress(enquiryAddressText)) return;
    let cancelled = false;
    searchPlaces(enquiryAddressText)
      .then((rows) => {
        const hit = rows[0];
        if (!cancelled && hit) setGeocodedMapPoint({ lat: hit.lat, lng: hit.lng });
      })
      .catch(() => {
        // No geocoding hit — the card still shows the full address text.
      });
    return () => {
      cancelled = true;
    };
  }, [hasSavedPoint, enquiryAddressText]);

  // Helper function to filter admin notes - hide technical details
  const formatAdminNotes = (notes: string | undefined): string | null => {
    if (!notes) return null;
    // If it contains auto-approval info, show only "Auto-approved by AI"
    if (notes.toLowerCase().includes('auto-approved') || notes.toLowerCase().includes('ai approved')) {
      return 'Auto-approved by AI';
    }
    // Otherwise, show the original note
    return notes;
  };

  const getStatusBadge = (status: string) => {
    if (status === 'live') {
      return (
        <Badge className="relative text-[8px] sm:text-[9px] px-2 sm:px-2.5 py-1 sm:py-1 rounded-full border-2 border-green-900 bg-green-800 text-white font-bold shadow-lg overflow-hidden group">
          {/* Animated glow effect */}
          <span className="absolute inset-0 bg-gradient-to-r from-green-800/0 via-white/10 to-green-800/0 animate-pulse"></span>
          <span className="relative flex items-center gap-1 sm:gap-1.5 z-10">
            {/* Pulsing dot indicator */}
            <span className="relative flex items-center justify-center">
              <span className="absolute w-1.5 h-1.5 bg-white rounded-full animate-ping opacity-75"></span>
              <span className="relative w-1 h-1 bg-white rounded-full"></span>
            </span>
            <span className="font-extrabold tracking-wide drop-shadow-sm">LIVE</span>
          </span>
        </Badge>
      );
    }
    
    const variants = {
      pending: 'bg-white text-black border-white',
      rejected: 'bg-white text-black border-white',
      completed: 'bg-white text-black border-white'
    };
    
    return (
      <Badge className={`text-[8px] sm:text-[9px] rounded-full border-2 ${variants[status as keyof typeof variants] || 'bg-white text-black border-white'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-[#F6F6F3] animate-pulse">
          <div className="sticky top-14 z-0 min-h-[300px] overflow-hidden rounded-b-[40px] bg-[#020307] pb-12 pt-[70px] sm:top-20" />
          <div className="-mt-12 px-3 sm:px-4 pb-6 space-y-4">
            <div className="rounded-3xl bg-white p-4 space-y-3 shadow-sm">
              <div className="h-5 w-2/3 rounded bg-gray-200" />
              <div className="h-4 w-1/3 rounded bg-gray-200" />
              <div className="h-4 w-1/2 rounded bg-gray-200" />
            </div>
            <div className="rounded-3xl bg-white p-4 space-y-3 shadow-sm">
              <div className="h-4 w-full rounded bg-gray-200" />
              <div className="h-4 w-5/6 rounded bg-gray-200" />
              <div className="h-4 w-4/6 rounded bg-gray-200" />
            </div>
            <div className="rounded-3xl bg-gray-200 aspect-video" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!enquiry) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
          <div className="text-center w-full max-w-sm mx-auto">
            <AlertTriangle className="h-10 w-10 sm:h-12 sm:w-12 text-black mx-auto mb-4" />
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 sm:mb-3">Enquiry Not Found</h2>
            <p className="text-xs sm:text-sm text-gray-600 mb-5 sm:mb-6 leading-relaxed px-2">
              The enquiry you're looking for doesn't exist or has been removed.
            </p>
            <Button 
              onClick={() => navigate('/my-enquiries')} 
              size="sm" 
              className="h-9 sm:h-10 text-xs sm:text-sm px-4 sm:px-6 bg-black hover:bg-gray-900 text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2" />
              Back to My Enquiries
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  // Exact point for this enquiry, else the geocoded address so the map is never empty.
  const mapLatValue = savedLat ?? geocodedMapPoint?.lat ?? null;
  const mapLngValue = savedLng ?? geocodedMapPoint?.lng ?? null;
  const hasMapPoint =
    typeof mapLatValue === 'number' && Number.isFinite(mapLatValue) &&
    typeof mapLngValue === 'number' && Number.isFinite(mapLngValue);
  const mapLat = hasMapPoint ? (mapLatValue as number) : 0;
  const mapLng = hasMapPoint ? (mapLngValue as number) : 0;
  const locationLine = enquiryAddressText || enquiry.location || '';
  // Travel / Transportation enquiries save the route as From and To locations.
  const routeEnds = travelRouteEnds(enquiry);
  // Each route end keeps its own map point, so the From and To tiles can show their own map.
  const routePoint = (addr?: { latitude?: number | null; longitude?: number | null } | null) => {
    const lat = addr?.latitude;
    const lng = addr?.longitude;
    return typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)
      ? { lat, lng }
      : null;
  };
  const fromRoutePoint = routePoint(enquiry.details?.fromMapAddress);
  const toRoutePoint = routePoint(enquiry.details?.toMapAddress);
  // Collapse runs of blank lines so long, pasted descriptions stay readable.
  const descriptionText = String(enquiry.description ?? '').replace(/\n{3,}/g, '\n\n').trim();
  // Category badge (subcategory) shown as a white pill on the dark hero.
  const categoryBadge = plainLayout && enquiry.details?.subcategory ? String(enquiry.details.subcategory) : null;
  const locationMapsUrl = routeEnds && routeEnds.from && routeEnds.to
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(routeEnds.from)}&destination=${encodeURIComponent(routeEnds.to)}`
    : hasMapPoint
      ? `https://www.google.com/maps/search/?api=1&query=${mapLat},${mapLng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enquiry.location || locationLine)}`;

  return (
    <Layout>
      <div className="min-h-screen bg-[#F6F6F3]">
        {/* Header - Matching Profile Background - Full Width */}
        {/* Header — slim editorial meta strip; the enquiry title lives once, in the card below */}
        <div className="sticky top-14 z-0 min-h-[300px] overflow-hidden rounded-b-[40px] bg-[#020307] pb-12 pt-[70px] text-white shadow-[0_20px_40px_-28px_rgba(0,0,0,0.65)] sm:top-20">
          {/* Architectural wallpaper: image, navy illumination, blue edge curves and the curved bottom lip */}
          {heroImage && (
            <img
              src={heroImage}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
            />
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/60" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#020307_0%,#020307_46%,rgba(2,3,7,0.82)_62%,rgba(2,3,7,0.34)_78%,rgba(2,3,7,0)_92%)]" />
          {/* Back button pinned to the header's top-left corner, matching the
              sell/enquiry form headers. */}
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="absolute left-[21px] top-[16px] z-50 flex h-[38px] w-[38px] items-center justify-center rounded-full !p-0"
          >
            <span className="flex h-[31px] w-[31px] items-center justify-center rounded-full border border-[#7192CD]/[0.17] bg-[#0D182D]/[0.78] transition-colors group-hover:bg-[#132241]">
              <ArrowLeft className="h-[15px] w-[15px] text-white" />
            </span>
          </Button>
          {/* Right action group — share, save, more. Same 38px circles as the back button. */}
          <div className="absolute right-[21px] top-[16px] z-50 flex items-center gap-[12px]">
            <button
              ref={shareBtnRef}
              onClick={() => openShareMenu()}
              aria-label="Share enquiry"
              title="Share"
              className="group flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-95 touch-manipulation"
            >
              <span className="flex h-[31px] w-[31px] items-center justify-center rounded-full border border-black bg-black text-white transition-colors group-hover:bg-black">
                <Share2 className="h-[16px] w-[16px]" strokeWidth={2} />
              </span>
            </button>
            <button
              onClick={handleSave}
              aria-label={savedEnquiries.includes(enquiry.id) ? 'Remove from saved' : 'Save enquiry'}
              title="Save"
              className="group flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-95 touch-manipulation"
            >
              <span className="flex h-[31px] w-[31px] items-center justify-center rounded-full border border-[#7192CD]/[0.17] bg-[#0D182D]/[0.78] text-white transition-colors group-hover:bg-[#132241]">
                <Bookmark className={`h-[16px] w-[16px] ${savedEnquiries.includes(enquiry.id) ? 'fill-white' : ''}`} strokeWidth={2} />
              </span>
            </button>
            <div className="relative">
              <button
                ref={moreBtnRef}
                onClick={() => setMoreMenuOpen(o => !o)}
                aria-label="More actions"
                aria-expanded={moreMenuOpen}
                title="More"
                className="group flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-95 touch-manipulation"
              >
                <span className="flex h-[31px] w-[31px] items-center justify-center rounded-full border border-[#7192CD]/[0.17] bg-[#0D182D]/[0.78] text-white transition-colors group-hover:bg-[#132241]">
                  <MoreHorizontal className="h-[16px] w-[16px]" strokeWidth={2.2} />
                </span>
              </button>
              {moreMenuOpen && (
                <div ref={moreMenuRef} className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-white/10 bg-[#0D182D] py-1 shadow-xl">
                  <button
                    onClick={() => { handleSave(); setMoreMenuOpen(false); }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 border-b border-white/10 px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/5"
                  >
                    <Bookmark className={`h-4 w-4 shrink-0 ${savedEnquiries.includes(enquiry.id) ? 'fill-white' : ''}`} />
                    {savedEnquiries.includes(enquiry.id) ? 'Remove from saved' : 'Save enquiry'}
                  </button>
                  {user && enquiry.userId !== user.uid && (
                    <button
                      onClick={() => { setMoreMenuOpen(false); navigate(`/report-user/${enquiry.userId}?enquiryId=${enquiry.id}`); }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/5"
                    >
                      <Flag className="h-4 w-4 shrink-0 text-red-500" />
                      Flag / Report
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          {/* Meta row sits high: just under the corner controls, not centred. */}
          <div className="relative z-10 mx-auto mt-0 w-full max-w-4xl px-[25px] pb-0 pt-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="inline-flex h-[29px] items-center rounded-full bg-[#F10D1B] px-4 text-[13.5px] font-semibold uppercase leading-[16px] tracking-[0.02em] text-white">Need</span>
              {enquiry.isUrgent && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
                  <Clock className="h-3 w-3" aria-hidden="true" /> Urgent
                </span>
              )}
              {enquiry.deadline && (
                <span className="ml-auto flex items-center gap-2">
                  <CountdownTimer
                    deadline={enquiry.deadline}
                    showIcon={false}
                    className="[&_*]:!border-red-600 [&_*]:!bg-red-600 [&_*]:!text-white [&_*]:!font-semibold text-[10px]"
                  />
                </span>
              )}
            </div>
          </div>
                  {/* Title block — LOOKING FOR pill, title, reference image, spec chips */}
                  <div className="relative z-10 w-full px-[25px]">
                    <div className="relative z-10 flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <h1 className={`break-words font-heading font-bold text-white ${plainLayout ? `mt-[9px] ${heroTitleSizeCls} [text-wrap:balance]` : 'mt-2 text-[25px] leading-[1.15]'}`}>
                          {(() => {
                            const titleText = String(enquiry.title ?? '');
                            const lastSpace = titleText.lastIndexOf(' ');
                            const head = lastSpace >= 0 ? titleText.slice(0, lastSpace + 1) : '';
                            const tail = lastSpace >= 0 ? titleText.slice(lastSpace + 1) : titleText;
                            const isVerified = !!((userProfile?.isProfileVerified ||
                              userProfile?.isVerified ||
                              userProfile?.trustBadge ||
                              userProfile?.isIdentityVerified) ||
                              enquiry.idFrontImage ||
                              enquiry.idBackImage ||
                              enquiry.isProfileVerified ||
                              enquiry.userProfileVerified ||
                              (enquiry as any).userVerified);
                            // The last word and the badge share one nowrap box, so the badge always
                            // trails the title's final word instead of wrapping onto its own line.
                            return (
                              <>
                                {head}
                                <span className="whitespace-nowrap">
                                  {tail}
                                  {isVerified && (
                                    <span
                                      className="mb-1 ml-1 inline-flex h-[0.7em] w-[0.7em] shrink-0 items-center justify-center rounded-full bg-blue-500 align-baseline"
                                      aria-hidden="true"
                                    >
                                      <Check className="h-[0.52em] w-[0.52em] text-white" strokeWidth={3.5} />
                                    </span>
                                  )}
                                </span>
                              </>
                            );
                          })()}
                        </h1>
                      </div>
                      {enquiry.referenceImages?.[0] && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(enquiry.referenceImages![0])}
                          aria-label="View reference image larger"
                          className="mb-0 shrink-0 translate-y-3 self-end overflow-hidden rounded-2xl transition-all active:scale-[0.98] active:opacity-80 shadow-[0_10px_20px_-14px_rgba(0,0,0,0.9)]"
                        >
                          <img decoding="async" src={enquiry.referenceImages[0]}
                            alt=""
                            loading="lazy"
                            className="h-[76px] w-[76px] object-cover"
                          />
                        </button>
                      )}
                    </div>

                    {categoryBadge && (
                      <div className="mt-12 flex justify-end">
                        <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-3 py-1.5 shadow-[0_6px_18px_-8px_rgba(0,0,0,0.7)]">
                          <Sparkles className="h-3 w-3 shrink-0 text-black" strokeWidth={2.2} aria-hidden="true" />
                          <span className="min-w-0 break-words text-[10.5px] font-bold leading-[1.25] tracking-[-0.01em] text-black">{categoryBadge}</span>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                        </span>
                      </div>
                    )}
                  {/* Spec chips — moved above the description on the card */}
                  <div className="relative z-10 mt-3 pb-10">
                    {/* Spec chips */}
                    {(() => {
                      const d = enquiry.details;
                      if (!d) return null;
                      const isSeeking = d.jobDirection === 'seeking';
                      const jobDir = d.jobDirection === 'hiring' ? 'Vacancy' : d.jobDirection === 'seeking' ? 'Open to work' : null;
                      const isHiring = !isSeeking && jobDir === 'Vacancy' && String(enquiry.category || '').toLowerCase().includes('job');
                      const jobChips: any[] = isSeeking ? [
                        jobDir && { label: 'Status', value: jobDir },
                        d.education && { label: 'Education', value: d.education },
                        d.stream && { label: 'Stream', value: d.stream },
                        d.skills && { label: 'Skills', value: d.skills },
                        d.experience && { label: 'Experience', value: d.experience },
                        d.jobType && { label: 'Job type', value: d.jobType },
                        d.workMode && { label: 'Work mode', value: d.workMode },
                      ] : [
                        jobDir && { label: 'Job', value: jobDir, highlight: isHiring, big: isHiring },
                        d.experience && { label: 'Experience required', value: d.experience },
                        d.jobType && { label: 'Job type', value: d.jobType },
                        d.workMode && { label: 'Work mode', value: d.workMode },
                      ];
                      const accommodationLabel = d.accommodationType
                        ? (ACCOMMODATION_SUBTYPES.find(s => s.value === d.accommodationType)?.label ?? d.accommodationType)
                        : null;
                      const chips = [
                        ...jobChips,
                        accommodationLabel && { label: 'Stay type', value: accommodationLabel, highlight: true },
                        d.genderPreference && { label: null, value: d.genderPreference === 'male' ? 'Male only' : d.genderPreference === 'female' ? 'Female only' : d.genderPreference === 'mixed' ? 'Mixed' : d.genderPreference === 'any' ? 'Any' : 'Other', highlight: true },
                        // Pets: a green dog when the stay allows them, the crossed-out
                        // paw mark when it doesn't. Both icons are the same size.
                        d.petFriendly === true && { label: null, value: 'Pet friendly', icon: 'dog' },
                        d.petFriendly === false && { label: null, value: 'No pets', icon: 'nopets' },
                        d.listingType && { label: 'Looking to', value: d.listingType === 'Buy' ? 'Buy' : d.listingType === 'Rent' ? 'For Rent' : d.listingType === 'Lease' ? 'For Lease' : d.listingType, highlight: true },
                        d.landArea && { label: 'Land / Plot', value: d.landArea, highlight: true },
                        d.builtUpArea && { label: 'Buildings', value: d.builtUpArea, highlight: true },
                        d.houseArea && { label: 'House / Flat', value: d.houseBhk ? `${d.houseArea} · ${d.houseBhk}` : d.houseArea, highlight: true },
                        d.brand && { label: '', value: d.brand, icon: 'brand', logoUrl: getCarBrandLogoUrl(d.brand) || getMobileBrandLogoUrl(d.brand) },
                        d.year && { label: '', value: d.year, icon: 'calendar' },
                        d.variant && { label: '', value: d.variant, icon: 'variant' },
                        d.transmission && { label: '', value: /transmission/i.test(d.transmission) ? d.transmission : `${d.transmission} Transmission`, icon: 'gear' },
                        d.fuelType && { label: '', value: d.fuelType, icon: 'fuel' },
                        d.mobileBrand && { label: 'Brand', value: d.mobileBrand, icon: 'mobileBrand', logoUrl: getMobileBrandLogoUrl(d.mobileBrand), highlight: true },
                        d.mobileModel && { label: 'Model', value: String(d.mobileModel), highlight: true },
                        d.ram && { label: 'RAM', value: d.ram, highlight: true },
                        d.memory && { label: 'Memory', value: d.memory, highlight: true },
                        // Laptop picks from the post-enquiry description step
                        d.laptopBrand && { label: 'Brand', value: String(d.laptopBrand), icon: 'brand', logoUrl: getMobileBrandLogoUrl(String(d.laptopBrand)), highlight: true },
                        d.laptopModel && { label: 'Model', value: String(d.laptopModel), highlight: true },
                        // Camera picks from the post-enquiry form
                        d.cameraBrand && { label: 'Brand', value: String(d.cameraBrand), icon: 'brand', logoUrl: getMobileBrandLogoUrl(String(d.cameraBrand)), highlight: true },
                        d.cameraModel && { label: 'Model', value: String(d.cameraModel), highlight: true },
                        // Audio & Headphones picks from the post-enquiry description step
                        d.audioBrand && { label: 'Brand', value: String(d.audioBrand), icon: 'brand', logoUrl: getAudioBrandLogoUrl(String(d.audioBrand)), highlight: true },
                        d.audioModel && { label: 'Model', value: String(d.audioModel), highlight: true },
                        d.laptopProcessor && { label: 'Processor', value: String(d.laptopProcessor), highlight: true },
                        d.laptopStorage && { label: 'Storage', value: String(d.laptopStorage), highlight: true },
                        d.sneakerBrand && { label: 'Brand', value: d.sneakerBrand, icon: 'sneakerBrand', logoUrl: getSneakerBrandLogoUrl(d.sneakerBrand), highlight: true },
                        (d.sneakerAudience && String(enquiry.category || '').toLowerCase().includes('sneaker')) && { label: null, value: String(d.sneakerAudience), highlight: true },
                        d.sneakerModel && { label: 'Model', value: String(d.sneakerModel), highlight: true },
                        d.sneakerSize && { label: 'Size', value: String(d.sneakerSize), highlight: true },
                        d.repairType && { label: 'Service type', value: d.repairType, highlight: true },
                        // Thrift dropdowns picked on the description step
                        d.thriftGender && { label: 'For', value: String(d.thriftGender) },
                        d.thriftType && { label: 'Type', value: String(d.thriftType) },
                        d.thriftItem && { label: 'Item', value: String(d.thriftItem) },
                        d.thriftSize && { label: 'Size', value: String(d.thriftSize) },
                        Array.isArray(d.cleaningTypes) && d.cleaningTypes.length > 0 && { label: 'Cleaning', value: d.cleaningTypes.join(', ') },
                        // User-picked subcategory: no title, description's type.
                        d.subcategory && !plainLayout && { label: null, value: String(d.subcategory), subcategory: true },
                        d.studyAbroadCountry && { label: 'Country preference', value: `${getCountryFlag(String(d.studyAbroadCountry))} ${String(d.studyAbroadCountry)}`.trim(), highlight: true },
                        // Die-cast / scale-model type picked under that subcategory.
                        d.diecastType && { label: 'Die-cast type', value: String(d.diecastType) },
                        // Pets: the breed (no label, like the pet type) and the training.
                        d.petBreed && { label: null, value: String(d.petBreed), subcategory: true },
                        d.petTraining && { label: 'Training', value: String(d.petTraining) },
                        d.bloodGroup && { label: 'Blood group', value: String(d.bloodGroup), highlight: true },
                      ].filter(Boolean) as any[];
                      if (chips.length === 0) return null;
                      const GearShifterIcon = ({ className = "" }: { className?: string }) => (
                        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 4v16M5 12h14M5 12v-4M19 12v-4M5 12v4M19 12v4" />
                        </svg>
                      );
                      const NoPetsIcon = ({ className = "" }: { className?: string }) => (
                        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
                          <circle cx="50" cy="50" r="43" fill="#fff" stroke="#dc2626" strokeWidth="9" />
                          <g fill="#000">
                            <ellipse cx="38" cy="32" rx="7" ry="10" transform="rotate(-16 38 32)" />
                            <ellipse cx="58" cy="30" rx="7" ry="10" transform="rotate(14 58 30)" />
                            <ellipse cx="24" cy="47" rx="6.5" ry="9" transform="rotate(-32 24 47)" />
                            <ellipse cx="72" cy="45" rx="6.5" ry="9" transform="rotate(30 72 45)" />
                            <path d="M32 64c0-8 8-12 16-10 8 2 14 6 16 12 2 6-4 10-11 9-4-.6-6 1-9 1-8 0-12-5-12-12z" />
                          </g>
                          <path d="M17 83 L83 17" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" />
                        </svg>
                      );
                      const pickChipGlyph = (raw: string) => {
                        const t = String(raw || '').toLowerCase();
                        if (/stay|accommodation|hostel|pg|room|flat|house|property/.test(t)) return Home;
                        if (/gender|female|male|mixed|any/.test(t)) return Users;
                        if (/area|land|plot|sq|size|dimension/.test(t)) return Ruler;
                        if (/looking to|for rent|buy|lease|sale/.test(t)) return Tag;
                        if (/job|work mode|job type|employment|hiring|status/.test(t)) return Briefcase;
                        if (/education|stream|skill|course|qualification/.test(t)) return GraduationCap;
                        if (/experience/.test(t)) return Award;
                        if (/pet|dog|cat|animal/.test(t)) return PawPrint;
                        if (/ram|memory|storage|processor|model/.test(t)) return HardDrive;
                        if (/condition|owner|automatic|manual/.test(t)) return Settings2;
                        if (/brand|maker/.test(t)) return Tag;
                        if (/year|training|cleaning|service/.test(t)) return Calendar;
                        if (/food|restaurant|kitchen|catering/.test(t)) return Utensils;
                        if (/location|city|area|district/.test(t)) return MapPin;
                        if (/wifi|network/.test(t)) return Wifi;
                        if (/commercial|shop|office|building/.test(t)) return Building2;
                        return Sparkles;
                      };
                      const ChipIcon = ({ icon, logoUrl, text }: { icon?: string; logoUrl?: string | null; text: string }) => {
                        const isLogo = (icon === 'brand' || icon === 'mobileBrand' || icon === 'sneakerBrand') && !!logoUrl;
                        // Logos keep their own aspect ratio so wide marks (Bentley,
                        // Land Rover) stay legible instead of shrinking into a square.
                        if (isLogo) return <img decoding="async" src={logoUrl as string} alt="" className="h-3 w-auto max-w-[18px] shrink-0 object-contain brightness-0" loading="lazy" />;
                        if (icon === 'dog') return <Dog className="h-3 w-3 shrink-0 text-white" strokeWidth={2.4} />;
                        if (icon === 'nopets') return <NoPetsIcon className="h-3 w-3 shrink-0" />;
                        const glyph = icon === 'gear' ? <GearShifterIcon className="h-3 w-3" />
                          : icon === 'fuel' ? <Fuel className="h-3 w-3" />
                          : icon === 'calendar' ? <Calendar className="h-3 w-3" />
                          : icon === 'variant' ? <Tag className="h-3 w-3" />
                          : null;
                        if (!glyph) {
                          // Every chip carries a glyph: match the label/value keywords
                          // so things like stay type, gender, area and condition get an icon.
                          const Icon = pickChipGlyph(text);
                          return <Icon className="h-3 w-3 shrink-0 text-white" strokeWidth={1.9} aria-hidden="true" />;
                        }
                        return <span className="flex shrink-0 items-center justify-center text-white">{glyph}</span>;
                      };
                      return (
                        <>
                        <p className="mb-1.5 pl-2 font-chip text-[9px] font-semibold uppercase leading-none tracking-[0.12em] text-white/65">Requirements</p>
                        <div className={`relative z-10 flex flex-wrap gap-1.5 ${plainLayout ? 'mt-2' : 'mt-5'}`}>
                          {chips.map((c: any) => {
                            const isLogo = (c.icon === 'brand' || c.icon === 'mobileBrand' || c.icon === 'sneakerBrand') && !!c.logoUrl;
                            return (
                              <div
                                key={c.label || c.value}
                                className={`flex min-h-[30px] max-w-full items-center gap-1.5 rounded-full px-2 py-1 text-left ${c.red ? 'bg-[#DC2626]' : 'border border-white/15 bg-black'}`}
                              >
                                <span className={`grid shrink-0 place-items-center rounded-full ${isLogo ? 'h-5 w-5 bg-white ring-1 ring-inset ring-white/20' : c.red ? 'h-5 w-5 bg-white text-[#DC2626]' : 'h-5 w-5 bg-[#DC2626] text-white'}`}>
                                  <ChipIcon icon={c.icon} logoUrl={c.logoUrl} text={String(c.label ? c.label + ' ' : '') + String(c.value)} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  {c.label && (
                                    <p className={`text-[8px] font-semibold leading-[1.15] ${c.red ? 'text-white/85' : 'text-white/60'}`}>{c.label}</p>
                                  )}
                                  <p className={`break-words text-[10px] font-medium leading-[1.2] text-white ${c.big ? 'font-bold uppercase tracking-[0.02em]' : ''}`}>{c.value}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        </>
                      );
                    })()}
                  </div>
                  </div>
        </div>
        {/* Content - Inside Container */}
        {/* Lifted so the enquiry card overlaps the black band, exactly like the
            For Sale listing detail card sits on its header. */}
        <div className={`relative z-10 mx-auto -mt-6 max-w-[95rem] rounded-t-[40px] pb-0 pt-2 sm:-mt-12 sm:px-6 sm:pb-6 lg:px-8 bg-transparent`}>
          <div className="space-y-4 pb-2 sm:space-y-6">
              {/* Enquiry Details - Professional Design */}
              <Card className="relative rounded-none border-0 bg-transparent shadow-none hover:shadow-none">
                {/* Card Content - Enhanced White Background */}
                <CardContent className="relative z-10 p-0">
                  {/* Details sheet — rides up over the dark hero */}
                  <div className="relative z-10 px-1.5 pb-2 pt-0">
                  {/* One card holds every detail, down to the posted-by/share row */}
                  <div className="relative rounded-[24px] border-0 bg-transparent px-1 pb-2 pt-0">
                  {/* Red travel date tiles above the budget card */}
                  {plainLayout && (enquiry.details?.departureDate || enquiry.details?.arrivalDate) && (
                    <div className="relative z-10 top-0 mx-0 mb-2 grid grid-cols-2 gap-2">
                      {enquiry.details?.departureDate && (
                        <div className="flex min-h-[64px] items-start gap-2 rounded-[16px] bg-[#DC2626] px-2.5 py-1.5 text-white">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-black"><Calendar className="h-[14px] w-[14px]" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9.5px] font-semibold leading-[1.2] text-white/90">Departure</p>
                            <p className="break-words text-[11.5px] font-medium leading-[1.25] text-white">{format(new Date(enquiry.details!.departureDate!), 'dd MMM yyyy')}</p>
                          </div>
                        </div>
                      )}
                      {enquiry.details?.arrivalDate && (
                        <div className="flex min-h-[64px] items-start gap-2 rounded-[16px] bg-[#DC2626] px-2.5 py-1.5 text-white">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-black"><Calendar className="h-[14px] w-[14px]" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9.5px] font-semibold leading-[1.2] text-white/90">Return</p>
                            <p className="break-words text-[11.5px] font-medium leading-[1.25] text-white">{format(new Date(enquiry.details!.arrivalDate!), 'dd MMM yyyy')}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {/* White card starts here: budget + expiry on top, all details below inside one card */}
                  {plainLayout && (
                    <div className="relative z-10 mx-0 mb-1 mt-3 -top-8 grid grid-cols-2 gap-0 overflow-hidden rounded-[22px] border-[0.5px] border-black bg-white shadow-[0_6px_16px_rgba(20,40,80,0.08)]">
                      <div className="flex min-w-0 flex-col gap-1 px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#1557D6]">
                            <IndianRupee className="h-[20px] w-[20px] text-white" aria-hidden="true" strokeWidth={2.4} />
                          </span>
                          <span className="relative -top-1 min-w-0 text-[10.5px] font-semibold leading-[1.25] tracking-[-0.01em] text-[#6B7280]">{budgetLabel}</span>
                        </div>
                        <p className={`relative -top-1 break-words pl-10 font-jakarta font-extrabold leading-[1.1] tracking-[-0.02em] text-black tabular-nums ${enquiry.budgetOpenToDiscussion ? 'whitespace-nowrap text-[15.5px]' : 'text-[20px]'}`}>
                          {enquiry.budgetOpenToDiscussion ? 'Open to discussion' : formatBudget(enquiry.budget)}
                        </p>
                      </div>
                      <div className="flex min-w-0 flex-col gap-1 border-l border-black/10 px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#C81E1E]">
                            <Clock className="h-[18px] w-[18px] text-white" aria-hidden="true" strokeWidth={2.4} />
                          </span>
                          <span className="relative -top-1 min-w-0 text-[10.5px] font-semibold leading-[1.25] tracking-[-0.01em] text-[#6B7280]">Expires In</span>
                        </div>
                        {enquiry.deadline ? (
                          <>
                            <div className="min-w-0 pl-11">
                              <CountdownTimer
                                deadline={enquiry.deadline}
                                showIcon={false}
                                className="[&>div]:!rounded-none [&>div]:!border-0 [&>div]:!bg-transparent [&>div]:!p-0 [&>div]:!text-[16px] [&>div]:!font-extrabold [&>div]:!leading-[1.15] [&>div]:!tracking-[-0.01em] [&>div]:!text-[#C81E1E]"
                              />
                            </div>
                            {formatDeadlineReadable(enquiry.deadline) && (
                              <p className="pl-11 text-[11.5px] font-semibold leading-none text-black">{formatDeadlineReadable(enquiry.deadline)}</p>
                            )}
                          </>
                        ) : (
                          <p className="text-[13px] font-semibold leading-none text-black">No deadline</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Opaque white card holds all the detail rows below the floating budget card */}
                  <div className="relative -mx-2.5 -mt-6 rounded-[24px] bg-white px-2.5 pb-2 pt-4">
                  {/* Description */}
                  {plainLayout ? (
                    <div className="relative mx-0 mt-0 rounded-t-[16px] rounded-b-none border-0 border-b-[0.5px] border-b-black bg-[#F7FAFC] px-4 pb-7 pt-4 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600">
                          <FileText className="h-[18px] w-[18px] text-white" aria-hidden="true" strokeWidth={2} />
                        </span>
                        <h3 className="min-w-0 truncate font-jakarta text-[15.5px] font-extrabold leading-snug tracking-[-0.015em] text-[#080D19]">
                          About this enquiry
                        </h3>
                      </div>
                      {(() => {
                        const descCls = 'break-words pr-1 font-read text-[13px] font-medium leading-[1.7] tracking-[-0.003em] text-[#111827] [text-wrap:pretty]';
                        const lines = descriptionText.split('\n');
                        const bulletRe = /^(\s*)[•●\-*]\s+(.*)$/;
                        const isNeedLabel = (line: string) => /^need\s*:?$/i.test(line.trim());
                        // Every line the user typed becomes one point automatically.
                        const pointText = (line: string) => line.match(bulletRe)?.[2] ?? line.trim();
                        const nodes = [];
                        let i = 0;
                        while (i < lines.length) {
                          const line = lines[i];
                          if (!line.trim()) {
                            nodes.push(<div key={`gap-${i}`} className="h-2" />);
                            i += 1;
                            continue;
                          }
                          // Take this line and the next non-empty lines as one group.
                          const group: string[] = [];
                          let j = i;
                          while (j < lines.length && lines[j].trim() && !(j > i && isNeedLabel(lines[j]))) {
                            group.push(lines[j]);
                            j += 1;
                          }
                          i = j;
                          if (isNeedLabel(group[0]) && group.length > 1) {
                            nodes.push(
                              <div key={`need-${j}`} className={`relative my-1 ${descCls}`}>
                                <span className="absolute left-0 top-1/2 -translate-y-1/2 font-extrabold text-[#080D19]">{group[0]}</span>
                                <div className="mx-auto w-fit max-w-[calc(100%-3.5rem)] space-y-0.5">
                                  {group.slice(1).map((item, k) => (
                                    <div key={k} className="flex items-start gap-2.5">
                                      <span className="mt-[0.55em] inline-block h-2 w-2 shrink-0 rounded-full bg-current" />
                                      <span className="min-w-0 flex-1">{pointText(item)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>,
                            );
                          } else if (isNeedLabel(group[0])) {
                            nodes.push(<p key={`need-${j}`} className={`mt-1 font-extrabold text-[#080D19] ${descCls}`}>{group[0]}</p>);
                          } else {
                            nodes.push(
                              <div key={`pts-${j}`} className={`mx-auto w-fit max-w-full space-y-0.5 ${descCls}`}>
                                {group.map((item, k) => (
                                  <div key={k} className="flex items-start gap-2.5">
                                    <span className="mt-[0.55em] inline-block h-2 w-2 shrink-0 rounded-full bg-current" />
                                    <span className="min-w-0 flex-1">{pointText(item)}</span>
                                  </div>
                                ))}
                              </div>,
                            );
                          }
                        }
                        return <div className={`mt-2.5 ${descCls}`}>{nodes}</div>;
                      })()}
                    </div>
                  ) : (
                    <div className="mt-3.5 rounded-[14px] border border-black/[0.08] bg-white p-4">
                      <h2 className={`${pillLabelCls} mb-2.5 w-full text-left`}>Description</h2>
                      <div className="flex items-start gap-2">
                        <FileText className="mt-[2px] h-5 w-5 shrink-0 text-neutral-900" aria-hidden="true" />
                        <p className="min-w-0 flex-1 whitespace-pre-line break-words text-[13px] leading-[1.6] text-black">{enquiry.description}</p>
                      </div>
                    </div>
                  )}

                  {/* Budget — the plain layout shows budget and expiry in the combined card above */}
                  {!plainLayout && (
                  <div className={'mt-2.5 rounded-[14px] border border-black/[0.07] bg-[#0B1B3A] px-3.5 py-2.5'}>
                    {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>{budgetLabel}</p>}
                    <div className={plainLayout ? 'flex min-w-0 items-center gap-1.5' : 'flex items-center gap-3'}>
                      <div className="flex flex-col items-start">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1557D6]">
                        <IndianRupee className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={2} />
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 items-center gap-2 pr-1">
                        {plainLayout && (
                          <span className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl border-0 bg-transparent px-0 py-0 font-chip text-[8.5px] font-semibold uppercase leading-none tracking-[0.1em] text-black shadow-none">{budgetLabel}</span>
                        )}
                        <p className={plainLayout ? 'min-w-0 whitespace-nowrap text-left font-jakarta text-[15px] font-bold leading-[1.15] tracking-[-0.025em] text-black tabular-nums antialiased sm:text-[16.5px]' : 'mt-2 break-words text-[19px] font-semibold leading-tight tracking-[-0.01em] text-neutral-900'}>
                          {enquiry.budgetOpenToDiscussion ? 'Open to discussion' : formatBudget(enquiry.budget)}
                        </p>
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Location */}
                  {routeEnds ? (
                    <div className={plainLayout ? 'mx-0 mt-6 space-y-2' : 'mt-2.5 space-y-2'}>
                      {[
                        { key: 'from', label: 'From', value: routeEnds.from },
                        { key: 'to', label: 'To', value: routeEnds.to },
                      ].filter((end) => end.value).map((end) => {
                        const endPoint = end.key === 'from' ? fromRoutePoint : toRoutePoint;
                        return (
                          <div
                            key={end.key}
                            role="button"
                            tabIndex={0}
                            onClick={() => setShowLocationPopup(true)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowLocationPopup(true); } }}
                            title="Show full location"
                            className={`${plainLayout ? 'flex cursor-pointer items-center gap-3 rounded-[32px] border-[0.5px] border-[#166534] bg-[#166534] px-3.5 py-2 shadow-[0_4px_12px_rgba(20,40,80,0.06)] transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:bg-[#14532D]' : 'flex cursor-pointer items-center gap-3 rounded-[14px] border border-black/[0.07] bg-[#0B1B3A] px-3.5 py-2.5 transition-colors hover:bg-[#12294F] focus:outline-none focus-visible:bg-[#12294F]'}`}
                          >
                            <span className={plainLayout ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E11D2E] shadow-[0_5px_12px_-5px_rgba(225,29,46,0.55)]' : discCls}>
                              <MapPin className={`${plainLayout ? 'h-4 w-4 text-white' : `h-[18px] w-[18px] ${glyphCls}`}`} aria-hidden="true" strokeWidth={2.2} />
                            </span>
                            <div className="min-w-0 flex-1 text-left">
                              <p className={plainLayout ? 'font-chip text-[9px] font-semibold uppercase leading-none tracking-[0.12em] text-white/80' : 'font-chip text-[9px] font-semibold uppercase leading-none tracking-[0.12em] text-white/55'}>{end.label}</p>
                              <p className={plainLayout ? 'mt-1 min-w-0 break-words font-read text-[11.5px] font-semibold leading-[1.5] tracking-[-0.004em] text-white antialiased' : 'mt-1 min-w-0 break-words text-[13px] font-medium leading-[1.6] text-white'}>{end.value}</p>
                            </div>
                            {plainLayout && (
                              <div className="relative isolate shrink-0 self-center">
                                <div className="relative z-0 h-[56px] w-[60px] overflow-hidden rounded-[14px] bg-[#EDEFF3] ring-1 ring-black/[0.08]">
                                  {endPoint ? (
                                    <EnquiryLocationMap lat={endPoint.lat} lng={endPoint.lng} zoom={14} smallPin className="h-full w-full" />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                      <MapPin className="h-2 w-2 text-black/20" aria-hidden="true" />
                                    </div>
                                  )}
                                </div>
                                <span className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full bg-white/95 px-1 py-[1px] text-[5px] font-semibold leading-none text-black shadow-[0_4px_10px_-2px_rgba(15,23,42,0.28)] ring-1 ring-black/[0.06] backdrop-blur-[2px]">
                                  View Map
                                  <ChevronRight className="h-[4px] w-[4px]" aria-hidden="true" strokeWidth={2.6} />
                                </span>
                              </div>
                            )}
                            {!plainLayout && (
                              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-neutral-400" aria-hidden="true" strokeWidth={2} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setShowLocationPopup(true)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowLocationPopup(true); } }}
                    title="Show full location"
                    className={`${plainLayout ? 'mx-0 mt-6 cursor-pointer rounded-[32px] border-[0.5px] border-[#166534] bg-[#166534] px-3.5 py-2 shadow-[0_4px_12px_rgba(20,40,80,0.06)] transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:bg-[#14532D]' : 'mt-2.5 cursor-pointer rounded-[14px] border border-black/[0.07] bg-[#0B1B3A] px-3.5 py-2.5 transition-colors hover:bg-[#12294F] focus:outline-none focus-visible:bg-[#12294F]'}`}
                  >
                    {plainLayout ? (
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E11D2E] shadow-[0_6px_14px_-5px_rgba(225,29,46,0.55)]">
                          <MapPin className="h-[18px] w-[18px] text-white" aria-hidden="true" strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="min-w-0 break-words font-read text-[11.5px] font-semibold leading-[1.5] tracking-[-0.004em] text-white antialiased">
                            <span className="font-bold">At</span> {locationLine}
                          </p>
                        </div>
                        {locationLine && (
                          <div className="relative isolate shrink-0 self-center">
                            <div className="relative z-0 h-[72px] w-[80px] overflow-hidden rounded-[16px] bg-[#EDEFF3] ring-1 ring-black/[0.08]">
                              {hasMapPoint ? (
                                <EnquiryLocationMap lat={mapLat} lng={mapLng} zoom={16} smallPin className="h-full w-full" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <MapPin className="h-2 w-2 text-black/20" aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <span className="absolute bottom-1.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full bg-white/95 px-1 py-[2px] text-[6px] font-semibold leading-none text-black shadow-[0_4px_10px_-2px_rgba(15,23,42,0.28)] ring-1 ring-black/[0.06] backdrop-blur-[2px]">
                              View Map
                              <ChevronRight className="h-[4px] w-[4px]" aria-hidden="true" strokeWidth={2.6} />
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <p className={`${pillLabelCls} mb-2 w-full text-left`}>Location</p>
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col items-start">
                            <span className={discCls}>
                            <MapPin className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 pl-1 text-left">
                            <p className="mt-2 break-words text-[13px] font-medium leading-[1.6] text-neutral-900"><span className="font-bold text-black">At</span> {enquiry.location}</p>
                          </div>
                          <ChevronRight className="h-[18px] w-[18px] shrink-0 text-neutral-400" aria-hidden="true" strokeWidth={2} />
                        </div>
                      </>
                    )}
                  </div>
                  )}

                  {/* Posted + expiry — the plain layout shows expiry in the combined card above */}
                  {!plainLayout && (
                  <div className={"mt-2.5 rounded-[14px] border border-black/[0.07] bg-white px-3.5 py-2.5"}>
                    <div className="flex min-w-0 items-center">
                      {/* Expires In — deadline date above the live countdown */}
                      <div className="flex min-w-0 flex-nowrap items-center gap-1.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_10px_-4px_rgba(0,0,0,0.35)]">
                          <Clock className="h-[18px] w-[18px] text-[#B3121F]" aria-hidden="true" strokeWidth={2.2} />
                        </span>
                        <p className="text-[11px] font-bold leading-none tracking-[0.01em] text-white">Expires In</p>
                        {enquiry.deadline ? (
                          <>
                            <p className="min-w-0 flex-1 whitespace-nowrap px-1 text-center text-[11.5px] font-bold leading-[1.3] tracking-[-0.01em] text-white">{formatDeadlineReadable(enquiry.deadline)}</p>
                            <div className="shrink-0">
                              <CountdownTimer
                                deadline={enquiry.deadline}
                                showIcon={false}
                                className="[&>div]:!rounded-full [&>div]:!border-0 [&>div]:!bg-white [&>div]:!px-2.5 [&>div]:!py-1 [&>div]:!text-[11px] [&>div]:!font-bold [&>div]:!text-[#B3121F]"
                              />
                            </div>
                          </>
                        ) : (
                          <p className="text-[12.5px] font-medium leading-[1.25] text-white/80">No deadline</p>
                        )}
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Reference images — card row, between Posted and Additional notes */}
                  {enquiry.referenceImages && enquiry.referenceImages.length > 0 && (
                    plainLayout ? (
                      <div className="relative mx-0 mt-3 rounded-[16px] border-[0.5px] border-black bg-[#F7FAFC] py-3.5 pl-[11.5px] pr-3.5 shadow-[0_4px_12px_rgba(20,40,80,0.06)]">
                        <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center justify-center self-center">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600">
                          <ImageIcon className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex w-fit max-w-full gap-2.5 overflow-x-auto pb-1">
                            {enquiry.referenceImages.map((imageUrl, index) => (
                              <button
                                key={index}
                                type="button"
                                onClick={() => setLightboxImage(imageUrl)}
                                aria-label={`View reference image ${index + 1} larger`}
                                className="h-20 w-20 shrink-0 overflow-hidden rounded-xl transition-all active:scale-[0.98] active:opacity-80"
                              >
                                <img src={imageUrl} alt={`Reference image ${index + 1}`} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                              </button>
                            ))}
                          </div>
                        </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3.5 rounded-[14px] border-[0.5px] border-black bg-white p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <ImageIcon className="h-5 w-5 text-neutral-900" aria-hidden="true" />
                          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                            Reference images ({enquiry.referenceImages.length})
                          </h2>
                        </div>
                        <div className="flex justify-center gap-2.5 overflow-x-auto pb-1">
                          {enquiry.referenceImages.map((imageUrl, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => setLightboxImage(imageUrl)}
                              aria-label={`View reference image ${index + 1} larger`}
                              className="h-20 w-20 shrink-0 overflow-hidden rounded-xl transition-all active:scale-[0.98] active:opacity-80"
                            >
                              <img src={imageUrl} alt={`Reference image ${index + 1}`} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  )}

                  {/* Additional notes */}
                  {enquiry.notes && (
                    <div className={plainLayout ? plainSectionCls : 'mt-2.5 rounded-[14px] border border-black/[0.05] bg-neutral-100 px-3.5 py-2.5'}>
                      {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>Additional notes</p>}
                      <div className={plainLayout ? 'flex items-start gap-5' : 'flex items-center gap-3'}>
                        <div className="flex flex-col items-start">
                          <span className={discCls}>
                          <MessageSquare className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pl-1">
                          <p className={plainLayout ? 'break-words text-[13px] font-medium leading-[1.6] text-neutral-900' : 'mt-2 break-words text-[13px] font-medium leading-[1.6] text-neutral-900'}>{enquiry.notes}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Posted by + share — row of the card, above the Connect block */}
                  <div className="relative mx-3 mt-3 flex items-center justify-between gap-2">
                    <div className="inline-grid shrink-0 grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/user/${enquiry.userId}`)}
                        aria-label="View poster's profile"
                        className="relative -left-1 top-2 inline-flex box-border h-[24px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border-[0.5px] border-gray-300 bg-[#E5E7EB] px-2.5 py-1 shadow-[0_4px_12px_rgba(20,40,80,0.06)] transition-colors hover:bg-[#D1D5DB] active:scale-[0.98]"
                      >
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full ${posterProfile?.profilePicture ? 'bg-neutral-100' : 'bg-black'}`}>
                          {posterProfile?.profilePicture ? (
                            <img loading="lazy" decoding="async" src={posterProfile.profilePicture} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-[7px] w-[7px] text-white fill-white" />
                          )}
                        </span>
                        <span className="min-w-0 truncate text-[9px] font-normal leading-none tracking-[0.01em] text-neutral-600">
                          Posted by <span className="font-semibold text-neutral-800">{posterProfile?.username?.trim() || shortUserId(enquiry.userId)}</span>
                        </span>
                      </button>
                      <span className="inline-flex box-border h-[34px] w-full items-center justify-center whitespace-nowrap rounded-full border-0 bg-[#F7FAFC] px-2.5 py-2 text-[9px] font-medium tracking-[0.01em] text-neutral-600 shadow-[0_4px_12px_rgba(20,40,80,0.06)]" title={enquiry.createdAt ? formatDate(enquiry.createdAt) : "Recently"}>
                        Posted On <span className="ml-1 font-semibold text-neutral-900">{enquiry.createdAt ? formatDate(enquiry.createdAt) : "Recently"}</span>
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {enquiry.status && enquiry.status !== 'live' && <span className="scale-90">{getStatusBadge(enquiry.status)}</span>}
                        <div className="group/share-cluster relative flex h-[58px] w-[58px] shrink-0 items-center justify-center">
                          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.08),rgba(15,23,42,0.02)_55%,transparent_72%)]" />
                          <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] rounded-full border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]" />
                          <span aria-hidden="true" className="pointer-events-none absolute -left-0.5 -top-0.5 z-20 flex h-[16px] w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-[#34E27A] to-[#128C7E] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)] transition-transform duration-200 group-hover/share-cluster:-translate-y-0.5">
                            <WhatsAppIcon className="h-[8px] w-[8px] text-white" />
                          </span>
                          <span aria-hidden="true" className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-20 flex h-[16px] w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)] transition-transform duration-200 group-hover/share-cluster:translate-y-0.5">
                            <InstagramIcon className="h-[8px] w-[8px] text-white" />
                          </span>
                          <span aria-hidden="true" className="pointer-events-none absolute -right-0.5 -top-0.5 z-20 flex h-[16px] w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-[#3B8BFF] to-[#0B5ED7] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)] transition-transform duration-200 group-hover/share-cluster:-translate-y-0.5">
                            <FacebookIcon className="h-[8px] w-[8px] text-white" />
                          </span>
                          <span aria-hidden="true" className="pointer-events-none absolute -bottom-0.5 -left-0.5 z-20 flex h-[16px] w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B6B] to-[#C62828] ring-2 ring-white shadow-[0_2px_7px_rgba(15,23,42,0.20)] transition-transform duration-200 group-hover/share-cluster:translate-y-0.5">
                            <Mail className="h-[8px] w-[8px] text-white" strokeWidth={2.4} />
                          </span>
                          <button
                            type="button"
                            onClick={(e) => openShareMenu(e.currentTarget)}
                            aria-label="Share enquiry"
                            title="Share"
                            className="group/share relative flex h-[48px] w-[48px] items-center justify-center rounded-full bg-black text-white shadow-[0_10px_22px_-10px_rgba(15,23,42,0.38),0_2px_0_0_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-black transition-all duration-200 hover:scale-[1.05] hover:bg-black hover:shadow-[0_12px_26px_-10px_rgba(15,23,42,0.46),0_2px_0_0_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] active:scale-95 touch-manipulation"
                          >
                            <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1 h-[38%] rounded-full bg-white/[0.08] blur-[1px]" />
                            <Share2 className="relative h-[22px] w-[22px] text-white transition-transform duration-200 group-hover/share:scale-110" strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                  </div>
                  </div>

                  </div>
                  {/* Social share targets — WhatsApp, WhatsApp Status, Instagram DM & Story */}
                  {enquiry && (
                    <ShareMenu
                      open={shareMenuOpen}
                      onClose={() => setShareMenuOpen(false)}
                      anchorRef={shareBtnRef}
                      title={enquiry.title}
                      text={buildEnquiryShareText(enquiry, `${window.location.origin}/enquiry/${enquiry.id}`)}
                      url={`${window.location.origin}/enquiry/${enquiry.id}`}
                      imageUrl={wantedPhoto(enquiry)}
                      wanted={buildWantedCard(enquiry)}
                      regional={buildRegionalEnquiryPoster(enquiry)}
                    />
                  )}

                  {/* Connect — closes the card, below save/share. On a phone it
                      stays fixed above the bottom nav and never returns into
                      the page. */}
                  {!isEnquiryOwner && <div ref={connectSlotRef} aria-hidden="true" className="h-0" />}
                  {!isEnquiryOwner && isPhone && <div aria-hidden="true" style={{ height: connectCardHeight }} />}
                  {(() => {
                    const connectCardEl = (
                  <div
                    ref={connectCardRef}
                    data-connect-card=""
                    onTouchStart={(e) => { connectTouchX.current = e.touches[0].clientX; }}
                    onTouchEnd={(e) => {
                      const dx = e.changedTouches[0].clientX - connectTouchX.current;
                      if (dx < -60) setConnectCollapsed(true);
                    }}
                    className={isEnquiryOwner
                      ? `${plainSectionCls} mb-3 overflow-hidden p-0 !ring-0`
                      : `mb-3 rounded-[24px] border border-black/10 bg-gray-100 p-3 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.28),0_2px_6px_rgba(15,23,42,0.08)] ${isPhone ? `transition-[transform,opacity] duration-500 ease-out max-lg:fixed max-lg:inset-x-3 max-lg:z-[60] max-lg:mx-auto max-lg:max-w-[520px] ${connectScrolled ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[190%] opacity-0'}` : 'mt-5'}`}
                    style={!isEnquiryOwner && isPhone ? { bottom: 'calc(64px + env(safe-area-inset-bottom))' } : undefined}
                  >
                  <div className="space-y-4">
                    {user && enquiry.userId === user.uid ? (
                      <div className="space-y-3 p-4">
                        <button
                          onClick={() => navigate('/dashboard', { state: { scrollToEnquiryId: enquiry.id } })}
                          className="relative w-full h-14 overflow-hidden rounded-2xl border-0 bg-[#0B1B3A] font-bold text-[16px] text-white shadow-[0_12px_24px_-14px_rgba(11,27,58,0.9)] transition-colors duration-150 hover:bg-[#12294F] active:bg-[#09152C] touch-manipulation select-none"
                        >
                          <span className="relative z-10">Your Enquiry</span>
                        </button>
                        
                        {/* Upgrade Button - Only show for plans below premium (free, basic, standard) */}
                        {(() => {
                          // Always use selectedPlanId - don't use isPremium flag
                          const enquiryPlan = enquiry.selectedPlanId || 'free';
                          // Don't show upgrade button for premium (top tier) or pro (hidden for future)
                          if (enquiryPlan === 'premium' || enquiryPlan === 'pro') return false;
                          const upgradeOptions = getUpgradeOptions(
                            enquiryPlan, 
                            'free', // User payment plan - can be enhanced later
                            enquiry.createdAt,
                            null // Pro activation date
                          );
                          return upgradeOptions.length > 0;
                        })() && (() => {
                          const isExpired = enquiry.deadline && (() => {
                            const now = new Date();
                            const deadlineDate = enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline);
                            return deadlineDate < now;
                          })();
                          return !isExpired;
                        })() && (
                          <div className="pt-3">
                            <Button
                              onClick={handleUpgradeClick}
                              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm sm:text-xs py-2.5 sm:py-2 font-black shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] transition-all duration-200 rounded-xl min-h-[44px] hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden group/upgrade border-[0.5px] border-black"
                              size="sm"
                            >
                              {/* Physical button depth effect */}
                              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-xl pointer-events-none" />
                              {/* Shimmer effect */}
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/upgrade:translate-x-full transition-transform duration-700 pointer-events-none rounded-xl" />
                              <Crown className="h-4 w-4 sm:h-3.5 sm:w-3.5 mr-1.5 relative z-10" />
                              <span className="relative z-10">Upgrade to Premium</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      (() => {
                        const isExpired = enquiry.deadline && (() => {
                          const now = new Date();
                          const deadlineDate = enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline);
                          return deadlineDate < now;
                        })();
                        
                        return (
                          <Button
                            id="connect-buyer"
                            aria-label={isBuyerCatEnquiry ? 'Connect to the buyer' : 'Connect to the poster'}
                            onClick={handleRespond}
                            disabled={responding || enquiry.status !== 'live' || isExpired}
                            className="!w-full !h-[72px] !rounded-none !text-[16px] !font-bold !bg-gradient-to-b !from-[#2F7CF6] !to-[#1557D6] hover:!from-[#3B86F7] hover:!to-[#1B61E2] !text-white !rounded-2xl !border-0 !shadow-[0_12px_24px_-12px_rgba(47,124,246,0.95)] active:!shadow-[0_6px_14px_-8px_rgba(47,124,246,0.9)] !transition-all !duration-150 disabled:!opacity-50 disabled:!cursor-not-allowed !relative !overflow-hidden touch-manipulation select-none"
                          >
                            {responding ? (
                              <div className="flex items-center justify-center space-x-2 relative z-10">
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                                <span className="text-white">Opening...</span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center space-x-2 relative z-10">
                                <span className="max-w-[240px] truncate text-white">{isExpired ? 'Enquiry Expired' : 'Sell / Provide / Respond'}</span>
                              </div>
                            )}
                          </Button>
                        );
                      })()
                    )}
                  </div>
                  </div>
                    );
                    // A page ancestor can trap position:fixed, so on a phone the
                    // card is mounted straight on <body> and sticks like the footer.
                    if (!(!isEnquiryOwner && isPhone) || typeof document === 'undefined') {
                      return connectCardEl;
                    }
                    // Shrunk state: one round blue button, fixed in the same
                    // spot above the footer. Tapping it restores the card.
                    if (connectCollapsed) {
                      return createPortal(
                        <button
                          type="button"
                          onClick={() => setConnectCollapsed(false)}
                          aria-label="Open Connect"
                          title="Connect"
                          className={`fixed right-3 z-[60] flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-[#2F7CF6] to-[#1557D6] text-white shadow-[0_10px_24px_rgba(47,124,246,0.55)] transition-[transform,opacity] duration-300 active:scale-95 ${connectScrolled ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
                          style={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}
                        >
                          <MessageCircle className="h-6 w-6" />
                        </button>,
                        document.body
                      );
                    }
                    return createPortal(connectCardEl, document.body);
                  })()}
                  </div>
                </CardContent>
              </Card>

              {/* Admin Information (if available) */}
              {/*
              {(enquiry.adminNotes || enquiry.aiNotes) && (
                <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
                  <CardHeader className="pb-6 bg-gradient-to-r from-amber-50 to-orange-50">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                        <Shield className="h-5 w-5 text-amber-600" />
                      </div>
                      Admin Information
                    </h2>
                  </CardHeader>
                  <CardContent className="p-8 space-y-6">
                    {formatAdminNotes(enquiry.adminNotes) && (
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200/50">
                        <p className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          Admin Notes
                        </p>
                        <p className="text-blue-800 leading-relaxed">{formatAdminNotes(enquiry.adminNotes)}</p>
                      </div>
                    )}
                    {enquiry.aiNotes && (
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200/50">
                        <p className="text-sm font-semibold text-green-700 mb-3 flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          AI Analysis
                        </p>
                        <p className="text-green-800 leading-relaxed text-sm">{enquiry.aiNotes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              */}
            </div>

        </div>

        {/* Full-screen reference image viewer */}
        <ImageLightbox
          src={lightboxImage}
          alt="Reference image"
          onClose={() => setLightboxImage(null)}
        />

        {/* Complete location popup — opens when the Location card is tapped */}
        {showLocationPopup && enquiry && (
          <Dialog open={showLocationPopup} onOpenChange={setShowLocationPopup}>
            <DialogContent className="mx-0 w-[calc(100vw-1.5rem)] max-w-sm rounded-[26px] border-0 p-4 text-left [&>button:focus]:ring-0 [&>button:focus]:ring-offset-0 [&>button:focus]:outline-none [&>button:focus-visible]:outline-none">
              <DialogHeader className="mb-3">
                <DialogTitle className="flex items-center gap-2 font-chip text-[10px] font-semibold uppercase tracking-[0.14em] text-black/50">
                  <MapPin className="h-4 w-4 text-[#E11D2E]" aria-hidden="true" />
                  Complete Location
                </DialogTitle>
              </DialogHeader>
              {hasMapPoint && (
                <div className="h-[230px] w-full overflow-hidden rounded-2xl ring-1 ring-inset ring-[#0B1B3A]/10">
                  <EnquiryLocationMap lat={mapLat} lng={mapLng} zoom={16} interactive className="h-full w-full" />
                </div>
              )}
              {routeEnds ? (
                <div className="mt-3 space-y-2">
                  {[
                    { key: 'from', label: 'From', value: routeEnds.from },
                    { key: 'to', label: 'To', value: routeEnds.to },
                  ].filter((end) => end.value).map((end) => (
                    <div key={end.key} className="flex items-start gap-3 rounded-2xl border border-black/[0.07] bg-[#F7FAFC] px-3.5 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E11D2E]">
                        <MapPin className="h-[16px] w-[16px] text-white" aria-hidden="true" strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-chip text-[9px] font-semibold uppercase leading-none tracking-[0.12em] text-black/50">{end.label}</p>
                        <p className="mt-1 break-words font-read text-[13.5px] font-semibold leading-[1.5] text-black">{end.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 break-words font-read text-[14px] font-semibold leading-[1.55] text-black">{locationLine}</p>
              )}
              <a
                href={locationMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-black px-4 py-3 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                Open in Google Maps
                <ChevronRight className="h-4 w-4" aria-hidden="true" strokeWidth={2.4} />
              </a>
            </DialogContent>
          </Dialog>
        )}

        {/* Payment Plan Selector Modal for Upgrades */}
        {showPaymentSelector && enquiry && (
          <Dialog open={showPaymentSelector} onOpenChange={setShowPaymentSelector}>
            <DialogContent className="max-w-6xl w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] md:w-full max-h-[98vh] sm:max-h-[95vh] md:max-h-[90vh] overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6 lg:p-8 mx-auto">
              <DialogHeader className="mb-3 sm:mb-4 md:mb-6 lg:mb-8">
                <DialogTitle className="text-base sm:text-lg md:text-xl font-extrabold text-center mb-2 sm:mb-2.5 md:mb-3 flex items-center justify-center gap-2 sm:gap-2.5 px-2">
                  <Crown className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-black flex-shrink-0" />
                  <span className="break-words text-gray-900">Upgrade Plan for "{enquiry.title}"</span>
                </DialogTitle>
                <DialogDescription className="text-center text-xs sm:text-sm md:text-base text-gray-600 leading-relaxed font-medium px-2">
                  Select a plan to unlock premium responses
                </DialogDescription>
              </DialogHeader>
              
              <div className="mt-1 sm:mt-2 md:mt-3 lg:mt-4">
                <PaymentPlanSelector
                  currentPlanId={currentPlan}
                  enquiryId={enquiry.id}
                  userId={user?.uid || ''}
                  onPlanSelect={handlePlanSelect}
                  isUpgrade={true}
                  enquiryCreatedAt={enquiry.createdAt}
                  className="max-w-6xl mx-auto w-full"
                  user={user}
                />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </Layout>
  );
};

export default EnquiryDetail;






