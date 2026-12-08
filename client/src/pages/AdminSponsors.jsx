// Admin: manage directly-sold sponsors (ads and "sponsored examples") and export reports.
import { useState } from 'react';
import { useApi } from '../lib/useApi.js';
import { api } from '../lib/api.js';
import { ConfirmButton, ErrorBox, Loading } from '../components/common.jsx';
import { Icon, IconTile } from '../components/Icon.jsx';
import { useUI } from '../store/ui.js';
import { downloadText } from '../lib/download.js';

const PLACEMENT_LABELS = { library: 'Library', lesson: 'Lesson pages', toolkit: 'Toolkit', lab: 'Marketing Lab (building)', storyboard: 'Storyboard', launch: 'Launch Simulator' };
const blank = () => ({ name: '', kind: 'ad', headline: '', body: '', cta: 'Learn more', url: 'https://', image: '', color: '#d4af37', placements: ['toolkit'], topics: ['general'], startsAt: '', endsAt: '', active: true, agreement: false });

async function shrink(file) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 480 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

export default function AdminSponsors() {
  const { data, error, loading, reload } = useApi('/sponsors/admin/all');
  const [form, setForm] = useState(null); // { id?, ...fields }
  const [err, setErr] = useState(null);
  const toast = useUI((s) => s.toast);
  if (error) return <ErrorBox error={error} />;
  if (loading || !data) return <Loading />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const toggle = (k, v) => setForm({ ...form, [k]: form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v] });

  async function save(e) {
    e.preventDefault();
    setErr(null);
    try {
      const { id, impressions, clicks, live, ctr, createdAt, updatedAt, ...body } = form;
      if (id) await api.put(`/sponsors/admin/${id}`, body);
      else await api.post('/sponsors/admin', body);
      toast('Sponsor saved.', 'success');
      setForm(null);
      reload();
    } catch (e2) {
      setErr(e2);
    }
  }
  const report = () => ['Sponsor,Type,Placements,Live,Impressions,Clicks,CTR,Rewarded full views,Ad studies completed', ...data.sponsors.map((s) => [s.name, s.kind, s.placements.join(' '), s.live ? 'yes' : 'no', s.impressions ?? 0, s.clicks ?? 0, `${((s.ctr ?? 0) * 100).toFixed(2)}%`, s.rewardedViews ?? 0, s.studies ?? 0].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

  return (
    <div className="stack" style={{ '--gap': '16px' }}>
      <div className="card">
        <h2 className="title-with-icon"><IconTile name="star" tone="amber" size={38} /> Sponsors</h2>
        <p className="muted small">Sell placements directly to businesses. Ads are chosen by page and topic only (never personal information), are always labelled "Sponsored", and never appear to Junior Creators (kid) accounts or on public pages. "Sponsored examples" appear in the building tools as real-world ads to study.</p>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => setForm(blank())}><Icon name="sparkles" size={16} /> Add a sponsor</button>
          <button type="button" className="btn" disabled={!data.sponsors.length} onClick={() => downloadText(report(), 'sponsor-report.csv')}><Icon name="share" size={16} /> Download report (CSV)</button>
        </div>
      </div>

      {form && (
        <form className="card stack" style={{ '--gap': '12px' }} onSubmit={save}>
          <h3 style={{ margin: 0 }}>{form.id ? 'Edit sponsor' : 'New sponsor'}</h3>
          <ErrorBox error={err} />
          <div className="tk-fields4">
            <label className="field tk-field"><span>Sponsor name</span><input required maxLength={60} value={form.name} onChange={set('name')} /></label>
            <label className="field tk-field"><span>Type</span><select value={form.kind} onChange={set('kind')}><option value="ad">Sponsored ad</option><option value="example">Sponsored example (building tools)</option></select></label>
            <label className="field tk-field"><span>Link (https://)</span><input type="url" required value={form.url} onChange={set('url')} /></label>
            <label className="field tk-field"><span>Button text</span><input maxLength={28} value={form.cta} onChange={set('cta')} /></label>
          </div>
          <label className="field tk-field"><span>Headline</span><input required maxLength={80} value={form.headline} onChange={set('headline')} /></label>
          <label className="field tk-field"><span>Short text (optional)</span><input maxLength={200} value={form.body} onChange={set('body')} /></label>
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <label className="btn btn-sm"><Icon name="camera" size={14} /> {form.image ? 'Change image' : 'Add image'}
              <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setForm({ ...form, image: await shrink(f) }); }} /></label>
            {form.image && <button type="button" className="btn btn-sm btn-ghost" onClick={() => setForm({ ...form, image: '' })}>Remove image</button>}
            <label className="field tk-field" style={{ flex: '0 0 auto' }}><span>Accent</span><input type="color" value={form.color} onChange={set('color')} /></label>
            <label className="field tk-field" style={{ flex: '0 1 160px' }}><span>Starts</span><input type="date" value={form.startsAt} onChange={set('startsAt')} /></label>
            <label className="field tk-field" style={{ flex: '0 1 160px' }}><span>Ends</span><input type="date" value={form.endsAt} onChange={set('endsAt')} /></label>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0 }}><legend style={{ fontWeight: 600, marginBottom: 6 }}>Where it appears</legend>
            <div className="chips-wrap">{data.placements.map((p) => <button key={p} type="button" className={`chip-btn ${form.placements.includes(p) ? 'on' : ''}`} aria-pressed={form.placements.includes(p)} onClick={() => toggle('placements', p)}>{PLACEMENT_LABELS[p] ?? p}</button>)}</div>
          </fieldset>
          <fieldset className="field" style={{ border: 0, padding: 0 }}><legend style={{ fontWeight: 600, marginBottom: 6 }}>Topics (context, not people)</legend>
            <div className="chips-wrap">{data.topics.map((t) => <button key={t} type="button" className={`chip-btn ${form.topics.includes(t) ? 'on' : ''}`} aria-pressed={form.topics.includes(t)} onClick={() => toggle('topics', t)}>{t}</button>)}</div>
          </fieldset>
          <label className="checkbox"><input type="checkbox" checked={form.active} onChange={set('active')} /> <span>Active</span></label>
          <label className="checkbox"><input type="checkbox" checked={form.agreement} onChange={set('agreement')} /> <span>The sponsor agreed to this placement in writing, and owns the images, logos and claims in this ad.</span></label>
          <div className="sponsor" style={{ '--sp': form.color }}>
            <div className="sponsor-top"><span className="sponsor-label">{form.kind === 'example' ? `Sponsored example · ${form.name || 'Sponsor'}` : 'Sponsored'}</span><span className="small muted">Preview</span></div>
            <div className="sponsor-body">
              {form.image && <img src={form.image} alt="" className="sponsor-img" />}
              <div className="sponsor-text"><b>{form.headline || 'Your headline'}</b>{form.body && <span className="small">{form.body}</span>}<span className="small muted">{form.name}</span></div>
              <span className="btn btn-sm">{form.cta || 'Learn more'}</span>
            </div>
          </div>
          <div className="row"><button className="btn btn-primary">Save sponsor</button><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}

      {data.sponsors.length === 0 ? <p className="muted">No sponsors yet.</p> : (
        <div className="card">
          <table className="table">
            <thead><tr><th>Sponsor</th><th>Type</th><th>Placements</th><th>Status</th><th>Views</th><th>Clicks</th><th>CTR</th><th>Rewarded views</th><th>Ad studies</th><th /></tr></thead>
            <tbody>
              {data.sponsors.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.name}</b><div className="small muted">{s.headline}</div></td>
                  <td>{s.kind === 'example' ? 'Example' : 'Ad'}</td>
                  <td className="small">{s.placements.map((p) => PLACEMENT_LABELS[p] ?? p).join(', ')}</td>
                  <td>{s.live ? <span className="chip chip-success">Live</span> : <span className="chip">Off</span>}</td>
                  <td>{s.impressions ?? 0}</td>
                  <td>{s.clicks ?? 0}</td>
                  <td>{((s.ctr ?? 0) * 100).toFixed(1)}%</td>
                  <td>{s.rewardedViews ?? 0}</td>
                  <td>{s.studies ?? 0}</td>
                  <td className="row" style={{ gap: 6 }}>
                    <button type="button" className="btn btn-sm" onClick={() => setForm({ ...blank(), ...s, startsAt: s.startsAt ?? '', endsAt: s.endsAt ?? '', agreement: true })}>Edit</button>
                    <ConfirmButton onConfirm={async () => { await api.del(`/sponsors/admin/${s.id}`); reload(); }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted" style={{ margin: '8px 0 0' }}>Views are counted once per learner per day when at least half the ad is on screen for a second; clicks once per learner per day. Rewarded views (full 15-second Spotlights that earn XP) and Ad Studies are reported separately so sponsors know they were rewarded. Clicks never earn XP. No learner identities are stored with these numbers.</p>
        </div>
      )}
    </div>
  );
}
