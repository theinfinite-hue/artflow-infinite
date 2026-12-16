import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFile(join(root, path), 'utf8');

test('preserves identity and static mobile-shell source contracts', async () => {
  const [index, css, main, readme] = await Promise.all([
    read('index.html'),
    read('src/style.css'),
    read('src/main.js'),
    read('README.md')
  ]);

  assert.ok(index.includes('id="visual-stage"'), 'the visible ArtFlow-owned stage must remain present');
  assert.ok(index.includes('ARTFLOW <span>INFINITE</span>'), 'the companion identity must remain visible');
  assert.match(css, /env\(safe-area-inset-top/);
  assert.match(css, /env\(safe-area-inset-bottom/);

  // These are source-level assertions only. They verify that expected pointer
  // listener registrations and code expressions remain in the source; they do
  // not execute events or prove browser/device interaction works.
  assert.match(main, /renderer\.domElement\.addEventListener\('pointerdown'/);
  assert.match(main, /renderer\.domElement\.addEventListener\('pointermove'/);
  assert.match(main, /renderer\.domElement\.addEventListener\('pointerup'/);
  assert.match(main, /clientX - rect\.left/);
  assert.match(main, /clientY - rect\.top/);
  assert.match(main, /finalizeDrawing\(\)/);
  assert.match(css, /\.visual-stage canvas[^{]*\{[^}]*touch-action:\s*none/s);

  // Ordinary visible navigation remains present in the shell.
  assert.ok(index.includes('id="toggle-panel"'));
  assert.ok(index.includes('id="fullscreen"'));
  assert.match(readme, /LivingForms/);
  assert.match(readme, /Private Language/);
});

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git' || entry.name === 'test') continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectSourceFiles(path));
    else if (/\.(js|mjs|json|html|css|ya?ml)$/.test(extname(entry.name))) files.push(path);
  }
  return files;
}

test('flags high-confidence credential patterns in repository source/config', async () => {
  // This heuristic is not proof that the repository contains no secrets. It
  // scans selected text extensions under the checkout, but skips tests,
  // dependencies, build output and Git metadata. It cannot detect every
  // proprietary token format, encoded/obfuscated value, runtime-generated
  // secret, or credentials stored outside this checkout. Use GitHub secret
  // scanning and dedicated secret-scanning tools as additional controls.
  const files = await collectSourceFiles(root);
  const contents = await Promise.all(files.map(async (path) => [path, await readFile(path, 'utf8')]));
  const secretPatterns = [
    /\bsk-[A-Za-z0-9]{20,}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bOPENAI_API_KEY\b/i,
    /\b(api[_-]?key|access[_-]?token|secret)\s*[:=]\s*['"][^'"]{12,}['"]/i,
    /\bAuthorization\s*:\s*Bearer\s+[A-Za-z0-9._-]{20,}/i
  ];

  for (const [path, content] of contents) {
    for (const pattern of secretPatterns) {
      assert.doesNotMatch(content, pattern, `possible credential pattern in ${path}`);
    }
  }
});
