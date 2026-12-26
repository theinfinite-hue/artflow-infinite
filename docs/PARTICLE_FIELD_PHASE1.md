# Living Particle Field — Phase 1

This module is the first executable foundation from `docs/LIVING_SYSTEMS_RESEARCH.md`.

- Pure JavaScript ES module; no new runtime dependency or API key.
- Deterministic seeded initialization with stable integer particle IDs.
- Bounded local lattice interactions and damped wave propagation.
- Localized impulses for touch/audio/companion event adapters.
- Versioned snapshots for reproducible experiments.
- Renderer-agnostic typed arrays; it does not own Three.js objects or mutate `LivingForm`.

## Integration contract

A renderer may read `ids`, `x`, `y`, and `z` each frame and update an instanced buffer. The field is deliberately independent of rendering and the companion's persistent identity. Keep simulation stepping on a fixed timestep and cap catch-up work after tab suspension.

## Follow-on renderer

Phase 2 now provides an isolated Three.js projection in `src/visual/ParticleFieldRenderer.js`. It reuses a typed position buffer and keeps ownership of its geometry/material separate from the field and its parent organism. See [the Phase 2 renderer contract](./PARTICLE_FIELD_PHASE2_RENDERER.md). It is not yet wired into the live scene; the existing mesh path remains the fallback.

A visual comparison harness and target-device benchmarks are still required before selecting particle budgets or changing default rendering.

## Run checks

```sh
npm test
npm run build
```

## Open-source research candidates (reviewed 2026-12-25)

- [SPHjs](https://github.com/asadm/SPHjs) is a dependency-free JavaScript fluid demo with a typed-array SPH CPU fallback, adjacent-cell spatial hash, WebGL2 rendering, and a WebGPU path. Its README states MIT licensing. It is a useful algorithm/benchmark reference for a later fluid-motion phase; do not transplant its full solver until ArtFlow's topology and target-device measurements justify it.
- [Gnist](https://github.com/gergelybardos/gnist) is a renderer-agnostic vanilla-JavaScript particle engine with MIT licensing, typed-array export, forces, wave/turbulence modifiers, and a published benchmark methodology. Its own README labels it early development with unstable APIs, so treat it as a comparative reference rather than a production dependency.
- [Three.js WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) offers a WebGL 2 fallback, but the official guide documents migration gaps for ShaderMaterial/RawShaderMaterial and EffectComposer and describes the renderer as experimental. Keep the current WebGL renderer as the dependable baseline until an isolated prototype passes visual and device tests.
- [MDN WebGPU API](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) currently labels WebGPU limited availability and secure-context-only. Feature-detect it at runtime; never make the app depend on it.

**Dependency decision:** Phase 1 deliberately adds no third-party runtime package. The implementation uses native JavaScript typed arrays and the existing Node test runner. Revisit candidate adoption only after a side-by-side benchmark and license/dependency review.

## Performance practices adopted in Phase 1

- Store hot-loop particle data in typed arrays rather than per-particle objects.
- Reuse the wave integration scratch buffer to avoid allocating a new typed array every frame.
- Bound timestep size and displacement/velocity values to contain tab-resume spikes.
- Keep simulation separate from renderer state so a later GPU backend can replace the CPU reference model without changing organism identity or interface contracts.
- Establish regression tests before visual integration; record device, browser, particle count, DPR, frame time, thermal state, and battery conditions for mobile benchmarks.
