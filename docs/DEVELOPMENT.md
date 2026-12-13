# Development Guide — ART FLOW INFINITE

This document is written so you (or any future collaborator / AI) can continue development without the original session context.

## Quick Start (no prior knowledge required)

```bash
# 1. Unzip and enter
unzip artflow-infinite.zip
cd artflow-infinite

# 2. Install (optional but recommended)
npm install

# 3. Run
npm run dev
# → open the URL shown (usually http://localhost:5173)

# Alternative (no Node required)
# Serve the folder with any static server, e.g.:
npx serve .
# or: python -m http.server 5173
```

Because the app uses ES modules + Three.js, it must be served over HTTP (localhost is fine). Opening `index.html` directly via `file://` will break imports.

## Architecture at a Glance

```
src/
├── main.js                 # App bootstrap, UI binding, living-system glue
├── style.css               # Layout + mobile ideal-reach panels
├── audio/
│   └── AudioEngine.js      # Web Audio: synths, samples, mic, recording
└── visual/
    ├── LivingForm.js       # Organism: energy, mood, memory, autonomy, tick()
    └── PrivateLanguage.js  # Signal invention + EventWatcher (sensors)
```

**Core loops**
- `LivingForm.tick(dt, bands, pulse)` — called every frame / cultivate interval
- `PrivateLanguage.communicate(eventType, intensity, form)` — invents or replays a signal
- `EventWatcher` — listens to battery, light, orientation, touch, neglect, time, audio spikes

**Persistence**
- Organism field → `localStorage['artflow-living-field']`
- Each organism’s private lexicon → `localStorage['artflow-lang-<organismId>']`
- Session presets → `localStorage['artflow-infinite-preset']` + downloadable JSON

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
- Drop the built `dist/` into a simple WebView Activity (see original reverse-engineering report), or
- Use Capacitor: `npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap init && npx cap add android`

## Roadmap Suggestions (priority order)

**Near-term (can be done in one focused session)**
- [x] Name organisms (persist with the organism file)
- [x] Visible energy / mood indicator on selected form
- [x] Versioned organism data and bounded import validation
- [ ] Better cultivate mode (pause when battery critical, richer overnight journal)
- [x] Import `.organism.json` files via file picker
- [ ] Simple “What are you noticing?” long-press that speaks current sensor state in private language + optional plain text

**Medium-term**
- [ ] Cross-organism influence (two forms in the same field affect each other’s mood/energy)
- [ ] Background evolution while charging (Service Worker + periodic background sync where allowed)
- [ ] Cleaner dictionary UI (not `alert()` — a proper panel)
- [ ] Voice or gesture trigger for “explain that signal”

**Longer arc (partner / safety / eyes)**
- [ ] Web Bluetooth / WebUSB sensor hooks → feed into `EventWatcher.broadcast`
- [ ] Optional camera frame analysis (on-device or mediated) that only emits high-level events into the private language
- [ ] Research / context lookup that is still filtered through the organism’s personality and lexicon
- [ ] Navigation / soft guidance expressed as private signals rather than turn-by-turn instructions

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
| Private signals & sensors | `PrivateLanguage.js`             |
| Audio / samples / mic     | `AudioEngine.js`                 |
| UI wiring & bootstrap     | `main.js`                        |
| Layout & mobile feel      | `style.css`, `index.html`        |
| Vision & principles       | `docs/DIRECTION.md`              |
| How to keep building      | `docs/DEVELOPMENT.md` (this file)|

## When You Are Stuck

1. Read `docs/DIRECTION.md` for the “why”.
2. Read this file for the “how”.
3. Search the codebase for the event or signal name — almost everything is explicit.
4. Prefer small, reversible changes that preserve the private-language and living-form invariants.

You now have everything needed to continue indefinitely.


## Core-loop verification status

The locked success definition is:

> A user can create, name, interact with, save, reload, edit, export, and safely delete an organism without losing or corrupting its identity.

| Capability | Repository evidence | Runtime status |
|---|---|---|
| Create organism | Palette and LivingForm registration in `src/main.js` | Implemented; browser smoke test open |
| Name organism | Selection HUD rename flow and `LivingForm.name` serialization | Implemented; browser smoke test open |
| Interact | `LivingForm.tick`, touch, audio, and event watcher paths | Implemented; device coverage open |
| Save | Immediate add/import/delete saves plus periodic autosave | Implemented; quota failure path has backup fallback |
| Reload/restore | Saved forms rebuild scene meshes and private identity | Implemented; browser smoke test open |
| Edit | Color, scale, position, name, and state are serialized | Implemented; browser smoke test open |
| Export/import | `.organism.json` validation and selected-form export | Implemented; malformed-input cases covered statically |
| Delete | Selected deletion updates scene, living list, and saved field | Implemented; final empty-field runtime check open |
| Backup/recovery | Last-known-good local backup and fallback parse path | Implemented; storage-quota simulation open |
| Migration | Organism version metadata and legacy-compatible validation | Implemented for organism files; field-envelope migration open |
| Accessibility/motion safety | HUD live-region throttling and reduced-motion CSS | Partially verified; runtime assistive-tech/device review open |

CI confirms the repository build. Browser, mobile-device, storage-quota, and assistive-technology checks remain explicitly open until exercised.
