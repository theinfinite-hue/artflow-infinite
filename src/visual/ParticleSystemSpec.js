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
  orb: { primitive: 'sphere', description: 'Smooth volumetric body; can express soft, glass, plasma, or luminous surfaces.' },
  facet: { primitive: 'icosahedron', description: 'Angular crystalline body with controllable planes, edges, and vertices.' },
  filament: { primitive: 'capsule', description: 'Directional strand, tube, spline, or ribbon segment for links and trails.' },
  membrane: { primitive: 'plane', description: 'Thin sheet, disc, wing, veil, or deforming surface.' },
  vortex: { primitive: 'torus', description: 'Ring or circulating body with a hollow center and directional flow.' },
  droplet: { primitive: 'sphere', description: 'Asymmetric tapered body with a controllable axis and flowing profile.' },
  glyph: { primitive: 'shape', description: 'Symbolic contour, outline, rune, or procedural emblem.' }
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
  'translate', 'rotate', 'scale', 'morph', 'color', 'alpha', 'emission',
  'pulse', 'trail', 'field-sense', 'signal', 'connect', 'phase-sync',
  'split', 'merge', 'negative-space'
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

const SELECTOR_KINDS = new Set(['radial', 'axial', 'angular', 'surface', 'temporal', 'field']);
const BLEND_MODES = new Set(['normal', 'add', 'screen', 'multiply']);
const RENDER_MODES = new Set(PARTICLE_RENDER_MODES);
const FAMILIES = new Set(Object.keys(PARTICLE_FAMILIES));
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
  bodyZones = STANDARD_BODY_ZONES,
  capabilities = ['translate', 'scale', 'color', 'alpha', 'emission', 'pulse', 'signal'],
  roles = ['member'],
  ports = ['signal'],
  palette = { profile: 'swarm-default', variation: 0.08 }
} = {}) {
  const morphology = PARTICLE_FAMILIES[family];
  if (!morphology) throw new TypeError(\`Unknown particle family: \${family}\`);

  const template = {
    schemaVersion: 1,
    id,
    family,
    geometry: { primitive: morphology.primitive, ...copy(geometry) },
    scale: {
      unit: 'world',
      base: 0.12,
      min: 0.025,
      max: 0.8,
      aspect: [1, 1, 1],
      ...copy(scale)
    },
    render: { mode: 'point-sprite', ...copy(render) },
    bodyZones: copy(bodyZones),
    capabilities: [...capabilities],
    roles: [...roles],
    ports: [...ports],
    palette: copy(palette)
  };

  const result = validateParticleTemplate(template);
  if (!result.valid) throw new TypeError(\`Invalid particle template: \${result.errors.join('; ')}\`);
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
  if (!FAMILIES.has(template.family)) errors.push('family is not a registered morphology family');

  const morphology = PARTICLE_FAMILIES[template.family];
  if (!template.geometry || template.geometry.primitive !== morphology?.primitive) {
    errors.push('geometry primitive must match the selected family');
  }
  if (!template.scale || template.scale.unit !== 'world') errors.push('scale.unit must be world');
  const scale = template.scale ?? {};
  for (const key of ['base', 'min', 'max']) {
    if (!Number.isFinite(scale[key]) || scale[key] <= 0) errors.push(\`scale.\${key} must be finite and positive\`);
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

  if (!Array.isArray(template.bodyZones) || template.bodyZones.length < 1 || template.bodyZones.length > 16) {
    errors.push('bodyZones must contain between 1 and 16 zones');
  } else {
    const zoneIds = new Set();
    for (const zone of template.bodyZones) {
      if (!zone || typeof zone.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,31}$/i.test(zone.id)) {
        errors.push('every body zone needs a safe id');
        continue;
      }
      if (zoneIds.has(zone.id)) errors.push(\`body zone id is duplicated: \${zone.id}\`);
      zoneIds.add(zone.id);
      if (!zone.selector || !SELECTOR_KINDS.has(zone.selector.kind)) {
        errors.push(\`body zone \${zone.id} has an unsupported selector\`);
      }
      if (zone.selector?.range !== undefined
        && (!Array.isArray(zone.selector.range) || zone.selector.range.length !== 2
          || zone.selector.range.some((v) => !Number.isFinite(v))
          || zone.selector.range[0] > zone.selector.range[1])) {
        errors.push(\`body zone \${zone.id} has an invalid selector range\`);
      }
      if (typeof zone.paletteRole !== 'string' || !zone.paletteRole.trim()) {
        errors.push(\`body zone \${zone.id} needs a paletteRole\`);
      }
      if (!BLEND_MODES.has(zone.blend)) errors.push(\`body zone \${zone.id} has an unsupported blend mode\`);
    }
  }

  for (const [field, allowed] of [
    ['capabilities', CAPABILITIES], ['roles', ROLES], ['ports', PORTS]
  ]) {
    const values = template[field];
    if (!Array.isArray(values) || values.length === 0) {
      errors.push(\`\${field} must be a non-empty array\`);
      continue;
    }
    if (new Set(values).size !== values.length) errors.push(\`\${field} must not contain duplicates\`);
    for (const value of values) if (!allowed.has(value)) errors.push(\`\${field} contains unsupported value: \${value}\`);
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
