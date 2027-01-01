# Worker Fresh-Start and Component Reconciliation

This policy is mandatory for every AI or automated worker starting or resuming
implementation work on ArtFlow Infinite.

## At the beginning of every task

1. Refresh remote-tracking refs with `git fetch --all --prune` when a remote is
   configured and credentials/network access are available. This does not
   authorize branch switching, rebasing, merging, resetting, cleaning, stashing,
   committing, or pushing.
2. Record the current branch, HEAD commit, upstream branch and divergence,
   recent commits, and `git status --short`.
3. If the refresh fails, the branch is behind its upstream/default branch, or
   the working tree has pre-existing changes, stop implementation. Preserve
   the checkout and report the exact blocker; read-only inspection is allowed.
4. Read the current component implementation, relevant local guidance, open
   pull requests/issues, and recent history before planning a change.
5. Assign a stable, narrow `component_key` to the task.

Examples of component keys for this repository:

- `artflow.launcher.gesture-navigation`
- `artflow.companion.memory`
- `artflow.visual.particle-geometry`
- `artflow.audio.engine`
- `artflow.mobile.one-hand-layout`

## Reconcile before implementing

- Search existing work for the exact component and requested behavior. Do not
  assume a feature is missing because a task or issue is still open.
- If the current implementation already satisfies the requirement, reuse it
  and stop duplicate implementation. Report the existing files and evidence.
- If it partially satisfies the requirement, extend that implementation rather
  than creating a competing replacement.
- If a different design may be better, preserve the current design and document
  the new one as an **alternative**, with benefits, trade-offs, evidence, and
  the specific problem it solves.
- If both designs have useful properties, propose a **combination** and explain
  how they can coexist or integrate.
- Do not delete, overwrite, or silently replace an existing approach because a
  worker prefers a different implementation.
- Check for active work on the same component and coordinate rather than
  starting parallel implementations.

## Refresh during work

Repeat the repository and component check before each major implementation
phase and before reporting completion. If the remote branch, default branch,
working tree, component implementation, or another worker's progress changed,
reconcile again before writing more code.

Never automatically rebase, merge, reset, clean, stash, or overwrite a user's
work. If a safe continuation requires one of those actions, request approval.

## Required task/PR evidence

Every meaningful implementation PR must state:

- component key and starting branch/HEAD;
- the existing implementation found and whether it was reused or extended;
- the reconciliation decision: reuse, extend, alternative, combination, or
  no-overlap;
- alternatives considered and why they were retained, rejected, or combined;
- exact files changed and checks actually run;
- any unresolved overlap, stale-state warning, or unverified behavior.

A passing build is not proof that the component requirement is complete.
Keep alternatives available for later review; a proposal is not accepted merely
because a worker created it. Human review decides which approach is adopted.

## IDN coordinator integration

When the IDN protocol-v2 worker coordinator is integrated and used by this
worker, use its `prepare_worker_envelope` and fresh-start context as the
machine-enforced path. Until then, follow this policy manually; do not claim
that a background worker is automatically enforcing it unless its runner has
been verified.
