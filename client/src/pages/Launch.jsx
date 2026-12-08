// Launch Simulator: plan a real-world style launch (product, price, budget, time, connection
// boosts), run 4 simulated weeks and learn what worked. Different scale and language per track.
import { useEffect, useState } from 'react';
import { PRACTICE_BRANDS } from '@practice';
import { trackFor } from '@course';
import { Icon, IconTile, TONE_ORDER } from '../components/Icon.jsx';
import { useAuth } from '../store/auth.js';
import { useUI } from '../store/ui.js';
import { api } from '../lib/api.js';
import { announcePlay } from '../lib/play.js';
import { downloadText } from '../lib/download.js';
import SponsorSlot from '../components/SponsorSlot.jsx';
import { PremiumLock } from '../components/PremiumTools.jsx';
import { usePremium } from '../lib/premium.js';
import { CHANNELS, BOOSTS, TRACK_SETUP, simulate, priceFeel } from '../lib/launchSim.js';

const money = (n, d = 0) => (Number.isFinite(n) ? (Math.abs(n) < 0.5 / 10 ** d ? 0 : n).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: d, minimumFractionDigits: d }) : '–');

export default function Launch() {
  const role = useAuth((s) => s.user?.role);
  const track = trackFor(role);
  const kid = track === 'kid';
  const setup = TRACK_SETUP[track];
  const [step, setStep] = useState(0);
  const [brandId, setBrandId] = useState(kid ? 'sunny-lemonade' : track === 'pro' ? 'trail-gear' : 'bloom-candles');
  const premium = usePremium();
  const [own, setOwn] = useState({ name: 'My product', kind: 'products', price: 20, cost: 8 });
  const ownBrand = { id: 'own', name: own.name || 'My product', kind: own.kind, price: Number(own.price) || 1, cost: Number(own.cost) || 0, color: '#fbbf24', emoji: '⭐', tagline: 'Your own product' };
  const brand = brandId === 'own' ? ownBrand : PRACTICE_BRANDS.find((b) => b.id === brandId);
  const [price, setPrice] = useState(brand.price);
  const [spend, setSpend] = useState({});
  const [hours, setHours] = useState({});
  const [boosts, setBoosts] = useState([]);
  const [shown, setShown] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => { setPrice(brand.price); }, [brandId, own.price]); // eslint-disable-line react-hooks/exhaustive-deps
  const spent = Object.values(spend).reduce((a, x) => a + x, 0);
  const used = Object.values(hours).reduce((a, x) => a + x, 0) + (boosts.includes('followup') ? 1 : 0);
  const [feel] = priceFeel(price, brand.price);
  const step$ = kid ? 5 : track === 'pro' ? 100 : 20;

  async function run() {
    const r = simulate({ brand, price, spend, hours, boosts }, track);
    setResult(r);
    setShown(0);
    setStep(3);
    for (let w = 1; w <= 4; w++) setTimeout(() => setShown(w), w * 650);
    try {
      const res = await api.post('/play/practice-done', { kind: 'launch' });
      if (res.xpEarned) setTimeout(() => useUI.getState().celebrate({ badges: res.newBadges ?? [], xp: res.xpEarned, title: res.newBadges?.length ? 'Launch pro!' : undefined }), 3000);
      announcePlay(res.play);
    } catch { /* ignore */ }
  }
  const planText = () => [
    `Launch plan: ${brand.name}`, `Price: ${money(price, 2)} (${feel})`, `Budget: ${money(spent)} of ${money(setup.budget)}`,
    ...Object.entries(spend).filter(([, v]) => v).map(([k, v]) => `  ${CHANNELS[k].label}: ${money(v)}`),
    `Time: ${used} of ${setup.hours} hours/week`, ...Object.entries(hours).filter(([, v]) => v).map(([k, v]) => `  ${CHANNELS[k].label}: ${v} h/week`),
    `Connection boosts: ${boosts.map((b) => BOOSTS[b].label).join(', ') || 'none'}`,
    ...(result ? ['', `Simulated result: ${result.units} sales, ${money(result.revenue)} revenue, ${money(result.profit)} profit`, ...result.insights.map((i) => `- ${i}`)] : []),
    '', 'Note: this is a learning simulation, not a forecast.',
  ].join('\n');

  return (
    <div className="stack launch" style={{ '--gap': '18px' }}>
      <header className="title-with-icon">
        <IconTile name="rocket" tone="pink" size={56} />
        <div>
          <h1 style={{ margin: 0 }}>Launch Simulator</h1>
          <p className="muted" style={{ margin: 0 }}>{kid ? 'Plan your launch like a real business: pick a price, spend your coins and see what happens over 4 weeks!' : 'Plan a real-world launch: price, budget, time and connection strategy. Run 4 simulated weeks and read the results.'}</p>
        </div>
      </header>
      <ol className="launch-steps" aria-label="Steps">
        {['Product', 'Price', 'Plan', 'Launch!'].map((s, i) => <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''}><button type="button" disabled={i > step || (i === 3 && !result)} onClick={() => setStep(i)}>{i + 1}. {s}</button></li>)}
      </ol>

      {step === 0 && (
        <section className="card">
          <h2>{kid ? 'What are you launching?' : 'Choose the business to launch'}</h2>
          <div className="practice-brands">
            {PRACTICE_BRANDS.map((b) => (
              <button key={b.id} type="button" className={`practice-brand ${brandId === b.id ? 'on' : ''}`} style={{ '--pb': b.color }} aria-pressed={brandId === b.id} onClick={() => setBrandId(b.id)}>
                <span className="practice-brand-emoji" aria-hidden>{b.emoji}</span><b>{b.name}</b><small>{b.tagline}</small><span className="small muted">Costs {money(b.cost, 2)} each to make</span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: 14 }}>
            {premium.has('launch-own') ? (
              <div className={`card own-product ${brandId === 'own' ? 'on' : ''}`}>
                <div className="row spread"><b className="title-with-icon"><IconTile name="star" tone="amber" size={32} /> My own product <span className="chip chip-success">Premium</span></b>
                  <button type="button" className={`btn btn-sm ${brandId === 'own' ? 'btn-primary' : ''}`} onClick={() => setBrandId('own')}>{brandId === 'own' ? 'Selected' : 'Use my product'}</button></div>
                <div className="tk-fields4" style={{ marginTop: 10 }}>
                  <label className="field tk-field"><span>Name</span><input value={own.name} maxLength={60} onChange={(e) => setOwn({ ...own, name: e.target.value })} /></label>
                  <label className="field tk-field"><span>Type</span><select value={own.kind} onChange={(e) => setOwn({ ...own, kind: e.target.value })}><option value="food">Food & drink</option><option value="products">Products</option><option value="service">Service</option><option value="online">Online shop</option></select></label>
                  <label className="field tk-field"><span>Usual price ($)</span><input type="number" min="0.5" step="0.5" value={own.price} onChange={(e) => setOwn({ ...own, price: e.target.value })} /></label>
                  <label className="field tk-field"><span>Cost to make each ($)</span><input type="number" min="0" step="0.5" value={own.cost} onChange={(e) => setOwn({ ...own, cost: e.target.value })} /></label>
                </div>
              </div>
            ) : <PremiumLock name="Launch Your Own Product" blurb="Simulate a launch with your own product, price and costs." />}
          </div>
          <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setStep(1)}>Next: set the price →</button>
        </section>
      )}

      {step === 1 && (
        <section className="card launch-price">
          <h2>{kid ? 'Pick your price' : 'Set your price'}</h2>
          <div className="price-big">{money(price, 2)}</div>
          <input type="range" min={Math.max(0.5, brand.cost * 0.5)} max={brand.price * 2} step={brand.price < 10 ? 0.25 : 1} value={price} onChange={(e) => setPrice(Number(e.target.value))} aria-label="Price" className="price-slider" />
          <div className="tk-stats">
            <div className="tk-stat"><span>{kid ? 'You keep per sale' : 'Profit per sale (before marketing)'}</span><b style={{ color: price > brand.cost ? '#34d399' : '#fb7185' }}>{money(price - brand.cost, 2)}</b></div>
            <div className="tk-stat"><span>Customers will think</span><b>{feel}</b></div>
          </div>
          <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setStep(2)}>Next: plan your marketing →</button>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>{kid ? 'Spend your coins and your time' : 'Allocate budget and time'}</h2>
          <div className="launch-meters">
            <div><b>{kid ? 'Coins' : 'Budget'}: {money(spent)} / {money(setup.budget)}</b><div className="tool-bar"><span style={{ width: `${Math.min(100, (spent / setup.budget) * 100)}%` }} /></div></div>
            <div><b>Time: {used} / {setup.hours} h a week</b><div className="tool-bar"><span style={{ width: `${Math.min(100, (used / setup.hours) * 100)}%` }} /></div></div>
          </div>
          <div className="launch-channels">
            {Object.entries(CHANNELS).map(([k, c], i) => {
              const paid = c.kind === 'paid';
              const v = paid ? spend[k] ?? 0 : hours[k] ?? 0;
              const canAdd = paid ? spent + step$ <= setup.budget : used + 1 <= setup.hours;
              const change = (d) => (paid ? setSpend({ ...spend, [k]: Math.max(0, v + d * step$) }) : setHours({ ...hours, [k]: Math.max(0, v + d) }));
              return (
                <div key={k} className="launch-channel">
                  <IconTile name={c.icon} tone={TONE_ORDER[i % TONE_ORDER.length]} size={40} />
                  <div className="launch-channel-body"><b>{c.label}</b><small className="muted">{paid ? 'costs money' : 'costs time (free)'}</small></div>
                  <div className="stepper">
                    <button type="button" aria-label={`Less ${c.label}`} disabled={v <= 0} onClick={() => change(-1)}>−</button>
                    <output>{paid ? money(v) : `${v}h`}</output>
                    <button type="button" aria-label={`More ${c.label}`} disabled={!canAdd} onClick={() => change(1)}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
          <h3 style={{ marginTop: 18 }}>{kid ? 'Make people come back' : 'Connection boosts'}</h3>
          <div className="look-grid">
            {Object.entries(BOOSTS).map(([k, bo], i) => {
              const on = boosts.includes(k);
              return (
                <button key={k} type="button" className={`look-card ${on ? 'on' : ''}`} aria-pressed={on} disabled={!on && k === 'followup' && used + 1 > setup.hours} onClick={() => setBoosts(on ? boosts.filter((x) => x !== k) : [...boosts, k])}>
                  <IconTile name={['gift', 'sparkles', 'mail'][i]} tone={['amber', 'pink', 'teal'][i]} size={40} />
                  <b>{bo.label}</b><small className="muted">{bo.note}</small>
                  {on && <span className="personalize-tick"><Icon name="check" size={14} /></span>}
                </button>
              );
            })}
          </div>
          <button type="button" className="btn btn-primary btn-lg" style={{ marginTop: 16 }} disabled={!spent && !used} onClick={run}><Icon name="rocket" size={18} /> Launch!</button>
        </section>
      )}

      {step === 3 && result && (
        <section className="stack" style={{ '--gap': '14px' }}>
          <div className="launch-weeks">
            {result.weeks.map((w) => (
              <div key={w.week} className={`card launch-week ${shown >= w.week ? 'in' : ''}`}>
                <span className="chip">Week {w.week}</span>
                <div className="tool-big">{shown >= w.week ? w.customers : '…'} <small>{kid ? 'customers' : 'sales'}</small></div>
                <small className="muted">{shown >= w.week ? `${w.fresh} new · ${w.back} returning · ${money(w.revenue)}` : 'launching…'}</small>
              </div>
            ))}
          </div>
          {shown >= 4 && (
            <>
              <div className="card">
                <div className="row spread"><h2 style={{ margin: 0 }}>Results</h2><span className="stars" aria-label={`${result.stars} of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={22} className={n <= result.stars ? 'star-on' : 'star-off'} />)}</span></div>
                <div className="tk-stats" style={{ marginTop: 12 }}>
                  <div className="tk-stat"><span>{kid ? 'Things sold' : 'Units sold'}</span><b>{result.units}</b></div>
                  <div className="tk-stat"><span>{kid ? 'Money in' : 'Revenue'}</span><b>{money(result.revenue)}</b></div>
                  <div className="tk-stat"><span>{kid ? 'Money spent' : 'Total costs'}</span><b>{money(result.costs)}</b></div>
                  <div className={`tk-stat ${result.profit > -0.5 ? "good" : "bad"}`}><span>{kid ? 'Money you kept' : 'Profit'}</span><b>{money(result.profit)}</b></div>
                  {!kid && <><div className="tk-stat"><span>CAC (cost per new customer)</span><b>{money(result.cac, 2)}</b></div><div className="tk-stat"><span>ROAS</span><b>{Number.isFinite(result.roas) ? `${result.roas.toFixed(2)}×` : '–'}</b></div></>}
                </div>
              </div>
              <div className="card"><h3>What happened</h3><ul className="tk-list">{result.insights.map((i) => <li key={i}>{i}</li>)}</ul>
                <p className="small muted" style={{ margin: '10px 0 0' }}>This is a learning simulation with simple rules, not a real forecast. Real launches depend on many more things.</p></div>
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={() => setStep(2)}><Icon name="review" size={16} /> Change the plan & relaunch</button>
                <button type="button" className="btn" onClick={() => setStep(1)}>Try another price</button>
                <button type="button" className="btn" onClick={() => downloadText(planText(), `${brand.id}-launch-plan.txt`)}><Icon name="share" size={16} /> Download my plan</button>
              </div>
              <SponsorSlot placement="launch" topic="money" />
            </>
          )}
        </section>
      )}
    </div>
  );
}
