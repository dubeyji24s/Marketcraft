import { createApp } from './app.js';
import { config } from './config.js';
import { seed } from './seed.js';
import { db } from './db.js';

// online (STORE=firestore): load everything from the free Firestore database first
if (config.store === 'firestore') {
  const { firestoreBackend } = await import('./cloudStore.js');
  await db.init(firestoreBackend());
  console.log('Data: Firestore');
}
await seed();
createApp().listen(config.port, () => {
  console.log(`Marketcraft API on http://localhost:${config.port}`);
  if (!config.firebaseProjectId) console.warn('Sign-in disabled: set FIREBASE_PROJECT_ID.');
  if (!config.adminEmails.length) console.warn('No admins: set ADMIN_EMAILS to grant the Admin role.');
  console.log(config.aiEnabled ? `AI enabled (${config.aiModel})` : 'AI disabled: set ANTHROPIC_API_KEY. Evaluator runs in offline demo mode.');
});
