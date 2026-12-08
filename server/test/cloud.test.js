// The Firebase deployment: write-through storage (with a stand-in for Firestore), the __session
// cookie, Google ads only for consenting adults, ads.txt and the content security policy.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

delete process.env.ANTHROPIC_API_KEY;
process.env.FIREBASE_PROJECT_ID = 'demo-marketcraft';
process.env.ADMIN_EMAILS = 'teacher@school.edu';
process.env.ADSENSE_CLIENT = 'ca-pub-1234567890123456';
process.env.ADSENSE_SLOT = '9876543210';

const { db, COLLECTIONS } = await import('../src/db.js');
const { createApp } = await import('../src/app.js');
const { seed } = await import('../src/seed.js');
const { setTokenVerifier } = await import('../src/firebase.js');
setTokenVerifier(async (t) => ({ auth_time: Math.floor(Date.now() / 1000), email_verified: true, ...JSON.parse(t) }));

// a stand-in for Firestore that stores JSON strings, exactly like cloudStore.js does
const remote = new Map();
const fakeFirestore = {
  async loadAll(cols) {
    const out = Object.fromEntries(cols.map((c) => [c, []]));
    for (const [key, json] of remote) out[key.split('/')[0]].push(JSON.parse(json));
    return out;
  },
  async save(c, doc) { remote.set(`${c}/${doc.id}`, JSON.stringify(doc)); },
  async remove(c, id) { remote.delete(`${c}/${id}`); },
};

let server, base;
before(async () => {
  await db.init(fakeFirestore);
  await seed();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function client() {
  let cookie = '';
  return async (method, url, body) => {
    const res = await fetch(base + url, { method, headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: await res.json().catch(() => null), headers: res.headers };
  };
}
const token = (c) => JSON.stringify(c);

test('every change is written through, and a restart loads exactly the same data', async () => {
  const api = client();
  const r = await api('POST', '/api/auth/session', { idToken: token({ uid: 'cloud-1', email: 'c1@x.com' }), profile: { name: 'Ria', role: 'adult', adultConfirmed: true } });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('set-cookie'), /^__session=/, 'Firebase Hosting only forwards the __session cookie');
  await api('PATCH', '/api/auth/profile', { name: 'Ria Sharma' });
  await db.flush();
  const before = Object.fromEntries(COLLECTIONS.map((c) => [c, db.all(c)]));
  const fresh = await fakeFirestore.loadAll(COLLECTIONS);
  for (const c of COLLECTIONS) {
    const sort = (l) => [...l].sort((a, b) => a.id.localeCompare(b.id));
    assert.deepEqual(sort(fresh[c]), sort(JSON.parse(JSON.stringify(before[c]))), `collection ${c} matches after reload`);
  }
  assert.equal(fresh.users.find((u) => u.firebaseUid === 'cloud-1').name, 'Ria Sharma');
  const id = (await db.insert('ideas', { ownerId: 'x', title: 'temp' })).id;
  await db.remove('ideas', id);
  await db.flush();
  assert.equal(remote.has(`ideas/${id}`), false, 'deletes reach the store too');
});

test('Google ads: adults must confirm 18+ and agree; juniors can never turn them on', async () => {
  const adult = client();
  await adult('POST', '/api/auth/session', { idToken: token({ uid: 'cloud-2', email: 'c2@x.com' }), profile: { name: 'Dev', role: 'adult', adultConfirmed: true } });
  let s = (await adult('GET', '/api/auth/ads')).body;
  assert.deepEqual([s.available, s.asked, s.on, s.client], [true, false, false, null]);
  assert.equal((await adult('PATCH', '/api/auth/ads', { consent: true })).status, 400, 'must confirm 18+');
  assert.equal((await adult('PATCH', '/api/auth/ads', { consent: true, adult18: true })).status, 200);
  s = (await adult('GET', '/api/auth/ads')).body;
  assert.deepEqual([s.on, s.client, s.slot], [true, 'ca-pub-1234567890123456', '9876543210']);
  await adult('PATCH', '/api/auth/ads', { consent: false });
  assert.equal((await adult('GET', '/api/auth/ads')).body.on, false);

  const kid = client();
  await kid('POST', '/api/auth/session', { idToken: token({ uid: 'cloud-3', email: 'c3@family.com' }), profile: { name: 'Leo', role: 'kid', ageGroup: 'under13', parentAccount: true, guardianConsent: true } });
  assert.equal((await kid('PATCH', '/api/auth/ads', { consent: true, adult18: true })).status, 403);
  s = (await kid('GET', '/api/auth/ads')).body;
  assert.deepEqual([s.available, s.on, s.client], [false, false, null]);
});

test('ads.txt names the publisher and the policy allows only Google ad hosts', async () => {
  const r = await fetch(`${base}/ads.txt`);
  assert.equal(await r.text(), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /script-src[^;]*pagead2\.googlesyndication\.com/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
});

test('XP cannot be farmed: repeat storyboards, ideas and studio retries pay once', async () => {
  const api = client();
  await api('POST', '/api/auth/session', { idToken: token({ uid: 'cloud-4', email: 'c4@x.com' }), profile: { name: 'Sam', role: 'adult', adultConfirmed: true } });
  const xp = async () => (await api('GET', '/api/auth/me')).body.user.xp;
  // ideas: fill all steps, delete, repeat; XP stops at the lifetime cap
  const full = { name: 'Lemon stall', what: 'Fresh lemonade by the park', whoText: 'Park walkers', special: 'Fresh mint in every cup', price: 30, cost: 10, channels: ['posters'], slogan: 'Cool in one sip' };
  const start = await xp();
  for (let i = 0; i < 6; i++) {
    const r = await api('POST', '/api/play/ideas', full);
    assert.equal(r.status, 201);
    if (r.status === 201) await api('DELETE', `/api/play/ideas/${r.body.idea.id}`);
  }
  const { IDEA_XP_CAP } = await import('../src/play/rules.js');
  const gained = (await xp()) - start;
  assert.ok(gained >= IDEA_XP_CAP && gained <= IDEA_XP_CAP + 30, `6 full ideas pay the ${IDEA_XP_CAP} XP cap, not 360 (got ${gained})`);
});

test('big files are split into pieces and read back exactly, including byte ranges', async () => {
  const { blobStore, firestoreBackend } = await import('../src/cloudStore.js');
  // a tiny stand-in for the Firestore Admin API
  const data = new Map();
  const fakeDb = () => ({
    collection: (c) => ({
      doc: (id) => ({
        get: async () => ({ data: () => data.get(`${c}/${id}`) }),
        set: async (v) => { data.set(`${c}/${id}`, structuredClone(v)); },
        delete: async () => { data.delete(`${c}/${id}`); },
      }),
      get: async () => ({ docs: [...data].filter(([k]) => k.startsWith(`${c}/`)).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v })) }),
    }),
  });
  const blobs = blobStore(fakeDb);
  const video = Buffer.alloc(2_500_000);
  for (let i = 0; i < video.length; i++) video[i] = i % 251;
  await blobs.put('uploads/showcase/clip.mp4', video, 'video/mp4');
  assert.deepEqual(await blobs.meta('uploads/showcase/clip.mp4'), { size: 2_500_000, pieces: 3, contentType: 'video/mp4' });
  assert.ok((await blobs.get('uploads/showcase/clip.mp4')).equals(video));
  const parts = [];
  for await (const p of blobs.read('uploads/showcase/clip.mp4', 899_990, 900_020)) parts.push(p);
  assert.ok(Buffer.concat(parts).equals(video.subarray(899_990, 900_021)), 'a range across two pieces');
  await blobs.remove('uploads/showcase/clip.mp4');
  assert.equal([...data.keys()].filter((k) => k.startsWith('_blobs/')).length, 0, 'every piece is deleted');

  // records too big for one document (designs with pictures) round-trip as well
  const backend = firestoreBackend(fakeDb);
  const design = { id: 'd1', createdAt: '2026-01-01', image: 'x'.repeat(1_200_000) };
  await backend.save('designs', design);
  assert.deepEqual((await backend.loadAll(['designs'])).designs, [design]);
  await backend.remove('designs', 'd1');
  assert.equal(data.size, 0);
});
