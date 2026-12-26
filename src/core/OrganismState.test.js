import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOrganismState, reduceOrganism, snapshotOrganism } from './OrganismState.js';

const initial = () => createOrganismState({ organismId: 'org_test', seed: 7 });

test('reducer returns a new value and preserves immutable identity', () => {
  const before = initial();
  const after = reduceOrganism(before, { type: 'organism/rename', name: ' Nova ' });
  assert.notEqual(after, before);
  assert.equal(before.identity.name, '');
  assert.equal(after.identity.organismId, before.identity.organismId);
  assert.equal(after.identity.name, 'Nova');
});

test('interaction and tick clamp and update state deterministically', () => {
  const before = initial();
  const interacted = reduceOrganism(before, { type: 'organism/interact', intensity: 2 }, { random: 1 });
  assert.ok(Math.abs(interacted.state.energy - 0.7) < 1e-12);
  assert.ok(Math.abs(interacted.state.mood - 0.14) < 1e-12);
  const ticked = reduceOrganism(interacted, { type: 'organism/tick', dt: 0.5, bands: { bass: 1, mid: 0.5 } });
  assert.equal(ticked.state.age, 0.5);
  assert.ok(ticked.state.energy <= 1.2);
});

test('position, appearance, scale and memory events update only requested fields', () => {
  let state = initial();
  state = reduceOrganism(state, { type: 'organism/set-position', position: { x: 3, y: -2, z: 1 } });
  state = reduceOrganism(state, { type: 'organism/set-color', color1: '#ffffff' });
  state = reduceOrganism(state, { type: 'organism/set-scale', baseScale: 100 });
  assert.deepEqual(state.state.position, { x: 3, y: -2, z: 1 });
  assert.equal(state.state.color1, '#ffffff');
  assert.equal(state.state.baseScale, 8);
  state = reduceOrganism(state, { type: 'organism/reset-memory' });
  assert.ok(state.state.memory.every(value => value === 0));
});

test('snapshots are independent and unknown events fail clearly', () => {
  const source = initial();
  const copy = snapshotOrganism(source);
  copy.state.position.x = 9;
  assert.equal(source.state.position.x, 0);
  assert.throws(() => reduceOrganism(source, { type: 'organism/unknown' }), /Unknown organism event/);
});
