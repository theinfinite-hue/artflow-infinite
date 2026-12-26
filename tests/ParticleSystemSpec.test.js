import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTICLE_FAMILIES, PARTICLE_RENDER_MODES, PARTICLE_CAPABILITIES,
  PARTICLE_ROLES, STANDARD_BODY_ZONES, createParticleTemplate,
  validateParticleTemplate, negotiateParticleConnection,
  resolveParticleSize, getParticleFeatureAddresses, createLineBundle,
  getDefaultParticleBodyZones, registerParticleFamily
} from '../src/visual/ParticleSystemSpec.js';

test('publishes finite foundational vocabularies without limiting template count', () => {
  assert.equal(Object.keys(PARTICLE_FAMILIES).length, 10);
  assert.equal(PARTICLE_RENDER_MODES.length, 6);
  assert.equal(STANDARD_BODY_ZONES.length, 7);
  assert.ok(PARTICLE_CAPABILITIES.includes('morph'));
  assert.ok(PARTICLE_ROLES.includes('relay'));
  assert.throws(() => { PARTICLE_FAMILIES.orb.primitive = 'cube'; }, TypeError);
});

test('creates templates with independent morphology, renderer, zones and capabilities', () => {
  const template = createParticleTemplate({
    id: 'crystal.scout', family: 'facet',
    geometry: { subdivisions: 2, bevel: 0.04 },
    scale: { base: 0.2, min: 0.04, max: 0.8, aspect: [1, 1.2, 0.9] },
    render: { mode: 'instanced-mesh' },
    capabilities: ['translate', 'morph', 'color', 'signal', 'connect'],
    roles: ['scout', 'relay'], ports: ['signal', 'bond', 'anchor']
  });
  assert.equal(validateParticleTemplate(template).valid, true);
  assert.equal(template.geometry.primitive, 'icosahedron');
  assert.equal(template.render.mode, 'instanced-mesh');
  assert.equal(template.bodyZones.length, 7);
});

test('rejects malformed scales, duplicate zones and unregistered features', () => {
  const template = createParticleTemplate();
  template.scale.max = 0.01;
  template.bodyZones.push({ ...template.bodyZones[0] });
  template.capabilities.push('telepathy');
  const result = validateParticleTemplate(template);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('scale.base must not exceed')));
  assert.ok(result.errors.some((error) => error.includes('duplicated')));
  assert.ok(result.errors.some((error) => error.includes('telepathy')));
});

test('same-family and cross-family particles connect only through compatible ports', () => {
  const orb = { family: 'orb', ports: ['signal', 'bond'] };
  const filament = { family: 'filament', ports: ['signal', 'filament'] };
  const facet = { family: 'facet', ports: ['anchor'] };
  const receiver = { family: 'glyph', ports: ['receiver'] };
  assert.deepEqual(negotiateParticleConnection(orb, filament), {
    kind: 'signal', portA: 'signal', portB: 'signal'
  });
  assert.deepEqual(negotiateParticleConnection(orb, facet), {
    kind: 'structural', portA: 'bond', portB: 'anchor'
  });
  assert.equal(negotiateParticleConnection({ family: 'orb', ports: ['field'] }, receiver), null);
  assert.equal(negotiateParticleConnection(orb, receiver, 'light'), null);
});


test('triangle, sphere and line bodies expose independently addressable features', () => {
  const triangle = createParticleTemplate({ id: 'triangle', family: 'triangle', render: { mode: 'instanced-mesh' } });
  const triangleFeatures = getParticleFeatureAddresses(triangle.family);
  assert.deepEqual(triangleFeatures.slice(0, 3), ['vertex:0', 'vertex:1', 'vertex:2']);
  assert.deepEqual(triangleFeatures.slice(3, 6), ['edge:0', 'edge:1', 'edge:2']);
  assert.ok(triangleFeatures.includes('face:0'));

  const sphereFeatures = getParticleFeatureAddresses('orb', { latitudeSegments: 4, longitudeSegments: 8 });
  assert.ok(sphereFeatures.includes('surface:all'));
  assert.ok(sphereFeatures.includes('volume:all'));
  assert.ok(sphereFeatures.includes('latitude:3'));
  assert.ok(sphereFeatures.includes('longitude:7'));

  const lineFeatures = getParticleFeatureAddresses('line', { bundleCount: 3, segmentCount: 2 });
  assert.ok(lineFeatures.includes('strand:2:segment:1:start'));
  assert.ok(lineFeatures.includes('strand:2:segment:1:end'));
});

test('S/M/L tiers resolve to ordered sizes while continuous aspect scaling remains available', () => {
  const template = createParticleTemplate({
    scale: { base: 0.2, min: 0.05, max: 0.6, aspect: [1, 2, 0.5] }
  });
  const small = resolveParticleSize(template, 'S');
  const medium = resolveParticleSize(template, 'M');
  const large = resolveParticleSize(template, 'L');
  assert.ok(small.uniform < medium.uniform && medium.uniform < large.uniform);
  assert.deepEqual(medium.xyz, [0.2, 0.4, 0.1]);
  assert.throws(() => resolveParticleSize(template, 'XL'), (error) => error.message.includes('S/M/L'));
});

test('line bundles generate bounded parallel, radial, fan and woven segment buffers', () => {
  for (const pattern of ['parallel', 'radial', 'fan', 'woven']) {
    const bundle = createLineBundle({ count: 4, segments: 3, pattern });
    assert.equal(bundle.count, 12);
    assert.equal(bundle.positions.length, 72);
    assert.equal(bundle.strandIds.length, 12);
    assert.equal(bundle.segmentIds.length, 12);
    assert.ok(Array.from(bundle.positions).every(Number.isFinite));
  }
  assert.throws(() => createLineBundle({ count: 2, segments: 0 }), /segments/);
  assert.throws(() => createLineBundle({ pattern: 'spiral' }), /pattern/);
});


test('triangle and line templates receive family-specific feature-addressable body zones', () => {
  const triangle = createParticleTemplate({ family: 'triangle' });
  const line = createParticleTemplate({ family: 'line' });
  const triangleZoneIds = triangle.bodyZones.map((zone) => zone.id);
  const lineZoneIds = line.bodyZones.map((zone) => zone.id);
  assert.deepEqual(triangleZoneIds.slice(0, 3), ['tip-0', 'tip-1', 'tip-2']);
  assert.ok(triangle.bodyZones.every((zone) => ['vertex', 'edge', 'face'].includes(zone.selector.kind)));
  assert.ok(lineZoneIds.includes('segment-start'));
  assert.ok(lineZoneIds.includes('segment-end'));
  assert.ok(triangle.capabilities.includes('feature-color'));
  assert.ok(triangle.capabilities.includes('palette-cycle'));
  assert.equal(getDefaultParticleBodyZones('orb').length, 7);
});


test('supports registered custom morphology families with stable custom feature maps', () => {
  const familyId = 'test.spiral-cell';
  const descriptor = registerParticleFamily(familyId, {
    primitive: 'custom',
    description: 'Test-only parametric spiral cell'
  });
  assert.equal(descriptor.primitive, 'custom');
  const template = createParticleTemplate({
    id: 'spiral-cell.small',
    family: familyId,
    geometry: {
      featureAddresses: ['petal:0', 'petal:1', 'axis:core', 'rim:outer']
    }
  });
  assert.equal(validateParticleTemplate(template).valid, true);
  assert.deepEqual(
    getParticleFeatureAddresses(familyId, { customFeatureAddresses: template.geometry.featureAddresses }),
    ['petal:0', 'petal:1', 'axis:core', 'rim:outer']
  );
  assert.throws(() => registerParticleFamily(familyId), /already registered/);
  assert.throws(() => registerParticleFamily('invalid family name'), /safe identifier/);
});

test('rejects malformed custom family feature maps', () => {
  const template = createParticleTemplate({
    id: 'custom.bad',
    family: 'orb'
  });
  template.geometry.featureAddresses = ['duplicate', 'duplicate'];
  assert.equal(validateParticleTemplate(template).valid, false);
  assert.throws(() => getParticleFeatureAddresses('orb', {
    customFeatureAddresses: ['same', 'same']
  }), /unique safe identifiers/);
});


test('bounds line bundle feature address expansion before allocating large arrays', () => {
  assert.throws(() => getParticleFeatureAddresses('line', {
    bundleCount: 4096,
    segmentCount: 4096
  }), /4096-feature budget/);
});


test('facet feature addresses enumerate stable face and edge channels within budget', () => {
  const detailZero = getParticleFeatureAddresses('facet', { facetDetail: 0 });
  const detailOne = getParticleFeatureAddresses('facet', { facetDetail: 1 });
  assert.ok(detailOne.includes('face:79'));
  assert.ok(detailOne.includes('edge:239'));
  assert.ok(detailOne.length > detailZero.length);
  assert.throws(() => getParticleFeatureAddresses('facet', { facetDetail: 3 }), /facetDetail/);
});
