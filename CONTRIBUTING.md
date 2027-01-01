# Contribution Standard: Observe · Discover · Build

This standard is mandatory for **every human and AI contributor**, working on
**any task or artifact in this repository**. It applies to investigation,
planning, design, implementation, debugging, refactoring, testing, documentation,
reviews, maintenance, and release preparation. It is not optional, and it is
not limited to research tasks.

The governing mindset is:

> Observe what others overlook. Measure behavior systematically instead of
> trusting appearances. Discover what others haven't explained. Form hypotheses
> and test them against competing explanations. Build what others can use. Turn
> discoveries into reproducible instruments, methods, and software.

## 1. Observe — establish what is true

Before making claims or changes, understand the relevant current state.

- Inspect the relevant code, documentation, configuration, history, and behavior.
- Reproduce the issue or baseline when practical; measure rather than infer from
  screenshots, assumptions, naming, or a single successful run.
- Record relevant versions, commits, environment, inputs, configuration, and
  reproduction steps.
- Separate direct observations from interpretations and unknowns.
- Preserve useful evidence: logs, test output, traces, screenshots, data, and
  links to authoritative sources.
- Respect repository boundaries and preserve existing contributor changes.

Do not conduct broad, unrelated read-only inspection as a substitute for
progress. Observe the smallest relevant surface, then move the work forward.

## 2. Discover — reason and test, don't guess

For nontrivial behavior, defects, architecture decisions, or uncertain claims:

- State the question and formulate one or more falsifiable hypotheses.
- Consider competing explanations, including simpler causes.
- Define what evidence would support, weaken, or falsify each explanation.
- Choose a proportionate, safe test that can distinguish between them.
- Control variables where practical; record confounders and limitations.
- Include negative results and contradictory evidence.
- Label conclusions honestly: **Observed**, **Supported**, **Hypothesis**,
  **Proposal**, **Inconclusive**, or **Contradicted**.

Not every small mechanical edit needs a formal experiment. Every change does,
however, require enough understanding and validation to justify the claim made
about it. Never present intuition, an attractive demo, or a plausible theory as
verified fact.

## 3. Build — leave something usable and reproducible

Turn the best-supported understanding into useful work.

- Prefer focused, maintainable, reversible changes.
- Define expected behavior and acceptance criteria.
- Add or improve tests, diagnostics, fixtures, benchmarks, tools, or procedures
  where they make behavior reproducible or prevent recurrence.
- Document how to reproduce, operate, validate, and understand meaningful work.
- Keep research/source claims distinct from product-specific interpretation and
  design proposals.
- Re-measure after implementation; a code change is not proof of correctness.
- Record what was actually changed, what was actually tested, results, and
  remaining limitations.

A valuable deliverable can be code, a test, a measurement instrument, a
repeatable method, a well-supported decision, or a documented finding that
prevents a bad change.

## 4. Preserve traceability

For meaningful or consequential work, maintain a practical chain:

**Question → context/evidence → hypotheses and alternatives → test → decision →
implementation → validation → follow-up.**

Link relevant issues, source material, commits, pull requests, files, and test
results. If a stage does not apply, say so briefly; never fabricate evidence or
links. Keep raw observations separate from conclusions.

## 5. Verify and report accurately

- Run the most relevant available checks for the change, within authorized
  scope and available environment.
- Report exact checks run and their actual outcomes.
- Distinguish **proposed**, **implemented**, and **verified** work.
- A passing build does not prove every feature works; a test not run is not a
  passing test.
- If a check is blocked, state the blocker and the remaining uncertainty.
- Review the final diff for scope, regressions, secrets, and unintended changes.

## 6. Protect the repository and its people

- Preserve user and contributor changes; do not reset, clean, overwrite, or
  discard work that is not yours.
- Do not switch branches, rewrite history, commit, push, merge, publish, deploy,
  release, or perform destructive operations unless the applicable project
  instructions and explicit authorization permit it.
- Do not expose credentials, private data, or sensitive logs.
- Keep changes within the repository's purpose and follow its existing
  architecture and additional local instructions.
- If instructions conflict or an action is risky or ambiguous, stop before the
  consequential action and seek clarification.

## 7. Mandatory worker fresh-start and component reconciliation

Every worker must follow [docs/WORKER_FRESH_START.md](docs/WORKER_FRESH_START.md)
before starting or resuming implementation. This is a hard contribution rule:
refresh the repository state, inspect existing component work, avoid duplicate
implementation, and preserve alternatives or combination proposals rather than
silently replacing existing designs.

## 8. The working loop

**Observe → Hypothesize → Compare → Test → Decide → Build → Verify → Observe
again.**

Use judgment about how much ceremony a task needs, but never abandon the
underlying discipline. The expected standard for every contributor—human or
AI—is evidence-led work that produces useful, testable, and honestly reported
results.
