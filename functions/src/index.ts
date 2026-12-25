import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as crypto from "crypto";
import * as sgMail from "@sendgrid/mail";

// Initialize Firebase Admin
admin.initializeApp();

// CORS allowlist. Requests without an Origin header are allowed (they must
// still pass authentication); browser origins must be on the allowlist.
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

const requireAuth = async (
  req: functions.https.Request,
  res: functions.Response
): Promise<admin.auth.DecodedIdToken | null> => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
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

const isValidEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const isAllowedContinueUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const allowedHosts = new Set(["enqir.in", "www.enqir.in"]);
    if (allowedHosts.has(url.hostname)) return url.pathname === "/auth/callback";
    return ALLOWED_ORIGINS.includes(url.origin) && url.pathname === "/auth/callback";
  } catch {
    return false;
  }
};

// Lightweight in-memory rate limiting for the pre-auth email link endpoint.
const emailLinkRate = new Map<string, { count: number; resetAt: number }>();
const EMAIL_LINK_WINDOW_MS = 15 * 60 * 1000;
const EMAIL_LINK_MAX = 5;
const allowEmailLinkRequest = (key: string): boolean => {
  const now = Date.now();
  const entry = emailLinkRate.get(key);
  if (!entry || entry.resetAt <= now) {
    emailLinkRate.set(key, { count: 1, resetAt: now + EMAIL_LINK_WINDOW_MS });
    return true;
  }
  if (entry.count >= EMAIL_LINK_MAX) return false;
  entry.count += 1;
  return true;
};

export { getPrivateContact, getCloudinarySignature, getPrivateImageUrl, deleteUserAccount } from "./security";

// Initialize SendGrid (will be set if API key is configured)
let sendGridInitialized = false;
const initializeSendGrid = (): boolean => {
  if (sendGridInitialized) return true;
  
  try {
    const sendGridApiKey = process.env.SENDGRID_API_KEY;
    if (sendGridApiKey) {
      sgMail.setApiKey(sendGridApiKey);
      sendGridInitialized = true;
      console.log("✅ SendGrid initialized successfully");
      return true;
    } else {
      console.log("⚠️ SendGrid API key not configured - will use Firebase default emails");
      return false;
    }
  } catch (error: any) {
    console.error("❌ Failed to initialize SendGrid:", error.message);
    return false;
  }
};

// Import Razorpay using require (CommonJS)
const Razorpay = require("razorpay");

// Initialize Razorpay lazily (only when needed)
const getRazorpayInstance = (): any => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      console.error("❌ Razorpay credentials not configured in Firebase Functions");
      throw new Error("Razorpay credentials not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in functions/.env");
    }
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    console.log("✅ Razorpay initialized successfully");
    return razorpay;
  } catch (error: any) {
    console.error("❌ Failed to initialize Razorpay:", error.message);
    throw error;
  }
};

// Create Razorpay order
export const createRazorpayOrder = functions.https.onRequest(async (req, res): Promise<void> => {
  if (!applyCors(req, res)) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }

  // Handle preflight request
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  // Only allow POST
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    console.log("📥 Received request body:", JSON.stringify(req.body));
    
    const caller = await requireAuth(req, res);
    if (!caller) return;

    const { amount, currency = "INR", enquiryId, userId, planId } = req.body || {};

    // Validate input
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) {
      console.error("❌ Invalid amount:", amount);
      res.status(400).json({ error: "Invalid amount" });
      return;
    }

    if (typeof enquiryId !== "string" || !enquiryId.trim() || enquiryId.length > 200
      || typeof userId !== "string" || !userId.trim() || userId.length > 200
      || typeof planId !== "string" || !planId.trim() || planId.length > 100) {
      res.status(400).json({ error: "Missing or invalid required fields" });
      return;
    }

    if (userId !== caller.uid) {
      res.status(403).json({ error: "Authenticated user does not match userId" });
      return;
    }

    // Server-side plan pricing (mirror of src/config/paymentPlans.ts).
    // Premium fee: ₹10 (1000 paise) up to ₹10,00,000, ₹20 (2000 paise) above.
    const PLAN_PRICES_PAISE: Record<string, number[]> = { premium: [1000, 2000] };
    if (!PLAN_PRICES_PAISE[planId] || !PLAN_PRICES_PAISE[planId].includes(amount)) {
      res.status(400).json({ error: "Invalid plan or amount" });
      return;
    }
    if (currency !== "INR") {
      res.status(400).json({ error: "Invalid currency" });
      return;
    }

    console.log("✅ Input validation passed:", { amount, currency, enquiryId, userId, planId });

    // Create order options
    // Receipt must be max 40 characters - use short hash of enquiryId + timestamp
    const timestamp = Date.now().toString().slice(-8); // Last 8 digits of timestamp
    const shortEnquiryId = enquiryId.length > 20 ? enquiryId.slice(-20) : enquiryId; // Last 20 chars if too long
    const receipt = `r_${shortEnquiryId}_${timestamp}`.slice(0, 40); // Max 40 chars
    
    const options = {
      amount: amount, // Amount in paise (already converted in frontend)
      currency,
      receipt: receipt,
      notes: {
        enquiryId,
        userId,
        planId,
      },
    };

    console.log("📦 Creating Razorpay order with options:", JSON.stringify(options));

    // Get Razorpay instance and create order
    let razorpay;
    try {
      razorpay = getRazorpayInstance();
      console.log("✅ Razorpay instance obtained");
    } catch (initError: any) {
      console.error("❌ Failed to get Razorpay instance:", initError);
      res.status(500).json({
        error: "Failed to initialize Razorpay",
        details: initError.message,
      });
      return;
    }

    let order;
    try {
      order = await razorpay.orders.create(options);
      console.log("✅ Order created successfully:", order.id);
    } catch (razorpayError: any) {
      console.error("❌ Razorpay API error:", razorpayError);
      console.error("❌ Razorpay error details:", JSON.stringify(razorpayError, null, 2));
      res.status(500).json({
        error: "Failed to create order with Razorpay",
        details: razorpayError.message || "Unknown Razorpay error",
        razorpayError: razorpayError.error || razorpayError.description || razorpayError,
      });
      return;
    }

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error("❌ Unexpected error creating order:", error);
    console.error("❌ Error stack:", error.stack);
    const errorMessage = error.message || "Unknown error";
    const errorDetails = {
      error: "Failed to create order",
      details: errorMessage,
      ...(error.response && { razorpayError: error.response }),
    };
    console.error("❌ Full error details:", JSON.stringify(errorDetails, null, 2));
    res.status(500).json(errorDetails);
  }
});

// Send custom sign-in email link with "enqir.in" branding
export const sendCustomSignInLink = functions.https.onRequest(async (req, res): Promise<void> => {
  if (!applyCors(req, res)) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }

  // Handle preflight request
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  // Only allow POST
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const { email, continueUrl } = req.body || {};

    if (!isValidEmail(email)) {
      res.status(400).json({ error: "A valid email is required" });
      return;
    }

    const callbackUrl = continueUrl || "https://enqir.in/auth/callback";
    if (!isAllowedContinueUrl(callbackUrl)) {
      res.status(400).json({ error: "Invalid continueUrl" });
      return;
    }

    const clientIp = String(req.headers["x-forwarded-for"] || req.ip || "unknown").split(",")[0].trim();
    if (!allowEmailLinkRequest(`email:${email.toLowerCase()}`) || !allowEmailLinkRequest(`ip:${clientIp}`)) {
      res.status(429).json({ error: "Too many sign-in email requests. Please try again later." });
      return;
    }

    // Generate sign-in link using Firebase Admin SDK
    // Note: generateSignInWithEmailLink returns the link string (doesn't send email automatically)
    const actionCodeSettings = {
      url: callbackUrl,
      handleCodeInApp: true,
    };

    let signInLink: string;
    try {
      // Firebase Admin SDK method to generate sign-in link
      signInLink = await admin.auth().generateSignInWithEmailLink(email, actionCodeSettings);
      console.log("✅ Sign-in link generated for:", email);
    } catch (linkError: any) {
      console.error("❌ Error generating sign-in link:", linkError);
      // If link generation fails, fall back to Firebase default email sending
      throw new Error(`Failed to generate sign-in link: ${linkError.message}`);
    }

    // Try to send custom email via SendGrid
    const sendGridAvailable = initializeSendGrid();
    
    if (sendGridAvailable) {
      try {
        // Format current date/time
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
        const timeStr = now.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          timeZone: 'UTC',
          timeZoneName: 'short'
        });

        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Sign in to enqir.in</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #ffffff; border-radius: 8px; padding: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h1 style="color: #1a1a1a; margin-top: 0;">Hello,</h1>
              <p>We received a request to sign in to <strong>enqir.in</strong> using this email address, at ${dateStr} ${timeStr}.</p>
              <p>If you want to sign in with your <strong>${email}</strong> account, click this link:</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${signInLink}" style="display: inline-block; background-color: #007bff; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 5px; font-weight: 600;">Sign in to enqir.in</a>
              </div>
              <p style="color: #666; font-size: 14px;">If you did not request this link, you can safely ignore this email.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
              <p style="color: #999; font-size: 12px; margin-bottom: 0;">Thanks,<br>Your enqir.in team</p>
            </div>
          </body>
          </html>
        `;

        const emailText = `
Hello,

We received a request to sign in to enqir.in using this email address, at ${dateStr} ${timeStr}.

If you want to sign in with your ${email} account, click this link:
${signInLink}

If you did not request this link, you can safely ignore this email.

Thanks,
Your enqir.in team
        `;

        const msg = {
          to: email,
          from: {
            email: 'noreply@enqir.in',
            name: 'enqir.in'
          },
          subject: `Sign in to enqir.in requested at ${dateStr} ${timeStr}`,
          text: emailText,
          html: emailHtml,
        };

        await sgMail.send(msg);
        console.log("✅ Custom email sent via SendGrid to:", email);

    res.json({
      success: true,
      message: "Sign-in email sent",
          sentVia: "sendgrid"
        });
        return;
      } catch (sendGridError: any) {
        console.error("❌ SendGrid error:", sendGridError);
        // Return error so frontend can fall back to Firebase default
        console.log("⚠️ SendGrid failed, returning error for frontend fallback...");
        res.status(500).json({
          success: false,
          error: "SendGrid email failed",
          details: sendGridError.message || "Failed to send email via SendGrid",
          note: "Frontend should fall back to Firebase default email"
        });
        return;
      }
    }

    // If SendGrid is not available, return error so frontend uses Firebase default
    console.log("⚠️ SendGrid not available, returning error for frontend fallback...");
    res.status(500).json({
      success: false,
      error: "SendGrid not configured",
      note: "Frontend should fall back to Firebase default email"
    });
  } catch (error: any) {
    console.error("❌ Error generating sign-in link:", error);
    res.status(500).json({
      success: false,
      error: "Failed to send sign-in email",
      details: error.message,
    });
  }
});

// Verify Razorpay payment
export const verifyRazorpayPayment = functions.https.onRequest(async (req, res): Promise<void> => {
  if (!applyCors(req, res)) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }

  // Handle preflight request
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  // Only allow POST
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const caller = await requireAuth(req, res);
    if (!caller) return;

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      enquiryId,
      userId,
      planId,
      amount,
    } = req.body || {};

    // Validate input
    if (
      typeof razorpay_order_id !== "string" || !razorpay_order_id.trim() || razorpay_order_id.length > 200 ||
      typeof razorpay_payment_id !== "string" || !razorpay_payment_id.trim() || razorpay_payment_id.length > 200 ||
      typeof razorpay_signature !== "string" || !razorpay_signature.trim() || razorpay_signature.length > 200
    ) {
      res.status(400).json({
        success: false,
        error: "Missing payment verification data",
      });
      return;
    }

    if (
      typeof userId !== "string" || !userId.trim() || userId.length > 200 ||
      typeof enquiryId !== "string" || !enquiryId.trim() || enquiryId.length > 200 ||
      typeof planId !== "string" || !planId.trim() || planId.length > 100 ||
      typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0
    ) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid required fields",
      });
      return;
    }

    if (userId !== caller.uid) {
      res.status(403).json({ success: false, error: "Authenticated user does not match userId" });
      return;
    }

    // Get Razorpay key secret from the functions environment
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpayKeySecret) {
      res.status(500).json({
        success: false,
        error: "Razorpay credentials are not configured on the server",
      });
      return;
    }

    // Verify signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generatedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(text)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      console.error("❌ Invalid signature");
      res.status(400).json({
        success: false,
        error: "Invalid payment signature",
      });
      return;
    }

    // ── HARDENING (log-only phase) ─────────────────────────────────────
    // The signature above proves the payment is REAL, but not that it was
    // for the RIGHT plan/amount or by the RIGHT user — the client sends
    // those values and a modified client could lie. Until we've watched
    // these logs for a few days, we only WARN. Flip ENFORCE_PAYMENT_CHECKS
    // to true to make them rejections.
    const ENFORCE_PAYMENT_CHECKS = false;

    // Expected plan pricing (mirror of src/config/paymentPlans.ts)
    const PLAN_PRICES_PASE: Record<string, number[]> = {
      premium: [10 * 100, 20 * 100], // ₹10 up to ₹10,00,000, ₹20 above
    };

    const authHeader = req.headers.authorization || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    let callerUid: string | null = null;
    if (idToken) {
      try {
        const decoded = await admin.auth().verifyIdToken(idToken);
        callerUid = decoded.uid;
      } catch {
        callerUid = null;
      }
    }

    const warnings: string[] = [];

    if (callerUid && callerUid !== userId) {
      warnings.push(`caller-uid-mismatch: token uid ${callerUid} != claimed userId ${userId}`);
    }
    if (!callerUid) {
      warnings.push("no-auth-token: verification request carried no Firebase ID token");
    }

    const expectedPaise = PLAN_PRICES_PASE[planId];
    if (expectedPaise && !expectedPaise.includes(Number(amount))) {
      warnings.push(`amount-mismatch: plan ${planId} should cost ${expectedPaise.join(" or ")} paise but order was ${amount}`);
    }
    if (!expectedPaise) {
      warnings.push(`unknown-plan: planId ${planId} has no server-side price`);
    }

    if (warnings.length > 0) {
      console.warn("⚠️ PAYMENT CHECK WARNINGS (" + (ENFORCE_PAYMENT_CHECKS ? "ENFORCING" : "log-only") + "):", {
        warnings,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        enquiryId,
        userId,
        planId,
        amount,
        callerUid,
      });
      if (ENFORCE_PAYMENT_CHECKS) {
        res.status(400).json({
          success: false,
          error: "Payment verification failed integrity checks",
        });
        return;
      }
    }
    // ── END HARDENING ────────────────────────────────────────────────────

    // Payment verified successfully
    console.log("✅ Payment verified successfully:", {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      enquiryId,
      userId,
      planId,
      amount,
      callerUid,
      warnings: warnings.length > 0 ? warnings : undefined,
    });

    // Here you can add additional logic:
    // - Update database
    // - Send confirmation email
    // - Trigger webhooks
    // etc.

    res.json({
      success: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      message: "Payment verified successfully",
    });
  } catch (error: any) {
    console.error("❌ Error verifying payment:", error);
    res.status(500).json({
      success: false,
      error: "Payment verification failed",
      details: error.message,
    });
  }
});

