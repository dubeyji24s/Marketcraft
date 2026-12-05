// Interactive questions that aren't maths drills:
// - Juniors: "Sort it" games (tap each card into the right bin) for every topic.
// - Growth & Executive: professional launch questions with an expert explanation.
import { TOPICS } from '@course';

export const KID_SORTS = {
  money: { prompt: 'Smart money move or money trap?', bins: ['Smart move', 'Money trap'], items: [['Counting what each thing costs you to make', 0], ['Selling for less than it costs you', 1], ['Showing the price on your sign', 0], ['Spending all your money on one giant poster', 1], ['A "buy 2, get a sticker" deal', 0], ['Changing the price every hour', 1]] },
  customers: { prompt: 'Does this help you know your customers?', bins: ['Helps', 'Doesn\'t help'], items: [['Asking 5 people what they like', 0], ['Guessing without asking anyone', 1], ['Watching who stops at your stand', 0], ['Making it for "everyone in the world"', 1], ['Saying thank you and asking for ideas', 0], ['Ignoring what people tell you', 1]] },
  brand: { prompt: 'Great for your brand or confusing?', bins: ['Great for my brand', 'Confusing'], items: [['Using the same colours every time', 0], ['A new name every week', 1], ['A simple logo people can draw', 0], ['Ten different fonts on one poster', 1], ['A fun, friendly way of talking', 0], ['A logo too tiny to see', 1]] },
  video: { prompt: 'Would this make a great video ad?', bins: ['Great idea', 'Needs work'], items: [['Showing the product in the first 3 seconds', 0], ['A long, slow intro with no product', 1], ['Big captions people can read with sound off', 0], ['Filming in a dark room', 1], ['Ending with where to get it', 0], ['Forgetting to say your name', 1]] },
  social: { prompt: 'Good post or not so good?', bins: ['Good post', 'Not so good'], items: [['A photo of your product being used', 0], ['Posting your home address', 1], ['A fun tip or how-to', 0], ['Only ever saying "BUY NOW!!!"', 1], ['Replying kindly to comments', 0], ['Posting without asking a parent', 1]] },
  local: { prompt: 'Will this bring people to your stand?', bins: ['Brings people', 'Keeps them away'], items: [['A big, bright sign with your name', 0], ['Hiding your prices', 1], ['A free taste or sample', 0], ['Sitting behind the table looking at your phone', 1], ['Teaming up with a friend\'s stand', 0], ['A messy, crowded table', 1]] },
  online: { prompt: 'Does this help people buy online?', bins: ['Helps', 'Gets in the way'], items: [['A clear "Buy" button', 0], ['Making people search for the price', 1], ['Real photos of the product', 0], ['A page that takes ages to load', 1], ['Saying when it will arrive', 0], ['Tiny, hard-to-read words', 1]] },
  rules: { prompt: 'Honest or not okay?', bins: ['Honest', 'Not okay'], items: [['Saying "a friend gave me this for free"', 0], ['Writing fake 5-star reviews', 1], ['Only saying things you can prove', 0], ['Saying "the best in the whole world!"', 1], ['Asking before using someone\'s photo', 0], ['Pretending a toy does magic', 1]] },
  data: { prompt: 'Good way to learn what works?', bins: ['Good test', 'Not a fair test'], items: [['Trying two signs on two Saturdays', 0], ['Changing everything at once', 1], ['Counting how many people stopped', 0], ['Deciding after only 2 people', 1], ['Writing down what you tried', 0], ['Forgetting what you changed', 1]] },
};

const Q = (q, options, best, why) => ({ q, options, best, why });
export const PRO_QUESTIONS = {
  money: [
    Q('You\'re launching a premium product into a market where competitors discount heavily. What\'s the strongest positioning move?', ['Match their discounts to win share', 'Anchor on differentiated value and justify the premium with proof', 'Price below cost to buy customers, then raise prices'], 1, 'Competing on discounts erodes margin and trains customers to wait. Premium positioning works when the value is specific and evidenced (quality, service, guarantees).'),
    Q('A channel shows a cost per acquisition above your first-order margin. When can it still be worth keeping?', ['Never: kill it immediately', 'When repeat purchases give a lifetime value comfortably above CAC', 'When it gets the most likes'], 1, 'Unit economics are judged on LTV:CAC, not first-order margin alone, provided retention data supports the LTV assumption.'),
  ],
  customers: [
    Q('Your retention is weak but acquisition is strong. What should the next quarter prioritise?', ['Double acquisition spend', 'Fix onboarding and the post-purchase experience to lift repeat rate', 'Rebrand the company'], 1, 'Pouring customers into a leaky bucket raises CAC efficiency problems. Improving the first-90-day experience compounds every acquisition dollar.'),
    Q('Which research approach gives the most reliable insight for a new segment?', ['Asking friends if they like the idea', 'Problem interviews with 8–12 target customers about past behaviour', 'A logo poll on social media'], 1, 'Asking about real past behaviour (what they did, paid, struggled with) beats hypothetical opinions from non-customers.'),
  ],
  brand: [
    Q('A strong positioning statement should primarily...', ['List every feature', 'Name the target customer, the category, the key benefit and a reason to believe', 'Use as many superlatives as possible'], 1, 'Positioning is a choice: for whom, what frame of reference, what benefit and why it\'s credible.'),
    Q('Your brand voice is inconsistent across channels. The best fix is...', ['Let each channel owner improvise', 'A short voice guide with "we say / we don\'t say" examples, applied in reviews', 'Use only images'], 1, 'Consistency comes from shared, concrete guidelines and examples, not abstract adjectives.'),
  ],
  video: [
    Q('Your video ads have high impressions but a low 3-second hold rate. What do you change first?', ['The end card', 'The opening: show the product or tension within the first seconds', 'The background music volume'], 1, 'Hold rate measures the hook. Fix the first frames before optimising later parts of the video.'),
    Q('What makes branding in short video effective without hurting attention?', ['A 5-second logo intro', 'Early, natural brand presence (product in use, spoken name) rather than a slate', 'No branding at all'], 1, 'Brand cues woven into the story aid recall without the drop-off a static intro causes.'),
  ],
  social: [
    Q('Organic reach is flat. Which content strategy is most likely to grow qualified audience?', ['Post more promotions', 'Consistent pillars that teach, show and prove, with clear calls to action', 'Buy followers'], 1, 'Value-led pillars earn engagement from the right people; bought followers are against platform rules and distort data.'),
    Q('How should you measure a social campaign meant to drive sales?', ['Likes and follower count', 'Tagged-link conversions and revenue per channel', 'Number of posts published'], 1, 'Vanity metrics don\'t prove commercial impact. Track conversions via tagged links (UTMs) or codes.'),
  ],
  local: [
    Q('A café wants repeat visits from families. Which tactic builds the strongest connection?', ['A bigger sign', 'An experience anchor (e.g. a free kids\' corner) beside the paid offer, plus a loyalty loop', 'A one-day 50% discount'], 1, 'A free, memorable experience creates a reason to return; the loyalty loop turns that into habit. One-off discounts rarely build habits.'),
    Q('What makes a local partnership most likely to work?', ['Any business that will say yes', 'Shared target customers, complementary products, clear roles and tracking', 'A partner selling the same product'], 1, 'Complementary partners with the same audience create mutual value; tracking shows whether it\'s worth continuing.'),
  ],
  online: [
    Q('Your landing page converts poorly on mobile. Highest-leverage fix?', ['Add more paragraphs', 'Above-the-fold value proposition, one primary CTA and social proof near it, fast load', 'Add a pop-up on entry'], 1, 'Clear hierarchy, one action and proof where the decision happens reduce friction most on mobile.'),
    Q('Which email practice best protects deliverability and trust?', ['Buying a list', 'Permission-based opt-in, clear unsubscribe and relevant, segmented sends', 'Sending daily to everyone'], 1, 'Consent and relevance keep engagement high and complaints low, which mailbox providers reward.'),
  ],
  rules: [
    Q('An influencer received free product. What disclosure approach is acceptable?', ['A hashtag buried at the end', 'A clear disclosure where viewers will see and hear it, in each post', 'Disclosure only in the bio'], 1, 'Disclosures must be clear and conspicuous in each endorsement, not hidden in hashtags or bios.'),
    Q('Before claiming "eco-friendly", you should...', ['Use the phrase and see if anyone complains', 'Replace it with specific, substantiated claims (e.g. % recycled content)', 'Add a green leaf icon instead'], 1, 'Broad environmental claims are hard to substantiate; specific, documented claims are both safer and more persuasive.'),
  ],
  data: [
    Q('An A/B test shows a 30% lift after 40 visitors per variant. What\'s the right call?', ['Ship the winner now', 'Keep running until you reach your planned sample size and decision rule', 'Abandon testing'], 1, 'Small samples produce noisy, exaggerated lifts. Pre-commit to sample size and a decision rule.'),
    Q('Which metric best tells you if marketing spend is profitable?', ['Impressions', 'Contribution after marketing (gross profit minus marketing cost) by channel', 'Website visits'], 1, 'Profitability depends on margin and cost, not reach. Track contribution by channel.'),
  ],
};

export function topicFor(slug) {
  return Object.keys(TOPICS).find((t) => TOPICS[t].slugs.includes(slug)) ?? 'customers';
}
