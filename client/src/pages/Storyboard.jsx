// Drag-and-drop Ad Storyboard: plan a 30- or 60-second video ad / pitch from scene blocks.
// Drag blocks into the timeline (or tap to add), reorder by dragging, fill in what you say
// and show, and get live checks. Works with mouse, touch and keyboard.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { api } from '../lib/api.js';
import { ConfirmButton, ErrorBox, Loading } from '../components/common.jsx';
import { Icon, IconTile } from '../components/Icon.jsx';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { downloadText, safeName } from '../lib/download.js';
import { announcePlay } from '../lib/play.js';
import SponsorSlot from '../components/SponsorSlot.jsx';

export const BLOCKS = {
  hook: { label: 'Hook', icon: 'zap', tone: 'orange', kid: 'Grab attention in 3 seconds!', grown: 'Stop the scroll: a question, surprise or bold visual', say: 'Ever wished your lunch stayed cold till noon?' },
  problem: { label: 'Problem', icon: 'question', tone: 'pink', kid: 'What\'s annoying that you fix?', grown: 'The pain point your customer feels', say: 'Warm sandwiches are the worst.' },
  product: { label: 'Show it', icon: 'camera', tone: 'violet', kid: 'Show your product in action', grown: 'Product in use, close-up, real context', say: 'Meet the Chill Box: it keeps food cold for 6 hours.' },
  proof: { label: 'Proof', icon: 'star', tone: 'amber', kid: 'A happy customer or a quick demo', grown: 'Demo, real review (with permission) or a number you can prove', say: '"My yogurt was still cold at lunch!" — Sam' },
  offer: { label: 'Offer', icon: 'gift', tone: 'green', kid: 'Price or special deal', grown: 'Price, bundle or honest limited offer', say: 'Just $12 this Saturday at the school fair.' },
  cta: { label: 'Call to action', icon: 'megaphone', tone: 'teal', kid: 'Tell people what to do next', grown: 'One clear next step with where to go', say: 'Come find our stand by the gym!' },
};
const VISUALS = ['camera', 'users', 'phone', 'store', 'gift', 'heart', 'star', 'tent', 'chart', 'sparkles'];
const newScene = (type) => ({ id: Math.random().toString(36).slice(2, 9), type, say: '', show: '', visual: BLOCKS[type].icon, seconds: type === 'hook' || type === 'cta' ? 3 : 5 });
const STARTER = ['hook', 'problem', 'product', 'cta'];

export function storyboardChecks(sb) {
  const s = sb.scenes;
  const total = s.reduce((a, x) => a + Number(x.seconds || 0), 0);
  return [
    ['Starts with a Hook', s[0]?.type === 'hook'],
    ['Shows the product', s.some((x) => x.type === 'product')],
    ['Ends with a Call to action', s[s.length - 1]?.type === 'cta'],
    [`Fits in ${sb.length} seconds (now ${total}s)`, total > 0 && total <= sb.length],
    ['Every scene says something', s.length > 0 && s.every((x) => x.say.trim().length >= 3)],
  ];
}
export function scriptText(sb) {
  let t = 0;
  return [`${sb.title || 'My ad'} — ${sb.length}-second storyboard`, sb.product ? `Product: ${sb.product}` : '', '', ...sb.scenes.map((x, i) => {
    const line = `[${t}s–${t + Number(x.seconds)}s] Scene ${i + 1} · ${BLOCKS[x.type].label}\n  SAY: ${x.say || '…'}\n  SHOW: ${x.show || '…'}`;
    t += Number(x.seconds);
    return line;
  })].filter((l) => l !== null).join('\n');
}

export default function Storyboard() {
  const user = useAuth((s) => s.user);
  const kid = user?.role === 'kid';
  const { data, error, loading, setData } = useApi('/play/storyboards');
  const [activeId, setActiveId] = useState(null);
  const toast = useUI((s) => s.toast);
  const boards = data?.storyboards ?? [];
  const active = boards.find((b) => b.id === activeId);

  async function create() {
    try {
      const r = await api.post('/play/storyboards', { title: kid ? 'My awesome ad' : 'New ad storyboard', product: '', length: 30, scenes: STARTER.map(newScene) });
      setData((d) => ({ storyboards: [r.storyboard, ...(d?.storyboards ?? [])] }));
      setActiveId(r.storyboard.id);
    } catch (e) { toast(e.message, 'error'); }
  }

  if (error) return <ErrorBox error={error} />;
  if (loading) return <Loading />;
  if (active) return <Board key={active.id} initial={active} kid={kid} onClose={() => setActiveId(null)} onSaved={(b) => setData((d) => ({ storyboards: d.storyboards.map((x) => (x.id === b.id ? b : x)) }))}
    onDelete={async () => { await api.del(`/play/storyboards/${active.id}`); setData((d) => ({ storyboards: d.storyboards.filter((x) => x.id !== active.id) })); setActiveId(null); }} />;

  return (
    <div className="stack" style={{ '--gap': '20px' }}>
      <header className="title-with-icon">
        <IconTile name="studio" tone="pink" size={56} />
        <div>
          <h1 style={{ margin: 0 }}>{kid ? 'Ad Storyboard Studio' : 'Ad Storyboard Builder'}</h1>
          <p className="muted" style={{ margin: 0 }}>{kid ? 'Drag scene blocks to plan your video ad, then film it in the Studio!' : 'Drag scene blocks into a 30- or 60-second timeline, write what you say and show, and export the script.'}</p>
        </div>
      </header>
      <div className="idea-wall">
        <button type="button" className="idea-note idea-new" onClick={create}><span className="idea-note-emoji" aria-hidden><Icon name="sparkles" size={36} /></span><b>New storyboard</b></button>
        {boards.map((b) => (
          <button type="button" key={b.id} className="idea-note sb-note" onClick={() => setActiveId(b.id)}>
            <span className="sb-strip" aria-hidden>{b.scenes.slice(0, 6).map((s) => <IconTile key={s.id} name={BLOCKS[s.type].icon} tone={BLOCKS[s.type].tone} size={26} />)}</span>
            <b>{b.title || 'Untitled'}</b>
            <span className="small">{b.scenes.length} scenes · {b.length}s</span>
          </button>
        ))}
      </div>
      <SponsorSlot placement="storyboard" kind="example" topic="video" />
    </div>
  );
}

function Board({ initial, kid, onClose, onSaved, onDelete }) {
  const [sb, setSb] = useState(initial);
  const [saveState, setSaveState] = useState('saved');
  const [drag, setDrag] = useState(null); // { from: 'palette'|'timeline', type?, index?, x, y, over }
  const timer = useRef(null);
  const latest = useRef(sb);
  const dragRef = useRef(null);
  const navigate = useNavigate();
  const checks = storyboardChecks(sb);
  const score = checks.filter(([, ok]) => ok).length;
  const total = sb.scenes.reduce((a, x) => a + Number(x.seconds || 0), 0);

  function update(patch) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setSb(next);
    setSaveState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 900);
  }
  async function save() {
    timer.current = null;
    const { id, title, product, length, scenes } = latest.current;
    try {
      const r = await api.put(`/play/storyboards/${id}`, { title, product, length, scenes });
      setSaveState('saved');
      onSaved(r.storyboard);
      if (r.xpEarned) { useUI.getState().celebrate({ badges: r.newBadges ?? [], xp: r.xpEarned, title: r.newBadges?.length ? 'Storyboard pro!' : undefined }); announcePlay(r.play); }
    } catch (e) {
      setSaveState('error');
      useUI.getState().toast(e.message, 'error');
    }
  }
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); save(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setScenes = (scenes) => update({ scenes });
  const insertAt = (i, scene) => { const s = [...latest.current.scenes]; s.splice(i, 0, scene); setScenes(s.slice(0, 10)); };
  const move = (from, to) => { const s = [...latest.current.scenes]; const [x] = s.splice(from, 1); s.splice(to > from ? to - 1 : to, 0, x); setScenes(s); };
  const editScene = (i, patch) => setScenes(latest.current.scenes.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const removeScene = (i) => setScenes(latest.current.scenes.filter((_, k) => k !== i));

  // pointer-based drag and drop (works for mouse and touch)
  function startDrag(e, info) {
    if (e.button !== undefined && e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const onMove = (ev) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
      moved = true;
      ev.preventDefault();
      const slots = [...document.querySelectorAll('[data-slot]')];
      let over = null;
      for (const el of slots) { const r = el.getBoundingClientRect(); if (ev.clientX >= r.left - 20 && ev.clientX <= r.right + 20 && ev.clientY >= r.top - 14 && ev.clientY <= r.bottom + 14) over = Number(el.dataset.slot); }
      const trash = document.querySelector('.sb-trash')?.getBoundingClientRect();
      const overTrash = trash && ev.clientX >= trash.left && ev.clientX <= trash.right && ev.clientY >= trash.top && ev.clientY <= trash.bottom;
      dragRef.current = { ...info, x: ev.clientX, y: ev.clientY, over, overTrash };
      setDrag(dragRef.current);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!moved) { if (info.from === 'palette') insertAt(latest.current.scenes.length, newScene(info.type)); return; }
      if (d?.overTrash && info.from === 'timeline') removeScene(info.index);
      else if (d?.over != null) (info.from === 'palette' ? insertAt(d.over, newScene(info.type)) : move(info.index, d.over));
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
  }

  function sendToStudio() {
    try { localStorage.setItem('mc-storyboard-script', scriptText(latest.current)); } catch { /* ignore */ }
    navigate('/app/studio');
    useUI.getState().toast('Script copied into your next Studio pitch.', 'success');
  }

  const Slot = ({ i }) => <div data-slot={i} className={`sb-slot ${drag && drag.over === i ? 'on' : ''} ${drag ? 'active' : ''}`} aria-hidden />;

  return (
    <section className="card sb-board">
      <div className="row spread">
        <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>← All storyboards</button>
        <span className={`small save-state ${saveState}`} aria-live="polite">{saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : '✓ Saved'}</span>
      </div>
      <div className="row" style={{ alignItems: 'flex-end', marginTop: 10 }}>
        <label className="field" style={{ flex: '2 1 220px', margin: 0 }}><span>Ad title</span><input value={sb.title} maxLength={80} onChange={(e) => update({ title: e.target.value })} /></label>
        <label className="field" style={{ flex: '2 1 200px', margin: 0 }}><span>{kid ? 'What are you selling?' : 'Product or service'}</span><input value={sb.product} maxLength={80} onChange={(e) => update({ product: e.target.value })} /></label>
        <div className="field" style={{ margin: 0 }}><span>Length</span>
          <div className="tabs">{[30, 60].map((n) => <button key={n} type="button" className="tab" aria-selected={sb.length === n} onClick={() => update({ length: n })}>{n}s</button>)}</div>
        </div>
      </div>

      <div className="sb-layout">
        <aside className="sb-palette" aria-label="Scene blocks">
          <b className="small">{kid ? 'Drag a block (or tap it)' : 'Scene blocks: drag or tap'}</b>
          {Object.entries(BLOCKS).map(([type, b]) => (
            <button key={type} type="button" className="sb-block" onPointerDown={(e) => startDrag(e, { from: 'palette', type })} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), insertAt(latest.current.scenes.length, newScene(type)))}>
              <IconTile name={b.icon} tone={b.tone} size={34} />
              <span><b>{b.label}</b><small>{kid ? b.kid : b.grown}</small></span>
            </button>
          ))}
          <div className={`sb-trash ${drag?.from === 'timeline' ? 'show' : ''} ${drag?.overTrash ? 'on' : ''}`}><Icon name="close" size={18} /> Drop here to remove</div>
        </aside>

        <div className="sb-timeline" aria-label="Timeline">
          <div className="sb-time"><b>{total}s</b> of {sb.length}s<div className="tool-bar"><span style={{ width: `${Math.min(100, (total / sb.length) * 100)}%`, background: total > sb.length ? '#f43f5e' : undefined }} /></div></div>
          <Slot i={0} />
          {sb.scenes.map((sc, i) => {
            const b = BLOCKS[sc.type];
            return (
              <div key={sc.id}>
                <article className={`sb-scene ${drag?.from === 'timeline' && drag.index === i ? 'dragging' : ''}`}>
                  <div className="sb-scene-head">
                    <span className="sb-handle" onPointerDown={(e) => startDrag(e, { from: 'timeline', index: i })} title="Drag to move" aria-hidden><Icon name="grip" size={18} /></span>
                    <IconTile name={b.icon} tone={b.tone} size={30} />
                    <b>Scene {i + 1}: {b.label}</b>
                    <span className="sb-mini">
                      <button type="button" className="btn btn-sm btn-ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
                      <button type="button" className="btn btn-sm btn-ghost" aria-label="Move down" disabled={i === sb.scenes.length - 1} onClick={() => move(i, i + 2)}>↓</button>
                      <button type="button" className="btn btn-sm btn-ghost" aria-label="Remove scene" onClick={() => removeScene(i)}><Icon name="close" size={14} /></button>
                    </span>
                  </div>
                  <div className="sb-fields">
                    <label className="field" style={{ margin: 0 }}><span>{kid ? 'What you say' : 'Say (voiceover / dialogue)'}</span><input value={sc.say} maxLength={160} placeholder={b.say} onChange={(e) => editScene(i, { say: e.target.value })} /></label>
                    <label className="field" style={{ margin: 0 }}><span>{kid ? 'What we see' : 'Show (shot / on-screen text)'}</span><input value={sc.show} maxLength={160} placeholder={kid ? b.kid : b.grown} onChange={(e) => editScene(i, { show: e.target.value })} /></label>
                  </div>
                  <div className="row" style={{ gap: 8, marginTop: 8 }}>
                    <span className="sb-visuals" role="radiogroup" aria-label="Picture">
                      {VISUALS.map((v) => <button key={v} type="button" role="radio" aria-checked={sc.visual === v} className={sc.visual === v ? 'on' : ''} onClick={() => editScene(i, { visual: v })}><Icon name={v} size={16} /></button>)}
                    </span>
                    <label className="small sb-secs">Seconds
                      <input type="number" min={1} max={20} value={sc.seconds} onChange={(e) => editScene(i, { seconds: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} />
                    </label>
                  </div>
                </article>
                <Slot i={i + 1} />
              </div>
            );
          })}
          {sb.scenes.length === 0 && <p className="muted" style={{ textAlign: 'center' }}>Drag blocks here to start.</p>}
        </div>

        <aside className="sb-side">
          <div className="sb-checks">
            <b>{score === 5 ? (kid ? 'Awesome storyboard!' : 'Ready to film') : `${score}/5 checks`}</b>
            <div className="tool-meter" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>{checks.map(([l, ok]) => <span key={l} className={ok ? 'on' : ''} />)}</div>
            <ul className="tool-checks">{checks.map(([l, ok]) => <li key={l} className={ok ? 'ok' : ''}><Icon name={ok ? 'check' : 'question'} size={14} /> {l}</li>)}</ul>
          </div>
          <div className="sb-film">
            {sb.scenes.map((sc) => <div key={sc.id} className="sb-frame" style={{ flex: Number(sc.seconds) }} title={`${BLOCKS[sc.type].label} · ${sc.seconds}s`}><Icon name={sc.visual} size={16} /></div>)}
          </div>
          <div className="stack" style={{ '--gap': '8px' }}>
            <button type="button" className="btn btn-primary" onClick={sendToStudio}><Icon name="studio" size={16} /> Film it in the Studio</button>
            <button type="button" className="btn" onClick={() => downloadText(scriptText(latest.current), `${safeName(sb.title || 'storyboard')}-script.txt`)}><Icon name="share" size={16} /> Download script</button>
            <ConfirmButton onConfirm={onDelete} confirmLabel="Yes, delete it">Delete storyboard</ConfirmButton>
          </div>
        </aside>
      </div>

      {drag && drag.x != null && (
        <div className="sb-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden>
          <IconTile name={BLOCKS[drag.type ?? sb.scenes[drag.index]?.type]?.icon ?? 'sparkles'} tone={BLOCKS[drag.type ?? sb.scenes[drag.index]?.type]?.tone ?? 'violet'} size={30} />
          {BLOCKS[drag.type ?? sb.scenes[drag.index]?.type]?.label}
        </div>
      )}
      <p className="small muted" style={{ marginTop: 12 }}>Tip: <Link to="/app/learn">"The 30-Second Pitch Video Formula"</Link> and the Video ABCD lesson explain each scene type.</p>
    </section>
  );
}
