// Sponsor Spotlight: a 15-second full-screen showcase of a sponsor. Watching to the end earns
// +10 XP (timed by the server); then an optional 2-question Ad Study earns +50 XP.
// Clicking the sponsor's link is always optional and never earns XP.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { Icon } from './Icon.jsx';

export default function Spotlight({ sponsor, onClose }) {
  const refresh = useAuth((s) => s.refresh);
  const [seconds, setSeconds] = useState(15);
  const [left, setLeft] = useState(15);
  const [phase, setPhase] = useState('watch'); // watch -> study -> done
  const [note, setNote] = useState('');
  const [study, setStudy] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return undefined;
    started.current = true;
    let timer;
    api.post(`/sponsors/${sponsor.id}/spotlight/start`).then((r) => {
      setSeconds(r.seconds);
      setLeft(r.seconds);
      if (!r.eligible) setNote(r.left === 0 ? 'You\'ve earned spotlight XP 5 times today. Enjoy the spotlight; XP is back tomorrow!' : 'You already earned XP from this sponsor today.');
      const end = Date.now() + r.seconds * 1000;
      timer = setInterval(() => {
        const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        setLeft(l);
        if (l === 0) { clearInterval(timer); finish(); }
      }, 250);
    }).catch((e) => { setNote(e.message); });
    return () => clearInterval(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function finish() {
    try {
      const r = await api.post(`/sponsors/${sponsor.id}/spotlight/done`);
      if (r.xpEarned) useUI.getState().xpPop(r.xpEarned, 'Sponsor Spotlight');
      else if (r.message) setNote(r.message);
      refresh();
      if (r.studyAvailable) {
        const s = await api.get(`/sponsors/${sponsor.id}/study`);
        if (!s.done) { setStudy(s); setPhase('study'); return; }
      }
      setPhase('done');
    } catch (e) {
      setNote(e.message);
      setPhase('done');
    }
  }
  async function submitStudy() {
    const r = await api.post(`/sponsors/${sponsor.id}/study`, { answers: study.questions.map((_, i) => answers[i] ?? -1) });
    setResult(r);
    if (r.xpEarned) { useUI.getState().xpPop(r.xpEarned, 'Ad Study'); refresh(); }
  }
  function close() {
    if (phase === 'watch' && left > 0) useUI.getState().toast('Closed early, so no XP this time. Watch to the end to earn 10 XP.', 'info');
    onClose();
  }

  const pct = ((seconds - left) / seconds) * 100;
  // portal to <body>: glass cards use backdrop-filter, which would trap position: fixed
  return createPortal(
    <div className="spotlight" role="dialog" aria-modal="true" aria-label={`Sponsor Spotlight: ${sponsor.name}`} style={{ '--sp': sponsor.color }}>
      <div className="spotlight-card">
        <div className="spotlight-top">
          <span className="sponsor-label">Sponsored · Spotlight</span>
          <button type="button" className="swipe-btn" onClick={close} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>

        {phase === 'watch' && (
          <>
            <div className="spotlight-stage">
              <div className="spotlight-glow" aria-hidden />
              {sponsor.image ? <img src={sponsor.image} alt="" className="spotlight-img" /> : <div className="spotlight-mark" aria-hidden>{sponsor.name.slice(0, 1)}</div>}
              <h2 className="spotlight-headline">{sponsor.headline}</h2>
              {sponsor.body && <p className="spotlight-body">{sponsor.body}</p>}
              <span className="spotlight-name">{sponsor.name}</span>
            </div>
            <div className="spotlight-foot">
              <div className="ring" style={{ '--p': pct }} role="timer" aria-label={`${left} seconds left`}><span>{left}</span></div>
              <span className="small">{note || (left > 0 ? 'Watch to the end to earn +10 XP' : 'Checking…')}</span>
            </div>
          </>
        )}

        {phase === 'study' && study && (
          <div className="stack" style={{ '--gap': '12px' }}>
            <h2 style={{ margin: 0 }}>Ad Study · +{study.xp} XP</h2>
            <p className="small muted" style={{ margin: 0 }}>Marketers study great ads. Two quick questions about what you just watched:</p>
            {study.questions.map((q, qi) => (
              <div key={qi} className="practice">
                <b>{q.q}</b>
                <div className="practice-options">
                  {q.options.map((o, oi) => {
                    const st = !result ? (answers[qi] === oi ? 'picked' : '') : oi === result.results[qi].answer ? 'best' : answers[qi] === oi ? 'wrong' : 'dim';
                    return <button key={oi} type="button" className={`practice-option ${st}`} disabled={Boolean(result)} onClick={() => setAnswers({ ...answers, [qi]: oi })}><span className="practice-letter">{String.fromCharCode(65 + oi)}</span><span>{o}</span></button>;
                  })}
                </div>
              </div>
            ))}
            {!result ? (
              <button type="button" className="btn btn-primary" disabled={Object.keys(answers).length < study.questions.length} onClick={submitStudy}>Check my answers</button>
            ) : (
              <div className={`practice-result ${result.allRight ? 'good' : 'bad'}`}><b>{result.allRight ? `Great eye! +${result.xpEarned || 0} XP` : 'Not quite. Look again next time: a strong ad has one clear promise and one clear action.'}</b>
                <button type="button" className="btn btn-sm" style={{ marginTop: 8 }} onClick={onClose}>Done</button></div>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="stack" style={{ '--gap': '10px', textAlign: 'center' }}>
            <h2 style={{ margin: 0 }}>Thanks for watching!</h2>
            {note && <p className="small muted">{note}</p>}
            <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
          </div>
        )}
        <p className="small muted" style={{ margin: '10px 0 0' }}>Visiting {sponsor.name}'s site is optional and never earns XP.</p>
      </div>
    </div>
  , document.body);
}
