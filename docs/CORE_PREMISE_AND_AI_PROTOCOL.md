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


## 6. Unified Living-System Architecture — Governing Contract

The architectural identity is one living system with three inseparable dimensions, not three competing modes or products:

- **A — Living Companion (foundation / soul):** identity, personality, lived memory, private language, continuity, relationship and evolving behavior.
- **B — Living Environment (embodiment):** geometric presence, spatial interfaces, expressive movement, environmental events, interaction and creative exploration.
- **C — Intelligence System (capabilities):** intent understanding, reasoning, agents, tools, projects, research, coding, creative generation and automation.

A is the foundation, B is its embodiment, and C is its intelligence and capability architecture. The companion remains the stable subject; its environment is how it is present; its intelligence is how it understands and acts. They cooperate through shared contracts and must not be presented as three separate modes competing for attention.

### Seven cooperating layers

1. **Identity** — who the companion is; stable identity and organism relationships, grounded in existing LivingForms.
2. **Memory** — what the companion and human have explicitly established across projects and sessions. Project memory remains distinct from each organism's private lexicon.
3. **Intent** — what the human wants to accomplish, represented through a typed intent envelope.
4. **Reasoning** — how intent is understood, clarified and planned through an optional provider-neutral adapter.
5. **Orchestration** — which registered capabilities and specialized agents can be coordinated, and in what sequence.
6. **Embodiment** — how identity, state, questions, plans and outcomes are expressed through geometry, private language, sound, haptics and interaction.
7. **Agency** — what the system may do independently and what requires explicit human permission.

### Governing preservation and agency rules

- Preserve LivingForm identity/state, cultivation, serialization, restoration and export behavior.
- Preserve PrivateLanguage first-experience invention and frozen organism/human bindings. Never merge project memory with the private lexicon.
- Preserve EventWatcher's privacy boundaries. Environmental observations are not a conversation transcript and must not be automatically persisted as project memory.
- Keep providers and secrets out of client code; credentials belong behind trusted integrations.
- Show actual provider and capability availability. No placeholder chat, fake agent, simulated connection, or invented completed action.
- External, destructive, and privacy-sensitive actions require explicit permission before execution. Client-side approval flags are not a security boundary; connected services must enforce authorization server-side.
- Creative workspaces, including audio, are capabilities of the companion, not its identity.
- A/B/C are dimensions of one runtime and one relationship, not three top-level modes.

The new provider-neutral runtime contract is in src/companion/CompanionKernel.js. Its project memory key is separate from artflow-lang-<organismId>. This section extends the original north-star premise; it does not replace or supersede the original genesis, ordered direction of progress, or existing design invariants.

## 7. Contribution Log

*(Append newest entries at the bottom. Do not delete previous entries.)*

### 2026-12-09 — Project genesis & living-organism turn
- **What changed**: Full redesign from original ARTFLOW STUDIO WebView app into ART FLOW INFINITE; LivingForm, PrivateLanguage v1→v2, sample layering, extendable sequencer, Cultivate mode, mobile ideal-reach UI, self-sufficient documentation
- **Why it fits the premise**: Established the core identity of geometric organisms that invent private languages with their human and can evolve toward contextual partnership
- **Files touched**: entire initial codebase, docs/DIRECTION.md, docs/DEVELOPMENT.md, README.md
- **Signed**: Grok (xAI)

### 2026-12-09 — Canonical premise & AI protocol file created
- **What changed**: Added this file (CORE_PREMISE_AND_AI_PROTOCOL.md) as the permanent north-star and contribution log; required future AIs to read it, stay aligned, and sign their work
- **Why it fits the premise**: Protects the long-term coherence of the living-organism / private-language direction across any number of future AI or human contributors
- **Files touched**: docs/CORE_PREMISE_AND_AI_PROTOCOL.md, README.md, src/main.js, .github/workflows/build-artifact.yml (reference), re-zip
- **Signed**: Grok (xAI)



### 2026-12-12 — Mobile companion workspace direction and first shell pass
- **What changed**: Established the mobile companion workspace product contract; reframed the app title and intro around the living companion; added a mobile-first layout foundation with a stable thumb-zone form tray, on-demand full-width capability sheet, collapsed-by-default sequencer support, larger touch targets, safe-area handling, and reduced-motion support.
- **Why it fits the premise**: The living geometric organism and private-language relationship remain the identity. Audio and other creative tools remain available as capabilities rather than defining the home experience. The work preserves existing DOM IDs so current feature bindings can continue to operate.
- **Files touched**: docs/MOBILE_COMPANION_WORKSPACE.md, index.html, src/style.css, docs/CORE_PREMISE_AND_AI_PROTOCOL.md, README.md
- **Signed**: GPT-6 (OpenAI)

### 2026-12-12 — Pull-request Android artifact validation
- **What changed**: Enabled the existing read-only Android debug APK build workflow for pull requests targeting main, so mobile UI changes can produce a verifiable APK artifact before merge.
- **Why it fits the premise**: The mobile-first experience must be validated as an Android deliverable, not only as a web build. The workflow uses the existing debug build and artifact upload path without adding secrets or deployment permissions.
- **Files touched**: .github/workflows/build-artifact.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)

### 2026-12-12 — Direct visual scale controls
- **What changed**: Added explicit zoom-out, reset, and zoom-in controls over the visual stage and wired them to the Three.js camera with bounded zoom distance.
- **Why it fits the premise**: The companion's embodied visual presence must remain legible and directly controllable on a phone; scale should not depend on discovering a hidden gesture or shrinking surrounding controls.
- **Files touched**: index.html, src/style.css, src/main.js, docs/MOBILE_COMPANION_WORKSPACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)

### 2026-12-12 — Repair Android packaging in the companion workspace branch
- **What changed**: Resolved the PR Android workflow failure where npx could not locate the Capacitor CLI. Aligned package.json with the existing lockfile's Capacitor core, Android, and CLI dependencies; invoked the local CLI directly; adopted the previously validated API 36 / Build Tools 36.0.0 and Java 21 CI toolchain; added explicit package and output checks; aligned CI with Node 24 and npm ci.
- **Why it fits the premise**: The mobile-first redesign is only useful if the Android deliverable builds reproducibly. This repairs packaging without changing the living-companion model or user data.
- **Files touched**: package.json, .github/workflows/build-artifact.yml, .github/workflows/ci.yml, android/variables.gradle, android/gradle/wrapper/gradle-wrapper.properties, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-13 — Unified living-system architecture foundation
- **What changed**: Established A/B/C as inseparable dimensions of one companion; defined seven cooperating architectural layers and preservation/agency boundaries; added the provider-neutral CompanionKernel, explicit project memory store, capability registry and tests; connected environmental observations to the kernel without automatically persisting them.
- **Why it fits the premise**: The original living-organism and private-language foundation remains the companion's identity. Embodiment and intelligence now cooperate through one runtime while project continuity and permission-aware capabilities grow without becoming competing modes or a generic chatbot.
- **Files touched**: docs/CORE_PREMISE_AND_AI_PROTOCOL.md, docs/UNIFIED_LIVING_SYSTEM_ARCHITECTURE.md, docs/MOBILE_COMPANION_WORKSPACE.md, docs/DEVELOPMENT.md, src/companion/CompanionKernel.js, src/main.js, src/visual/PrivateLanguage.js, package.json, tests/companion-kernel.test.js
- **Signed**: GPT-6 (OpenAI)


### 2026-12-13 — Restore and persist the living organism field
- **What changed**: Ensured starter shapes are attached to LivingForm identities; restored serialized organisms into the live scene instead of only logging the saved count; persisted organism state when the app is backgrounded or unloaded, with guarded storage failure handling.
- **Why it fits the premise**: The companion's embodied identity and lived state must continue across sessions. Restoration preserves the existing organism IDs and each organism's independent private-language storage.
- **Files touched**: src/main.js
- **Signed**: GPT-6 (OpenAI)


### 2026-12-13 — Reconcile organism persistence roadmap with implementation
- **What changed**: Updated the development guide to describe field autosave and restoration in the live canvas, and separated completed restoration from still-planned organism import/export and storage hardening.
- **Why it fits the premise**: Keeps the documented continuity contract accurate while preserving the organism identity and private-language direction.
- **Files touched**: docs/DEVELOPMENT.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (OpenAI)


### 2026-12-13 — Keep organism lifecycle actions in sync
- **What changed**: Save the living field immediately after adding or deleting a shape, remove deleted organisms from the active field, and export the organism attached to the selected shape.
- **Why it fits the premise**: Embodiment, identity, and continuity remain aligned through ordinary workspace actions.
- **Files touched**: src/main.js, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: Codex (OpenAI)
