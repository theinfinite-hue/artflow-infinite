/**
 * Swarm-level orchestration for heterogeneous ArtFlow particle templates.
 *
 * The controller owns group layout targets, typed high-frequency buffers,
 * stable per-particle palette offsets, and bounded signal routing. It does
 * not own LivingForm identity, persistence, rendering resources, or parenting.
 */
import {
  validateParticleTemplate,
  getParticleFeatureAddresses,
  resolveParticleSize
} from './ParticleSystemSpec.js';
import { ParticleSwarmCoordinator } from './ParticleSwarm.js';
import { sampleCyclicPalette } from './ParticleColor.js';
import { ParticleEffectGraph } from './ParticleEffectGraph.js';

const MAX_SWARM_PARTICLES = 100000;
const MAX_FEATURES_PER_PARTICLE = 4096;
const DEFAULT_PALETTE = [
  { at: 0, color: '#37e5ef' },
  { at: 0.25, color: '#7d4dff' },
  { at: 0.5, color: '#ef3c91' },
  { at: 0.75, color: '#ffc857' },
  { at: 1, color: '#37e5ef' }
];

function hashUnit(value, seed) {
  let hash = (2166136261 ^ (seed >>> 0)) >>> 0;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash / 4294967296;
}

function validatePaletteStops(stops) {
  if (!Array.isArray(stops) || stops.length < 2) {
    throw new TypeError('Swarm palette needs at least two ordered color stops');
  }
  let previous = -Infinity;
  for (const stop of stops) {
    if (!stop || !Number.isFinite(stop.at) || stop.at < 0 || stop.at > 1
      || stop.at <= previous || typeof stop.color !== 'string') {
      throw new TypeError('Swarm palette stops must be unique, ascending, and normalized');
    }
    previous = stop.at;
  }
}

function validatePalette(config) {
  const stops = Array.isArray(config) ? config : config?.stops;
  validatePaletteStops(stops);
  if (!Array.isArray(config) && config.features !== undefined) {
    if (!config.features || typeof config.features !== 'object' || Array.isArray(config.features)) {
      throw new TypeError('Palette features must be a feature-id to color-stop map');
    }
    for (const [featureId, featureStops] of Object.entries(config.features)) {
      if (!/^[a-z0-9][a-z0-9:._-]{0,63}$/i.test(featureId)) {
        throw new TypeError('Palette feature keys must be safe feature identifiers');
      }
      validatePaletteStops(featureStops);
    }
  }
}

function validateFormation(formation, expectedCount = null) {
  const allowed = new Set(['line', 'ring', 'sphere', 'helix', 'triangle', 'grid', 'points']);
  if (!formation || !allowed.has(formation.type)) {
    throw new TypeError('Formation must be line, ring, sphere, helix, triangle, grid, or points');
  }
  for (const key of ['spacing', 'radius', 'height', 'turns', 'rotation']) {
    if (formation[key] !== undefined && !Number.isFinite(formation[key])) {
      throw new TypeError('Formation ' + key + ' must be finite');
    }
  }
  if (formation.spacing !== undefined && formation.spacing < 0) {
    throw new RangeError('Formation spacing must be non-negative');
  }
  if (formation.radius !== undefined && formation.radius < 0) {
    throw new RangeError('Formation radius must be non-negative');
  }
  if (formation.type === 'points') {
    const points = formation.points;
    const pointCount = points instanceof Float32Array ? points.length / 3
      : Array.isArray(points) ? points.length : 0;
    if (!Number.isInteger(pointCount) || pointCount < 1 || pointCount > MAX_SWARM_PARTICLES
      || (points instanceof Float32Array && points.length % 3 !== 0)) {
      throw new RangeError('Point formation must contain 1-100000 target positions');
    }
    if (expectedCount !== null && pointCount !== expectedCount) {
      throw new RangeError('Point formation must contain exactly ' + expectedCount + ' positions');
    }
    if (points instanceof Float32Array) {
      for (const value of points) if (!Number.isFinite(value)) {
        throw new TypeError('Every point formation coordinate must be finite');
      }
    } else {
      for (const point of points) {
        if (!point || ['x', 'y', 'z'].some((key) => !Number.isFinite(point[key]))) {
          throw new TypeError('Every point formation target needs finite x, y, and z coordinates');
        }
      }
    }
  }
  const center = formation.center ?? { x: 0, y: 0, z: 0 };
  if (['x', 'y', 'z'].some((key) => !Number.isFinite(center[key] ?? 0))) {
    throw new TypeError('Formation center must have finite coordinates');
  }
}

function formationPosition(type, index, count, options) {
  if (type === 'points') {
    const points = options.points;
    if (points instanceof Float32Array) {
      const offset = index * 3;
      if (offset + 2 >= points.length) throw new RangeError('Point formation is missing target index ' + index);
      return { x: points[offset], y: points[offset + 1], z: points[offset + 2] };
    }
    const point = points[index];
    if (!point) throw new RangeError('Point formation is missing target index ' + index);
    return { x: point.x, y: point.y, z: point.z };
  }
  const spacing = options.spacing ?? 0.5;
  const radius = options.radius ?? Math.max(1, count * spacing / (2 * Math.PI));
  const center = options.center ?? { x: 0, y: 0, z: 0 };
  let x = 0;
  let y = 0;
  let z = 0;

  if (type === 'line') {
    x = (index - (count - 1) / 2) * spacing;
  } else if (type === 'ring') {
    const angle = (Math.PI * 2 * index) / Math.max(1, count);
    x = Math.cos(angle) * radius;
    y = Math.sin(angle) * radius;
  } else if (type === 'sphere') {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const vertical = 1 - (2 * (index + 0.5)) / Math.max(1, count);
    const ringRadius = Math.sqrt(Math.max(0, 1 - vertical * vertical));
    const angle = index * goldenAngle;
    x = Math.cos(angle) * ringRadius * radius;
    y = vertical * radius;
    z = Math.sin(angle) * ringRadius * radius;
  } else if (type === 'helix') {
    const turns = options.turns ?? 2;
    const angle = (Math.PI * 2 * turns * index) / Math.max(1, count);
    x = Math.cos(angle) * radius;
    y = (index / Math.max(1, count - 1) - 0.5) * (options.height ?? radius * 2);
    z = Math.sin(angle) * radius;
  } else if (type === 'triangle') {
    const row = Math.floor((Math.sqrt(8 * index + 1) - 1) / 2);
    const remaining = index - (row * (row + 1)) / 2;
    const side = Math.max(1, Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2));
    x = (remaining - row / 2) * spacing;
    y = (row - (side - 1) / 2) * spacing;
  } else if (type === 'grid') {
    const columns = Math.max(1, Math.ceil(Math.sqrt(count)));
    const rows = Math.ceil(count / columns);
    x = (index % columns - (columns - 1) / 2) * spacing;
    y = (Math.floor(index / columns) - (rows - 1) / 2) * spacing;
  }

  const rotation = options.rotation ?? 0;
  return {
    x: x * Math.cos(rotation) - y * Math.sin(rotation) + (center.x ?? 0),
    y: x * Math.sin(rotation) + y * Math.cos(rotation) + (center.y ?? 0),
    z: z + (center.z ?? 0)
  };
}

function cloneFormation(formation) {
  return formation ? {
    ...formation,
    ...(formation.points instanceof Float32Array ? {
      points: new Float32Array(formation.points)
    } : Array.isArray(formation.points) ? {
      points: formation.points.map((point) => ({ x: point.x, y: point.y, z: point.z }))
    } : {}),
    ...(formation.center ? { center: { x: formation.center.x, y: formation.center.y, z: formation.center.z } } : {})
  } : null;
}

function normalizeMember(member, index) {
  if (!member || !member.template) throw new TypeError('Each swarm group needs a particle template');
  const result = validateParticleTemplate(member.template);
  if (!result.valid) throw new TypeError('Invalid particle template: ' + result.errors.join('; '));
  const count = member.count ?? 1;
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Group count must be a positive integer');
  const groupId = member.id ?? ('group-' + index);
  if (typeof groupId !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(groupId)) {
    throw new TypeError('Group id must be a safe identifier');
  }
  const connectionDomain = member.connectionDomain ?? 'world';
  if (typeof connectionDomain !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(connectionDomain)) {
    throw new TypeError('Connection domain must be a safe identifier');
  }
  const sizeTier = member.sizeTier ?? 'M';
  const size = resolveParticleSize(member.template, sizeTier);
  const formation = cloneFormation(member.formation ?? null);
  if (formation) validateFormation(formation, count);
  const palette = member.palette ?? null;
  if (palette) validatePalette(palette);
  return { ...member, id: groupId, count, sizeTier, size, formation, palette, connectionDomain, template: member.template };
}

export class ParticleSwarmController {
  constructor({
    members,
    seed = 1,
    formation = { type: 'ring', radius: 2, spacing: 0.5 },
    palette = DEFAULT_PALETTE,
    color = { mode: 'feature-cycle', speed: 0.08, featureSpread: 1, particleVariation: 0.04 },
    connection = { enabled: true, neighborRadius: 1.25, maxNeighbors: 12 },
    breathing = { amplitude: 0, frequency: 0.5 },
    touchStiffness = 46,
    touchDamping = 12,
    maxSignalQueue = 4096,
    effectGraph = null
  } = {}) {
    if (!Array.isArray(members) || members.length === 0) {
      throw new TypeError('Swarm members must be a non-empty array of template/count entries');
    }
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new RangeError('seed must be an unsigned 32-bit integer');
    }
    validateFormation(formation);
    validatePalette(palette);
    if (!color || !['shared', 'individual', 'feature-cycle', 'spatial-wave'].includes(color.mode)) {
      throw new TypeError('Unsupported swarm color mode');
    }
    for (const [key, value] of Object.entries({
      speed: color.speed ?? 0.08,
      featureSpread: color.featureSpread ?? 1,
      particleVariation: color.particleVariation ?? 0.04,
      breathingAmplitude: breathing.amplitude ?? 0,
      breathingFrequency: breathing.frequency ?? 0.5
    })) {
      if (!Number.isFinite(value) || value < 0) throw new RangeError(key + ' must be finite and non-negative');
    }
    if ((color.featureSpread ?? 1) > 1 || (color.particleVariation ?? 0.04) > 1) {
      throw new RangeError('Color spread and particle variation must be between zero and one');
    }
    if (!Number.isInteger(maxSignalQueue) || maxSignalQueue < 1 || maxSignalQueue > 65536) {
      throw new RangeError('maxSignalQueue must be from 1 to 65536');
    }
    if (!Number.isFinite(touchStiffness) || touchStiffness < 0 || touchStiffness > 1000
      || !Number.isFinite(touchDamping) || touchDamping < 0 || touchDamping > 1000) {
      throw new RangeError('Touch stiffness and damping must be finite values from 0 to 1000');
    }

    this.seed = seed >>> 0;
    this.touchStiffness = touchStiffness;
    this.touchDamping = touchDamping;
    this.lastTouchTimeSeconds = 0;
    this.formation = cloneFormation(formation);
    this.palette = palette;
    this.color = { mode: 'feature-cycle', speed: 0.08, featureSpread: 1, particleVariation: 0.04, ...color };
    this.breathing = { amplitude: 0, frequency: 0.5, ...breathing };
    this.effectGraph = effectGraph ? new ParticleEffectGraph(effectGraph) : null;
    this.groupEffectGraphs = new Map();
    this.particleEffectGraphs = new Map();
    this.maxSignalQueue = maxSignalQueue;
    this.groups = members.map(normalizeMember);
    const total = this.groups.reduce((sum, group) => sum + group.count, 0);
    if (total > MAX_SWARM_PARTICLES) throw new RangeError('Swarm exceeds the 100000-particle reference budget');

    this.count = total;
    this.activeCount = total;
    validateFormation(formation, total);
    this.instances = [];
    this.indexById = new Map();
    this.groupIndexById = new Map();
    this.targetPositions = new Float32Array(total * 3);
    this.positions = new Float32Array(total * 3);
    // Transient touch offsets are separate from canonical positions/targets.
    this.touchOffsets = new Float32Array(total * 3);
    this.touchVelocities = new Float32Array(total * 3);
    this.renderPositions = new Float32Array(total * 3);
    this.scales = new Float32Array(total * 3);
    this.baseScales = new Float32Array(total * 3);
    this.palettePhaseOffsets = new Float32Array(total);
    this.breathPhaseOffsets = new Float32Array(total);
    this.effectScaleMultiplier = new Float32Array(total);
    this.effectScaleMultiplier.fill(1);
    this.effectAlpha = new Float32Array(total);
    this.effectAlpha.fill(1);
    this.effectEmission = new Float32Array(total);
    this.effectPalettePhase = new Float32Array(total);
    this.effectRotationX = new Float32Array(total);
    this.effectRotationY = new Float32Array(total);
    this.effectRotationZ = new Float32Array(total);
    this.effectMorphAmount = new Float32Array(total);
    this.effectTrailAmount = new Float32Array(total);
    this.featureCache = new Map();
    this.particlePalettes = new Map();
    this.particleFeaturePalettes = new Map();
    this.particleColorModes = new Map();
    this.groupColorModes = new Map();
    this.particleSizeOverrides = new Map();
    this.particlePositionOverrides = new Map();
    this.transition = null;
    this.signals = [];
    this.signalSequence = 0;
    this.droppedSignals = 0;

    let cursor = 0;
    for (let groupIndex = 0; groupIndex < this.groups.length; groupIndex += 1) {
      const group = this.groups[groupIndex];
      group.startIndex = cursor;
      group.retired = false;
      const layout = group.formation ?? this.formation;
      validateFormation(layout, group.formation ? group.count : (formation.type === 'points' ? total : null));
      for (let localIndex = 0; localIndex < group.count; localIndex += 1) {
        const id = group.id + ':' + localIndex;
        if (this.indexById.has(id)) throw new TypeError('Duplicate swarm particle id: ' + id);
        const position = group.formation
          ? formationPosition(layout.type, localIndex, group.count, layout)
          : formationPosition(this.formation.type, cursor, total, this.formation);
        const offset = cursor * 3;
        this.targetPositions.set([position.x, position.y, position.z], offset);
        this.positions.set([position.x, position.y, position.z], offset);
        this.scales.set(group.size.xyz, offset);
        this.baseScales.set(group.size.xyz, offset);
        this.palettePhaseOffsets[cursor] = hashUnit(id, this.seed) * this.color.particleVariation;
        this.breathPhaseOffsets[cursor] = hashUnit(id + ':breath', this.seed) * Math.PI * 2;
        const instance = {
          id,
          retired: false,
          groupId: group.id,
          groupIndex,
          connectionDomain: group.connectionDomain,
          localIndex,
          family: group.template.family,
          template: group.template,
          ports: group.template.ports,
          roles: group.template.roles,
          sizeTier: group.sizeTier,
          index: cursor
        };
        this.instances.push(instance);
        this.indexById.set(id, cursor);
        this.groupIndexById.set(id, groupIndex);
        cursor += 1;
      }
      group.endIndex = cursor;
    }

    this.coordinator = connection.enabled
      ? new ParticleSwarmCoordinator({
        neighborRadius: connection.neighborRadius ?? 1.25,
        maxNeighbors: connection.maxNeighbors ?? 12
      })
      : null;
    this.connection = { ...connection };
    this.graph = null;
    this.update(0);
  }


  /**
   * Append a semantic particle group without changing existing particle indices.
   * Buffers grow together; existing controller state and stable IDs are retained.
   * Renderer projections must rebind their typed-array views after this operation.
   */

  setConnection(connection = {}) {
    if (!connection || typeof connection !== 'object' || Array.isArray(connection)) {
      throw new TypeError('Connection settings must be an object');
    }
    const next = { ...this.connection, ...connection };
    if (typeof next.enabled !== 'boolean') {
      throw new TypeError('Connection enabled must be a boolean');
    }
    const coordinator = next.enabled ? new ParticleSwarmCoordinator({
      neighborRadius: next.neighborRadius ?? 1.25,
      maxNeighbors: next.maxNeighbors ?? 12,
      separationWeight: next.separationWeight ?? 1,
      alignmentWeight: next.alignmentWeight ?? 0.8,
      cohesionWeight: next.cohesionWeight ?? 0.35
    }) : null;
    this.connection = next;
    this.coordinator = coordinator;
    this.graph = null;
    return this;
  }

  addGroup(member) {
    const group = normalizeMember(member, this.groups.length);
    if (this.groups.some((item) => item.id === group.id)) {
      throw new TypeError('Duplicate swarm group id: ' + group.id);
    }
    const nextCount = this.count + group.count;
    if (nextCount > MAX_SWARM_PARTICLES) {
      throw new RangeError('Swarm exceeds the 100000-particle reference budget');
    }
    if (!group.formation && this.formation.type === 'points') {
      throw new TypeError('A group appended to a point formation must provide its own formation');
    }
    const layout = group.formation ?? this.formation;
    validateFormation(layout, group.formation ? group.count : null);

    // Finish the current frame before reallocating so every old channel is
    // internally consistent and an in-flight transition can be extended.
    this.update(this.lastTimeSeconds ?? 0);
    const previousCount = this.count;
    const previousTransition = this.transition;
    const vectorChannels = [
      'targetPositions', 'positions', 'touchOffsets', 'touchVelocities',
      'renderPositions', 'scales', 'baseScales'
    ];
    const scalarChannels = [
      'palettePhaseOffsets', 'breathPhaseOffsets', 'effectScaleMultiplier',
      'effectAlpha', 'effectEmission', 'effectPalettePhase',
      'effectRotationX', 'effectRotationY', 'effectRotationZ',
      'effectMorphAmount', 'effectTrailAmount'
    ];
    for (const name of vectorChannels) {
      const previous = this[name];
      const next = new Float32Array(nextCount * 3);
      next.set(previous);
      this[name] = next;
    }
    for (const name of scalarChannels) {
      const previous = this[name];
      const next = new Float32Array(nextCount);
      next.set(previous);
      this[name] = next;
    }
    if (previousTransition) {
      const from = new Float32Array(nextCount * 3);
      from.set(previousTransition.from);
      this.transition = { ...previousTransition, from };
    }

    const groupIndex = this.groups.length;
    const startIndex = previousCount;
    group.startIndex = startIndex;
    group.endIndex = nextCount;
    group.retired = false;
    this.groups.push(group);
    for (let localIndex = 0; localIndex < group.count; localIndex += 1) {
      const index = startIndex + localIndex;
      const id = group.id + ':' + localIndex;
      if (this.indexById.has(id)) throw new TypeError('Duplicate swarm particle id: ' + id);
      const position = formationPosition(layout.type, localIndex, group.count, layout);
      const offset = index * 3;
      this.targetPositions.set([position.x, position.y, position.z], offset);
      this.positions.set([position.x, position.y, position.z], offset);
      this.renderPositions.set([position.x, position.y, position.z], offset);
      this.scales.set(group.size.xyz, offset);
      this.baseScales.set(group.size.xyz, offset);
      this.effectScaleMultiplier[index] = 1;
      this.effectAlpha[index] = 1;
      this.palettePhaseOffsets[index] = hashUnit(id, this.seed) * this.color.particleVariation;
      this.breathPhaseOffsets[index] = hashUnit(id + ':breath', this.seed) * Math.PI * 2;
      const instance = {
        id,
        retired: false,
        groupId: group.id,
        groupIndex,
        connectionDomain: group.connectionDomain,
        localIndex,
        family: group.template.family,
        template: group.template,
        ports: group.template.ports,
        roles: group.template.roles,
        sizeTier: group.sizeTier,
        index
      };
      this.instances.push(instance);
      this.indexById.set(id, index);
      this.groupIndexById.set(id, groupIndex);
    }
    this.count = nextCount;
    this.activeCount += group.count;
    // New particles begin at their own target while existing particles retain
    // their in-flight transition origin.
    if (this.transition) {
      for (let i = previousCount * 3; i < nextCount * 3; i += 1) {
        this.transition.from[i] = this.positions[i];
      }
    }
    this.update(this.lastTimeSeconds ?? 0);
    return {
      id: group.id,
      startIndex,
      endIndex: nextCount,
      count: group.count,
      particleIds: this.instances.slice(startIndex).map((instance) => instance.id)
    };
  }

  /**
   * Retire a group without compacting the population or reusing its identity.
   * Indices remain permanent tombstones; active renderers release their GPU handles.
   */
  retireGroup(groupId) {
    const group = this.groups.find((item) => item.id === groupId);
    if (!group) throw new TypeError('Unknown swarm group: ' + groupId);
    if (group.retired) return false;
    group.retired = true;
    this.activeCount -= group.count;
    for (const instance of this.instances) {
      if (instance.groupId !== groupId) continue;
      instance.retired = true;
      const index = instance.index;
      const offset = index * 3;
      this.targetPositions.set(this.positions.subarray(offset, offset + 3), offset);
      this.touchOffsets.fill(0, offset, offset + 3);
      this.touchVelocities.fill(0, offset, offset + 3);
      this.renderPositions.set(this.positions.subarray(offset, offset + 3), offset);
      this.scales.fill(0, offset, offset + 3);
      this.effectScaleMultiplier[index] = 0;
      this.effectAlpha[index] = 0;
      this.effectEmission[index] = 0;
      this.effectPalettePhase[index] = 0;
      this.effectRotationX[index] = 0;
      this.effectRotationY[index] = 0;
      this.effectRotationZ[index] = 0;
      this.effectMorphAmount[index] = 0;
      this.effectTrailAmount[index] = 0;
      this.particlePalettes.delete(instance.id);
      this.particleFeaturePalettes.delete(instance.id);
      this.particleColorModes.delete(instance.id);
      this.particleEffectGraphs.delete(instance.id);
      this.particleSizeOverrides.delete(instance.id);
      this.particlePositionOverrides.delete(instance.id);
    }
    this.groupEffectGraphs.delete(groupId);
    this.groupColorModes.delete(groupId);
    this.signals = this.signals.filter((signal) => {
      const senderIndex = this.indexById.get(signal.from);
      const recipientIndex = signal.to === null ? null : this.indexById.get(signal.to);
      return senderIndex !== undefined && !this.instances[senderIndex].retired
        && (signal.to === null || (recipientIndex !== undefined
          && !this.instances[recipientIndex].retired));
    });
    if (this.transition) {
      for (const instance of this.instances) {
        if (!instance.retired) continue;
        const offset = instance.index * 3;
        this.transition.from.set(this.positions.subarray(offset, offset + 3), offset);
      }
    }
    this.graph = null;
    return true;
  }

  setFormation(formation, { duration = 0, timeSeconds = 0 } = {}) {
    validateFormation(formation, this.count);
    this._validateTransition(duration, timeSeconds);
    this.formation = cloneFormation(formation);
    let cursor = 0;
    for (const group of this.groups) {
      if (group.retired) {
        cursor += group.count;
        continue;
      }
      const layout = group.formation ?? this.formation;
      for (let localIndex = 0; localIndex < group.count; localIndex += 1) {
        const p = group.formation
          ? formationPosition(layout.type, localIndex, group.count, layout)
          : formationPosition(this.formation.type, cursor, this.count, this.formation);
        const offset = cursor * 3;
        this.targetPositions[offset] = p.x;
        this.targetPositions[offset + 1] = p.y;
        this.targetPositions[offset + 2] = p.z;
        cursor += 1;
      }
    }
    this._applyParticlePositionOverrides();
    this._beginTransition(duration, timeSeconds);
    return this.update(timeSeconds);
  }

  _validateTransition(duration, timeSeconds) {
    if (!Number.isFinite(duration) || duration < 0 || !Number.isFinite(timeSeconds)) {
      throw new RangeError('Transition duration and time must be finite; duration cannot be negative');
    }
  }

  _beginTransition(duration, timeSeconds) {
    this.graph = null;
    if (duration === 0) {
      this.transition = null;
      this.positions.set(this.targetPositions);
      return;
    }
    this.transition = {
      from: this.positions.slice(),
      start: timeSeconds,
      duration
    };
  }

  setFormationFromPoints(points, options = {}) {
    return this.setFormation({ type: 'points', points }, options);
  }

  setGroupFormationFromPoints(groupId, points, options = {}) {
    return this.setGroupFormation(groupId, { type: 'points', points }, options);
  }

  setGroupFormation(groupId, formation, { duration = 0, timeSeconds = 0 } = {}) {
    this._validateTransition(duration, timeSeconds);
    const groupIndex = this.groups.findIndex((item) => item.id === groupId);
    if (groupIndex < 0) throw new TypeError('Unknown swarm group: ' + groupId);
    const group = this.groups[groupIndex];
    if (group.retired) throw new TypeError('Cannot change the formation of a retired swarm group');
    validateFormation(formation, group.count);
    group.formation = cloneFormation(formation);
    let cursor = this.groups.slice(0, groupIndex).reduce((sum, item) => sum + item.count, 0);
    for (let localIndex = 0; localIndex < group.count; localIndex += 1) {
      const p = formationPosition(formation.type, localIndex, group.count, formation);
      const offset = cursor * 3;
      this.targetPositions[offset] = p.x;
      this.targetPositions[offset + 1] = p.y;
      this.targetPositions[offset + 2] = p.z;
      cursor += 1;
    }
    this._applyParticlePositionOverrides();
    this._beginTransition(duration, timeSeconds);
    return this.update(timeSeconds);
  }

  _applyParticlePositionOverrides() {
    for (const [particleId, position] of this.particlePositionOverrides) {
      const index = this.indexById.get(particleId);
      if (index === undefined) continue;
      this.targetPositions.set([position.x, position.y, position.z], index * 3);
    }
  }

  setParticlePosition(particleId, position, { duration = 0, timeSeconds = 0 } = {}) {
    this._validateTransition(duration, timeSeconds);
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    if (this.instances[index].retired) throw new TypeError('Cannot move a retired particle');
    if (!position || ['x', 'y', 'z'].some((key) => !Number.isFinite(position[key]))) {
      throw new TypeError('Particle position requires finite x, y, and z');
    }
    const offset = index * 3;
    this.particlePositionOverrides.set(particleId, { x: position.x, y: position.y, z: position.z });
    this.targetPositions.set([position.x, position.y, position.z], offset);
    this._beginTransition(duration, timeSeconds);
    return this.update(timeSeconds);
  }

  clearParticlePosition(particleId, { duration = 0, timeSeconds = 0 } = {}) {
    this._validateTransition(duration, timeSeconds);
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    const changed = this.particlePositionOverrides.delete(particleId);
    if (!changed) return false;
    const instance = this.instances[index];
    const group = this.groups[instance.groupIndex];
    const position = group.formation
      ? formationPosition(group.formation.type, instance.localIndex, group.count, group.formation)
      : formationPosition(this.formation.type, index, this.count, this.formation);
    this.targetPositions.set([position.x, position.y, position.z], index * 3);
    this._beginTransition(duration, timeSeconds);
    this.update(timeSeconds);
    return true;
  }

  setParticleSizeTier(particleId, tier) {
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    const instance = this.instances[index];
    if (instance.retired) throw new TypeError('Cannot resize a retired particle');
    const size = resolveParticleSize(instance.template, tier);
    instance.sizeTier = tier;
    this.particleSizeOverrides.set(particleId, { tier, size });
    this.baseScales.set(size.xyz, index * 3);
    this.update(this.lastTimeSeconds ?? 0);
    return size;
  }

  setParticleScale(particleId, uniform) {
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    const instance = this.instances[index];
    const limits = instance.template.scale;
    if (!Number.isFinite(uniform) || uniform < limits.min || uniform > limits.max) {
      throw new RangeError('Particle scale must be within its template min/max range');
    }
    const size = {
      tier: 'custom', multiplier: uniform / limits.base, uniform,
      xyz: limits.aspect.map((axis) => uniform * axis)
    };
    instance.sizeTier = 'custom';
    this.particleSizeOverrides.set(particleId, { tier: 'custom', size });
    this.baseScales.set(size.xyz, index * 3);
    this.update(this.lastTimeSeconds ?? 0);
    return size;
  }

  clearParticleSizeOverride(particleId) {
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    const changed = this.particleSizeOverrides.delete(particleId);
    if (changed) {
      const instance = this.instances[index];
      const group = this.groups[instance.groupIndex];
      instance.sizeTier = group.sizeTier;
      this.baseScales.set(group.size.xyz, index * 3);
      this.update(this.lastTimeSeconds ?? 0);
    }
    return changed;
  }

  setGroupSizeTier(groupId, tier) {
    const groupIndex = this.groups.findIndex((item) => item.id === groupId);
    if (groupIndex < 0) throw new TypeError('Unknown swarm group: ' + groupId);
    const group = this.groups[groupIndex];
    group.size = resolveParticleSize(group.template, tier);
    group.sizeTier = tier;
    for (const instance of this.instances) {
      if (instance.groupIndex !== groupIndex) continue;
      if (this.particleSizeOverrides.has(instance.id)) continue;
      instance.sizeTier = tier;
      this.baseScales.set(group.size.xyz, instance.index * 3);
    }
    this.update(this.lastTimeSeconds ?? 0);
  }

  setGroupScale(groupId, uniform) {
    const groupIndex = this.groups.findIndex((item) => item.id === groupId);
    if (groupIndex < 0) throw new TypeError('Unknown swarm group: ' + groupId);
    const group = this.groups[groupIndex];
    const limits = group.template.scale;
    if (!Number.isFinite(uniform) || uniform < limits.min || uniform > limits.max) {
      throw new RangeError('Group scale must be within its template min/max range');
    }
    group.sizeTier = 'custom';
    group.size = {
      tier: 'custom', multiplier: uniform / limits.base, uniform,
      xyz: limits.aspect.map((axis) => uniform * axis)
    };
    for (const instance of this.instances) {
      if (instance.groupIndex !== groupIndex || this.particleSizeOverrides.has(instance.id)) continue;
      instance.sizeTier = 'custom';
      this.baseScales.set(group.size.xyz, instance.index * 3);
    }
    this.update(this.lastTimeSeconds ?? 0);
  }

  setEffectGraph(graph) {
    this.effectGraph = graph ? new ParticleEffectGraph(graph) : null;
    return this.update(this.lastTimeSeconds ?? 0);
  }

  setGroupEffectGraph(groupId, graph) {
    if (!this.groups.some((item) => item.id === groupId)) throw new TypeError('Unknown swarm group: ' + groupId);
    if (graph) this.groupEffectGraphs.set(groupId, new ParticleEffectGraph(graph));
    else this.groupEffectGraphs.delete(groupId);
    return this.update(this.lastTimeSeconds ?? 0);
  }

  setParticleEffectGraph(particleId, graph) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    if (graph) this.particleEffectGraphs.set(particleId, new ParticleEffectGraph(graph));
    else this.particleEffectGraphs.delete(particleId);
    return this.update(this.lastTimeSeconds ?? 0);
  }

  clearParticleEffectGraph(particleId) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    const changed = this.particleEffectGraphs.delete(particleId);
    if (changed) this.update(this.lastTimeSeconds ?? 0);
    return changed;
  }

  setPalette(palette) {
    validatePalette(palette);
    this.palette = palette;
    this.featureCache.clear();
  }

  setParticlePalette(particleId, palette) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    validatePalette(palette);
    this.particlePalettes.set(particleId, palette);
  }

  clearParticlePalette(particleId) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    return this.particlePalettes.delete(particleId);
  }

  /**
   * Override one concrete body feature without replacing the particle's
   * inherited group/swarm palette. Stops animate with the active color phase.
   */
  setParticleFeaturePalette(particleId, featureId, stops) {
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    if (typeof featureId !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,63}$/i.test(featureId)) {
      throw new TypeError('Feature id must be a safe feature identifier');
    }
    validatePaletteStops(stops);
    const instance = this.instances[index];
    const geometry = instance.template.geometry ?? {};
    const addresses = getParticleFeatureAddresses(instance.family, {
      bundleCount: geometry.bundleCount ?? 1,
      segmentCount: geometry.segmentCount ?? 1,
      latitudeSegments: geometry.latitudeSegments ?? 6,
      longitudeSegments: geometry.longitudeSegments ?? 12,
      radialSegments: geometry.radialSegments ?? 4,
      facetDetail: geometry.detail ?? 1,
      customFeatureAddresses: geometry.featureAddresses ?? null
    });
    if (!addresses.includes(featureId)) {
      throw new TypeError('Unknown feature address for ' + instance.family + ': ' + featureId);
    }
    let overrides = this.particleFeaturePalettes.get(particleId);
    if (!overrides) {
      overrides = new Map();
      this.particleFeaturePalettes.set(particleId, overrides);
    }
    overrides.set(featureId, stops.map((stop) => ({ at: stop.at, color: stop.color })));
    this.featureCache.clear();
    return this;
  }

  clearParticleFeaturePalette(particleId, featureId) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    const overrides = this.particleFeaturePalettes.get(particleId);
    if (!overrides) return false;
    const changed = overrides.delete(featureId);
    if (overrides.size === 0) this.particleFeaturePalettes.delete(particleId);
    if (changed) this.featureCache.clear();
    return changed;
  }

  clearParticleFeaturePalettes(particleId) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    const changed = this.particleFeaturePalettes.delete(particleId);
    if (changed) this.featureCache.clear();
    return changed;
  }

  setParticleColorMode(particleId, mode) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    if (!['shared', 'individual', 'feature-cycle', 'spatial-wave'].includes(mode)) {
      throw new TypeError('Unsupported particle color mode');
    }
    this.particleColorModes.set(particleId, mode);
  }

  clearParticleColorMode(particleId) {
    if (!this.indexById.has(particleId)) throw new TypeError('Unknown particle id: ' + particleId);
    return this.particleColorModes.delete(particleId);
  }

  setGroupPalette(groupId, palette) {
    const group = this.groups.find((item) => item.id === groupId);
    if (!group) throw new TypeError('Unknown swarm group: ' + groupId);
    validatePalette(palette);
    group.palette = palette;
    this.featureCache.clear();
  }

  setColorMode(color) {
    const next = { ...this.color, ...color };
    if (!['shared', 'individual', 'feature-cycle', 'spatial-wave'].includes(next.mode)) {
      throw new TypeError('Unsupported swarm color mode');
    }
    for (const key of ['speed', 'featureSpread', 'particleVariation']) {
      if (!Number.isFinite(next[key]) || next[key] < 0 || next[key] > 1 && key !== 'speed') {
        throw new RangeError('Invalid color setting: ' + key);
      }
    }
    this.color = next;
    for (const instance of this.instances) {
      this.palettePhaseOffsets[instance.index] = hashUnit(instance.id, this.seed) * next.particleVariation;
    }
    this.featureCache.clear();
  }

  applyTouchImpulseAt(position, radius = 1, strength = 1, options = {}) {
    const groupId = options?.groupId ?? null;
    const excludeGroupIds = options?.excludeGroupIds ?? [];
    if (!Array.isArray(excludeGroupIds)
      || excludeGroupIds.some((id) => typeof id !== 'string' || !id)) return 0;
    const excludedGroups = new Set(excludeGroupIds);
    if (!position || ![position.x, position.y, position.z ?? 0, radius, strength].every(Number.isFinite)
      || radius <= 0 || strength < 0) return 0;
    const radiusSq = radius * radius;
    let affected = 0;
    for (const instance of this.instances) {
      if (instance.retired || (groupId && instance.groupId !== groupId)
        || excludedGroups.has(instance.groupId)) continue;
      const i = instance.index;
      const offset = i * 3;
      const dx = this.renderPositions[offset] - position.x;
      const dy = this.renderPositions[offset + 1] - position.y;
      const dz = this.renderPositions[offset + 2] - (position.z ?? 0);
      const distanceSq = dx * dx + dy * dy + dz * dz;
      if (distanceSq > radiusSq) continue;
      const distance = Math.sqrt(distanceSq);
      const inverse = distance > 1e-6 ? 1 / distance : 0;
      const phase = this.breathPhaseOffsets[i];
      const nx = distance > 1e-6 ? dx * inverse : Math.cos(phase);
      const ny = distance > 1e-6 ? dy * inverse : Math.sin(phase);
      const nz = distance > 1e-6 ? dz * inverse : 0.18;
      const impulse = strength * Math.exp(-4 * distanceSq / radiusSq);
      this.touchVelocities[offset] += nx * impulse;
      this.touchVelocities[offset + 1] += ny * impulse;
      this.touchVelocities[offset + 2] += nz * impulse;
      affected += 1;
    }
    return affected;
  }

  update(timeSeconds = 0) {
    if (!Number.isFinite(timeSeconds)) throw new TypeError('timeSeconds must be finite');
    const touchDelta = Math.max(0, Math.min(0.05, timeSeconds - this.lastTouchTimeSeconds));
    this.lastTouchTimeSeconds = Math.max(this.lastTouchTimeSeconds, timeSeconds);
    this.lastTimeSeconds = timeSeconds;
    if (this.transition) {
      const progress = Math.max(0, Math.min(1, (timeSeconds - this.transition.start) / this.transition.duration));
      const eased = progress * progress * (3 - 2 * progress);
      for (let i = 0; i < this.positions.length; i += 1) {
        this.positions[i] = this.transition.from[i]
          + (this.targetPositions[i] - this.transition.from[i]) * eased;
      }
      if (progress >= 1) this.transition = null;
    } else {
      this.positions.set(this.targetPositions);
    }
    // Transient touch displacement decays independently; canonical formation
    // positions continue converging toward their targets throughout contact.
    for (const instance of this.instances) {
      if (instance.retired) continue;
      const offset = instance.index * 3;
      for (let axis = 0; axis < 3; axis += 1) {
        const index = offset + axis;
        const velocity = this.touchVelocities[index] +
          (-this.touchOffsets[index] * this.touchStiffness
            - this.touchVelocities[index] * this.touchDamping) * touchDelta;
        const displacement = this.touchOffsets[index] + velocity * touchDelta;
        this.touchVelocities[index] = velocity;
        this.touchOffsets[index] = displacement;
        this.renderPositions[index] = this.positions[index] + displacement;
      }
    }
    const { amplitude, frequency } = this.breathing;
    for (const instance of this.instances) {
      if (instance.retired) continue;
      const i = instance.index;
      const offset = i * 3;
      const phase = timeSeconds * frequency * Math.PI * 2 + this.breathPhaseOffsets[i];
      const pulse = 1 + amplitude * Math.sin(phase);
      const effectGraph = this.particleEffectGraphs.get(instance.id)
        ?? this.groupEffectGraphs.get(instance.groupId) ?? this.effectGraph;
      const effect = effectGraph ? effectGraph.evaluate({
        timeSeconds,
        particleIndex: i,
        particleCount: this.count,
        featureIndex: 0,
        featureCount: 1,
        phaseOffset: this.palettePhaseOffsets[i],
        position: {
          x: this.positions[offset],
          y: this.positions[offset + 1],
          z: this.positions[offset + 2]
        }
      }) : {};
      this.effectScaleMultiplier[i] = effect.scaleMultiplier ?? 1;
      this.effectAlpha[i] = effect.alpha ?? 1;
      this.effectEmission[i] = effect.emission ?? 0;
      this.effectPalettePhase[i] = effect.palettePhase ?? 0;
      this.effectRotationX[i] = effect.rotationX ?? 0;
      this.effectRotationY[i] = effect.rotationY ?? 0;
      this.effectRotationZ[i] = effect.rotationZ ?? 0;
      this.effectMorphAmount[i] = effect.morphAmount ?? 0;
      this.effectTrailAmount[i] = effect.trailAmount ?? 0;
      const base = this.baseScales;
      this.scales[offset] = base[offset] * pulse * this.effectScaleMultiplier[i];
      this.scales[offset + 1] = base[offset + 1] * pulse * this.effectScaleMultiplier[i];
      this.scales[offset + 2] = base[offset + 2] * pulse * this.effectScaleMultiplier[i];
    }
    return this;
  }

  setGroupConnectionDomain(groupId, connectionDomain = 'world') {
    if (typeof connectionDomain !== 'string'
      || !/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(connectionDomain)) {
      throw new TypeError('Connection domain must be a safe identifier');
    }
    const group = this.groups.find((item) => item.id === groupId);
    if (!group) throw new TypeError('Unknown swarm group: ' + groupId);
    if (group.retired) throw new TypeError('Cannot change the connection domain of a retired swarm group');
    group.connectionDomain = connectionDomain;
    for (const instance of this.instances) {
      if (instance.groupId === groupId) instance.connectionDomain = connectionDomain;
    }
    this.graph = null;
    return this;
  }

  coordinate() {
    if (!this.coordinator) return { edges: [], neighbors: new Map(), steering: new Map() };
    const domains = new Map();
    for (const instance of this.instances) {
      if (instance.retired) continue;
      const domain = instance.connectionDomain ?? 'world';
      if (!domains.has(domain)) domains.set(domain, []);
      const offset = instance.index * 3;
      domains.get(domain).push({
        id: instance.id,
        family: instance.family,
        ports: instance.ports,
        roles: instance.roles,
        position: {
          x: this.positions[offset],
          y: this.positions[offset + 1],
          z: this.positions[offset + 2]
        },
        velocity: { x: 0, y: 0, z: 0 }
      });
    }
    const graph = { edges: [], neighbors: new Map(), steering: new Map(),
      stats: { particleCount: 0, candidateCount: 0, acceptedEdges: 0, maxObservedDegree: 0 } };
    for (const nodes of domains.values()) {
      const result = this.coordinator.update(nodes);
      graph.edges.push(...result.edges);
      for (const [id, neighbors] of result.neighbors) graph.neighbors.set(id, neighbors);
      for (const [id, steering] of result.steering) graph.steering.set(id, steering);
      graph.stats.particleCount += result.stats.particleCount;
      graph.stats.candidateCount += result.stats.candidateCount;
      graph.stats.acceptedEdges += result.stats.acceptedEdges;
      graph.stats.maxObservedDegree = Math.max(graph.stats.maxObservedDegree, result.stats.maxObservedDegree);
    }
    this.graph = graph;
    return graph;
  }

  getFeatureColors(particleId, timeSeconds = 0) {
    if (!Number.isFinite(timeSeconds)) throw new TypeError('timeSeconds must be finite');
    const index = this.indexById.get(particleId);
    if (index === undefined) throw new TypeError('Unknown particle id: ' + particleId);
    const instance = this.instances[index];
    if (instance.retired) throw new TypeError('Cannot read features from a retired particle');
    const group = this.groups[instance.groupIndex];
    const geometry = instance.template.geometry ?? {};
    const featureIds = getParticleFeatureAddresses(instance.family, {
      bundleCount: geometry.bundleCount ?? 1,
      segmentCount: geometry.segmentCount ?? 1,
      latitudeSegments: geometry.latitudeSegments ?? 6,
      longitudeSegments: geometry.longitudeSegments ?? 12,
      radialSegments: geometry.radialSegments ?? 4,
      facetDetail: geometry.detail ?? 1,
      customFeatureAddresses: geometry.featureAddresses ?? null
    });
    if (featureIds.length > MAX_FEATURES_PER_PARTICLE) {
      throw new RangeError('Particle feature count exceeds the reference budget');
    }
    const paletteConfig = this.particlePalettes.get(particleId)
      ?? group.palette ?? this.palette;
    const stops = paletteConfig.stops ?? paletteConfig;
    const colorMode = this.particleColorModes.get(particleId)
      ?? this.groupColorModes.get(group.id) ?? this.color.mode;
    const speed = this.color.speed;
    let phase = timeSeconds * speed;
    if (colorMode === 'individual' || colorMode === 'feature-cycle') {
      phase += this.palettePhaseOffsets[index];
    }
    if (colorMode === 'spatial-wave') {
      const offset = index * 3;
      phase += this.positions[offset] * 0.07 + this.positions[offset + 1] * 0.11;
    }

    const zoneBySelector = new Map();
    for (const zone of instance.template.bodyZones) {
      const selector = zone.selector;
      if (selector.kind === 'vertex') zoneBySelector.set('vertex:' + selector.index, zone);
      if (selector.kind === 'edge') zoneBySelector.set('edge:' + selector.index, zone);
      if (selector.kind === 'face') zoneBySelector.set('face:' + selector.index, zone);
      if (selector.kind === 'segment') zoneBySelector.set('segment:' + (selector.index ?? 0), zone);
    }
    const featurePalettes = {
      ...(paletteConfig.features ?? {}),
      ...Object.fromEntries(this.particleFeaturePalettes.get(particleId) ?? [])
    };
    return featureIds.map((featureId, featureIndex) => {
      const effectGraph = this.particleEffectGraphs.get(particleId)
        ?? this.groupEffectGraphs.get(group.id) ?? this.effectGraph;
      const featureEffect = effectGraph ? effectGraph.evaluate({
        timeSeconds,
        particleIndex: index,
        particleCount: this.count,
        featureIndex,
        featureCount: featureIds.length,
        phaseOffset: this.palettePhaseOffsets[index],
        position: {
          x: this.positions[index * 3],
          y: this.positions[index * 3 + 1],
          z: this.positions[index * 3 + 2]
        }
      }) : {};
      const direct = featurePalettes[featureId];
      let selectorKey = featureId.startsWith('vertex:') || featureId.startsWith('edge:')
        || featureId.startsWith('face:') || featureId.startsWith('segment:')
        ? featureId
        : null;
      let zone = selectorKey ? zoneBySelector.get(selectorKey) : null;
      if (!zone && featureId.includes(':segment:')) {
        const endpoint = featureId.endsWith(':start') ? 'start'
          : featureId.endsWith(':end') ? 'end' : null;
        zone = endpoint ? instance.template.bodyZones.find((item) => (
          item.selector.kind === 'segment' && item.selector.endpoint === endpoint
        )) : null;
      }
      if (!zone && featureId.startsWith('shell:')) {
        const shellIndex = Number(featureId.slice('shell:'.length));
        const shellCount = geometry.radialSegments ?? 4;
        const radius = (shellIndex + 0.5) / shellCount;
        zone = instance.template.bodyZones.find((item) => (
          item.selector.kind === 'radial' && item.selector.range
          && radius >= item.selector.range[0] && radius <= item.selector.range[1]
        ));
      }
      if (!zone && featureId === 'surface:all') {
        zone = instance.template.bodyZones.find((item) => item.selector.kind === 'radial'
          && item.selector.range?.[0] <= 1 && item.selector.range?.[1] >= 1);
      }
      if (!zone && featureId.endsWith(':body')) {
        zone = instance.template.bodyZones.find((item) => item.selector.kind === 'axial')
          ?? instance.template.bodyZones.find((item) => item.selector.kind === 'surface');
      }
      const zonePalette = zone && (
        featurePalettes[zone.id] || featurePalettes[zone.paletteRole]
      );
      const override = direct ?? zonePalette;
      return {
        id: featureId,
        color: override
          ? sampleCyclicPalette(override, phase + (featureEffect.palettePhase ?? this.effectPalettePhase[index]), { space: paletteConfig.space ?? 'oklch' })
          : sampleCyclicPalette(stops, phase + (featureEffect.palettePhase ?? this.effectPalettePhase[index])
            + (colorMode === 'shared' ? 0 : (featureIndex / featureIds.length) * this.color.featureSpread),
          { space: paletteConfig.space ?? 'oklch' }),
        alpha: featureEffect.alpha ?? this.effectAlpha[index],
        emission: featureEffect.emission ?? this.effectEmission[index],
        scaleMultiplier: featureEffect.scaleMultiplier ?? this.effectScaleMultiplier[index],
        rotation: {
          x: featureEffect.rotationX ?? this.effectRotationX[index],
          y: featureEffect.rotationY ?? this.effectRotationY[index],
          z: featureEffect.rotationZ ?? this.effectRotationZ[index]
        },
        morphAmount: featureEffect.morphAmount ?? this.effectMorphAmount[index],
        trailAmount: featureEffect.trailAmount ?? this.effectTrailAmount[index]
      };
    });
  }

  setGroupColorMode(groupId, mode) {
    if (!this.groups.some((item) => item.id === groupId)) throw new TypeError('Unknown swarm group: ' + groupId);
    if (!['shared', 'individual', 'feature-cycle', 'spatial-wave'].includes(mode)) {
      throw new TypeError('Unsupported swarm color mode');
    }
    this.groupColorModes.set(groupId, mode);
  }

  applySteering({ strength = 0.01, maxStep = 0.05, update = true } = {}) {
    if (!Number.isFinite(strength) || strength < 0 || !Number.isFinite(maxStep) || maxStep <= 0) {
      throw new RangeError('Steering strength must be non-negative and maxStep must be positive');
    }
    if (!this.graph) this.coordinate();
    for (const instance of this.instances) {
      if (instance.retired) continue;
      const force = this.graph.steering.get(instance.id);
      if (!force) continue;
      const magnitude = Math.hypot(force.x, force.y, force.z);
      if (magnitude <= 1e-9) continue;
      const step = Math.min(maxStep, magnitude * strength) / magnitude;
      const offset = instance.index * 3;
      this.targetPositions[offset] += force.x * step;
      this.targetPositions[offset + 1] += force.y * step;
      this.targetPositions[offset + 2] += force.z * step;
    }
    this.graph = null;
    return update ? this.update(this.lastTimeSeconds ?? 0) : this;
  }

  sampleGroupColors(groupId, timeSeconds = 0) {
    const group = this.groups.find((item) => item.id === groupId);
    if (!group) throw new TypeError('Unknown swarm group: ' + groupId);
    if (group.count === 0) return [];
    return this.getFeatureColors(group.id + ':0', timeSeconds);
  }

  sendSignal({ from, to = null, channel = 'default', payload = null, scope = 'neighbors' }) {
    const sourceIndex = this.indexById.get(from);
    if (sourceIndex === undefined) throw new TypeError('Unknown signal sender: ' + from);
    if (typeof channel !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(channel)) {
      throw new TypeError('Signal channel must be a safe identifier');
    }
    if (!['neighbors', 'group'].includes(scope)) throw new TypeError('Signal scope must be neighbors or group');
    const sender = this.instances[sourceIndex];
    if (sender.retired) throw new TypeError('Retired particles cannot send signals');
    if (!sender.ports.includes('signal') && !sender.ports.includes('emitter')) {
      throw new TypeError('Sender has no signal or emitter port');
    }
    const serialized = JSON.stringify(payload);
    if (serialized === undefined || serialized.length > 4096) {
      throw new RangeError('Signal payload must be JSON-serializable and at most 4096 characters');
    }

    let recipientIds = [];
    if (scope === 'group') {
      recipientIds = this.instances
        .filter((item) => item.groupId === sender.groupId && item.id !== from)
        .map((item) => item.id);
    } else {
      if (!this.graph) this.coordinate();
      recipientIds = this.graph.edges
        .filter((edge) => edge.connection.kind === 'signal'
          && (edge.a === from || edge.b === from))
        .map((edge) => edge.a === from ? edge.b : edge.a);
      if (to !== null) recipientIds = recipientIds.filter((id) => id === to);
    }

    const messages = [];
    for (const recipientId of recipientIds) {
      const recipient = this.instances[this.indexById.get(recipientId)];
      if (!recipient || recipient.retired
        || (!recipient.ports.includes('signal') && !recipient.ports.includes('receiver'))) continue;
      if (this.signals.length >= this.maxSignalQueue) {
        this.droppedSignals += 1;
        break;
      }
      const message = {
        sequence: this.signalSequence++,
        from,
        to: recipientId,
        groupId: sender.groupId,
        channel,
        payload: JSON.parse(serialized),
        scope
      };
      this.signals.push(message);
      messages.push(message);
    }
    return { delivered: messages.length, dropped: this.droppedSignals, messages };
  }

  drainSignals() {
    const messages = this.signals;
    this.signals = [];
    return messages;
  }

  getParticle(particleId) {
    const index = this.indexById.get(particleId);
    if (index === undefined) return null;
    const instance = this.instances[index];
    const offset = index * 3;
    if (instance.retired) return {
      id: instance.id, groupId: instance.groupId, retired: true, index,
      family: instance.family, templateId: instance.template.id
    };
    return {
      id: instance.id,
      groupId: instance.groupId,
      retired: false,
      index,
      family: instance.family,
      templateId: instance.template.id,
      roles: [...instance.roles],
      sizeTier: instance.sizeTier,
      position: {
        x: this.positions[offset],
        y: this.positions[offset + 1],
        z: this.positions[offset + 2]
      },
      scale: {
        x: this.scales[offset],
        y: this.scales[offset + 1],
        z: this.scales[offset + 2]
      },
      visualState: {
        alpha: this.effectAlpha[index],
        emission: this.effectEmission[index],
        palettePhase: this.effectPalettePhase[index],
        rotation: {
          x: this.effectRotationX[index],
          y: this.effectRotationY[index],
          z: this.effectRotationZ[index]
        },
        morphAmount: this.effectMorphAmount[index],
        trailAmount: this.effectTrailAmount[index]
      }
    };
  }
}
