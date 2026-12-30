# Project Rules — Remindo

Strict rules for ANY agent or human working on this repo. Read alongside AGENTS.md.

## Documentation discipline (mandatory)

1. **Every work session MUST update `SESSION_LOG.md`** (newest entry first: date, what changed, why, known issues) and **`CHANGELOG.md`** (user-facing changes under the current version, Keep-a-Changelog format).
2. Bump `version` in `app.json` and add a CHANGELOG section for any release-worthy change.
3. If a doc contradicts the code, the code wins — fix the doc in the same commit.
4. `DEPLOYMENT.md` must stay accurate for EAS/Play Console steps. `docs/` holds logo prompts and screenshot guides — update them when assets or flows change.

## Design rules (non-negotiable)

- **OLED dark only.** True-black `#000000` canvas. No light theme, no "dark mode toggle".
- **Claymorphism + terracotta accent** (`#F08A5D` family in `src/theme.ts`). All colors/radii/spacing come from `src/theme.ts` tokens — never hardcode hex values in components.
- No generic AI-slop patterns: no ALL-CAPS eyebrow labels, no `01/02/03` markers on non-sequences, no identical grey cards with the same soft shadow, no gradient washes as decoration, no "→" appended to buttons.
- Typography: Nunito only (loaded in `App.tsx`). One family, weight-based hierarchy.
- Motion must answer user action (check pop, press scale). No gratuitous entrance animations.
- Copy: plain, sentence case, active voice. Errors say what happened and how to fix it.

## Code rules

- TypeScript strict (`tsc --noEmit` must pass before any task is "done").
- Install packages ONLY via `npx expo install <pkg>` (SDK-aligned versions). Never `npm install` an Expo-native module directly.
- Native dirs `ios/`/`android/` are generated — never create or edit by hand; use `app.json` + config plugins.
- DB access only through `src/db.ts`. Schema changes require bumping `SCHEMA_VERSION` in `src/db.ts` with a migration path — never edit the live schema in place.
- Notification scheduling only through `src/services/notifications.ts`; always `reconcile()` after task mutations.
- Secrets (keystores, `play-store-key.json`, `.env`) are NEVER committed. `.gitignore` must cover them.
- Prefer small focused files; shared atoms live in `src/components/ui.tsx`.

## Workflow

- Verify before claiming done: `npx tsc --noEmit` + manual smoke of changed flow.
- Commit messages: imperative, concise, explain *why*. Follow the repo's existing style.
- Do not push to `origin` unless the user asks.
