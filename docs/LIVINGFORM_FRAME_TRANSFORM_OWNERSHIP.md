# LivingForm frame transform ownership

LivingForm owns organism identity and domain state. `tick(dt, bands, pulse)` advances age, energy, mood, memory, and signal decay, then returns a renderer-neutral expression. It never mutates the Three.js mesh.

VisualEngine applies serialized position/rotation during registration, calls each registered LivingForm once per animation frame with a capped delta, and applies every resulting mesh transform. LivingForm.fromJSON retains restored transform values as metadata and never writes the mesh. The pure `composeVisualTransform()` combines base scale, audio response, organism expression, rotation, and position. VisualEngine applies the composed transform once, including for unregistered shapes through neutral expression defaults.

Cultivate does not introduce a second simulation clock. Idle evolution continues through the same frame loop; persistence checkpoints remain independent.

The existing mesh renderer, geometry, persistence schema, and PrivateLanguage semantics remain unchanged. Particle-renderer integration and Android device performance are outside this slice and remain unverified.

Tests cover state-only updates, bounded inputs, pure composition, and the single frame-loop call site.
