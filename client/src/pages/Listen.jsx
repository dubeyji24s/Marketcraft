// Audio walkthroughs: a lesson narrated step by step, like a mini podcast with chapters.
// Juniors get short "audio breakdowns"; Growth gets step-by-step walkthroughs; Executive gets the full read.
// Uses the browser's built-in voice: free, works offline, nothing is sent anywhere.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { ErrorBox, Loading } from '../components/common.jsx';
import { Icon, IconTile, TONE_ORDER, topicIcon } from '../components/Icon.jsx';
import { useAuth } from '../store/auth.js';
import { plain } from '../lib/cards.js';
import { speech } from '../lib/play.js';
import { trackFor } from '@course';

const sentences = (t) => plain(t).replace(/\s+/g, ' ').replace(/(^|\s)- /g, '$1').match(/[^.!?]+[.!?]+["')]?|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
const NAMES = { kid: 'Audio breakdown', owner: 'Step-by-step audio walkthrough', pro: 'Executive audio briefing' };

export function buildChapters(lesson, track) {
  const per = track === 'kid' ? 2 : track === 'owner' ? 4 : 99;
  const ch = [{ title: 'Introduction', icon: topicIcon(lesson.title), lines: sentences(lesson.summary) }];
  lesson.sections.forEach((s, i) => ch.push({ title: `Step ${i + 1}: ${s.heading}`, icon: topicIcon(s.heading, s.body), lines: sentences(s.body).slice(0, per) }));
  if (lesson.keyTakeaways?.length) ch.push({ title: 'Recap', icon: 'brain', lines: lesson.keyTakeaways.slice(0, track === 'kid' ? 3 : 6).map((t) => `${t}.`) });
  return ch;
}

export default function Listen() {
  const { id } = useParams();
  const { data, error, loading } = useApi(`/lessons/${id}`);
  const user = useAuth((s) => s.user);
  const track = trackFor(user?.role);
  const chapters = useMemo(() => (data ? buildChapters(data.lesson, track) : []), [data, track]);
  const [pos, setPos] = useState({ c: 0, l: 0 });
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(track === 'kid' ? 0.95 : 1);
  const [done, setDone] = useState(false);
  const live = useRef(true);

  useEffect(() => () => { live.current = false; speech.stop(); }, []);

  useEffect(() => {
    if (!playing || !chapters.length || !speech.supported) return undefined;
    const ch = chapters[pos.c];
    const line = ch.lines[pos.l];
    const u = new SpeechSynthesisUtterance(pos.l === 0 ? `${ch.title}. ${line}` : line);
    u.rate = rate;
    u.onend = () => {
      if (!live.current) return;
      if (pos.l + 1 < ch.lines.length) setPos({ c: pos.c, l: pos.l + 1 });
      else if (pos.c + 1 < chapters.length) setPos({ c: pos.c + 1, l: 0 });
      else { setPlaying(false); setDone(true); }
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return () => { u.onend = null; };
  }, [playing, pos, rate, chapters]);

  if (error) return <ErrorBox error={error} />;
  if (loading || !data) return <Loading />;
  const total = chapters.reduce((a, c) => a + c.lines.length, 0);
  const at = chapters.slice(0, pos.c).reduce((a, c) => a + c.lines.length, 0) + pos.l;
  const go = (c) => { speech.stop(); setPos({ c: Math.max(0, Math.min(chapters.length - 1, c)), l: 0 }); };

  return (
    <div className="stack listen" style={{ '--gap': '18px', maxWidth: 860 }}>
      <Link to={`/app/learn/${id}`} className="muted small">← Lesson</Link>
      <header className="card listen-head">
        <IconTile name="interviews" tone="teal" size={64} />
        <div style={{ minWidth: 0 }}>
          <span className="chip">{NAMES[track]}</span>
          <h1 style={{ margin: '8px 0 4px' }}>{data.lesson.title}</h1>
          <p className="muted small" style={{ margin: 0 }}>{chapters.length} chapters · about {Math.max(2, Math.round(total * 5.5 / rate / 60))} min · uses your device's voice</p>
        </div>
      </header>

      {!speech.supported && <div className="alert alert-info">Your browser has no built-in voice, but you can still read along below.</div>}

      <div className="card listen-player">
        <div className="progress"><span style={{ width: `${Math.round((at / Math.max(1, total)) * 100)}%` }} /></div>
        <div className="listen-controls">
          <button type="button" className="btn btn-sm" onClick={() => go(pos.c - 1)} aria-label="Previous chapter"><Icon name="review" size={16} /></button>
          <button type="button" className="listen-play" onClick={() => { if (playing) { setPlaying(false); speech.stop(); } else { setDone(false); setPlaying(true); } }} aria-label={playing ? 'Pause' : 'Play'} disabled={!speech.supported}>
            <Icon name={playing ? 'lock' : 'zap'} size={22} /> {playing ? 'Pause' : at ? 'Resume' : 'Play'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => go(pos.c + 1)} aria-label="Next chapter"><Icon name="down" size={16} /></button>
          <label className="small listen-rate">Speed
            <select value={rate} onChange={(e) => { speech.stop(); setRate(Number(e.target.value)); }}>
              {[0.8, 0.9, 1, 1.15, 1.3, 1.5].map((r) => <option key={r} value={r}>{r}×</option>)}
            </select>
          </label>
        </div>
        {done && (
          <div className="practice-result good">
            <b>Walkthrough complete!</b>
            <p>Lock it in with the quick quiz and the real-world decision.</p>
            <Link className="btn btn-sm btn-primary" to={`/app/learn/${id}/cards`}>Take the quiz →</Link>
          </div>
        )}
      </div>

      <ol className="listen-chapters">
        {chapters.map((ch, c) => (
          <li key={c} className={c === pos.c ? 'current' : ''}>
            <button type="button" className="listen-chapter" onClick={() => go(c)}>
              <IconTile name={ch.icon} tone={TONE_ORDER[c % TONE_ORDER.length]} size={34} />
              <b>{ch.title}</b>
            </button>
            {c === pos.c && (
              <p className="listen-text">
                {ch.lines.map((line, l) => <span key={l} className={l === pos.l && playing ? 'speaking' : l < pos.l ? 'heard' : ''}>{line} </span>)}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
