# ARTFlow.INFINITE: Instructions for Copilot

## Purpose

ARTFlow.INFINITE is a creative environment that brings writing, visual design, music, and code into one workspace. AI assists the person making something. It never replaces their authorship.

## Priorities, in order

1. Do not break existing working behavior.
2. Keep the core modular: clear boundaries, versioned data contracts, and a plugin interface.
3. Build the few user jobs that matter most before adding new ones.
4. Add visual and experiential identity within accessibility and performance limits.

Path-specific rules live in `.github/instructions/` and apply in addition to this file. The current repository has confirmed UI, audio, and provisional core patterns there.

## Before changing code

- Read the directories relevant to the issue and summarize what you found in the PR description.
- For any change that touches more than one module, explain the tradeoffs in the PR description before implementing.
- Preserve existing behavior unless the change explicitly defines a migration.

## Hard rules

- Never store, expose, or delete user data, memory, or credentials without explicit consent and a defined scope.
- Any feature that learns from a person must let that person view, edit, export, and delete what it has learned.
- Do not claim something works unless you ran it. List the tests you ran and the ones you did not.
- Do not overwrite or remove existing functionality without a migration plan.

## When the issue is underspecified

The project vision contains intentions that are not fully written down. Do not invent details to fill the gaps. Choose the smallest option that keeps the core stable, open a draft PR, and state the assumption at the top of the description so a reviewer can challenge it.

## Definition of done

- Tests pass, and new behavior is covered by tests.
- The PR description states what changed, why, what was verified, and what remains open.
- The change leaves the architecture easier to understand, not harder.

## Repository map

This section is incomplete. Until it is filled in, treat every directory as unknown: read before editing, keep changes small, and flag unknowns in the PR description.

- Stable directories: `src/`, `docs/`, `.github/`
- Test command: `npm run build`
- Build command: `npm run build`
- Known fragile areas: LivingForm persistence, PrivateLanguage identity, Web Audio state, and mobile layout
- Current top user jobs, in priority order: create and cultivate organisms; preserve private language and field state; compose and sequence audio; export and import organisms and packs
