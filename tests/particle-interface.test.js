import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleInterface, createRingFormation } from '../src/visual/ParticleInterface.js';

test('registers semantic controls with accessible names and stable hit regions', () => {
  const ui = new ParticleInterface();
  const descriptor = ui.registerControl({
    id: 'compass', label: 'Open compass', center: { x: 1, y: 2 }, hitRadius: 0.8
  });
  assert.equal(descriptor.role, 'button');
  assert.equal(descriptor.label, 'Open compass');
  assert.equal(descriptor.tabIndex, 0);
  assert.equal(ui.hitTest(1.1, 2).id, 'compass');
  assert.equal(ui.hitTest(3, 2), null);
});

test('routes activation by semantic id and respects disabled state', () => {
  const ui = new ParticleInterface();
  let activated = 0;
  ui.registerControl({
    id: 'home', label: 'Return home', center: { x: 0, y: 0 },
    onActivate: () => { activated++; }
  });
  assert.equal(ui.activateAt(0.1, 0), 'home');
  ui.setDisabled('home', true);
  assert.equal(ui.activateAt(0.1, 0), null);
  assert.equal(activated, 1);
});

test('rejects ambiguous or inaccessible control definitions', () => {
  const ui = new ParticleInterface();
  assert.throws(() => ui.registerControl({ id: 'x', center: { x: 0, y: 0 } }));
  ui.registerControl({ id: 'x', label: 'Example', center: { x: 0, y: 0 } });
  assert.throws(() => ui.registerControl({ id: 'x', label: 'Duplicate', center: { x: 0, y: 0 } }));
});

test('creates finite deterministic ring targets', () => {
  const targets = createRingFormation(12, 2, -1, 3, 0.5);
  assert.equal(targets.length, 36);
  assert.ok(Array.from(targets).every(Number.isFinite));
  assert.ok(Math.abs(targets[0] - 5) < 1e-5);
});
