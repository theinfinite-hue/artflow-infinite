# Technology Selection Standard

This standard applies to every utility, library, framework, runtime, service, API, model, hosting provider, build system, and development platform selected for any project in this network.

## Mission

Build and share durable technological capability. Prefer tools that people can inspect, run, repair, extend, redistribute, and improve together. Avoid unnecessary dependence on proprietary gatekeepers, recurring payments, usage meters, closed platforms, or ecosystems that make continued progress conditional on a vendor's permission or pricing.

## Default selection order

1. **Open and community-governed:** Prefer actively maintained projects with public source, a clear license, transparent governance, and meaningful community participation.
2. **Local and self-hostable:** Prefer offline-capable and locally runnable software; use self-hosting when it is practical and secure.
3. **Portable and interoperable:** Prefer open standards, documented formats and protocols, replaceable components, exportable data, and minimal vendor-specific glue.
4. **Reusable and contributable:** Prefer tools we can improve, upstream fixes to, package for others, or use to strengthen shared infrastructure.
5. **Economically independent:** Avoid mandatory subscriptions, paid credits, metered APIs, proprietary build minutes, per-user licensing, and recurring cloud costs when a capable alternative exists.
6. **Maintainable and secure:** Evaluate release activity, maintainers, issue response, security practices, dependency health, vulnerability history, provenance, and supply-chain exposure.
7. **License-compatible:** Verify the actual license, obligations, patent terms, redistribution rights, and compatibility with the consuming project. A public repository is not automatically open source.

## Required evaluation before adoption

For each material new utility or service, record:

- The concrete capability needed and why existing project code cannot provide it.
- At least one credible open-source/local alternative, or why none is viable.
- License and compatibility with the project.
- Whether it works offline or can be self-hosted.
- Whether it requires an account, API key, telemetry, external network, or proprietary data format.
- Full cost profile: subscription, usage, hosting, storage, bandwidth, build minutes, support, and migration costs.
- Security posture, maintenance health, community governance, and supply-chain risk.
- Data ownership, export path, portability, and replacement plan.
- Whether our use can contribute improvements back to the community.

Do not adopt a dependency solely because it is popular, convenient, bundled into a tutorial, or free to start.

## Decision rules

- If a capable, secure, maintained, license-compatible open-source option meets the need, choose it over a paid proprietary service.
- If two open options are viable, compare sustainability, governance, security, portability, and community benefit—not popularity alone.
- If no viable open option exists, first consider implementing the narrow capability ourselves or using a temporary, replaceable bridge.
- A proprietary or paid dependency requires a documented, concrete capability gap and an explicit explanation of its cost, lock-in, data implications, and exit path. Do not make it a hidden or mandatory dependency.
- Never put core functionality behind a paid account, API key, metered service, or vendor-controlled license check when a reasonable independent implementation is possible.
- Do not add analytics, telemetry, crash reporting, remote fonts, hosted assets, or third-party SDKs by default. Add only when justified, privacy-conscious, optional where possible, and documented.
- Do not remove a dependency merely because it is proprietary if doing so would break essential functionality or create a security/maintenance regression. First establish a tested replacement or a safe removal plan.
- Avoid replacing one monopoly dependency with another. Prefer open protocols and multiple interoperable implementations.

## Implementation and lifecycle

- Keep critical workflows reproducible on user-controlled hardware wherever practical.
- Pin and audit dependencies; minimize transitive dependencies and privileged automation.
- Keep user data in documented, exportable formats.
- Provide graceful offline behavior and clear failure modes.
- Maintain migration notes when replacing a service or format.
- Reassess dependencies periodically and when pricing, licensing, governance, ownership, or service terms change.
- When useful, contribute fixes, documentation, translations, tests, and funding to the upstream projects we rely on.

## Review outcomes

Every review should conclude with one of:

- **ADOPT:** Meets the standard; document why and how it is used.
- **KEEP:** Existing dependency remains justified; record cost and exit considerations.
- **REPLACE:** A viable open alternative exists; plan and test migration before removal.
- **REMOVE:** Unneeded or harmful dependency can be removed safely.
- **EXCEPTION:** No viable open alternative currently meets the requirement; document the gap, exposure, owner, review date, and exit plan.

## Guiding principle

**Build technological capability that compounds for everyone, rather than rent capability indefinitely from someone else.**
