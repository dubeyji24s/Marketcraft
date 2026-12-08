// Daily engagement: today's streak + mission, swipe-lesson completion and the Idea Board.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { reward, activity } from '../progress.js';
import { IDEA_XP_CAP } from '../play/rules.js';
import { todaySummary, levelInfo, levelTitle, PLAN_ORDER, ideaProgress, ideaReward, IDEA_LIMIT, dayKey, flashbackPicks, SCENE_TYPES, storyboardScore, PREMIUM, PREMIUM_COST, xpBalance } from '../play/rules.js';
import { SCENARIOS } from '../lessons-scenarios.js';
import { verifyCode, trackOf } from './studio.js';
import { buildCourse, markStep, closeCompletedDays, profileFromAnswers } from '../play/course.js';

const router = Router();
router.use(requireAuth);

const visibleLesson = (u) => (l) => l.published && (u.role === 'admin' || !l.audiences || l.audiences.includes(u.role));

/** Next lesson in the month plan the learner hasn't finished. */
function nextLesson(u) {
  const lessons = db.all('lessons', visibleLesson(u));
  const bySlug = new Map(lessons.map((l) => [l.slug, l]));
  const l = PLAN_ORDER.map((s) => bySlug.get(s)).find((x) => x && !u.completedLessons.includes(x.id));
  return l ? { id: l.id, title: l.title, estimatedMinutes: l.estimatedMinutes, day: PLAN_ORDER.filter((s) => bySlug.has(s)).indexOf(l.slug) + 1 } : null;
}

/** The learner's personalised course (closes any day whose steps were finished elsewhere). */
export async function courseFor(user) {
  const lessons = db.all('lessons', visibleLesson(user)).filter((l) => l.slug).map((l) => ({ id: l.id, slug: l.slug, title: l.title, estimatedMinutes: l.estimatedMinutes, hasScenario: Boolean(SCENARIOS[l.slug]) }));
  let course = buildCourse(user, lessons);
  const patch = closeCompletedDays(user, course);
  if (patch) {
    const before = course.done;
    await db.update('users', user.id, patch);
    course = buildCourse(user, lessons);
    await rewardDays(user, course, course.done - before);
  }
  return course;
}
async function rewardDays(user, course, newlyDone) {
  if (newlyDone <= 0) return [];
  if (course.finished) await issueCourseCertificate(user, course);
  return reward(user, { xp: 25 * newlyDone, badges: course.finished ? ['course-complete'] : [] });
}

const TRACK_NAMES = { junior: 'Junior Creators', growth: 'Growth Accelerator', executive: 'Executive Pro' };
/** Certificate of Completion for the whole personalised course, designed for the learner's track. */
export async function issueCourseCertificate(user, course) {
  if (db.find('certificates', (c) => c.userId === user.id && c.kind === 'course')) return null;
  const track = trackOf(user.role);
  return db.insert('certificates', {
    userId: user.id,
    recipientName: user.name,
    challengeId: null,
    challengeTitle: `${TRACK_NAMES[track]}: Low-Cost Direct-to-Consumer Marketing`,
    kind: 'course',
    badge: 'Course Graduate',
    color: track === 'executive' ? '#d4af37' : track === 'junior' ? '#ff7aa8' : '#2dd4bf',
    tier: 'Completed',
    score: null,
    days: course.total,
    issuedAt: new Date().toISOString(),
    verifyCode: verifyCode(),
    track,
  });
}

// ---- personalisation test + course ---------------------------------------------------------
router.put('/profile', async (req, res) => {
  const answers = req.body?.answers;
  if (!answers || typeof answers !== 'object') return res.status(400).json({ error: 'Answer the quick questions first.' });
  const personal = { ...profileFromAnswers(req.user.role, answers), takenAt: new Date().toISOString() };
  await db.update('users', req.user.id, { personal, course: req.user.course ?? { startedAt: dayKey(), days: {} } });
  res.json({ personal, course: await courseFor(req.user) });
});

router.get('/course', async (req, res) => {
  res.json({ course: await courseFor(req.user) });
});

router.post('/course/:day/step', async (req, res) => {
  const course = await courseFor(req.user);
  const r = markStep(req.user, course, Number(req.params.day), String(req.body?.step ?? ''));
  if (r.error) return res.status(400).json({ error: r.error });
  await db.update('users', req.user.id, r.patch);
  const after = await courseFor(req.user);
  let newBadges = [];
  let play = null;
  if (r.justFinished) {
    newBadges = await rewardDays(req.user, after, 1);
    play = await activity(req.user, 'course');
    newBadges = [...newBadges, ...play.newBadges];
  }
  res.json({ course: after, dayFinished: r.justFinished, xpEarned: r.justFinished ? 25 : 0, newBadges, play });
});

router.get('/today', async (req, res) => {
  const u = req.user;
  const lvl = levelInfo(u.xp);
  const course = await courseFor(u);
  res.json({
    ...todaySummary(u),
    level: { ...lvl, title: levelTitle(u.role, lvl.level) },
    nextLesson: nextLesson(u),
    personalized: Boolean(u.personal),
    course: { total: course.total, done: course.done, nextUnlock: course.nextUnlock, finished: course.finished, current: course.current && { day: course.current.day, title: course.current.title, minutes: course.current.minutes, lessonId: course.current.lessonId } },
    cardsDone: u.cardsDone?.length ?? 0,
    ideas: db.all('ideas', (i) => i.userId === u.id).length,
  });
});

// ---- swipe lessons -----------------------------------------------------------------------
router.post('/cards/:lessonId', async (req, res) => {
  const lesson = db.get('lessons', req.params.lessonId);
  if (!lesson || !(visibleLesson(req.user)(lesson) || lesson.ownerId === req.user.id)) return res.status(404).json({ error: 'Lesson not found.' });
  const done = req.user.cardsDone ?? [];
  const first = !done.includes(lesson.id) && lesson.ownerId !== req.user.id;
  let newBadges = [];
  if (first) {
    await db.update('users', req.user.id, { cardsDone: [...done, lesson.id] });
    newBadges = await reward(req.user, { xp: 10, badges: done.length + 1 >= 5 ? ['swiper'] : [] });
  }
  const play = await activity(req.user, 'cards');
  res.json({ xpEarned: first ? 10 : 0, newBadges: [...newBadges, ...play.newBadges], play });
});

// ---- "What would you do?" scenarios ----------------------------------------------------------
router.post('/scenario/:lessonId', async (req, res) => {
  const lesson = db.get('lessons', req.params.lessonId);
  const sc = lesson && SCENARIOS[lesson.slug];
  if (!lesson || !sc || !visibleLesson(req.user)(lesson)) return res.status(404).json({ error: 'Scenario not found.' });
  const choice = Number(req.body?.choice);
  if (!Number.isInteger(choice) || !sc.options[choice]) return res.status(400).json({ error: 'Pick one of the options.' });
  const done = req.user.scenariosDone ?? [];
  const first = !done.includes(lesson.id);
  let newBadges = [];
  if (first) {
    await db.update('users', req.user.id, { scenariosDone: [...done, lesson.id] });
    newBadges = await reward(req.user, { xp: 5, badges: done.length + 1 >= 10 ? ['decider'] : [] });
  }
  const play = await activity(req.user, 'scenario');
  res.json({ best: sc.options[choice].best, xpEarned: first ? 5 : 0, newBadges: [...newBadges, ...play.newBadges], play });
});

// ---- daily Flashback: spaced review of finished lessons ---------------------------------------
router.get('/review', (req, res) => {
  const lessons = db.all('lessons', (l) => req.user.completedLessons.includes(l.id) && (l.quiz?.length ?? 0) > 0);
  const today = dayKey();
  const picks = flashbackPicks(lessons.map((l) => ({ id: l.id, count: l.quiz.length })), `${req.user.id}:${today}`, 3);
  const questions = picks.map(({ id, index }) => {
    const l = lessons.find((x) => x.id === id);
    const q = l.quiz[index];
    return { lessonId: l.id, lessonTitle: l.title, index, question: q.question, options: q.options };
  });
  res.json({ date: today, questions, doneToday: req.user.reviewLast === today });
});

router.post('/review/done', async (req, res) => {
  const today = dayKey();
  if (req.user.reviewLast === today) return res.json({ xpEarned: 0, newBadges: [], play: null });
  const days = (req.user.reviewDays ?? 0) + 1;
  await db.update('users', req.user.id, { reviewLast: today, reviewDays: days });
  const newBadges = await reward(req.user, { xp: 10, badges: days >= 5 ? ['flashback'] : [] });
  const play = await activity(req.user, 'review');
  const course = await courseFor(req.user);
  if (course.current) {
    const r = markStep(req.user, course, course.current.day, 'review');
    if (!r.error) await db.update('users', req.user.id, r.patch);
  }
  res.json({ xpEarned: 10, newBadges: [...newBadges, ...play.newBadges], play });
});

const ideaLimiter = rateLimit({ windowMs: 60_000, limit: 60, keyGenerator: (req) => req.user.id, message: { error: 'Slow down a little — your work is saved.' } });

// ---- practice activities (Poster Detective, Launch Simulator): XP the first time, streak every day ----
const PRACTICE = { detective: { xp: 20, badge: 'detective' }, launch: { xp: 20, badge: 'launcher' } };
router.post('/practice-done', async (req, res) => {
  const kind = String(req.body?.kind ?? '');
  const p = PRACTICE[kind];
  if (!p) return res.status(400).json({ error: 'Unknown activity.' });
  const done = req.user.practiceDone ?? [];
  const first = !done.includes(kind);
  let newBadges = [];
  if (first) {
    await db.update('users', req.user.id, { practiceDone: [...done, kind] });
    newBadges = await reward(req.user, { xp: p.xp, badges: [p.badge] });
  }
  const play = await activity(req.user, kind);
  res.json({ xpEarned: first ? p.xp : 0, newBadges: [...newBadges, ...play.newBadges], play });
});

// ---- XP wallet & premium tools (500 XP each) ----
router.get('/premium', (req, res) => {
  res.json({ cost: PREMIUM_COST, balance: xpBalance(req.user), spent: req.user.xpSpent ?? 0, xp: req.user.xp ?? 0, unlocked: req.user.premium ?? [], catalog: PREMIUM });
});
router.post('/premium/:id', async (req, res) => {
  const item = PREMIUM.find((p) => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Tool not found.' });
  const unlocked = req.user.premium ?? [];
  if (unlocked.includes(item.id)) return res.status(409).json({ error: 'Already unlocked.' });
  if (xpBalance(req.user) < PREMIUM_COST) return res.status(400).json({ error: `You need ${PREMIUM_COST} XP to unlock this. Keep learning to earn more!` });
  await db.update('users', req.user.id, { xpSpent: (req.user.xpSpent ?? 0) + PREMIUM_COST, premium: [...unlocked, item.id] });
  res.json({ unlocked: [...unlocked, item.id], balance: xpBalance(req.user) });
});

// ---- checklists (online / offline marketing): progress saved per learner ----
const CHECKLISTS = ['online', 'offline'];
router.get('/checklists', (req, res) => res.json({ checklists: req.user.checklists ?? {} }));
router.put('/checklists/:id', async (req, res) => {
  if (!CHECKLISTS.includes(req.params.id)) return res.status(404).json({ error: 'Checklist not found.' });
  const parsed = z.object({ done: z.array(z.string().regex(/^[a-z0-9]{1,8}$/)).max(60) }).safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid checklist.' });
  const checklists = { ...(req.user.checklists ?? {}), [req.params.id]: [...new Set(parsed.data.done)] };
  await db.update('users', req.user.id, { checklists });
  res.json({ checklists });
});

// ---- drag-and-drop ad storyboards ------------------------------------------------------------
const SceneSchema = z.object({
  id: z.string().min(1).max(12),
  type: z.enum(SCENE_TYPES),
  say: z.string().trim().max(160).optional().default(''),
  show: z.string().trim().max(160).optional().default(''),
  visual: z.string().max(20).optional().default('camera'),
  seconds: z.coerce.number().int().min(1).max(20),
});
const StoryboardSchema = z.object({
  title: z.string().trim().max(80).optional().default(''),
  product: z.string().trim().max(80).optional().default(''),
  length: z.union([z.literal(30), z.literal(60)]).default(30),
  scenes: z.array(SceneSchema).max(10).default([]),
});
router.get('/storyboards', (req, res) => {
  res.json({ storyboards: db.all('storyboards', (s) => s.userId === req.user.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) });
});
router.post('/storyboards', ideaLimiter, async (req, res) => {
  if (db.all('storyboards', (s) => s.userId === req.user.id).length >= 20) return res.status(400).json({ error: 'You can keep up to 20 storyboards. Delete one to start another.' });
  const parsed = StoryboardSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  res.status(201).json({ storyboard: await db.insert('storyboards', { ...parsed.data, userId: req.user.id, rewarded: false }) });
});
router.put('/storyboards/:id', ideaLimiter, async (req, res) => {
  const sb = db.get('storyboards', req.params.id);
  if (!sb || sb.userId !== req.user.id) return res.status(404).json({ error: 'Storyboard not found.' });
  const parsed = StoryboardSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  let saved = await db.update('storyboards', sb.id, parsed.data);
  let xpEarned = 0;
  let newBadges = [];
  let play = null;
  if (!saved.rewarded && storyboardScore(saved) === 5 && req.user.storyboardXpDay !== dayKey()) {
    saved = await db.update('storyboards', sb.id, { rewarded: true });
    await db.update('users', req.user.id, { storyboardXpDay: dayKey() });
    xpEarned = 20;
    newBadges = await reward(req.user, { xp: 20, badges: ['storyboarder'] });
    play = await activity(req.user, 'storyboard');
    newBadges = [...newBadges, ...play.newBadges];
  }
  res.json({ storyboard: saved, xpEarned, newBadges, play });
});
router.delete('/storyboards/:id', async (req, res) => {
  const sb = db.get('storyboards', req.params.id);
  if (!sb || sb.userId !== req.user.id) return res.status(404).json({ error: 'Storyboard not found.' });
  await db.remove('storyboards', sb.id);
  res.json({ ok: true });
});

// ---- Idea Board ---------------------------------------------------------------------------
const text = (max) => z.string().trim().max(max).optional().default('');
const IdeaSchema = z.object({
  emoji: z.string().trim().max(8).optional().default('💡'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#7c5cff'),
  name: text(60),
  what: text(300),
  who: z.array(z.string().trim().min(1).max(40)).max(8).optional().default([]),
  whoText: text(200),
  special: text(300),
  cost: z.union([z.number().min(0).max(1_000_000), z.literal('')]).optional().default(''),
  price: z.union([z.number().min(0).max(1_000_000), z.literal('')]).optional().default(''),
  channels: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  slogan: text(120),
  picture: z
    .string()
    .max(450_000, 'That picture is too big. Try a smaller one.')
    .refine((s) => !s || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s), 'Pictures must be PNG, JPG or WebP.')
    .optional()
    .default(''),
});

const ideaOut = (i) => ({ ...i, progress: ideaProgress(i) });

router.get('/ideas', (req, res) => {
  const ideas = db.all('ideas', (i) => i.userId === req.user.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ ideas: ideas.map(ideaOut) });
});

async function rewardIdea(user, idea) {
  const r = ideaReward(idea);
  if (!r.fresh.length) return { xpEarned: 0, newBadges: [], play: null, idea };
  const saved = await db.update('ideas', idea.id, { awarded: r.awarded });
  const xp = Math.max(0, Math.min(r.xp, IDEA_XP_CAP - (user.ideaXp ?? 0)));
  if (xp) await db.update('users', user.id, { ideaXp: (user.ideaXp ?? 0) + xp });
  const newBadges = await reward(user, { xp, badges: r.complete ? ['idea-builder'] : [] });
  const play = await activity(user, 'idea');
  return { xpEarned: xp, newBadges: [...newBadges, ...play.newBadges], play, idea: saved };
}

router.post('/ideas', ideaLimiter, async (req, res) => {
  if (db.all('ideas', (i) => i.userId === req.user.id).length >= IDEA_LIMIT) return res.status(400).json({ error: `You can keep up to ${IDEA_LIMIT} ideas. Delete one to start another.` });
  const parsed = IdeaSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const idea = await db.insert('ideas', { ...parsed.data, userId: req.user.id, awarded: [] });
  const r = await rewardIdea(req.user, idea);
  res.status(201).json({ idea: ideaOut(r.idea), xpEarned: r.xpEarned, newBadges: r.newBadges, play: r.play });
});

router.put('/ideas/:id', ideaLimiter, async (req, res) => {
  const idea = db.get('ideas', req.params.id);
  if (!idea || idea.userId !== req.user.id) return res.status(404).json({ error: 'Idea not found.' });
  const parsed = IdeaSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const saved = await db.update('ideas', idea.id, parsed.data);
  const r = await rewardIdea(req.user, saved);
  res.json({ idea: ideaOut(r.idea), xpEarned: r.xpEarned, newBadges: r.newBadges, play: r.play });
});

router.delete('/ideas/:id', async (req, res) => {
  const idea = db.get('ideas', req.params.id);
  if (!idea || idea.userId !== req.user.id) return res.status(404).json({ error: 'Idea not found.' });
  await db.remove('ideas', idea.id);
  res.json({ ok: true });
});

export default router;
