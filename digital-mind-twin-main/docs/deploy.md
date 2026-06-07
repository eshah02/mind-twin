# Production deploy checklist

## Web / PWA

- [x] Manifest at `/manifest.webmanifest` with icons, theme color, standalone
- [x] Icons: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
- [x] Privacy policy live at `/privacy`
- [x] Published URL: <https://mind-me-everywhere.lovable.app>
- [ ] Custom domain (optional) — Lovable → Settings → Domains
- [ ] Phase 1 service worker + FCM (after Firebase credentials supplied)

## Android (.aab for Play Store)

- [ ] `npx cap add android` (local, one time)
- [ ] `google-services.json` in `android/app/` (from Firebase)
- [ ] `AndroidManifest.xml` permissions present (see android-build.md)
- [ ] Adaptive launcher icons generated (`@capacitor/assets`)
- [ ] Keystore generated and backed up
- [ ] Signed `.aab` built in Android Studio
- [ ] Internal testing track upload → smoke test on real device
- [ ] Production release submitted

## Play Console listing

- [ ] App name: **Mind — your AI memory**
- [ ] Short description (80 chars)
- [ ] Full description (4000 chars)
- [ ] Feature graphic: `marketing/feature-graphic-1024x500.png`
- [ ] Screenshot 1: `marketing/screenshot-1-reminders.png`
- [ ] Screenshot 2: `marketing/screenshot-2-tasks-notes.png`
- [ ] App icon: 512×512 from `public/icon-512.png`
- [ ] Privacy policy URL: `https://<your-domain>/privacy`
- [ ] Data safety form completed (microphone, location, email, photos)
- [ ] Permissions justified (RECORD_AUDIO, FINE_LOCATION, POST_NOTIFICATIONS)
- [ ] Content rating questionnaire
- [ ] Target audience: 13+ (or your choice)

## Backend (Lovable Cloud)

- [ ] First admin granted via SQL (see `docs/README.md`)
- [ ] Email verification toggle reviewed in `/admin`
- [ ] HIBP password protection enabled in Cloud → Users → Auth Settings
- [ ] If email verification ON: SMTP / Lovable email sender is verified
- [ ] Optional: enable Google sign-in (already in client; needs provider config)

## Smoke test before release

1. Sign up new email account → confirm email → land in `/app`.
2. Create a task with `due_date` 90 s from now → reminder fires.
3. Add a pinned place with location permission → renders correctly.
4. Voice input → mic permission → transcript appears.
5. Install PWA on phone → opens standalone.
6. Open `/admin` as the admin user → all cards populate.
