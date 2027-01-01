import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { displayNameForUser } from "@/lib/userDisplayName";
import { useChats } from "@/contexts/ChatContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useTheme } from "next-themes";
import { Menu, X, Home, Search, Plus, User, Settings, LogOut, BarChart3, FileText, MessageSquare, MessageCircle, Phone, ChevronDown, Crown, Moon, Sun, Store, Heart, ShoppingBag, ArrowLeft } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import enqirShield from "@/assets/enqir-shield.png";
import { lazy, Suspense } from "react";
// Static import: a lazy fallback around {children} replaced the page tree
// while the chunk loaded, which reset open forms (Post Enquiry lost its title).
import MobileAIController from "./MobileAIController";
// Lazy load heavy non-critical components to reduce initial bundle size
const Footer = lazy(() => import("./Footer"));
const GlobalSearchPopup = lazy(() => import("./GlobalSearchPopup"));
const AIChatbot = lazy(() => import("./AIChatbot"));
const SmartNotifications = lazy(() => import("./SmartNotifications"));
const NotificationManagerLazy = lazy(() => import("./NotificationManager").then(m => ({ default: m.NotificationManager })));
const SignOutDialog = lazy(() => import("./SignOutDialog"));
// PRO PLAN - KEPT FOR FUTURE UPDATES
// import { getProEnquiriesRemaining } from "@/services/paymentService";
import { collection, query, getDocs, getDoc, doc, onSnapshot, where } from "firebase/firestore";
import { db } from "@/firebase";
import { withTimeout } from "@/lib/firestoreSafe";
import { fadeInUp, staggerContainer } from "@/lib/motion";
import { usePerformanceOptimizations } from "@/hooks/use-performance";


/** Hand-drawn doodle ring for the white border of the + menu circles:
 *  a sketchy double ring, stitched dashes, little ticks and dots. */
function PopupBorderDoodle({ accent = '#111827', rotate = 0 }: { accent?: string; rotate?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {/* soft inner guide so the ring reads as part of the border */}
      <circle cx="50" cy="50" r="48.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
      {/* sketchy outer ring — uneven dashes, rounded caps */}
      <circle
        cx="50.4"
        cy="49.7"
        r="47.2"
        fill="none"
        stroke={accent}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeDasharray="4.5 3 1.2 3.4 6 2.6 2 3.8"
        opacity="0.85"
      />
      {/* second pass, slightly offset, for the hand-drawn double-line look */}
      <circle
        cx="49.7"
        cy="50.3"
        r="47.4"
        fill="none"
        stroke={accent}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeDasharray="0.8 11 5 6 1 9"
        opacity="0.45"
      />
      {/* tick marks at the compass points */}
      <g stroke={accent} strokeWidth="1.8" strokeLinecap="round" opacity="0.95">
        <path d="M49.6 1.6v4.2" />
        <path d="M50.5 94.2v4" />
        <path d="M1.8 50.4h4" />
        <path d="M94.2 49.6h4" />
      </g>
      {/* little arcs on the diagonals */}
      <g stroke={accent} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75">
        <path d="M78.5 13.4a3 3 0 0 1 4 1.6" />
        <path d="M17.5 85a3 3 0 0 1 4-1.4" />
        <path d="M86.2 76.8a3 3 0 0 0 2.6 3.6" />
        <path d="M11.4 22.4a3 3 0 0 0 2.8-3.4" />
      </g>
      {/* scattered dots */}
      <g fill={accent} opacity="0.7">
        <circle cx="63" cy="6.2" r="1.1" />
        <circle cx="37" cy="93.6" r="1.1" />
        <circle cx="93.6" cy="62.6" r="1.1" />
        <circle cx="6.4" cy="37.4" r="1.1" />
        <circle cx="72" cy="88" r="0.9" />
        <circle cx="28" cy="12" r="0.9" />
      </g>
      {/* tiny cross marks */}
      <g stroke={accent} strokeWidth="1.1" strokeLinecap="round" opacity="0.55">
        <path d="M67.5 30.5l2.4-2.4M69.9 30.5l-2.4-2.4" />
        <path d="M30.1 69.5l2.4 2.4M32.5 69.5l-2.4 2.4" />
      </g>
    </svg>
  );
}

export default function Layout({ children, showNavigation = true }: { children: React.ReactNode; showNavigation?: boolean }) {
  const { user, signOut, isProfileVerified, profileVerificationStatus, loading: authLoading, savedFullName, savedUsername } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [unreadResponseCount, setUnreadResponseCount] = useState(0);
  // Badge for the Likes (heart) icon — new listings/enquiries in liked categories
  const [likesBadgeCount, setLikesBadgeCount] = useState(0);
  // True when the user has any category or keyword selected in Likes / Notify
  const [hasLikesSelection, setHasLikesSelection] = useState(false);
  // Global search popup opened from the footer on pages other than home
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  
  // Apply performance optimizations
  usePerformanceOptimizations();
  // Get preloaded chats from context (will be empty array if not available)
  let preloadedChatsContext: { allChats: any[]; loading?: boolean } | null = null;
  try {
    preloadedChatsContext = useChats();
  } catch {
    // ChatProvider not available yet, will use fallback method
    preloadedChatsContext = null;
  }
  const isMobile = useIsMobile();
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [mounted, setMounted] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  // On first load of Live Enquiries and Marketplace, lift the footer + button
  // and settle it down once the user starts scrolling.
  const [footerPlusLifted, setFooterPlusLifted] = useState(() => location.pathname === '/enquiries' || location.pathname === '/browse' || location.pathname === '/sell/marketplace');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const liftPath = location.pathname === '/enquiries' || location.pathname === '/browse' || location.pathname === '/sell/marketplace';
    if (!liftPath) {
      setFooterPlusLifted(false);
      return;
    }
    setFooterPlusLifted(true);
    const onScroll = () => {
      if (window.scrollY > 8) {
        setFooterPlusLifted(false);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // Count unread chat messages - Optimized version
  useEffect(() => {
    if (!user?.uid) {
      setUnreadChatCount(0);
      return;
    }

    let timeoutId: NodeJS.Timeout;
    let isMounted = true;

    const countUnreadChats = async () => {
      try {
        // OPTIMIZATION: Use preloaded chat data if available (much faster!)
        // Get fresh preloaded chats from context (may have updated since component render)
        const currentPreloadedChats = preloadedChatsContext?.allChats || [];
        
        if (currentPreloadedChats && currentPreloadedChats.length > 0) {
          // Filter to only active, non-disabled chats
          const activeThreads = currentPreloadedChats.filter(chat => 
            chat.enquiryId && 
            chat.sellerId && 
            !chat.isDisabled
          );
          
          // Create set of thread keys for quick lookup
          const threadKeys = new Set(
            activeThreads.map(chat => `${chat.enquiryId}_${chat.sellerId}`)
          );
          
          // Only fetch messages for these specific threads (much smaller query)
          const chatMessagesQuery = query(collection(db, "chatMessages"));
          const snapshot = await withTimeout(getDocs(chatMessagesQuery), 12000, 'Unread chat read');
          
          const threadsWithUnread = new Set<string>();
          
          // Process only messages from user's threads
          snapshot.docs.forEach((docSnap) => {
            const messageData = docSnap.data();
            const enquiryId = messageData.enquiryId;
            const sellerId = messageData.sellerId;
            const senderId = messageData.senderId;
            
            if (!enquiryId || !sellerId || !senderId) return;
            if (messageData.isSystemMessage) return;
            if (senderId === user.uid) return; // Skip own messages
            if (messageData.dismissed === true) return; // Skip dismissed warnings
            
            const threadKey = `${enquiryId}_${sellerId}`;
            
            // Only check threads we know the user is involved in
            if (!threadKeys.has(threadKey)) return;
            
            // Check if already marked as unread
            if (threadsWithUnread.has(threadKey)) return;
            
            const readKey = `chat_read_${user.uid}_${threadKey}`;
            const lastViewedTime = localStorage.getItem(readKey);
            
            const messageTime = messageData.timestamp?.toDate 
              ? messageData.timestamp.toDate().getTime() 
              : (messageData.timestamp ? new Date(messageData.timestamp).getTime() : 0);
            
            if (lastViewedTime) {
              const viewedTime = parseInt(lastViewedTime, 10);
              if (messageTime > viewedTime) {
                threadsWithUnread.add(threadKey);
              }
            } else {
              // Never viewed - mark as unread
              threadsWithUnread.add(threadKey);
            }
          });
          
          if (isMounted) {
            setUnreadChatCount(threadsWithUnread.size);
          }
          return; // Exit early - we used preloaded data!
        }
        
        // No chats at all (context finished loading with an empty list) — there
        // can be nothing unread, so skip the whole-collection scan entirely.
        if (preloadedChatsContext && preloadedChatsContext.loading === false) {
          if (isMounted) setUnreadChatCount(0);
          return;
        }

        // FALLBACK: Original method if preloaded data not available yet
        // Get all chat messages (filtered client-side for performance)
        const chatMessagesQuery = query(collection(db, "chatMessages"));
        const snapshot = await withTimeout(getDocs(chatMessagesQuery), 12000, 'Unread chat read');
        
        // First pass: Filter messages and collect unique enquiry IDs
        const messageThreads = new Map<string, { enquiryId: string; sellerId: string; timestamp: number }>();
        const enquiryIds = new Set<string>();
        
        snapshot.docs.forEach((docSnap) => {
          const messageData = docSnap.data();
          const enquiryId = messageData.enquiryId;
          const sellerId = messageData.sellerId;
          const senderId = messageData.senderId;
          
          if (!enquiryId || !sellerId || !senderId) return;
          if (messageData.isSystemMessage) return;
          if (senderId === user.uid) return; // Skip own messages
          if (messageData.dismissed === true) return; // Skip dismissed warnings
          
          const threadKey = `${enquiryId}_${sellerId}`;
          const messageTime = messageData.timestamp?.toDate 
            ? messageData.timestamp.toDate().getTime() 
            : (messageData.timestamp ? new Date(messageData.timestamp).getTime() : 0);
          
          // Check if user has viewed this chat
          const readKey = `chat_read_${user.uid}_${threadKey}`;
          const lastViewedTime = localStorage.getItem(readKey);
          
          if (lastViewedTime) {
            const viewedTime = parseInt(lastViewedTime, 10);
            if (messageTime <= viewedTime) return; // Already viewed
          }
          
          // Track the latest message for this thread
          const existing = messageThreads.get(threadKey);
          if (!existing || messageTime > existing.timestamp) {
            messageThreads.set(threadKey, { enquiryId, sellerId, timestamp: messageTime });
            enquiryIds.add(enquiryId);
          }
        });
        
        if (!isMounted) return;
        
        // Batch fetch all enquiries at once
        const enquiryPromises = Array.from(enquiryIds).map(enquiryId => 
          getDoc(doc(db, "enquiries", enquiryId)).catch(() => null)
        );
        const enquiryDocs = await Promise.all(enquiryPromises);
        
        if (!isMounted) return;
        
        // Create enquiry data map
        const enquiryDataMap = new Map<string, any>();
        enquiryDocs.forEach((enquiryDoc, index) => {
          if (enquiryDoc?.exists()) {
            const enquiryId = Array.from(enquiryIds)[index];
            enquiryDataMap.set(enquiryId, enquiryDoc.data());
          }
        });
        
        // Second pass: Filter threads by user involvement and enquiry status
        const activeChatThreads = new Set<string>();
        const now = new Date();
        
        messageThreads.forEach((thread, threadKey) => {
          const enquiryData = enquiryDataMap.get(thread.enquiryId);
          if (!enquiryData) return; // Enquiry deleted
          
          const buyerId = enquiryData.userId;
          const isUserInvolved = (buyerId === user.uid) || (thread.sellerId === user.uid);
          if (!isUserInvolved) return;
          
          // Check if deal is closed
          if (enquiryData.status === 'deal_closed' || enquiryData.dealClosed === true) return;
          
          // Check if enquiry is expired
          if (enquiryData.deadline) {
            const deadline = enquiryData.deadline?.toDate ? enquiryData.deadline.toDate() : new Date(enquiryData.deadline);
            if (deadline < now) return;
          }
          
          // Check if enquiry status would close the chat
          if (enquiryData.status === 'rejected' || enquiryData.status === 'completed') return;
          
          activeChatThreads.add(threadKey);
        });
        
        if (isMounted) {
          setUnreadChatCount(activeChatThreads.size);
        }
      } catch (error) {
        console.error("Error counting unread chats:", error);
        if (isMounted) {
          setUnreadChatCount(0);
        }
      }
    };

    // Debounced count function to avoid too frequent updates
    const debouncedCount = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        countUnreadChats();
      }, 300); // 300ms debounce
    };

    // Initial count
    countUnreadChats();
    
    // Set up real-time listener for chat messages (with debouncing)
    const unsubscribe = onSnapshot(
      query(collection(db, "chatMessages")),
      () => {
        debouncedCount();
      },
      (error) => {
        console.error("Error listening to chat messages:", error);
      }
    );

    // Listen for chat viewed events
    const handleChatViewed = () => {
      debouncedCount();
    };
    
    window.addEventListener('chatViewed', handleChatViewed);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      unsubscribe();
      window.removeEventListener('chatViewed', handleChatViewed);
    };
  }, [user?.uid, preloadedChatsContext?.allChats]);

  // Count unread responses - tracks new responses to user's enquiries
  useEffect(() => {
    if (!user?.uid) {
      setUnreadResponseCount(0);
      return;
    }

    let isMounted = true;

    const countUnreadResponses = async () => {
      try {
        // Get user's enquiries
        const enquiriesQuery = query(
          collection(db, 'enquiries'),
          where('userId', '==', user.uid)
        );
        const enquiriesSnapshot = await withTimeout(getDocs(enquiriesQuery), 12000, 'Unread badge enquiries read');
        const enquiryIds = enquiriesSnapshot.docs.map(doc => doc.id);

        if (enquiryIds.length === 0) {
          if (isMounted) {
            setUnreadResponseCount(0);
            console.log('🔢 Header Badge: No enquiries, count = 0');
          }
          return;
        }

        // Track enquiries with unread responses (similar to chat system)
        const enquiriesWithUnread = new Set<string>();
        
        // Create a map of enquiry data for expiry checking
        const enquiryMap = new Map<string, any>();
        enquiriesSnapshot.docs.forEach((doc) => {
          enquiryMap.set(doc.id, doc.data());
        });

        // Helper function to check if enquiry is expired
        const isEnquiryExpired = (enquiryId: string) => {
          const enquiry = enquiryMap.get(enquiryId);
          if (!enquiry || !enquiry.deadline) return false;
          
          try {
            const now = new Date();
            let deadlineDate: Date;
            if (enquiry.deadline && typeof enquiry.deadline === 'object' && 'toDate' in enquiry.deadline) {
              deadlineDate = enquiry.deadline.toDate();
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
            console.error('Error checking expiry for enquiry:', enquiryId, error);
            return false;
          }
        };

        // Get all responses for user's enquiries. Firestore caps `in` at 30
        // values, so heavy accounts (30+ enquiries) used to fail this whole
        // count and never show the badge — query in batches instead.
        const responseDocs: any[] = [];
        for (let i = 0; i < enquiryIds.length; i += 30) {
          const batch = enquiryIds.slice(i, i + 30);
          const responsesQuery = query(
            collection(db, 'sellerSubmissions'),
            where('enquiryId', 'in', batch),
            where('status', '==', 'approved')
          );
          const responsesSnapshot = await withTimeout(getDocs(responsesQuery), 12000, 'Unread responses read');
          responseDocs.push(...responsesSnapshot.docs);
        }

        // Check each response
        responseDocs.forEach((doc) => {
          const responseData = doc.data();
          const enquiryId = responseData.enquiryId;
          
          if (!enquiryId) return;
          
          // Skip if enquiry is expired
          if (isEnquiryExpired(enquiryId)) {
            console.log(`⏭️ Enquiry ${enquiryId}: Expired, skipping badge count`);
            return;
          }
          
          // Skip if already marked as having unread
          if (enquiriesWithUnread.has(enquiryId)) return;

          const viewedKey = `responses_viewed_${user.uid}_${enquiryId}`;
          const lastViewedTime = localStorage.getItem(viewedKey);
          
          // Get response timestamp
          const responseTime = responseData.createdAt?.toDate
            ? responseData.createdAt.toDate().getTime()
            : (responseData.createdAt ? new Date(responseData.createdAt).getTime() : 0);

          if (!lastViewedTime) {
            // Never viewed - mark enquiry as having unread
            enquiriesWithUnread.add(enquiryId);
            console.log(`🔴 Enquiry ${enquiryId}: Never viewed`);
          } else {
            const viewedTime = parseInt(lastViewedTime, 10);
            // If response is newer than last view, mark as unread
            if (responseTime > viewedTime) {
              enquiriesWithUnread.add(enquiryId);
              console.log(`🔴 Enquiry ${enquiryId}: Has new response (${new Date(responseTime).toISOString()} > ${new Date(viewedTime).toISOString()})`);
            }
          }
        });

        const totalUnread = enquiriesWithUnread.size;
        if (isMounted) {
          setUnreadResponseCount(totalUnread);
          console.log(`🔢 Header Badge: ${totalUnread} enquiries with unread responses`);
        }
      } catch (error) {
        console.error('❌ Error counting unread responses:', error);
      }
    };

    // Initial count
    countUnreadResponses();

    // Set up real-time listener for responses (using sellerSubmissions collection)
    const unsubscribe = onSnapshot(
      query(collection(db, 'sellerSubmissions'), where('status', '==', 'approved')),
      () => {
        console.log('🔄 Header Badge: New response detected, recounting...');
        countUnreadResponses();
      },
      (error) => {
        console.error('❌ Error listening to responses:', error);
      }
    );

    // Initial count on mount
    countUnreadResponses();

    // Listen for response viewed events to update header badge in real-time
    const handleResponseViewed = (e?: any) => {
      const detail = e?.detail;
      console.log(`🔄 Layout: Event received for enquiry ${detail?.enquiryId}`);
      // Immediate recount - localStorage is synchronous so it's already updated
      countUnreadResponses();
    };
    
    // Listen for Dashboard updates
    const handleDashboardUpdated = () => {
      console.log('🔄 Layout: Dashboard updated, recounting badges');
      countUnreadResponses();
    };
    
    // Listen for route changes
    const handleRouteChanged = () => {
      console.log('🔄 Layout: Route changed, recounting badges');
      countUnreadResponses();
    };

    window.addEventListener('responseViewed', handleResponseViewed);
    window.addEventListener('dashboardUpdated', handleDashboardUpdated);
    window.addEventListener('routeChanged', handleRouteChanged);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('responseViewed', handleResponseViewed);
      window.removeEventListener('dashboardUpdated', handleDashboardUpdated);
      window.removeEventListener('routeChanged', handleRouteChanged);
    };
  }, [user?.uid]);

  // Recount badge immediately when route changes (especially to/from dashboard)
  useEffect(() => {
    if (user?.uid) {
      console.log('🔄 Layout: Route changed to', location.pathname, '- recounting immediately');
      // Trigger a recount by dispatching an event
      window.dispatchEvent(new CustomEvent('routeChanged'));
    }
  }, [location.pathname, user?.uid]);

  // Likes feed badge — listens for live feed updates from MyLikes + real-time Firestore
  useEffect(() => {
    if (!user?.uid) {
      setLikesBadgeCount(0);
      setHasLikesSelection(false);
      return;
    }

    let isMounted = true;
    const LIKE_READ_KEY = `likes_feed_read_${user.uid}`;

    // Every route mounts its own <Layout>, and each of the two listeners below
    // fires its initial snapshot right after that — which used to mean three
    // full-collection reads per collection on EVERY navigation. A short
    // leading-edge throttle collapses that burst into one pass while leaving
    // real-time updates (which arrive seconds later) untouched.
    let lastComputeAt = 0;
    const computeBadge = async () => {
      if (Date.now() - lastComputeAt < 1500) return;
      lastComputeAt = Date.now();
      try {
        // Fetch the user's liked categories and keywords
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        const userData = userSnap.data();
        const likedCats: string[] = Array.isArray(userData?.likedCategories)
          ? userData!.likedCategories
          : [];
        const likedKws: string[] = Array.isArray(userData?.likedKeywords)
          ? userData!.likedKeywords
          : [];
        if (isMounted) setHasLikesSelection(likedCats.length > 0 || likedKws.length > 0);
        if (!likedCats.length) {
          if (isMounted) setLikesBadgeCount(0);
          return;
        }

        const lastRead = parseInt(localStorage.getItem(LIKE_READ_KEY) || '0', 10);
        const matches = (cats: any) => Array.isArray(cats) && cats.some((c: string) => likedCats.includes(c));

        // New live listings in liked categories since last read
        const listingsSnap = await getDocs(query(collection(db, 'sell_listings'), where('status', '==', 'live')));
        let newCount = 0;
        listingsSnap.docs.forEach(d => {
          const l: any = d.data();
          if (l.withheld === true) return; // admin-withheld listings don't count
          const cats = Array.isArray(l.categories) && l.categories.length ? l.categories : [l.category];
          const t = l.createdAt?.toMillis?.() ?? (l.createdAt ? new Date(l.createdAt).getTime() : 0);
          if (t > lastRead && matches(cats)) newCount++;
        });

        // New live enquiries in liked categories since last read
        const enquiriesSnap = await getDocs(query(collection(db, 'enquiries'), where('status', '==', 'live')));
        enquiriesSnap.docs.forEach(d => {
          const e: any = d.data();
          if (e.withheld === true) return; // admin-withheld enquiries don't count
          const cats = Array.isArray(e.categories) && e.categories.length ? e.categories : [e.category];
          const t = e.createdAt?.toMillis?.() ?? (e.createdAt ? new Date(e.createdAt).getTime() : 0);
          if (t > lastRead && matches(cats)) newCount++;
        });

        if (isMounted) setLikesBadgeCount(newCount);
      } catch (error) {
        console.error('Error counting likes feed badge:', error);
      }
    };

    computeBadge();

    // Live updates — recount whenever a listing or enquiry changes
    const unsubListings = onSnapshot(
      query(collection(db, 'sell_listings'), where('status', '==', 'live')),
      () => computeBadge(),
      (error) => console.error('Likes badge listings listener error:', error)
    );
    const unsubEnquiries = onSnapshot(
      query(collection(db, 'enquiries'), where('status', '==', 'live')),
      () => computeBadge(),
      (error) => console.error('Likes badge enquiries listener error:', error)
    );

    // Immediate clear when the user visits the Likes page / updates their feed view
    const handleLikesViewed = () => {
      localStorage.setItem(LIKE_READ_KEY, String(Date.now()));
      setLikesBadgeCount(0);
    };
    window.addEventListener('likesFeedViewed', handleLikesViewed);

    // Live selection state from Likes / Notify (including unsaved picks)
    const handleLikesSelection = (e: Event) => {
      const detail = (e as CustomEvent<{ hasSelection?: boolean }>).detail;
      if (typeof detail?.hasSelection === 'boolean') setHasLikesSelection(detail.hasSelection);
    };
    window.addEventListener('likesSelectionChanged', handleLikesSelection);

    return () => {
      isMounted = false;
      unsubListings();
      unsubEnquiries();
      window.removeEventListener('likesFeedViewed', handleLikesViewed);
      window.removeEventListener('likesSelectionChanged', handleLikesSelection);
    };
  }, [user?.uid]);

  // PRO PLAN - KEPT FOR FUTURE UPDATES
  // const [proRemainingCount, setProRemainingCount] = useState<number>(0);
  // const currentUserIdRef = useRef<string | null>(null);

  // PRO PLAN LISTENER - KEPT FOR FUTURE UPDATES
  // Fetch Pro remaining count using real-time Firestore listener
  /* useEffect(() => {
    // Reset count immediately when user changes
    console.log('🔄 Layout: User changed, resetting Pro count. Old user:', currentUserIdRef.current, 'New user:', user?.uid);
    setProRemainingCount(0);
    
    // Update ref with current user ID
    currentUserIdRef.current = user?.uid || null;
    const currentUserId = currentUserIdRef.current;
    
    if (!currentUserId) {
      console.log('🔄 Layout: No user, resetting Pro count to 0');
      return;
    }

    console.log('🔄 Layout: Setting up Pro count listener for user:', currentUserId);
    
    // Reference to user payment document
    const userPaymentRef = doc(db, 'userPayments', currentUserId);
    
    // Helper function to calculate count from Firestore data
    const calculateProCount = (data: any): number => {
      if (!data) {
        console.log('🔍 calculateProCount: No data provided');
        return 0;
      }
      console.log('🔍 calculateProCount: Checking data:', {
        currentPlan: data.currentPlan,
        proEnquiriesRemaining: data.proEnquiriesRemaining,
        type: typeof data.proEnquiriesRemaining
      });
      
      if (data.currentPlan === 'pro' && data.proEnquiriesRemaining !== undefined && data.proEnquiriesRemaining !== null) {
        const count = Number(data.proEnquiriesRemaining);
        const result = count > 0 ? count : 0;
        console.log('🔍 calculateProCount: Result:', result);
        return result;
      }
      console.log('🔍 calculateProCount: Returning 0 (not Pro plan or no remaining)');
      return 0;
    };
    
    // Immediately read directly from Firestore first (fastest and most reliable)
    getDoc(userPaymentRef).then(snapshot => {
      console.log('📖 Layout: Direct Firestore read completed for user:', currentUserId);
      
      // Only proceed if we're still on the same user
      if (currentUserIdRef.current !== currentUserId) {
        console.log('⚠️ Layout: User changed during direct read, ignoring');
        return;
      }
      
      if (snapshot.exists()) {
        const data = snapshot.data();
        const count = calculateProCount(data);
        console.log('⚡ Layout: Direct read result:', {
          userId: currentUserId,
          currentPlan: data.currentPlan,
          proEnquiriesRemaining: data.proEnquiriesRemaining,
          calculatedCount: count,
          rawData: data
        });
        console.log('💾 Layout: Setting initial proRemainingCount to:', count);
        setProRemainingCount(count);
      } else {
        console.log('📊 Layout: No payment plan document found in direct read for user:', currentUserId);
        // Try service function as fallback
        getProEnquiriesRemaining(currentUserId).then(count => {
          if (currentUserIdRef.current === currentUserId) {
            console.log('🔄 Layout: Service function fallback - count:', count);
            setProRemainingCount(count);
          }
        });
      }
    }).catch(error => {
      console.error('❌ Layout: Error in direct Firestore read:', error);
      // Fallback to service function
      getProEnquiriesRemaining(currentUserId).then(count => {
        if (currentUserIdRef.current === currentUserId) {
          console.log('🔄 Layout: Service function fallback after error - count:', count);
          setProRemainingCount(count);
        }
      });
    });
    
    // Use real-time listener to automatically update when payment plan changes
    let isInitialSnapshot = true;
    const unsubscribe = onSnapshot(
      userPaymentRef,
      (snapshot) => {
        // Double-check we're still on the same user using ref
        if (currentUserIdRef.current !== currentUserId) {
          console.log('⚠️ Layout: User changed, ignoring snapshot update. Current:', currentUserIdRef.current, 'Listener:', currentUserId);
          return;
        }
        
        const snapshotType = isInitialSnapshot ? 'INITIAL' : 'UPDATE';
        console.log(`📊 Layout: Payment plan snapshot received (${snapshotType}):`, {
          userId: currentUserId,
          exists: snapshot.exists(),
          metadata: snapshot.metadata
        });
        
        if (snapshot.exists()) {
          const data = snapshot.data();
          const count = calculateProCount(data);
          
          console.log('📊 Layout: Payment plan data:', {
            userId: currentUserId,
            snapshotType,
            currentPlan: data.currentPlan,
            proEnquiriesRemaining: data.proEnquiriesRemaining,
            proEnquiriesRemainingType: typeof data.proEnquiriesRemaining,
            calculatedCount: count,
            hasProPlan: data.currentPlan === 'pro',
            hasRemaining: data.proEnquiriesRemaining > 0,
            allDataKeys: Object.keys(data),
            allData: data
          });
          
          console.log('✅ Layout: Pro count calculated from snapshot:', count, 'for user:', currentUserId);
          
          // Only update if we're still on the same user
          if (currentUserIdRef.current === currentUserId) {
            console.log('💾 Layout: Updating proRemainingCount state to:', count, `(${snapshotType} snapshot)`);
            setProRemainingCount(count);
          } else {
            console.log('⚠️ Layout: User changed during snapshot processing, not updating');
          }
        } else {
          console.log(`📊 Layout: No payment plan document found in ${snapshotType} snapshot for user:`, currentUserId);
          if (currentUserIdRef.current === currentUserId) {
            console.log('💾 Layout: Setting count to 0 (no document)');
            setProRemainingCount(0);
          }
        }
        
        // Mark that we've processed the initial snapshot
        if (isInitialSnapshot) {
          isInitialSnapshot = false;
          console.log('✅ Layout: Initial snapshot processed, future updates will be marked as UPDATE');
        }
      },
      (error) => {
        console.error('❌ Layout: Error listening to payment plan for user:', currentUserId, error);
        // Fallback: fetch count directly using service function
        getProEnquiriesRemaining(currentUserId).then(count => {
          console.log('🔄 Layout: Fallback Pro count fetched after listener error:', count, 'for user:', currentUserId);
          // Only update if we're still on the same user
          if (currentUserIdRef.current === currentUserId) {
            setProRemainingCount(count);
          }
        }).catch(fallbackError => {
          console.error('❌ Layout: Fallback also failed:', fallbackError);
          // Last resort: try direct Firestore read
          getDoc(userPaymentRef).then(snapshot => {
            if (snapshot.exists() && currentUserIdRef.current === currentUserId) {
              const data = snapshot.data();
              const count = calculateProCount(data);
              console.log('🆘 Layout: Last resort direct read - count:', count);
              setProRemainingCount(count);
            }
          });
        });
      }
    );
    
    return () => {
      console.log('🔄 Layout: Cleaning up Pro count listener for user:', currentUserId);
      unsubscribe();
    };
  }, [user?.uid]); */

  const handleSignOut = async () => {
    await signOut();
    handleMenuOpenChange(false);
  };

  const handleSignOutClick = () => {
    setShowSignOutDialog(true);
  };

  const isActive = (path: string) => location.pathname === path;

  const navigationItems = [
    { path: "/#home-search-section", label: "Search", icon: Search, isHashLink: true, isGlobalSearch: true },
    { path: "/dashboard", label: "Dashboard", icon: BarChart3 },
    { path: "/post-enquiry", label: "Post Enquiry", icon: Plus, iconOnly: true },
    { path: "/profile", label: "Profile", icon: User },
  ];

  const MobileNavigation = React.memo(() => (
      <SheetContent side="right" className="w-[320px] sm:w-[380px] md:w-[420px] p-0 bg-white [&>button]:hidden">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b-4 border-black bg-black">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tighter leading-none font-heading drop-shadow-2xl text-white">Menu</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleMenuOpenChange(false);
                }}
                className="h-8 w-8 p-0 rounded-lg hover:bg-gray-100 transition-colors bg-white"
              >
                <X className="h-4 w-4 text-black" />
              </Button>
            </div>
            
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-black rounded-lg shadow-sm border-2 border-black">
                  <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center border-2 border-white/20">
                    <User className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate text-sm">
                      {displayNameForUser(user, savedFullName, savedUsername)}
                    </p>
                    <p className="text-xs text-white/70 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className={`text-[10px] font-medium px-1.5 py-0.5 border-2 ${
                    isProfileVerified && profileVerificationStatus === 'approved'
                      ? "border-green-300 bg-green-50 text-green-700" 
                      : "border-gray-300"
                  }`}>
                    {isProfileVerified && profileVerificationStatus === 'approved' ? "✓ Verified" : "⏳ Pending"}
                  </Badge>
                  {/* PRO BADGE - KEPT FOR FUTURE UPDATES */}
                  {/* {proRemainingCount > 0 && (
                    <Badge className="bg-black text-white text-[10px] font-semibold flex items-center gap-1 px-2 py-0.5">
                      <Crown className="h-3 w-3" />
                      <span>Pro</span>
                      <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[9px]">{proRemainingCount}</span>
                    </Badge>
                  )} */}
                </div>
              </div>
            ) : (
              <div className="text-center py-4 border-2 border-black rounded-lg">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-black">
                  <User className="h-6 w-6 text-gray-400" />
                </div>
                <p className="text-gray-600 mb-3 text-sm">Not signed in</p>
                <Link to="/signin" onClick={() => handleMenuOpenChange(false)}>
                  <Button className="w-full bg-black hover:bg-gray-900 text-white font-medium text-sm h-9 rounded-lg border-2 border-black">
                    Sign In
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Menu Items - Optimized Size */}
          <nav className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
            <div className="space-y-3 sm:space-y-4">
              {/* Navigation Items */}
              {navigationItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.path}
                    style={{
                      opacity: 1,
                      transform: 'translateX(0)',
                      animation: `nav-item-in 0.35s ease-out ${index * 0.05}s both`,
                    }}
                    className="w-full"
                  >
                    <Link
                    to={item.path}
                      onClick={() => handleMenuOpenChange(false)}
                      className={`flex items-center justify-between space-x-4 p-4 sm:p-5 rounded-xl transition-all duration-300 ease-out group border-2 h-14 sm:h-16 md:h-20 ${
                      isActive(item.path)
                          ? "bg-gradient-to-r from-black to-gray-900 text-white shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] border-black hover:shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)]"
                          : "bg-white text-gray-700 border-black shadow-[0_4px_0_0_rgba(0,0,0,0.2),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:bg-gray-50 hover:shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:-translate-y-0.5 active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] active:translate-y-0"
                      }`}
                    >
                      <div className="flex items-center flex-1 min-w-0">
                        <div className={`flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg flex-shrink-0 mr-4 transition-all duration-300 ${
                          isActive(item.path) 
                            ? "bg-white/20 shadow-inner" 
                            : "bg-white shadow-sm border border-gray-200 group-hover:shadow-md group-hover:border-gray-300"
                        }`}>
                          <Icon className={`h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 transition-colors duration-300 ${isActive(item.path) ? "text-white" : "text-gray-700"}`} strokeWidth={2.5} />
                      </div>
                        <span className={`font-semibold text-base sm:text-lg md:text-xl transition-colors duration-300 ${isActive(item.path) ? "text-white" : "text-gray-800"}`}>
                        {item.label}
                      </span>
                      </div>
                      {isActive(item.path) && (
                        <div className="w-2.5 h-2.5 bg-white rounded-full flex-shrink-0 shadow-lg animate-pulse"></div>
                      )}
                  </Link>
                  </div>
                );
              })}

              {/* Footer Actions - Same Button Size */}
          {user && (
                <>
                  {/* Dark Mode Toggle */}
              {mounted && (
                    <div className="w-full">
                <Button
                  variant="outline"
                        className="w-full flex items-center justify-start h-14 sm:h-16 md:h-20 rounded-xl border-2 border-black bg-white shadow-[0_4px_0_0_rgba(0,0,0,0.2),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:bg-gray-50 hover:shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:-translate-y-0.5 active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] active:translate-y-0 font-semibold text-base sm:text-lg md:text-xl text-gray-700 p-0 transition-all duration-300 ease-out"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                        <div className="flex items-center flex-1 min-w-0 p-4 sm:p-5">
                          <div className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg bg-white shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 flex-shrink-0 mr-4 transition-all duration-300">
                  {theme === "dark" ? (
                              <Sun className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-gray-700 transition-colors duration-300" />
                  ) : (
                              <Moon className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-gray-700 transition-colors duration-300" />
                  )}
                          </div>
                          <span className="transition-colors duration-300">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                        </div>
                </Button>
                    </div>
              )}
              
                  {/* Settings */}
                  <div className="w-full">
                    <Link to="/settings" onClick={() => handleMenuOpenChange(false)}>
                      <Button variant="outline" className="w-full flex items-center justify-start h-14 sm:h-16 md:h-20 rounded-xl border-2 border-black bg-white shadow-[0_4px_0_0_rgba(0,0,0,0.2),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:bg-gray-50 hover:shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:-translate-y-0.5 active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] active:translate-y-0 font-semibold text-base sm:text-lg md:text-xl text-gray-700 p-0 transition-all duration-300 ease-out">
                        <div className="flex items-center flex-1 min-w-0 p-4 sm:p-5">
                          <div className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg bg-white shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 flex-shrink-0 mr-4 transition-all duration-300">
                            <Settings className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-gray-700 transition-colors duration-300" />
                          </div>
                          <span className="transition-colors duration-300">Settings</span>
                        </div>
                </Button>
              </Link>
                  </div>
                  
                  {/* Log Out */}
                  <div className="w-full">
              <Button 
                variant="outline" 
                onClick={handleSignOutClick} 
                      className="w-full flex items-center justify-start h-14 sm:h-16 md:h-20 rounded-xl border-2 border-red-600 bg-white shadow-[0_4px_0_0_rgba(220,38,38,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:bg-red-50 hover:shadow-[0_6px_0_0_rgba(220,38,38,0.4),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:-translate-y-0.5 active:shadow-[0_2px_0_0_rgba(220,38,38,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] active:translate-y-0 text-red-600 hover:text-red-700 font-semibold text-base sm:text-lg md:text-xl p-0 transition-all duration-300 ease-out"
                    >
                      <div className="flex items-center flex-1 min-w-0 p-4 sm:p-5">
                        <div className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-lg bg-white shadow-sm border border-red-200 hover:shadow-md hover:border-red-300 flex-shrink-0 mr-4 transition-all duration-300">
                          <LogOut className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-red-600 transition-colors duration-300" />
                        </div>
                        <span className="transition-colors duration-300">Log Out</span>
                      </div>
              </Button>
            </div>
                </>
          )}
            </div>
          </nav>
        </div>
      </SheetContent>
  ));

  return (
    <div className="flex flex-col">
            {/* Header */}
            <header className={`sticky top-0 z-50 w-full border-b safe-area-top ${
              isMobile && location.pathname === '/'
                ? "mobile-app-header border-[#1f1f1f] bg-black"
                : location.pathname === '/signin'
                ? "bg-gray-200 border-transparent"
                : "bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
            }`}>
        <div className="max-w-4xl mx-auto pl-3 pr-1 sm:pr-3 md:pr-6 lg:pr-8 safe-area-left safe-area-right">
          <div className="relative flex h-14 sm:h-20 items-center justify-between gap-2 sm:gap-3 md:gap-4 min-w-0">
            {/* Listing detail — the For Sale heading sits in the white header,
                on the left, above the page's own black band. Phones only. */}
            {(location.pathname.startsWith('/sell/listing/') || location.pathname === '/sell/marketplace' || location.pathname === '/enquiries') && (
              <div className="flex min-w-0 items-center gap-2 pl-4 md:hidden">
                <button
                  type="button"
                  aria-label="Back"
                  onClick={() => {
                    const from = (location.state as any)?.from;
                    if (from) {
                      navigate(from);
                    } else if ((window.history.state as any)?.idx > 0) {
                      navigate(-1);
                    } else {
                      navigate('/sell/marketplace');
                    }
                  }}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-black transition-transform active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2.1} />
                </button>
              </div>
            )}
            {/* Signed-out mobile title — centred in the static header, absolutely placed so nothing moves */}
            {!user && isMobile && location.pathname === '/' && (
              <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap font-['DM_Sans','SF_Pro_Display',-apple-system,sans-serif] text-[13px] font-[450] leading-none tracking-[0.01em] text-black md:hidden">
                enqir<span className="text-[#1F6BFF]">.in</span>
              </span>
            )}
            {/* Desktop Navigation */}
            {showNavigation && !isMobile && (
              <nav className="hidden md:flex items-center gap-1.5 md:gap-2 flex-shrink-0 overflow-hidden">
                {navigationItems.filter(item => 
                  item.path !== "/dashboard" && item.path !== "/profile"
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.path}
                      className="flex-shrink-0 transition-transform duration-200 ease-out hover:scale-105 active:scale-95"
                    >
                      <Link
                        to={item.path}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 min-h-[40px] whitespace-nowrap border border-black ${
                          isActive(item.path)
                            ? "bg-gradient-to-r from-pal-blue to-blue-600 text-white shadow-md border-black"
                            : "text-black hover:text-black hover:bg-gray-100 hover:shadow-sm"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </div>
                  );
                })}
                {/* For Sale button */}
                <div
                  className="flex-shrink-0 transition-transform duration-200 ease-out hover:scale-105 active:scale-95"
                >
                  <Link
                    to="/sell/new"
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 min-h-[40px] whitespace-nowrap border border-black ${
                      isActive("/sell/new")
                        ? "bg-gradient-to-r from-pal-blue to-blue-600 text-white shadow-md border-black"
                        : "text-black hover:text-black hover:bg-gray-100 hover:shadow-sm"
                    }`}
                  >
                    <Store className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span className="truncate">For Sale</span>
                  </Link>
                </div>
              </nav>
            )}

            {/* User Actions */}
            <div className="flex items-center justify-end gap-1.5 md:gap-2 ml-auto">
              {user ? (
                <>
                  {/* Desktop-only buttons */}
                  <div className="hidden md:flex items-center gap-1 md:gap-1.5 flex-shrink-0 overflow-hidden">
                  <Link to="/dashboard" state={{ fromDashboardNotification: unreadResponseCount > 0 }}>
                    <Button variant="ghost" size="sm" className="flex items-center justify-center h-8 px-2.5 sm:px-3 text-black hover:text-black md:border md:border-black relative">
                      <div className="relative">
                        <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1.5 flex-shrink-0" />
                        {unreadResponseCount > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                            {unreadResponseCount > 9 ? '9+' : unreadResponseCount}
                          </span>
                        )}
                      </div>
                      <span className="hidden lg:inline text-xs sm:text-sm truncate">Dashboard</span>
                      </Button>
                    </Link>
                  <Link to="/profile">
                    <Button variant="ghost" size="sm" className="flex items-center justify-center h-8 px-2.5 sm:px-3 text-black hover:text-black md:border md:border-black">
                      <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1.5 flex-shrink-0" />
                      <span className="hidden lg:inline text-xs sm:text-sm truncate">Profile</span>
                    </Button>
                  </Link>
                    {/* Settings button - hidden on mobile, visible on sm+ */}
                    <Link to="/settings" className="hidden sm:inline-flex">
                      <Button variant="ghost" size="sm" className="flex items-center justify-center h-8 px-2.5 sm:px-3 text-black hover:text-black md:border md:border-black">
                        <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1.5 flex-shrink-0" />
                        <span className="hidden lg:inline text-xs sm:text-sm truncate">Settings</span>
                      </Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={handleSignOutClick} className="flex items-center justify-center h-8 px-2.5 sm:px-3 text-black hover:text-black md:border md:border-black">
                      <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1.5 flex-shrink-0" />
                      <span className="hidden lg:inline text-xs sm:text-sm truncate">Log Out</span>
                    </Button>
                  </div>

                  {/* Mobile: Smart Notifications, Chats, and Menu grouped together */}
                  <div className="flex items-center gap-1 md:gap-1.5 absolute right-0 md:relative md:right-auto pr-1 md:pr-0">
                    {/* Home button - visible on mobile only */}
                    <Link to="/" className="md:hidden">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-current={location.pathname === '/' ? 'page' : undefined}
                        className={`flex items-center justify-center h-7 sm:h-9 px-2 sm:px-4 text-black hover:text-black ${location.pathname === '/' ? '!bg-transparent !rounded-lg !border !border-white/90 !px-1.5' : ''}`}
                      >
                        <Home className="h-4 w-4 sm:h-5 sm:w-5" />
                      </Button>
                    </Link>                    {/* Smart Notifications */}
                    <Suspense fallback={null}>
                      <SmartNotifications />
                    </Suspense>
                  
                    {/* Dashboard button - visible on mobile */}
                    <Link to="/dashboard" state={{ fromDashboardNotification: unreadResponseCount > 0 }} className="md:hidden">
                      <Button variant="ghost" size="sm" className="flex items-center justify-center h-7 sm:h-9 px-2 sm:px-4 text-black hover:text-black md:border md:border-black">
                        <div className="relative">
                          <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
                          {unreadResponseCount > 0 && (
                            <span className="absolute -top-3 -right-3 bg-red-500 text-white text-[10px] font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                              {unreadResponseCount > 9 ? '9+' : unreadResponseCount}
                            </span>
                          )}
                        </div>
                    </Button>
                  </Link>
                    
                  {/* Chats button – shows all user chats (mobile + desktop) */}
                  <Link to="/my-chats" state={{ fromChatNotification: unreadChatCount > 0 }}>
                    <Button
                      variant="ghost"
                      size="sm"
                        className="flex items-center justify-center h-7 sm:h-8 md:h-8 px-2 sm:px-2.5 md:px-3 text-black hover:text-black md:border md:border-black relative"
                    >
                      <div className="relative">
                        <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 sm:mr-1.5 flex-shrink-0 rounded-full" />
                        {unreadChatCount > 0 && (
                          <span className="absolute -top-3 -right-3 md:-top-2 md:-right-2 bg-red-500 text-white text-[10px] font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                            {unreadChatCount > 9 ? '9+' : unreadChatCount}
                          </span>
                        )}
                      </div>
                      <span className="hidden lg:inline text-xs sm:text-sm truncate">Chats</span>
                    </Button>
                  </Link>

                  {/* Calls page — the numbers you're allowed to call (mobile + desktop) */}
                  <Link to="/calls">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Calls"
                      className="flex items-center justify-center h-7 sm:h-8 md:h-8 px-2 sm:px-2.5 md:px-3 text-black hover:text-black md:border md:border-black"
                    >
                      <Phone className="h-4 w-4 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 sm:mr-1.5 flex-shrink-0" />
                      <span className="hidden lg:inline text-xs sm:text-sm truncate">Calls</span>
                    </Button>
                  </Link>

                    {/* Settings Icon */}
                    {showNavigation && (
                      <div className="lg:hidden flex items-center gap-2">
                        <Link to="/settings" className="hidden sm:inline-flex">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 hover:bg-muted/50"
                          >
                            <Settings className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                    )}
                    {/* Mobile home-screen Search icon — rightmost in header; same global search popup as the footer Search icon; works signed-out */}
                    {isMobile && location.pathname === '/' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Search"
                        className="flex items-center justify-center h-7 sm:h-9 px-2 sm:px-4 text-black hover:text-black"
                        onClick={() => {
                          sessionStorage.setItem('openGlobalSearch', '1');
                          window.dispatchEvent(new Event('open-global-search'));
                        }}
                      >
                        <img src={enqirShield} alt="" aria-hidden draggable={false} className="h-4 w-auto sm:h-5 object-contain select-none" />
                      </Button>
                    )}
                  </div>
                </>              ) : (
                <div className="flex items-center space-x-1 sm:space-x-2 lg:space-x-3 flex-shrink-0">
                  {/* Hide Sign In button on sign in/sign up page */}
                  {location.pathname !== '/signin' && location.pathname !== '/signup' && (
                      <Link to="/signin">
                        <Button variant="outline" size="sm" className="hidden sm:flex">
                          Sign In
                        </Button>
                      </Link>
                  )}
                  {/* Mobile home-screen Search icon (signed-out) — rightmost in header */}
                  {isMobile && location.pathname === '/' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Search"
                      className="flex items-center justify-center h-7 sm:h-9 px-2 sm:px-4 text-black hover:text-black"
                      onClick={() => {
                        sessionStorage.setItem('openGlobalSearch', '1');
                        window.dispatchEvent(new Event('open-global-search'));
                      }}
                    >
                      <img src={enqirShield} alt="" aria-hidden draggable={false} className="h-4 w-auto sm:h-5 object-contain select-none" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${isMobile && showNavigation ? 'pb-24 safe-area-bottom' : ''} min-h-screen`}>
        <Suspense fallback={<div className="min-h-screen">{children}</div>}>
          <MobileAIController>
            {children}
          </MobileAIController>
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation — hidden for signed-out users on sign-in pages */}
      {isMobile && showNavigation && user && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t border-border/50 safe-area-bottom">
          <div className="flex items-center justify-around py-2 px-1 safe-area-left safe-area-right">
            {navigationItems.filter(item => item.path !== "/").map((item) => {
              const Icon = item.icon;
              // Footer shows Likes (heart) in place of Dashboard.
              if (item.path === "/dashboard") {
                return (
                  <Link
                    key="likes"
                    to="/likes"
                    onClick={() => window.dispatchEvent(new Event('likesFeedViewed'))}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 flex-1 ${
                      isActive("/likes")
                        ? "text-pal-blue bg-pal-blue/10"
                        : "text-gray-900 hover:text-black hover:bg-gray-100"
                    }`}
                  >
                    <div className="relative">
                      <Heart className={`h-4 w-4 ${likesBadgeCount > 0 || hasLikesSelection ? 'fill-red-500 text-red-500' : ''}`} />
                      {likesBadgeCount > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-semibold rounded-full w-4 h-4 flex items-center justify-center">
                          {likesBadgeCount > 9 ? '9+' : likesBadgeCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-medium truncate leading-tight">Likes</span>
                  </Link>
                );
              }
              // Check if this is a protected route (Profile)
              const isProtectedRoute = item.path === "/dashboard" || item.path === "/profile";
              const isGlobalSearch = (item as any).isGlobalSearch;

              const handleSearchClick = () => {
                if (location.pathname === '/') {
                  // Home already has its own global search popup.
                  sessionStorage.setItem('openGlobalSearch', '1');
                  window.dispatchEvent(new Event('open-global-search'));
                } else {
                  // Stay on the current page and open the popup over it.
                  setGlobalSearchOpen(true);
                }
              };

              const handleClick = (e: React.MouseEvent) => {
                if (isGlobalSearch) {
                  e.preventDefault();
                  handleSearchClick();
                  return;
                }
                if (isProtectedRoute && !user && !authLoading) {
                  // Skip the guard while auth is still restoring the session on
                  // page load — `user` is briefly null and this bounced users to
                  // sign-in as if they'd been signed out.
                  e.preventDefault();
                  // Come back to the tab the user actually tapped after login.
                  sessionStorage.setItem('returnAfterSignIn', item.path);
                  navigate("/signin");
                } else if (isProtectedRoute && user) {
                  e.preventDefault();
                  navigate(item.path);
                }
              };

              if (isProtectedRoute) {
                return (
                  <div
                    key={item.path}
                    onClick={handleClick}
                    className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-colors min-w-0 flex-1 cursor-pointer ${
                      isActive(item.path)
                        ? "text-pal-blue bg-pal-blue/10"
                        : "text-gray-900 hover:text-black hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[9px] font-medium truncate leading-tight">{item.label}</span>
                  </div>
                );
              }

              return (
                <>
                {item.iconOnly ? (
                  <div
                    key={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      setShowActionMenu(!showActionMenu);
                    }}
                    className={`relative flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 flex-1 cursor-pointer ${
                      showActionMenu
                        ? "text-pal-blue bg-pal-blue/10"
                        : "text-gray-900 hover:text-black hover:bg-gray-100"
                    }`}
                  >
                    {/* Absolutely centred so the big circled + never grows the footer bar. */}
                    <span
                      className={`absolute left-1/2 top-1/2 flex h-[56px] w-[56px] items-center justify-center rounded-full ${footerPlusLifted ? 'bg-white ring-1 ring-black/10 shadow-[0_10px_24px_rgba(0,0,0,0.22)]' : 'bg-transparent'}`}
                      style={{
                        transform: footerPlusLifted ? 'translate(-50%, calc(-50% - 64px))' : 'translate(-50%, -50%)',
                        transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1), background-color 500ms ease, box-shadow 700ms ease',
                      }}
                    >
                      <Icon className="h-9 w-9" strokeWidth={3} />
                    </span>
                  </div>
                ) : (
                  (item as any).isGlobalSearch ? (
                    <div
                      key={item.path}
                      onClick={handleClick}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 flex-1 cursor-pointer ${
                        isActive(item.path)
                          ? "text-pal-blue bg-pal-blue/10"
                          : "text-gray-900 hover:text-black hover:bg-gray-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-[9px] font-medium truncate leading-tight">{item.label}</span>
                    </div>
                  ) : (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 flex-1 ${
                      isActive(item.path)
                        ? "text-pal-blue bg-pal-blue/10"
                        : "text-gray-900 hover:text-black hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[9px] font-medium truncate leading-tight">{item.label}</span>
                  </Link>
                  )
                )}
                </>
              );
            })}
            <div
              onClick={(e) => {
                if (!user) {
                  e.preventDefault();
                  sessionStorage.setItem('returnAfterSignIn', '/settings');
                  navigate("/signin");
                } else {
                  navigate("/settings");
                }
              }}
              className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-colors min-w-0 flex-1 cursor-pointer ${
                isActive("/settings")
                  ? "text-pal-blue bg-pal-blue/10"
                  : "text-gray-900 hover:text-black hover:bg-gray-100"
              }`}
            >
              <Settings className="h-4 w-4" />
              <span className="text-[9px] font-medium truncate leading-tight">Settings</span>
            </div>
          </div>
        </div>
      )}

      {/* Global search popup for pages other than home */}
      {globalSearchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchPopup open={globalSearchOpen} onClose={() => setGlobalSearchOpen(false)} />
        </Suspense>
      )}

      {/* Action Menu Popup */}
      {showActionMenu && (
        <>
          {/* Dim + blur the page behind the three circles, same as the listing share popup */}
          <div
            className="fixed inset-0 z-[49] bg-black/20 backdrop-blur-[3px]"
            onClick={() => setShowActionMenu(false)}
            aria-hidden="true"
          />
          {/* Pyramid: enqir on top, Sell + Buy centred beneath it */}
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-3 min-[360px]:gap-4 sm:gap-6">
            {/* Post an enquiry */}
            <button
              onClick={() => {
                setShowActionMenu(false);
                if (!user) {
                  // After login, land straight on the post enquiry form.
                  sessionStorage.setItem('returnAfterSignIn', '/post-enquiry');
                  navigate("/signin");
                } else {
                  navigate("/post-enquiry");
                }
              }}
              aria-label="Post an enquiry"
              className="w-[88px] h-[88px] min-[360px]:w-[108px] min-[360px]:h-[108px] sm:w-32 sm:h-32 bg-black hover:bg-gray-900 relative rounded-full border-[6px] border-white flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.28)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 transition-colors"
              style={{ animation: 'popupLeft 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards' }}
            >
              <PopupBorderDoodle rotate={0} />
              <span className="relative text-base min-[360px]:text-lg sm:text-xl font-black text-white leading-none">enqir</span>
            </button>

            <div className="flex items-center gap-3 min-[360px]:gap-4 sm:gap-6">
            {/* List something for sale */}
            <button
              onClick={() => {
                setShowActionMenu(false);
                if (!user) {
                  // After login, land straight on the list-new (sell) form.
                  sessionStorage.setItem('returnAfterSignIn', '/sell/new');
                  navigate("/signin");
                } else {
                  navigate("/sell/new");
                }
              }}
              aria-label="List something for sale"
              className="w-[88px] h-[88px] min-[360px]:w-[108px] min-[360px]:h-[108px] sm:w-32 sm:h-32 bg-black hover:bg-gray-900 relative rounded-full border-[6px] border-white flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.28)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 transition-colors"
              style={{ animation: 'popupLeft 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) 0.05s forwards' }}
            >
              <PopupBorderDoodle rotate={14} />
              <span className="relative text-base min-[360px]:text-lg sm:text-xl font-black text-white leading-none">Sell</span>
            </button>

            {/* Browse the marketplace */}
            <button
              onClick={() => {
                setShowActionMenu(false);
                navigate("/sell/marketplace");
              }}
              aria-label="Browse the marketplace"
              className="w-[88px] h-[88px] min-[360px]:w-[108px] min-[360px]:h-[108px] sm:w-32 sm:h-32 bg-black hover:bg-gray-900 relative rounded-full border-[6px] border-white flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.28)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 transition-colors"
              style={{ animation: 'popupRight 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) 0.1s forwards' }}
            >
              <PopupBorderDoodle rotate={-11} />
              <span className="relative text-base min-[360px]:text-lg sm:text-xl font-black text-white leading-none">Buy</span>
            </button>
            </div>
          </div>
        </>
      )}

      {/* Footer */}
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      
      {/* Mobile Notification Popups */}
      <Suspense fallback={null}>
        <NotificationManagerLazy />
      </Suspense>
      
      {/* AI Chatbot - Available on all pages with SAFETY FALLBACK */}
      <Suspense fallback={null}>
        {(() => {
          try {
            // Hidden on the for-sale detail page only, so the Connect Seller
            // card and buttons have the bottom of the screen to themselves.
            if (/^\/sell\/listing\/[^/]+\/?$/.test(location.pathname)) return null;
            return <AIChatbot />;
          } catch (error) {
            // GRACEFUL DEGRADATION: Don't render chatbot, app continues normally
            return null;
          }
        })()}
      </Suspense>

      {/* Sign Out Confirmation Dialog */}
      <Suspense fallback={null}>
        <SignOutDialog
          open={showSignOutDialog}
          onOpenChange={setShowSignOutDialog}
          onConfirm={handleSignOut}
        />
      </Suspense>
    </div>
  );
}
