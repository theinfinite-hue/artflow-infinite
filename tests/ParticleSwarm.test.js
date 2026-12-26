import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleSwarmCoordinator } from '../src/visual/ParticleSwarm.js';

const particle = (id, family, x, ports, velocity = { x: 0, y: 0, z: 0 }) => ({
  id, family, position: { x, y: 0, z: 0 }, velocity, ports
});

test('forms deterministic local links across different morphology families', () => {
  const coordinator = new ParticleSwarmCoordinator({ neighborRadius: 2 });
  const result = coordinator.update([
    particle('nucleus-1', 'nucleus', 0, ['signal', 'bond']),
    particle('filament-1', 'filament', 1, ['signal', 'filament']),
    particle('facet-1', 'facet', 1.5, ['anchor'])
  ]);
  assert.equal(result.edges.length, 3);
  assert.deepEqual(result.neighbors.get('nucleus-1'), ['filament-1', 'facet-1']);
  assert.deepEqual(result.neighbors.get('facet-1'), ['filament-1', 'nucleus-1']);
  assert.deepEqual(result.edges.map((edge) => edge.connection.kind), ['structural', 'signal', 'structural']);
});

test('requires compatible ports even for nearby particles of the same family', () => {
  const result = new ParticleSwarmCoordinator({ neighborRadius: 3 }).update([
    particle('a', 'orb', 0, ['signal']),
    particle('b', 'orb', 1, ['field']),
    particle('c', 'facet', 1.5, ['emitter'])
  ]);
  assert.equal(result.edges.length, 0);
  assert.deepEqual(result.neighbors.get('a'), []);
});

test('caps graph degree and computes separation, alignment and cohesion steering', () => {
  const result = new ParticleSwarmCoordinator({
    neighborRadius: 5, maxNeighbors: 1,
    separationWeight: 1, alignmentWeight: 1, cohesionWeight: 1
  }).update([
    particle('a', 'orb', 0, ['signal'], { x: 0, y: 0, z: 0 }),
    particle('b', 'orb', 1, ['signal'], { x: 1, y: 0, z: 0 }),
    particle('c', 'orb', 2, ['signal'], { x: 2, y: 0, z: 0 })
  ]);
  for (const ids of result.neighbors.values()) assert.ok(ids.length <= 1);
  assert.ok(Number.isFinite(result.steering.get('a').x));
  assert.notDeepEqual(result.steering.get('a'), { x: 0, y: 0, z: 0 });
});

test('is deterministic under input ordering and supports negative coordinates', () => {
  const coordinator = new ParticleSwarmCoordinator({ neighborRadius: 2 });
  const a = particle('a', 'orb', -2, ['signal']);
  const b = particle('b', 'orb', -1, ['signal']);
  const first = coordinator.update([a, b]);
  const second = coordinator.update([b, a]);
  assert.deepEqual(first.edges, second.edges);
  assert.deepEqual(first.neighbors.get('a'), second.neighbors.get('a'));
});

test('rejects duplicate identities, invalid coordinates and unsafe configuration', () => {
  const coordinator = new ParticleSwarmCoordinator();
  assert.throws(() => coordinator.update([
    particle('x', 'orb', 0, ['signal']), particle('x', 'orb', 1, ['signal'])
  ]), /Duplicate/);
  assert.throws(() => coordinator.update([
    { id: 'bad', position: { x: Infinity, y: 0, z: 0 }, ports: ['signal'] }
  ]), /finite/);
  assert.throws(() => new ParticleSwarmCoordinator({ neighborRadius: 0 }), /positive/);
});


test('enforces bounded swarm and neighbor-degree reference budgets', () => {
  assert.throws(() => new ParticleSwarmCoordinator({ maxNeighbors: 129 }), /from 1 to 128/);
  const coordinator = new ParticleSwarmCoordinator();
  const oversized = Array.from({ length: 100001 }, (_, index) => particle(
    'particle-' + index, 'orb', index, ['signal']
  ));
  assert.throws(() => coordinator.update(oversized), /100000-particle reference budget/);
});
