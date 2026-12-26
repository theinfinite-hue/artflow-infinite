# ArtFlow Infinite — Self-Service Guide

ArtFlow Infinite is a local-first creative environment built around the Living Core: persistent creative state, expressive visual systems, and an optional Living Companion. This guide is the starting point for a contributor or an automated coding assistant arriving without prior conversation context.

## Start here
1. Read [Architecture](architecture/OVERVIEW.md).
2. Read the repository README and `package.json` before changing dependencies or scripts.
3. Install the Node.js version supported by the project and run `npm install`.
4. Run `npm run build` before and after a change.
5. Use the existing development script from `package.json`; do not invent replacement commands.

## Operating principles
- Preserve the client-first Vite/PWA direction and avoid mandatory cloud credentials.
- Keep the Living Companion optional and provider-neutral. Core creative functionality must not depend on an external model.
- Treat identity, serialized state, and rendering as separate concerns.
- Keep user-created content recoverable. Do not silently replace or migrate stored data.
- Prefer small, reversible changes with tests or reproducible manual checks.
- Do not claim a feature works until it has been exercised in the application.

## Change workflow
1. Identify the owning subsystem and read its current implementation.
2. Record the expected behavior and compatibility impact.
3. Implement the smallest complete vertical slice.
4. Add or update tests where the repository has a suitable test harness.
5. Run `npm run build` and all relevant available tests.
6. Record limitations, manual verification steps, and any migration requirements.

## Persistence checklist
Before changing persistence, inspect the actual storage adapters and call sites. Determine which data is stored in localStorage, IndexedDB, files, or memory; document the authoritative owner for each data type. Do not infer the storage backend from older documentation. Version serialized formats and provide safe migration/rollback behavior before changing them.

## Diagnostics
When a build or runtime failure occurs, capture the exact command, environment, error, and reproduction steps. Separate environment failures from application failures. Avoid deleting caches, user data, or lockfiles as a first response.

## Extension contract
New capabilities should declare: purpose, inputs, outputs, owned state, permissions, persistence needs, failure behavior, tests, and user-visible fallback. Prefer capability interfaces over direct coupling between unrelated subsystems.

## Definition of done
A change is done only when its behavior is documented, its relevant checks pass, persistence and compatibility risks are addressed, and any unverified behavior is clearly labelled.

## Living field recovery

The living field is stored as a versioned local record (`artflow-organism-field-v1`). `src/visual/LivingFieldStore.js` owns bounded encode/decode behavior; the runtime recreates saved organisms through the visual engine's shape factory before creating default starter organisms, preventing startup defaults from overwriting a saved field. New organisms are saved immediately, and the field is persisted when the app is backgrounded or hidden. The current store caps records at 500 and skips malformed entries. Browser storage can still be cleared by the user or unavailable in constrained/private contexts, so use **EXPORT SELECTED** to create a portable `.organism.json` backup and **IMPORT .ORGANISM** to restore one (imports are limited to 64 KiB and validated before the scene changes). Normal active sessions autosave every 30 seconds; page-hide/background events also trigger a save. Removing a form from the scene removes it from the saved organism collection. Run `npm test` for the storage codec tests and `npm run build` for the production bundle.
