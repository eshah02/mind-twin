# PWA notifications

The web app ships a `manifest.webmanifest` (in `public/`) with icons,
`#f7f1ea` background, `#c2956b` theme color, and `standalone` display, so
Chrome / Edge / Safari (iOS 16.4+) show an **Install app** prompt.

## Today (foreground reminders)

`src/hooks/use-task-reminders.ts` polls every 60 s while the app is open.
If `Notification.permission === "granted"` it shows a system notification;
otherwise it falls back to a `sonner` toast.

This only works while the app/tab is open. For background delivery, ship
Phase 1 (FCM) — see [firebase-setup.md](./firebase-setup.md).

## After Phase 1 (FCM web push)

Once `VITE_FCM_VAPID_PUBLIC_KEY` and `VITE_FCM_CONFIG` are set, Lovable will:

1. Add `public/firebase-messaging-sw.js` (kill-switch aware — see Lovable's
   PWA guidance).
2. Register the service worker only outside iframes / preview hosts.
3. Request notification permission, call `getToken({ vapidKey })`, and
   upsert into `device_tokens`.
4. Foreground messages → in-app banner via `onMessage`.
5. Background messages → OS notification rendered by the SW.
6. Click on a background notification → `clients.openWindow(payload.route)`.

## Testing

- Chrome desktop: install via address bar icon → grant notifications →
  trigger a reminder due in <60 s.
- Android Chrome: **Add to Home Screen** → opens standalone → same flow.
- iOS Safari 16.4+: requires "Add to Home Screen" before notifications work.
