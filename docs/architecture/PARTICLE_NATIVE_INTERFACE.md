# Particle-Native Interface Foundation

**Status:** Implemented foundation / incremental migration. This document distinguishes the current vertical slice from the intended end state.

## Priority and product invariant

The particle organism is the interface substrate, not a decorative layer behind a conventional interface. The long-term target is for navigation, controls, panels, text, icons, status, and content surfaces to be expressed as semantic particle formations. Each formation has a stable identity, meaning, geometry, interaction region, and accessible equivalent.

This priority governs new interface work. Existing HTML controls remain compatibility and accessibility fallbacks during migration; they are not evidence that the particle-native end state is complete.

## Runtime ownership

- VisualEngine is the single owner of the animation schedule and Three.js render.
- ParticleFieldRuntime is renderer-neutral. It owns typed-array particle state and advances only when the renderer calls step.
- ParticleInterface owns semantic control identity, accessible names/roles, hit regions, and action routing. It does not create a DOM tree or own a render loop.
- The renderer consumes ParticleFieldRuntime.positions; it does not own canonical control identity.
- LivingForm state advances through the same VisualEngine frame callback. No wrapper requestAnimationFrame is created.
- Background/hidden tabs may be suspended by the operating system. On resume, frame delta is clamped and canonical targets remain intact.

## Particle state contract

For particle i:

    renderedPosition_i = basePosition_i + touchOffset_i

The base state follows its current formation target while retaining a low-amplitude phase pulse. Touch adds a local velocity impulse to the transient offset. That offset is a damped spring toward zero; it cannot replace or cancel the formation target. A new target may be assigned while touch recovery is still in progress.

The runtime uses fixed-size typed arrays: basePositions, targetPositions, velocities, touchOffsets, touchVelocities, renderer-facing positions, and stable per-particle phases. No allocations are required in the per-particle update loop. Delta time is clamped to 50 ms to avoid large catch-up impulses after mobile suspension.

## First particle-native display slice

The stage's live status strip is the first production interface text rendered by the shared particle population. The renderer samples the existing accessible text labels into a small offscreen canvas, maps those pixels into camera-space targets, and assigns them to a reserved range of the same particle field. The remaining particles continue to provide the living background field. A mutation observer refreshes the target glyphs when status text changes; resize recalculates the mapping. The source text stays in the accessibility tree, and reduced-motion preference keeps the conventional visible text.

This is an incremental migration slice, not a claim that all interface text or controls have been converted. The sampling/mapping code is deterministic after pixel sampling; browser font rasterization can vary by platform. Future work must add cross-device glyph fixtures and compare readability, particle count, and frame-time cost before converting longer text or dense controls.

## Semantic interface contract

A control is registered by stable ID, accessible label, semantic role, 3D center, hit radius, enabled state, and optional activation callback. Hit testing is region-based, not particle-by-particle; users should never need to tap a tiny moving point. accessibleSnapshot() exposes role, name, disabled state, keyboard tab order, and region bounds for future DOM, screen-reader, keyboard, and switch adapters.

The model deliberately separates action meaning from visual particle positions. A renderer may morph the particles without changing the action identity or accessibility name.

## Current vertical slice

Implemented in this branch:
1. Deterministic particle population and stable per-particle pulse phases.
2. Spring convergence toward target formations.
3. Local touch displacement with damped recovery, independent of target convergence.
4. Semantic control registry, region hit-testing, activation, and accessibility descriptors.
5. Three.js background particle buffer driven by the shared runtime.
6. Pointer displacement fed into the same particle population.
7. LivingForm updates moved into the renderer-owned frame callback, avoiding the previous ineffective animate wrapper.
8. Unit tests for determinism, target validation, touch recovery, semantic activation, and accessibility descriptors.

Not yet implemented: replacing every visible HTML control, panel, label, text run, icon, and navigation element with particle formations; glyph shaping; particle-to-control allocation; full keyboard/screen-reader adapter; WebGPU compute; graph/oscillator coordination; and comparative benchmark results. These are subsequent work, not claims about this commit.

## Research-to-implementation hypotheses

- Formation continuity: spring-based base trajectories plus independent touch offsets should preserve destination convergence under contact.
- Locality: Gaussian touch falloff should limit disturbance to a spatial neighborhood.
- Semantic stability: stable control IDs and region-based hit testing should allow visual morphing without changing action meaning.
- Collective coordination: graph-local phase coupling may support coherent waves, but it must be compared with independent oscillators and simple diffusion before adoption.
- Geometry selection: prime-derived point sets may produce useful spatial/spectral properties, but no usability or coordination advantage is assumed.

## Acceptance and measurement

For each candidate formation/coordination algorithm, compare against grid and Poisson-disk baselines using the same particle count, viewport, device, and time budget. Record target-position RMS error and settling time; touch displacement radius, peak displacement, and recovery time; pulse amplitude during idle and transition; missed/ambiguous semantic activations; frame-time median and p95, dropped frames, and memory; density uniformity and disconnected clusters; and transition continuity under repeated touch and target changes.

Record device, browser, OS, particle count, build commit, test input, warm-up, duration, and raw measurements. A visual impression alone is not a benchmark.

## Contributor roadmap

1. Particle substrate: preserve one runtime and one render owner; add reproducible fixtures and tests.
2. Semantic formations: define particle layouts for the primary home identity, navigation, compass, and core actions.
3. Accessible adapters: keyboard, screen reader, switch input, visible recovery, reduced motion.
4. Content composition: glyph shaping, text runs, iconography, panels, lists, and media controls as formations.
5. Coordination research: local graph neighborhoods, oscillator and wave coupling, dynamic reassignment, density guidance.
6. Performance: profile actual Android devices; add WebGPU only behind capability detection and keep WebGL2/Three.js fallback.
7. Community research: publish fixtures, baseline generators, experiment logs, and small independently reviewable contributions.

## Contribution rules for particle R&D

- Cite the primary source and DOI/URL for every research-derived proposal.
- Label each statement as documented evidence, inference, hypothesis, or observed project result.
- Include the null hypothesis and at least one simpler baseline.
- Submit code with deterministic tests or a reproducible experiment harness.
- Do not claim a paper validates ArtFlow's implementation.
- Keep renderer-specific code out of semantic interface and particle-state contracts.
- Preserve the project contribution standard: Observe, Discover, Build, and report exact verification.

See Particle Interface Research Notes in ../research/PARTICLE-INTERFACE-RESEARCH.md for attributed source records and experiment proposals.
