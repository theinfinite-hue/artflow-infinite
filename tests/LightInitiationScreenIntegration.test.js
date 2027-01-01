import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('L.I.G.H.T. initiation is the launch gate with the exact charger instruction', () => {
  assert.match(html, /Connect Charger to Spark your L\.I\.G\.H\.T/);
  assert.match(html, /id="light-manual-start"/);
  assert.doesNotMatch(html, /ENTER STUDIO/);
  assert.match(main, /new PowerStateAdapter\(\)/);
  assert.match(main, /powerState\.charging\) begin\('charger'\)/);
  assert.match(main, /manual\.onclick = \(\) => begin\('manual'\)/);
});

test('particle field updates inside the existing VisualEngine frame owner', () => {
  assert.equal((main.match(/new THREE\.WebGLRenderer/g) || []).length, 1);
  assert.equal((main.match(/requestAnimationFrame\(this\.animate\)/g) || []).length, 1);
  assert.match(main, /this\.lightParticleField\?\.update\(dt \* 1000, t\)/);
  assert.match(main, /new LightParticleField\(visual, scheduler/);
  assert.doesNotMatch(main, /requestAnimationFrame\(advanceBurst\)/);
});

test('early shaping and safe pause/resume controls are present without clearing the field', () => {
  assert.match(html, /id="light-field-pause"/);
  assert.match(html, /id="light-field-resume"/);
  assert.match(html, /id="light-field-shape"/);
  assert.match(main, /scheduler\.pause\(\)/);
  assert.match(main, /scheduler\.resume\(\)/);
  assert.match(main, /visual\.lightParticleField\.beginShaping\(\)/);
  assert.match(main, /Shaping mode · Your particle field is preserved/);
});

test('readiness cue is hidden until the density threshold callback', () => {
  assert.match(html, /id="light-shaping-invitation"[^>]*hidden/);
  assert.match(main, /onReady: \(\) =>/);
  assert.match(main, /cue\.hidden = false/);
});
