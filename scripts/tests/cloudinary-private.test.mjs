import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  buildDestroyRequest,
  buildPrivateUploadPayload,
  buildSignedPrivateImageUrl,
  buildTimeLimitedPrivateImageUrl,
  destroyCloudinaryAsset,
  destroyCloudinaryAssetWithFallback,
  extractCloudinaryAssetsFromRecord,
  getCloudinaryConfig,
  isValidPrivatePublicId,
  parseCloudinaryAssetUrl,
  signCloudinaryParams,
} from "../../functions/lib/cloudinaryPrivate.js";

const config = {
  cloudName: "demo-cloud",
  apiKey: "key",
  apiSecret: "secret",
};

test("private upload payload signs only allowed private upload parameters", () => {
  const payload = buildPrivateUploadPayload("user1", config, 1700000000);
  assert.equal(payload.folder, "id-verification/user1");
  assert.equal(payload.type, "authenticated");
  assert.equal(payload.cloudName, "demo-cloud");
  assert.equal(payload.apiKey, "key");
  const expected = signCloudinaryParams({
    allowed_formats: "jpg,jpeg,png,webp,pdf",
    folder: "id-verification/user1",
    max_file_size: "10485760",
    timestamp: "1700000000",
    type: "authenticated",
  }, "secret");
  assert.equal(payload.signature, expected);
});

test("signed private image URL uses the Cloudinary authenticated signature format", () => {
  const publicId = "id-verification/user1/demo.jpg";
  const url = buildSignedPrivateImageUrl(publicId, "demo-cloud", "secret");
  const expectedSig = crypto.createHash("sha1").update(publicId + "secret").digest("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "").slice(0, 8);
  assert.equal(url, `https://res.cloudinary.com/demo-cloud/image/authenticated/s--${expectedSig}--/${publicId}`);
});

test("time-limited private image URL uses authenticated download endpoint and expiry signature", () => {
  const url = buildTimeLimitedPrivateImageUrl(
    "id-verification/user1/demo.jpg",
    "demo-cloud",
    "key",
    "secret",
    { now: 1700000000, expiresAt: 1700000300 }
  );
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, "https://api.cloudinary.com/v1_1/demo-cloud/image/download");
  assert.equal(parsed.searchParams.get("public_id"), "id-verification/user1/demo");
  assert.equal(parsed.searchParams.get("format"), "jpg");
  assert.equal(parsed.searchParams.get("type"), "authenticated");
  assert.equal(parsed.searchParams.get("timestamp"), "1700000000");
  assert.equal(parsed.searchParams.get("expires_at"), "1700000300");
  assert.equal(parsed.searchParams.get("api_key"), "key");
  assert.equal(
    parsed.searchParams.get("signature"),
    signCloudinaryParams({
      expires_at: "1700000300",
      format: "jpg",
      public_id: "id-verification/user1/demo",
      timestamp: "1700000000",
      type: "authenticated",
    }, "secret")
  );
});

test("public id validation blocks traversal and malformed values", () => {
  assert.equal(isValidPrivatePublicId("id-verification/user1/a.jpg"), true);
  assert.equal(isValidPrivatePublicId("../other/a.jpg"), false);
  assert.equal(isValidPrivatePublicId("/id-verification/a.jpg"), false);
  assert.equal(isValidPrivatePublicId("id-verification//a.jpg"), false);
  assert.equal(isValidPrivatePublicId(""), false);
  assert.equal(isValidPrivatePublicId(123), false);
});

test("asset extraction covers legacy public URLs and new private ids", () => {
  const legacyUrl = "https://res.cloudinary.com/demo-cloud/image/upload/v123/id-verification/old-id.jpg";
  const signedUrl = "https://res.cloudinary.com/demo-cloud/image/authenticated/s--abc12345--/id-verification/user1/new.png";
  assert.deepEqual(parseCloudinaryAssetUrl(legacyUrl, "demo-cloud"), {
    publicIdWithExt: "id-verification/old-id.jpg",
    type: "upload",
  });
  assert.deepEqual(parseCloudinaryAssetUrl(signedUrl, "demo-cloud"), {
    publicIdWithExt: "id-verification/user1/new.png",
    type: "authenticated",
  });
  const assets = extractCloudinaryAssetsFromRecord({
    frontImagePublicId: "id-verification/user1/front.jpg",
    backImagePublicId: "id-verification/user1/back.jpg",
    govIdUrl: legacyUrl,
    frontImageUrl: signedUrl,
  }, "demo-cloud");
  assert.equal(assets.length, 4);
  assert.ok(assets.some((a) => a.type === "upload" && a.publicIdWithExt === "id-verification/old-id.jpg"));
  assert.ok(assets.some((a) => a.type === "authenticated" && a.publicIdWithExt === "id-verification/user1/new.png"));
});

test("destroy request strips extension, includes type, and has a valid signature", () => {
  const req = buildDestroyRequest(
    { publicIdWithExt: "id-verification/user1/photo.jpg", type: "authenticated" },
    config,
    1700000000
  );
  assert.equal(req.params.public_id, "id-verification/user1/photo");
  assert.equal(req.params.type, "authenticated");
  const form = new URLSearchParams(req.body);
  assert.equal(form.get("type"), "authenticated");
  assert.equal(form.get("api_key"), "key");
  assert.equal(form.get("signature"), signCloudinaryParams(req.params, "secret"));
});

test("destroyCloudinaryAsset succeeds, handles missing assets, and rejects errors", async () => {
  const calls = [];
  const fetchOk = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ result: "ok" }) };
  };
  const asset = { publicIdWithExt: "id-verification/user1/a.jpg", type: "authenticated" };
  const ok = await destroyCloudinaryAsset(asset, config, { fetchImpl: fetchOk, timestamp: 1700000000 });
  assert.deepEqual(ok, { destroyed: true, alreadyMissing: false });
  assert.equal(calls[0].url, "https://api.cloudinary.com/v1_1/demo-cloud/image/destroy");
  assert.match(calls[0].init.body, /type=authenticated/);
  assert.match(calls[0].init.body, /public_id=id-verification%2Fuser1%2Fa/);

  const missing = await destroyCloudinaryAsset(asset, config, {
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ result: "not found" }) }),
  });
  assert.deepEqual(missing, { destroyed: false, alreadyMissing: true });

  await assert.rejects(
    () => destroyCloudinaryAsset(asset, config, {
      fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    }),
    /Cloudinary destroy failed/
  );
  await assert.rejects(
    () => destroyCloudinaryAsset(asset, { ...config, apiKey: "" }, { fetchImpl: fetchOk }),
    /not configured/
  );
});

test("destroy fallback checks both authenticated and upload asset types", async () => {
  const types = [];
  const fetchImpl = async (_url, init) => {
    const body = new URLSearchParams(String(init.body));
    types.push(body.get("type"));
    return {
      ok: true,
      status: 200,
      json: async () => ({ result: body.get("type") === "upload" ? "ok" : "not found" }),
    };
  };
  const result = await destroyCloudinaryAssetWithFallback(
    { publicIdWithExt: "id-verification/user1/a.jpg", type: "authenticated" },
    config,
    { fetchImpl, timestamp: 1700000000 }
  );
  assert.deepEqual(result, { destroyed: true, alreadyMissing: false });
  assert.deepEqual(types, ["authenticated", "upload"]);
});

test("config reads environment names and defaults", () => {
  assert.deepEqual(getCloudinaryConfig({}), {
    cloudName: "dlsddhj4m",
    apiKey: "",
    apiSecret: "",
  });
  assert.deepEqual(getCloudinaryConfig({
    CLOUDINARY_CLOUD_NAME: "c",
    CLOUDINARY_API_KEY: "k",
    CLOUDINARY_API_SECRET: "s",
  }), { cloudName: "c", apiKey: "k", apiSecret: "s" });
});
