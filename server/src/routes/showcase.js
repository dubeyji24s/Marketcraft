// Showcase: learners post their own marketing videos (upload or link).
// Private by default; "community" posts are reviewed by an admin before others see them.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireAdmin, ROLE_LABELS } from '../auth.js';
import { videoUpload, sendUpload, removeUpload, toEmbedUrl } from '../uploads.js';
import { reward, activity } from '../progress.js';
import { MEDAL_VIEWS } from '../play/rules.js';

const router = Router();
router.use(requireAuth);
const upload = videoUpload('showcase');

const isVisible = (item, user) =>
  item.userId === user.id || user.role === 'admin' || (item.visibility === 'community' && item.status === 'approved');

function serialize(item, user) {
  const owner = db.get('users', item.userId);
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    channel: item.channel,
    tags: item.tags,
    visibility: item.visibility,
    status: item.status,
    reviewNote: item.userId === user.id || user.role === 'admin' ? item.reviewNote ?? null : undefined,
    createdAt: item.createdAt,
    ownerName: owner?.name ?? 'Former learner',
    ownerRole: ROLE_LABELS[owner?.role] ?? '',
    mine: item.userId === user.id,
    videoSrc: item.videoFile ? `/api/showcase/${item.id}/video` : null,
    embedUrl: item.videoUrl ? toEmbedUrl(item.videoUrl) : null,
    videoUrl: item.videoUrl,
    cheers: item.cheers?.length ?? 0,
    views: item.viewers?.length ?? 0,
    cheeredByMe: Boolean(item.cheers?.includes(user.id)),
  };
}

router.get('/', (req, res) => {
  const scope = req.query.scope === 'mine' ? 'mine' : 'community';
  const items = db
    .all('showcase', (i) => (scope === 'mine' ? i.userId === req.user.id : i.visibility === 'community' && i.status === 'approved'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((i) => serialize(i, req.user));
  res.json({ items });
});

router.get('/:id/video', (req, res) => {
  const item = db.get('showcase', req.params.id);
  if (!item?.videoFile || !isVisible(item, req.user)) return res.status(404).end();
  return sendUpload(req, res, 'showcase', item.videoFile);
});

const postLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, keyGenerator: (req) => req.user.id, message: { error: 'You have posted a lot this hour. Try again later.' } });

const PostSchema = z.object({
  title: z.string().trim().min(3, 'Give your video a title (3+ characters).').max(100),
  description: z.string().trim().max(1500).optional().default(''),
  channel: z.enum(['social', 'digital-ad', 'outdoor']).default('social'),
  tags: z
    .string()
    .optional()
    .transform((s) => (s ?? '').split(/[,\n]/).map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean).slice(0, 6)),
  visibility: z.enum(['private', 'community']).default('private'),
  videoUrl: z.string().trim().url().refine((u) => u.startsWith('https://'), 'Video links must start with https://').optional().or(z.literal('')),
});

router.post('/', postLimiter, upload.single('video'), async (req, res) => {
  const parsed = PostSchema.safeParse(req.body);
  if (!parsed.success) {
    removeUpload('showcase', req.file?.filename);
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const d = parsed.data;
  if (!req.file && !d.videoUrl) return res.status(400).json({ error: 'Upload your video or paste a link to it.' });
  const admin = req.user.role === 'admin';
  const item = await db.insert('showcase', {
    userId: req.user.id,
    title: d.title,
    description: d.description,
    channel: d.channel,
    tags: d.tags,
    visibility: d.visibility,
    status: d.visibility === 'community' && !admin ? 'pending' : 'approved',
    videoFile: req.file?.filename ?? null,
    videoUrl: d.videoUrl || null,
    cheers: [],
  });
  // posting is free, but the +20 XP is once a day so spam posts can't farm XP
  const postXp = req.user.showcaseXpDay === new Date().toISOString().slice(0, 10) ? 0 : 20;
  if (postXp) await db.update('users', req.user.id, { showcaseXpDay: new Date().toISOString().slice(0, 10) });
  const newBadges = await reward(req.user, { xp: postXp, badges: ['showcase'] });
  const play = await activity(req.user, 'showcase');
  res.status(201).json({ item: serialize(item, req.user), newBadges: [...newBadges, ...play.newBadges], xpEarned: postXp, play });
});

router.patch('/:id', async (req, res) => {
  const item = db.get('showcase', req.params.id);
  if (!item || item.userId !== req.user.id) return res.status(404).json({ error: 'Video not found.' });
  const parsed = z.object({ visibility: z.enum(['private', 'community']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid visibility.' });
  const v = parsed.data.visibility;
  // Going public needs a (new) admin review unless it was already approved for the community.
  const alreadyPublic = item.visibility === 'community' && item.status === 'approved';
  const status = v === 'private' || req.user.role === 'admin' || alreadyPublic ? 'approved' : 'pending';
  res.json({ item: serialize(await db.update('showcase', item.id, { visibility: v, status }), req.user) });
});

router.delete('/:id', async (req, res) => {
  const item = db.get('showcase', req.params.id);
  if (!item || (item.userId !== req.user.id && req.user.role !== 'admin')) return res.status(404).json({ error: 'Video not found.' });
  removeUpload('showcase', item.videoFile);
  await db.remove('showcase', item.id);
  res.json({ ok: true });
});

router.post('/:id/cheer', async (req, res) => {
  const item = db.get('showcase', req.params.id);
  if (!item || !isVisible(item, req.user)) return res.status(404).json({ error: 'Video not found.' });
  const cheers = new Set(item.cheers ?? []);
  const adding = !cheers.has(req.user.id);
  adding ? cheers.add(req.user.id) : cheers.delete(req.user.id);
  const play = adding && item.userId !== req.user.id ? await activity(req.user, 'showcase') : null;
  res.json({ item: serialize(await db.update('showcase', item.id, { cheers: [...cheers] }), req.user), play });
});

// ---- views (unique signed-in viewers, never the owner) ------------------------------------
router.post('/:id/view', async (req, res) => {
  const item = db.get('showcase', req.params.id);
  if (!item || !isVisible(item, req.user)) return res.status(404).json({ error: 'Video not found.' });
  const viewers = item.viewers ?? [];
  const counts = item.visibility === 'community' && item.status === 'approved' && item.userId !== req.user.id && !viewers.includes(req.user.id);
  if (counts) await db.update('showcase', item.id, { viewers: [...viewers, req.user.id] });
  res.json({ views: (item.viewers ?? viewers).length });
});

// ---- Medal Club (junior physical reward) -------------------------------------------------
// Juniors (kid accounts, run by a parent) submit a marketing video link and its view count.
// Videos posted in the Marketcraft Showcase are verified automatically from unique member views;
// links on other sites are checked by an admin. Once a submission is verified at 1,000+ views,
// the parent fills in the "Claim your physical medal" form. The address is shown only to the
// admin and deleted as soon as the medal ships (or the claim is declined).
// Statuses: submitted -> verified | below | declined; verified -> claimed -> shipped.
const MILESTONES = [100, 250, 500, 1000];
const myMedals = (userId) => db.all('medals', (m) => m.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const owner = (m) => db.get('users', m.userId);
const claimOut = (m, admin = false) =>
  m && {
    id: m.id,
    status: m.status === 'requested' ? 'claimed' : m.status,
    source: m.source,
    platform: m.platform ?? null,
    showcaseId: m.showcaseId ?? null,
    showcaseTitle: m.showcaseId ? db.get('showcase', m.showcaseId)?.title ?? null : null,
    externalUrl: m.externalUrl ?? null,
    views: m.views,
    verifiedViews: m.verifiedViews ?? null,
    note: m.note ?? null,
    createdAt: m.createdAt,
    verifiedAt: m.verifiedAt ?? null,
    shippedAt: m.shippedAt ?? null,
    // the full address is only ever shown to admins, and only until the medal ships
    shipTo: admin ? m.shipping ?? null : m.shipping ? { city: m.shipping.city, country: m.shipping.country } : null,
    ...(admin ? { learner: owner(m)?.name ?? 'Former learner', parentName: owner(m)?.parentName ?? null, contactEmail: owner(m)?.email ?? null } : {}),
  };

router.get('/medal/status', (req, res) => {
  const videos = db
    .all('showcase', (i) => i.userId === req.user.id && i.visibility === 'community' && i.status === 'approved')
    .map((i) => ({ id: i.id, title: i.title, views: i.viewers?.length ?? 0 }))
    .sort((a, b) => b.views - a.views);
  const subs = myMedals(req.user.id);
  const best = Math.max(0, videos[0]?.views ?? 0, ...subs.filter((m) => m.status !== 'declined').map((m) => m.verifiedViews ?? 0));
  const claimed = subs.find((m) => ['claimed', 'requested', 'shipped'].includes(m.status));
  res.json({
    junior: req.user.role === 'kid',
    threshold: MEDAL_VIEWS,
    milestones: MILESTONES.map((n) => ({ views: n, reached: best >= n })),
    bestVerifiedViews: best,
    videos,
    submissions: subs.map((m) => claimOut(m)),
    claim: claimOut(claimed ?? subs[0] ?? null),
  });
});

const medalLimiter = rateLimit({ windowMs: 24 * 60 * 60 * 1000, limit: 12, keyGenerator: (req) => req.user.id, message: { error: 'Too many medal requests today. Try again tomorrow.' } });
const line = (min, max, msg) => z.string().trim().min(min, msg).max(max);
const SubmitSchema = z.object({
  source: z.enum(['marketcraft', 'external']),
  showcaseId: z.string().optional(),
  url: z.string().trim().url('Paste the full link to your video.').refine((u) => u.startsWith('https://'), 'The link must start with https://').optional().or(z.literal('')),
  platform: z.string().trim().max(30).optional(),
  views: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
});
const ShippingSchema = z.object({
  parentConfirm: z.literal(true, { error: 'A parent or guardian must confirm the address.' }),
  shipping: z.object({
    recipientName: line(2, 80, 'Enter the parent or guardian\'s name.'),
    line1: line(3, 120, 'Enter the street address.'),
    line2: z.string().trim().max(120).optional().default(''),
    city: line(2, 60, 'Enter the city or town.'),
    region: z.string().trim().max(60).optional().default(''),
    postalCode: line(2, 20, 'Enter the postal or ZIP code.'),
    country: line(2, 60, 'Enter the country.'),
  }),
});

/** Step 1: submit a video for verification. */
router.post('/medal/submit', medalLimiter, async (req, res) => {
  if (req.user.role !== 'kid') return res.status(403).json({ error: 'The Medal Club is for Junior Creators accounts.' });
  const subs = myMedals(req.user.id);
  if (subs.some((m) => ['claimed', 'requested', 'shipped'].includes(m.status))) return res.status(409).json({ error: 'You already earned your medal. Amazing work!' });
  if (subs.some((m) => ['submitted', 'verified'].includes(m.status))) return res.status(409).json({ error: 'You already have a video in the Medal Club. Check its status below.' });
  const parsed = SubmitSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const d = parsed.data;
  if (d.source === 'marketcraft') {
    const item = d.showcaseId && db.get('showcase', d.showcaseId);
    if (!item || item.userId !== req.user.id) return res.status(404).json({ error: 'Choose one of your own Showcase videos.' });
    if (item.visibility !== 'community' || item.status !== 'approved') return res.status(400).json({ error: 'The video must be approved for the community first.' });
    const views = item.viewers?.length ?? 0;
    if (views < MEDAL_VIEWS) return res.status(400).json({ error: `This video has ${views} of ${MEDAL_VIEWS} views so far. Keep sharing!` });
    const m = await db.insert('medals', { userId: req.user.id, source: 'marketcraft', showcaseId: item.id, views, verifiedViews: views, verifiedAt: new Date().toISOString(), status: 'verified', shipping: null });
    const newBadges = await reward(req.user, { xp: 100, badges: ['medal'] });
    return res.status(201).json({ submission: claimOut(m), newBadges });
  }
  if (!d.url) return res.status(400).json({ error: 'Paste the link to your video (for example on YouTube).' });
  if ((d.views ?? 0) < 1) return res.status(400).json({ error: 'How many views does it have right now?' });
  const m = await db.insert('medals', { userId: req.user.id, source: 'external', externalUrl: d.url, platform: d.platform || null, views: d.views, verifiedViews: null, status: 'submitted', shipping: null });
  res.status(201).json({ submission: claimOut(m) });
});

/** Step 2 (after verification at 1,000+ views): a parent claims the physical medal. */
router.post('/medal/claim/:id', medalLimiter, async (req, res) => {
  const m = db.get('medals', req.params.id);
  if (!m || m.userId !== req.user.id) return res.status(404).json({ error: 'Submission not found.' });
  if (m.status !== 'verified') return res.status(400).json({ error: m.status === 'submitted' ? 'Your video is still being checked. You can claim once it\'s verified.' : 'This submission can\'t be claimed.' });
  const parsed = ShippingSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const saved = await db.update('medals', m.id, { shipping: parsed.data.shipping, status: 'claimed', claimedAt: new Date().toISOString() });
  res.json({ claim: claimOut(saved) });
});

router.get('/medal/claims', requireAdmin, (req, res) => {
  const claims = db.all('medals').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((m) => claimOut(m, true));
  res.json({ claims, threshold: MEDAL_VIEWS });
});

/** Admin: verify a link's views, mark shipped, or decline. Shipping or declining deletes the address. */
router.post('/medal/claims/:id', requireAdmin, async (req, res) => {
  const parsed = z.object({ status: z.enum(['verified', 'shipped', 'declined']), verifiedViews: z.coerce.number().int().min(0).optional(), note: z.string().trim().max(300).optional() }).safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'Choose verify, shipped or decline.' });
  const m = db.get('medals', req.params.id);
  if (!m) return res.status(404).json({ error: 'Submission not found.' });
  const { status, verifiedViews, note } = parsed.data;
  const was = m.status;
  if (status === 'verified' && !['submitted', 'below'].includes(was)) return res.status(400).json({ error: 'Only submitted videos can be verified.' });
  const patch = { note: note || m.note || null };
  if (status === 'verified') {
    const v = verifiedViews ?? m.views ?? 0;
    patch.verifiedViews = v;
    patch.verifiedAt = new Date().toISOString();
    patch.status = v >= MEDAL_VIEWS ? 'verified' : 'below';
    if (patch.status === 'below' && !note) patch.note = `We counted ${v} views. Keep sharing and submit again when you pass ${MEDAL_VIEWS}!`;
  } else if (status === 'shipped') {
    if (!['claimed', 'requested'].includes(m.status)) return res.status(400).json({ error: 'Only claimed medals can be marked shipped.' });
    Object.assign(patch, { status: 'shipped', shippedAt: new Date().toISOString(), shipping: null });
  } else {
    Object.assign(patch, { status: 'declined', shipping: null });
  }
  const saved = await db.update('medals', m.id, patch);
  if (saved.status === 'verified' && was !== 'verified') {
    const o = owner(saved);
    if (o) await reward(o, { xp: 100, badges: ['medal'] });
  }
  res.json({ claim: claimOut(saved, true) });
});

// ---- admin moderation ---------------------------------------------------------
router.get('/review/queue', requireAdmin, (req, res) => {
  const items = db.all('showcase', (i) => i.visibility === 'community' && i.status === 'pending').map((i) => serialize(i, req.user));
  res.json({ items });
});

router.post('/:id/review', requireAdmin, async (req, res) => {
  const parsed = z.object({ status: z.enum(['approved', 'rejected']), note: z.string().trim().max(300).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Choose approve or reject.' });
  const item = db.get('showcase', req.params.id);
  if (!item) return res.status(404).json({ error: 'Video not found.' });
  res.json({ item: serialize(await db.update('showcase', item.id, { status: parsed.data.status, reviewNote: parsed.data.note || null, reviewedAt: new Date().toISOString() }), req.user) });
});

export default router;
