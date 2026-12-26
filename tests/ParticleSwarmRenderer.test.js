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
