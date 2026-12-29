# UI/XUI Tooling

This repository keeps its existing Vite + Three.js architecture. The toolkit adds quality controls and optional rendering effects without migrating the app to React or replacing its living-organism renderer.

## Install

Run `bash scripts/install-ui-tooling.sh`. It installs:

- `postprocessing` (Zlib): optional Three.js effects such as bloom; use selectively and benchmark on mobile GPUs.
- `@playwright/test` (Apache-2.0): desktop and mobile-browser smoke tests.
- `pixelmatch` (ISC): lightweight screenshot-difference primitives for future visual baselines.
- `axe-core` (MPL-2.0): accessibility audits; retain its license and third-party notices when distributing it.

The installer updates `package.json` and `package-lock.json`. Commit both together after installation. The workflow deliberately uses `npm install` so it can bootstrap a branch before a local lockfile refresh; normal reproducible installs should use `npm ci` once the refreshed lockfile is committed.

## Checks

- `npm run build`
- `npm run test:e2e`

Playwright runs a desktop Chromium and Pixel 7 emulation project against the production preview. The CI workflow installs Chromium on Ubuntu. Termux can install the npm packages, but Playwright browser binaries are not guaranteed to work on Android/Termux; use GitHub Actions or a supported desktop host for browser execution.

## Rendering guardrails

Do not enable bloom or other full-screen effects globally by default. Prototype effects behind a feature flag, respect reduced-motion/low-power modes, and measure frame time, GPU memory and battery impact on real Android hardware. Do not add OGL or tsParticles alongside the existing Three.js/custom-particle architecture without a measured need.
