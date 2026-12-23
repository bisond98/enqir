import * as crypto from "crypto";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export type CloudinaryAssetType = "authenticated" | "upload";

export interface CloudinaryAssetRef {
  publicIdWithExt: string;
  type: CloudinaryAssetType;
}

type EnvLike = Record<string, string | undefined>;
type FetchLike = typeof fetch;

export const getCloudinaryConfig = (env: EnvLike = process.env): CloudinaryConfig => ({
  cloudName: env.CLOUDINARY_CLOUD_NAME || "dlsddhj4m",
  apiKey: env.CLOUDINARY_API_KEY || "",
  apiSecret: env.CLOUDINARY_API_SECRET || "",
});

export const sha1Hex = (value: string): string =>
  crypto.createHash("sha1").update(value).digest("hex");

export const signCloudinaryParams = (params: Record<string, string>, apiSecret: string): string => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1Hex(toSign + apiSecret);
};

/** Build a time-limited signed download URL for an authenticated (private) Cloudinary image. */
export const buildTimeLimitedPrivateImageUrl = (
  publicIdWithExt: string,
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  options: { now?: number; expiresAt?: number } = {}
): string => {
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const expiresAt = options.expiresAt ?? now + 300;
  const extMatch = publicIdWithExt.match(/\.([A-Za-z0-9]+)$/);
  const format = extMatch ? extMatch[1] : "jpg";
  const publicId = extMatch ? publicIdWithExt.slice(0, -extMatch[0].length) : publicIdWithExt;
  const params: Record<string, string> = {
    public_id: publicId,
    format,
    type: "authenticated",
    timestamp: String(now),
    expires_at: String(expiresAt),
  };
  const signature = signCloudinaryParams(params, apiSecret);
  const query = new URLSearchParams({
    ...params,
    signature,
    api_key: apiKey,
  });
  return `https://api.cloudinary.com/v1_1/${cloudName}/image/download?${query.toString()}`;
};

/** Build a signed delivery URL for an authenticated (private) Cloudinary image. */
export const buildSignedPrivateImageUrl = (
  publicIdWithExt: string,
  cloudName: string,
  apiSecret: string
): string => {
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

export const isValidPrivatePublicId = (publicId: unknown): publicId is string =>
  typeof publicId === "string" &&
  publicId.length > 0 &&
  publicId.length <= 300 &&
  !publicId.startsWith("/") &&
  !publicId.includes("..") &&
  !publicId.includes("//") &&
  /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(publicId);

export const buildPrivateUploadPayload = (
  uid: string,
  config: CloudinaryConfig,
  timestamp: number
) => {
  const folder = `id-verification/${uid}`;
  const params: Record<string, string> = {
    allowed_formats: "jpg,jpeg,png,webp,pdf",
    folder,
    max_file_size: "10485760",
    timestamp: String(timestamp),
    type: "authenticated",
  };
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    signature: signCloudinaryParams(params, config.apiSecret),
    folder,
    type: "authenticated",
    allowedFormats: params.allowed_formats,
    maxFileSize: params.max_file_size,
  };
};

export const parseCloudinaryAssetUrl = (
  value: unknown,
  cloudName?: string
): CloudinaryAssetRef | null => {
  if (typeof value !== "string" || !value.trim()) return null;
  const match = value.match(
    /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/(upload|authenticated)\/(?:s--[^/]+--\/)?(?:v\d+\/)?([^?#]+)/
  );
  if (!match) return null;
  const [, hostCloud, deliveryType, rawPublicId] = match;
  if (cloudName && hostCloud !== cloudName) return null;
  let publicIdWithExt: string;
  try {
    publicIdWithExt = decodeURIComponent(rawPublicId).replace(/^\/+/, "");
  } catch {
    publicIdWithExt = rawPublicId.replace(/^\/+/, "");
  }
  if (!publicIdWithExt || !isValidPrivatePublicId(publicIdWithExt)) return null;
  return {
    publicIdWithExt,
    type: deliveryType === "authenticated" ? "authenticated" : "upload",
  };
};

/**
 * Collect every Cloudinary ID/image stored in a profile or identity record.
 * Handles both new private records and legacy public records.
 */
export const extractCloudinaryAssetsFromRecord = (
  data: unknown,
  cloudName?: string
): CloudinaryAssetRef[] => {
  if (!data || typeof data !== "object") return [];
  const record = data as Record<string, unknown>;
  const assets: CloudinaryAssetRef[] = [];
  const add = (asset: CloudinaryAssetRef | null) => {
    if (!asset) return;
    if (!assets.some((a) => a.type === asset.type && a.publicIdWithExt === asset.publicIdWithExt)) {
      assets.push(asset);
    }
  };

  const publicIdFields = [
    "frontImagePublicId",
    "backImagePublicId",
    "govIdPublicId",
    "idFrontImagePublicId",
    "idBackImagePublicId",
    "governmentIdFrontPublicId",
    "governmentIdBackPublicId",
  ];
  for (const field of publicIdFields) {
    const value = record[field];
    if (typeof value === "string" && value.startsWith("id-verification/") && isValidPrivatePublicId(value)) {
      add({ publicIdWithExt: value, type: "authenticated" });
    }
  }

  const urlFields = [
    "frontImageUrl",
    "backImageUrl",
    "govIdUrl",
    "idFrontImage",
    "idBackImage",
    "governmentIdFront",
    "governmentIdBack",
  ];
  for (const field of urlFields) {
    add(parseCloudinaryAssetUrl(record[field], cloudName));
  }

  return assets;
};

const publicIdWithoutExtension = (publicIdWithExt: string): string =>
  publicIdWithExt.replace(/\.[A-Za-z0-9]+$/, "");

export const buildDestroyRequest = (
  asset: CloudinaryAssetRef,
  config: CloudinaryConfig,
  timestamp: number
): { url: string; body: string; params: Record<string, string> } => {
  const params: Record<string, string> = {
    public_id: publicIdWithoutExtension(asset.publicIdWithExt),
    timestamp: String(timestamp),
    type: asset.type,
  };
  const signature = signCloudinaryParams(params, config.apiSecret);
  const body = new URLSearchParams({
    public_id: params.public_id,
    timestamp: params.timestamp,
    type: params.type,
    api_key: config.apiKey,
    signature,
  });
  return {
    url: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
    body: body.toString(),
    params,
  };
};

/**
 * Destroy one Cloudinary asset. Throws if Cloudinary is not configured or the
 * request fails. Missing assets are treated as already removed.
 */
export const destroyCloudinaryAsset = async (
  asset: CloudinaryAssetRef,
  config: CloudinaryConfig,
  options: { fetchImpl?: FetchLike; timestamp?: number } = {}
): Promise<{ destroyed: boolean; alreadyMissing: boolean }> => {
  if (!config.apiKey || !config.apiSecret) {
    throw new Error("Cloudinary credentials are not configured");
  }
  const fetchImpl = options.fetchImpl || fetch;
  const timestamp = options.timestamp ?? Math.floor(Date.now() / 1000);
  const { url, body } = buildDestroyRequest(asset, config, timestamp);
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Cloudinary destroy failed (${response.status})`);
  }
  if (data?.result === "ok") return { destroyed: true, alreadyMissing: false };
  if (data?.result === "not found") return { destroyed: false, alreadyMissing: true };
  throw new Error(`Cloudinary destroy returned: ${String(data?.result || "unknown")}`);
};

export const destroyCloudinaryAssetWithFallback = async (
  asset: CloudinaryAssetRef,
  config: CloudinaryConfig,
  options: { fetchImpl?: FetchLike; timestamp?: number } = {}
): Promise<{ destroyed: boolean; alreadyMissing: boolean }> => {
  const first = await destroyCloudinaryAsset(asset, config, options);
  if (first.destroyed) return first;
  const alternateType: CloudinaryAssetType =
    asset.type === "authenticated" ? "upload" : "authenticated";
  const second = await destroyCloudinaryAsset(
    { ...asset, type: alternateType },
    config,
    options
  );
  if (second.destroyed) return second;
  return { destroyed: false, alreadyMissing: true };
};
