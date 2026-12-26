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

## Run checks

```sh
npm test
npm run build
```

The current phase adds no UI integration. The next phase should add a Three.js adapter and visual comparison harness, then benchmark on target Android hardware before selecting particle budgets.
