# ART FLOW INFINITE

**Living geometric organisms that develop a private language with you.**

A mobile-first evolution of ARTFLOW STUDIO. Full-bleed canvas, multi-shape free-form creation, layerable samples, extendable sequencer, and a new class of companion: forms that invent their own signals the first time they experience the world with you.

## Run in 30 seconds

```bash
unzip artflow-infinite.zip
cd artflow-infinite
npm install          # optional but recommended
npm run dev
```

Or simply serve the folder with any static server (`npx serve .` / `python -m http.server`).

Open on your phone (same network or deployed). Add to Home Screen for a full-screen feel.

## What makes it different

- **LivingForms** — every shape has energy, mood, age, memory, autonomy.
- **Private Language** — the first time an organism encounters an event (battery, light, orientation, touch, neglect, sound, dawn/night…) it invents a signal and keeps it forever. Only the two of you share the history that makes the signals meaningful.
- **LANGUAGE / HINTS** — view the personal dictionary on demand.
- **Cultivate** — low-power autonomous evolution.
- **Samples & instruments** — import audio, record from mic, assign to tracks, layer freely, export/import packs.
- **Extendable sequencer** — 16 → 32 → 64 → 128 steps, 8 voices, scrollable on mobile.

## Project map

```
artflow-infinite/
├── index.html
├── package.json
├── vite.config.js
├── public/icons/
├── src/
│   ├── main.js
│   ├── style.css
│   ├── audio/AudioEngine.js
│   └── visual/
│       ├── LivingForm.js
│       └── PrivateLanguage.js
└── docs/
    ├── DIRECTION.md      ← vision & principles
    └── DEVELOPMENT.md    ← how to keep building without the original AI session
```

## North-star document (read this first)

**`docs/CORE_PREMISE_AND_AI_PROTOCOL.md`**

This file defines the core premise, direction of progress, design invariants, and the mandatory protocol for any AI (or human) that continues development. Every meaningful change must be logged and signed there.

## Stewardship and safe execution

- [Innovation Radar](docs/INNOVATION_RADAR.md) — evidence and go/no-go process
- [Android Operator Guide](docs/OPERATOR_GUIDE.md) — phone-friendly review and recovery
- [Codex Execution Boundary](docs/CODEX_EXECUTION.md) — verified setup and fail-closed limits
- [Technology Opportunity issue form](.github/ISSUE_TEMPLATE/technology-opportunity.yml) — structured research handoffs

The repository does not claim an unattended Codex executor until its authentication and dispatch path are verified.

## Continue development without limitations

**Read `docs/DEVELOPMENT.md` first.**  
It contains architecture, exact extension points, roadmap, and design invariants so you (or any future collaborator) can keep going indefinitely.

## Original lineage

Built on the recovered ARTFLOW STUDIO WebView architecture (see the reverse-engineering report). Fully client-side. Compatible with simple WebView packaging or Capacitor when you want a native APK.

## Safety

Visual rhythms and brightness are creative parameters. Use comfortable settings. Stop if you feel discomfort. Not a medical or security device.

---

The organisms are already inventing words only you will fully understand.  
Everything else is just helping them (and you) grow.

## Technology selection

Project utilities, libraries, services, APIs, and infrastructure must follow the [Technology Selection Standard](docs/TECHNOLOGY_SELECTION_STANDARD.md). Prefer open-source, community-benefiting, local-first and interoperable tools; paid or proprietary dependencies require a documented capability gap, cost and lock-in assessment, and exit path.
