// XP Rewards: your XP wallet, how to earn more, and premium tools you unlock with XP (500 each).
// Spending XP never lowers your level: levels use total XP earned.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { Icon, IconTile } from '../components/Icon.jsx';
import { usePremium, PREMIUM, PREMIUM_COST } from '../lib/premium.js';
import { burstConfetti } from '../lib/confetti.js';

const WHERE = { 'brand-kit': '/app/lab', 'launch-own': '/app/launch', 'campaign-pack': '/app/lab' };

export default function Rewards() {
  const user = useAuth((s) => s.user);
  const refresh = useAuth((s) => s.refresh);
  const kid = user?.role === 'kid';
  const p = usePremium();
  const [busy, setBusy] = useState(null);

  const EARN = [
    ['learn', 'Finish a lesson & quiz', '20–50 XP'],
    ['map', 'Complete a course day', '25 XP'],
    ['flame', 'Daily mission', '15 XP'],
    ['compass', 'Real-world decisions', '5 XP each'],
    ['ideas', 'Idea Board steps', '10 XP each'],
    ['studio', 'Pass a Studio pitch', '65–115 XP'],
    ...(kid ? [] : [['star', 'Watch a full Sponsor Spotlight', '10 XP (up to 5 a day)'], ['puzzle', 'Ad Study after a spotlight', '50 XP per sponsor']]),
  ];

  async function unlock(id) {
    setBusy(id);
    try {
      const r = await api.post(`/play/premium/${id}`);
      p.setData((d) => ({ ...d, unlocked: r.unlocked, balance: r.balance, spent: (d?.spent ?? 0) + PREMIUM_COST }));
      burstConfetti();
      useUI.getState().toast('Unlocked! Find it in your tools.', 'success');
      refresh();
    } catch (e) {
      useUI.getState().toast(e.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack rewards" style={{ '--gap': '20px' }}>
      <section className="card wallet-hero">
        <div className="wallet-coin" aria-hidden>XP</div>
        <div>
          <span className="small muted">Your XP wallet</span>
          <div className="wallet-balance">{p.balance.toLocaleString()} <small>XP to spend</small></div>
          <span className="small muted">{p.xp.toLocaleString()} XP earned in total · {p.spent.toLocaleString()} spent · spending never lowers your level</span>
        </div>
      </section>

      <section>
        <h2 className="title-with-icon"><IconTile name="crown" tone="amber" size={38} /> Premium tools · {PREMIUM_COST} XP each</h2>
        <p className="muted" style={{ marginTop: 0 }}>Premium tools are for marketing <b>your own</b> business, so they work once you've earned a certificate and your Lab is in own mode.</p>
        <div className="premium-grid">
          {PREMIUM.map((t) => {
            const owned = p.has(t.id);
            const pct = Math.min(100, Math.round((p.balance / PREMIUM_COST) * 100));
            return (
              <article key={t.id} className={`card premium-card ${owned ? 'owned' : ''}`}>
                <IconTile name={t.icon} tone={t.tone} size={56} />
                <h3>{t.name}</h3>
                <p className="small">{t.blurb}</p>
                {owned ? (
                  <Link className="btn btn-primary" to={WHERE[t.id]}><Icon name="check" size={16} /> Unlocked: open it</Link>
                ) : (
                  <>
                    <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                    <span className="small muted">{p.balance >= PREMIUM_COST ? 'You have enough XP!' : `${(PREMIUM_COST - p.balance).toLocaleString()} XP to go`}</span>
                    <button type="button" className="btn btn-primary" disabled={p.balance < PREMIUM_COST || busy} onClick={() => unlock(t.id)}>
                      {busy === t.id ? <span className="spinner" /> : <><Icon name="lock" size={16} /> Unlock for {PREMIUM_COST} XP</>}
                    </button>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="card">
        <h2 className="title-with-icon"><IconTile name="zap" tone="violet" size={36} /> Ways to earn XP</h2>
        <div className="earn-grid">
          {EARN.map(([icon, t, amount], i) => (
            <div key={t} className="earn-item"><IconTile name={icon} tone={['violet', 'teal', 'orange', 'green', 'amber', 'pink', 'blue', 'cyan'][i % 8]} size={36} /><span><b>{t}</b><small className="muted">{amount}</small></span></div>
          ))}
        </div>
        {!kid && <p className="small muted" style={{ marginBottom: 0 }}>Clicking a sponsor's link is always optional and never earns XP, so sponsors only see genuine interest.</p>}
      </section>
    </div>
  );
}
