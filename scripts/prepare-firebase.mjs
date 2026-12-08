#!/usr/bin/env node
// Builds a ready-to-deploy Firebase folder (firebase-deploy/) for Marketcraft's OWN Firebase project:
//   public/     the React app (served by Firebase Hosting)
//   functions/  the Express API as one Cloud Function (Firestore + Cloud Storage for data)
//   firebase.json, .firebaserc, firestore.rules, storage.rules
//
// It never touches the sign-in project: that one is only read (to check sign-in tokens).
//
// Usage:
//   node scripts/prepare-firebase.mjs --project <marketcraft-project-id> [--domain https://yourdomain.in]
//        [--adsense ca-pub-XXXXXXXXXXXXXXXX --slot 1234567890] [--region us-central1]
// Then:  cd firebase-deploy && npx firebase-tools deploy --project <marketcraft-project-id>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cspHeader } from '../server/src/csp.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'firebase-deploy');
const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((a) => { const [k, ...v] = a.split(/\s+/); return [k, v.join(' ')]; }));
const fail = (m) => { console.error(`\n✖ ${m}\n`); process.exit(1); };

const project = args.project;
if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project ?? '')) fail('Pass your Marketcraft Firebase project ID: --project marketcraft-xxxx');
const region = args.region || 'us-central1';
const adsense = args.adsense || '';
if (adsense && !/^ca-pub-\d{10,20}$/.test(adsense)) fail('--adsense must look like ca-pub-1234567890123456');
const slot = args.slot || '';
if (slot && !/^\d{6,20}$/.test(slot)) fail('--slot must be the number of an AdSense display ad unit');
const domains = (args.domain || '').split(',').map((d) => d.trim().replace(/\/$/, '')).filter(Boolean);
for (const d of domains) if (!/^https:\/\/[a-z0-9.-]+$/.test(d)) fail(`--domain must look like https://yourdomain.in (got ${d})`);

// Sign-in settings come from the client's local env files, which are never committed.
// Recommended: put the NEW project's web config in client/.env.production.local, so Marketcraft
// gets its own sign-in and nothing in any other Firebase project changes.
const readEnv = (f) => Object.fromEntries((fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : '').split('\n').map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const env = { ...readEnv('client/.env'), ...readEnv('client/.env.production'), ...readEnv('client/.env.production.local') };
const authProject = args['auth-project'] || env.VITE_FIREBASE_PROJECT_ID;
if (!authProject) fail('Add your Firebase web config (VITE_FIREBASE_*) to client/.env.production.local first.');
if (authProject !== project) console.warn(`! Sign-in uses project "${authProject}". To keep Marketcraft fully separate, use "${project}"'s own web config in client/.env.production.local.`);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'functions'), { recursive: true });

// 1. web app
console.log('• Building the web app…');
execFileSync('npx', ['vite', 'build', '--outDir', path.join(out, 'public'), '--emptyOutDir'], { cwd: path.join(root, 'client'), stdio: 'inherit', env: { ...process.env, VITE_ADSENSE_CLIENT: adsense } });

// 2. API (server code only: no local data, uploads, tests or .env files)
console.log('• Packing the API…');
fs.cpSync(path.join(root, 'server/src'), path.join(out, 'functions/src'), { recursive: true });
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'server/package.json'), 'utf8'));
pkg.main = 'src/cloud.js';
pkg.engines = { node: '22' };
delete pkg.scripts;
fs.writeFileSync(path.join(out, 'functions/package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
fs.copyFileSync(path.join(root, 'server/package-lock.json'), path.join(out, 'functions/package-lock.json'));
const origins = [`https://${project}.web.app`, `https://${project}.firebaseapp.com`, ...domains];
// non-secret settings only; JWT_SECRET and ADMIN_EMAILS are Firebase secrets (see docs/FIREBASE.md)
fs.writeFileSync(path.join(out, 'functions/.env'), [
  'STORE=firestore',
  `AUTH_PROJECT_ID=${authProject}`,
  `STORAGE_BUCKET=${args.bucket || `${project}.firebasestorage.app`}`,
  `CLIENT_ORIGIN=${origins.join(',')}`,
  `MC_REGION=${region}`,
  adsense && `ADSENSE_CLIENT=${adsense}`,
  slot && `ADSENSE_SLOT=${slot}`,
].filter(Boolean).join('\n') + '\n');

// 3. Firebase config: Hosting serves the app, /api goes to the function, everything locked down
const security = [
  { key: 'Content-Security-Policy', value: cspHeader({ ads: Boolean(adsense) }) },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=()' },
];
const fn = { functionId: 'api', region };
fs.writeFileSync(path.join(out, 'firebase.json'), `${JSON.stringify({
  hosting: {
    public: 'public',
    cleanUrls: true,
    rewrites: [{ source: '/api/**', function: fn }, ...(adsense ? [{ source: '/ads.txt', function: fn }] : []), { source: '**', destination: '/index.html' }],
    headers: [
      { source: '**', headers: security },
      { source: '/assets/**', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/index.html', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ],
  },
  functions: [{ source: 'functions', codebase: 'marketcraft', runtime: 'nodejs22', ignore: ['node_modules', '.git', '*.log'] }],
  firestore: { rules: 'firestore.rules' },
  storage: { rules: 'storage.rules' },
}, null, 2)}\n`);
fs.writeFileSync(path.join(out, '.firebaserc'), `${JSON.stringify({ projects: { default: project } }, null, 2)}\n`);
// Nobody's browser may read or write the database or files directly: only the API can
// (it uses admin access), and the API checks every score, XP reward and certificate itself.
fs.writeFileSync(path.join(out, 'firestore.rules'), "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if false;\n    }\n  }\n}\n");
fs.writeFileSync(path.join(out, 'storage.rules'), "rules_version = '2';\nservice firebase.storage {\n  match /b/{bucket}/o {\n    match /{allPaths=**} {\n      allow read, write: if false;\n    }\n  }\n}\n");

console.log(`\n✔ Ready in firebase-deploy/ for project "${project}" (region ${region}).`);
console.log(`  Sites: ${origins.join(', ')}`);
console.log(adsense ? `  AdSense: ${adsense}${slot ? `, ad unit ${slot}` : ' (add --slot to show ad units)'}` : '  AdSense: off (add --adsense ca-pub-… once Google gives you an ID)');
console.log('\nNext (see docs/FIREBASE.md):\n  cd firebase-deploy\n  npx firebase-tools deploy --project ' + project + '\n');
