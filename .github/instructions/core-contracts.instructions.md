---
applyTo: "src/core/**,packages/core/**"
---

# Core and contract rules

The repository currently has no confirmed `src/core/` or `packages/core/` directory. Treat this file as provisional until a core module is introduced.

When a matching core directory exists:

- The core owns data models, persistence, plugin interfaces, permissions, and provider adapters.
- Feature modules depend on the core; the core must not import feature modules.
- Version every data model and public interface.
- Optional fields are minor changes. Removing, renaming, or changing field meaning requires a version bump, migration, prior-version fixture, and PR note.
- Never edit a past migration; add a new one.
- Plugins declare permissions and remain isolated from unrelated user data.
- A plugin failure must not corrupt shared state or take down the host.
- Every contract change needs tests for old and new versions.

## Open question

If a future core module is added, update this `applyTo` pattern and document the confirmed path in the PR.
