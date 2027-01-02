# Particle-Native Interface — Architecture and Development Record

**Priority:** Highest active ArtFlow Infinite development priority
**Status:** Shared interface/organism particle population, dynamic renderer reconciliation, and coordinate-domain isolation implemented on the feature branch; unit tests, production build, and Capacitor Android sync passed on commit `edfaed0`; Android APK build and device profiling remain pending.

## Governing premise

The living particle organism is the interface substrate. Particle formations must carry both visible meaning and interaction identity. The goal is not a conventional interface with a particle effect behind it: navigation, labels, buttons, icons, panels, text, controls, and content should progressively become particle formations that users can touch and manipulate.

The interface migration is incremental. Existing DOM controls remain the semantic and accessibility fallback until each particle formation has equivalent keyboard, screen-reader, switch-input, and touch behavior.

## Current architecture

- `ParticleInterface` stores stable control IDs, accessible labels, roles, enabled state, DOM bounds, and activation callbacks.
- `ParticleInterfaceRenderer` samples registered control glyphs and maps them to a bounded swarm of glyph-family particles.
- `VisualEngine` owns one `ParticleSwarmController` population for the interface glyph group and every attached organism group. `ParticleSwarmController.addGroup()` appends stable IDs and indices, grows all simulation channels together, and preserves existing particle state and in-flight transition origins.
- `ParticleInterfaceRenderer` projects a bounded subarray view for the interface group into one batched `THREE.Points` draw call. `ParticleSwarmRenderer` projects organism groups while excluding the interface glyph group; neither renderer owns simulation state.
- Renderer projections rebind when the shared controller grows its typed-array buffers. The organism renderer discovers groups appended after attachment and adds bounded geometry handles without replacing existing handles.
- Each group carries a semantic `connectionDomain`. The interface glyph group is isolated in the `interface` domain; organism groups default to `world`. The coordinator builds independent neighbor graphs per domain, preventing geometrically overlapping screen-space and world-space particles from bonding or steering one another. Domains can be reassigned deliberately through `setGroupConnectionDomain()`.
- `VisualEngine` owns the only Three.js renderer and animation loop. The 3D organism scene is rendered into the stage viewport; the semantic particle interface is rendered as a transparent orthographic overlay in the same WebGL context. The LivingParticleBridge is lifecycle-only: it registers, parents, and retires particle groups, but never ticks LivingForms or writes mesh transforms. The VisualEngine-only transform-composition contract is being established separately in PR #53, stacked on the current persistence recovery PR #38; these branches must be integrated before claiming the final ownership invariant.
- The overlay canvas uses `pointer-events: none`. Real DOM controls remain clickable, keyboard accessible, and screen-reader discoverable. Their click handlers are routed through the stable semantic control identity.
- Class, style, visibility, ARIA, and completed transitions on registered interface regions refresh the same particle projection; active, selected, pressed, and checked states alter particle-boundary intensity and markers.
- The registered surface includes visible text leaves, buttons, links, tools, shape palette, track/sample actions, sequencer controls and cell markers, selection actions, live status labels, and particle outlines for the stage, toolbox, control rack, sequencer, header, and footer. Existing banner, contentinfo, and complementary landmarks are preserved.

## Touch and transition invariant

The swarm controller keeps canonical positions and target positions separate from transient `touchOffsets` and `touchVelocities`.

    renderedPosition = canonicalPosition + touchOffset

A touch impulse affects only nearby particles. The damped spring returns the transient offset toward zero while canonical positions continue their existing transition toward the destination formation. A new target may be assigned during touch recovery without replacing the transient interaction state.

The same controller-level touch mechanism is available to every group. Touch impulses can target a group or exclude groups in another coordinate space. Coordination domains separately prevent cross-space neighbor edges and steering.

## Accessibility and graceful fallback

- Every registered interactive control has a stable semantic ID and accessible name.
- Keyboard focus is reflected as a particle boundary around the control's full semantic hit region.
- Legacy clickable regions receive button/link semantics, tab order, and Enter/Space activation where appropriate.
- The underlying native control remains the action target; the particle overlay does not intercept pointer events.
- Region-based DOM bounds remain larger and more reliable than individual particle hit points. Non-interactive text and panel regions are excluded from action hit-testing.
- Status text remains in the accessibility tree.
- `prefers-reduced-motion` retains conventional visible text and removes the glyph source-hiding behavior; interface transitions become immediate.
- If particle rendering cannot initialize, native controls and their labels remain usable.

## Budgets and ownership

- The initial interface glyph swarm is bounded to 1,536 particles and rendered in one point-sprite draw call.
- The renderer is transparent and shares the existing WebGL context.
- Simulation and renderer updates occur inside `VisualEngine.animate()`.
- No second `requestAnimationFrame`, worker, or WebGL context is introduced. The particle bridge does not own transforms; final single-owner transform composition depends on integrating PR #53 with PR #38.
- Particle text is sampled from the DOM at layout/text changes, not re-rasterized as a separate per-frame animation.

## Research provenance and transfer limits

The implementation uses the project's existing composable morphology, renderer, and swarm contracts in `docs/PARTICLE_SYSTEM_SPECIFICATION.md`.

Research informs future experiments at distinct levels:
- Multi-agent formation-control surveys motivate comparing local, position-based, and behavior-based approaches: Chen et al. (2023), *A Survey of An Intelligent Multi-Agent Formation Control*, DOI [10.3390/app13105934](https://doi.org/10.3390/app13105934).
- UAV formation-planning literature motivates assignment and trajectory-crossing metrics during formation changes: Huang et al. (2021), *On Unmanned Aerial Vehicles Light Show Systems*, DOI [10.3390/app11167687](https://doi.org/10.3390/app11167687).
- Graph-wave and swarm-control literature motivates local coordination experiments: Origane & Kurabayashi (2022), *Wave-Type Interaction within a Robotic Swarm System*, DOI [10.3390/sym14081578](https://doi.org/10.3390/sym14081578).
- Mean-field swarm models motivate coarse density guidance at larger populations: Elamvazhuthi & Berman (2020), *Mean-field models in swarm robotics: a survey*, DOI [10.1088/1748-3190/ab49a4](https://doi.org/10.1088/1748-3190/ab49a4).
- Wave-optical prime-number work motivates candidate spatial patterns only: Petersen et al. (2019), *Simple Wave-Optical Superpositions as Prime Number Sieves*, DOI [10.1103/PhysRevLett.122.090201](https://doi.org/10.1103/PhysRevLett.122.090201).

These sources do not establish that a particular layout or coordination algorithm improves interface legibility, touch accuracy, or device performance. Compare against grid and Poisson-disk baselines at equal particle counts. Record legibility, hit-target accuracy, transition error, touch recovery, frame-time median/p95, memory, and device/browser details before making performance or quality claims.

## Acceptance criteria for the next stages

1. Validate group retirement/tombstoning and renderer cleanup on the Android runtime, including repeated retire/append cycles and GPU memory behavior.
2. Replace the remaining visible text and iconography in the primary navigation and panels with particle formations while retaining accessible labels.
3. Express control boundaries and hit regions as semantic formations, not individual-particle hit tests.
4. Add particle-native text runs and longer-form content with deterministic glyph shaping and line wrapping.
5. Convert sequencer cells, settings, media controls, and selection panels in bounded, reviewable slices.
6. Add keyboard focus visualization and screen-reader announcements for particle-state changes.
7. Add visual regression fixtures at mobile and desktop viewports.
8. Benchmark the same interface on representative Android devices before increasing particle budgets.

## Current limitations

- The current slice particle-renders visible text, control glyphs, and control boundaries; panel geometry, full sequencer-cell behavior, editable form text, and media-content typography remain on the roadmap.
- Canvas font rasterization varies across browsers and operating systems.
- The 1,536-particle glyph budget is an initial engineering bound, not a measured optimum.
- Dynamic group registration is append-only. `count` remains the high-water capacity/index range, while `activeCount` tracks live particles. `retireGroup()` tombstones a group and its particle identities without compacting or reusing indices. Retired particles leave touch, coordination, steering, effect, and signal processing; renderer reconciliation disposes their geometry/material handles. The interface projection hides a retired glyph group and restores the accessible DOM text fallback.
- Dynamic renderer reconciliation is bounded by each renderer's particle and vertex budgets. Capacity overflow is reported rather than silently dropping geometry.
- Coordination is partitioned by semantic connection domain; groups in different coordinate spaces do not exchange neighbor edges or steering.
- Android thermal, battery, and sustained frame-time performance remain unverified.


## Community co-development contract

The interface can be advanced through independent, reviewable contributions without creating competing engines.

| Workstream | Contribution boundary | Required evidence |
|---|---|---|
| Semantic coverage | Register one additional UI region with stable IDs and accessible names | Keyboard and screen-reader behavior; no duplicate IDs |
| Glyph shaping | Improve text sampling, wrapping, or symbol layouts | Cross-browser fixtures; readable mobile screenshots |
| Touch mechanics | Improve local displacement and recovery in the shared controller | Deterministic tests; target convergence under repeated touch |
| Formation research | Test graph waves, assignment, density fields, or prime-derived layouts | Primary source/DOI, null hypothesis, grid and Poisson-disk baselines |
| Performance | Reduce CPU/GPU cost without adding a second render owner | Device/browser, particle count, frame-time median/p95, memory |
| Accessibility | Improve focus boundaries, keyboard routing, and reduced-motion fallback | Keyboard-only and screen-reader test record |

Every research contribution must distinguish published evidence, engineering inference, hypothesis, and measured project result. Include negative results. Do not claim a source paper proves an ArtFlow implementation. Preserve the single VisualEngine frame owner, semantic action identity, and DOM accessibility fallback.

Use [the experiment protocol](PARTICLE_INTERFACE_EXPERIMENT_PROTOCOL.md) for reproducible comparisons and the GitHub issue forms in `../.github/ISSUE_TEMPLATE/` to submit research proposals or implementation contributions.
