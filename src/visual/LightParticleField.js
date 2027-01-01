import { ParticleSwarmController } from './ParticleSwarmController.js';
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
    onReady = () => {}
  } = {}) {
    if (!visual || typeof visual.attachParticleSwarm !== 'function') {
      throw new TypeError('LightParticleField needs the existing VisualEngine');
    }
    if (!scheduler || typeof scheduler.advance !== 'function') {
      throw new TypeError('LightParticleField needs a L.I.G.H.T. scheduler');
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 2048) {
      throw new RangeError('capacity must be between 1 and the renderer limit of 2048');
    }
    if (!Number.isFinite(lifetimeMs) || lifetimeMs <= 0) {
      throw new RangeError('lifetimeMs must be a finite positive number');
    }

    this.visual = visual;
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
        this.swarm.setParticlePalette(particleId, [
          { at: 0, color },
          { at: 1, color }
        ]);
        this.swarm.setParticleColorMode(particleId, 'shared');
        this.swarm.setParticleScale(particleId, role === 0 ? 0.12
          : batch.size === 1.25 ? 0.085 : batch.size === 1.1 ? 0.07 : 0.06);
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
      if (role === 0) {
        const core = positionForCore(this.sequences[slot]);
        this.positions[slot * 3] = core.x;
        this.positions[slot * 3 + 1] = core.y;
        this.positions[slot * 3 + 2] = core.z;
        this.swarm.setParticlePalette(particleId, [
          { at: 0, color: '#f7ffff' }, { at: 1, color: '#f7ffff' }
        ]);
        this.swarm.setParticleScale(particleId, 0.12);
      } else if (role === DIRECTION_ROLE[direction]) {
        const position = positionForCompass(direction, this.sequences[slot],
          this.compassStrength[direction]);
        this.positions[slot * 3] = position.x;
        this.positions[slot * 3 + 1] = position.y;
        this.positions[slot * 3 + 2] = position.z;
        const color = DIRECTION_COLORS[direction];
        this.swarm.setParticlePalette(particleId, [
          { at: 0, color }, { at: 1, color }
        ]);
        this.swarm.setParticleScale(particleId, 0.09);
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
      activeParticles: this.activeCount,
      capacity: this.capacity,
      lifetimeMs: this.lifetimeMs
    };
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
