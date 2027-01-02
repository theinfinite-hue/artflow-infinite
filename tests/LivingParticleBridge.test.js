import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDefaultParticleTemplateSet } from '../src/visual/ParticleTemplateCatalog.js';
import { ParticleSwarmController } from '../src/visual/ParticleSwarmController.js';
import { ParticleSwarmRenderer } from '../src/visual/ParticleSwarmRenderer.js';
import { LivingParticleBridge } from '../src/visual/LivingParticleBridge.js';

function makeBridge() {
  const template = createDefaultParticleTemplateSet().find((item) => item.family === 'orb');
  const controller = new ParticleSwarmController({
    members: [{
      id: 'interface-glyphs', template, count: 1,
      formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] },
      connectionDomain: 'interface'
    }]
  });
  const root = new THREE.Group();
  const renderer = new ParticleSwarmRenderer({ controller, parent: root });
  const bridge = new LivingParticleBridge({ controller, renderer, template, particlesPerForm: 4 });
  return { controller, renderer, bridge, root };
}

test('living particle bridge registers each organism in local space and syncs idempotently', () => {
  const { controller, renderer, bridge } = makeBridge();
  const first = { id: 'org_1_abcd', mesh: new THREE.Group() };
  const second = { id: 'org_2_efgh', mesh: new THREE.Group() };
  assert.equal(bridge.sync([first, second]), 2);
  assert.equal(bridge.sync([first, second]), 0);
  renderer.update(0.1);
  for (const form of [first, second]) {
    const handles = renderer.handles.filter((entry) => entry.instance.groupId === 'living.' + form.id);
    assert.equal(handles.length, 4);
    assert.ok(handles.every((entry) => entry.handle.object.parent === form.mesh));
  }
  assert.equal(controller.groups.find((group) => group.id === 'living.' + first.id).connectionDomain, 'living.' + first.id);
  renderer.dispose();
});

test('unregister retires an organism group and renderer releases its local objects', () => {
  const { controller, renderer, bridge } = makeBridge();
  const form = { id: 'org_3_ijkl', mesh: new THREE.Group() };
  const groupId = bridge.register(form);
  renderer.update(0.1);
  assert.equal(renderer.handles.filter((entry) => entry.instance.groupId === groupId).length, 4);
  assert.equal(bridge.unregister(form), true);
  assert.equal(bridge.unregister(form), false);
  renderer.update(0.2, { updateController: false });
  assert.ok(controller.groups.find((group) => group.id === groupId).retired);
  assert.equal(renderer.handles.some((entry) => entry.instance.groupId === groupId), false);
  assert.equal(form.mesh.children.length, 0);
  renderer.dispose();
});

test('stage-space touch impulses are transformed into each living group coordinate space', () => {
  const { controller, renderer, bridge } = makeBridge();
  const mesh = new THREE.Group();
  mesh.position.set(10, 0, 0);
  mesh.scale.setScalar(2);
  const form = { id: 'org_4_mnop', mesh };
  const groupId = bridge.register(form);
  renderer.update(0.1);
  assert.equal(renderer.applyTouchImpulseAtWorld({ x: 10, y: 0, z: 0 }, 1.2, 2), 4);
  const instances = controller.instances.filter((instance) => instance.groupId === groupId);
  assert.ok(instances.every((instance) => Math.hypot(
    controller.touchVelocities[instance.index * 3],
    controller.touchVelocities[instance.index * 3 + 1],
    controller.touchVelocities[instance.index * 3 + 2]
  ) > 0));
  renderer.dispose();
});

test('bridge rebinds existing organism projections after renderer recreation', () => {
  const { controller, renderer, bridge, root } = makeBridge();
  const form = { id: 'org_5_qrst', mesh: new THREE.Group() };
  const groupId = bridge.register(form);
  renderer.update(0.1);
  renderer.dispose();
  const replacement = new ParticleSwarmRenderer({ controller, parent: root });
  bridge.setRenderer(replacement);
  replacement.update(0.2);
  const handles = replacement.handles.filter((entry) => entry.instance.groupId === groupId);
  assert.equal(handles.length, 4);
  assert.ok(handles.every((entry) => entry.handle.object.parent === form.mesh));
  bridge.setRenderer(null);
  replacement.dispose();
});

test('bridge lifecycle never ticks LivingForm or mutates organism transforms', () => {
  const { bridge } = makeBridge();
  const mesh = new THREE.Group();
  mesh.position.set(3, 4, 5);
  mesh.rotation.set(0.1, 0.2, 0.3);
  mesh.scale.setScalar(1.25);
  const before = {
    position: mesh.position.toArray(),
    rotation: mesh.rotation.toArray(),
    scale: mesh.scale.toArray()
  };
  const form = {
    id: 'org_7_wxyz',
    mesh,
    tick() { throw new Error('bridge must not advance LivingForm'); }
  };
  bridge.register(form);
  assert.deepEqual(mesh.position.toArray(), before.position);
  assert.deepEqual(mesh.rotation.toArray(), before.rotation);
  assert.deepEqual(mesh.scale.toArray(), before.scale);
  bridge.unregister(form);
});

test('bridge rejects unsafe IDs and invalid render parents', () => {
  const { bridge } = makeBridge();
  assert.throws(() => bridge.register({ id: '../escape', mesh: new THREE.Group() }), /stable, safe ID/);
  assert.throws(() => bridge.register({ id: 'org_6_uvwx', mesh: {} }), /Three.js mesh/);
});
