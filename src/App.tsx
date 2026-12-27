import { app } from "./firebase";

// Defer AI Services initialization to after first paint (not critical for initial render)
if (typeof window !== 'undefined') {
  const loadAIServices = () => import("./services/ai");
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(loadAIServices, { timeout: 5000 });
  } else {
    setTimeout(loadAIServices, 1000);
  }
}
// Preload the Razorpay checkout script ONCE (single central place) while the
// browser is idle, so the checkout opens instantly on any payment page — the
// script is fetched/executed in the background instead of on click.
if (typeof window !== 'undefined') {
  const preloadRazorpay = () =>
    import("./services/paymentService").then((m) => m.preloadRazorpayScript());
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(preloadRazorpay, { timeout: 10000 });
  } else {
    setTimeout(preloadRazorpay, 4000);
  }
}
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import StaleBundleRefresher from "./components/StaleBundleRefresher";
import LoadingStallGuard from "./components/LoadingStallGuard";
import RouteFallback from "./components/RouteFallback";
import { UsageProvider } from "./contexts/UsageContext";
import { ConditionalAuthProvider } from "./contexts/ConditionalAuthProvider";
import { NotificationProvider } from "./contexts/NotificationContext";
import AuthGuard from "./components/AuthGuard";
import ErrorBoundary from "./components/ErrorBoundary";
import { ChristmasTheme } from "./components/ChristmasTheme";
import "./styles/christmas.css";
import { lazy, Suspense } from "react";

// Chunk-load auto-recovery: after a deploy, devices holding a stale cached
// index.html reference JS chunks that no longer exist. Lazy-loaded pages
// (Live Enquiries, Marketplace, etc.) then fail to render — blank page,
// endless spinner, or a stuck "no listings" empty state. Detect those
// failures and reload once so the fresh bundle is picked up.
if (typeof window !== 'undefined') {
  const RELOAD_FLAG = 'enqir_chunk_reload_at';
  const reloadForStaleChunks = (label: string) => {
    const last = parseInt(localStorage.getItem(RELOAD_FLAG) || '0', 10);
    // Guard against reload loops: at most one recovery per 15 seconds.
    if (Date.now() - last < 15_000) return;
    localStorage.setItem(RELOAD_FLAG, String(Date.now()));
    console.warn(`[chunk-recovery] ${label} failed — reloading to pick up the latest bundle`);
    window.location.reload();
  };

  window.addEventListener('error', (e) => {
    const target = e.target as HTMLElement | null;
    // Failed <script>/<link> asset (e.g. dynamic import chunk)
    if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
      reloadForStaleChunks('asset load');
    }
  }, true); // capture phase — resource errors don't bubble

  window.addEventListener('unhandledrejection', (e) => {
    const reason: any = e.reason;
    const msg = typeof reason?.message === 'string' ? reason.message : '';
    if (
      /importing a module script failed/i.test(msg) ||
      /error loading dynamically imported module/i.test(msg) ||
      /failed to fetch dynamically imported module/i.test(msg) ||
      /dynamically imported module/i.test(msg) ||
      /Loading chunk \d+ failed/i.test(msg) ||
      (reason instanceof TypeError && /failed to fetch/i.test(msg))
    ) {
      reloadForStaleChunks('dynamic import');
    }
  });
}

// Lazy-loaded pages — each gets its own chunk, loaded on demand
const Landing = lazy(() => import("./pages/Landing"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const EnquiryWall = lazy(() => import("./pages/EnquiryWall"));
const PostEnquiry = lazy(() => import("./pages/PostEnquiry"));
const SellerResponse = lazy(() => import("./pages/SellerResponse"));
const MyEnquiries = lazy(() => import("./pages/MyEnquiries"));
const MyResponses = lazy(() => import("./pages/MyResponses"));
const SavedEnquiries = lazy(() => import("./pages/SavedEnquiries"));
const EnquiryResponses = lazy(() => import("./pages/EnquiryResponses"));
const DetailedResponses = lazy(() => import("./pages/DetailedResponses"));
const EnquiryResponsesPage = lazy(() => import("./pages/EnquiryResponsesPage"));
const EnquiryDetail = lazy(() => import("./pages/EnquiryDetail"));
const DataClear = lazy(() => import("./pages/DataClear"));
const Profile = lazy(() => import("./pages/Profile"));
const PublicProfile = lazy(() => import("./pages/PublicProfile"));
  const SignInOptions = lazy(() => import("./pages/SignInOptions"));
  const SignInMobile = lazy(() => import("./pages/SignInMobile"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Settings = lazy(() => import("./pages/Settings"));
const MyLikes = lazy(() => import("./pages/MyLikes"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminAccess = lazy(() => import("./pages/AdminAccess"));
const PremiumTestDataGenerator = lazy(() => import("./components/PremiumTestDataGenerator"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const AllChats = lazy(() => import("./pages/AllChats"));
const HelpGuide = lazy(() => import("./pages/HelpGuide"));
const MyChats = lazy(() => import("./pages/MyChats"));
const MyCalls = lazy(() => import("./pages/MyCalls"));
const ReportUser = lazy(() => import("./pages/ReportUser"));
const CreateListing = lazy(() => import("./modules/sell/pages/CreateListing"));
const Marketplace = lazy(() => import("./modules/sell/pages/Marketplace"));
const ListingDetail = lazy(() => import("./modules/sell/pages/ListingDetail"));
const ListingChat = lazy(() => import("./modules/sell/pages/ListingChat"));
const SellerDashboard = lazy(() => import("./modules/sell/pages/SellerDashboard"));

// Warm the most-visited route chunks so the first click on Dashboard /
// Enquiries / Post / My Chats / Marketplace feels instant instead of showing
// the black route spinner. Static specifiers (not string variables) so Vite
// can resolve these to the real lazy chunks.
if (typeof window !== 'undefined') {
  // Landing is the very first paint — start its chunk at module eval (before
  // React mounts) so boot never flashes the route spinner at all.
  import("./pages/Landing").catch(() => {});

  // Two tiers, so warming routes never competes with the first paint:
  //   tier 1 — the handful of routes most sessions open next (idle, early)
  //   tier 2 — everything else (idle again, once the page has loaded)
  // Intent (first tap/keypress) warms the whole set immediately, since a
  // navigation is imminent by then anyway.
  const prefetchPrimaryRoutes = () => {
    import("./pages/Dashboard").catch(() => {});
    import("./pages/EnquiryWall").catch(() => {});
    import("./modules/sell/pages/Marketplace").catch(() => {});
    import("./pages/PostEnquiry").catch(() => {});
    import("./pages/MyChats").catch(() => {});
    import("./pages/SignInOptions").catch(() => {});
  };

  const prefetchSecondaryRoutes = () => {
    import("./pages/EnquiryDetail").catch(() => {});
    import("./pages/Notifications").catch(() => {});
    import("./pages/SellerResponse").catch(() => {});
    import("./pages/Profile").catch(() => {});
    import("./pages/MyEnquiries").catch(() => {});
    import("./pages/EnquiryResponses").catch(() => {});
    import("./pages/EnquiryResponsesPage").catch(() => {});
    import("./pages/MyLikes").catch(() => {});
    import("./pages/Settings").catch(() => {});
    import("./modules/sell/pages/CreateListing").catch(() => {});
    import("./modules/sell/pages/ListingDetail").catch(() => {});
    // Map picker (Leaflet) — prefetched so opening a location picker is instant
    import("./components/MapLocationPicker").catch(() => {});
  };

  const prefetchCommonRoutes = () => {
    prefetchPrimaryRoutes();
    prefetchSecondaryRoutes();
  };

  // Intent prefetch: the moment a pointer lands on (or keyboard focus enters)
  // an in-app link, its chunk starts downloading — before the click. By the
  // time the route actually changes the module is usually already parsed, so
  // the tab swap paints instead of flashing the route spinner. Same chunks,
  // same lazy() components; this only starts the fetch earlier.
  const routeChunkLoaders: Record<string, () => Promise<unknown>> = {
    '/': () => import('./pages/Landing'),
    '/dashboard': () => import('./pages/Dashboard'),
    '/enquiries': () => import('./pages/EnquiryWall'),
    '/browse': () => import('./pages/EnquiryWall'),
    '/post-enquiry': () => import('./pages/PostEnquiry'),
    '/signin': () => import('./pages/SignInOptions'),
    '/my-enquiries': () => import('./pages/MyEnquiries'),
    '/my-responses': () => import('./pages/MyResponses'),
    '/saved-enquiries': () => import('./pages/SavedEnquiries'),
    '/profile': () => import('./pages/Profile'),
    '/settings': () => import('./pages/Settings'),
    '/notifications': () => import('./pages/Notifications'),
    '/likes': () => import('./pages/MyLikes'),
    '/my-chats': () => import('./pages/MyChats'),
    '/calls': () => import('./pages/MyCalls'),
    '/all-chats': () => import('./pages/AllChats'),
    '/help-guide': () => import('./pages/HelpGuide'),
    '/sell/new': () => import('./modules/sell/pages/CreateListing'),
    '/sell/marketplace': () => import('./modules/sell/pages/Marketplace'),
    '/sell/dashboard': () => import('./modules/sell/pages/SellerDashboard'),
  };

  const warmRouteFor = (href: string | null | undefined) => {
    if (!href || !href.startsWith('/')) return;
    const path = href.split('?')[0].split('#')[0];
    const loader = routeChunkLoaders[path];
    if (loader) loader().catch(() => {});
  };

  const onLinkIntent = (e: Event) => {
    const el = e.target as HTMLElement | null;
    if (!el || typeof el.closest !== 'function') return;
    const link = el.closest('a[href^="/"]') as HTMLAnchorElement | null;
    if (link) warmRouteFor(link.getAttribute('href'));
  };

  // Respect data-saver / very slow connections: warming chunks there costs
  // real bandwidth and delay the page the user actually asked for. Routes
  // still lazy-load exactly as before on navigation.
  const connection: any = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  const isDataSaver = connection?.saveData === true;
  const isSlowNetwork = /(^|-)2g$/.test(String(connection?.effectiveType || ''));
  const canPrefetch = !isDataSaver && !isSlowNetwork;

  const onIdle = (fn: () => void, timeout: number) => {
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(fn, { timeout });
    } else {
      setTimeout(fn, Math.min(timeout, 1200));
    }
  };

  if (canPrefetch) {
    // Tier 1 once the first paint's own chunk waterfall has cleared, so the
    // next-likely routes are warm well before anyone can click — without
    // taking bandwidth from the page being drawn. Kept early on purpose: the
    // usual first click on a tab happens within a second or two, and a warm
    // chunk is the difference between an instant tab and the route spinner.
    setTimeout(() => onIdle(prefetchPrimaryRoutes, 1500), 600);
    // Tier 2 shortly after the page itself has finished loading, so the
    // landing page never queues behind a dozen chunks it does not use. Any
    // navigation before then simply lazy-loads its chunk, as it always has.
    const queueSecondary = () => setTimeout(() => onIdle(prefetchSecondaryRoutes, 4000), 1500);
    if (document.readyState === 'complete') {
      queueSecondary();
    } else {
      window.addEventListener('load', queueSecondary, { once: true });
    }

    // Hover/focus prefetch: only registered on connections where warming
    // chunks is cheap, so data-saver users get exactly the old behaviour.
    window.addEventListener('pointerover', onLinkIntent, { passive: true });
    window.addEventListener('focusin', onLinkIntent, { passive: true });
  }

  // First tap/keypress almost always precedes navigation — warm on intent.
  window.addEventListener('pointerdown', prefetchCommonRoutes, { once: true, passive: true });
  window.addEventListener('keydown', prefetchCommonRoutes, { once: true });
}
// 🛡️ PROTECTED: ChatProvider - DO NOT REMOVE - Required for MyChats and AllChats
import { ChatProvider } from "./contexts/ChatContext";
import PageTransitionFade from "./components/PageTransitionFade";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes - reduce unnecessary re-fetches
      gcTime: 10 * 60 * 1000, // 10 minutes - keep cached data longer
      refetchOnWindowFocus: false, // Don't refetch when tab regains focus
      refetchOnReconnect: false, // Don't refetch on network reconnect
      retry: 1, // Only retry once on failure
    },
  },
});

// Global fix to ensure body scroll is always enabled
if (typeof window !== 'undefined') {
  // Ensure body can scroll
  const ensureScroll = () => {
    // CRITICAL: Don't interfere if Razorpay modal is open
    const razorpayModal = document.querySelector('.razorpay-container, [class*="razorpay"], iframe[src*="razorpay"]');
    if (razorpayModal) {
      // Razorpay is open - don't touch anything, let Razorpay manage its own state
      return;
    }
    
    // Only restore scroll if no Radix dialog is open AND no Razorpay
    if (document.body.style.overflow === 'hidden' && !document.querySelector('[data-radix-dialog-overlay][data-state="open"]')) {
      document.body.style.overflow = '';
      document.body.style.overflowY = 'auto';
    }
    if (document.documentElement.style.overflow === 'hidden' && !document.querySelector('[data-radix-dialog-overlay][data-state="open"]')) {
      document.documentElement.style.overflow = '';
      document.documentElement.style.overflowY = 'auto';
    }
  };
  
  // Run once on load, on window focus, and after each route change.
  // (Previously a setInterval every 2s woke the main thread 24/7 —
  // replaced with event-driven checks so the page stays smooth.)
  window.addEventListener('focus', ensureScroll);
  window.addEventListener('load', ensureScroll);
  ensureScroll();

  // Re-check whenever the router navigates, without any timers.
  const wrapHistory = (type: 'pushState' | 'replaceState') => {
    const original = history[type] as History['pushState'];
    history[type] = function (this: History, ...args: Parameters<History['pushState']>) {
      const result = original.apply(this, args);
      // Run after the new page has rendered its layout
      requestAnimationFrame(ensureScroll);
      return result;
    };
  };
  wrapHistory('pushState');
  wrapHistory('replaceState');
  window.addEventListener('popstate', () => requestAnimationFrame(ensureScroll));
}

const App = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ConditionalAuthProvider>
            <NotificationProvider>
              <UsageProvider>
                {/* 🛡️ PROTECTED: ChatProvider wrapper - DO NOT REMOVE - Required for useChats hook */}
              <ChatProvider>
                  <ChristmasTheme>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                  <ScrollToTop />
                  <StaleBundleRefresher />
                  <LoadingStallGuard />
                  <Suspense fallback={<RouteFallback />}>
                  <PageTransitionFade>
                  <Routes>
                  <Route path="/" element={<ErrorBoundary><Landing /></ErrorBoundary>} />
                  <Route path="/dashboard" element={<ErrorBoundary><AuthGuard><Dashboard /></AuthGuard></ErrorBoundary>} />
                  <Route path="/enquiries" element={<ErrorBoundary><EnquiryWall /></ErrorBoundary>} />
                  <Route path="/browse" element={<ErrorBoundary><EnquiryWall /></ErrorBoundary>} />
                  <Route path="/post-enquiry" element={<ErrorBoundary><AuthGuard><PostEnquiry /></AuthGuard></ErrorBoundary>} />
                  <Route path="/respond/:enquiryId" element={<ErrorBoundary><AuthGuard><SellerResponse /></AuthGuard></ErrorBoundary>} />
                         <Route path="/my-enquiries" element={<ErrorBoundary><AuthGuard><MyEnquiries /></AuthGuard></ErrorBoundary>} />
                         <Route path="/my-responses" element={<ErrorBoundary><AuthGuard><MyResponses /></AuthGuard></ErrorBoundary>} />
                         <Route path="/saved-enquiries" element={<ErrorBoundary><AuthGuard><SavedEnquiries /></AuthGuard></ErrorBoundary>} />
                         <Route path="/enquiry/:enquiryId/responses" element={<ErrorBoundary><AuthGuard><EnquiryResponses /></AuthGuard></ErrorBoundary>} />
                         <Route path="/enquiry/:enquiryId/responses-page" element={<ErrorBoundary><AuthGuard><EnquiryResponsesPage /></AuthGuard></ErrorBoundary>} />
                         <Route path="/enquiry/:enquiryId/detailed-responses" element={<ErrorBoundary><AuthGuard><DetailedResponses /></AuthGuard></ErrorBoundary>} />
                  <Route path="/enquiry/:id" element={<ErrorBoundary><EnquiryDetail /></ErrorBoundary>} />
                  <Route path="/data-clear" element={<DataClear />} />
                  <Route path="/profile" element={<ErrorBoundary><AuthGuard><Profile /></AuthGuard></ErrorBoundary>} />
                  <Route path="/user/:userId" element={<ErrorBoundary><PublicProfile /></ErrorBoundary>} />
                  <Route path="/settings" element={<ErrorBoundary><AuthGuard><Settings /></AuthGuard></ErrorBoundary>} />
                  <Route path="/likes" element={<ErrorBoundary><AuthGuard><MyLikes /></AuthGuard></ErrorBoundary>} />
                  <Route path="/notifications" element={<ErrorBoundary><AuthGuard><Notifications /></AuthGuard></ErrorBoundary>} />
                  <Route path="/signin" element={<ErrorBoundary><SignInOptions /></ErrorBoundary>} />
                  {/* Email sign-in is hidden for now — send old links to the options page */}
                  <Route path="/signin/email" element={<Navigate to="/signin" replace />} />
                  <Route path="/signin/mobile" element={<ErrorBoundary><SignInMobile /></ErrorBoundary>} />
                  <Route path="/forgot-password" element={<ErrorBoundary><ForgotPassword /></ErrorBoundary>} />
                  <Route path="/reset-password" element={<ErrorBoundary><ResetPassword /></ErrorBoundary>} />
                  <Route path="/auth/callback" element={<ErrorBoundary><AuthCallback /></ErrorBoundary>} />
                  <Route path="/admin/access/:secretToken" element={<ErrorBoundary><AdminAccess /></ErrorBoundary>} />
                  <Route path="/admin" element={<ErrorBoundary><Admin /></ErrorBoundary>} />
                  <Route path="/test-premium" element={<PremiumTestDataGenerator />} />
                  <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/refund-policy" element={<RefundPolicy />} />
                  <Route path="/shipping" element={<ShippingPolicy />} />
                  <Route path="/shipping-policy" element={<ShippingPolicy />} />
                  <Route path="/contact-us" element={<ContactUs />} />
                  <Route path="/help-guide" element={<ErrorBoundary><HelpGuide /></ErrorBoundary>} />
                  {/* Sell Listing Engine (isolated module) */}
                  {/* /sell goes straight into the create-listing form (category step) — no intermediate home page */}
                  <Route path="/sell" element={<Navigate to="/sell/new" replace />} />
                  <Route path="/sell/marketplace" element={<ErrorBoundary><Marketplace /></ErrorBoundary>} />
                  <Route path="/sell/listing/:id" element={<ErrorBoundary><ListingDetail /></ErrorBoundary>} />
                  <Route path="/sell/listing/:id/chat/:buyerId" element={<ErrorBoundary><AuthGuard><ListingChat /></AuthGuard></ErrorBoundary>} />
                  <Route path="/sell/new" element={<ErrorBoundary><AuthGuard><CreateListing /></AuthGuard></ErrorBoundary>} />
                  <Route path="/sell/dashboard" element={<ErrorBoundary><AuthGuard><SellerDashboard /></AuthGuard></ErrorBoundary>} />
                  {/* 🛡️ PROTECTED: My Chats route - DO NOT REMOVE - Fixes 404 error */}
                  <Route path="/my-chats" element={<ErrorBoundary><AuthGuard><MyChats /></AuthGuard></ErrorBoundary>} />
                  {/* Calls page — read-only list of the opposite party's saved numbers */}
                  <Route path="/calls" element={<ErrorBoundary><AuthGuard><MyCalls /></AuthGuard></ErrorBoundary>} />
                  {/* 🛡️ PROTECTED: All Chats route - DO NOT REMOVE - Fixes 404 error */}
                  <Route path="/all-chats" element={<ErrorBoundary><AuthGuard><AllChats /></AuthGuard></ErrorBoundary>} />
                  {/* Report User route */}
                  <Route path="/report-user/:userId" element={<ErrorBoundary><AuthGuard><ReportUser /></AuthGuard></ErrorBoundary>} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                  </Routes>
                  </PageTransitionFade>
                  </Suspense>
                </BrowserRouter>
                  </ChristmasTheme>
                </ChatProvider>
              </UsageProvider>
          </NotificationProvider>
        </ConditionalAuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
