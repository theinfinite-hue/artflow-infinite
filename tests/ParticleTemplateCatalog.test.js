import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTICLE_FAMILIES,
  validateParticleTemplate
} from '../src/visual/ParticleSystemSpec.js';
import {
  SHARED_PARTICLE_CUSTOMIZATIONS,
  DEFAULT_PARTICLE_TEMPLATE_PRESETS,
  createDefaultParticleTemplate,
  createDefaultParticleTemplateSet
} from '../src/visual/ParticleTemplateCatalog.js';

test('every built-in morphology family has a valid starting template preset', () => {
  const templates = createDefaultParticleTemplateSet();
  assert.equal(templates.length, Object.keys(PARTICLE_FAMILIES).length);
  for (const template of templates) {
    assert.equal(validateParticleTemplate(template).valid, true, template.family);
    assert.deepEqual(template.capabilities, SHARED_PARTICLE_CUSTOMIZATIONS);
    assert.ok(template.ports.length > 0);
    assert.ok(template.roles.includes('member'));
    assert.ok(DEFAULT_PARTICLE_TEMPLATE_PRESETS[template.family]);
  }
});

test('triangle, sphere, and line presets start with their feature-addressable body grammar', () => {
  const triangle = createDefaultParticleTemplate('triangle');
  const orb = createDefaultParticleTemplate('orb');
  const line = createDefaultParticleTemplate('line');
  assert.deepEqual(triangle.bodyZones.slice(0, 3).map((zone) => zone.selector.kind), [
    'vertex', 'vertex', 'vertex'
  ]);
  assert.equal(orb.geometry.latitudeSegments, 12);
  assert.equal(orb.geometry.longitudeSegments, 24);
  assert.equal(line.geometry.bundleCount, 3);
  assert.equal(line.geometry.segmentCount, 8);
});

test('template presets can be overridden without changing their family capability set', () => {
  const customized = createDefaultParticleTemplate('triangle', {
    id: 'triangle.hero',
    geometry: { extrusion: 0.2 },
    scale: { base: 0.3, min: 0.08, max: 1.2, aspect: [1, 1, 0.4] },
    palette: { profile: 'hero.triangle', variation: 0.2 }
  });
  assert.equal(customized.id, 'triangle.hero');
  assert.equal(customized.geometry.extrusion, 0.2);
  assert.deepEqual(customized.capabilities, SHARED_PARTICLE_CUSTOMIZATIONS);
  assert.equal(validateParticleTemplate(customized).valid, true);
  assert.throws(() => createDefaultParticleTemplate('not-a-family'), /Unknown built-in/);
});
