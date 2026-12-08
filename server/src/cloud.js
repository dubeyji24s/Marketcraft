// Firebase entry point: the same Express API as src/index.js, running as one Cloud Function
// behind Firebase Hosting (which serves the React app). Deploy with scripts/prepare-firebase.mjs.
//
// maxInstances: 1 keeps a single copy of the app, so the in-memory store, rate limits and the
// "watch the whole spotlight" timers can't be bypassed by landing on a different server.
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

const JWT_SECRET = defineSecret('JWT_SECRET');
const ADMIN_EMAILS = defineSecret('ADMIN_EMAILS');

let ready = null;
async function boot() {
  process.env.STORE ||= 'firestore';
  // secrets only exist at run time, so the app is loaded after they are in place
  process.env.JWT_SECRET = JWT_SECRET.value();
  process.env.ADMIN_EMAILS = ADMIN_EMAILS.value();
  const [{ db }, { firestoreBackend }, { seed }, { createApp }] = await Promise.all([import('./db.js'), import('./cloudStore.js'), import('./seed.js'), import('./app.js')]);
  await db.init(firestoreBackend());
  await seed();
  return createApp();
}

export const api = onRequest(
  // us-central1 keeps the function inside Google's always-free tier (set MC_REGION to change it)
  { region: process.env.MC_REGION || 'us-central1', maxInstances: 1, concurrency: 80, cpu: 1, memory: '512MiB', timeoutSeconds: 120, secrets: [JWT_SECRET, ADMIN_EMAILS] },
  async (req, res) => {
    ready ??= boot().catch((e) => {
      ready = null;
      throw e;
    });
    try {
      const app = await ready;
      app(req, res);
    } catch (e) {
      console.error('Startup failed', e);
      res.status(503).json({ error: 'Marketcraft is starting up. Please try again in a moment.' });
    }
  },
);
