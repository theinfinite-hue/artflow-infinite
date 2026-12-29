# ArtFlow Infinite — Android-Friendly Operator Guide

This guide is for an owner operating primarily from Android.

## Verified state

- The GitHub connector can read the repository, create isolated branches, commit through GitHub and open draft PRs.
- The local Codex shell cannot currently resolve github.com; local clone/build is unavailable in this session.
- GitHub Actions can run independently of the owner's phone when triggered by GitHub.
- No unattended Codex executor, dispatch endpoint, OpenAI API key, repository secret, OIDC trust relationship or repo-connected runner has been verified.
- No merge, release, deployment or production access is part of this workflow.

## Safe owner workflow

1. Open the repository and review the relevant issue, branch and draft PR.
2. Check the PR Actions tab and changed-files view.
3. Ask for clarification or request changes in the PR conversation.
4. Merge only after independent review and required checks pass.
5. For Android runtime checks, install only an identified debug artifact and record device, Android version, navigation mode and result.

## Android interaction safeguards

Android owns Back and predictive Back, Home, Overview/app switching, notifications/Quick Settings and configured Gemini/Assistant activation. ArtFlow must not compete with those system gestures.

Future custom gestures must originate from visible ArtFlow-owned handles inside verified safe content insets, have visible tap and accessibility equivalents, be optional and reversible, and be disabled when insets are unknown. Test both gesture navigation and three-button navigation. Never ask the owner to disable or remap system navigation.

## Recovery

If a PR check fails, inspect the exact job and commit, fix on the isolated branch, rerun after identifying the cause, and record what remains unverified.

If credentials, permissions, a provider or a runner is missing, stop at the documented boundary. Never paste tokens into chat, issues, logs, source or workflow files.
