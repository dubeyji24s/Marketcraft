// Connection Coach: turns "here's my business" into ideas that make customers come back,
// plus (for grown-up tracks) a structured pitch, online/offline moves and ad hooks.
// Rule-based and free (no AI key needed). Shared by the server and the browser preview.

export const BUSINESS_KINDS = {
  food: { label: 'Food & drink', noun: 'place', visit: 'visit' },
  products: { label: 'Products I make or sell', noun: 'shop', visit: 'shop' },
  service: { label: 'A service', noun: 'service', visit: 'book' },
  online: { label: 'Online shop or app', noun: 'site', visit: 'come back' },
  education: { label: 'Classes or tutoring', noun: 'class', visit: 'sign up' },
  events: { label: 'Events & experiences', noun: 'event', visit: 'come' },
  other: { label: 'Something else', noun: 'business', visit: 'come back' },
};

// Each connection type: why it works + a tailored "try this" per business kind.
const CONNECTIONS = [
  {
    id: 'anchor', title: 'Experience anchor', icon: 'sparkles',
    why: 'Give people a free, fun reason to come that isn\'t buying. Picture a mall that puts a free aquarium right beside its restaurant: families come to watch the fish, and the next time they want to eat out, they think of the place where the kids are happy. The free experience builds the memory; the paid offer is right there.',
    kid: 'Give people something fun and free next to what you sell, so they remember you.',
    try: {
      food: 'Add a free "taste of the day", a kids\' colouring corner or a window where people watch you bake.',
      products: 'Run a free mini-workshop or "make your own" table next to your products.',
      service: 'Offer a free 10-minute check-up or demo that shows your care before anyone pays.',
      online: 'Publish a free tool, quiz or guide your customers come back to use.',
      education: 'Host a free open lesson or challenge day that ends with a clear way to join.',
      events: 'Add a free photo spot or activity people want to share and repeat.',
      other: 'Create one free, memorable experience next to your paid offer.',
    },
  },
  {
    id: 'habit', title: 'Habit trigger', icon: 'calendar',
    why: 'Tie your business to a moment that already happens every week, so thinking of that moment means thinking of you.',
    kid: 'Link your business to something that happens every week, like Saturday mornings.',
    try: {
      food: 'Own a moment: "Fresh bread Fridays" or "after-school lemonade at 3:30".',
      products: 'Launch a small weekly drop or a "new this week" table on the same day.',
      service: 'Offer a recurring slot ("every Tuesday walk") with a simple subscription.',
      online: 'Send one useful message on the same day each week, at the time customers usually shop.',
      education: 'Keep a fixed weekly time so it becomes part of the family schedule.',
      events: 'Make it a series (first Saturday of the month) instead of a one-off.',
      other: 'Pick one weekly moment and be the obvious choice for it.',
    },
  },
  {
    id: 'community', title: 'Belonging & community', icon: 'users',
    why: 'People return to places where they feel they belong: a club, a group, a shared interest.',
    kid: 'Make a little club for your fans with a name and a fun badge.',
    try: {
      food: 'Start a regulars\' board with names, or a monthly "neighbours\' table".',
      products: 'Create a maker club or customer gallery where people share what they made or bought.',
      service: 'Create a members\' list with first access to the best time slots.',
      online: 'Build a small community space or customer showcase on your page.',
      education: 'Celebrate student wins publicly (with permission) and create a graduates\' group.',
      events: 'Give regulars a name and a perk; invite them to help shape the next event.',
      other: 'Name your community and give members a reason to show up together.',
    },
  },
  {
    id: 'reward', title: 'Reward loop', icon: 'gift',
    why: 'Small, honest rewards for coming back turn a single visit into a routine.',
    kid: 'Use a stamp card: after 5 visits, they get a small treat.',
    try: {
      food: 'A simple stamp card: the 8th coffee or pastry is on you.',
      products: 'A thank-you note and a small "next time" offer inside every order.',
      service: 'A loyalty pack (5 sessions for the price of 4) or priority booking for regulars.',
      online: 'A clear points or "welcome back" offer for second orders.',
      education: 'Badges and certificates for milestones, and a referral thank-you.',
      events: 'Early-bird access and a small perk for people who bring a friend.',
      other: 'Reward the second visit, not just the first.',
    },
  },
  {
    id: 'partner', title: 'Partner pairing', icon: 'ambassador',
    why: 'Pair with a nearby business that serves the same people with a different product, so each of you brings the other customers.',
    kid: 'Team up with a friend who sells something different to the same people.',
    try: {
      food: 'Pair with a bookshop, park event or gym for a "coffee + something" deal.',
      products: 'Bundle with a complementary maker (candles + soap, scarves + mugs).',
      service: 'Swap referrals with a business your clients already trust.',
      online: 'Cross-promote with a creator or shop that has the same audience.',
      education: 'Partner with a library, school club or shop for a joint workshop.',
      events: 'Invite local vendors who share your audience.',
      other: 'Find a "same customers, different product" partner.',
    },
  },
  {
    id: 'story', title: 'Faces & story', icon: 'pen',
    why: 'People connect with people. Showing who is behind the business and why you care builds trust that ads can\'t buy.',
    kid: 'Tell people why you started, and show your face (with a parent\'s OK).',
    try: {
      food: 'Show the dawn bake or the person behind the counter.',
      products: 'Share how one product is made, start to finish.',
      service: 'Introduce yourself and the promise you keep to every customer.',
      online: 'Use real photos of the team and real customers (with permission).',
      education: 'Share a student\'s before-and-after journey (with permission).',
      events: 'Show the planning behind the scenes and the people who make it happen.',
      other: 'Tell your origin story in three sentences everywhere.',
    },
  },
  {
    id: 'followup', title: 'Thoughtful follow-up', icon: 'mail',
    why: 'A short, personal check-in after a purchase shows you care and reminds people you exist.',
    kid: 'Say a big thank-you and ask how they liked it.',
    try: {
      food: 'Remember regulars\' names and orders; say "the usual?".',
      products: 'A thank-you message a week later with a care tip.',
      service: 'A quick "how did it go?" message and an easy way to rebook.',
      online: 'A helpful follow-up email (with permission), not just another sale.',
      education: 'Send a progress note to students or parents after each block.',
      events: 'Share photos afterwards and the date of the next one.',
      other: 'Follow up once, personally, after every first purchase.',
    },
  },
];

const clean = (s, n = 160) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// lower-case the first letter for use mid-sentence (keeps acronyms like "DIY" or "UK")
const mid = (s) => (/^[A-Z][A-Z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const STOP = new Set('the a an and or for of to in on with your our you we is are be at by from this that it as its it\'s my me i us more most best new all can will just get'.split(' '));

/** Pulls the most repeated meaningful words out of a website summary. */
export function siteKeywords(summary = {}) {
  const text = [summary.title, summary.description, ...(summary.headings ?? [])].join(' ').toLowerCase();
  const counts = {};
  for (const w of text.match(/[a-z][a-z'-]{2,}/g) ?? []) if (!STOP.has(w)) counts[w] = (counts[w] ?? 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w);
}

/**
 * @param input { name, what, kind, launched (bool), audience, where ('local'|'online'|'both'), benefit, site? }
 * @param track 'kid' | 'owner' | 'pro'
 */
export function connectionPlan(input, track = 'owner') {
  const name = clean(input.name, 80) || 'Your business';
  const what = mid(clean(input.what, 200).replace(/[.!]+$/, '')) || 'what you offer';
  const kind = BUSINESS_KINDS[input.kind] ? input.kind : 'other';
  const audience = mid(clean(input.audience, 120)) || 'your ideal customers';
  const benefit = clean(input.benefit, 160).replace(/[.!]+$/, '') || 'something that fits their day';
  const where = ['local', 'online', 'both'].includes(input.where) ? input.where : 'both';
  const kid = track === 'kid';

  // pick connection types that suit where they sell
  const order = where === 'online' ? ['anchor', 'habit', 'community', 'followup', 'reward', 'story', 'partner'] : ['anchor', 'habit', 'reward', 'partner', 'community', 'story', 'followup'];
  const connections = order.slice(0, kid ? 3 : 5).map((id) => {
    const c = CONNECTIONS.find((x) => x.id === id);
    return { id, title: c.title, icon: c.icon, why: kid ? c.kid : c.why, try: c.try[kind] };
  });

  const plan = { name, kind, track, connections, launched: Boolean(input.launched) };
  if (!input.launched) {
    plan.beforeLaunch = kid
      ? ['Ask 5 people what they\'d love about it.', 'Pick one fun free thing to offer on day one.', 'Tell friends the date you\'ll open.']
      : ['Interview 5–10 likely customers before launch; use their words in your pitch.', 'Build a waiting list so day one has customers.', 'Plan your first experience anchor and reward loop before opening.'];
  }
  if (input.site?.title || input.site?.description) {
    const kw = siteKeywords(input.site);
    const text = `${input.site.title} ${input.site.description} ${(input.site.headings ?? []).join(' ')}`.toLowerCase();
    plan.site = {
      title: clean(input.site.title, 120),
      description: clean(input.site.description, 240),
      keywords: kw,
      gaps: [
        !/\$|£|€|₹|price|from \d/.test(text) && 'Your site\'s main text doesn\'t mention prices. Showing a price or "from $…" reduces hesitation.',
        !/(book|order|buy|shop|call|visit|sign up|join|contact)/.test(text) && 'No clear call to action found in the headline area. Add one verb-led button near the top.',
        !(input.site.description) && 'No meta description found. Add a one-line summary so search results explain what you do.',
      ].filter(Boolean),
    };
  }
  if (kid) return plan;

  const verb = BUSINESS_KINDS[kind].visit;
  plan.pitch = {
    oneLiner: `For ${audience}, ${name} is the ${what}: ${benefit}.`,
    pas: [`Problem: ${audience} want ${benefit}, but the usual options fall short.`, `Agitate: every week without it costs them time, money or fun.`, `Solution: ${name}: ${what}. ${verb[0].toUpperCase()}${verb.slice(1)} today.`],
    bab: [`Before: ${audience} settle for less.`, `After: they get ${what}: ${benefit}.`, `Bridge: ${name} makes it simple to get there.`],
  };
  plan.online = [
    'Headline that states the benefit in under 8 words, then one supporting line and one button.',
    'Put real reviews (with permission) right next to the button.',
    `Post your experience anchor and habit moment every week on the platform ${audience} use most.`,
    'Capture emails with permission and send one genuinely useful message a week.',
  ];
  plan.offline = where === 'online'
    ? ['Join one local market or pop-up a quarter to meet customers face to face.', 'Partner with a physical shop that serves your audience for a display or event.']
    : ['Make the free experience visible from the street or entrance.', 'Use the same colours, sign and greeting everywhere so people recognise you.', 'Capture contacts in person (sign-up sheet or QR code) to follow up.', `Pair with a nearby partner for a joint offer that brings their customers to you.`];
  plan.adHooks = [
    `Come for the ${connections[0].title === 'Experience anchor' ? 'free experience' : 'welcome'}, stay for ${name.replace(/\.$/, '')}.`,
    `${audience[0].toUpperCase()}${audience.slice(1)}, meet ${name}: ${benefit}.`,
    `Your new ${connections[1]?.title === 'Habit trigger' ? 'weekly favourite' : 'favourite'}: ${name.replace(/\.$/, '')}.`,
  ];
  if (track === 'pro') {
    plan.kpis = ['Repeat visit / purchase rate within 60 days', 'Share of new customers from referrals and partners', 'Revenue per returning customer vs. new customer', 'Cost per acquisition by channel vs. first-order margin'];
    plan.speak = ['Lead with the customer\'s outcome, not your features.', 'Use concrete numbers and proof you can document.', 'One message, one audience, one call to action per piece.'];
  }
  return plan;
}
