import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFile(join(root, path), 'utf8');

test('preserves the living companion identity and mobile interaction contract', async () => {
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

  // Verify the behavior path, not only the CSS declaration: the rendered canvas
  // receives pointer events, pointer coordinates are normalized against its
  // bounds, and pointer-up finalizes draw interaction.
  assert.match(main, /renderer\.domElement\.addEventListener\('pointerdown'/);
  assert.match(main, /renderer\.domElement\.addEventListener\('pointermove'/);
  assert.match(main, /renderer\.domElement\.addEventListener\('pointerup'/);
  assert.match(main, /clientX - rect\.left/);
  assert.match(main, /clientY - rect\.top/);
  assert.match(main, /finalizeDrawing\(\)/);
  assert.match(css, /touch-action:\s*none/);

  // Ordinary visible navigation remains available in the shell.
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

test('does not expose high-confidence credentials in tracked source', async () => {
  // This is a high-confidence static scan, not a secret-proof system. It
  // catches common provider keys, bearer tokens, and key assignments, but
  // cannot detect every proprietary credential format or secrets introduced
  // dynamically at runtime. GitHub secret scanning remains authoritative.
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
