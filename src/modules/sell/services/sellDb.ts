import { db } from '@/firebase';
import { categoryForQuery, postInCategory } from '@/constants/categories';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromCache,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { SellListing, SellListingResponse } from '../types';
import { withTimeout } from '@/lib/firestoreSafe';
import { listingKeywordText } from '@/lib/keywordSearch';

const LISTINGS_COLLECTION = 'sell_listings';
const RESPONSES_COLLECTION = 'sell_listing_responses';

export type ListingCreateInput = Omit<SellListing, 'id' | 'sellerId' | 'createdAt' | 'updatedAt' | 'status'> & {
  status?: SellListing['status'];
};

export async function createListing(sellerId: string, input: ListingCreateInput) {
  const { mobileNumber, ...publicInput } = input as ListingCreateInput & { mobileNumber?: string | null };
  const hasMobileNumber = !!(mobileNumber && String(mobileNumber).trim());
  const payload = {
    ...publicInput,
    sellerId,
    hasMobileNumber,
    status: input.status ?? 'live',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const ref = doc(collection(db, LISTINGS_COLLECTION));
  const batch = writeBatch(db);
  batch.set(ref, payload);
  batch.set(doc(db, LISTINGS_COLLECTION, ref.id, 'private', 'contact'), {
    mobileNumber: hasMobileNumber ? String(mobileNumber).trim() : null,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return ref.id;
}

// The deadline sweep used to run on every Marketplace mount from every
// visitor: a 500-doc read + a batch write each time. It's now rate-limited to
// once per session (10 min), which is more than enough to flip overdue
// listings — and the client-side deadline filter in listMarketplace already
// hides them before any sweep lands.
let lastSweepAt = 0;
const SWEEP_MIN_INTERVAL_MS = 10 * 60 * 1000;

/** Deadline categories (food / jobs / agriculture) only.
 * Marks a live listing as expired if its deadline has passed.
 * Returns true if a change was written.
 */
export async function expireOverdueListings() {
  if (Date.now() - lastSweepAt < SWEEP_MIN_INTERVAL_MS) {
    return 0;
  }
  lastSweepAt = Date.now();
  const snap = await getDocs(
    query(collection(db, LISTINGS_COLLECTION), where('status', '==', 'live'), limit(500))
  );
  const nowMs = Date.now();
  let changed = 0;
  const batch = writeBatch(db);
  for (const docSnap of snap.docs) {
    const data = docSnap.data() as any;
    const deadline = data?.deadline;
    if (!deadline) continue;
    const deadlineMs = deadline?.toMillis ? deadline.toMillis() : new Date(deadline).getTime();
    if (!Number.isFinite(deadlineMs)) continue;
    if (deadlineMs < nowMs) {
      const ref = doc(db, LISTINGS_COLLECTION, docSnap.id);
      batch.update(ref, { status: 'expired' });
      changed++;
    }
  }
  if (changed > 0) {
    await batch.commit();
  }
  return changed;
}

export async function updateListing(listingId: string, patch: Partial<SellListing>) {
  const ref = doc(db, LISTINGS_COLLECTION, listingId);
  const { mobileNumber, ...publicPatch } = patch as Partial<SellListing> & { mobileNumber?: string | null };
  if (mobileNumber === undefined) {
    await updateDoc(ref, { ...publicPatch, updatedAt: serverTimestamp() } as any);
    return;
  }
  const hasMobileNumber = !!(mobileNumber && String(mobileNumber).trim());
  const batch = writeBatch(db);
  batch.update(ref, {
    ...publicPatch,
    hasMobileNumber,
    updatedAt: serverTimestamp(),
  } as any);
  batch.set(doc(db, LISTINGS_COLLECTION, listingId, 'private', 'contact'), {
    mobileNumber: hasMobileNumber ? String(mobileNumber).trim() : null,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  await batch.commit();
}

export async function softDeleteListing(listingId: string) {
  await updateListing(listingId, { status: 'deleted' } as any);
}

export async function hardDeleteListing(listingId: string) {
  // Not used by default; keep available for admin/testing.
  await deleteDoc(doc(db, LISTINGS_COLLECTION, listingId, 'private', 'contact')).catch(() => undefined);
  await deleteDoc(doc(db, LISTINGS_COLLECTION, listingId));
}

export async function getListing(listingId: string): Promise<SellListing | null> {
  const snap = await withTimeout(
    getDoc(doc(db, LISTINGS_COLLECTION, listingId)),
    12000,
    'Listing read',
  );
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as any) } as SellListing;
}

export async function listMarketplace(params: {
  search?: string;
  /** Add-up for plain 4+ letter keyword search: also match brand/details/chips and rank title hits first. Old callers leave it off. */
  matchAllDetails?: boolean;
  category?: string;
  /** Category family: any of these values pass the category filter (e.g. car + vehicles). */
  categories?: string[];
  location?: string;
  pageSize?: number;
  /**
   * Optional instant-paint callback: receives the SAME filtered results built
   * from the persistent local cache before the server read completes. Callers
   * pass this as setListings so re-entry / slow networks show last session's
   * data immediately instead of an empty page behind a spinner.
   */
  onCache?: (listings: SellListing[]) => void;
}) {
  // Wider fetch window than the old 50: category/location/search filters are
  // applied client-side below (kept as-is to avoid requiring new composite
  // indexes), so a 50-doc window meant filters were often applied to an
  // arbitrary slice and returned nothing. 300 is a bounded, index-free read
  // that makes filtering reliably find matches. pageSize still caps the final
  // page the caller renders.
  const pageSize = params.pageSize ?? 50;
  const fetchLimit = Math.max(pageSize, 300);

  // Query only by status to avoid requiring composite indexes; sort/filter client-side.
  const q = query(collection(db, LISTINGS_COLLECTION), where('status', '==', 'live'), limit(fetchLimit));

  // Shared pipeline — identical for the cache pass and the server pass so
  // the instant paint can never disagree with the refreshed results.
  const applyFilters = (input: SellListing[]): SellListing[] => {
    // Admin-withheld listings are hidden from the marketplace but kept in the DB.
    let listings = input.filter((l: any) => l.withheld !== true);
    // Hide deadline listings whose deadline has already passed — the
    // background sweep may not have flipped their status yet. Only food listings
    // carry a deadline, so this never affects any other category.
    const nowMs = Date.now();
    listings = listings.filter((l) => {
      if (!l.deadline) return true;
      const ms = l.deadline?.toMillis ? l.deadline.toMillis() : new Date(l.deadline).getTime();
      return !Number.isFinite(ms) || ms > nowMs;
    });

    // Keep latest listings first.
    listings = listings.sort((a, b) => {
      const aMs = a.createdAt?.toMillis?.() ?? 0;
      const bMs = b.createdAt?.toMillis?.() ?? 0;
      return bMs - aMs;
    });

    if (params.categories?.length) {
      listings = listings.filter((l) => params.categories!.includes(l.category) || (Array.isArray((l as any).categories) && (l as any).categories.some((c: string) => params.categories!.includes(c))));
    } else if (params.category) {
      listings = listings.filter((l) => l.category === params.category || (Array.isArray((l as any).categories) && (l as any).categories.includes(params.category!)));
    }
    if (params.location) {
      // The location dropdown offers bare city names ('Bengaluru') while many
      // listings store a full address ("…, Bengaluru, Karnataka, 560076, India").
      // Exact equality hid every full-address listing — match the chosen city
      // against each comma-separated part, case-insensitively, instead.
      const wanted = params.location.trim().toLowerCase();
      listings = listings.filter((l) => {
        const parts = (l.location || '').split(',').map((p) => p.trim().toLowerCase()).filter(Boolean);
        return parts.some((p) => p === wanted || p.includes(wanted));
      });
    }

    const s = (params.search ?? '').trim().toLowerCase();
    if (s) {
      // Category-aware search: posts whose own words match always qualify.
      // Where the query names a category or one of its dropdown options
      // ("software development"), that category's posts qualify too — the
      // option implies the topic. Everything else is filtered exactly as
      // before, and the newest-first order from above is preserved inside
      // each group, with text hits above category-only hits.
      const searchCategory = categoryForQuery(s);
      const inQueryCategory = (l: SellListing): boolean =>
        !!searchCategory && postInCategory(l as any, searchCategory);
      const isTextHit = (l: SellListing): boolean => {
        const hay = `${l.title ?? ''} ${l.description ?? ''} ${(l.tags ?? []).join(' ')} ${l.category ?? ''}`.toLowerCase();
        return hay.includes(s);
      };
      if (params.matchAllDetails) {
        // Keyword add-up: search everything the detail page shows (brand,
        // chips, fact rows, place) and keep title hits above the other hits.
        const tokens = s.split(/\s+/).filter(Boolean);
        const matchTokens = (text: string) => {
          const hay = text.toLowerCase();
          return tokens.every((t) => hay.includes(t));
        };
        const wideHit = (l: SellListing): boolean =>
          isTextHit(l) || inQueryCategory(l) || matchTokens(listingKeywordText(l));
        const titleHit = (l: SellListing): boolean => matchTokens(String((l as any).title ?? ''));
        const keptWide = listings.filter(wideHit);
        const textHits = keptWide.filter((l) => isTextHit(l) || matchTokens(listingKeywordText(l)));
        const categoryOnly = keptWide.filter((l) => !textHits.includes(l));
        listings = [...textHits.filter(titleHit), ...textHits.filter((l) => !titleHit(l)), ...categoryOnly];
      } else {
        const kept = listings.filter((l) => isTextHit(l) || inQueryCategory(l));
        listings = [...kept.filter(isTextHit), ...kept.filter((l) => !isTextHit(l))];
      }
    }
    return listings;
  };

  // 1) Instant paint from the persistent local cache (IndexedDB) — resolves
  //    in milliseconds even on a cold/slow connection or when offline, which
  //    is exactly the "re-enter the browser and nothing loads" case. Never
  //    throws: an empty/absent cache simply falls through to the server read.
  //
  //    This read is started but NOT awaited before the server query: a
  //    stalled/leased IndexedDB (multi-tab cache, evicted store) used to hang
  //    here forever, which meant the server read below never even started and
  //    the grid sat empty behind the spinner until a browser restart.
  let cachedResults: SellListing[] | null = null;
  // Flipped once the authoritative read lands, so a slow cache pass can't
  // paint stale rows over fresher ones.
  let serverSettled = false;
  const cacheRead: Promise<void> = params.onCache
    ? getDocsFromCache(q)
        .then((cacheSnap) => {
          if (cacheSnap.empty || serverSettled) return;
          const cached = cacheSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as SellListing[];
          cachedResults = applyFilters(cached);
          params.onCache!(cachedResults);
        })
        .catch(() => {
          // No persisted cache yet (first visit / evicted) — server path below.
        })
    : Promise.resolve();

  // 2) Authoritative server read (or cache fallback when offline) refreshes
  //    the instantly-painted data with what's current. Bounded so a stuck
  //    long-poll surfaces as an error/retry instead of an endless spinner.
  let serverListings: SellListing[];
  try {
    const snap = await withTimeout(getDocs(q), 12000, 'Marketplace listings read');
    serverSettled = true;
    serverListings = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as SellListing[];
  } catch (error) {
    serverSettled = true;
    // Give the cache pass a moment to land, then show whatever it had rather
    // than failing the page outright.
    await withTimeout(cacheRead, 3000, 'Marketplace cache read').catch(() => undefined);
    if (cachedResults && cachedResults.length > 0) return cachedResults;
    throw error;
  }
  return applyFilters(serverListings);
}

export async function listMyListings(sellerId: string) {
  const q = query(
    collection(db, LISTINGS_COLLECTION),
    where('sellerId', '==', sellerId)
  );
  const snap = await withTimeout(getDocs(q), 12000, 'My listings read');
  const listings = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as any) }))
    .filter((l) => l.status === 'live' || l.status === 'draft' || l.status === 'expired');
  // Sort client-side to avoid needing a composite index
  return listings.sort((a, b) => {
    const aMs = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  }) as SellListing[];
}

export async function createListingResponse(input: Omit<SellListingResponse, 'id' | 'createdAt'> & { buyerName?: string }) {
  // Filter out undefined values — Firestore rejects them
  const cleanInput = Object.fromEntries(
    Object.entries(input).filter(([, v]) => v !== undefined)
  );
  const payload = {
    ...cleanInput,
    voiceUrl: input.voiceUrl || null,
    attachments: input.attachments || null,
    createdAt: serverTimestamp(),
  };
  const ref = await addDoc(collection(db, RESPONSES_COLLECTION), payload);

  // Also create a chat message so it appears in user chats
  try {
    const chatEnquiryId = `sell_listing_${input.listingId}`;
    await addDoc(collection(db, 'chatMessages'), {
      enquiryId: chatEnquiryId,
      sellerId: input.buyerId,
      senderId: input.buyerId,
      senderName: input.buyerName || 'Buyer',
      senderType: 'buyer',
      recipientId: input.sellerId,
      // Required for real-time chat listeners (ChatContext onSnapshot filters on participants)
      participants: [input.buyerId, input.sellerId],
      message: input.offeredPrice
        ? `₹${Number(input.offeredPrice).toLocaleString("en-IN")}${input.message ? " - " + input.message : ""}`
        : (input.message || (input.type === 'connect' ? '👋 is interested in your listing' : '')),
      timestamp: serverTimestamp(),      offeringPrice: input.offeredPrice || null,
      voiceUrl: input.voiceUrl || null,
      attachments: input.attachments || null,
    });

  } catch (chatErr) {
    console.error('Failed to create chat message for listing response:', chatErr);
  }

  return ref.id;
}

export async function listResponsesForListing(listingId: string) {
  const q = query(collection(db, RESPONSES_COLLECTION), where('listingId', '==', listingId));
  const snap = await withTimeout(getDocs(q), 12000, 'Listing responses read');
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as any) }))
    .sort((a, b) => {
      const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
      const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
      return bTime - aTime;
    }) as SellListingResponse[];
}

export async function listResponsesForSeller(sellerId: string) {
  const q = query(collection(db, RESPONSES_COLLECTION), where('sellerId', '==', sellerId));
  const snap = await withTimeout(getDocs(q), 12000, 'Seller responses read');
  const responses = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as SellListingResponse[];
  // Sort client-side to avoid needing a composite index
  return responses.sort((a, b) => {
    const aMs = a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}


