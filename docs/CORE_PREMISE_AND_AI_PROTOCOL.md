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

1. **Particle-native interface — highest active development priority**
   The particle organism is the mechanical substrate and interactive interface, not a decorative background. Progress from semantic particle formations and shared touch physics to particle-rendered navigation, labels, controls, text, panels, and content. Keep stable action identity, large reliable hit regions, keyboard/screen-reader access, reduced-motion behavior, and one authoritative simulation/render loop.

2. **Deepen the private language**
   Richer, collision-resistant, multi-modal, intensity-scaled signals. Better invention logic. Clearer lived learning + optional hints.

3. **Strengthen the living organism**
   More nuanced energy/mood/memory dynamics. Cross-organism influence. Visible but non-intrusive state. Naming. Longer-term bonding metrics.

4. **Environmental nervous system (Stage 1 → 2)**
   Battery, light, orientation, motion, audio, neglect, time already present. Next: cleaner sensor fusion, explicit safety-oriented signals, hooks for Web Bluetooth / external gadgets.

5. **Cultivate & persistence**
   Reliable field save/restore. Background-friendly evolution. Simple “dream journal” of what changed while the user was away.

6. **Soft partner capabilities**
   “What are you noticing?” expressed first in private signals, then optional plain-language. Later: high-level observations from cameras or research APIs still translated into the organism’s dialect.

7. **Mobile-first craft**
   Majority-screen canvas, ideal-reach controls, excellent touch/sequencer feel, PWA + eventual clean native packaging.

8. **Shareable life**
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



### 2026-12-25 — Deterministic Living Particle Field foundation
- **What changed**: Added a renderer-agnostic deterministic particle lattice with stable particle IDs, bounded damped wave impulses, reusable typed-array integration storage, versioned snapshots, six regression tests, and a Node test command. Extended CI to execute tests before the production build and documented open-source comparison candidates.
- **Why it fits the premise**: Gives the organism's body a reproducible wave-capable particle substrate without replacing LivingForm, changing organism identity, or mutating permanent private-language bindings. Keeps rendering and simulation separable for later GPU acceleration.
- **Files touched**: src/visual/ParticleField.js, tests/ParticleField.test.js, package.json, .github/workflows/ci.yml, docs/PARTICLE_FIELD_PHASE1.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-26 — Machine-readable particle capability registry
- **What changed**: Added a runtime capability registry that reports morphology families, template-declared capabilities, feature addresses, size tiers, ports, roles, and rendering contracts. It explicitly distinguishes generic swarm/template support from the three currently implemented Three.js body adapters and from production-scene integration. Added custom-family registry coverage tests and implementation-boundary documentation.
- **Why it fits the premise**: Makes the organism's configurable body vocabulary discoverable by future authoring and rendering systems while preventing declared capabilities from being mistaken for finished visual implementations. Preserves LivingForm identity and transform ownership.
- **Files touched**: src/visual/ParticleCapabilityRegistry.js, tests/ParticleCapabilityRegistry.test.js, docs/PARTICLE_CAPABILITY_REGISTRY.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-26 — Concrete geometry adapters for all built-in morphologies
- **What changed**: Added feature-channel BufferGeometry generators for nucleus, facet, filament, membrane, vortex, droplet, and glyph, completing concrete geometry generation for all ten built-in families. Extended the detachable Three.js body adapter and capability registry to report all ten built-ins as geometry/object-adapter supported. Added family-wide geometry and renderer regression tests; corrected filament palette sampling to progress along strand length.
- **Why it fits the premise**: The same particle architecture now has a concrete visual body path for every built-in morphology, rather than treating seven families as vocabulary-only contracts. Feature channels remain explicit, and custom families still require their own validated adapter.
- **Files touched**: src/visual/ParticleBodyGeometry.js, src/visual/ParticleBodyRenderer.js, src/visual/ParticleCapabilityRegistry.js, tests/ParticleBodyGeometry.test.js, tests/ParticleBodyRenderer.test.js, tests/ParticleCapabilityRegistry.test.js, docs/PARTICLE_CAPABILITY_REGISTRY.md, docs/PARTICLE_SYSTEM_SPECIFICATION.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-26 — Facet-level face and edge addressing
- **What changed**: Added bounded stable face and edge feature addresses for facet subdivisions, with separate GPU-facing face and edge buffers and renderer support for both. The default detail level now exposes independently colorable triangular faces and their three edge channels; subdivision is capped to keep feature counts bounded. Updated the visual lab and regression coverage.
- **Why it fits the premise**: Extends the user's independently addressable body-region principle from triangle tips and sphere/line regions to crystalline facets, while preserving a bounded feature budget.
- **Files touched**: src/visual/ParticleSystemSpec.js, src/visual/ParticleSwarmController.js, src/visual/ParticleBodyGeometry.js, src/visual/ParticleBodyRenderer.js, src/visual/ParticleCapabilityRegistry.js, experiments/particle-morphology-harness.js, tests/ParticleSystemSpec.test.js, tests/ParticleBodyGeometry.test.js, tests/ParticleBodyRenderer.test.js, docs/PARTICLE_SYSTEM_SPECIFICATION.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-26 — Opt-in swarm-to-scene renderer bridge
- **What changed**: Added ParticleSwarmRenderer, which creates bounded per-particle Three.js body objects, binds controller positions/scales/rotations into the scene graph, refreshes color/alpha/emission GPU attributes in place, and recomputes compatible local-neighbor links with bounded steering at configurable cadences. Wired VisualEngine.attachParticleSwarm() / detachParticleSwarm() into the existing production render loop and exposed an explicit opt-in window.__artflow creation/attachment API.
- **Ownership**: The bridge owns its child group, generated geometries, and materials only. It does not own the VisualEngine root or ParticleSwarmController and does not alter LivingForm IDs, transforms, persistence, or private-language state.
- **Safety budgets**: Defaults cap a bridge at 128 particles and 100,000 geometry vertices; constructor options are validated and partial allocations are disposed on failure.
- **Validation**: GitHub Actions passed 97 tests and the Vite production build on the API/registry integration commit. The added all-ten-family bridge test and visible toolbox toggle are being validated on the current head. Device GPU, frame-time, thermal, and battery performance remain unverified.
- **Files touched**: src/visual/ParticleSwarmRenderer.js, src/visual/ParticleCapabilityRegistry.js, src/main.js, tests/ParticleSwarmRenderer.test.js, tests/ParticleCapabilityRegistry.test.js, docs/PARTICLE_CAPABILITY_REGISTRY.md, docs/PARTICLE_SYSTEM_SPECIFICATION.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Particle-native interface and shared touch mechanics
- **What changed**: Established a semantic particle-interface model, a batched glyph-particle overlay sharing the production Three.js renderer and frame loop, DOM-backed accessible action identities, and transient touch displacement that recovers independently while swarm formations continue toward their targets. Began converting primary controls and live status text into particle formations.
- **Why it fits the premise**: Makes particles the visible interface material while preserving the organism's canonical state, action meaning, and accessible interaction paths. The renderer remains a projection; it does not become a second source of identity or a second animation owner.
- **Files touched**: src/visual/ParticleInterface.js, src/visual/ParticleSwarmController.js, src/visual/ParticleSwarmRenderer.js, src/main.js, src/style.css, tests/ParticleInterface.test.js, tests/ParticleSwarmController.test.js, tests/ParticleSwarmRenderer.test.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Particle-native keyboard focus feedback
- **What changed**: Added semantic focus state to the particle interface model and rendered the focused control's full hit boundary as particles. Focus and blur remain native DOM events; the particle layer visualizes the focus region without requiring focus on individual particles.
- **Why it fits the premise**: Extends particle-native interaction to keyboard navigation while preserving familiar focus behavior and accessible control semantics.
- **Files touched**: src/visual/ParticleInterface.js, tests/ParticleInterface.test.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Expand particle-native coverage across the application shell
- **What changed**: Extended semantic registration to visible text leaves, buttons, links, tools, track/sample actions, and sequencer cells; added particle outlines/markers for control regions; added keyboard activation semantics for non-native clickable controls; batched model updates and stale-node cleanup to keep dynamic UI registration bounded.
- **Why it fits the premise**: Moves particle rendering from a handful of primary labels toward the full application shell while preserving action routing, reliable regions, and accessible native fallbacks.
- **Files touched**: src/visual/ParticleInterface.js, src/main.js, tests/ParticleInterface.test.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Particle-native application-region boundaries
- **What changed**: Added particle outlines for the stage, toolbox, control rack, sequencer, header, and footer while preserving their existing native landmark semantics. Restricted spatial action hit-testing to interactive controls so text and panel regions cannot intercept actions.
- **Why it fits the premise**: Extends particle construction from glyphs and button boundaries to the major spatial regions of the application without changing their semantic ownership.
- **Files touched**: src/visual/ParticleInterface.js, src/main.js, tests/ParticleInterface.test.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Reactive particle control states
- **What changed**: Particle surface rendering now observes active, selected, pressed, and checked states and changes boundary intensity and marker size within the same batched point field. Class, style, visibility, and ARIA state mutations refresh the particle projection.
- **Why it fits the premise**: The particle interface now communicates not only labels and spatial boundaries but also live control state, without introducing a parallel state engine or render loop.
- **Files touched**: src/visual/ParticleInterface.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Attributed research and community co-sourcing infrastructure
- **What changed**: Added a reproducible particle-interface experiment protocol, expanded the attributed formation-control survey record, and added GitHub issue forms for research proposals and bounded implementation contributions.
- **Why it fits the premise**: Allows independent contributors to extend particle mechanics and interface coverage while preserving source attribution, falsifiable hypotheses, controlled baselines, accessibility checks, and a shared renderer/controller architecture.
- **Files touched**: docs/PARTICLE_INTERFACE_EXPERIMENT_PROTOCOL.md, docs/PARTICLE_NATIVE_INTERFACE.md, .github/ISSUE_TEMPLATE/particle-research-proposal.yml, .github/ISSUE_TEMPLATE/particle-native-implementation.yml, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Front-page priority alignment
- **What changed**: Reworked the README opening to put the particle-native interface first, linked the architecture and experiment protocol, surfaced community issue forms, and updated the project map.
- **Why it fits the premise**: Makes the organism-as-interface direction the first instruction for new contributors and future development sessions.
- **Files touched**: README.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Keep particle regions synchronized with UI transitions
- **What changed**: Added a single delegated transition-end refresh hook so panel and region particle boundaries resample after CSS transitions complete, including opacity/transform changes that do not trigger ResizeObserver.
- **Why it fits the premise**: Keeps the particle representation aligned with the visible interface without polling, adding a frame loop, or creating a second renderer.
- **Files touched**: src/visual/ParticleInterface.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Record the remaining shared-population integration milestone
- **What changed**: Documented that the interface glyphs currently use a dedicated controller instance, corrected the particle budget, and made consolidation of interface and organism groups into one VisualEngine-owned population the first next-stage acceptance criterion.
- **Why it fits the premise**: Keeps the single shared population requirement explicit and prevents the current incremental interface renderer from being mistaken for the final unified organism architecture.
- **Files touched**: docs/PARTICLE_NATIVE_INTERFACE.md, README.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-29 — Scope transition refreshes to semantic interface regions
- **What changed**: Filtered delegated transition-end refreshes through the stable particle-interface registry so unrelated page transitions do not trigger full glyph resampling.
- **Why it fits the premise**: Keeps the particle overlay synchronized with its own semantic regions while limiting unnecessary work and preserving one frame owner.
- **Files touched**: src/visual/ParticleInterface.js, docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)


### 2026-12-30 — Documentation whitespace cleanup for particle-native interface
- **What changed**: Removed trailing whitespace from the particle-native interface documentation and this contribution log so the repository whitespace check can run.
- **Why it fits the premise**: Keeps the particle-interface contribution reviewable and CI-clean without changing implementation behavior or architecture.
- **Files touched**: docs/PARTICLE_NATIVE_INTERFACE.md, docs/CORE_PREMISE_AND_AI_PROTOCOL.md
- **Signed**: GPT-6 (OpenAI)
