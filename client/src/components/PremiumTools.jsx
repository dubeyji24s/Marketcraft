// Premium tools (unlocked with 500 XP each) for marketing your own business.
import { Link } from 'react-router-dom';
import { Icon, IconTile } from './Icon.jsx';
import { downloadText, safeName } from '../lib/download.js';
import { SPEAK } from '../lib/proContent.js';

/** Small lock card shown where a premium tool would appear. */
export function PremiumLock({ name, blurb }) {
  return (
    <div className="card premium-lock">
      <IconTile name="lock" tone="amber" size={44} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>{name} <span className="chip">Premium · 500 XP</span></b>
        <p className="small muted" style={{ margin: '4px 0 0' }}>{blurb}</p>
      </div>
      <Link className="btn btn-sm btn-primary" to="/app/rewards">Unlock with XP</Link>
    </div>
  );
}

const fill = (t, b) => t.replace('[audience]', b.audience || 'your customers').replace('[category]', b.description?.split(/[.,]/)[0]?.toLowerCase() || 'choice').replace('[brand]', b.name);

export function brandKitText(b) {
  const lines = (s) => (s || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
  return [
    `# ${b.name} — Brand Kit`,
    b.tagline ? `> ${b.tagline}` : '',
    '',
    '## Who we are',
    b.description || '—',
    '',
    '## Who we serve',
    b.audience || '—',
    '',
    '## Positioning',
    `For ${b.audience || 'our customers'}, ${b.name} is ${b.description ? b.description.split('.')[0].toLowerCase() : 'the go-to choice'}${b.keyMessages ? `, because ${lines(b.keyMessages)[0].toLowerCase()}` : ''}.`,
    '',
    '## Products & prices',
    ...lines(b.products).map((x) => `- ${x}`),
    '',
    '## Voice',
    b.voice || 'Warm, clear and honest.',
    '',
    "## Do's",
    ...(lines(b.dos).length ? lines(b.dos).map((x) => `- ${x}`) : SPEAK.do.slice(0, 4).map((x) => `- ${x}`)),
    '',
    "## Don'ts",
    ...(lines(b.donts).length ? lines(b.donts).map((x) => `- ${x}`) : SPEAK.avoid.slice(0, 4).map((x) => `- ${x}`)),
    '',
    '## Key messages',
    ...lines(b.keyMessages).map((x) => `- ${x}`),
    '',
    '## Hashtags',
    b.hashtags || `#${b.name.replace(/[^a-z0-9]/gi, '')}`,
    '',
    '## Ready-to-use starters',
    ...Object.entries(SPEAK.starters).flatMap(([k, list]) => [`### ${k}`, ...list.map((x) => `- ${fill(x, b)}`), '']),
    '## Consistency checklist',
    '- Same name, logo and colours on every profile, sign and post',
    '- One message and one call to action per piece',
    '- Real photos and real reviews (with permission)',
    '',
    '_Made with Marketcraft_',
  ].join('\n');
}

export function BrandKit({ brand, unlocked }) {
  if (!unlocked) return <PremiumLock name="Brand Kit" blurb="Download a brand guide for your business: positioning, voice, do's and don'ts, hashtags and post starters." />;
  const ready = brand?.name && brand?.description;
  return (
    <div className="card premium-lock">
      <IconTile name="palette" tone="pink" size={44} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>Brand Kit <span className="chip chip-success">Unlocked</span></b>
        <p className="small muted" style={{ margin: '4px 0 0' }}>{ready ? 'A one-page brand guide built from your brand details. Share it with anyone who makes content for you.' : 'Save your brand name and description first.'}</p>
      </div>
      <button type="button" className="btn btn-sm btn-primary" disabled={!ready} onClick={() => downloadText(brandKitText(brand), `${safeName(brand.name)}-brand-kit.md`)}><Icon name="share" size={14} /> Download Brand Kit</button>
    </div>
  );
}

/** 7-day campaign built from a Connection Coach plan. */
export function campaignFromPlan(plan) {
  const c = (id) => plan.connections.find((x) => x.id === id) ?? plan.connections[0];
  const hooks = plan.adHooks ?? [];
  const days = [
    ['Story', `Tell why ${plan.name} exists in 3 sentences, with a real photo.`, c('story').try ?? 'Share your origin story.', 'Saves & shares'],
    ['Experience anchor', hooks[0] || `Introduce your free experience at ${plan.name}.`, c('anchor').try, 'Visits / sign-ups'],
    ['Proof', 'Share a real review or customer photo (with permission).', 'Ask 3 happy customers for a review.', 'New reviews'],
    ['Habit moment', `Announce your weekly moment: "${c('habit').title}".`, c('habit').try, 'Return visits'],
    ['Offer & reward', hooks[2] || 'Launch your loyalty reward.', c('reward').try, 'Second purchases'],
    ['Partner & community', `Team up: ${c('partner').try}`, c('community').try, 'New customers from partners'],
    ['Thank you + call to action', hooks[1] || `Thank everyone who visited ${plan.name} this week.`, c('followup').try, 'Click-throughs / bookings'],
  ];
  return days.map(([theme, post, action, goal], i) => ({ day: i + 1, theme, post, action, goal }));
}
export function campaignText(plan, days) {
  return [`# 7-day campaign: ${plan.name}`, '', ...days.flatMap((d) => [`## Day ${d.day}: ${d.theme}`, `- Post: ${d.post}`, `- Do: ${d.action}`, `- Measure: ${d.goal}`, '']), '_Made with Marketcraft_'].join('\n');
}
