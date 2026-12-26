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


## 10. Deep-research synthesis and design decisions (2026-12-25)

### 10.1 Evidence-backed findings

- **Shape change is a design vocabulary, not merely an animation.** Coelho and Zigelbaum's survey frames shape-changing interfaces through dynamic material properties and a soft-mechanical alphabet; the work discusses changes in topology, texture, and permeability. Morphino (Qamar et al., DIS 2020) translates nature-inspired morphing mechanisms into a toolkit for ideation. ArtFlow should therefore define recognizable, learnable transformations with explicit affordances, not arbitrary particle dissolves.
- **Mobile fluid simulation needs locality and bounded work.** Piao et al. (2017) describe a lightweight SPH-based fluid approach for mobile and reduce computation by grouping nearby particles. This supports spatially bounded neighbor interactions as a candidate, but does not establish a safe particle budget for ArtFlow devices.
- **Wave-particle methods are relevant to the Telegram mesh reference.** Mikeš (2015) describes interactive wave propagation using wave particles and GPU implementation. The transferable concept is traveling disturbances and boundary interaction; it does not establish that the Telegram animation uses the same algorithm.
- **Fluid and agent motion can be coupled.** Liu, Kayar, and Perlin (2024) combine GPU SPH fluid particles with boid agents and reconstruct a surface from particle attributes. This is a research direction for coordinated tendrils and swarm-like movement, not a recommendation to port their DirectX implementation into a browser app.
- **Reaction-diffusion is a separate pattern-forming process.** Gray–Scott implementations can generate organic textures and spots from local reaction rules. Treat this as a membrane/surface pattern layer, not as the core particle motion or organism identity.
- **Renderer modernization has a migration cost.** Three.js documents WebGPURenderer with a WebGL 2 fallback, but also documents experimental status and incompatibilities for some legacy ShaderMaterial/EffectComposer workflows. Keep the existing renderer stable; benchmark and prototype a backend adapter before adopting WebGPU.
- **Animation must remain controllable and efficient.** W3C's 2026 Web Sustainability Guidelines draft recommends using animation where it supports understanding, limiting resource impact, and allowing users to control moving content. ArtFlow should provide pause/quiet states and reduced-motion behavior, while keeping the organism's state understandable without constant motion.

### 10.2 Product-design synthesis

The central design problem is **continuity across transformation**: users should recognize the same companion when its particle body becomes a browser, dialer, launcher, media surface, or information view.

Use these design rules:

1. **Stable identity anchors:** preserve the nucleus signature, color relationships, motion character, and selected particle traits across modes. The canonical Particle Harmonic Node remains intact.
2. **Mode-specific topology:** browser, dialer, launcher, media, and information modes may have different spatial layouts, but they are expressions of one organism, not unrelated app skins.
3. **Semantic controls remain real:** every particle-rendered control must map to a semantic, accessible control with labels, focus, keyboard/switch support where relevant, and a dependable hit target. Never make particles the only way to enter text, dial, navigate, or activate a critical action.
4. **Progressive disclosure:** begin with the organism's familiar body; reveal dense interface structures only when the task requires them. Return to the resting morphology without losing app state.
5. **Predictable transformation grammar:** each mode has an identifiable entry cue, transition, stable interaction state, exit/reversal gesture, and cancellation behavior. Avoid motion that hides the current task or moves controls under the user's finger.
6. **Direct manipulation with safe boundaries:** touch can create local disturbances, pull/cluster particles, or select a semantic region; consequential actions (calling, sending, purchasing, permissions) require explicit confirmation or normal platform safeguards.
7. **Graceful motion alternatives:** reduced-motion mode uses crossfades or immediate layout changes; pause and quiet modes preserve current information and controls.
8. **Power-aware presence:** idle animation should be low-frequency and bounded; suspend or reduce work when hidden, backgrounded, battery-constrained, or thermally stressed. Do not promise background evolution unless platform lifecycle behavior supports it.
9. **The organism communicates, not decorates:** motion, density, color, and shape may express mood/state, but the private lexicon is authoritative for learned meaning. New visual modes must not silently alter existing event-to-signal bindings.
10. **No forced zero-chrome dogma:** keep conventional UI available as a clear fallback. Minimal chrome is an aesthetic direction, not a reason to compromise discoverability, accessibility, or task completion.

### 10.3 Repository baseline audit (read-only)

Audited `docs/CORE_PREMISE_AND_AI_PROTOCOL.md`, `docs/DEVELOPMENT.md`, `docs/DIRECTION.md`, `package.json`, and `src/visual/LivingForm.js` on `main`.

Observed facts:
- The product premise explicitly makes geometry the organism's body, sound/haptics its voice, and its private lexicon the shared meaning.
- Development documentation identifies `LivingForm` and `PrivateLanguage` as core modules and records localStorage persistence keys for the living field and per-organism lexicon.
- `LivingForm` currently owns a Three.js mesh reference and updates energy, mood, memory, rotation, tremor, orbit, breathing scale, and drift in `tick()`. The inspected file does not implement a dedicated particle field, neighbor graph, wave solver, morphology transition engine, or interface-mode adapter.
- The current `tick()` includes random mood/tremor behavior; deterministic simulation will require seeded inputs or isolated deterministic subsystems rather than assuming the current lifecycle is reproducible.
- `package.json` currently declares Three.js `^0.172.0`, Vite, and the PWA plugin. The documented architecture is client-side and does not include a server dependency.

This is a bounded file audit, not a full repository test/build audit. No production code was changed in this research pass.

### 10.4 Proposed architecture contracts

Keep the first implementation deliberately small and testable:

- `OrganismState`: existing `LivingForm` remains the identity/state authority. Visual systems receive immutable per-frame snapshots and return observations; they must not recreate identity or write private-language bindings.
- `ParticleField`: deterministic seeded particle records with stable IDs, position, velocity, role, and bounded neighbor lookup. First prototype can use a 2D/2.5D sheet before full volumetric simulation.
- `WaveField`: damped traveling impulses over a bounded neighbor graph. Touch input injects an impulse; wave output influences particle displacement but does not directly mutate organism memory.
- `MorphologyLibrary`: named target configurations with entry/exit rules, transition duration, cancellation, and reduced-motion alternatives. Each morphology includes a semantic layout contract.
- `Choreography`: maps time-based scene events to target trajectories and color/size envelopes; deterministic seed and timeline enable replay.
- `InterfaceAdapters`: provide semantic content/actions for browser, dialer, launcher, media, and information modes. The visual renderer decorates and spatially organizes those controls; it is not the sole control implementation.
- `RendererAdapter`: isolates simulation state from Three.js rendering. Existing WebGL renderer remains the baseline until a separately measured WebGPU prototype demonstrates a net benefit.

### 10.5 First experiment plan and acceptance checks

**Experiment A — Telegram-inspired wave sheet**
- Build a deterministic, low-count particle sheet with visible neighbor links and one or more damped traveling impulses.
- Measure frame time at several particle counts on the target Android device; record device/browser, DPR, canvas size, and thermal/battery conditions.
- Acceptance: fixed seed reproduces the same initial state; impulse spreads to neighbors, decays, and remains numerically bounded; no NaN/Infinity; reduced-motion can stop or simplify motion; touch target remains responsive.

**Experiment B — identity-preserving morphology**
- Morph the same particle IDs between resting body, wave sheet, canonical harmonic node, and one functional layout prototype.
- Acceptance: organism ID and private-language storage key remain unchanged; transition can reverse/cancel; no duplicate organism or lost app state; canonical harmonic-node geometry remains recognizable.

**Experiment C — one functional mode**
- Prototype a dialer-like layout first because its keypad and call action provide clear semantic and safety boundaries. Use real buttons and accessible labels; do not initiate calls automatically.
- Acceptance: every visible key maps to a real control; text entry works without particle precision; call action requires explicit user action; the mode can collapse back to the companion without losing typed state unexpectedly.

Do not begin browser-mode implementation until address entry, origin/security indicators, history, tabs, downloads, permissions, and safe external navigation are specified.

### 10.6 Research confidence labels

Use these labels consistently:
- **Verified source finding:** explicitly supported by a cited paper or official technical documentation.
- **Observed reference:** user-provided or directly captured visual behavior; underlying mechanism may be unknown.
- **ArtFlow design decision:** product choice derived from research and user direction.
- **Hypothesis:** plausible behavior requiring a prototype.
- **Implemented and tested:** code exists and named tests/build checks passed in the recorded environment.

The Telegram mesh remains an **observed reference** until its exact video or screenshot is archived. Do not claim its internal algorithm is known.

### 10.7 References added or confirmed

- Coelho, M. and Zigelbaum, J. (2011). *Shape-changing interfaces*. Personal and Ubiquitous Computing. DOI: https://doi.org/10.1007/s00779-010-0311-y
- Qamar, I. P. S. et al. (2020). *Morphino: a nature-inspired tool for the design of shape-changing interfaces*. DIS 2020. DOI: https://doi.org/10.1145/3357236.3395453
- Piao, J.-C. et al. (2017). *Lightweight particle-based real-time fluid simulation for mobile environment*. Simulation Modelling Practice and Theory 77, 32–48. DOI: https://doi.org/10.1016/j.simpat.2017.05.003
- Mikeš, D. (2015). *Water Simulation using Wave Particles*. Czech Technical University thesis: https://dcgi.fel.cvut.cz/en/theses/2015/mikesda1/
- Liu, X., Kayar, G., and Perlin, K. (2024). *A GPU-based hydrodynamic simulator with boid interactions*. Parallel Computing 119, 103062. DOI: https://doi.org/10.1016/j.parco.2023.103062
- Gray–Scott reaction-diffusion implementation (illustrative code reference, not a peer-reviewed source): https://github.com/piellardj/reaction-diffusion-webgl
- Three.js. *WebGPURenderer*: https://threejs.org/manual/pages/webgpurenderer
- W3C. *Web Sustainability Guidelines (WSG), 2026 draft*: https://www.w3.org/TR/2026/DNOTE-web-sustainability-guidelines-20261208/

