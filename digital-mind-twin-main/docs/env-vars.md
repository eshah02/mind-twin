# Environment variables

All secrets are managed in **Project Settings → Secrets** (Lovable Cloud).
Never commit values to the repo.

## Currently configured

| Name | Scope | Used by |
| --- | --- | --- |
| `LOVABLE_API_KEY` | Server | Lovable AI Gateway (Ask Mind) |
| `ELEVENLABS_API_KEY` | Server | `src/routes/api/transcribe.ts` (voice → text) |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Server | DB + admin operations |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PROJECT_ID` | Browser | Supabase client |

## Needed before Phase 1 (FCM push)

| Name | Scope | Source |
| --- | --- | --- |
| `VITE_FCM_VAPID_PUBLIC_KEY` | Browser | Firebase → Project Settings → Cloud Messaging → Web Push certs |
| `VITE_FCM_CONFIG` | Browser | Firebase → Project Settings → General → Web app → config (full JSON) |
| `FCM_SERVICE_ACCOUNT_JSON` | Server | Firebase → Service accounts → Generate private key |

## Needed before Phase 2 (phone OTP)

| Name | Scope | Source |
| --- | --- | --- |
| `TWILIO_ACCOUNT_SID` | Server | Twilio console |
| `TWILIO_AUTH_TOKEN` | Server | Twilio console |
| `TWILIO_MESSAGE_SERVICE_SID` | Server | Twilio messaging service |

Replace `TWILIO_*` with the equivalent for your chosen provider.

## Build-time (not currently used)

If you ever need to install private npm packages, add `NPM_TOKEN` in
**Workspace Settings → Build Secrets** (these are distinct from runtime
secrets above).
