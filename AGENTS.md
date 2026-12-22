# Agent Instructions — ArtFlow Infinite

## Required context
Before changing code, read:
1. `docs/CORE_PREMISE_AND_AI_PROTOCOL.md` in full. It is the project identity and contribution protocol.
2. `docs/DEVELOPMENT.md` for architecture, extension points, and current roadmap.
3. Any narrower instructions in the directory being changed.

The core premise and the contribution-log requirement in the north-star document are mandatory. Append a dated, signed contribution-log entry for every meaningful implementation change. Do not rewrite or remove historical entries.

## Product boundary
ArtFlow Infinite is a mobile-first living geometric companion, not a conventional audiovisual workstation, sequencer, or generic chatbot. Preserve the inseparable dimensions of:
- **Living embodiment:** geometric organisms with persistent state, memory, autonomy, and recognizable visual identity.
- **Private language:** stable organism–human signal bindings learned through shared experience.
- **Orchestration and capability:** creative, audio, research, and other capabilities serve the companion and are expressed through its identity; they must not replace that identity with a generic tool dashboard.

Keep the canvas/organism experience central, controls thumb-reachable, and phone layouts stable, readable, and scalable. Prefer progressive disclosure and coherent interaction over adding more permanent controls.

## Engineering safeguards
- Inspect the current implementation and relevant tests before editing. Prefer small, reversible changes that fit existing architecture.
- Preserve user changes, local data compatibility, existing exports/imports, and working PWA/native packaging.
- Do not introduce API keys, credentials, personal data, or secrets into client code or repository history.
- Treat sensors, microphone, camera, location, and external integrations as purpose-limited and consent-based. Do not infer private thoughts, identity, intent, deception, or withheld information.
- Do not add dependencies or broad refactors unless the feature requires them and the impact is justified.
- Do not claim a feature is complete based only on generated files or a successful build; verify its user-visible behavior where feasible.

## Validation
- Inspect `package.json` and the repository for the actual available test commands; do not assume a test script exists.
- Run the relevant tests that are present and run `npm run build` for production-build validation when dependencies are available.
- Report commands run, results, and any unverified device/browser behavior separately.
- Never silently change dependency versions, lockfiles, application identifiers, or build/release configuration as incidental cleanup.

## Authorization
Work only in this repository for ArtFlow Infinite tasks. Do not copy Coin It!/Living Coin source, package identities, secrets, build configuration, or project state into this repository. Do not commit, push, merge, deploy, publish, or release unless the user has explicitly authorized that specific action. Preserve unrelated and pre-existing changes.
