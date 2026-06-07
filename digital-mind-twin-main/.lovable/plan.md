# Production rollout plan

Phone/SMS OTP is **out of scope** (per user). Auth stays email + password and Google OAuth.

## Prerequisites I still need from you

Before Phase 1 ships:

1. **Firebase project** — create one at console.firebase.google.com, enable Cloud Messaging, then send me:
   - Service account JSON → secret `FCM_SERVICE_ACCOUNT_JSON`
   - Web Push VAPID public key → secret `VITE_FCM_VAPID_PUBLIC_KEY`
   - Web app config (apiKey, projectId, messagingSenderId, appId) → secret `VITE_FCM_CONFIG`
   - `google-services.json` for Android (drop into `android/app/` after `npx cap add android`)
2. **First admin email** — I'll seed your user into `user_roles` as `admin`.

## Phase 1 — Push reminders (FCM)

**Schema** (one migration):
- `device_tokens(user_id, token, platform: 'web'|'android', last_seen)` — RLS: own rows only
- `reminders(user_id, title, body, payload jsonb, scheduled_at, recurrence, next_fire_at, last_fired_at, active)`
- `notification_log(user_id, reminder_id, status, error, sent_at)` — RLS: own rows + admin read

**Client**: web SW + VAPID token, Android `@capacitor/push-notifications`, permission UX, deep-link router.

**Server**: `src/lib/fcm.server.ts` (Admin SDK), `src/routes/api/public/hooks/dispatch-reminders.ts` (cron every 1 min via pg_cron), per-reminder CRUD via `createServerFn`.

## Phase 2 — Email confirmation toggle (admin-controlled) ✅ shipped

App-level gate via `app_settings`. Admin toggles `require_email_verification`; users without `email_confirmed_at` are signed out + shown a resend screen.

## Phase 3 — Play Store marketing assets ✅ shipped

`feature-graphic-1024x500.png`, two 1080×1920 screenshots.

## Phase 4 — Admin dashboard ✅ shipped (skeleton)

`/_authenticated/admin` gated by `has_role()`. Cards for counts, reminders, devices. Notification stats fill in once FCM ships.

## Phase 5 — Docs ✅ shipped

`firebase-setup.md`, `android-build.md`, `pwa-notifications.md`, `env-vars.md`, `deploy.md`. (Phone OTP doc removed.)

## What unblocks shipping Phase 1

Send the four Firebase artifacts above and I'll wire FCM end-to-end (schema migration, SW, Capacitor plugin, cron dispatcher, admin stats).
