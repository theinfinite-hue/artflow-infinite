/**
 * Bounded bridge from the deterministic swarm model to live Three.js objects.
 *
 * The bridge owns only its render group and per-particle GPU resources. It
 * never owns the LivingForm, VisualEngine root, or swarm controller.
 */
import * as THREE from 'three';
import { buildParticleFamilyGeometry } from './ParticleBodyGeometry.js';
import { createParticleBodyObject } from './ParticleBodyRenderer.js';

const REQUIRED_ATTRIBUTES = ['color', 'particleAlpha', 'particleEmission'];

function copyAttribute(sourceGeometry, targetGeometry, name) {
  const source = sourceGeometry.getAttribute(name);
  const target = targetGeometry.getAttribute(name);
  if (!source || !target || source.count !== target.count || source.itemSize !== target.itemSize) {
    throw new TypeError('Particle color refresh changed geometry attribute layout: ' + name);
  }
  target.array.set(source.array);
  target.needsUpdate = true;
}

function copyChannels(source, target) {
  for (const name of REQUIRED_ATTRIBUTES) copyAttribute(source, target, name);
}

export class ParticleSwarmRenderer {
  constructor({
    controller,
    parent,
    maxParticles = 128,
    maxVertexCount = 100000,
    colorRefreshHz = 8,
    coordinationHz = 3,
    steeringStrength = 0.004,
    steeringMaxStep = 0.015,
    materialOptions = {},
    excludeGroupIds = ['interface-glyphs']
  } = {}) {
    if (!controller || !Array.isArray(controller.instances)
      || !(controller.positions instanceof Float32Array)
      || !(controller.scales instanceof Float32Array)) {
      throw new TypeError('A compatible ParticleSwarmController is required');
    }
    if (!parent?.isObject3D) throw new TypeError('A Three.js Object3D parent is required');
    if (!Number.isInteger(maxParticles) || maxParticles < 1 || maxParticles > 2048) {
      throw new RangeError('maxParticles must be from 1 to 2048');
    }
    if (!Number.isInteger(maxVertexCount) || maxVertexCount < 3 || maxVertexCount > 2000000) {
      throw new RangeError('maxVertexCount must be from 3 to 2000000');
    }
    if (!Number.isFinite(colorRefreshHz) || colorRefreshHz < 0.5 || colorRefreshHz > 60) {
      throw new RangeError('colorRefreshHz must be from 0.5 to 60');
    }
    if (!Number.isFinite(coordinationHz) || coordinationHz < 0.25 || coordinationHz > 30) {
      throw new RangeError('coordinationHz must be from 0.25 to 30');
    }
    if (!Number.isFinite(steeringStrength) || steeringStrength < 0 || steeringStrength > 1
      || !Number.isFinite(steeringMaxStep) || steeringMaxStep <= 0 || steeringMaxStep > 1) {
      throw new RangeError('Steering settings are outside supported limits');
    }
    if (!Array.isArray(excludeGroupIds) || excludeGroupIds.some((id) => typeof id !== 'string')) {
      throw new TypeError('excludeGroupIds must be an array of group IDs');
    }
    const excludedGroups = new Set(excludeGroupIds);
    const renderInstances = controller.instances.filter((instance) =>
      !instance.retired && !excludedGroups.has(instance.groupId));
    if (renderInstances.length > maxParticles) {
      throw new RangeError('Swarm exceeds the renderer particle budget');
    }

    this.controller = controller;
    this.parent = parent;
    this.maxVertexCount = maxVertexCount;
    this.maxParticles = maxParticles;
    this.excludedGroupIds = new Set(excludeGroupIds);
    this.colorRefreshInterval = 1 / colorRefreshHz;
    this.coordinationInterval = 1 / coordinationHz;
    this.steeringStrength = steeringStrength;
    this.steeringMaxStep = steeringMaxStep;
    this.lastCoordinationSeconds = -Infinity;
    this.lastGraphStats = null;
    this.lastColorRefresh = 0;
    this.materialOptions = materialOptions;
    this.groupParents = new Map();
    this.lastTimeSeconds = 0;
    this.disposed = false;
    this.group = new THREE.Group();
    this.group.name = 'living-particle-swarm';
    this.handles = [];
    this.vertexCount = 0;

    try {
      for (const instance of renderInstances) this._appendInstance(instance);
      parent.add(this.group);
      this.update(0);
    } catch (error) {
      this.handles.forEach(({ handle }) => handle.dispose());
      this.handles.length = 0;
      this.group.removeFromParent();
      throw error;
    }
  }


  _appendInstance(instance) {
    if (this.handles.length >= this.maxParticles) {
      throw new RangeError('Swarm exceeds the renderer particle budget');
    }
    const geometryResult = buildParticleFamilyGeometry({
      template: instance.template,
      featureColors: this.controller.getFeatureColors(instance.id, this.lastTimeSeconds)
    });
    const vertices = geometryResult.body.getAttribute('position')?.count ?? 0;
    const edgeVertices = geometryResult.edges?.getAttribute('position')?.count ?? 0;
    if (this.vertexCount + vertices + edgeVertices > this.maxVertexCount) {
      geometryResult.body.dispose();
      geometryResult.edges?.dispose();
      throw new RangeError('Swarm exceeds the renderer vertex budget');
    }
    const handle = createParticleBodyObject(geometryResult, this.materialOptions ?? {});
    handle.object.userData.particleId = instance.id;
    handle.object.userData.particleFamily = instance.family;
    const groupParent = this.groupParents.get(instance.groupId);
    (groupParent ?? this.group).add(handle.object);
    this.handles.push({ instance, handle });
    this.vertexCount += vertices + edgeVertices;
    return handle;
  }

  setGroupParent(groupId, parent) {
    if (this.disposed) throw new Error('Cannot parent a group on a disposed renderer');
    if (!this.controller.groups.some((group) => group.id === groupId && !group.retired)) {
      throw new TypeError('Unknown or retired particle group: ' + groupId);
    }
    if (!parent?.isObject3D) throw new TypeError('Group render parent must be a Three.js Object3D');
    this.groupParents.set(groupId, parent);
    for (const { instance, handle } of this.handles) {
      if (instance.groupId === groupId && handle.object.parent !== parent) parent.add(handle.object);
    }
    return this;
  }

  clearGroupParent(groupId) {
    return this.groupParents.delete(groupId);
  }

  applyTouchImpulseAtWorld(position, radius = 1, strength = 1, options = {}) {
    const excludedIds = options.excludeGroupIds ?? [];
    if (!Array.isArray(excludedIds) || excludedIds.some((id) => typeof id !== 'string')) return 0;
    if (!position || ![position.x, position.y, position.z ?? 0, radius, strength].every(Number.isFinite)
      || radius <= 0 || strength < 0) return 0;
    const excluded = new Set(excludedIds);
    const requestedGroup = options.groupId ?? null;
    let affected = 0;
    const parented = new Set(this.groupParents.keys());
    if (!requestedGroup || !parented.has(requestedGroup)) {
      affected += this.controller.applyTouchImpulseAt(position, radius, strength, {
        ...options,
        excludeGroupIds: [...new Set([...excludedIds, ...parented])]
      });
    }
    for (const [groupId, parent] of this.groupParents) {
      if ((requestedGroup && requestedGroup !== groupId) || excluded.has(groupId)) continue;
      parent.updateWorldMatrix(true, false);
      const localPoint = new THREE.Vector3(position.x, position.y, position.z ?? 0);
      parent.worldToLocal(localPoint);
      const worldScale = parent.getWorldScale(new THREE.Vector3());
      const scale = Math.max(Math.abs(worldScale.x), Math.abs(worldScale.y), Math.abs(worldScale.z), 1e-6);
      affected += this.controller.applyTouchImpulseAt(localPoint, radius / scale, strength, { groupId });
    }
    return affected;
  }

  syncGroups() {
    if (this.disposed) return false;
    const retained = [];
    for (const entry of this.handles) {
      if (!entry.instance.retired) {
        retained.push(entry);
        continue;
      }
      const { handle } = entry;
      const bodyVertices = handle.body.geometry.getAttribute('position')?.count ?? 0;
      const edgeVertices = handle.edges?.geometry.getAttribute('position')?.count ?? 0;
      handle.dispose();
      this.vertexCount = Math.max(0, this.vertexCount - bodyVertices - edgeVertices);
    }
    this.handles = retained;
    const renderedIds = new Set(this.handles.map(({ instance }) => instance.id));
    for (const instance of this.controller.instances) {
      if (instance.retired || this.excludedGroupIds.has(instance.groupId)
        || renderedIds.has(instance.id)) continue;
      this._appendInstance(instance);
      renderedIds.add(instance.id);
    }
    return true;
  }

  refreshColors(timeSeconds) {
    for (const { instance, handle } of this.handles) {
      if (instance.retired) continue;
      const next = buildParticleFamilyGeometry({
        template: instance.template,
        featureColors: this.controller.getFeatureColors(instance.id, timeSeconds)
      });
      try {
        copyChannels(next.body, handle.body.geometry);
        if (handle.edges) {
          if (!next.edges) throw new TypeError('Particle edge geometry disappeared during color refresh');
          copyChannels(next.edges, handle.edges.geometry);
        }
      } finally {
        next.body.dispose();
        next.edges?.dispose();
      }
    }
    this.lastColorRefresh = timeSeconds;
  }

  update(timeSeconds, { updateController = true } = {}) {
    if (this.disposed) return false;
    if (!Number.isFinite(timeSeconds)) throw new TypeError('timeSeconds must be finite');
    if (updateController) this.controller.update(timeSeconds);
    this.lastTimeSeconds = timeSeconds;
    this.syncGroups();
    if (this.controller.coordinator
      && timeSeconds - this.lastCoordinationSeconds >= this.coordinationInterval) {
      const graph = this.controller.coordinate();
      this.controller.applySteering({
        strength: this.steeringStrength,
        maxStep: this.steeringMaxStep,
        update: false
      });
      this.lastGraphStats = graph.stats;
      this.lastCoordinationSeconds = timeSeconds;
    }

    for (const { instance, handle } of this.handles) {
      if (instance.retired) continue;
      const index = instance.index;
      const offset = index * 3;
      const object = handle.object;
      const positions = this.controller.renderPositions ?? this.controller.positions;
      object.position.set(
        positions[offset],
        positions[offset + 1],
        positions[offset + 2]
      );
      object.scale.set(
        this.controller.scales[offset],
        this.controller.scales[offset + 1],
        this.controller.scales[offset + 2]
      );
      object.rotation.set(
        this.controller.effectRotationX[index],
        this.controller.effectRotationY[index],
        this.controller.effectRotationZ[index]
      );
    }

    if (timeSeconds - this.lastColorRefresh >= this.colorRefreshInterval) {
      this.refreshColors(timeSeconds);
    }
    return true;
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    this.group.removeFromParent();
    for (const { handle } of this.handles) handle.dispose();
    this.handles.length = 0;
    this.groupParents.clear();
    return true;
  }
}
