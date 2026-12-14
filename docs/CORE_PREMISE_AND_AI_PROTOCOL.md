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



### 2026-12-11 — Repair Android Capacitor synchronization in CI
- **What changed**: Updated the Android artifact workflow to invoke the Capacitor CLI installed by the repository's locked npm dependencies instead of an isolated temporary CLI package; this ensures the CLI resolves the local `@capacitor/android` platform package installed by `npm ci`.
- **Why it fits the premise**: Restores a reliable, repeatable Android packaging path without changing the living-organism experience or introducing runtime dependencies.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-11 — Make Capacitor CI invocation explicit
- **What changed**: Updated the Android workflow to invoke `./node_modules/.bin/cap sync android` directly. The first local-CLI invocation via `npm exec -- cap` was not resolved by npm in the runner; direct invocation avoids package-exec ambiguity and uses the binary installed by the lockfile.
- **Why it fits the premise**: Keeps Android packaging deterministic and does not alter organism behavior, private-language semantics, or user data.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-11 — Add explicit Android CI prerequisite diagnostic
- **What changed**: Added an executable check for the project-local Capacitor CLI before Android synchronization, with a clear GitHub Actions error if the locked dependency installation did not provide it.
- **Why it fits the premise**: Improves build reliability and diagnosis without changing the app experience or its core design invariants.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-11 — Install development dependencies in Android CI
- **What changed**: Made the artifact workflow explicitly run `npm ci --include=dev` so the locally declared Capacitor CLI development dependency is installed even when the runner environment requests production-only dependencies.
- **Why it fits the premise**: Ensures the native packaging toolchain is reproducible in CI while keeping development tooling out of the shipped application bundle.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-12 — Make Android CI install and verify Capacitor CLI; preserve API 37
- **What changed**: Added an explicit project-local Capacitor CLI installation and dependency verification after the locked install; updated Android CI to provision API 37 and restored compileSdkVersion/targetSdkVersion to 37.
- **Why it fits the premise**: Repairs the native packaging pipeline without changing organism behavior, private-language semantics, or stored user data; preserves the project's existing Android target instead of downgrading it to make CI pass.
- **Files touched**: .github/workflows/build-artifact.yml, android/variables.gradle, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)



### 2026-12-12 — Install the complete Capacitor runtime toolchain in Android CI
- **What changed**: Updated the Android artifact workflow to explicitly install the pinned Capacitor core, Android platform, and CLI packages together, then verify both the CLI executable and Android platform directory before synchronization.
- **Why it fits the premise**: Makes native packaging deterministic while preserving Android API 37 and leaving organism behavior, private-language semantics, and user data unchanged.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-12 — Keep API 37 target while using available compile platform
- **What changed**: The CI SDK repository did not publish `platforms;android-37` or Build Tools 37.0.0 at validation time. The workflow now provisions the available Android 36 platform and Build Tools 36.0.0, while the app retains targetSdkVersion 37. This will be verified by the Android Gradle build.
- **Why it fits the premise**: Avoids an unavailable SDK dependency and preserves the intended Android 17 target behavior without changing the organism experience or user data.
- **Files touched**: .github/workflows/build-artifact.yml, android/variables.gradle, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-12 — Align Android compile SDK with dependency metadata
- **What changed**: Restored compileSdkVersion 37 and configured CI to install Android API 37 while retaining Build Tools 36.0.0; the prior APK attempt showed androidx.core 1.19.1 requires compile SDK 37 or later.
- **Why it fits the premise**: Aligns the build toolchain with the app's declared Android dependency requirements without changing runtime behavior, private-language semantics, or user data.
- **Files touched**: .github/workflows/build-artifact.yml, android/variables.gradle, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)


### 2026-12-12 — Use the SDK package available to CI
- **What changed**: Changed the Android artifact workflow and Android variables to the published API 36 compile and target SDK. The failed run confirmed that the SDK repository did not provide `platforms;android-37`, so CI could not install or build with API 37.
- **Why it fits the premise**: Removes the unavailable SDK prerequisite while keeping native packaging reproducible and leaving organism behavior, private-language semantics, and user data unchanged.
- **Files touched**: .github/workflows/build-artifact.yml, android/variables.gradle, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GitHub Copilot


### 2026-12-12 — Keep Android API 37 target with API 36 compile SDK
- **What changed**: Kept the hosted runner on its available Android API 36 platform and Build Tools 36.0.0, restored targetSdkVersion 37, and pinned AndroidX Core to 1.17.0. AndroidX Core 1.18.0 raises compileSdk to API 36.1, while 1.17.0 predates that increase. Added an explicit CI preflight for the selected platform and build-tools directories.
- **Why it fits the premise**: Preserves the intended Android 17 target behavior while using a reproducible SDK package available to CI; does not change the living-organism experience, private-language semantics, or user data.
- **Files touched**: android/variables.gradle, .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: ChatGPT (GPT-6)
