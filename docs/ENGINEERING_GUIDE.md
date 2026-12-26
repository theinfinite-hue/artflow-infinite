# Engineering Guide

**This guide must be verified against the current repository before implementation.** File maps and runtime contracts can change; do not assume historical paths remain accurate.

## Engineering workflow
1. Inspect current branch, working tree, open PRs and CI before changing files.
2. Read VISION_CHARTER.md and the relevant architecture documents.
3. Trace the actual runtime path from entry point through UI, state, persistence and rendering.
4. Prefer cohesive interfaces and reversible migrations over broad rewrites.
5. Add tests for behavior and failure paths before or alongside implementation.
6. Validate web build, test suite and Android artifact where applicable.
7. Report device/runtime checks that could not be performed.

## Architecture inventory
Maintain a verified inventory here: application entry points, rendering systems, organism model, private language, audio engine, persistence, companion runtime, capability registry, UI surfaces, Android shell and CI workflows. Include exact paths and responsibilities only after checking the current tree.

## Data and security
- Keep secrets out of client code and repository history.
- Use versioned storage contracts and preserve organism identity.
- Validate imported files and handle malformed, quota-limited or partial storage.
- Treat permissions and external actions as explicit contracts.
- Avoid storing environmental observations without consent and a defined purpose.

## Quality gates
- Unit/integration tests cover core state transitions and data boundaries.
- Production build succeeds reproducibly using the lockfile.
- Android packaging and installation are verified on a real device when possible.
- Touch interactions, orientation, safe areas, text scaling and reduced motion are checked.
- Audio is tested for actual output, not merely rendered controls.
- No merge, release or deployment without explicit owner approval.

## Documentation maintenance
Update the relevant architecture document when a contract changes. Keep implementation details out of the vision charter. Record significant trade-offs in DECISIONS_AND_HISTORY.md and emerging opportunities in EVOLUTION_REGISTER.md.
