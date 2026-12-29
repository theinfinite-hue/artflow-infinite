import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleFieldRuntime } from '../src/visual/ParticleFieldRuntime.js';

test('initializes a deterministic, bounded particle population', () => {
  const a = new ParticleFieldRuntime({ count: 32, seed: 7 });
  const b = new ParticleFieldRuntime({ count: 32, seed: 7 });
  assert.deepEqual(a.positions, b.positions);
  assert.equal(a.positions.length, 96);
  assert.ok(Array.from(a.positions).every(Number.isFinite));
});

test('rejects malformed formation targets without changing the current target', () => {
  const field = new ParticleFieldRuntime({ count: 4 });
  const before = field.targetPositions.slice();
  assert.throws(() => field.setFormation(new Float32Array(3)));
  assert.throws(() => field.setFormation(new Float32Array(12).fill(NaN)));
  assert.deepEqual(field.targetPositions, before);
});

test('continues toward a new formation while touch displacement recovers', () => {
  const field = new ParticleFieldRuntime({
    count: 1, seed: 2, stiffness: 30, damping: 10,
    touchStiffness: 48, touchDamping: 13, pulseAmplitude: 0
  });
  field.setFormation(new Float32Array([2, 0, 0]));
  const x = field.positions[0], y = field.positions[1], z = field.positions[2];
  field.applyTouch(x, y, z, 0.2, 2);
  field.step(1 / 60);
  assert.ok(Math.abs(field.touchOffsets[0]) + Math.abs(field.touchOffsets[1]) > 0);
  for (let i = 0; i < 240; i++) field.step(1 / 60);
  assert.ok(Math.abs(field.positions[0] - 2) < 0.03);
  assert.ok(Math.abs(field.positions[1]) < 0.03);
});

test('keeps a subtle pulse during idle and clamps suspended-frame deltas', () => {
  const field = new ParticleFieldRuntime({ count: 1, seed: 3, pulseAmplitude: 0.1 });
  const initial = field.positions.slice();
  field.step(5);
  assert.ok(Math.abs(field.positions[0] - initial[0]) < 0.1);
  assert.ok(Array.from(field.positions).every(Number.isFinite));
});

test('touch impulses are local and ignore invalid input', () => {
  const field = new ParticleFieldRuntime({ count: 20, seed: 5 });
  const affected = field.applyTouch(field.positions[0], field.positions[1], field.positions[2], 0.05, 1);
  assert.ok(affected >= 1);
  assert.equal(field.applyTouch(NaN, 0, 0), 0);
});
