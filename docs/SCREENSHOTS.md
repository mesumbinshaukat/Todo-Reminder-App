# Google Play screenshots

Play Console requires **at least 2 phone screenshots**; 4–8 look best. Recommended spec: **1080×2400 px** (or 1080×1920), PNG/JPEG, 16:9 or taller.

## Fastest path — web capture (this repo)

The app renders in a mobile viewport on web, with a demo mode that seeds sample tasks.

```bash
# 1. Build the web bundle
npx expo export --platform web

# 2. Serve it
npx serve dist -l 4173        # or: npx http-server dist -p 4173

# 3. Capture (script included)
npm run screenshots
# or manually with playwright-cli:
npx playwright-cli open --device="Pixel 7" "http://localhost:4173/?demo=1"
npx playwright-cli screenshot --filename=home.png
```

### URL params (web only)

| URL | Result |
|---|---|
| `/?demo=1` | Seeds 4 sample tasks (today/tomorrow/no-date variety) |
| `/?demo=1&shot=home` | Task list home screen |
| `/?demo=1&shot=editor` | New-task editor sheet open |
| `/?demo=1&shot=settings` | Settings screen |
| `/?shot=lock` | Lock screen (PIN pad) |

## What to capture (recommended set of 6)

1. **Home with tasks** — `?demo=1` — shows grouping, priorities, reminder lines.
2. **New task editor** — `?demo=1&shot=editor` — shows reminder + sound options.
3. **Task with reminder detail** — open a task in the editor on device to show date/time/repeat/sound.
4. **Lock screen** — enable app lock in settings, background & reopen (best on a real device/emulator).
5. **Settings** — `?demo=1&shot=settings`.
6. **Empty state** — fresh install, no tasks.

## Real-device captures (best quality)

Android emulator (Android Studio) or a physical device:

```bash
eas build --profile development --platform android   # dev client
npx expo start --dev-client
```

Then use `adb exec-out screencap -p > shot.png` or the emulator's screenshot button. Capture at native resolution and downscale to 1080×2400 if needed.

## Checklist before upload

- [ ] No dev-menu / debug overlays visible
- [ ] Status bar shows realistic time/battery (not 12:00 debug)
- [ ] Consistent device frame across all shots (or none)
- [ ] PNG, ≤ 8 MB each, min dimension ≥ 320 px
- [ ] Saved to `store-assets/screenshots/` and uploaded to Play Console → Store listing → Phone screenshots
