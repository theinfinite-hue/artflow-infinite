import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticleHarmonicNode } from '../src/geometry/particleHarmonicNode.js';

const config = {
  seed: 12345,
  nucleusCount: 128,
  nucleusRadius: 0.095,
  axisSamplesPerRay: 9,
  crescentSamplesPerArc: 31
};

const closeTo = (actual, expected, epsilon = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} is not within ${epsilon} of ${expected}`);

test('is deterministic for the same seed and explicit sampling configuration', () => {
  assert.deepEqual(createParticleHarmonicNode(config), createParticleHarmonicNode(config));
});

test('preserves exactly four cardinal rays and the supplied radial span', () => {
  const result = createParticleHarmonicNode(config);
  const axes = result.particles.filter((particle) => particle.family === 'axis');
  assert.equal(axes.length, 4 * config.axisSamplesPerRay);

  for (let rayIndex = 0; rayIndex < 4; rayIndex += 1) {
    const ray = axes.filter((particle) => particle.rayIndex === rayIndex);
    assert.equal(ray.length, config.axisSamplesPerRay);
    const angle = rayIndex * Math.PI / 2;
    closeTo(ray[0].x, 0.16 * Math.cos(angle));
    closeTo(ray[0].y, 0.16 * Math.sin(angle));
    closeTo(ray.at(-1).x, 1.08 * Math.cos(angle));
    closeTo(ray.at(-1).y, 1.08 * Math.sin(angle));
  }
});

test('preserves mirrored crescent equations and keeps both arcs open', () => {
  const result = createParticleHarmonicNode(config);
  const arcs = result.particles.filter((particle) => particle.family === 'crescent');
  assert.equal(arcs.length, 2 * config.crescentSamplesPerArc);

  for (const side of [-1, 1]) {
    const arc = arcs.filter((particle) => particle.side === side);
    assert.equal(arc.length, config.crescentSamplesPerArc);
    assert.ok(arc[0].theta > -Math.PI / 2);
    assert.ok(arc.at(-1).theta < Math.PI / 2);
    for (const particle of arc) {
      closeTo(particle.x, side * (0.72 - 0.22 * Math.cos(particle.theta)));
      closeTo(particle.y, 1.12 * Math.sin(particle.theta));
    }
  }

  for (let index = 0; index < config.crescentSamplesPerArc; index += 1) {
    const left = arcs.find((particle) => particle.side === -1 && particle.id === `crescent:-1:${index}`);
    const right = arcs.find((particle) => particle.side === 1 && particle.id === `crescent:1:${index}`);
    closeTo(left.x, -right.x);
    closeTo(left.y, right.y);
  }
});

test('keeps the nucleus inside its requested radial disk and brightest in hierarchy', () => {
  const result = createParticleHarmonicNode(config);
  const nucleus = result.particles.filter((particle) => particle.family === 'nucleus');
  assert.equal(nucleus.length, config.nucleusCount);
  for (const particle of nucleus) {
    assert.ok(Math.hypot(particle.x, particle.y) <= config.nucleusRadius + 1e-12);
  }
  assert.equal(Math.max(...result.particles.filter((p) => p.family !== 'nucleus').map((p) => p.intensity)), 0.7);
  assert.ok(nucleus.every((particle) => particle.intensity === 1));
});

test('rejects invalid sampling inputs rather than silently repairing them', () => {
  assert.throws(() => createParticleHarmonicNode({ ...config, seed: 1.5 }), /seed must be an integer/);
  assert.throws(() => createParticleHarmonicNode({ ...config, nucleusCount: 0 }), /nucleusCount/);
  assert.throws(() => createParticleHarmonicNode({ ...config, nucleusRadius: 0.2 }), /nucleusRadius/);
  assert.throws(() => createParticleHarmonicNode({ ...config, axisSamplesPerRay: 1 }), /axisSamplesPerRay/);
});
