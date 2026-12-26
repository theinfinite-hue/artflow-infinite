import test from 'node:test';
import assert from 'node:assert/strict';
import {
  captureBaseTransform,
  composeVisualFrame,
  disposeLivingEntry,
  registerLivingForm
} from '../src/visual/LivingFrameRuntime.js';

function fixtureForm(id = 'org_fixture') {
  return {
    id,
    age: 0,
    energy: 0.5,
    mood: 0,
    memory: new Float32Array(16),
    autonomy: 1,
    baseScale: 1
  };
}

function fixtureEntry(id = 'shape_fixture') {
  const geometry = { disposed: 0, dispose() { this.disposed += 1; } };
  const material = { disposed: 0, dispose() { this.disposed += 1; } };
  const mesh = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    traverse(callback) { callback({ geometry, material }); }
  };
  return {
    entry: { id, mesh, baseScale: 1 },
    geometry,
    material
  };
}

test('Cultivate advances domain state once through the measured frame owner', () => {
  const form = fixtureForm('cultivate');
  const ordinary = fixtureForm('ordinary');
  const { entry } = fixtureEntry();
  entry.livingId = form.id;
  entry.baseTransform = captureBaseTransform(entry.mesh);
  const writes = [];
  const result = composeVisualFrame({
    shapes: [entry],
    forms: [form],
    dt: 0.05,
    cultivate: true,
    reducedMotion: true,
    applyTransform: (shape, transform) => writes.push({ shape, transform })
  });
  const ordinaryEntry = { ...entry, id: 'ordinary-shape', livingId: ordinary.id, legacyRotation: undefined };
  composeVisualFrame({
    shapes: [ordinaryEntry],
    forms: [ordinary],
    dt: 0.05,
    cultivate: false,
    reducedMotion: true,
    applyTransform() {}
  });
  assert.equal(result.livingUpdates, 1);
  assert.equal(result.writes, 1);
  assert.equal(writes.length, 1);
  assert.equal(form.age, 0.05);
  assert.ok(form.energy > ordinary.energy);
});

test('registration is idempotent and deletion disposes and unregisters once', () => {
  const form = fixtureForm();
  const { entry, geometry, material } = fixtureEntry();
  const forms = [];
  const removed = [];
  const root = { remove(mesh) { removed.push(mesh); } };
  assert.equal(registerLivingForm(forms, entry, form), form);
  assert.equal(registerLivingForm(forms, entry, form), form);
  assert.equal(forms.length, 1);
  assert.equal(disposeLivingEntry({ forms, entry, root }), true);
  assert.equal(disposeLivingEntry({ forms, entry, root }), false);
  assert.equal(forms.length, 0);
  assert.equal(entry.livingId, null);
  assert.equal(removed.length, 1);
  assert.equal(geometry.disposed, 1);
  assert.equal(material.disposed, 1);
});
