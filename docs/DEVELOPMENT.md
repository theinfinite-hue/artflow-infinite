# Development Guide — ART FLOW INFINITE

This document is written so you (or any future collaborator / AI) can continue development without the original session context.

## Quick Start (no prior knowledge required)

Requires Node.js 20.19.0 or newer.

```bash
# Install, test, and run
git clone https://github.com/theinfinite-hue/artflow-infinite.git
cd artflow-infinite
npm ci
npm test
npm run dev
# → open the URL shown (usually http://localhost:5173)

# Production build
npm run build

# Alternative (no Node required)
# Serve the folder with any static server, e.g.:
npx serve .
# or: python -m http.server 5173
```

Because the app uses ES modules + Three.js, it must be served over HTTP (localhost is fine). Opening `index.html` directly via `file://` will break imports.

## GitHub Pages deployment

CI tests and builds every push and pull request. Pages deployment is limited to pushes or manual runs on `main`; feature-branch pushes only build and test. Before the first deployment, a repository administrator must enable GitHub Pages in **Settings → Pages** and select **GitHub Actions** as the build and deployment source. The workflow token cannot enable Pages for the repository.

## Architecture at a Glance

```
src/
├── main.js                 # App composition and startup
├── appState.js             # Shared studio state and sequencer defaults
├── style.css               # Layout + mobile ideal-reach panels
├── audio/
│   ├── AudioEngine.js      # Web Audio: synths, samples, mic, recording
│   └── AudioLifecycle.js   # Suspend/resume around mobile page lifecycle
├── persistence/
│   ├── Storage.js          # Versioned localStorage envelope + migrations
│   └── LivingField.js      # Organism runtime, cultivate, field snapshots
├── renderer/
│   └── VisualEngine.js     # Three.js canvas, shapes, drawing, interaction
├── sensors/
│   ├── EventWatcher.js     # Device/environment event sources
│   └── LanguageController.js # Sensor-to-language and dictionary UI
├── ui/
│   ├── StudioUI.js         # Sequencer, controls, intro, event bindings
│   ├── MessagePanel.js     # Accessible in-app messages
│   └── feedback.js         # Haptics, UI sounds, interaction splash
└── visual/
    ├── LivingForm.js       # Organism: energy, mood, memory, autonomy, tick()
    └── PrivateLanguage.js  # Signal invention and lexicon
test/
├── AudioLifecycle.test.js
└── Storage.test.js
```

**Core loops**
- `LivingForm.tick(dt, bands, pulse)` — called every frame / cultivate interval
- `PrivateLanguage.communicate(eventType, intensity, form)` — invents or replays a signal
- `EventWatcher` — listens to battery, light, orientation, touch, neglect, and time
- `AudioLifecycle` — suspends on background and resumes/rebases active playback on foreground

**Persistence**
- Current app data is stored in `localStorage['artflow-infinite-storage']` with schema version 1.
- The v0 → v1 migration imports legacy session presets, organism fields, and per-organism lexicons.
- Legacy keys are retained after migration; migration writes the new envelope before making it active.
- Existing session export/download remains available. Organism-field snapshots are saved during Cultivate; restoring a field into the live canvas is not yet implemented.
- Storage quota, access, and schema errors are surfaced in the in-app message dialog.

## How to Extend (most common tasks)

### 1. Add a new signal type
File: `src/visual/PrivateLanguage.js` → `SIGNAL_LIBRARY`

```js
myNewSignal: {
  modality: ['visual', 'haptic'],
  family: 'compound',
  urgency: 0.6,
  desc: 'human-readable description shown in LANGUAGE / HINTS'
}
```

Then implement the case inside `perform()`.

### 2. Add a new detectable event
1. Add entry to `EVENT_CATALOG` in `PrivateLanguage.js`
2. Broadcast it from `EventWatcher` (or from anywhere via `eventWatcher.broadcast('myEvent', intensity)`)

### 3. Make organisms smarter / more pet-like
File: `src/visual/LivingForm.js`
- Adjust `tick()` for new autonomous behaviors
- Use `this.memory`, `this.mood`, `this.energy`, `this.age`
- Call `this.language.communicate(...)` when internal state crosses thresholds

### 4. Add sample / instrument features
File: `src/audio/AudioEngine.js`
- `loadSampleFromFile`, `assignSampleToTrack`, `trigger` already support layered samples
- Extend `exportSamplesAsJSON` / import path for richer packs

### 5. Change UI / mobile layout
- `index.html` — structure
- `src/style.css` — floating panels, sequencer, safe areas
- Ideal-reach principle: keep primary canvas dominant; controls in thumb zones

### 6. Native Android packaging later
The original APK was a pure WebView shell. You can:
- Keep serving as PWA, or
- Drop the built `dist/` into a simple WebView Activity, or
- Use Capacitor: `npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap init && npx cap add android`

## Shipped capabilities

- Three.js canvas with selectable geometric forms, freehand drawing, color tools, and audio-reactive modes.
- Web Audio synthesis, sample import, microphone recording, track assignment/layering, and audio/video recording.
- Eight-voice sequencer that extends from 16 to 128 steps; session and sample-pack export.
- Living-form state and autonomous motion, Cultivate while the page is running, and `.organism.json` export.
- Per-organism private lexicons with signals for supported battery, ambient-light, orientation, touch, neglect, and time events.
- Accessible in-app message dialogs, versioned browser storage with legacy-key migration, and mobile audio foreground recovery.

## Planned capabilities

**Next**
- [ ] Restore saved organism fields into the live canvas and support `.organism.json` import.
- [ ] Wire up the existing sample-pack import control and validate imported pack data.
- [ ] Name organisms and show a small energy/mood indicator for the selected form.
- [ ] Improve Cultivate behavior (battery-aware pauses and an overnight change journal).
- [ ] Add a “What are you noticing?” interaction with private signals and optional plain-language hints.

**Later**
- [ ] Cross-organism influence and longer-term bonding metrics.
- [ ] Background evolution while charging, where browser/platform scheduling allows it.
- [ ] Voice or gesture trigger for explaining a signal.
- [ ] Web Bluetooth/WebUSB sensor hooks that broadcast consent-aware high-level events.
- [ ] Optional on-device camera observations, filtered through the private language.
- [ ] Research/context lookup and soft navigation cues translated into organism signals.

## Design Invariants (do not break lightly)

1. Signals are invented on first experience and then frozen for that organism–human pair.
2. The primary learning path is lived repetition; the dictionary is only a hint layer.
3. Geometry remains the body; sound and haptics are the voice; the private lexicon is the shared meaning.
4. Canvas stays dominant; chrome stays minimal and thumb-reachable.
5. No API keys or secrets in the client.

## File Ownership Cheatsheet

| Concern                    | Primary file(s)                  |
|---------------------------|----------------------------------|
| Organism life & behavior  | `LivingForm.js`                  |
| Private signal vocabulary | `visual/PrivateLanguage.js`      |
| Sensor sources / wiring   | `sensors/EventWatcher.js`, `sensors/LanguageController.js` |
| Audio / samples / mic     | `AudioEngine.js`                 |
| Mobile audio lifecycle    | `audio/AudioLifecycle.js`        |
| Renderer                 | `renderer/VisualEngine.js`       |
| Storage and migrations   | `persistence/Storage.js`         |
| UI and bootstrap         | `ui/StudioUI.js`, `main.js`      |
| Layout & mobile feel      | `style.css`, `index.html`        |
| Vision & principles       | `docs/DIRECTION.md`              |
| How to keep building      | `docs/DEVELOPMENT.md` (this file)|

## When You Are Stuck

1. Read `docs/DIRECTION.md` for the “why”.
2. Read this file for the “how”.
3. Search the codebase for the event or signal name — almost everything is explicit.
4. Prefer small, reversible changes that preserve the private-language and living-form invariants.

You now have everything needed to continue indefinitely.
