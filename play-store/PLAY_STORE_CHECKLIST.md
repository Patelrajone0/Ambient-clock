# Google Play Store Submission Checklist — Ambient Clock

This repository is configured as a **Trusted Web Activity (TWA)** wrapping your live Render deployment (`https://ambient-clock.onrender.com/`), targeting **Android 16 (API 36)** with package ID `com.ambient.clock`.

---

## 1. Pre-Upload Policy Fixes (Important!)

Before submitting to **Production** review, resolve these two items inside the web app:

1. **Demo pricing modal (`src/components/Modals/PremiumModal.tsx`):** Currently displays `₹150 / ₹250 / ₹450` pricing cards with an *"Instant Demo Unlock"* button. Google Play rejects deceptive/non-Play-Billing pricing UI for digital features. Either remove the paywall (make themes free), or implement Google Play Billing / Digital Goods API before publishing.
2. **AdSense placeholder slot (`src/components/AdSense/AdSenseBanner.tsx`):** Uses `adSlot="1234567890"`. Replace with your approved AdSense slot ID or hide the banner until approved.
3. **Package ID check:** Verify `com.ambient.clock` is available in Play Console before creating the app. (Once published, `applicationId` is permanent. If taken, update `android/app/build.gradle.kts`, `android/app/src/main/res/values/strings.xml`, and `public/.well-known/assetlinks.json`.)

---

## 2. Create Your Upload Keystore & Build Signed `.aab`

Because no JDK / Android SDK is installed on your local Windows PC, GitHub Actions is already configured to build the signed `.aab` in the cloud via [android-release.yml](../.github/workflows/android-release.yml).

1. On any machine with JDK 17 (or inside Android Studio / WSL / Cloud Shell), generate your upload keystore and back it up somewhere safe (**never commit it to Git**):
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
   - `ANDROID_KEYSTORE_BASE64` — Base64 output above
   - `ANDROID_KEYSTORE_PASSWORD` — keystore password
   - `ANDROID_KEY_ALIAS` — `upload`
   - `ANDROID_KEY_PASSWORD` — key password
4. Run **GitHub → Actions → Build Android Release (.aab) → Run workflow**.
5. Download `ambient-clock-release-signed-aab` (`app-release.aab`).

*(Alternatively, open the `android/` folder in Android Studio Meerkat+, copy `android/keystore.properties.example` to `android/keystore.properties`, and use **Build → Generate Signed App Bundle / APK**.)*

---

## 3. Verify Digital Asset Links (Removes Browser Bar!)

Once you upload your first `.aab` to Google Play (Internal/Closed Testing) and enable **Play App Signing**:

1. In Play Console, go to **Test and release → App integrity → App signing**.
2. Copy the **SHA-256 certificate fingerprint** from **App signing key certificate**.
   *(For local debug/sideload testing, you can add your upload keystore's SHA-256 fingerprint too as a second entry in the array.)*
3. Paste it into [public/.well-known/assetlinks.json](../public/.well-known/assetlinks.json), replacing `REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT`.
4. Commit and push to `main` so Render redeploys `https://ambient-clock.onrender.com/.well-known/assetlinks.json`.
5. Confirm it returns `200 OK` with `Content-Type: application/json`.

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
- **Category:** Tools (or Productivity / Lifestyle)
- **Privacy Policy URL:** `https://ambient-clock.onrender.com/privacy.html`
- **App Icon:** [icon-512.png](./icon-512.png) (`512×512` 32-bit PNG, sharp corners)
- **Feature Graphic:** [feature-graphic-1024x500.png](./feature-graphic-1024x500.png) (`1024×500` 24-bit RGB PNG, no alpha)
- **Screenshots:** Upload at least 2 phone screenshots (you can start from `public/screenshot-mobile.png` and capture 1–3 additional Android screenshots showing Nightstand mode, themes, and widgets).

---

## 5. Data Safety & App Content Answers

- **Does the app collect or share user data?**
  - **Approximate location** — *Optional*, only when user taps device location in Weather widget; sent transiently to Open-Meteo / BigDataCloud (ephemeral, not stored by us).
  - **Device or other IDs** — *Yes*, if Google AdSense remains enabled on the web app (used by Google for Advertising/Marketing & Fraud prevention).
  - **Preferences** — Stored locally on device (`localStorage`), not collected by our servers.
- **Contains Ads:** Select **Yes** if Google AdSense remains enabled.
- **Content Rating:** Everyone / PEGI 3.
- **Target Audience:** General audience (13+ recommended if ads are enabled).
