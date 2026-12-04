// Executive analytical breakdowns: the standard metrics that matter for each lesson topic.
// Formulas are the conventional definitions used across marketing and finance.
import { TOPICS } from '@course';

export const KPIS = {
  money: [
    ['Gross margin %', '(price − unit cost) ÷ price', 'How much of each sale is left to cover fixed costs and profit.'],
    ['Break-even units', 'fixed costs ÷ (price − unit cost)', 'Sales needed each period before you make any profit.'],
    ['Return on ad spend (ROAS)', 'revenue from ads ÷ ad spend', 'Revenue generated per dollar of advertising.'],
  ],
  customers: [
    ['Repeat purchase rate', 'customers with 2+ orders ÷ all customers', 'A core signal of loyalty and product fit.'],
    ['Customer lifetime value (simple)', 'avg order value × orders per year × years retained × gross margin', 'Profit a typical customer brings over the relationship.'],
    ['Churn rate', 'customers lost in period ÷ customers at start of period', 'How fast you lose customers; lower is better.'],
  ],
  data: [
    ['Conversion rate', 'conversions ÷ visitors', 'Share of visitors who take the action you want.'],
    ['Cost per acquisition (CPA)', 'marketing spend ÷ new customers', 'What it costs to win one customer.'],
    ['Relative lift', '(variant rate − control rate) ÷ control rate', 'How much better (or worse) a test variant performed.'],
  ],
  social: [
    ['Engagement rate', 'engagements ÷ reach', 'How strongly people respond to what they see.'],
    ['Click-through rate (CTR)', 'clicks ÷ impressions', 'How well a post or ad earns the click.'],
    ['Social conversion rate', 'purchases from social ÷ clicks from social', 'Whether attention turns into sales.'],
  ],
  online: [
    ['Organic sessions', 'visits from unpaid search', 'Demand you capture without paying per click.'],
    ['Site conversion rate', 'orders ÷ sessions', 'How well your pages turn visits into orders.'],
    ['Email click rate', 'unique clicks ÷ emails delivered', 'Whether your list acts on your messages.'],
  ],
  local: [
    ['Visitor-to-sale rate', 'transactions ÷ people who stopped at your stall/shop', 'How well in-person interest converts.'],
    ['Average transaction value', 'revenue ÷ number of transactions', 'Bundles and upsells move this up.'],
    ['Referral rate', 'new customers from referrals ÷ all new customers', 'Strength of your word of mouth.'],
  ],
  video: [
    ['3-second hold rate', 'views past 3 seconds ÷ impressions', 'Whether your hook stops the scroll.'],
    ['Completion rate', 'views to the end ÷ total views', 'Whether the story keeps attention.'],
    ['Video CTR', 'clicks ÷ video views', 'Whether viewers take the next step.'],
  ],
  brand: [
    ['Direct & branded traffic share', '(direct + brand-name search visits) ÷ all visits', 'A practical proxy for brand awareness.'],
    ['Returning customer share', 'orders from returning customers ÷ all orders', 'Whether the brand earns repeat trust.'],
  ],
  rules: [
    ['Claim substantiation coverage', 'claims with documented proof ÷ all claims in use', 'Compliance readiness; aim for 100%.'],
    ['Complaint & refund rate', 'complaints (or refunds) ÷ orders', 'Early warning of over-promising.'],
  ],
};

export function kpisForLesson(slug) {
  const topics = Object.keys(TOPICS).filter((t) => TOPICS[t].slugs.includes(slug));
  const seen = new Set();
  return topics.flatMap((t) => KPIS[t] ?? []).filter(([name]) => (seen.has(name) ? false : seen.add(name))).slice(0, 4);
}
