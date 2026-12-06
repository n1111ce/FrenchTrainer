# French Arcade

A clean, AMOLED-first Android French learning app built with **React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Capacitor 6**, tailored for the **Samsung Galaxy S24 Ultra** (edge-to-edge system bars, 120Hz micro-animations, tactile haptics, and thumb-friendly navigation).

## Features

- **Two-Layer Over-The-Air (OTA) Updates**
  - **App Shell OTA:** Every push to `main` builds `dist/`, packages `ota-bundle.zip` + `ota-manifest.json`, and updates the rolling `ota-latest` GitHub Release. The APK silently checks and applies updates via `@capgo/capacitor-updater` (self-hosted, zero paid services).
  - **Daily Content & Custom Game OTA:** On launch, fetches today's vocabulary (`queueNew`, `queueReview`), Base64 sprite sheets (cached locally in IndexedDB), and today's AI-generated HTML mini-game from Google Apps Script.
- **5 Permanent Arcade Modes:** Pretest Guess, 5×5 Refill Match (60/40 refill + Icons ↔ English toggle), Illustrated Cloze (4 choices + hard typing mode), Phrase & Saying Builder (with smart decoys), and Pure Visual Recall (accent-tolerant typing or self-grade).
- **Offline-First Resilience:** IndexedDB sprite caching (`idb-keyval`), Demo/Offline Mode when no API URL is configured, and an automatic offline POST sync queue.

---

## (a) Deploy `google-apps-script/Code.gs` as a JSON Web App

1. Open your **`FrenchTest1`** Google Sheet (with sibling Drive folders `Image_Grids/` and `Daily_Games/`).
2. Click **Extensions → Apps Script**.
3. Replace the editor contents with [`google-apps-script/Code.gs`](google-apps-script/Code.gs) and click **Save**.
4. *(Optional, recommended)* Add a secret token so only your phone can access the sheet:
   - In Apps Script, open **Project Settings (gear icon) → Script Properties → Add script property**.
   - Property: `API_KEY` | Value: any strong secret string you choose.
5. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** *(required for mobile `fetch()` without Google OAuth redirects)*
6. Copy the generated `https://script.google.com/macros/s/.../exec` URL.
7. Paste the URL (and optional `API_KEY`) into **French Arcade → Settings → Save & Sync Now**.

---

## (b) Build & Install the APK on Your Samsung Galaxy S24 Ultra

1. Push this repository to GitHub (`main` branch).
2. *(Optional)* To pre-bake your API URL into builds, add `VITE_API_URL` (and `VITE_API_KEY`) under **Settings → Secrets and variables → Actions**.
3. Go to **Actions → Build Android APK → Run workflow** (or push a tag like `git tag v1.0.0 && git push origin v1.0.0`).
4. Once complete, open **Releases** in GitHub on your S24 Ultra and download `french-arcade-v*.apk`.
5. Tap the downloaded APK to install (enable *Install unknown apps* for your browser/Files app if prompted).

*(Optional production signing: add `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` as GitHub Actions secrets to produce a release-signed APK automatically.)*

---

## (c) How Automatic OTA Updates Work

- **UI / Game Code Updates (App Shell OTA):**
  1. Edit any React/TypeScript/CSS file and push to `main`.
  2. `.github/workflows/ota-release.yml` automatically builds `dist/`, zips it into `ota-bundle.zip`, writes `ota-manifest.json`, and updates the `ota-latest` GitHub Release.
  3. Next time you open **French Arcade** on your S24 Ultra (or tap **Sync / OTA** on Home), `@capgo/capacitor-updater` downloads the new bundle and applies it silently—no APK reinstall needed.
- **Daily Vocabulary & Custom Mini-Games (Content OTA):**
  1. Drop today's HTML mini-game (e.g. `2026-12-06.html`) into Drive's `Daily_Games/` folder and update `FrenchTest1`.
  2. The app fetches the latest JSON payload on launch and injects `{ type: 'INIT_DATA', queueNew, queueReview, sprites }` into the sandboxed `<iframe>`, listening for `{ type: 'GAME_COMPLETE', gameName, accuracy, struggledIds, completedIds }`.

---

## Local Development

```bash
npm install
npm run dev       # Local web preview (Demo Mode works out of the box)
npm run build     # Type-check + production Vite bundle
npm run cap:sync  # Sync dist/ into android/
```