# Firebase Cloud Messaging setup

Push notifications require a Firebase project. Until these credentials are
supplied, reminders fall back to in-app toasts and the foreground Notification
API (see `src/hooks/use-task-reminders.ts`).

## 1. Create a Firebase project

1. Go to <https://console.firebase.google.com> → **Add project**.
2. Skip Google Analytics (not needed for FCM).
3. In the new project: **Build → Cloud Messaging → enable**.

## 2. Web (PWA) credentials

Project Settings → **Cloud Messaging** tab → **Web configuration**:

- Click **Generate key pair** under "Web Push certificates" → copy the
  public key. Save as `VITE_FCM_VAPID_PUBLIC_KEY`.

Project Settings → **General** tab → scroll to "Your apps" → **Add app → Web**:

- Register a nickname (e.g. "Mind web"). Copy the `firebaseConfig` object.
  Save as a single JSON string under `VITE_FCM_CONFIG`, e.g.:

  ```json
  {"apiKey":"…","authDomain":"…","projectId":"…","storageBucket":"…","messagingSenderId":"…","appId":"…"}
  ```

## 3. Android credentials

Project Settings → **General** tab → **Add app → Android**:

- Package name: `app.lovable.mind` (must match `capacitor.config.ts`).
- Download `google-services.json`. Drop it into `android/app/` after running
  `npx cap add android` locally — it is **not** committed to the repo.

## 4. Server credentials

Project Settings → **Service accounts** → **Generate new private key**.

- Save the entire downloaded JSON as a single Lovable Cloud secret:
  `FCM_SERVICE_ACCOUNT_JSON` (paste the full JSON contents — Lovable supports
  values up to 24,576 chars).

## 5. Hand the values to Lovable

In Project Settings → Secrets, add:

| Name | Where it's used |
| --- | --- |
| `VITE_FCM_VAPID_PUBLIC_KEY` | Browser — requests web push token |
| `VITE_FCM_CONFIG` | Browser — Firebase app init |
| `FCM_SERVICE_ACCOUNT_JSON` | Server — Firebase Admin SDK (sending) |

Once these are populated, ask Lovable to "ship Phase 1 (push reminders)" and
the migration + server route + client wiring will be added.
