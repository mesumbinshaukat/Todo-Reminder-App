# Remindo

A minimal, beautifully crafted todo & reminder app for Android. OLED-dark claymorphism UI, local-first SQLite storage, per-task reminders with custom sounds, repeating schedules, priorities, tags, and PIN/biometric app lock.

**Stack:** Expo SDK 58 · React Native 0.88 · React 19 · TypeScript · expo-sqlite · expo-notifications

## Features

- **Tasks** — add, edit, complete, delete; swipe-free, tap-to-edit cards grouped into Today / Tomorrow / Upcoming / Inbox / Completed.
- **Reminders** — per-task date + time, repeat rules (once, daily, weekdays, weekly), scheduled via `expo-notifications` with exact-alarm permission.
- **Sounds** — system default, 4 bundled presets (Chime, Bell, Pop, Marimba), or pick any audio file from device storage.
- **Priorities & tags** — visual priority dots and tag chips on every task.
- **App lock** — 4–6 digit PIN (salted SHA-256, never stored in plain text) + optional fingerprint/face unlock.
- **Local-first** — everything lives in on-device SQLite. No accounts, no cloud, no analytics.
- **Dark OLED theme** — true-black canvas with warm terracotta clay surfaces.

## Getting started

```bash
npm install
npx expo start          # dev server — press 'a' for Android emulator/device
npm run android         # shortcut
npm run typecheck       # tsc --noEmit
npm run assets          # regenerate icons + notification sounds
```

Requires a **development build** (not Expo Go) for notifications/biometrics:

```bash
npx eas-cli build --profile development --platform android
```

## Project structure

```
App.tsx                  # root: fonts, lock gate, home screen, notification wiring
src/
  theme.ts               # OLED dark + claymorphism design tokens
  types.ts               # Task / Settings types
  db.ts                  # expo-sqlite schema, queries, settings KV
  hooks/useTasks.ts      # task state + CRUD + reconcile
  services/
    notifications.ts     # channels, scheduling, repeat math, reconcile
    lock.ts              # PIN hash + biometrics
    sounds.ts            # presets + custom file picker
  components/            # TaskCard, TaskEditor, SettingsScreen, LockScreen, PinPad, ui primitives
  dev/seed.ts            # demo data for store screenshots
tools/generate-assets.mjs# icon + sound asset generator (no deps)
store-assets/            # Play Store listing assets (see DEPLOYMENT.md)
scripts/                 # screenshot capture helper
```

## Documentation

| File | Purpose |
|---|---|
| [DEPLOYMENT.md](DEPLOYMENT.md) | EAS Build → Play Console release guide + asset specs |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [SESSION_LOG.md](SESSION_LOG.md) | Per-session work log |
| [AGENTS.md](AGENTS.md) | Project rules for AI agents |
| [docs/LOGO_PROMPTS.md](docs/LOGO_PROMPTS.md) | Nano-banana prompts for store graphics |
| [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) | Screenshot capture guide |

## Screenshots (web preview)

The app renders on web for marketing captures:

```bash
npx expo export --platform web
npx serve dist -l 4173
# open http://localhost:4173/?demo=1&shot=home|editor|settings|lock
```

See [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) for the full workflow.
