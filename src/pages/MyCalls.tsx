import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  documentId,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { fetchPrivateContact } from "@/services/privateData";
import { motion } from "framer-motion";
import { ArrowLeft, LayoutDashboard, Phone, Reply, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { db } from "@/firebase";
import { useAuth } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import CallNumberPopup from "@/components/CallNumberPopup";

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
  // Deadline / status of the linked enquiry or listing, so the row can go
  // "Expired" the moment that card does — no extra reads, no new rules.
  expiresAt: number;
  status: string;
  // Which stored record this number came from — the "i" button opens that card.
  enquiryId: string;
  listingId: string;
  submissionId: string;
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

const dateValue = (value: any): number => {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.seconds === "number") return value.seconds * 1000;
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? 0 : parsed;
};

/** A linked card is expired once its status says so or its deadline has passed. */
const isRowExpired = (row: CallRow, now: number): boolean =>
  row.status.toLowerCase() === "expired" || (row.expiresAt > 0 && row.expiresAt <= now);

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
  const [callSearch, setCallSearch] = useState("");
  // Tiles deleted from the user's own list. Kept on this device only — the
  // linked enquiry / response / listing is untouched.
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [buy, setBuy] = useState<CallRow[]>([]);
  const [sell, setSell] = useState<CallRow[]>([]);
  const [listings, setListings] = useState<CallRow[]>([]);
  const [ready, setReady] = useState<Ready>({ buy: false, sell: false, listings: false });
  const [error, setError] = useState<string | null>(null);
  // Ticking clock so a tile flips to "Expired" the moment its deadline passes
  // (a deadline passing doesn't fire a Firestore snapshot).
  // Tap a live tile → the shared call sheet; the round "i" opens its source card.
  const [callNumber, setCallNumber] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const dismissKey = uid ? `my_calls_dismissed_${uid}` : "";
  useEffect(() => {
    if (!dismissKey) {
      setDismissed([]);
      return;
    }
    try {
      const stored = localStorage.getItem(dismissKey);
      setDismissed(stored ? (JSON.parse(stored) as string[]) : []);
    } catch {
      setDismissed([]);
    }
  }, [dismissKey]);

  const deleteRow = (key: string) => {
    if (!window.confirm("Delete this call from your Calls page?")) return;
    setDismissed((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      if (dismissKey) {
        try {
          localStorage.setItem(dismissKey, JSON.stringify(next));
        } catch {
          /* storage full or blocked — the tile still disappears for this visit */
        }
      }
      return next;
    });
  };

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
    const sellerNumbers = new Map<string, string>();
    let enquiryData = new Map<string, any>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      responders.forEach((response, id) => {
        if (response?.status !== "approved") return;
        const number = cleanNumber(sellerNumbers.get(id)) || cleanNumber(response?.mobileNumber);
        if (!number) return;
        const enquiryId = String(response?.enquiryId || "");
        const enquiry = enquiryData.get(enquiryId);
        rows.push({
          key: `buy-${id}`,
          number,
          name: cleanNumber(response?.sellerName) || "Seller",
          title: cleanNumber(enquiry?.title) || "Enquiry",
          sort: dateValue(response?.createdAt),
          expiresAt: dateValue(enquiry?.deadline),
          status: String(enquiry?.status || ""),
          enquiryId,
          listingId: "",
          submissionId: id,
        });
      });
      setBuy(uniqueRows(rows));
    };

    const unsubEnquiries = onSnapshot(
      query(collection(db, "enquiries"), where("userId", "==", uid)),
      (snap) => {
        enquiryData = new Map<string, any>(snap.docs.map((d) => [d.id, d.data()]));
        responders.clear();
        nestedUnsubs.forEach((fn) => fn());
        nestedUnsubs = [];

        chunk([...enquiryData.keys()], 10).forEach((chunkIds) => {
          nestedUnsubs.push(
            onSnapshot(
              query(collection(db, "sellerSubmissions"), where("enquiryId", "in", chunkIds)),
              (responseSnap) => {
                chunkIds.forEach((enquiryId) => {
                  responders.forEach((value, key) => {
                    if (String(value?.enquiryId) === enquiryId) responders.delete(key);
                  });
                });
                responseSnap.docs.forEach((d) => {
                  const data: any = d.data();
                  responders.set(d.id, data);
                  if (data?.status === "approved" && !sellerNumbers.has(d.id)) {
                    fetchPrivateContact("sellerSubmission", d.id, "mobileNumber").then((value) => {
                      if (!active || !value) return;
                      sellerNumbers.set(d.id, String(value));
                      rebuild();
                    });
                  }
                });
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
    // enquiryId -> my approved submission id (the card the "i" button opens)
    let approvedIds = new Map<string, string>();
    const enquiries = new Map<string, any>();
    const enquiryNumbers = new Map<string, string>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      enquiries.forEach((enquiry, id) => {
        if (!approvedIds.has(id)) return;
        const number = cleanNumber(enquiryNumbers.get(id)) || cleanNumber(enquiry?.mobileNumber);
        if (!number) return;
        rows.push({
          key: `sell-${id}`,
          number,
          name: cleanNumber(enquiry?.userName) || "Buyer",
          title: cleanNumber(enquiry?.title) || "Enquiry",
          sort: dateValue(enquiry?.createdAt),
          expiresAt: dateValue(enquiry?.deadline),
          status: String(enquiry?.status || ""),
          enquiryId: id,
          listingId: "",
          submissionId: approvedIds.get(id) || "",
        });
      });
      setSell(uniqueRows(rows));
    };

    const unsubResponses = onSnapshot(
      query(collection(db, "sellerSubmissions"), where("sellerId", "==", uid)),
      (snap) => {
        approvedIds = new Map(
          snap.docs
            .map((d) => ({ id: d.id, data: d.data() as any }))
            .filter(({ data }) => data?.status === "approved")
            .map(({ id, data }) => [cleanNumber(data?.enquiryId), id] as [string, string])
            .filter(([enquiryId]) => Boolean(enquiryId)),
        );

        enquiries.clear();
        nestedUnsubs.forEach((fn) => fn());
        nestedUnsubs = [];

        chunk([...approvedIds.keys()], 10).forEach((chunkIds) => {
          nestedUnsubs.push(
            onSnapshot(
              query(collection(db, "enquiries"), where(documentId(), "in", chunkIds)),
              (enquirySnap) => {
                chunkIds.forEach((id) => enquiries.delete(id));
                enquirySnap.docs.forEach((d) => enquiries.set(d.id, d.data()));
                chunkIds.forEach((id) => {
                  if (enquiryNumbers.has(id)) return;
                  fetchPrivateContact("enquiry", id, "mobileNumber").then((value) => {
                    if (!active || !value) return;
                    enquiryNumbers.set(id, String(value));
                    rebuild();
                  });
                });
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
    let listingData = new Map<string, any>();
    let listingIds = new Set<string>();

    const rebuild = () => {
      if (!active) return;
      const rows: CallRow[] = [];
      responses.forEach((response, id) => {
        const listingId = String(response?.listingId || "");
        if (!listingIds.has(listingId)) return;
        const number = buyerNumbers.get(cleanNumber(response?.buyerId)) || "";
        if (!number) return;
        const listing = listingData.get(listingId);
        rows.push({
          key: `listing-${id}`,
          number,
          name: cleanNumber(response?.buyerName) || "Buyer",
          title: cleanNumber(listing?.title) || cleanNumber(listing?.name) || "Listing",
          sort: dateValue(response?.createdAt),
          expiresAt: dateValue(listing?.deadline),
          status: String(listing?.status || ""),
          enquiryId: "",
          listingId,
          submissionId: id,
        });
      });
      setListings(uniqueRows(rows));
    };

    const watchBuyer = (buyerId: string) => {
      if (!buyerId || buyerUnsubs.has(buyerId)) return;
      buyerUnsubs.set(buyerId, () => {});
      const contextListingId = Array.from(responses.values()).find((r: any) => r?.buyerId === buyerId)?.listingId;
      (async () => {
        const value = contextListingId
          ? await fetchPrivateContact("user", buyerId, "phoneNumber", contextListingId)
          : null;
        if (value) {
          buyerNumbers.set(buyerId, cleanNumber(value));
          rebuild();
          return;
        }
        try {
          const snap = await getDoc(doc(db, "users", buyerId));
          const number = snap.exists() ? cleanNumber((snap.data() as any)?.phoneNumber) : "";
          if (number) buyerNumbers.set(buyerId, number);
          else buyerNumbers.delete(buyerId);
          rebuild();
        } catch {
          buyerNumbers.delete(buyerId);
          rebuild();
        }
      })();
    };

    const unsubListings = onSnapshot(
      query(collection(db, "sell_listings"), where("sellerId", "==", uid)),
      (snap) => {
        listingData = new Map<string, any>(snap.docs.map((d) => [d.id, d.data()]));
        listingIds = new Set(listingData.keys());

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
  const keptRows = (list: CallRow[]) => list.filter((row) => !dismissed.includes(row.key));
  const searchTerm = callSearch.trim().toLowerCase();
  const rows = keptRows(rowsByGroup[group]).filter(
    (row) =>
      !searchTerm ||
      `${row.number} ${row.name} ${row.title}`.toLowerCase().includes(searchTerm),
  );
  const activeTab = TABS.find((tab) => tab.key === group) || TABS[0];

  // "i" on a live tile — open the dashboard on the right toggle, scrolled to
  // the enquiry / response / listing that holds that number.
  const openSourceCard = (row: CallRow) => {
    if (group === "buy") {
      navigate("/dashboard", {
        state: {
          scrollToCallTile: { mode: "buyer", view: "enquiries", enquiryId: row.enquiryId },
        },
      });
      return;
    }
    if (group === "sell") {
      navigate("/dashboard", {
        state: {
          scrollToCallTile: { mode: "seller", view: "responses", enquiryId: row.enquiryId },
        },
      });
      return;
    }
    navigate("/dashboard", {
      state: { scrollToCallTile: { mode: "seller", view: "listings", listingId: row.listingId } },
    });
  };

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
                      const count = keptRows(rowsByGroup[key]).length;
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
          {/* Search bar — same as My Chats */}
          {!loading && keptRows(rowsByGroup[group]).length > 0 && (
            <div className="relative mb-4 max-w-2xl mx-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={callSearch}
                onChange={(e) => setCallSearch(e.target.value)}
                placeholder="Search calls..."
                className="w-full h-12 sm:h-14 min-h-[48px] pl-10 pr-10 rounded-[12px] border-[1.5px] border-slate-200 bg-white text-sm font-medium text-slate-900 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 focus-visible:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_16px_rgba(0,0,0,0.13),0_8px_20px_rgba(0,0,0,0.16)] focus:outline-none transition-all duration-200 placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px]"
              />
              {callSearch && (
                <button
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); setCallSearch(""); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-black transition-colors"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-lg sm:rounded-xl border-[0.5px] border-black bg-gradient-to-br from-white via-white to-gray-50 p-3 sm:p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-300 skeleton-shimmer"></div>
                    <div className="flex-1">
                      <div className="mb-2 h-4 w-2/3 rounded bg-gray-300 skeleton-shimmer"></div>
                      <div className="h-3 w-1/2 rounded bg-gray-200 skeleton-shimmer"></div>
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
            <div className="flex min-h-[45vh] flex-col items-center justify-center px-4 py-6 text-center sm:py-10">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 text-white ring-1 ring-inset ring-white/25 shadow-[0_10px_24px_-10px_rgba(37,99,235,0.75)] sm:h-20 sm:w-20">
                <Phone className="h-7 w-7 text-white sm:h-9 sm:w-9" />
              </div>
              <p className="text-base sm:text-lg font-black text-black mb-1">
                {searchTerm ? "No matches" : "No numbers yet"}
              </p>
              <p className="text-[11px] sm:text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                {searchTerm ? "No numbers match your search." : activeTab.empty}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {rows.map((row) => {
                const expired = isRowExpired(row, now);
                const body = (
                  <>
                    <span
                      className={`relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full ${
                        expired
                          ? "bg-gray-100 text-gray-400 ring-1 ring-inset ring-gray-200"
                          : "bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 text-white ring-1 ring-inset ring-white/25 shadow-[0_6px_14px_-8px_rgba(37,99,235,0.75)]"
                      }`}
                    >
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
                      <Phone className="relative h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[16.5px] font-black leading-tight tracking-tight [font-variant-numeric:tabular-nums] ${
                          expired ? "text-gray-400" : "text-gray-900"
                        }`}
                      >
                        {expired ? "Expired" : row.number}
                      </p>
                      <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
                        {!expired && (
                          <p className="min-w-0 max-w-[42%] truncate rounded-full border border-black/15 bg-gray-50 px-2 py-[2.5px] text-[10px] font-bold leading-tight text-gray-700">
                            {row.name}
                          </p>
                        )}
                        <p className="min-w-0 truncate rounded-full bg-black px-2 py-[2.5px] text-[10px] font-bold leading-tight text-white">
                          {row.title}
                        </p>
                      </div>
                    </div>
                  </>
                );

                // An expired card no longer dials — the number is gone, only the title stays.
                if (expired) {
                  return (
                    <div
                      key={row.key}
                      aria-disabled="true"
                      className="flex min-h-[84px] items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-gray-50/70 px-3.5 py-3.5"
                    >
                      {body}
                      <button
                        type="button"
                        aria-label={`Delete the expired call tile for ${row.title}`}
                        title="Delete"
                        onClick={() => deleteRow(row.key)}
                        className="grid h-5 w-5 !min-h-0 !min-w-0 shrink-0 place-items-center rounded-full border-0 bg-red-600 text-white shadow-[0_2px_6px_-2px_rgba(220,38,38,0.75)] transition-colors hover:bg-red-700 active:scale-95"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                }

                // Live card: tap anywhere to call; the round "i" opens its source card.
                return (
                  <div
                    key={row.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => setCallNumber(row.number)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setCallNumber(row.number);
                      }
                    }}
                    className="group flex min-h-[84px] cursor-pointer items-center gap-3.5 rounded-2xl border border-black/[0.08] bg-white px-3.5 py-3.5 shadow-[0_1px_2px_rgba(17,24,39,0.05),0_10px_24px_-16px_rgba(17,24,39,0.35)] transition-all duration-200 hover:-translate-y-[1px] hover:border-blue-600/30 hover:shadow-[0_2px_4px_rgba(17,24,39,0.06),0_14px_28px_-16px_rgba(37,99,235,0.35)] active:translate-y-0 active:scale-[0.995]"
                  >
                    {body}
                    <div className="flex shrink-0 flex-col items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Open the card for ${row.title}`}
                        title="View details"
                        onClick={(e) => {
                          e.stopPropagation();
                          openSourceCard(row);
                        }}
                        className="grid h-5 w-5 !min-h-0 !min-w-0 shrink-0 place-items-center rounded-full border-0 bg-blue-600 text-white shadow-[0_2px_6px_-2px_rgba(37,99,235,0.75)] transition-colors hover:bg-blue-700 active:scale-95"
                      >
                        <span className="text-[11px] font-black leading-none">i</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete the call tile for ${row.title}`}
                        title="Delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRow(row.key);
                        }}
                        className="grid h-5 w-5 !min-h-0 !min-w-0 shrink-0 place-items-center rounded-full border-0 bg-red-600 text-white shadow-[0_2px_6px_-2px_rgba(220,38,38,0.75)] transition-colors hover:bg-red-700 active:scale-95"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {callNumber && (
        <CallNumberPopup
          number={callNumber}
          heading={group === "buy" ? "Seller's phone number" : "Buyer's phone number"}
          onClose={() => setCallNumber(null)}
        />
      )}
    </Layout>
  );
}
