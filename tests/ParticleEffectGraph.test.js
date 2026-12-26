import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ParticleEffectGraph,
  validateParticleEffectGraph,
  PARTICLE_EFFECT_OUTPUT_LIMITS
} from '../src/visual/ParticleEffectGraph.js';

test('evaluates a deterministic oscillator graph into multiple visual channels', () => {
  const graph = new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [
      { id: 'clock', op: 'time' },
      { id: 'pulse', op: 'oscillator', inputs: { phase: 'clock' }, params: {
        wave: 'sin', frequency: 1, amplitude: 0.5, offset: 0.5
      } },
      { id: 'scale', op: 'mapRange', inputs: { value: 'pulse' }, params: {
        inMin: 0, inMax: 1, outMin: 0.5, outMax: 1.5
      } },
      { id: 'glow', op: 'multiply', inputs: { a: 'pulse', b: 'pulse' } }
    ],
    outputs: [
      { target: 'scaleMultiplier', node: 'scale' },
      { target: 'emission', node: 'glow' },
      { target: 'alpha', node: 'pulse' }
    ]
  });

  const result = graph.evaluate({ timeSeconds: 0.25 });
  assert.ok(Math.abs(result.scaleMultiplier - 1.5) < 1e-9);
  assert.ok(Math.abs(result.emission - 1) < 1e-9);
  assert.ok(Math.abs(result.alpha - 1) < 1e-9);
  assert.deepEqual(result, graph.evaluate({ timeSeconds: 0.25 }));
});

test('uses position, particle identity and feature index as graph inputs', () => {
  const graph = new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [
      { id: 'x', op: 'positionX' },
      { id: 'feature', op: 'featureIndex' },
      { id: 'count', op: 'featureCount' },
      { id: 'ratio', op: 'divide', inputs: { a: 'feature', b: 'count' } },
      { id: 'phase', op: 'add', inputs: { a: 'x', b: 'ratio' } }
    ],
    outputs: [{ target: 'palettePhase', node: 'phase' }]
  });
  const result = graph.evaluate({
    position: { x: 2, y: 3, z: 4 },
    particleIndex: 7,
    particleCount: 20,
    featureIndex: 2,
    featureCount: 4
  });
  assert.equal(result.palettePhase, 2.5);
});

test('supports waveform, noise, smoothstep and clamped visual outputs', () => {
  const graph = new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [
      { id: 'time', op: 'time' },
      { id: 'noise', op: 'noise1d', inputs: { value: 'time' }, params: { seed: 9 } },
      { id: 'smooth', op: 'smoothstep', inputs: { value: 'noise' }, params: { edge0: 0.2, edge1: 0.8 } },
      { id: 'tooBright', op: 'constant', params: { value: 500 } },
      { id: 'tooLarge', op: 'constant', params: { value: 20 } }
    ],
    outputs: [
      { target: 'alpha', node: 'smooth' },
      { target: 'emission', node: 'tooBright' },
      { target: 'scaleMultiplier', node: 'tooLarge' }
    ]
  });
  const result = graph.evaluate({ timeSeconds: 12.3 });
  assert.ok(result.alpha >= 0 && result.alpha <= 1);
  assert.equal(result.emission, PARTICLE_EFFECT_OUTPUT_LIMITS.emission[1]);
  assert.equal(result.scaleMultiplier, PARTICLE_EFFECT_OUTPUT_LIMITS.scaleMultiplier[1]);
  assert.deepEqual(result, graph.evaluate({ timeSeconds: 12.3 }));
});

test('rejects unknown operations, missing inputs, broken references, cycles, and duplicate outputs', () => {
  const base = {
    schemaVersion: 1,
    nodes: [{ id: 'a', op: 'constant', params: { value: 1 } }],
    outputs: [{ target: 'alpha', node: 'a' }]
  };
  assert.equal(validateParticleEffectGraph(base).valid, true);
  assert.equal(validateParticleEffectGraph({
    ...base,
    nodes: [{ id: 'a', op: 'teleport' }]
  }).valid, false);
  assert.equal(validateParticleEffectGraph({
    ...base,
    nodes: [{ id: 'a', op: 'add', inputs: { a: 'missing', b: 'missing' } }]
  }).valid, false);
  assert.equal(validateParticleEffectGraph({
    schemaVersion: 1,
    nodes: [
      { id: 'a', op: 'add', inputs: { a: 'b', b: 'b' } },
      { id: 'b', op: 'add', inputs: { a: 'a', b: 'a' } }
    ],
    outputs: [{ target: 'alpha', node: 'a' }]
  }).errors.some((error) => error.includes('acyclic')), true);
  assert.equal(validateParticleEffectGraph({
    ...base,
    outputs: [
      { target: 'alpha', node: 'a' },
      { target: 'alpha', node: 'a' }
    ]
  }).valid, false);
});

test('rejects invalid ranges, unsafe output targets, and non-finite runtime context', () => {
  assert.throws(() => new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [{ id: 'bad', op: 'clamp', inputs: { value: 'v' }, params: { min: 3, max: 1 } }],
    outputs: [{ target: 'alpha', node: 'bad' }]
  }), /clamp min/);
  assert.throws(() => new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [{ id: 'x', op: 'constant', params: { value: 1 } }],
    outputs: [{ target: 'executeCode', node: 'x' }]
  }), /unsupported effect output/);
  const graph = new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [{ id: 'x', op: 'positionX' }],
    outputs: [{ target: 'alpha', node: 'x' }]
  });
  assert.throws(() => graph.evaluate({ position: { x: Infinity, y: 0, z: 0 } }), /must be finite/);
});
