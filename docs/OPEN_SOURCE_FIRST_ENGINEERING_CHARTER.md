# Open-Source-First Engineering Charter

**Status:** Proposed baseline policy  
**Scope:** ArtFlow Infinite application, development tooling, build/release pipeline, and optional capability integrations.

This charter makes openness, user freedom, portability, and verifiable quality default engineering constraints. It does not require choosing an inferior tool merely because its source is available, and it does not treat an open-source label as proof of security or quality.

## 1. Product and user-freedom principles

1. The core Living Companion experience must not depend on a single commercial AI provider, proprietary cloud, account system, or hosted API.
2. Prefer local/on-device execution for capabilities where supported devices can meet acceptable latency, memory, battery, privacy, and quality requirements.
3. Preserve useful offline operation. Network access may enhance optional capabilities, but should not silently become a prerequisite for core identity, saved work, or basic creation.
4. Users should retain control of their creations and data through documented export, import, backup, and deletion paths using open or well-documented formats.
5. Avoid telemetry by default. Any diagnostics or analytics must be minimal, documented, consent-aware, and designed to avoid collecting creative content or private language.
6. External services must be optional, clearly disclosed, replaceable, and never required merely to unlock a feature that can reasonably run locally.

## 2. Technology selection

Use this preference order, subject to measured fitness:

1. Open standards and platform APIs.
2. Actively maintained, well-tested open-source projects with compatible licenses.
3. Small, auditable in-house modules where a dependency would add disproportionate complexity or lock-in.
4. Commercial or proprietary services only when they provide a material capability advantage that cannot reasonably be achieved otherwise, and only behind replaceable adapters.

Evaluate candidates for maintenance health, security history, accessibility, mobile/browser support, performance, bundle size, dependency depth, community health, documentation, and exit cost. Do not select a dependency based on popularity or a benchmark headline alone.

Prefer interoperable formats and protocols. Avoid proprietary file formats and undocumented APIs for durable user data.

## 3. AI, models, and inference

- Define provider-neutral capability interfaces for text, vision, audio, embeddings, and other model-backed functions.
- Keep model selection, inference runtime, prompt construction, and orchestration separate from the Living Companion identity and domain state.
- Prefer local inference where hardware, model quality, and licensing permit; use graceful capability tiers for lower-powered devices.
- Support optional remote providers through explicit adapters, with clear privacy, availability, latency, and cost disclosures.
- Never require end users to obtain API keys or provider accounts as the default product path.
- Verify the actual license and use restrictions for model weights, tokenizer, code, training data, and hosted inference separately. “Open weights” does not necessarily mean open source or unrestricted use.
- Keep a deterministic non-model fallback for essential flows where feasible. Do not make the companion's core identity or saved state dependent on a model vendor.

## 4. Licensing and provenance gate

Before adopting code, libraries, models, datasets, fonts, icons, sounds, images, or other assets:

1. Identify the exact upstream project, version, source URL, and copyright/license notice.
2. Verify the license from the upstream source; do not infer it from a repository badge, package name, or search result.
3. Check compatibility with the repository's distribution model and all transitive dependencies.
4. Record required notices, attribution, source-offer, share-alike, patent, trademark, and redistribution obligations.
5. For model assets, separately verify weight, code, dataset, and output-related terms where applicable.
6. Reject unlicensed, provenance-unclear, or incompatible material until reviewed. Publicly accessible code is not automatically open source.
7. Keep a lightweight third-party inventory and update it when dependencies or shipped assets change.

Prefer permissive licenses when they meet the project's needs and preserve downstream adoption, but do not automatically reject strong-copyleft projects. Evaluate obligations deliberately and document the choice. Never remove notices or attempt to evade license terms.

## 5. Architecture and portability

- Use ports/adapters for AI providers, inference engines, storage backends, audio services, and rendering implementations.
- Keep domain logic and LivingForm state independent of Three.js, browser storage, model vendors, and network transports where practical.
- Define versioned, documented schemas for durable user data and exports.
- Keep migrations reversible where feasible and protect user data from quota, corruption, and partial-write failures.
- Avoid provider-specific types leaking into core domain modules.
- Provide a documented path to replace or disable every optional external integration.
- Keep the existing visual identity and Living Companion behavior central; technology choices serve the companion rather than turning the product into a generic tool dashboard.

## 6. Security, privacy, and supply-chain quality

- Minimize dependencies and prefer maintained packages with clear ownership.
- Commit lockfiles and use reproducible installation commands in CI.
- Pin GitHub Actions to verified full commit SHAs where practical; review update cadence and provenance.
- Run automated tests, production builds, dependency vulnerability checks, and static checks appropriate to the project.
- Add an SBOM and license inventory to release artifacts when the build/release pipeline can support them reliably.
- Apply least privilege to CI permissions and secrets. Never place secrets in client bundles or repository history.
- Treat downloaded models, plugins, samples, and user imports as untrusted inputs; validate types, sizes, paths, and parsing boundaries.
- Do not introduce silent telemetry, remote code execution, opaque auto-updaters, or undisclosed data transfers.

## 7. Quality and acceptance gates

An open-source choice is acceptable only when it meets the relevant quality bar:

- Correctness: unit and integration tests for domain behavior and adapter contracts.
- Reliability: failure handling, offline behavior, migrations, and graceful degradation.
- Performance: measured startup, frame time, memory, battery, and bundle impact on representative mobile hardware.
- Accessibility: keyboard, screen-reader, contrast, touch-target, and reduced-motion considerations.
- Security: dependency and input review, least privilege, and privacy impact.
- Maintainability: documented interfaces, upgrade path, ownership, and manageable dependency footprint.
- User freedom: exportability, portability, and no unnecessary vendor or account dependency.

Record trade-offs and known limitations rather than claiming unverified compatibility. A passing desktop build does not establish physical Android performance.

## 8. Research and adoption workflow

For each potentially useful emerging technology:

1. Identify the upstream project and primary documentation.
2. Verify source availability, license, governance, release activity, security posture, and platform support.
3. Compare it against the current implementation and at least one viable alternative.
4. Build a small isolated proof of concept before integrating it into core.
5. Measure quality on representative devices and real app workflows.
6. Document lock-in, data, privacy, maintenance, and migration risks.
7. Propose adoption through an isolated branch and reviewable pull request.

Research findings are proposals, not automatic permission to add dependencies or change product behavior.

## 9. Exceptions

A proprietary service or dependency may be used when it materially improves user outcomes and no reasonable open alternative meets the requirement. The exception must document:

- Why open alternatives are insufficient.
- What user data leaves the device and under what terms.
- Cost, availability, and operational dependencies.
- How the integration can be disabled or replaced.
- The fallback behavior when the service is unavailable.

Exceptions must not undermine the product's core offline, privacy, portability, or user-control commitments without explicit product-owner review.

## 10. Definition of success

ArtFlow Infinite should remain buildable, testable, and useful without any single vendor; preserve user data in portable formats; provide a practical local-first path for intelligent capabilities; and be maintainable by a broad community using documented, auditable tools.

This charter is a proposed engineering baseline. It does not itself change runtime behavior, choose a final repository-wide software license, or authorize adoption of any specific dependency or model.
