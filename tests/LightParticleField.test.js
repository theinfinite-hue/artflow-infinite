import test from 'node:test';
import assert from 'node:assert/strict';
import { LightInitiationController } from '../src/visual/LightInitiationController.js';
import { LightParticleField } from '../src/visual/LightParticleField.js';

function createField({ capacity = 16, readinessRatio = 1, lifetimeMs = 3000 } = {}) {
  const scheduler = new LightInitiationController({
    transitionDurationMs: 1,
    visibleCapacity: capacity,
    readinessRatio
  });
  scheduler.trigger('manual');
  scheduler.advance(1);
  const visual = {
    attached: null,
    detached: false,
    attachParticleSwarm(controller, options) {
      this.attached = { controller, options };
      this.particleSwarmRenderer = this.attached;
      return this.attached;
    },
    detachParticleSwarm() { this.detached = true; this.particleSwarmRenderer = null; }
  };
  const readyEvents = [];
  const field = new LightParticleField(visual, scheduler, {
    capacity,
    lifetimeMs,
    onReady: (snapshot) => readyEvents.push(snapshot)
  });
  return { field, scheduler, visual, readyEvents };
}

test('field attaches one bounded nucleus swarm to the existing VisualEngine', () => {
  const { field, visual } = createField();
  assert.equal(visual.attached.controller, field.swarm);
  assert.equal(visual.attached.options.maxParticles, 16);
  assert.equal(field.swarm.count, 16);
  assert.equal(field.activeCount, 0);
  assert.equal(field.swarm.positions[2], -150);
});

test('scheduled emissions become deterministic 3D particles in recycled swarm slots', () => {
  const { field } = createField();
  const first = field.update(1000, 1);
  assert.equal(first.emitted, 10);
  assert.equal(field.activeCount, 10);
  assert.notEqual(field.swarm.positions[2], -150);
  assert.notEqual(field.swarm.positions[5], -150);

  const second = field.update(1000, 2);
  assert.equal(second.emitted, 6);
  assert.equal(second.dropped, 4);
  assert.equal(field.activeCount, 16);

  const recycled = field.update(3000, 5);
  assert.equal(recycled.emitted, 16);
  assert.equal(field.activeCount, 16);
  assert.ok(field.getSnapshot().totalDropped >= 18);
});

test('density readiness fires once and shaping can stop further emissions', () => {
  const { field, readyEvents } = createField({ capacity: 10, readinessRatio: 0.5 });
  const result = field.update(500, 0.5);
  assert.equal(result.becameReady, true);
  assert.equal(readyEvents.length, 1);
  assert.equal(field.getSnapshot().activeParticles, 5);
  assert.equal(field.beginShaping(), true);
  assert.equal(field.update(1000, 1.5).emitted, 0);
  assert.equal(readyEvents.length, 1);
});

test('particle positions and phase color assignments are reproducible', () => {
  const first = createField();
  const second = createField();
  first.field.update(500, 0.5);
  second.field.update(500, 0.5);

  assert.deepEqual(
    Array.from(first.field.swarm.positions.slice(0, 15)),
    Array.from(second.field.swarm.positions.slice(0, 15))
  );
  assert.deepEqual(
    first.field.swarm.getFeatureColors('light-field:0', 0),
    second.field.swarm.getFeatureColors('light-field:0', 0)
  );
});

test('dispose releases only the renderer owned by this field', () => {
  const { field, visual } = createField();
  assert.equal(field.dispose(), true);
  assert.equal(visual.detached, true);
  assert.equal(field.dispose(), false);
});
