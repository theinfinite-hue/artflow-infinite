import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticleHarmonicNode } from '../src/geometry/particleHarmonicNode.js';
import {
  createParticleHarmonicNodePoints,
  disposeParticleHarmonicNodePoints
} from '../src/visual/ParticleHarmonicNodeRenderer.js';

class Color {
  constructor(value = '#000000') {
    if (value instanceof Color) {
      this.r = value.r;
      this.g = value.g;
      this.b = value.b;
      return;
    }
    const hex = Number.parseInt(String(value).replace('#', ''), 16);
    this.r = ((hex >> 16) & 255) / 255;
    this.g = ((hex >> 8) & 255) / 255;
    this.b = (hex & 255) / 255;
  }

  lerp(other, alpha) {
    this.r += (other.r - this.r) * alpha;
    this.g += (other.g - this.g) * alpha;
    this.b += (other.b - this.b) * alpha;
    return this;
  }

  multiplyScalar(value) {
    this.r *= value;
    this.g *= value;
    this.b *= value;
    return this;
  }
}

class Float32BufferAttribute {
  constructor(array, itemSize) {
    this.array = array;
    this.itemSize = itemSize;
    this.count = array.length / itemSize;
  }
}

class BufferGeometry {
  constructor() {
    this.attributes = {};
    this.disposed = false;
  }

  setAttribute(name, attribute) {
    this.attributes[name] = attribute;
    return this;
  }

  dispose() {
    this.disposed = true;
  }
}

class PointsMaterial {
  constructor(options) {
    Object.assign(this, options);
    this.disposed = false;
  }

  dispose() {
    this.disposed = true;
  }
}

class Points {
  constructor(geometry, material) {
    this.geometry = geometry;
    this.material = material;
    this.userData = {};
    this.name = '';
  }
}

const THREE = { Color, Float32BufferAttribute, BufferGeometry, PointsMaterial, Points };
const colorStops = [
  { at: 0, color: '#00ffff' },
  { at: 0.5, color: '#cccccc' },
  { at: 1, color: '#ff00ff' }
];
const composition = createParticleHarmonicNode({
  seed: 42,
  nucleusCount: 12,
  nucleusRadius: 0.1,
  axisSamplesPerRay: 3,
  crescentSamplesPerArc: 5
});
const create = (overrides = {}) =>
  createParticleHarmonicNodePoints(THREE, composition, {
    colorStops,
    pointSize: 0.04,
    ...overrides
  });

test('projects every canonical particle into one batched points geometry', () => {
  const points = create();
  const position = points.geometry.attributes.position;
  const color = points.geometry.attributes.color;

  assert.equal(points.userData.kind, 'particle-harmonic-node');
  assert.equal(points.userData.particleCount, composition.particles.length);
  assert.equal(position.count, composition.particles.length);
  assert.equal(color.count, composition.particles.length);
  assert.equal(position.itemSize, 3);
  assert.equal(color.itemSize, 3);
  const expected = composition.particles[0];
  assert.ok(Math.abs(position.array[0] - expected.x) < 1e-6);
  assert.ok(Math.abs(position.array[1] - expected.y) < 1e-6);
  assert.ok(Math.abs(position.array[2] - expected.z) < 1e-6);
});

test('applies the supplied local-Y spectral gradient and particle intensity', () => {
  const sameHeightComposition = {
    ...composition,
    particles: [
      { id: 'n', family: 'nucleus', x: 0, y: 0, z: 0, intensity: 1 },
      { id: 'a', family: 'axis', x: 1, y: 0, z: 0, intensity: 0.7 },
      { id: 'c', family: 'crescent', x: -1, y: 0, z: 0, intensity: 0.35 }
    ]
  };
  const points = createParticleHarmonicNodePoints(THREE, sameHeightComposition, {
    colorStops,
    pointSize: 0.04
  });
  const colors = points.geometry.attributes.color.array;
  const nucleusIndex = 0;
  const axisIndex = 1;
  const crescentIndex = 2;

  const brightness = (index) => {
    const offset = index * 3;
    return colors[offset] + colors[offset + 1] + colors[offset + 2];
  };

  assert.ok(brightness(nucleusIndex) > brightness(axisIndex));
  assert.ok(brightness(axisIndex) > brightness(crescentIndex));
  assert.ok(Array.from(colors).every(Number.isFinite));
});

test('keeps rendering calibration explicit and validates its inputs', () => {
  assert.throws(() => create({ pointSize: 0 }), /pointSize/);
  assert.throws(() => create({ opacity: 1.1 }), /opacity/);
  assert.throws(() => create({ colorStops: [] }), /colorStops/);
  assert.throws(
    () => createParticleHarmonicNodePoints(THREE, { ...composition, particles: [] }, {
      colorStops,
      pointSize: 0.04
    }),
    /non-empty/
  );
});

test('disposes only resources owned by the adapter and is safe to call twice', () => {
  const points = create();
  assert.equal(disposeParticleHarmonicNodePoints(points), true);
  assert.equal(points.geometry.disposed, true);
  assert.equal(points.material.disposed, true);
  assert.equal(disposeParticleHarmonicNodePoints(points), false);
});
