/**
 * Canonical vocabulary for ArtFlow's composable Living Particle System.
 *
 * Morphology, renderer, palette, capabilities, and swarm role are deliberately
 * orthogonal. A family is a body grammar, not a fixed visual preset.
 */
const freezeDeep = (value) => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freezeDeep(child);
  }
  return value;
};

export const PARTICLE_FAMILIES = freezeDeep({
  nucleus: { primitive: 'sphere', description: 'Compact central seed; anchor, pulse source, or identity core.' },
  triangle: { primitive: 'triangle', description: 'Three-tip planar body with independently addressable vertices, edges, and face.' },
  orb: { primitive: 'sphere', description: 'Smooth volumetric body; can express soft, glass, plasma, or luminous surfaces.' },
  facet: { primitive: 'icosahedron', description: 'Angular crystalline body with controllable planes, edges, and vertices.' },
  filament: { primitive: 'capsule', description: 'Curved strand, tube, spline, or ribbon for links and trails.' },
  line: { primitive: 'line-segments', description: 'Straight segment body; can be composed into parallel, radial, fan, or woven bundles.' },
  membrane: { primitive: 'plane', description: 'Thin sheet, disc, wing, veil, or deforming surface.' },
  vortex: { primitive: 'torus', description: 'Ring or circulating body with a hollow center and directional flow.' },
  droplet: { primitive: 'sphere', description: 'Asymmetric tapered body with a controllable axis and flowing profile.' },
  glyph: { primitive: 'shape', description: 'Symbolic contour, outline, rune, or procedural emblem.' }
});

const CUSTOM_PARTICLE_FAMILIES = new Map();
const FAMILY_ID_PATTERN = /^[a-z][a-z0-9._-]{0,63}$/i;
const PRIMITIVE_PATTERN = /^[a-z][a-z0-9._-]{0,31}$/i;

/**
 * Register a renderer/plugin-owned morphology family without modifying the
 * built-in registry. The descriptor is data-only; geometry execution belongs
 * to a separately validated renderer adapter.
 */
export function registerParticleFamily(id, {
  primitive = 'custom',
  description = 'Custom procedural or authored particle body'
} = {}) {
  if (typeof id !== 'string' || !FAMILY_ID_PATTERN.test(id)) {
    throw new TypeError('Custom family id must be a safe identifier');
  }
  if (Object.hasOwn(PARTICLE_FAMILIES, id) || CUSTOM_PARTICLE_FAMILIES.has(id)) {
    throw new TypeError('Particle family is already registered: ' + id);
  }
  if (typeof primitive !== 'string' || !PRIMITIVE_PATTERN.test(primitive)) {
    throw new TypeError('Custom family primitive must be a safe identifier');
  }
  if (typeof description !== 'string' || description.length > 256) {
    throw new TypeError('Custom family description must be a string of at most 256 characters');
  }
  const descriptor = Object.freeze({ primitive, description });
  CUSTOM_PARTICLE_FAMILIES.set(id, descriptor);
  return descriptor;
}

export function getParticleFamilyDescriptor(id) {
  if (Object.hasOwn(PARTICLE_FAMILIES, id)) return PARTICLE_FAMILIES[id];
  return CUSTOM_PARTICLE_FAMILIES.get(id) ?? null;
}

export const PARTICLE_SIZE_TIERS = freezeDeep({
  S: { multiplier: 0.65, label: 'Small' },
  M: { multiplier: 1, label: 'Medium' },
  L: { multiplier: 1.6, label: 'Large' }
});

export const PARTICLE_RENDER_MODES = freezeDeep([
  'point-sprite',
  'billboard',
  'instanced-mesh',
  'ribbon-trail',
  'volume-splat',
  'implicit-surface'
]);

export const PARTICLE_CAPABILITIES = freezeDeep([
  'translate', 'rotate', 'scale', 'morph', 'color', 'feature-color', 'gradient',
  'palette-cycle', 'hue-shift', 'alpha', 'emission', 'pulse', 'trail',
  'field-sense', 'signal', 'connect', 'phase-sync', 'split', 'merge', 'negative-space'
]);

export const PARTICLE_ROLES = freezeDeep([
  'member', 'anchor', 'scout', 'relay', 'conductor',
  'emitter', 'receiver', 'boundary'
]);

export const PARTICLE_PORTS = freezeDeep([
  'bond', 'anchor', 'surface', 'filament',
  'signal', 'flow', 'field', 'emitter', 'receiver'
]);

/**
 * Compatibility is explicit and symmetric. Different morphologies can connect
 * whenever their declared ports satisfy one of these contracts.
 */
export const PARTICLE_CONNECTION_RULES = freezeDeep({
  structural: [
    ['bond', 'bond'], ['bond', 'anchor'], ['bond', 'surface'],
    ['filament', 'anchor'], ['filament', 'surface']
  ],
  signal: [
    ['signal', 'signal'], ['signal', 'receiver'], ['receiver', 'signal']
  ],
  flow: [['flow', 'flow'], ['flow', 'filament'], ['filament', 'flow']],
  field: [['field', 'field'], ['field', 'surface'], ['surface', 'field']],
  light: [['emitter', 'receiver'], ['emitter', 'surface']]
});

export const STANDARD_BODY_ZONES = freezeDeep([
  { id: 'core', selector: { kind: 'radial', range: [0, 0.22] }, paletteRole: 'core', blend: 'normal' },
  { id: 'inner', selector: { kind: 'radial', range: [0.22, 0.58] }, paletteRole: 'inner', blend: 'normal' },
  { id: 'body', selector: { kind: 'radial', range: [0.58, 1] }, paletteRole: 'base', blend: 'normal' },
  { id: 'facet', selector: { kind: 'surface' }, paletteRole: 'accent', blend: 'normal' },
  { id: 'rim', selector: { kind: 'radial', range: [0.88, 1] }, paletteRole: 'edge', blend: 'screen' },
  { id: 'aura', selector: { kind: 'radial', range: [1, 1.35] }, paletteRole: 'emissive', blend: 'add' },
  { id: 'trail', selector: { kind: 'temporal', range: [0, 1] }, paletteRole: 'trail', blend: 'add' }
]);

const SELECTOR_KINDS = new Set(['radial', 'axial', 'angular', 'surface', 'temporal', 'field', 'vertex', 'edge', 'face', 'segment', 'uv', 'spherical', 'volume']);

export function getDefaultParticleBodyZones(family) {
  if (!getParticleFamilyDescriptor(family)) throw new TypeError('Unknown particle family');
  if (family === 'triangle') {
    return [
      { id: 'tip-0', selector: { kind: 'vertex', index: 0 }, paletteRole: 'tip-0', blend: 'normal' },
      { id: 'tip-1', selector: { kind: 'vertex', index: 1 }, paletteRole: 'tip-1', blend: 'normal' },
      { id: 'tip-2', selector: { kind: 'vertex', index: 2 }, paletteRole: 'tip-2', blend: 'normal' },
      { id: 'edge-0', selector: { kind: 'edge', index: 0 }, paletteRole: 'edge-0', blend: 'screen' },
      { id: 'edge-1', selector: { kind: 'edge', index: 1 }, paletteRole: 'edge-1', blend: 'screen' },
      { id: 'edge-2', selector: { kind: 'edge', index: 2 }, paletteRole: 'edge-2', blend: 'screen' },
      { id: 'face', selector: { kind: 'face', index: 0 }, paletteRole: 'base', blend: 'normal' }
    ];
  }
  if (family === 'line' || family === 'filament') {
    return [
      { id: 'segment-start', selector: { kind: 'segment', endpoint: 'start' }, paletteRole: 'core', blend: 'normal' },
      { id: 'segment-body', selector: { kind: 'axial', range: [0, 1] }, paletteRole: 'base', blend: 'normal' },
      { id: 'segment-end', selector: { kind: 'segment', endpoint: 'end' }, paletteRole: 'accent', blend: 'normal' },
      { id: 'strand-rim', selector: { kind: 'surface' }, paletteRole: 'edge', blend: 'screen' },
      { id: 'trail', selector: { kind: 'temporal', range: [0, 1] }, paletteRole: 'trail', blend: 'add' }
    ];
  }
  return STANDARD_BODY_ZONES;
}
const BLEND_MODES = new Set(['normal', 'add', 'screen', 'multiply']);
const RENDER_MODES = new Set(PARTICLE_RENDER_MODES);
const CAPABILITIES = new Set(PARTICLE_CAPABILITIES);
const ROLES = new Set(PARTICLE_ROLES);
const PORTS = new Set(PARTICLE_PORTS);

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createParticleTemplate({
  id = 'particle.default',
  family = 'orb',
  geometry = {},
  scale = {},
  render = {},
  bodyZones = null,
  capabilities = ['translate', 'scale', 'color', 'feature-color', 'gradient', 'palette-cycle', 'alpha', 'emission', 'pulse', 'signal'],
  roles = ['member'],
  ports = ['signal'],
  palette = { profile: 'swarm-default', variation: 0.08 },
  sizeTiers = PARTICLE_SIZE_TIERS
} = {}) {
  const morphology = getParticleFamilyDescriptor(family);
  if (!morphology) throw new TypeError(`Unknown particle family: ${family}`);

  const template = {
    schemaVersion: 1,
    id,
    family,
    geometry: {
      primitive: morphology.primitive,
      ...(family === 'triangle' ? { vertexCount: 3, edgeCount: 3, faceCount: 1 } : {}),
      ...(family === 'line' ? { segmentCount: 1, bundleCount: 1, layout: 'parallel' } : {}),
      ...(family === 'orb' || family === 'nucleus' || family === 'droplet'
        ? { latitudeSegments: 12, longitudeSegments: 24 } : {}),
      ...copy(geometry)
    },
    sizeTiers: copy(sizeTiers),
    scale: {
      unit: 'world',
      base: 0.12,
      min: 0.025,
      max: 0.8,
      aspect: [1, 1, 1],
      ...copy(scale)
    },
    render: { mode: 'point-sprite', ...copy(render) },
    bodyZones: copy(bodyZones ?? getDefaultParticleBodyZones(family)),
    capabilities: [...capabilities],
    roles: [...roles],
    ports: [...ports],
    palette: copy(palette)
  };

  const result = validateParticleTemplate(template);
  if (!result.valid) throw new TypeError(`Invalid particle template: ${result.errors.join('; ')}`);
  return template;
}

export function validateParticleTemplate(template) {
  const errors = [];
  if (!template || typeof template !== 'object' || Array.isArray(template)) {
    return { valid: false, errors: ['template must be an object'] };
  }
  if (template.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (typeof template.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(template.id)) {
    errors.push('id must be 1-64 safe identifier characters');
  }
  const morphology = getParticleFamilyDescriptor(template.family);
  if (!morphology) errors.push('family is not a registered morphology family');
  if (!template.geometry || template.geometry.primitive !== morphology?.primitive) {
    errors.push('geometry primitive must match the selected family');
  }
  if (template.geometry?.featureAddresses !== undefined) {
    const featureAddresses = template.geometry.featureAddresses;
    if (!Array.isArray(featureAddresses) || featureAddresses.length < 1 || featureAddresses.length > 256
      || featureAddresses.some((id) => typeof id !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,63}$/i.test(id))
      || new Set(featureAddresses).size !== featureAddresses.length) {
      errors.push('geometry.featureAddresses must contain 1-256 unique safe feature ids');
    }
  }
  if (!template.scale || template.scale.unit !== 'world') errors.push('scale.unit must be world');
  const scale = template.scale ?? {};
  for (const key of ['base', 'min', 'max']) {
    if (!Number.isFinite(scale[key]) || scale[key] <= 0) errors.push(`scale.${key} must be finite and positive`);
  }
  if (Number.isFinite(scale.min) && Number.isFinite(scale.base) && scale.min > scale.base) {
    errors.push('scale.min must not exceed scale.base');
  }
  if (Number.isFinite(scale.max) && Number.isFinite(scale.base) && scale.base > scale.max) {
    errors.push('scale.base must not exceed scale.max');
  }
  if (!Array.isArray(scale.aspect) || scale.aspect.length !== 3
    || scale.aspect.some((value) => !Number.isFinite(value) || value <= 0)) {
    errors.push('scale.aspect must contain three finite positive values');
  }

  if (!template.render || !RENDER_MODES.has(template.render.mode)) {
    errors.push('render.mode must be a registered rendering mode');
  }
  const tiers = template.sizeTiers;
  if (!tiers || ['S', 'M', 'L'].some((tier) => !Number.isFinite(tiers[tier]?.multiplier)
    || tiers[tier].multiplier <= 0)) {
    errors.push('sizeTiers must define positive S, M, and L multipliers');
  } else if (!(tiers.S.multiplier <= tiers.M.multiplier && tiers.M.multiplier <= tiers.L.multiplier)) {
    errors.push('sizeTiers multipliers must be ordered S <= M <= L');
  }

  if (!Array.isArray(template.bodyZones) || template.bodyZones.length < 1 || template.bodyZones.length > 16) {
    errors.push('bodyZones must contain between 1 and 16 zones');
  } else {
    const zoneIds = new Set();
    for (const zone of template.bodyZones) {
      if (!zone || typeof zone.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,31}$/i.test(zone.id)) {
        errors.push('every body zone needs a safe id');
        continue;
      }
      if (zoneIds.has(zone.id)) errors.push(`body zone id is duplicated: ${zone.id}`);
      zoneIds.add(zone.id);
      if (!zone.selector || !SELECTOR_KINDS.has(zone.selector.kind)) {
        errors.push(`body zone ${zone.id} has an unsupported selector`);
      }
      if (zone.selector?.range !== undefined
        && (!Array.isArray(zone.selector.range) || zone.selector.range.length !== 2
          || zone.selector.range.some((v) => !Number.isFinite(v))
          || zone.selector.range[0] > zone.selector.range[1])) {
        errors.push(`body zone ${zone.id} has an invalid selector range`);
      }
      if (typeof zone.paletteRole !== 'string' || !zone.paletteRole.trim()) {
        errors.push(`body zone ${zone.id} needs a paletteRole`);
      }
      if (!BLEND_MODES.has(zone.blend)) errors.push(`body zone ${zone.id} has an unsupported blend mode`);
    }
  }

  for (const [field, allowed] of [
    ['capabilities', CAPABILITIES], ['roles', ROLES], ['ports', PORTS]
  ]) {
    const values = template[field];
    if (!Array.isArray(values) || values.length === 0) {
      errors.push(`${field} must be a non-empty array`);
      continue;
    }
    if (new Set(values).size !== values.length) errors.push(`${field} must not contain duplicates`);
    for (const value of values) if (!allowed.has(value)) errors.push(`${field} contains unsupported value: ${value}`);
  }

  if (!template.palette || typeof template.palette.profile !== 'string') {
    errors.push('palette.profile must identify a palette profile');
  }
  if (template.palette && (!Number.isFinite(template.palette.variation)
    || template.palette.variation < 0 || template.palette.variation > 1)) {
    errors.push('palette.variation must be between zero and one');
  }

  return { valid: errors.length === 0, errors };
}

export function negotiateParticleConnection(a, b, preferredKind = null) {
  if (!a || !b || !Array.isArray(a.ports) || !Array.isArray(b.ports)) return null;
  const kinds = preferredKind
    ? [preferredKind]
    : Object.keys(PARTICLE_CONNECTION_RULES);
  for (const kind of kinds) {
    const rules = PARTICLE_CONNECTION_RULES[kind];
    if (!rules) continue;
    for (const [portA, portB] of rules) {
      if (a.ports.includes(portA) && b.ports.includes(portB)) {
        return { kind, portA, portB };
      }
      if (a.ports.includes(portB) && b.ports.includes(portA)) {
        return { kind, portA: portB, portB: portA };
      }
    }
  }
  return null;
}


export function resolveParticleSize(template, tier = 'M') {
  if (!template || !template.scale || !template.sizeTiers || !template.sizeTiers[tier]) {
    throw new TypeError('A valid particle template and S/M/L tier are required');
  }
  const multiplier = template.sizeTiers[tier].multiplier;
  const value = Math.min(template.scale.max, Math.max(template.scale.min, template.scale.base * multiplier));
  return {
    tier,
    multiplier,
    uniform: value,
    xyz: template.scale.aspect.map((axis) => value * axis)
  };
}

export function getParticleFeatureAddresses(family, {
  bundleCount = 1,
  segmentCount = 1,
  latitudeSegments = 6,
  longitudeSegments = 12,
  radialSegments = 4,
  facetDetail = 1,
  customFeatureAddresses = null
} = {}) {
  const familyDescriptor = getParticleFamilyDescriptor(family);
  if (!familyDescriptor) throw new TypeError('Unknown particle family');
  const addresses = customFeatureAddresses ?? familyDescriptor.featureAddresses;
  if (addresses !== undefined && addresses !== null) {
    if (!Array.isArray(addresses) || addresses.length < 1 || addresses.length > 256
      || addresses.some((id) => typeof id !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,63}$/i.test(id))
      || new Set(addresses).size !== addresses.length) {
      throw new TypeError('Custom feature addresses must be 1-256 unique safe identifiers');
    }
    return [...addresses];
  }
  if (family === 'facet' && (!Number.isInteger(facetDetail) || facetDetail < 0 || facetDetail > 2)) {
    throw new RangeError('facetDetail must be an integer from 0 to 2');
  }
  if ((family === 'line' || family === 'filament')
    && bundleCount * (1 + 2 * segmentCount) > 4096) {
    throw new RangeError('Line feature address count exceeds the 4096-feature budget');
  }
  for (const [name, value, max] of [
    ['bundleCount', bundleCount, 4096],
    ['segmentCount', segmentCount, 4096],
    ['latitudeSegments', latitudeSegments, 256],
    ['longitudeSegments', longitudeSegments, 512],
    ['radialSegments', radialSegments, 256]
  ]) {
    if (!Number.isInteger(value) || value < 1 || value > max) {
      throw new RangeError(name + ' must be an integer from 1 to ' + max);
    }
  }

  if (family === 'triangle') {
    return [
      'vertex:0', 'vertex:1', 'vertex:2',
      'edge:0', 'edge:1', 'edge:2',
      'face:0', 'center:0'
    ];
  }

  if (family === 'facet') {
    const faceCount = 20 * (4 ** facetDetail);
    const addresses = ['surface:all', 'volume:all', 'face:all', 'edge:all'];
    for (let face = 0; face < faceCount; face += 1) {
      addresses.push('face:' + face);
      for (let edge = 0; edge < 3; edge += 1) addresses.push('edge:' + (face * 3 + edge));
    }
    return addresses;
  }

  if (family === 'orb' || family === 'nucleus' || family === 'droplet') {
    const addresses = ['surface:all', 'volume:all', 'pole:north', 'pole:south'];
    for (let i = 0; i < radialSegments; i += 1) addresses.push('shell:' + i);
    for (let i = 0; i < latitudeSegments; i += 1) addresses.push('latitude:' + i);
    for (let i = 0; i < longitudeSegments; i += 1) addresses.push('longitude:' + i);
    return addresses;
  }

  if (family === 'line' || family === 'filament') {
    const addresses = [];
    for (let strand = 0; strand < bundleCount; strand += 1) {
      addresses.push('strand:' + strand + ':body');
      for (let segment = 0; segment < segmentCount; segment += 1) {
        addresses.push('strand:' + strand + ':segment:' + segment + ':start');
        addresses.push('strand:' + strand + ':segment:' + segment + ':end');
      }
    }
    return addresses;
  }

  return ['surface:all', 'edge:all', 'face:all', 'volume:all'];
}

export function createLineBundle({
  count = 5,
  segments = 1,
  length = 1,
  spacing = 0.06,
  pattern = 'parallel',
  amplitude = 0.08
} = {}) {
  if (!Number.isInteger(count) || count < 1 || count > 4096) {
    throw new RangeError('count must be an integer from 1 to 4096');
  }
  if (!Number.isInteger(segments) || segments < 1 || segments > 4096
    || count * segments > 65536) {
    throw new RangeError('segments and count exceed the supported bundle budget');
  }
  if (!Number.isFinite(length) || length <= 0
    || !Number.isFinite(spacing) || spacing < 0
    || !Number.isFinite(amplitude) || amplitude < 0) {
    throw new RangeError('length must be positive; spacing and amplitude must be non-negative');
  }
  if (!['parallel', 'radial', 'fan', 'woven'].includes(pattern)) {
    throw new TypeError('pattern must be parallel, radial, fan, or woven');
  }

  const positions = new Float32Array(count * segments * 6);
  const strandIds = new Uint32Array(count * segments);
  const segmentIds = new Uint32Array(count * segments);
  let cursor = 0;
  for (let strand = 0; strand < count; strand += 1) {
    const centered = strand - (count - 1) / 2;
    const angle = (Math.PI * 2 * strand) / count;
    for (let segment = 0; segment < segments; segment += 1) {
      const t0 = segment / segments;
      const t1 = (segment + 1) / segments;
      let start;
      let end;
      if (pattern === 'radial') {
        start = [Math.cos(angle) * length * t0, Math.sin(angle) * length * t0, 0];
        end = [Math.cos(angle) * length * t1, Math.sin(angle) * length * t1, 0];
      } else {
        const x0 = (t0 - 0.5) * length;
        const x1 = (t1 - 0.5) * length;
        const yBase = centered * spacing;
        const fan0 = pattern === 'fan' ? centered * spacing * (t0 + 0.5) : 0;
        const fan1 = pattern === 'fan' ? centered * spacing * (t1 + 0.5) : 0;
        const wave0 = pattern === 'woven' ? Math.sin(t0 * Math.PI * 2 + strand * 0.7) * amplitude : 0;
        const wave1 = pattern === 'woven' ? Math.sin(t1 * Math.PI * 2 + strand * 0.7) * amplitude : 0;
        start = [x0, yBase + fan0 + wave0, 0];
        end = [x1, yBase + fan1 + wave1, 0];
      }
      positions.set([...start, ...end], cursor * 6);
      strandIds[cursor] = strand;
      segmentIds[cursor] = segment;
      cursor += 1;
    }
  }
  return { count: cursor, strandCount: count, positions, strandIds, segmentIds, pattern };
}
