// Streaks, daily missions, swipe lessons, the Idea Board and the junior medal.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mc-play-'));
process.env.DATA_FILE = path.join(tmp, 'db.json');
process.env.UPLOAD_DIR = path.join(tmp, 'uploads');
delete process.env.ANTHROPIC_API_KEY;
process.env.FIREBASE_PROJECT_ID = 'demo-marketcraft';
process.env.ADMIN_EMAILS = 'teacher@school.edu';

const { createApp } = await import('../src/app.js');
const { seed } = await import('../src/seed.js');
const { db } = await import('../src/db.js');
const { setTokenVerifier } = await import('../src/firebase.js');
const rules = await import('../src/play/rules.js');

setTokenVerifier(async (t) => ({ auth_time: Math.floor(Date.now() / 1000), email_verified: true, ...JSON.parse(t) }));
const token = (c) => JSON.stringify(c);

let server, base;
before(async () => {
  await seed();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

function client() {
  let cookie = '';
  return async (method, url, body, isForm) => {
    const res = await fetch(base + url, {
      method,
      headers: { cookie, ...(body && !isForm ? { 'content-type': 'application/json' } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: await res.json().catch(() => null) };
  };
}
async function kidClient(uid) {
  const api = client();
  const r = await api('POST', '/auth/session', { idToken: token({ uid, email: `${uid}@family.com` }), profile: { name: 'Leo', role: 'kid', ageGroup: 'under13', parentAccount: true, guardianConsent: true } });
  assert.equal(r.status, 200);
  return api;
}
async function adultClient(uid, email = `${uid}@x.com`) {
  const api = client();
  const r = await api('POST', '/auth/session', { idToken: token({ uid, email }), profile: { name: 'Ava', role: 'adult', adultConfirmed: true } });
  assert.equal(r.status, 200);
  return api;
}

test('streaks count days, forgive one missed day a week, and reset after longer gaps', () => {
  let s = rules.nextStreak({}, '2026-11-01');
  assert.equal(s.count, 1);
  assert.equal(rules.nextStreak(s, '2026-11-01').count, 1, 'same day does not double count');
  s = rules.nextStreak(s, '2026-11-02');
  assert.equal(s.count, 2);
  s = rules.nextStreak(s, '2026-11-04'); // missed the 3rd: freeze used
  assert.equal(s.count, 3);
  assert.equal(s.freezeUsedOn, '2026-11-04');
  s = rules.nextStreak(s, '2026-11-06'); // missed again within a week: reset
  assert.equal(s.count, 1);
  assert.equal(s.best, 3);
  assert.equal(rules.liveStreak({ count: 5, last: '2026-11-01', best: 5 }, '2026-11-10').count, 0);
});

test('one mission a day, rewarded once', () => {
  const user = { id: 'u1', role: 'kid', streak: {}, today: null };
  const now = new Date('2026-11-20T10:00:00');
  const m = rules.missionFor(user, rules.dayKey(now));
  assert.equal(rules.missionFor(user, rules.dayKey(now)).id, m.id, 'stable for the day');
  const other = rules.MISSIONS.find((x) => x.kind !== m.kind).kind;
  const a = rules.applyActivity(user, other, now);
  assert.equal(a.bonusXp, 0);
  Object.assign(user, a.patch);
  const b = rules.applyActivity(user, m.kind, now);
  assert.equal(b.bonusXp, rules.MISSION_XP);
  Object.assign(user, b.patch);
  assert.equal(rules.applyActivity(user, m.kind, now).bonusXp, 0, 'only once');
});

test('today summary, swipe lessons and lesson quizzes build the streak', async () => {
  const kid = await kidClient('play-kid');
  const t = await kid('GET', '/play/today');
  assert.equal(t.status, 200);
  assert.equal(t.body.streak.count, 0);
  assert.equal(t.body.nextLesson.day, 1);
  assert.equal(t.body.level.title, 'Idea Sprout');
  const lessonId = t.body.nextLesson.id;
  const c = await kid('POST', `/play/cards/${lessonId}`);
  assert.equal(c.status, 200);
  assert.equal(c.body.xpEarned, 10);
  assert.equal(c.body.play.streak, 1);
  assert.equal((await kid('POST', `/play/cards/${lessonId}`)).body.xpEarned, 0, 'swipe XP once per lesson');
  const after = await kid('GET', '/play/today');
  assert.equal(after.body.streak.count, 1);
  assert.equal(after.body.streak.activeToday, true);
  assert.equal(after.body.cardsDone, 1);
  assert.equal((await kid('POST', '/play/cards/nope')).status, 404);
});

test('Idea Board: steps reward XP once, finishing all steps earns a badge, ideas stay private', async () => {
  const kid = await kidClient('idea-kid');
  const other = await adultClient('idea-adult');
  const created = await kid('POST', '/play/ideas', { name: 'Lemon Zoom', what: 'Fresh lemonade on my street', emoji: '🍋' });
  assert.equal(created.status, 201);
  assert.equal(created.body.xpEarned, rules.IDEA_STEP_XP);
  assert.equal(created.body.idea.progress.done, 1);
  const id = created.body.idea.id;
  const full = { name: 'Lemon Zoom', what: 'Fresh lemonade on my street', emoji: '🍋', who: ['Neighbours'], special: 'Real lemons and mint', cost: 0.5, price: 2, channels: ['Poster'], slogan: 'Zoom into summer!' };
  const done = await kid('PUT', `/play/ideas/${id}`, full);
  assert.equal(done.body.xpEarned, 5 * rules.IDEA_STEP_XP);
  assert.ok(done.body.newBadges.some((b) => b.key === 'idea-builder'));
  assert.equal((await kid('PUT', `/play/ideas/${id}`, full)).body.xpEarned, 0, 'no XP for re-saving');
  assert.equal((await other('PUT', `/play/ideas/${id}`, full)).status, 404, 'other users cannot edit');
  assert.equal((await other('GET', '/play/ideas')).body.ideas.length, 0);
  assert.equal((await kid('POST', '/play/ideas', { picture: 'data:text/html;base64,AAAA' })).status, 400, 'only images');
  assert.equal((await kid('DELETE', `/play/ideas/${id}`)).status, 200);
});

test('junior medal: needs 1,000 unique views, a parent-confirmed address, admin approval; address deleted once shipped', async () => {
  const kid = await kidClient('medal-kid');
  const adult = await adultClient('medal-adult');
  const admin = await adultClient('medal-admin', 'teacher@school.edu');

  const f = new FormData();
  f.set('title', 'My cookie stand ad'); f.set('videoUrl', 'https://youtu.be/abc123xyz'); f.set('visibility', 'community');
  const post = await kid('POST', '/showcase', f, true);
  const vid = post.body.item.id;
  await admin('POST', `/showcase/${vid}/review`, { status: 'approved' });

  // views: unique viewers only, never the owner
  assert.equal((await kid('POST', `/showcase/${vid}/view`)).body.views, 0);
  assert.equal((await adult('POST', `/showcase/${vid}/view`)).body.views, 1);
  assert.equal((await adult('POST', `/showcase/${vid}/view`)).body.views, 1);

  const shipping = { recipientName: 'Sam Parent', line1: '1 Main St', city: 'Springfield', postalCode: '12345', country: 'USA' };
  // Showcase video below 1,000 views can't be submitted as verified
  const early = await kid('POST', '/showcase/medal/submit', { source: 'marketcraft', showcaseId: vid });
  assert.equal(early.status, 400);
  assert.match(early.body.error, /1 of 1000/);
  assert.equal((await adult('POST', '/showcase/medal/submit', { source: 'external', url: 'https://youtu.be/x', views: 5000 })).status, 403, 'juniors only');

  // external link: submitted -> admin verifies -> parent claims -> admin ships
  const sub = await kid('POST', '/showcase/medal/submit', { source: 'external', url: 'https://www.youtube.com/watch?v=abc', platform: 'YouTube', views: 1200 });
  assert.equal(sub.status, 201);
  assert.equal(sub.body.submission.status, 'submitted');
  const id = sub.body.submission.id;
  assert.equal((await kid('POST', `/showcase/medal/claim/${id}`, { parentConfirm: true, shipping })).status, 400, 'cannot claim before verification');
  assert.equal((await adult('GET', '/showcase/medal/claims')).status, 403);
  // admin counts fewer views than claimed -> "below", learner can resubmit
  const low = await admin('POST', `/showcase/medal/claims/${id}`, { status: 'verified', verifiedViews: 640 });
  assert.equal(low.body.claim.status, 'below');
  const sub2 = await kid('POST', '/showcase/medal/submit', { source: 'external', url: 'https://www.youtube.com/watch?v=abc', views: 1500 });
  assert.equal(sub2.status, 201);
  const ver = await admin('POST', `/showcase/medal/claims/${sub2.body.submission.id}`, { status: 'verified', verifiedViews: 1500 });
  assert.equal(ver.body.claim.status, 'verified');
  assert.equal((await admin('POST', `/showcase/medal/claims/${sub2.body.submission.id}`, { status: 'verified', verifiedViews: 1500 })).status, 400, 'no double verification');
  const status = await kid('GET', '/showcase/medal/status');
  assert.ok(status.body.milestones.every((m) => m.reached), 'all milestones reached at 1,500 verified views');
  assert.equal((await kid('POST', `/showcase/medal/claim/${sub2.body.submission.id}`, { shipping })).status, 400, 'parent must confirm');
  const claim = await kid('POST', `/showcase/medal/claim/${sub2.body.submission.id}`, { parentConfirm: true, shipping });
  assert.equal(claim.status, 200);
  assert.equal(claim.body.claim.status, 'claimed');
  assert.equal(claim.body.claim.shipTo.line1, undefined, 'learner view never echoes the full address');
  const list = await admin('GET', '/showcase/medal/claims');
  assert.equal(list.body.claims.find((c) => c.status === 'claimed').shipTo.line1, '1 Main St', 'admin sees the address to post the medal');
  const shipped = await admin('POST', `/showcase/medal/claims/${sub2.body.submission.id}`, { status: 'shipped' });
  assert.equal(shipped.body.claim.shipTo, null, 'address deleted after shipping');
  assert.equal(db.get('medals', sub2.body.submission.id).shipping, null);
  assert.equal((await kid('POST', '/showcase/medal/submit', { source: 'external', url: 'https://youtu.be/y', views: 9000 })).status, 409, 'one medal per junior');

  // in-app views verify automatically
  await db.update('showcase', vid, { viewers: Array.from({ length: 1000 }, (_, i) => `viewer-${i}`) });
  const dash = await kid('GET', '/studio/dashboard');
  assert.ok(dash.body.user.badges.includes('medal'));
});

test('instant quiz check, scenarios and the daily Flashback', async () => {
  const kid = await kidClient('learn-kid');
  const t = await kid('GET', '/play/today');
  const id = t.body.nextLesson.id;
  const lesson = (await kid('GET', `/lessons/${id}`)).body.lesson;
  assert.ok(lesson.scenario?.options.length === 3, 'every planned lesson has a scenario');
  assert.equal(lesson.quiz[0].answerIndex, undefined, 'answers are not sent with the lesson');

  const right = db.get('lessons', id).quiz[0].answerIndex;
  const c1 = await kid('POST', `/lessons/${id}/check`, { index: 0, answer: right });
  assert.deepEqual(c1.body, { correct: true, answerIndex: right });
  assert.equal((await kid('POST', `/lessons/${id}/check`, { index: 99, answer: 0 })).status, 400);

  const best = lesson.scenario.options.findIndex((o) => o.best);
  const s1 = await kid('POST', `/play/scenario/${id}`, { choice: best });
  assert.equal(s1.body.best, true);
  assert.equal(s1.body.xpEarned, 5);
  assert.equal((await kid('POST', `/play/scenario/${id}`, { choice: 0 })).body.xpEarned, 0, 'scenario XP once per lesson');
  assert.equal((await kid('POST', `/play/scenario/${id}`, { choice: 7 })).status, 400);

  const empty = await kid('GET', '/play/review');
  assert.equal(empty.body.questions.length, 0, 'nothing to review before finishing a lesson');
  await kid('POST', `/lessons/${id}/complete`, { answers: [right] });
  const rev = await kid('GET', '/play/review');
  assert.ok(rev.body.questions.length >= 1);
  assert.equal(rev.body.questions[0].answerIndex, undefined);
  assert.equal((await kid('GET', '/play/review')).body.questions[0].question, rev.body.questions[0].question, 'same questions all day');
  assert.equal((await kid('POST', '/play/review/done')).body.xpEarned, 10);
  assert.equal((await kid('POST', '/play/review/done')).body.xpEarned, 0, 'once a day');
});

test('every lesson in the month plan has a valid scenario with exactly one best answer', async () => {
  const { SCENARIOS } = await import('../src/lessons-scenarios.js');
  for (const slug of rules.PLAN_ORDER) {
    const sc = SCENARIOS[slug];
    assert.ok(sc, `missing scenario for ${slug}`);
    assert.equal(sc.options.filter((o) => o.best).length, 1, `${slug} needs exactly one best option`);
  }
});

test('personalisation: different quizzes per track, profile drives the course order', async () => {
  const course = await import('../src/play/course.js');
  assert.notDeepEqual(course.QUIZ.kid.map((q) => q.q), course.QUIZ.pro.map((q) => q.q));
  const kidP = course.profileFromAnswers('kid', { goal: 'sell', level: 'starter', interests: ['video', 'nope'], format: 'shorts', minutes: 15 });
  assert.equal(kidP.track, 'kid');
  assert.deepEqual(kidP.interests, ['video'], 'unknown answers dropped');
  const proP = course.profileFromAnswers('professional', { goal: 'measure', level: 'advanced', interests: ['data'], format: 'read', minutes: 30 });
  const slugs = rules.PLAN_ORDER;
  const proOrder = course.courseOrder(proP, slugs).map((d) => d.slug);
  assert.equal(proOrder.length, slugs.length);
  const w5 = proOrder.slice(-8);
  assert.ok(w5.indexOf('track-what-works') < w5.indexOf('disclose-like-a-pro'), 'focus topics come first within a week');
});

test('pacing: one new day per calendar day, so the course takes at least a month', async () => {
  const course = await import('../src/play/course.js');
  const lessons = rules.PLAN_ORDER.map((slug, i) => ({ id: `L${i}`, slug, title: slug, estimatedMinutes: 10, hasScenario: true }));
  const user = { role: 'adult', completedLessons: [], scenariosDone: [], course: { days: {} }, personal: course.profileFromAnswers('adult', { level: 'starter', format: 'swipe', minutes: 15 }) };
  const d1 = new Date('2026-12-01T10:00:00');
  let c = course.buildCourse(user, lessons, d1);
  assert.equal(c.total, 36);
  assert.equal(c.current.day, 1);
  assert.ok(c.current.minutes >= 12 && c.current.minutes <= 30, `session ${c.current.minutes} min`);
  // finish day 1 completely
  user.completedLessons.push(c.current.lessonId);
  user.scenariosDone.push(c.current.lessonId);
  for (const step of ['short', 'project']) {
    const r = course.markStep(user, c, 1, step, d1);
    Object.assign(user, r.patch);
    c = course.buildCourse(user, lessons, d1);
  }
  assert.equal(c.days[0].doneAt, '2026-12-01');
  assert.equal(c.days[1].unlocked, false, 'day 2 stays locked on the same day');
  assert.equal(c.nextUnlock, 'tomorrow');
  assert.ok(course.markStep(user, c, 2, 'short', d1).error);
  const d2 = new Date('2026-12-02T08:00:00');
  assert.equal(course.buildCourse(user, lessons, d2).current.day, 2, 'day 2 opens the next day');
});

test('course API: personalise, then today shows Day 1 and steps can be marked', async () => {
  const kid = await kidClient('course-kid');
  assert.equal((await kid('GET', '/play/today')).body.personalized, false);
  const p = await kid('PUT', '/play/profile', { answers: { goal: 'sell', level: 'starter', interests: ['brand'], format: 'shorts', minutes: 15 } });
  assert.equal(p.status, 200);
  assert.equal(p.body.personal.track, 'kid');
  assert.equal(p.body.course.total, 31, 'kids get a 31-day course');
  const day1 = p.body.course.current;
  assert.match(day1.project.text, /./);
  const s = await kid('POST', `/play/course/1/step`, { step: 'short' });
  assert.equal(s.body.course.days[0].steps.short, true);
  assert.equal((await kid('POST', `/play/course/2/step`, { step: 'short' })).status, 400, 'day 2 locked');
  const t = await kid('GET', '/play/today');
  assert.equal(t.body.personalized, true);
  assert.equal(t.body.course.current.day, 1);
});

test('tiers: grown-ups switch Growth <-> Executive; juniors stay junior; rubric follows the track', async () => {
  const adult = await adultClient('tier-adult');
  const sw = await adult('PATCH', '/auth/track', { role: 'professional' });
  assert.equal(sw.status, 200);
  assert.equal(sw.body.user.role, 'professional');
  assert.equal(sw.body.user.roleLabel, 'Executive Pro');
  assert.equal((await adult('GET', '/studio/rubric')).body.trackKey, 'executive');
  assert.equal((await adult('GET', '/studio/rubric')).body.rubrics.executive.criteria.length, 5);
  assert.equal((await adult('PATCH', '/auth/track', { role: 'kid' })).status, 400, 'cannot switch into the junior track');
  const kid = await kidClient('tier-kid');
  assert.equal((await kid('PATCH', '/auth/track', { role: 'adult' })).status, 403, 'kids stay on the junior track');
  assert.equal((await kid('GET', '/studio/rubric')).body.trackKey, 'junior');
});

test('storyboards: private CRUD, validation, XP once when all 5 checks pass', async () => {
  const kid = await kidClient('sb-kid');
  const other = await adultClient('sb-adult');
  const scenes = [
    { id: 'a', type: 'hook', say: 'Thirsty?', show: 'Sun', visual: 'sparkles', seconds: 3 },
    { id: 'b', type: 'product', say: 'Fresh lemonade!', show: 'Pouring', visual: 'camera', seconds: 5 },
    { id: 'c', type: 'cta', say: 'Come by Saturday', show: 'Sign', visual: 'megaphone', seconds: 3 },
  ];
  const c = await kid('POST', '/play/storyboards', { title: 'Lemon ad', length: 30, scenes: [] });
  assert.equal(c.status, 201);
  const id = c.body.storyboard.id;
  assert.equal((await kid('PUT', `/play/storyboards/${id}`, { title: 'x', length: 45, scenes })).status, 400, 'length is 30 or 60');
  assert.equal((await kid('PUT', `/play/storyboards/${id}`, { title: 'x', length: 30, scenes: [{ ...scenes[0], type: 'explosion' }] })).status, 400);
  const good = await kid('PUT', `/play/storyboards/${id}`, { title: 'Lemon ad', length: 30, scenes });
  assert.equal(good.body.xpEarned, 20);
  assert.ok(good.body.newBadges.some((b) => b.key === 'storyboarder'));
  assert.equal((await kid('PUT', `/play/storyboards/${id}`, { title: 'Lemon ad', length: 30, scenes })).body.xpEarned, 0, 'once');
  assert.equal((await other('PUT', `/play/storyboards/${id}`, { title: 'hack', length: 30, scenes })).status, 404);
  assert.equal((await other('GET', '/play/storyboards')).body.storyboards.length, 0);
  assert.equal(rules.storyboardScore({ length: 30, scenes: [{ type: 'product', say: 'hi there', seconds: 40 }] }), 2, 'product shown + has words; no hook, no CTA, too long');
});

test('finishing the course issues a track-designed Certificate of Completion', async () => {
  const { issueCourseCertificate } = await import('../src/routes/play.js');
  const pro = await adultClient('cert-pro');
  await pro('PATCH', '/auth/track', { role: 'professional' });
  const user = db.find('users', (u) => u.firebaseUid === 'cert-pro');
  const cert = await issueCourseCertificate(user, { total: 36 });
  assert.equal(cert.kind, 'course');
  assert.equal(cert.track, 'executive');
  assert.match(cert.challengeTitle, /Executive Pro/);
  assert.equal(await issueCourseCertificate(user, { total: 36 }), null, 'only one course certificate');
  const list = await pro('GET', '/studio/certificates');
  assert.ok(list.body.certificates.some((c) => c.kind === 'course'));
});

test('Connection Coach: own mode only, kid plans are connection-only, grown-ups get pitch + checklists', async () => {
  const { connectionPlan } = await import('../src/play/connect.js');
  const kidPlan = connectionPlan({ name: 'Lemon Zoom', what: 'lemonade', kind: 'food', launched: false, where: 'local' }, 'kid');
  assert.equal(kidPlan.connections.length, 3);
  assert.equal(kidPlan.pitch, undefined, 'juniors get connection ideas only');
  assert.ok(kidPlan.beforeLaunch.length > 0, 'not launched yet -> pre-launch steps');
  const pro = connectionPlan({ name: 'Crumb', what: 'sourdough bakery', kind: 'food', launched: true, audience: 'commuters', benefit: 'warm bread before work', where: 'both', site: { title: 'Crumb Bakery', description: '', headings: ['Our bread'] } }, 'pro');
  assert.equal(pro.pitch.oneLiner, 'For commuters, Crumb is the sourdough bakery: warm bread before work.');
  assert.ok(pro.connections.some((c) => c.id === 'anchor' && /aquarium/.test(c.why)), 'experience anchor explained');
  assert.ok(pro.kpis.length && pro.offline.length && pro.online.length && pro.adHooks.length === 3);
  assert.ok(pro.site.gaps.length >= 2, 'flags missing price / CTA / description');

  const adult = await adultClient('coach-adult');
  assert.equal((await adult('POST', '/lab/connect', { name: 'X', what: 'my shop', kind: 'products' })).status, 403, 'needs a certificate');
  const u = db.find('users', (x) => x.firebaseUid === 'coach-adult');
  await db.insert('certificates', { userId: u.id, kind: 'course', score: null, verifyCode: 'TESTCODE01' });
  assert.equal((await adult('GET', '/lab/status')).body.mode, 'own', 'a certificate opens own mode');
  const r = await adult('POST', '/lab/connect', { name: 'Bloom', what: 'hand-poured candles', kind: 'products', launched: true, where: 'online' });
  assert.equal(r.status, 200);
  assert.ok(r.body.plan.pitch);
  assert.equal((await adult('POST', '/lab/connect', { name: 'Bloom', what: 'x', kind: 'spaceship' })).status, 400);
});

test('website reader refuses private networks and non-https; parses title, description, headings', async () => {
  const { isPublicAddress, readSite, parseHtml } = await import('../src/siteReader.js');
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.5', '172.20.0.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1']) assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress('93.184.216.34'), true);
  for (const bad of ['http://example.com', 'https://127.0.0.1/', 'https://localhost/', 'https://example.com:8443/', 'ftp://x.com', 'not a url']) {
    await assert.rejects(readSite(bad), (e) => Boolean(e.publicMessage), bad);
  }
  const p = parseHtml('<html><head><title>Crumb &amp; Co</title><meta name="description" content="Warm bread daily"></head><body><h1>Fresh sourdough</h1><h2>Visit us</h2></body></html>');
  assert.deepEqual(p, { title: 'Crumb & Co', description: 'Warm bread daily', headings: ['Fresh sourdough', 'Visit us'] });
});

test('practice activities reward once; checklists save per learner', async () => {
  const kid = await kidClient('practice-kid');
  const a = await kid('POST', '/play/practice-done', { kind: 'detective' });
  assert.equal(a.body.xpEarned, 20);
  assert.ok(a.body.newBadges.some((b) => b.key === 'detective'));
  assert.equal((await kid('POST', '/play/practice-done', { kind: 'detective' })).body.xpEarned, 0);
  assert.equal((await kid('POST', '/play/practice-done', { kind: 'hack' })).status, 400);
  const c = await kid('PUT', '/play/checklists/online', { done: ['o1', 'o4', 'o4'] });
  assert.deepEqual(c.body.checklists.online, ['o1', 'o4']);
  assert.equal((await kid('PUT', '/play/checklists/secret', { done: [] })).status, 404);
  assert.equal((await kid('PUT', '/play/checklists/online', { done: ['<script>'] })).status, 400);
});

test('sponsors: contextual only, never for juniors, agreement required, counts are de-duplicated', async () => {
  const admin = await adultClient('sp-admin', 'teacher@school.edu');
  const adult = await adultClient('sp-adult');
  const kid = await kidClient('sp-kid');
  const base = { name: 'TrailMate', headline: 'Light gear for weekend hikes', url: 'https://example.com/trail', placements: ['toolkit'], topics: ['general'] };
  assert.equal((await admin('POST', '/sponsors/admin', base)).status, 400, 'sponsor agreement must be confirmed');
  assert.equal((await admin('POST', '/sponsors/admin', { ...base, agreement: true, url: 'http://example.com' })).status, 400, 'https only');
  assert.equal((await adult('POST', '/sponsors/admin', { ...base, agreement: true })).status, 403, 'admins only');
  const c = await admin('POST', '/sponsors/admin', { ...base, agreement: true });
  assert.equal(c.status, 201);
  const id = c.body.sponsor.id;
  const got = await adult('GET', '/sponsors?placement=toolkit&topic=money');
  assert.equal(got.body.sponsor.name, 'TrailMate');
  assert.equal(got.body.sponsor.impressions, undefined, 'stats are not exposed to learners');
  assert.equal((await adult('GET', '/sponsors?placement=lab')).body.sponsor, null, 'only where the sponsor chose to appear');
  assert.equal((await kid('GET', '/sponsors?placement=toolkit')).body.sponsor, null, 'no ads for Junior Creators');
  assert.equal((await kid('POST', `/sponsors/${id}/click`)).status, 404);
  await adult('POST', `/sponsors/${id}/impression`);
  await adult('POST', `/sponsors/${id}/impression`);
  const click = await adult('POST', `/sponsors/${id}/click`);
  assert.equal(click.body.url, 'https://example.com/trail');
  const rep = (await admin('GET', '/sponsors/admin/all')).body.sponsors.find((s) => s.id === id);
  assert.equal(rep.impressions, 1, 'one impression per learner per day');
  assert.equal(rep.clicks, 1);
  assert.ok(!JSON.stringify(db.get('sponsors', id)).includes('sp-adult'), 'no learner identity stored with sponsors');
  await admin('PUT', `/sponsors/admin/${id}`, { ...base, agreement: true, endsAt: '2020-01-01' });
  assert.equal((await adult('GET', '/sponsors?placement=toolkit')).body.sponsor, null, 'ended campaigns stop showing');
});

test('rewarded spotlight (+10), ad study (+50), clicks earn nothing, premium unlocks cost 500 XP', async () => {
  const admin = await adultClient('xp-admin', 'teacher@school.edu');
  const adult = await adultClient('xp-adult');
  const kid = await kidClient('xp-kid');
  const sp = (await admin('POST', '/sponsors/admin', { name: 'Maple Print', headline: 'Flyers from $9, ready tomorrow', cta: 'See print deals', url: 'https://example.com/p', placements: ['toolkit'], agreement: true })).body.sponsor;
  const me = () => db.find('users', (u) => u.firebaseUid === 'xp-adult');
  const xp0 = me().xp ?? 0;

  assert.equal((await kid('POST', `/sponsors/${sp.id}/spotlight/start`)).status, 404, 'no ads or ad XP for juniors');
  await adult('POST', `/sponsors/${sp.id}/spotlight/start`);
  assert.equal((await adult('POST', `/sponsors/${sp.id}/spotlight/done`)).status, 400, 'finishing early earns nothing');

  const realNow = Date.now;
  try {
    await adult('POST', `/sponsors/${sp.id}/spotlight/start`);
    Date.now = () => realNow() + 16_000;
    const done = await adult('POST', `/sponsors/${sp.id}/spotlight/done`);
    assert.equal(done.body.xpEarned, 10);
    Date.now = realNow;
    await adult('POST', `/sponsors/${sp.id}/spotlight/start`);
    Date.now = () => realNow() + 16_000;
    assert.equal((await adult('POST', `/sponsors/${sp.id}/spotlight/done`)).body.xpEarned, 0, 'once per sponsor per day');
  } finally { Date.now = realNow; }

  await adult('POST', `/sponsors/${sp.id}/click`);
  assert.equal(me().xp, xp0 + 10, 'clicking a sponsor never earns XP');

  const study = await adult('GET', `/sponsors/${sp.id}/study`);
  assert.equal(study.body.questions.length, 2);
  const right = study.body.questions.map((q, i) => q.options.indexOf(i === 0 ? 'Flyers from $9, ready tomorrow' : 'See print deals'));
  const wrong = await adult('POST', `/sponsors/${sp.id}/study`, { answers: right.map((a) => (a + 1) % 3) });
  assert.equal(wrong.body.xpEarned, 0);
  const ok = await adult('POST', `/sponsors/${sp.id}/study`, { answers: right });
  assert.equal(ok.body.xpEarned, 50);
  assert.equal((await adult('POST', `/sponsors/${sp.id}/study`, { answers: right })).body.xpEarned, 0, 'study XP once per sponsor');
  const rep = (await admin('GET', '/sponsors/admin/all')).body.sponsors.find((s) => s.id === sp.id);
  assert.equal(rep.rewardedViews, 1, 'rewarded views reported separately to sponsors');

  // premium: 500 XP each, spending doesn't lower total XP (levels)
  assert.equal((await adult('POST', '/play/premium/brand-kit')).status, 400, 'not enough XP yet');
  await db.update('users', me().id, { xp: 1200 });
  const un = await adult('POST', '/play/premium/brand-kit');
  assert.deepEqual(un.body.unlocked, ['brand-kit']);
  assert.equal(un.body.balance, 700);
  assert.equal(me().xp, 1200, 'total XP (and level) unchanged');
  assert.equal((await adult('POST', '/play/premium/brand-kit')).status, 409);
  await adult('POST', '/play/premium/launch-own');
  assert.equal((await adult('POST', '/play/premium/campaign-pack')).status, 400, '200 XP left: not enough');
  assert.equal((await adult('GET', '/play/premium')).body.balance, 200);
});
