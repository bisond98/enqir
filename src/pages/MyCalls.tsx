import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  documentId,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { motion } from "framer-motion";
import { ArrowLeft, LayoutDashboard, Phone, Reply, ShoppingCart } from "lucide-react";
import { db } from "@/firebase";
import { useAuth } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";

/**
 * Calls page — a read-only, live list of the phone numbers the app already
 * stores and already reveals elsewhere. Nothing is written, no visibility rule
 * changes, and the signed-in user's own number is never listed.
 *
 * Groups follow the rest of the app's Buy / Sell / Listings split:
 *  - Buy:      responders (sellers) on my enquiries       → sellerSubmissions
 *  - Sell:     buyers on enquiries I responded to         → enquiries
 *  - Listings: buyers who responded to my listings        → users/{buyerId}
 *
 * Every group listens with onSnapshot, so a newly approved response or a
 * number saved later shows up without a reload. Each row carries the exact
 * title stored on the linked enquiry / listing.
 */

type CallRow = {
  key: string;
  number: string;
  name: string;
  title: string;
  sort: number;
};

type Group = "buy" | "sell" | "listings";

type Ready = Record<Group, boolean>;

const chunk = <T,>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

const cleanNumber = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  const text = String(value).trim();
  return text.length > 0 ? text : "";
};

const dialHref = (number: string) => `tel:${number.replace(/[^\d+]/g, "")}`;

const dateValue = (value: any): number => {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.seconds === "number") return value.seconds * 1000;
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? 0 : parsed;
};

const uniqueRows = (rows: CallRow[]): CallRow[] => {
  const seen = new Set<string>();
  return rows
    .filter((row) => {
      const key = `${row.number}|${row.title}|${row.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.sort - a.sort);
};

const TABS: {
  key: Group;
  label: string;
  icon: typeof Phone;
  empty: string;
}[] = [
  {
    key: "buy",
    label: "Buy",
    icon: ShoppingCart,
    empty: "No seller numbers on your enquiries yet.",
  },
  { key: "sell", label: "Sell", icon: Reply, empty: "No buyer numbers on your responses yet." },
  {
    key: "listings",
    label: "Listings",
    icon: LayoutDashboard,
    empty: "No buyer numbers on your listings yet.",
  },
];

export default function MyCalls() {
  const { user } = useAuth();
  const uid = user?.uid;
  const navigate = useNavigate();
  const location = useLocation();
  const [group, setGroup] = useState<Group>("buy");
  const [buy, setBuy] = useState<CallRow[]>([]);
  const [sell, setSell] = useState<CallRow[]>([]);
  const [listings, setListings] = useState<CallRow[]>([]);
  const [ready, setReady] = useState<Ready>({ buy: false, sell: false, listings: false });
  const [error, setError] = useState<string | null>(null);

  const markReady = (key: Group) =>
    setReady((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  // ---- Buy: responders (sellers) on my enquiries, approved only ----
  useEffect(() => {
    setBuy([]);
    setError(null);
    if (!uid) {
      markReady("buy");
      return;
    }

    let active = true;
    let nestedUnsubs: Array<() => void> = [];
    const responders = new Map<string, any>();
    let titles = new Map<string, string>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      responders.forEach((response, id) => {
        if (response?.status !== "approved") return;
        const number = cleanNumber(response?.mobileNumber);
        if (!number) return;
        const enquiryId = String(response?.enquiryId || "");
        rows.push({
          key: `buy-${id}`,
          number,
          name: cleanNumber(response?.sellerName) || "Seller",
          title: titles.get(enquiryId) || "Enquiry",
          sort: dateValue(response?.createdAt),
        });
      });
      setBuy(uniqueRows(rows));
    };

    const unsubEnquiries = onSnapshot(
      query(collection(db, "enquiries"), where("userId", "==", uid)),
      (snap) => {
        titles = new Map<string, string>(
          snap.docs.map((d) => [d.id, cleanNumber((d.data() as any)?.title)]),
        );
        responders.clear();
        nestedUnsubs.forEach((fn) => fn());
        nestedUnsubs = [];

        chunk([...titles.keys()], 10).forEach((chunkIds) => {
          nestedUnsubs.push(
            onSnapshot(
              query(collection(db, "sellerSubmissions"), where("enquiryId", "in", chunkIds)),
              (responseSnap) => {
                chunkIds.forEach((enquiryId) => {
                  responders.forEach((value, key) => {
                    if (String(value?.enquiryId) === enquiryId) responders.delete(key);
                  });
                });
                responseSnap.docs.forEach((d) => responders.set(d.id, d.data()));
                rebuild();
              },
              () => active && setError("Couldn't load your numbers right now."),
            ),
          );
        });

        rebuild();
        markReady("buy");
      },
      () => {
        if (!active) return;
        setError("Couldn't load your numbers right now.");
        markReady("buy");
      },
    );

    return () => {
      active = false;
      unsubEnquiries();
      nestedUnsubs.forEach((fn) => fn());
    };
  }, [uid]);

  // ---- Sell: the buyer's number on enquiries I responded to (approved) ----
  useEffect(() => {
    setSell([]);
    if (!uid) {
      markReady("sell");
      return;
    }

    let active = true;
    let nestedUnsubs: Array<() => void> = [];
    let approvedIds = new Set<string>();
    const enquiries = new Map<string, any>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      enquiries.forEach((enquiry, id) => {
        if (!approvedIds.has(id)) return;
        const number = cleanNumber(enquiry?.mobileNumber);
        if (!number) return;
        rows.push({
          key: `sell-${id}`,
          number,
          name: cleanNumber(enquiry?.userName) || "Buyer",
          title: cleanNumber(enquiry?.title) || "Enquiry",
          sort: dateValue(enquiry?.createdAt),
        });
      });
      setSell(uniqueRows(rows));
    };

    const unsubResponses = onSnapshot(
      query(collection(db, "sellerSubmissions"), where("sellerId", "==", uid)),
      (snap) => {
        approvedIds = new Set(
          snap.docs
            .map((d) => d.data() as any)
            .filter((response) => response?.status === "approved")
            .map((response) => cleanNumber(response?.enquiryId))
            .filter(Boolean),
        );

        enquiries.clear();
        nestedUnsubs.forEach((fn) => fn());
        nestedUnsubs = [];

        chunk([...approvedIds], 10).forEach((chunkIds) => {
          nestedUnsubs.push(
            onSnapshot(
              query(collection(db, "enquiries"), where(documentId(), "in", chunkIds)),
              (enquirySnap) => {
                chunkIds.forEach((id) => enquiries.delete(id));
                enquirySnap.docs.forEach((d) => enquiries.set(d.id, d.data()));
                rebuild();
              },
              () => active && setError("Couldn't load your numbers right now."),
            ),
          );
        });

        rebuild();
        markReady("sell");
      },
      () => {
        if (!active) return;
        setError("Couldn't load your numbers right now.");
        markReady("sell");
      },
    );

    return () => {
      active = false;
      unsubResponses();
      nestedUnsubs.forEach((fn) => fn());
    };
  }, [uid]);

  // ---- Listings: buyers who responded to my listings ----
  useEffect(() => {
    setListings([]);
    if (!uid) {
      markReady("listings");
      return;
    }

    let active = true;
    let responseUnsubs: Array<() => void> = [];
    const buyerUnsubs = new Map<string, () => void>();
    const buyerNumbers = new Map<string, string>();
    const responses = new Map<string, any>();
    let listingTitles = new Map<string, string>();
    let listingIds = new Set<string>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      responses.forEach((response, id) => {
        const listingId = String(response?.listingId || "");
        if (!listingIds.has(listingId)) return;
        const number = buyerNumbers.get(cleanNumber(response?.buyerId)) || "";
        if (!number) return;
        rows.push({
          key: `listing-${id}`,
          number,
          name: cleanNumber(response?.buyerName) || "Buyer",
          title: listingTitles.get(listingId) || "Listing",
          sort: dateValue(response?.createdAt),
        });
      });
      setListings(uniqueRows(rows));
    };

    const watchBuyer = (buyerId: string) => {
      if (!buyerId || buyerUnsubs.has(buyerId)) return;
      buyerUnsubs.set(
        buyerId,
        onSnapshot(
          doc(db, "users", buyerId),
          (snap) => {
            const number = snap.exists() ? cleanNumber((snap.data() as any)?.phoneNumber) : "";
            if (number) buyerNumbers.set(buyerId, number);
            else buyerNumbers.delete(buyerId);
            rebuild();
          },
          () => {
            buyerNumbers.delete(buyerId);
            rebuild();
          },
        ),
      );
    };

    const unsubListings = onSnapshot(
      query(collection(db, "sell_listings"), where("sellerId", "==", uid)),
      (snap) => {
        listingTitles = new Map<string, string>(
          snap.docs.map((d) => {
            const data = d.data() as any;
            return [d.id, cleanNumber(data?.title) || cleanNumber(data?.name)];
          }),
        );
        listingIds = new Set(listingTitles.keys());

        responses.clear();
        responseUnsubs.forEach((fn) => fn());
        responseUnsubs = [];

        chunk([...listingIds], 10).forEach((chunkIds) => {
          responseUnsubs.push(
            onSnapshot(
              query(
                collection(db, "sell_listing_responses"),
                where("listingId", "in", chunkIds),
              ),
              (responseSnap) => {
                chunkIds.forEach((listingId) => {
                  responses.forEach((value, key) => {
                    if (String(value?.listingId) === listingId) responses.delete(key);
                  });
                });
                responseSnap.docs.forEach((d) => {
                  const data = d.data() as any;
                  responses.set(d.id, data);
                  watchBuyer(cleanNumber(data?.buyerId));
                });
                rebuild();
              },
              () => active && setError("Couldn't load your numbers right now."),
            ),
          );
        });

        rebuild();
        markReady("listings");
      },
      () => {
        if (!active) return;
        setError("Couldn't load your numbers right now.");
        markReady("listings");
      },
    );

    return () => {
      active = false;
      unsubListings();
      responseUnsubs.forEach((fn) => fn());
      buyerUnsubs.forEach((fn) => fn());
      buyerUnsubs.clear();
    };
  }, [uid]);

  const rowsByGroup: Record<Group, CallRow[]> = useMemo(
    () => ({ buy, sell, listings }),
    [buy, sell, listings],
  );

  const loading = !ready.buy || !ready.sell || !ready.listings;
  const rows = rowsByGroup[group];
  const activeTab = TABS.find((tab) => tab.key === group) || TABS[0];

  const goBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Return to wherever the user came from; fall back to the dashboard when
    // the page was opened directly (no history).
    if (location.key !== "default") navigate(-1);
    else navigate("/dashboard");
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
        {/* Header — same shell as My Chats */}
        <div className="bg-black text-white py-6 sm:py-12 lg:py-16 relative overflow-visible">
          <div className="max-w-4xl mx-auto px-1 sm:px-4 lg:px-8 relative z-10">
            <div className="mb-4 sm:mb-6">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={goBack}
                  aria-label="Back"
                  className="p-2 sm:p-2 hover:bg-white/10 rounded-xl transition-colors relative z-50"
                >
                  <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                </Button>
                <div className="w-10 h-10"></div>
              </div>
            </div>

            <div className="flex justify-center items-center mb-4 sm:mb-6">
              <h1 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-black text-white tracking-tighter text-center drop-shadow-2xl inline-flex items-center gap-2 dashboard-header-no-emoji">
                <Phone className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 xl:w-6 xl:h-6 flex-shrink-0 rounded-full text-blue-400" />
                <span className="bg-gradient-to-r from-white via-white to-blue-300 bg-clip-text text-transparent">
                  Your Calls.
                </span>
              </h1>
            </div>

            <div className="bg-black rounded-lg p-4 sm:p-6 lg:p-8">
              <div className="text-center">
                <div className="flex justify-center items-center gap-3 sm:gap-4 mb-3 sm:mb-4 lg:mb-5">
                  <p className="text-[8px] sm:text-[9px] lg:text-[10px] text-white text-center font-medium max-w-2xl mx-auto leading-relaxed">
                    Every number shared with you on your enquiries, responses and listings.
                  </p>
                </div>

                {/* Toggle — Dashboard style pill */}
                <div className="flex justify-center mt-4 sm:mt-5">
                  <div className="inline-flex items-center bg-white rounded-full p-1 sm:p-1.5 gap-1 sm:gap-1 border border-black shadow-[0_4px_0_0_rgba(0,0,0,0.15)]">
                    {TABS.map(({ key, label, icon: Icon }) => {
                      const count = rowsByGroup[key].length;
                      const active = group === key;
                      return (
                        <motion.button
                          key={key}
                          type="button"
                          onClick={() => setGroup(key)}
                          className={`relative flex items-center gap-2 px-5 sm:px-5 lg:px-6 py-2.5 rounded-full text-xs sm:text-[10px] lg:text-xs font-bold transition-all duration-200 whitespace-nowrap ${
                            active
                              ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-[0_3px_0_0_rgba(37,99,235,0.4)]"
                              : "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                          }`}
                          whileTap={{ scale: 0.95 }}
                          animate={active ? { scale: 1.05 } : { scale: 1 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                          {count > 0 && (
                            <motion.span
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8px] font-black rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 border border-white shadow-sm z-10"
                              initial={{ scale: 0 }}
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            >
                              {count > 9 ? "9+" : count}
                            </motion.span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content — inside container, same width as My Chats */}
        <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="animate-pulse rounded-lg sm:rounded-xl border-[0.5px] border-black bg-gradient-to-br from-white via-white to-gray-50 p-3 sm:p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-300"></div>
                    <div className="flex-1">
                      <div className="mb-2 h-4 w-2/3 rounded bg-gray-300"></div>
                      <div className="h-3 w-1/2 rounded bg-gray-200"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error && rows.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.08] bg-white p-6 text-center text-[12.5px] text-gray-600">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="border border-black rounded-2xl overflow-hidden shadow-[0_6px_0_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5)]">
              <div className="bg-black p-4 sm:p-6">
                <div className="flex items-center justify-center gap-2">
                  <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  <h3 className="text-sm sm:text-base font-bold text-white">Your Calls</h3>
                </div>
              </div>
              <div className="bg-white p-6 sm:p-10 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-black/10">
                  <Phone className="h-7 w-7 sm:h-9 sm:w-9 text-gray-400" />
                </div>
                <p className="text-base sm:text-lg font-black text-black mb-1">No numbers yet</p>
                <p className="text-[11px] sm:text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                  {activeTab.empty}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
              {rows.map((row) => (
                <a
                  key={row.key}
                  href={dialHref(row.number)}
                  className="group block rounded-lg sm:rounded-xl border-[0.5px] border-black bg-gradient-to-br from-white via-white to-gray-50 p-3 sm:p-4 shadow-[0_2px_0_0_rgba(0,0,0,0.12)] transition-all hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16)] active:translate-y-0.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 sm:h-11 sm:w-11 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                      <Phone className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-black tracking-tight text-black">
                        {row.number}
                      </p>
                      <p className="truncate text-[11.5px] font-semibold text-gray-700">{row.name}</p>
                      <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-gray-100 px-2 py-[3px] text-[10.5px] font-semibold text-gray-600">
                        {row.title}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_2px_0_0_rgba(37,99,235,0.35)] group-active:translate-y-0.5">
                      Call
                    </span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
