import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import {
  buildPrivateUploadPayload,
  buildSignedPrivateImageUrl,
  buildTimeLimitedPrivateImageUrl,
  destroyCloudinaryAssetWithFallback,
  extractCloudinaryAssetsFromRecord,
  getCloudinaryConfig,
  isValidPrivatePublicId,
  type CloudinaryAssetRef,
} from "./cloudinaryPrivate";

if (!admin.apps.length) {
  admin.initializeApp();
}

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS
  || "https://www.enqir.in,https://enqir.in,http://localhost:5173,http://localhost:8083")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const applyCors = (req: functions.https.Request, res: functions.Response): boolean => {
  const origin = req.headers.origin;
  const allowed = !origin || ALLOWED_ORIGINS.includes(origin);
  if (origin && allowed) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Vary", "Origin");
  }
  res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return allowed;
};

const bearerToken = (req: functions.https.Request): string | null => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : null;
};

const requireAuth = async (
  req: functions.https.Request,
  res: functions.Response
): Promise<admin.auth.DecodedIdToken | null> => {
  const token = bearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  try {
    return await admin.auth().verifyIdToken(token);
  } catch {
    res.status(401).json({ error: "Invalid or expired authentication token" });
    return null;
  }
};

const isAdminUid = async (uid: string): Promise<boolean> => {
  const db = admin.firestore();
  const registry = await db.doc(`admins/${uid}`).get();
  if (registry.exists) return true;
  // Preserve existing admin access granted through the admin profile flag.
  const profile = await db.doc(`userProfiles/${uid}`).get();
  const data = profile.exists ? (profile.data() || {}) : {};
  return data.isAdmin === true || data.role === 'admin';
};

const isValidDocumentId = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= 200 &&
  !value.includes("/") &&
  !value.includes("..");

const post = async (req: functions.https.Request, res: functions.Response, handler: () => Promise<void>): Promise<void> => {
  if (!applyCors(req, res)) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  await handler();
};

const CONTACT_FIELD_ALIASES: Record<string, string[]> = {
  mobileNumber: ["mobileNumber", "phoneNumber", "phone"],
  phoneNumber: ["phoneNumber", "mobileNumber", "phone"],
  userEmail: ["userEmail", "email"],
  sellerEmail: ["sellerEmail", "email"],
};

const readPrivateContactValue = (
  privateData: Record<string, any> | undefined,
  publicData: Record<string, any> | undefined,
  field: string
): unknown => {
  const aliases = CONTACT_FIELD_ALIASES[field] || [field];
  for (const source of [privateData, publicData]) {
    if (!source) continue;
    for (const key of aliases) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== "") return value;
    }
  }
  return null;
};

export const getPrivateContact = functions.https.onRequest(async (req, res): Promise<void> => {
  await post(req, res, async () => {
    const caller = await requireAuth(req, res);
    if (!caller) return;

    const { kind, id, field, contextId } = req.body || {};
    if (
      typeof kind !== "string" ||
      !["enquiry", "listing", "sellerSubmission", "user"].includes(kind) ||
      !isValidDocumentId(id)
    ) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }
    if (typeof field !== "string" || !["mobileNumber", "phoneNumber", "userEmail", "sellerEmail"].includes(field)) {
      res.status(400).json({ error: "Invalid field" });
      return;
    }
    if (contextId !== undefined && contextId !== null && contextId !== "" && !isValidDocumentId(contextId)) {
      res.status(400).json({ error: "Invalid context" });
      return;
    }

    const db = admin.firestore();
    const adminUser = await isAdminUid(caller.uid);

    try {
      if (kind === "enquiry") {
        const enquirySnap = await db.doc(`enquiries/${id}`).get();
        if (!enquirySnap.exists) {
          res.status(404).json({ error: "Not found" });
          return;
        }
        let allowed = adminUser || enquirySnap.data()?.userId === caller.uid;
        if (!allowed && field === "mobileNumber") {
          const sub = await db.collection("sellerSubmissions")
            .where("enquiryId", "==", id)
            .where("sellerId", "==", caller.uid)
            .limit(1)
            .get();
          allowed = !sub.empty;
        }
        if (!allowed) {
          res.status(403).json({ error: "Not allowed" });
          return;
        }
        const priv = await db.doc(`enquiries/${id}/private/contact`).get();
        const value = readPrivateContactValue(
          priv.exists ? priv.data() : undefined,
          enquirySnap.data(),
          field
        );
        res.json({ value: value ?? null });
        return;
      }

      if (kind === "listing") {
        const listingSnap = await db.doc(`sell_listings/${id}`).get();
        if (!listingSnap.exists) {
          res.status(404).json({ error: "Not found" });
          return;
        }
        let allowed = adminUser || listingSnap.data()?.sellerId === caller.uid;
        if (!allowed) {
          const response = await db.collection("sell_listing_responses")
            .where("listingId", "==", id)
            .where("buyerId", "==", caller.uid)
            .limit(1)
            .get();
          allowed = !response.empty;
        }
        if (!allowed) {
          res.status(403).json({ error: "Not allowed" });
          return;
        }
        const priv = await db.doc(`sell_listings/${id}/private/contact`).get();
        const value = readPrivateContactValue(
          priv.exists ? priv.data() : undefined,
          listingSnap.data(),
          "mobileNumber"
        );
        // Only the seller's own number is ever returned for listings.
        res.json({ value: field === "mobileNumber" ? (value ?? null) : null });
        return;
      }

      if (kind === "sellerSubmission") {
        const subSnap = await db.doc(`sellerSubmissions/${id}`).get();
        if (!subSnap.exists) {
          res.status(404).json({ error: "Not found" });
          return;
        }
        const subData = subSnap.data() || {};
        const ownerOrAdmin = adminUser || subData.sellerId === caller.uid;
        let allowed = ownerOrAdmin;
        if (!allowed) {
          if (field !== "mobileNumber") {
            res.status(403).json({ error: "Not allowed" });
            return;
          }
          const enquirySnap = await db.doc(`enquiries/${subData.enquiryId || ""}`).get();
          allowed = enquirySnap.exists && enquirySnap.data()?.userId === caller.uid;
        }
        if (!allowed) {
          res.status(403).json({ error: "Not allowed" });
          return;
        }
        const priv = await db.doc(`sellerSubmissions/${id}/private/identity`).get();
        const requestedField = field === "sellerEmail" ? "sellerEmail" : "mobileNumber";
        const value = readPrivateContactValue(
          priv.exists ? priv.data() : undefined,
          subData,
          requestedField
        );
        res.json({ value: value ?? null });
        return;
      }

      if (kind === "user") {
        const targetSnap = await db.doc(`users/${id}`).get();
        const targetData = targetSnap.exists ? (targetSnap.data() || {}) : {};
        const ownOrAdmin = adminUser || id === caller.uid;
        let allowed = ownOrAdmin;
        if (!allowed && typeof contextId === "string" && contextId) {
          if (field !== "mobileNumber" && field !== "phoneNumber") {
            res.status(403).json({ error: "Not allowed" });
            return;
          }
          const listingSnap = await db.doc(`sell_listings/${contextId}`).get();
          if (!listingSnap.exists || listingSnap.data()?.sellerId !== caller.uid) {
            res.status(403).json({ error: "Not allowed" });
            return;
          }
          const response = await db.collection("sell_listing_responses")
            .where("listingId", "==", contextId)
            .where("buyerId", "==", id)
            .limit(1)
            .get();
          allowed = !response.empty;
        }
        if (!allowed) {
          res.status(403).json({ error: "Not allowed" });
          return;
        }
        const priv = await db.doc(`users/${id}/private/contact`).get();
        const value = readPrivateContactValue(
          priv.exists ? priv.data() : undefined,
          targetData,
          field
        );
        res.json({ value: value ?? null });
        return;
      }
    } catch (error: any) {
      console.error("getPrivateContact error:", error);
      res.status(500).json({ error: "Failed to load contact" });
    }
  });
});

export const getCloudinarySignature = functions.https.onRequest(async (req, res): Promise<void> => {
  await post(req, res, async () => {
    const caller = await requireAuth(req, res);
    if (!caller) return;

    const config = getCloudinaryConfig();
    if (!config.apiKey || !config.apiSecret) {
      res.status(503).json({ error: "Private upload service is not configured" });
      return;
    }

    const timestamp = Math.floor(Date.now() / 1000);
    res.json(buildPrivateUploadPayload(caller.uid, config, timestamp));
  });
});

export const getPrivateImageUrl = functions.https.onRequest(async (req, res): Promise<void> => {
  await post(req, res, async () => {
    const caller = await requireAuth(req, res);
    if (!caller) return;

    const { publicId, expiresInSeconds } = req.body || {};
    if (!isValidPrivatePublicId(publicId)) {
      res.status(400).json({ error: "Invalid public id" });
      return;
    }

    let ttl = 0;
    if (expiresInSeconds !== undefined && expiresInSeconds !== null) {
      if (
        typeof expiresInSeconds !== "number" ||
        !Number.isInteger(expiresInSeconds) ||
        expiresInSeconds < 60 ||
        expiresInSeconds > 900
      ) {
        res.status(400).json({ error: "Invalid expiry" });
        return;
      }
      ttl = expiresInSeconds;
    }

    const ownsIt = publicId.startsWith(`id-verification/${caller.uid}/`);
    const adminUser = ownsIt ? false : await isAdminUid(caller.uid);
    if (!ownsIt && !adminUser) {
      res.status(403).json({ error: "Not allowed" });
      return;
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    if (!apiSecret || (ttl > 0 && !apiKey)) {
      res.status(503).json({ error: "Private image service is not configured" });
      return;
    }

    if (ttl > 0) {
      const now = Math.floor(Date.now() / 1000);
      const expiresAt = now + ttl;
      res.json({
        url: buildTimeLimitedPrivateImageUrl(publicId, cloudName, apiKey, apiSecret, { now, expiresAt }),
        expiresAt,
      });
      return;
    }

    res.json({ url: buildSignedPrivateImageUrl(publicId, cloudName, apiSecret) });
  });
});

const deleteRefs = async (refs: admin.firestore.DocumentReference[]): Promise<number> => {
  const unique = Array.from(new Map(refs.map((r) => [r.path, r])).values());
  let count = 0;
  for (let i = 0; i < unique.length; i += 400) {
    const batch = admin.firestore().batch();
    unique.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
    count += unique.slice(i, i + 400).length;
  }
  return count;
};

const queryRefs = async (collectionName: string, field: string, value: string): Promise<admin.firestore.DocumentReference[]> => {
  const snap = await admin.firestore().collection(collectionName).where(field, "==", value).get();
  return snap.docs.map((d) => d.ref);
};

const addCloudinaryAsset = (
  assets: Map<string, CloudinaryAssetRef>,
  asset: CloudinaryAssetRef
) => {
  assets.set(`${asset.type}:${asset.publicIdWithExt}`, asset);
};

export const deleteUserAccount = functions.https.onRequest(async (req, res): Promise<void> => {
  await post(req, res, async () => {
    const caller = await requireAuth(req, res);
    if (!caller) return;

    // Require fresh authentication for all supported providers (password,
    // Google and phone). Firebase refreshes auth_time on re-authentication.
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (
      typeof caller.auth_time !== "number" ||
      nowSeconds - caller.auth_time > 5 * 60
    ) {
      res.status(401).json({
        error: "Recent authentication required before deleting your account.",
        code: "auth/requires-recent-login",
      });
      return;
    }

    const uid = caller.uid;
    const db = admin.firestore();
    const cloudinaryConfig = getCloudinaryConfig();
    const errors: string[] = [];
    const assets = new Map<string, CloudinaryAssetRef>();
    let deleted = 0;

    // 1) Collect all Cloudinary ID assets, including legacy public fields.
    try {
      const publicProfile = await db.doc(`userProfiles/${uid}`).get();
      for (const asset of [
        ...extractCloudinaryAssetsFromRecord(publicProfile.exists ? publicProfile.data() : null, cloudinaryConfig.cloudName),
        ...extractCloudinaryAssetsFromRecord(
          (await db.doc(`userProfiles/${uid}/private/profile`).get()).data(),
          cloudinaryConfig.cloudName
        ),
      ]) {
        addCloudinaryAsset(assets, asset);
      }
    } catch (e) { errors.push("profile-private-read"); }

    let mySubs: admin.firestore.DocumentReference[] = [];
    try {
      mySubs = await queryRefs("sellerSubmissions", "sellerId", uid);
      for (const subRef of mySubs) {
        const publicSub = await subRef.get();
        const privateSub = await db.doc(`${subRef.path}/private/identity`).get();
        for (const asset of [
          ...extractCloudinaryAssetsFromRecord(publicSub.exists ? publicSub.data() : null, cloudinaryConfig.cloudName),
          ...extractCloudinaryAssetsFromRecord(privateSub.data(), cloudinaryConfig.cloudName),
        ]) {
          addCloudinaryAsset(assets, asset);
        }
      }
    } catch (e) { errors.push("submission-private-read"); }

    let myEnquiries: admin.firestore.DocumentReference[] = [];
    try {
      myEnquiries = await queryRefs("enquiries", "userId", uid);
      for (const enquiryRef of myEnquiries) {
        const publicEnquiry = await enquiryRef.get();
        const privateEnquiry = await db.doc(`${enquiryRef.path}/private/contact`).get();
        for (const asset of [
          ...extractCloudinaryAssetsFromRecord(publicEnquiry.exists ? publicEnquiry.data() : null, cloudinaryConfig.cloudName),
          ...extractCloudinaryAssetsFromRecord(privateEnquiry.data(), cloudinaryConfig.cloudName),
        ]) {
          addCloudinaryAsset(assets, asset);
        }
      }
    } catch (e) { errors.push("enquiry-private-read"); }

    let legacySubs: admin.firestore.DocumentReference[] = [];
    try {
      const refs = [
        ...(await queryRefs("submissions", "sellerId", uid)),
        ...(await queryRefs("submissions", "userId", uid)),
      ];
      legacySubs = Array.from(new Map(refs.map((r) => [r.path, r])).values());
      for (const subRef of legacySubs) {
        const legacySub = await subRef.get();
        for (const asset of extractCloudinaryAssetsFromRecord(
          legacySub.exists ? legacySub.data() : null,
          cloudinaryConfig.cloudName
        )) {
          addCloudinaryAsset(assets, asset);
        }
      }
    } catch (e) { errors.push("legacy-submission-read"); }

    for (const asset of Array.from(assets.values())) {
      try {
        await destroyCloudinaryAssetWithFallback(asset, cloudinaryConfig);
      } catch (e) {
        errors.push("cloudinary-delete");
      }
    }

    if (errors.length > 0) {
      res.status(500).json({
        success: false,
        error: "Some account data could not be prepared for deletion. No account data was removed. Please try again.",
        deleted: 0,
        errors,
      });
      return;
    }

    // 2) Delete user-owned Firestore data and private subdocuments.
    try {
      const refs: admin.firestore.DocumentReference[] = [];
      for (const ref of myEnquiries) {
        refs.push(ref, db.doc(`${ref.path}/private/contact`));
      }
      deleted += await deleteRefs(refs);
    } catch (e) { errors.push("enquiries"); }

    try {
      const myListings = await queryRefs("sell_listings", "sellerId", uid);
      const refs: admin.firestore.DocumentReference[] = [];
      for (const ref of myListings) {
        refs.push(ref, db.doc(`${ref.path}/private/contact`));
      }
      deleted += await deleteRefs(refs);
    } catch (e) { errors.push("sell_listings"); }

    try {
      const refs: admin.firestore.DocumentReference[] = [];
      for (const ref of mySubs) {
        refs.push(ref, db.doc(`${ref.path}/private/identity`));
      }
      deleted += await deleteRefs(refs);
    } catch (e) { errors.push("sellerSubmissions"); }

    // Delete only responses authored by this user. Responses written by other
    // buyers to this user's listings belong to those buyers and are preserved.
    try {
      deleted += await deleteRefs(await queryRefs("sell_listing_responses", "buyerId", uid));
    } catch (e) { errors.push("sell_listing_responses"); }

    // Delete only messages authored by this user. Messages from other users and
    // shared chat threads are preserved so their chat workflows keep working.
    try {
      deleted += await deleteRefs(await queryRefs("chatMessages", "senderId", uid));
    } catch (e) { errors.push("chatMessages"); }

    try {
      deleted += await deleteRefs(await queryRefs("notifications", "userId", uid));
    } catch (e) { errors.push("notifications"); }

    try {
      deleted += await deleteRefs(legacySubs);
    } catch (e) { errors.push("submissions"); }

    try {
      deleted += await deleteRefs(await queryRefs("userReports", "reportedBy", uid));
    } catch (e) { errors.push("userReports"); }

    try {
      // savedEnquiries may use more than one shape in older data.
      const saved = [
        ...(await queryRefs("savedEnquiries", "userId", uid)),
        ...(await queryRefs("savedEnquiries", "savedBy", uid)),
      ];
      deleted += await deleteRefs(saved);
    } catch (e) { errors.push("savedEnquiries"); }

    try {
      deleted += await deleteRefs(await queryRefs("callSignaling", "callerId", uid));
    } catch (e) { errors.push("callSignaling"); }

    try {
      const refs = [
        db.doc(`userProfiles/${uid}`),
        db.doc(`userProfiles/${uid}/private/profile`),
        db.doc(`users/${uid}`),
        db.doc(`users/${uid}/private/contact`),
        db.doc(`profiles/${uid}`),
      ];
      deleted += await deleteRefs(refs);
    } catch (e) { errors.push("profile-docs"); }

    // Payments/userPayments are intentionally retained (non-personal financial
    // records; retention decision requires owner approval).

    if (errors.length > 0) {
      res.status(500).json({
        success: false,
        error: "Some account data could not be deleted. The account was not removed. Please try again.",
        deleted,
        errors,
      });
      return;
    }

    // 3) Delete the Firebase Auth account last.
    try {
      await admin.auth().deleteUser(uid);
    } catch (error: any) {
      if (error?.code !== "auth/user-not-found") {
        console.error("deleteUserAccount auth delete error:", error);
        res.status(500).json({ error: "Account data deleted, but Auth account deletion failed. Contact support.", deleted, errors });
        return;
      }
    }

    res.json({
      success: true,
      deleted,
      retained: ["payments", "userPayments"],
      warnings: [],
    });
  });
});
