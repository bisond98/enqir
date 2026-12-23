#!/usr/bin/env node
// ENQIR legacy sensitive-data cleanup.
//
// Backs up every changed document first, then:
//   1. Moves phone/email/government-ID fields from legacy public documents to
//      the private subdocuments used by the app and rules.
//   2. Copies old public Cloudinary ID images to authenticated storage, verifies
//      the signed private URL, then destroys the old public asset.
//
// Default mode is a dry run. Use --execute with a new --backup path to write.
// Production data is never touched by tests. This tool does not modify Stage
// 9-11F migration tooling.

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

export const COLLECTION_CONFIGS = Object.freeze({
  enquiries: {
    privateDoc: "contact",
    ownerField: "userId",
    fields: [
      "userEmail", "mobileNumber", "phoneNumber", "phone", "email",
      "idFrontImage", "idBackImage", "frontImageUrl", "backImageUrl",
      "frontImagePublicId", "backImagePublicId",
      "idFrontImagePublicId", "idBackImagePublicId",
      "govIdType", "govIdNumber", "govIdUrl", "govIdPublicId", "govIdFileName",
      "idType", "idNumber", "governmentId", "governmentIdFront", "governmentIdBack",
      "governmentIdFrontPublicId", "governmentIdBackPublicId",
    ],
    imageFields: [
      { field: "idFrontImage", publicIdField: "idFrontImagePublicId" },
      { field: "idBackImage", publicIdField: "idBackImagePublicId" },
      { field: "frontImageUrl", publicIdField: "frontImagePublicId" },
      { field: "backImageUrl", publicIdField: "backImagePublicId" },
      { field: "govIdUrl", publicIdField: "govIdPublicId" },
      { field: "governmentIdFront", publicIdField: "governmentIdFrontPublicId" },
      { field: "governmentIdBack", publicIdField: "governmentIdBackPublicId" },
    ],
  },
  userProfiles: {
    privateDoc: "profile",
    ownerFromDocId: true,
    fields: [
      "phone", "phoneNumber", "mobileNumber", "countryCode", "phoneVerified", "email",
      "idType", "idNumber",       "frontImageUrl", "backImageUrl",
      "frontImagePublicId", "backImagePublicId",
      "idFrontImagePublicId", "idBackImagePublicId",
      "governmentIdFrontPublicId", "governmentIdBackPublicId", "govIdUrl", "govIdPublicId",
      "ocrVerification", "idFrontImage", "idBackImage",
      "governmentId", "governmentIdFront", "governmentIdBack",
    ],
    imageFields: [
      { field: "frontImageUrl", publicIdField: "frontImagePublicId" },
      { field: "backImageUrl", publicIdField: "backImagePublicId" },
      { field: "idFrontImage", publicIdField: "idFrontImagePublicId" },
      { field: "idBackImage", publicIdField: "idBackImagePublicId" },
      { field: "governmentIdFront", publicIdField: "governmentIdFrontPublicId" },
      { field: "governmentIdBack", publicIdField: "governmentIdBackPublicId" },
      { field: "govIdUrl", publicIdField: "govIdPublicId" },
    ],
  },
  sellerSubmissions: {
    privateDoc: "identity",
    ownerField: "sellerId",
    fields: [
      "sellerEmail", "govIdType", "govIdNumber", "govIdUrl", "govIdFileName",
      "govIdPublicId", "mobileNumber", "phoneNumber", "phone", "email",
    ],
    imageFields: [{ field: "govIdUrl", publicIdField: "govIdPublicId" }],
  },
  sell_listings: {
    privateDoc: "contact",
    ownerField: "sellerId",
    fields: ["mobileNumber", "phoneNumber", "phone", "email", "sellerEmail"],
    imageFields: [],
  },
  users: {
    privateDoc: "contact",
    ownerFromDocId: true,
    fields: ["email", "phoneNumber", "phone", "mobileNumber"],
    imageFields: [],
  },
});

const firstNonEmpty = (...values) =>
  values.find((value) => typeof value === "string" ? value.trim() !== "" : value !== undefined && value !== null);

const hasMeaningfulValue = (value) =>
  value !== undefined && value !== null && !(typeof value === "string" && value.trim() === "");

const sanitizePublicIdPart = (value) =>
  String(value).replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 80) || "legacy";

export const sha1Hex = (value) => crypto.createHash("sha1").update(value).digest("hex");

export const signCloudinaryParams = (params, apiSecret) => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1Hex(toSign + apiSecret);
};

export const buildSignedPrivateImageUrl = (publicIdWithExt, cloudName, apiSecret) => {
  const signature = crypto
    .createHash("sha1")
    .update(publicIdWithExt + apiSecret)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
    .slice(0, 8);
  return `https://res.cloudinary.com/${cloudName}/image/authenticated/s--${signature}--/${publicIdWithExt}`;
};

export const parseCloudinaryAssetUrl = (value, cloudName) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const match = value.match(
    /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/(upload|authenticated)\/(?:s--[^/]+--\/)?(?:v\d+\/)?([^?#]+)/
  );
  if (!match) return null;
  const [, hostCloud, deliveryType, rawPublicId] = match;
  if (cloudName && hostCloud !== cloudName) return null;
  let publicIdWithExt;
  try {
    publicIdWithExt = decodeURIComponent(rawPublicId).replace(/^\/+/, "");
  } catch {
    publicIdWithExt = rawPublicId.replace(/^\/+/, "");
  }
  if (!publicIdWithExt) return null;
  return {
    publicIdWithExt,
    type: deliveryType === "authenticated" ? "authenticated" : "upload",
  };
};

/**
 * Plan one document cleanup without writing anything.
 * Returns null when the document has no legacy sensitive fields.
 */
export const planDocumentCleanup = (collection, docId, data, options = {}) => {
  const config = COLLECTION_CONFIGS[collection];
  if (!config || !data || typeof data !== "object") return null;

  const removedFields = config.fields.filter((field) => hasMeaningfulValue(data[field]));
  if (removedFields.length === 0) return null;

  const privateFields = {};
  for (const field of removedFields) {
    privateFields[field] = data[field];
  }

  const phoneValue = firstNonEmpty(data.mobileNumber, data.phoneNumber, data.phone);
  const emailValue = firstNonEmpty(data.userEmail, data.sellerEmail, data.email);
  if (phoneValue !== undefined) {
    if (collection === "userProfiles") privateFields.phone = phoneValue;
    else if (collection === "users") privateFields.phoneNumber = phoneValue;
    else privateFields.mobileNumber = phoneValue;
  }
  if (emailValue !== undefined) {
    if (collection === "sellerSubmissions") privateFields.sellerEmail = emailValue;
    else if (collection === "enquiries") privateFields.userEmail = emailValue;
    else privateFields.email = emailValue;
  }

  const ownerUid = config.ownerFromDocId
    ? docId
    : (typeof data[config.ownerField] === "string" ? data[config.ownerField] : "");
  const cloudName = options.cloudName || "dlsddhj4m";
  const images = [];
  const warnings = [];

  for (const imageConfig of config.imageFields || []) {
    const value = data[imageConfig.field];
    if (!hasMeaningfulValue(value) || typeof value !== "string") continue;
    const asset = parseCloudinaryAssetUrl(value, cloudName);
    if (asset && asset.type === "upload") {
      images.push({
        field: imageConfig.field,
        url: value,
        ownerUid,
        publicIdBase: `legacy-${sanitizePublicIdPart(docId)}-${sanitizePublicIdPart(imageConfig.field)}`,
        target: {
          urlField: imageConfig.field,
          publicIdField: imageConfig.publicIdField,
        },
      });
    } else if (asset && asset.type === "authenticated") {
      // Already private. Keep the signed URL in the private document.
      privateFields[imageConfig.field] = value;
    } else {
      // Non-Cloudinary URL: still remove it from the public document.
      privateFields[imageConfig.field] = value;
      warnings.push(`Non-Cloudinary image URL kept private for ${collection}/${docId}.${imageConfig.field}`);
    }
  }

  return {
    collection,
    docId,
    data,
    privateDocId: config.privateDoc,
    privateFields,
    removedFields,
    images,
    warnings,
  };
};

export const serializeForBackup = (value) => {
  if (value === null || typeof value !== "object") return value;
  if (typeof value.toDate === "function") {
    const date = value.toDate();
    return {
      __enqirType: "timestamp",
      iso: date instanceof Date ? date.toISOString() : String(date),
      seconds: value.seconds,
      nanoseconds: value.nanoseconds,
    };
  }
  if (value instanceof Date) {
    return { __enqirType: "date", iso: value.toISOString() };
  }
  if (Array.isArray(value)) return value.map(serializeForBackup);
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, serializeForBackup(item)])
  );
};

export const writeBackupFile = async (backupPath, payload, fsImpl = fs) => {
  if (!backupPath) throw new Error("A backup path is required before cleanup.");
  await fsImpl.mkdir(path.dirname(path.resolve(backupPath)), { recursive: true });
  await fsImpl.writeFile(backupPath, JSON.stringify(payload, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
  return backupPath;
};

export const createCloudinaryAdapter = ({
  cloudName = process.env.CLOUDINARY_CLOUD_NAME || "dlsddhj4m",
  apiKey = process.env.CLOUDINARY_API_KEY || "",
  apiSecret = process.env.CLOUDINARY_API_SECRET || "",
  fetchImpl = fetch,
  now = () => Math.floor(Date.now() / 1000),
} = {}) => {
  const configured = Boolean(apiKey && apiSecret);
  return {
    configured,
    cloudName,
    async protectLegacyImage({ url, ownerUid, publicIdBase }) {
      if (!configured) {
        throw new Error("Cloudinary credentials are not configured.");
      }
      if (typeof ownerUid !== "string" || !ownerUid) {
        throw new Error("Cannot migrate an ID image without an account owner.");
      }
      const oldAsset = parseCloudinaryAssetUrl(url, cloudName);
      if (!oldAsset || oldAsset.type !== "upload") {
        throw new Error("Only a public Cloudinary upload URL can be migrated.");
      }

      const folder = `id-verification/${ownerUid}`;
      const uploadTimestamp = now();
      const newPublicIdBase = `${folder}/${sanitizePublicIdPart(publicIdBase)}`;
      const uploadParams = {
        public_id: newPublicIdBase,
        timestamp: String(uploadTimestamp),
        type: "authenticated",
      };
      const uploadSignature = signCloudinaryParams(uploadParams, apiSecret);
      const uploadBody = new URLSearchParams({
        file: url,
        public_id: newPublicIdBase,
        timestamp: String(uploadTimestamp),
        type: "authenticated",
        api_key: apiKey,
        signature: uploadSignature,
      });
      const uploadResponse = await fetchImpl(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: uploadBody.toString(),
      });
      if (!uploadResponse.ok) {
        throw new Error(`Cloudinary private upload failed (${uploadResponse.status}).`);
      }
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploaded?.public_id) {
        throw new Error("Cloudinary private upload returned no public id.");
      }
      const oldExtension = oldAsset.publicIdWithExt.match(/\.([A-Za-z0-9]+)$/)?.[1];
      const format = uploaded.format || oldExtension || "jpg";
      const publicIdWithExt = `${uploaded.public_id}.${format}`;
      const signedUrl = buildSignedPrivateImageUrl(publicIdWithExt, cloudName, apiSecret);

      // Verify the new private image before removing the old public copy.
      const verifyResponse = await fetchImpl(signedUrl, { method: "GET" });
      if (!verifyResponse.ok) {
        throw new Error(`Private image verification failed (${verifyResponse.status}).`);
      }

      const oldPublicId = oldAsset.publicIdWithExt.replace(/\.[A-Za-z0-9]+$/, "");
      const destroyTimestamp = now();
      const destroyParams = {
        public_id: oldPublicId,
        timestamp: String(destroyTimestamp),
        type: "upload",
      };
      const destroySignature = signCloudinaryParams(destroyParams, apiSecret);
      const destroyBody = new URLSearchParams({
        public_id: oldPublicId,
        timestamp: String(destroyTimestamp),
        type: "upload",
        api_key: apiKey,
        signature: destroySignature,
      });
      const destroyResponse = await fetchImpl(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: destroyBody.toString(),
      });
      const destroyed = await destroyResponse.json().catch(() => ({}));
      if (!destroyResponse.ok || !["ok", "not found"].includes(destroyed?.result)) {
        throw new Error(`Old public image could not be destroyed (${destroyResponse.status}).`);
      }

      return {
        url: signedUrl,
        publicId: publicIdWithExt,
        destroyedOld: destroyed.result === "ok",
      };
    },
  };
};

/**
 * Run the cleanup. In dry-run mode nothing is written and no remote API is called.
 * In execute mode the backup is written before any Cloudinary or Firestore write.
 */
export const runCleanup = async ({
  db,
  cloudinary,
  backupPath = null,
  execute = false,
  projectId = "unknown",
  logger = console,
  fsImpl = fs,
}) => {
  const plans = [];
  let scanned = 0;
  for (const collection of Object.keys(COLLECTION_CONFIGS)) {
    const snapshot = await db.collection(collection).get();
    for (const docSnap of snapshot.docs) {
      scanned += 1;
      const data = docSnap.data() || {};
      const plan = planDocumentCleanup(collection, docSnap.id, data, {
        cloudName: cloudinary?.cloudName || process.env.CLOUDINARY_CLOUD_NAME || "dlsddhj4m",
      });
      if (plan) plans.push(plan);
    }
  }

  const fieldsToRemove = plans.reduce((total, plan) => total + plan.removedFields.length, 0);
  const imagesToMigrate = plans.reduce((total, plan) => total + plan.images.length, 0);
  const warnings = plans.flatMap((plan) => plan.warnings);

  if (!execute) {
    return {
      dryRun: true,
      scanned,
      docsToClean: plans.length,
      fieldsToRemove,
      imagesToMigrate,
      cleaned: 0,
      fieldsRemoved: 0,
      imagesMigrated: 0,
      backupPath: null,
      warnings,
      errors: [],
    };
  }

  if (!backupPath) {
    throw new Error("A new --backup <path> is required with --execute.");
  }

  const backupPayload = {
    version: 1,
    tool: "cleanup-legacy-sensitive-data",
    createdAt: new Date().toISOString(),
    projectId,
    documents: plans.map((plan) => ({
      collection: plan.collection,
      docId: plan.docId,
      path: `${plan.collection}/${plan.docId}`,
      original: serializeForBackup(plan.data),
      plannedRemovedFields: plan.removedFields,
      plannedImages: plan.images.map((image) => ({
        field: image.field,
        url: image.url,
        ownerUid: image.ownerUid,
        publicIdBase: image.publicIdBase,
      })),
    })),
  };
  await writeBackupFile(backupPath, backupPayload, fsImpl);
  logger.log?.(`Backup written before cleanup: ${backupPath}`);

  const summary = {
    dryRun: false,
    scanned,
    docsToClean: plans.length,
    fieldsToRemove,
    imagesToMigrate,
    cleaned: 0,
    fieldsRemoved: 0,
    imagesMigrated: 0,
    backupPath,
    warnings,
    errors: [],
  };

  for (const plan of plans) {
    try {
      const privateFields = { ...plan.privateFields };
      let migratedCount = 0;

      for (const image of plan.images) {
        if (!image.ownerUid) {
          throw new Error(`Missing account owner for ${plan.collection}/${plan.docId}.${image.field}.`);
        }
        if (!cloudinary?.protectLegacyImage) {
          throw new Error("Cloudinary adapter is not available.");
        }
        const protectedImage = await cloudinary.protectLegacyImage({
          url: image.url,
          ownerUid: image.ownerUid,
          publicIdBase: image.publicIdBase,
        });
        privateFields[image.target.urlField] = protectedImage.url;
        if (image.target.publicIdField) {
          privateFields[image.target.publicIdField] = protectedImage.publicId;
        }
        migratedCount += 1;
      }

      const now = new Date();
      privateFields.updatedAt = now;
      privateFields.legacySensitiveCleanupAt = now;

      const deleteMap = {};
      for (const field of plan.removedFields) {
        deleteMap[field] = db.deleteValue;
      }

      const privatePath = `${plan.collection}/${plan.docId}/private/${plan.privateDocId}`;
      const publicPath = `${plan.collection}/${plan.docId}`;
      const batch = db.batch();
      batch.set(db.doc(privatePath), privateFields, { merge: true });
      batch.update(db.doc(publicPath), deleteMap);
      await batch.commit();

      summary.cleaned += 1;
      summary.fieldsRemoved += plan.removedFields.length;
      summary.imagesMigrated += migratedCount;
    } catch (error) {
      const message = `${plan.collection}/${plan.docId}: ${error?.message || String(error)}`;
      summary.errors.push(message);
      logger.error?.(`Cleanup failed: ${message}`);
    }
  }

  return summary;
};

const parseArgs = (argv) => {
  const args = {
    execute: false,
    backup: null,
    project: process.env.FIREBASE_PROJECT_ID || null,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "dlsddhj4m",
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--execute") args.execute = true;
    else if (arg === "--backup") args.backup = argv[++i] || null;
    else if (arg === "--project") args.project = argv[++i] || null;
    else if (arg === "--cloud-name") args.cloudName = argv[++i] || null;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
};

const usage = `Usage:
  node scripts/cleanup-legacy-sensitive-data.mjs [--project <id>] [--cloud-name <name>]
  node scripts/cleanup-legacy-sensitive-data.mjs --execute --backup <new-file.json> [--project <id>]

Default mode is a dry run. --execute requires a new backup file path.
Required environment for production: Firebase Admin credentials
(GOOGLE_APPLICATION_CREDENTIALS), CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.`;

const loadAdmin = () => {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const requireFromFunctions = createRequire(path.resolve(scriptDir, "../functions/package.json"));
  return requireFromFunctions("firebase-admin");
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage);
    return;
  }
  const admin = loadAdmin();
  if (!admin.apps.length) {
    admin.initializeApp(args.project ? { projectId: args.project } : undefined);
  }
  const firestore = admin.firestore();
  const db = {
    collection: (name) => firestore.collection(name),
    doc: (docPath) => firestore.doc(docPath),
    batch: () => firestore.batch(),
    deleteValue: admin.firestore.FieldValue.delete(),
  };
  const cloudinary = createCloudinaryAdapter({ cloudName: args.cloudName || undefined });
  const summary = await runCleanup({
    db,
    cloudinary,
    backupPath: args.backup,
    execute: args.execute,
    projectId: args.project || "default",
  });
  console.log(JSON.stringify(summary, null, 2));
  if (summary.errors.length > 0) process.exitCode = 1;
};

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error?.message || String(error));
    process.exitCode = 1;
  });
}
