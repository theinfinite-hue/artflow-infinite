import test from 'node:test';
import assert from 'node:assert/strict';
import { LightInitiationController } from '../src/visual/LightInitiationController.js';

function begin(options) {
  const controller = new LightInitiationController(options);
  assert.equal(controller.trigger('charger'), true);
  const transition = controller.advance(1200);
  assert.equal(transition.burstComplete, true);
  assert.equal(transition.state, 'emitting');
  return controller;
}

test('charger trigger runs the initiation burst once before particle emission', () => {
  const controller = new LightInitiationController();
  assert.equal(controller.trigger('charger'), true);
  assert.equal(controller.trigger('manual'), false);

  const before = controller.advance(1199);
  assert.equal(before.state, 'triggering');
  assert.equal(before.emitted, 0);

  const completed = controller.advance(1);
  assert.equal(completed.burstComplete, true);
  assert.equal(completed.state, 'emitting');
  assert.equal(completed.emitted, 0);
  assert.equal(controller.advance(1000).emitted, 10);
});

test('three 314-second phases emit at 10, 8, and 10 particles per second', () => {
  const controller = begin({ visibleCapacity: 12000, readinessRatio: 1 });
  const result = controller.advance(314000 + 314000 + 314000);

  assert.deepEqual(result.batches.map((batch) => [batch.phase, batch.count]), [
    ['A', 3140], ['B', 2512], ['C', 3140]
  ]);
  assert.equal(result.snapshot.cycle, 1);
  assert.equal(result.snapshot.phase, 'A');
  assert.equal(result.snapshot.phaseElapsedMs, 0);
});

test('phase batches expose distinct color and size treatments', () => {
  const controller = begin({ visibleCapacity: 12000, readinessRatio: 1 });
  const result = controller.advance(314000 + 314000 + 314000);
  assert.deepEqual(result.batches.map((batch) => [
    batch.phase, batch.size, batch.colorMode
  ]), [
    ['A', 1, 'white'],
    ['B', 1.25, 'violet'],
    ['C', 1.1, 'distinct']
  ]);
});

test('fractional emission time is retained across small frame updates', () => {
  const controller = begin();
  let emitted = 0;
  for (let i = 0; i < 10; i += 1) emitted += controller.advance(100).emitted;
  assert.equal(emitted, 10);
});

test('visible capacity bounds work and drops excess emission instead of building a backlog', () => {
  const controller = begin({ visibleCapacity: 5, readinessRatio: 1 });
  const result = controller.advance(1000);
  assert.equal(result.emitted, 5);
  assert.equal(result.dropped, 5);
  assert.equal(result.snapshot.totalEmitted, 5);
  assert.equal(result.snapshot.totalDropped, 5);
});

test('readiness uses a configurable viewport-capacity ratio', () => {
  const controller = begin({ visibleCapacity: 10, readinessRatio: 0.5 });
  const result = controller.advance(500);
  assert.equal(result.emitted, 5);
  assert.equal(result.becameReady, true);
  assert.equal(result.state, 'ready');
  assert.equal(result.snapshot.readinessThreshold, 5);
});

test('pause and resume preserve phase progress without emitting while paused', () => {
  const controller = begin();
  assert.equal(controller.advance(1000).emitted, 10);
  assert.equal(controller.pause(), true);
  assert.equal(controller.advance(5000).emitted, 0);
  assert.equal(controller.resume(), true);
  assert.equal(controller.advance(1000).emitted, 10);
  assert.equal(controller.getSnapshot().elapsedMs, 2000);
});

test('the user may begin shaping before the readiness threshold', () => {
  const controller = begin();
  assert.equal(controller.advance(100).emitted, 1);
  assert.equal(controller.beginShaping(), true);
  assert.equal(controller.advance(60000).emitted, 0);
  assert.equal(controller.getSnapshot().state, 'shaping');
});

test('scheduler state round-trips with exact phase progress and pause state', () => {
  const controller = begin({ phaseDurationMs: 5000, visibleCapacity: 100, readinessRatio: 1 });
  controller.advance(2300);
  assert.equal(controller.pause(), true);
  const snapshot = JSON.parse(JSON.stringify(controller));
  const restored = LightInitiationController.fromJSON(snapshot);

  assert.deepEqual(restored.getSnapshot(), controller.getSnapshot());
  assert.equal(restored.state, 'paused');
  assert.equal(restored.resume(), true);
  assert.equal(restored.state, 'emitting');
  assert.equal(restored.advance(100).snapshot.elapsedMs, 2400);
});

test('near-boundary frame rounding keeps the saved fractional remainder valid', () => {
  const controller = begin({ visibleCapacity: 100, readinessRatio: 1 });
  controller.advance(99.99999999);
  const restored = LightInitiationController.fromJSON(
    JSON.parse(JSON.stringify(controller.toJSON()))
  );
  assert.ok(restored.emissionRemainder >= 0);
  assert.ok(restored.emissionRemainder < 1);
});

test('invalid scheduler snapshots are rejected instead of silently resetting progress', () => {
  const controller = begin();
  const snapshot = controller.toJSON();
  assert.throws(() => LightInitiationController.fromJSON({ ...snapshot, version: 99 }),
    /Unsupported/);
  assert.throws(() => LightInitiationController.fromJSON({ ...snapshot, state: 'unknown' }),
    /state/);
  assert.throws(() => LightInitiationController.fromJSON({ ...snapshot, emissionRemainder: 1.2 }),
    /counters/);
});

test('invalid timing, source, capacity, and active particle counts are rejected', () => {
  assert.throws(() => new LightInitiationController({ phaseDurationMs: 0 }), /phaseDurationMs/);
  assert.throws(() => new LightInitiationController({ visibleCapacity: 0 }), /visibleCapacity/);
  assert.throws(() => new LightInitiationController({ readinessRatio: 1.2 }), /readinessRatio/);
  const controller = new LightInitiationController();
  assert.throws(() => controller.trigger('unknown'), /Trigger source/);
  assert.throws(() => controller.advance(-1), /deltaMs/);
  assert.throws(() => controller.advance(1, -1), /activeParticleCount/);
});
