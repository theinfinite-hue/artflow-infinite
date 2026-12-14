# Codex Implementation Brief — Particle-Based Living Organism

**Status:** Owner-directed architecture and implementation brief  
**Parent proposal:** `docs/INFINI_LIGHT_LIVING_IDENTITY.md`  
**Purpose:** Establish a particle-and-void morphogenesis system as a primary embodiment path for ArtFlow Infinite's LivingForms.

## 1. Product intent — read before coding

The organism must not be reduced to a fixed 3D mesh with particles sprinkled over it. Nor should it become a generic particle cloud, screensaver, visualizer, or audio-reactive effect.

**The organism is a living, continuously generative spatial identity.** It may form itself from:
- individual luminous particles;
- connections, filaments and synchronized particle groups;
- the spaces, cavities, boundaries and negative volumes *between* particle groups;
- the relationship between occupied and unoccupied space;
- changing combinations of all of these.

The gaps are not leftover empty background. They are first-class compositional material. A cavity, channel, opening, tunnel, void, interval or negative-space silhouette may be as important to the organism's recognizable body as a particle or filament. Particle connectivity and particle absence together create form.

The system should allow the organism to discover and express forms without a finite library of predefined silhouettes. Its evolution is unbounded in possible combinations, but bounded by stable identity, validated parameters, performance budgets, safety policy and user agency.

**North-star:** one persistent organism identity; potentially endless manifestations.

## 2. Existing repository facts Codex must preserve

The current repository is a client-side Vite / Three.js application. `src/visual/LivingForm.js` currently owns organism identity and state (id, type, born, age, energy, mood, compact memory, lineage, colors, scale, autonomy and interaction time), ticks state, updates a mesh, and serializes organism data. `src/visual/PrivateLanguage.js` owns organism-specific event-to-signal bindings and a visual/haptic signal vocabulary. `src/main.js` is the large application hub and currently creates/updates the scene.

Treat those as verified starting points, not a license to rewrite the app hub. Inspect the current branch and all applicable repository instructions before implementation. The visual renderer is a projection of organism state; it must never become the authority for identity, memory or language.

Do not remove the existing mesh renderer as the first move. The particle organism should initially be an additional embodiment mode behind a stable adapter, allowing comparison, fallback and gradual migration. Preserve existing saved organism files and provide migration/default behavior for older records.

## 3. Conceptual model: matter, relation and void

Use three equally important representational layers:

### 3.1 Matter — particles

Particles are not merely points. Each has stable identity and bounded attributes such as:
- stable particle id within the organism's visual seed;
- normalized local position and velocity;
- role (anchor, membrane, junction, emitter, orbit, swarm, boundary, tracer, etc.);
- size/radius, luminance, hue/material token and opacity;
- phase, energy, age, lifetime policy and activity;
- optional parent/cluster reference and semantic tag.

Avoid assigning semantic meaning to every individual particle. Most particles are visual material; selected anchors and structures carry stable compositional identity.

### 3.2 Relation — connections and fields

Relationships between particles create topology:
- filaments / curves / edges;
- local clusters and neighborhoods;
- synchronized or phase-shifted groups;
- flow fields and directional gradients;
- shells, membranes, lattices and orbital systems;
- attraction, repulsion, cohesion, separation and alignment forces.

Connections must be explicit or derived from bounded neighborhood rules. Do not build a dense all-to-all graph. Use spatial hashing, grid buckets, k-nearest bounded neighborhoods or another measured strategy. Every connection has finite lifetime or a clear structural role. Avoid unbounded allocation every frame.

### 3.3 Void — negative-space geometry

The spaces between and around particles are an intentional geometry layer:
- cavities enclosed by particle/filament shells;
- channels passing through a body;
- gaps between lobes or clusters;
- central apertures / cores;
- branching tunnels and porous regions;
- silhouette boundaries formed by particle density gradients;
- empty intervals that open, close, migrate, split or merge.

A void can be tracked as a stable region with its own identity, boundary, centroid, volume/area estimate, openness and lifecycle. Where reliable tracking is too expensive, derive it from a deterministic density field or implicit surface and use hysteresis to avoid flicker.

Do not equate “more particles” with “more organism.” A transformation may remove particles and create a clearer, more expressive cavity. A form may become legible by what it leaves open.

**Critical design rule:** render positive matter and negative space together. Never fill every cavity merely to make the organism look solid.

## 4. Form generation: open-ended morphogenesis

Build a generative grammar rather than a collection of fixed shape presets. The grammar should support combinations and transitions among these families, without declaring any one family the permanent organism silhouette:

- radial / orbital;
- polyhedral / crystalline;
- cellular / porous;
- branching / dendritic;
- filamentary / woven;
- shell / membrane;
- lattice / tessellated;
- fluid / plume / vortex;
- clustered / modular;
- bilateral, rotational or locally asymmetric structures;
- hybrid structures composed of several families.

These are grammar ingredients, not a closed menu shown to the user.

### 4.1 Morphogenetic operations

Provide composable operations with bounded parameters and explicit transition semantics:
- nucleate / seed;
- accrete / shed;
- branch / fork;
- bud / split;
- fuse / merge;
- weave / bridge;
- fold / unfold;
- tessellate / retessellate;
- crystallize / soften;
- condense / disperse;
- orbit / precess;
- invert / open a cavity;
- close / reopen a channel;
- perforate / heal a membrane;
- thicken / thin a boundary;
- synchronize / phase-slip;
- converge / diverge;
- migrate / re-anchor;
- dissolve / reform.

Every operation must define preconditions, target parameters, duration, easing, interruption/cancellation behavior, resource cost and a valid fallback. Operations should compose, but conflicts must resolve deterministically.

### 4.2 Endless expression without identity loss

Endless variation must not mean random replacement of the organism. Separate:
1. **Identity invariants:** organism id, lineage, persistent seed, core anchors, established private-language bindings and owner-authored constraints.
2. **Structural genome / morphology parameters:** stable or slowly evolving grammar preferences, symmetry tendencies, scale ratios, preferred connectivity, material palette and motion tendencies.
3. **Current morphology:** the current particle topology, clusters, connections, fields and void regions.
4. **Transient expression:** current movement, glow, pulses, particle emission, reaction and transition progress.

The same organism can radically transform while retaining recognizable anchors, ratios, movement signatures or other continuity cues. The system should support controlled mutation, not arbitrary identity erasure.

Use seeded pseudo-randomness for reproducible structural variation. Randomness must be injectable in tests. Do not call `Math.random()` in the per-frame renderer to generate topology or mutate identity.

## 5. Hybrid embodiment and adaptive movement

The intended embodiment is hybrid; movement is adaptive. The particle system must coexist with a coherent structural body, not force a choice between rigid geometry and diffuse particles.

A useful hybrid can combine:
- stable geometric anchors or a low-poly / implicit core;
- particle clusters attached to or orbiting anchors;
- filaments that connect and detach;
- a deforming membrane or density surface;
- intentional cavities and channels;
- detached exploratory particles that can return, attach, or become a new cluster.

Movement should be selected from current organism state and context, not from arbitrary animation presets. Candidate movement qualities include breathe, drift, orbit, ripple, flow, fold, unfold, pulse, settle, scatter, gather, branch and reconfigure. The same movement may be expressed differently depending on body topology and current energy.

The organism should not constantly jitter. It needs readable phases: rest, subtle idle life, attention, response, exploration, transformation, recovery. Transitions should have anticipation, continuity and settling.

## 6. State-to-expression contract

Create a pure mapping layer from existing LivingForm state and explicit events to normalized expression parameters. Begin with conservative mappings and validate against current behavior:

| Existing / explicit input | Candidate visual expression | Guardrail |
|---|---|---|
| energy | particle activity, emission rate, motion amplitude, glow budget | bounded; do not imply health |
| mood | authored movement/temperature bias | do not infer human mood |
| age | accumulated structural history / maturation | never simply scale particle count upward |
| memory | subtle persistent motifs or anchor arrangements | no raw personal data in geometry |
| autonomy | rate of self-initiated morphogenesis | bounded by user settings and battery policy |
| touch / interaction | local wave, approach, connection or reorientation | preserve gesture intent and accessibility |
| private-language signal | organism-specific established motif / compound expression | never reassign the lexicon meaning |
| actual audio bands / transport | optional phase or energy coupling | only when audio is actually active and authorized |

The expression adapter may read state and emit visual parameters. It must not write back to `LivingForm`, `PrivateLanguage`, memory, identity or persistence. State mutation remains in the existing domain layer.

## 7. Renderer architecture

Keep the generative model renderer-neutral and testable without WebGL.

Proposed boundaries (adapt names to repository conventions after inspection):
- `ParticleOrganismModel`: versioned morphology state and stable particle/void identities.
- `MorphogenesisEngine`: pure or deterministic state transitions and grammar operations.
- `TopologyBuilder`: bounded connections and neighborhood structures.
- `VoidField`: negative-space regions, density field and boundary extraction.
- `OrganismExpressionAdapter`: maps LivingForm state/events to expression parameters.
- `ParticleRendererThree`: Three.js implementation using instanced rendering and pooled resources.
- `MotionBudget`: device capability, visibility, reduced motion, battery/thermal and frame-time policy.
- `OrganismEmbodimentAdapter`: selects existing mesh, particle hybrid, or fallback while preserving the same organism identity.

Do not create all these files mechanically if the existing project suggests fewer modules. Preserve clear separation of concerns and avoid turning `main.js` into a particle simulation engine.

### 7.1 Rendering techniques to evaluate

Use the simplest technique that meets visual and performance goals:
- Three.js `InstancedMesh` or `BufferGeometry` for particle points/instances;
- batched line/curve geometry for filaments;
- shader-driven point size, glow and bounded procedural variation;
- signed-distance / density-field approaches for continuous shells and cavities;
- marching-cubes or surface extraction only if profiling shows it is needed;
- GPU simulation only as a later measured optimization, not a first dependency.

Avoid one Object3D per particle. Avoid per-frame geometry disposal/recreation. Reuse typed arrays, instance buffers, materials and geometries. Keep draw calls bounded. Implement a quality ladder: full hybrid, reduced particle count, simplified links/surface, then static identity-safe fallback.

### 7.2 Negative-space implementation choices

Codex must prototype and compare at least two feasible methods:
1. **Topology-first voids:** explicit cavity/channel records defined by groups of boundary particles and connections. More controllable and stable for designed structures.
2. **Field-derived voids:** sample a deterministic density/occupancy field and extract interior/exterior regions or surface boundaries. More fluid and expressive but potentially more expensive.

A hybrid may use explicit stable void anchors with field-derived boundaries. Compare cost, mobile performance, visual legibility, stability during topology changes and ease of persistence. Do not claim a true volumetric void if the renderer only approximates it with a 2D cutout or glow.

## 8. Persistence, migration and continuity

Persist the minimum needed to reconstruct identity and morphology:
- schema version;
- organism id and stable seed;
- morphology genome / authored parameters;
- stable anchor and structure ids where needed;
- selected long-lived structural motifs or void identities;
- renderer-independent preferences and evolution constraints.

Do not persist every particle position every frame. Reconstruct transient particles deterministically from seed + morphology state, then resume motion from a compact checkpoint if necessary. Avoid huge saved files.

Older organism records must continue to load with a default embodiment that preserves the old mesh appearance. New particle data must be optional and validated. Unknown fields must not be silently discarded. Add round-trip, malformed-data and migration tests. A failed particle reconstruction must fall back safely without losing the organism or private lexicon.

## 9. Interaction and private language

The particle body must become a richer communication surface, not an excuse to invent unrelated gestures. Existing PrivateLanguage event bindings remain authoritative.

Examples of visual expression patterns that may be bound by the existing lexicon:
- an energy/attention wave propagating across connected particles;
- a stable cluster briefly synchronizing;
- a cavity opening or contracting;
- a filament extending toward a meaningful direction;
- particles gathering around an anchor;
- a membrane changing permeability or translucency;
- a controlled phase shift across linked clusters.

Do not assign these examples to specific existing events without inspecting the actual lexicon and preserving existing bindings. Gesture input from the screen-edge language system must be delivered as explicit semantic events through its own interpreter. Do not intercept Android system navigation edges; use app-owned controls within safe content insets and retain tap alternatives.

## 10. Mobile performance, accessibility and safety

- Measure on representative Android hardware, not desktop alone.
- Define target frame budgets and particle/connection caps from profiling, not guesses.
- Maintain touch responsiveness while the organism transforms.
- Adapt quality using frame time, visibility and device capability; avoid oscillating quality levels by using hysteresis.
- Pause or reduce nonessential simulation when backgrounded or not visible.
- Respect reduced-motion settings and provide static / low-motion representations.
- Avoid strobing, rapid high-contrast flashes and large sudden brightness changes.
- Do not use color alone to convey meaning.
- Provide a clear way to pause, simplify or disable particle motion.
- Keep the primary organism large and legible in the mobile workspace.
- Do not require camera, microphone, location or network access for particle embodiment.
- Never display fictitious sensing, intelligence, external connectivity or task progress.

## 11. Codex execution plan

**Do not merge to main. Do not deploy. Do not replace the current renderer wholesale. Work on a dedicated feature branch and open a draft PR.**

### Stage A — reconnaissance and architecture report
1. Read `AGENTS.md` if present and the actual current north-star / development docs.
2. Inspect `LivingForm.js`, `PrivateLanguage.js`, scene creation/update loops in `main.js`, CSS/stage sizing, persistence/export/import, tests and package scripts.
3. Trace the current mesh factory and lifecycle. Identify exactly where an embodiment adapter can be inserted.
4. Report actual extension points, persistence risks, test strategy and likely mobile performance constraints before coding.
5. Do not assume newer vision docs exist on the base branch; verify branch and file paths.

### Stage B — renderer-neutral prototype
1. Implement minimal versioned particle/morphology/void data structures.
2. Implement seeded deterministic generation for one organism with anchors, multiple clusters, bounded links and at least one intentionally legible negative-space cavity/channel.
3. Implement a small set of composable morphogenesis operations (nucleate, connect, branch, condense, disperse, open/close void).
4. Unit-test determinism, stable IDs, bounded counts, valid topology, finite values, interruption and no domain-state mutation.
5. No UI overhaul and no removal of the existing mesh path.

### Stage C — Three.js hybrid visual prototype
1. Add the particle embodiment behind the adapter, preserving the current mesh as fallback.
2. Use instancing/batching and resource reuse.
3. Render matter, connections and void boundaries as a coherent whole.
4. Demonstrate at least three clearly different morphologies and transitions between them without selecting from a finite fixed-silhouette library.
5. Demonstrate a stable identity cue through a substantial transformation.
6. Add reduced-motion/static modes and quality fallback.

### Stage D — organism integration
1. Connect a minimal read-only expression adapter to existing LivingForm state.
2. Connect one existing PrivateLanguage visual signal without changing its event binding or semantic identity.
3. Verify old organism import/export and persistence remain compatible.
4. Add tests for malformed particle state and fallback to the legacy embodiment.

### Stage E — evidence and handoff
1. Run repository-prescribed tests, lint/type checks if present, production build and `git diff --check`.
2. Profile particle counts, draw calls, frame time and memory on desktop and a real Android device if available. If device access is unavailable, state that clearly.
3. Include screenshots or short recordings of static, idle, interaction, void formation and morph transition states.
4. Report exact branch, commits, files, test commands/results, known limitations and any owner decisions needed.
5. Open/update a draft PR; do not merge or deploy.

## 12. Acceptance criteria — must be demonstrated

- [ ] The organism is visibly constructed from coordinated particles and their relationships, not just a mesh with decorative particles.
- [ ] Negative space is an intentional first-class form component: at least one cavity/channel is clearly visible, persists through a transition and can change shape.
- [ ] Positive and negative geometry work together to create recognizable silhouettes.
- [ ] At least three distinct emergent morphologies are possible from the same grammar and identity, with smooth transitions.
- [ ] The form can change substantially without losing stable identity anchors.
- [ ] The generation is seeded and reproducible; no uncontrolled per-frame topology randomness.
- [ ] Particle, link and void counts remain bounded and validated.
- [ ] The renderer is read-only with respect to organism identity, memory and private language.
- [ ] Existing saved organisms still load; legacy mesh fallback works.
- [ ] Reduced-motion/static modes remain legible and functional.
- [ ] Android touch responsiveness and OS navigation are not compromised.
- [ ] Tests/build/profile evidence and limitations are recorded.

## 13. Non-goals and prohibited shortcuts

- Do not turn the companion into a generic chatbot with a particle avatar.
- Do not replace the LivingForm identity model with a transient particle simulation.
- Do not make every particle represent a word, emotion or sensor reading.
- Do not use a fixed list of canned silhouettes as the only form generator.
- Do not treat gaps as accidental holes to be filled.
- Do not equate random motion with autonomy or intelligence.
- Do not bind private-language semantics to unstable random visual patterns.
- Do not store raw sensor streams or frame-by-frame particle state in organism files.
- Do not add a large simulation dependency before proving a need.
- Do not remove existing audio, sequencing, samples, creative tools or companion functionality.
- Do not intercept mandatory Android system-edge navigation gestures.
- Do not claim endlessness means unbounded memory, particles, compute or battery use.

## 14. Owner's governing principle

**Let the organism discover its body.** It may be a constellation, a woven lattice, a crystalline membrane, a porous sphere, a branching field, a fluid cluster, a form defined by its openings—or a hybrid that has never appeared before. The particles are not the whole story; their connectivity, rhythm, density, separation and the spaces they hold open are all part of its living geometry.

The implementation should create a generative medium in which an organism can continue to become, while remaining recognizably itself.
