# Living Systems Research & Implementation Framework

**Status:** Foundational research/architecture record  
**Product:** ART FLOW INFINITE  
**Branch:** `research/living-systems-framework`  
**Purpose:** Keep scientific principles, visual experiments, interaction concepts, and implementation decisions traceable from source to code and validation.

This document is a durable working record, not a claim that every proposed system already exists. Each item is labelled as an observed reference, research-backed technique, design hypothesis, or implemented capability. Update its status only when evidence or code supports the change.

## 1. Product-level premise

ArtFlow's companion is a persistent living geometric organism. Its particle field is its body, not a decorative effect placed around a separate avatar. The same underlying field may reorganize into expressive forms and functional interface modes—browser, phone dialer, launcher, media, information—while preserving the organism's identity, state, history, and private language.

The system must preserve these invariants:

- **Continuity:** the organism remains the same entity across morphs and application modes.
- **Embodiment:** geometry, movement, density, color, sound, and optional haptics express state.
- **Functionality:** visual particles may represent controls, but actual input, text, navigation, accessibility, and platform actions remain reliable functional interfaces.
- **Private meaning:** first-experience signal bindings remain stable for each organism–human pair; new rendering modes must not silently rewrite its lexicon.
- **Mobile-first operation:** quality adapts to device capability, thermal state, battery, reduced-motion preference, and available graphics APIs.
- **Traceability:** research claims, hypotheses, implementation decisions, tests, and code paths remain linked.

## 2. Existing project anchors to preserve

Before changing code, maintain alignment with `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`, `docs/DEVELOPMENT.md`, and `docs/DIRECTION.md`.

Current architectural anchors include:

- `LivingForm`: organism identity, energy, mood, memory, autonomy, and lifecycle.
- `PrivateLanguage`: stable embodied signal invention and event watching.
- `main.js`: application bootstrap, rendering, UI wiring, and audio integration.
- Three.js: current 3D rendering foundation.
- Particle Harmonic Node: luminous nucleus, exactly four cardinal rays, and two open opposing crescents; preserve its canonical geometry and its breathing, torsion, recirculation, and 3D interpretations.
- Living Particle Choreographer: coordinated particle identities, target positions, trajectories, physics, color, and timed motion. Earlier experiment concepts include a bucket pouring and splashing water, with coordinated rotation and color change.

Do not replace `LivingForm` or the existing renderer wholesale. Introduce adapters and incremental capabilities so current organisms, saves, and behavior remain compatible.

## 3. Research register

Each source below supports a technique or design space. It does not prove that ArtFlow's complete proposed experience has already been demonstrated.

| ID | Source / field | Research takeaway | ArtFlow application | Status |
|---|---|---|---|---|
| R-001 | Coelho & Zigelbaum, *Shape-Changing Interfaces* (2010/2011) | Transformable interfaces need a vocabulary of shape, topology, texture, and permeability changes—not arbitrary morphs. | Define a small, learnable morphology vocabulary for browser, dialer, launcher, and companion expressions. | Research-backed |
| R-002 | Piao et al., *Lightweight particle-based real-time fluid simulation for mobile environment* (2017) | Particle fluid methods can be adapted for mobile; neighbor grouping and simplified SPH reduce computation. | Use bounded neighbor sets, simplified local interactions, and quality tiers; benchmark on actual target phones. | Research-backed; device validation required |
| R-003 | Mikeš, *Real-time Water Simulation with Wave Particles on the GPU* (2015) | Wave-particle methods model propagation and interaction with boundaries and objects. | Build traveling ripples, reflections, interference, and touch-driven disturbances in the organism mesh. | Research-backed |
| R-004 | Liu, Kayar & Perlin, *A GPU-based hydrodynamic simulator with boid interactions* (2024) | Particle-fluid environments can be coupled with agent/boid navigation and GPU computation. | Explore hybrid fluid + swarm choreography for coordinated tendrils and expressive particle groups. | Research-backed; adapt selectively |
| R-005 | Morphino (Qamar et al., 2020) | Nature-inspired morphing mechanisms can be used as a design vocabulary for shape-changing interfaces. | Create a morphology library with recognizable transformations and interaction affordances. | Research-backed |
| R-006 | Gray–Scott reaction-diffusion / Three.js example | Local reaction-diffusion rules can generate organic pattern formation; GPU implementations can run interactively. | Use as an optional surface-pattern and membrane-texture system, not as a substitute for particle motion. | Technique candidate; prototype required |
| R-007 | Three.js WebGPURenderer documentation | WebGPU offers a newer rendering/compute path with WebGL 2 fallback in the documented renderer. | Evaluate WebGPU as an optional backend while preserving WebGL2/device compatibility. | Platform option; feature-detect and benchmark |
| R-008 | Telegram loading-video mesh reference (user observation) | User observed a dancing coaching/particle mesh overlay while Telegram videos load; its wave movement is the desired visual-motion reference. | Capture a reference clip or screenshots and extract motion qualities: wave speed, coherence, density, phase, damping, and local particle relationships. | User-observed reference; exact clip not yet archived |
| R-009 | Earlier Living Particle Choreographer experiment | Particle objects can coordinate into recognizable animated images/actions, including pouring and splashing water, with synchronized motion, rotation, and color changes. | Generalize from one organism mesh to multi-agent particle choreography and scene-level target geometry. | Prior design exploration; verify implementation status |
| R-010 | Earlier LUMA / adaptive symbolic communication and Notice Ledger discussions | Companion communication should account for observed events, shared meaning, and continuity of learned signals. | Connect event observations and expression outcomes to the private-language system and an auditable notice/learning record. | Prior discussion recovered; exact original artifacts and definitions need source recovery |

### Primary references

- R-001: https://www.media.mit.edu/publications/shape-changing-interfaces/
- R-002: https://www.sciencedirect.com/science/article/pii/S1569190X17300850
- R-003: https://old.cescg.org/CESCG-2015/papers/Mikes-Real-time_Water_Simulation_with_Wave_Particles_on_the_GPU.pdf
- R-004: https://www.sciencedirect.com/science/article/pii/S0167819123000686
- R-005: https://orca.cardiff.ac.uk/id/eprint/132124/
- R-006: https://github.com/colejd/Reaction-Diffusion-ThreeJS
- R-007: https://threejs.org/manual/pages/webgpurenderer
- R-008: Exact Telegram clip/video URL not yet identified; do not substitute a similar animation and call it the same source.
- R-009/R-010: Recover original notes or media links when available; until then preserve only the recovered summaries above.

## 4. Proposed runtime architecture

Keep these as separable responsibilities with explicit contracts. They may initially be small modules; avoid building a framework larger than the working product needs.

### 4.1 Organism identity and state
The existing `LivingForm` remains the authority for stable organism identity, lifecycle, energy, mood, memory, lineage, and private-language ownership. New visual systems consume state snapshots and emit observations/events; they do not own or recreate organism identity.

### 4.2 Particle Field
Owns stable particle IDs, positions, velocities, neighbor relationships, density, and render attributes. Supports deterministic seeds and bounded particle budgets. A particle may have a role (membrane, nucleus halo, tendril, interface affordance, scene actor) while retaining identity across transitions where appropriate.

### 4.3 Wave Engine
Produces traveling disturbances and local coupling. Initial model should be deliberately inexpensive: bounded neighbor interactions, damped wave propagation, and controlled external impulses. More expensive SPH or GPU fluid methods remain optional experiments until performance and visual value are proven.

### 4.4 Morphology Engine
Defines named, testable target forms and transitions between them. Initial vocabulary:
- resting body / breathing membrane
- expanding field / ripple
- nucleus + four cardinal rays + two open crescents
- tendril / branching expression
- clustered app launcher
- browser navigation/content layout
- dialer keypad/contact layout
- media and information layouts

Transitions must preserve identity and support interruption, reversal, and reduced-motion alternatives.

### 4.5 Choreography Engine
Maps a scene or action into particle targets, paths, timing, orientation, and color. Supports deterministic playback and event-driven variation. The pouring-water example becomes an acceptance scene: source stream, falling/splashing particles, radial propagation, settling, and color evolution.

### 4.6 Interface Mode Adapters
Each mode provides semantic layout, content, and action contracts. The particle renderer visualizes the mode; it does not replace semantic controls. Use real accessible controls and text entry as the interaction source of truth, with particle geometry as the expressive spatial presentation. Browser and dialer modes must use approved platform/browser capabilities and explicit user actions.

### 4.7 Renderer Adapter
Consume field snapshots and render with the existing Three.js scene. Start with instanced points/meshes and shader-driven attributes where appropriate. Keep rendering separate from simulation so CPU, WebGL2, and future WebGPU paths can share the same state model.

### 4.8 Companion and private-language bridge
Translate validated state/events into embodied expressions. Do not infer user intent from visual motion alone. Record event provenance, intensity, chosen expression, and outcome separately from the permanent private-language binding.

## 5. Research-to-code record format

For every new source or experiment, add a record containing:

1. **Source:** exact title, author/creator, URL, date, timestamp/page/section.
2. **Observation:** what is visibly or explicitly demonstrated.
3. **Principle:** the underlying scientific or interaction mechanism.
4. **Confidence:** established finding, source claim, observed behavior, hypothesis, or design proposal.
5. **ArtFlow translation:** the specific capability we intend to adapt.
6. **Code destination:** module(s), interfaces, and affected persistence formats.
7. **Experiment:** smallest prototype that could validate the idea.
8. **Acceptance criteria:** measurable visual, functional, performance, accessibility, and persistence outcomes.
9. **Decision:** adopt, adapt, defer, or reject, with reason.
10. **Lineage:** link the resulting implementation, tests, pull request, and later revisions back to the research record.

Never turn an unverified idea into a factual claim. Never silently remove a foundational principle; record a superseding decision and why.

## 6. Implementation sequence

### Phase 0 — Baseline and compatibility
- Inspect the current renderer, shape factory, LivingForm lifecycle, persistence, and tests before editing.
- Record existing behavior and establish a reproducible build baseline.
- Do not break organism IDs, saved JSON, private-language storage keys, or current interaction flows.

### Phase 1 — Particle field foundation
- Add a small deterministic particle-field model independent of rendering.
- Define particle IDs, positions, velocities, attributes, and neighbor strategy.
- Add unit tests for deterministic initialization, bounded updates, stable IDs, and serialization if persistence is introduced.
- Render a basic field through a Three.js adapter without replacing existing LivingForm geometry.

### Phase 2 — Wave behavior
- Add damped propagation and user/touch impulses.
- Add tests for propagation, damping, bounded values, and deterministic replay.
- Compare a few parameter sets on target Android hardware; do not assume desktop performance transfers to phones.

### Phase 3 — Morphology and choreography
- Implement reversible transitions between the canonical harmonic node, breathing body, field, and tendrils.
- Add the pouring/splashing choreography as a repeatable benchmark scene.
- Validate interruption, pause/resume, reduced-motion, and stable organism identity.

### Phase 4 — Functional interface modes
- Prototype one mode at a time, beginning with a compact dialer or launcher surface.
- Keep semantic controls, text, focus, accessibility, and platform actions real and testable.
- Add browser mode only after navigation, address entry, history, tabs, and security boundaries are defined.

### Phase 5 — Companion learning and communication
- Connect state/events to private-language expression without rewriting established bindings.
- Recover and formalize LUMA and Notice Ledger source definitions before treating their details as implementation requirements.
- Add explicit provenance and user controls for any external sensing.

### Phase 6 — Adaptive performance and polish
- Establish device tiers based on measured frame time, memory, thermal behavior, and battery impact.
- Reduce particle count, simulation frequency, and post-processing under load.
- Respect reduced-motion and visibility/background lifecycle.
- Evaluate WebGPU only as an optional path with a proven fallback.

## 7. Initial acceptance criteria

- Existing build and existing organism/persistence behavior remain intact.
- Particle field initialization is deterministic under a fixed seed.
- Wave impulses propagate to neighbors, decay, and remain bounded.
- Morphology transitions are reversible and do not replace organism identity.
- Particle choreography can reproduce the water-pour/splash benchmark deterministically.
- UI modes expose real, accessible controls; particle visuals are not the sole input path.
- Performance is measured on target Android devices at defined particle counts; no unmeasured FPS claims.
- Private-language mappings remain stable through rendering and mode transitions.
- Every adopted research principle has a source record, code destination, and test/validation link.

## 8. Open research questions

- What exact Telegram clip and what does the user mean by “coaching mesh”? Capture the source before tuning to it.
- Which wave model best matches the desired mesh: analytic traveling waves, spring/mesh coupling, wave particles, or a hybrid?
- How much topology change is useful before the companion loses perceptual continuity?
- Which interface elements should be spatial particle affordances and which should remain conventional semantic controls?
- What is the best low-power simulation cadence when the companion is idle or the phone is charging?
- How should LUMA and the Notice Ledger be represented in the current repository without duplicating or contradicting PrivateLanguage?

## 9. Change discipline

- This framework is a guide, not permission to rewrite the application in one pass.
- Prefer small, reversible, test-backed changes.
- Update this document when a source is added, a decision changes, or an implementation reaches a meaningful milestone.
- Record actual code changes and test results; do not claim work that has not been run.
- Preserve the project's core premise and append a signed contribution entry to `docs/CORE_PREMISE_AND_AI_PROTOCOL.md` for each meaningful implementation/documentation change.
