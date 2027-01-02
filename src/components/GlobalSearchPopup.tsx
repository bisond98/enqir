import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Search, MapPin } from "lucide-react";
import { db } from "@/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { listMarketplace } from "@/modules/sell/services/sellDb";
import { moneyLabel } from "@/lib/salaryWording";

/**
 * Global mixed search popup opened from the mobile footer Search tab on
 * pages other than home (home keeps its own copy in Landing). Same layout,
 * scoring and result actions as the home popup.
 */
export default function GlobalSearchPopup({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);

  useEffect(() => {
    if (!open) return;
    setTerm("");
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 150);
    let cancelled = false;
    (async () => {
      try {
        const [enqSnap, sell] = await Promise.all([
          getDocs(query(collection(db, "enquiries"), orderBy("createdAt", "desc"))),
          listMarketplace({}),
        ]);
        if (cancelled) return;
        const enqs = enqSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) }))
          .filter((e) => {
            if (e.withheld === true) return false;
            const status = (e.status || "").toLowerCase().trim();
            return status === "live" || status === "deal_closed";
          });
        setEnquiries(enqs);
        setListings(Array.isArray(sell) ? sell : []);
      } catch (err) {
        console.error("Global search data load failed:", err);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = term.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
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

  const suggestions = (() => {
    if (!q) return [] as any[];
    const enquiryHits = enquiries
      .map((e) => {
        const s = scoreDoc(
          e.title || "",
          e.description || "",
          (e.category || "") + " " + (e.categories || []).join(" "),
          e.location || "",
          (e.tags || []).join(" ")
        );
        return s > 0 ? { type: "enquiry" as const, data: e, score: s } : null;
      })
      .filter(Boolean) as any[];
    const listingHits = listings
      .map((l2) => {
        const s = scoreDoc(
          l2.title || "",
          l2.description || "",
          (l2.category || "") + " " + (l2.categories || []).join(" "),
          l2.location || "",
          (l2.tags || []).join(" ")
        );
        return s > 0 ? { type: "listing" as const, data: l2, score: s } : null;
      })
      .filter(Boolean) as any[];
    const newest = (x: any) => {
      try {
        return x.data.createdAt?.toMillis?.() ?? new Date(x.data.createdAt || 0).getTime();
      } catch {
        return 0;
      }
    };
    return [...enquiryHits, ...listingHits]
      .sort((a, b) => b.score - a.score || newest(b) - newest(a))
      .slice(0, 8);
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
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
              ref={inputRef}
              type="text"
              placeholder="Search enquiries & for sale..."
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full h-12 !pl-10 !pr-3 text-sm rounded-l-2xl rounded-r-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-0 bg-white placeholder-gray-400 placeholder:text-xs transition-all !duration-150"
            />
          </div>
          <button
            onClick={() => {
              const first = suggestions[0];
              if (first) {
                onClose();
                navigate(first.type === "enquiry" ? `/enquiry/${first.data.id}` : `/sell/listing/${first.data.id}`);
              }
            }}
            disabled={!suggestions.length}
            className="h-12 px-4 !bg-blue-600 hover:!bg-blue-700 disabled:opacity-50 text-white text-sm font-black rounded-r-2xl rounded-l-none transition-all !duration-150 flex-shrink-0"
          >
            Search
          </button>
        </div>

        {/* Live dropdown suggestions */}
        {term.trim() && (
          <div className="mt-2 bg-white border-2 border-black rounded-2xl shadow-[0_6px_0_0_rgba(0,0,0,0.25)] overflow-hidden max-h-[55vh] overflow-y-auto">
            {suggestions.length === 0 ? (
              <p className="px-4 py-3 text-xs text-gray-400">No matches in enquiries or for sale</p>
            ) : (
              suggestions.map((hit) => {
                const d = hit.data;
                const isEnquiry = hit.type === "enquiry";
                const enquiryLabel = isEnquiry
                  ? moneyLabel(d.category, (d as any).categories, (d as any).details?.subcategory, (d as any).details)
                  : "";
                const priceText = isEnquiry
                  ? d.budgetOpenToDiscussion
                    ? `${enquiryLabel}: Open to discussion`
                    : d.budgetMax && d.budgetMin
                      ? `${enquiryLabel}: ₹${Number(d.budgetMin).toLocaleString("en-IN")} - ₹${Number(d.budgetMax).toLocaleString("en-IN")}`
                      : d.budget
                        ? `${enquiryLabel}: ₹${Number(d.budget).toLocaleString("en-IN")}`
                        : `${enquiryLabel} —`
                  : d.priceType === "discussion"
                    ? "Open to discussion"
                    : d.priceType === "range"
                      ? `₹${Number(d.priceMin ?? 0).toLocaleString("en-IN")} - ₹${Number(d.priceMax ?? 0).toLocaleString("en-IN")}`
                      : d.price
                        ? `₹${Number(d.price).toLocaleString("en-IN")}`
                        : "₹—";
                return (
                  <button
                    key={`${hit.type}-${d.id}`}
                    onClick={() => {
                      onClose();
                      navigate(isEnquiry ? `/enquiry/${d.id}` : `/sell/listing/${d.id}`);
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-gray-100 transition-colors flex items-center gap-2.5 border-b border-gray-100 last:border-b-0"
                  >
                    <span
                      className={`inline-block px-1.5 py-0.5 text-[8px] font-black rounded border border-black flex-shrink-0 ${
                        isEnquiry ? "bg-red-600 text-white" : "bg-black text-white"
                      }`}
                    >
                      {isEnquiry ? "NEED" : "FOR SALE"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-black truncate">{d.title || "Untitled"}</p>
                      <div className="flex items-center gap-1 text-[10px] text-gray-500">
                        <MapPin className="h-2.5 w-2.5 flex-shrink-0" />
                        <span className="truncate">{d.location || "Anywhere"}</span>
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
  );
}
