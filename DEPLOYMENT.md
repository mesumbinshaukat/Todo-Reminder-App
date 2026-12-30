# Deployment — Remindo → Google Play

Package: `com.mesumbin.remindo` · Version: see `app.json` · Build: EAS Build (Android App Bundle)

## 1. One-time EAS setup

```bash
npm install -g eas-cli
eas login                      # your Expo account
eas build:configure           # links project, writes extra.eas.projectId to app.json
```

## 2. Build the release AAB

```bash
eas build -p android --profile production
```

- First build asks to generate a keystore — let EAS manage it (credentials stored on Expo's servers; back them up via `eas credentials`).
- Output: `.aab` downloadable from the EAS dashboard.

## 3. Google Play Console

1. Create app → name **Remindo**, default language, app/game = App, free/paid.
2. **Policy declarations**: target audience 13+ (or your choice), ads = No, content rating questionnaire (IARC).
3. **Store listing**:
   - Short description (≤80 chars): `A calm todo list with gentle reminders, sounds & app lock.`
   - Full description: see `store-assets/listing-description.md`
   - App icon: **512 × 512 px** PNG (32-bit, ≤1 MB)
   - Feature graphic: **1024 × 500 px**
   - Phone screenshots: min 2, recommended 4–8, **1080 × 2400 px** (9:16-ish, 16:9+ also accepted; max 8 per device type)
   - See `store-assets/` and `docs/LOGO_PROMPTS.md` for generation prompts.
4. **Release**: Internal testing track first → add testers → promote to production when ready.
   - Or from CLI: `eas submit -p android --profile production` (needs `play-store-key.json` service account — see eas.json `submit` block; keep that file OUT of git).

## 4. Permissions the app declares

| Permission | Why |
|---|---|
| `POST_NOTIFICATIONS` | Android 13+ requires runtime grant for reminders |
| `SCHEDULE_EXACT_ALARM` | Precise reminder times |
| `USE_BIOMETRIC` / `USE_FINGERPRINT` | App lock |

If Play flags `SCHEDULE_EXACT_ALARM`, the app degrades gracefully to inexact alarms; users can grant "Alarms & reminders" special access in system settings.

## 5. Data safety form (Play Console)

- Data collected: **none** leaves the device.
- Data encrypted in transit: N/A (no network).
- Data deletion: uninstall removes everything (local SQLite).

## 6. Versioning

- `app.json → version` = marketing version (user-facing).
- `eas.json → production.autoIncrement` bumps `versionCode` automatically each build.
- Tag releases in git (`git tag v1.0.0`) and note them in CHANGELOG.md.

## 7. Updating later

```bash
eas build -p android --profile production   # new AAB
eas submit -p android                       # or upload manually in Console
```
