import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { config } from './config.js';

const VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/ogg']);
const EXT = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v', 'video/ogg': '.ogv' };

const cloud = () => config.store === 'firestore';
// Cloud Storage helpers are loaded only in the cloud, so local runs never need Google credentials.
const gcs = async () => (await import('./cloudStore.js')).bucket();
const objectName = (subdir, filename) => `uploads/${subdir}/${path.basename(filename)}`;

/** Video upload middleware. Locally the file stays on disk; in the cloud it moves to Cloud Storage. */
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
      await (await gcs()).upload(req.file.path, { destination: objectName(subdir, req.file.filename), contentType: req.file.mimetype, resumable: false });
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
  const file = (await gcs()).file(objectName(subdir, filename));
  const [meta] = await file.getMetadata().catch(() => [null]);
  if (!meta) return res.status(404).end();
  const size = Number(meta.size);
  const range = req.range(size);
  res.set({ 'Accept-Ranges': 'bytes', 'Content-Type': meta.contentType || 'video/mp4', 'Cache-Control': 'private, max-age=3600' });
  if (Array.isArray(range) && range.type === 'bytes' && range.length === 1) {
    const { start, end } = range[0];
    res.status(206).set({ 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return file.createReadStream({ start, end }).on('error', () => res.destroy()).pipe(res);
  }
  if (range === -1) return res.status(416).set('Content-Range', `bytes */${size}`).end();
  res.set('Content-Length', size);
  return file.createReadStream().on('error', () => res.destroy()).pipe(res);
}

export function removeUpload(subdir, filename) {
  if (!filename) return;
  if (cloud()) {
    gcs().then((b) => b.file(objectName(subdir, filename)).delete({ ignoreNotFound: true })).catch(() => {});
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
