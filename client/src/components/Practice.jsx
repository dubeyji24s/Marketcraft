// Practice blocks shared by swipe lessons, the full lesson page and the daily Flashback:
// a "What would you do?" scenario and quiz questions with instant feedback.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { announcePlay } from '../lib/play.js';
import { useUI } from '../store/ui.js';
import { Icon } from './Icon.jsx';

export function ScenarioBlock({ lessonId, scenario, onDone }) {
  const [picked, setPicked] = useState(null);
  async function choose(i) {
    if (picked != null) return;
    setPicked(i);
    try {
      const r = await api.post(`/play/scenario/${lessonId}`, { choice: i });
      if (r.xpEarned) useUI.getState().toast(`+${r.xpEarned} XP for deciding`, 'success');
      if (r.newBadges?.length) useUI.getState().celebrate({ badges: r.newBadges, xp: 0, title: 'New badge!' });
      announcePlay(r.play);
      onDone?.(i);
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    }
  }
  const best = scenario.options.findIndex((o) => o.best);
  return (
    <div className="practice">
      <p className="practice-setup">{scenario.setup}</p>
      <div className="practice-options" role="group" aria-label="Choose what you would do">
        {scenario.options.map((o, i) => {
          const state = picked == null ? '' : i === best ? 'best' : i === picked ? 'wrong' : 'dim';
          return (
            <button key={i} type="button" className={`practice-option ${state}`} onClick={() => choose(i)} disabled={picked != null} aria-pressed={picked === i}>
              <span className="practice-letter">{picked != null && i === best ? <Icon name="checklist" size={16} /> : String.fromCharCode(65 + i)}</span>
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className={`practice-result ${scenario.options[picked].best ? 'good' : 'bad'}`} role="status">
          <b>{scenario.options[picked].best ? 'Great call!' : 'Hmm, here\'s what happens…'}</b>
          <p>{scenario.options[picked].result}</p>
          {!scenario.options[picked].best && <p><b>Best move:</b> {scenario.options[best].text}. {scenario.options[best].result}</p>}
        </div>
      )}
    </div>
  );
}

/** One quiz question; the first answer is checked instantly and locked in. */
export function QuizBlock({ lessonId, index, question, options, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const [check, setCheck] = useState(null);
  async function choose(i) {
    if (picked != null) return;
    setPicked(i);
    try {
      const r = await api.post(`/lessons/${lessonId}/check`, { index, answer: i });
      setCheck(r);
      onAnswer?.(i, r.correct);
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    }
  }
  return (
    <div className="practice">
      <h2 className="practice-q">{question}</h2>
      <div className="practice-options" role="group" aria-label={question}>
        {options.map((o, i) => {
          const state = !check ? (picked === i ? 'picked' : '') : i === check.answerIndex ? 'best' : i === picked ? 'wrong' : 'dim';
          return (
            <button key={i} type="button" className={`practice-option ${state}`} onClick={() => choose(i)} disabled={picked != null} aria-pressed={picked === i}>
              <span className="practice-letter">{check && i === check.answerIndex ? <Icon name="checklist" size={16} /> : String.fromCharCode(65 + i)}</span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      {check && (
        <div className={`practice-result ${check.correct ? 'good' : 'bad'}`} role="status">
          <b>{check.correct ? 'Correct!' : `Not quite. The answer is ${String.fromCharCode(65 + check.answerIndex)}.`}</b>
        </div>
      )}
    </div>
  );
}

/** Junior "Sort it": one card at a time, tap (or press ← →) to drop it in the right box. */
export function SortGame({ prompt, bins, items, onDone }) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState(null);
  const done = i >= items.length;
  function drop(bin) {
    if (done) return;
    const ok = items[i][1] === bin;
    setLast({ ok, text: items[i][0], right: bins[items[i][1]] });
    if (ok) setScore((s) => s + 1);
    setI(i + 1);
    if (i + 1 >= items.length) onDone?.(score + (ok ? 1 : 0));
  }
  return (
    <div className="practice sort-game">
      <h2 className="practice-q">{prompt}</h2>
      {!done ? (
        <>
          <div key={i} className="sort-card">{items[i][0]}</div>
          <div className="sort-bins">
            <button type="button" className="sort-bin good" onClick={() => drop(0)}><Icon name="check" size={18} /> {bins[0]}</button>
            <button type="button" className="sort-bin bad" onClick={() => drop(1)}><Icon name="close" size={18} /> {bins[1]}</button>
          </div>
          <span className="small" style={{ opacity: 0.8 }}>Card {i + 1} of {items.length}</span>
        </>
      ) : (
        <div className="practice-result good"><b>{score === items.length ? 'Perfect sorting!' : `You sorted ${score} of ${items.length} right!`}</b><p>Swipe on to keep going.</p></div>
      )}
      {last && !done && <div className={`practice-result ${last.ok ? 'good' : 'bad'}`} role="status"><b>{last.ok ? 'Yes!' : 'Not quite!'}</b> "{last.text}" goes in <b>{last.right}</b>.</div>}
    </div>
  );
}

/** Professional launch question: pick, then see the expert reasoning. */
export function ProQuestion({ q, options, best, why }) {
  const [picked, setPicked] = useState(null);
  return (
    <div className="practice">
      <h2 className="practice-q">{q}</h2>
      <div className="practice-options" role="group" aria-label={q}>
        {options.map((o, i) => {
          const state = picked == null ? '' : i === best ? 'best' : i === picked ? 'wrong' : 'dim';
          return (
            <button key={i} type="button" className={`practice-option ${state}`} disabled={picked != null} onClick={() => setPicked(i)}>
              <span className="practice-letter">{picked != null && i === best ? <Icon name="check" size={16} /> : String.fromCharCode(65 + i)}</span><span>{o}</span>
            </button>
          );
        })}
      </div>
      {picked != null && <div className={`practice-result ${picked === best ? 'good' : 'bad'}`} role="status"><b>{picked === best ? 'Spot on.' : 'The stronger call:'}</b><p>{why}</p></div>}
    </div>
  );
}
