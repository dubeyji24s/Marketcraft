// Connection Coach (own mode, after the certificate): describe your business (and optionally let
// us read your website), then get ideas that make customers keep coming back. Grown-up tracks
// also get a structured pitch, online/offline moves and ad hooks that flow into the Creator.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { ErrorBox } from './common.jsx';
import { Icon, IconTile, TONE_ORDER } from './Icon.jsx';
import { useAuth } from '../store/auth.js';
import { BUSINESS_KINDS } from '@connect';
import { downloadText, safeName } from '../lib/download.js';
import { PremiumLock, campaignFromPlan, campaignText } from './PremiumTools.jsx';

export default function ConnectionCoach({ brand, onMakeAds, campaignUnlocked = false }) {
  const role = useAuth((s) => s.user?.role);
  const kid = role === 'kid';
  const [f, setF] = useState({ name: brand?.name ?? '', what: brand?.description ?? '', kind: 'products', launched: true, audience: brand?.audience ?? '', benefit: brand?.keyMessages ?? '', where: 'both', url: brand?.website ?? '' });
  const [site, setSite] = useState(null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function learnSite() {
    setBusy('site');
    setError(null);
    try {
      const r = await api.post('/lab/learn-site', { url: f.url });
      setSite(r.site);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }
  async function analyse(e) {
    e.preventDefault();
    setBusy('plan');
    setError(null);
    try {
      const { url, ...rest } = f;
      const r = await api.post('/lab/connect', { ...rest, launched: f.launched === true || f.launched === 'true', ...(site ? { site: { title: site.title, description: site.description, headings: site.headings } } : {}) });
      setPlan(r.plan);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(null);
    }
  }
  const asText = () => [
    `Connection plan: ${plan.name}`, '',
    ...plan.connections.flatMap((c) => [`${c.title}`, `  Why: ${c.why}`, `  Try: ${c.try}`, '']),
    ...(plan.pitch ? ['Pitch', `  ${plan.pitch.oneLiner}`, ...plan.pitch.pas.map((l) => `  ${l}`), ''] : []),
    ...(plan.online ? ['Online', ...plan.online.map((l) => `  [ ] ${l}`), '', 'Offline', ...plan.offline.map((l) => `  [ ] ${l}`), ''] : []),
    ...(plan.adHooks ? ['Ad hooks', ...plan.adHooks.map((h) => `  - ${h}`)] : []),
  ].join('\n');

  return (
    <div className="stack" style={{ '--gap': '16px' }}>
      <div className="card practice-banner">
        <IconTile name="heart" tone="pink" size={52} />
        <div>
          <h2 style={{ margin: 0 }}>Connection Coach</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>{kid ? 'Tell us about your business and we\'ll show you fun ways to make people want to come back again and again.' : 'Describe your business. We\'ll suggest connections that make customers come back, a structured pitch, and ad hooks for your next campaign.'}</p>
        </div>
      </div>

      <form className="card stack" style={{ '--gap': '12px' }} onSubmit={analyse}>
        <ErrorBox error={error} />
        <div className="tk-fields4">
          <label className="field tk-field"><span>{kid ? 'Business name' : 'Business or company name'}</span><input required maxLength={80} value={f.name} onChange={set('name')} /></label>
          <label className="field tk-field"><span>What kind?</span>
            <select value={f.kind} onChange={set('kind')}>{Object.entries(BUSINESS_KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label className="field tk-field"><span>Is it open yet?</span>
            <select value={String(f.launched)} onChange={(e) => setF({ ...f, launched: e.target.value === 'true' })}><option value="true">Yes, it's running</option><option value="false">Not launched yet</option></select></label>
          <label className="field tk-field"><span>Where do you sell?</span>
            <select value={f.where} onChange={set('where')}><option value="local">In person</option><option value="online">Online</option><option value="both">Both</option></select></label>
        </div>
        <label className="field tk-field"><span>What is it? (a sentence or two)</span><textarea rows={2} required maxLength={200} value={f.what} onChange={set('what')} placeholder={kid ? 'e.g. friendship bracelets in school colours' : 'e.g. small-batch sourdough bakery and café'} /></label>
        <div className="tk-fields4">
          <label className="field tk-field"><span>Who is it for?</span><input maxLength={120} value={f.audience} onChange={set('audience')} placeholder="e.g. families near the park" /></label>
          <label className="field tk-field"><span>{kid ? 'Why do people love it?' : 'Main benefit'}</span><input maxLength={160} value={f.benefit} onChange={set('benefit')} placeholder="e.g. warm bread before work" /></label>
        </div>
        {!kid && (
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <label className="field tk-field" style={{ flex: '3 1 260px' }}><span>Website (optional): we'll read it to learn about your business</span><input type="url" value={f.url} onChange={set('url')} placeholder="https://yourbusiness.com" /></label>
            <button type="button" className="btn" disabled={!f.url || busy} onClick={learnSite}>{busy === 'site' ? <span className="spinner" /> : <><Icon name="search" size={16} /> Learn about my business</>}</button>
          </div>
        )}
        {site && (
          <div className="tk-result small">
            <b>From your website:</b> {site.title}{site.description ? ` · ${site.description}` : ''}
            {site.headings?.length > 0 && <div className="muted">Headings: {site.headings.slice(0, 5).join(' · ')}</div>}
          </div>
        )}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy === 'plan' ? <span className="spinner" /> : kid ? 'Show me how to connect' : 'Build my connection plan'}</button>
      </form>

      {plan && (
        <section className="stack" style={{ '--gap': '14px' }} aria-label="Your plan">
          {plan.beforeLaunch && (
            <div className="card"><h3 className="title-with-icon"><IconTile name="rocket" tone="orange" size={32} /> Before you launch</h3><ul className="tk-list">{plan.beforeLaunch.map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
          <div className="connect-grid">
            {plan.connections.map((c, i) => (
              <article key={c.id} className="card connect-card">
                <IconTile name={c.icon} tone={TONE_ORDER[i % TONE_ORDER.length]} size={44} />
                <h3>{c.title}</h3>
                <p className="small">{c.why}</p>
                <p className="connect-try"><b>Try this:</b> {c.try}</p>
              </article>
            ))}
          </div>
          {plan.site && (
            <div className="card"><h3 className="title-with-icon"><IconTile name="search" tone="teal" size={32} /> What your website says</h3>
              <p className="small">Main words: {plan.site.keywords.join(', ') || '—'}</p>
              {plan.site.gaps.length > 0 && <ul className="tk-list">{plan.site.gaps.map((g) => <li key={g}>{g}</li>)}</ul>}
            </div>
          )}
          {plan.pitch && (
            <div className="card">
              <h3 className="title-with-icon"><IconTile name="interviews" tone="violet" size={32} /> Your best pitch</h3>
              <p className="pitch-line">"{plan.pitch.oneLiner}"</p>
              <div className="tk-two">
                <div><b className="small">Problem → Agitate → Solve</b><ol className="tk-list">{plan.pitch.pas.map((l) => <li key={l}>{l}</li>)}</ol></div>
                <div><b className="small">Before → After → Bridge</b><ol className="tk-list">{plan.pitch.bab.map((l) => <li key={l}>{l}</li>)}</ol></div>
              </div>
            </div>
          )}
          {plan.online && (
            <div className="tk-two">
              <div className="card"><h3 className="title-with-icon"><IconTile name="phone" tone="blue" size={32} /> Online moves</h3><ul className="tk-list">{plan.online.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div className="card"><h3 className="title-with-icon"><IconTile name="tent" tone="amber" size={32} /> Offline moves</h3><ul className="tk-list">{plan.offline.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          )}
          {plan.kpis && <div className="card"><h3 className="title-with-icon"><IconTile name="chart" tone="green" size={32} /> Measure the connection</h3><ul className="tk-list">{plan.kpis.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          <div className="card row">
            {plan.adHooks && <div style={{ flex: '1 1 100%' }}><b>Ad hooks from your plan</b><ul className="tk-list">{plan.adHooks.map((h) => <li key={h}>{h}</li>)}</ul></div>}
            <button type="button" className="btn btn-primary" onClick={() => onMakeAds(plan.adHooks ?? [`${plan.connections[0].try}`])}><Icon name="wand" size={16} /> Make an ad from this</button>
            <button type="button" className="btn" onClick={() => downloadText(asText(), `${safeName(plan.name)}-connection-plan.txt`)}><Icon name="share" size={16} /> Download plan</button>
          </div>
          {campaignUnlocked ? (
            <div className="card">
              <div className="row spread">
                <h3 className="title-with-icon" style={{ margin: 0 }}><IconTile name="calendar" tone="teal" size={32} /> 7-Day Campaign Pack <span className="chip chip-success">Premium</span></h3>
                {!campaign ? <button type="button" className="btn btn-primary btn-sm" onClick={() => setCampaign(campaignFromPlan(plan))}>Build my 7-day campaign</button>
                  : <button type="button" className="btn btn-sm" onClick={() => downloadText(campaignText(plan, campaign), `${safeName(plan.name)}-7-day-campaign.md`)}><Icon name="share" size={14} /> Download</button>}
              </div>
              {campaign && <div className="campaign-days" style={{ marginTop: 12 }}>{campaign.map((d) => <div key={d.day} className="campaign-day"><b>Day {d.day}: {d.theme}</b><span className="small">{d.post}</span><span className="small muted">Do: {d.action}</span><span className="chip">Measure: {d.goal}</span></div>)}</div>}
            </div>
          ) : <PremiumLock name="7-Day Campaign Pack" blurb="Turn this plan into a day-by-day campaign: one post, one action and one goal per day." />}
        </section>
      )}
    </div>
  );
}
