# Changelog

All notable changes to Remindo are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] — 2026-12-30

### Added
- Task management: add, edit, complete, delete, clear completed — stored locally in SQLite (`expo-sqlite`).
- Per-task reminders with date, time, and repeat rules (once, daily, weekdays, weekly).
- Notification sound per task: system default, 4 bundled presets (Chime, Bell, Pop, Marimba), or a custom audio file picked from device storage.
- Priorities (none/low/medium/high) and tags.
- App lock with PIN (4–6 digits, SHA-256 salted hash) and optional biometric unlock.
- OLED-dark claymorphism UI — single dark theme, terracotta clay accent.
- Grouped task list (Today / Tomorrow / Upcoming / Inbox / Completed) with progress indicator.
- Notification action "Done" to complete a task straight from the shade.
- Generated app icon, adaptive icons, notification icon, and sound assets (`tools/generate-assets.mjs`).

### Notes
- Custom-picked sounds play through the app when it is in the foreground; Android requires notification sounds to be bundled at build time, so presets are the reliable background-alert sounds.
