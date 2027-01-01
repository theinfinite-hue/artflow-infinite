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
  assert.equal((main.match(/requestAnimationFrame\(this\.animate\)/g) || []).length, 2);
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

test('pinch gestures and accessible compass buttons drive the same first-form mapping', () => {
  assert.match(main, /new LightCompassGestureController/);
  assert.match(main, /onDirection: \(\{ direction, strength \}\) => applyCompassDirection/);
  assert.match(main, /data-light-direction/);
  assert.match(main, /visual\.lightParticleField\.applyDirection\(direction, strength\)/);
  assert.match(main, /if \(progress\.complete\) visual\.controls\.enabled = true/);
  for (const direction of ['N', 'S', 'E', 'W']) {
    assert.match(html, new RegExp('data-light-direction="' + direction + '"'));
  }
});

test('the L.I.G.H.T. field is checkpointed and restored across app re-entry', () => {
  assert.match(main, /artflow\.lightInitiation\.v1/);
  assert.match(main, /JSON\.stringify\(visual\.lightParticleField\.toJSON\(\)\)/);
  assert.match(main, /LightParticleField\.fromJSON\(visual, snapshot/);
  assert.match(main, /document\.addEventListener\('visibilitychange'/);
  assert.match(main, /saveLightFieldSnapshot\(\);[\s\S]{0,160}lightSaveTimer/);
  assert.match(main, /scheduler\.pause\(\)/);
  assert.match(main, /scheduler\.resume\(\)/);
});

test('readiness cue is hidden until the density threshold callback', () => {
  assert.match(html, /id="light-shaping-invitation"[^>]*hidden/);
  assert.match(main, /const onReady = \(\) =>/);
  assert.match(main, /cue\.hidden = false/);
});
