import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getParticleCapabilityRegistry,
  getParticleFamilyCapabilities,
  getParticleFamiliesByCapability
} from '../src/visual/ParticleCapabilityRegistry.js';
import { createDefaultParticleTemplate } from '../src/visual/ParticleTemplateCatalog.js';
import { registerParticleFamily } from '../src/visual/ParticleSystemSpec.js';

test('registry describes every built-in family and separates contracts from adapters', () => {
  const registry = getParticleCapabilityRegistry();
  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.familyCount, 10);
  assert.equal(registry.families.length, 10);
  assert.equal(registry.capabilityVocabulary.length, 20);
  for (const family of registry.families) {
    assert.equal(family.implementation.templateContract, 'implemented');
    assert.equal(family.implementation.swarmCoordination, 'implemented');
    assert.equal(family.implementation.productionSceneIntegration, 'not-integrated');
    assert.ok(family.featureAddressCount > 0);
    assert.ok(family.capabilities.includes('feature-color'));
    assert.ok(['S', 'M', 'L'].every((tier) => family.sizeTiers.includes(tier)));
  }
});

test('registry accurately reports current concrete geometry and object adapter coverage', () => {
  const registry = getParticleCapabilityRegistry();
  const implemented = registry.families
    .filter((family) => family.implementation.threeGeometryAdapter === 'implemented')
    .map((family) => family.id)
    .sort();
  assert.deepEqual(implemented, ['droplet', 'facet', 'filament', 'glyph', 'line', 'membrane', 'nucleus', 'orb', 'triangle', 'vortex']);
  const contractOnly = registry.families
    .filter((family) => family.implementation.threeGeometryAdapter === 'contract-only');
  assert.equal(contractOnly.length, 0);
  assert.ok(registry.families.every((family) => family.implementation.productionSceneIntegration === 'opt-in'));
});

test('family and capability queries return precise immutable registry records', () => {
  const triangle = getParticleFamilyCapabilities('triangle');
  assert.ok(triangle.featureAddresses.includes('vertex:0'));
  assert.ok(triangle.featureAddresses.includes('edge:2'));
  assert.equal(getParticleFamilyCapabilities('unknown'), null);
  assert.ok(Object.isFrozen(triangle));
  assert.equal(getParticleFamiliesByCapability('feature-color').length, 10);
  assert.deepEqual(getParticleFamiliesByCapability('not-a-capability'), []);
});

test('registry accepts validated custom family templates without claiming a renderer', () => {
  registerParticleFamily('petal.custom', {
    primitive: 'shape',
    description: 'Custom petal geometry for a plugin renderer'
  });
  const base = createDefaultParticleTemplate('triangle');
  const petal = {
    ...base,
    id: 'petal.custom.default',
    family: 'petal.custom',
    geometry: { primitive: 'shape', featureAddresses: ['petal:0', 'petal:1'] },
    bodyZones: [{ id: 'petal', selector: { kind: 'surface' }, paletteRole: 'accent', blend: 'normal' }]
  };
  const registry = getParticleCapabilityRegistry({ templates: [petal] });
  assert.equal(registry.families[0].id, 'petal.custom');
  assert.deepEqual(registry.families[0].featureAddresses, ['petal:0', 'petal:1']);
  assert.equal(registry.families[0].implementation.threeGeometryAdapter, 'contract-only');
  assert.equal(registry.families[0].implementation.productionSceneIntegration, 'not-integrated');
});
