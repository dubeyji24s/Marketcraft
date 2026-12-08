// Sponsors: first-party, contextual, clearly labelled ads that the admin sells directly.
//  - Chosen by PAGE and TOPIC only, never by who the learner is (no profiling, no tracking scripts).
//  - Never shown to Junior Creators (kid) accounts.
//  - Impressions and clicks are counted in aggregate for the sponsor's report; no user is stored.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const PLACEMENTS = ['library', 'lesson', 'toolkit', 'lab', 'storyboard', 'launch'];
export const TOPICS = ['general', 'money', 'customers', 'brand', 'video', 'social', 'local', 'online', 'data', 'rules', 'tools'];

const router = Router();
router.use(requireAuth);

const today = () => new Date().toISOString().slice(0, 10);
const isLive = (s, now = new Date()) => s.active && (!s.startsAt || new Date(s.startsAt) <= now) && (!s.endsAt || new Date(`${s.endsAt}T23:59:59`) >= now);
const publicSponsor = ({ id, name, headline, body, cta, url, image, color, kind }) => ({ id, name, headline, body, cta, url, image, color, kind });

// in-memory de-duplication so one learner can't inflate a sponsor's numbers;
// it holds an opaque key for today only and is never saved or reported
const seen = new Set();
let seenDay = today();
function firstToday(kind, userId, sponsorId) {
  if (seenDay !== today()) { seen.clear(); seenDay = today(); }
  const key = `${kind}:${userId}:${sponsorId}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

/** One sponsor for a page/topic (rotates fairly between eligible sponsors). */
router.get('/', (req, res) => {
  if (req.user.role === 'kid') return res.json({ sponsor: null, reason: 'junior' });
  const placement = PLACEMENTS.includes(req.query.placement) ? req.query.placement : null;
  const topic = TOPICS.includes(req.query.topic) ? req.query.topic : 'general';
  const kind = req.query.kind === 'example' ? 'example' : 'ad';
  if (!placement) return res.status(400).json({ error: 'Unknown placement.' });
  const pool = db.all('sponsors', (s) => isLive(s) && s.placements.includes(placement) && (s.kind ?? 'ad') === kind && (s.topics.includes('general') || s.topics.includes(topic)));
  if (!pool.length) return res.json({ sponsor: null });
  const pick = pool[Math.floor(Math.random() * pool.length)];
  res.json({ sponsor: publicSponsor(pick), placement });
});

const countLimiter = rateLimit({ windowMs: 60_000, limit: 120, keyGenerator: (req) => req.user.id });
router.post('/:id/impression', countLimiter, async (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  if (firstToday('i', req.user.id, s.id)) await db.update('sponsors', s.id, { impressions: (s.impressions ?? 0) + 1 });
  res.json({ ok: true });
});
router.post('/:id/click', countLimiter, async (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  if (firstToday('c', req.user.id, s.id)) await db.update('sponsors', s.id, { clicks: (s.clicks ?? 0) + 1 });
  res.json({ url: s.url });
});

// ---- admin ------------------------------------------------------------------------------------
const SponsorSchema = z.object({
  name: z.string().trim().min(2, 'Sponsor name is required.').max(60),
  kind: z.enum(['ad', 'example']).default('ad'),
  headline: z.string().trim().min(3, 'Add a headline.').max(80),
  body: z.string().trim().max(200).optional().default(''),
  cta: z.string().trim().max(28).optional().default('Learn more'),
  url: z.string().trim().url('Use a full https:// link.').refine((u) => u.startsWith('https://'), 'Use a full https:// link.'),
  image: z.string().max(450_000, 'Image is too big (keep it under about 300 KB).').refine((s) => !s || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s), 'Images must be PNG, JPG or WebP.').optional().default(''),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#d4af37'),
  placements: z.array(z.enum(PLACEMENTS)).min(1, 'Choose at least one placement.'),
  topics: z.array(z.enum(TOPICS)).min(1).default(['general']),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  active: z.boolean().default(true),
  agreement: z.literal(true, { error: 'Confirm the sponsor agreed to this placement (and owns the images and claims).' }),
});

router.get('/admin/all', requireAdmin, (req, res) => {
  const sponsors = db.all('sponsors').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((s) => ({ ...s, live: isLive(s), ctr: s.impressions ? s.clicks / s.impressions : 0 }));
  res.json({ sponsors, placements: PLACEMENTS, topics: TOPICS });
});
router.post('/admin', requireAdmin, async (req, res) => {
  const parsed = SponsorSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  res.status(201).json({ sponsor: await db.insert('sponsors', { ...parsed.data, impressions: 0, clicks: 0 }) });
});
router.put('/admin/:id', requireAdmin, async (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s) return res.status(404).json({ error: 'Sponsor not found.' });
  const parsed = SponsorSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  res.json({ sponsor: await db.update('sponsors', s.id, parsed.data) });
});
router.delete('/admin/:id', requireAdmin, async (req, res) => {
  if (!db.get('sponsors', req.params.id)) return res.status(404).json({ error: 'Sponsor not found.' });
  await db.remove('sponsors', req.params.id);
  res.json({ ok: true });
});

export default router;
