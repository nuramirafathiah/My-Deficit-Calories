# My Balance

A private, local-first calorie deficit and wellness tracker. It's an installable Progressive Web App (PWA) built for daily use on iPhone.

- **No accounts, no server, no subscriptions.** All data is stored on your device in IndexedDB.
- **Works offline** once it has been opened over HTTPS.
- **No dependencies and no build step.** It's plain HTML, CSS and JavaScript modules.

---

## Features

| Area | What works |
|---|---|
| Calorie plan | Mifflin-St Jeor BMR → TDEE (activity factor) → deficit for 0.25 / 0.35 / 0.5 kg per week, or a manual budget. Formula shown with your numbers. Flags targets that are close to or below BMR, or more than 25% under TDEE. Recalculation is prompted only when your **7-day average** weight moves ≥ 1 kg. |
| Dashboard | Calorie ring (budget, eaten, remaining), per-meal calories, protein/carbs/fat, steps, distance, duration, burned (separate), water quick-add, weight summary, gentle flags. |
| Food diary | Breakfast, morning snack, lunch, afternoon snack, dinner, drinks. Add, edit, delete, copy to today, copy meals from another day, favourites, recent foods, custom foods, portions, grams, cooking methods. |
| Text logging | Offline parser: "2 pieces roti canai with dhal", "half a plate of rice", "1 cup iced latte", "150g white rice", etc. It asks for a portion when unclear and never guesses unknown foods. You confirm before saving. |
| Photo logging | Take or choose a photo, which is compressed and stored with the entry. Estimate by describing it, searching or typing values. Labelled approximate. Optional AI recognition via your own proxy. |
| Food database | 131 Malaysian and international foods with 265 types or cooking methods, all marked as estimates. Values can be edited per entry, and you can add your own foods. |
| Steps | Manual entry (steps, optional distance and minutes), estimated distance, duration and net calories, 7-day chart, averages, 4-week averages, adjustable goal. Optional Apple Health Shortcut import (see below). |
| Water | Quick-add 250/500/750 ml, custom amounts, undo, adjustable goal, 7-day consistency. |
| Exercise | 13 activity types, duration, intensity, MET-based net calorie estimate (editable). Kept separate from food. |
| Weight | Log, edit and delete weigh-ins with notes. Interactive chart with 7-day average, goal line and milestone guides (70 → 65 → 60 → 55). Weekly and monthly averages. |
| Reports | Weekly and monthly nutrition, activity, weight and hydration summaries, charts, most-logged foods, eating patterns, supportive reflections. |
| Cycle (optional) | Period start/end, flow, symptoms, energy, mood, notes, history, estimated next periods with likely windows. Hidden unless enabled. Excluded from backups by default and never in CSV. |
| Data | JSON backup (optionally with photos and cycle data), restore, CSV exports, delete cycle data, delete everything. |

---

## Project structure

```
my-balance/
├── index.html              App shell
├── manifest.webmanifest    PWA manifest (name, icons, standalone display)
├── sw.js                   Service worker (offline cache of the app files)
├── css/app.css             All styles (blush / beige / cream / brown / sage)
├── icons/                  App icons incl. apple-touch-icon
├── js/
│   ├── app.js              Router, header, bottom nav, day rollover, SW registration
│   ├── db.js               IndexedDB wrapper (all persistent storage)
│   ├── store.js            Data layer: entries, totals, backup/restore, CSV
│   ├── dates.js            Asia/Kuala_Lumpur date keys & calendar maths
│   ├── calc.js             BMR, TDEE, deficits, flags, walking/exercise estimates, trends
│   ├── foods.js            Starter food database (estimates) + portion sets
│   ├── parser.js           Offline natural-language food parser & search
│   ├── charts.js           SVG weight chart and bar charts
│   ├── ai.js               Optional AI proxy client (no API keys in the app)
│   ├── ui.js               DOM helpers, sheets, toasts, formatting
│   └── views/              home, diary, addfood, activity, progress, profile, cycle, onboarding…
├── worker/
│   ├── ai-proxy.js         Optional Cloudflare Worker that holds the AI API key
│   └── wrangler.toml
└── tests/
    ├── unit.test.mjs       Calculations, dates, parser, database sanity (node tests/unit.test.mjs)
    └── worker.test.mjs     Proxy auth/CORS/response handling
```

---

## Run it on your computer (for testing)

You need any static web server. With Python (preinstalled on macOS):

```bash
cd my-balance
python3 -m http.server 8080
```

Open http://localhost:8080. On `localhost` the service worker and offline mode work, just as they do on HTTPS.

Run the tests (Node 18+):

```bash
node tests/unit.test.mjs
node tests/worker.test.mjs
```

---

## Put it on your iPhone

A PWA must be served over **HTTPS** for installation and offline mode, so host the folder somewhere free. Pick one option.

### Option A: GitHub Pages (free, stable URL)
1. Create a free GitHub account and a new repository, for example `my-balance`. It can be public: only the app code is published, and your personal data never leaves your phone.
2. Upload the *contents* of the `my-balance` folder (index.html at the top level).
3. Go to the repository's **Settings → Pages → Build and deployment**, choose *Deploy from a branch*, branch `main`, folder `/ (root)`, then **Save**.
4. After a minute, your app is at `https://YOUR-USERNAME.github.io/my-balance/`.

### Option B: Netlify or Cloudflare Pages (drag and drop)
Create a free account, choose to deploy a site manually by uploading a folder, and drag the `my-balance` folder in. You'll get an `https://….netlify.app` or `https://….pages.dev` address.

### Install on the home screen
1. Open your HTTPS address in **Safari** on the iPhone.
2. Tap the **Share** button (square with arrow) → **Add to Home Screen** → **Add**.
3. Open **My Balance** from the home screen. It runs full-screen, like an app, and works offline.

> **Important (iOS storage):** the home-screen app and Safari keep **separate** storage. Pick one (the home-screen app is recommended) and use it consistently. To move data between them or to a new phone, use **Profile → Your data → Export backup** and **Restore**. Back up regularly (for example weekly to iCloud Drive), because deleting the app or clearing website data deletes its data.

### Updating
When you upload a new version, change `VERSION` in `sw.js`, for example `my-balance-v1.0.1`. The app shows "A new version is ready → Reload".

---

## Apple Health: what is and isn't possible

**Web apps on iPhone, including installed PWAs, cannot access HealthKit.** Automatic background step sync would require a native iOS app built with Xcode and distributed through the App Store or TestFlight, so it isn't claimed here.

**What works instead:**
1. **Manual entry** (always available): Activity → Add steps.
2. **One-tap Shortcut (semi-automatic):** an iOS Shortcut reads today's steps (and optionally distance) from Apple Health and copies `steps=8234;km=5.6` to the clipboard. In My Balance, tap **Activity → Paste from Shortcut** and confirm. Step-by-step instructions are in the app (Activity → *Set up the Shortcut*).
   - The Shortcut can also open `https://YOUR-SITE/#/import?steps=8234&km=5.6`. This only helps if you use My Balance in Safari, because of the separate-storage rule above.

---

## Optional: AI food photo recognition

Without this, photo logging still works: the photo is saved and you estimate it manually. The app clearly says "not connected".

The app never contains an API key. Instead, you deploy a tiny proxy that keeps the key as a server secret:

1. Get an API key from the Anthropic Console (paid, usage-based). Note: this is the only part that can cost money, typically a fraction of a cent per photo with the default `claude-haiku-5-5` model. Check current pricing first.
2. Create a free Cloudflare account → **Workers & Pages → Create → Worker**. Paste the contents of `worker/ai-proxy.js` and deploy. (Or use `npx wrangler deploy` inside `worker/`.)
3. In the Worker's **Settings → Variables and Secrets** add:
   - `ANTHROPIC_API_KEY` (Secret): your API key
   - `ACCESS_TOKEN` (Secret): any long random password you make up
   - `ALLOWED_ORIGIN` (Text): your app's address, e.g. `https://yourname.github.io` (no path, no trailing slash)
   - optional `MODEL` (Text)
4. In My Balance → **Profile → AI photo recognition**, enter the Worker URL (`https://my-balance-ai.<you>.workers.dev`) and the same access token. Tap **Test**, then **Save**.

Privacy: a photo or description is sent to your proxy, and from there to the AI provider, **only** when you tap "Identify with AI" or "Estimate with AI". AI results are labelled *AI estimate · approximate*, and each item must be reviewed before saving.

---

## Calculation notes

- **BMR** (Mifflin-St Jeor): `10 × kg + 6.25 × cm − 5 × age + s`, where `s = −161` (female equation) or `+5` (male equation). The app asks which to use. For 70 kg, 151 cm, 27 years with the female equation, that's **1,348 kcal**.
- **TDEE** = BMR × activity factor (1.2 sedentary, 1.375, 1.55, 1.725). Sedentary: **1,617 kcal**.
- **Deficit** = pace × 7,700 kcal ÷ 7. At 0.25 kg/week that's 275 kcal, for a **budget of 1,342 kcal**. At 0.5 kg/week the budget would be 1,067 kcal, which the app flags as below BMR and as a large deficit.
- **Walking**: distance ≈ steps × 0.414 × height. Duration ≈ steps ÷ 100 per minute unless entered. Calories = (MET − 1) × kg × hours, using speed-based METs. These are net calories, **never added to the food budget**.
- **Exercise**: (MET − 1) × kg × hours, with METs from the Compendium of Physical Activities.
- All of these are estimates. Individual needs can differ by 10% or more, so the multi-week weight trend is the real feedback.

## Safety principles built in
- There's no arbitrary calorie floor. Restrictive targets are flagged, and professional guidance is suggested.
- If logged intake is consistently well below budget, you get a gentle check-in, never praise.
- Over-budget days get neutral, supportive wording. There are no streak-breaking or guilt mechanics.
- Exercise is never framed as "earning" food. Rest days are explicitly fine.
- Cycle data is never used to adjust calories.

*My Balance is a personal wellness tracker, not a medical device.*
