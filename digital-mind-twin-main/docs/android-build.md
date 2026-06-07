# Android build & Play Store release

## One-time setup (local machine)

```bash
git clone <your-repo>
cd mind
bun install
bun run build
npx cap add android      # creates android/ folder
```

Drop the Firebase `google-services.json` into `android/app/` (see
[firebase-setup.md](./firebase-setup.md)).

### AndroidManifest.xml

Edit `android/app/src/main/AndroidManifest.xml` and ensure these permissions
are present inside `<manifest>` (above `<application>`):

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-feature android:name="android.hardware.microphone" android:required="false" />
```

The Capacitor Push Notifications plugin auto-registers the FCM service when
installed; no extra `<service>` block is needed.

### Adaptive launcher icons

```bash
bun add -D @capacitor/assets
npx @capacitor/assets generate --android \
  --iconBackgroundColor "#f7f1ea" \
  --iconForegroundSource public/icon-maskable-512.png
```

## Iterative builds

```bash
bun run build
npx cap sync android
npx cap open android      # opens Android Studio
```

## Signing & .aab

Generate a keystore once:

```bash
keytool -genkey -v -keystore mind.keystore -alias mind \
  -keyalg RSA -keysize 2048 -validity 10000
```

Store the password securely. In Android Studio:

1. **Build → Generate Signed Bundle / APK → Android App Bundle**
2. Select `mind.keystore`, supply alias + password.
3. Build variant: `release`.
4. Output: `android/app/release/app-release.aab`.

## Play Console upload

1. <https://play.google.com/console> → create app.
2. **Production → Create new release → Upload** the `.aab`.
3. **Main store listing** → upload feature graphic + 2 screenshots from
   `marketing/`.
4. **Policy → App content** → fill out:
   - Privacy policy URL: `https://<your-domain>/privacy`
   - Data safety: declare **Location** (precise, used in-app, not shared),
     **Microphone** (transcription, not stored), **Email**, **Photos**.
   - Permissions: justify `RECORD_AUDIO` (voice input),
     `ACCESS_FINE_LOCATION` (pin places), `POST_NOTIFICATIONS` (reminders).
5. Submit for review.
