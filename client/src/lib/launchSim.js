// Launch Simulator model: a simple, explainable simulation (not a forecast) that shows how
// price, channel choice, budget, time and "connection" ideas change a launch.

export const CHANNELS = {
  // perDollar: people reached per dollar; conv: share of reached people who buy (at a fair price)
  flyers: { label: 'Posters & flyers', kind: 'paid', icon: 'image', perDollar: 4, conv: 0.03, fit: { food: 1.2, service: 1.1, products: 0.9, online: 0.4 } },
  stall: { label: 'Market stall / pop-up', kind: 'paid', icon: 'tent', perDollar: 6, conv: 0.12, fit: { food: 1.4, products: 1.3, service: 0.7, online: 0.35 } },
  partner: { label: 'Partner with a shop', kind: 'paid', icon: 'ambassador', perDollar: 5, conv: 0.06, fit: { food: 1.0, products: 1.1, service: 1.3, online: 0.8 } },
  ads: { label: 'Small online ads', kind: 'paid', icon: 'target', perDollar: 3, conv: 0.03, fit: { food: 0.7, products: 1.1, service: 1.0, online: 1.4 } },
  social: { label: 'Social posts', kind: 'time', icon: 'phone', perHour: 30, conv: 0.04, fit: { food: 1.0, products: 1.1, service: 0.9, online: 1.3 } },
  video: { label: 'Short videos', kind: 'time', icon: 'studio', perHour: 34, conv: 0.04, fit: { food: 1.1, products: 1.2, service: 0.9, online: 1.3 } },
  email: { label: 'Email & word of mouth', kind: 'time', icon: 'mail', perHour: 25, conv: 0.08, fit: { food: 1.0, products: 1.0, service: 1.2, online: 1.1 } },
};
export const BOOSTS = {
  loyalty: { label: 'Loyalty card', cost: 0.1, note: 'Costs a little per sale; more people come back.', repeat: 0.18 },
  anchor: { label: 'Free experience (sample, demo, fun corner)', cost: 0.06, note: 'A free reason to visit: more people stop by and remember you.', reach: 0.15, repeat: 0.1 },
  followup: { label: 'Thank-you follow-up', cost: 0, note: 'Takes a little time; brings people back.', repeat: 0.08, hours: 1 },
};
export const TRACK_SETUP = {
  kid: { budget: 40, hours: 4 },
  owner: { budget: 300, hours: 8 },
  pro: { budget: 2000, hours: 12 },
};
const kindOf = (b) => (b.kind === 'online' ? 'online' : b.kind === 'service' ? 'service' : b.kind === 'food' ? 'food' : 'products');

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
}

/** How customers see the price compared with a fair price. */
export function priceFeel(price, fair) {
  const r = price / fair;
  if (r < 0.7) return ['A real bargain (but are you making money?)', 1.35];
  if (r <= 1.05) return ['A fair price', 1 + (1 - Math.min(1, r)) * 0.6];
  if (r <= 1.4) return ['A bit pricey: needs a great reason', Math.max(0.35, 1 - (r - 1) * 1.4)];
  return ['Too expensive for most people', Math.max(0.08, 1 - (r - 1) * 1.6)];
}

/**
 * @param plan { brand, price, spend: {channel: $}, hours: {channel: h}, boosts: [] }
 * @returns weekly results, totals and insights
 */
export function simulate(plan, track = 'owner') {
  const b = plan.brand;
  const kind = kindOf(b);
  const scale = track === 'pro' ? 1.5 : track === 'kid' ? 0.5 : 1; // established businesses have bigger audiences
  const [feel, priceFactor] = priceFeel(plan.price, b.price);
  const boosts = plan.boosts ?? [];
  const reachBoost = 1 + boosts.reduce((a, k) => a + (BOOSTS[k].reach ?? 0), 0);
  // weekly chance a past customer buys again: food is bought often, services regularly, durable goods rarely
  const repeatScale = { food: 1, service: 0.8, products: 0.4, online: 0.2 }[kind];
  const repeatRate = Math.min(0.4, (0.08 + boosts.reduce((a, k) => a + (BOOSTS[k].repeat ?? 0), 0)) * repeatScale);
  const unitCost = b.cost + plan.price * boosts.reduce((a, k) => a + BOOSTS[k].cost, 0);
  const rand = rng(Math.round(plan.price * 100) + Object.values(plan.spend).reduce((a, x) => a + x, 0) * 7 + Object.values(plan.hours).reduce((a, x) => a + x, 0) * 13 + boosts.length * 101);
  const weeks = [];
  const byChannel = Object.fromEntries(Object.keys(CHANNELS).map((k) => [k, 0]));
  let pool = 0; // everyone who has bought so far
  for (let w = 1; w <= 4; w++) {
    let fresh = 0;
    const perChannel = {};
    for (const [k, c] of Object.entries(CHANNELS)) {
      const money = (plan.spend[k] ?? 0) / 4;
      const time = plan.hours[k] ?? 0;
      let reach = c.kind === 'paid' ? c.fit[kind] * c.perDollar * money ** 0.85 : c.fit[kind] * c.perHour * time ** 0.8 * scale;
      if (k === 'email' && time > 0) reach += pool * 0.4; // word of mouth grows with your customers
      if (k === 'social' || k === 'video') reach *= 0.7 + w * 0.15; // audiences build over time
      reach *= reachBoost;
      const buyers = Math.round(reach * c.conv * priceFactor * (0.85 + rand() * 0.3));
      perChannel[k] = buyers;
      byChannel[k] += buyers;
      fresh += buyers;
    }
    const back = Math.round(pool * repeatRate);
    const customers = fresh + back;
    weeks.push({ week: w, fresh, back, customers, revenue: customers * plan.price, perChannel });
    pool += fresh;
  }
  const totalCustomers = pool;
  const units = weeks.reduce((a, x) => a + x.customers, 0);
  const revenue = units * plan.price;
  const spend = Object.values(plan.spend).reduce((a, x) => a + x, 0);
  const costs = units * unitCost + spend;
  const profit = revenue - costs;
  const newCustomers = totalCustomers;
  const best = Object.entries(byChannel).filter(([k]) => (plan.spend[k] ?? 0) > 0 || (plan.hours[k] ?? 0) > 0).sort((a, b2) => b2[1] - a[1])[0];
  const insights = [];
  if (best && best[1] > 0) insights.push(`${CHANNELS[best[0]].label} brought the most customers (${best[1]}).`);
  insights.push(`Customers felt your price was: ${feel.toLowerCase()}.`);
  if (units === 0) insights.push('Nobody bought. Check your price and pick channels that reach your customers.');
  if (plan.price <= b.cost) insights.push('Your price is below what each one costs you, so every sale loses money.');
  if (!boosts.length) insights.push('No connection boosts: most customers came once. Try a loyalty card or a free experience to bring them back.');
  else insights.push(`Connection boosts brought back ${weeks.reduce((a, x) => a + x.back, 0)} returning customers.`);
  const weak = Object.entries(byChannel).filter(([k]) => (plan.spend[k] ?? 0) >= 10 && byChannel[k] < 3);
  for (const [k] of weak.slice(0, 1)) insights.push(`${CHANNELS[k].label} didn't suit a ${b.kind === 'online' ? 'online shop' : `${b.kind} business`}. Move that money somewhere else.`);
  const stars = Math.max(1, Math.min(5, (profit > 0 ? 2 : 0) + (newCustomers >= 20 * scale ? 1 : 0) + (boosts.length ? 1 : 0) + (profit > spend * 0.5 ? 1 : 0)));
  return {
    weeks, units, revenue, spend, costs, profit, newCustomers, byChannel, insights, stars, feel,
    cac: newCustomers ? spend / newCustomers : Infinity,
    roas: spend ? revenue / spend : Infinity,
    margin: revenue ? profit / revenue : 0,
  };
}
