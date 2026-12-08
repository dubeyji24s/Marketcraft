import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { config } from './config.js';

const VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/ogg']);
const EXT = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v', 'video/ogg': '.ogv' };

const cloud = () => config.store === 'firestore';
// Online, videos are kept in the free Firestore database in pieces (Spark has no file storage).
// Loaded only online, so local runs never need Google credentials.
let store = null;
const blobs = async () => (store ??= (await import('./cloudStore.js')).blobStore());
const objectName = (subdir, filename) => `uploads/${subdir}/${path.basename(filename)}`;

/** Video upload middleware. Locally the file stays on disk; online it moves into Firestore. */
export function videoUpload(subdir) {
  const dir = cloud() ? path.join(os.tmpdir(), 'mc-uploads', subdir) : path.join(config.uploadDir, subdir);
  fs.mkdirSync(dir, { recursive: true });
  const m = multer({
    storage: multer.diskStorage({
      destination: dir,
      // never trust the client filename
      filename: (_req, file, cb) => cb(null, `${nanoid(16)}${EXT[file.mimetype.split(';')[0]] ?? '.bin'}`),
    }),
    limits: { fileSize: config.maxVideoBytes, files: 1, fieldSize: 12 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (VIDEO_TYPES.has(file.mimetype.split(';')[0])) cb(null, true);
      else cb(Object.assign(new Error('Only MP4, WebM, MOV or OGG videos are allowed.'), { status: 400 }));
    },
  });
  if (!cloud()) return m;
  const toBucket = async (req, _res, next) => {
    if (!req.file) return next();
    try {
      await (await blobs()).put(objectName(subdir, req.file.filename), await fs.promises.readFile(req.file.path), req.file.mimetype);
      next();
    } catch (e) {
      next(e);
    } finally {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
  };
  return { single: (field) => [m.single(field), toBucket] };
}

export function uploadPath(subdir, filename) {
  // basename() blocks path traversal
  return path.join(config.uploadDir, subdir, path.basename(filename));
}

/** Stream a stored video (with HTTP range support, so the player can seek). */
export async function sendUpload(req, res, subdir, filename) {
  if (!cloud()) return res.sendFile(uploadPath(subdir, filename));
  const b = await blobs();
  const key = objectName(subdir, filename);
  const meta = await b.meta(key);
  if (!meta) return res.status(404).end();
  const size = meta.size;
  const range = req.range(size);
  res.set({ 'Accept-Ranges': 'bytes', 'Content-Type': meta.contentType || 'video/mp4', 'Cache-Control': 'private, max-age=3600' });
  let start = 0;
  let end = size - 1;
  if (range === -1) return res.status(416).set('Content-Range', `bytes */${size}`).end();
  if (Array.isArray(range) && range.type === 'bytes' && range.length === 1) {
    ({ start, end } = range[0]);
    res.status(206).set('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  res.set('Content-Length', end - start + 1);
  try {
    for await (const piece of b.read(key, start, end)) {
      if (!res.write(piece)) await new Promise((ok) => res.once('drain', ok));
    }
    res.end();
  } catch {
    res.destroy();
  }
}

export function removeUpload(subdir, filename) {
  if (!filename) return;
  if (cloud()) {
    blobs().then((b) => b.remove(objectName(subdir, filename))).catch(() => {});
    return;
  }
  fs.promises.unlink(uploadPath(subdir, filename)).catch(() => {});
}

/** Turn a YouTube / Vimeo / Loom share link into an embeddable URL; null if unsupported. */
export function toEmbedUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtube.com') {
    const id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
  if (host === 'vimeo.com') {
    const id = u.pathname.match(/^\/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (host === 'loom.com') {
    const id = u.pathname.match(/^\/share\/([\w]+)/)?.[1];
    return id ? `https://www.loom.com/embed/${id}` : null;
  }
  return null;
}
