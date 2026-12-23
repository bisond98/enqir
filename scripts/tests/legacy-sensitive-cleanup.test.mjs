import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  COLLECTION_CONFIGS,
  buildSignedPrivateImageUrl,
  createCloudinaryAdapter,
  runCleanup,
  signCloudinaryParams,
} from "../cleanup-legacy-sensitive-data.mjs";

const DELETE_TOKEN = Symbol("delete");

const clone = (value) => structuredClone(value);

class FakeDb {
  constructor(seed) {
    this.docs = new Map();
    for (const [collection, docs] of Object.entries(seed)) {
      for (const [id, data] of Object.entries(docs)) {
        this.docs.set(`${collection}/${id}`, clone(data));
      }
    }
    this.deleteValue = DELETE_TOKEN;
    this.commitCount = 0;
  }

  collection(name) {
    return {
      get: async () => {
        const prefix = `${name}/`;
        const docs = [];
        for (const [docPath, data] of this.docs.entries()) {
          if (!docPath.startsWith(prefix)) continue;
          const rest = docPath.slice(prefix.length);
          if (rest.includes("/")) continue;
          docs.push({ id: rest, data: () => clone(data) });
        }
        return { docs };
      },
    };
  }

  doc(docPath) {
    return { path: docPath };
  }

  batch() {
    const operations = [];
    return {
      set: (ref, data, options = {}) => {
        operations.push({ type: "set", path: ref.path, data: clone(data), merge: options.merge === true });
      },
      update: (ref, data) => {
        operations.push({ type: "update", path: ref.path, data: { ...data } });
      },
      commit: async () => {
        for (const operation of operations) {
          if (operation.type === "set") {
            if (operation.merge) {
              this.docs.set(operation.path, { ...(this.docs.get(operation.path) || {}), ...operation.data });
            } else {
              this.docs.set(operation.path, operation.data);
            }
          } else {
            const existing = { ...(this.docs.get(operation.path) || {}) };
            for (const [key, value] of Object.entries(operation.data)) {
              if (value === DELETE_TOKEN) delete existing[key];
              else existing[key] = value;
            }
            this.docs.set(operation.path, existing);
          }
        }
        this.commitCount += 1;
      },
    };
  }

  get(docPath) {
    return clone(this.docs.get(docPath));
  }
}

const makeCloudinary = () => {
  const calls = { upload: [], verify: [], destroy: [] };
  const adapter = createCloudinaryAdapter({
    cloudName: "demo-cloud",
    apiKey: "key",
    apiSecret: "secret",
    now: () => 1700000000,
    fetchImpl: async (url, init = {}) => {
      if (url.endsWith("/image/upload")) {
        calls.upload.push(String(init.body));
        const body = new URLSearchParams(String(init.body));
        return {
          ok: true,
          status: 200,
          json: async () => ({
            public_id: body.get("public_id"),
            format: "jpg",
          }),
        };
      }
      if (url.includes("/image/authenticated/")) {
        calls.verify.push(url);
        return { ok: true, status: 200, json: async () => ({}) };
      }
      if (url.endsWith("/image/destroy")) {
        calls.destroy.push(String(init.body));
        return { ok: true, status: 200, json: async () => ({ result: "ok" }) };
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });
  return { adapter, calls };
};

const seedLegacyDummyData = () => ({
  enquiries: {
    dummy1: {
      title: "Need good quality mattress urgently",
      isDummyEnquiry: true,
      userId: "user1",
      userName: "Admin User",
      userEmail: "dummy-buyer@example.com",
      mobileNumber: "9876543210",
      status: "live",
      views: 12,
    },
    real1: {
      title: "Real enquiry",
      userId: "user1",
      status: "live",
    },
  },
  sellerSubmissions: {
    dummySub1: {
      enquiryId: "dummy1",
      sellerId: "user1",
      sellerName: "Test Seller 1",
      sellerEmail: "seller1@test.com",
      govIdType: "Aadhar",
      govIdNumber: "XXXX-XXXX-1000",
      govIdUrl: "https://res.cloudinary.com/demo-cloud/image/upload/v123/id-verification/old-id.jpg",
      govIdFileName: "id.jpg",
      mobileNumber: "9999999999",
      status: "approved",
      title: "Response",
    },
  },
  userProfiles: {
    user1: {
      fullName: "Test User",
      verificationStatus: "pending",
      phone: "8888888888",
      countryCode: "+91",
      idType: "Aadhar",
      idNumber: "123412341234",
      frontImageUrl: "https://res.cloudinary.com/demo-cloud/image/upload/v123/id-verification/old-profile.jpg",
      frontImagePublicId: "id-verification/old-profile",
      isProfileVerified: false,
    },
  },
  sell_listings: {
    listing1: {
      title: "Bike",
      sellerId: "user2",
      mobileNumber: "7777777777",
      phoneNumber: "7777777777",
      email: "seller2@example.com",
      price: 50000,
      status: "active",
    },
  },
  users: {
    user1: {
      uid: "user1",
      displayName: "Test User",
      email: "user1@example.com",
      phoneNumber: "+919876543210",
      createdAt: "2026-01-01",
    },
  },
});

test("Cloudinary signing and signed URL use stable SHA-1 values", () => {
  const params = {
    public_id: "id-verification/user1/legacy-1-govIdUrl",
    timestamp: "1700000000",
    type: "authenticated",
  };
  const expected = signCloudinaryParams(params, "secret");
  assert.equal(expected, "72986afd3a13c6e38f84be777c458981d30c7581");
  const url = buildSignedPrivateImageUrl("id-verification/user1/photo.jpg", "demo-cloud", "secret");
  assert.match(url, /^https:\/\/res\.cloudinary\.com\/demo-cloud\/image\/authenticated\/s--[A-Za-z0-9_-]{8}--\/id-verification\/user1\/photo\.jpg$/);
});

test("dry run makes no backup, Firestore write or Cloudinary call", async () => {
  const db = new FakeDb(seedLegacyDummyData());
  const { adapter, calls } = makeCloudinary();
  const summary = await runCleanup({ db, cloudinary: adapter, execute: false });

  assert.equal(summary.dryRun, true);
  assert.equal(summary.docsToClean, 5);
  assert.equal(summary.imagesToMigrate, 2);
  assert.equal(summary.cleaned, 0);
  assert.equal(db.commitCount, 0);
  assert.equal(calls.upload.length, 0);
  assert.equal(calls.verify.length, 0);
  assert.equal(calls.destroy.length, 0);
  assert.equal(db.get("enquiries/dummy1").userEmail, "dummy-buyer@example.com");
});

test("execute writes backup first, moves sensitive data, and protects old images", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "enqir-cleanup-test-"));
  const backupPath = path.join(tempDir, "backup.json");
  const db = new FakeDb(seedLegacyDummyData());
  const { adapter, calls } = makeCloudinary();
  const oldEnquiry = clone(db.get("enquiries/dummy1"));

  const summary = await runCleanup({
    db,
    cloudinary: adapter,
    backupPath,
    execute: true,
    projectId: "demo-project",
    logger: { log() {}, error() {} },
  });

  assert.equal(summary.errors.length, 0);
  assert.equal(summary.cleaned, 5);
  assert.equal(summary.imagesMigrated, 2);
  assert.equal(summary.fieldsRemoved, 19);
  assert.equal(await fs.readFile(backupPath, "utf8").then((text) => JSON.parse(text).documents.length), 5);
  const backup = JSON.parse(await fs.readFile(backupPath, "utf8"));
  const backedUpEnquiry = backup.documents.find((doc) => doc.path === "enquiries/dummy1");
  assert.equal(backedUpEnquiry.original.userEmail, oldEnquiry.userEmail);
  assert.equal(backedUpEnquiry.original.mobileNumber, oldEnquiry.mobileNumber);
  assert.equal((await fs.stat(backupPath)).mode & 0o777, 0o600);

  const enquiry = db.get("enquiries/dummy1");
  assert.equal(enquiry.userEmail, undefined);
  assert.equal(enquiry.mobileNumber, undefined);
  assert.equal(enquiry.title, oldEnquiry.title);
  assert.equal(enquiry.views, 12);
  assert.equal(enquiry.isDummyEnquiry, true);
  assert.equal(db.get("enquiries/dummy1/private/contact").userEmail, "dummy-buyer@example.com");
  assert.equal(db.get("enquiries/dummy1/private/contact").mobileNumber, "9876543210");

  const submission = db.get("sellerSubmissions/dummySub1");
  assert.equal(submission.sellerEmail, undefined);
  assert.equal(submission.govIdNumber, undefined);
  assert.equal(submission.govIdUrl, undefined);
  assert.equal(submission.mobileNumber, undefined);
  assert.equal(submission.title, "Response");
  const submissionPrivate = db.get("sellerSubmissions/dummySub1/private/identity");
  assert.equal(submissionPrivate.sellerEmail, "seller1@test.com");
  assert.equal(submissionPrivate.govIdNumber, "XXXX-XXXX-1000");
  assert.equal(submissionPrivate.mobileNumber, "9999999999");
  assert.match(submissionPrivate.govIdUrl, /\/image\/authenticated\//);
  assert.match(submissionPrivate.govIdPublicId, /^id-verification\/user1\/legacy-dummySub1-govIdUrl\.jpg$/);

  const profile = db.get("userProfiles/user1");
  assert.equal(profile.phone, undefined);
  assert.equal(profile.idNumber, undefined);
  assert.equal(profile.frontImageUrl, undefined);
  assert.equal(profile.frontImagePublicId, undefined);
  assert.equal(profile.fullName, "Test User");
  const profilePrivate = db.get("userProfiles/user1/private/profile");
  assert.equal(profilePrivate.phone, "8888888888");
  assert.equal(profilePrivate.idNumber, "123412341234");
  assert.match(profilePrivate.frontImageUrl, /\/image\/authenticated\//);
  assert.match(profilePrivate.frontImagePublicId, /^id-verification\/user1\/legacy-user1-frontImageUrl\.jpg$/);

  const listing = db.get("sell_listings/listing1");
  assert.equal(listing.mobileNumber, undefined);
  assert.equal(listing.phoneNumber, undefined);
  assert.equal(listing.email, undefined);
  assert.equal(listing.title, "Bike");
  assert.equal(db.get("sell_listings/listing1/private/contact").mobileNumber, "7777777777");

  const user = db.get("users/user1");
  assert.equal(user.email, undefined);
  assert.equal(user.phoneNumber, undefined);
  assert.equal(user.displayName, "Test User");
  assert.equal(db.get("users/user1/private/contact").phoneNumber, "+919876543210");

  // Upload + verify + destroy for both old public images.
  assert.equal(calls.upload.length, 2);
  assert.equal(calls.verify.length, 2);
  assert.equal(calls.destroy.length, 2);
  assert.ok(calls.upload.every((body) => body.includes("type=authenticated")));

  // A second run finds nothing to clean.
  const second = await runCleanup({ db, cloudinary: adapter, execute: false });
  assert.equal(second.docsToClean, 0);
  assert.equal(second.fieldsToRemove, 0);
  assert.equal(second.imagesToMigrate, 0);
});

test("cleanup skips a document when old image migration fails", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "enqir-cleanup-fail-"));
  const backupPath = path.join(tempDir, "backup.json");
  const db = new FakeDb(seedLegacyDummyData());
  const failingCloudinary = createCloudinaryAdapter({
    cloudName: "demo-cloud",
    apiKey: "key",
    apiSecret: "secret",
    now: () => 1700000000,
    fetchImpl: async (url) => {
      if (url.endsWith("/image/upload")) {
        return { ok: false, status: 500, json: async () => ({ error: "boom" }) };
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const summary = await runCleanup({
    db,
    cloudinary: failingCloudinary,
    backupPath,
    execute: true,
    projectId: "demo-project",
    logger: { log() {}, error() {} },
  });

  assert.ok(summary.errors.some((message) => message.includes("sellerSubmissions/dummySub1")));
  assert.ok(summary.errors.some((message) => message.includes("userProfiles/user1")));
  // Failed docs keep their public fields so no image reference is lost.
  assert.equal(db.get("sellerSubmissions/dummySub1").govIdUrl.includes("res.cloudinary.com"), true);
  assert.equal(db.get("userProfiles/user1").frontImageUrl.includes("res.cloudinary.com"), true);
  // Non-image docs still clean successfully.
  assert.equal(db.get("enquiries/dummy1").userEmail, undefined);
  assert.equal(db.get("users/user1").email, undefined);
});

test("execute refuses to overwrite an existing backup file", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "enqir-cleanup-existing-"));
  const backupPath = path.join(tempDir, "backup.json");
  await fs.writeFile(backupPath, "existing", { mode: 0o600 });
  const db = new FakeDb(seedLegacyDummyData());
  await assert.rejects(
    () => runCleanup({
      db,
      cloudinary: makeCloudinary().adapter,
      backupPath,
      execute: true,
      logger: { log() {}, error() {} },
    }),
    /EEXIST/
  );
  assert.equal(db.commitCount, 0);
});

test("config covers every protected collection and private path", () => {
  for (const name of ["enquiries", "userProfiles", "sellerSubmissions", "sell_listings", "users"]) {
    assert.ok(COLLECTION_CONFIGS[name]);
    assert.ok(COLLECTION_CONFIGS[name].privateDoc);
    assert.ok(COLLECTION_CONFIGS[name].fields.length > 0);
  }
});
