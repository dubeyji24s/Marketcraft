// Firebase backend for the deployed app (STORE=firestore). Server-only: the browser never talks to
// Firestore or Storage directly, and the security rules deny all client access (see
// scripts/prepare-firebase.mjs), so nobody can edit their own XP, scores or certificates.
//
// Each record is saved as ONE string field ("json"). That avoids Firestore's limits on
// nested arrays and undefined values. Records bigger than ~900 KB (designs with images) go to
// Cloud Storage instead, because a Firestore document can hold at most 1 MiB.
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { config } from './config.js';

const BIG = 900_000;
let app = null;
function storeApp() {
  // a named app: the [DEFAULT] app verifies sign-in tokens for the Auth project, which may differ
  app ??= getApps().find((a) => a.name === 'store') ?? initializeApp({ storageBucket: config.storageBucket || undefined }, 'store');
  return app;
}
export const bucket = () => getStorage(storeApp()).bucket();
const fsdb = () => getFirestore(storeApp());
const blobPath = (c, id) => `store/${c}/${id}.json`;

export function firestoreBackend() {
  const blobs = new Set();
  return {
    async loadAll(collections) {
      const out = {};
      await Promise.all(collections.map(async (c) => {
        const snap = await fsdb().collection(c).get();
        out[c] = await Promise.all(snap.docs.map(async (d) => {
          const v = d.data();
          if (v.blob) {
            blobs.add(`${c}/${d.id}`);
            const [buf] = await bucket().file(blobPath(c, d.id)).download();
            return JSON.parse(buf.toString('utf8'));
          }
          return JSON.parse(v.json);
        }));
        out[c].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      }));
      return out;
    },
    async save(c, doc) {
      const json = JSON.stringify(doc);
      const key = `${c}/${doc.id}`;
      if (Buffer.byteLength(json) > BIG) {
        await bucket().file(blobPath(c, doc.id)).save(json, { contentType: 'application/json', resumable: false });
        await fsdb().collection(c).doc(doc.id).set({ blob: true });
        blobs.add(key);
        return;
      }
      await fsdb().collection(c).doc(doc.id).set({ json });
      if (blobs.delete(key)) await bucket().file(blobPath(c, doc.id)).delete({ ignoreNotFound: true });
    },
    async remove(c, id) {
      await fsdb().collection(c).doc(id).delete();
      if (blobs.delete(`${c}/${id}`)) await bucket().file(blobPath(c, id)).delete({ ignoreNotFound: true });
    },
  };
}
