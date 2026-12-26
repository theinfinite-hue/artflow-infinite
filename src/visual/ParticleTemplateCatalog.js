/**
 * Starter templates for every built-in morphology family.
 *
 * All families receive the same shared customization capability vocabulary.
 * Geometry/render defaults are authoring hints and adapter contracts, not a
 * claim that every family-specific renderer is already implemented.
 */
import {
  PARTICLE_CAPABILITIES,
  PARTICLE_FAMILIES,
  createParticleTemplate
} from './ParticleSystemSpec.js';

export const SHARED_PARTICLE_CUSTOMIZATIONS = Object.freeze([...PARTICLE_CAPABILITIES]);

const PRESETS = Object.freeze({
  nucleus: {
    render: { mode: 'point-sprite' },
    geometry: { latitudeSegments: 12, longitudeSegments: 24, radialSegments: 4, coreRatio: 0.45 },
    ports: ['anchor', 'signal', 'emitter'],
    roles: ['member', 'anchor', 'emitter']
  },
  triangle: {
    render: { mode: 'instanced-mesh' },
    geometry: { vertexCount: 3, edgeCount: 3, faceCount: 1, extrusion: 0 },
    ports: ['bond', 'anchor', 'signal'],
    roles: ['member', 'anchor']
  },
  orb: {
    render: { mode: 'instanced-mesh' },
    geometry: { latitudeSegments: 12, longitudeSegments: 24, radialSegments: 4, shellThickness: 0.08 },
    ports: ['bond', 'surface', 'signal', 'field'],
    roles: ['member', 'receiver']
  },
  facet: {
    render: { mode: 'instanced-mesh' },
    geometry: { detail: 1, radius: 0.12, bevel: 0.02, edgeWidth: 0.01 },
    ports: ['bond', 'anchor', 'surface'],
    roles: ['member', 'anchor', 'boundary']
  },
  filament: {
    render: { mode: 'ribbon-trail' },
    geometry: { segmentCount: 8, bundleCount: 1, tubeRadius: 0.025, taper: 0.8 },
    ports: ['filament', 'bond', 'flow', 'signal'],
    roles: ['member', 'relay']
  },
  line: {
    render: { mode: 'ribbon-trail' },
    geometry: { segmentCount: 8, bundleCount: 3, layout: 'parallel', spacing: 0.06, thickness: 0.01 },
    ports: ['filament', 'flow', 'signal'],
    roles: ['member', 'relay']
  },
  membrane: {
    render: { mode: 'instanced-mesh' },
    geometry: { width: 1, height: 1, thickness: 0.005, folds: 2, perforation: 0 },
    ports: ['surface', 'field', 'bond'],
    roles: ['member', 'boundary', 'receiver']
  },
  vortex: {
    render: { mode: 'instanced-mesh' },
    geometry: { majorRadius: 0.4, tubeRadius: 0.06, radialSegments: 8, tubularSegments: 32 },
    ports: ['flow', 'field', 'signal'],
    roles: ['member', 'conductor']
  },
  droplet: {
    render: { mode: 'instanced-mesh' },
    geometry: { latitudeSegments: 12, longitudeSegments: 24, taper: 0.65, length: 1 },
    ports: ['flow', 'signal', 'field'],
    roles: ['member', 'emitter']
  },
  glyph: {
    render: { mode: 'billboard' },
    geometry: { strokeWidth: 0.06, extrusion: 0, featureAddresses: ['contour:outer', 'fill:body', 'stroke:edge'] },
    ports: ['surface', 'signal', 'receiver'],
    roles: ['member', 'receiver', 'relay']
  }
});

export const DEFAULT_PARTICLE_TEMPLATE_PRESETS = PRESETS;

export function createDefaultParticleTemplate(family, overrides = {}) {
  if (!Object.hasOwn(PARTICLE_FAMILIES, family)) {
    throw new TypeError('Unknown built-in particle family: ' + family);
  }
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new TypeError('Template overrides must be an object');
  }
  const preset = PRESETS[family];
  return createParticleTemplate({
    id: overrides.id ?? family + '.default',
    family,
    geometry: { ...preset.geometry, ...(overrides.geometry ?? {}) },
    render: { ...preset.render, ...(overrides.render ?? {}) },
    capabilities: overrides.capabilities ?? SHARED_PARTICLE_CUSTOMIZATIONS,
    roles: overrides.roles ?? preset.roles,
    ports: overrides.ports ?? preset.ports,
    bodyZones: overrides.bodyZones ?? null,
    sizeTiers: overrides.sizeTiers,
    scale: overrides.scale,
    palette: overrides.palette ?? { profile: family + '.default', variation: 0.08 }
  });
}

export function createDefaultParticleTemplateSet(overridesByFamily = {}) {
  return Object.keys(PARTICLE_FAMILIES).map((family) => (
    createDefaultParticleTemplate(family, overridesByFamily[family] ?? {})
  ));
}
