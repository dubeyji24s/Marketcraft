// Preview-only simulated server. Mirrors the real API's rules (85% pass mark, 18+
// ambassadors, parent accounts for kids, showcase approval) with data kept in this
// browser. AI features answer with a clear "needs the full app" message.
import DATA from './data.json';
import { runStarter } from '@starter';
import { checkRelevance, checkRequest, docText } from '@guard';
import { PRACTICE_BRANDS, practiceBrand } from '@practice';
import { connectionPlan } from '@connect';
import { buildCourse, markStep, closeCompletedDays, profileFromAnswers } from '@course';
import { storyboardScore, SCENE_TYPES, PREMIUM, PREMIUM_COST, xpBalance, SPOTLIGHT_SECONDS, SPOTLIGHT_XP, SPOTLIGHT_DAILY_CAP, AD_STUDY_XP } from '@play';
import { applyActivity, todaySummary, levelInfo, levelTitle, PLAN_ORDER, ideaProgress, ideaReward, IDEA_LIMIT, MEDAL_VIEWS, dayKey, flashbackPicks } from '@play';

const KEY = 'mc-preview-db-v14';
const trackOf = (role) => (role === 'kid' ? 'junior' : role === 'professional' || role === 'admin' ? 'executive' : 'growth');
const TRACK_NAMES = { junior: 'Junior Creators', growth: 'Growth Accelerator', executive: 'Executive Pro' };
const AI_OFF = 'This AI feature needs the full Marketcraft app. Everything else in this preview works.';
const ROLE_LABELS = { kid: 'Junior Creator', adult: 'Growth Accelerator', professional: 'Executive Pro', admin: 'Admin' };
const id = () => Math.random().toString(36).slice(2, 12);
const now = () => new Date().toISOString();
const code = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

// ---- store ----------------------------------------------------------------------
let mem = null;
function seed() {
  const t = now();
  const stamp = (o) => ({ id: id(), createdAt: t, updatedAt: t, ...o });
  const users = [
    stamp({ uid: 'demo-admin', email: 'admin@preview.marketcraft', emailVerified: true, provider: 'password', name: 'Course Admin', role: 'admin', adultConfirmedAt: t, xp: 0, badges: [], completedLessons: [] }),
    stamp({ uid: 'demo-adult', email: 'learner@preview.marketcraft', emailVerified: true, provider: 'password', name: 'Ava Learner', role: 'adult', adultConfirmedAt: t, xp: 0, badges: [], completedLessons: [] }),
    stamp({ uid: 'demo-kid', email: 'parent@preview.marketcraft', emailVerified: true, provider: 'password', name: 'Leo', role: 'kid', ageGroup: 'under13', accountHolder: 'parent', parentName: 'Sam', guardianEmail: 'parent@preview.marketcraft', xp: 0, badges: [], completedLessons: [] }),
  ];
  const grad = stamp({ uid: 'demo-grad', email: 'graduate@preview.marketcraft', emailVerified: true, provider: 'password', name: 'Jordan Graduate', role: 'professional', adultConfirmedAt: t, xp: 420, badges: ['first-lesson', 'first-pitch', 'certified', 'ambassador', 'brand-certified'], completedLessons: [], ambassador: { code: 'GRAD2026', joinedAt: t }, personal: { ...profileFromAnswers('professional', { business: 'founder', level: 'growing', goal: 'creative', interests: ['social'], format: 'swipe', minutes: 15 }), takenAt: t }, lab: { brand: { name: 'Bright Scarves Co.', website: '', tagline: 'Cozy handmade scarves for every season', description: 'Hand-knitted wool and cotton scarves made in small batches.', products: 'Wool scarf $28\nCotton summer scarf $22', audience: 'Gift shoppers and people who love handmade goods', keyMessages: 'Handmade, soft, made to last', offers: '', voice: 'Warm and friendly', dos: '', donts: '', hashtags: '#BrightScarves' } } });
  users.push(grad);
  const challenges = DATA.challenges.map((c) => stamp(c));
  const missionC = challenges.find((c) => c.kind === 'ambassador');
  const practiceC = challenges[0];
  const certificates = [
    { id: id(), userId: grad.id, recipientName: grad.name, challengeId: practiceC.id, challengeTitle: practiceC.title, kind: 'practice', badge: practiceC.certificateBadge, color: practiceC.color, tier: 'Certified', score: 90, issuedAt: t, verifyCode: code(10) },
    { id: id(), userId: grad.id, recipientName: grad.name, challengeId: missionC.id, challengeTitle: 'Ambassador Mission: Grow the Partner Website', kind: 'ambassador', badge: 'Certified Brand Ambassador', color: missionC.color, tier: 'Certified', score: 88, issuedAt: t, verifyCode: code(10) },
  ];
  return {
    session: null,
    designs: [],
    toolRuns: [
      { id: id(), userId: grad.id, scope: 'lab', toolId: 'social-post', createdAt: t, inputs: {}, output: {
        options: [
          { style: 'Example: personal story', hook: 'I knit this scarf on a rainy Sunday', caption: 'Every Bright Scarves piece is hand-knitted in small batches, so no two are exactly alike. Which colour would you gift? (example)', hashtags: ['BrightScarves', 'handmade'], callToAction: 'Shop the new colours', visualIdea: 'Close-up of hands knitting by a window' },
          { style: 'Example: gift idea', hook: 'The cozy gift they will actually use', caption: 'Soft, handmade and made to last: a Bright Scarves wool scarf is the gift that gets worn all winter. (example)', hashtags: ['GiftIdeas', 'BrightScarves'], callToAction: 'Order before the holidays', visualIdea: 'Scarf wrapped in a gift box' },
        ],
        disclosureLine: 'Not needed: this is your own brand.', bestTimeToPost: 'Weekday evenings',
      } },
      { id: id(), userId: grad.id, scope: 'lab', toolId: 'video-script', createdAt: t, inputs: {}, output: {
        title: 'Example: 15-second scarf reel',
        hook: 'Rainy day? Wrap up in colour.',
        scenes: [
          { time: '0:00-0:03', visual: 'Rain on the window', voiceover: 'Rainy day?', onScreenText: 'Rainy day?' },
          { time: '0:03-0:07', visual: 'Hands knitting', voiceover: 'Every scarf is hand-knitted', onScreenText: 'Hand-knitted in small batches' },
          { time: '0:07-0:11', visual: 'Scarf being wrapped', voiceover: 'Soft, warm, made to last', onScreenText: 'Soft · Warm · Made to last' },
          { time: '0:11-0:15', visual: 'Logo', voiceover: 'Find yours today', onScreenText: 'Bright Scarves Co.' },
        ],
        callToAction: 'Link in bio', shotList: ['Window', 'Knitting close-up', 'Gift wrap'], filmingTips: ['Use window light'], disclosureLine: 'Not needed: own brand.',
      } },
    ],
    certificates,
    users,
    lessons: DATA.lessons.map((l) => stamp({ ...l, generatedBy: 'staff', published: true, originality: { score: 100, passed: true, revisions: 0 } })),
    challenges,
    interviews: DATA.interviews.map((i) => stamp(i)),
    submissions: [],
    brief: { displayName: 'Partner Website', name: 'Partner Website', description: 'A smart shopping website that curates the top 6 products for any need, from gifts to winter boots.', products: 'Curated top-6 product lists\nGift finder', hashtags: '#PartnerPicks', keyMessages: 'Saves time\nHonest picks', website: '', tagline: '', audience: '', offers: '', voice: '', dos: '', donts: '' },
    showcase: [
      stamp({ userId: users[1].id, title: 'Sample: 30-second bakery reel', description: 'Example community post. Hook: steam rising from fresh bread. Target: local families. CTA: visit Saturday.', channel: 'social', tags: ['bakery', 'reel'], visibility: 'community', status: 'approved', videoUrl: 'https://www.youtube.com/', cheers: [] }),
      stamp({ userId: users[2].id, title: 'Sample: lemonade stand sign', description: 'Example of a community post waiting for admin approval.', channel: 'outdoor', tags: ['kids'], visibility: 'community', status: 'pending', videoUrl: 'https://www.youtube.com/', cheers: [] }),
      stamp({ userId: users[2].id, title: 'Sample: cookie stand reel', description: 'Example junior video with 1,000 simulated views, so you can try the medal request.', channel: 'social', tags: ['kids', 'cookies'], visibility: 'community', status: 'approved', videoUrl: 'https://www.youtube.com/', cheers: [], viewers: Array.from({ length: MEDAL_VIEWS }, (_, i) => `sample-${i}`) }),
    ],
    ideas: [],
    medals: [],
    // fictional demo sponsors so the preview shows how sponsor slots look
    sponsors: [
      { id: 'demo-sp-1', createdAt: t, name: 'PixelPress Print Co. (demo)', kind: 'ad', headline: 'Flyers and posters from $9, ready tomorrow', body: 'Demo sponsor for this preview. Real sponsors are added by the admin.', cta: 'See print deals', url: 'https://example.com/', image: '', color: '#d4af37', placements: ['library', 'lesson', 'toolkit', 'launch'], topics: ['general'], startsAt: '', endsAt: '', active: true, impressions: 0, clicks: 0 },
      { id: 'demo-sp-2', createdAt: t, name: 'Harbor & Pine Coffee (demo)', kind: 'example', headline: 'Your 7am ritual, roasted down the street', body: 'Fresh beans every Friday · Free refill with your own cup', cta: 'Visit the shop', url: 'https://example.com/', image: '', color: '#f97316', placements: ['lab', 'storyboard'], topics: ['general'], startsAt: '', endsAt: '', active: true, impressions: 0, clicks: 0 },
    ],
    blobs: {},
  };
}
function db() {
  if (mem) return mem;
  try {
    mem = JSON.parse(localStorage.getItem(KEY)) || seed();
  } catch {
    mem = seed();
  }
  return mem;
}
function save() {
  try {
    const { blobs, ...rest } = mem;
    localStorage.setItem(KEY, JSON.stringify({ ...rest, blobs: {} }));
  } catch {
    /* storage unavailable: keep in memory */
  }
}
export function resetPreview() {
  mem = seed();
  save();
}

// ---- helpers ----------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, error, extra = {}) {
    super(error);
    this.status = status;
    this.extra = extra;
  }
}
const fail = (status, error, extra) => { throw new HttpError(status, error, extra); };
const me = () => db().users.find((u) => u.id === db().session) ?? null;
const need = () => me() ?? fail(401, 'Please log in to continue.');
const needAdmin = () => (need().role === 'admin' ? me() : fail(403, 'Admins only.'));
const pub = (u) => (u ? { ...u, uid: undefined, roleLabel: ROLE_LABELS[u.role] } : null);
const levelFor = (xp = 0) => Math.floor(Math.sqrt(xp / 50)) + 1;
const formObj = (body) => (body instanceof FormData ? Object.fromEntries([...body.entries()].filter(([, v]) => typeof v === 'string')) : body ?? {});
const fileOf = (body) => (body instanceof FormData ? body.get('video') : null);
function blobUrl(file) {
  if (!file || typeof file === 'string') return null;
  const url = URL.createObjectURL(file);
  db().blobs[url] = true;
  return url;
}
function embed(raw) {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtube.com' && u.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${u.searchParams.get('v')}`;
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
  } catch { /* ignore */ }
  return null;
}
function reward(user, xp, badges) {
  const fresh = badges.filter((b) => DATA.badges[b] && !user.badges.includes(b));
  user.xp = (user.xp || 0) + xp;
  user.badges = [...user.badges, ...fresh];
  return fresh.map((key) => ({ key, ...DATA.badges[key] }));
}
/** Streaks + daily mission (same rules as the server). */
function activity(u, kind) {
  const r = applyActivity(u, kind);
  Object.assign(u, r.patch);
  const newBadges = reward(u, r.bonusXp, r.streak.count >= 7 ? ['streak-7'] : []);
  return { streak: r.streak.count, streakUp: r.streakUp, missionDone: r.missionJustDone, bonusXp: r.bonusXp, newBadges };
}
const companyName = () => db().brief.displayName || 'Partner Website';
function personalize(c) {
  if (c.kind !== 'ambassador') return c;
  const f = (s) => (typeof s === 'string' ? s.replaceAll('{company}', companyName()) : s);
  return { ...c, title: f(c.title), product: f(c.product), brief: f(c.brief), certificateBadge: f(c.certificateBadge) };
}
const forRole = (u) => (c) => (u.role === 'admin' || c.audiences.includes(u.role)) && (c.kind !== 'ambassador' || u.role === 'admin' || Boolean(u.ambassador));
const visibleLesson = (u) => (l) => u.role === 'admin' || l.ownerId === u.id || (l.published && (!l.audiences || l.audiences.includes(u.role)));
const stripAnswers = (l) => ({ ...l, quiz: (l.quiz || []).map(({ answerIndex, ...q }) => q) });
const serializeSub = (s) => ({ ...s, videoSrc: s.videoBlob ?? null, embedUrl: s.videoUrl ? embed(s.videoUrl) : null });

// Offline scorer (same signals as the real server's demo mode)
const SIGNALS = {
  clarity: ['first', 'then', 'finally', 'step', 'hook', 'call to action', 'because', 'so that'],
  audience: ['customer', 'audience', 'parents', 'students', 'neighbors', 'teens', 'moms', 'local', 'age', 'who', 'people who'],
  value: ['benefit', 'save', 'unique', 'only', 'better', 'free', 'discount', 'why', 'problem', 'solve', 'buy', 'order'],
  visual: ['video', 'show', 'close-up', 'lighting', 'caption', 'text', 'color', 'sign', 'flyer', 'demo', 'thumbnail', 'background'],
  brand: ['#ad', 'ambassador', 'disclose', 'partner', 'brand', 'honest', 'official', 'link'],
  results: ['roi', 'kpi', 'conversion', 'budget', 'metric', 'target', '%', 'cost per', 'revenue', 'measure', 'test', 'cac', 'margin'],
};
const rubricKey = (challenge, role) => (challenge?.kind === 'ambassador' ? 'ambassador' : role === 'kid' ? 'junior' : role === 'professional' ? 'executive' : 'standard');
function evaluate(challenge, sub, role) {
  const rubric = DATA.rubrics[rubricKey(challenge, role)];
  const text = `${sub.explanation} ${sub.transcript ?? ''}`.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const scale = rubric.points / 25;
  const bonus = Math.min(7, Math.floor(words / 25));
  const criteria = rubric.criteria.map((r) => {
    const hits = SIGNALS[r.key].filter((s) => text.includes(s)).length;
    let score = 6 + hits * 3 + bonus;
    if (r.key === 'visual' && sub.frameCount) score += 4;
    if (r.key === 'value' && text.includes(challenge.product.toLowerCase().split(' ')[0])) score += 2;
    score = Math.max(0, Math.min(rubric.points, Math.round(Math.min(25, score) * scale)));
    return {
      key: r.key, label: r.label, max: rubric.points, score,
      evidence: hits ? `Your text touches on ${r.label.toLowerCase()} (${hits} signal${hits > 1 ? 's' : ''} found).` : `We didn't find much about ${r.label.toLowerCase()} yet.`,
      tip: `Strengthen ${r.label.toLowerCase()}: ${r.description}`,
    };
  });
  const total = criteria.reduce((s, c) => s + c.score, 0);
  const max = rubric.criteria.length * rubric.points;
  const percent = Math.round((total / max) * 100);
  const good = Math.round(rubric.points * 0.85);
  return {
    criteria, total, max, percent, passThreshold: DATA.passThreshold,
    passed: percent >= DATA.passThreshold, distinction: percent >= DATA.distinctionThreshold,
    strengths: criteria.filter((c) => c.score >= good).map((c) => `Good ${c.label.toLowerCase()}.`),
    nextSteps: criteria.filter((c) => c.score < good).map((c) => rubric.criteria.find((r) => r.key === c.key).description),
    encouragement: 'Preview scoring is a rough keyword guide. In the full app, the AI coach watches your frames and grades in detail.',
    mode: 'offline-demo', evaluatedAt: now(),
  };
}
const isAdultAccount = (u) => u.role === 'admin' || Boolean(u.adultConfirmedAt) || u.accountHolder === 'parent';
const hasCert = (u) => db().certificates.some((c) => c.userId === u.id && c.kind !== 'ambassador' && c.score >= DATA.passThreshold);
const eligible = (u) => u.role === 'admin' || (isAdultAccount(u) && hasCert(u));
function ambassadorStatus(u) {
  const b = db().brief;
  const mission = db().challenges.find((c) => c.kind === 'ambassador');
  const cert = mission && db().certificates.find((c) => c.userId === u.id && c.challengeId === mission.id);
  let referralLink = '';
  if (b.website && u.ambassador) {
    try {
      const url = new URL(b.website);
      url.searchParams.set('ref', u.ambassador.code);
      url.searchParams.set('utm_source', 'marketcraft');
      url.searchParams.set('utm_medium', 'ambassador');
      url.searchParams.set('utm_campaign', u.ambassador.code);
      referralLink = url.toString();
    } catch { /* invalid url */ }
  }
  return {
    eligible: eligible(u), adultAccount: isAdultAccount(u), certified: u.role === 'admin' || hasCert(u),
    joined: Boolean(u.ambassador), ambassador: u.ambassador ?? null, referralLink, passThreshold: DATA.passThreshold,
    company: { name: companyName(), website: b.website, tagline: b.tagline, description: b.description, products: b.products, hashtags: b.hashtags, configured: Boolean(b.description) },
    guidelines: [...DATA.guidelines.map((g) => g.replaceAll('{company}', companyName())), ...(u.role === 'kid' ? [DATA.kidRule] : [])],
    isKid: u.role === 'kid',
    mission: mission ? { id: mission.id, title: personalize(mission).title, certificateId: cert?.id ?? null } : null,
    tools: DATA.tools, aiEnabled: false,
  };
}
function serializeShow(item, u) {
  const owner = db().users.find((x) => x.id === item.userId);
  return {
    ...item, viewers: undefined, views: item.viewers?.length ?? 0, cheers: item.cheers.length, cheeredByMe: item.cheers.includes(u.id), mine: item.userId === u.id,
    ownerName: owner?.name ?? 'Learner', ownerRole: ROLE_LABELS[owner?.role] ?? '',
    videoSrc: item.videoBlob ?? null, embedUrl: item.videoUrl ? embed(item.videoUrl) : null,
  };
}

// ---- routes -----------------------------------------------------------------------
const routes = [];
const on = (method, pattern, handler) => routes.push({ method, re: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/?]+)')}(?:\\?(?<qs>.*))?$`), handler });

on('GET', '/auth/me', () => ({ user: pub(me()) }));
on('POST', '/auth/logout', () => { db().session = null; return { ok: true }; });
on('POST', '/auth/session', (_, body) => {
  const claims = JSON.parse(body.idToken);
  let user = db().users.find((u) => u.uid === claims.uid);
  if (!user) {
    const p = body.profile;
    if (!p) fail(404, 'Profile needed', { needsProfile: true, email: claims.email, suggestedName: claims.name ?? '' });
    if (!p.name || p.name.trim().length < 2) fail(400, 'Please enter a name (at least 2 characters).');
    if (p.role === 'kid' && (!p.ageGroup || !p.parentAccount || !p.guardianConsent)) fail(400, 'Learners under 18 must use a parent\'s account, and the parent must give consent.');
    if (p.role !== 'kid' && !p.adultConfirmed) fail(400, 'Please confirm you are 18 or older.');
    user = {
      id: id(), createdAt: now(), uid: claims.uid, email: claims.email, emailVerified: true, provider: 'password', name: p.name.trim(), role: p.role,
      ageGroup: p.role === 'kid' ? p.ageGroup : undefined, accountHolder: p.role === 'kid' ? 'parent' : 'self',
      adultConfirmedAt: p.role === 'kid' ? undefined : now(), parentName: p.parentName || undefined,
      xp: 0, badges: [], completedLessons: [],
    };
    db().users.push(user);
  }
  db().session = user.id;
  return { user: pub(user) };
});
on('PATCH', '/auth/track', (_, body) => {
  const u = need();
  if (!['adult', 'professional'].includes(body.role)) fail(400, 'Choose Growth Accelerator or Executive Pro.');
  if (!['adult', 'professional'].includes(u.role)) fail(403, u.role === 'kid' ? 'Junior Creators accounts stay on the Junior track. A parent can open a grown-up account separately.' : 'Admins keep the admin role.');
  u.role = body.role;
  if (u.personal) u.personal = { ...u.personal, track: body.role === 'professional' ? 'pro' : 'owner' };
  return { user: pub(u) };
});
on('PATCH', '/auth/profile', (_, body) => { const u = need(); if (!body.name || body.name.trim().length < 2) fail(400, 'Please enter a name of 2-60 characters.'); u.name = body.name.trim(); return { user: pub(u) }; });

// lessons
on('GET', '/lessons', () => {
  const u = need();
  return { lessons: db().lessons.filter(visibleLesson(u)).map(({ sections, quiz, ...m }) => ({ ...m, sectionCount: sections?.length ?? 0, completed: u.completedLessons.includes(m.id) })) };
});
on('POST', '/lessons/research', () => { need(); fail(503, AI_OFF); });
on('GET', '/lessons/:id', ({ id: lid }) => {
  const u = need();
  const l = db().lessons.find((x) => x.id === lid && visibleLesson(u)(x)) ?? fail(404, 'Lesson not found.');
  return { lesson: { ...stripAnswers(l), scenario: DATA.scenarios?.[l.slug] ?? null }, completed: u.completedLessons.includes(l.id) };
});
on('POST', '/lessons/:id/check', ({ id: lid }, body) => {
  const u = need();
  const l = db().lessons.find((x) => x.id === lid && visibleLesson(u)(x)) ?? fail(404, 'Lesson not found.');
  const q = l.quiz?.[body.index] ?? fail(400, 'Unknown question.');
  return { correct: body.answer === q.answerIndex, answerIndex: q.answerIndex };
});
on('POST', '/lessons/:id/complete', ({ id: lid }, body) => {
  const u = need();
  const l = db().lessons.find((x) => x.id === lid) ?? fail(404, 'Lesson not found.');
  const results = (l.quiz || []).map((q, i) => ({ correct: body.answers[i] === q.answerIndex, answerIndex: q.answerIndex }));
  const correct = results.filter((r) => r.correct).length;
  const first = !u.completedLessons.includes(l.id);
  let newBadges = [];
  if (first) {
    u.completedLessons.push(l.id);
    newBadges = reward(u, 20 + correct * 10, ['first-lesson', ...(results.length && correct === results.length ? ['quiz-ace'] : [])]);
  }
  const play = activity(u, 'lesson');
  return { results, correct, total: results.length, xpEarned: first ? 20 + correct * 10 : 0, newBadges: [...newBadges, ...play.newBadges], play };
});
on('PATCH', '/lessons/:id', ({ id: lid }, body) => { needAdmin(); const l = db().lessons.find((x) => x.id === lid) ?? fail(404, 'Lesson not found.'); Object.assign(l, body); return { lesson: l }; });
on('DELETE', '/lessons/:id', ({ id: lid }) => { needAdmin(); db().lessons = db().lessons.filter((x) => x.id !== lid); return { ok: true }; });

// interviews
const withMedia = (i) => ({ ...i, videoSrc: i.videoBlob ?? null });
on('GET', '/interviews', () => { const u = need(); return { interviews: db().interviews.filter((i) => i.published || u.role === 'admin').map(withMedia) }; });
on('POST', '/interviews/summarize', () => { needAdmin(); fail(503, AI_OFF); });
on('POST', '/interviews', (_, body) => {
  needAdmin();
  const f = formObj(body);
  const file = fileOf(body);
  const embedUrl = f.videoUrl ? embed(f.videoUrl) : null;
  if (!f.title || f.title.length < 3) fail(400, 'Add a title.');
  if (!(file instanceof File && file.size) && !f.videoUrl) fail(400, 'Upload a video file or paste a link.');
  const lines = (s) => (s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const item = { id: id(), createdAt: now(), title: f.title, businessName: f.businessName, ownerName: f.ownerName, summary: f.summary, transcriptSummary: f.transcriptSummary, takeaways: lines(f.takeaways), tags: lines(f.tags), published: true, videoUrl: f.videoUrl, embedUrl, videoBlob: file instanceof File && file.size ? blobUrl(file) : null };
  db().interviews.unshift(item);
  return { interview: withMedia(item) };
});
on('PATCH', '/interviews/:id', ({ id: iid }, body) => { needAdmin(); const i = db().interviews.find((x) => x.id === iid) ?? fail(404, 'Interview not found.'); Object.assign(i, body); return { interview: withMedia(i) }; });
on('DELETE', '/interviews/:id', ({ id: iid }) => { needAdmin(); db().interviews = db().interviews.filter((x) => x.id !== iid); return { ok: true }; });

// studio
on('GET', '/studio/rubric', () => ({ rubrics: DATA.rubrics, trackKey: rubricKey(null, me()?.role), passThreshold: DATA.passThreshold, distinctionThreshold: DATA.distinctionThreshold, aiEnabled: false }));
on('GET', '/studio/dashboard', () => {
  const u = need();
  const subs = db().submissions.filter((s) => s.userId === u.id);
  return {
    user: pub(u), level: levelFor(u.xp), badgeCatalog: DATA.badges, passThreshold: DATA.passThreshold,
    stats: {
      lessonsCompleted: u.completedLessons.length,
      lessonsTotal: db().lessons.filter((l) => l.published && (u.role === 'admin' || l.audiences.includes(u.role))).length,
      submissions: subs.length,
      passed: new Set(subs.filter((s) => s.evaluation.passed).map((s) => s.challengeId)).size,
      certificates: db().certificates.filter((c) => c.userId === u.id).length,
      bestScore: Math.max(0, ...subs.map((s) => s.evaluation.percent)),
    },
  };
});
on('GET', '/studio/challenges', () => {
  const u = need();
  const mine = db().submissions.filter((s) => s.userId === u.id);
  return {
    challenges: db().challenges.filter(forRole(u)).map((c) => {
      const a = mine.filter((s) => s.challengeId === c.id);
      return { ...personalize(c), attempts: a.length, bestScore: Math.max(0, ...a.map((s) => s.evaluation.percent)), passed: a.some((s) => s.evaluation.passed) };
    }),
  };
});
on('POST', '/studio/challenges/assign', () => {
  const u = need();
  const order = { starter: 0, intermediate: 1, advanced: 2 };
  const passed = new Set(db().submissions.filter((s) => s.userId === u.id && s.evaluation.passed).map((s) => s.challengeId));
  const next = db().challenges.filter(forRole(u)).filter((c) => c.kind !== 'ambassador' && !passed.has(c.id)).sort((a, b) => order[a.difficulty] - order[b.difficulty])[0];
  return next ? { challenge: next } : { challenge: null, message: 'You have passed every challenge. Legendary!' };
});
on('GET', '/studio/challenges/:id', ({ id: cid }) => {
  const u = need();
  const c = db().challenges.find((x) => x.id === cid && forRole(u)(x)) ?? fail(404, 'Challenge not found.');
  return { challenge: personalize(c), attempts: db().submissions.filter((s) => s.userId === u.id && s.challengeId === c.id).reverse().map(serializeSub) };
});
on('POST', '/studio/submissions', (_, body) => {
  const u = need();
  const f = formObj(body);
  const file = fileOf(body);
  const hasFile = file instanceof File && file.size > 0;
  if (!f.explanation || f.explanation.trim().length < 60) fail(400, 'Explain your strategy in at least 60 characters.');
  if (!hasFile && !f.videoUrl) fail(400, 'Upload your pitch video or paste a link to it.');
  const stored = db().challenges.find((x) => x.id === f.challengeId && forRole(u)(x)) ?? fail(404, 'Challenge not found.');
  const c = personalize(stored);
  if (c.kind === 'ambassador' && !db().brief.description) fail(409, 'The company brief has not been filled in yet. Ask an admin to complete it.');
  const frames = f.frames ? JSON.parse(f.frames) : [];
  const previous = db().submissions.filter((s) => s.userId === u.id && s.challengeId === c.id);
  const evaluation = evaluate(c, { explanation: f.explanation, transcript: f.transcript, frameCount: frames.length }, u.role);
  const sub = { id: id(), createdAt: now(), userId: u.id, challengeId: c.id, challengeTitle: c.title, attempt: previous.length + 1, channel: f.channel, explanation: f.explanation, transcript: f.transcript, videoUrl: f.videoUrl || null, videoBlob: hasFile ? blobUrl(file) : null, frameCount: frames.length, evaluation };
  db().submissions.push(sub);
  let certificate = null;
  const badges = ['first-pitch'];
  let xp = 15;
  if (evaluation.passed) {
    xp += 50 + (evaluation.distinction ? 50 : 0);
    badges.push('certified');
    if (evaluation.distinction) badges.push('distinction');
    if (previous.some((s) => !s.evaluation.passed)) badges.push('comeback');
    if (c.kind === 'ambassador') badges.push('brand-certified');
    const tier = evaluation.distinction ? 'Distinction' : 'Certified';
    const existing = db().certificates.find((x) => x.userId === u.id && x.challengeId === c.id);
    if (existing) {
      if (evaluation.percent > existing.score) Object.assign(existing, { tier, score: evaluation.percent, issuedAt: now() });
      certificate = existing;
    } else {
      certificate = { id: id(), userId: u.id, recipientName: u.name, challengeId: c.id, challengeTitle: c.title, kind: c.kind ?? 'practice', badge: c.certificateBadge, color: c.color, tier, score: evaluation.percent, issuedAt: now(), verifyCode: code(10), track: trackOf(u.role) };
      db().certificates.push(certificate);
    }
  }
  const newBadges = reward(u, xp, badges);
  const play = activity(u, 'pitch');
  return { submission: serializeSub(sub), certificate, newBadges: [...newBadges, ...play.newBadges], xpEarned: xp, play };
});
on('GET', '/studio/submissions', () => { const u = need(); return { submissions: db().submissions.filter((s) => s.userId === u.id).map(serializeSub) }; });
on('GET', '/studio/certificates', () => { const u = need(); return { certificates: db().certificates.filter((c) => c.userId === u.id) }; });
on('GET', '/studio/certificates/verify/:code', ({ code: vc }) => {
  const c = db().certificates.find((x) => x.verifyCode === vc.toUpperCase());
  if (!c) fail(404, 'Not found', { valid: false });
  return { valid: true, recipientName: c.recipientName, challengeTitle: c.challengeTitle, badge: c.badge, tier: c.tier, issuedAt: c.issuedAt };
});
on('GET', '/studio/certificates/:id', ({ id: cid }) => {
  const u = need();
  const c = db().certificates.find((x) => x.id === cid && (x.userId === u.id || u.role === 'admin')) ?? fail(404, 'Certificate not found.');
  return { certificate: c };
});

// ambassador
on('GET', '/ambassador/status', () => ambassadorStatus(need()));
on('POST', '/ambassador/join', (_, body) => {
  const u = need();
  if (u.ambassador) return { ...ambassadorStatus(u), newBadges: [] };
  if (!isAdultAccount(u)) fail(403, 'The Ambassador Program is for account holders 18 and older. Kids can join through a parent\'s account.');
  if (!eligible(u)) fail(403, `Earn a practice certificate (${DATA.passThreshold}%+) in the Studio to unlock the Ambassador Program.`);
  if (body.agreeGuidelines !== true) fail(400, 'Please agree to the ambassador guidelines.');
  if (u.role === 'kid' && body.parentApproval !== true) fail(400, 'A parent or guardian needs to approve joining the Ambassador Program.');
  u.ambassador = { code: code(8), joinedAt: now() };
  const newBadges = reward(u, 50, ['ambassador']);
  return { ...ambassadorStatus(u), newBadges };
});
const fillLink = (v, link) => JSON.parse(JSON.stringify(v).replaceAll('{{REFERRAL_LINK}}', link || '[your link]'));
function starterRun(u, toolId, inputs, brief, mode, link, scope) {
  const tool = DATA.tools.find((t) => t.id === toolId) ?? fail(404, 'Tool not found.');
  for (const f of tool.fields) if (f.required && !String(inputs?.[f.key] ?? '').trim()) fail(400, `${f.label} is required.`);
  const output = fillLink(runStarter(toolId, inputs, brief, { mode, referralLink: link }), link);
  const run = { id: id(), createdAt: now(), userId: u.id, scope, toolId, inputs, output, engine: 'starter' };
  db().toolRuns.unshift(run);
  return { run };
}
on('POST', '/ambassador/tools/:id', ({ id: toolId }, body) => {
  const u = need();
  if (!u.ambassador && u.role !== 'admin') fail(403, 'Join the Ambassador Program to use the AI marketing tools.');
  const b = db().brief;
  if (!b.description) fail(409, 'The company brief has not been filled in yet. Ask an admin to complete it.');
  return starterRun(u, toolId, body.inputs, b, 'ambassador', ambassadorStatus(u).referralLink, 'ambassador');
});
on('GET', '/ambassador/runs', () => { const u = need(); return { runs: db().toolRuns.filter((r) => r.userId === u.id && r.scope !== 'lab') }; });
on('GET', '/ambassador/brief', () => { needAdmin(); return { brief: db().brief }; });
on('PUT', '/ambassador/brief', (_, body) => { needAdmin(); if (body.website && !/^https?:\/\//.test(body.website)) fail(400, 'website: Invalid URL'); db().brief = { ...db().brief, ...body }; return { brief: db().brief }; });
on('GET', '/ambassador/roster', () => {
  needAdmin();
  const mission = db().challenges.find((c) => c.kind === 'ambassador');
  return { ambassadors: db().users.filter((u) => u.ambassador).map((u) => ({ ...pub(u), toolRuns: 0, missionCertified: db().certificates.some((c) => c.userId === u.id && c.challengeId === mission?.id) })) };
});

// showcase

// ---- play: today, swipe lessons, Idea Board ------------------------------------------
const lessonVisibleToRole = (u) => (l) => l.published && (u.role === 'admin' || !l.audiences || l.audiences.includes(u.role));
function courseCertificate(u, c) {
  if (db().certificates.some((x) => x.userId === u.id && x.kind === 'course')) return;
  const track = trackOf(u.role);
  db().certificates.push({ id: id(), userId: u.id, recipientName: u.name, challengeId: null, challengeTitle: `${TRACK_NAMES[track]}: Low-Cost Direct-to-Consumer Marketing`, kind: 'course', badge: 'Course Graduate', color: '#d4af37', tier: 'Completed', score: null, days: c.total, issuedAt: now(), verifyCode: code(10), track });
}
function courseFor(u) {
  const lessons = db().lessons.filter(lessonVisibleToRole(u)).filter((l) => l.slug).map((l) => ({ id: l.id, slug: l.slug, title: l.title, estimatedMinutes: l.estimatedMinutes, hasScenario: Boolean(DATA.scenarios?.[l.slug]) }));
  let c = buildCourse(u, lessons);
  const patch = closeCompletedDays(u, c);
  if (patch) {
    const before = c.done;
    Object.assign(u, patch);
    c = buildCourse(u, lessons);
    reward(u, 25 * (c.done - before), c.finished ? ['course-complete'] : []);
    if (c.finished) courseCertificate(u, c);
  }
  return c;
}
on('PUT', '/play/profile', (_, body) => {
  const u = need();
  if (!body.answers) fail(400, 'Answer the quick questions first.');
  u.personal = { ...profileFromAnswers(u.role, body.answers), takenAt: now() };
  u.course ??= { startedAt: dayKey(), days: {} };
  return { personal: u.personal, course: courseFor(u) };
});
on('GET', '/play/course', () => ({ course: courseFor(need()) }));
on('POST', '/play/course/:day/step', ({ day }, body) => {
  const u = need();
  const c = courseFor(u);
  const r = markStep(u, c, Number(day), String(body.step ?? ''));
  if (r.error) fail(400, r.error);
  Object.assign(u, r.patch);
  const after = courseFor(u);
  let newBadges = [];
  let play = null;
  if (r.justFinished) {
    newBadges = reward(u, 25, after.finished ? ['course-complete'] : []);
    play = activity(u, 'course');
    newBadges = [...newBadges, ...play.newBadges];
  }
  return { course: after, dayFinished: r.justFinished, xpEarned: r.justFinished ? 25 : 0, newBadges, play };
});
on('GET', '/play/today', () => {
  const u = need();
  const course = courseFor(u);
  const lessons = db().lessons.filter(lessonVisibleToRole(u));
  const bySlug = new Map(lessons.map((l) => [l.slug, l]));
  const order = PLAN_ORDER.filter((s) => bySlug.has(s));
  const nextSlug = order.find((s) => !u.completedLessons.includes(bySlug.get(s).id));
  const l = nextSlug ? bySlug.get(nextSlug) : null;
  const lvl = levelInfo(u.xp);
  return {
    ...todaySummary(u),
    level: { ...lvl, title: levelTitle(u.role, lvl.level) },
    nextLesson: l ? { id: l.id, title: l.title, estimatedMinutes: l.estimatedMinutes, day: order.indexOf(nextSlug) + 1 } : null,
    personalized: Boolean(u.personal),
    course: { total: course.total, done: course.done, nextUnlock: course.nextUnlock, finished: course.finished, current: course.current && { day: course.current.day, title: course.current.title, minutes: course.current.minutes, lessonId: course.current.lessonId } },
    cardsDone: u.cardsDone?.length ?? 0,
    ideas: (db().ideas ?? []).filter((i) => i.userId === u.id).length,
  };
});
on('POST', '/play/cards/:id', ({ id: lid }) => {
  const u = need();
  const l = db().lessons.find((x) => x.id === lid && visibleLesson(u)(x)) ?? fail(404, 'Lesson not found.');
  u.cardsDone ??= [];
  const first = !u.cardsDone.includes(l.id);
  let newBadges = [];
  if (first) {
    u.cardsDone.push(l.id);
    newBadges = reward(u, 10, u.cardsDone.length >= 5 ? ['swiper'] : []);
  }
  const play = activity(u, 'cards');
  return { xpEarned: first ? 10 : 0, newBadges: [...newBadges, ...play.newBadges], play };
});
const ideaOut = (i) => ({ ...i, progress: ideaProgress(i) });
function cleanIdea(b) {
  const t = (v, max) => String(v ?? '').trim().slice(0, max);
  const n = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? '' : Math.max(0, Number(v)));
  if (b.picture && !/^data:image\/(png|jpeg|webp);base64,/.test(b.picture)) fail(400, 'Pictures must be PNG, JPG or WebP.');
  if ((b.picture ?? '').length > 450_000) fail(400, 'That picture is too big. Try a smaller one.');
  return {
    emoji: t(b.emoji || '💡', 8), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#7c5cff', name: t(b.name, 60), what: t(b.what, 300),
    who: (b.who ?? []).slice(0, 8).map((x) => t(x, 40)), whoText: t(b.whoText, 200), special: t(b.special, 300),
    cost: n(b.cost), price: n(b.price), channels: (b.channels ?? []).slice(0, 10).map((x) => t(x, 40)), slogan: t(b.slogan, 120), picture: b.picture ?? '',
  };
}
function rewardIdea(u, idea) {
  const r = ideaReward(idea);
  if (!r.fresh.length) return { xpEarned: 0, newBadges: [], play: null };
  idea.awarded = r.awarded;
  const newBadges = reward(u, r.xp, r.complete ? ['idea-builder'] : []);
  const play = activity(u, 'idea');
  return { xpEarned: r.xp, newBadges: [...newBadges, ...play.newBadges], play };
}
on('GET', '/play/ideas', () => { const u = need(); return { ideas: (db().ideas ?? []).filter((i) => i.userId === u.id).map(ideaOut) }; });
on('POST', '/play/ideas', (_, body) => {
  const u = need();
  db().ideas ??= [];
  if (db().ideas.filter((i) => i.userId === u.id).length >= IDEA_LIMIT) fail(400, `You can keep up to ${IDEA_LIMIT} ideas. Delete one to start another.`);
  const idea = { id: id(), createdAt: now(), updatedAt: now(), userId: u.id, awarded: [], ...cleanIdea(body) };
  db().ideas.unshift(idea);
  const r = rewardIdea(u, idea);
  return { idea: ideaOut(idea), ...r };
});
on('PUT', '/play/ideas/:id', ({ id: iid }, body) => {
  const u = need();
  const idea = (db().ideas ?? []).find((i) => i.id === iid && i.userId === u.id) ?? fail(404, 'Idea not found.');
  Object.assign(idea, cleanIdea(body), { updatedAt: now() });
  const r = rewardIdea(u, idea);
  return { idea: ideaOut(idea), ...r };
});
on('DELETE', '/play/ideas/:id', ({ id: iid }) => { const u = need(); db().ideas = (db().ideas ?? []).filter((i) => !(i.id === iid && i.userId === u.id)); return { ok: true }; });

on('POST', '/play/scenario/:id', ({ id: lid }, body) => {
  const u = need();
  const l = db().lessons.find((x) => x.id === lid && visibleLesson(u)(x));
  const sc = l && DATA.scenarios?.[l.slug];
  if (!sc) fail(404, 'Scenario not found.');
  const opt = sc.options[body.choice] ?? fail(400, 'Pick one of the options.');
  u.scenariosDone ??= [];
  const first = !u.scenariosDone.includes(l.id);
  let newBadges = [];
  if (first) { u.scenariosDone.push(l.id); newBadges = reward(u, 5, u.scenariosDone.length >= 10 ? ['decider'] : []); }
  const play = activity(u, 'scenario');
  return { best: opt.best, xpEarned: first ? 5 : 0, newBadges: [...newBadges, ...play.newBadges], play };
});
on('GET', '/play/review', () => {
  const u = need();
  const lessons = db().lessons.filter((l) => u.completedLessons.includes(l.id) && (l.quiz?.length ?? 0) > 0);
  const today = dayKey();
  const picks = flashbackPicks(lessons.map((l) => ({ id: l.id, count: l.quiz.length })), `${u.id}:${today}`, 3);
  return {
    date: today, doneToday: u.reviewLast === today,
    questions: picks.map(({ id: qid, index }) => { const l = lessons.find((x) => x.id === qid); const q = l.quiz[index]; return { lessonId: l.id, lessonTitle: l.title, index, question: q.question, options: q.options }; }),
  };
});
on('POST', '/play/review/done', () => {
  const u = need();
  const today = dayKey();
  if (u.reviewLast === today) return { xpEarned: 0, newBadges: [], play: null };
  u.reviewLast = today;
  u.reviewDays = (u.reviewDays ?? 0) + 1;
  const newBadges = reward(u, 10, u.reviewDays >= 5 ? ['flashback'] : []);
  const play = activity(u, 'review');
  const c = courseFor(u);
  if (c.current) { const m = markStep(u, c, c.current.day, 'review'); if (!m.error) Object.assign(u, m.patch); }
  return { xpEarned: 10, newBadges: [...newBadges, ...play.newBadges], play };
});

// ---- showcase views + junior medal ----------------------------------------------------
on('POST', '/showcase/:id/view', ({ id: sid }) => {
  const u = need();
  const it = db().showcase.find((x) => x.id === sid) ?? fail(404, 'Video not found.');
  it.viewers ??= [];
  if (it.visibility === 'community' && it.status === 'approved' && it.userId !== u.id && !it.viewers.includes(u.id)) it.viewers.push(u.id);
  return { views: it.viewers.length };
});
const MILESTONES = [100, 250, 500, 1000];
const medalOut = (m, admin) => m && {
  id: m.id, status: m.status, source: m.source, platform: m.platform ?? null, showcaseId: m.showcaseId ?? null,
  showcaseTitle: m.showcaseId ? db().showcase.find((x) => x.id === m.showcaseId)?.title ?? null : null,
  externalUrl: m.externalUrl ?? null, views: m.views, verifiedViews: m.verifiedViews ?? null, note: m.note ?? null,
  createdAt: m.createdAt, verifiedAt: m.verifiedAt ?? null, shippedAt: m.shippedAt ?? null,
  shipTo: admin ? m.shipping ?? null : m.shipping ? { city: m.shipping.city, country: m.shipping.country } : null,
  ...(admin ? { learner: db().users.find((x) => x.id === m.userId)?.name, contactEmail: db().users.find((x) => x.id === m.userId)?.email } : {}),
};
const myMedals = (u) => (db().medals ?? []).filter((m) => m.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
on('GET', '/showcase/medal/status', () => {
  const u = need();
  const videos = db().showcase.filter((i) => i.userId === u.id && i.visibility === 'community' && i.status === 'approved').map((i) => ({ id: i.id, title: i.title, views: i.viewers?.length ?? 0 })).sort((a, b) => b.views - a.views);
  const subs = myMedals(u);
  const best = Math.max(0, videos[0]?.views ?? 0, ...subs.filter((m) => m.status !== 'declined').map((m) => m.verifiedViews ?? 0));
  const claimed = subs.find((m) => ['claimed', 'shipped'].includes(m.status));
  return { junior: u.role === 'kid', threshold: MEDAL_VIEWS, milestones: MILESTONES.map((n) => ({ views: n, reached: best >= n })), bestVerifiedViews: best, videos, submissions: subs.map((m) => medalOut(m)), claim: medalOut(claimed ?? subs[0] ?? null) };
});
on('POST', '/showcase/medal/submit', (_, b) => {
  const u = need();
  if (u.role !== 'kid') fail(403, 'The Medal Club is for Junior Creators accounts.');
  const subs = myMedals(u);
  if (subs.some((m) => ['claimed', 'shipped'].includes(m.status))) fail(409, 'You already earned your medal. Amazing work!');
  if (subs.some((m) => ['submitted', 'verified'].includes(m.status))) fail(409, 'You already have a video in the Medal Club. Check its status below.');
  db().medals ??= [];
  if (b.source === 'marketcraft') {
    const it = db().showcase.find((x) => x.id === b.showcaseId && x.userId === u.id) ?? fail(404, 'Choose one of your own Showcase videos.');
    const views = it.viewers?.length ?? 0;
    if (views < MEDAL_VIEWS) fail(400, `This video has ${views} of ${MEDAL_VIEWS} views so far. Keep sharing!`);
    const m = { id: id(), createdAt: now(), userId: u.id, source: 'marketcraft', showcaseId: it.id, views, verifiedViews: views, verifiedAt: now(), status: 'verified', shipping: null };
    db().medals.push(m);
    return { submission: medalOut(m), newBadges: reward(u, 100, ['medal']) };
  }
  if (!/^https:\/\//.test(b.url ?? '')) fail(400, 'Paste the full https:// link to your video.');
  if (!(Number(b.views) > 0)) fail(400, 'How many views does it have right now?');
  const m = { id: id(), createdAt: now(), userId: u.id, source: 'external', externalUrl: b.url, platform: b.platform || null, views: Number(b.views), verifiedViews: null, status: 'submitted', shipping: null };
  db().medals.push(m);
  return { submission: medalOut(m) };
});
on('POST', '/showcase/medal/claim/:id', ({ id: mid }, b) => {
  const u = need();
  const m = (db().medals ?? []).find((x) => x.id === mid && x.userId === u.id) ?? fail(404, 'Submission not found.');
  if (m.status !== 'verified') fail(400, 'Your video is still being checked. You can claim once it\'s verified.');
  if (b.parentConfirm !== true) fail(400, 'A parent or guardian must confirm the address.');
  const sh = b.shipping ?? {};
  for (const [k, label] of [['recipientName', 'the parent or guardian\'s name'], ['line1', 'the street address'], ['city', 'the city or town'], ['postalCode', 'the postal or ZIP code'], ['country', 'the country']]) if (!String(sh[k] ?? '').trim()) fail(400, `Enter ${label}.`);
  Object.assign(m, { shipping: sh, status: 'claimed', claimedAt: now() });
  return { claim: medalOut(m) };
});
on('GET', '/showcase/medal/claims', () => { needAdmin(); return { threshold: MEDAL_VIEWS, claims: [...(db().medals ?? [])].reverse().map((m) => medalOut(m, true)) }; });
on('POST', '/showcase/medal/claims/:id', ({ id: mid }, b) => {
  needAdmin();
  const m = (db().medals ?? []).find((x) => x.id === mid) ?? fail(404, 'Submission not found.');
  const was = m.status;
  if (b.note) m.note = b.note;
  if (b.status === 'verified') {
    if (!['submitted', 'below'].includes(was)) fail(400, 'Only submitted videos can be verified.');
    const v = b.verifiedViews ?? m.views ?? 0;
    Object.assign(m, { verifiedViews: v, verifiedAt: now(), status: v >= MEDAL_VIEWS ? 'verified' : 'below' });
    if (m.status === 'below' && !b.note) m.note = `We counted ${v} views. Keep sharing and submit again when you pass ${MEDAL_VIEWS}!`;
    if (m.status === 'verified') { const o = db().users.find((x) => x.id === m.userId); if (o) reward(o, 100, ['medal']); }
  } else if (b.status === 'shipped') {
    if (was !== 'claimed') fail(400, 'Only claimed medals can be marked shipped.');
    Object.assign(m, { status: 'shipped', shippedAt: now(), shipping: null });
  } else Object.assign(m, { status: 'declined', shipping: null });
  return { claim: medalOut(m, true) };
});

// ---- storyboards ----
on('GET', '/play/storyboards', () => { const u = need(); return { storyboards: (db().storyboards ?? []).filter((x) => x.userId === u.id) }; });
function cleanBoard(b) {
  const t = (v, n) => String(v ?? '').trim().slice(0, n);
  return { title: t(b.title, 80), product: t(b.product, 80), length: b.length === 60 ? 60 : 30, scenes: (b.scenes ?? []).slice(0, 10).filter((x) => SCENE_TYPES.includes(x.type)).map((x) => ({ id: t(x.id, 12), type: x.type, say: t(x.say, 160), show: t(x.show, 160), visual: t(x.visual, 20), seconds: Math.max(1, Math.min(20, Number(x.seconds) || 1)) })) };
}
on('POST', '/play/storyboards', (_, b) => { const u = need(); const sb = { id: id(), createdAt: now(), updatedAt: now(), userId: u.id, rewarded: false, ...cleanBoard(b) }; (db().storyboards ??= []).unshift(sb); return { storyboard: sb }; });
on('PUT', '/play/storyboards/:id', ({ id: sid }, b) => {
  const u = need();
  const sb = (db().storyboards ?? []).find((x) => x.id === sid && x.userId === u.id) ?? fail(404, 'Storyboard not found.');
  Object.assign(sb, cleanBoard(b), { updatedAt: now() });
  if (!sb.rewarded && storyboardScore(sb) === 5) {
    sb.rewarded = true;
    const newBadges = reward(u, 20, ['storyboarder']);
    const play = activity(u, 'storyboard');
    return { storyboard: sb, xpEarned: 20, newBadges: [...newBadges, ...play.newBadges], play };
  }
  return { storyboard: sb, xpEarned: 0, newBadges: [] };
});
on('DELETE', '/play/storyboards/:id', ({ id: sid }) => { const u = need(); db().storyboards = (db().storyboards ?? []).filter((x) => !(x.id === sid && x.userId === u.id)); return { ok: true }; });

on('GET', '/showcase', (_p, _b, qs) => {
  const u = need();
  const mine = new URLSearchParams(qs).get('scope') === 'mine';
  return { items: db().showcase.filter((i) => (mine ? i.userId === u.id : i.visibility === 'community' && i.status === 'approved')).map((i) => serializeShow(i, u)) };
});
on('GET', '/showcase/review/queue', () => { const u = needAdmin(); return { items: db().showcase.filter((i) => i.visibility === 'community' && i.status === 'pending').map((i) => serializeShow(i, u)) }; });
on('POST', '/showcase', (_, body) => {
  const u = need();
  const f = formObj(body);
  const file = fileOf(body);
  const hasFile = file instanceof File && file.size > 0;
  if (!f.title || f.title.trim().length < 3) fail(400, 'Give your video a title (3+ characters).');
  if (!hasFile && !f.videoUrl) fail(400, 'Upload your video or paste a link to it.');
  const item = {
    id: id(), createdAt: now(), userId: u.id, title: f.title.trim(), description: f.description ?? '', channel: f.channel || 'social',
    tags: (f.tags || '').split(/[,\n]/).map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean).slice(0, 6),
    visibility: f.visibility || 'private', status: f.visibility === 'community' && u.role !== 'admin' ? 'pending' : 'approved',
    videoUrl: f.videoUrl || null, videoBlob: hasFile ? blobUrl(file) : null, cheers: [],
  };
  db().showcase.unshift(item);
  const postXp = u.showcaseXpDay === dayKey() ? 0 : 20;
  u.showcaseXpDay = dayKey();
  const newBadges = reward(u, postXp, ['showcase']);
  const play = activity(u, 'showcase');
  return { item: serializeShow(item, u), newBadges: [...newBadges, ...play.newBadges], xpEarned: postXp, play };
});
on('PATCH', '/showcase/:id', ({ id: sid }, body) => {
  const u = need();
  const it = db().showcase.find((x) => x.id === sid && x.userId === u.id) ?? fail(404, 'Video not found.');
  const alreadyPublic = it.visibility === 'community' && it.status === 'approved';
  it.status = body.visibility === 'private' || u.role === 'admin' || alreadyPublic ? 'approved' : 'pending';
  it.visibility = body.visibility;
  return { item: serializeShow(it, u) };
});
on('DELETE', '/showcase/:id', ({ id: sid }) => { const u = need(); db().showcase = db().showcase.filter((x) => !(x.id === sid && (x.userId === u.id || u.role === 'admin'))); return { ok: true }; });
on('POST', '/showcase/:id/cheer', ({ id: sid }) => {
  const u = need();
  const it = db().showcase.find((x) => x.id === sid && (x.userId === u.id || u.role === 'admin' || (x.visibility === 'community' && x.status === 'approved'))) ?? fail(404, 'Video not found.');
  const adding = !it.cheers.includes(u.id);
  it.cheers = adding ? [...it.cheers, u.id] : it.cheers.filter((x) => x !== u.id);
  const play = adding && it.userId !== u.id ? activity(u, 'showcase') : null;
  return { item: serializeShow(it, u), play };
});
on('POST', '/showcase/:id/review', ({ id: sid }, body) => {
  const u = needAdmin();
  const it = db().showcase.find((x) => x.id === sid) ?? fail(404, 'Video not found.');
  Object.assign(it, { status: body.status, reviewNote: body.note || null });
  return { item: serializeShow(it, u) };
});

// lab
const missionCert = (u) => db().certificates.some((c) => c.userId === u.id && c.kind === 'ambassador' && c.score >= DATA.passThreshold);
const hasAnyCert = (u) => db().certificates.some((c) => c.userId === u.id && (c.kind === 'course' || (c.score ?? 0) >= DATA.passThreshold));
const labMode = (u) => (u.role === 'admin' || missionCert(u) ? 'own' : u.ambassador ? 'partner' : hasAnyCert(u) ? 'own' : 'practice');
const needLab = () => need();
const partnerBrief = () => ({ ...db().brief, name: db().brief.name || db().brief.displayName });
const agentStats = { director: [0, 0, 0], guard: [0, 0, 0], copywriter: [0, 0, 0], designer: [0, 0, 0], video: [0, 0, 0] }; // runs, re-used, stopped
const guardRun = (kind, texts) => { agentStats.guard[0]++; const r = kind === 'request' ? checkRequest(texts.join(' '), partnerBrief()) : checkRelevance(texts, partnerBrief()); if (!r.ok) agentStats.guard[2]++; return r; };
const BRAND_KEYS = ['name', 'website', 'tagline', 'description', 'products', 'audience', 'keyMessages', 'offers', 'voice', 'dos', 'donts', 'hashtags'];
on('POST', '/lab/connect', (_, body) => {
  const u = need();
  if (labMode(u) !== 'own') fail(403, 'The Connection Coach unlocks when you earn a certificate.');
  if (!body.name?.trim()) fail(400, 'Give your business a name.');
  if (!body.what || body.what.trim().length < 3) fail(400, 'Say what it is in a few words.');
  const track = u.role === 'kid' ? 'kid' : u.role === 'professional' || u.role === 'admin' ? 'pro' : 'owner';
  return { plan: connectionPlan(body, track) };
});
on('POST', '/lab/learn-site', () => { need(); fail(503, 'Reading your website works in the full app (this preview can\'t visit other sites). Describe your business below instead.'); });
on('POST', '/play/practice-done', (_, body) => {
  const u = need();
  const P = { detective: ['detective', 20], launch: ['launcher', 20] }[body.kind] ?? fail(400, 'Unknown activity.');
  u.practiceDone ??= [];
  const first = !u.practiceDone.includes(body.kind);
  let newBadges = [];
  if (first) { u.practiceDone.push(body.kind); newBadges = reward(u, P[1], [P[0]]); }
  const play = activity(u, body.kind);
  return { xpEarned: first ? P[1] : 0, newBadges: [...newBadges, ...play.newBadges], play };
});
on('GET', '/play/checklists', () => ({ checklists: need().checklists ?? {} }));
on('PUT', '/play/checklists/:id', ({ id: cid }, body) => {
  const u = need();
  if (!['online', 'offline'].includes(cid)) fail(404, 'Checklist not found.');
  u.checklists = { ...(u.checklists ?? {}), [cid]: [...new Set((body.done ?? []).map(String))].slice(0, 60) };
  return { checklists: u.checklists };
});
// ---- sponsors (contextual only; never for juniors) ----
const SP_PLACEMENTS = ['library', 'lesson', 'toolkit', 'lab', 'storyboard', 'launch'];
const SP_TOPICS = ['general', 'money', 'customers', 'brand', 'video', 'social', 'local', 'online', 'data', 'rules', 'tools'];
const spLive = (x) => x.active && (!x.startsAt || new Date(x.startsAt) <= new Date()) && (!x.endsAt || new Date(`${x.endsAt}T23:59:59`) >= new Date());
const spSeen = new Set();
on('GET', '/sponsors', (_p, _b, qs) => {
  const u = need();
  if (u.role === 'kid') return { sponsor: null };
  const q = new URLSearchParams(qs);
  const kind = q.get('kind') === 'example' ? 'example' : 'ad';
  const topic = q.get('topic') || 'general';
  const pool = (db().sponsors ?? []).filter((x) => spLive(x) && x.placements.includes(q.get('placement')) && (x.kind ?? 'ad') === kind && (x.topics.includes('general') || x.topics.includes(topic)));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return { sponsor: pick ? { id: pick.id, name: pick.name, headline: pick.headline, body: pick.body, cta: pick.cta, url: pick.url, image: pick.image, color: pick.color, kind: pick.kind } : null };
});
on('POST', '/sponsors/:id/impression', ({ id: sid }) => { const u = need(); const x = (db().sponsors ?? []).find((y) => y.id === sid); if (x && u.role !== 'kid' && !spSeen.has(`i${u.id}${sid}`)) { spSeen.add(`i${u.id}${sid}`); x.impressions += 1; } return { ok: true }; });
on('POST', '/sponsors/:id/click', ({ id: sid }) => { const u = need(); const x = (db().sponsors ?? []).find((y) => y.id === sid) ?? fail(404, 'Not found.'); if (u.role !== 'kid' && !spSeen.has(`c${u.id}${sid}`)) { spSeen.add(`c${u.id}${sid}`); x.clicks += 1; } return { url: x.url }; });
// rewarded Sponsor Spotlight (+10 XP, full view only) and Ad Study (+50 XP); clicks never earn XP
const spStarts = new Map();
const spFind = (sid) => (db().sponsors ?? []).find((y) => y.id === sid);
const adDay = (u) => (u.adXp?.date === dayKey() ? u.adXp : { date: dayKey(), views: [] });
on('POST', '/sponsors/:id/spotlight/start', ({ id: sid }) => {
  const u = need(); const x = spFind(sid);
  if (!x || !spLive(x) || u.role === 'kid') fail(404, 'Not found.');
  spStarts.set(`${u.id}:${sid}`, Date.now());
  const d = adDay(u);
  return { seconds: SPOTLIGHT_SECONDS, eligible: d.views.length < SPOTLIGHT_DAILY_CAP && !d.views.includes(sid), left: Math.max(0, SPOTLIGHT_DAILY_CAP - d.views.length) };
});
on('POST', '/sponsors/:id/spotlight/done', ({ id: sid }) => {
  const u = need(); const x = spFind(sid);
  if (!x || u.role === 'kid') fail(404, 'Not found.');
  const started = spStarts.get(`${u.id}:${sid}`); spStarts.delete(`${u.id}:${sid}`);
  if (!started || Date.now() - started < (SPOTLIGHT_SECONDS - 1) * 1000) fail(400, 'Watch the whole spotlight to earn XP.');
  const d = adDay(u);
  const studyAvailable = !(u.adStudies ?? []).includes(sid);
  if (d.views.includes(sid) || d.views.length >= SPOTLIGHT_DAILY_CAP) return { xpEarned: 0, studyAvailable, message: d.views.length >= SPOTLIGHT_DAILY_CAP ? `You've earned XP from ${SPOTLIGHT_DAILY_CAP} spotlights today. Come back tomorrow!` : 'Already counted today.' };
  u.adXp = { date: d.date, views: [...d.views, sid] };
  x.rewardedViews = (x.rewardedViews ?? 0) + 1;
  reward(u, SPOTLIGHT_XP, []);
  return { xpEarned: SPOTLIGHT_XP, studyAvailable };
});
const G_CTAS = ['Follow us for more', 'Read our story', 'Sign up for the newsletter', 'Call for a quote', 'Download the app'];
const G_HEADS = ['We have been in business for 20 years', 'Our team loves what we do', 'Something new is coming soon', 'Thank you to all our customers'];
function spShuffle(list, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return list.map((v, i) => ({ v, k: Math.imul(h ^ (i + 1), 2654435761) >>> 0 })).sort((a, b) => a.k - b.k).map((o) => o.v);
}
function spQuestions(x, uid) {
  const others = (db().sponsors ?? []).filter((o) => o.id !== x.id);
  const pick = (right, pool) => spShuffle([right, ...spShuffle([...new Set(pool.filter((p) => p && p !== right))], x.id).slice(0, 2)], `${uid}:${x.id}:${right}`);
  const q1 = pick(x.headline, [...others.map((o) => o.headline), ...G_HEADS]);
  const q2 = pick(x.cta || 'Learn more', [...others.map((o) => o.cta), ...G_CTAS]);
  return [{ q: 'What did the ad promise?', options: q1, answer: q1.indexOf(x.headline) }, { q: 'What was the one call to action?', options: q2, answer: q2.indexOf(x.cta || 'Learn more') }];
}
on('GET', '/sponsors/:id/study', ({ id: sid }) => {
  const u = need(); const x = spFind(sid);
  if (!x || u.role === 'kid') fail(404, 'Not found.');
  if (!adDay(u).views.includes(sid)) fail(400, 'Watch the full spotlight first.');
  return { questions: spQuestions(x, u.id).map(({ q, options }) => ({ q, options })), xp: AD_STUDY_XP, done: (u.adStudies ?? []).includes(sid) };
});
on('POST', '/sponsors/:id/study', ({ id: sid }, body) => {
  const u = need(); const x = spFind(sid);
  if (!x || u.role === 'kid') fail(404, 'Not found.');
  if (!adDay(u).views.includes(sid)) fail(400, 'Watch the full spotlight first.');
  const answers = Array.isArray(body?.answers) ? body.answers : [];
  const results = spQuestions(x, u.id).map((q, i) => ({ correct: answers[i] === q.answer, answer: q.answer }));
  const allRight = results.every((r) => r.correct);
  let xpEarned = 0;
  if (allRight && !(u.adStudies ?? []).includes(sid)) { u.adStudies = [...(u.adStudies ?? []), sid]; x.studies = (x.studies ?? 0) + 1; reward(u, AD_STUDY_XP, []); xpEarned = AD_STUDY_XP; }
  return { results, xpEarned, allRight };
});
// premium tools: 500 XP each, spent from the wallet (levels use total XP, so they never drop)
on('GET', '/play/premium', () => { const u = need(); return { cost: PREMIUM_COST, balance: xpBalance(u), spent: u.xpSpent ?? 0, xp: u.xp ?? 0, unlocked: u.premium ?? [], catalog: PREMIUM }; });
on('POST', '/play/premium/:id', ({ id: pid }) => {
  const u = need();
  if (!PREMIUM.some((t) => t.id === pid)) fail(404, 'Unknown tool.');
  if ((u.premium ?? []).includes(pid)) fail(409, 'You already unlocked this tool.');
  if (xpBalance(u) < PREMIUM_COST) fail(400, `You need ${PREMIUM_COST} XP to unlock this tool. Keep learning to earn more!`);
  u.xpSpent = (u.xpSpent ?? 0) + PREMIUM_COST;
  u.premium = [...(u.premium ?? []), pid];
  return { unlocked: u.premium, balance: xpBalance(u) };
});
on('GET', '/sponsors/admin/all', () => { needAdmin(); return { placements: SP_PLACEMENTS, topics: SP_TOPICS, sponsors: (db().sponsors ?? []).map((x) => ({ ...x, live: spLive(x), ctr: x.impressions ? x.clicks / x.impressions : 0 })) }; });
function spClean(b) {
  if (b.agreement !== true) fail(400, 'Confirm the sponsor agreed to this placement (and owns the images and claims).');
  if (!b.name || b.name.trim().length < 2) fail(400, 'Sponsor name is required.');
  if (!b.headline || b.headline.trim().length < 3) fail(400, 'Add a headline.');
  if (!/^https:\/\//.test(b.url ?? '')) fail(400, 'Use a full https:// link.');
  if (!b.placements?.length) fail(400, 'Choose at least one placement.');
  const { agreement, id: _i, live: _l, ctr: _c, ...rest } = b;
  return rest;
}
on('POST', '/sponsors/admin', (_, b) => { needAdmin(); const x = { id: id(), createdAt: now(), impressions: 0, clicks: 0, ...spClean(b) }; (db().sponsors ??= []).unshift(x); return { sponsor: x }; });
on('PUT', '/sponsors/admin/:id', ({ id: sid }, b) => { needAdmin(); const x = (db().sponsors ?? []).find((y) => y.id === sid) ?? fail(404, 'Sponsor not found.'); Object.assign(x, spClean(b)); return { sponsor: x }; });
on('DELETE', '/sponsors/admin/:id', ({ id: sid }) => { needAdmin(); db().sponsors = (db().sponsors ?? []).filter((y) => y.id !== sid); return { ok: true }; });

on('GET', '/lab/status', () => {
  const u = need();
  const mission = db().challenges.find((c) => c.kind === 'ambassador');
  const mode = labMode(u);
  const b = partnerBrief();
  const partner = u.ambassador ? { displayName: b.displayName, name: b.name, website: b.website, description: b.description, products: b.products, hashtags: b.hashtags, keyMessages: b.keyMessages, tagline: b.tagline, audience: b.audience, referralLink: ambassadorStatus(u).referralLink } : null;
  return { unlocked: true, practiceBrands: PRACTICE_BRANDS, mode, joined: Boolean(u.ambassador), partner, missionId: mission?.id ?? null, passThreshold: DATA.passThreshold, brand: { ...Object.fromEntries(BRAND_KEYS.map((k) => [k, ''])), ...(u.lab?.brand ?? {}) }, tools: DATA.tools, aiEnabled: false };
});
on('PUT', '/lab/brand', (_, body) => {
  const u = needLab();
  if (labMode(u) !== 'own') fail(403, labMode(u) === 'practice' ? 'Practice mode: your own brand unlocks when you earn a certificate.' : 'Your own brand unlocks with the Ambassador certificate. For now, the Lab makes content for the partner website.');
  if (!body.name?.trim()) fail(400, 'Give your brand a name.');
  if (body.website && !/^https?:\/\//.test(body.website)) fail(400, 'Website must be a full link, like https://…');
  const first = !u.lab?.brand?.name;
  u.lab = { ...(u.lab ?? {}), brand: body };
  return { brand: body, newBadges: first ? reward(u, 30, ['lab']) : [] };
});
on('POST', '/lab/tools/:id', ({ id: toolId }, body) => {
  const u = needLab();
  agentStats.director[0]++; agentStats.copywriter[0]++;
  if (labMode(u) === 'partner') {
    const b = partnerBrief();
    if (!b.description) fail(409, 'The partner brief has not been filled in yet. Ask an admin to complete it.');
    const g = guardRun('request', Object.values(body.inputs ?? {}).map(String));
    if (!g.ok) fail(422, g.message);
    return starterRun(u, toolId, body.inputs, b, 'ambassador', ambassadorStatus(u).referralLink, 'lab');
  }
  if (labMode(u) === 'practice') return starterRun(u, toolId, body.inputs, practiceBrand(String(body.practiceBrand ?? '')), 'own', '', 'lab');
  const brand = u.lab?.brand;
  if (!brand?.name || !brand.description) fail(409, 'Fill in "My brand" first (at least the name and what it does), so the tools know what to market.');
  return starterRun(u, toolId, body.inputs, brand, 'own', brand.website, 'lab');
});
on('GET', '/canva/status', () => { need(); return { configured: false, connected: false, connectedAt: null, displayName: null }; });
on('GET', '/lab/runs', () => { const u = needLab(); return { runs: db().toolRuns.filter((r) => r.userId === u.id && r.scope === 'lab') }; });
const designMeta = ({ doc, ...d }) => ({ ...d, width: doc.width, height: doc.height, preset: doc.preset ?? null });
on('GET', '/lab/designs', () => { const u = needLab(); return { designs: db().designs.filter((d) => d.userId === u.id).map(designMeta) }; });
on('GET', '/lab/designs/:id', ({ id: did }) => { const u = needLab(); return { design: db().designs.find((d) => d.id === did && d.userId === u.id) ?? fail(404, 'Design not found.') }; });
const guardDesign = (u, doc) => { if (labMode(u) === 'partner') { const g = guardRun('content', docText(doc)); if (!g.ok) fail(422, g.message); } };
on('POST', '/lab/guard', (_, body) => { const u = needLab(); if (labMode(u) !== 'partner') return { ok: true, level: 'own-mode', message: '' }; return guardRun(body.kind ?? 'content', body.texts ?? []); });
on('GET', '/lab/agents', () => {
  needLab();
  const AG = { director: ['Director', '🧭', 'Plans each request, re-uses earlier answers and keeps token use inside the budget.'], guard: ['Partner Guard', '🛡️', 'Checks that requests, designs, videos and AI results are about the partner (in Partner mode).'], copywriter: ['Copywriter', '✍️', 'Runs the six marketing tools: personas, posts, scripts, ads, calendars and checks.'], designer: ['Designer', '🎨', 'Creator: turns a description into finished designs (runs in your browser, 0 tokens).'], video: ['Video Producer', '🎬', 'Builds video scenes and free music (runs in your browser, 0 tokens).'] };
  return { agents: Object.entries(AG).map(([id, [name, icon, job]]) => ({ id, name, icon, job, runs: agentStats[id][0], cacheHits: agentStats[id][1], blocked: agentStats[id][2], tokens: 0, aiCalls: 0 })), aiEnabled: false, dailyBudget: 60000, usedToday: 0, cacheSize: 0 };
});
on('POST', '/lab/designs', (_, body) => { const u = needLab(); guardDesign(u, body.doc); const d = { id: id(), createdAt: now(), updatedAt: now(), userId: u.id, name: body.name, doc: body.doc }; db().designs.unshift(d); return { design: designMeta(d) }; });
on('PUT', '/lab/designs/:id', ({ id: did }, body) => { const u = needLab(); guardDesign(u, body.doc); const d = db().designs.find((x) => x.id === did && x.userId === u.id) ?? fail(404, 'Design not found.'); Object.assign(d, { name: body.name, doc: body.doc, updatedAt: now() }); return { design: designMeta(d) }; });
on('DELETE', '/lab/designs/:id', ({ id: did }) => { const u = needLab(); db().designs = db().designs.filter((x) => !(x.id === did && x.userId === u.id)); return { ok: true }; });

// ---- entry point used by lib/api.js ------------------------------------------------
export async function send(method, url, body) {
  await new Promise((r) => setTimeout(r, 120)); // feel like a network
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = r.re.exec(url);
    if (!m) continue;
    try {
      const data = r.handler(m.groups ?? {}, body ?? {}, m.groups?.qs ?? '');
      save();
      return { ok: true, status: 200, data };
    } catch (err) {
      if (err instanceof HttpError) return { ok: false, status: err.status, data: { error: err.message, ...err.extra } };
      console.error(err);
      return { ok: false, status: 500, data: { error: 'Something went wrong in the preview.' } };
    }
  }
  return { ok: false, status: 404, data: { error: 'Not found.' } };
}
