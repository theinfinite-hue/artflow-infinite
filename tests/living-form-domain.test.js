import test from 'node:test';
import assert from 'node:assert/strict';
import { LivingForm } from '../src/visual/LivingForm.js';
import { applyLivingSignal, getLivingExpression } from '../src/visual/LivingExpression.js';

test('LivingForm.tick advances organism state without touching its mesh', () => {
  const mesh = {
    position: { x: 2, y: -1, z: 3 },
    rotation: { x: 0.1, y: 0.2, z: 0.3 },
    scale: { x: 1.2, y: 1.2, z: 1.2 }
  };
  const before = structuredClone(mesh);
  const form = new LivingForm({ mesh });
  form.tick(1 / 60, { bass: 0.2, mid: 0.3, high: 0.1 });
  assert.deepEqual(mesh, before);
  assert.ok(form.age > 0);
});

test('reduced motion suppresses scale pulses and heartbeat animation', () => {
  const form = {
    id: 'org_reduced_motion',
    age: 1,
    energy: 0.8,
    mood: 0,
    autonomy: 0.5,
    baseScale: 1
  };
  applyLivingSignal(form, 'scalePulse', 1);
  applyLivingSignal(form, 'heartbeat', 1);
  const expression = getLivingExpression(form, {
    dt: 1 / 60,
    bands: { bass: 1, mid: 1, high: 1 },
    reducedMotion: true
  });
  assert.equal(expression.scale, 1);
  assert.deepEqual(expression.position, { x: 0, y: 0, z: 0 });
  assert.deepEqual(expression.rotation, { x: 0, y: 0, z: 0 });
});
