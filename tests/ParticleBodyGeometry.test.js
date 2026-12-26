import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTriangleParticleGeometry,
  buildSphereParticleGeometry,
  buildLineParticleGeometry,
  buildParticleFamilyGeometry
} from '../src/visual/ParticleBodyGeometry.js';
import { createDefaultParticleTemplateSet } from '../src/visual/ParticleTemplateCatalog.js';

const colors = [
  { id: 'surface:all', color: '#ffffff', alpha: 1, emission: 0.1 },
  { id: 'face:0', color: '#222244' },
  { id: 'vertex:0', color: '#ff0000', emission: 3 },
  { id: 'vertex:1', color: '#00ff00', alpha: 0.6 },
  { id: 'vertex:2', color: '#0000ff', emission: 5 },
  { id: 'edge:0', color: '#ffff00' },
  { id: 'edge:1', color: '#00ffff' },
  { id: 'edge:2', color: '#ff00ff' },
  { id: 'latitude:0', color: '#ff0000' },
  { id: 'latitude:4', color: '#00ff00' },
  { id: 'longitude:0', color: '#0000ff' },
  { id: 'longitude:8', color: '#ffff00' },
  { id: 'shell:3', color: '#ffffff' },
  { id: 'strand:0:segment:0:start', color: '#ff0000', emission: 2 },
  { id: 'strand:0:segment:0:end', color: '#0000ff', alpha: 0.4 },
  { id: 'strand:1:body', color: '#00ff00' }
];

test('triangle body exposes three independently colored tips, face, and three colored edges', () => {
  const result = buildTriangleParticleGeometry({ featureColors: colors, radius: 0.75 });
  const bodyPosition = result.body.getAttribute('position');
  const bodyColor = result.body.getAttribute('color');
  const bodyAlpha = result.body.getAttribute('particleAlpha');
  const bodyEmission = result.body.getAttribute('particleEmission');
  const edgePosition = result.edges.getAttribute('position');
  const edgeColor = result.edges.getAttribute('color');

  assert.equal(result.family, 'triangle');
  assert.equal(bodyPosition.count, 3);
  assert.equal(bodyColor.count, 3);
  assert.equal(bodyAlpha.count, 3);
  assert.equal(bodyEmission.count, 3);
  assert.equal(edgePosition.count, 6);
  assert.equal(edgeColor.count, 6);
  assert.equal(new Set(Array.from(bodyColor.array)).size > 3, true);
  assert.deepEqual(result.featureAddresses, [
    'vertex:0', 'vertex:1', 'vertex:2', 'edge:0', 'edge:1', 'edge:2', 'face:0'
  ]);
  assert.ok(Array.from(edgePosition.array).every(Number.isFinite));
  result.body.dispose();
  result.edges.dispose();
});

test('sphere body maps feature colors across UV latitude/longitude regions', () => {
  const result = buildSphereParticleGeometry({
    featureColors: colors,
    radius: 0.5,
    widthSegments: 16,
    heightSegments: 8,
    radialSegments: 4
  });
  const position = result.body.getAttribute('position');
  const color = result.body.getAttribute('color');
  const alpha = result.body.getAttribute('particleAlpha');
  const emission = result.body.getAttribute('particleEmission');
  assert.equal(result.family, 'orb');
  assert.ok(position.count > 100);
  assert.equal(color.count, position.count);
  assert.equal(alpha.count, position.count);
  assert.equal(emission.count, position.count);
  assert.ok(new Set(Array.from(color.array)).size > 3);
  assert.ok(Array.from(color.array).every(Number.isFinite));
  result.body.dispose();
});

test('line body builds strand/segment buffers with separate endpoint colors', () => {
  const result = buildLineParticleGeometry({
    featureColors: colors,
    count: 2,
    segments: 3,
    length: 2,
    spacing: 0.2,
    pattern: 'woven'
  });
  const position = result.body.getAttribute('position');
  const color = result.body.getAttribute('color');
  const alpha = result.body.getAttribute('particleAlpha');
  const emission = result.body.getAttribute('particleEmission');
  assert.equal(result.family, 'line');
  assert.equal(result.bundle.count, 6);
  assert.equal(position.count, 12);
  assert.equal(color.count, 12);
  assert.equal(alpha.count, 12);
  assert.equal(emission.count, 12);
  assert.deepEqual(
    [result.bundle.strandIds[0], result.bundle.segmentIds[0]],
    [0, 0]
  );
  assert.notDeepEqual(
    Array.from(color.array.slice(0, 3)),
    Array.from(color.array.slice(3, 6))
  );
  result.body.dispose();
});

test('geometry factories reject invalid geometry budgets and feature colors', () => {
  assert.throws(() => buildTriangleParticleGeometry({ radius: 0 }), /radius/);
  assert.throws(() => buildSphereParticleGeometry({ widthSegments: 2 }), /tessellation/);
  assert.throws(() => buildLineParticleGeometry({ count: 0 }), /count/);
  assert.throws(() => buildTriangleParticleGeometry({
    featureColors: [{ id: 'vertex:0', color: 'red' }]
  }), /#RGB or #RRGGBB/);
  assert.throws(() => buildSphereParticleGeometry({
    featureColors: [{ id: 'surface:all', color: '#ffffff', alpha: 2 }]
  }), /alpha/);
});


test('all ten built-in morphology templates produce finite feature-addressable geometry', () => {
  for (const template of createDefaultParticleTemplateSet()) {
    const result = buildParticleFamilyGeometry({ template, featureColors: colors });
    assert.equal(result.family, template.family);
    const position = result.body.getAttribute('position');
    for (const name of ['color', 'particleAlpha', 'particleEmission', 'particleFeatureIndex']) {
      const attribute = result.body.getAttribute(name);
      assert.ok(attribute, template.family + ' missing ' + name);
      assert.equal(attribute.count, position.count, template.family + ' ' + name + ' count');
      assert.ok(Array.from(attribute.array).every(Number.isFinite), template.family + ' non-finite ' + name);
    }
    assert.ok(result.featureAddresses.length > 0, template.family + ' missing feature addresses');
    if (template.family === 'facet') {
      assert.ok(result.edges, 'facet should expose a separately addressable edge buffer');
      assert.ok(result.featureAddresses.includes('face:79'));
      assert.ok(result.featureAddresses.includes('edge:239'));
    }
    result.body.dispose();
    result.edges?.dispose();
  }
});

test('family geometry adapter rejects unsupported extension families explicitly', () => {
  assert.throws(() => buildParticleFamilyGeometry({
    template: { family: 'plugin.custom', geometry: {}, scale: { base: 1 } }
  }), /supported built-in/);
});


test('facet geometry carries independently colored face and edge attributes', () => {
  const template = createDefaultParticleTemplateSet().find((item) => item.family === 'facet');
  const result = buildParticleFamilyGeometry({ template, featureColors: [
    { id: 'face:0', color: '#ff0000' },
    { id: 'edge:0', color: '#00ff00' }
  ] });
  assert.ok(result.edges);
  assert.equal(result.body.getAttribute('color').count, result.body.getAttribute('position').count);
  assert.equal(result.edges.getAttribute('color').count, result.edges.getAttribute('position').count);
  assert.notDeepEqual(
    Array.from(result.body.getAttribute('color').array.slice(0, 3)),
    Array.from(result.body.getAttribute('color').array.slice(9, 12))
  );
  assert.notDeepEqual(
    Array.from(result.edges.getAttribute('color').array.slice(0, 3)),
    Array.from(result.edges.getAttribute('color').array.slice(6, 9))
  );
  result.body.dispose();
  result.edges.dispose();
});
