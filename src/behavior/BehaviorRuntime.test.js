import test from 'node:test';
import assert from 'node:assert/strict';
import { BehaviorRegistry, BehaviorRuntime } from './BehaviorRuntime.js';
import { classifyEdgeGesture, normalizeEdgePosition } from '../interaction/spatial/EdgeGestureRecognizer.js';

test('dispatches one semantic event to visual and audio adapters', () => {
  const applied = [];
  const registry = new BehaviorRegistry([{
    id: 'gentle-contact',
    version: 1,
    trigger: { type: 'organism.interaction', action: 'gentle-contact' },
    responses: {
      visual: { movement: 'approach', intensity: 0.25 },
      audio: { expression: 'soft-resonance', intensity: 0.2 }
    }
  }]);
  const runtime = new BehaviorRuntime({
    registry,
    adapters: {
      visual: payload => applied.push(['visual', payload]),
      audio: payload => applied.push(['audio', payload])
    }
  });

  const result = runtime.dispatch({ type: 'organism.interaction', action: 'gentle-contact' });
  assert.equal(result[0].status, 'applied');
  assert.deepEqual(applied.map(([domain]) => domain), ['visual', 'audio']);
  assert.equal(runtime.history.list()[0].status, 'applied');
});

test('blocks confirmation-gated behavior without confirmation', () => {
  const registry = new BehaviorRegistry([{
    id: 'privacy-change',
    version: 1,
    trigger: { type: 'interface.gesture', action: 'privacy-change' },
    safety: { requiresConfirmation: true },
    responses: { interface: { action: 'open-confirmation' } }
  }]);
  const runtime = new BehaviorRuntime({ registry });
  const result = runtime.dispatch({ type: 'interface.gesture', action: 'privacy-change' });
  assert.deepEqual(result[0], { behaviorId: 'privacy-change', status: 'blocked', reason: 'confirmation-required' });
});

test('classifies edge depth and normalized position', () => {
  const gesture = classifyEdgeGesture({
    startX: 8, startY: 420, endX: 120, endY: 430,
    width: 390, height: 844, durationMs: 240
  });
  assert.equal(gesture.edge, 'left');
  assert.equal(gesture.band, 'mid');
  assert.equal(normalizeEdgePosition('left', gesture.along, 390, 844) > 0.49, true);
});
