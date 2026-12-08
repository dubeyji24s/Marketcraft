// Sponsors: first-party, contextual, clearly labelled ads that the admin sells directly.
//  - Chosen by PAGE and TOPIC only, never by who the learner is (no profiling, no tracking scripts).
//  - Never shown to Junior Creators (kid) accounts.
//  - Impressions and clicks are counted in aggregate for the sponsor's report; no user is stored.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { reward } from '../progress.js';
import { SPOTLIGHT_SECONDS, SPOTLIGHT_DAILY_CAP, SPOTLIGHT_XP, AD_STUDY_XP } from '../play/rules.js';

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

// ---- rewarded Sponsor Spotlight (+10 XP for a full view) and Ad Study (+50 XP) ------------------
// Clicking a sponsor never earns XP: rewarding clicks would send sponsors fake interest.
// Rewarded views are timed by the server and reported to sponsors separately from normal views.
const spotlightStarts = new Map(); // `${userId}:${sponsorId}` -> start time (memory only)
const dayOf = (u) => (u.adXp?.date === today() ? u.adXp : { date: today(), views: [] });

router.post('/:id/spotlight/start', countLimiter, (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || !isLive(s) || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  spotlightStarts.set(`${req.user.id}:${s.id}`, Date.now());
  const day = dayOf(req.user);
  res.json({ seconds: SPOTLIGHT_SECONDS, eligible: day.views.length < SPOTLIGHT_DAILY_CAP && !day.views.includes(s.id), left: Math.max(0, SPOTLIGHT_DAILY_CAP - day.views.length) });
});

router.post('/:id/spotlight/done', countLimiter, async (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  const key = `${req.user.id}:${s.id}`;
  const started = spotlightStarts.get(key);
  spotlightStarts.delete(key);
  if (!started || Date.now() - started < (SPOTLIGHT_SECONDS - 1) * 1000) return res.status(400).json({ error: 'Watch the whole spotlight to earn XP.' });
  const day = dayOf(req.user);
  if (day.views.includes(s.id) || day.views.length >= SPOTLIGHT_DAILY_CAP) return res.json({ xpEarned: 0, studyAvailable: !(req.user.adStudies ?? []).includes(s.id), message: day.views.length >= SPOTLIGHT_DAILY_CAP ? `You've earned XP from ${SPOTLIGHT_DAILY_CAP} spotlights today. Come back tomorrow!` : 'Already counted today.' });
  await db.update('users', req.user.id, { adXp: { date: day.date, views: [...day.views, s.id] } });
  await db.update('sponsors', s.id, { rewardedViews: (s.rewardedViews ?? 0) + 1 });
  await reward(req.user, { xp: SPOTLIGHT_XP });
  res.json({ xpEarned: SPOTLIGHT_XP, studyAvailable: !(req.user.adStudies ?? []).includes(s.id) });
});

const GENERIC_CTAS = ['Follow us for more', 'Read our story', 'Sign up for the newsletter', 'Call for a quote', 'Download the app'];
const GENERIC_HEADLINES = ['We have been in business for 20 years', 'Our team loves what we do', 'Something new is coming soon', 'Thank you to all our customers'];
function shuffle(list, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return list.map((x, i) => ({ x, k: Math.imul(h ^ (i + 1), 2654435761) >>> 0 })).sort((a, b) => a.k - b.k).map((o) => o.x);
}
function studyQuestions(s, userId) {
  const others = db.all('sponsors', (o) => o.id !== s.id);
  const pick = (right, pool) => shuffle([right, ...shuffle([...new Set(pool.filter((p) => p && p !== right))], s.id).slice(0, 2)], `${userId}:${s.id}:${right}`);
  const q1 = pick(s.headline, [...others.map((o) => o.headline), ...GENERIC_HEADLINES]);
  const q2 = pick(s.cta || 'Learn more', [...others.map((o) => o.cta), ...GENERIC_CTAS]);
  return [
    { q: 'What did the ad promise?', options: q1, answer: q1.indexOf(s.headline) },
    { q: 'What was the one call to action?', options: q2, answer: q2.indexOf(s.cta || 'Learn more') },
  ];
}
router.get('/:id/study', (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  if (!dayOf(req.user).views.includes(s.id)) return res.status(400).json({ error: 'Watch the full spotlight first.' });
  res.json({ questions: studyQuestions(s, req.user.id).map(({ q, options }) => ({ q, options })), xp: AD_STUDY_XP, done: (req.user.adStudies ?? []).includes(s.id) });
});
router.post('/:id/study', countLimiter, async (req, res) => {
  const s = db.get('sponsors', req.params.id);
  if (!s || req.user.role === 'kid') return res.status(404).json({ error: 'Not found.' });
  if (!dayOf(req.user).views.includes(s.id)) return res.status(400).json({ error: 'Watch the full spotlight first.' });
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const qs = studyQuestions(s, req.user.id);
  const results = qs.map((q, i) => ({ correct: answers[i] === q.answer, answer: q.answer }));
  const allRight = results.every((r) => r.correct);
  const done = req.user.adStudies ?? [];
  let xpEarned = 0;
  if (allRight && !done.includes(s.id)) {
    await db.update('users', req.user.id, { adStudies: [...done, s.id] });
    await db.update('sponsors', s.id, { studies: (s.studies ?? 0) + 1 });
    await reward(req.user, { xp: AD_STUDY_XP });
    xpEarned = AD_STUDY_XP;
  }
  res.json({ results, xpEarned, allRight });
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
