# Living Particle Field — Phase 2 renderer adapter

This phase adds an isolated Three.js projection for the CPU reference field.

## Implemented

- `src/visual/ParticleFieldRenderer.js` projects the field's `x`, `y`, and `z` typed arrays into one `THREE.Points` object.
- The position buffer and `BufferAttribute` are allocated once and reused by `update()`; the adapter does not allocate per-particle objects during frame updates.
- A conservative bounding sphere is calculated once from the static x/y lattice and Float32-rounded displacement limit. It is reused rather than rescanning all vertices each frame.
- The adapter validates finite coordinates and rejects z values outside the configured displacement envelope before uploading them.
- Color and point size are explicit constructor inputs. Opacity and size-attenuation are validated options rather than silently calibrated visual choices.
- The adapter owns and disposes only its geometry and material. Disposal is idempotent and detaches the Points object from any parent.
- The adapter does not step the simulation, own the parent object, or import/mutate `LivingForm`.

## Integration boundary

A future integration may attach `renderer.points` beneath an existing LivingForm mesh or group. This lets the established organism object continue to own position, rotation, scale, identity, memory, lineage, and private-language state. The particle projection remains a child representation, not a second organism or competing transform owner.

The current legacy mesh renderer remains untouched and available as the fallback. This phase does not wire the adapter into the live scene or change application behavior.

## Verification

`tests/ParticleFieldRenderer.test.js` covers coordinate projection, typed-buffer reuse, conservative frustum bounds, Float32 displacement rounding, explicit style inputs, invalid coordinates, malformed field rejection, and idempotent resource cleanup. The repository's existing `npm test` and `npm run build` workflows are the required CI checks.

## Not yet established

- Visual quality or equivalence to the intended particle-native organism.
- Appropriate particle count, point size, color stops, or luminance on target devices.
- GPU/frame-time, thermal, memory, and battery performance on Android hardware.
- Interaction between the adapter and the live scene's current animation loop.

Those questions require a visual harness and repeatable device measurements before live integration or default-budget decisions.
