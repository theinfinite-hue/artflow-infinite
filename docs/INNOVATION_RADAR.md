# ArtFlow Infinite — Innovation Radar

**Status:** current operating process. This is research and planning, not unattended implementation.

## Purpose

Find meaningful advances that strengthen one persistent Living Companion across:

- Living Companion: identity, continuity, memory and private language.
- Living Environment: geometry, movement, touch, sensors, audio and accessibility.
- Intelligence & Orchestration: reasoning, research, tools, agents and creative capabilities.

Research is valuable only when it produces an evidence-backed choice or a justified decision not to act.

## Evidence

Prefer primary sources: official specifications, release notes, API documentation, security advisories, maintainer repositories, technical reports and papers. Use independent evaluations only when methods are reproducible. Record publication/release date, access date, exact version, URL and what the source actually demonstrates. Separate demos from supported, maintainable capabilities.

## Evaluation

Assess every candidate for user value, compatibility with the current web/Android runtime, maturity, licensing and attribution, security/privacy, battery and performance, latency, storage, cost, maintenance burden, coherence with the Companion identity, and reversibility.

## Decision classes

- **Investigate:** evidence is incomplete; no implementation issue yet.
- **Prototype:** small isolated experiment with measurable acceptance criteria.
- **Adopt:** evidence and prototype support a bounded production change.
- **Defer:** potentially useful, but value, maturity, cost or timing is insufficient.
- **Reject:** conflicts with identity, privacy, safety, accessibility, licensing or technical reality.

Do not create work merely to show activity. Avoid duplicate issues and feature proliferation.

## Routing

1. Record the opportunity in EVOLUTION_REGISTER.md or the technology-opportunity issue form.
2. Compare it with current open issues and PRs.
3. Create one implementation-ready issue only when the evidence, problem, scope and acceptance criteria are concrete.
4. Obtain owner approval for consequential or external actions.
5. Implement on an isolated branch, run tests/builds, and open a draft PR.
6. Review independently; human approval is required before merge, release or deployment.
7. Record what was researched, implemented, tested and blocked.

Until a supported Codex executor and authentication path are verified, this process stops at planning and manual PR preparation.
