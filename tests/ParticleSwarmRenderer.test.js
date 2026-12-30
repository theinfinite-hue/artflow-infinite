import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDefaultParticleTemplateSet } from '../src/visual/ParticleTemplateCatalog.js';
import { ParticleSwarmController } from '../src/visual/ParticleSwarmController.js';
import { ParticleSwarmRenderer } from '../src/visual/ParticleSwarmRenderer.js';

function makeController(count = 1) {
  const templates = createDefaultParticleTemplateSet();
  return new ParticleSwarmController({
    members: templates.slice(0, 3).map((template) => ({
      id: template.family,
      template,
      count
    })),
    formation: { type: 'ring', radius: 2, spacing: 0.5 },
    breathing: { amplitude: 0.1, frequency: 0.5 }
  });
}

test('renderer bridges mixed-family swarm transforms into a parented Three.js group', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent });
  assert.equal(bridge.handles.length, 3);
  assert.equal(parent.children.includes(bridge.group), true);
  for (const { instance, handle } of bridge.handles) {
    const offset = instance.index * 3;
    assert.equal(handle.object.position.x, controller.positions[offset]);
    assert.equal(handle.object.position.y, controller.positions[offset + 1]);
    assert.equal(handle.object.position.z, controller.positions[offset + 2]);
    assert.equal(handle.object.userData.particleId, instance.id);
  }
  bridge.dispose();
  assert.equal(parent.children.includes(bridge.group), false);
});

test('renderer updates position and scale without replacing geometry', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent });
  const { instance, handle } = bridge.handles[0];
  const geometry = handle.body.geometry;
  controller.setParticlePosition(instance.id, { x: 3, y: -2, z: 1 });
  bridge.update(0.5);
  assert.equal(handle.body.geometry, geometry);
  assert.ok(Math.abs(handle.object.position.x - 3) < 1e-6);
  assert.ok(Math.abs(handle.object.position.y + 2) < 1e-6);
  assert.ok(handle.object.scale.x > 0);
  bridge.dispose();
});

test('color refresh copies GPU channels in place and preserves geometry identity', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent, colorRefreshHz: 2 });
  const { handle } = bridge.handles[0];
  const geometry = handle.body.geometry;
  const before = Array.from(geometry.getAttribute('color').array);
  const colorVersion = geometry.getAttribute('color').version;
  bridge.update(1);
  const after = Array.from(geometry.getAttribute('color').array);
  assert.equal(handle.body.geometry, geometry);
  assert.notDeepEqual(after, before);
  assert.ok(geometry.getAttribute('color').version > colorVersion);
  bridge.dispose();
});

test('renderer enforces particle and vertex budgets and cleans up partial construction', () => {
  const controller = makeController(2);
  const parent = new THREE.Group();
  assert.throws(() => new ParticleSwarmRenderer({
    controller, parent, maxParticles: 2
  }), /particle budget/);
  assert.equal(parent.children.length, 0);
  assert.throws(() => new ParticleSwarmRenderer({
    controller, parent, maxVertexCount: 3
  }), /vertex budget/);
  assert.equal(parent.children.length, 0);
});

test('renderer disposal is idempotent and later updates are inert', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent });
  assert.equal(bridge.dispose(), true);
  assert.equal(bridge.dispose(), false);
  assert.equal(bridge.update(2), false);
  assert.equal(bridge.handles.length, 0);
});

test('renderer rejects invalid parents and unsafe configuration', () => {
  const controller = makeController();
  assert.throws(() => new ParticleSwarmRenderer({ controller, parent: {} }), /Object3D/);
  assert.throws(() => new ParticleSwarmRenderer({
    controller, parent: new THREE.Group(), colorRefreshHz: 0
  }), /colorRefreshHz/);
});


test('production bridge renders all ten built-in morphologies in one heterogeneous swarm', () => {
  const templates = createDefaultParticleTemplateSet();
  const controller = new ParticleSwarmController({
    members: templates.map((template) => ({ id: template.family, template, count: 1 })),
    formation: { type: 'ring', radius: 2.15, spacing: 0.42 },
    color: { mode: 'spatial-wave', speed: 0.08 },
    connection: { enabled: true, neighborRadius: 1.4, maxNeighbors: 6 }
  });
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({
    controller, parent, maxParticles: 32, maxVertexCount: 50000, colorRefreshHz: 5
  });
  assert.equal(bridge.handles.length, 10);
  assert.deepEqual(
    bridge.handles.map(({ instance }) => instance.family).sort(),
    templates.map((template) => template.family).sort()
  );
  assert.ok(bridge.vertexCount > 0 && bridge.vertexCount < 50000);
  assert.equal(bridge.update(0.5), true);
  for (const { handle } of bridge.handles) {
    assert.ok(handle.body.geometry.getAttribute('color'));
    assert.ok(handle.body.geometry.getAttribute('particleEmission'));
  }
  assert.equal(bridge.dispose(), true);
  assert.equal(parent.children.length, 0);
});


test('renderer runs local neighbor coordination at a bounded cadence', () => {
  const triangle = createDefaultParticleTemplateSet().find((template) => template.family === 'triangle');
  const controller = new ParticleSwarmController({
    members: [{ id: 'triangles', template: triangle, count: 3 }],
    formation: { type: 'ring', radius: 0.35, spacing: 0.2 },
    connection: { enabled: true, neighborRadius: 2, maxNeighbors: 3 }
  });
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent, coordinationHz: 2 });
  assert.ok(bridge.lastGraphStats);
  assert.ok(bridge.lastGraphStats.acceptedEdges > 0);
  const firstCoordination = bridge.lastCoordinationSeconds;
  bridge.update(0.2);
  assert.equal(bridge.lastCoordinationSeconds, firstCoordination);
  bridge.update(0.6);
  assert.ok(bridge.lastCoordinationSeconds > firstCoordination);
  bridge.dispose();
});


test('renderer projects transient touch offsets without mutating canonical positions', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent });
  const { instance, handle } = bridge.handles[0];
  const offset = instance.index * 3;
  const canonicalX = controller.positions[offset];
  controller.applyTouchImpulseAt({
    x: canonicalX, y: controller.positions[offset + 1], z: controller.positions[offset + 2]
  }, 0.5, 20);
  bridge.update(0.016);
  assert.equal(handle.object.position.x, controller.renderPositions[offset]);
  assert.notEqual(handle.object.position.x, controller.positions[offset]);
  bridge.dispose();
});

test('VisualEngine can advance a population once and render without a second simulation step', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent });
  let updates = 0;
  const advance = controller.update.bind(controller);
  controller.update = (...args) => { updates += 1; return advance(...args); };
  controller.update(0.25);
  bridge.update(0.25, { updateController: false });
  assert.equal(updates, 1);
  controller.update(0.5);
  bridge.update(0.5, { updateController: false });
  assert.equal(updates, 2);
  bridge.dispose();
});

test('steering can update canonical targets without advancing simulation a second time', () => {
  const triangle = createDefaultParticleTemplateSet().find((template) => template.family === 'triangle');
  const controller = new ParticleSwarmController({
    members: [{ id: 'triangles', template: triangle, count: 3 }],
    formation: { type: 'ring', radius: 0.35, spacing: 0.2 },
    connection: { enabled: true, neighborRadius: 2, maxNeighbors: 3 }
  });
  controller.coordinate();
  let updates = 0;
  const advance = controller.update.bind(controller);
  controller.update = (...args) => { updates += 1; return advance(...args); };
  controller.applySteering({ strength: 0.01, maxStep: 0.05, update: false });
  assert.equal(updates, 0);
});


test('organism renderer projects only its groups from a shared interface and organism population', () => {
  const templates = createDefaultParticleTemplateSet();
  const glyph = templates.find((template) => template.family === 'glyph')
    ?? templates[0];
  const bodies = templates.filter((template) => template !== glyph).slice(0, 3);
  const controller = new ParticleSwarmController({
    members: [{
      id: 'interface-glyphs',
      template: glyph,
      count: 8,
      formation: { type: 'points', points: new Float32Array(24) }
    }],
    formation: { type: 'ring', radius: 0, spacing: 0 }
  });
  for (const template of bodies) {
    controller.addGroup({
      id: 'organism-' + template.family,
      template,
      count: 1,
      formation: { type: 'ring', radius: 1 }
    });
  }
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({
    controller, parent, maxParticles: 3, maxVertexCount: 50000
  });
  assert.equal(controller.count, 11);
  assert.equal(bridge.handles.length, 3);
  assert.ok(bridge.handles.every(({ instance }) => instance.groupId !== 'interface-glyphs'));
  bridge.dispose();
});


test('renderer reconciles groups appended after attachment without replacing existing handles', () => {
  const templates = createDefaultParticleTemplateSet();
  const first = templates[0];
  const second = templates[1];
  const controller = new ParticleSwarmController({
    members: [{ id: 'first', template: first, count: 1 }],
    formation: { type: 'ring', radius: 1 }
  });
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({
    controller, parent, maxParticles: 3, maxVertexCount: 50000
  });
  const firstHandle = bridge.handles[0];
  controller.addGroup({
    id: 'second',
    template: second,
    count: 1,
    formation: { type: 'ring', radius: 1.5 }
  });
  assert.equal(bridge.update(0.25), true);
  assert.equal(bridge.handles.length, 2);
  assert.equal(bridge.handles[0], firstHandle);
  assert.equal(bridge.handles[1].instance.id, 'second:0');
  bridge.dispose();
});


test('renderer releases retired particle resources and reconciles later appended groups', () => {
  const controller = makeController();
  const parent = new THREE.Group();
  const bridge = new ParticleSwarmRenderer({ controller, parent, maxParticles: 8 });
  const retiredEntry = bridge.handles[0];
  const retiredObject = retiredEntry.handle.object;
  const retainedEntry = bridge.handles[1];
  const originalCount = bridge.vertexCount;
  assert.equal(controller.retireGroup(retiredEntry.instance.groupId), true);
  assert.equal(bridge.update(0.25), true);
  assert.equal(bridge.handles.length, 2);
  assert.equal(bridge.handles.includes(retiredEntry), false);
  assert.equal(retiredObject.parent, null);
  assert.ok(bridge.vertexCount < originalCount);
  assert.equal(bridge.handles[0], retainedEntry);
  const template = createDefaultParticleTemplateSet()[0];
  controller.addGroup({ id: 'new-life', template, count: 1, formation: { type: 'ring', radius: 1 } });
  bridge.update(0.5);
  assert.equal(bridge.handles.length, 3);
  assert.equal(bridge.handles[2].instance.id, 'new-life:0');
  bridge.dispose();
});
