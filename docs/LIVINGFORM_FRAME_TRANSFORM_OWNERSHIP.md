# LivingForm Frame Transform Ownership

## Ownership boundary

The animation frame is the only owner of rendered Three.js transforms.

- `LivingForm.tick(dt, bands, pulse)` advances organism-domain state (age, energy, mood and memory) and returns a renderer-neutral expression.
- `VisualEngine.animate()` invokes each attached organism exactly once using the frame's bounded delta time.
- `composeVisualTransform()` composes the shape's base scale, audio response, organism expression, existing rotation, and position drift into one result.
- The VisualEngine applies that result to the mesh once. LivingForm never writes to a mesh.

LivingForm continues to own organism identity, lineage, memory, mood, energy, autonomy and private-language relationships. The Three.js mesh remains a projection.

## Cultivate

Cultivate no longer calls `LivingForm.tick()` from a timer. While playback is idle it supplies bounded ambient signals to the next animation frame, so autonomous behavior continues through the same update path. Its timer is retained only for periodic field persistence; it does not update transforms or organism state.

## Lifecycle

- The living integration registers shapes that already exist when it attaches, including the initial starter forms.
- Shapes added afterward are registered by the existing add-shape extension.
- Deleting a shape also removes its LivingForm from the active update collection, preventing orphaned updates.

## Compatibility and limits

- Existing mesh geometry, shape creation, audio response, visual controls, persistence schema and PrivateLanguage semantics are unchanged.
- The existing mesh renderer remains the default and fallback.
- Particle-native rendering is not connected by this change.
- This change does not establish calibrated motion values for reduced-motion preferences or Android performance. Those require a separate measured pass before any particle renderer becomes the default.

## Verification

`npm test` covers state-only LivingForm updates, bounded frame/signal inputs, transform composition and non-mutation of source transforms. CI also runs the existing Vite production build.
