import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleField } from '../src/visual/ParticleField.js';

test('same seed produces identical stable particle identities and positions', () => {
  const a = new ParticleField({ columns: 8, rows: 6, seed: 42 });
  const b = new ParticleField({ columns: 8, rows: 6, seed: 42 });
  assert.equal(a.count, 48);
  assert.deepEqual(Array.from(a.ids), Array.from(b.ids));
  assert.deepEqual(Array.from(a.x), Array.from(b.x));
  assert.deepEqual(Array.from(a.y), Array.from(b.y));
});

test('different seeds produce different deterministic layouts', () => {
  const a = new ParticleField({ columns: 8, rows: 6, seed: 42 });
  const b = new ParticleField({ columns: 8, rows: 6, seed: 43 });
  assert.notDeepEqual(Array.from(a.x), Array.from(b.x));
});

test('localized disturbance propagates and remains bounded', () => {
  const field = new ParticleField({ columns: 12, rows: 12, seed: 7, jitter: 0, waveSpeed: 4 });
  const center = 6 * 12 + 6;
  field.disturb(field.baseX[center], field.baseY[center], 4, 0.1);
  assert.ok(field.velocity[center] > 0);
  for (let i = 0; i < 60; i += 1) field.step(1 / 60);
  assert.ok(field.z.some((value) => Math.abs(value) > 0));
  assert.ok(field.z[center + 1] > 0, 'wave should reach an initially undisturbed neighbor');
  for (const value of field.z) {
    assert.ok(Number.isFinite(value));
    assert.ok(Math.abs(value) <= field.maxDisplacement);
  }
});

test('invalid or suspended-frame deltas cannot destabilize the field', () => {
  const field = new ParticleField({ columns: 5, rows: 5 });
  assert.throws(() => field.disturb(0, 0, 1, Infinity), TypeError);
  field.disturb(0, 0, 2, 2);
  field.step(Number.NaN);
  field.step(-1);
  field.step(10);
  for (const value of field.z) assert.ok(Number.isFinite(value));
});

test('snapshot round-trip preserves simulation state', () => {
  const original = new ParticleField({ columns: 7, rows: 5, seed: 99 });
  original.disturb(0, 0, 1.5, 2);
  for (let i = 0; i < 12; i += 1) original.step(1 / 60);
  const restored = ParticleField.fromJSON(original.toJSON());
  assert.deepEqual(Array.from(restored.z), Array.from(original.z));
  assert.deepEqual(Array.from(restored.velocity), Array.from(original.velocity));
  assert.deepEqual(Array.from(restored.ids), Array.from(original.ids));
});

test('rejects malformed dimensions and incompatible snapshots', () => {
  assert.throws(() => new ParticleField({ columns: 1 }), RangeError);
  assert.throws(() => new ParticleField({ spacing: Infinity }), RangeError);
  assert.throws(() => new ParticleField({ waveSpeed: Infinity }), RangeError);
  assert.throws(() => ParticleField.fromJSON({ version: 1, columns: 3, rows: 3, z: [], velocity: [] }), RangeError);
});


test('snapshot round-trip preserves the exact seeded lattice configuration', () => {
  const original = new ParticleField({
    columns: 7, rows: 5, seed: 99, spacing: 0.37, jitter: 0.21
  });
  const restored = ParticleField.fromJSON(original.toJSON());
  assert.equal(restored.jitter, original.jitter);
  assert.deepEqual(Array.from(restored.x), Array.from(original.x));
  assert.deepEqual(Array.from(restored.y), Array.from(original.y));
});

test('snapshot import rejects non-finite or out-of-range simulation state', () => {
  const snapshot = new ParticleField({ columns: 3, rows: 3, jitter: 0 }).toJSON();
  const invalidDisplacement = structuredClone(snapshot);
  invalidDisplacement.z[0] = Number.POSITIVE_INFINITY;
  assert.throws(() => ParticleField.fromJSON(invalidDisplacement), /invalid displacement/);

  const excessiveDisplacement = structuredClone(snapshot);
  excessiveDisplacement.z[0] = snapshot.maxDisplacement + 0.01;
  assert.throws(() => ParticleField.fromJSON(excessiveDisplacement), /invalid displacement/);

  const invalidVelocity = structuredClone(snapshot);
  invalidVelocity.velocity[0] = Number.NaN;
  assert.throws(() => ParticleField.fromJSON(invalidVelocity), /invalid velocity/);
});
