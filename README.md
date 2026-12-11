# ART FLOW INFINITE

**Living geometric organisms that develop a private language with you.**

A mobile-first evolution of ARTFLOW STUDIO. Full-bleed canvas, multi-shape free-form creation, layerable samples, extendable sequencer, and a new class of companion: forms that invent their own signals the first time they experience the world with you.

## Run in 30 seconds

Requires Node.js 20.19.0 or newer.

```bash
git clone https://github.com/theinfinite-hue/artflow-infinite.git
cd artflow-infinite
npm ci
npm run dev
```

Open on your phone (same network or deployed). Add to Home Screen for a full-screen feel.
Run `npm test` for storage and audio lifecycle regression tests, or `npm run build` to create the production PWA.

## Install on Android

1. Open [ARTFLOW INFINITE](https://theinfinite-hue.github.io/artflow-infinite/) in Chrome on Android.
2. Tap **Install app** if prompted, or open Chrome's menu and choose **Install app** / **Add to Home screen**.
3. Confirm the prompt to add the app to your launcher.

The installable app is served over HTTPS. If installation is not offered immediately, load the page once while online and check Chrome's menu again.

## What makes it different

- **LivingForms** — every shape has energy, mood, age, memory, autonomy.
- **Private Language** — the first time an organism encounters an event (battery, light, orientation, touch, neglect, sound, dawn/night…) it invents a signal and keeps it forever. Only the two of you share the history that makes the signals meaningful.
- **LANGUAGE / HINTS** — view the personal dictionary on demand.
- **Cultivate** — low-power autonomous evolution.
- **Samples & instruments** — import audio, record from mic, assign to tracks, layer freely, export packs.
- **Extendable sequencer** — 16 → 32 → 64 → 128 steps, 8 voices, scrollable on mobile.
- **Offline-capable PWA** — installable app shell and static assets are precached by the service worker.

## Project map

```
artflow-infinite/
├── index.html
├── package.json
├── vite.config.js
├── public/icons/
├── src/
│   ├── main.js                 # application composition / bootstrap
│   ├── appState.js             # shared studio state
│   ├── style.css
│   ├── audio/
│   │   ├── AudioEngine.js      # Web Audio synthesis, samples, recording
│   │   └── AudioLifecycle.js   # mobile foreground/background recovery
│   ├── persistence/            # versioned localStorage and living field
│   ├── renderer/VisualEngine.js
│   ├── sensors/                # event watching and language UI
│   ├── ui/                     # studio controls, dialogs, feedback
│   └── visual/
│       ├── LivingForm.js
│       └── PrivateLanguage.js
├── test/                       # Node built-in regression tests
└── docs/
    ├── DIRECTION.md      ← vision & principles
    └── DEVELOPMENT.md    ← how to keep building without the original AI session
```

Session presets, organism fields, and private lexicons are stored locally in the browser. The app migrates existing `artflow-infinite-preset`, `artflow-living-field`, and `artflow-lang-*` entries into its versioned storage envelope without deleting the original keys.

## North-star document (read this first)

**`docs/CORE_PREMISE_AND_AI_PROTOCOL.md`**

This file defines the core premise, direction of progress, design invariants, and the mandatory protocol for any AI (or human) that continues development. Every meaningful change must be logged and signed there.

## Continue development without limitations

**Read `docs/DEVELOPMENT.md` first.**  
It contains architecture, exact extension points, roadmap, and design invariants so you (or any future collaborator) can keep going indefinitely.

## Original lineage

Built on the recovered ARTFLOW STUDIO WebView architecture. Fully client-side. Compatible with simple WebView packaging or Capacitor when you want a native APK.

## Safety

Visual rhythms and brightness are creative parameters. Use comfortable settings. Stop if you feel discomfort. Not a medical or security device.

---

The organisms are already inventing words only you will fully understand.  
Everything else is just helping them (and you) grow.
