# Google Play Publishing Checklist — Beastpack: Wild Swarm (`v1.0.0`)

## Already Completed in This Repo
- [x] Offline-first v1.0.0 build with zero `INTERNET` permission, zero ads, zero `(Demo)` IAP buttons, and all 16 skins earnable via Gold (`src/platform/monetization.ts`)
- [x] `compileSdkVersion = 37`, `targetSdkVersion = 37` (exceeds Google Play's August 2026 API 36 requirement), `minSdkVersion = 26`
- [x] Real Beastpack adaptive launcher icons (`mipmap-*`), round icons, `#141A24` background, and 11 landscape/portrait splash screens
- [x] Release signing support (`android/key.properties` or CI env vars), `minifyEnabled true` with Capacitor ProGuard keep rules (`android/app/proguard-rules.pro`)
- [x] Fixed GitHub Actions workflow `.github/workflows/android-build.yml` (`java-version: '21'` required by Capacitor 9 / AGP 9.4.1 / Gradle 9.8.2) + optional automatic `.aab` signing + `jarsigner` verification
- [x] Root `.gitignore` protecting `*.jks`, `*.keystore`, and `key.properties`
- [x] Store graphics: `store/app-icon.png` (`512×512`), `store/feature-graphic.png` (`1024×500`), and `store/screenshots/` (`1280×720` PNGs)
- [x] Draft listing (`store/PLAY_STORE_LISTING.md`) and accurate offline Privacy Policy (`store/privacy-policy.html`)

## Remaining Steps You Must Complete (Requires Your Accounts / Keys)

### 1. Google Play Developer Account
- Register at `https://play.google.com/console` (**\$25 one-time fee**) and complete identity verification.

### 2. Host Your Privacy Policy (Free via GitHub Pages)
1. Open `store/privacy-policy.html` and replace both `SUPPORT_EMAIL_HERE` placeholders with your real support email.
2. Push this project to a GitHub repository (`main` branch).
3. Either enable GitHub Pages on the repo (or paste `store/privacy-policy.html` into a free static host like Netlify/Cloudflare Pages/GitHub Pages `docs/index.html`) so you get a public **HTTPS** URL to paste into Play Console.

### 3. Generate Your Upload Keystore & Build a Signed `.aab`
Because this PC does not have Java/Android Studio installed, **GitHub Actions** is the easiest way to build your signed `.aab` in ~2 minutes.

**Option A — Generate keystore on a machine with JDK / Android Studio:**
```bash
keytool -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```
> **IMPORTANT:** Back up `upload-keystore.jks` and both passwords somewhere safe (password manager). Never commit it to Git.

Convert it to Base64 (PowerShell):
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload-keystore.jks")) | Set-Clipboard
```
In your GitHub repo → **Settings → Secrets and variables → Actions**, add 4 repository secrets:
- `ANDROID_KEYSTORE_BASE64` (paste from clipboard)
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS` (`upload`)
- `KEY_PASSWORD`

Then run **Actions → Build Android Release → Run workflow** (`version_code: 1`, `version_name: 1.0.0`). Download the `beastpack-release-aab` artifact and extract `app-release.aab`.

**Option B — Build in Android Studio locally:**
1. Install Android Studio (2026.1.4+), open `android/`.
2. **Build → Generate Signed App Bundle / APK → Android App Bundle → Release**.

### 4. Create the App in Google Play Console
1. **Create app** → Name: `Beastpack: Wild Swarm`, Language: `English (United States)`, Type: `Game`, Free/Paid: `Free`.
2. **Store listing** (copy from `store/PLAY_STORE_LISTING.md`):
   - Upload `store/app-icon.png` (512×512)
   - Upload `store/feature-graphic.png` (1024×500)
   - Upload 2–8 screenshots from `store/screenshots/` (1280×720)
3. **App content declarations (v1.0.0):**
   - **Privacy policy:** your hosted HTTPS URL
   - **App access:** All functionality available without special access
   - **Ads:** **No, my app does not contain ads**
   - **Content rating (IARC):** Game → mild cartoon fantasy violence, no blood/gore, no gambling, no user chat
   - **Target audience:** 9+ / 13+ (note: if you include under-13, Families Policy rules apply—selecting 13+ or accurately completing Families compliance keeps review smooth)
   - **Data safety:** **No data collected**, **No data shared**
   - **Financial features:** None / No in-app purchases
4. **Testing & Release:**
   - **New personal developer accounts** (created on/after Nov 13, 2023) MUST complete a **Closed Testing** release with **12+ testers opted in continuously for 14 consecutive days** (invite 15–20 so dropouts don't reset the timer!).
   - Upload `app-release.aab` to the **Closed testing** track, collect feedback, and consider shipping a minor `versionCode: 2` polish update during the 14-day window before applying for **Production access**.

### 5. Future Monetization (`v1.1.0+`)
When ready to earn from cosmetics/ads:
- Install `@capacitor-community/admob` and a Google Play Billing plugin.
- Add `<uses-permission android:name="android.permission.INTERNET" />` back to `android/app/src/main/AndroidManifest.xml`.
- Flip `BILLING_ENABLED` / `ADS_ENABLED` in `src/platform/monetization.ts`.
- Update Play Console **Ads**, **Data safety**, and `store/privacy-policy.html` **before** uploading `v1.1.0`.
