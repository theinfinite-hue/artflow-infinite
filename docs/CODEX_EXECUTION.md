# Codex Execution and Authentication Boundary

## Configured

GitHub Actions provide CI/build validation, and the authenticated GitHub connector supports repository inspection, isolated branch creation, commits and draft PRs.

## Not configured

No supported unattended Codex executor is verified. This repository does not prove a Codex dispatch endpoint, executor, repository secret, OpenAI API key, OIDC trust relationship or repo-connected runner. This is an intentional fail-closed state.

## Owner setup required before real dispatch

The owner must choose a supported Codex integration and configure it through its official UI or documentation. The integration must document its identity, endpoint, authentication method, minimum scopes, GitHub OIDC claims or narrowly scoped secret requirements, allowed repositories/branches/triggers, isolated-branch and draft-PR behavior, approvals, cancellation, audit logs, data retention, cost and revocation.

Do not create credentials in source, commits, workflow logs or client bundles. Do not broaden repository permissions to make an unknown integration work.

## Execution boundary

A future workflow may accept an approved issue, verify repository and branch context, create one task branch, run tests/builds and open or update a draft PR. It must fail closed when issue, credential, permissions, test command, repository context or target branch is invalid. It must never merge, release, deploy, access production or silently modify main.

Until activation is verified, use the innovation radar for planning and the interactive Codex session for explicitly authorized isolated work.
