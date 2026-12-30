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
    this.group.add(handle.object);
    this.handles.push({ instance, handle });
    this.vertexCount += vertices + edgeVertices;
    return handle;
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
    return true;
  }
}
