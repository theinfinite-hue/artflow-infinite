#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v npm >/dev/null 2>&1 || { echo "npm is required (Node.js 18+)."; exit 1; }

echo "Installing ArtFlow's selected open-source UI/XUI toolkit..."
npm install postprocessing
npm install --save-dev @playwright/test pixelmatch axe-core
npm pkg set 'scripts.test:e2e=playwright test' 'scripts.test:e2e:ui=playwright test --ui'

if [[ "${INSTALL_PLAYWRIGHT_BROWSER:-0}" == "1" ]]; then
  npx playwright install chromium
fi

echo
echo "Installed packages and updated package.json/package-lock.json."
echo "Run: npm run build"
echo "Run browser checks on a supported desktop/CI host: npm run test:e2e"
echo "On Termux, set INSTALL_PLAYWRIGHT_BROWSER=1 only if your environment supports Playwright's Chromium binary."
