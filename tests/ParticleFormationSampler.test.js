import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  sampleMeshSurfacePoints,
  sampleCurvePoints,
  sampleDensityVolumePoints
} from '../src/visual/ParticleFormationSampler.js';
import { ParticleSwarmController } from '../src/visual/ParticleSwarmController.js';
import { createParticleTemplate } from '../src/visual/ParticleSystemSpec.js';

test('samples a mesh surface into reproducible packed XYZ target positions', () => {
  const geometry = new THREE.PlaneGeometry(2, 2, 4, 4);
  const first = sampleMeshSurfacePoints(geometry, 100, { seed: 42 });
  const second = sampleMeshSurfacePoints(geometry, 100, { seed: 42 });
  assert.ok(first instanceof Float32Array);
  assert.equal(first.length, 300);
  assert.deepEqual(first, second);
  for (let i = 0; i < first.length; i += 3) {
    assert.ok(first[i] >= -1 && first[i] <= 1);
    assert.ok(first[i + 1] >= -1 && first[i + 1] <= 1);
    assert.ok(Math.abs(first[i + 2]) < 1e-6);
  }
  geometry.dispose();
});

test('applies world transforms and optional surface-normal offsets while sampling', () => {
  const geometry = new THREE.PlaneGeometry(2, 2);
  const matrix = new THREE.Matrix4().makeTranslation(5, 2, 3);
  const transformed = sampleMeshSurfacePoints(geometry, 12, {
    seed: 7, matrix, normalOffset: 0.25
  });
  for (let i = 0; i < transformed.length; i += 3) {
    assert.ok(transformed[i] >= 4 && transformed[i] <= 6);
    assert.ok(transformed[i + 1] >= 1 && transformed[i + 1] <= 3);
    assert.ok(Math.abs(transformed[i + 2] - 3.25) < 1e-6);
  }
  geometry.dispose();
});

test('samples open and closed curves into evenly parameterized swarm targets', () => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(1, 1, 0),
    new THREE.Vector3(0, 1, 0)
  ]);
  const open = sampleCurvePoints(curve, 5);
  assert.deepEqual(Array.from(open.slice(0, 3)), [0, 0, 0]);
  assert.ok(Math.abs(open[open.length - 3]) < 1e-6);
  assert.ok(Math.abs(open[open.length - 2] - 1) < 1e-6);
  const closed = sampleCurvePoints(curve, 8, { closed: true });
  assert.equal(closed.length, 24);
  assert.notDeepEqual(Array.from(closed.slice(0, 3)), Array.from(closed.slice(-3)));
  assert.throws(() => sampleCurvePoints({}, 4), /getPointAt/);
});

test('sampled surface points can be passed directly into a mixed-family swarm', () => {
  const geometry = new THREE.SphereGeometry(2, 12, 8);
  const points = sampleMeshSurfacePoints(geometry, 5, { seed: 99 });
  const template = createParticleTemplate({ id: 'orb-target', family: 'orb' });
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template, count: 5 }],
    formation: { type: 'line', spacing: 0.1 }
  });
  swarm.setFormationFromPoints(points, { duration: 1, timeSeconds: 0 });
  swarm.update(1);
  for (let i = 0; i < 5; i += 1) {
    const p = swarm.getParticle('orbs:' + i).position;
    const distance = Math.hypot(p.x, p.y, p.z);
    assert.ok(distance > 1.8 && distance <= 2.0001);
  }
  geometry.dispose();
});

test('rejects invalid mesh data and sample budgets', () => {
  assert.throws(() => sampleMeshSurfacePoints(null, 4), /BufferGeometry/);
  assert.throws(() => sampleMeshSurfacePoints(new THREE.BufferGeometry(), 4), /position attribute/);
  const degenerate = new THREE.BufferGeometry();
  degenerate.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 0, 0, 0, 0, 0, 0
  ], 3));
  assert.throws(() => sampleMeshSurfacePoints(degenerate, 4), /non-degenerate/);
  assert.throws(() => sampleMeshSurfacePoints(new THREE.PlaneGeometry(), 0), /Sample count/);
  assert.throws(() => sampleMeshSurfacePoints(new THREE.PlaneGeometry(), 4, { matrix: {} }), /THREE.Matrix4/);
  assert.throws(() => sampleMeshSurfacePoints(new THREE.PlaneGeometry(), 4, { normalOffset: Infinity }), /normalOffset/);
  degenerate.dispose();
});


test('samples voxelized 3D density fields with deterministic weighted occupancy', () => {
  const volume = {
    min: { x: -1, y: -1, z: -1 },
    max: { x: 1, y: 1, z: 1 },
    dimensions: [2, 2, 2],
    weights: new Float32Array([1, 0, 0, 0, 0, 0, 0, 0])
  };
  const points = sampleDensityVolumePoints(volume, 50, { seed: 77 });
  const again = sampleDensityVolumePoints(volume, 50, { seed: 77 });
  assert.ok(points instanceof Float32Array);
  assert.deepEqual(points, again);
  for (let i = 0; i < points.length; i += 3) {
    assert.ok(points[i] >= -1 && points[i] <= 0);
    assert.ok(points[i + 1] >= -1 && points[i + 1] <= 0);
    assert.ok(points[i + 2] >= -1 && points[i + 2] <= 0);
  }

  const uniform = sampleDensityVolumePoints({
    min: { x: 0, y: 0, z: 0 },
    max: { x: 1, y: 1, z: 1 },
    dimensions: [1, 1, 1],
    weights: [1]
  }, 10);
  assert.ok(Array.from(uniform).every((value) => value >= 0 && value <= 1));
});

test('rejects invalid density grids, bounds, and voxel budgets', () => {
  const base = {
    min: { x: 0, y: 0, z: 0 },
    max: { x: 1, y: 1, z: 1 },
    dimensions: [2, 2, 2],
    weights: new Float32Array(8).fill(1)
  };
  assert.throws(() => sampleDensityVolumePoints({ ...base, weights: [1, -1, 1, 1, 1, 1, 1, 1] }, 10), /non-negative/);
  assert.throws(() => sampleDensityVolumePoints({ ...base, weights: new Float32Array(8) }, 10), /positive weight/);
  assert.throws(() => sampleDensityVolumePoints({ ...base, dimensions: [512, 512, 512] }, 10), /voxel budget/);
  assert.throws(() => sampleDensityVolumePoints({ ...base, max: { x: 0, y: 1, z: 1 } }, 10), /positive extents/);
});
