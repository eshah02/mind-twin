# Production setup docs

Companion docs for shipping Mind to production (Play Store + PWA).

- [Firebase Cloud Messaging](./firebase-setup.md) — push notifications setup *(Phase 1, pending credentials)*
- [Android build & Play Store release](./android-build.md)
- [PWA notifications](./pwa-notifications.md)

- [Environment variables](./env-vars.md)
- [Production deploy checklist](./deploy.md)

## Marketing assets

Generated and ready to upload to Play Console (`Main store listing → Graphics`):

| File | Size | Use |
| --- | --- | --- |
| `marketing/feature-graphic-1024x500.png` | 1024×500 | Feature graphic |
| `marketing/screenshot-1-reminders.png` | 1080×1920 | Phone screenshot 1 |
| `marketing/screenshot-2-tasks-notes.png` | 1080×1920 | Phone screenshot 2 |

## Granting the first admin

After your account exists, run this in Supabase SQL editor (replace the email):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::app_role from auth.users where email = 'you@example.com'
on conflict do nothing;
```

Then visit `/admin` while signed in.
