# Putting Marketcraft online for $0 (only the domain costs money)

| Piece | Free service | Card needed? |
|---|---|---|
| Website and server | **Render** free web service | No |
| Database and videos | **Firebase Firestore**, free Spark plan | No (Spark never bills) |
| Sign-in | **Firebase Authentication**, free Spark plan | No |
| Staying awake | **UptimeRobot** free monitor | No |
| Your domain | any registrar | Yes, the only cost |

**Nothing can surprise you with a bill.** The Spark plan has no billing at all: if a daily limit is ever
reached, saving pauses until the next day. Limits: 1 GiB of data, 50,000 reads and 20,000 writes a day.
Render's free plan is free without a card. Check render.com/pricing, because free plans can change.

**Why nobody can cheat:** the browser can never touch the database. The rules below deny everything,
so only Marketcraft's server can change data, and it decides every XP reward, quiz score, unlock and
certificate itself. XP is also capped where it could be repeated:
- the Studio pays once per challenge;
- the Idea Board has a lifetime cap;
- storyboards and Showcase posts pay at most once a day;
- the spotlight is timed by the server.

## 1. Firebase (free Spark plan, with a parent)
1. **Create the project.** Go to [console.firebase.google.com](https://console.firebase.google.com), choose **Add project** and name it `marketcraft`. Stay on the **Spark** plan and never upgrade.
2. **Firestore.** Go to Build → Firestore Database → Create database. Choose location **nam5 (United States)** and **production mode**. Open the **Rules** tab, replace everything with the rules below, and click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```
3. **Sign-in.** Go to Build → Authentication → Get started, then enable **Email/Password** and **Google**.
4. **Web app config.** Go to Project settings → Your apps → add a **Web** app. Keep its `apiKey`, `authDomain`, `projectId` and `appId` handy for step 2.4.
5. **Server key.** Go to Project settings → **Service accounts** → **Generate new private key**. This downloads a `.json` file. **It is a password: never commit it, email it or paste it in a chat.** You only paste it into Render, in step 2.4.

## 2. Render (free)
1. Sign up at [render.com](https://render.com) with your GitHub account.
2. Choose **New → Blueprint**, then pick the `marketcraft` repository. Render reads `render.yaml`.
3. Render asks for the values marked "sync: false". Fill them in:

   | Setting | Value |
   |---|---|
   | `FIRESTORE_SERVICE_ACCOUNT` | open the `.json` key file and paste **all** of it |
   | `ADMIN_EMAILS` | your email address (gets the Admin role) |
   | `FIREBASE_PROJECT_ID` and `VITE_FIREBASE_PROJECT_ID` | your Firebase project ID |
   | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_APP_ID` | from step 1.4 |
   | `CLIENT_ORIGIN` | `https://marketcraft.onrender.com` (add your domain later, comma-separated) |
   | `ADSENSE_CLIENT`, `VITE_ADSENSE_CLIENT`, `ADSENSE_SLOT` | leave empty for now |

4. Click **Apply**. The first build takes a few minutes. When it finishes, open `https://marketcraft.onrender.com`.
5. In Firebase, go to Authentication → Settings → **Authorized domains** and add `marketcraft.onrender.com`.

## 3. Keep it awake (free)
Free Render servers sleep after 15 minutes without visitors, and the next visitor then waits about a
minute. To stop that:
1. Make a free account at [uptimerobot.com](https://uptimerobot.com).
2. Add an **HTTP(s)** monitor for `https://marketcraft.onrender.com/api/health`, every **5 minutes**.

Render's free hours cover one server running all month.

## 4. Your domain
1. Buy the domain from any registrar (any name works; it doesn't have to say "Marketcraft").
2. In Render, go to your service → Settings → **Custom Domains**, add `yourdomain.com` and `www.yourdomain.com`, and add the DNS records Render shows at your registrar. The HTTPS certificate is free and automatic.
3. In Firebase, go to Authentication → Settings → Authorized domains and add `yourdomain.com`.
4. In Render, go to Environment and set `CLIENT_ORIGIN` to `https://yourdomain.com,https://www.yourdomain.com,https://marketcraft.onrender.com`. Save, and Render redeploys.
5. Point the UptimeRobot monitor at `https://yourdomain.com/api/health`.

Then follow [ADS.md](ADS.md) to switch on Google ads and get paid.

## Updating the site
Push to GitHub, and Render rebuilds and redeploys automatically.

## Notes
- Video uploads are limited to 25 MB online, to stay inside the free 1 GiB database. YouTube, Vimeo and Loom links work too, with no size limit.
- Running on your own computer (`npm start`) still uses the local JSON file, exactly as before.
