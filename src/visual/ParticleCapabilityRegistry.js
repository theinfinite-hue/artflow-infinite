/**
 * Machine-readable capability registry for ArtFlow's Living Particle System.
 * Distinguishes template contracts, swarm coordination, concrete Three.js
 * adapters, and production-scene integration.
 */
import {
  PARTICLE_CAPABILITIES,
  PARTICLE_RENDER_MODES,
  getParticleFamilyDescriptor,
  getParticleFeatureAddresses,
  validateParticleTemplate
} from './ParticleSystemSpec.js';
import { createDefaultParticleTemplateSet } from './ParticleTemplateCatalog.js';
import { PARTICLE_BODY_GEOMETRY_FAMILIES } from './ParticleBodyGeometry.js';


function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

function normalizeTemplates(templates) {
  if (!Array.isArray(templates) || templates.length < 1) {
    throw new TypeError('Capability registry requires at least one particle template');
  }
  const seen = new Set();
  return templates.map((template) => {
    const validation = validateParticleTemplate(template);
    if (!validation.valid) {
      throw new TypeError('Invalid particle template: ' + validation.errors.join('; '));
    }
    if (seen.has(template.family)) {
      throw new TypeError('Capability registry accepts one template per family');
    }
    seen.add(template.family);
    return template;
  });
}

function describeFamily(template) {
  const family = template.family;
  const descriptor = getParticleFamilyDescriptor(family);
  const geometry = template.geometry;
  const featureAddresses = getParticleFeatureAddresses(family, {
    bundleCount: geometry.bundleCount ?? 1,
    segmentCount: geometry.segmentCount ?? 1,
    latitudeSegments: geometry.latitudeSegments ?? 6,
    longitudeSegments: geometry.longitudeSegments ?? 12,
    radialSegments: geometry.radialSegments ?? 4,
    facetDetail: geometry.detail ?? 1,
    customFeatureAddresses: geometry.featureAddresses ?? null
  });
  const hasGeometryAdapter = PARTICLE_BODY_GEOMETRY_FAMILIES.includes(family);
  const hasObjectAdapter = hasGeometryAdapter;

  return {
    id: family,
    description: descriptor.description,
    primitive: descriptor.primitive,
    templateId: template.id,
    renderMode: template.render.mode,
    sizeTiers: Object.keys(template.sizeTiers),
    capabilities: [...template.capabilities],
    roles: [...template.roles],
    ports: [...template.ports],
    bodyZones: template.bodyZones.map((zone) => zone.id),
    featureAddressCount: featureAddresses.length,
    featureAddresses,
    implementation: {
      templateContract: 'implemented',
      swarmCoordination: 'implemented',
      featureColorSampling: 'implemented',
      threeGeometryAdapter: hasGeometryAdapter ? 'implemented' : 'contract-only',
      threeObjectAdapter: hasObjectAdapter ? 'implemented' : 'contract-only',
      productionSceneIntegration: hasGeometryAdapter ? 'opt-in' : 'not-integrated'
    }
  };
}

export function getParticleCapabilityRegistry({
  templates = createDefaultParticleTemplateSet()
} = {}) {
  const normalized = normalizeTemplates(templates);
  const families = normalized.map(describeFamily);
  return deepFreeze({
    schemaVersion: 1,
    familyCount: families.length,
    capabilityVocabulary: [...PARTICLE_CAPABILITIES],
    renderModes: [...PARTICLE_RENDER_MODES],
    implementationLegend: {
      implemented: 'A concrete runtime implementation exists at this layer.',
      'contract-only': 'The template and capability contract exists; a family-specific adapter is not implemented.',
      'opt-in': 'The adapter is connected to the production scene through an explicit opt-in API; it is not enabled by default.',
      'not-integrated': 'No compatible built-in production-scene adapter is available.'
    },
    families
  });
}

export function getParticleFamilyCapabilities(family, options = {}) {
  return getParticleCapabilityRegistry(options).families.find((entry) => entry.id === family) ?? null;
}

export function getParticleFamiliesByCapability(capability, options = {}) {
  const registry = getParticleCapabilityRegistry(options);
  if (!registry.capabilityVocabulary.includes(capability)) return [];
  return registry.families.filter((family) => family.capabilities.includes(capability));
}
