import test from 'node:test';
import assert from 'node:assert/strict';
import { LivingForm } from '../src/visual/LivingForm.js';
import { composeVisualTransform } from '../src/visual/transformComposer.js';

function makeMeshSpy() {
  const writes = [];
  return {
    writes,
    position: { x: 2, y: -1, z: 0.5 },
    rotation: { x: 0.1, y: 0.2, z: 0.3 },
    scale: { setScalar(value) { writes.push(['scale', value]); } }
  };
}

test('LivingForm tick advances domain state and returns a projection without mutating its mesh', () => {
  const mesh = makeMeshSpy();
  const form = new LivingForm({ mesh });
  const initialAge = form.age;

  const expression = form.tick(0.016, { bass: 0.2, mid: 0.3, high: 0.1 }, 7.8);

  assert.equal(form.age, initialAge + 0.016);
  assert.deepEqual(mesh.writes, []);
  assert.deepEqual(mesh.position, { x: 2, y: -1, z: 0.5 });
  assert.deepEqual(mesh.rotation, { x: 0.1, y: 0.2, z: 0.3 });
  assert.ok(Number.isFinite(expression.scaleMultiplier));
  assert.ok(Number.isFinite(expression.rotationDelta.x));
  assert.ok(Number.isFinite(expression.rotationDelta.y));
  assert.ok(Number.isFinite(expression.rotationDelta.z));
  assert.ok(Number.isFinite(expression.positionDelta.x));
  assert.ok(Number.isFinite(expression.positionDelta.y));
});

test('LivingForm tick clamps stalled frame time and signal inputs', () => {
  const form = new LivingForm();
  const expression = form.tick(4, { bass: 9, mid: -2, high: 0.5 }, 7.8);

  assert.equal(form.age, 0.05);
  assert.ok(expression.scaleMultiplier <= 1.35);
  assert.ok(expression.scaleMultiplier >= 0.75);
});

test('visual transform composition combines base, audio and organism scale once', () => {
  const transform = composeVisualTransform({
    baseScale: 2,
    audioScale: 1.1,
    organismScale: 1.05,
    rotation: { x: 0.1, y: 0.2, z: 0.3 },
    rotationDelta: { x: 0.01, y: 0.02, z: 0.03 },
    rotationZ: 0.4,
    position: { x: 1, y: 2, z: 3 },
    positionDelta: { x: 0.1, y: -0.2, z: 0 }
  });

  assert.ok(Math.abs(transform.scale - 2.31) < 1e-12);
  assert.deepEqual(transform.rotation, { x: 0.11, y: 0.22, z: 0.43000000000000005 });
  assert.deepEqual(transform.position, { x: 1.1, y: 1.8, z: 3 });
});

test('visual transform composition does not mutate its source transforms', () => {
  const rotation = { x: 0.2, y: 0.4, z: 0.6 };
  const position = { x: 1, y: 2, z: 3 };

  composeVisualTransform({
    rotation,
    position,
    rotationDelta: { x: 1, y: 1, z: 1 },
    positionDelta: { x: 1, y: 1, z: 1 }
  });

  assert.deepEqual(rotation, { x: 0.2, y: 0.4, z: 0.6 });
  assert.deepEqual(position, { x: 1, y: 2, z: 3 });
});
