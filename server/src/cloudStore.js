// Firestore backend for the online app (STORE=firestore), on Firebase's FREE Spark plan.
// Spark has no billing, so it can never charge anything: if a daily limit is reached, writes
// pause until the next day instead.
//
// Server-only: the browser never talks to Firestore, and the security rules deny all client
// access (docs/DEPLOY.md), so nobody can edit their own XP, scores or certificates.
//
// Each record is saved as ONE string field ("json"). That avoids Firestore's limits on nested
// arrays and undefined values. Anything bigger than one document can hold (big designs, videos)
// is split into ~900 KB pieces in the "_blobs" collection, because Spark has no file storage.
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from './config.js';

const PIECE = 900_000;
const BLOBS = '_blobs';
let app = null;
function realFirestore() {
  if (!app) {
    if (!config.firestoreServiceAccount) throw new Error('Set FIRESTORE_SERVICE_ACCOUNT (the service-account JSON) to use Firestore.');
    const account = JSON.parse(config.firestoreServiceAccount);
    // a named app: the [DEFAULT] app checks sign-in tokens
    app = getApps().find((a) => a.name === 'store') ?? initializeApp({ credential: cert(account), projectId: account.project_id }, 'store');
  }
  return getFirestore(app);
}

// Firestore document IDs can't contain "/"
const blobId = (key) => key.replace(/\//g, '__');

/** Big files and records, split into pieces. `fsdb` is replaceable for tests. */
export function blobStore(fsdb = realFirestore) {
  const col = () => fsdb().collection(BLOBS);
  return {
    async put(key, buf, contentType = 'application/octet-stream') {
      const id = blobId(key);
      const old = (await col().doc(id).get()).data();
      const pieces = Math.max(1, Math.ceil(buf.length / PIECE));
      for (let i = 0; i < pieces; i++) await col().doc(`${id}~${i}`).set({ data: buf.subarray(i * PIECE, (i + 1) * PIECE) });
      for (let i = pieces; i < (old?.pieces ?? 0); i++) await col().doc(`${id}~${i}`).delete();
      await col().doc(id).set({ size: buf.length, pieces, contentType });
    },
    async meta(key) {
      return (await col().doc(blobId(key)).get()).data() ?? null;
    },
    /** Yields the bytes from start to end (inclusive), reading only the pieces needed. */
    async *read(key, start = 0, end = Infinity) {
      const m = await this.meta(key);
      if (!m) return;
      const last = Math.min(end, m.size - 1);
      for (let i = Math.floor(start / PIECE); i <= Math.floor(last / PIECE); i++) {
        const d = (await col().doc(`${blobId(key)}~${i}`).get()).data();
        const piece = Buffer.from(d.data);
        const from = Math.max(0, start - i * PIECE);
        const to = Math.min(piece.length, last - i * PIECE + 1);
        yield piece.subarray(from, to);
      }
    },
    async get(key) {
      const parts = [];
      for await (const p of this.read(key)) parts.push(p);
      return Buffer.concat(parts);
    },
    async remove(key) {
      const m = await this.meta(key);
      if (!m) return;
      for (let i = 0; i < m.pieces; i++) await col().doc(`${blobId(key)}~${i}`).delete();
      await col().doc(blobId(key)).delete();
    },
  };
}

export function firestoreBackend(fsdb = realFirestore) {
  const blobs = blobStore(fsdb);
  const big = new Set();
  return {
    async loadAll(collections) {
      const out = {};
      for (const c of collections) {
        const snap = await fsdb().collection(c).get();
        out[c] = [];
        for (const d of snap.docs) {
          const v = d.data();
          if (v.blob) {
            big.add(`${c}/${d.id}`);
            out[c].push(JSON.parse((await blobs.get(`store/${c}/${d.id}`)).toString('utf8')));
          } else out[c].push(JSON.parse(v.json));
        }
        out[c].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      }
      return out;
    },
    async save(c, doc) {
      const json = JSON.stringify(doc);
      const key = `${c}/${doc.id}`;
      if (Buffer.byteLength(json) > PIECE) {
        await blobs.put(`store/${key}`, Buffer.from(json), 'application/json');
        await fsdb().collection(c).doc(doc.id).set({ blob: true });
        big.add(key);
        return;
      }
      await fsdb().collection(c).doc(doc.id).set({ json });
      if (big.delete(key)) await blobs.remove(`store/${key}`);
    },
    async remove(c, id) {
      await fsdb().collection(c).doc(id).delete();
      if (big.delete(`${c}/${id}`)) await blobs.remove(`store/${c}/${id}`);
    },
  };
}
