// "Shorts": turns a lesson into a 60–90 second, auto-playing, narrated video-style story.
// Everything is generated in the browser (animated slides + free browser voice + optional
// original beats), so it costs nothing and needs no video files.
import { plain } from './cards.js';
import { topicIcon } from '../components/Icon.jsx';
import { kpisForLesson } from './kpis.js';

const firstSentences = (text, n) => (plain(text).replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+/g) ?? [plain(text)]).slice(0, n).join(' ').trim();
const clip = (s, max) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`);

// Each track gets its own kind of video: animated shorts for juniors, explainers for Growth,
// masterclass modules (more depth + a metrics breakdown) for Executive Pro.
export const SHORT_STYLE = {
  kid: { name: 'Animated short', points: 4, sentences: 1, max: 130 },
  owner: { name: 'Explainer', points: 5, sentences: 2, max: 200 },
  pro: { name: 'Masterclass module', points: 7, sentences: 2, max: 230 },
};
const INTRO = {
  kid: (t) => ({ kicker: 'Hey, entrepreneur!', text: `Today's short: ${t}` }),
  owner: (t) => ({ kicker: 'Explainer', text: t }),
  pro: (t) => ({ kicker: 'Masterclass', text: t }),
};
export const SHORT_BEAT = { kid: 'pop', owner: 'lofi', pro: 'corporate' };

/** Seconds a slide stays on screen (about 2.6 words per second, plus breathing room). */
export const slideSeconds = (s) => Math.max(3.5, Math.min(11, `${s.kicker ?? ''} ${s.text}`.split(/\s+/).length / 2.6 + 1.4));

export function buildShort(lesson, { track = 'owner', project } = {}) {
  const kid = track === 'kid';
  const slides = [];
  slides.push({ kind: 'intro', icon: topicIcon(lesson.title, lesson.summary), ...INTRO[track](lesson.title) });
  const hook = firstSentences(lesson.summary, 1);
  slides.push({ kind: 'hook', icon: 'sparkles', kicker: kid ? 'Did you know?' : 'Why it matters', text: clip(hook, kid ? 120 : 170) });
  const st = SHORT_STYLE[track] ?? SHORT_STYLE.owner;
  lesson.sections.slice(0, st.points).forEach((s, i) => {
    slides.push({ kind: 'point', icon: topicIcon(s.heading, s.body), kicker: `${i + 1}. ${s.heading}`, text: clip(firstSentences(s.body, st.sentences), st.max) });
    // interactive video card: halfway through, the video stops for a tap-to-answer question
    if (i === 1) {
      // juniors never get number-crunching questions in their videos
      const qi = (lesson.quiz ?? []).findIndex((q) => !kid || !/\d|\$/.test(`${q.question} ${q.options.join(' ')}`));
      if (qi >= 0) slides.push({ kind: 'quiz', icon: 'question', kicker: kid ? 'Quick! Tap your answer' : 'Check yourself', text: lesson.quiz[qi].question, options: lesson.quiz[qi].options, quizIndex: qi });
    }
  });
  if (track === 'pro') {
    const k = kpisForLesson(lesson.slug).slice(0, 2);
    if (k.length) slides.push({ kind: 'point', icon: 'chart', kicker: 'Metrics that matter', text: k.map(([n, f]) => `${n} = ${f}`).join('. ') });
  }
  const tk = (lesson.keyTakeaways ?? []).slice(0, kid ? 2 : 3);
  if (tk.length) slides.push({ kind: 'remember', icon: 'brain', kicker: 'Remember', text: tk.join(' · ') });
  if (project) slides.push({ kind: 'try', icon: 'rocket', kicker: kid ? 'Your mission today' : 'Do it today', text: clip(project, 170) });
  slides.push({ kind: 'outro', icon: 'compass', kicker: 'Up next', text: kid ? 'Swipe the lesson and make a big decision!' : 'Swipe the lesson, then solve a real-world scenario.' });
  return slides.map((s, i) => ({ ...s, seconds: slideSeconds(s), index: i }));
}

export const speakSlide = (s) => (s.kind === 'quiz' ? `${s.kicker}. ${s.text} ${s.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o}.`).join(' ')}` : speakSlideText(s));
const speakSlideText = (s) => `${s.kicker ? `${s.kicker.replace(/^\d+\.\s*/, '')}. ` : ''}${s.text}`;
