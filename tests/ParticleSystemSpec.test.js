import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTICLE_FAMILIES, PARTICLE_RENDER_MODES, PARTICLE_CAPABILITIES,
  PARTICLE_ROLES, STANDARD_BODY_ZONES, createParticleTemplate,
  validateParticleTemplate, negotiateParticleConnection
} from '../src/visual/ParticleSystemSpec.js';

test('publishes finite foundational vocabularies without limiting template count', () => {
  assert.equal(Object.keys(PARTICLE_FAMILIES).length, 8);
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
