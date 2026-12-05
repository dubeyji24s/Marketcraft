// Poster Detective (Junior track, open to everyone): "What do you look for when you buy something?"
// Look at real-looking posters for made-up brands, tap the parts that grab you, compare a strong and
// a weak poster, then make one like it in the Practice Lab.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PRACTICE_BRANDS } from '@practice';
import { DocPreview } from '../components/DesignEditor.jsx';
import { Icon, IconTile } from '../components/Icon.jsx';
import { api } from '../lib/api.js';
import { useUI } from '../store/ui.js';
import { announcePlay } from '../lib/play.js';

const LOOK_FOR = [
  ['picture', 'A picture of the thing', 'image'],
  ['price', 'The price or a deal', 'coins'],
  ['headline', 'Big, clear words', 'pen'],
  ['colour', 'Bright colours', 'palette'],
  ['proof', 'What other people say', 'star'],
  ['cta', 'Where & how to get it', 'megaphone'],
];
const TIPS = {
  picture: ['The picture', 'People decide in a blink. A big picture shows exactly what you get.'],
  headline: ['The headline', 'Big words you can read from far away tell people what it is.'],
  price: ['The price', 'Showing the price means people don\'t have to ask, so they decide faster.'],
  cta: ['What to do next', 'A clear "come here / do this" line turns interest into a visit.'],
  proof: ['What others say', 'A happy customer\'s words (real ones!) help people trust you.'],
  brand: ['The name', 'Your name, the same every time, helps people remember you.'],
};
const uid = (r, i) => `${r}-${i}`;
const T = (o) => ({ type: 'text', fontFamily: 'Fredoka', fontWeight: 700, color: '#ffffff', align: 'center', lineHeight: 1.1, opacity: 1, x: 60, w: 960, ...o });
const R = (o) => ({ type: 'rect', radius: 0, opacity: 1, ...o });

// A strong poster: every element is tagged with the role it plays
function goodPoster(b) {
  const els = [
    R({ id: 'bg1', x: 0, y: 0, w: 1080, h: 1350, fill: b.color, opacity: 0.25 }),
    T({ id: 'brand', role: 'brand', y: 70, h: 80, text: b.name.toUpperCase(), fontSize: 56, color: '#1b1640' }),
    T({ id: 'pic', role: 'picture', y: 200, h: 420, text: b.emoji, fontSize: 380, fontFamily: 'system-ui' }),
    T({ id: 'head', role: 'headline', y: 660, h: 200, text: b.tagline, fontSize: 84, color: '#1b1640' }),
    T({ id: 'quote', role: 'proof', y: 890, h: 80, text: '"Best part of my weekend!" — a happy customer', fontSize: 38, fontWeight: 500, color: '#3b2f60' }),
    R({ id: 'pricebg', x: 90, y: 1030, w: 380, h: 170, fill: '#1b1640', radius: 40 }),
    T({ id: 'price', role: 'price', x: 90, w: 380, y: 1060, h: 110, text: b.products.split('\n')[0].replace(/^.*?(\$[\d.]+).*$/, '$1'), fontSize: 96, color: '#ffd23f' }),
    R({ id: 'ctabg', x: 510, y: 1030, w: 480, h: 170, fill: '#ffffff', radius: 85 }),
    T({ id: 'cta', role: 'cta', x: 510, w: 480, y: 1068, h: 100, text: b.kind === 'online' ? 'Shop online →' : 'Visit us Saturday!', fontSize: 50, color: '#1b1640' }),
  ];
  return { width: 1080, height: 1350, background: { type: 'gradient', color: '#fff7e6', color2: b.color, angle: 160 }, elements: els.map((e, i) => ({ ...e, id: uid('g', i) })) };
}
// A weak poster: tiny words, no picture, no price, no next step
function weakPoster(b) {
  const els = [
    T({ y: 80, h: 80, text: `Welcome to ${b.name}`, fontSize: 40, color: '#666666', fontWeight: 400 }),
    T({ y: 300, h: 600, text: `${b.description} We have lots of things and we think you will like them a lot. Come and see us sometime maybe.`, fontSize: 34, color: '#777777', fontWeight: 400, align: 'left', lineHeight: 1.4 }),
    T({ y: 1150, h: 60, text: b.hashtags, fontSize: 30, color: '#999999', fontWeight: 400 }),
  ];
  return { width: 1080, height: 1350, background: { type: 'solid', color: '#e9e9ea' }, elements: els.map((e, i) => ({ ...e, id: uid('w', i) })) };
}

const ROUNDS = ['sunny-lemonade', 'crumb-bakery', 'paws-walk'].map((id) => PRACTICE_BRANDS.find((b) => b.id === id));
const PREVIEW_W = 300;

export default function Detective() {
  const navigate = useNavigate();
  const [step, setStep] = useState('ask'); // ask -> spot -> pick -> make
  const [wants, setWants] = useState([]);
  const [round, setRound] = useState(0);
  const [found, setFound] = useState([]);
  const [tip, setTip] = useState(null);
  const [choice, setChoice] = useState(null);
  const [swap] = useState(() => ROUNDS.map(() => Math.random() < 0.5));
  const b = ROUNDS[round];
  const good = useMemo(() => goodPoster(b), [b]);
  const weak = useMemo(() => weakPoster(b), [b]);
  const targets = good.elements.filter((e) => e.role && e.role !== 'brand');
  const scale = PREVIEW_W / good.width;

  function tap(el) {
    setTip(TIPS[el.role]);
    if (!found.includes(el.role)) setFound([...found, el.role]);
  }
  async function finishRound() {
    if (round + 1 < ROUNDS.length) { setRound(round + 1); setFound([]); setTip(null); setChoice(null); setStep('spot'); return; }
    setStep('make');
    try {
      const r = await api.post('/play/practice-done', { kind: 'detective' });
      if (r.xpEarned) useUI.getState().celebrate({ badges: r.newBadges ?? [], xp: r.xpEarned, title: r.newBadges?.length ? 'Poster Detective!' : undefined });
      announcePlay(r.play);
    } catch { /* ignore */ }
  }
  function makeOne(brand) {
    try { localStorage.setItem('mc-practice-handoff', JSON.stringify({ brandId: brand.id, template: 'Bold sale', headline: brand.tagline, cta: brand.kind === 'online' ? 'Shop now' : 'Visit Saturday' })); } catch { /* ignore */ }
    navigate('/app/lab');
  }

  return (
    <div className="stack detective" style={{ '--gap': '18px' }}>
      <header className="title-with-icon">
        <IconTile name="search" tone="orange" size={56} />
        <div>
          <h1 style={{ margin: 0 }}>Poster Detective</h1>
          <p className="muted" style={{ margin: 0 }}>Discover what makes people stop and buy, then make your own poster just like the pros.</p>
        </div>
      </header>

      {step === 'ask' && (
        <section className="card">
          <h2>When you buy something, what do you look for?</h2>
          <p className="muted">Tap everything that helps you decide. There are no wrong answers!</p>
          <div className="look-grid">
            {LOOK_FOR.map(([k, label, icon], i) => {
              const on = wants.includes(k);
              return (
                <button key={k} type="button" className={`look-card ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setWants(on ? wants.filter((x) => x !== k) : [...wants, k])}>
                  <IconTile name={icon} tone={['violet', 'amber', 'pink', 'teal', 'orange', 'green'][i]} size={46} />
                  <b>{label}</b>
                  {on && <span className="personalize-tick"><Icon name="check" size={14} /></span>}
                </button>
              );
            })}
          </div>
          <button type="button" className="btn btn-primary btn-lg" disabled={!wants.length} style={{ marginTop: 16 }} onClick={() => setStep('spot')}>Let's find them on a real poster →</button>
        </section>
      )}

      {step === 'spot' && (
        <section className="card detective-spot">
          <div>
            <span className="chip">Poster {round + 1} of {ROUNDS.length} · {b.name}</span>
            <h2 style={{ marginTop: 10 }}>Tap the parts that grab your attention</h2>
            <p className="muted">Find all {targets.length} clues: {found.length}/{targets.length}</p>
            <div className="clue-row">{targets.map((t) => <span key={t.id} className={`clue ${found.includes(t.role) ? 'on' : ''}`}>{found.includes(t.role) ? TIPS[t.role][0] : '?'}</span>)}</div>
            {tip && <div className="practice-result good" role="status"><b>{tip[0]}</b><p>{tip[1]}</p></div>}
            {found.length === targets.length && <button type="button" className="btn btn-primary" onClick={() => setStep('pick')}>Next: which poster wins? →</button>}
          </div>
          <div className="poster-wrap" style={{ width: PREVIEW_W }}>
            <DocPreview doc={good} width={PREVIEW_W} />
            {targets.map((e) => (
              <button key={e.id} type="button" className={`hotspot ${found.includes(e.role) ? 'found' : ''}`} aria-label={`Clue: ${e.role}`}
                style={{ left: e.x * scale, top: e.y * scale, width: e.w * scale, height: e.h * scale }} onClick={() => tap(e)} />
            ))}
          </div>
        </section>
      )}

      {step === 'pick' && (
        <section className="card">
          <h2>Which poster would make YOU stop and buy?</h2>
          <div className="pick-row">
            {(swap[round] ? [['weak', weak], ['good', good]] : [['good', good], ['weak', weak]]).map(([k, d]) => (
              <button key={k} type="button" className={`pick-card ${choice === k ? (k === 'good' ? 'right' : 'wrong') : ''}`} onClick={() => setChoice(k)} disabled={Boolean(choice)}>
                <DocPreview doc={d} width={220} />
              </button>
            ))}
          </div>
          {choice && (
            <div className={`practice-result ${choice === 'good' ? 'good' : 'bad'}`} role="status">
              <b>{choice === 'good' ? 'Great eye! That\'s the winner.' : 'Hmm, look again!'}</b>
              <p>The strong poster has a big picture, a short headline, a price, real proof and a clear "where to get it". The weak one has tiny grey words, no picture, no price and no next step.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={finishRound}>{round + 1 < ROUNDS.length ? 'Next poster →' : 'Finish →'}</button>
            </div>
          )}
        </section>
      )}

      {step === 'make' && (
        <section className="card" style={{ textAlign: 'center' }}>
          <IconTile name="trophy" tone="amber" size={80} style={{ margin: '0 auto 10px' }} />
          <h2>Case closed, detective!</h2>
          <p className="muted">You found what makes a poster work. Now make one like it for a practice brand in the Lab.</p>
          <div className="practice-brands" style={{ textAlign: 'left' }}>
            {PRACTICE_BRANDS.map((x) => (
              <button key={x.id} type="button" className="practice-brand" style={{ '--pb': x.color }} onClick={() => makeOne(x)}>
                <span className="practice-brand-emoji" aria-hidden>{x.emoji}</span><b>Make a poster for {x.name}</b><small>{x.tagline}</small>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
