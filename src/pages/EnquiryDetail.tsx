import { useState, useEffect, useRef } from 'react';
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
  ChevronRight,
  MoreHorizontal,
  Check,
  Dog,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { shortUserId } from '@/lib/userDisplayName';
import ShareMenu from '@/components/ShareMenu';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PAYMENT_PLANS, getUpgradeOptions } from '@/config/paymentPlans';
import { buildEnquiryShareText } from '@/lib/enquiryShare';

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
  details?: { brand?: string; year?: string; variant?: string; transmission?: string; fuelType?: string; mobileBrand?: string; mobileModel?: string; ram?: string; memory?: string; jobDirection?: string; skills?: string; experience?: string; jobType?: string; workMode?: string; education?: string; stream?: string; listingType?: string; landArea?: string; builtUpArea?: string; houseArea?: string; houseBhk?: string; subcategory?: string; petBreed?: string; petTraining?: string; laptopBrand?: string; laptopModel?: string; laptopProcessor?: string; laptopStorage?: string; cameraBrand?: string; cameraModel?: string; audioBrand?: string; audioModel?: string; sneakerBrand?: string; sneakerAudience?: string; sneakerModel?: string; sneakerSize?: string } | null;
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
  // Full-location popup — opened from the Location card below the description
  const [showLocationPopup, setShowLocationPopup] = useState(false);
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

  const openShareMenu = async () => {
    if (!enquiry) return;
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
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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
  const budgetLabel = isJobCatEnquiry ? 'Salary' : 'Budget';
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
  const plainLayout = true;
  // Divider between rows is an inset hairline (via ::before) so it stops short
  // of the card's left and right edges instead of running edge to edge.
  const plainShellCls = 'relative bg-white px-5 py-6 shadow-[-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10)] '
    + 'before:absolute before:inset-x-5 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-black/30 before:to-transparent before:content-[\'\'] '
  const plainRowCls = `flex items-center gap-3.5 ${plainShellCls}`;
  // Detail sections stack their label chip above the icon + value row, so the
  // heading never collides with the icon on short rows.
  const plainSectionCls = `flex flex-col ${plainShellCls}`;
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
  const discCls = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600';
  const glyphCls = 'text-white';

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
    return <LoadingAnimation message="Loading enquiry details" />;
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

  return (
    <Layout>
      <div className="min-h-screen bg-[#F6F6F3]">
        {/* Header - Matching Profile Background - Full Width */}
        {/* Header — slim editorial meta strip; the enquiry title lives once, in the card below */}
        <div className="relative bg-black text-white flex items-start min-h-[165px] sm:min-h-[176px]">
          {/* Back button pinned to the header's top-left corner, matching the
              sell/enquiry form headers. */}
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="absolute left-2 top-2 sm:left-4 sm:top-4 rounded-full p-2 hover:bg-white/10 transition-colors z-50"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
          </Button>
          {/* LIVE badge pinned to the header's top-right corner, level with the back button. */}
          {enquiry.status === 'live' && (
            <div className="absolute right-2 top-2 z-50 sm:right-4 sm:top-4">{getStatusBadge(enquiry.status)}</div>
          )}
          {/* Meta row sits high: just under the corner controls, not centred. */}
          <div className="mx-auto w-full max-w-4xl px-4 pb-4 pt-12 sm:px-6 sm:pb-5 sm:pt-14">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">Need</span>
              {enquiry.category && (
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">{enquiry.category}</span>
              )}
              {enquiry.isUrgent && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
                  <Clock className="h-3 w-3" aria-hidden="true" /> Urgent
                </span>
              )}
              {((userProfile?.isProfileVerified ||
                 userProfile?.isVerified ||
                 userProfile?.trustBadge ||
                 userProfile?.isIdentityVerified) ||
                enquiry.idFrontImage ||
                enquiry.idBackImage ||
                enquiry.isProfileVerified ||
                enquiry.userProfileVerified ||
                (enquiry as any).userVerified) && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
                  <CheckCircle className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
                </span>
              )}
              {enquiry.deadline && (
                <span className="ml-auto flex items-center gap-2">
                  {formatDeadlineReadable(enquiry.deadline) && (
                    <span className="text-[10px] font-medium text-white/50">before {formatDeadlineReadable(enquiry.deadline)}</span>
                  )}
                  <CountdownTimer
                    deadline={enquiry.deadline}
                    showIcon={false}
                    className="[&_*]:!border-red-600 [&_*]:!bg-red-600 [&_*]:!text-white [&_*]:!font-semibold text-[10px]"
                  />
                </span>
              )}
            </div>
          </div>
        </div>
        {/* Content - Inside Container */}
        {/* Lifted so the enquiry card overlaps the black band, exactly like the
            For Sale listing detail card sits on its header. */}
        <div className="relative z-10 max-w-[95rem] mx-auto px-1 sm:px-6 lg:px-8 -mt-10 sm:-mt-14 pb-28 sm:pb-6">
          <div className="space-y-4 sm:space-y-6">
              {/* Enquiry Details - Professional Design */}
              <Card className="relative overflow-hidden rounded-[20px] border-2 border-black bg-transparent shadow-none">
                {/* Card Content - Enhanced White Background */}
                <CardContent className="relative z-10 p-0">
                  {/* Title block — LOOKING FOR pill, title, reference image, spec chips */}
                  <div className={`relative ${plainLayout ?                         'rounded-t-[18px] rounded-b-none bg-white px-5 pb-2 pt-5 shadow-[0_-1.5px_0_0_rgba(17,24,39,0.10),-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_10px_14px_-8px_rgba(17,24,39,0.22)]' : 'rounded-[14px] border border-black/[0.08] bg-white p-4'}`}>
                    {/* More actions — plain black dots at the tile's top-right */}
                    <div className="absolute right-3 top-3 z-20">
                      <button
                        ref={moreBtnRef}
                        onClick={() => setMoreMenuOpen(o => !o)}
                        aria-label="More actions"
                        aria-expanded={moreMenuOpen}
                        title="More"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-black transition-colors hover:bg-neutral-100 active:scale-95 touch-manipulation"
                      >
                        <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={2.2} />
                      </button>
                      {moreMenuOpen && (
                        <div ref={moreMenuRef} className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-xl border border-black/[0.08] bg-white py-1 shadow-lg">
                          <button
                            onClick={() => { handleSave(); setMoreMenuOpen(false); }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 border-b border-neutral-100 px-3.5 py-3 text-left text-xs font-semibold text-black transition-colors hover:bg-neutral-50"
                          >
                            <Bookmark className={`h-4 w-4 shrink-0 ${savedEnquiries.includes(enquiry.id) ? 'fill-black' : ''}`} />
                            {savedEnquiries.includes(enquiry.id) ? 'Remove from saved' : 'Save enquiry'}
                          </button>
                          {user && enquiry.userId !== user.uid && (
                            <button
                              onClick={() => { setMoreMenuOpen(false); navigate(`/report-user/${enquiry.userId}?enquiryId=${enquiry.id}`); }}
                              className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-3 text-left text-xs font-semibold text-black transition-colors hover:bg-neutral-50"
                            >
                              <Flag className="h-4 w-4 shrink-0 text-red-600" />
                              Flag / Report
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-start gap-3 pr-10">
                      <div className="min-w-0 flex-1">
                        {plainLayout ? (
                          <span className="flex items-center gap-2">
                            <span className="h-3.5 w-[3px] shrink-0 bg-red-600" aria-hidden="true" />
                            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Looking for</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[9px] font-bold uppercase leading-none tracking-[0.06em] text-white">
                            <Search className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            Looking for
                          </span>
                        )}
                        <h1 className={`break-words font-heading font-extrabold tracking-[-0.02em] text-neutral-900 ${plainLayout ? 'mt-2 text-[29px] leading-[1.08] [text-wrap:balance]' : 'mt-2 text-[25px] leading-[1.15]'}`}>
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
                          className="shrink-0 transition-all active:scale-[0.98] active:opacity-80"
                        >
                          <img decoding="async" src={enquiry.referenceImages[0]}
                            alt=""
                            loading="lazy"
                            className="h-[112px] w-[112px] shrink-0 rounded-full border-[3px] border-black object-cover sm:h-36 sm:w-36"
                          />
                        </button>
                      )}
                    </div>

                    {/* Spec chips */}
                    {(() => {
                      const d = enquiry.details;
                      if (!d) return null;
                      const isSeeking = d.jobDirection === 'seeking';
                      const jobDir = d.jobDirection === 'hiring' ? 'Hiring' : d.jobDirection === 'seeking' ? 'Open To Work' : null;
                      const isHiring = !isSeeking && jobDir === 'Hiring' && String(enquiry.category || '').toLowerCase().includes('job');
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
                        d.subcategory && { label: null, value: String(d.subcategory), subcategory: true },
                        // Pets: the breed (no label, like the pet type) and the training.
                        d.petBreed && { label: null, value: String(d.petBreed), subcategory: true },
                        d.petTraining && { label: 'Training', value: String(d.petTraining) },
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
                      const ChipIcon = ({ icon, logoUrl }: { icon?: string; logoUrl?: string | null }) => {
                        const isLogo = (icon === 'brand' || icon === 'mobileBrand' || icon === 'sneakerBrand') && !!logoUrl;
                        // Logos keep their own aspect ratio so wide marks (Bentley,
                        // Land Rover) stay legible instead of shrinking into a square.
                        if (isLogo) return <img decoding="async" src={logoUrl as string} alt="" className="h-6 w-auto max-w-[72px] shrink-0 object-contain" loading="lazy" />;
                        if (icon === 'dog') return <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-red-700 bg-red-700 text-white"><Dog className="h-[10px] w-[10px]" strokeWidth={2.4} /></span>;
                        if (icon === 'nopets') return <NoPetsIcon className="h-3.5 w-3.5 shrink-0" />;
                        const glyph = icon === 'gear' ? <GearShifterIcon className="h-[10px] w-[10px]" />
                          : icon === 'fuel' ? <Fuel className="h-[10px] w-[10px]" />
                          : icon === 'calendar' ? <Calendar className="h-[10px] w-[10px]" />
                          : icon === 'variant' ? <Tag className="h-[10px] w-[10px]" />
                          : null;
                        if (!glyph) return null;
                        return <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-red-700 bg-red-700 text-white">{glyph}</span>;
                      };
                      return (
                        <div className={`flex flex-wrap gap-2 ${plainLayout ? 'mb-4 mt-6 justify-center' : 'mb-1 mt-5 justify-center'}`}>
                          {chips.map((c: any) => (
                            c.subcategory ? (
                              <span key={c.value} className={`inline-flex max-w-full items-center whitespace-normal break-words rounded-xl border-0 bg-neutral-100 px-2.5 py-1 text-left font-bold font-chip text-black shadow-[0_-1.5px_0_0_rgba(17,24,39,0.10),-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_8px_12px_-6px_rgba(17,24,39,0.22)] ${plainLayout ? 'text-[11px] leading-relaxed' : 'text-[11px] leading-[1.45]'}`}>
                                {c.value}
                              </span>
                            ) : c.big ? (
                              <span key={c.label || c.value} className="inline-flex max-w-full items-center justify-center gap-1 whitespace-normal break-words rounded-xl border-0 bg-neutral-100 px-2.5 py-1 text-[11px] font-black font-chip uppercase text-black shadow-[0_-1.5px_0_0_rgba(17,24,39,0.10),-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_8px_12px_-6px_rgba(17,24,39,0.22)]">
                                {c.label ? <span className="text-[6px] font-semibold whitespace-nowrap rounded-[3px] border-0 bg-red-600 px-[3px] py-[1px] uppercase leading-none tracking-wide text-white">{c.label}:</span> : null}
                                {c.value}
                              </span>
                            ) : (
                              <span key={c.label || c.value} className="inline-flex max-w-full items-center gap-1 whitespace-normal break-words rounded-xl border-0 bg-neutral-100 px-2.5 py-1 text-[11px] font-black font-chip leading-none text-black shadow-[0_-1.5px_0_0_rgba(17,24,39,0.10),-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_8px_12px_-6px_rgba(17,24,39,0.22)]">
                                <ChipIcon icon={c.icon} logoUrl={c.logoUrl} />
                                {c.label ? <span className="text-[6px] font-semibold whitespace-nowrap rounded-[3px] border-0 bg-red-600 px-[3px] py-[1px] uppercase leading-none tracking-wide text-white">{c.label}:</span> : null}
                                {c.value}
                              </span>
                            )
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Description */}
                  {plainLayout ? (
                    <div className={plainSectionCls}>
                      <div className="flex items-start gap-5">
                        <div className="flex flex-col items-start">
                          <span className={discCls}>
                          <FileText className={`h-5 w-5 ${glyphCls}`} aria-hidden="true" />
                          </span>
                        </div>
                        <p className="min-w-0 flex-1 pl-8 whitespace-pre-line break-words font-read text-[14px] font-semibold leading-[1.65] tracking-[-0.008em] text-black antialiased">{enquiry.description}</p>
                      </div>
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

                  {/* Budget */}
                  <div className={plainLayout ? plainSectionCls : 'mt-2.5 rounded-[14px] border border-black/[0.07] bg-white px-3.5 py-2.5'}>
                    {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>{budgetLabel}</p>}
                    <div className={plainLayout ? 'flex items-center gap-5' : 'flex items-center gap-3'}>
                      <div className="flex flex-col items-start">
                        <span className={discCls}>
                        <IndianRupee className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={2} />
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-2 pl-8 text-left">
                        {plainLayout && (
                          <span className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl border-0 bg-neutral-100 px-2 py-[3px] font-chip text-[10px] font-black lowercase leading-none text-black shadow-[0_-1.5px_0_0_rgba(17,24,39,0.10),-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_8px_12px_-6px_rgba(17,24,39,0.22)]">{budgetLabel}</span>
                        )}
                        <p className={plainLayout ? 'min-w-0 whitespace-nowrap font-jakarta text-[17px] font-bold leading-[1.15] tracking-[-0.025em] text-black tabular-nums antialiased sm:text-[19px]' : 'mt-2 break-words text-[19px] font-semibold leading-tight tracking-[-0.01em] text-neutral-900'}>
                          {enquiry.budgetOpenToDiscussion ? 'Open to discussion' : formatBudget(enquiry.budget)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setShowLocationPopup(true)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowLocationPopup(true); } }}
                    title="Show full location"
                    className={`${plainLayout ? `${plainSectionCls} cursor-pointer transition-colors hover:bg-neutral-50 focus:outline-none focus-visible:bg-neutral-50` : 'mt-2.5 cursor-pointer rounded-[14px] border border-black/[0.07] bg-white px-3.5 py-2.5 transition-colors hover:bg-neutral-50 focus:outline-none focus-visible:bg-neutral-50'}`}
                  >
                    {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>Location</p>}
                    <div className={plainLayout ? 'flex items-start gap-5' : 'flex items-center gap-3'}>
                      <div className="flex flex-col items-start">
                        <span className={discCls}>
                        <MapPin className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pl-8 text-left">
                        <p className={plainLayout ? 'font-read min-w-0 break-words text-[13.5px] font-semibold leading-[1.6] tracking-[-0.006em] text-neutral-900 antialiased' : 'mt-2 break-words text-[13px] font-medium leading-[1.6] text-neutral-900'}><span className="font-bold text-black">At</span> {enquiry.location}</p>
                      </div>
                      <ChevronRight className="h-[18px] w-[18px] shrink-0 text-neutral-400" aria-hidden="true" strokeWidth={2} />
                    </div>
                  </div>

                  {/* Deadline + live countdown */}
                  <div className={plainLayout ? plainSectionCls : 'mt-2.5 rounded-[14px] border border-black/[0.07] bg-white px-3.5 py-2.5'}>
                    {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>Deadline</p>}
                    <div className={plainLayout ? 'flex items-center gap-5' : 'flex items-center gap-3'}>
                      <div className="flex flex-col items-start">
                        <span className={discCls}>
                        <Calendar className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 items-center justify-start pl-8 text-left">
                        {enquiry.deadline ? (
                          <div className="flex min-w-0 flex-wrap items-center justify-start gap-x-2.5 gap-y-1">
                            {formatDeadlineReadable(enquiry.deadline) && (
                              <p className={plainLayout ? 'font-read min-w-0 whitespace-normal break-words text-[13.5px] font-bold leading-tight tracking-[-0.006em] text-neutral-900 antialiased' : 'mt-1.5 whitespace-nowrap text-[13px] font-bold leading-tight text-black'}>
                                <span className="font-read font-bold text-black">before</span> {formatDeadlineReadable(enquiry.deadline)}
                              </p>
                            )}
                            <span className="min-w-0 shrink-0 border-l border-neutral-200 pl-2.5"><CountdownTimer deadline={enquiry.deadline} /></span>
                          </div>
                        ) : (
                          <p className={plainLayout ? 'text-[13px] font-medium leading-tight text-neutral-500' : 'mt-2 text-[13px] font-medium leading-tight text-neutral-500'}>No deadline</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Posted */}
                  <div className={plainLayout ? plainSectionCls : 'mt-2.5 rounded-[14px] border border-black/[0.07] bg-white px-3.5 py-2.5'}>
                    {!plainLayout && <p className={`${pillLabelCls} mb-2 w-full text-left`}>Posted</p>}
                    <div className={plainLayout ? 'flex items-center gap-5' : 'flex items-center gap-3'}>
                      <div className="flex flex-col items-start">
                        <span className={discCls}>
                        <Clock className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 items-center justify-start pl-8 text-left">
                        <p className={plainLayout ? 'min-w-0 font-read break-words text-[13.5px] font-semibold leading-[1.6] tracking-[-0.006em] text-neutral-900 antialiased' : 'mt-2 break-words text-[13px] font-medium leading-[1.6] text-neutral-900'} title={enquiry.createdAt ? formatDate(enquiry.createdAt) : 'Recently'}>
                          <span className="font-bold text-black">Posted on</span> {enquiry.createdAt ? formatDate(enquiry.createdAt) : 'Recently'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Reference images — card row, between Posted and Additional notes */}
                  {enquiry.referenceImages && enquiry.referenceImages.length > 0 && (
                    plainLayout ? (
                      <div className={plainSectionCls}>
                        <div className="flex items-center gap-5">
                        <div className="flex flex-col items-center justify-center self-center">
                          <span className={discCls}>
                          <ImageIcon className={`h-[18px] w-[18px] ${glyphCls}`} aria-hidden="true" strokeWidth={1.9} />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pl-8">
                          <div className="mx-auto flex w-fit max-w-full gap-2.5 overflow-x-auto pb-1">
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
                      <div className="mt-3.5 rounded-[14px] border border-black/[0.08] bg-white p-4">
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
                        <div className="min-w-0 flex-1 pl-8">
                          <p className={plainLayout ? 'break-words text-[13px] font-medium leading-[1.6] text-neutral-900' : 'mt-2 break-words text-[13px] font-medium leading-[1.6] text-neutral-900'}>{enquiry.notes}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Posted by + share — row of the card, above the Connect block */}
                  <div className={`${plainRowCls} justify-between !shadow-[-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10)]`}>
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 pr-2">
                      <span className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center overflow-hidden rounded-full ${posterProfile?.profilePicture ? 'bg-neutral-100' : 'bg-black'}`}>
                        {posterProfile?.profilePicture ? (
                          <img loading="lazy" decoding="async" src={posterProfile.profilePicture} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <User className="h-[10px] w-[10px] text-white fill-white" />
                        )}
                      </span>
                      <p className="min-w-0 truncate text-[11px] font-normal tracking-[0.01em] text-neutral-500">
                        Posted by <span className="font-semibold text-neutral-900">{posterProfile?.username?.trim() || shortUserId(enquiry.userId)}</span>
                      </p>
                    </div>
                    <div className="relative flex shrink-0 items-center gap-2">
                      <button
                        ref={shareBtnRef}
                        onClick={openShareMenu}
                        aria-label="Share enquiry"
                        title="Share"
                        className="flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-black bg-black text-white transition-colors hover:bg-neutral-900 active:scale-95 touch-manipulation"
                      >
                        <Share2 className="h-6 w-6" strokeWidth={2} />
                      </button>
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
                      imageUrl={enquiry.referenceImages?.[0]}
                    />
                  )}

                  {/* Connect — closes the card, below save/share */}
                  <div className={`${plainSectionCls} rounded-b-[18px] !shadow-[-1.5px_0_0_0_rgba(17,24,39,0.10),1.5px_0_0_0_rgba(17,24,39,0.10),0_3px_0_0_rgba(17,24,39,0.22),0_8px_12px_-6px_rgba(17,24,39,0.22)]`}>
                  <div className="space-y-4">
                    {user && enquiry.userId === user.uid ? (
                      <div className="space-y-3">
                        <p className="text-xs sm:text-xs text-gray-600 mb-4 leading-relaxed">View responses and manage from dashboard</p>
                        <button
                          disabled
                          className="w-full h-[50px] sm:h-[54px] !text-[15px] !rounded-2xl !border-[1.5px] !border-black bg-black text-white cursor-not-allowed font-black flex items-center justify-center select-none opacity-90"
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Your Enquiry
                        </button>
                        <button
                          onClick={() => navigate('/dashboard')}
                          className="w-full h-[50px] sm:h-[54px] !text-[15px] !rounded-2xl !border-0 relative overflow-hidden transition-colors !duration-150 !bg-gray-200 hover:!bg-gray-50 active:!bg-gray-300 !text-black !shadow-none font-black touch-manipulation select-none"
                        >
                          <span className="relative z-10">View Dashboard</span>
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
                            onClick={handleRespond}
                            disabled={responding || enquiry.status !== 'live' || isExpired}
                            className="!w-full !h-16 !text-lg !font-black !bg-black hover:!bg-gray-900 !text-white !rounded-2xl !border-0 !shadow-none active:!shadow-none !transition-all !duration-150 disabled:!opacity-50 disabled:!cursor-not-allowed !relative !overflow-hidden touch-manipulation select-none"
                          >
                            {responding ? (
                              <div className="flex items-center justify-center space-x-2 relative z-10">
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                                <span className="text-white">Opening...</span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center space-x-2 relative z-10">
                                <span className="text-white">{isExpired ? 'Enquiry Expired' : isBuyerCatEnquiry ? 'Connect Buyer' : 'Connect'}</span>
                              </div>
                            )}
                          </Button>
                        );
                      })()
                    )}
                  </div>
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
            <DialogContent className="mx-0 max-w-sm w-[calc(100vw-2rem)] rounded-2xl border-[1.5px] border-black p-6 text-center [&>button:focus]:ring-0 [&>button:focus]:ring-offset-0 [&>button:focus]:outline-none [&>button:focus-visible]:outline-none">
              <DialogHeader className="mb-2">
                <DialogTitle className="text-[10px] font-black uppercase tracking-[0.14em] text-gray-500 flex items-center justify-center gap-2">
                  <MapPin className="h-4 w-4 text-red-600" />
                  Complete Location
                </DialogTitle>
              </DialogHeader>
              <p className="text-sm sm:text-base font-bold text-black break-words leading-snug">{enquiry.location}</p>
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






