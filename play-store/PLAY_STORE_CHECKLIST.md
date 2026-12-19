# Google Play Store Submission Checklist — Ambient Clock

This repository is configured as a **Trusted Web Activity (TWA)** wrapping your live Render deployment (`https://ambient-clock.onrender.com/`), targeting **Android 16 (API 36)** with **Google Play Billing Library 8.x** (`com.google.androidbrowserhelper:billing:1.2.0`) and package ID `com.ambient.clock`.

---

## 1. Google Play Billing Setup (Required for Paid Themes & Fonts)

1. **App Pricing:**
   - Because some themes, fonts, and soundscapes are unlocked via in-app purchases while the core clock is usable free, choose **Free** under *App pricing* in Play Console (and set up the paid unlocks below).
   - *(If you also want to charge upfront to download the app, set a base price instead — note Play Console lets you switch Paid → Free later, never Free → Paid.)*
2. **Create Subscriptions / In-App Products** matching the exact SKUs wired into [usePlayBilling.ts](../src/hooks/usePlayBilling.ts):
   - `ambient_premium_3m` — 3 Months (e.g. `₹150`)
   - `ambient_premium_6m` — 6 Months (e.g. `₹250`)
   - `ambient_premium_1y` — 1 Year (e.g. `₹450`)
   - Make sure each SKU is **Active** before testing checkout inside the Internal Testing track.
3. **CRITICAL — 72-Hour Purchase Acknowledgment Backend:**
   - Google Play **automatically refunds** any subscription or non-consumable purchase that is not acknowledged within **3 days (72 hours)**.
   - Deploy a small backend endpoint (e.g., Render Web Service or Cloudflare Worker) that receives `{ packageName, sku, purchaseToken }`, verifies it with the **Google Play Developer API**, and calls `purchases.subscriptions.acknowledge` (or `purchases.products.acknowledge` for one-time unlocks).
   - Set `VITE_BILLING_VERIFY_URL` in your web app build environment (Render dashboard / `.github/workflows/static.yml`) to point to that endpoint — [usePlayBilling.ts](../src/hooks/usePlayBilling.ts) already calls it automatically when set!
4. **AdSense placeholder slot (`src/components/AdSense/AdSenseBanner.tsx`):**
   - Still uses `adSlot="1234567890"`. Replace with your approved AdSense slot ID or hide the banner until approved.
5. **Package ID check:**
   - Verify `com.ambient.clock` is available in Play Console before creating the app. (Once published, `applicationId` is permanent. If taken, update `android/app/build.gradle.kts`, `android/app/src/main/res/values/strings.xml`, `src/hooks/usePlayBilling.ts`, and `public/.well-known/assetlinks.json`.)

---

## 2. Create Your Upload Keystore & Build Signed `.aab`

Because no JDK / Android SDK is installed on your local Windows PC, GitHub Actions is configured to build the signed `.aab` in the cloud via [android-release.yml](../.github/workflows/android-release.yml).

1. On any machine with JDK 17 (Android Studio / WSL / Cloud Shell), generate your upload keystore and back it up safely (**never commit it to Git**):
   ```bash
   keytool -genkeypair -v \
     -keystore release-upload.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias upload
   ```
2. Base64-encode it:
   - **PowerShell:** `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release-upload.jks")) | Set-Clipboard`
   - **macOS/Linux:** `base64 -w 0 release-upload.jks`
3. In GitHub → **Settings → Secrets and variables → Actions**, add:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (`upload`)
   - `ANDROID_KEY_PASSWORD`
4. Run **GitHub → Actions → Build Android Release (.aab) → Run workflow** and download `ambient-clock-release-signed-aab` (`app-release.aab`).

---

## 3. Verify Digital Asset Links (Removes Browser Bar & Enables Billing!)

Digital Asset Links verification is **mandatory** both to hide the browser URL bar and to allow the Digital Goods API / Google Play Billing inside the TWA.

1. Upload your first signed `.aab` to **Internal Testing** in Play Console (with **Play App Signing** enabled).
2. Copy the **SHA-256 certificate fingerprint** from **Test and release → App integrity → App signing → App signing key certificate**.
   *(For local sideload testing, you can add your upload keystore's SHA-256 as a second entry in the array.)*
3. Replace `REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT` in [public/.well-known/assetlinks.json](../public/.well-known/assetlinks.json).
4. Commit and push to `main` so Render deploys `https://ambient-clock.onrender.com/.well-known/assetlinks.json`.

---

## 4. Play Store Listing Details (Ready to Paste)

- **App Name (max 30 chars):** `Ambient Clock`
- **Short Description (max 80 chars):** `Calm full-screen clock & ambient display with themes, focus timer & nightstand.` *(79 chars)*
- **Full Description:**
  > Ambient Clock turns your phone, tablet, foldable, or secondary display into a calm, distraction-free timepiece for work, study, and sleep.
  >
  > Features:
  > • Full-screen digital clock with customizable typography (Cinzel, Playfair, Cormorant, Bodoni, and more)
  > • Ambient visual themes and clean solid OLED backgrounds
  > • Ultra-dim Nightstand mode & drifting OLED screensaver
  > • Built-in Pomodoro focus timer & countdown timer
  > • World Clock & optional local weather widget
  > • Ambient soundscapes for deep focus and relaxation
  > • Works cleanly in portrait, landscape desk dock, and full-screen immersive mode
  >
  > Optional Ambient Premium subscription unlocks additional themes, subscriber serif fonts, and ambient soundscapes via Google Play Billing.
- **Category:** Tools (or Productivity / Lifestyle)
- **Privacy Policy URL:** `https://ambient-clock.onrender.com/privacy.html`
- **App Icon:** [icon-512.png](./icon-512.png) (`512×512` 32-bit PNG, sharp corners)
- **Feature Graphic:** [feature-graphic-1024x500.png](./feature-graphic-1024x500.png) (`1024×500` 24-bit RGB PNG, no alpha)
- **Screenshots:** Upload at least 2 phone screenshots (you can start from `public/screenshot-mobile.png` and add 1–3 captures showing Nightstand mode, themes, and widgets).

---

## 5. App Content Declarations (All 10 Play Console Items)

1. **Set privacy policy:** `https://ambient-clock.onrender.com/privacy.html` *(verified live `200 OK`)*
2. **Sign in details (Is any part of your app restricted?):** Select **Yes** *(because premium themes, fonts, and soundscapes require a paid subscription via Google Play Billing)*. Under instructions/notes, state: no account or login is required; core clock, free themes, fonts, timers, weather, and nightstand mode work immediately; paid items unlock via Google Play Billing (`ambient_premium_3m`, `ambient_premium_6m`, `ambient_premium_1y`).
3. **Ads:** Select **Yes, my app contains ads** *(because Google AdSense is loaded in `index.html` and rendered in `SettingsModal.tsx`; switch to No only if you remove AdSense)*.
4. **Content rating (IARC):**
   - Category: **Utility, Productivity, Communication, or Other**
   - Violence / sexuality / language / drugs / gambling / UGC / location-sharing with users: **No**
   - Digital / in-app purchases: **Yes** (Ambient Premium subscription)
   - Expected rating: **Everyone / PEGI 3**
5. **Target audience:** Select **13–15, 16–17, 18 and over** (avoid under 13 because AdSense is active); answer **No** to appealing to children.
6. **Data safety:**
   - Collects or shares user data? **Yes**
   - Encrypted in transit? **Yes** (HTTPS)
   - Accounts / account deletion? **No** (no accounts; preferences stay local)
   - **Location → Approximate location:** Collected **Yes**, Shared **Yes** (sent transiently to Open-Meteo & BigDataCloud when user taps locate in Weather), Ephemeral **Yes**, **Optional**, Purpose: **App functionality**
   - **Financial info → Purchase history:** Collected **Yes** (via Google Play Billing), Shared **No**, **Optional**, Purpose: **App functionality**
   - **Device or other IDs:** Collected **Yes**, Shared **Yes** (Google AdSense), **Required** while AdSense is active, Purposes: **Advertising or marketing**, **Analytics**, **Fraud prevention, security, and compliance**
7. **Government apps:** **No**
8. **Financial features:** **My app doesn't provide any financial features** *(Play Billing subscriptions for themes do not count as financial features)*
9. **Health:** **My app does not have any health features**
10. **Trader status (EEA Digital Services Act):** Answer based on your real status — because the app offers paid subscriptions and includes ads, Google Play generally considers monetized apps to be a **Trader** (verify in Play Console; requires contact details displayed on the EEA listing).
