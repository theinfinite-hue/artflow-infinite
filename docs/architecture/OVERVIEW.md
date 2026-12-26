# ArtFlow Infinite Architecture Overview

## Product boundary
ArtFlow Infinite is the creative application and Living Core. It is not the Coin It! launcher and must not inherit Coin It! product branding or launcher responsibilities. Shared engineering principles may be reused; product identity and runtime dependencies remain independent.

## Architectural domains
These are responsibility boundaries, not a mandate to move existing files immediately.

- **Application shell:** startup, routing, lifecycle, configuration, and user-facing composition.
- **Living Core:** organism identity, deterministic state transitions, morphology, and serialization contracts.
- **Companion intelligence:** optional provider adapters, conversation/context orchestration, capability declarations, and explicit action permissions.
- **Memory and storage:** versioned persistence adapters, import/export, recovery, and migrations.
- **Visual engine:** Three.js scene management, procedural geometry, particle systems, materials, and rendering lifecycle.
- **Audio:** audio engine, user gesture requirements, device capability handling, and graceful mute/failure paths.
- **Private language:** application-specific semantic structures kept separate from provider-specific prompts.
- **Platform integration:** PWA and Capacitor boundaries, permissions, and device-specific behavior.

## Dependency direction
The application shell may compose domain capabilities. Domain logic should not depend on UI components. Rendering should consume explicit state rather than own canonical user data. Provider adapters should implement interfaces defined by the application, not define the application's domain model.

## State contract
Distinguish:
1. **Identity** — stable ID and type.
2. **Canonical state** — serializable user/application data.
3. **Transient state** — frame timing, hover, animation interpolation, and other reconstructable runtime values.
4. **History** — optional user-visible events or revisions with explicit retention policy.

Serialization must be versioned. A renderer restart must not erase canonical identity. Never persist high-frequency transient frame data unless there is a demonstrated requirement.

## Research-derived design constraints
- Internal representations are not proof of consciousness or human-like understanding.
- Adaptive behavior must remain inspectable and bounded.
- Preserve source provenance for imported knowledge and generated artifacts.
- Treat emergent behavior as a hypothesis to measure, not a promised product feature.
- Use regression tests when model, prompt, memory, or behavior changes can affect unrelated capabilities.

## Migration policy
Do not reorganize source directories in bulk until import graphs, persistence ownership, and build/test boundaries are mapped. First introduce contracts and tests; then migrate one subsystem at a time with compatibility adapters.
