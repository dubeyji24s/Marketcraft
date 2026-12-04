// Medal Club: the junior physical-reward tracker.
// 1) Submit your video ad (Showcase video or a link elsewhere) → 2) we verify the views →
// 3) at 1,000+ verified views a parent claims the real medal → 4) it ships (address then deleted).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { api } from '../lib/api.js';
import { ErrorBox, Loading } from '../components/common.jsx';
import { Icon, IconTile } from '../components/Icon.jsx';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { burstConfetti } from '../lib/confetti.js';

const STEPS = [
  ['showcase', 'Submit your video', 'A Showcase video or a link (YouTube, etc.)'],
  ['eye', 'We verify the views', 'Showcase views count instantly; links are checked by our team'],
  ['medal', 'Claim your medal', 'At 1,000+ verified views, a parent fills in the address'],
  ['package', 'It ships to you', 'We post it and then delete the address'],
];
const STATUS = {
  submitted: ['Being checked', 'Our team is checking the views on your link. This usually takes a few days.'],
  below: ['Not there yet', 'Keep sharing your video and submit again when it passes 1,000 views.'],
  verified: ['Verified! Claim your medal', 'Your video passed 1,000 verified views. Ask a parent to fill in the shipping form.'],
  claimed: ['Medal on the way soon', 'We have your address and will post your medal shortly.'],
  shipped: ['Medal shipped!', 'Your medal is on its way. We deleted your address after posting it.'],
  declined: ['Not approved', 'This submission wasn\'t approved. You can submit another video.'],
};

export function TrophyCelebration({ title = 'You did it!', text, onClose }) {
  useEffect(() => { burstConfetti(); const t = setTimeout(burstConfetti, 700); return () => clearTimeout(t); }, []);
  return (
    <div className="trophy-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="trophy-stage" onClick={(e) => e.stopPropagation()}>
        <div className="trophy-rays" aria-hidden />
        <svg className="trophy-svg" viewBox="0 0 200 220" aria-hidden>
          <defs>
            <linearGradient id="tg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff3b0" /><stop offset="0.45" stopColor="#fbbf24" /><stop offset="1" stopColor="#b45309" /></linearGradient>
            <linearGradient id="tb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset="1" stopColor="#4c1d95" /></linearGradient>
          </defs>
          <path d="M55 20h90v40c0 32-20 58-45 58S55 92 55 60z" fill="url(#tg)" />
          <path d="M55 32H28c0 30 14 46 34 48M145 32h27c0 30-14 46-34 48" fill="none" stroke="url(#tg)" strokeWidth="10" strokeLinecap="round" />
          <rect x="88" y="116" width="24" height="34" rx="4" fill="url(#tg)" />
          <rect x="60" y="150" width="80" height="22" rx="6" fill="url(#tg)" />
          <rect x="48" y="172" width="104" height="34" rx="8" fill="url(#tb)" />
          <text x="100" y="195" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="Outfit, sans-serif">1,000 VIEWS</text>
          <path d="M100 38l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#fff" opacity="0.9" />
        </svg>
        <h2 className="gradient-text">{title}</h2>
        {text && <p>{text}</p>}
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>Awesome!</button>
      </div>
    </div>
  );
}

export default function MedalClub() {
  const user = useAuth((s) => s.user);
  const { data, error, loading, reload } = useApi('/showcase/medal/status');
  const [celebrate, setCelebrate] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const latest = data?.submissions?.[0];

  // celebrate once when a submission becomes verified
  useEffect(() => {
    if (latest?.status !== 'verified') return;
    const key = `mc-medal-cheered-${latest.id}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* ignore */ }
    setCelebrate({ title: '1,000 views verified!', text: 'You earned a real Marketcraft Medal. Ask a parent to claim it below.' });
  }, [latest?.id, latest?.status]);

  if (error) return <ErrorBox error={error} />;
  if (loading || !data) return <Loading />;
  const junior = user?.role === 'kid';
  const best = data.bestVerifiedViews;
  const pct = Math.min(100, Math.round((best / data.threshold) * 100));
  const stepIndex = !latest || ['below', 'declined'].includes(latest.status) ? 0 : latest.status === 'submitted' ? 1 : latest.status === 'verified' ? 2 : 3;
  const canSubmit = junior && (!latest || ['below', 'declined'].includes(latest.status));

  return (
    <div className="stack medal-club" style={{ '--gap': '20px' }}>
      <header className="card medal-hero">
        <IconTile name="medal" tone="amber" size={84} className="medal-icon" />
        <div>
          <span className="chip chip-brand">Medal Club</span>
          <h1 style={{ margin: '8px 0 4px' }}>Win a real medal for your marketing!</h1>
          <p className="muted" style={{ margin: 0 }}>Make a video ad, get <b>1,000 views</b>, and we'll post you a real Marketcraft Medal. Free!</p>
        </div>
      </header>

      {!junior && <div className="alert alert-info">The Medal Club is for Junior Creators accounts. You can see how it works below.</div>}

      <section className="card">
        <h2 className="title-with-icon"><IconTile name="trophy" tone="orange" size={36} /> Your milestones</h2>
        <div className="milestones">
          <div className="milestone-track"><span style={{ width: `${pct}%` }} /></div>
          {data.milestones.map((m) => (
            <div key={m.views} className={`milestone ${m.reached ? 'reached' : ''}`} style={{ left: `${(m.views / data.threshold) * 100}%` }}>
              <span className="milestone-dot">{m.reached ? <Icon name="check" size={16} /> : <Icon name={m.views === 1000 ? 'medal' : 'star'} size={16} />}</span>
              <b>{m.views.toLocaleString()}</b>
            </div>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 36 }}>Best verified views so far: <b>{best.toLocaleString()}</b>. Showcase views count once per Marketcraft member; links elsewhere are checked by our team.</p>
      </section>

      <ol className="medal-steps">
        {STEPS.map(([icon, t, d], i) => (
          <li key={t} className={i < stepIndex ? 'done' : i === stepIndex ? 'current' : ''}>
            <IconTile name={i < stepIndex ? 'check' : icon} tone={i < stepIndex ? 'green' : ['pink', 'teal', 'amber', 'violet'][i]} size={44} />
            <b>{i + 1}. {t}</b>
            <span className="small muted">{d}</span>
          </li>
        ))}
      </ol>

      {latest && (
        <section className={`card medal-status status-${latest.status}`}>
          <h2>{STATUS[latest.status]?.[0]}</h2>
          <p className="muted">{latest.note || STATUS[latest.status]?.[1]}</p>
          <p className="small">
            Video: {latest.showcaseTitle ?? (latest.externalUrl ? <a href={latest.externalUrl} target="_blank" rel="noopener noreferrer">{latest.platform || 'your link'} ↗</a> : '—')}
            {' · '}{latest.verifiedViews != null ? `${latest.verifiedViews.toLocaleString()} verified views` : `${(latest.views ?? 0).toLocaleString()} views (reported)`}
          </p>
          {latest.status === 'verified' && (claiming
            ? <ClaimForm id={latest.id} onDone={() => { setClaiming(false); reload(); setCelebrate({ title: 'Medal claimed!', text: 'We\'ll post it soon. Your address is deleted after it ships.' }); }} onCancel={() => setClaiming(false)} />
            : <button type="button" className="btn btn-primary btn-lg" onClick={() => setClaiming(true)}><Icon name="medal" size={18} /> Claim your physical medal</button>)}
        </section>
      )}

      {canSubmit && <SubmitForm videos={data.videos} threshold={data.threshold} onDone={(r) => { reload(); if (r?.submission?.status === 'verified') useUI.getState().toast('Verified from your Showcase views!', 'success'); }} />}

      <section className="card small">
        <h3>Medal Club rules</h3>
        <ul style={{ paddingLeft: '1.2em', lineHeight: 1.7, margin: 0 }}>
          <li>Only videos you made, and only real views. Buying views or fake accounts means no medal.</li>
          <li>Under 13? Videos go on a parent's account (most video sites require users to be 13+).</li>
          <li>Never show your address, school or phone number in your video.</li>
          <li>One medal per Junior Creator. A parent enters the shipping address; only the Marketcraft admin sees it, and it's deleted after the medal ships.</li>
        </ul>
        <p className="muted" style={{ marginBottom: 0 }}>Need ideas? Plan your ad in the <Link to="/app/storyboard">Storyboard Studio</Link>, then post it in the <Link to="/app/showcase">Showcase</Link>.</p>
      </section>

      {celebrate && <TrophyCelebration {...celebrate} onClose={() => setCelebrate(null)} />}
    </div>
  );
}

function SubmitForm({ videos, threshold, onDone }) {
  const eligible = videos.filter((v) => v.views >= threshold);
  const [f, setF] = useState({ source: eligible.length ? 'marketcraft' : 'external', showcaseId: eligible[0]?.id ?? '', url: '', platform: 'YouTube', views: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post('/showcase/medal/submit', f.source === 'marketcraft' ? { source: 'marketcraft', showcaseId: f.showcaseId } : { source: 'external', url: f.url, platform: f.platform, views: Number(f.views) });
      useUI.getState().toast(r.submission.status === 'verified' ? 'Verified!' : 'Submitted! We\'ll check the views.', 'success');
      onDone(r);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card stack" style={{ '--gap': '12px' }} onSubmit={submit}>
      <h2 className="title-with-icon"><IconTile name="share" tone="pink" size={36} /> Submit your video ad</h2>
      <ErrorBox error={error} />
      <div className="segmented" role="radiogroup" aria-label="Where is your video?">
        <button type="button" role="radio" aria-checked={f.source === 'marketcraft'} className="choice" onClick={() => setF({ ...f, source: 'marketcraft' })}><b>My Showcase video</b><span className="muted small" style={{ display: 'block' }}>Verified instantly</span></button>
        <button type="button" role="radio" aria-checked={f.source === 'external'} className="choice" onClick={() => setF({ ...f, source: 'external' })}><b>A link elsewhere</b><span className="muted small" style={{ display: 'block' }}>Checked by our team</span></button>
      </div>
      {f.source === 'marketcraft' ? (
        eligible.length ? (
          <label className="field"><span>Video with 1,000+ views</span>
            <select value={f.showcaseId} onChange={set('showcaseId')}>{eligible.map((v) => <option key={v.id} value={v.id}>{v.title} ({v.views.toLocaleString()} views)</option>)}</select></label>
        ) : (
          <p className="muted">None of your Showcase videos has 1,000 views yet{videos[0] ? ` (best: ${videos[0].views.toLocaleString()})` : ''}. Keep sharing, or submit a link from another site.</p>
        )
      ) : (
        <>
          <label className="field"><span>Link to your video</span><input type="url" required placeholder="https://…" value={f.url} onChange={set('url')} /></label>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <label className="field" style={{ flex: '1 1 160px' }}><span>Where is it?</span>
              <select value={f.platform} onChange={set('platform')}>{['YouTube', 'TikTok', 'Instagram', 'Facebook', 'Other'].map((p) => <option key={p}>{p}</option>)}</select></label>
            <label className="field" style={{ flex: '1 1 140px' }}><span>Views right now</span><input type="number" min="1" required value={f.views} onChange={set('views')} /></label>
          </div>
          <p className="small muted" style={{ margin: 0 }}>Our team opens the link to check the view count before you can claim.</p>
        </>
      )}
      <button className="btn btn-primary" disabled={busy || (f.source === 'marketcraft' && !eligible.length)}>{busy ? <span className="spinner" /> : 'Submit to the Medal Club'}</button>
    </form>
  );
}

function ClaimForm({ id, onDone, onCancel }) {
  const [f, setF] = useState({ parentConfirm: false, recipientName: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { parentConfirm, ...shipping } = f;
      await api.post(`/showcase/medal/claim/${id}`, { parentConfirm, shipping });
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="stack medal-form" style={{ '--gap': '10px', marginTop: 12 }} onSubmit={submit}>
      <p className="small" style={{ margin: 0 }}><b>For a parent or guardian to fill in.</b> We use this address only to post the medal, show it only to the Marketcraft admin, and delete it as soon as the medal is sent.</p>
      <ErrorBox error={error} />
      <label className="field"><span>Parent or guardian's name</span><input required maxLength={80} autoComplete="name" value={f.recipientName} onChange={set('recipientName')} /></label>
      <label className="field"><span>Street address</span><input required maxLength={120} autoComplete="address-line1" value={f.line1} onChange={set('line1')} /></label>
      <label className="field"><span>Apartment, unit (optional)</span><input maxLength={120} autoComplete="address-line2" value={f.line2} onChange={set('line2')} /></label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="field" style={{ flex: '1 1 140px' }}><span>City / town</span><input required maxLength={60} autoComplete="address-level2" value={f.city} onChange={set('city')} /></label>
        <label className="field" style={{ flex: '1 1 140px' }}><span>State / region</span><input maxLength={60} autoComplete="address-level1" value={f.region} onChange={set('region')} /></label>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="field" style={{ flex: '1 1 120px' }}><span>Postal / ZIP code</span><input required maxLength={20} autoComplete="postal-code" value={f.postalCode} onChange={set('postalCode')} /></label>
        <label className="field" style={{ flex: '1 1 140px' }}><span>Country</span><input required maxLength={60} autoComplete="country-name" value={f.country} onChange={set('country')} /></label>
      </div>
      <label className="checkbox"><input type="checkbox" checked={f.parentConfirm} onChange={set('parentConfirm')} /> <span>I'm this child's parent or guardian, and I agree to share this address only so Marketcraft can post the medal.</span></label>
      <div className="row">
        <button className="btn btn-primary" disabled={busy || !f.parentConfirm}>{busy ? <span className="spinner" /> : 'Claim the medal'}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
