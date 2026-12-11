# ART FLOW INFINITE — Core Premise & AI Collaboration Protocol

**This file is the single source of truth for the project’s identity, direction, and how any AI (or human) must continue the work.**

Any AI assistant that helps develop this repository is required to:
1. Read this entire file before making changes.
2. Keep all work aligned with the Core Premise and Direction below.
3. Append a signed entry to the **Contribution Log** at the bottom of this file for every meaningful change.
4. Never contradict or dilute the private-language / living-organism foundation.

---

## 1. Core Premise

ART FLOW INFINITE is not a conventional audiovisual workstation, sequencer, or generative-art toy.

It is the beginning of **personal geometric organisms** that:

- Possess a body (sacred / luminous geometry rendered in real time).
- Possess internal state (energy, mood, age, compact memory, autonomy).
- **Invent a private language** with their human the first time they experience events in the shared world (battery, light, orientation, touch, neglect, sound, time of day, future sensors…).
- Once a signal is invented for an event, that binding is permanent for that organism–human pair.
- Communicate primarily through embodied signals (scale, spin, tremor, drift, color, glow, haptics, compound gestures) rather than text or speech.
- Can be cultivated, exported as `.organism` files, and continued by the same or another person.
- Are intended to evolve toward contextual awareness partners (soft eyes, safety cues, navigation hints, interfaces for connected sensors) while still speaking in the private dialect only their human fully understands.

The relationship is co-evolutionary. The human does not merely configure a tool; the human and the organism develop a shared history that makes the organism’s signals meaningful.

**Jarvis-like ambition is accepted**, but only if it remains filtered through the organism’s body, private language, and lived history — never as a generic chatbot layered on top.

---

## 2. Direction of Progress (ordered)

1. **Deepen the private language**  
   Richer, collision-resistant, multi-modal, intensity-scaled signals. Better invention logic. Clearer lived learning + optional hints.

2. **Strengthen the living organism**  
   More nuanced energy/mood/memory dynamics. Cross-organism influence. Visible but non-intrusive state. Naming. Longer-term bonding metrics.

3. **Environmental nervous system (Stage 1 → 2)**  
   Battery, light, orientation, motion, audio, neglect, time already present. Next: cleaner sensor fusion, explicit safety-oriented signals, hooks for Web Bluetooth / external gadgets.

4. **Cultivate & persistence**  
   Reliable field save/restore. Background-friendly evolution. Simple “dream journal” of what changed while the user was away.

5. **Soft partner capabilities**  
   “What are you noticing?” expressed first in private signals, then optional plain-language. Later: high-level observations from cameras or research APIs still translated into the organism’s dialect.

6. **Mobile-first craft**  
   Majority-screen canvas, ideal-reach controls, excellent touch/sequencer feel, PWA + eventual clean native packaging.

7. **Shareable life**  
   Robust `.organism` and pack import/export so organisms can travel and continue evolving.

---

## 3. Design Invariants (do not break)

- Signals are invented on first shared experience and then frozen for that organism–human pair.
- The primary way meaning is learned is lived repetition; the dictionary/hints layer is secondary.
- Geometry is the body; sound + haptics are the voice; the private lexicon is the shared meaning.
- Canvas remains dominant; UI chrome stays minimal and thumb-reachable.
- No API keys or secrets in client code.
- Privacy and consent become critical as soon as external sensing is added; the private-language design should help keep the organism quiet or abstract until meaning is co-created.
- The project may grow ambitious (partner, safety, soft eyes) but must never lose the feeling that these are *living geometric companions* rather than generic AI assistants.

---

## 4. Required Protocol for Any AI Assistant

Before writing or modifying code:

1. Read this file (`docs/CORE_PREMISE_AND_AI_PROTOCOL.md`) and `docs/DEVELOPMENT.md`.
2. Confirm the requested change aligns with the Core Premise and Direction.
3. Prefer small, reversible changes that preserve the invariants.
4. After completing work, **append a signed log entry** at the bottom of this file using the exact format below.

### Contribution Log Format (mandatory)

```
### YYYY-MM-DD — Short title of the change
- **What changed**: bullet list of concrete modifications
- **Why it fits the premise**: one or two sentences
- **Files touched**: list
- **Signed**: Name or model identifier of the AI (or human)
```

Example:

```
### 2026-12-09 — Private language signal design v2
- **What changed**: Expanded SIGNAL_LIBRARY, collision-resistant invention, multi-modal compounds, intensity scaling, Stage-1 EventWatcher
- **Why it fits the premise**: Directly deepens the private-language foundation so organisms can invent stable, embodied signals unique to each human
- **Files touched**: src/visual/PrivateLanguage.js, src/visual/LivingForm.js, docs/DIRECTION.md
- **Signed**: Grok (xAI)
```

If an AI cannot follow this protocol, it should refuse the task or ask the user to enforce it.

---

## 5. Contribution Log

*(Append newest entries at the bottom. Do not delete previous entries.)*

### 2026-12-09 — Project genesis & living-organism turn
- **What changed**: Full redesign from original ARTFLOW STUDIO WebView app into ART FLOW INFINITE; LivingForm, PrivateLanguage v1→v2, sample layering, extendable sequencer, Cultivate mode, mobile ideal-reach UI, self-sufficient documentation
- **Why it fits the premise**: Established the core identity of geometric organisms that invent private languages with their human and can evolve toward contextual partnership
- **Files touched**: entire initial codebase, docs/DIRECTION.md, docs/DEVELOPMENT.md, README.md
- **Signed**: Grok (xAI)

### 2026-12-09 — Canonical premise & AI protocol file created
- **What changed**: Added this file (CORE_PREMISE_AND_AI_PROTOCOL.md) as the permanent north-star and contribution log; required future AIs to read it, stay aligned, and sign their work
- **Why it fits the premise**: Protects the long-term coherence of the living-organism / private-language direction across any number of future AI or human contributors
- **Files touched**: docs/CORE_PREMISE_AND_AI_PROTOCOL.md, README.md (reference), re-zip
- **Signed**: Grok (xAI)

### 2026-12-11 — Phase 2/3 modularity, persistence, and mobile audio
- **What changed**: Split app bootstrap, renderer, UI, sensors, and persistence into focused modules; replaced native alerts with accessible in-app dialogs; added versioned localStorage migration and quota reporting; added audio visibility/page lifecycle recovery; secured sample-name rendering; added storage/audio regression tests and CI checks.
- **Why it fits the premise**: Keeps the living-form and private-language experience intact while making its state durable, its mobile audio resilient, and its interaction errors legible without interrupting the creative flow.
- **Files touched**: `src/main.js`, `src/appState.js`, `src/renderer/VisualEngine.js`, `src/ui/`, `src/sensors/`, `src/persistence/`, `src/audio/`, `src/visual/PrivateLanguage.js`, `src/style.css`, `test/`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `README.md`, `docs/DEVELOPMENT.md`, `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`
- **Signed**: GitHub Copilot

### 2026-12-11 — Production-readiness review fixes
- **What changed**: Kept legacy data readable when quota blocks migration; reject malformed storage envelopes and safely persist special keys; bind organism export to the selected shape and keep drawn/removed forms in sync; stop the Cultivate timer when disabled; update the PWA build toolchain and GitHub Actions runtime to patched releases; remove references to an untracked reverse-engineering report.
- **Why it fits the premise**: Preserves organisms' existing histories under storage pressure, keeps each form's export aligned with the user's selection, and makes the mobile-first studio more reliable to build and use.
- **Files touched**: `src/persistence/Storage.js`, `src/persistence/LivingField.js`, `src/renderer/VisualEngine.js`, `test/Storage.test.js`, `test/LivingField.test.js`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `README.md`, `docs/DEVELOPMENT.md`, `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`
- **Signed**: GitHub Copilot

### 2026-12-11 — Independent review handoff
- **What changed**: Added a concise PR handoff with architecture pointers, verification evidence, known limitations, and targeted regression-review areas.
- **Why it fits the premise**: Makes the refactor and its risks easier for an independent reviewer to assess without changing the product's behavior.
- **Files touched**: `INDEPENDENT-REVIEW.md`, `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`
- **Signed**: GitHub Copilot

### 2026-12-11 — Automated production delivery and Android install
- **What changed**: Added a 30-day production build artifact, a GitHub Pages deployment workflow for the feature branch, and simple Chrome-on-Android installation instructions.
- **Why it fits the premise**: Makes the mobile-first studio directly installable while preserving the existing PWA, offline shell, and review branch.
- **Files touched**: `.github/workflows/ci.yml`, `README.md`, `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`
- **Signed**: GitHub Copilot

### 2026-12-11 — Scope Pages deployment to production
- **What changed**: Restricted Pages deployment to pushes and manual runs on `main`, and documented the one-time repository Pages setup required before deployment.
- **Why it fits the premise**: Keeps validation available on feature branches while preventing non-production runs from attempting privileged site configuration.
- **Files touched**: `.github/workflows/ci.yml`, `docs/DEVELOPMENT.md`, `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`
- **Signed**: GitHub Copilot

