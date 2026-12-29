import test from 'node:test';
import assert from 'node:assert/strict';
import { createTextTargets } from '../src/visual/ParticleTextComposer.js';

const viewport = {
  samples: [{ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 200, y: 100 }],
  count: 3,
  viewportWidth: 200,
  viewportHeight: 100,
  worldWidth: 8,
  worldHeight: 4
};

test('maps sampled text pixels into centered world-space targets', () => {
  const targets = createTextTargets(viewport);
  assert.deepEqual(Array.from(targets), [-4, 2, 0, 0, 0, 0, 4, -2, 0]);
});

test('resamples deterministically into a fixed particle allocation', () => {
  const a = createTextTargets({ ...viewport, count: 7 });
  const b = createTextTargets({ ...viewport, count: 7 });
  assert.deepEqual(a, b);
  assert.equal(a.length, 21);
});

test('supports empty allocations and explicit depth', () => {
  assert.equal(createTextTargets({ ...viewport, count: 0 }).length, 0);
  const targets = createTextTargets({ ...viewport, count: 1, centerX: 2, centerY: 3, z: 0.5 });
  assert.deepEqual(Array.from(targets), [-2, 5, 0.5]);
});

test('rejects invalid dimensions and samples', () => {
  assert.throws(() => createTextTargets({ ...viewport, viewportWidth: 0 }));
  assert.throws(() => createTextTargets({ ...viewport, samples: [] }));
  assert.throws(() => createTextTargets({
    ...viewport, samples: [{ x: Infinity, y: 1 }]
  }));
});
