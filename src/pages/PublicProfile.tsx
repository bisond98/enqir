import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDocs, onSnapshot, collection, query, where } from "firebase/firestore";
import { ArrowLeft, BadgeCheck, CalendarDays, FileText, Loader2, Store, User } from "lucide-react";
import Layout from "@/components/Layout";
import { db } from "@/firebase";
import { profileDisplayName, shortUserId } from "@/lib/userDisplayName";

/**
 * Public, read-only profile. Any visitor can open /user/:userId from the
 * "Posted by" pill. Everything here is filled by the app from existing data:
 * profile doc fields plus counts of the user's enquiries and sell listings.
 */
const toMs = (value: any): number | null => {
  if (!value) return null;
  try {
    const date = typeof value?.toDate === "function"
      ? value.toDate()
      : typeof value?.seconds === "number"
      ? new Date(value.seconds * 1000)
      : new Date(value);
    const ms = date instanceof Date ? date.getTime() : NaN;
    return Number.isFinite(ms) ? ms : null;
  } catch {
    return null;
  }
};

const formatJoined = (value: any): string => {
  const ms = toMs(value);
  if (ms === null) return "";
  try {
    return new Date(ms).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  } catch {
    return "";
  }
};

const PublicProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [stats, setStats] = useState<{ enquiries: number; listings: number; earliest: number | null }>({ enquiries: 0, listings: 0, earliest: null });
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setProfileLoaded(false);
    const unsubscribe = onSnapshot(
      doc(db, "userProfiles", userId),
      (snap) => {
        setProfile(snap.exists() ? snap.data() : null);
        setProfileLoaded(true);
      },
      () => {
        setProfile(null);
        setProfileLoaded(true);
      }
    );
    return unsubscribe;
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setStatsLoaded(false);
    (async () => {
      try {
        const [enquirySnap, listingSnap] = await Promise.all([
          getDocs(query(collection(db, "enquiries"), where("userId", "==", userId))),
          getDocs(query(collection(db, "sell_listings"), where("sellerId", "==", userId))),
        ]);
        if (!active) return;
        const listings = listingSnap.docs.filter((d) => (d.data() as any)?.status !== "deleted").length;
        // Older profile docs have no createdAt. Fall back to the earliest
        // enquiry or listing date so "Joined" still shows automatically.
        const stamps = [
          ...enquirySnap.docs.map((d) => toMs((d.data() as any)?.createdAt)),
          ...listingSnap.docs.map((d) => toMs((d.data() as any)?.createdAt)),
        ].filter((ms): ms is number => ms !== null);
        const earliest = stamps.length ? Math.min(...stamps) : null;
        setStats({ enquiries: enquirySnap.size, listings, earliest });
      } catch (error) {
        console.error("Error loading profile stats:", error);
      } finally {
        if (active) setStatsLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [userId]);

  const displayName = profileDisplayName(profile, userId ? shortUserId(userId) : "User");
  const verified = !!profile?.isProfileVerified;
  const joined = formatJoined(profile?.createdAt) || formatJoined(stats.earliest);
  const loading = !profileLoaded || !statsLoaded;

  return (
    <Layout>
      <div className="min-h-screen bg-[#F0F2F5] pb-16">
        <div className="mx-auto max-w-2xl sm:px-4 sm:pt-5">
          {/* Cover photo band */}
          <div className="relative h-36 sm:h-52 overflow-hidden bg-black sm:rounded-t-2xl">
            <button
              type="button"
              onClick={() => {
                if ((window.history.state as any)?.idx > 0) navigate(-1);
                else navigate("/");
              }}
              aria-label="Back"
              className="absolute left-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-black shadow-sm transition-transform active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.1} />
            </button>
          </div>

          {/* Identity card overlapping the cover */}
          <div className="relative bg-white px-4 pb-4 shadow-sm sm:rounded-b-2xl sm:border sm:border-gray-200 sm:border-t-0">
            <div className="-mt-12 sm:-mt-16 flex items-end">
              <span className="flex h-24 w-24 sm:h-36 sm:w-36 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gray-100 shadow-sm">
                {profile?.profilePicture ? (
                  <img loading="lazy" decoding="async" src={profile.profilePicture} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-11 w-11 sm:h-16 sm:w-16 text-gray-400" />
                )}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <h1 className="min-w-0 break-words text-xl sm:text-2xl font-bold leading-tight text-[#050505]">
                {displayName}
              </h1>
              {verified && (
                <span title="Verified profile" aria-label="Verified profile" className="inline-flex shrink-0 items-center">
                  <BadgeCheck className="h-5 w-5 sm:h-6 sm:w-6" fill="#1D9BF0" stroke="#ffffff" strokeWidth={2} aria-hidden="true" />
                </span>
              )}
            </div>
            {joined && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-gray-500">
                <CalendarDays className="h-3.5 w-3.5" />
                Joined {joined}
              </p>
            )}

            <div className="my-4 h-px bg-gray-200" />

            {/* Stats row */}
            <div className="grid grid-cols-2">
              <div className="flex flex-col items-center justify-center px-2 py-1">
                <span className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-bold leading-none text-[#050505] tabular-nums">
                  <FileText className="h-4 w-4 text-gray-500" />
                  {loading ? "—" : stats.enquiries}
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-gray-500">Enquiries posted</span>
              </div>
              <div className="flex flex-col items-center justify-center border-l border-gray-200 px-2 py-1">
                <span className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-bold leading-none text-[#050505] tabular-nums">
                  <Store className="h-4 w-4 text-gray-500" />
                  {loading ? "—" : stats.listings}
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-gray-500">Sell listings</span>
              </div>
            </div>

            {loading && (
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-gray-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading profile
              </p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default PublicProfile;
