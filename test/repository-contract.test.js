import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('preserves the living companion identity and mobile-safe viewport contract', async () => {
  const [index, css, readme] = await Promise.all([
    read('index.html'),
    read('src/style.css'),
    read('README.md')
  ]);

  assert.match(index, /viewport-fit=\\?"cover\\?"/);
  assert.match(index, /ARTFLOW\\s+<span>INFINITE<\\/span>/);
  assert.match(css, /env\\(safe-area-inset-top/);
  assert.match(css, /env\\(safe-area-inset-bottom/);
  assert.match(css, /touch-action:\\s*none/);
  assert.match(readme, /LivingForms/);
  assert.match(readme, /Private Language/);
});

test('does not expose credentials in client source', async () => {
  const [index, main] = await Promise.all([
    read('index.html'),
    read('src/main.js')
  ]);

  assert.doesNotMatch(index, /(sk-[A-Za-z0-9]|OPENAI_API_KEY|Authorization:)/i);
  assert.doesNotMatch(main, /(sk-[A-Za-z0-9]|OPENAI_API_KEY|Authorization:)/i);
});
