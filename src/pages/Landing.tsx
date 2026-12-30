import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Shield, Search, Users, CheckCircle, Clock, Heart, BarChart3, FileText, MessageSquare, Eye, Calendar, Share2, MapPin, Check, Bookmark, Home, Briefcase, Package, Car, Sprout, Pen, ShoppingBag, Laptop, Smartphone, BookOpen, Gem, Utensils, Dumbbell, Plane, Gamepad2, Baby, GraduationCap, Music, Camera, Wrench, Building2, Scale, Megaphone, Truck, Recycle, Stethoscope, PawPrint, Cake, Palette, Hammer, Zap, Footprints, Gift, Plus, Store } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Layout from "@/components/Layout";
import newLogo from "@/assets/new-logo.webp";
import worldMapSvg from "@/assets/World_map_-_low_resolution.svg";
import { useAuth } from "@/contexts/AuthContext";
import { trustedName } from "@/lib/userDisplayName";
import { NotificationContext } from "@/contexts/NotificationContext";
import CountdownTimer from "@/components/CountdownTimer";
import { useEffect, useState, useRef, useContext } from "react";
import type { CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { db } from "@/firebase";
import { collection, query, where, orderBy, limit, doc, updateDoc, setDoc, arrayUnion, arrayRemove, increment, getDoc, getDocs, onSnapshot } from "firebase/firestore";
import { createPortal } from "react-dom";
import { formatIndianCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { buildEnquiryShareText, buildRegionalEnquiryPoster, buildWantedCard } from "@/lib/enquiryShare";
import { usesSalaryWording } from "@/lib/salaryWording";
import ShareMenu from "@/components/ShareMenu";
import heroPosterVideo from "@/assets/hero-poster.mp4";
import heroPosterVideo5 from "@/assets/hero-poster-5.mp4";
import heroPosterVideo6 from "@/assets/hero-poster-6.mp4";
import heroPosterVideo7 from "@/assets/hero-poster-7.mp4";
import heroGrid1 from "@/assets/hero-grid-1.jpg";
import heroGrid2 from "@/assets/hero-grid-2.jpg";
import heroGrid3 from "@/assets/hero-grid-3.jpg";
import heroGrid4 from "@/assets/hero-grid-4.jpg";
import heroGrid5 from "@/assets/hero-grid-5.jpg";
import heroGrid6 from "@/assets/hero-grid-6.jpg";
import heroBike1 from "@/assets/hero-bike-1.jpg";
import heroBike2 from "@/assets/hero-bike-2.jpg";
import heroBike3 from "@/assets/hero-bike-3.jpg";
import heroBike4 from "@/assets/hero-bike-4.jpg";
import heroBike5 from "@/assets/hero-bike-5.jpg";
import heroBike6 from "@/assets/hero-bike-6.jpg";
import heroSkincareSheet from "@/assets/hero-skincare-sheet.jpg";
import heroWatch1 from "@/assets/hero-watch-1.jpg";
import heroWatch2 from "@/assets/hero-watch-2.jpg";
import heroWatch3 from "@/assets/hero-watch-3.jpg";
import heroWatch4 from "@/assets/hero-watch-4.jpg";
import heroWatch5 from "@/assets/hero-watch-5.jpg";
import heroWatch6 from "@/assets/hero-watch-6.jpg";
import heroWatch7 from "@/assets/hero-watch-7.jpg";
import heroWatch8 from "@/assets/hero-watch-8.jpg";

/* ── Mobile home "Enquiries" section: floating title capsules + magnifier glass ──
   Presentation only — reuses the same 3 enquiries the card deck shows.
   Each title is a black capsule gliding from the left screen edge to the right
   edge; while a capsule drifts under the magnifier glass it scales up (like a
   real magnifier). Tapping a capsule opens that enquiry's detail page. */
const MOBILE_CAPSULE_TOPS = ['32%', '46%', '60%'];
// Finely-toothed seal shape for the home "All Enquiries" and "For Sale" buttons.
const SEAL_CLIP_PATH = (() => {
  const spikes = 52;
  const outer = 50;
  const inner = 47;
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`);
  }
  return `polygon(${pts.join(', ')})`;
})();
// Decorative only: 40 thin micro-pills scattered at seeded-random positions
// (deterministic so it renders identically every time — no state, no logic)
// Hero poster grids — the three non-video slides. Their order across the three
// grid slots is shuffled every cycle so the header never repeats the same run.
const POSTER_GRID_SLIDES = [
  {
    key: "cars",
    layout: "grid-cols-3 grid-rows-2",
    contain: false,
    images: [heroGrid1, heroGrid2, heroGrid3, heroGrid4, heroGrid5, heroGrid6],
  },
  {
    key: "bikes",
    layout: "grid-cols-3 grid-rows-2",
    contain: false,
    images: [heroBike1, heroBike2, heroBike3, heroBike4, heroBike5, heroBike6],
  },
  {
    key: "watches",
    layout: "grid-cols-4 grid-rows-2",
    contain: false,
    images: [heroWatch1, heroWatch2, heroWatch3, heroWatch4, heroWatch5, heroWatch6, heroWatch7, heroWatch8],
  },
  {
    key: "skincare",
    layout: "grid-cols-1 grid-rows-1",
    contain: false,
    images: [heroSkincareSheet],
  },
];

// Rotates the image-poster pool through the four image slots: each cycle deals
// four posters from a shuffled deck, so every poster in the pool gets its turn
// instead of some being skipped for many cycles.
const usePosterGridRotation = () => {
  const [order, setOrder] = useState<number[]>([0, 1, 2, 3]);
  const deck = useRef<number[]>([]);
  useEffect(() => {
    const total = POSTER_GRID_SLIDES.length;
    const shuffle = (items: number[]) => {
      const next = [...items];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    };
    if (!deck.current.length) {
      deck.current = shuffle(Array.from({ length: total }, (_, i) => i).filter((i) => i > 3));
    }
    const id = setInterval(() => {
      if (deck.current.length < 4) {
        const held = deck.current;
        const rest = shuffle(Array.from({ length: total }, (_, i) => i).filter((i) => !held.includes(i)));
        deck.current = [...held, ...rest];
      }
      const next = deck.current.splice(0, 4);
      if (next.length === 4) setOrder(next);
    }, 55000);
    return () => clearInterval(id);
  }, []);
  return order;
};

const CAPSULE_SPECKS = (() => {
  let seed = 20261021;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: 40 }, (_, i) => {
    const leftPct = rand() * 94;
    return {
      left: `${leftPct.toFixed(1)}%`,
      // mirror of left in vw so the slide starts fully off-screen left
      x: `${leftPct.toFixed(1)}vw`,
      delay: `-${((i * 0.73) % 12).toFixed(2)}s`,
      top: `${(rand() * 93).toFixed(1)}%`,
    };
  });
})();
/* Decorative red capsules scattered across the globe — design only.
   Same size as the real "For sale" chips but never clickable and never
   magnified; seeded so the scatter renders identically every time. */
const GLOBE_PILLS = (() => {
  let seed = 20261022;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pts: Array<{ x: number; y: number }> = [];
  let guard = 0;
  while (pts.length < 16 && guard++ < 400) {
    const x = rand() * 94 + 3; // % centre, out to the edges
    const y = rand() * 94 + 3;
    if (Math.hypot(x - 50, y - 50) > 47) continue; // hug the rim; disc clips overhang
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 8)) continue; // spacing
    // keep clear of the three real-card slots (approx dot centres)
    if ([{ x: 19, y: 47 }, { x: 67, y: 23 }, { x: 67, y: 71 }].some((s) => Math.abs(x - s.x) < 14 && Math.abs(y - s.y) < 18)) continue;
    pts.push({ x, y });
  }
  // Every dot joins its nearest earlier dot → one connected network, thin lines
  const edges: Array<[number, number]> = [];
  for (let i = 1; i < pts.length; i++) {
    let best = 0, bestD = Infinity;
    for (let j = 0; j < i; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < bestD) { bestD = d; best = j; }
    }
    edges.push([best, i]);
  }
  return { pts, edges };
})();

const MobileEnquiryCapsules: React.FC<{
  enquiries: any[];
  isOutdated: (enquiry: any) => boolean;
}> = ({ enquiries, isOutdated }) => {
  const glassRef = useRef<HTMLDivElement | null>(null);
  const trackRefs = useRef<Array<HTMLDivElement | null>>([]);
  const navigate = useNavigate();

  // Stable trio: each lane keeps its enquiry until it leaves the live pool.
  // The home deck reshuffles its 3 picks every 10s — mirroring that here would
  // remount the capsules and restart their glide (the "disappearing" glitch).
  const [lanes, setLanes] = useState<Array<any | null>>([null, null, null]);
  useEffect(() => {
    setLanes((prev) => {
      const pool = enquiries.filter((e) => e && e.id);
      if (pool.length === 0) return prev;
      const poolIds = new Set(pool.map((e) => e.id));
      const kept = prev.map((e) => (e && poolIds.has(e.id) ? e : null));
      // Re-fill empty lanes from pool entries not already shown
      const used = new Set(kept.filter(Boolean).map((e: any) => e.id));
      let cursor = 0;
      const filled = kept.map((slot) => {
        if (slot) return slot;
        while (cursor < pool.length && used.has(pool[cursor].id)) cursor++;
        const pick = pool[cursor];
        if (pick) used.add(pick.id);
        cursor++;
        return pick || null;
      });
      const unchanged = filled.every((e, i) => e === prev[i]);
      return unchanged ? prev : filled;
    });
  }, [enquiries]);

  // Magnifier effect: grow the glass + only the ONE capsule closest to its centre.
  // Reads layout on a light timer only while the section is on screen, and only
  // writes classes when the magnified capsule actually changes. (The old loop
  // ran requestAnimationFrame + getBoundingClientRect forever, even off-screen.)
  const sectionRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let timer: number | undefined;
    let visible = true;
    let lastBest = -2;
    const measure = () => {
      const glass = glassRef.current;
      if (!glass) return;
      const g = glass.getBoundingClientRect();
      const cx = g.left + g.width / 2;
      const cy = g.top + g.height / 2;
      const r = g.width * 0.4; // radius of the drawn circle (lucide Search)
      let bestIndex = -1;
      let bestDist = Infinity;
      trackRefs.current.forEach((el, i) => {
        if (!el) return;
        const b = el.getBoundingClientRect();
        const dx = b.left + b.width / 2 - cx;
        const dy = b.top + b.height / 2 - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < r && dist < bestDist) {
          bestDist = dist;
          bestIndex = i;
        }
      });
      if (bestIndex === lastBest) return;
      lastBest = bestIndex;
      // Only the single nearest capsule is magnified at any moment
      trackRefs.current.forEach((el, i) => {
        if (el) el.classList.toggle('is-magnified', i === bestIndex);
      });
      glass.classList.toggle('is-active', bestIndex !== -1);
    };
    const start = () => {
      if (timer === undefined) timer = window.setInterval(measure, 80);
    };
    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };
    const section = sectionRef.current;
    let io: IntersectionObserver | undefined;
    if (section && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !document.hidden) {
          measure();
          start();
        } else {
          stop();
        }
      }, { rootMargin: "50px" });
      io.observe(section);
    } else {
      measure();
      start();
    }
    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) {
        measure();
        start();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    // Whole section (glass + padding + gaps) → Live Enquiries; capsules stop
    // propagation below so a title tap only opens that enquiry
    <div
      ref={sectionRef}
      className="relative w-full h-[340px] mb-4 sm:hidden cursor-pointer"
      onClick={() => navigate('/enquiries')}
    >
      {/* Decorative background: 60 thin two-tone (20% red / 80% black) pills
          shaped like the moving title capsules — design only, never clickable */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {CAPSULE_SPECKS.map((s, i) => (
          <span
            key={i}
            className="capsule-speck absolute"
            style={{ left: s.left, top: s.top, '--x': s.x, '--d': s.delay } as React.CSSProperties}
          />
        ))}
      </div>
      {/* Magnifier glass, placed under the "Enquiries." title (absolute — never pushes other content down) */}
      <div ref={glassRef} className="enquiry-search-glass absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
        <Search className="h-[370px] w-[370px] text-black" strokeWidth={2} />
      </div>

      {/* Negative delays = phases start mid-cycle, so all three glide from
          the very first frame instead of waiting parked off-screen */}
      {lanes.map((enquiry, index) => enquiry && (
        <div
          key={`capsule-lane-${index}`}
          ref={(el) => { trackRefs.current[index] = el; }}
          className="enquiry-capsule-track absolute left-0"
          style={{ top: MOBILE_CAPSULE_TOPS[index] || '46%', animationDelay: `${-index * 4.3}s` }}
        >
          <Link
            to={isOutdated(enquiry) ? '#' : `/enquiry/${enquiry.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (isOutdated(enquiry)) {
                e.preventDefault();
              }
            }}
            className="block"
          >
            <span className={`enquiry-capsule inline-flex items-center gap-1 max-w-[64vw] bg-black text-white font-serif font-semibold text-[7px] leading-none px-1.5 py-[3px] rounded-full shadow-sm ${isOutdated(enquiry) ? 'opacity-50' : ''}`}>
              <span className="inline-flex items-center bg-red-600 text-white font-sans font-black text-[6px] uppercase tracking-wide rounded-full px-1 py-[2px] flex-shrink-0">Need</span>
              <span className="truncate">{enquiry.title}</span>
            </span>
          </Link>
        </div>
      ))}
    </div>
  );
};

const MobileForSaleGlobe: React.FC<{
  listings: any[];
}> = ({ listings }) => {
  const navigate = useNavigate();
  /* 3s on / 2s off cadence: a trio of real listings pops for 3s (1s tick,
     tick%5<3), then shrinks to small red "For sale" capsules for 2s; the trio
     index advances mid-shrink so the content swap is invisible. */
  const [tick, setTick] = useState(0);
  const [trioIdx, setTrioIdx] = useState(0);
  const popped = tick % 5 < 3;
  useEffect(() => {
    if (listings.length === 0) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [listings.length]);
  useEffect(() => {
    if (popped || listings.length <= 3) return;
    const t = setTimeout(() => setTrioIdx((i) => i + 1), 460);
    return () => clearTimeout(t);
  }, [popped, listings.length]);

  // Three listings at a time, cycling through the live pool without repeats
  const n = listings.length;
  const trioStart = n > 0 ? (trioIdx * 3) % n : 0;
  const trio: any[] = [];
  if (n > 0) {
    const seen = new Set<string>();
    for (let k = 0; trio.length < Math.min(3, n); k++) {
      const l = listings[(trioStart + k) % n];
      if (l && l.id && !seen.has(l.id)) { seen.add(l.id); trio.push(l); }
    }
  }

  // Pop slots: left-mid, top-right, bottom-right (all chips stay on the globe)
  const slots: React.CSSProperties[] = [
    { left: '2%', top: '30%' },
    { left: '50%', top: '6%' },
    { left: '50%', top: '54%' },
  ];

  return (
    /* Whole section → marketplace; cards stop propagation below */
    <div
      className="relative w-full h-[410px] mb-4 sm:hidden cursor-pointer"
      onClick={() => navigate('/sell/marketplace')}
      role="button"
      aria-label="Browse marketplace"
    >
      {/* Spinning globe: thick black ring, white disc, world map sliding behind it */}
      <div className="sale-globe-ring absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(340px,86vw)] h-[min(340px,86vw)] p-[28px]" aria-hidden="true">
        <div className="sale-globe-disc relative w-full h-full">
          <div className="sale-globe-map">
            <img loading="lazy" decoding="async" src={worldMapSvg} alt="" draggable={false} />
            <img loading="lazy" decoding="async" src={worldMapSvg} alt="" draggable={false} />
            {/* Decorative red dots joined by thin red lines — drawn ON the map
                track (twice, like the map itself) so the whole network slides
                with the globe's rotation and loops seamlessly */}
            <div className="sale-globe-net" aria-hidden="true">
              {[0, 1].map((cell) => (
                <div key={cell} className="sale-globe-net-cell">
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {GLOBE_PILLS.edges.map(([a, b], i) => (
                      <line
                        key={i}
                        x1={GLOBE_PILLS.pts[a].x}
                        y1={GLOBE_PILLS.pts[a].y}
                        x2={GLOBE_PILLS.pts[b].x}
                        y2={GLOBE_PILLS.pts[b].y}
                        stroke="#dc2626"
                        strokeWidth="1"
                        strokeOpacity="0.75"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </svg>
                  {GLOBE_PILLS.pts.map((p, i) => (
                    <span key={i} className="absolute bg-red-600 rounded-full" style={{ left: `${p.x}%`, top: `${p.y}%`, width: '7px', height: '7px', transform: 'translate(-50%, -50%)' }} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Globe clouds removed by request */}

      {trio.map((listing, i) => listing && listing.id && (
        <div key={`sale-slot-${i}`} className="absolute" style={{ ...slots[i], zIndex: popped ? 40 : 20 }}>
          {/* Unmagnified state: just the small red "For sale" header chip,
              sitting inside the globe — taps here still open the listing */}
          <Link
            to={`/sell/listing/${listing.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`sale-pin-chip flex items-center justify-center bg-red-600 text-white font-serif leading-none rounded-full whitespace-nowrap ${popped ? 'is-hidden' : ''}`}
            aria-label={`${listing.title || 'Listing'} for sale`}
          >
            For sale
          </Link>
          <Link
            to={`/sell/listing/${listing.id}`}
            onClick={(e) => e.stopPropagation()}
            className={`sale-pop-card block ${popped ? 'is-pop' : 'is-pin'}`}
            style={{ width: '132px' }}
            aria-label={`${listing.title || 'Listing'} for sale`}
          >
            <div className="bg-white border-[1.5px] border-black rounded-xl overflow-hidden shadow-[0_10px_22px_-10px_rgba(0,0,0,0.45),0_2px_5px_rgba(0,0,0,0.12)] text-left active:scale-[0.97] transition-transform duration-150">
              {/* Flat red ribbon — mock style, no gradient */}
              <div className="bg-red-600 px-1.5 py-[4px] text-center">
                <span className="font-serif text-white text-[10px] leading-none tracking-[0.02em]">For sale</span>
              </div>
              {/* Photo bleeds edge-to-edge; hairline separates it from the copy */}
              {listing.images?.[0] && (
                <div className="h-[58px] w-full overflow-hidden border-b border-black/15">
                  <img src={listing.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                </div>
              )}
              <div className="px-1.5 pt-1 pb-1.5">
                <h4 className="text-[10px] font-bold leading-[1.3] text-gray-900 line-clamp-2 min-h-[24px] mb-1">
                  {listing.title || listing.category || "For sale"}
                </h4>
                <div className="flex items-center justify-between gap-1.5 bg-gray-200 border border-black rounded-md px-1.5 h-[24px]">
                  <span className="text-[7px] font-semibold uppercase tracking-wide text-gray-500 shrink-0">Price -</span>
                  <span className="text-[9px] font-black text-gray-900 truncate">
                    {listing.priceType === "discussion"
                      ? "Open to discussion"
                      : listing.priceType === "range"
                      ? `₹${Number(listing.priceMin ?? 0).toLocaleString('en-IN')} - ₹${Number(listing.priceMax ?? 0).toLocaleString('en-IN')}`
                      : listing.price
                        ? `₹${Number(listing.price).toLocaleString('en-IN')}`
                        : "₹—"}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-1.5 bg-gray-200 border border-black rounded-md px-1.5 h-[24px]">
                  <span className="text-[7px] font-semibold uppercase tracking-wide text-gray-500 shrink-0">at</span>
                  <span className="text-[9px] font-bold text-gray-900 truncate">
                    {listing.location && listing.location.length > 15 ? `${listing.location.substring(0, 15)}…` : (listing.location || "N/A")}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      ))}
    </div>
  );
};

const Landing = () => {
  // Enquiry card share menu state (shared by mobile + desktop card variants)
  const [shareMenuEnquiry, setShareMenuEnquiry] = useState<any>(null);
  const shareTriggerRefs = useRef<Map<string, HTMLElement>>(new Map());

  const openShareMenu = (enquiry: any, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    if (el) shareTriggerRefs.current.set(enquiry.id, el);
    setShareMenuEnquiry(enquiry);
  };

  const features = [
    {
      icon: Search,
      title: "AI-Powered Discovery",
      description: "No scams = more deal closures"
    },
    {
      icon: Zap,
      title: "Post any need. Sell to real demand",
      description: "Close deals at godspeed with perfectly curated demand & supply."
    },
    {
      icon: Users,
      title: "Deal Closure",
      description: "To Every action paid = only serious users"
    }
  ];
  // Shield under "Why Enqir." (mobile): shows ONE feature info at a time — it
  // drops in from the top, rests for a full 4s, then hands over to the next.
  // 4900ms = 4s rest + 450ms drop-in + 450ms exit, so the number the user
  // actually perceives (time sat still) is exactly 4s.
  const [featureIdx, setFeatureIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFeatureIdx((i) => (i + 1) % features.length), 4900);
    return () => clearInterval(id);
  }, []);

  // Hero poster grids: which grid sits in each of the three grid slots. Re-shuffled
  // once per 30s cycle, and never left in the same order as the cycle before.
  const posterGridOrder = usePosterGridRotation();

  // Where in the 55s poster cycle this landing starts: a random point per page
  // load, so a reload opens on a different poster while the running order of
  // clips and image posters stays exactly the same.
  const [posterStartOffset] = useState(() => `-${(Math.random() * 55).toFixed(2)}s`);

  // Warm the four round-button destinations as soon as the page has painted,
  // so a tap swaps the screen straight away instead of waiting on a chunk
  // download. Each button also kicks its own warm-up on pointer-down, which
  // covers a tap that lands before the first warm-up has finished.
  const routeWarmups: Record<string, () => Promise<unknown>> = {
    "/post-enquiry": () => import("@/pages/PostEnquiry"),
    "/enquiries": () => import("@/pages/EnquiryWall"),
    "/sell/new": () => import("@/modules/sell/pages/CreateListing"),
    "/sell/marketplace": () => import("@/modules/sell/pages/Marketplace"),
    "/signin": () => import("@/pages/SignInOptions"),
  };
  const warmRoute = (path: string) => {
    const warm = routeWarmups[path];
    if (warm) void warm();
  };
  useEffect(() => {
    // Warm the round-button chunks only after the home page has finished
    // loading, so the hero videos and images do not compete with the route
    // JavaScript on a fresh open. A tap before that still warms its own
    // chunk on pointer-down.
    const warmAll = () => Object.values(routeWarmups).forEach((warm) => void warm());
    const schedule = () => {
      if ("requestIdleCallback" in window) {
        (window as any).requestIdleCallback(warmAll, { timeout: 3000 });
      } else {
        setTimeout(warmAll, 1500);
      }
    };
    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }
    return () => window.removeEventListener("load", schedule);
  }, []);

  // The hero clips all play together so the slides never wait on a fresh seek.
  // A clip only becomes visible once it is really playing, so a slow link (or a
  // refused autoplay) falls back to the still poster and no play button is ever
  // painted. Playback pauses while the tab is hidden.
  useEffect(() => {
    const clips = () => Array.from(document.querySelectorAll<HTMLVideoElement>("video.poster-cycle"));
    const markReady = (v: HTMLVideoElement) => {
      if (!v.paused && v.readyState >= 2) v.setAttribute("data-ready", "true");
    };
    const onPlaying = (event: Event) => {
      const v = event.currentTarget as HTMLVideoElement;
      if (!v.paused) v.setAttribute("data-ready", "true");
    };
    // Play only the clip whose slot is on screen (0–12s, 16–25s, 29–35s,
    // 39–51s of the 55s cycle). The other clips stay paused, so a phone runs
    // one video decoder instead of four — this keeps scroll and the CSS
    // animations smooth. All clips also pause while the hero is scrolled away.
    const offsetSeconds = Math.abs(parseFloat(posterStartOffset)) || 0;
    const startedAt = performance.now();
    const sync = () => {
      const videos = clips();
      if (videos.length === 0) return;
      // Visible check reads one rect per tick — the hero frame can be replaced
      // by a re-render, so a fixed IntersectionObserver target can go stale.
      const frame = videos[0].parentElement;
      const r = frame?.getBoundingClientRect();
      const inView = !!r && r.width > 0 && r.height > 0 && r.bottom > -100 && r.top < window.innerHeight + 100;
      const t = (offsetSeconds + (performance.now() - startedAt) / 1000) % 55;
      const active = t < 12 ? 0 : t >= 16 && t < 25 ? 1 : t >= 29 && t < 35 ? 2 : t >= 39 && t < 51 ? 3 : -1;
      videos.forEach((v, i) => {
        if (inView && !document.hidden && i === active) {
          v.muted = true;
          if (v.paused) void v.play().catch(() => {});
          markReady(v);
        } else if (!v.paused) {
          v.pause();
        }
      });
    };
    const attached = clips();
    attached.forEach((v) => v.addEventListener("playing", onPlaying));
    sync();
    const id = window.setInterval(sync, 200);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("touchstart", sync, { passive: true });
    window.addEventListener("click", sync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("touchstart", sync);
      window.removeEventListener("click", sync);
      attached.forEach((v) => v.removeEventListener("playing", onPlaying));
    };
  }, [posterStartOffset]);

  // Three clips are longer than the 6s standard: clip 1 is 12s, clip 2 is 9s
  // and clip 4 is 12s. Their slots match those lengths, and each clip restarts
  // at the start of its own slot on the same 55s clock the CSS uses, so a slide
  // never cuts a clip.
  useEffect(() => {
    const cycle = 55;
    const offsetSeconds = Math.abs(parseFloat(posterStartOffset)) || 0;
    const at = offsetSeconds % cycle;
    const clips = () => Array.from(document.querySelectorAll<HTMLVideoElement>("video.poster-cycle"));
    const slots = [
      { index: 0, start: 0, length: 12 },
      { index: 1, start: 16, length: 9 },
      { index: 3, start: 39, length: 12 },
    ];
    const seek = (v: HTMLVideoElement, t: number) => {
      try {
        v.currentTime = t;
      } catch {
        /* seeking can throw before the clip has metadata; the next tick retries */
      }
    };
    const timers: number[] = [];
    slots.forEach((slot) => {
      const v = clips()[slot.index];
      if (!v) return;
      const into = at - slot.start;
      if (into >= 0 && into < slot.length) seek(v, Math.min(into, slot.length - 0.1));
      const firstIn = (((slot.start - at) % cycle) + cycle) % cycle;
      const restart = () => {
        const el = clips()[slot.index];
        if (!el) return;
        seek(el, 0);
        if (el.paused) void el.play().catch(() => {});
      };
      timers.push(
        window.setTimeout(() => {
          restart();
          timers.push(window.setInterval(restart, cycle * 1000));
        }, firstIn * 1000),
      );
    });
    return () => {
      timers.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
    };
  }, [posterStartOffset]);

  // All categories from enquiry form
  const allEnquiryCategories = [
    { value: "jobs", label: "Jobs & Employment" },
    { value: "professional-services", label: "Professional Services" },
    { value: "real-estate", label: "Real Estate" },
    { value: "real-estate-services", label: "Real Estate Services" },
    { value: "legal-financial", label: "Legal & Financial" },
    { value: "marketing-advertising", label: "Marketing & Advertising" },
    { value: "insurance-services", label: "Insurance Services" },
    { value: "government-public", label: "Government & Public" },
    { value: "non-profit-charity", label: "Non-Profit & Charity" },
    { value: "antiques", label: "Antiques" },
    { value: "art", label: "Art & Artifacts" },
    { value: "automobile", label: "Automobile" },
    { value: "books-publications", label: "Books & Publications" },
    { value: "collectibles", label: "Collectibles" },
    { value: "electronics-gadgets", label: "Electronics & Gadgets" },
    { value: "fashion-apparel", label: "Fashion & Apparel" },
    { value: "home-furniture", label: "Home & Furniture" },
    { value: "jewelry-accessories", label: "Jewelry & Accessories" },
    { value: "memorabilia", label: "Memorabilia" },
    { value: "sneakers", label: "Sneakers" },
    { value: "souvenir", label: "Souvenir" },
    { value: "thrift", label: "Thrift" },
    { value: "vintage", label: "Vintage Items" },
    { value: "agriculture-farming", label: "Agriculture & Farming" },
    { value: "childcare-family", label: "Childcare & Family" },
    { value: "education-training", label: "Education & Training" },
    { value: "entertainment-media", label: "Entertainment & Media" },
    { value: "events-entertainment", label: "Events & Entertainment" },
    { value: "food-beverage", label: "Food & Beverage" },
    { value: "gaming-recreation", label: "Gaming & Recreation" },
    { value: "health-beauty", label: "Health & Beauty" },
    { value: "pets", label: "Pets & Animals" },
    { value: "sports-outdoor", label: "Sports & Outdoor" },
    { value: "travel-tourism", label: "Travel & Tourism" },
    { value: "wedding-events", label: "Wedding & Events" },
    { value: "technology", label: "Technology" },
    { value: "renewable-energy", label: "Renewable Energy" },
    { value: "construction-renovation", label: "Construction & Renovation" },
    { value: "raw-materials-industrial", label: "Raw Materials & Industrial" },
    { value: "transportation-logistics", label: "Transportation & Logistics" },
    { value: "waste-management", label: "Waste Management" },
    { value: "security-safety", label: "Security & Safety" },
    { value: "other", label: "Other" }
  ];

  // Icon mapping for categories - Each category has a matching icon
  const getCategoryIcon = (value: string) => {
    const iconMap: { [key: string]: any } = {
      "jobs": Briefcase,
      "professional-services": Briefcase,
      "real-estate": Home,
      "real-estate-services": Home,
      "legal-financial": Scale,
      "marketing-advertising": Megaphone,
      "insurance-services": Shield,
      "government-public": Building2,
      "non-profit-charity": Heart,
      "antiques": Package,
      "art": Palette,
      "automobile": Car,
      "books-publications": BookOpen,
      "collectibles": Package,
      "electronics-gadgets": Laptop,
      "fashion-apparel": ShoppingBag,
      "home-furniture": Home,
      "jewelry-accessories": Gem,
      "memorabilia": Camera,
      "sneakers": Footprints,
      "souvenir": Gift,
      "thrift": ShoppingBag,
      "vintage": Package,
      "agriculture-farming": Sprout,
      "childcare-family": Baby,
      "education-training": GraduationCap,
      "entertainment-media": Music,
      "events-entertainment": Calendar,
      "food-beverage": Utensils,
      "gaming-recreation": Gamepad2,
      "health-beauty": Stethoscope,
      "pets": PawPrint,
      "sports-outdoor": Dumbbell,
      "travel-tourism": Plane,
      "wedding-events": Cake,
      "technology": Smartphone,
      "renewable-energy": Zap,
      "construction-renovation": Hammer,
      "raw-materials-industrial": Package,
      "transportation-logistics": Truck,
      "waste-management": Recycle,
      "security-safety": Shield,
      "other": Package
    };
    return iconMap[value] || Package;
  };

  // Footer "Search" navigates to /#home-search-section — scroll so both the
  // enquiry search/cards AND the For Sale cards below them are visible
  const location = useLocation();
  useEffect(() => {
    if (location.hash === '#home-search-section') {
      const t = setTimeout(() => {
        const section = document.getElementById('home-search-section');
        if (!section) return;
        // Anchor at the section top: enquiry cards fill the upper screen and the
        // For Sale deck below peeks into view on phone-height viewports
        const targetY = section.getBoundingClientRect().top + window.scrollY - 60;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      }, 300);
      return () => clearTimeout(t);
    }
  }, [location]);

  const { user, signOut, loading: authLoading } = useAuth();
  const notificationContext = useContext(NotificationContext);
  const createNotification = notificationContext?.createNotification || (async () => {
    console.warn('NotificationContext not available');
  });
  const navigate = useNavigate();
  const [userStats, setUserStats] = useState({
    enquiries: 0,
    responses: 0,
    views: 0,
    lastActivity: null as any
  });
  const [recentEnquiries, setRecentEnquiries] = useState<any[]>([]);
  const [recentResponses, setRecentResponses] = useState<any[]>([]);
  
  // Public recent enquiries for all users
  const [publicRecentEnquiries, setPublicRecentEnquiries] = useState<any[]>([]);
  // All live enquiries for count and search
  const [allLiveEnquiries, setAllLiveEnquiries] = useState<any[]>([]);
  // 🛡️ PROTECTED: Live enquiries count (non-expired only) - REQUIRED for matching EnquiryWall.tsx count
  // DO NOT MODIFY - This count must match EnquiryWall.tsx exactly
  const [liveEnquiriesCount, setLiveEnquiriesCount] = useState(0);
  // State for shuffled display
  const [shuffledEnquiries, setShuffledEnquiries] = useState<any[]>([]);
  const [isShuffling, setIsShuffling] = useState(false);
  const [sellListings, setSellListings] = useState<any[]>([]);
  const [shuffledSellListings, setShuffledSellListings] = useState<any[]>([]);
  const [isShufflingSell, setIsShufflingSell] = useState(false);
  const [expandedSellCardId, setExpandedSellCardId] = useState<string | null>(null);
  // State for showing more enquiries
  const [showAllEnquiries, setShowAllEnquiries] = useState(false);
  // State for expanded card (for hover/click interaction)
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  // State for search functionality
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchPosition, setSearchPosition] = useState({ top: 0, left: 0, width: 0 });
  // Global search popup (opened from footer Search icon) — searches BOTH engines
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");
  const globalSearchInputRef = useRef<HTMLInputElement>(null);
  const [savedEnquiries, setSavedEnquiries] = useState<string[]>([]);
  // Track window width for responsive behavior
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  // User profiles for trust badge verification
  const [userProfiles, setUserProfiles] = useState<Record<string, any>>({});

  // 🛡️ PROTECTED: FINALIZED KEYWORD-TO-CATEGORY MAPPING - DO NOT MODIFY WITHOUT UPDATING BOTH PAGES
  // This mapping connects homescreen search keywords to Live Enquiries categories
  // ⚠️ CRITICAL: Any changes must be coordinated with EnquiryWall.tsx search logic
  // Keyword to category mapping for smart search
  const keywordToCategory = {
    'car': 'automobile',
    'vehicle': 'automobile',
    'auto': 'automobile',
    'bike': 'automobile',
    'motorcycle': 'automobile',
    'house': 'real-estate',
    'home': 'real-estate',
    'property': 'real-estate',
    'apartment': 'real-estate',
    'job': 'jobs',
    'work': 'jobs',
    'employment': 'jobs',
    'career': 'jobs',
    'phone': 'electronics-gadgets',
    'mobile': 'electronics-gadgets',
    'laptop': 'electronics-gadgets',
    'computer': 'electronics-gadgets',
    'gadget': 'electronics-gadgets',
    'electronic': 'electronics-gadgets',
    'clothes': 'fashion-apparel',
    'fashion': 'fashion-apparel',
    'dress': 'fashion-apparel',
    'shirt': 'fashion-apparel',
    'furniture': 'home-furniture',
    'sofa': 'home-furniture',
    'chair': 'home-furniture',
    'table': 'home-furniture',
    'service': 'professional-services',
    'help': 'professional-services',
    'repair': 'professional-services',
    'fix': 'professional-services',
    'food': 'food-beverage',
    'restaurant': 'food-beverage',
    'catering': 'food-beverage',
    'travel': 'travel-tourism',
    'tourism': 'travel-tourism',
    'vacation': 'travel-tourism',
    'hotel': 'travel-tourism',
    'education': 'education-training',
    'training': 'education-training',
    'course': 'education-training',
    'learn': 'education-training',
    'tech': 'technology',
    'technology': 'technology',
    'software': 'technology',
    'app': 'technology',
    'gaming': 'gaming-recreation',
    'game': 'gaming-recreation',
    'entertainment': 'entertainment-media',
    'media': 'entertainment-media',
    'wedding': 'wedding-events',
    'event': 'wedding-events',
    'party': 'wedding-events',
    'childcare': 'childcare-family',
    'baby': 'childcare-family',
    'kids': 'childcare-family',
    'construction': 'construction-renovation',
    'renovation': 'construction-renovation',
    'building': 'construction-renovation',
    'legal': 'legal-financial',
    'lawyer': 'legal-financial',
    'finance': 'legal-financial',
    'money': 'legal-financial',
    'marketing': 'marketing-advertising',
    'advertising': 'marketing-advertising',
    'promotion': 'marketing-advertising',
    'insurance': 'insurance-services',
    'security': 'security-safety',
    'safety': 'security-safety',
    'transport': 'transportation-logistics',
    'logistics': 'transportation-logistics',
    'shipping': 'transportation-logistics'
  };

  // 🛡️ PROTECTED: FINALIZED HOMESCREEN SEARCH LOGIC - DO NOT MODIFY
  // This function handles keyword-to-category mapping and redirects to Live Enquiries
  // ⚠️ CRITICAL: Changes here will break the search flow between homescreen and Live Enquiries
  // Search function - redirects to Live Enquiries page with category filter
  const handleSearch = () => {
    if (!searchTerm.trim()) {
      return;
    }

    setIsSearching(true);
    const searchLower = searchTerm.toLowerCase().trim();
    
    // Add to recent searches
    const newRecentSearches = [searchTerm, ...recentSearches.filter(s => s !== searchTerm)].slice(0, 5);
    setRecentSearches(newRecentSearches);
    localStorage.setItem('recentSearches', JSON.stringify(newRecentSearches));
    
    // Check if search term matches any keyword category
    const matchedCategory = keywordToCategory[searchLower];
    
    if (matchedCategory) {
      // Redirect to Live Enquiries page with category filter
      navigate(`/enquiries?category=${matchedCategory}`);
    } else {
      // For general searches, redirect to Live Enquiries page with search term
      navigate(`/enquiries?search=${encodeURIComponent(searchTerm)}`);
    }
    
    // Clear search term after redirect
    setTimeout(() => {
      setSearchTerm("");
      setIsSearching(false);
      setShowSearchSuggestions(false);
    }, 100);
  };

  // Handle enter key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        console.log('Error loading recent searches');
      }
    }
  }, []);

  // Popular search suggestions
  const popularSearches = [
    'car', 'house', 'job', 'phone', 'furniture', 'services', 'electronics', 'fashion'
  ];

  // Get search suggestions based on current input
  const getSearchSuggestions = () => {
    if (!searchTerm.trim()) {
      // Remove duplicates by converting to Set and back to array
      const uniqueSuggestions = Array.from(new Set([...recentSearches, ...popularSearches]));
      return uniqueSuggestions.slice(0, 6);
    }
    
    const allSuggestions = [...recentSearches, ...popularSearches];
    // Remove duplicates and filter
    const uniqueFiltered = Array.from(new Set(allSuggestions))
      .filter(s => s.toLowerCase().includes(searchTerm.toLowerCase()));
    return uniqueFiltered.slice(0, 6);
  };

  // ---- Global mixed search (enquiries + for-sale listings) ----
  // Live dropdown suggestions as you type — relevance: title > category/tags > location > description
  const globalSuggestions = (() => {
    const term = globalSearchTerm.trim().toLowerCase();
    if (!term || !globalSearchOpen) return [] as any[];
    const words = term.split(/\s+/).filter(Boolean);
    const scoreDoc = (title: string, desc: string, cats: string, loc: string, tags: string) => {
      const t = title.toLowerCase();
      const d = desc.toLowerCase();
      const c = cats.toLowerCase();
      const l = loc.toLowerCase();
      const g = tags.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (t.includes(w)) score += 10;
        if (c.includes(w) || g.includes(w)) score += 5;
        if (l.includes(w)) score += 3;
        if (d.includes(w)) score += 1;
      }
      return score;
    };
    const enquiryHits = allLiveEnquiries
      .map(e => {
        const s = scoreDoc(e.title || '', e.description || '', (e.category || '') + ' ' + (e.categories || []).join(' '), e.location || '', (e.tags || []).join(' '));
        return s > 0 ? { type: 'enquiry' as const, data: e, score: s } : null;
      })
      .filter(Boolean) as any[];
    const listingHits = sellListings
      .map(l2 => {
        const s = scoreDoc(l2.title || '', l2.description || '', (l2.category || '') + ' ' + (l2.categories || []).join(' '), l2.location || '', (l2.tags || []).join(' '));
        return s > 0 ? { type: 'listing' as const, data: l2, score: s } : null;
      })
      .filter(Boolean) as any[];
    const newest = (x: any) => {
      try { return x.data.createdAt?.toMillis?.() ?? new Date(x.data.createdAt || 0).getTime(); } catch { return 0; }
    };
    return [...enquiryHits, ...listingHits].sort((a, b) => b.score - a.score || newest(b) - newest(a)).slice(0, 8);
  })();

  const openGlobalSearch = () => {
    setGlobalSearchTerm('');
    setGlobalSearchOpen(true);
    setTimeout(() => globalSearchInputRef.current?.focus(), 150);
  };

  // Hero search bar opens the same live-results popup as the mobile header search icon
  const openHeroSearch = (prefill?: string) => {
    setGlobalSearchTerm((prefill ?? searchTerm) || '');
    setGlobalSearchOpen(true);
    setTimeout(() => globalSearchInputRef.current?.focus(), 150);
  };

  // Footer Search icon asks the home page to open the popup (works even when
  // the user is on another route — Layout navigates to '/' first)
  useEffect(() => {
    const handler = () => {
      if (sessionStorage.getItem('openGlobalSearch') === '1') {
        sessionStorage.removeItem('openGlobalSearch');
        setTimeout(openGlobalSearch, 120);
      }
    };
    window.addEventListener('open-global-search', handler);
    handler(); // catch the case where the event fired before Landing mounted
    return () => window.removeEventListener('open-global-search', handler);
  }, []);

  // Update search position for portal
  const updateSearchPosition = () => {
    if (searchInputRef.current) {
      const rect = searchInputRef.current.getBoundingClientRect();
      setSearchPosition({
        top: rect.bottom + window.scrollY + 8,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  // Use shuffled enquiries for display (search redirects to Live Enquiries page)
  // Final deduplication before rendering to prevent any duplicates
  const filteredEnquiries = Array.from(
    new Map(shuffledEnquiries.map(e => [e.id, e])).values()
  );

  // Load saved enquiries on mount
  useEffect(() => {
    if (!user?.uid) return;

    const loadSavedEnquiries = async () => {
      try {
        const profileDoc = await getDoc(doc(db, 'profiles', user.uid));
        if (profileDoc.exists()) {
          const savedIds = profileDoc.data()?.savedEnquiries || [];
          setSavedEnquiries(savedIds);
        }
      } catch (error) {
        console.error('Error loading saved enquiries:', error);
      }
    };

    loadSavedEnquiries();
  }, [user?.uid]);

  // Handle save functionality
  const handleSave = async (enquiryId: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (!user) {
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
      if (savedEnquiries.includes(enquiryId)) {
        // Remove from saved
        setSavedEnquiries(savedEnquiries.filter(id => id !== enquiryId));
        
        // Update user's saved enquiries in Firestore
        if (userDoc.exists()) {
          await updateDoc(userRef, {
            savedEnquiries: arrayRemove(enquiryId)
          });
        } else {
          // Create profile if it doesn't exist with empty saved enquiries
          await setDoc(userRef, {
            savedEnquiries: []
          });
        }
      } else {
        // Add to saved
        setSavedEnquiries([...savedEnquiries, enquiryId]);
        
        // Update user's saved enquiries in Firestore
        if (userDoc.exists()) {
          await updateDoc(userRef, {
            savedEnquiries: arrayUnion(enquiryId)
          });
        } else {
          // Create profile with saved enquiry
          await setDoc(userRef, {
            savedEnquiries: [enquiryId]
          });
        }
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

  // Handle share functionality
  const handleShare = async (enquiry: any, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const shareUrl = `${window.location.origin}/respond/${enquiry.id}`;
    const shareText = buildEnquiryShareText(enquiry, shareUrl);
    
    // Update share count in database
    try {
      const enquiryRef = doc(db, 'enquiries', enquiry.id);
      await updateDoc(enquiryRef, {
        shares: (enquiry.shares || 0) + 1
      });
    } catch (error) {
      console.error('Error updating share count:', error);
    }
    
    // Check if Web Share API is supported
    if (navigator.share) {
      try {
        await navigator.share({
          title: enquiry.title,
          text: shareText,
          url: shareUrl
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
          fallbackShare(shareUrl, shareText);
        }
      }
    } else {
      fallbackShare(shareUrl, shareText);
    }
  };

  // Get category-specific mural/illustration
  const getCategoryMural = (category: string) => {
    const categoryKey = category.toLowerCase().replace(/\s+/g, '-');
    
    // Color schemes for different categories
    const colorSchemes: Record<string, { primary: string; secondary: string; accent: string }> = {
      'automobile': { primary: '#3B82F6', secondary: '#60A5FA', accent: '#93C5FD' },
      'electronics-gadgets': { primary: '#8B5CF6', secondary: '#A78BFA', accent: '#C4B5FD' },
      'fashion-apparel': { primary: '#EC4899', secondary: '#F472B6', accent: '#F9A8D4' },
      'home-furniture': { primary: '#F59E0B', secondary: '#FBBF24', accent: '#FCD34D' },
      'real-estate': { primary: '#10B981', secondary: '#34D399', accent: '#6EE7B7' },
      'jobs': { primary: '#6366F1', secondary: '#818CF8', accent: '#A5B4FC' },
      'professional-services': { primary: '#14B8A6', secondary: '#2DD4BF', accent: '#5EEAD4' },
      'food-beverage': { primary: '#EF4444', secondary: '#F87171', accent: '#FCA5A5' },
      'health-beauty': { primary: '#EC4899', secondary: '#F472B6', accent: '#F9A8D4' },
      'travel-tourism': { primary: '#06B6D4', secondary: '#22D3EE', accent: '#67E8F9' },
      'default': { primary: '#3B82F6', secondary: '#60A5FA', accent: '#93C5FD' }
    };

    const colors = colorSchemes[categoryKey] || colorSchemes['default'];

    // Category-specific illustrations
    const murals: Record<string, JSX.Element> = {
      'automobile': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="carGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#carGrad)" />
          {/* Minimalist car */}
          <path d="M 40 50 L 60 50 L 70 35 L 130 35 L 140 50 L 160 50 L 160 60 L 40 60 Z" 
                fill={colors.primary} opacity="0.2" />
          <circle cx="65" cy="60" r="8" fill={colors.primary} opacity="0.3" />
          <circle cx="135" cy="60" r="8" fill={colors.primary} opacity="0.3" />
          <rect x="75" y="40" width="50" height="10" fill={colors.secondary} opacity="0.2" rx="2" />
          {/* Road lines */}
          <line x1="10" y1="70" x2="50" y2="70" stroke={colors.accent} strokeWidth="2" opacity="0.3" strokeDasharray="5,5" />
          <line x1="150" y1="70" x2="190" y2="70" stroke={colors.accent} strokeWidth="2" opacity="0.3" strokeDasharray="5,5" />
        </svg>
      ),
      'electronics-gadgets': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="techGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#techGrad)" />
          {/* Smartphone */}
          <rect x="60" y="20" width="35" height="50" fill={colors.primary} opacity="0.2" rx="4" />
          <rect x="65" y="25" width="25" height="35" fill={colors.secondary} opacity="0.15" rx="2" />
          <circle cx="77.5" cy="67" r="3" fill={colors.accent} opacity="0.3" />
          {/* Laptop */}
          <rect x="105" y="35" width="50" height="30" fill={colors.primary} opacity="0.2" rx="2" />
          <rect x="100" y="65" width="60" height="3" fill={colors.primary} opacity="0.3" rx="1" />
          {/* Circuit lines */}
          <path d="M 20 30 L 40 30 L 40 50 L 55 50" stroke={colors.accent} strokeWidth="1.5" opacity="0.2" fill="none" />
          <circle cx="20" cy="30" r="2" fill={colors.accent} opacity="0.3" />
          <circle cx="55" cy="50" r="2" fill={colors.accent} opacity="0.3" />
        </svg>
      ),
      'fashion-apparel': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="fashionGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#fashionGrad)" />
          {/* T-shirt */}
          <path d="M 60 25 L 75 30 L 75 25 L 85 25 L 85 30 L 100 25 L 105 35 L 100 40 L 100 65 L 60 65 L 60 40 L 55 35 Z" 
                fill={colors.primary} opacity="0.2" />
          <rect x="75" y="32" width="10" height="8" fill={colors.secondary} opacity="0.15" rx="1" />
          {/* Hanger */}
          <path d="M 120 22 L 135 22" stroke={colors.primary} strokeWidth="2" opacity="0.2" />
          <path d="M 127.5 22 L 127.5 30" stroke={colors.primary} strokeWidth="1.5" opacity="0.2" />
          {/* Sparkle */}
          <path d="M 150 35 L 152 40 L 157 42 L 152 44 L 150 49 L 148 44 L 143 42 L 148 40 Z" 
                fill={colors.accent} opacity="0.3" />
        </svg>
      ),
      'home-furniture': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="homeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#homeGrad)" />
          {/* Sofa */}
          <rect x="50" y="40" width="70" height="25" fill={colors.primary} opacity="0.2" rx="3" />
          <rect x="45" y="35" width="10" height="30" fill={colors.primary} opacity="0.25" rx="2" />
          <rect x="115" y="35" width="10" height="30" fill={colors.primary} opacity="0.25" rx="2" />
          <rect x="60" y="28" width="50" height="12" fill={colors.secondary} opacity="0.15" rx="2" />
          {/* Lamp */}
          <circle cx="140" cy="25" r="8" fill={colors.accent} opacity="0.2" />
          <rect x="138" y="33" width="4" height="20" fill={colors.primary} opacity="0.2" />
          <ellipse cx="140" cy="53" rx="10" ry="3" fill={colors.primary} opacity="0.2" />
          {/* Plant */}
          <ellipse cx="165" cy="58" rx="8" ry="4" fill={colors.primary} opacity="0.2" />
          <path d="M 165 58 Q 160 48 162 40" stroke={colors.secondary} strokeWidth="2" opacity="0.2" fill="none" />
          <path d="M 165 58 Q 170 48 168 40" stroke={colors.secondary} strokeWidth="2" opacity="0.2" fill="none" />
        </svg>
      ),
      'real-estate': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="houseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#houseGrad)" />
          {/* House */}
          <polygon points="100,20 60,50 60,70 140,70 140,50" fill={colors.primary} opacity="0.2" />
          <polygon points="100,20 140,50 140,35 120,35 120,50" fill={colors.primary} opacity="0.25" />
          {/* Door */}
          <rect x="88" y="50" width="24" height="20" fill={colors.secondary} opacity="0.2" rx="1" />
          <circle cx="105" cy="60" r="1.5" fill={colors.accent} opacity="0.4" />
          {/* Windows */}
          <rect x="68" y="52" width="12" height="10" fill={colors.accent} opacity="0.15" rx="1" />
          <rect x="120" y="52" width="12" height="10" fill={colors.accent} opacity="0.15" rx="1" />
          {/* Chimney */}
          <rect x="115" y="25" width="8" height="15" fill={colors.primary} opacity="0.2" />
          {/* Trees */}
          <circle cx="35" cy="55" r="12" fill={colors.secondary} opacity="0.15" />
          <rect x="32" y="55" width="6" height="15" fill={colors.primary} opacity="0.15" />
          <circle cx="165" cy="55" r="12" fill={colors.secondary} opacity="0.15" />
          <rect x="162" y="55" width="6" height="15" fill={colors.primary} opacity="0.15" />
        </svg>
      ),
      'jobs': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="jobGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#jobGrad)" />
          {/* Briefcase */}
          <rect x="70" y="35" width="60" height="35" fill={colors.primary} opacity="0.2" rx="3" />
          <rect x="95" y="30" width="10" height="5" fill={colors.primary} opacity="0.25" rx="1" />
          <rect x="80" y="45" width="40" height="3" fill={colors.secondary} opacity="0.15" />
          {/* Person silhouette */}
          <circle cx="45" cy="35" r="8" fill={colors.primary} opacity="0.2" />
          <ellipse cx="45" cy="55" rx="12" ry="15" fill={colors.primary} opacity="0.2" />
          {/* Graph going up */}
          <polyline points="140,60 150,50 160,55 170,40" stroke={colors.accent} strokeWidth="2.5" opacity="0.3" fill="none" />
          <circle cx="170" cy="40" r="3" fill={colors.accent} opacity="0.3" />
        </svg>
      ),
      'professional-services': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="serviceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#serviceGrad)" />
          {/* Handshake concept */}
          <ellipse cx="70" cy="45" rx="18" ry="20" fill={colors.primary} opacity="0.2" />
          <ellipse cx="130" cy="45" rx="18" ry="20" fill={colors.primary} opacity="0.2" />
          <rect x="85" y="38" width="30" height="14" fill={colors.secondary} opacity="0.2" rx="2" />
          {/* Stars */}
          <path d="M 40 30 L 42 35 L 47 35 L 43 38 L 45 43 L 40 40 L 35 43 L 37 38 L 33 35 L 38 35 Z" 
                fill={colors.accent} opacity="0.3" />
          <path d="M 160 28 L 162 33 L 167 33 L 163 36 L 165 41 L 160 38 L 155 41 L 157 36 L 153 33 L 158 33 Z" 
                fill={colors.accent} opacity="0.3" />
          {/* Check mark */}
          <path d="M 95 60 L 100 65 L 110 52" stroke={colors.primary} strokeWidth="3" opacity="0.3" fill="none" strokeLinecap="round" />
        </svg>
      ),
      'food-beverage': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="foodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#foodGrad)" />
          {/* Plate with food */}
          <ellipse cx="85" cy="50" rx="35" ry="8" fill={colors.primary} opacity="0.2" />
          <ellipse cx="85" cy="48" rx="25" ry="12" fill={colors.secondary} opacity="0.2" />
          <circle cx="75" cy="45" r="6" fill={colors.accent} opacity="0.3" />
          <circle cx="85" cy="42" r="7" fill={colors.accent} opacity="0.3" />
          <circle cx="95" cy="45" r="5" fill={colors.accent} opacity="0.3" />
          {/* Beverage cup */}
          <path d="M 125 35 L 130 60 L 155 60 L 160 35 Z" fill={colors.primary} opacity="0.2" />
          <ellipse cx="142.5" cy="35" rx="17.5" ry="5" fill={colors.primary} opacity="0.25" />
          <rect x="160" y="42" width="15" height="4" fill={colors.primary} opacity="0.2" rx="2" />
          {/* Steam */}
          <path d="M 135 28 Q 133 23 135 18" stroke={colors.accent} strokeWidth="1.5" opacity="0.3" fill="none" />
          <path d="M 145 28 Q 143 23 145 18" stroke={colors.accent} strokeWidth="1.5" opacity="0.3" fill="none" />
          <path d="M 155 28 Q 153 23 155 18" stroke={colors.accent} strokeWidth="1.5" opacity="0.3" fill="none" />
        </svg>
      ),
      'health-beauty': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="healthGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#healthGrad)" />
          {/* Heart rate */}
          <polyline points="30,45 50,45 60,30 70,60 80,40 90,45 110,45" 
                    stroke={colors.primary} strokeWidth="2.5" opacity="0.25" fill="none" />
          {/* Heart */}
          <path d="M 100 50 C 100 45 95 40 90 40 C 87 40 85 42 85 45 C 85 42 83 40 80 40 C 75 40 70 45 70 50 C 70 58 85 65 85 65 C 85 65 100 58 100 50 Z" 
                fill={colors.accent} opacity="0.3" />
          {/* Sparkles */}
          <path d="M 130 35 L 132 40 L 137 42 L 132 44 L 130 49 L 128 44 L 123 42 L 128 40 Z" 
                fill={colors.accent} opacity="0.3" />
          <path d="M 155 30 L 157 35 L 162 37 L 157 39 L 155 44 L 153 39 L 148 37 L 153 35 Z" 
                fill={colors.accent} opacity="0.3" />
          {/* Cosmetic bottle */}
          <rect x="140" y="48" width="18" height="25" fill={colors.primary} opacity="0.2" rx="2" />
          <rect x="143" y="43" width="12" height="5" fill={colors.primary} opacity="0.25" rx="1" />
        </svg>
      ),
      'travel-tourism': (
        <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="travelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
              <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="200" height="80" fill="url(#travelGrad)" />
          {/* Airplane */}
          <path d="M 60 40 L 80 40 L 90 30 L 100 30 L 100 35 L 90 45 L 90 55 L 95 58 L 95 60 L 85 57 L 80 60 L 80 58 L 75 55 L 75 45 L 65 35 L 60 35 Z" 
                fill={colors.primary} opacity="0.2" />
          {/* Clouds */}
          <ellipse cx="130" cy="30" rx="15" ry="8" fill={colors.secondary} opacity="0.15" />
          <ellipse cx="145" cy="30" rx="18" ry="10" fill={colors.secondary} opacity="0.15" />
          <ellipse cx="160" cy="30" rx="12" ry="7" fill={colors.secondary} opacity="0.15" />
          {/* Sun */}
          <circle cx="40" cy="30" r="10" fill={colors.accent} opacity="0.2" />
          <circle cx="40" cy="30" r="6" fill={colors.accent} opacity="0.3" />
          {/* Suitcase */}
          <rect x="120" y="50" width="35" height="25" fill={colors.primary} opacity="0.2" rx="2" />
          <rect x="132" y="47" width="11" height="3" fill={colors.primary} opacity="0.25" rx="1" />
          <line x1="130" y1="57" x2="145" y2="57" stroke={colors.secondary} strokeWidth="2" opacity="0.2" />
        </svg>
      )
    };

    return murals[categoryKey] || murals['default'] || (
      <svg viewBox="0 0 200 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="defaultGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.primary} stopOpacity="0.1" />
            <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <rect width="200" height="80" fill="url(#defaultGrad)" />
        {/* Generic shopping bag */}
        <path d="M 75 35 L 70 70 L 130 70 L 125 35 Z" fill={colors.primary} opacity="0.2" />
        <path d="M 85 35 Q 85 25 100 25 Q 115 25 115 35" stroke={colors.primary} strokeWidth="2" opacity="0.25" fill="none" />
        {/* Star */}
        <path d="M 100 45 L 103 53 L 112 53 L 105 58 L 108 66 L 100 61 L 92 66 L 95 58 L 88 53 L 97 53 Z" 
              fill={colors.accent} opacity="0.3" />
      </svg>
    );
  };

  const fallbackShare = (url: string, text: string) => {
    // Copy to clipboard
    navigator.clipboard.writeText(`${text}\n${url}`).then(() => {
      // Link copied silently - no popup
    }).catch(() => {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = `${text}\n${url}`;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      // Link copied silently - no popup
    });
  };

  // Helper to shuffle and pick 3 unique enquiries
  function getRandomThree(arr: any[]) {
    if (arr.length <= 3) return arr;
    const shuffled = arr.slice().sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  // Helper to check if an enquiry is expired (copied from EnquiryWall)
  function isEnquiryOutdated(enquiry: any) {
    if (!enquiry.deadline) return false;
    const deadline = enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline);
    return new Date() > deadline;
  }

  // First-snapshot flags for the two home sections: empty states must never
  // flash while data is still arriving on a slow connection — show a loading
  // indicator until the first snapshot (cache or server) resolves, then the
  // genuine empty states behave exactly as before. No data/count logic changed.
  const [enquiriesReady, setEnquiriesReady] = useState(false);
  const [forSaleReady, setForSaleReady] = useState(false);

  // Fetch public recent enquiries (visible to all users)
  useEffect(() => {
    // 🛡️ PROTECTED: Enquiry Loading Logic - DO NOT MODIFY
    // This section ensures homescreen count matches Live Enquiries page count exactly
    // - NO LIMIT: Must get ALL enquiries (not just first 50)
    // - onSnapshot: Real-time updates matching EnquiryWall.tsx
    // - Same filtering: status='live' or 'deal_closed', exclude deal_closed, exclude expired
    // Use onSnapshot for real-time updates and to get ALL enquiries (no limit) to match EnquiryWall.tsx count
    const q = query(
      collection(db, 'enquiries'),
      orderBy('createdAt', 'desc')
      // 🛡️ NO LIMIT - must get all enquiries to match EnquiryWall.tsx count
    );
    
    // Use onSnapshot for real-time updates (matches EnquiryWall.tsx approach)
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // First snapshot resolved — persistent cache serves this instantly on
      // re-entry; a cold load waits for the server. Either way: stop loading.
      setEnquiriesReady(true);
      try {
          const items: any[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            // Admin-withheld enquiries are not shown on the home screen.
            if ((data as any).withheld === true) return;
            items.push({
              id: doc.id,
              ...data
            });
          });
      
          console.log('📊 Landing: Total enquiries from query:', items.length);
      
          // Filter to show enquiries with status='live' OR status='deal_closed' (matches EnquiryWall.tsx)
          // Use case-insensitive check to catch any variations
          const liveStatusEnquiries = items.filter(e => {
            const status = (e.status || '').toLowerCase().trim();
            return status === 'live' || status === 'deal_closed';
          });
      
          console.log('📊 Landing: Enquiries with status=live or deal_closed:', liveStatusEnquiries.length);
      
          // Deduplicate by ID first (in case same document appears multiple times)
          const uniqueItems = Array.from(
            new Map(liveStatusEnquiries.map(e => [e.id, e])).values()
          );
      
          // Filter out deal closed enquiries (matches EnquiryWall.tsx logic)
          const activeEnquiries = uniqueItems.filter(enquiry => {
            const status = (enquiry.status || '').toLowerCase().trim();
            return !(status === 'deal_closed' || enquiry.dealClosed === true);
          });
      
          // Separate live and expired enquiries
          // Use same deadline handling logic as EnquiryWall.tsx
          const now = new Date();
          const liveEnquiries: any[] = [];
          const expiredEnquiries: any[] = [];
          
          activeEnquiries.forEach(enquiry => {
            if (!enquiry.deadline) {
              liveEnquiries.push(enquiry); // No deadline = live
              return;
            }
            try {
              let deadlineDate: Date;
              
              // Handle Firestore Timestamp (has toDate method)
              if (enquiry.deadline?.toDate && typeof enquiry.deadline.toDate === 'function') {
                deadlineDate = enquiry.deadline.toDate();
              }
              // Handle Firestore Timestamp object (has seconds and nanoseconds)
              else if (enquiry.deadline?.seconds !== undefined) {
                deadlineDate = new Date(enquiry.deadline.seconds * 1000 + (enquiry.deadline.nanoseconds || 0) / 1000000);
              }
              // Handle Date object
              else if (enquiry.deadline instanceof Date) {
                deadlineDate = enquiry.deadline;
              }
              // Handle string or number
              else {
                deadlineDate = new Date(enquiry.deadline);
              }
              
              if (!deadlineDate || isNaN(deadlineDate.getTime())) {
                liveEnquiries.push(enquiry); // If invalid, assume live
                return;
              }
              
              if (deadlineDate.getTime() >= now.getTime()) {
                liveEnquiries.push(enquiry);
              } else {
                expiredEnquiries.push(enquiry);
              }
            } catch {
              liveEnquiries.push(enquiry); // If error, assume live
            }
          });
      
      console.log('📊 Landing: Live enquiries:', liveEnquiries.length, 'Expired enquiries:', expiredEnquiries.length);
      
        // Sort live enquiries by createdAt (newest first) - already sorted by query but ensure consistency
      liveEnquiries.sort((a, b) => {
        try {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        } catch {
          return 0;
        }
      });
      
      // Sort expired enquiries by createdAt (newest first)
      expiredEnquiries.sort((a, b) => {
        try {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        } catch {
          return 0;
        }
      });
      
      // Set all live enquiries for count and search (includes expired for count/search)
      setAllLiveEnquiries(uniqueItems);
      
      // 🛡️ PROTECTED: Set live enquiries count (non-expired, non-deal-closed only) - matches EnquiryWall.tsx logic exactly
      // DO NOT MODIFY - This count must match EnquiryWall.tsx
      setLiveEnquiriesCount(liveEnquiries.length);
      
      // Set display enquiries - store live and expired separately
      // Store all live and expired enquiries for shuffling
      setPublicRecentEnquiries([...liveEnquiries, ...expiredEnquiries]);
      
          // Set initial shuffled display (3 random from live enquiries, then expired)
          const initialShuffled = liveEnquiries.length > 0 ? getRandomThree(liveEnquiries) : [];
          setShuffledEnquiries(initialShuffled);
      } catch (error) {
        console.error('Error processing enquiries:', error);
        // Set empty arrays on error
        setAllLiveEnquiries([]);
        setPublicRecentEnquiries([]);
        setShuffledEnquiries([]);
        setLiveEnquiriesCount(0);
      }
    }, (error) => {
      console.error('Error loading enquiries:', error);
      // Errors stop the loading state and fall through to today's empty behavior
      setEnquiriesReady(true);
      // Set empty arrays on error
      setAllLiveEnquiries([]);
      setPublicRecentEnquiries([]);
      setShuffledEnquiries([]);
      setLiveEnquiriesCount(0);
    });
    
    // Return unsubscribe function for cleanup
    return () => unsubscribe();
  }, []);

  // Fetch user profiles for trust badge verification
  useEffect(() => {
    if (publicRecentEnquiries.length === 0) return;

    const fetchUserProfiles = async () => {
      try {
        const uniqueUserIds = Array.from(
          new Set(publicRecentEnquiries.map(e => e.userId).filter(Boolean))
        );

        const profiles: Record<string, any> = {};
        
        await Promise.all(
          uniqueUserIds.map(async (userId) => {
            try {
              const profileDoc = await getDoc(doc(db, 'userProfiles', userId));
              if (profileDoc.exists()) {
                profiles[userId] = profileDoc.data();
              }
            } catch (error) {
              console.error(`Error fetching profile for ${userId}:`, error);
            }
          })
        );

        setUserProfiles(profiles);
      } catch (error) {
        console.error('Error fetching user profiles:', error);
      }
    };

    fetchUserProfiles();
  }, [publicRecentEnquiries]);

  // Mobile home "For Sale" card deck — real-time listener (same as enquiry cards)
  // onSnapshot renders instantly from Firestore's local cache, unlike a one-shot
  // getDocs fetch which waits for a full network round-trip (deck appeared late).
  useEffect(() => {
    const q = query(
      collection(db, 'sell_listings'),
      where('status', '==', 'live'),
      limit(24)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      const listings = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as any) }))
        .sort((a, b) => {
          const aMs = a.createdAt?.toMillis?.() ?? 0;
          const bMs = b.createdAt?.toMillis?.() ?? 0;
          return bMs - aMs;
        });
      setForSaleReady(true);
      setSellListings(listings);
      setShuffledSellListings(getRandomThree(listings));
    }, (error) => {
      // Loading ends even on error — deck stays hidden exactly as before
      setForSaleReady(true);
      console.error("Failed to load sell listings for landing:", error);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (sellListings.length <= 1) return;

    const interval = setInterval(() => {
      setIsShufflingSell(true);
      setTimeout(() => {
        setShuffledSellListings(getRandomThree(sellListings));
        setTimeout(() => setIsShufflingSell(false), 80);
      }, 300);
    }, 10000);

    return () => clearInterval(interval);
  }, [sellListings]);

  // Shuffle live enquiries every 10 seconds, show expired after live
  useEffect(() => {
    // Deduplicate before processing
    const uniqueEnquiries = Array.from(
      new Map(publicRecentEnquiries.map(e => [e.id, e])).values()
    );
    
    // Separate live and expired enquiries
    const now = new Date();
    const liveOnlyEnquiries: any[] = [];
    const expiredOnlyEnquiries: any[] = [];
    
    uniqueEnquiries.forEach(enquiry => {
      if (!enquiry.deadline) {
        liveOnlyEnquiries.push(enquiry); // No deadline = live
        return;
      }
      try {
        const deadlineDate = enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline);
        if (deadlineDate.getTime() >= now.getTime()) {
          liveOnlyEnquiries.push(enquiry);
        } else {
          expiredOnlyEnquiries.push(enquiry);
        }
      } catch {
        liveOnlyEnquiries.push(enquiry); // If error, assume live
      }
    });
    
    // Sort expired by createdAt (newest first)
    expiredOnlyEnquiries.sort((a, b) => {
      try {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      } catch {
        return 0;
    }
    });
    
    // Set initial display: shuffled live enquiries first, then expired
    if (liveOnlyEnquiries.length > 0) {
    const initialShuffled = getRandomThree(liveOnlyEnquiries);
    const uniqueInitial = Array.from(
      new Map(initialShuffled.map(e => [e.id, e])).values()
    );
      // Combine: live (shuffled) first, then expired
      setShuffledEnquiries(uniqueInitial);
    } else {
      // No live enquiries, show nothing (expired hidden on home)
      setShuffledEnquiries([]);
    }
    
    // Only set up interval if there are live enquiries to shuffle
    if (liveOnlyEnquiries.length <= 1) {
      return; // No need to shuffle if 1 or fewer live enquiries
    }
    
    const interval = setInterval(() => {
      // Re-filter to ensure we only shuffle live enquiries
      const currentNow = new Date();
      const currentLiveEnquiries: any[] = [];
      const currentExpiredEnquiries: any[] = [];
      
      uniqueEnquiries.forEach(enquiry => {
        if (!enquiry.deadline) {
          currentLiveEnquiries.push(enquiry);
          return;
        }
        try {
          const deadlineDate = enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline);
          if (deadlineDate.getTime() >= currentNow.getTime()) {
            currentLiveEnquiries.push(enquiry);
          } else {
            currentExpiredEnquiries.push(enquiry);
          }
        } catch {
          currentLiveEnquiries.push(enquiry);
        }
      });
      
      // Sort expired by createdAt (newest first)
      currentExpiredEnquiries.sort((a, b) => {
        try {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        } catch {
          return 0;
        }
      });
      
      if (currentLiveEnquiries.length > 1) {
        // Trigger shuffle animation - smooth fade out
        setIsShuffling(true);
        
        // Wait for fade out, then update cards (300ms — quick but seamless)
        setTimeout(() => {
          const shuffled = getRandomThree(currentLiveEnquiries);
          const uniqueShuffled = Array.from(
            new Map(shuffled.map(e => [e.id, e])).values()
          );
          // Combine: live (shuffled) first, then expired
          setShuffledEnquiries(uniqueShuffled);
          
          // Smooth fade in new cards (small delay for seamless transition)
          setTimeout(() => {
            setIsShuffling(false);
          }, 80);
        }, 300);
      } else if (currentLiveEnquiries.length === 1) {
        // Only one live enquiry, just combine with expired
        setShuffledEnquiries(currentLiveEnquiries);
      } else {
        // No live enquiries, show nothing (expired hidden on home)
        setShuffledEnquiries([]);
      }
    }, 10000); // 10 seconds
    return () => clearInterval(interval);
  }, [publicRecentEnquiries]);

  useEffect(() => {
    // Don't reset scroll when arriving with a #hash (footer Search deep-link)
    if (!window.location.hash) window.scrollTo(0, 0);
  }, []);

  // Track window width for responsive card behavior
  useEffect(() => {
    // rAF-throttled: mobile browsers fire resize storms (URL-bar show/hide)
    // during scroll — coalescing to at most one state read per frame prevents
    // repeated full-page re-renders mid-scroll. Same value, same logic.
    let rafId = 0;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setWindowWidth((w) => (w === window.innerWidth ? w : window.innerWidth));
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Fetch user's dashboard data
  useEffect(() => {
    if (!user) return;

    // Fetch user's enquiries (without orderBy to avoid index requirement)
    const enquiriesQuery = query(
      collection(db, 'enquiries'),
      where('userId', '==', user.uid),
      limit(10) // Increased limit since we'll sort in JS
    );

    // Simple function to load user data
    const loadUserData = async () => {
      try {
        // Load enquiries
        const enquiriesSnap = await getDocs(enquiriesQuery);
        const items: any[] = [];
        enquiriesSnap.forEach((doc) => {
          const data = doc.data();
          items.push({
            id: doc.id,
            title: data.title,
            status: data.status,
            createdAt: data.createdAt,
            views: data.views || 0,
            responses: data.responses || 0
          });
        });
        
        // Sort by createdAt in JavaScript (newest first) and limit to 3
        const sortedItems = items
          .sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
            return dateB.getTime() - dateA.getTime(); // Descending order
          })
          .slice(0, 3);
        
        setRecentEnquiries(sortedItems);
        setUserStats(prev => ({ ...prev, enquiries: sortedItems.length }));

        // Load responses if we have enquiries
        if (sortedItems.length > 0) {
          // Use the active, public-safe sellerSubmissions collection. Legacy
          // submissions can contain identity images and are admin/seller-only.
          const responsesQuery = query(
            collection(db, 'sellerSubmissions'),
            where('enquiryId', 'in', sortedItems.map(e => e.id)),
            limit(10)
          );

          const responsesSnap = await getDocs(responsesQuery);
          const responseItems: any[] = [];
          responsesSnap.forEach((doc) => {
            const data = doc.data();
            responseItems.push({
              id: doc.id,
              enquiryTitle: data.title || data.enquiryTitle,
              message: data.message,
              price: data.price,
              status: data.status,
              createdAt: data.createdAt
            });
          });
          
          // Sort by createdAt in JavaScript (newest first) and limit to 3
          const sortedResponseItems = responseItems
            .sort((a, b) => {
              const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
              const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
              return dateB.getTime() - dateA.getTime(); // Descending order
            })
            .slice(0, 3);
          
          setRecentResponses(sortedResponseItems);
          setUserStats(prev => ({ ...prev, responses: sortedResponseItems.length }));
        }
      } catch (error) {
        console.error('Error loading user data:', error);
        // Set empty arrays on error
        setRecentEnquiries([]);
        setRecentResponses([]);
        setUserStats(prev => ({ ...prev, enquiries: 0, responses: 0 }));
      }
    };

    loadUserData();
  }, [user, recentEnquiries.length]);

  // Real-time notification listeners for authenticated users
  useEffect(() => {
    if (!user) return;

    // Set up real-time notification listeners

    // Set up real-time listener for new responses to user's enquiries
    let unsubscribeResponses = () => {};
    
    if (recentEnquiries.length > 0 && Array.isArray(recentEnquiries)) {
      try {
        // Limit to 10 enquiries to avoid Firestore query limits (max 10 items in "in" query)
        const enquiryIds = recentEnquiries.slice(0, 10).map(e => e?.id).filter(Boolean);
        
        if (enquiryIds.length > 0) {
          // Remove orderBy to avoid requiring a composite index
          // We'll sort in JavaScript after fetching
          const responsesQuery = query(
            collection(db, 'sellerSubmissions'),
            where('enquiryId', 'in', enquiryIds)
          );
          
          unsubscribeResponses = onSnapshot(
            responsesQuery, 
            (snapshot) => {
              try {
                snapshot.docChanges().forEach((change) => {
                  try {
                    if (change.type === 'added') {
                      const responseData = change.doc.data();
                      if (!responseData || !responseData.enquiryId) return;
                      
                      // Only notify if this response is genuinely NEW (last 2 min).
                      // Firestore's initial snapshot reports every existing doc as
                      // 'added', which resurrected old notifications after every
                      // reload/clear — the freshness check stops that.
                      const createdMs = responseData.createdAt?.toMillis?.() 
                        ?? (responseData.createdAt ? new Date(responseData.createdAt).getTime() : 0);
                      if (createdMs && Date.now() - createdMs > 2 * 60 * 1000) return;
                      
                      const enquiry = recentEnquiries.find(e => e?.id === responseData.enquiryId);
                      
                      if (enquiry && enquiry.id) {
                        if (responseData.status === 'approved') {
                          // Create notification for new live response
                          createNotification('new_response', {
                            title: '🎯 New Response to Your Enquiry!',
                            message: `"${trustedName(responseData.sellerName) || 'A seller'}" responded to "${enquiry.title}"`,
                            priority: 'high',
                            actionUrl: `/enquiry/${enquiry.id}/responses-page`,
                            actionText: 'View Response'
                          });
                        } else if (responseData.status === 'pending') {
                          // Create notification for new pending response
                          createNotification('new_response', {
                            title: '📝 New Response Submitted!',
                            message: `"${trustedName(responseData.sellerName) || 'A seller'}" submitted a response to "${enquiry.title}" (under review)`,
                            priority: 'medium',
                            actionUrl: `/enquiry/${enquiry.id}/responses-page`,
                            actionText: 'View Response'
                          });
                        }
                      }
                    }
                  } catch (error) {
                    console.error('Error processing response change:', error);
                  }
                });
              } catch (error) {
                console.error('Error processing snapshot:', error);
              }
            }, 
            (error) => {
              // Handle Firestore listener errors gracefully (including CORS)
              if (error?.message?.includes('CORS') || error?.message?.includes('Access-Control-Allow-Origin')) {
                console.warn('Firestore CORS error in responses listener. Real-time updates may be limited.');
                // Don't crash - just log the warning
              } else {
                console.error('Firestore responses listener error:', error);
              }
            }
          );
        }
      } catch (error) {
        console.error('Error setting up responses listener:', error);
      }
    }

    // Set up real-time listener for chat messages
    let unsubscribeChats = () => {};
    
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
                    // Prevents stale chat re-fires from resurrecting cleared
                    // notifications.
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

    return () => {
      try {
        if (unsubscribeResponses && typeof unsubscribeResponses === 'function') {
          unsubscribeResponses();
        }
        if (unsubscribeChats && typeof unsubscribeChats === 'function') {
          unsubscribeChats();
        }
      } catch (error) {
        console.error('Error cleaning up listeners:', error);
      }
    };
  }, [user, recentEnquiries, createNotification]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric'
    });
  };

  const getDaysRemaining = (deadline: string | null) => {
    if (!deadline) return null;
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'live':
        return <Badge variant="default" className="bg-green-100 text-green-800">Live</Badge>;
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600">Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Format INR amounts with commas
  const formatINR = (amount: number | string) => {
    if (!amount) return '₹0';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '₹0';
    return '₹' + num.toLocaleString('en-IN');
  };

  return (
    <Layout showNavigation={false}>
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-x-hidden overflow-y-auto" style={{ overflow: 'visible' }}>
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-32 h-32 bg-pal-blue/5 rounded-full animate-float"></div>
          <div className="absolute top-40 right-20 w-24 h-24 bg-pal-blue/10 rounded-full animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute bottom-32 left-1/4 w-16 h-16 bg-pal-blue/5 rounded-full animate-float" style={{ animationDelay: '4s' }}></div>
        </div>

        {/* Background */}
        <div className="absolute inset-0 bg-white" style={{ backgroundColor: '#ffffff', background: '#ffffff' }}>
          {/* 2D Black and White Cartoon Drawing - Mobile Compatible */}
          <div className="absolute inset-0 opacity-20 sm:opacity-25">
            <svg className="w-full h-full min-w-full min-h-full" viewBox="0 0 1200 800" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
              {/* Cartoon People Characters */}
              {/* Person 1 - Buyer */}
              <g transform="translate(200, 300)">
                <circle cx="0" cy="-20" r="15" fill="black" stroke="black" strokeWidth="2"/>
                <rect x="-12" y="-5" width="24" height="30" fill="white" stroke="black" strokeWidth="2"/>
                <rect x="-8" y="5" width="16" height="20" fill="black"/>
                <circle cx="-5" cy="-15" r="2" fill="white"/>
                <circle cx="5" cy="-15" r="2" fill="white"/>
                <path d="M-3 -10 Q0 -5 3 -10" stroke="black" strokeWidth="1.5" fill="none"/>
                <rect x="-15" y="25" width="6" height="20" fill="black"/>
                <rect x="9" y="25" width="6" height="20" fill="black"/>
                <rect x="-18" y="45" width="12" height="4" fill="black"/>
                <rect x="6" y="45" width="12" height="4" fill="black"/>
                <text x="0" y="70" textAnchor="middle" fontSize="12" fill="black" fontWeight="bold">BUYER</text>
              </g>
              
              {/* Person 2 - Seller */}
              <g transform="translate(800, 280)">
                <circle cx="0" cy="-20" r="15" fill="black" stroke="black" strokeWidth="2"/>
                <rect x="-12" y="-5" width="24" height="30" fill="white" stroke="black" strokeWidth="2"/>
                <rect x="-8" y="5" width="16" height="20" fill="black"/>
                <circle cx="-5" cy="-15" r="2" fill="white"/>
                <circle cx="5" cy="-15" r="2" fill="white"/>
                <path d="M-3 -10 Q0 -5 3 -10" stroke="black" strokeWidth="1.5" fill="none"/>
                <rect x="-15" y="25" width="6" height="20" fill="black"/>
                <rect x="9" y="25" width="6" height="20" fill="black"/>
                <rect x="-18" y="45" width="12" height="4" fill="black"/>
                <rect x="6" y="45" width="12" height="4" fill="black"/>
                <text x="0" y="70" textAnchor="middle" fontSize="12" fill="black" fontWeight="bold">SELLER</text>
              </g>
              
              {/* Cartoon Products */}
              {/* Phone */}
              <g transform="translate(300, 400)">
                <rect x="-8" y="-15" width="16" height="30" fill="white" stroke="black" strokeWidth="2" rx="2"/>
                <rect x="-6" y="-12" width="12" height="20" fill="black"/>
                <circle cx="0" cy="5" r="2" fill="white"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">📱</text>
              </g>
              
              {/* Car */}
              <g transform="translate(500, 420)">
                <ellipse cx="0" cy="0" rx="25" ry="8" fill="white" stroke="black" strokeWidth="2"/>
                <rect x="-20" y="-12" width="15" height="12" fill="white" stroke="black" strokeWidth="1"/>
                <rect x="5" y="-12" width="15" height="12" fill="white" stroke="black" strokeWidth="1"/>
                <circle cx="-15" cy="8" r="4" fill="black"/>
                <circle cx="15" cy="8" r="4" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">🚗</text>
              </g>
              
              {/* House */}
              <g transform="translate(700, 400)">
                <rect x="-15" y="-10" width="30" height="20" fill="white" stroke="black" strokeWidth="2"/>
                <polygon points="-20,-10 0,-25 20,-10" fill="white" stroke="black" strokeWidth="2"/>
                <rect x="-8" y="0" width="6" height="10" fill="black"/>
                <rect x="2" y="-5" width="8" height="6" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">🏠</text>
              </g>
              
              {/* Connection Lines with Arrows */}
              <path d="M215 300 Q400 200 300 400" stroke="black" strokeWidth="3" fill="none" markerEnd="url(#arrowhead)"/>
              <path d="M300 400 Q500 350 500 420" stroke="black" strokeWidth="3" fill="none" markerEnd="url(#arrowhead)"/>
              <path d="M500 420 Q700 380 700 400" stroke="black" strokeWidth="3" fill="none" markerEnd="url(#arrowhead)"/>
              <path d="M700 400 Q900 300 800 280" stroke="black" strokeWidth="3" fill="none" markerEnd="url(#arrowhead)"/>
              
              {/* Arrow marker definition */}
              <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="black"/>
                </marker>
              </defs>
              
              {/* Cartoon Money/Transaction Elements */}
              <g transform="translate(400, 200)">
                <circle cx="0" cy="0" r="20" fill="white" stroke="black" strokeWidth="2"/>
                <text x="0" y="5" textAnchor="middle" fontSize="16" fill="black" fontWeight="bold">$</text>
                <text x="0" y="35" textAnchor="middle" fontSize="10" fill="black">MONEY</text>
              </g>
              
              <g transform="translate(600, 200)">
                <circle cx="0" cy="0" r="20" fill="white" stroke="black" strokeWidth="2"/>
                <text x="0" y="5" textAnchor="middle" fontSize="16" fill="black" fontWeight="bold">✓</text>
                <text x="0" y="35" textAnchor="middle" fontSize="10" fill="black">DEAL</text>
              </g>
              
              {/* Cartoon Speech Bubbles */}
              <g transform="translate(200, 200)">
                <ellipse cx="0" cy="0" rx="40" ry="25" fill="white" stroke="black" strokeWidth="2"/>
                <text x="0" y="5" textAnchor="middle" fontSize="10" fill="black">I need this!</text>
                <path d="M-10 25 L-5 35 L0 25" stroke="black" strokeWidth="2" fill="none"/>
              </g>
              
              <g transform="translate(800, 180)">
                <ellipse cx="0" cy="0" rx="40" ry="25" fill="white" stroke="black" strokeWidth="2"/>
                <text x="0" y="5" textAnchor="middle" fontSize="10" fill="black">I have this!</text>
                <path d="M10 25 L5 35 L0 25" stroke="black" strokeWidth="2" fill="none"/>
              </g>
              
              {/* Cartoon Hearts/Love */}
              <g transform="translate(500, 150)">
                <path d="M0,6 C0,2 4,0 6,2 C8,0 12,2 12,6 C12,10 6,16 6,16 C6,16 0,10 0,6 Z" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">LOVE</text>
              </g>
              
              {/* Cartoon Stars */}
              <g transform="translate(100, 100)">
                <polygon points="0,-15 4,-4 15,-4 7,3 11,14 0,8 -11,14 -7,3 -15,-4 -4,-4" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">STAR</text>
              </g>
              
              <g transform="translate(1100, 100)">
                <polygon points="0,-15 4,-4 15,-4 7,3 11,14 0,8 -11,14 -7,3 -15,-4 -4,-4" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">STAR</text>
              </g>
              
              {/* FUN ENTERTAINING CARTOON STORY */}
              
              {/* Excited User */}
              <g transform="translate(200, 200)">
                <circle cx="0" cy="0" r="15" fill="#FFE4B5" stroke="black" strokeWidth="2"/>
                <circle cx="-5" cy="-3" r="3" fill="black"/>
                <circle cx="5" cy="-3" r="3" fill="black"/>
                <circle cx="-4" cy="-2" r="1" fill="white"/>
                <circle cx="6" cy="-2" r="1" fill="white"/>
                <path d="M-3 5 Q0 8 3 5" stroke="black" strokeWidth="2" fill="none"/>
                <text x="0" y="30" textAnchor="middle" fontSize="10" fill="black" fontWeight="bold">😍 WOW!</text>
              </g>
              
              {/* Happy Enquiry box with party hat */}
              <g transform="translate(500, 250)">
                <rect x="-30" y="-20" width="60" height="40" fill="#FFB6C1" stroke="black" strokeWidth="2" rx="8"/>
                <text x="0" y="-5" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">🎉 ENQUIRY</text>
                <text x="0" y="10" textAnchor="middle" fontSize="7" fill="black">POST HERE!</text>
                <circle cx="0" cy="15" r="4" fill="black"/>
                <circle cx="-2" cy="13" r="1" fill="white"/>
                <circle cx="2" cy="13" r="1" fill="white"/>
                <path d="M-1 16 Q0 18 1 16" stroke="white" strokeWidth="1" fill="none"/>
                {/* Party hat */}
                <polygon points="0,-25 8,-15 -8,-15" fill="#FF69B4" stroke="black" strokeWidth="1"/>
                <circle cx="0" cy="-20" r="1" fill="white"/>
              </g>
              
              {/* Super AI Brain */}
              <g transform="translate(700, 200)">
                <circle cx="0" cy="0" r="18" fill="#E6E6FA" stroke="black" strokeWidth="2"/>
                <path d="M-10,-6 Q-5,-8 0,-6 Q5,-4 10,-6 Q12,-2 10,2 Q8,6 0,6 Q-8,6 -10,2 Q-12,-2 -10,-6" fill="black"/>
                <circle cx="-5" cy="-2" r="2" fill="white"/>
                <circle cx="5" cy="-2" r="2" fill="white"/>
                <path d="M-3 2 Q0 4 3 2" stroke="white" strokeWidth="1" fill="none"/>
                <text x="0" y="30" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">🧠 SUPER AI</text>
              </g>
              
              {/* Magic matching wand */}
              <g transform="translate(700, 300)">
                <circle cx="0" cy="0" r="20" fill="white" stroke="black" strokeWidth="2"/>
                <circle cx="0" cy="0" r="15" fill="#FFD700" opacity="0.3"/>
                <circle cx="0" cy="0" r="10" fill="#FFD700" opacity="0.5"/>
                <circle cx="0" cy="0" r="5" fill="#FFD700"/>
                <text x="0" y="35" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">🪄 MAGIC MATCH</text>
              </g>
              
              {/* Happy sellers */}
              <g transform="translate(500, 400)">
                <circle cx="0" cy="0" r="12" fill="#FFE4B5" stroke="black" strokeWidth="2"/>
                <circle cx="-3" cy="-3" r="2" fill="black"/>
                <circle cx="3" cy="-3" r="2" fill="black"/>
                <circle cx="-2" cy="-2" r="0.5" fill="white"/>
                <circle cx="4" cy="-2" r="0.5" fill="white"/>
                <path d="M-2 3 Q0 5 2 3" stroke="black" strokeWidth="1" fill="none"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">😊 SELLER</text>
              </g>
              
              <g transform="translate(700, 400)">
                <circle cx="0" cy="0" r="12" fill="#FFE4B5" stroke="black" strokeWidth="2"/>
                <circle cx="-3" cy="-3" r="2" fill="black"/>
                <circle cx="3" cy="-3" r="2" fill="black"/>
                <circle cx="-2" cy="-2" r="0.5" fill="white"/>
                <circle cx="4" cy="-2" r="0.5" fill="white"/>
                <path d="M-2 3 Q0 5 2 3" stroke="black" strokeWidth="1" fill="none"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">😄 SELLER</text>
              </g>
              
              <g transform="translate(900, 400)">
                <circle cx="0" cy="0" r="12" fill="#FFE4B5" stroke="black" strokeWidth="2"/>
                <circle cx="-3" cy="-3" r="2" fill="black"/>
                <circle cx="3" cy="-3" r="2" fill="black"/>
                <circle cx="-2" cy="-2" r="0.5" fill="white"/>
                <circle cx="4" cy="-2" r="0.5" fill="white"/>
                <path d="M-2 3 Q0 5 2 3" stroke="black" strokeWidth="1" fill="none"/>
                <text x="0" y="25" textAnchor="middle" fontSize="8" fill="black">😃 SELLER</text>
              </g>
              
              {/* Amazing product */}
              <g transform="translate(600, 520)">
                <rect x="-20" y="-15" width="40" height="30" fill="white" stroke="black" strokeWidth="2" rx="5"/>
                <rect x="-15" y="-10" width="30" height="20" fill="#FF69B4"/>
                <circle cx="0" cy="0" r="3" fill="white"/>
                <text x="0" y="30" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">🎁 AMAZING ITEM</text>
              </g>
              
              {/* Fun chat */}
              <g transform="translate(350, 570)">
                <rect x="-25" y="-20" width="50" height="40" fill="white" stroke="black" strokeWidth="2" rx="8"/>
                <text x="0" y="-5" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">💬 FUN CHAT</text>
                <circle cx="-8" cy="5" r="2" fill="black"/>
                <circle cx="0" cy="5" r="2" fill="black"/>
                <circle cx="8" cy="5" r="2" fill="black"/>
                <text x="0" y="25" textAnchor="middle" fontSize="7" fill="black">Let's talk! 😄</text>
              </g>
              
              {/* Epic deal completion */}
              <g transform="translate(550, 650)">
                <circle cx="0" cy="0" r="25" fill="white" stroke="black" strokeWidth="3"/>
                <text x="0" y="8" textAnchor="middle" fontSize="20" fill="black" fontWeight="bold">🎉</text>
                <text x="0" y="35" textAnchor="middle" fontSize="9" fill="black" fontWeight="bold">EPIC DEAL!</text>
              </g>
              
              {/* Money rain */}
              <g transform="translate(300, 650)">
                <circle cx="0" cy="0" r="18" fill="white" stroke="black" strokeWidth="2"/>
                <text x="0" y="8" textAnchor="middle" fontSize="16" fill="black" fontWeight="bold">💰</text>
                <text x="0" y="30" textAnchor="middle" fontSize="8" fill="black">MONEY RAIN!</text>
              </g>
              
              {/* Super happy customer */}
              <g transform="translate(800, 650)">
                <circle cx="0" cy="0" r="18" fill="#FFE4B5" stroke="black" strokeWidth="2"/>
                <circle cx="-5" cy="-3" r="3" fill="black"/>
                <circle cx="5" cy="-3" r="3" fill="black"/>
                <circle cx="-4" cy="-2" r="1" fill="white"/>
                <circle cx="6" cy="-2" r="1" fill="white"/>
                <path d="M-6 3 Q0 8 6 3" stroke="black" strokeWidth="2" fill="none"/>
                <text x="0" y="30" textAnchor="middle" fontSize="8" fill="black">😍 SUPER HAPPY!</text>
              </g>
              
            </svg>
          </div>
          <div className="absolute inset-0 hero-gradient" />
        </div>

        {/* Content */}
        <div className="relative z-10 text-center px-3 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
          {/* Hero tagline — fills the logo's old space; absolute so no other element moves */}
          <div className="pointer-events-none absolute inset-x-0 top-4 z-40 px-3 text-left sm:top-6 sm:px-6">
            <div aria-hidden className="pointer-events-none absolute -left-16 -top-10 h-52 w-52 rounded-full bg-[#1F6BFF]/10 blur-3xl" />
            <h1 className="invisible relative pl-5 font-[450] leading-[1.15] tracking-[-0.035em] text-[#0B1220] text-[27px] sm:text-[36px]">
              {/* bevelled 3D backing behind the headline (no shadow) */}
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-x-2 -top-3 -bottom-6 rounded-2xl"
              />
              <span className="relative">What in the<br />world are you<br /><span className="font-[500] text-[#1F6BFF]">looking for?</span></span>
            </h1>
            {/* Search bar — opens the same live-results search as the mobile header icon */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                openHeroSearch();
              }}
              className="invisible pointer-events-none relative mx-auto mt-[62px] sm:mt-[58px] flex h-[54px] w-[86%] cursor-text items-center gap-2.5 overflow-hidden rounded-[18px] border border-black bg-white/95 px-4 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.45),0_2px_6px_rgba(15,23,42,0.06)] backdrop-blur transition-shadow focus-within:shadow-[0_20px_44px_-16px_rgba(31,107,255,0.55),0_2px_6px_rgba(15,23,42,0.06)]"
            >
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-black">
                <ShoppingBag className="h-3.5 w-3.5 text-white" />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  openHeroSearch(e.target.value);
                }}
                onClick={() => openHeroSearch()}
                placeholder="Find · Enquire · Connect"
                aria-label="Search Enqir.in"
                className="h-full min-h-0 min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] leading-none text-slate-900 placeholder:text-[13px] placeholder:text-slate-400 focus:outline-none focus:ring-0"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2E7BFF] to-[#0B4FD1] text-white transition-transform active:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            {/* Poster — absolute so no other element moves; sits just above the round buttons */}
            <div
              style={{ "--poster-delay": posterStartOffset } as CSSProperties}
              className="pointer-events-none absolute -top-4 left-1/2 h-[300px] w-full -translate-x-1/2 select-none rounded-t-none rounded-b-2xl bg-black p-px pt-1 sm:-top-6 sm:h-auto sm:max-w-[420px]"
            >
              {/* poster frame: 1px on the sides/bottom, a 4px top edge that follows both top corners */}
              <div className="relative h-full w-full overflow-hidden rounded-t-none rounded-b-[15px] sm:h-auto">
              {/* always-visible base: the first image poster, so a slide never shows bare black */}
              {(() => {
                const base = POSTER_GRID_SLIDES[posterGridOrder[0] ?? 0];
                return (
                  <div aria-hidden className={`absolute inset-0 grid h-full w-full ${base.layout} gap-[2px] bg-black p-[2px]`}>
                    {base.images.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt=""
                        draggable={false}
                        loading="eager"
                        decoding="async"
                        className={
                          base.contain
                            ? "block h-full w-full rounded-[4px] bg-white object-contain"
                            : "block h-full w-full rounded-[4px] object-cover object-center"
                        }
                      />
                    ))}
                  </div>
                );
              })()}
              <video
                src={heroPosterVideo}
                muted
                loop
                playsInline
                preload="auto"
                aria-label="What in the world are you looking for?"
                className="poster-cycle absolute inset-0 block h-full w-full bg-black object-cover object-top sm:object-contain"
              />
              {/* the four grid slides, one after each clip: same poster size, contents shuffled each cycle */}
              {[2, 4, 6, 8].map((slot, slotIndex) => {
                const grid = POSTER_GRID_SLIDES[posterGridOrder[slotIndex] ?? slotIndex];
                return (
                  <div
                    key={slot}
                    aria-hidden
                    className={`poster-cycle poster-cycle-${slot} absolute inset-0 grid h-full w-full ${grid.layout} gap-[2px] bg-black p-[2px]`}
                  >
                    {grid.images.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt=""
                        draggable={false}
                        loading="eager"
                        decoding="async"
                                                  className={
                            grid.contain
                              ? "block h-full w-full rounded-[4px] bg-white object-contain"
                              : "block h-full w-full rounded-[4px] object-cover object-center"
                          }
                      />
                    ))}
                    {/* dimmer so the wordmark reads as the subject of the image posters */}
                    <span aria-hidden className="pointer-events-none absolute inset-0 z-[5] bg-black/60" />
                    {/* wordmark centred on the image posters only (the video slides have none) */}
                    <span className="pointer-events-none absolute inset-0 z-10 flex select-none items-center justify-center text-8xl font-extrabold leading-none tracking-tight text-white">
                      Enqir
                    </span>
                  </div>
                );
              })}
              <video
                src={heroPosterVideo5}
                muted
                loop
                playsInline
                preload="auto"
                aria-hidden
                className="poster-cycle poster-cycle-3 absolute inset-0 block h-full w-full bg-black object-cover object-top sm:object-contain"
              />
              <video
                src={heroPosterVideo6}
                muted
                loop
                playsInline
                preload="auto"
                aria-hidden
                className="poster-cycle poster-cycle-5 absolute inset-0 block h-full w-full bg-black object-cover object-top sm:object-contain"
              />
              <video
                src={heroPosterVideo7}
                muted
                loop
                playsInline
                preload="auto"
                aria-hidden
                className="poster-cycle poster-cycle-7 absolute inset-0 block h-full w-full bg-black object-cover object-top"
              />
              </div>
            </div>
          </div>
          {/* Logo with Cartoon Story Around It */}
          <div className="mb-3 sm:mb-4 animate-slide-up text-center">
            <div className="relative inline-block -m-1 sm:-m-2">
              <img loading="eager" fetchPriority="high" src={newLogo} alt="Enqir.in" width={1024} height={1024} decoding="async" className="h-64 sm:h-72 md:h-80 lg:h-96 xl:h-[28rem] 2xl:h-[32rem] w-auto animate-float drop-shadow-2xl block relative z-50" style={{ display: 'block', visibility: 'hidden', opacity: 1, background: 'transparent', padding: 0, margin: 0, border: 'none', outline: 'none', objectFit: 'contain', objectPosition: 'center', filter: 'drop-shadow(0 0 20px rgba(59, 130, 246, 0.3)) drop-shadow(0 0 40px rgba(59, 130, 246, 0.2))' }} />
              <div className="absolute inset-0 bg-gradient-radial from-white/20 to-transparent blur-2xl z-0 pointer-events-none"></div>
              
              {/* MINIMAL PROFESSIONAL SKETCH IN LOGO PADDING */}
              <div className="pointer-events-none absolute inset-0 hidden opacity-30 z-10">
                <svg className="w-full h-full min-w-full min-h-full" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
                  {/* Central Hub - Logo Area */}
                  <g transform="translate(200, 200)" opacity="0.8">
                    <circle cx="0" cy="0" r="25" fill="none" stroke="#6B7280" strokeWidth="2"/>
                    <circle cx="0" cy="0" r="20" fill="none" stroke="#6B7280" strokeWidth="1.5" opacity="0.7"/>
                    <circle cx="0" cy="0" r="15" fill="none" stroke="#6B7280" strokeWidth="1" opacity="0.5"/>
                    <text x="0" y="5" textAnchor="middle" fontSize="12" fill="#4B5563" fontWeight="600">ENQIR.IN</text>
                  </g>
                  
                  {/* Top - User with Smartphone */}
                  <g transform="translate(200, 80)" opacity="0.8">
                    <circle cx="0" cy="0" r="12" fill="none" stroke="#6B7280" strokeWidth="1.5"/>
                    <circle cx="-3" cy="-2" r="1.5" fill="#6B7280"/>
                    <circle cx="3" cy="-2" r="1.5" fill="#6B7280"/>
                    <path d="M-2 3 Q0 4 2 3" stroke="#6B7280" strokeWidth="1.2" fill="none"/>
                    <rect x="-8" y="8" width="16" height="20" fill="none" stroke="#6B7280" strokeWidth="1" rx="2"/>
                    <rect x="-6" y="12" width="12" height="8" fill="#6B7280" opacity="0.3"/>
                    <text x="0" y="35" textAnchor="middle" fontSize="8" fill="#4B5563" fontWeight="500">User</text>
                  </g>
                  
                  {/* Left - AI Processing Center */}
                  <g transform="translate(100, 200)" opacity="0.8">
                    <rect x="-15" y="-12" width="30" height="24" fill="none" stroke="#6B7280" strokeWidth="1.5" rx="3"/>
                    <circle cx="-6" cy="0" r="2" fill="#6B7280"/>
                    <circle cx="0" cy="0" r="2" fill="#6B7280"/>
                    <circle cx="6" cy="0" r="2" fill="#6B7280"/>
                    <path d="M-4 -6 L4 6 M4 -6 L-4 6" stroke="#6B7280" strokeWidth="1" opacity="0.6"/>
                    <text x="0" y="25" textAnchor="middle" fontSize="8" fill="#4B5563" fontWeight="500">AI Engine</text>
                    {/* Processing lines */}
                    <path d="M-20 -5 L-15 -5" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                    <path d="M-20 0 L-15 0" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                    <path d="M-20 5 L-15 5" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                    <path d="M15 -5 L20 -5" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                    <path d="M15 0 L20 0" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                    <path d="M15 5 L20 5" stroke="#6B7280" strokeWidth="1" opacity="0.4"/>
                  </g>
                  
                  {/* Right - Matching Network */}
                  <g transform="translate(300, 200)" opacity="0.8">
                    <circle cx="0" cy="0" r="15" fill="none" stroke="#6B7280" strokeWidth="1.5"/>
                    <circle cx="0" cy="0" r="10" fill="none" stroke="#6B7280" strokeWidth="1.2" opacity="0.7"/>
                    <circle cx="0" cy="0" r="5" fill="none" stroke="#6B7280" strokeWidth="1" opacity="0.5"/>
                    <circle cx="0" cy="0" r="2" fill="#6B7280"/>
                    <text x="0" y="22" textAnchor="middle" fontSize="8" fill="#4B5563" fontWeight="500">Match</text>
                    {/* Network nodes */}
                    <circle cx="-12" cy="-8" r="2" fill="#6B7280" opacity="0.6"/>
                    <circle cx="12" cy="-8" r="2" fill="#6B7280" opacity="0.6"/>
                    <circle cx="-12" cy="8" r="2" fill="#6B7280" opacity="0.6"/>
                    <circle cx="12" cy="8" r="2" fill="#6B7280" opacity="0.6"/>
                    <path d="M-12 -8 L-5 -3" stroke="#6B7280" strokeWidth="0.8" opacity="0.4"/>
                    <path d="M12 -8 L5 -3" stroke="#6B7280" strokeWidth="0.8" opacity="0.4"/>
                    <path d="M-12 8 L-5 3" stroke="#6B7280" strokeWidth="0.8" opacity="0.4"/>
                    <path d="M12 8 L5 3" stroke="#6B7280" strokeWidth="0.8" opacity="0.4"/>
                  </g>
                  
                  {/* Bottom - Success Celebration */}
                  <g transform="translate(200, 320)" opacity="0.8">
                    <circle cx="0" cy="0" r="16" fill="none" stroke="#6B7280" strokeWidth="1.5"/>
                    <path d="M-6 0 L-2 4 L6 -2" stroke="#6B7280" strokeWidth="2.5" fill="none"/>
                    <text x="0" y="25" textAnchor="middle" fontSize="8" fill="#4B5563" fontWeight="500">Success!</text>
                    {/* Celebration elements */}
                    <path d="M-20 -8 L-18 -6 L-16 -8 L-18 -10 Z" fill="#6B7280" opacity="0.6"/>
                    <path d="M20 -8 L22 -6 L24 -8 L22 -10 Z" fill="#6B7280" opacity="0.6"/>
                    <path d="M-20 8 L-18 10 L-16 8 L-18 6 Z" fill="#6B7280" opacity="0.6"/>
                    <path d="M20 8 L22 10 L24 8 L22 6 Z" fill="#6B7280" opacity="0.6"/>
                  </g>
                  
                  {/* Dynamic Flow Lines */}
                  <path d="M200 92 L200 175" stroke="#6B7280" strokeWidth="1.5" fill="none" opacity="0.6" markerEnd="url(#arrowhead)">
                    <animate attributeName="stroke-dasharray" values="0,100;100,0;0,100" dur="3s" repeatCount="indefinite"/>
                  </path>
                  <path d="M130 200 L175 200" stroke="#6B7280" strokeWidth="1.5" fill="none" opacity="0.6" markerEnd="url(#arrowhead)">
                    <animate attributeName="stroke-dasharray" values="0,100;100,0;0,100" dur="3s" repeatCount="indefinite" begin="0.5s"/>
                  </path>
                  <path d="M225 200 L270 200" stroke="#6B7280" strokeWidth="1.5" fill="none" opacity="0.6" markerEnd="url(#arrowhead)">
                    <animate attributeName="stroke-dasharray" values="0,100;100,0;0,100" dur="3s" repeatCount="indefinite" begin="1s"/>
                  </path>
                  <path d="M100 225 L175 275" stroke="#6B7280" strokeWidth="1.5" fill="none" opacity="0.6" markerEnd="url(#arrowhead)">
                    <animate attributeName="stroke-dasharray" values="0,100;100,0;0,100" dur="3s" repeatCount="indefinite" begin="1.5s"/>
                  </path>
                  <path d="M300 225 L225 275" stroke="#6B7280" strokeWidth="1.5" fill="none" opacity="0.6" markerEnd="url(#arrowhead)">
                    <animate attributeName="stroke-dasharray" values="0,100;100,0;0,100" dur="3s" repeatCount="indefinite" begin="2s"/>
                  </path>
                  
                  {/* Feature Icons Around the Hub */}
                  <g transform="translate(150, 120)" opacity="0.6">
                    <circle cx="0" cy="0" r="8" fill="#6B7280"/>
                    <text x="0" y="2" textAnchor="middle" fontSize="8" fill="white">🔒</text>
                    <text x="0" y="15" textAnchor="middle" fontSize="6" fill="#4B5563">Secure</text>
                  </g>
                  
                  <g transform="translate(250, 120)" opacity="0.6">
                    <circle cx="0" cy="0" r="8" fill="#6B7280"/>
                    <text x="0" y="2" textAnchor="middle" fontSize="8" fill="white">⚡</text>
                    <text x="0" y="15" textAnchor="middle" fontSize="6" fill="#4B5563">Fast</text>
                  </g>
                  
                  <g transform="translate(150, 280)" opacity="0.6">
                    <circle cx="0" cy="0" r="8" fill="#6B7280"/>
                    <text x="0" y="2" textAnchor="middle" fontSize="8" fill="white">💬</text>
                    <text x="0" y="15" textAnchor="middle" fontSize="6" fill="#4B5563">Chat</text>
                  </g>
                  
                  <g transform="translate(250, 280)" opacity="0.6">
                    <circle cx="0" cy="0" r="8" fill="#6B7280"/>
                    <text x="0" y="2" textAnchor="middle" fontSize="8" fill="white">⭐</text>
                    <text x="0" y="15" textAnchor="middle" fontSize="6" fill="#4B5563">Quality</text>
                  </g>
                  
                  {/* Corner Decorative Elements */}
                  <g transform="translate(60, 60)" opacity="0.4">
                    <circle cx="0" cy="0" r="4" fill="#6B7280"/>
                    <text x="0" y="1" textAnchor="middle" fontSize="5" fill="white">💡</text>
                  </g>
                  
                  <g transform="translate(340, 60)" opacity="0.4">
                    <circle cx="0" cy="0" r="4" fill="#6B7280"/>
                    <text x="0" y="1" textAnchor="middle" fontSize="5" fill="white">🎯</text>
                  </g>
                  
                  <g transform="translate(60, 340)" opacity="0.4">
                    <circle cx="0" cy="0" r="4" fill="#6B7280"/>
                    <text x="0" y="1" textAnchor="middle" fontSize="5" fill="white">💰</text>
                  </g>
                  
                  <g transform="translate(340, 340)" opacity="0.4">
                    <circle cx="0" cy="0" r="4" fill="#6B7280"/>
                    <text x="0" y="1" textAnchor="middle" fontSize="5" fill="white">🎉</text>
                  </g>
                  
                  {/* Arrow marker definition */}
                  <defs>
                    <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <polygon points="0 0, 8 3, 0 6" fill="#6B7280"/>
                    </marker>
                  </defs>
                </svg>
              </div>
            </div>
          </div>



          {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center justify-center mb-6 sm:mb-16 animate-slide-up px-1 sm:px-0 relative" style={{ animationDelay: '0.4s', overflow: 'visible', zIndex: 50 }}>
            <div className="flex flex-col items-center justify-center gap-3 rounded-[52px] bg-white px-6 py-6 -mx-[25px] -my-[25px] sm:flex-row sm:gap-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),inset_0_-10px_16px_rgba(255,255,255,0.45),0_16px_28px_-14px_rgba(125,145,185,0.55)]">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
            <Link
              to={user || authLoading ? "/post-enquiry" : "/signin"}
              state={user || authLoading ? undefined : { message: "Please sign in to post an enquiry", redirectTo: "/post-enquiry" }}
              onClick={(e) => {
                // Signed-out visitors go straight to the sign-in options instead
                // of loading the whole post form and its redirect screen first.
                if (!user && !authLoading) {
                  e.preventDefault();
                  sessionStorage.setItem("returnAfterSignIn", "/post-enquiry");
                  navigate("/signin", { state: { message: "Please sign in to post an enquiry", redirectTo: "/post-enquiry" } });
                }
              }}
              onPointerDown={() => warmRoute(!user && !authLoading ? "/signin" : "/post-enquiry")}
              className="w-auto group relative"
              style={{ overflow: 'visible', zIndex: 10 }}
            >
            <button className="w-40 h-40 sm:w-24 sm:h-24 border border-black bg-black text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)]" style={{ overflow: 'visible' }}>
              <span className="text-[10px] leading-[1] relative z-10 text-center">Post a Need</span>
              <Plus className="h-6 w-6 -mb-2 translate-y-2 group-hover:scale-110 transition-transform duration-200 relative z-10" />
            </button>
          </Link>
          <Link to="/enquiries" onPointerDown={() => warmRoute("/enquiries")} className="w-auto group inline-block" style={{ transform: 'scale(1.03)' }}>
            <button style={{ clipPath: SEAL_CLIP_PATH }} className="w-40 h-40 sm:w-24 sm:h-24 border border-black bg-black hover:bg-gray-900 text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)] overflow-hidden">
              <span className="text-[10px] leading-[1] relative z-10 text-center">All Enquiries</span>
            </button>
            </Link>
            <Link to="/sell/new" onPointerDown={() => warmRoute("/sell/new")} className="w-auto group hidden md:block">
              <button className="w-24 h-24 border border-black bg-black hover:bg-gray-900 text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)] overflow-hidden">
                <span className="text-[10px] leading-[1] relative z-10 text-center">Sell</span>
                <Plus className="h-6 w-6 -mb-2 translate-y-2 group-hover:scale-110 transition-transform duration-200 relative z-10" />
              </button>
            </Link>
            <Link to="/sell/marketplace" onPointerDown={() => warmRoute("/sell/marketplace")} className="w-auto group hidden md:block" style={{ transform: 'scale(1.03)' }}>
              <button style={{ clipPath: SEAL_CLIP_PATH }} className="w-24 h-24 border border-black bg-black hover:bg-gray-900 text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)] overflow-hidden">
                <span className="text-[10px] leading-[1] relative z-10 text-center">For Sale</span>
              </button>
            </Link>
            </div>
            {/* Sell Row - Mobile Only */}
            <div className="flex items-center justify-center gap-3 sm:hidden">
              <Link to="/sell/new" onPointerDown={() => warmRoute("/sell/new")} className="w-auto group relative" style={{ overflow: 'visible', zIndex: 10 }}>
              <button className="w-40 h-40 border border-black bg-black text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)]" style={{ overflow: 'visible' }}>
                <span className="text-[10px] leading-[1] relative z-10">Sell</span>
                <Plus className="h-6 w-6 -mb-2 translate-y-2 group-hover:scale-110 transition-transform duration-200 relative z-10" />
              </button>
            </Link>
            {/* For Sale Button - Mobile Only */}
            <Link to="/sell/marketplace" onPointerDown={() => warmRoute("/sell/marketplace")} className="w-auto group relative inline-block" style={{ transform: 'scale(1.03)' }}>
              <button style={{ clipPath: SEAL_CLIP_PATH }} className="w-40 h-40 border border-black bg-black hover:bg-gray-900 text-white font-black p-5 sm:p-3 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5 relative bg-black shadow-[inset_0_-18px_24px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.07),0_20px_30px_-12px_rgba(30,40,70,0.7)] overflow-hidden">
                <span className="text-[10px] leading-[1] relative z-10">For Sale</span>
              </button>
            </Link>
            </div>
            </div>
          </div>
          {/* Tagline above the desktop "Why Enqir" features grid — same style and
              distance as the "Post what you need & share" line (mobile copy sits
              above the shield heading further down, also in this style) */}
          <p className="hidden md:block text-center text-slate-600 font-medium text-[8px] sm:text-[9px] md:text-[10px] mb-3 sm:mb-4 leading-tight">
            Post what you sell, share — AI is here to find the best deals for your match.
          </p>

          {/* Mobile: All cards in one container for equal spacing and centering */}
          <div className="flex flex-col md:contents gap-3 mb-6 sm:mb-16">
          {/* Deal Closure card - Hidden on mobile (desktop shows it in features grid) */}
            <div className="hidden animate-slide-up" style={{ animationDelay: '0.55s' }}>
            <Card className="p-3 sm:p-6 bg-gray-200 border border-black rounded-xl sm:rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(255,255,255,0.1)]">
              <div className="relative">
                <Users className="h-5 w-5 sm:h-8 sm:w-8 text-black mx-auto mb-2 sm:mb-4" />
              </div>
              <h3 className="text-xs sm:text-lg font-black text-black mb-1 sm:mb-2 text-center">Deal Closure</h3>
              <p className="text-[10px] sm:text-sm text-muted-foreground text-center leading-relaxed">
                To Every action paid = only serious users
              </p>
            </Card>
          </div>

          {/* Features */}
            <div className="hidden md:grid grid-cols-3 gap-3 sm:gap-6 animate-slide-up px-1 sm:px-0" style={{ animationDelay: '0.6s' }}>
            {features.map((feature, index) => (
              <Card key={index} className={`p-3 sm:p-6 bg-gray-200 border border-black rounded-xl sm:rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(255,255,255,0.1)] ${feature.title === "Deal Closure" ? "hidden md:block" : ""}`}>
                <div className="relative">
                  <feature.icon className="h-5 w-5 sm:h-6 md:h-5 text-black mx-auto mb-2 sm:mb-3 md:mb-2" />
                </div>
                <h3 className="text-xs sm:text-sm md:text-xs font-black text-black mb-1 sm:mb-1.5 md:mb-1 text-center">{feature.title}</h3>
                <p className="text-[10px] sm:text-xs md:text-[10px] text-muted-foreground text-center leading-relaxed">{feature.description}</p>
              </Card>
            ))}
            </div>
          </div>

          {/* Sell Section */}

          {/* Recent Enquiries Grid - White background full viewport width */}
          <section id="home-search-section" className="py-4 sm:py-16 relative w-full scroll-mt-16" style={{ 
            backgroundColor: '#ffffff',
            background: '#ffffff',
            width: '100vw',
            marginLeft: 'calc(-50vw + 50%)',
            marginRight: 'calc(-50vw + 50%)',
            paddingLeft: 'calc(50vw - 50%)',
            paddingRight: 'calc(50vw - 50%)',
            position: 'relative',
            zIndex: 10,
            overflow: 'hidden', // Prevent any grey from showing
            // Ensure pure white on mobile - no gradients
            boxShadow: windowWidth < 1024 ? 'none' : (expandedCardId ? 'inset 0 0 100px rgba(0,0,0,0.02)' : 'none'),
            transition: 'box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
          }}>
            <div className="text-center mb-4 sm:mb-12">
              {/* Space kept blank as requested */}
            </div>
            {/* 🛡️ PROTECTED: Live Enquiries Count - DO NOT MODIFY
                This displays the dynamic count of live (non-expired, non-deal-closed) enquiries
                Format: "{count} real buyers waiting for the right seller"
                Must match EnquiryWall.tsx count logic exactly
                - NO LIMIT on query (gets all enquiries)
                - onSnapshot for real-time updates
                - Same filtering: status='live' or 'deal_closed', exclude deal_closed, exclude expired */}
            {/* Live Enquiries section title */}
            <div className="text-center mb-5 sm:mb-7">
              <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tight leading-none">
                Enquiries<span className="text-gray-300">.</span>
              </h2>
              <div className="mt-3 flex items-center justify-center gap-1.5">
                <span className="h-px w-8 sm:w-10 bg-black/15"></span>
                <span className="h-[3px] w-[3px] rounded-full bg-black/70"></span>
                <span className="h-px w-8 sm:w-10 bg-black/15"></span>
              </div>
            </div>
            {/* Recent Enquiries - Overlapped Deck Layout */}
            {!enquiriesReady ? (
              <div className="py-8 space-y-3 animate-pulse" style={{ minHeight: '450px' }} role="status" aria-live="polite">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-2xl bg-gray-200 h-24" />
                ))}
              </div>
            ) : filteredEnquiries.length > 0 ? (
              <>
              {/* Mobile home: floating enquiry-title capsules + magnifier glass (card deck hidden on mobile) */}
              {windowWidth < 640 && (
                <MobileEnquiryCapsules
                  enquiries={filteredEnquiries}
                  isOutdated={isEnquiryOutdated}
                />
              )}
              {/* Container for overlapped cards - horizontal right-to-left layout */}
              <div className={`relative ${windowWidth < 640 ? 'hidden' : ''} mb-3 sm:mb-4 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex justify-center items-start bg-white rounded-2xl sm:rounded-3xl`} style={{ 
                backgroundColor: '#ffffff',
                background: '#ffffff',
                // Creative: Add subtle elevation effect when cards are touched
                // Remove all shadows on mobile (< 640px) to prevent dulling center card
                // The default shadow overlays the center card position, making it appear dull
                boxShadow: windowWidth < 640 ? 'none' : (expandedCardId ? '0 12px 48px rgba(0,0,0,0.12)' : '0 4px 16px rgba(0,0,0,0.04)'),
                // Mobile: Container exactly matches card size (180px x 320px)
                width: windowWidth < 640 ? '180px' : 'auto',
                minHeight: showAllEnquiries ? 'auto' : (() => {
                  if (windowWidth >= 1024) return '500px';
                  if (windowWidth >= 640) return '450px';
                  // Mobile: container exactly matches card height
                  if (expandedCardId && windowWidth < 640) {
                    const cardHeight = 320;
                    const nonHoveredScale = 0.97;
                    return `${cardHeight * nonHoveredScale}px`;
                  }
                  return '320px'; // Exact card height
                })(),
                height: showAllEnquiries ? 'auto' : (() => {
                  if (windowWidth >= 1024) return '500px';
                  if (windowWidth >= 640) return '450px';
                  // Mobile: container exactly matches card height
                  if (expandedCardId && windowWidth < 640) {
                    const cardHeight = 320;
                    const nonHoveredScale = 0.97;
                    return `${cardHeight * nonHoveredScale}px`;
                  }
                  return '320px'; // Exact card height
                })(),
                // Creative: Smooth, elastic transitions
                transition: 'height 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), min-height 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), border 0.3s ease-out',
                paddingTop: windowWidth >= 1024 ? '30px' : (windowWidth >= 640 ? '20px' : '0px'), 
                paddingBottom: windowWidth >= 1024 ? '30px' : (windowWidth >= 640 ? '20px' : '0px'),
                paddingLeft: windowWidth < 640 ? '0px' : (windowWidth >= 1024 ? '32px' : '24px'),
                paddingRight: windowWidth < 640 ? '0px' : (windowWidth >= 1024 ? '32px' : '24px'),
                overflow: 'visible', // Allow smooth card animations
                position: 'relative',
                zIndex: 1,
                // Creative: Add subtle border that appears on interaction
                // Remove border on mobile to prevent dulling shadow on center card
                border: expandedCardId && windowWidth < 640 ? '2px solid transparent' : (expandedCardId ? '2px solid rgba(0,0,0,0.05)' : '2px solid transparent'),
                transform: expandedCardId && windowWidth < 1024 ? 'translateY(-2px)' : 'translateY(0)',
                transformOrigin: 'center'
              }}>
                {/* Permanent white background layer for mobile - ensures no grey shows */}
                {windowWidth < 1024 && (
                  <div 
                    className="absolute inset-0 bg-white rounded-2xl sm:rounded-3xl -z-10"
                    style={{ 
                      background: '#ffffff',
                      backgroundColor: '#ffffff',
                      top: windowWidth < 640 ? '0px' : `-${windowWidth >= 640 ? '20px' : '15px'}`,
                      bottom: windowWidth < 640 ? '0px' : `-${windowWidth >= 640 ? '20px' : '15px'}`,
                      left: windowWidth < 640 ? '0px' : (windowWidth >= 640 ? '-24px' : '-16px'),
                      right: windowWidth < 640 ? '0px' : (windowWidth >= 640 ? '-24px' : '-16px')
                    }}
                  />
                )}
                {/* Creative: Animated background glow effect when cards are active - desktop only */}
                {expandedCardId && windowWidth >= 1024 && (
                  <motion.div 
                    className="absolute inset-0 bg-gradient-to-br from-white via-white to-slate-50/30 rounded-2xl sm:rounded-3xl -z-10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                    style={{ 
                      background: '#ffffff',
                      backgroundColor: '#ffffff',
                      top: '-30px',
                      bottom: '-30px',
                      left: '-32px',
                      right: '-32px'
                    }}
                  />
                )}
                <AnimatePresence mode="wait">
                  {(showAllEnquiries ? filteredEnquiries : filteredEnquiries.slice(0, 3)).map((enquiry, index) => {
                    const isHovered = expandedCardId === enquiry.id;
                    const isAnyCardHovered = expandedCardId !== null;
                    const isRightmostCard = index === 0 && !showAllEnquiries; // Rightmost card is index 0 in right-to-left
                    // Z-index: rightmost card (index 0) = 30, middle (index 1) = 20, leftmost (index 2) = 10
                    const baseZIndex = showAllEnquiries ? 10 : (3 - index) * 10;
                    const zIndex = isHovered ? 50 : (isAnyCardHovered && !isHovered ? 40 : baseZIndex);
                    // Horizontal overlap: Each card shows enough to see the enquiry title/heading text
                    // Right-to-left: Cards positioned to center the entire stack
                    // Card widths: mobile 180px (fits 3 cards on screen), tablet 280px, desktop 320px
                    // Overlap adjusted: Show enough of card to see header section + title text area clearly
                    // Title text is at the top of content area, so we need ~80% visible to ensure title is visible on all cards
                    const cardWidth = windowWidth >= 1024 ? 320 : (windowWidth >= 640 ? 280 : 180);
                    // Desktop: 20% overlap (80% visible - title text clearly visible on all cards), Tablet: 25%, Mobile: 50%
                    const shiftAmount = windowWidth >= 1024 ? (cardWidth * 0.20) : (windowWidth >= 640 ? (cardWidth * 0.25) : (cardWidth * 0.5));
                    // Position cards so the middle card (index 1) is centered below "Live Needs" heading
                    // Middle card should be at 50% (page center)
                    // Rightmost card (index 0) at: 50% - shiftAmount
                    // Middle card (index 1) at: 50% - shiftAmount + shiftAmount = 50% ✓
                    // Leftmost card (index 2) at: 50% + shiftAmount
                    // Also need to account for card width to center the card itself, not just its left edge
                    const cardCenterOffset = cardWidth / 2; // Half card width to center the card
                    const baseLeft = showAllEnquiries ? 'auto' : `calc(50% - ${cardCenterOffset}px - ${shiftAmount}px + ${index * shiftAmount}px)`;
                    // Creative animation: When any card is hovered/touched, it pops forward with spring effect
                    // Other cards elegantly move back and slightly up with rotation
                    // Highly optimized for mobile with minimal movements and no rotation
                    const isMobile = windowWidth < 1024;
                    const isSmallMobile = windowWidth < 640;
                    const isTinyMobile = windowWidth < 400;
                    
                    // Hovered card: Creative pop with subtle bounce
                    // Y movement limited to stay within padding bounds (paddingTop: 30px desktop, 20px tablet, 15px mobile)
                    // Account for scale effect which also moves the card up
                    const hoveredScale = isTinyMobile ? 1.04 : (isSmallMobile ? 1.05 : (isMobile ? 1.07 : 1.09));
                    // Calculate safe Y movement: paddingTop - margin - scale effect
                    const paddingTop = windowWidth >= 1024 ? 30 : (windowWidth >= 640 ? 20 : 15);
                    const scaleEffect = (hoveredScale - 1) * (windowWidth >= 1024 ? 450 : (windowWidth >= 640 ? 400 : 320)) * 0.5; // Half card height * scale increase
                    const safeMargin = 8; // Safe margin from padding border
                    const maxYMovement = Math.max(0, paddingTop - safeMargin - scaleEffect);
                    const hoveredY = isTinyMobile ? -4 : (isSmallMobile ? -5 : (isMobile ? -7 : -maxYMovement));
                    // Subtle rotation for depth on hovered card
                    const hoveredRotateZ = isMobile ? 0 : 0.5;
                    const hoveredCardAnimation = {
                      scale: hoveredScale,
                      y: hoveredY,
                      rotateZ: hoveredRotateZ,
                      rotateY: 0,
                    };
                    
                    // Non-hovered cards: Keep at normal size on mobile to prevent dull appearance
                    // Only hovered card scales up, others stay normal size
                    // On desktop, still scale down for depth effect
                    const nonHoveredScale = isMobile ? 1.0 : 0.94; // Keep full size on mobile - no scaling down to prevent dulling
                    const nonHoveredY = isTinyMobile ? -1 : (isSmallMobile ? -1.5 : (isMobile ? -2.5 : -10));
                    const nonHoveredRotationZ = isMobile ? 0 : (index % 2 === 0 ? -2 : 2);
                    const nonHoveredRotationY = isMobile ? 0 : (index % 2 === 0 ? -2.5 : 2.5);
                    const nonHoveredCardAnimation = {
                      scale: nonHoveredScale,
                      y: nonHoveredY,
                      rotateZ: nonHoveredRotationZ,
                      rotateY: nonHoveredRotationY,
                    };
                    
                    // Default state: normal position
                    const defaultAnimation = {
                      scale: 1,
                      y: 0,
                      rotateZ: 0,
                      rotateY: 0,
                    };
                    
                    // Determine animation state
                    let animationState;
                    if (isShuffling) {
                      animationState = { opacity: 0, scale: 0.92, y: 10, rotateY: 0, rotateZ: 0 };
                    } else if (isHovered && isAnyCardHovered) {
                      animationState = { opacity: 1, ...hoveredCardAnimation };
                    } else if (isAnyCardHovered && !isHovered) {
                      // On mobile, keep non-hovered cards at default state (no animation) to prevent dulling
                      // Only apply non-hovered animation on desktop for depth effect
                      animationState = isMobile ? { opacity: 1, ...defaultAnimation } : { opacity: 1, ...nonHoveredCardAnimation };
                    } else {
                      animationState = { opacity: 1, ...defaultAnimation };
                    }
                    
                    // Smooth initial and exit animations with elegant curves
                    const initialX = isTinyMobile ? 2 : (isSmallMobile ? 4 : (isMobile ? 6 : 12));
                    const initialY = isTinyMobile ? 2 : (isSmallMobile ? 3 : (isMobile ? 5 : 8));
                    const initialRotateZ = isMobile ? 0 : (isSmallMobile ? 0 : -3);
                    const initialRotateY = isMobile ? 0 : (isSmallMobile ? 1 : 6);

                    // Mobile (stacked 3-card view): title capsule floats across the full screen width — styling only
                    const mobileCapsuleSlide = (!showAllEnquiries && windowWidth < 640)
                      ? (() => {
                          // capsule's resting x on screen = card left edge + card border + content padding
                          const naturalX = windowWidth / 2 - cardCenterOffset - shiftAmount + (index * shiftAmount) + 11.5;
                          return {
                            '--capsule-slide-from': `calc(${-naturalX}px)`,
                            '--capsule-slide-to': `calc(${windowWidth}px - 100% - ${naturalX}px)`,
                            animationDelay: `${index * 1.6}s`,
                          } as React.CSSProperties;
                        })()
                      : undefined;

                    return (
                    <motion.div
                      key={enquiry.id}
                      initial={{ opacity: 0, x: initialX, scale: 0.88, y: initialY, rotateZ: initialRotateZ, rotateY: initialRotateY }}
                      animate={animationState}
                      exit={{ opacity: 0, x: initialX, scale: 0.88, y: initialY, rotateZ: -initialRotateZ, rotateY: -initialRotateY }}
                      transition={{ 
                        type: isShuffling ? "tween" : "spring", // Always use spring for natural feel
                        duration: isShuffling ? 0.4 : undefined,
                        // Creative: Different spring physics for mobile vs desktop - optimized for smoothness
                        stiffness: isShuffling ? undefined : (isMobile ? 100 : 80), // Reduced for smoother motion
                        damping: isShuffling ? undefined : (isMobile ? 20 : 16), // Increased damping for smoother stop
                        mass: isShuffling ? undefined : (isMobile ? 0.4 : 0.6), // Lighter for faster, smoother response
                        ease: isShuffling ? [0.25, 0.1, 0.25, 1] : undefined, // Smoother easing curve
                        delay: isShuffling ? index * 0.06 : 0 // Faster stagger for smoother loading
                      }}
                      className={`${showAllEnquiries ? 'relative mb-6' : 'absolute'} w-full`}
                      style={{
                        willChange: 'transform, opacity',
                        perspective: '1000px',
                        perspectiveOrigin: 'center center',
                        // Position cards right-to-left: middle card centered below "Live Needs"
                        left: baseLeft,
                        transform: showAllEnquiries ? 'none' : 'none',
                        zIndex: zIndex,
                        // Same dimensions for all cards - optimized for mobile to fit 3 cards
                        ...(showAllEnquiries ? {} : {
                          width: windowWidth >= 1024 ? '320px' : (windowWidth >= 640 ? '280px' : '180px'),
                          height: windowWidth >= 1024 ? '450px' : (windowWidth >= 640 ? '400px' : '320px'),
                        }),
                      }}
                      onMouseEnter={() => {
                        if (!isEnquiryOutdated(enquiry) && windowWidth >= 1024) {
                          setExpandedCardId(enquiry.id);
                        }
                      }}
                      onMouseLeave={() => {
                        if (windowWidth >= 1024) {
                          setExpandedCardId(null);
                        }
                      }}
                      onMouseMove={() => {
                        // Ensure hover effect is active when mouse moves over card on desktop
                        if (!isEnquiryOutdated(enquiry) && windowWidth >= 1024 && expandedCardId !== enquiry.id) {
                          setExpandedCardId(enquiry.id);
                        }
                      }}
                      onTouchStart={(e) => {
                        if (!isEnquiryOutdated(enquiry)) {
                          e.preventDefault();
                          e.stopPropagation();
                          // Toggle expansion - same as desktop hover
                          setExpandedCardId(expandedCardId === enquiry.id ? null : enquiry.id);
                        }
                      }}
                      onTouchEnd={(e) => {
                        // Prevent default link navigation when touching to expand/view details
                        if (isAnyCardHovered) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                    >
                    <Link 
                      key={enquiry.id} 
                      to={isEnquiryOutdated(enquiry) ? '#' : `/enquiry/${enquiry.id}`} 
                      className="block h-full"
                      style={{
                        height: windowWidth >= 1024 ? '450px' : (windowWidth >= 640 ? '400px' : '320px'),
                      }}
                      onClick={(e) => {
                        if (isEnquiryOutdated(enquiry)) {
                          e.preventDefault();
                          e.stopPropagation();
                        } else if (isHovered && isAnyCardHovered) {
                          // Allow navigation when card is hovered/expanded
                          // Don't prevent default
                        } else if (!isHovered && isAnyCardHovered) {
                          // When another card is hovered, prevent navigation to allow viewing details
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                    >
            <motion.div 
              className={`bg-gray-100 rounded-xl sm:rounded-2xl lg:rounded-3xl !border-[1.5px] !border-black flex flex-col h-full overflow-visible group relative ${
                isEnquiryOutdated(enquiry) ? 'opacity-60 grayscale pointer-events-none' : 'cursor-pointer'
              }`}
              animate={{
                rotateX: isHovered ? 2 : 0,
                rotateY: isHovered ? -2 : 0,
                z: isHovered ? 20 : 0,
                scale: isHovered ? 1.02 : 1,
              }}
              transition={{ 
                duration: 0.5, 
                ease: [0.22, 1, 0.36, 1],
                type: "spring",
                stiffness: 300,
                damping: 30
              }}
              style={{ 
                backgroundColor: '#f3f4f6',
                transformStyle: 'preserve-3d',
                perspective: '1000px',
                willChange: 'transform',
                filter: isHovered 
                  ? 'drop-shadow(0 12px 32px rgba(0,0,0,0.2))' 
                  : 'drop-shadow(0 4px 12px rgba(0,0,0,0.1))',
                boxShadow: isHovered 
                  ? '0 8px 0 0 rgba(0,0,0,0.85), 0 12px 32px rgba(0,0,0,0.15)'
                  : '0 5px 0 0 rgba(0,0,0,0.85)',
                transition: 'filter 0.5s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.5s cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
                      {/* Subtle glow effect for mobile-friendly animation */}
                      {!isEnquiryOutdated(enquiry) && (
                        <motion.div 
                          className="absolute inset-0 rounded-xl sm:rounded-2xl lg:rounded-3xl pointer-events-none z-0"
                          animate={{
                            opacity: [0.2, 0.3, 0.2],
                            background: [
                              "radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.06) 0%, transparent 70%)",
                              "radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 70%)",
                              "radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.06) 0%, transparent 70%)",
                            ]
                          }}
                          transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut",
                            repeatType: "reverse"
                          }}
                        />
                      )}
                      <div className={`relative z-10 ${windowWidth >= 640 ? 'flex flex-col h-full' : ''} ${windowWidth < 640 ? 'overflow-visible' : 'overflow-hidden'} rounded-xl sm:rounded-2xl lg:rounded-3xl`}>
                      {/* Card Header - Compact on mobile, spacious on desktop - Fixed height for alignment */}
                      <div className={`bg-gradient-to-r from-gray-900 via-black to-gray-900 ${windowWidth < 640 ? 'px-2 py-1.5 min-h-[36px] rounded-t-xl' : 'px-3 py-2 sm:px-3.5 sm:py-2.5 lg:px-4 lg:py-3'} ${windowWidth >= 640 ? 'flex-shrink-0' : ''} relative`}>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className={`text-[8px] sm:text-[9px] lg:text-xs font-medium text-white`}>Need</span>
                        </div>
                        <div className="flex justify-between items-center relative z-10">
                          <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-2">
                            {/* 🛡️ PROTECTED: Trust Badge Display Logic - DO NOT MODIFY
                                This condition checks multiple verification sources:
                                1. User profile verification (userProfiles collection)
                                2. Enquiry-level verification flags (userProfileVerified, isProfileVerified, userVerified)
                                3. ID image uploads (idFrontImage, idBackImage)
                                All these checks are REQUIRED for proper trust badge display */}
                            {((userProfiles[enquiry.userId]?.isProfileVerified || 
                               userProfiles[enquiry.userId]?.isVerified || 
                               userProfiles[enquiry.userId]?.trustBadge || 
                               userProfiles[enquiry.userId]?.isIdentityVerified) || 
                              enquiry.userProfileVerified || // 🛡️ REQUIRED: Set in PostEnquiry.tsx
                              enquiry.isProfileVerified || 
                              enquiry.userVerified ||
                              enquiry.idFrontImage || 
                              enquiry.idBackImage) && (
                              <>
                                <div className={`flex items-center justify-center w-2.5 h-2.5 sm:w-3 sm:h-3 lg:w-4 lg:h-4 rounded-full ${
                                  isEnquiryOutdated(enquiry) ? 'bg-gray-400' : 'bg-blue-500'
                                }`}>
                                  <Check className="h-1 w-1 sm:h-1.5 sm:w-1.5 lg:h-2 lg:w-2 text-white" />
                                </div>
                                <span className={`text-[8px] sm:text-[9px] lg:text-xs font-medium hidden sm:inline ${
                                  isEnquiryOutdated(enquiry) ? 'text-gray-300' : 'text-blue-300'
                                }`}>Verified</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-2">
                            {!isEnquiryOutdated(enquiry) && (
                              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3 rounded-full bg-green-500 flex-shrink-0"></span>
                            )}
                            {enquiry.isUrgent && !isEnquiryOutdated(enquiry) && (
                              <Badge variant="destructive" className="text-[8px] sm:text-[9px] lg:text-xs px-1 sm:px-1.5 lg:px-2.5 py-0.5 lg:py-1">Urgent</Badge>
                            )}
                            {isEnquiryOutdated(enquiry) && (
                              <Badge variant="outline" className="text-[8px] sm:text-[9px] lg:text-xs px-1 sm:px-1.5 lg:px-2.5 py-0.5 lg:py-1 text-gray-300 border-gray-400">Expired</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Category Mural - Hidden */}
                      
                      {/* Card Content - Professional Layout with Better Spacing */}
                      <div className="px-2.5 pt-2.5 pb-6 sm:px-3 sm:pt-3 sm:pb-0 flex-1 flex flex-col overflow-hidden min-h-0">
                      {/* Title - black capsule; on mobile it floats across the whole screen width, on larger screens slides inside the card (styling only) */}
                      <div className={`w-full pb-1.5 mb-2 sm:pb-2 sm:mb-2.5 ${windowWidth < 640 ? '' : 'overflow-hidden'}`} style={{ containerType: 'inline-size' }}>
                        <h3 className={`enquiry-title-capsule inline-flex items-center max-w-full truncate bg-black text-white font-serif font-semibold text-[10px] sm:text-xs px-2.5 sm:px-3 py-1 rounded-full leading-none shadow-sm ${
                          isEnquiryOutdated(enquiry) ? 'opacity-60' : ''
                        } ${mobileCapsuleSlide ? 'enquiry-title-capsule-screen' : ''}`}
                          style={mobileCapsuleSlide}>
                          {enquiry.title && enquiry.title.length > 15 ? `${enquiry.title.substring(0, 15)}...` : enquiry.title}
                        </h3>
                      </div>
                      
                      {/* Budget - Equal Spacing */}
                      {enquiry.budget && (
                        <div className="w-full mb-2 sm:mb-2.5">
                          <div className="flex items-center justify-between bg-gray-200 rounded-lg border border-black w-full px-1.5 py-1 sm:px-2 sm:py-1 h-9 min-h-[36px] shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-700">
                            <span className="text-[7px] sm:text-[8px] font-normal text-gray-500 flex-shrink-0">{usesSalaryWording((enquiry as any).category, (enquiry as any).categories, (enquiry as any).details?.subcategory) ? 'Salary -' : 'Budget -'}</span>
                            <div className="flex items-center gap-0.5">
                              <span className="text-xs sm:text-sm font-semibold text-gray-900 flex-shrink-0">₹</span>
                              <span className="text-[10px] sm:text-xs font-semibold text-gray-900 truncate min-w-0">{formatIndianCurrency(enquiry.budget)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Location - Equal Spacing */}
                      {enquiry.location && (
                        <div className="w-full mb-2 sm:mb-2.5">
                          <div className="flex items-center justify-between bg-gray-200 text-gray-700 border border-black rounded-lg w-full px-1.5 py-1 sm:px-2 sm:py-1 shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-700">
                            <span className="text-[7px] sm:text-[8px] font-normal text-gray-500 flex-shrink-0">at</span>
                            <div className="flex items-center gap-1 sm:gap-1.5">
                              <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-900 flex-shrink-0 stroke-[2.5]" />
                              <span className="text-[10px] sm:text-xs font-semibold text-gray-900 min-w-0">{enquiry.location && enquiry.location.length > 15 ? `${enquiry.location.substring(0, 15)}…` : enquiry.location}</span>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Before - Equal Spacing */}
                      <div className="w-full mb-2 sm:mb-2.5">
                        <div className="flex items-center justify-between bg-gray-200 text-gray-600 border border-black rounded-lg w-full px-1.5 py-1 sm:px-2 sm:py-1 shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-700">
                          <span className="text-[7px] sm:text-[8px] font-normal text-gray-500 flex-shrink-0">before</span>
                          <div className="flex items-center gap-1 sm:gap-1.5">
                            <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-black flex-shrink-0 stroke-[2]" />
                            <span className="text-[10px] sm:text-xs font-semibold text-gray-900 truncate min-w-0">
                              {enquiry.deadline ? (enquiry.deadline.toDate ? formatDate(enquiry.deadline.toDate().toISOString()) : formatDate(new Date(enquiry.deadline).toISOString())) : 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Left - Equal Spacing */}
                      {enquiry.deadline && (enquiry.deadline.toDate || typeof enquiry.deadline === 'string' || enquiry.deadline instanceof Date) && !isEnquiryOutdated(enquiry) && (
                        <div className="w-full mb-2 sm:mb-2.5">
                          <div className="bg-gray-200 border border-black rounded-lg w-full flex items-center justify-between px-1.5 py-1 sm:px-2 sm:py-1 shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-700">
                            <span className="text-[7px] sm:text-[8px] font-normal text-gray-500 flex-shrink-0">left</span>
                            <CountdownTimer
                              deadline={enquiry.deadline.toDate ? enquiry.deadline.toDate() : new Date(enquiry.deadline)}
                              className="text-[9px] sm:text-[10px]"
                              iconClassName="h-2.5 w-2.5 sm:h-3 sm:w-3 text-black"
                            />
                          </div>
                        </div>
                      )}
                        
                        {/* Sell Button - Mobile only (inside meta container) */}
                        <div className="block sm:hidden w-full mb-2 sm:mb-2.5">
                          {user ? (
                            (() => {
                              const isOwnEnquiry = enquiry.userId === user.uid;
                              if (isOwnEnquiry) {
                                return (
                                  <button className="w-full h-9 !border-[1.5px] !border-black bg-gray-100 text-gray-500 text-[10px] font-black !rounded-2xl cursor-not-allowed min-h-[36px] relative overflow-hidden" disabled>
                                    <span className="relative z-10">Your Enquiry</span>
                                  </button>
                                );
                              } else if (isEnquiryOutdated(enquiry)) {
                                return (
                                  <button className="w-full h-9 !border-[1.5px] !border-black bg-gray-100 text-gray-500 text-[10px] font-black !rounded-2xl cursor-not-allowed min-h-[36px] relative overflow-hidden" disabled>
                                    <span className="relative z-10">Expired</span>
                                  </button>
                                );
                              } else {
                                return (
                                  <button 
                                    className="w-full h-9 !border-[1.5px] !border-black !bg-blue-600 hover:!bg-blue-700 text-white text-[10px] font-black !rounded-2xl relative overflow-hidden min-h-[36px] shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] transition-all !duration-150 touch-manipulation select-none"
                                    onClick={() => navigate(`/respond/${enquiry.id}`)}
                                  >
                                    <span className="relative z-10">Sell</span>
                                  </button>
                                );
                              }
                            })()
                          ) : (
                            <button 
                              className="w-full h-9 !border-[1.5px] !border-black !bg-blue-600 hover:!bg-blue-700 text-white text-[10px] font-black !rounded-2xl relative overflow-hidden min-h-[36px] shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] transition-all !duration-150 touch-manipulation select-none"
                              onClick={() => {
                                // Land on this tile's enquiry page after signing in.
                                sessionStorage.setItem('returnAfterSignIn', `/enquiry/${enquiry.id}`);
                                navigate('/signin');
                              }}
                            >
                              <span className="relative z-10">Sign In</span>
                            </button>
                          )}
                      </div>
                      
                        {/* Save and Share - Mobile only (inside meta container, after sell button) */}
                        <div className="block sm:hidden w-full mb-2">
                          <div className="flex items-center gap-1.5 justify-between">
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (!isEnquiryOutdated(enquiry)) {
                                  handleSave(enquiry.id, e);
                                }
                              }}
                              disabled={!user || isEnquiryOutdated(enquiry)}
                              className={`inline-flex items-center gap-1 flex-1 justify-center px-2 py-1 rounded-lg transition-all duration-200 font-semibold text-[9px] min-h-[28px] border border-black ${
                                savedEnquiries.includes(enquiry.id) 
                                  ? `text-blue-700 bg-blue-50 hover:bg-blue-100` 
                                  : `text-gray-700 bg-gray-100 hover:bg-gray-200 hover:text-gray-900`
                              } ${isEnquiryOutdated(enquiry) ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-[0.98]'} group`}
                            >
                              <Bookmark className={`h-3 w-3 transition-transform duration-200 group-hover:scale-110 ${savedEnquiries.includes(enquiry.id) ? 'fill-current' : ''}`} />
                              <span className="font-semibold">{savedEnquiries.includes(enquiry.id) ? 'Saved' : 'Save'}</span>
                            </button>
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (!isEnquiryOutdated(enquiry)) {
                                  openShareMenu(enquiry, e);
                                }
                              }}
                              disabled={isEnquiryOutdated(enquiry)}
                              className={`inline-flex items-center gap-1 flex-1 justify-center px-2 py-1 rounded-lg text-gray-700 bg-gray-100 hover:bg-gray-200 hover:text-gray-900 transition-all duration-200 font-semibold text-[9px] min-h-[28px] border border-black ${isEnquiryOutdated(enquiry) ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-[0.98]'} group`}
                            >
                              <Share2 className="h-3 w-3 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-12" />
                              <span className="font-semibold">Share</span>
                            </button>
                          </div>
                        </div>
                        
                        {/* Category - Desktop only */}
                        <Badge variant="secondary" className="invisible sm:block bg-gray-100 text-black border border-black font-semibold rounded-lg shadow-sm w-full text-center text-[9px] sm:text-[10px] px-1.5 py-0.5 sm:px-2 sm:py-1">
                          {enquiry.category}
                        </Badge>
                      </div>
                      
                      {/* Primary Action Button - Desktop only */}
                      <div className="hidden sm:block mt-auto w-full pt-1.5 pb-0 sm:pt-2">
                        {user ? (
                          (() => {
                            const isOwnEnquiry = enquiry.userId === user.uid;
                            if (isOwnEnquiry) {
                              return (
                                <button className={`w-full ${windowWidth < 640 ? 'h-9' : 'h-9 sm:h-9 lg:h-10'} !border-[1.5px] !border-black bg-gray-100 text-gray-500 ${windowWidth < 640 ? 'text-[10px]' : 'text-[10px] sm:text-xs lg:text-sm'} font-black !rounded-2xl cursor-not-allowed min-h-[36px] relative overflow-hidden`} disabled>
                                  <span className="relative z-10">Your Enquiry</span>
                                </button>
                              );
                            } else if (isEnquiryOutdated(enquiry)) {
                              return (
                                <button className={`w-full ${windowWidth < 640 ? 'h-9' : 'h-9 sm:h-9 lg:h-10'} !border-[1.5px] !border-black bg-gray-100 text-gray-500 ${windowWidth < 640 ? 'text-[10px]' : 'text-[10px] sm:text-xs lg:text-sm'} font-black !rounded-2xl cursor-not-allowed min-h-[36px] relative overflow-hidden`} disabled>
                                  <span className="relative z-10">Expired</span>
                                </button>
                              );
                            } else {
                              return (
                                <button 
                                  className={`w-full ${windowWidth < 640 ? 'h-9' : 'h-9 sm:h-9 lg:h-10'} !border-[1.5px] !border-black !bg-blue-600 hover:!bg-blue-700 text-white ${windowWidth < 640 ? 'text-[10px]' : 'text-[10px] sm:text-xs lg:text-sm'} font-black !rounded-2xl relative overflow-hidden shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] transition-all !duration-150 touch-manipulation select-none`}
                                  onClick={() => navigate(`/respond/${enquiry.id}`)}
                                >
                                  <span className="relative z-10">Sell</span>
                                </button>
                              );
                            }
                          })()
                        ) : (
                          <button 
                            className={`w-full ${windowWidth < 640 ? 'h-9' : 'h-9 sm:h-9 lg:h-10'} !border-[1.5px] !border-black !bg-blue-600 hover:!bg-blue-700 text-white ${windowWidth < 640 ? 'text-[10px]' : 'text-[10px] sm:text-xs lg:text-sm'} font-black !rounded-2xl relative overflow-hidden shadow-[0_5px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[4px] transition-all !duration-150 touch-manipulation select-none`}
                            onClick={() => {
                              // Land on this tile's enquiry page after signing in.
                              sessionStorage.setItem('returnAfterSignIn', `/enquiry/${enquiry.id}`);
                              navigate('/signin');
                            }}
                          >
                            <span className="relative z-10">Sign In</span>
                          </button>
                        )}
                      </div>
                      
                      {/* Footer - Save and Share - Desktop only */}
                      <div className="hidden sm:block mt-4 pt-2 pb-4">
                        <div className="flex items-center gap-2 justify-between">
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (!isEnquiryOutdated(enquiry)) {
                                handleSave(enquiry.id, e);
                              }
                            }}
                            disabled={!user || isEnquiryOutdated(enquiry)}
                            className={`inline-flex items-center gap-1 flex-1 justify-center px-2 py-1.5 rounded-lg transition-all duration-200 font-semibold text-[10px] min-h-[32px] border border-black ${
                              savedEnquiries.includes(enquiry.id) 
                                ? `text-blue-700 bg-blue-50 hover:bg-blue-100` 
                                : `text-gray-700 bg-gray-100 hover:bg-gray-200 hover:text-gray-900`
                            } ${isEnquiryOutdated(enquiry) ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <Bookmark className={`h-3 w-3 transition-transform duration-200 ${savedEnquiries.includes(enquiry.id) ? 'fill-current' : ''}`} />
                            <span className="font-semibold">{savedEnquiries.includes(enquiry.id) ? 'Saved' : 'Save'}</span>
                          </button>
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (!isEnquiryOutdated(enquiry)) {
                                openShareMenu(enquiry, e);
                              }
                            }}
                            disabled={isEnquiryOutdated(enquiry)}
                            className={`inline-flex items-center gap-1 flex-1 justify-center px-2 py-1.5 rounded-lg text-gray-700 bg-gray-100 hover:bg-gray-200 hover:text-gray-900 transition-all duration-200 font-semibold text-[10px] min-h-[32px] border border-black ${isEnquiryOutdated(enquiry) ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <Share2 className="h-3 w-3 transition-transform duration-200 hover:scale-110" />
                            <span className="font-semibold">Share</span>
                          </button>
                        </div>
                      </div>
                      </div>
                    </motion.div>
                  </Link>
                  </motion.div>
                    );
                  })}
                </AnimatePresence>
                {/* Backdrop overlay when card is expanded (mobile) */}
                {expandedCardId && windowWidth < 1024 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black z-40"
                    onClick={() => setExpandedCardId(null)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      setExpandedCardId(null);
                    }}
                  />
                )}
              </div>

              </>
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <FileText className="h-8 w-8 text-gray-400" />
                </div>
                {searchTerm ? (
                  <>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No results found</h3>
                    <p className="text-muted-foreground mb-6">No enquiries match your search for "{searchTerm}". Try different keywords!</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <Button 
                        onClick={() => setSearchTerm("")}
                        variant="outline"
                      >
                        Clear Search
                      </Button>
                      <Link to="/post-enquiry">
                        <Button className="bg-pal-blue hover:bg-pal-blue-dark text-white">
                          Post Your Enquiry
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                <h3 className="text-lg font-semibold text-foreground mb-2">No live enquiries yet</h3>
                <p className="text-muted-foreground mb-6">
                  Post your needs and start connecting with sellers!
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to="/post-enquiry">
                    <Button variant="default" className="bg-pal-blue hover:bg-pal-blue-dark text-white">
                      Post First Enquiry
                    </Button>
                  </Link>
                </div>
                  </>
                )}
              </div>
            )}

            {/* Show All Enquiries Button */}
            <div className="flex justify-end mt-3">
              <Link to="/enquiries" className="group inline-block" aria-label="Show All Enquiries">
                <Button 
                  variant="outline" 
                  className="invisible h-7 min-h-0 px-2.5 text-[10px] !rounded-full !border-[1.5px] !border-black !bg-white hover:!bg-gray-50 !text-black font-bold relative overflow-hidden transition-all !duration-150 active:!translate-y-[3px] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] !shadow-[0_4px_0_0_rgba(0,0,0,0.85)] touch-manipulation select-none flex items-center justify-center"
                >
                  Show More
                </Button>
              </Link>
            </div>
          </section>

          {/* Compact Dashboard Section for Signed-in Users */}
          {user && (
            <div className="mb-6 sm:mb-12 animate-slide-up px-4 sm:px-0" style={{ animationDelay: '1s' }}>
              <div className="max-w-4xl mx-auto text-center">
                {/* Stay Encrypted Text */}
                <p className="text-slate-600 font-medium text-[8px] sm:text-[9px] md:text-[10px] mt-3 sm:mt-4 leading-tight">
                  Post what you need & share — what you seek is already in your hand.
                </p>
              </div>
            </div>
          )}

                {/* For Sale cards with enquiry-card style deck + shuffle - All screen sizes */}
                {!forSaleReady ? (
                  <div className="mt-4 w-full flex flex-col items-center" role="status" aria-live="polite">
                    <div className="text-center mb-3">
                      <h3 className="text-2xl sm:text-3xl font-black text-black tracking-tight leading-none">
                        For Sale<span className="text-gray-300">.</span>
                      </h3>
                      <div className="mt-3 flex items-center justify-center gap-1.5">
                        <span className="h-px w-8 sm:w-10 bg-black/15"></span>
                        <span className="h-[3px] w-[3px] rounded-full bg-black/70"></span>
                        <span className="h-px w-8 sm:w-10 bg-black/15"></span>
                      </div>
                    </div>
                    <div className="w-full space-y-3 animate-pulse mt-4" style={{ minHeight: '410px' }}>
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="rounded-2xl bg-gray-200 h-20" />
                      ))}
                    </div>
                  </div>
                ) : shuffledSellListings.length > 0 && (
                  <div className="mt-4 w-full flex flex-col items-center">
                    <div className="text-center mb-3">
                      <h3 className="text-2xl sm:text-3xl font-black text-black tracking-tight leading-none">
                        For Sale<span className="text-gray-300">.</span>
                      </h3>
                      <div className="mt-3 flex items-center justify-center gap-1.5">
                        <span className="h-px w-8 sm:w-10 bg-black/15"></span>
                        <span className="h-[3px] w-[3px] rounded-full bg-black/70"></span>
                        <span className="h-px w-8 sm:w-10 bg-black/15"></span>
                      </div>
                    </div>
                    {/* Mobile (<640px): spinning globe + pop-up product cards.
                        ≥640px keeps the original 3-card deck unchanged. */}
                    {windowWidth < 640 ? (
                      <MobileForSaleGlobe listings={shuffledSellListings} />
                    ) : (
                    <div
                      className="relative bg-white rounded-2xl"
                      style={{
                        width: windowWidth >= 1024 ? '320px' : (windowWidth >= 640 ? '280px' : '180px'),
                        height: windowWidth >= 1024 ? '450px' : (windowWidth >= 640 ? '400px' : '320px'),
                        minHeight: windowWidth >= 1024 ? '450px' : (windowWidth >= 640 ? '400px' : '320px'),
                        overflow: 'visible',
                      }}
                    >
                      <AnimatePresence mode="wait">
                        {shuffledSellListings.slice(0, 3).map((listing, index) => {
                          const isMobile = windowWidth < 640;
                          const isTablet = windowWidth >= 640 && windowWidth < 1024;
                          const cardWidth = isMobile ? 180 : (isTablet ? 280 : 320);
                          const shiftAmount = cardWidth * 0.5;
                          const cardCenterOffset = cardWidth / 2;
                          const baseLeft = `calc(50% - ${cardCenterOffset}px - ${shiftAmount}px + ${index * shiftAmount}px)`;
                          const isHovered = expandedSellCardId === listing.id;
                          const isAnyCardHovered = expandedSellCardId !== null;
                          const zIndex = isHovered ? 50 : (3 - index) * 10;
                          const imageUrl = listing.images?.[0];
                          const priceText =
                            listing.priceType === "discussion"
                              ? "Open to discussion"
                              : listing.priceType === "range"
                              ? `₹${Number(listing.priceMin ?? 0).toLocaleString('en-IN')} - ₹${Number(listing.priceMax ?? 0).toLocaleString('en-IN')}`
                              : listing.price
                                ? `₹${Number(listing.price).toLocaleString('en-IN')}`
                                : "₹—";
                          const cardHeight = isMobile ? 320 : (isTablet ? 400 : 450);
                          const imgHeight = isMobile ? 108 : (isTablet ? 160 : 180);

                          return (
                            <motion.div
                              key={listing.id}
                              initial={{ opacity: 0, x: isMobile ? 8 : (isTablet ? 12 : 25), scale: 0.88, y: isMobile ? 6 : (isTablet ? 10 : 18), rotateZ: isMobile ? 0 : -6, rotateY: isMobile ? 0 : 12 }}
                              animate={
                                isShufflingSell
                                  ? { opacity: 0, scale: 0.92, y: 10, rotateZ: 0, rotateY: 0 }
                                  : isHovered && isAnyCardHovered
                                    ? { opacity: 1, scale: 1.05, y: -5, rotateZ: 0, rotateY: 0 }
                                    : { opacity: 1, scale: 1, y: 0, rotateZ: 0, rotateY: 0 }
                              }
                              exit={{ opacity: 0, x: isMobile ? 8 : (isTablet ? 12 : 25), scale: 0.88, y: isMobile ? 6 : (isTablet ? 10 : 18), rotateZ: isMobile ? 0 : 6, rotateY: isMobile ? 0 : -12 }}
                              transition={{
                                type: isShufflingSell ? "tween" : "spring",
                                duration: isShufflingSell ? 0.4 : undefined,
                                stiffness: isShufflingSell ? undefined : (isMobile ? 100 : 80),
                                damping: isShufflingSell ? undefined : (isMobile ? 20 : 16),
                                mass: isShufflingSell ? undefined : (isMobile ? 0.4 : 0.6),
                                delay: isShufflingSell ? index * 0.06 : 0,
                              }}
                              className="absolute w-full"
                              style={{
                                left: baseLeft,
                                width: `${cardWidth}px`,
                                height: `${cardHeight}px`,
                                zIndex,
                                perspective: '1000px',
                              }}
                              onMouseEnter={() => {
                                if (windowWidth >= 1024) setExpandedSellCardId(listing.id);
                              }}
                              onMouseLeave={() => {
                                if (windowWidth >= 1024) setExpandedSellCardId(null);
                              }}
                              onTouchStart={() => {
                                setExpandedSellCardId(expandedSellCardId === listing.id ? null : listing.id);
                              }}
                            >
                              <Link to={`/sell/listing/${listing.id}`} className="block h-full">
                                <motion.div
                                  className="bg-gray-100 rounded-xl sm:rounded-2xl lg:rounded-3xl !border-[1.5px] !border-black flex flex-col h-full overflow-hidden group"
                                  animate={{
                                    rotateX: isHovered ? 2 : 0,
                                    rotateY: isHovered ? -2 : 0,
                                    z: isHovered ? 20 : 0,
                                    scale: isHovered ? 1.02 : 1,
                                  }}
                                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], type: 'spring', stiffness: 300, damping: 30 }}
                                  style={{
                                    transformStyle: 'preserve-3d',
                                    perspective: '1000px',
                                    filter: isHovered ? 'drop-shadow(0 12px 32px rgba(0,0,0,0.2))' : 'drop-shadow(0 4px 12px rgba(0,0,0,0.1))',
                                    boxShadow: isHovered
                                      ? '0 8px 0 0 rgba(0,0,0,0.85), 0 12px 32px rgba(0,0,0,0.15)'
                                      : '0 5px 0 0 rgba(0,0,0,0.85)',
                                    transition: 'filter 0.5s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.5s cubic-bezier(0.22, 1, 0.36, 1)'
                                  }}
                                >
                                  {/* Subtle glow effect */}
                                  <motion.div
                                    className="absolute inset-0 rounded-xl sm:rounded-2xl lg:rounded-3xl pointer-events-none z-0"
                                    animate={{
                                      opacity: [0.2, 0.3, 0.2],
                                      background: [
                                        "radial-gradient(circle at 50% 50%, rgba(34, 197, 94, 0.06) 0%, transparent 70%)",
                                        "radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.1) 0%, transparent 70%)",
                                        "radial-gradient(circle at 50% 50%, rgba(34, 197, 94, 0.06) 0%, transparent 70%)",
                                      ]
                                    }}
                                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", repeatType: "reverse" }}
                                  />
                                  <div className="relative z-10 flex flex-col h-full overflow-hidden rounded-xl sm:rounded-2xl lg:rounded-3xl">
                                    {/* Card Header */}
                                    <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 px-2 py-1.5 sm:px-3 sm:py-2 lg:px-3.5 lg:py-2.5 min-h-[36px] sm:min-h-[40px] lg:min-h-[44px] flex items-center justify-between flex-shrink-0 relative">
                                      <span className="text-[8px] sm:text-[9px] lg:text-xs text-white font-medium">For Sale</span>
                                      <span className="text-[8px] sm:text-[9px] lg:text-xs text-white/90 font-semibold truncate max-w-[72px] sm:max-w-[100px] lg:max-w-[140px]">
                                        {listing.category || "Other"}
                                      </span>
                                    </div>
                                    {/* Card Content */}
                                    <div className="flex-1 flex flex-col px-2.5 pt-2.5 pb-2 sm:px-3 sm:pt-3 sm:pb-0 lg:px-3.5 lg:pt-3.5 lg:pb-0 overflow-hidden min-h-0">
                                      <div className={`w-full rounded-lg border border-black bg-white overflow-hidden mb-2 sm:mb-2.5`} style={{ height: `${imgHeight}px` }}>
                                        {imageUrl ? (
                                          <img src={imageUrl} alt={listing.title || "Listing"} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-500">No image</div>
                                        )}
                                      </div>
                                      <h3 className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2 text-gray-900 mb-2 sm:mb-2.5 flex items-center gap-1">
                                        {listing.title}
                                        {userProfiles[listing.sellerId]?.isProfileVerified && (
                                          <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-blue-500 flex-shrink-0"><CheckCircle className="h-2 w-2 text-white" /></span>
                                        )}
                                      </h3>
                                      <div className="w-full mb-2 sm:mb-2.5">
                                        <div className="flex items-center justify-between bg-gray-200 rounded-lg border border-black px-1.5 py-1 sm:px-2 sm:py-1 h-9 min-h-[36px]">
                                          <span className="text-[7px] sm:text-[8px] text-gray-500">Price -</span>
                                          <span className="text-[10px] sm:text-xs font-semibold text-gray-900 truncate">{priceText}</span>
                                        </div>
                                      </div>
                                      <div className="w-full mb-2 sm:mb-2.5">
                                        <div className="flex items-center justify-between bg-gray-200 rounded-lg border border-black px-1.5 py-1 sm:px-2 sm:py-1 min-h-[32px]">
                                          <span className="text-[7px] sm:text-[8px] text-gray-500">at</span>
                                          <span className="text-[10px] sm:text-xs font-semibold text-gray-900">{listing.location && listing.location.length > 15 ? `${listing.location.substring(0, 15)}…` : (listing.location || "N/A")}</span>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          navigate(`/sell/listing/${listing.id}`);
                                        }}
                                        className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white text-[10px] sm:text-xs font-black rounded-t-lg rounded-b-xl !border-[1.5px] !border-black min-h-[36px] !shadow-[0_4px_0_0_rgba(0,0,0,0.85)] active:!shadow-[0_1px_0_0_rgba(0,0,0,0.85)] active:!translate-y-[3px] transition-all !duration-150 relative overflow-hidden touch-manipulation select-none"
                                      >
                                        <span className="relative z-10">View Product</span>
                                      </button>
                                    </div>
                                  </div>
                                </motion.div>
                              </Link>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                    )}
                    <div
                      className="mt-3 flex justify-end"
                      style={{
                        width: windowWidth >= 1024 ? '320px' : (windowWidth >= 640 ? '280px' : '180px'),
                        marginLeft: 'auto',
                        marginRight: 'auto',
                        transform: 'translateX(55%)',
                      }}
                    >
                      <Link to="/sell/marketplace" className="group inline-block" aria-label="Show All Products">
                        <button className="invisible h-7 min-h-0 px-2.5 text-[10px] !rounded-full !border-[1px] !border-gray-300 !bg-white hover:!bg-gray-50 !text-black font-bold relative overflow-hidden transition-all !duration-150 active:!translate-y-[3px] touch-manipulation select-none flex items-center justify-center">
                          Show More
                        </button>
                      </Link>
                    </div>
                  </div>
                )}

          {/* Shield block - Mobile only: under "Why Enqir.", above categories circles.
              Heading keeps the homescreen's "Title." + rule treatment; below it a shield
              the globe's size and border weight, holding the three feature infos one at
              a time (each drops in from the top, 3s per item, loops).
              Desktop grid further up stays untouched. */}
          {/* mb-[103px] + the How It Works section's 40px top padding ≈ 133px,
              the same gap the globe has above "Why Enqir." */}
          <div className="md:hidden animate-slide-up px-4 mt-8 mb-[93px]" style={{ animationDelay: '1.1s' }}>
            {/* Section heading — same treatment as "For Sale." / "Enquiries." */}
            <div className="text-center mb-8">
              {/* Distance below matches the "Post what you need & share" → "For Sale."
                  gap exactly: those are ADJACENT sibling margins (mb-6 vs mt-4) which
                  collapse to max = 24px mobile / 48px sm — so mb-6 sm:mb-12, not 40/64.
                  mb-8 on the heading block leaves a wider breath between rule and shield */}
              <p className="text-slate-600 font-medium text-[8px] sm:text-[9px] md:text-[10px] mb-6 sm:mb-12 leading-tight">
                Post what you sell, share — AI is here to find the best deals for your match.
              </p>
            </div>
            {/* Shield tile — same footprint and 28px black border as the globe
                above it, so the two read as a pair. One info drops in from the
                top at a time while the whole tile slowly turns left to right. */}
            <div className="shield-flip relative mx-auto w-[min(340px,86vw)] aspect-[200/230]">
              <svg
                viewBox="0 0 200 230"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.22)]"
                aria-hidden="true"
              >
                <defs>
                  {/* brand blue gradient — matches the app's pal-blue buttons */}
                  <linearGradient id="shieldFill" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
                <path
                  d="M100 7 L193 41 V118 C193 175 151 207 100 223 C49 207 7 175 7 118 V41 Z"
                  fill="url(#shieldFill)"
                  stroke="#0a0a0a"
                  strokeWidth="28"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {/* Copy block sits in the shield's straight-sided middle band.
                  Type follows the app's system: Inter font-black tracking-tight
                  for titles (same as every section heading), the signature
                  line-dot-line rule in white between title and body, and Inter
                  font-medium for the description — both wrapped with
                  text-balance so the long titles break evenly. */}
              <div className="absolute inset-x-0 top-[35%] px-9 text-center" aria-live="polite">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={featureIdx}
                    initial={{ opacity: 0, y: -30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h3 className="text-[19px] sm:text-[21px] font-black leading-[1.15] tracking-tight text-white text-balance drop-shadow-[0_1px_3px_rgba(0,0,0,0.28)]">
                      {features[featureIdx].title}
                    </h3>
                    {/* White variant of the heading rule used above the section */}
                    <div className="mt-2.5 mb-2.5 flex items-center justify-center gap-1.5">
                      <span className="h-px w-6 bg-white/45"></span>
                      <span className="h-[3px] w-[3px] rounded-full bg-white"></span>
                      <span className="h-px w-6 bg-white/45"></span>
                    </div>
                    <p className="text-[11.5px] font-medium leading-[1.65] text-white/90 text-balance">
                      {features[featureIdx].description}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

        </div>

      </section>

      {/* How It Works Section - Animated 2D Flow */}
      <section className="py-10 sm:py-16 relative bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Animated SVG Flow — border weight now matches the shield above (28px) */}
          <div 
            className="bg-white p-2 sm:p-8 rounded-[36px] border-[28px] border-black shadow-md sm:shadow-lg relative"
            style={{
              transformStyle: 'preserve-3d',
              perspective: '1000px',
              transform: 'perspective(1000px) rotateX(2deg) rotateY(-1deg) translateZ(20px)',
              boxShadow: `
                0 8px 20px rgba(0,0,0,0.1),
                0 4px 10px rgba(0,0,0,0.08),
                0 2px 5px rgba(0,0,0,0.05),
                0 0 0 1px rgba(0,0,0,0.1),
                inset 0 1px 2px rgba(255,255,255,0.5),
                inset 0 -1px 2px rgba(0,0,0,0.03)
              `,
              transition: 'all 0.4s cubic-bezier(0.25, 0.1, 0.25, 1)',
              willChange: 'transform, box-shadow'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'perspective(1000px) rotateX(4deg) rotateY(-2deg) translateZ(30px)';
              e.currentTarget.style.boxShadow = `
                0 10px 25px rgba(0,0,0,0.12),
                0 5px 12px rgba(0,0,0,0.1),
                0 2px 6px rgba(0,0,0,0.08),
                0 0 0 1px rgba(0,0,0,0.15),
                inset 0 2px 3px rgba(255,255,255,0.6),
                inset 0 -2px 3px rgba(0,0,0,0.05)
              `;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'perspective(1000px) rotateX(2deg) rotateY(-1deg) translateZ(20px)';
              e.currentTarget.style.boxShadow = `
                0 8px 20px rgba(0,0,0,0.1),
                0 4px 10px rgba(0,0,0,0.08),
                0 2px 5px rgba(0,0,0,0.05),
                0 0 0 1px rgba(0,0,0,0.1),
                inset 0 1px 2px rgba(255,255,255,0.5),
                inset 0 -1px 2px rgba(0,0,0,0.03)
              `;
            }}
          >
            <div className="text-center mb-8 sm:mb-4 lg:mb-6">
              <p className="mb-1.5 text-[8px] sm:text-xs lg:text-sm font-black tracking-tight text-gray-500">This isn't rocket science.</p>
              <p className="text-[8px] sm:text-sm lg:text-base text-black font-bold">Advanced AI powers all curations and suggestions for both buyers and sellers.</p>
            </div>
            <svg viewBox="0 0 1200 600" className="w-full h-[250px] sm:h-[400px]">
              {/* Step 1: Larger Animated Human Character */}
              <g transform="translate(120, 150)">
                {/* Extra Large Head with Continuous Bounce */}
                <circle cx="0" cy="-40" r="48" fill="none" stroke="#1F2937" strokeWidth="4">
                  <animateTransform attributeName="transform" type="translate" values="0,0; 0,-8; 0,0" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="-16" cy="-56" r="6" fill="#1F2937">
                  <animate attributeName="r" values="6;8;6" dur="1.5s" repeatCount="indefinite"/>
                </circle>
                <circle cx="16" cy="-56" r="6" fill="#1F2937">
                  <animate attributeName="r" values="6;8;6" dur="1.5s" repeatCount="indefinite"/>
                </circle>
                <path d="M-16,-36 Q0,-28 16,-36" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round">
                  <animate attributeName="d" values="M-16,-36 Q0,-28 16,-36; M-16,-36 Q0,-22 16,-36" dur="2s" repeatCount="indefinite"/>
                </path>
                
                {/* Larger Body */}
                <ellipse cx="0" cy="20" rx="36" ry="55" fill="none" stroke="#1F2937" strokeWidth="4">
                  <animateTransform attributeName="transform" type="scale" values="1,1; 1.08,1; 1,1" dur="3s" repeatCount="indefinite"/>
                </ellipse>
                
                {/* Dynamic Arms - Bigger Swing */}
                <g transform="translate(-35, 15)">
                  <path d="M0,0 L-28,-25" stroke="#1F2937" strokeWidth="4" strokeLinecap="round">
                    <animateTransform attributeName="transform" type="rotate" values="0 0 0; -25 0 0; 0 0 0" dur="2.5s" repeatCount="indefinite"/>
                  </path>
                  <circle cx="-28" cy="-25" r="8" fill="#1F2937"/>
                </g>
                <g transform="translate(35, 15)">
                  <path d="M0,0 L28,-25" stroke="#1F2937" strokeWidth="4" strokeLinecap="round">
                    <animateTransform attributeName="transform" type="rotate" values="0 0 0; 25 0 0; 0 0 0" dur="2.5s" repeatCount="indefinite"/>
                  </path>
                  <circle cx="28" cy="-25" r="8" fill="#1F2937"/>
                </g>
                
                {/* Large Pulsing Energy Circles */}
                <circle cx="0" cy="-40" r="65" fill="none" stroke="#1F2937" strokeWidth="2" opacity="0.3">
                  <animate attributeName="r" values="65;75;65" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="0" cy="-40" r="55" fill="none" stroke="#1F2937" strokeWidth="1.5" opacity="0.2">
                  <animate attributeName="r" values="55;65;55" dur="2.3s" repeatCount="indefinite"/>
                </circle>
                <circle cx="0" cy="-40" r="45" fill="none" stroke="#1F2937" strokeWidth="1" opacity="0.15">
                  <animate attributeName="r" values="45;55;45" dur="2.6s" repeatCount="indefinite"/>
                </circle>
              </g>
              
              {/* Arrow 1 - Larger */}
              <g transform="translate(280, 220)">
                <line x1="0" y1="0" x2="140" y2="0" stroke="#1F2937" strokeWidth="5" opacity="0.7">
                  <animate attributeName="stroke-dasharray" values="0,400;140,0;0,0" dur="3s" repeatCount="indefinite" begin="0s"/>
                </line>
                <polygon points="155,0 140,-12 125,0 140,12" fill="#1F2937"/>
              </g>
              
              {/* Step 2: Larger AI Box */}
              <g transform="translate(450, 150)">
                <rect x="-60" y="-60" width="120" height="120" rx="16" fill="none" stroke="#1F2937" strokeWidth="4">
                  <animateTransform attributeName="transform" type="scale" values="1;1.08;1" dur="2s" repeatCount="indefinite"/>
                </rect>
                <rect x="-45" y="-45" width="90" height="90" fill="#F9FAFB"/>
                
                {/* Larger Brain Nodes with More Motion */}
                <circle cx="0" cy="-20" r="10" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite"/>
                  <animate attributeName="r" values="10;12;10" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="-20" cy="-10" r="8" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.15s"/>
                  <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" begin="0.15s"/>
                </circle>
                <circle cx="20" cy="-10" r="8" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.3s"/>
                  <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" begin="0.3s"/>
                </circle>
                <circle cx="-18" cy="10" r="8" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.45s"/>
                  <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" begin="0.45s"/>
                </circle>
                <circle cx="18" cy="10" r="8" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.6s"/>
                  <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" begin="0.6s"/>
                </circle>
                <circle cx="-15" cy="28" r="7" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.75s"/>
                  <animate attributeName="r" values="7;9;7" dur="2s" repeatCount="indefinite" begin="0.75s"/>
                </circle>
                <circle cx="15" cy="28" r="7" fill="#1F2937">
                  <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" begin="0.9s"/>
                  <animate attributeName="r" values="7;9;7" dur="2s" repeatCount="indefinite" begin="0.9s"/>
                </circle>
                <circle cx="0" cy="35" r="9" fill="#1F2937" opacity="0.6">
                  <animate attributeName="r" values="9;12;9" dur="2s" repeatCount="indefinite"/>
                </circle>
                
                {/* Animated Connecting Lines */}
                <line x1="-20" y1="-10" x2="0" y2="-20" stroke="#1F2937" strokeWidth="3" opacity="0.4">
                  <animate attributeName="opacity" values="0.2;0.8;0.2" dur="1.5s" repeatCount="indefinite"/>
                </line>
                <line x1="20" y1="-10" x2="0" y2="-20" stroke="#1F2937" strokeWidth="3" opacity="0.4">
                  <animate attributeName="opacity" values="0.2;0.8;0.2" dur="1.5s" repeatCount="indefinite" begin="0.3s"/>
                </line>
                <line x1="-18" y1="10" x2="-20" y2="-10" stroke="#1F2937" strokeWidth="3" opacity="0.3">
                  <animate attributeName="opacity" values="0.1;0.6;0.1" dur="1.5s" repeatCount="indefinite" begin="0.6s"/>
                </line>
                <line x1="18" y1="10" x2="20" y2="-10" stroke="#1F2937" strokeWidth="3" opacity="0.3">
                  <animate attributeName="opacity" values="0.1;0.6;0.1" dur="1.5s" repeatCount="indefinite" begin="0.9s"/>
                </line>
              </g>
              
              {/* Arrow 2 - Larger */}
              <g transform="translate(580, 220)">
                <line x1="0" y1="0" x2="160" y2="0" stroke="#1F2937" strokeWidth="5" opacity="0.7">
                  <animate attributeName="stroke-dasharray" values="0,400;160,0;0,0" dur="3s" repeatCount="indefinite" begin="0.5s"/>
                </line>
                <polygon points="175,0 160,-12 145,0 160,12" fill="#1F2937"/>
              </g>
              
              {/* Step 3: Larger Multiple Sellers */}
              <g transform="translate(780, 80)">
                <g transform="translate(-70, 0)">
                  <circle cx="0" cy="0" r="45" fill="none" stroke="#1F2937" strokeWidth="4">
                    <animateTransform attributeName="transform" type="translate" values="0,0; 0,-18; 0,0" dur="2s" repeatCount="indefinite" begin="0s"/>
                  </circle>
                  <circle cx="-16" cy="-16" r="5" fill="#1F2937"/>
                  <circle cx="16" cy="-16" r="5" fill="#1F2937"/>
                  <path d="M-18,15 Q0,22 18,15" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round">
                    <animate attributeName="d" values="M-18,15 Q0,22 18,15; M-18,15 Q0,25 18,15" dur="2s" repeatCount="indefinite"/>
                  </path>
                  <path d="M-35,25 L35,25 M-42,38 L42,38" stroke="#1F2937" strokeWidth="4" strokeLinecap="round"/>
                </g>
                <g transform="translate(0, 0)">
                  <circle cx="0" cy="0" r="45" fill="none" stroke="#1F2937" strokeWidth="4">
                    <animateTransform attributeName="transform" type="translate" values="0,0; 0,-18; 0,0" dur="2s" repeatCount="indefinite" begin="0.4s"/>
                  </circle>
                  <circle cx="-16" cy="-16" r="5" fill="#1F2937"/>
                  <circle cx="16" cy="-16" r="5" fill="#1F2937"/>
                  <path d="M-18,15 Q0,22 18,15" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round">
                    <animate attributeName="d" values="M-18,15 Q0,22 18,15; M-18,15 Q0,25 18,15" dur="2s" repeatCount="indefinite"/>
                  </path>
                  <path d="M-35,25 L35,25 M-42,38 L42,38" stroke="#1F2937" strokeWidth="4" strokeLinecap="round"/>
                </g>
                <g transform="translate(70, 0)">
                  <circle cx="0" cy="0" r="45" fill="none" stroke="#1F2937" strokeWidth="4">
                    <animateTransform attributeName="transform" type="translate" values="0,0; 0,-18; 0,0" dur="2s" repeatCount="indefinite" begin="0.8s"/>
                  </circle>
                  <circle cx="-16" cy="-16" r="5" fill="#1F2937"/>
                  <circle cx="16" cy="-16" r="5" fill="#1F2937"/>
                  <path d="M-18,15 Q0,22 18,15" stroke="#1F2937" strokeWidth="4" fill="none" strokeLinecap="round">
                    <animate attributeName="d" values="M-18,15 Q0,22 18,15; M-18,15 Q0,25 18,15" dur="2s" repeatCount="indefinite"/>
                  </path>
                  <path d="M-35,25 L35,25 M-42,38 L42,38" stroke="#1F2937" strokeWidth="4" strokeLinecap="round"/>
                </g>
              </g>
              
              {/* Down Arrow - Larger */}
              <g transform="translate(620, 130)">
                <line x1="0" y1="0" x2="0" y2="90" stroke="#1F2937" strokeWidth="4" opacity="0.7">
                  <animate attributeName="stroke-dasharray" values="0,250;90,0;0,0" dur="3s" repeatCount="indefinite" begin="1s"/>
                </line>
                <polygon points="0,95 -8,88 0,105 8,88" fill="#1F2937"/>
              </g>
              
              {/* Step 4: Larger Success */}
              <g transform="translate(580, 260)">
                <circle cx="0" cy="0" r="65" fill="#1F2937" opacity="0.9">
                  <animate attributeName="r" values="65;72;65" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="0" cy="0" r="52" fill="none" stroke="white" strokeWidth="3"/>
                <path d="M-24,-8 L-8,15 L24,-15" stroke="white" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <animateTransform attributeName="transform" type="scale" values="1;1.15;1" dur="1.5s" repeatCount="indefinite"/>
                </path>
              </g>
              
              {/* Horizontal Step Labels at Bottom - Compact for Mobile */}
              <g transform="translate(140, 380)">
                <text x="0" y="0" textAnchor="start" fontSize="18" fill="#1F2937" fontWeight="900" className="sm:text-2xl lg:text-lg font-bold">1. Post Whatever You Need At The Moment.</text>
                <text x="0" y="25" textAnchor="start" fontSize="15" fill="#6B7280" className="sm:text-xl lg:text-base font-bold">→ Share your enquiry.</text>
              </g>
              
              <g transform="translate(600, 480)">
                <text x="0" y="0" textAnchor="middle" fontSize="18" fill="#1F2937" fontWeight="900" className="sm:text-2xl lg:text-lg font-bold" style={{ wordSpacing: '0.05em', letterSpacing: '0.01em' }}>2. Connect Only With The Right Providers.</text>
                <text x="0" y="25" textAnchor="middle" fontSize="15" fill="#6B7280" className="sm:text-xl lg:text-base font-bold">→ Discover verified, curated sellers easily</text>
              </g>
              
              <g transform="translate(1150, 580)">
                <text x="0" y="0" textAnchor="end" fontSize="18" fill="#1F2937" fontWeight="900" className="sm:text-2xl lg:text-lg font-bold">3. Close The Deal, Stay Anonymous, Stay Secure.</text>
                <text x="0" y="25" textAnchor="end" fontSize="15" fill="#6B7280" className="sm:text-xl lg:text-base font-bold">→ Close deals — anonymous and safe.</text>
              </g>
            </svg>
          </div>
          {/* Help Guide Button - Below the card, outside 3D transform */}
          <div className="text-center mt-4 sm:mt-6">
            <Link to="/help-guide" className="inline-flex items-center justify-center group">
              <button
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-[2px] border-black bg-white text-black font-black flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shadow-[0_4px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] hover:shadow-[0_3px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)] active:shadow-[0_2px_0_0_rgba(0,0,0,0.3),inset_0_1px_2px_rgba(0,0,0,0.2)] relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full pointer-events-none" />
                <Plus className="h-4 w-4 sm:h-5 sm:w-5 group-hover:rotate-90 transition-transform duration-200 relative z-10" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Portal-based Search Suggestions - Renders outside normal DOM hierarchy */}
      {showSearchSuggestions && getSearchSuggestions().length > 0 && createPortal(
        <div 
          className="fixed bg-white border-4 border-black rounded-2xl shadow-2xl max-h-60 overflow-y-auto z-[99999]"
          style={{
            top: searchPosition.top,
            left: searchPosition.left,
            width: searchPosition.width,
            zIndex: 99999
          }}
        >
          {getSearchSuggestions().map((suggestion, index) => (
            <button
              key={index}
              onClick={() => {
                setSearchTerm(suggestion);
                setShowSearchSuggestions(false);
                handleSearch();
              }}
              className="w-full px-4 py-3 text-left hover:bg-gray-100 transition-colors duration-150 first:rounded-t-2xl last:rounded-b-2xl flex items-center gap-3 border-b border-black last:border-b-0"
            >
              <Search className="h-4 w-4 text-black" />
              <span className="text-sm text-black font-medium">{suggestion}</span>
            </button>
          ))}
        </div>,
        document.body
      )}

      {/* ===== Global Search Popup (footer Search icon) — compact centered dropdown over faded app ===== */}
      {globalSearchOpen && createPortal(
        <div
          className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-[2px]"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <div
            className="absolute left-1/2 -translate-x-1/2 top-[12%] w-[92%] max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search input + Search button */}
            <div className="flex items-center gap-0">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black pointer-events-none" />
                <input
                  ref={globalSearchInputRef}
                  type="text"
                  placeholder="Search enquiries & for sale..."
                  value={globalSearchTerm}
                  onChange={(e) => setGlobalSearchTerm(e.target.value)}
                  className="w-full h-12 !pl-10 !pr-3 text-sm rounded-l-2xl rounded-r-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-0 bg-white placeholder-gray-400 placeholder:text-xs transition-all !duration-150"
                />
              </div>
              <button
                onClick={() => {
                  const first = globalSuggestions[0];
                  if (first) {
                    setGlobalSearchOpen(false);
                    navigate(first.type === 'enquiry' ? `/enquiry/${first.data.id}` : `/sell/listing/${first.data.id}`);
                  }
                }}
                disabled={!globalSuggestions.length}
                className="h-12 px-4 !bg-blue-600 hover:!bg-blue-700 disabled:opacity-50 text-white text-sm font-black rounded-r-2xl rounded-l-none transition-all !duration-150 flex-shrink-0"
              >
                Search
              </button>
            </div>

            {/* Live dropdown suggestions */}
            {globalSearchTerm.trim() && (
              <div className="mt-2 bg-white border-2 border-black rounded-2xl shadow-[0_6px_0_0_rgba(0,0,0,0.25)] overflow-hidden max-h-[55vh] overflow-y-auto">
                {globalSuggestions.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-gray-400">No matches in enquiries or for sale</p>
                ) : (
                  globalSuggestions.map((hit) => {
                    const d = hit.data;
                    const isEnquiry = hit.type === 'enquiry';
                    const priceText = isEnquiry
                      ? (d.budgetOpenToDiscussion ? 'Open to discussion' : d.budgetMax && d.budgetMin ? `₹${Number(d.budgetMin).toLocaleString('en-IN')} - ₹${Number(d.budgetMax).toLocaleString('en-IN')}` : d.budget ? `₹${Number(d.budget).toLocaleString('en-IN')}` : usesSalaryWording(d.category, (d as any).categories, (d as any).details?.subcategory) ? 'Salary —' : 'Budget —')
                      : (d.priceType === 'discussion' ? 'Open to discussion' : d.priceType === 'range' ? `₹${Number(d.priceMin ?? 0).toLocaleString('en-IN')} - ₹${Number(d.priceMax ?? 0).toLocaleString('en-IN')}` : d.price ? `₹${Number(d.price).toLocaleString('en-IN')}` : '₹—');
                    return (
                      <button
                        key={`${hit.type}-${d.id}`}
                        onClick={() => {
                          setGlobalSearchOpen(false);
                          navigate(isEnquiry ? `/enquiry/${d.id}` : `/sell/listing/${d.id}`);
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-gray-100 transition-colors flex items-center gap-2.5 border-b border-gray-100 last:border-b-0"
                      >
                        <span className={`inline-block px-1.5 py-0.5 text-[8px] font-black rounded border border-black flex-shrink-0 ${isEnquiry ? 'bg-red-600 text-white' : 'bg-black text-white'}`}>
                          {isEnquiry ? 'NEED' : 'FOR SALE'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-black truncate">{d.title || 'Untitled'}</p>
                          <div className="flex items-center gap-1 text-[10px] text-gray-500">
                            <MapPin className="h-2.5 w-2.5 flex-shrink-0" />
                            <span className="truncate">{d.location || 'Anywhere'}</span>
                          </div>
                        </div>
                        <span className="text-xs font-black text-black whitespace-nowrap flex-shrink-0">{priceText}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Enquiry share menu — WhatsApp, WhatsApp Status, Instagram DM & Story */}
      {shareMenuEnquiry && (
        <ShareMenu
          open={true}
          onClose={() => setShareMenuEnquiry(null)}
          anchorRef={{ current: shareTriggerRefs.current.get(shareMenuEnquiry.id) || null }}
          title={shareMenuEnquiry.title}
          text={buildEnquiryShareText(shareMenuEnquiry, `${window.location.origin}/respond/${shareMenuEnquiry.id}`)}
          url={`${window.location.origin}/respond/${shareMenuEnquiry.id}`}
          imageUrl={(shareMenuEnquiry.referenceImages || shareMenuEnquiry.imageUrls || [])[0]}
          wanted={buildWantedCard(shareMenuEnquiry)}
          regional={buildRegionalEnquiryPoster(shareMenuEnquiry)}
          onShared={() => {
            // Keep the existing share-count behavior from the old direct-share flow
            const enquiryRef = doc(db, 'enquiries', shareMenuEnquiry.id);
            updateDoc(enquiryRef, { shares: (shareMenuEnquiry.shares || 0) + 1 }).catch(
              (error) => console.error('Error updating share count:', error)
            );
          }}
        />
      )}
    </Layout>
  );
};

export default Landing;
