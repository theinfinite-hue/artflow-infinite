import assert from 'node:assert/strict';
import test from 'node:test';
import { createLivingSystem, findSelectedLivingForm } from '../src/persistence/LivingField.js';

test('selects the organism bound to the selected shape instead of the last organism', () => {
  const first = { id: 'organism-1' };
  const second = { id: 'organism-2' };
  const shapes = [
    { id: 101, livingId: first.id },
    { id: 202, livingId: second.id }
  ];

  assert.equal(findSelectedLivingForm([first, second], shapes, 101), first);
  assert.equal(findSelectedLivingForm([first, second], shapes, 202), second);
  assert.equal(findSelectedLivingForm([first, second], shapes, 303), null);
});

test('attaches living forms through renderer shape lifecycle hooks', (t) => {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = { getElementById: () => null };
  globalThis.window = {};
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });

  const state = { primaryColor: '#37e5ef', secondaryColor: '#f04a9a', pulse: 7.8 };
  const system = createLivingSystem({ state, storage: { getItem: () => null }, uiSound: {} });
  const original = {
    id: 1,
    type: 'flower',
    mesh: { scale: { x: 1 } }
  };
  const renderer = { shapes: [original] };
  system.attach(renderer);

  const drawn = {
    id: 2,
    type: 'drawing',
    mesh: { scale: { x: 1 } }
  };
  renderer.onShapeAdded(drawn);
  assert.equal(system.living.forms.length, 2);
  assert.ok(drawn.livingId);

  renderer.onShapeRemoved(drawn);
  assert.equal(system.living.forms.length, 1);
  assert.equal(system.living.forms[0].id, original.livingId);

  const tick = [];
  system.living.forms[0].tick = (...args) => tick.push(args);
  renderer.onFrame(0.03, { bass: 0.4, mid: 0.2, high: 0.1 });
  assert.deepEqual(tick, [[0.03, { bass: 0.4, mid: 0.2, high: 0.1 }, state.pulse]]);
});
