import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ParticleField } from '../src/visual/ParticleField.js';
import { ParticleFieldRenderer } from '../src/visual/ParticleFieldRenderer.js';

const expectedPositions = (field) => Array.from(field.x).flatMap((x, index) => [
  x,
  field.y[index],
  field.z[index]
]);

test('projects field coordinates into one reusable Three.js Points buffer', () => {
  const field = new ParticleField({ columns: 4, rows: 3, seed: 12, jitter: 0 });
  const renderer = new ParticleFieldRenderer(field, { color: 0x37e5ef, size: 0.04 });

  assert.equal(renderer.points.isPoints, true);
  assert.equal(renderer.geometry.getAttribute('position').count, field.count);
  assert.deepEqual(Array.from(renderer.positions), expectedPositions(field));

  const buffer = renderer.positions;
  const attribute = renderer.positionAttribute;
  const bounds = renderer.geometry.boundingSphere;
  field.disturb(0, 0, 2, 2);
  field.step(1 / 60);
  renderer.update();

  assert.equal(renderer.positions, buffer, 'updates must reuse the typed array');
  assert.equal(renderer.positionAttribute, attribute, 'updates must reuse the GPU attribute');
  assert.equal(renderer.geometry.boundingSphere, bounds, 'the conservative bound must be reused');
  assert.ok(renderer.positionAttribute.version > 1);
  assert.deepEqual(Array.from(renderer.positions), expectedPositions(field));

  for (let i = 0; i < field.count; i += 1) {
    assert.ok(bounds.containsPoint(new THREE.Vector3(field.x[i], field.y[i], field.maxDisplacement)));
    assert.ok(bounds.containsPoint(new THREE.Vector3(field.x[i], field.y[i], -field.maxDisplacement)));
  }
  renderer.dispose();
});

test('keeps opacity and point-size choices explicit and validated', () => {
  const field = new ParticleField({ columns: 2, rows: 2 });
  assert.throws(() => new ParticleFieldRenderer(field, { size: 0.04 }), /color must be selected explicitly/);
  assert.throws(() => new ParticleFieldRenderer(field, { color: 0xffffff }), /size must be a finite/);
  assert.throws(() => new ParticleFieldRenderer(field, { color: 0xffffff, size: 0 }), /size must be a finite/);
  assert.throws(() => new ParticleFieldRenderer(field, { color: 0xffffff, size: 1, opacity: 1.1 }), /opacity must be between/);

  const renderer = new ParticleFieldRenderer(field, {
    color: '#ffffff',
    size: 0.025,
    opacity: 0.6,
    sizeAttenuation: false
  });
  assert.equal(renderer.material.transparent, true);
  assert.equal(renderer.material.opacity, 0.6);
  assert.equal(renderer.material.depthWrite, false);
  assert.equal(renderer.material.sizeAttenuation, false);
  renderer.dispose();
});

test('accepts Float32-rounded values at the configured displacement boundary', () => {
  const field = new ParticleField({ columns: 2, rows: 2, maxDisplacement: 0.1 });
  const renderer = new ParticleFieldRenderer(field, { color: 0xffffff, size: 0.03 });
  field.z[0] = Math.fround(field.maxDisplacement);
  assert.doesNotThrow(() => renderer.update());
  assert.ok(renderer.geometry.boundingSphere.containsPoint(
    new THREE.Vector3(field.x[0], field.y[0], field.z[0])
  ));
  renderer.dispose();
});

test('rejects non-finite or out-of-bound coordinates rather than uploading invalid geometry', () => {
  const field = new ParticleField({ columns: 2, rows: 2 });
  const renderer = new ParticleFieldRenderer(field, { color: 0xffffff, size: 0.03 });

  field.z[0] = Number.NaN;
  assert.throws(() => renderer.update(), /coordinates must remain finite/);
  field.z[0] = field.maxDisplacement + 1;
  assert.throws(() => renderer.update(), /exceed maxDisplacement/);
  field.z[0] = 0;
  renderer.dispose();
});

test('disposes only its own projection and detaches it from its parent', () => {
  const field = new ParticleField({ columns: 3, rows: 3 });
  const renderer = new ParticleFieldRenderer(field, { color: 0xffffff, size: 0.03 });
  const parent = new THREE.Group();
  parent.add(renderer.points);

  let geometryDisposed = 0;
  let materialDisposed = 0;
  renderer.geometry.addEventListener('dispose', () => { geometryDisposed += 1; });
  renderer.material.addEventListener('dispose', () => { materialDisposed += 1; });

  assert.equal(renderer.dispose(), true);
  assert.equal(renderer.dispose(), false);
  assert.equal(renderer.points.parent, null);
  assert.equal(geometryDisposed, 1);
  assert.equal(materialDisposed, 1);
  assert.throws(() => renderer.update(), /disposed ParticleFieldRenderer/);
});

test('rejects malformed field-shaped objects before allocating renderer resources', () => {
  assert.throws(
    () => new ParticleFieldRenderer({ count: 2, x: new Float32Array(2), y: [], z: new Float32Array(2), maxDisplacement: 1 }, {
      color: 0xffffff,
      size: 0.03
    }),
    /y Float32Array/
  );
  assert.throws(
    () => new ParticleFieldRenderer({
      count: 2,
      x: new Float32Array(2),
      y: new Float32Array(2),
      z: new Float32Array(2),
      maxDisplacement: Infinity
    }, { color: 0xffffff, size: 0.03 }),
    /finite positive maxDisplacement/
  );
});
