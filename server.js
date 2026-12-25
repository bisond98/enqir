import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS
  || 'https://www.enqir.in,https://enqir.in,http://localhost:8083,http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'pal-519d0';

// Middleware - Allow requests from live site and localhost, and reject other origins.
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  return next();
});
app.use(express.json({ limit: '100kb' }));

// Verify a Firebase ID token against Google's secure-token public keys.
// (No new dependency: Node 22 crypto/fetch are sufficient.)
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const googleKeys = new Map();
let jwksFetchedAt = 0;
const getGoogleKey = async (kid) => {
  if (googleKeys.has(kid) && Date.now() - jwksFetchedAt < 60 * 60 * 1000) {
    return googleKeys.get(kid);
  }
  const response = await fetch(JWKS_URL);
  if (!response.ok) throw new Error('Could not fetch Google public keys');
  const data = await response.json();
  googleKeys.clear();
  for (const jwk of data.keys || []) {
    if (jwk.kid) {
      googleKeys.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: 'jwk' }));
    }
  }
  jwksFetchedAt = Date.now();
  return googleKeys.get(kid) || null;
};
const verifyFirebaseIdToken = async (token) => {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid token header');
  const key = await getGoogleKey(header.kid);
  if (!key) throw new Error('Unknown signing key');
  const valid = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    key,
    Buffer.from(signatureB64, 'base64url')
  );
  if (!valid) throw new Error('Invalid token signature');
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) throw new Error('Invalid token audience');
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) throw new Error('Invalid token issuer');
  if (typeof payload.exp !== 'number' || payload.exp <= now) throw new Error('Token expired');
  if (typeof payload.iat !== 'number' || payload.iat > now + 300) throw new Error('Invalid token issued-at');
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Invalid token subject');
  return payload;
};
const requireAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = await verifyFirebaseIdToken(token);
    req.firebaseUid = decoded.sub;
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
};

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.VITE_RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    status: 'Server is running',
    message: 'Razorpay payment backend for Enqir',
    endpoints: [
      'POST /createRazorpayOrder',
      'POST /verifyRazorpayPayment',
      'GET /reverse-geocode'
    ]
  });
});

// Optional proxy for OpenStreetMap Nominatim (same-origin if frontend points here)
app.get('/reverse-geocode', async (req, res) => {
  try {
    const rawLat = req.query.lat;
    const rawLon = req.query.lon;
    if (typeof rawLat !== 'string' || typeof rawLon !== 'string' || rawLat.length > 40 || rawLon.length > 40) {
      return res.status(400).json({ error: 'Missing or invalid lat or lon' });
    }
    const lat = Number(rawLat);
    const lon = Number(rawLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Missing or invalid lat or lon' });
    }
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`;
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Enqir/1.0 (https://www.enqir.in)',
        'Accept-Language': 'en',
      },
    });
    const text = await r.text();
    res.status(r.status).type('application/json').send(text);
  } catch (e) {
    console.error('reverse-geocode proxy error:', e);
    res.status(500).json({ error: 'Reverse geocode failed' });
  }
});

// Create Razorpay order
app.post('/createRazorpayOrder', requireAuth, async (req, res) => {
  try {
    const { amount, currency = 'INR', enquiryId, userId, planId } = req.body || {};

    // Validate input
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    if (typeof enquiryId !== 'string' || !enquiryId.trim() || enquiryId.length > 200
      || typeof userId !== 'string' || !userId
      || typeof planId !== 'string' || !planId) {
      return res.status(400).json({ error: 'Missing or invalid required fields' });
    }

    if (userId !== req.firebaseUid) {
      return res.status(403).json({ error: 'Authenticated user does not match userId' });
    }

    // Premium fee: ₹10 (1000 paise) up to ₹10,00,000, ₹20 (2000 paise) above.
    const PLAN_PRICES_PAISE = { premium: [1000, 2000] };
    if (!PLAN_PRICES_PAISE[planId] || !PLAN_PRICES_PAISE[planId].includes(amount)) {
      return res.status(400).json({ error: 'Invalid plan or amount' });
    }
    if (currency !== 'INR') {
      return res.status(400).json({ error: 'Invalid currency' });
    }

    // Create order options
    const options = {
      amount: amount, // Amount in paise (already converted in frontend)
      currency,
      receipt: `receipt_${enquiryId}_${Date.now()}`,
      notes: {
        enquiryId,
        userId,
        planId,
      },
    };

    // Create order with Razorpay
    const order = await razorpay.orders.create(options);
    
    console.log('✅ Order created successfully:', order.id);

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    console.error('❌ Error creating order:', error);
    res.status(500).json({ 
      error: 'Failed to create order',
      details: error.message 
    });
  }
});

// Verify Razorpay payment
app.post('/verifyRazorpayPayment', requireAuth, async (req, res) => {
  try {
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
      typeof razorpay_order_id !== 'string' || !razorpay_order_id.trim() || razorpay_order_id.length > 200 ||
      typeof razorpay_payment_id !== 'string' || !razorpay_payment_id.trim() || razorpay_payment_id.length > 200 ||
      typeof razorpay_signature !== 'string' || !razorpay_signature.trim() || razorpay_signature.length > 200
    ) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing payment verification data' 
      });
    }

    if (
      typeof userId !== 'string' || !userId.trim() || userId.length > 200 ||
      typeof enquiryId !== 'string' || !enquiryId.trim() || enquiryId.length > 200 ||
      typeof planId !== 'string' || !planId.trim() || planId.length > 100 ||
      typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0
    ) {
      return res.status(400).json({ success: false, error: 'Missing or invalid required fields' });
    }

    if (userId !== req.firebaseUid) {
      return res.status(403).json({ success: false, error: 'Authenticated user does not match userId' });
    }

    // Verify signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(text)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      console.error('❌ Invalid signature');
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid payment signature' 
      });
    }

    // Payment verified successfully
    console.log('✅ Payment verified successfully:', {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      enquiryId,
      userId,
      planId,
      amount,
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
      message: 'Payment verified successfully',
    });
  } catch (error) {
    console.error('❌ Error verifying payment:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Payment verification failed',
      details: error.message 
    });
  }
});

// Start server
app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  console.log(`🚀 Razorpay backend server running at http://localhost:${PORT}`);
  console.log(`📝 Razorpay Key ID: ${process.env.VITE_RAZORPAY_KEY_ID ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`🔑 Razorpay Key Secret: ${process.env.RAZORPAY_KEY_SECRET ? '✅ Configured' : '❌ Not configured'}`);
});
