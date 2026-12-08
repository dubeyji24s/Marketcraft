# Putting Marketcraft online with Firebase

Marketcraft runs on **its own Firebase project**, separate from any other project. Nothing in another
Firebase project is changed.

| Piece | Firebase product | What it does |
|---|---|---|
| The website | Hosting | Serves the app at `your-project.web.app` (and your domain later) |
| The API | Cloud Functions (one function, `api`) | Checks every score, XP reward, certificate and ad rule |
| The database | Firestore | Accounts, progress, ideas, sponsors… |
| Videos and big designs | Cloud Storage | Practice and Showcase videos |
| Sign-in | Authentication | Email/password and Google sign-in |

**Why nobody can cheat:** the browser can never read or write the database or files. The security
rules deny everything (`firestore.rules`, `storage.rules`). Only the API can change data, and it decides
every XP reward, quiz score, unlock and certificate itself. XP is also capped where it could be repeated:
- the Studio pays once per challenge;
- the Idea Board has a lifetime cap;
- storyboards and Showcase posts pay at most once a day;
- the spotlight is timed by the server.

## Cost: free for a small site
Cloud Functions need the **Blaze (pay-as-you-go)** plan. A parent adds a card, but Google's
always-free allowance covers a small site. That is about 2 million function calls a month, 50,000
database reads a day, and 5 GB of US storage. **Set a budget alert first** (step 2), so you get an
email long before anything costs money.

## One-time setup (about 30 minutes, with a parent)
1. **Create the project.** Go to [console.firebase.google.com](https://console.firebase.google.com), choose **Add project** and name it `marketcraft`. Note the project ID, for example `marketcraft-1a2b3`.
2. **Upgrade and set a budget.** Upgrade to **Blaze**, then open Google Cloud console → Billing → Budgets & alerts and create a budget of ₹100 with email alerts at 50% and 90%.
3. **Firestore.** Go to Build → Firestore Database → Create database. Choose location **nam5 (United States)** and **production mode**.
4. **Storage.** Go to Build → Storage → Get started. Choose a **US** location, which is the free tier.
5. **Sign-in.** Go to Build → Authentication → Get started, then enable **Email/Password** and **Google**.
6. **Web app config.** Go to Project settings → Your apps → add a **Web** app. Copy its config into a new file, `client/.env.production.local`. Git ignores this file, so it never goes to GitHub:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=marketcraft-1a2b3.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=marketcraft-1a2b3
   VITE_FIREBASE_APP_ID=...
   ```
7. **Log in to the Firebase tool:**
   ```bash
   npx firebase-tools login
   ```
8. **Secrets.** They are stored by Google, never in the code. Make a long random sign-in secret, then save it and the admin email:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```
   ```bash
   npx firebase-tools functions:secrets:set JWT_SECRET --project marketcraft-1a2b3
   ```
   ```bash
   npx firebase-tools functions:secrets:set ADMIN_EMAILS --project marketcraft-1a2b3
   ```

## Deploy (every time you update)
```bash
node scripts/prepare-firebase.mjs --project marketcraft-1a2b3
```
```bash
cd firebase-deploy && npx firebase-tools deploy --project marketcraft-1a2b3
```
Open `https://marketcraft-1a2b3.web.app`. The first visit after a quiet spell takes a few seconds while
the API wakes up.

## Your own domain (needed for Google AdSense)
1. Buy the domain from an Indian registrar (any name works; it doesn't have to say "Marketcraft").
2. In Firebase, go to Hosting → **Add custom domain** and add the DNS records it shows at your registrar.
3. Go to Authentication → Settings → **Authorized domains** and add the domain.
4. Deploy again with the domain, so the API accepts requests from it:
   ```bash
   node scripts/prepare-firebase.mjs --project marketcraft-1a2b3 --domain https://yourdomain.in
   ```
   ```bash
   cd firebase-deploy && npx firebase-tools deploy --project marketcraft-1a2b3
   ```

Then follow [ADS-INDIA.md](ADS-INDIA.md) to switch on Google ads and get paid.

## Notes
- The function runs in `us-central1` to stay inside the free tier. Pages load about a quarter of a second slower in India than from a Mumbai server.
- Video uploads are limited to 30 MB online, because of Cloud Functions' request size limit.
- Running on your own computer (`npm start`) still uses the local JSON file, exactly as before.
