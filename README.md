# Ironclad Quest

A Victorian pixel-art, ADHD-friendly gamified task manager (React + Tailwind + lucide-react).

Live: https://niyrmy6.github.io/Adhd/

    npm install
    npm run dev      # development
    npm run build    # production build in dist/

All progress is saved automatically in localStorage (`ironclad-quest-v1`; photo proofs in `ironclad-proof-*`).

## Features

- **Quests**: zero-friction capture, effort tiers, micro-step breakdown, Focus Mode with hourglass timer.
- **World**: a pixel map of your camp. Buildings upgrade at levels 3/5/8, torches light per quest
  finished today, a soldier joins every 3 victories, and territories unlock at levels 3/5/8.
  Tap a building and your hero walks there (Barracks → quests, Armory, War Office → stats,
  Watchtower → focus, Victory Archive → photo log, Siege Gate → Focus Shield).
- **Quest Proof**: mark any quest "Proof on" (or auto-enable per tier in Settings). Completing it
  opens the camera (`getUserMedia`, HTTPS only) or an upload, stamps a wax seal, then pays out.
  Proofs are shown in the Victory Scroll in the War Room.
- **Focus Shield**: set a daily unlock goal (quests, gold or XP) and a list of distracting apps.
  Until it's met, the apps show as locked and tapping one shows the Royal Lockdown screen. Paid,
  limited "parleys" give a 10-minute break. A tab sentry notices when you leave the tab mid-focus.

## Native app blocking

Browsers can't block other apps, so on the web the shield is a simulation. The UI talks to
`src/services/appBlocker/` (`AppBlockerService`), which switches to a Capacitor or React Native
bridge when wrapped as a mobile app. See [`native/README.md`](native/README.md) for the Android
(UsageStatsManager + AccessibilityService) and iOS (FamilyControls / ManagedSettings) stubs.
