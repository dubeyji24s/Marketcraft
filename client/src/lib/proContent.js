// Deeper professional content for the Growth Accelerator and Executive Pro tracks:
// how to speak when marketing, a glossary, and online / offline (connection) checklists.

export const FRAMEWORKS = [
  { name: 'AIDA', full: 'Attention → Interest → Desire → Action', use: 'Ads, landing pages, sales emails', starters: ['Stop scrolling if you… (Attention)', 'Here\'s why that matters: … (Interest)', 'Imagine … (Desire)', 'Get yours today at … (Action)'] },
  { name: 'PAS', full: 'Problem → Agitate → Solve', use: 'Short ads and video hooks', starters: ['Tired of …?', 'Every week it costs you …', 'That\'s why we made …'] },
  { name: 'BAB', full: 'Before → After → Bridge', use: 'Stories, case studies, testimonials', starters: ['Before: …', 'After: …', 'Here\'s how we get you there: …'] },
  { name: 'FAB', full: 'Feature → Advantage → Benefit', use: 'Product pages and sales conversations', starters: ['It has … (feature)', 'which means … (advantage)', 'so you … (benefit)'] },
  { name: '4 U\'s', full: 'Useful · Urgent (only if real) · Unique · Ultra-specific', use: 'Headlines and subject lines', starters: ['How to … in … minutes', 'The only … that …', '… for … (specific audience)'] },
];

export const SPEAK = {
  do: ['Lead with the customer\'s outcome, then the feature that delivers it.', 'Use concrete, provable specifics ("ready in 30 minutes", "2-year warranty").', 'One audience, one message, one call to action per piece.', 'Use the words customers use (from reviews and interviews).', 'Be confident, warm and plain: short sentences, active voice.', 'Earn trust with proof near the ask: reviews, guarantees, numbers you can document.'],
  avoid: ['Hype and superlatives you can\'t prove ("best ever", "#1").', 'Jargon your customer wouldn\'t say.', 'Fake urgency or scarcity.', 'Talking about yourself before the customer\'s problem.', 'Walls of text: break it into headings and bullets.'],
  starters: {
    Headlines: ['Get [result] without [pain]', '[Number] ways to [goal] this [season]', 'The [category] made for [audience]', 'Finally, [benefit] that [proof]'],
    Captions: ['Here\'s what happened when…', 'Quick tip for [audience]: …', 'Behind the scenes: how we…', 'You asked, we made it: …'],
    'Calls to action': ['Book your free [trial / tasting] →', 'Get yours before [real date]', 'See how it works →', 'Reply "YES" and we\'ll…'],
    'Sales conversations': ['What made you look for this today?', 'What would make this a great choice for you?', 'Here\'s what most customers notice first…', 'Would it help if I…?'],
  },
};

const T = (term, def) => ({ term, def });
export const GLOSSARY = {
  growth: [
    T('Direct-to-consumer (DTC)', 'Selling straight to customers through your own channels instead of through stores or marketplaces.'),
    T('Target audience', 'The specific group most likely to buy, described by who they are and what they need.'),
    T('Value proposition', 'The clear reason a customer should choose you: the benefit, for whom, and why it\'s credible.'),
    T('USP', 'Unique selling proposition: what you offer that competitors don\'t.'),
    T('Call to action (CTA)', 'The one next step you ask people to take.'),
    T('Funnel', 'The stages from first awareness to purchase and loyalty.'),
    T('Conversion rate', 'Share of people who take the action you want.'),
    T('CTR', 'Click-through rate: clicks ÷ impressions.'),
    T('Organic vs paid', 'Organic reach is unpaid (search, posts, word of mouth); paid reach is bought (ads).'),
    T('Social proof', 'Evidence others trust you: reviews, testimonials, user photos (with permission).'),
    T('Lead magnet', 'A free, useful resource offered in exchange for permission to contact someone.'),
    T('Retention', 'Keeping customers buying over time.'),
    T('UGC', 'User-generated content: photos, videos or reviews made by customers.'),
    T('Landing page', 'A page built for one offer and one action, where people arrive from an ad or link.'),
    T('UTM', 'Tags added to a link so analytics shows which campaign brought the visit.'),
  ],
  executive: [
    T('CAC', 'Customer acquisition cost: marketing spend ÷ new customers.'),
    T('LTV / CLV', 'Lifetime value: margin a customer generates over the relationship.'),
    T('LTV:CAC', 'Ratio of lifetime value to acquisition cost; a key health check of unit economics.'),
    T('Contribution margin', 'Revenue minus variable costs (including marketing) for a product, channel or customer.'),
    T('ROAS vs ROI', 'ROAS = revenue ÷ ad spend; ROI also accounts for costs (profit ÷ investment).'),
    T('MER', 'Marketing efficiency ratio: total revenue ÷ total marketing spend, across all channels.'),
    T('Payback period', 'How long until a customer\'s margin repays what it cost to acquire them.'),
    T('Cohort analysis', 'Tracking groups of customers who started in the same period to see retention and value over time.'),
    T('Attribution', 'How credit for a conversion is assigned across touchpoints (first-touch, last-touch, multi-touch).'),
    T('Incrementality', 'The sales that happened because of marketing, beyond what would have happened anyway.'),
    T('Price elasticity', 'How much demand changes when price changes.'),
    T('Share of voice', 'Your share of the total advertising or conversation in your category.'),
    T('Brand equity', 'The extra value customers place on your brand beyond the product itself.'),
    T('Positioning', 'The distinct place your brand holds in customers\' minds relative to alternatives.'),
    T('Go-to-market (GTM)', 'The plan for launching: audience, positioning, channels, pricing and sales motion.'),
    T('Ideal customer profile (ICP)', 'The account or customer type that gets the most value and is most valuable to you.'),
    T('Experience anchor', 'A free or memorable experience placed next to a paid offer, so the memory brings customers back.'),
  ],
};

const C = (id, text, tip) => ({ id, text, tip });
export const ONLINE_CHECKLIST = [
  { section: 'Foundation', items: [C('o1', 'One-sentence value proposition: for [audience], [brand] is the [category] that [benefit].'), C('o2', 'A complete Google Business Profile or shop profile (hours, photos, description).'), C('o3', 'Consistent name, logo and colours on every profile.')] },
  { section: 'Page alignment (best layout to attract customers)', items: [C('o4', 'Headline states the benefit in under 8 words, top-left where eyes land first.', 'People scan in an F-shape: put the most important words first.'), C('o5', 'One supporting line, then one primary button, all visible without scrolling on a phone.'), C('o6', 'Real product photo beside the headline (hero shot).'), C('o7', 'Social proof (reviews, numbers you can document) right next to the button.'), C('o8', 'Price or "from $…" visible to reduce hesitation.'), C('o9', 'Page loads fast on mobile data.')] },
  { section: 'Content & messaging', items: [C('o10', '3–4 content pillars (teach, show, prove, sell) on a weekly calendar.'), C('o11', 'Every post has one clear call to action.'), C('o12', 'Captions start with a hook from the sentence starters.'), C('o13', 'Disclose any paid or gifted endorsements clearly.')] },
  { section: 'Capture & measure', items: [C('o14', 'Permission-based email sign-up with a useful lead magnet.'), C('o15', 'Tagged links (UTMs) on every campaign.'), C('o16', 'Weekly check of conversion rate and cost per customer by channel.')] },
];
export const OFFLINE_CHECKLIST = [
  { section: 'Make a connection, not just a sale', items: [C('f1', 'Create an experience anchor: a free, memorable reason to visit placed next to your paid offer.', 'Example: a mall that puts a free aquarium beside its restaurant. Families come to watch the fish, and next time they want to eat out, they think of the place where the kids were happy.'), C('f2', 'Own a weekly moment (a habit trigger) like "fresh bread Fridays".'), C('f3', 'A loyalty loop that rewards the second visit, not just the first.'), C('f4', 'Learn and use regulars\' names; follow up after first purchases.')] },
  { section: 'In person', items: [C('f5', 'Big readable sign with your name and what you sell; prices visible.'), C('f6', 'Products at different heights and a sample or demo to touch.'), C('f7', 'Capture contacts (sign-up sheet or QR code) with permission.'), C('f8', 'Same colours, greeting and promise everywhere, so people recognise you.')] },
  { section: 'Community & partnerships', items: [C('f9', 'One complementary partner with the same customers (bundle or referral swap).'), C('f10', 'A local event, class or club at least once a quarter.'), C('f11', 'Ask happy customers for referrals at the happiest moment.')] },
];
export const EXEC_EXTRA = {
  online: { section: 'Executive layer', items: [C('ox1', 'LTV:CAC and payback period reviewed monthly by channel.'), C('ox2', 'A test roadmap with hypotheses, sample sizes and decision rules.'), C('ox3', 'Attribution approach agreed (and its limits understood) before scaling spend.')] },
  offline: { section: 'Executive layer', items: [C('fx1', 'Map the full customer experience and design one memorable "peak" moment.'), C('fx2', 'Measure repeat-visit rate and referral share for every connection initiative.'), C('fx3', 'Partnerships have written roles, tracking and a review date.')] },
};
