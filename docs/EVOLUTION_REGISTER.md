# Evolution & Discovery Register

This register is the bridge between emerging technology and responsible ArtFlow evolution. It is a curated decision process, not an instruction to adopt every new release.

## Opportunity record template
For each candidate, capture:
- Name, source URL, discovery date and maintainer.
- What changed and what evidence supports it.
- ArtFlow domains affected (organisms, visuals, audio, intelligence, interaction, mobile, infrastructure).
- Maturity: research, experimental, preview, stable or widely deployed.
- Compatibility with current runtime, Android/Web constraints and existing data.
- Licensing, attribution and commercial-use terms.
- Security, privacy, safety and supply-chain risks.
- Performance, battery, latency, storage and network impact.
- Cost and operational requirements.
- User value and coherence with VISION_CHARTER.md.
- Small experiment, measurable acceptance criteria and rollback plan.
- Decision: investigate, prototype, adopt, defer or reject, with rationale.

## Evaluation principles
Prefer evidence over novelty. Verify official documentation, release notes, repositories and independent evaluations. Distinguish demos from production-ready APIs. Consider whether the technology can be isolated behind an adapter and whether it creates lock-in. Do not add dependencies without checking maintenance, licensing, security and mobile performance.

## Routing to implementation
1. Discover and record an opportunity.
2. Compare it with current architecture and user value.
3. Create a scoped GitHub issue with evidence, risks and acceptance criteria.
4. Ask Codex to investigate/implement on an isolated branch.
5. Require tests, build evidence and a reviewable PR.
6. Obtain human approval before merge, release or deployment.

No background monitoring or autonomous implementation should be claimed unless the corresponding authenticated workflow is actually configured and verified.
