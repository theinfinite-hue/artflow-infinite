# Particle Harmonic Node — Three.js Projection Adapter

**Status:** Isolated rendering adapter prototype; not wired into the live application.
**Depends on:** `src/geometry/particleHarmonicNode.js`
**Implementation:** `src/visual/ParticleHarmonicNodeRenderer.js`

## Responsibility boundary

The geometry composer remains the source of truth. This adapter converts its particle records into one batched `THREE.Points` object with position and vertex-color attributes. It does not generate or alter particle positions, add connections, fill negative space, invent 3D structure, or mutate organism state.

The adapter requires explicit renderer calibration:
- Three local-Y color stops at normalized positions 0, 0.5 and 1;
- world-space point size;
- material opacity.

No default color palette or point size is embedded because the source specification leaves spectral stops and device calibration unresolved. Particle intensity scales the interpolated color; the composer’s provisional hierarchy therefore remains visible without pretending to be calibrated physical luminance.

## Resource and performance shape

- One `BufferGeometry`, one `PointsMaterial`, one `THREE.Points` object per Node.
- Position and color are packed into typed buffer attributes.
- The adapter does not create one mesh/object per particle.
- `disposeParticleHarmonicNodePoints()` releases only resources marked as owned by this adapter and is idempotent.
- Point-size selection, pixel-ratio caps, device-tier budgets and dynamic quality reduction remain caller/application responsibilities.

## Why it is not yet attached to LivingForm

The existing application currently applies transform animation in both `VisualEngine.animate()` and `LivingForm.tick()`. The latter is invoked by a wrapper around the former, so scale and rotation writes can compete in the same frame. Wiring a new particle object into that path without first reconciling transform ownership would produce ambiguous motion and could destabilize existing forms.

The adapter is therefore intentionally independent of `LivingForm`, `PrivateLanguage`, audio state, persistence and the current shape palette. A later integration task should establish one transform/expression owner and define a read-only mapping from organism state to particle expression before connecting the Node.

## Validation

The adapter tests use a small Three.js-compatible test double to verify:
- all source particles are projected into one position/color buffer pair;
- the supplied local-Y gradient is applied and intensity hierarchy is preserved;
- invalid composition and calibration inputs are rejected;
- owned geometry/material resources are disposed exactly once.

The test double validates adapter contracts, not WebGL shader output. A later browser/device validation pass must inspect actual appearance, alpha/color behavior, mobile frame time, memory use, resize behavior, reduced-motion behavior and visual legibility at small sizes.

## Explicitly not claimed

This prototype does not prove final visual-master fidelity, calibrated luminance, mobile performance, 3D readability, particle morphogenesis, audio reactivity, persistence compatibility or app-level integration. It is a safe rendering seam for the next reviewed implementation stage.
