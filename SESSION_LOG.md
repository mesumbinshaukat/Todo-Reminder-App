# Session Log

Running log of work sessions. Newest first. Every session must add an entry — see AGENTS.md / .devin/rules.

## 2026-12-30 — Initial build (v1.0.0)

- Scaffolded Expo SDK 58 + React Native 0.88 + React 19 (blank TypeScript template).
- Confirmed spec with user: Expo managed, PIN + biometrics lock, dark-only OLED theme, repeating reminders + priorities/tags, terracotta clay accent, presets + file-picked sounds, Expo account for EAS, git push to GitHub, AGENTS.md + .devin/rules.
- Installed: expo-sqlite, expo-notifications, expo-local-authentication, expo-document-picker, expo-av, expo-haptics, expo-crypto, expo-font, expo-file-system, @react-native-community/datetimepicker, @expo/vector-icons, @expo-google-fonts/nunito.
- Wrote `tools/generate-assets.mjs` — dependency-free PNG encoder + WAV synth to generate app icon, adaptive/monochrome icons, favicon, splash, notification icon, and 4 notification sound presets. Fixed inverted SDF edge functions on second pass.
- Implemented:
  - `src/db.ts` — SQLite schema (tasks + settings), sync API, migrations via `PRAGMA user_version`.
  - `src/services/notifications.ts` — per-sound Android channels, date-based scheduling, repeat rules, reconcile-on-foreground, repeating-task reopen logic.
  - `src/services/lock.ts` — salted SHA-256 PIN hash, biometric via expo-local-authentication.
  - `src/services/sounds.ts` — presets + document picker copy to app storage.
  - `src/hooks/useTasks.ts` — CRUD + reload/reconcile cycle.
  - UI: `theme.ts` (OLED + clay tokens), `ui.tsx` primitives, `TaskCard`, `TaskEditor` (bottom sheet), `SettingsScreen`, `LockScreen` + `PinPad`, `EmptyState`.
  - `App.tsx` — font loading, lock gate, grouped list, FAB, notification listeners (incl. "Done" action), AppState re-lock + reconcile.
  - Web screenshot helpers: `?demo=1` seeds sample tasks, `?shot=home|editor|settings|lock` opens UI states (`src/dev/seed.ts`).
- Configured `app.json` (name Remindo, package com.mesumbin.remindo, dark UI style, notification plugin with sounds, permissions) and `eas.json` (development/preview/production profiles).
- `npx tsc --noEmit` passes clean.

### Follow-up fixes (same session)

- **Web/Android parity pass** — the app must render on web for store screenshots:
  - `src/db.ts` rewritten to async API (`openDatabaseAsync` + `initDb()`); expo-sqlite's web worker loads asynchronously so the sync API threw on web. All callers updated (`useTasks`, `lock.ts`, `SettingsScreen`, `seed.ts`, `notifications.ts`).
  - Wrapped root in `SafeAreaProvider` (required on web).
  - Guarded all `expo-notifications` calls behind `Platform.OS !== 'web'` (channels, permission, category, scheduling, listeners).
  - Replaced deprecated `expo-av` with `expo-audio` (`createAudioPlayer`) for custom-sound foreground playback.
  - Added `metro.config.js` registering `.wasm` as an asset ext so `expo-sqlite`'s wa-sqlite bundles for web.
  - Installed `react-dom` + `react-native-web` for web export.
- `scripts/capture-screenshots.mjs` verified end-to-end: exports web bundle, serves `dist/`, captures 4 screens at 1080×2400 via playwright-core (Chrome/Edge channel) into `store-assets/screenshots/`.
- UX fixes: PIN error auto-clears after 2s; biometric button/auto-prompt only when device supports it AND the setting is enabled.
- Verified rendered DOM on web: greeting, progress, Today/Tomorrow/Inbox grouping, priorities, reminder lines, tags all present with demo data.

### EAS build fix (same session, later)

- First `eas build -p android --profile production` failed in Prebuild. Root causes found by running `npx expo prebuild` locally:
  1. `app.json` datetimepicker plugin passed a plain `"#F08A5D"` string — the plugin requires `{light, dark}` themed color objects and threw "A light color value was not provided". Also `timePicker` only supports `background`, `headerBackground`, `numbersBackgroundColor`, `numbersInnerTextColor`, `numbersSelectorColor`, `numbersTextColor`.
  2. Manually-added `android.permission.*` entries in `android.permissions` used the full prefix — Expo prepends `android.permission.` itself, and `expo-audio`'s plugin already injects RECORD_AUDIO/MODIFY_AUDIO_SETTINGS/FOREGROUND_SERVICE*. Removed them.
  3. Removed local `android.versionCode` (EAS remote version source manages it; auto-increment is on).
  4. Installed `expo-system-ui` so `userInterfaceStyle: "dark"` applies to system bars without warning.
- Verified locally: `npx expo prebuild -p android` completes clean; `res/raw/` contains all 4 notification WAVs; manifest has POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECORD_AUDIO, FOREGROUND_SERVICE*. Committed as `78a8357`, pushed, rebuild kicked off.

### Known limitations
- Android notification-channel sounds must be bundled at build time — custom-picked audio files cannot replace the system alert sound while the app is closed; they play via expo-av in the foreground. Documented in-app and in DEPLOYMENT.md.
- Repeating tasks reopen automatically on next app foreground after their occurrence passes (no background execution without a dev-client/native module).
