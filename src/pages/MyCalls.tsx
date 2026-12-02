import { useEffect, useMemo, useState } from "react";
import { collection, doc, documentId, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { firestoreGet } from "@/lib/firestoreSafe";
import Layout from "@/components/Layout";
import { Loader2, Phone } from "lucide-react";

/**
 * Calls page — a read-only list of phone numbers the app already stores and
 * already reveals elsewhere. Nothing is written, nothing is fetched under new
 * rules, and the signed-in user's own number is never listed.
 *
 * Groups follow the rest of the app's Buy / Sell / Listings split:
 *  - Buy:      responders (sellers) on my enquiries       → sellerSubmissions
 *  - Sell:     buyers on enquiries I responded to         → enquiries
 *  - Listings: buyers who responded to my listings        → users/{buyerId}
 *
 * An entry only appears when the relevant record actually holds a number, and
 * only in the same states the rest of the app shows that number (approved
 * responses, own listing responses).
 */

type CallRow = {
  key: string;
  number: string;
  name: string;
  title: string;
};

type Group = "buy" | "sell" | "listings";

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
  return rows.filter((row) => {
    const key = `${row.number}|${row.title}|${row.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const TABS: { key: Group; label: string; empty: string }[] = [
  { key: "buy", label: "Buy", empty: "No seller numbers on your enquiries yet." },
  { key: "sell", label: "Sell", empty: "No buyer numbers on your responses yet." },
  { key: "listings", label: "Listings", empty: "No buyer numbers on your listings yet." },
];

export default function MyCalls() {
  const { user } = useAuth();
  const [group, setGroup] = useState<Group>("buy");
  const [buy, setBuy] = useState<CallRow[]>([]);
  const [sell, setSell] = useState<CallRow[]>([]);
  const [listings, setListings] = useState<CallRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) {
      setLoading(false);
      setBuy([]);
      setSell([]);
      setListings([]);
      return;
    }

    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [myEnquiriesSnap, myResponsesSnap, myListingsSnap] = await Promise.all([
          firestoreGet(
            getDocs(query(collection(db, "enquiries"), where("userId", "==", uid))),
            "Call numbers — my enquiries",
          ),
          firestoreGet(
            getDocs(query(collection(db, "sellerSubmissions"), where("sellerId", "==", uid))),
            "Call numbers — my responses",
          ),
          firestoreGet(
            getDocs(query(collection(db, "sell_listings"), where("sellerId", "==", uid))),
            "Call numbers — my listings",
          ),
        ]);

        const myEnquiries = myEnquiriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        const myResponses = myResponsesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        const myListings = myListingsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

        const enquiryTitles = new Map<string, string>();
        myEnquiries.forEach((enquiry) => {
          enquiryTitles.set(enquiry.id, cleanNumber(enquiry?.title) || "Enquiry");
        });

        // ---- Buy: responders on my own enquiries (approved ones only, the
        // same set the enquiry page reveals a seller number for) ----
        const enquiryIds = myEnquiries.map((enquiry) => enquiry.id);
        const responderDocs: any[] = [];
        for (const ids of chunk(enquiryIds, 10)) {
          const snap = await firestoreGet(
            getDocs(query(collection(db, "sellerSubmissions"), where("enquiryId", "in", ids))),
            "Call numbers — responders",
          );
          snap.docs.forEach((d) => responderDocs.push({ id: d.id, ...(d.data() as any) }));
        }

        const buyRows = uniqueRows(
          responderDocs
            .filter((response) => response?.status === "approved")
            .map((response) => {
              const number = cleanNumber(response?.mobileNumber);
              return {
                key: `buy-${response.id}`,
                number,
                name: cleanNumber(response?.sellerName) || "Seller",
                title: enquiryTitles.get(String(response?.enquiryId)) || "Enquiry",
              };
            })
            .filter((row) => row.number.length > 0),
        );

        // ---- Sell: the buyer's number on enquiries I responded to (approved
        // responses only, matching the dashboard call button) ----
        const respondedEnquiryIds = Array.from(
          new Set(
            myResponses
              .filter((response) => response?.status === "approved")
              .map((response) => cleanNumber(response?.enquiryId))
              .filter(Boolean),
          ),
        );
        const respondedEnquiries: any[] = [];
        for (const ids of chunk(respondedEnquiryIds, 10)) {
          const snap = await firestoreGet(
            getDocs(query(collection(db, "enquiries"), where(documentId(), "in", ids))),
            "Call numbers — responded enquiries",
          );
          snap.docs.forEach((d) => respondedEnquiries.push({ id: d.id, ...(d.data() as any) }));
        }

        const sellRows = uniqueRows(
          respondedEnquiries
            .map((enquiry) => {
              const number = cleanNumber(enquiry?.mobileNumber);
              return {
                key: `sell-${enquiry.id}`,
                number,
                name: cleanNumber(enquiry?.userName) || "Buyer",
                title: cleanNumber(enquiry?.title) || "Enquiry",
              };
            })
            .filter((row) => row.number.length > 0),
        );

        // ---- Listings: buyers who responded to my listings, using the number
        // their profile already exposes to the seller in the listing chat ----
        const listingIds = myListings.map((listing) => listing.id);
        const listingResponses: any[] = [];
        for (const ids of chunk(listingIds, 10)) {
          const snap = await firestoreGet(
            getDocs(query(collection(db, "sell_listing_responses"), where("listingId", "in", ids))),
            "Call numbers — listing responses",
          );
          snap.docs.forEach((d) => listingResponses.push({ id: d.id, ...(d.data() as any) }));
        }

        const listingTitles = new Map<string, string>();
        myListings.forEach((listing) => {
          listingTitles.set(
            listing.id,
            cleanNumber(listing?.title) || cleanNumber(listing?.name) || "Listing",
          );
        });

        const buyerIds = Array.from(
          new Set(
            listingResponses
              .map((response) => cleanNumber(response?.buyerId))
              .filter(Boolean),
          ),
        ).slice(0, 40);

        const buyerProfiles = await Promise.all(
          buyerIds.map(async (buyerId) => {
            try {
              const snap = await firestoreGet(getDoc(doc(db, "users", buyerId)), "Call numbers — buyer profile");
              return { buyerId, data: snap.exists() ? (snap.data() as any) : null };
            } catch {
              return { buyerId, data: null };
            }
          }),
        );
        const buyerNumbers = new Map<string, string>();
        buyerProfiles.forEach((profile) => {
          const number = cleanNumber(profile.data?.phoneNumber);
          if (number) buyerNumbers.set(profile.buyerId, number);
        });

        const listingRows = uniqueRows(
          listingResponses
            .map((response) => {
              const buyerId = cleanNumber(response?.buyerId);
              const number = buyerNumbers.get(buyerId) || "";
              const createdAt = dateValue(response?.createdAt);
              return {
                key: `listing-${response.id}`,
                number,
                name: cleanNumber(response?.buyerName) || "Buyer",
                title: listingTitles.get(String(response?.listingId)) || "Listing",
                createdAt,
              };
            })
            .filter((row) => row.number.length > 0)
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(({ createdAt, ...row }) => row),
        );

        if (!alive) return;
        setBuy(buyRows);
        setSell(sellRows);
        setListings(listingRows);
      } catch (err) {
        if (!alive) return;
        console.error("MyCalls: failed to load numbers", err);
        setError("Couldn't load your numbers right now.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [user?.uid]);

  const rowsByGroup: Record<Group, CallRow[]> = useMemo(
    () => ({ buy, sell, listings }),
    [buy, sell, listings],
  );

  const rows = rowsByGroup[group];
  const activeTab = TABS.find((tab) => tab.key === group) || TABS[0];

  return (
    <Layout>
      <div className="min-h-screen bg-[#F6F6F3]">
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-5 sm:pt-8">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#E3EDFF] text-[#1D4ED8]">
              <Phone className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-jakarta text-[22px] font-extrabold leading-none tracking-tight text-black">
                Calls
              </h1>
              <p className="mt-1 text-[11.5px] text-gray-500">Numbers you can call</p>
            </div>
          </div>

          {/* Buy / Sell / Listings — same split as the rest of the app */}
          <div className="mt-5 flex items-center gap-1 rounded-full border border-black/[0.08] bg-white p-1">
            {TABS.map((tab) => {
              const count = rowsByGroup[tab.key].length;
              const active = tab.key === group;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setGroup(tab.key)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-bold transition-colors ${
                    active ? "bg-black text-white" : "text-gray-600 hover:text-black"
                  }`}
                >
                  {tab.label}
                  {count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-[1px] text-[10px] font-extrabold ${
                        active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="mt-8 flex items-center justify-center gap-2 text-[12.5px] text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading numbers…
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-6 text-center text-[12.5px] text-gray-600">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gray-100 text-gray-400">
                <Phone className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[13.5px] font-extrabold text-black">No numbers yet</p>
              <p className="mx-auto mt-1 max-w-[16rem] text-[11.5px] leading-relaxed text-gray-500">
                {activeTab.empty}
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {rows.map((row) => (
                <li key={row.key}>
                  <a
                    href={dialHref(row.number)}
                    className="flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors active:bg-gray-50"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E3EDFF] text-[#1D4ED8]">
                      <Phone className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-extrabold tracking-tight text-black">
                        {row.number}
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] font-semibold text-gray-700">
                        {row.name}
                      </span>
                      <span className="block truncate text-[11px] text-gray-400">{row.title}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#B3121F] px-3 py-1.5 text-[11px] font-bold text-white">
                      Call
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
