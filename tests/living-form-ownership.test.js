import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LivingForm } from '../src/visual/LivingForm.js';

function createMesh() {
  return {
    rotation: { x: 0, y: 0, z: 0 },
    position: { x: 0, y: 0, z: 0 },
    scale: { value: 1, setScalar(value) { this.value = value; } }
  };
}

test('LivingForm advances by the supplied frame delta and owns its mesh transforms', () => {
  const mesh = createMesh();
  const form = new LivingForm({ mesh });
  form.autonomy = 1;
  form.mood = 0.2;
  const initialEnergy = form.energy;
  const bands = { bass: 0.1, mid: 0.2, high: 0.05 };

  form.tick(0.032, bands, 7.8);

  assert.equal(form.age, 0.032);
  assert.notEqual(mesh.rotation.x, 0);
  assert.notEqual(mesh.rotation.y, 0);
  assert.notEqual(mesh.scale.value, 1);
  assert.ok(Number.isFinite(mesh.position.x));
  assert.ok(Number.isFinite(mesh.position.y));
  assert.ok(form.energy > 0 && initialEnergy > 0);
});

test('live scene advances LivingForms once in the render loop with capped real delta', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /this\.livingFormsByShapeId\?\.forEach\(\(form\) => form\.tick\(dt, bands, state\.pulse\)\)/);
  assert.equal((source.match(/form\.tick\(dt, bands, state\.pulse\)/g) || []).length, 1);
  assert.doesNotMatch(source, /tick\(0\.016|tick\(0\.25/);
  assert.match(source, /const dt = Math\.min\(this\.clock\.getDelta\(\), 0\.05\)/);
});

test('L.I.G.H.T. field starts before user-created forms; later shapes register and deletions unregister', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /attachLivingSystem\(visual\);[\s\S]{0,500}visual\.lightParticleField = snapshot/);
  assert.match(source, /LightParticleField\.fromJSON\(visual, snapshot/);
  assert.match(source, /new LightParticleField\(visual, scheduler/);
  assert.doesNotMatch(source, /visual\.addShape\('metatron'\)/);
  assert.doesNotMatch(source, /visual\.addShape\('flower'\)/);
  assert.match(source, /visualEngine\.addShape = function\(type\)[\s\S]{0,220}registerLivingShape\(entry\)/);
  assert.match(source, /this\.shapes\.push\(entry\);\s*this\.registerLivingShape\?\.\(entry\)/);
  assert.match(source, /this\.unregisterLivingShape\?\.\(removed\)/);
  assert.match(source, /if \(!visualEngine \|\| visualEngine\.__livingAttached\) return/);
});

test('Cultivate timer is autosave-only and is cleared when disabled', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const toggle = source.slice(source.indexOf('function toggleCultivate()'), source.indexOf('function saveLivingField()'));
  assert.doesNotMatch(toggle, /\.tick\(/);
  assert.match(toggle, /clearInterval\(living\.interval\)/);
  assert.match(toggle, /living\.interval = null/);
});
