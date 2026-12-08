// Fast Action Toolkit: practical direct-to-consumer tools for the Growth Accelerator and
// Executive Pro tracks. Everything runs in the browser and is free; results can be downloaded.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, IconTile } from '../components/Icon.jsx';
import { useAuth } from '../store/auth.js';
import { downloadBlob, downloadText, safeName } from '../lib/download.js';
import { buildTemplates, TEMPLATE_CATEGORIES } from '../components/templates.js';
import { DocPreview, renderDoc } from '../components/DesignEditor.jsx';
import { FRAMEWORKS, SPEAK, GLOSSARY, ONLINE_CHECKLIST, OFFLINE_CHECKLIST, EXEC_EXTRA } from '../lib/proContent.js';
import { useApi } from '../lib/useApi.js';
import SponsorSlot from '../components/SponsorSlot.jsx';

const TOOL_TOPICS = { budget: 'money', roi: 'money', funnel: 'data', traffic: 'online', online: 'online', offline: 'local', templates: 'brand', speak: 'brand', wizard: 'tools', cases: 'tools' };
import { api } from '../lib/api.js';

const TOOLS = {
  wizard: { label: 'DTC strategy wizard', icon: 'compass', tone: 'violet', blurb: 'Answer 5 questions, get a 30-day action plan you can download.' },
  templates: { label: 'Ad templates', icon: 'image', tone: 'pink', blurb: 'Free ad designs with your words, downloadable as PNG.' },
  traffic: { label: 'Website traffic planner', icon: 'search', tone: 'teal', blurb: 'Work back from a sales goal to the visitors you need per channel.' },
  budget: { label: 'Low-cost budget calculator', icon: 'coins', tone: 'amber', blurb: 'Split a small monthly budget and find your affordable cost per customer.' },
  roi: { label: 'ROI & LTV model', icon: 'chart', tone: 'green', blurb: 'Model ROAS, ROI, CAC and lifetime value across three scenarios.' },
  funnel: { label: 'Conversion planner', icon: 'gauge', tone: 'cyan', blurb: 'Find the funnel stage where a small improvement pays the most.' },
  cases: { label: 'Case studies', icon: 'learn', tone: 'orange', blurb: 'Worked examples with the numbers, for practice.' },
  speak: { label: 'Speak like a marketer', icon: 'interviews', tone: 'pink', blurb: 'Copy frameworks, sentence starters, tone rules and a glossary of pro terms.' },
  online: { label: 'Online marketing checklist', icon: 'phone', tone: 'blue', blurb: 'Structure, page alignment and sentence starters that attract customers.' },
  offline: { label: 'Offline & connections checklist', icon: 'tent', tone: 'orange', blurb: 'Experience anchors, habits, loyalty and partnerships that bring people back.' },
  storyboard: { label: 'Ad storyboard', icon: 'studio', tone: 'red', blurb: 'Drag-and-drop planner for 30–60 second video ads.', to: '/app/storyboard' },
};
const ORDER = {
  adult: ['wizard', 'speak', 'online', 'offline', 'budget', 'traffic', 'templates', 'storyboard', 'roi', 'funnel', 'cases'],
  professional: ['roi', 'funnel', 'speak', 'online', 'offline', 'cases', 'wizard', 'traffic', 'budget', 'templates', 'storyboard'],
};
const money = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: d, minimumFractionDigits: d }) : '–');
const num = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d }) : '–');
const pct = (n, d = 1) => (Number.isFinite(n) ? `${(n * 100).toFixed(d)}%` : '–');

function Field({ label, value, onChange, step = 1, min = 0, suffix, hint }) {
  return (
    <label className="field tk-field">
      <span>{label}</span>
      <span className="tk-input"><input type="number" inputMode="decimal" min={min} step={step} value={value} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />{suffix && <em>{suffix}</em>}</span>
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}
const Stat = ({ label, value, good }) => <div className={`tk-stat ${good === true ? 'good' : good === false ? 'bad' : ''}`}><span>{label}</span><b>{value}</b></div>;

export default function Toolkit() {
  const role = useAuth((s) => s.user?.role);
  const exec = role === 'professional' || role === 'admin';
  const order = ORDER[exec ? 'professional' : 'adult'];
  const [tool, setTool] = useState(order[0]);
  const T = TOOLS[tool];
  return (
    <div className="stack" style={{ '--gap': '20px' }}>
      <header className="title-with-icon">
        <IconTile name="zap" tone="amber" size={56} />
        <div>
          <h1 style={{ margin: 0 }}>Fast Action Toolkit</h1>
          <p className="muted" style={{ margin: 0 }}>{exec ? 'Executive tools for modelling ROI, conversion and strategy. Free, private, downloadable.' : 'Practical tools to plan, budget and launch low-cost marketing that sells directly to customers.'}</p>
        </div>
      </header>
      <div className="tk-grid">
        {order.map((k) => {
          const t = TOOLS[k];
          const body = <><IconTile name={t.icon} tone={t.tone} size={40} /><span><b>{t.label}</b><small>{t.blurb}</small></span></>;
          return t.to
            ? <Link key={k} to={t.to} className="tk-pick">{body}</Link>
            : <button key={k} type="button" className={`tk-pick ${tool === k ? 'on' : ''}`} aria-pressed={tool === k} onClick={() => setTool(k)}>{body}</button>;
        })}
      </div>
      <section className="card tk-panel" aria-labelledby="tk-title">
        <h2 id="tk-title" className="title-with-icon"><IconTile name={T.icon} tone={T.tone} size={40} /> {T.label}</h2>
        {tool === 'wizard' && <Wizard exec={exec} />}
        {tool === 'templates' && <Templates />}
        {tool === 'traffic' && <Traffic />}
        {tool === 'budget' && <Budget />}
        {tool === 'roi' && <Roi />}
        {tool === 'funnel' && <Funnel />}
        {tool === 'cases' && <Cases />}
        {tool === 'speak' && <Speak exec={exec} />}
        {tool === 'online' && <Checklist id="online" exec={exec} />}
        {tool === 'offline' && <Checklist id="offline" exec={exec} />}
      </section>
      <SponsorSlot placement="toolkit" topic={TOOL_TOPICS[tool] ?? 'tools'} />
    </div>
  );
}

// ---- 1. DTC strategy wizard --------------------------------------------------------------------
const WIZ_CHANNELS = {
  local: [['Google Business Profile', 'Claim and complete it: hours, photos, description.', 'google-business-profile'], ['Markets & events', 'Book one local market; prepare signs, prices and a sign-up sheet.', 'markets-and-events'], ['Partner with a nearby business', 'Swap flyers or bundle with a shop that has your customers.', 'partner-up']],
  online: [['Search (SEO)', 'Fix page titles and descriptions with the words customers search.', 'seo-basics'], ['Email list', 'Add a permission-based sign-up and send one helpful email a week.', 'email-list-from-zero'], ['One social platform', 'Post 3 times a week: show, teach, tell, ask.', 'social-media-that-sells']],
  both: [['Word of mouth', 'Ask every happy customer for a referral with a simple card or link.', 'word-of-mouth'], ['Honest reviews', 'Make a one-tap review link and ask every customer.', 'honest-reviews']],
};
function Wizard({ exec }) {
  const [a, setA] = useState({ offer: '', price: 25, customer: '', where: 'both', goal: 40, budget: 50, hours: 3 });
  const set = (k) => (v) => setA({ ...a, [k]: v });
  const plan = useMemo(() => {
    const pool = [...(a.where !== 'online' ? WIZ_CHANNELS.local : []), ...(a.where !== 'local' ? WIZ_CHANNELS.online : []), ...WIZ_CHANNELS.both];
    const n = a.hours <= 2 ? 2 : a.hours <= 5 ? 3 : 4;
    const channels = pool.slice(0, n);
    const revenue = (Number(a.goal) || 0) * (Number(a.price) || 0);
    const weeks = [
      ['Week 1: Foundations', [`Write your one-line offer: "${a.offer || 'your product'} for ${a.customer || 'your customer'}".`, 'Fix your price using cost-plus and value checks.', ...channels.slice(0, 1).map((c) => c[1])]],
      ['Week 2: Get found', channels.slice(1).map((c) => c[1]).concat('Create tagged links (UTMs) for each channel so you know what works.')],
      ['Week 3: Convert', ['Make one clear call to action and check the page it points to on a phone.', 'Ask your first customers for honest reviews.', a.budget > 0 ? `Run a small test ad (max ${money(Math.min(a.budget, a.budget * 0.5))}) with one goal.` : 'Keep it free: double down on your best channel.']],
      ['Week 4: Measure & repeat', [`Compare results with your goal of ${a.goal} sales (${money(revenue)}).`, 'Keep the channel with the best results; drop the weakest.', 'Plan next month with the content calendar.']],
    ];
    return { channels, revenue, weeks, perWeek: Math.ceil((Number(a.goal) || 0) / 4) };
  }, [a]);
  const text = () => [
    `DTC 30-day plan: ${a.offer || 'My offer'}`,
    `Customer: ${a.customer || '-'} | Price: ${money(Number(a.price))} | Goal: ${a.goal} sales (${money(plan.revenue)}) | Budget: ${money(Number(a.budget))}/month | Time: ${a.hours} h/week`,
    '', 'Channels:', ...plan.channels.map((c) => `- ${c[0]}: ${c[1]}`), '',
    ...plan.weeks.flatMap(([w, tasks]) => [w, ...tasks.map((t) => `  [ ] ${t}`), '']),
    exec ? `KPIs: conversion rate, cost per acquisition (target < ${money((Number(a.price) || 0) * 0.3)}), repeat purchase rate.` : '',
  ].join('\n');
  return (
    <div className="tk-two">
      <div className="stack" style={{ '--gap': '10px' }}>
        <label className="field tk-field"><span>1. What do you sell?</span><input value={a.offer} maxLength={80} placeholder="e.g. Hand-poured soy candles" onChange={(e) => set('offer')(e.target.value)} /></label>
        <label className="field tk-field"><span>2. Who is your best customer?</span><input value={a.customer} maxLength={80} placeholder="e.g. Gift shoppers in our town" onChange={(e) => set('customer')(e.target.value)} /></label>
        <div className="field tk-field"><span>3. Where do you sell?</span>
          <div className="tabs">{[['local', 'In person'], ['online', 'Online'], ['both', 'Both']].map(([k, l]) => <button key={k} type="button" className="tab" aria-selected={a.where === k} onClick={() => set('where')(k)}>{l}</button>)}</div>
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="4. Price" value={a.price} onChange={set('price')} suffix="$" />
          <Field label="Sales goal / month" value={a.goal} onChange={set('goal')} />
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="5. Budget / month" value={a.budget} onChange={set('budget')} suffix="$" />
          <Field label="Hours / week" value={a.hours} onChange={set('hours')} />
        </div>
      </div>
      <div className="tk-result stack" style={{ '--gap': '10px' }}>
        <div className="tk-stats"><Stat label="Revenue goal" value={money(plan.revenue)} /><Stat label="Sales per week" value={num(plan.perWeek)} /><Stat label="Channels" value={plan.channels.length} /></div>
        {plan.weeks.map(([w, tasks]) => (
          <div key={w} className="tk-week"><b>{w}</b><ul>{tasks.map((t) => <li key={t}>{t}</li>)}</ul></div>
        ))}
        <p className="small muted" style={{ margin: 0 }}>Channels chosen for your time: {plan.channels.map((c, i) => <span key={c[0]}>{i ? ', ' : ''}<Link to="/app/learn">{c[0]}</Link></span>)}</p>
        <button type="button" className="btn btn-primary" onClick={() => downloadText(text(), `${safeName(a.offer || 'dtc')}-30-day-plan.txt`)}><Icon name="share" size={16} /> Download my plan</button>
      </div>
    </div>
  );
}

// ---- 2. ad templates ------------------------------------------------------------------------------
function Templates() {
  const [w, setW] = useState({ brand: '', headline: '', body: '', cta: '' });
  const [cat, setCat] = useState(TEMPLATE_CATEGORIES[0]);
  const list = useMemo(() => buildTemplates({ brand: w.brand || undefined, headline: w.headline || undefined, body: w.body || undefined, cta: w.cta || undefined }).filter((t) => t.category === cat), [w, cat]);
  async function download(t) {
    const canvas = await renderDoc(t.doc, 1);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    await downloadBlob(blob, `${safeName(t.name)}.png`);
  }
  return (
    <div className="stack" style={{ '--gap': '14px' }}>
      <div className="tk-fields4">
        {[['brand', 'Brand name'], ['headline', 'Headline'], ['body', 'Short message'], ['cta', 'Button text']].map(([k, l]) => (
          <label key={k} className="field tk-field"><span>{l}</span><input value={w[k]} maxLength={k === 'body' ? 160 : 70} onChange={(e) => setW({ ...w, [k]: e.target.value })} /></label>
        ))}
      </div>
      <div className="tabs">{TEMPLATE_CATEGORIES.map((c) => <button key={c} type="button" className="tab" aria-selected={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="tk-templates">
        {list.map((t) => (
          <div key={t.name} className="tk-template">
            <DocPreview doc={t.doc} width={200} />
            <b className="small">{t.name}</b>
            <button type="button" className="btn btn-sm" onClick={() => download(t)}><Icon name="share" size={14} /> PNG</button>
          </div>
        ))}
      </div>
      <p className="small muted" style={{ margin: 0 }}>Original Marketcraft designs, free to use. Want to edit every detail? Graduates can open them in the Marketing Lab's Design Studio.</p>
    </div>
  );
}

// ---- 3. website traffic planner ---------------------------------------------------------------------
const MIX = [['Organic social', 30], ['Search (SEO)', 25], ['Email list', 20], ['Referrals & partners', 15], ['Paid ads (test)', 10]];
function Traffic() {
  const [g, setG] = useState({ revenue: 3000, aov: 40, cr: 2, cpc: 0.8 });
  const [mix, setMix] = useState(MIX.map(([, v]) => v));
  const set = (k) => (v) => setG({ ...g, [k]: v });
  const orders = g.aov > 0 ? Math.ceil(g.revenue / g.aov) : 0;
  const visitors = g.cr > 0 ? Math.ceil(orders / (g.cr / 100)) : 0;
  const totalMix = mix.reduce((x, y) => x + y, 0) || 1;
  const rows = MIX.map(([name], i) => { const v = Math.round((visitors * mix[i]) / totalMix); return [name, v, Math.ceil(v / 4.33)]; });
  const adCost = rows[4][1] * g.cpc;
  const csv = () => ['Channel,Visitors per month,Visitors per week', ...rows.map((r) => r.join(',')), `Total,${visitors},${Math.ceil(visitors / 4.33)}`].join('\n');
  return (
    <div className="tk-two">
      <div className="stack" style={{ '--gap': '10px' }}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="Revenue goal / month" value={g.revenue} onChange={set('revenue')} suffix="$" />
          <Field label="Average order value" value={g.aov} onChange={set('aov')} suffix="$" />
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="Site conversion rate" value={g.cr} onChange={set('cr')} step={0.1} suffix="%" hint="Orders ÷ visits. Use your own analytics if you have them." />
          <Field label="Paid cost per click" value={g.cpc} onChange={set('cpc')} step={0.05} suffix="$" hint="Only for the paid test share." />
        </div>
        <b className="small">Channel mix</b>
        {MIX.map(([name], i) => (
          <label key={name} className="tool-slider"><span><b>{name}</b><output>{Math.round((mix[i] / totalMix) * 100)}%</output></span>
            <input type="range" min={0} max={60} value={mix[i]} onChange={(e) => setMix(mix.map((m, k) => (k === i ? Number(e.target.value) : m)))} /></label>
        ))}
      </div>
      <div className="tk-result stack" style={{ '--gap': '10px' }}>
        <div className="tk-stats"><Stat label="Orders needed" value={num(orders)} /><Stat label="Visitors needed" value={num(visitors)} /><Stat label="Per week" value={num(Math.ceil(visitors / 4.33))} /></div>
        <table className="table"><thead><tr><th>Channel</th><th>Visitors / mo</th><th>/ week</th></tr></thead>
          <tbody>{rows.map(([n, m, w]) => <tr key={n}><td>{n}</td><td>{num(m)}</td><td>{num(w)}</td></tr>)}</tbody></table>
        <p className="small" style={{ margin: 0 }}>Estimated paid test cost: <b>{money(adCost)}</b>/month. Lift conversion from {g.cr}% to {(g.cr * 1.25).toFixed(1)}% and you need {num(Math.ceil(orders / ((g.cr * 1.25) / 100)))} visitors instead.</p>
        <button type="button" className="btn btn-primary" onClick={() => downloadText(csv(), 'traffic-plan.csv')}><Icon name="share" size={16} /> Download CSV</button>
      </div>
    </div>
  );
}

// ---- 4. low-cost budget calculator -------------------------------------------------------------------
const SPLITS = [['Content (photos, video, design tools)', 35], ['Paid test ads', 30], ['Events & print (flyers, market fees)', 20], ['Tools (email, website)', 15]];
function Budget() {
  const [b, setB] = useState({ budget: 200, aov: 35, margin: 55, cr: 2.5 });
  const set = (k) => (v) => setB({ ...b, [k]: v });
  const profitPerOrder = b.aov * (b.margin / 100);
  const maxCpa = profitPerOrder; // break-even cost per acquisition on the first order
  const maxCpc = maxCpa * (b.cr / 100);
  const needed = maxCpa > 0 ? Math.ceil(b.budget / maxCpa) : Infinity;
  return (
    <div className="tk-two">
      <div className="stack" style={{ '--gap': '10px' }}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="Monthly marketing budget" value={b.budget} onChange={set('budget')} suffix="$" />
          <Field label="Average order value" value={b.aov} onChange={set('aov')} suffix="$" />
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="Gross margin" value={b.margin} onChange={set('margin')} suffix="%" hint="(price − cost) ÷ price" />
          <Field label="Conversion rate" value={b.cr} onChange={set('cr')} step={0.1} suffix="%" />
        </div>
      </div>
      <div className="tk-result stack" style={{ '--gap': '10px' }}>
        <div className="tk-stats">
          <Stat label="Break-even cost per customer" value={money(maxCpa, 2)} />
          <Stat label="Max cost per click" value={money(maxCpc, 2)} />
          <Stat label="Orders to cover budget" value={num(needed)} />
        </div>
        <b className="small">Suggested split for {money(b.budget)}</b>
        {SPLITS.map(([n, p]) => (
          <div key={n} className="ab-row" style={{ gridTemplateColumns: '1fr 110px 70px' }}><span className="small">{n}</span><div className="tool-bar"><span style={{ width: `${p * 2}%` }} /></div><b className="small">{money((b.budget * p) / 100)}</b></div>
        ))}
        <p className="small muted" style={{ margin: 0 }}>If a channel's cost per customer is above {money(maxCpa, 2)}, it loses money on the first order. Repeat customers can justify more; model that in the ROI tool.</p>
      </div>
    </div>
  );
}

// ---- 5. ROI & LTV model ----------------------------------------------------------------------------
function Roi() {
  const [m, setM] = useState({ spend: 1000, cpc: 0.9, cr: 2.2, aov: 48, margin: 60, repeat: 1.6 });
  const set = (k) => (v) => setM({ ...m, [k]: v });
  const calc = (f) => {
    const clicks = m.cpc > 0 ? m.spend / m.cpc : 0;
    const orders = clicks * ((m.cr * f) / 100);
    const revenue = orders * m.aov;
    const gross = revenue * (m.margin / 100);
    const cac = orders > 0 ? m.spend / orders : Infinity;
    const ltv = m.aov * (m.margin / 100) * m.repeat;
    return { clicks, orders, revenue, roas: revenue / m.spend, roi: (gross - m.spend) / m.spend, cac, ltv, ratio: ltv / cac };
  };
  const sc = [['Conservative', 0.7], ['Base', 1], ['Optimistic', 1.3]].map(([n, f]) => [n, calc(f)]);
  const csv = () => ['Scenario,Clicks,Orders,Revenue,ROAS,ROI,CAC,LTV,LTV:CAC', ...sc.map(([n, r]) => [n, Math.round(r.clicks), r.orders.toFixed(1), r.revenue.toFixed(2), r.roas.toFixed(2), r.roi.toFixed(3), r.cac.toFixed(2), r.ltv.toFixed(2), r.ratio.toFixed(2)].join(','))].join('\n');
  return (
    <div className="stack" style={{ '--gap': '14px' }}>
      <div className="tk-fields6">
        <Field label="Ad spend" value={m.spend} onChange={set('spend')} suffix="$" />
        <Field label="Cost per click" value={m.cpc} onChange={set('cpc')} step={0.05} suffix="$" />
        <Field label="Conversion rate" value={m.cr} onChange={set('cr')} step={0.1} suffix="%" />
        <Field label="Avg order value" value={m.aov} onChange={set('aov')} suffix="$" />
        <Field label="Gross margin" value={m.margin} onChange={set('margin')} suffix="%" />
        <Field label="Orders per customer (lifetime)" value={m.repeat} onChange={set('repeat')} step={0.1} />
      </div>
      <div className="tk-scenarios">
        {sc.map(([n, r]) => (
          <div key={n} className={`tk-scenario ${n === 'Base' ? 'base' : ''}`}>
            <b>{n}</b><span className="small muted">conversion × {n === 'Base' ? '1.0' : n === 'Conservative' ? '0.7' : '1.3'}</span>
            <div className="tk-stats">
              <Stat label="Orders" value={num(r.orders, 1)} /><Stat label="Revenue" value={money(r.revenue)} />
              <Stat label="ROAS" value={`${num(r.roas, 2)}×`} /><Stat label="ROI (gross profit)" value={pct(r.roi)} good={r.roi >= 0} />
              <Stat label="CAC" value={money(r.cac, 2)} /><Stat label="LTV : CAC" value={`${num(r.ratio, 2)} : 1`} good={r.ratio >= 1} />
            </div>
          </div>
        ))}
      </div>
      <p className="small muted" style={{ margin: 0 }}>ROI here = (revenue × gross margin − ad spend) ÷ ad spend, on first orders. LTV = order value × margin × lifetime orders. An LTV:CAC below 1 means each customer costs more than they return.</p>
      <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={() => downloadText(csv(), 'roi-scenarios.csv')}><Icon name="share" size={16} /> Download scenarios (CSV)</button>
    </div>
  );
}

// ---- 6. conversion planner ---------------------------------------------------------------------------
const STAGES = [['Visit → product view', 45], ['Product view → add to cart', 12], ['Add to cart → checkout', 55], ['Checkout → purchase', 70]];
function Funnel() {
  const [visits, setVisits] = useState(5000);
  const [aov, setAov] = useState(45);
  const [rates, setRates] = useState(STAGES.map(([, r]) => r));
  const [lift, setLift] = useState(10);
  const run = (rs) => rs.reduce((acc, r) => [...acc, acc[acc.length - 1] * (r / 100)], [visits]);
  const flow = run(rates);
  const orders = flow[flow.length - 1];
  const levers = STAGES.map(([n], i) => { const rs = rates.map((r, k) => (k === i ? Math.min(100, r * (1 + lift / 100)) : r)); const o = run(rs).at(-1); return [n, o - orders]; });
  const best = levers.reduce((a, b) => (b[1] > a[1] ? b : a), levers[0]);
  return (
    <div className="tk-two">
      <div className="stack" style={{ '--gap': '10px' }}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Field label="Monthly visits" value={visits} onChange={setVisits} />
          <Field label="Average order value" value={aov} onChange={setAov} suffix="$" />
        </div>
        {STAGES.map(([n], i) => (
          <label key={n} className="tool-slider"><span><b>{n}</b><output>{rates[i]}%</output></span>
            <input type="range" min={1} max={100} value={rates[i]} onChange={(e) => setRates(rates.map((r, k) => (k === i ? Number(e.target.value) : r)))} /></label>
        ))}
        <Field label="Test an improvement of" value={lift} onChange={setLift} suffix="%" />
      </div>
      <div className="tk-result stack" style={{ '--gap': '10px' }}>
        <div className="tk-funnel">
          {flow.map((v, i) => <div key={i} className="tk-fstage" style={{ width: `${Math.max(8, (v / visits) * 100)}%` }}><span>{i === 0 ? 'Visits' : STAGES[i - 1][0].split('→ ')[1]}</span><b>{num(v)}</b></div>)}
        </div>
        <div className="tk-stats"><Stat label="Orders" value={num(orders, 1)} /><Stat label="Overall conversion" value={pct(orders / visits, 2)} /><Stat label="Revenue" value={money(orders * aov)} /></div>
        <div className="practice-result good"><b>Biggest lever: {best[0]}</b><p>A {lift}% improvement there adds about {num(best[1], 1)} orders ({money(best[1] * aov)}) a month.</p></div>
        <ul className="tool-checks">{levers.map(([n, o]) => <li key={n} className="ok"><Icon name="chart" size={14} /> {n}: +{num(o, 1)} orders</li>)}</ul>
      </div>
    </div>
  );
}

// ---- 7. case studies -------------------------------------------------------------------------------
const CASES = [
  { title: 'The candle maker who raised her price', tag: 'Pricing', lesson: 'Pricing for Profit',
    situation: 'A small candle business sells at $9. Each candle costs $6 to make, and fixed costs are $200 a month.',
    moves: ['Recalculated every cost per candle, including time.', 'Repositioned as a gift-ready, hand-poured product.', 'Raised the price to $16 and added a 3-for-$42 bundle.'],
    numbers: () => { const be = (p, c, f) => Math.ceil(f / (p - c)); return [['Break-even at $9', `${be(9, 6, 200)} candles/month`], ['Break-even at $16', `${be(16, 6, 200)} candles/month`], ['Profit on 60 candles at $9', money(60 * 3 - 200)], ['Profit on 40 candles at $16', money(40 * 10 - 200)]]; },
    takeaway: 'Selling fewer candles at a confident price can earn far more than selling many at a low one.' },
  { title: 'The bakery that fixed its funnel before buying ads', tag: 'Conversion', lesson: 'Calls to Action & Pages That Convert',
    situation: 'A bakery gets 2,000 website visits a month but only 1% order. The owner wants to spend $300 on ads.',
    moves: ['Put the order button and prices on the first screen of the phone page.', 'Added photos and three real reviews.', 'Matched every ad\'s promise to its landing page.'],
    numbers: () => [['Orders at 1% conversion', '20 / month'], ['Orders at 2% conversion', '40 / month'], ['Extra visits needed to get +20 orders at 1%', '2,000'], ['Cost of 2,000 visits at $0.80/click', money(1600)]],
    takeaway: 'Doubling conversion delivered what would have cost about $1,600 in clicks. Fix the decision stage first.' },
  { title: 'The tutor who grew through referrals', tag: 'Word of mouth', lesson: 'Word of Mouth: Your Free Megaphone',
    situation: 'A tutor has 12 regular students, each worth about $480 a year, and wants 6 more.',
    moves: ['Asked happy parents for referrals right after good results.', 'Offered a clearly disclosed free session for both families.', 'Tracked which referral cards came back.'],
    numbers: () => [['Value of 6 new students / year', money(6 * 480)], ['Cost of 6 free sessions at $40', money(6 * 40)], ['Return on the referral offer', `${num((6 * 480 - 240) / 240, 1)}×`]],
    takeaway: 'Referrals cost little and bring customers who already trust you.' },
  { title: 'The online shop that tested before scaling', tag: 'Testing', lesson: 'Test, Learn, Improve',
    situation: 'A scarf shop tries two product photos. After 40 visitors each: A gets 2 sales, B gets 4.',
    moves: ['Held off on declaring a winner.', 'Ran the test until each photo had 500 visitors.', 'Changed only the photo between versions.'],
    numbers: () => [['Early result', 'A 5.0% vs B 10.0% (40 each)'], ['Final result', 'A 3.2% vs B 3.6% (500 each)'], ['Relative lift (final)', pct((3.6 - 3.2) / 3.2)]],
    takeaway: 'Small samples exaggerate differences. Decide with enough data, then roll out the winner.' },
];
function Cases() {
  const [open, setOpen] = useState(0);
  return (
    <div className="stack" style={{ '--gap': '10px' }}>
      <p className="small muted" style={{ margin: 0 }}>Illustrative cases (composites written for practice, not real companies). Every number is calculated from the stated assumptions.</p>
      {CASES.map((c, i) => (
        <article key={c.title} className={`tk-case ${open === i ? 'open' : ''}`}>
          <button type="button" className="tk-case-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="chip">{c.tag}</span><b>{c.title}</b><Icon name="down" size={18} />
          </button>
          {open === i && (
            <div className="tk-case-body">
              <p><b>Situation.</b> {c.situation}</p>
              <p><b>Moves.</b></p><ul>{c.moves.map((m) => <li key={m}>{m}</li>)}</ul>
              <div className="tk-stats">{c.numbers().map(([l, v]) => <Stat key={l} label={l} value={v} />)}</div>
              <p><b>Takeaway.</b> {c.takeaway} <span className="muted">Related lesson: {c.lesson}.</span></p>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

// ---- 8. speak like a marketer ------------------------------------------------------------------
function Speak({ exec }) {
  const [q, setQ] = useState('');
  const terms = [...GLOSSARY.growth, ...(exec ? GLOSSARY.executive : [])].filter((t) => !q || `${t.term} ${t.def}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack" style={{ '--gap': '16px' }}>
      <div className="tk-two">
        <div className="tk-result"><b>Do</b><ul className="tk-list">{SPEAK.do.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div className="tk-result"><b>Avoid</b><ul className="tk-list">{SPEAK.avoid.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <h3 style={{ margin: 0 }}>Copy frameworks</h3>
      <div className="tk-scenarios">
        {FRAMEWORKS.map((f) => (
          <div key={f.name} className="tk-scenario"><b>{f.name}</b><span className="small muted">{f.full} · for {f.use}</span><ul className="tk-list">{f.starters.map((x) => <li key={x}>{x}</li>)}</ul></div>
        ))}
      </div>
      <h3 style={{ margin: 0 }}>Sentence starters</h3>
      <div className="tk-scenarios">
        {Object.entries(SPEAK.starters).map(([k, list]) => <div key={k} className="tk-scenario"><b>{k}</b><ul className="tk-list">{list.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
      </div>
      <h3 style={{ margin: 0 }}>{exec ? 'Glossary: growth + executive terms' : 'Glossary'}</h3>
      <input type="text" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search glossary" />
      <dl className="glossary">{terms.map((t) => <div key={t.term}><dt>{t.term}</dt><dd>{t.def}</dd></div>)}</dl>
    </div>
  );
}

// ---- 9/10. checklists (progress saved to your account) -------------------------------------------
function Checklist({ id, exec }) {
  const { data, setData } = useApi('/play/checklists');
  const base = id === 'online' ? ONLINE_CHECKLIST : OFFLINE_CHECKLIST;
  const sections = exec ? [...base, EXEC_EXTRA[id]] : base;
  const done = new Set(data?.checklists?.[id] ?? []);
  const total = sections.reduce((a, s2) => a + s2.items.length, 0);
  async function toggle(itemId) {
    const next = new Set(done);
    next.has(itemId) ? next.delete(itemId) : next.add(itemId);
    setData({ checklists: { ...(data?.checklists ?? {}), [id]: [...next] } });
    try { await api.put(`/play/checklists/${id}`, { done: [...next] }); } catch { /* keep local state */ }
  }
  const text = () => sections.flatMap((s2) => [s2.section, ...s2.items.map((it) => `  [${done.has(it.id) ? 'x' : ' '}] ${it.text}`), '']).join('\n');
  return (
    <div className="stack" style={{ '--gap': '14px' }}>
      <div className="row spread"><b>{done.size} / {total} done</b><button type="button" className="btn btn-sm" onClick={() => downloadText(text(), `${id}-marketing-checklist.txt`)}><Icon name="share" size={14} /> Download</button></div>
      <div className="progress"><span style={{ width: `${Math.round((done.size / total) * 100)}%` }} /></div>
      {sections.map((s2) => (
        <div key={s2.section}>
          <h3 style={{ margin: '6px 0' }}>{s2.section}</h3>
          <ul className="check-list">
            {s2.items.map((it) => (
              <li key={it.id} className={done.has(it.id) ? 'done' : ''}>
                <label className="checkbox"><input type="checkbox" checked={done.has(it.id)} onChange={() => toggle(it.id)} /><span>{it.text}{it.tip && <small className="muted check-tip">{it.tip}</small>}</span></label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
