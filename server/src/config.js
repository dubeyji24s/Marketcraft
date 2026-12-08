import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// RENDER is set by Render (the free host), so the online app always runs in production mode
const isCloud = Boolean(process.env.RENDER || process.env.K_SERVICE);
const isProd = process.env.NODE_ENV === 'production' || isCloud;

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = {
  isProd,
  isCloud,
  // "file" = JSON file on this computer; "firestore" = Firebase's free Firestore database
  store: process.env.STORE || 'file',
  // service-account JSON for Firestore (raw JSON or base64), set as a secret on the host
  firestoreServiceAccount: (() => { const v = (process.env.FIRESTORE_SERVICE_ACCOUNT || '').trim(); return !v || v.startsWith('{') ? v : Buffer.from(v, 'base64').toString('utf8'); })(),
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  // every address the site is served from (e.g. the .web.app address and your own domain)
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me',
  dataFile: process.env.DATA_FILE || path.join(root, 'data', 'db.json'),
  uploadDir: process.env.UPLOAD_DIR || path.join(root, 'uploads'),
  clientDist: process.env.CLIENT_DIST || path.resolve(root, '..', 'client', 'dist'),

  // AI
  aiEnabled: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
  aiModel: process.env.AI_MODEL || 'claude-opus-5-5',
  // small, cheap model the Partner Guard asks only when its rules are unsure
  guardModel: process.env.AI_GUARD_MODEL || 'claude-haiku-5-5',
  // AI tokens each learner may use per day before the Director switches to the free engine
  aiDailyTokenBudget: Number(process.env.AI_DAILY_TOKEN_BUDGET || 60000),

  // Scoring: certificates require PASS_THRESHOLD (85% = professional quality); below it,
  // learners retry until they reach it. DISTINCTION_THRESHOLD earns the gold badge.
  passThreshold: Number(process.env.PASS_THRESHOLD || 85),
  distinctionThreshold: Number(process.env.DISTINCTION_THRESHOLD || 95),

  // Learners can connect their own Canva account (Canva Connect API, OAuth + PKCE)
  canva: {
    clientId: process.env.CANVA_CLIENT_ID || '',
    clientSecret: process.env.CANVA_CLIENT_SECRET || '',
    redirectUri: process.env.CANVA_REDIRECT_URI || 'http://127.0.0.1:4000/api/canva/callback',
    get enabled() {
      return Boolean(this.clientId && this.clientSecret);
    },
  },

  // Partner company the Ambassador Program promotes (details are edited in Admin → Company brief)
  companyUrl: process.env.COMPANY_URL || '',

  // Firebase Authentication
  firebaseProjectId: process.env.AUTH_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '',
  hasServiceAccount: Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS),
  // Signed-in users whose (verified) email is listed here get the Admin role.
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  emulator: Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST),

  // online, videos live in the free database (1 GiB in total), so uploads are kept small
  maxVideoBytes: Number(process.env.MAX_VIDEO_MB || (isCloud ? 25 : 200)) * 1024 * 1024,

  // Google AdSense (optional). Ads appear only to adults who agreed; never to Junior accounts.
  adsenseClient: /^ca-pub-\d{10,20}$/.test(process.env.ADSENSE_CLIENT || '') ? process.env.ADSENSE_CLIENT : '',
};
