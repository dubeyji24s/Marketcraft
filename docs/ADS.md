# Google ads on Marketcraft (USA): sign up and get paid

Marketcraft earns in two ways. You can use either one, or both:
1. **Direct sponsors** that you sell yourself (Admin → Sponsors). See [SPONSORS.md](SPONSORS.md).
2. **Google AdSense**. Brands bid through Google, ads fill the slots no direct sponsor has bought,
   and Google pays you every month.

## Rules built into the app
- Google ads are shown **only to grown-up accounts whose owner ticks "I am 18 or older" and allows ads**. Anyone can turn them off in Settings.
- **Junior Creators never see ads**, and Google's ad code never even loads for them. This follows the US Children's Online Privacy Protection Act (**COPPA**), which strictly limits tracking and ads for children under 13.
- Ads are **non-personalised**: no lesson, score or profile data goes to Google. This also keeps you on the safe side of state privacy laws such as California's (CCPA/CPRA).
- **No XP for Google ads.** Rewarding views or clicks breaks AdSense rules and gets the account banned. The XP Spotlight is only for sponsors you sign yourself.
- Never click your own ads, and never ask friends or family to click them. Google detects this and closes accounts.

## Step 1: Before applying
- [ ] Marketcraft is online on **your own domain** (see [FIREBASE.md](FIREBASE.md)). AdSense usually refuses free `.web.app` addresses.
- [ ] The public pages work: home, Privacy Policy, Terms and a way to contact you.
- [ ] A **parent or guardian (18+) owns the AdSense account**. Google only pays adults, so the bank account and tax details must be theirs.

## Step 2: Apply (the parent does this)
1. Go to **adsense.google.com** and sign in with the parent's Google account.
2. Enter your domain, choose **United States** as the country and accept the terms.
3. Google shows a **publisher ID** like `ca-pub-1234567890123456`. Put it on the site:
   ```bash
   node scripts/prepare-firebase.mjs --project <your-project-id> --domain https://yourdomain.com --adsense ca-pub-1234567890123456
   ```
   ```bash
   cd firebase-deploy && npx firebase-tools deploy --project <your-project-id>
   ```
   This adds Google's verification tag and `https://yourdomain.com/ads.txt` automatically.
4. In AdSense, click **Verify** and then **Request review**. The review usually takes a few days, sometimes a few weeks. Keep the site online the whole time.

## Step 3: Switch the ads on (after approval)
1. In AdSense, go to **Ads → By ad unit → Display ads**, name it "Marketcraft", choose **Responsive**, and copy the number after `data-ad-slot`.
2. Deploy with it:
   ```bash
   node scripts/prepare-firebase.mjs --project <your-project-id> --domain https://yourdomain.com --adsense ca-pub-1234567890123456 --slot 1234567890
   ```
   ```bash
   cd firebase-deploy && npx firebase-tools deploy --project <your-project-id>
   ```
3. Grown-up users now see the "Help keep Marketcraft free" question once. Those who allow ads see Google ads wherever no direct sponsor has bought the spot.

## Step 4: Register for payment (the parent does this)
Open AdSense → **Payments → Payments info** and complete everything Google asks for:
1. **Payments profile.** Account type **Individual**, with the parent's name **exactly as on the bank account**, and their US address.
2. **Tax info.** Fill in the **W-9** form with the parent's Social Security Number (SSN). Google uses it to report the earnings to the IRS. Ad income is taxable, so keep a note of it for the family's tax return, or ask a tax preparer.
3. **Identity verification**, if Google asks for it. Upload a government ID such as a driver's license.
4. **Address PIN.** When earnings reach **$10**, Google mails a 6-digit **PIN** to the address. Enter it under Payments → Verify. You get 3 tries and 4 months, and ads stop if it isn't verified.
5. **Bank account.** Add the parent's checking account for **direct deposit (EFT)**: routing number and account number. Google may send a small test deposit; enter its amount in AdSense to confirm the account.
6. **Getting paid.** Each month, if the balance is **$100 or more**, Google pays around the 21st–26th. A smaller balance carries over to the next month.

## Earning more
- More visitors means more money. Share Marketcraft with schools, clubs and small-business groups.
- Keep selling **direct sponsors** too. They usually pay far more per view than Google, and you keep 100%.
- Don't add extra ad slots: a few well-placed ads keep the site looking premium.
