/**
 * Safe declarative scalar graph for composing particle visual behaviors.
 *
 * This is intentionally not a JavaScript execution environment. Graphs use a
 * finite, whitelisted operator set, validated inputs, a DAG, and bounded output
 * channels so visual intent can be composed without executing untrusted code.
 */
const INPUTS = Object.freeze({
  constant: [],
  time: [],
  particleIndex: [],
  particleCount: [],
  featureIndex: [],
  featureCount: [],
  phaseOffset: [],
  positionX: [],
  positionY: [],
  positionZ: [],
  add: ['a', 'b'],
  subtract: ['a', 'b'],
  multiply: ['a', 'b'],
  divide: ['a', 'b'],
  min: ['a', 'b'],
  max: ['a', 'b'],
  mix: ['a', 'b', 't'],
  abs: ['value'],
  sin: ['value'],
  cos: ['value'],
  fract: ['value'],
  clamp: ['value'],
  smoothstep: ['value'],
  mapRange: ['value'],
  oscillator: ['phase'],
  noise1d: ['value']
});

const OUTPUT_LIMITS = Object.freeze({
  scaleMultiplier: [0, 4],
  alpha: [0, 1],
  emission: [0, 100],
  palettePhase: [-1000000, 1000000],
  rotationX: [-Math.PI * 100, Math.PI * 100],
  rotationY: [-Math.PI * 100, Math.PI * 100],
  rotationZ: [-Math.PI * 100, Math.PI * 100],
  morphAmount: [0, 1],
  trailAmount: [0, 1]
});

const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const fract = (value) => value - Math.floor(value);

function safeParams(node) {
  return node.params && typeof node.params === 'object' && !Array.isArray(node.params)
    ? node.params : {};
}

function validateNode(node, ids) {
  const errors = [];
  if (!node || typeof node !== 'object' || Array.isArray(node)) return ['node must be an object'];
  if (typeof node.id !== 'string' || !ID_PATTERN.test(node.id)) errors.push('node id must be a safe identifier');
  if (ids.has(node.id)) errors.push('node ids must be unique');
  if (!Object.hasOwn(INPUTS, node.op)) errors.push('unsupported node operation: ' + node.op);
  const inputKeys = INPUTS[node.op];
  const inputs = node.inputs ?? {};
  if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) {
    errors.push('node inputs must be an object');
  } else if (inputKeys) {
    for (const key of Object.keys(inputs)) {
      if (!inputKeys.includes(key)) errors.push('unsupported input ' + key + ' for ' + node.op);
    }
    for (const key of inputKeys) {
      if (!Object.hasOwn(inputs, key)) errors.push('missing input ' + key + ' for ' + node.op);
      else if (typeof inputs[key] !== 'string' || !ID_PATTERN.test(inputs[key])) {
        errors.push('input ' + key + ' must reference a node id');
      }
    }
  }

  const params = safeParams(node);
  const requiredParams = {
    constant: ['value'],
    clamp: ['min', 'max'],
    smoothstep: ['edge0', 'edge1'],
    mapRange: ['inMin', 'inMax', 'outMin', 'outMax'],
    oscillator: ['frequency']
  }[node.op] ?? [];
  const optionalNumericParams = {
    oscillator: ['amplitude', 'offset', 'dutyCycle'],
    noise1d: ['seed']
  }[node.op] ?? [];
  for (const key of requiredParams) {
    if (!isFiniteNumber(params[key])) errors.push('parameter ' + key + ' must be finite');
  }
  for (const key of optionalNumericParams) {
    if (params[key] !== undefined && !isFiniteNumber(params[key])) {
      errors.push('parameter ' + key + ' must be finite');
    }
  }
  if (node.op === 'constant' && !isFiniteNumber(params.value)) errors.push('constant value must be finite');
  if (node.op === 'clamp' && isFiniteNumber(params.min) && isFiniteNumber(params.max) && params.min > params.max) {
    errors.push('clamp min must not exceed max');
  }
  if (node.op === 'smoothstep' && isFiniteNumber(params.edge0) && isFiniteNumber(params.edge1)
    && params.edge0 > params.edge1) errors.push('smoothstep edge0 must not exceed edge1');
  if (node.op === 'mapRange' && params.inMin === params.inMax) errors.push('mapRange input range cannot be zero');
  if (node.op === 'oscillator') {
    if (!['sin', 'triangle', 'saw', 'square'].includes(params.wave)) errors.push('oscillator wave must be sin, triangle, saw, or square');
    if (isFiniteNumber(params.frequency) && params.frequency < 0) errors.push('oscillator frequency must be non-negative');
    if (isFiniteNumber(params.dutyCycle) && (params.dutyCycle < 0 || params.dutyCycle > 1)) {
      errors.push('oscillator dutyCycle must be between zero and one');
    }
  }
  if (node.op === 'noise1d' && params.seed !== undefined
    && (!Number.isInteger(params.seed) || params.seed < 0 || params.seed > 0xffffffff)) {
    errors.push('noise seed must be an unsigned 32-bit integer');
  }
  ids.add(node.id);
  return errors;
}

export function validateParticleEffectGraph(graph) {
  const errors = [];
  if (!graph || typeof graph !== 'object' || Array.isArray(graph)) {
    return { valid: false, errors: ['graph must be an object'] };
  }
  if (graph.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (!Array.isArray(graph.nodes) || graph.nodes.length < 1 || graph.nodes.length > 128) {
    errors.push('graph nodes must contain between 1 and 128 entries');
    return { valid: false, errors };
  }
  if (!Array.isArray(graph.outputs) || graph.outputs.length < 1 || graph.outputs.length > 16) {
    errors.push('graph outputs must contain between 1 and 16 entries');
  }

  const ids = new Set();
  for (const node of graph.nodes) errors.push(...validateNode(node, ids));
  const objectNodes = graph.nodes.filter((node) => node && typeof node === 'object' && !Array.isArray(node));
  for (const node of objectNodes) {
    for (const [input, source] of Object.entries(node.inputs ?? {})) {
      if (!ids.has(source)) errors.push('node ' + node.id + ' input ' + input + ' references missing node ' + source);
    }
  }

  const targets = new Set();
  for (const output of graph.outputs ?? []) {
    if (!output || typeof output !== 'object') {
      errors.push('each output must be an object');
      continue;
    }
    if (!Object.hasOwn(OUTPUT_LIMITS, output.target)) errors.push('unsupported effect output target: ' + output.target);
    if (targets.has(output.target)) errors.push('effect output targets must be unique');
    targets.add(output.target);
    if (typeof output.node !== 'string' || !ids.has(output.node)) errors.push('effect output must reference an existing node');
  }

  const nodesById = new Map(objectNodes.map((node) => [node.id, node]));
  const state = new Map();
  const visit = (id) => {
    const status = state.get(id);
    if (status === 1) {
      errors.push('effect graph must be acyclic');
      return;
    }
    if (status === 2) return;
    state.set(id, 1);
    const node = nodesById.get(id);
    for (const source of Object.values(node?.inputs ?? {})) {
      if (nodesById.has(source)) visit(source);
    }
    state.set(id, 2);
  };
  for (const node of objectNodes) visit(node.id);

  return { valid: errors.length === 0, errors };
}

function hashNoise(value, seed) {
  const cell = Math.floor(value);
  let hash = (cell ^ seed) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967295;
}

function smoothNoise(value, seed) {
  const left = Math.floor(value);
  const fraction = fract(value);
  const t = fraction * fraction * (3 - 2 * fraction);
  const a = hashNoise(left, seed);
  const b = hashNoise(left + 1, seed);
  return a + (b - a) * t;
}

function readContext(context, key) {
  let value;
  switch (key) {
    case 'time': value = context.timeSeconds ?? 0; break;
    case 'particleIndex': value = context.particleIndex ?? 0; break;
    case 'particleCount': value = context.particleCount ?? 1; break;
    case 'featureIndex': value = context.featureIndex ?? 0; break;
    case 'featureCount': value = context.featureCount ?? 1; break;
    case 'phaseOffset': value = context.phaseOffset ?? 0; break;
    case 'positionX': value = context.position?.x ?? 0; break;
    case 'positionY': value = context.position?.y ?? 0; break;
    case 'positionZ': value = context.position?.z ?? 0; break;
    default: throw new TypeError('Unknown effect context key: ' + key);
  }
  if (!isFiniteNumber(value)) throw new TypeError('Effect context ' + key + ' must be finite');
  return value;
}

function evaluateNode(node, values, context) {
  const params = safeParams(node);
  const read = (key) => values.get(node.inputs[key]);
  switch (node.op) {
    case 'constant': return params.value;
    case 'time':
    case 'particleIndex':
    case 'particleCount':
    case 'featureIndex':
    case 'featureCount':
    case 'phaseOffset':
    case 'positionX':
    case 'positionY':
    case 'positionZ': return readContext(context, node.op);
    case 'add': return read('a') + read('b');
    case 'subtract': return read('a') - read('b');
    case 'multiply': return read('a') * read('b');
    case 'divide': return Math.abs(read('b')) < 1e-12 ? 0 : read('a') / read('b');
    case 'min': return Math.min(read('a'), read('b'));
    case 'max': return Math.max(read('a'), read('b'));
    case 'mix': return read('a') + (read('b') - read('a')) * clamp(read('t'), 0, 1);
    case 'abs': return Math.abs(read('value'));
    case 'sin': return Math.sin(read('value'));
    case 'cos': return Math.cos(read('value'));
    case 'fract': return fract(read('value'));
    case 'clamp': return clamp(read('value'), params.min, params.max);
    case 'smoothstep': {
      const t = params.edge0 === params.edge1
        ? (read('value') >= params.edge0 ? 1 : 0)
        : clamp((read('value') - params.edge0) / (params.edge1 - params.edge0), 0, 1);
      return t * t * (3 - 2 * t);
    }
    case 'mapRange': {
      const t = (read('value') - params.inMin) / (params.inMax - params.inMin);
      return params.outMin + t * (params.outMax - params.outMin);
    }
    case 'oscillator': {
      const phase = read('phase') * params.frequency;
      const cycle = fract(phase);
      let wave = 0;
      if (params.wave === 'sin') wave = (Math.sin(phase * Math.PI * 2) + 1) / 2;
      else if (params.wave === 'triangle') wave = 1 - Math.abs(2 * cycle - 1);
      else if (params.wave === 'saw') wave = cycle;
      else wave = cycle < (params.dutyCycle ?? 0.5) ? 1 : 0;
      return (params.offset ?? 0) + wave * (params.amplitude ?? 1);
    }
    case 'noise1d': return smoothNoise(read('value'), params.seed ?? 1);
    default: throw new TypeError('Unsupported effect operation: ' + node.op);
  }
}

export class ParticleEffectGraph {
  constructor(graph) {
    const validation = validateParticleEffectGraph(graph);
    if (!validation.valid) throw new TypeError('Invalid particle effect graph: ' + validation.errors.join('; '));
    this.graph = JSON.parse(JSON.stringify(graph));
    this.nodes = new Map(this.graph.nodes.map((node) => [node.id, node]));
    this.order = [];
    const visited = new Set();
    const visit = (node) => {
      if (visited.has(node.id)) return;
      for (const source of Object.values(node.inputs ?? {})) visit(this.nodes.get(source));
      visited.add(node.id);
      this.order.push(node);
    };
    for (const node of this.graph.nodes) visit(node);
  }

  evaluate(context = {}) {
    const values = new Map();
    for (const node of this.order) {
      const value = evaluateNode(node, values, context);
      if (!Number.isFinite(value)) throw new RangeError('Effect node ' + node.id + ' produced a non-finite value');
      values.set(node.id, value);
    }

    const result = {};
    for (const output of this.graph.outputs) {
      const value = values.get(output.node);
      const [min, max] = OUTPUT_LIMITS[output.target];
      result[output.target] = clamp(value, min, max);
    }
    return result;
  }
}

export const PARTICLE_EFFECT_OUTPUT_LIMITS = OUTPUT_LIMITS;
