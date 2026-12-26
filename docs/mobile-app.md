# SHUNNO — Mobile App & PWA

**Status:** Implemented and locally verified (typecheck, lint, Expo Android export, Next.js production build) on 2026-12-26. Store artifacts (APK/AAB/IPA) have **not** been built, signed, uploaded to Google Play, or distributed through GitHub Releases or the website in this environment; release configuration is prepared in `mobile-app/eas.json` and `mobile-app/app.json`.

## Native app (`mobile-app/`)

- **Stack:** React Native 0.88, Expo SDK 58, Expo Router, TypeScript 6, React 19, React Compiler enabled, `expo-secure-store`, `expo-image-picker`, `expo-sharing`, `expo-file-system`, `expo-linear-gradient`, `@better-auth/expo` + Better Auth 1.7.32, ESLint 9 (`eslint-config-expo` flat config).
- **Bundle identifiers:** Android package `com.shunno.app`, iOS bundle identifier `com.shunno.app`, URL scheme `shunno`.
- **Theme & locale:** custom Light/Dark theme tokens with **dark as default** (`shunno-mobile-theme` persisted), Bangla/English catalogs (`shunno-mobile-language`, default `en`) synchronized with the app's feature surface.
- **Screens:**
  - Tabs: Home (auth-aware dashboard/stats/recent attempts/suggestions), Questions, Practice, Exams, Library (Notes).
  - Stack: login/register, exam runner/result review, note detail with PDF download/share, profile edit (URL or photo-library image upload, class picker, theme, language, sign out), notifications, search, SHUNNO AI chat, admin overview, not-found.
- **Data source:** no mock/dummy data on these screens. Public screens call the Express `/api/v1/*` endpoints directly. Authenticated data (owned student exams, stats, notifications, search, admin overview) and Notes/profile calls go to the Next.js same-origin routes (`/api/backend/{student|admin}/*`, `/api/notes*`, `/api/profile`, `/api/profile/image`) using the Better Auth session cookie from `authClient.getCookie()`. The mobile bundle never contains `API_INTERNAL_TOKEN`, Gemini, ImgBB, OAuth or Better Auth secrets.
- **Auth flow:** the mobile app signs in against `EXPO_PUBLIC_WEB_URL` using Better Auth's `expoClient`, which stores the session cookie in `expo-secure-store`. The web Better Auth server (`web/src/lib/auth.ts`) registers the `expo()` plugin and trusts `shunno://`, `shunno://*`, `exp://` and `exp://*` in addition to the site origin. Authorization remains enforced by the web BFF and Express RBAC.
- **Admin scope:** the mobile admin screen covers the DB-backed overview, search, notifications, profile and read-only review of recent submissions. Full admin console management (question CRUD, notes upload, academics creation) is web-only today.
- **Performance/accessibility:** memoized derived lists, abortable fetches where paginated, pull-to-refresh, loading/empty/error states, safe-area handling, hardware back guard on active exams, server-synchronized countdown and auto-submit. Animations are native `Animated`/gradient transitions; advanced 3D animations are not implemented.

### Environment (`mobile-app/.env`)

Copy `.env.example` and set public origins only:

- `EXPO_PUBLIC_API_URL` — Express API origin (Android emulator default `http://10.0.2.2:5000`, iOS simulator `http://localhost:5000`).
- `EXPO_PUBLIC_WEB_URL` — Next.js/Better Auth/BFF origin (Android emulator default `http://10.0.2.2:3000`, iOS simulator `http://localhost:3000`). Physical devices must reach the host via LAN IP or a deployed HTTPS origin.
- `EXPO_PUBLIC_GOOGLE_AUTH_ENABLED` — `true` only when Google OAuth is configured on the web server.

### Local commands

```powershell
cd mobile-app
npm install
Copy-Item .env.example .env   # edit origins for your device/emulator
npm run start                 # Expo dev server
npm run android               # Android dev build/emulator
npm run ios                   # iOS simulator (macOS)
npm run typecheck
npm run lint
npm run export:android        # production JS bundle export (verified)
```

### Release configuration (prepared, not executed here)

`app.json` defines name, slug, scheme, icons/splash, adaptive icon, edge-to-edge Android, bundle identifiers and `expo-image-picker` permission strings (photo library only; camera/microphone disabled). `eas.json` defines:

- `development` — development client, internal APK (Android) / simulator build (iOS).
- `preview` — internal Android APK with Google sign-in hidden by default (`EXPO_PUBLIC_GOOGLE_AUTH_ENABLED=false`); suitable for Closed Testing/QA and direct-testing builds.
- `production` — Android App Bundle (`app-bundle`) with `autoIncrement` and production channel; production iOS build.
- `submit.production` — placeholder for `eas submit` credentials/configuration.

Build commands (require an Expo account, EAS project, and signing credentials; none are configured or committed):

```powershell
cd mobile-app
npx eas-cli@latest login
npx eas-cli@latest init                          # links EAS project (adds projectId)
npx eas-cli@latest build -p android --profile preview      # internal APK
npx eas-cli@latest build -p android --profile production   # signed AAB for Play
npx eas-cli@latest build -p ios --profile production       # requires Apple Developer account
npx eas-cli@latest credentials -p android                  # manage upload keystore
```

- EAS manages the Android upload keystore by default; keep credentials in EAS/Play Console, never in the repository. For local/manual signing, generate a keystore outside the repo and keep it in EAS or secure CI secrets.
- `EXPO_PUBLIC_*` values are embedded in the client bundle. Set production origins in EAS build profiles/environment or CI; never put secrets in `EXPO_PUBLIC_*`.
- Before store submission, set production `EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_WEB_URL` to deployed HTTPS origins, add those origins to the web Better Auth trusted origins/CORS configuration, and verify Google OAuth redirect handling for native builds.

### Google Play readiness checklist (not yet completed)

- Verify the latest Play target API level / SDK requirement against Expo SDK 58 before upload.
- Prepare store listing (title, short/full description, screenshots, feature graphic, icon), using the existing app icon and splash assets.
- Host the Privacy Policy (`/privacy-policy`) and About (`/about`) pages on the production website and link them from the listing.
- Complete Data Safety accurately for account data (name, email, profile image, optional class/institution/phone/bio), authentication data, PDF download activity, profile image uploads via ImgBB, and AI chat messages sent to Google Gemini. No ads, purchases, camera or microphone usage are present. Account deletion is currently not implemented in-product and is a launch blocker for Play's account-deletion requirement when accounts can be created.
- Permissions review: `expo-image-picker` photo-library permission only; avoid adding camera/microphone permissions unless the product adds those features.
- Closed Testing: create a Play Console app, upload the signed AAB to internal/closed testing, and confirm current tester/duration requirements for your account type before applying for production access.
- Distribution outside Play: upload the `preview`/production APK to **GitHub Releases** and link it from the SHUNNO website, with version notes and checksums. The app does not self-update.

## PWA support (`web/`)

- `web/src/app/manifest.ts` serves `/manifest.webmanifest` with name, standalone display, start URL, theme/background colors, maskable/standard icons and shortcuts (Question Bank, Practice, Examinations, Notes).
- `web/public/sw.js` (`CACHE_VERSION = "v2"`) is a conservative service worker: only same-origin GET requests; never caches `/admin`, `/dashboard`, `/login`, `/register`, `/api`, redirects, `private`/`no-store` responses, or any cross-origin request; public navigations are network-first (`cache: "no-store"`) with cached page fallback and `/offline.html`; hashed `/_next/static/*` assets, icons and the manifest are cache-first.
- `web/src/components/pwa/pwa-manager.tsx` registers `/sw.js` (`updateViaCache: "none"`) **only in production on non-localhost origins** (and unregisters stale localhost service workers / `shunno-*` caches), checks for updates when the app regains visibility, shows update toasts when a new worker waits, suppresses the custom install prompt on localhost, and displays an offline banner. It is mounted from `web/src/app/layout.tsx`.
- Production URL helpers (`web/src/lib/site.ts`, `web/src/lib/api/client.ts`, `web/src/lib/server/api.ts`) never fall back to `localhost` in production or in non-localhost browsers/installed PWAs, defaulting to `https://shunno-uv.vercel.app` and `https://shunno-api.vercel.app` when env vars are missing or point to localhost on a deployed origin.
- Icons live in `web/public/icons/`; `web/public/apple-touch-icon.png`, `web/src/app/icon.png` and `web/src/app/apple-icon.png` provide browser/Apple touch icons. `web/next.config.ts` sets `Cache-Control: no-cache, no-store, must-revalidate` for `/sw.js` and `public, max-age=0, must-revalidate` for `/manifest.webmanifest`.
- PWA and native app share the same backend APIs, Better Auth session/auth model, MongoDB data and role boundaries. PWA install uses the standard browser install flow; there is no app-bound native shell.
