// Document store with one interface and two backends:
//  - "file" (default, local): a JSON file with atomic writes and a serialized write queue.
//  - "firestore" (Firebase deploy, STORE=firestore): every change is written through to
//    Firestore, one document per record. The cloud function runs as a single instance, so the
//    in-memory copy below stays the one source of truth and reads stay synchronous.
// Every access goes through the functions below, so routes never know which backend is used.
import fs from 'node:fs';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { config } from './config.js';

export const COLLECTIONS = ['users', 'lessons', 'interviews', 'challenges', 'submissions', 'certificates', 'settings', 'toolRuns', 'showcase', 'designs', 'ideas', 'medals', 'storyboards', 'sponsors'];

let state = null;
let writeChain = Promise.resolve();
let backend = null; // set by init() for the cloud; null = JSON file

function load() {
  if (state) return state;
  if (backend) throw new Error('db.init() must finish before the store is used.');
  try {
    state = JSON.parse(fs.readFileSync(config.dataFile, 'utf8'));
  } catch {
    state = {};
  }
  for (const c of COLLECTIONS) state[c] ??= [];
  return state;
}

function persistFile() {
  const snapshot = JSON.stringify(state, null, 2);
  writeChain = writeChain.then(async () => {
    await fs.promises.mkdir(path.dirname(config.dataFile), { recursive: true });
    const tmp = `${config.dataFile}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, snapshot);
    await fs.promises.rename(tmp, config.dataFile);
  });
  return writeChain;
}

// writes are queued in order so a later change can never be overtaken by an earlier one
function queue(fn) {
  writeChain = writeChain.then(fn);
  return writeChain;
}
const saved = (collection, doc) => (backend ? queue(() => backend.save(collection, structuredClone(doc))) : persistFile());
const deleted = (collection, id) => (backend ? queue(() => backend.remove(collection, id)) : persistFile());

export const db = {
  /** Cloud only: load everything from the backend once, before serving requests. */
  async init(store) {
    backend = store;
    const loaded = await store.loadAll(COLLECTIONS);
    state = {};
    for (const c of COLLECTIONS) state[c] = loaded[c] ?? [];
  },
  all(collection, filter = () => true) {
    return load()[collection].filter(filter);
  },
  find(collection, predicate) {
    return load()[collection].find(predicate) ?? null;
  },
  get(collection, id) {
    return load()[collection].find((d) => d.id === id) ?? null;
  },
  async insert(collection, doc) {
    const now = new Date().toISOString();
    const record = { id: nanoid(12), createdAt: now, updatedAt: now, ...doc };
    load()[collection].push(record);
    await saved(collection, record);
    return record;
  },
  async update(collection, id, patch) {
    const doc = this.get(collection, id);
    if (!doc) return null;
    Object.assign(doc, patch, { updatedAt: new Date().toISOString() });
    await saved(collection, doc);
    return doc;
  },
  async remove(collection, id) {
    const list = load()[collection];
    const i = list.findIndex((d) => d.id === id);
    if (i === -1) return false;
    list.splice(i, 1);
    await deleted(collection, id);
    return true;
  },
  flush: () => writeChain,
  // test helpers
  _reset() {
    backend = null;
    state = {};
    for (const c of COLLECTIONS) state[c] = [];
  },
};
