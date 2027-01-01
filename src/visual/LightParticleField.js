import { ParticleSwarmController } from './ParticleSwarmController.js';
import { LightInitiationController } from './LightInitiationController.js';
import { createDefaultParticleTemplate } from './ParticleTemplateCatalog.js';

const DEFAULT_CAPACITY = 1800;
const HIDDEN_Z = -150;
const PARTICLE_LIFETIME_MS = 180000;

function fraction(value) {
  return value - Math.floor(value);
}

function hslToHex(hue, saturation = 0.88, lightness = 0.68) {
  const h = ((hue % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lightness - chroma / 2;
  let rgb;
  if (h < 60) rgb = [chroma, x, 0];
  else if (h < 120) rgb = [x, chroma, 0];
  else if (h < 180) rgb = [0, chroma, x];
  else if (h < 240) rgb = [0, x, chroma];
  else if (h < 300) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return '#' + rgb.map((channel) => Math.round((channel + m) * 255)
    .toString(16).padStart(2, '0')).join('');
}

const DIRECTION_ROLE = Object.freeze({ N: 1, S: 2, E: 3, W: 4 });
const ROLE_DIRECTION = Object.freeze([null, 'N', 'S', 'E', 'W']);
const DIRECTION_COLORS = Object.freeze({
  N: '#37e5ef',
  S: '#7d4dff',
  E: '#f04a9a',
  W: '#3979ff'
});
const COMPASS_BASIS = Object.freeze({
  N: { axis: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], phase: 0 },
  S: { axis: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], phase: Math.PI },
  E: { axis: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], phase: Math.PI / 2 },
  W: { axis: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], phase: -Math.PI / 2 }
});

function positionFor(sequence) {
  // Unshaped field particles occupy a lightly perturbed 13×13×13 spatial lattice.
  const index = Math.floor(sequence / 5) % 2197;
  const x = index % 13 - 6;
  const y = Math.floor(index / 13) % 13 - 6;
  const z = Math.floor(index / 169) - 6;
  const jitterX = (fraction(Math.sin((sequence + 1) * 12.9898) * 43758.5453) - 0.5) * 0.055;
  const jitterY = (fraction(Math.sin((sequence + 1) * 78.233) * 19341.173) - 0.5) * 0.055;
  const jitterZ = (fraction(Math.sin((sequence + 1) * 39.425) * 9182.31) - 0.5) * 0.055;
  return { x: x * 0.38 + jitterX, y: y * 0.38 + jitterY, z: z * 0.38 + jitterZ };
}

function positionForCore(sequence) {
  const local = Math.floor(sequence / 5);
  const u = fraction(Math.sin((local + 1) * 12.9898) * 43758.5453);
  const v = fraction(Math.sin((local + 1) * 78.233) * 19341.173);
  const theta = Math.PI * 2 * u;
  const vertical = 2 * v - 1;
  const ring = Math.sqrt(Math.max(0, 1 - vertical * vertical));
  const radius = 0.12 + 0.22 * v;
  return {
    x: Math.cos(theta) * ring * radius,
    y: vertical * radius,
    z: Math.sin(theta) * ring * radius
  };
}

function positionForCompass(direction, sequence, strength) {
  const basis = COMPASS_BASIS[direction];
  const index = Math.floor(sequence / 5) % 360;
  const t = index / 359;
  const angle = t * Math.PI * 4 + basis.phase;
  const width = 0.14 + 0.34 * Math.sin(Math.PI * t);
  const reach = 0.48 + 1.95 * strength * t;
  const radialU = width * Math.cos(angle);
  const radialV = width * Math.sin(angle);
  return {
    x: basis.axis[0] * reach + basis.u[0] * radialU + basis.v[0] * radialV,
    y: basis.axis[1] * reach + basis.u[1] * radialU + basis.v[1] * radialV,
    z: basis.axis[2] * reach + basis.u[2] * radialU + basis.v[2] * radialV
  };
}

function colorFor(batch, sequence) {
  if (batch.phase === 'A') return '#ffffff';
  if (batch.phase === 'B') return '#9b75ff';
  return hslToHex((sequence * 137.508 + 191) % 360);
}

/**
 * Fixed-capacity 3D particle field backed by the shared swarm controller and
 * VisualEngine renderer. Slots recycle after a bounded lifetime so phases can
 * repeat indefinitely without growing geometry or retaining dead particles.
 */
export class LightParticleField {
  constructor(visual, scheduler, {
    capacity = DEFAULT_CAPACITY,
    lifetimeMs = PARTICLE_LIFETIME_MS,
    formationId = 'light-initiation-primary',
    onReady = () => {}
  } = {}) {
    if (!visual || typeof visual.attachParticleSwarm !== 'function') {
      throw new TypeError('LightParticleField needs the existing VisualEngine');
    }
    if (!scheduler || typeof scheduler.advance !== 'function') {
      throw new TypeError('LightParticleField needs a L.I.G.H.T. scheduler');
    }
    if (scheduler.visibleCapacity !== capacity) {
      throw new RangeError('Field and scheduler capacities must match');
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 2048) {
      throw new RangeError('capacity must be between 1 and the renderer limit of 2048');
    }
    if (!Number.isFinite(lifetimeMs) || lifetimeMs <= 0) {
      throw new RangeError('lifetimeMs must be a finite positive number');
    }
    if (typeof formationId !== 'string' || formationId.trim().length === 0) {
      throw new TypeError('formationId must be a non-empty stable identifier');
    }

    this.visual = visual;
    this.formationId = formationId;
    this.scheduler = scheduler;
    this.capacity = capacity;
    this.lifetimeMs = lifetimeMs;
    this.onReady = onReady;
    this.elapsedMs = 0;
    this.birthMs = new Float64Array(capacity);
    this.birthMs.fill(-1);
    this.positions = new Float32Array(capacity * 3);
    this.activeCount = 0;
    this.nextSlot = 0;
    this.roles = new Uint8Array(capacity);
    this.sequences = new Uint32Array(capacity);
    this.colors = new Array(capacity).fill(null);
    this.scales = new Float32Array(capacity);
    this.compass = { N: false, S: false, E: false, W: false };
    this.compassStrength = { N: 0.6, S: 0.6, E: 0.6, W: 0.6 };
    this.lastTimeSeconds = 0;
    this.readyNotified = false;
    this.disposed = false;
    for (let i = 0; i < capacity; i += 1) this.positions[i * 3 + 2] = HIDDEN_Z;

    const nucleus = createDefaultParticleTemplate('nucleus', {
      id: 'light-initiation.nucleus',
      render: { mode: 'point-sprite' },
      scale: { base: 0.12, min: 0.025, max: 0.8, aspect: [1, 1, 1] }
    });
    this.swarm = new ParticleSwarmController({
      seed: 314159,
      members: [{ id: 'light-field', template: nucleus, count: capacity, sizeTier: 'S' }],
      formation: { type: 'points', points: this.positions },
      color: { mode: 'shared', speed: 0, featureSpread: 0, particleVariation: 0 },
      connection: { enabled: false, neighborRadius: 1.2, maxNeighbors: 4 },
      breathing: { amplitude: 0.025, frequency: 0.38 }
    });
    this.renderer = visual.attachParticleSwarm(this.swarm, {
      maxParticles: capacity,
      maxVertexCount: 2000000,
      colorRefreshHz: 3,
      coordinationHz: 0.5
    });
  }

  update(deltaMs, timeSeconds) {
    if (this.disposed) return false;
    if (!Number.isFinite(deltaMs) || deltaMs < 0 || !Number.isFinite(timeSeconds)) {
      throw new RangeError('Light particle update needs finite non-negative delta and time');
    }
    const shouldAdvanceLifetime = this.scheduler.state === 'emitting'
      || this.scheduler.state === 'ready';
    if (shouldAdvanceLifetime) this.elapsedMs += deltaMs;
    this.lastTimeSeconds = timeSeconds;
    let changed = false;

    // Freeze the existing field while paused or shaping; recycle only during emergence.
    if (shouldAdvanceLifetime) {
      for (let slot = 0; slot < this.capacity; slot += 1) {
        if (this.birthMs[slot] < 0 || this.elapsedMs - this.birthMs[slot] < this.lifetimeMs) continue;
        this.birthMs[slot] = -1;
        this.roles[slot] = 0;
        this.sequences[slot] = 0;
        this.colors[slot] = null;
        this.scales[slot] = 0;
        this.positions[slot * 3] = 0;
        this.positions[slot * 3 + 1] = 0;
        this.positions[slot * 3 + 2] = HIDDEN_Z;
        this.activeCount -= 1;
        changed = true;
      }
    }

    const emission = this.scheduler.advance(deltaMs, this.activeCount);
    for (const batch of emission.batches) {
      for (let i = 0; i < batch.count; i += 1) {
        const slot = this.findFreeSlot();
        if (slot < 0) break;
        const sequence = batch.firstSequence + i;
        const role = sequence % 5;
        const direction = ROLE_DIRECTION[role];
        this.roles[slot] = role;
        this.sequences[slot] = sequence;
        const position = role === 0 ? positionForCore(sequence)
          : this.compass[direction]
            ? positionForCompass(direction, sequence, this.compassStrength[direction])
            : positionFor(sequence);
        this.positions[slot * 3] = position.x;
        this.positions[slot * 3 + 1] = position.y;
        this.positions[slot * 3 + 2] = position.z;
        this.birthMs[slot] = this.elapsedMs;
        this.activeCount += 1;
        changed = true;

        const particleId = 'light-field:' + slot;
        const color = role === 0 ? '#f7ffff'
          : this.compass[direction] ? DIRECTION_COLORS[direction] : colorFor(batch, sequence);
        const scale = role === 0 ? 0.12
          : batch.size === 1.25 ? 0.085 : batch.size === 1.1 ? 0.07 : 0.06;
        this.colors[slot] = color;
        this.scales[slot] = scale;
        this.swarm.setParticlePalette(particleId, [
          { at: 0, color },
          { at: 1, color }
        ]);
        this.swarm.setParticleColorMode(particleId, 'shared');
        this.swarm.setParticleScale(particleId, scale);
      }
    }

    if (changed) {
      this.swarm.setFormationFromPoints(this.positions, { duration: 0, timeSeconds });
    }
    if (emission.becameReady && !this.readyNotified) {
      this.readyNotified = true;
      this.onReady(emission.snapshot);
    }
    return emission;
  }

  findFreeSlot() {
    for (let offset = 0; offset < this.capacity; offset += 1) {
      const slot = (this.nextSlot + offset) % this.capacity;
      if (this.birthMs[slot] < 0) {
        this.nextSlot = (slot + 1) % this.capacity;
        return slot;
      }
    }
    return -1;
  }

  applyDirection(direction, strength = 0.6) {
    if (!Object.hasOwn(DIRECTION_ROLE, direction)) {
      throw new TypeError('Direction must be N, S, E, or W');
    }
    if (!Number.isFinite(strength)) throw new RangeError('strength must be finite');
    if (this.scheduler.state !== 'shaping') this.scheduler.beginShaping();
    const boundedStrength = Math.max(0.15, Math.min(1, strength));
    this.compass[direction] = true;
    this.compassStrength[direction] = Math.max(this.compassStrength[direction], boundedStrength);

    for (let slot = 0; slot < this.capacity; slot += 1) {
      if (this.birthMs[slot] < 0) continue;
      const role = this.roles[slot];
      const particleId = 'light-field:' + slot;
      if (role === DIRECTION_ROLE[direction]) {
        const position = positionForCompass(direction, this.sequences[slot],
          this.compassStrength[direction]);
        this.positions[slot * 3] = position.x;
        this.positions[slot * 3 + 1] = position.y;
        this.positions[slot * 3 + 2] = position.z;
        const color = DIRECTION_COLORS[direction];
        this.colors[slot] = color;
        this.swarm.setParticlePalette(particleId, [
          { at: 0, color }, { at: 1, color }
        ]);
      }
    }
    this.swarm.setFormationFromPoints(this.positions, {
      duration: 0, timeSeconds: this.lastTimeSeconds
    });
    return this.getCompassProgress();
  }

  getCompassProgress() {
    const directions = Object.keys(this.compass).filter((direction) => this.compass[direction]);
    return {
      directions,
      completed: directions.length,
      total: 4,
      complete: directions.length === 4
    };
  }

  beginShaping() {
    return this.scheduler.beginShaping();
  }

  getSnapshot() {
    return {
      ...this.scheduler.getSnapshot(),
      formationId: this.formationId,
      activeParticles: this.activeCount,
      capacity: this.capacity,
      lifetimeMs: this.lifetimeMs,
      compass: { ...this.compass }
    };
  }

  toJSON() {
    return {
      version: 1,
      formationId: this.formationId,
      capacity: this.capacity,
      lifetimeMs: this.lifetimeMs,
      elapsedMs: this.elapsedMs,
      birthMs: Array.from(this.birthMs),
      positions: Array.from(this.positions),
      roles: Array.from(this.roles),
      sequences: Array.from(this.sequences),
      colors: [...this.colors],
      scales: Array.from(this.scales),
      activeCount: this.activeCount,
      nextSlot: this.nextSlot,
      compass: { ...this.compass },
      compassStrength: { ...this.compassStrength },
      readyNotified: this.readyNotified,
      scheduler: this.scheduler.toJSON()
    };
  }

  static fromJSON(visual, data, { onReady = () => {} } = {}) {
    if (!data || data.version !== 1) throw new TypeError('Unsupported L.I.G.H.T. field snapshot');
    if (!Number.isInteger(data.capacity) || data.capacity < 1 || data.capacity > 2048
      || !Number.isFinite(data.lifetimeMs) || data.lifetimeMs <= 0
      || !Number.isFinite(data.elapsedMs) || data.elapsedMs < 0
      || typeof data.formationId !== 'string' || !data.formationId.trim()) {
      throw new TypeError('Invalid saved L.I.G.H.T. field metadata');
    }
    const lengthMatches = (value, length) => Array.isArray(value) && value.length === length;
    if (!lengthMatches(data.birthMs, data.capacity)
      || !lengthMatches(data.positions, data.capacity * 3)
      || !lengthMatches(data.roles, data.capacity)
      || !lengthMatches(data.sequences, data.capacity)
      || !lengthMatches(data.colors, data.capacity)
      || !lengthMatches(data.scales, data.capacity)) {
      throw new TypeError('Saved L.I.G.H.T. field arrays do not match capacity');
    }
    if (!data.birthMs.every((value) => Number.isFinite(value) && value >= -1 && value <= data.elapsedMs)
      || !data.positions.every(Number.isFinite)
      || !data.roles.every((value) => Number.isInteger(value) && value >= 0 && value <= 4)
      || !data.sequences.every((value) => Number.isSafeInteger(value) && value >= 0)
      || !data.colors.every((value) => value === null
        || (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)))
      || !data.scales.every((value) => Number.isFinite(value) && value >= 0 && value <= 0.8)) {
      throw new TypeError('Saved L.I.G.H.T. field contains invalid particle data');
    }
    if (!data.compass || !['N', 'S', 'E', 'W'].every((key) => typeof data.compass[key] === 'boolean')
      || !data.compassStrength
      || !['N', 'S', 'E', 'W'].every((key) => Number.isFinite(data.compassStrength[key])
        && data.compassStrength[key] >= 0.15 && data.compassStrength[key] <= 1)
      || typeof data.readyNotified !== 'boolean'
      || !Number.isInteger(data.nextSlot) || data.nextSlot < 0 || data.nextSlot >= data.capacity) {
      throw new TypeError('Saved L.I.G.H.T. compass state is invalid');
    }

    const occupiedSlots = data.birthMs.filter((value) => value >= 0).length;
    if (!Number.isInteger(data.activeCount) || data.activeCount !== occupiedSlots) {
      throw new TypeError('Saved active particle count does not match occupied slots');
    }
    for (let slot = 0; slot < data.capacity; slot += 1) {
      if (data.birthMs[slot] >= 0 && (!data.colors[slot] || data.scales[slot] <= 0)) {
        throw new TypeError('Saved active particle is missing its appearance');
      }
    }
    const scheduler = LightInitiationController.fromJSON(data.scheduler);
    if (scheduler.visibleCapacity !== data.capacity) {
      throw new TypeError('Saved scheduler and particle field capacities do not match');
    }
    const field = new LightParticleField(visual, scheduler, {
      capacity: data.capacity,
      lifetimeMs: data.lifetimeMs,
      formationId: data.formationId,
      onReady
    });
    field.elapsedMs = data.elapsedMs;
    field.birthMs = Float64Array.from(data.birthMs);
    field.positions = Float32Array.from(data.positions);
    field.roles = Uint8Array.from(data.roles);
    field.sequences = Uint32Array.from(data.sequences);
    field.colors = [...data.colors];
    field.scales = Float32Array.from(data.scales);
    field.activeCount = occupiedSlots;
    field.nextSlot = data.nextSlot;
    field.compass = { ...data.compass };
    field.compassStrength = { ...data.compassStrength };
    field.readyNotified = data.readyNotified;

    for (let slot = 0; slot < field.capacity; slot += 1) {
      if (field.birthMs[slot] < 0) continue;
      const particleId = 'light-field:' + slot;
      const color = field.colors[slot];
      const scale = field.scales[slot];
      if (!color || scale <= 0) throw new TypeError('Saved active particle is missing its appearance');
      field.swarm.setParticlePalette(particleId, [
        { at: 0, color }, { at: 1, color }
      ]);
      field.swarm.setParticleColorMode(particleId, 'shared');
      field.swarm.setParticleScale(particleId, scale);
    }
    field.swarm.setFormationFromPoints(field.positions, { duration: 0, timeSeconds: 0 });
    return field;
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    if (this.visual.particleSwarmRenderer === this.renderer) {
      this.visual.detachParticleSwarm();
    }
    return true;
  }
}
