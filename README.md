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

## Royal Quartermaster (AI advisor)

Open it with the brass **Advisor** button, or **Sort it for me** under Quick Capture.

- Paste a messy brain dump. It splits it into quests, tags each as Skirmish / Campaign / Boss,
  adds micro-steps, suggests proof and focus length, orders them (quick win first; light tasks
  first when energy is low) and explains why. **Add quest** / **Add all quests to board** puts
  them straight into the live task list and localStorage.
- Breaks down Boss Battles (new ones, or adds steps to existing board quests), suggests a first
  move when energy is low (with a one-tap **Focus on this**), and answers questions about the app.

Code lives in `src/agent/`:

| File | Role |
| --- | --- |
| `index.js` | `askQuartermaster()`: picks the backend, falls back to local rules on any LLM error |
| `localAgent.js` | Offline rule-based parser and planner (works with no setup) |
| `llmAgent.js` | Live LLM: OpenAI-compatible Chat Completions or Anthropic Messages, JSON output |
| `schema.js` | One response shape; validates everything an LLM returns |
| `knowledge.js` | App guide used by both backends |

**Free AI (recommended):** the default AI is [Groq](https://console.groq.com) running
`openai/gpt-oss-120b`. Groq's Free plan needs no card and allows about 1,000 requests a day
([rate limits](https://console.groq.com/docs/rate-limits)). In the advisor, tap **Set up** (or the
gear → **AI model**), create a key at [console.groq.com/keys](https://console.groq.com/keys), paste it
and save. Requests use JSON mode and low reasoning effort, so replies stay fast.

**Other models:** under **Other providers & models**, choose any OpenAI-compatible service or Anthropic
and enter a model id plus an API key, or an endpoint such as OpenRouter, a local Ollama server
`http://localhost:11434/v1/chat/completions`, or your own proxy. XP and gold always come from the
app's tier table, never from the model. The key is stored in this browser only (`ironclad-llm-key`).
On a shared or public deployment, use a server-side proxy so the key is never in the browser.

## Native app blocking

Browsers can't block other apps, so on the web the shield is a simulation. The UI talks to
`src/services/appBlocker/` (`AppBlockerService`), which switches to a Capacitor or React Native
bridge when wrapped as a mobile app. See [`native/README.md`](native/README.md) for the Android
(UsageStatsManager + AccessibilityService) and iOS (FamilyControls / ManagedSettings) stubs.
