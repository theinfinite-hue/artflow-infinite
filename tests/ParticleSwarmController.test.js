import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticleTemplate } from '../src/visual/ParticleSystemSpec.js';
import { ParticleSwarmController } from '../src/visual/ParticleSwarmController.js';

const palette = [
  { at: 0, color: '#ff0000' },
  { at: 0.25, color: '#00ff00' },
  { at: 0.5, color: '#0000ff' },
  { at: 0.75, color: '#ffff00' },
  { at: 1, color: '#ff0000' }
];

function makeTemplates() {
  return {
    triangle: createParticleTemplate({
      id: 'triangle.template', family: 'triangle',
      roles: ['member', 'scout'], ports: ['signal', 'bond'],
      scale: { base: 0.2, min: 0.05, max: 0.7, aspect: [1, 1, 0.4] }
    }),
    orb: createParticleTemplate({
      id: 'orb.template', family: 'orb',
      roles: ['member', 'receiver'], ports: ['signal', 'receiver'],
      scale: { base: 0.3, min: 0.08, max: 0.9, aspect: [1, 1, 1] }
    }),
    line: createParticleTemplate({
      id: 'line.template', family: 'line',
      geometry: { bundleCount: 3, segmentCount: 4 },
      roles: ['member', 'relay'], ports: ['signal', 'filament']
    })
  };
}

test('one swarm orchestrates multiple particle families with a shared formation', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    seed: 12,
    formation: { type: 'grid', spacing: 0.5 },
    palette,
    members: [
      { id: 'triangles', template: templates.triangle, count: 3, sizeTier: 'S' },
      { id: 'spheres', template: templates.orb, count: 2, sizeTier: 'M' },
      { id: 'lines', template: templates.line, count: 2, sizeTier: 'L' }
    ]
  });

  assert.equal(swarm.count, 7);
  assert.equal(swarm.getParticle('triangles:0').family, 'triangle');
  assert.equal(swarm.getParticle('spheres:0').family, 'orb');
  assert.equal(swarm.getParticle('lines:0').family, 'line');
  assert.equal(swarm.getParticle('triangles:0').sizeTier, 'S');
  assert.equal(swarm.getParticle('spheres:0').sizeTier, 'M');
  assert.equal(swarm.getParticle('lines:0').sizeTier, 'L');

  const positions = [];
  for (const instance of swarm.instances) {
    const p = swarm.getParticle(instance.id).position;
    positions.push([p.x, p.y, p.z]);
  }
  assert.equal(new Set(positions.map((p) => p.join(','))).size, 7);
  assert.equal(swarm.positions.length, 21);
  assert.equal(swarm.scales.length, 21);
});

test('triangle tips cycle independently and group palettes can be changed without replacing templates', () => {
  const triangle = makeTemplates().triangle;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'triangles', template: triangle, count: 3 }],
    palette,
    color: { mode: 'feature-cycle', speed: 0.2, featureSpread: 1, particleVariation: 0.1 }
  });

  const before = swarm.getFeatureColors('triangles:0', 0);
  const tips = before.filter((item) => item.id.startsWith('vertex:'));
  assert.equal(new Set(tips.map((item) => item.color)).size, 3);
  const after = swarm.getFeatureColors('triangles:0', 1);
  assert.notDeepEqual(after.map((item) => item.color), before.map((item) => item.color));

  const replacement = [
    { at: 0, color: '#00ffff' },
    { at: 0.5, color: '#ffffff' },
    { at: 1, color: '#00ffff' }
  ];
  swarm.setGroupPalette('triangles', { stops: palette, features: { 'vertex:0': replacement } });
  const customized = swarm.getFeatureColors('triangles:0', 0);
  assert.equal(customized.find((item) => item.id === 'vertex:0').color, '#00ffff');
  assert.equal(swarm.getParticle('triangles:0').family, 'triangle');
});

test('line bundles expose independently sampled strand and segment colors', () => {
  const line = makeTemplates().line;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'lines', template: line, count: 1 }],
    palette
  });
  const colors = swarm.getFeatureColors('lines:0', 0);
  assert.ok(colors.some((item) => item.id === 'strand:2:segment:3:start'));
  assert.ok(colors.some((item) => item.id === 'strand:1:segment:0:end'));
  assert.ok(colors.every((item) => /^#[0-9a-f]{6}$/i.test(item.color)));
});

test('swarm logic supports formation and animation updates without reallocating state buffers', () => {
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: makeTemplates().orb, count: 5 }],
    formation: { type: 'ring', radius: 2 },
    breathing: { amplitude: 0.1, frequency: 1 }
  });
  const positions = swarm.positions;
  const scales = swarm.scales;
  const scaleBefore = swarm.scales[0];
  swarm.update(0.25);
  const scaleAfter = swarm.scales[0];
  assert.notEqual(scaleBefore, scaleAfter);
  swarm.setFormation({ type: 'helix', radius: 1.5, turns: 2, height: 3 });
  assert.equal(swarm.positions, positions);
  assert.equal(swarm.scales, scales);
  assert.notDeepEqual(
    [swarm.getParticle('orbs:0').position.x, swarm.getParticle('orbs:0').position.y],
    [Math.cos(0) * 2, 0]
  );
});

test('compatible swarm neighbors can signal one another and drain a bounded queue', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 3 }],
    formation: { type: 'line', spacing: 0.2 },
    connection: { enabled: true, neighborRadius: 1, maxNeighbors: 2 },
    maxSignalQueue: 2
  });

  const result = swarm.sendSignal({
    from: 'orbs:0', channel: 'wave.begin', payload: { phase: 0.5 }
  });
  assert.equal(result.delivered, 2);
  assert.equal(swarm.drainSignals().length, 2);
  assert.equal(swarm.drainSignals().length, 0);
});

test('group calls, invalid settings, and queue overflow are handled explicitly', () => {
  const line = makeTemplates().line;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'lines', template: line, count: 4 }],
    formation: { type: 'line', spacing: 0.1 },
    maxSignalQueue: 2
  });
  const result = swarm.sendSignal({
    from: 'lines:0', scope: 'group', channel: 'palette.sync', payload: { cycle: 1 }
  });
  assert.equal(result.delivered, 2);
  assert.equal(result.dropped, 1);
  assert.equal(swarm.droppedSignals, 1);
  assert.throws(() => swarm.setFormation({ type: 'unknown' }), /Formation/);
  assert.throws(() => swarm.sendSignal({ from: 'missing' }), /Unknown signal sender/);
  assert.throws(() => swarm.setGroupPalette('missing', palette), /Unknown swarm group/);
});
