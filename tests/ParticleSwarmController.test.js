import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticleTemplate } from '../src/visual/ParticleSystemSpec.js';
import { ParticleSwarmController } from '../src/visual/ParticleSwarmController.js';
import { ParticleEffectGraph } from '../src/visual/ParticleEffectGraph.js';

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
  const customTip = customized.find((item) => item.id === 'vertex:0').color;
  assert.match(customTip, /^#[0-9a-f]{2}ffff$/i);
  assert.notEqual(customTip, before.find((item) => item.id === 'vertex:0').color);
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


test('individual particle palette, size, and position overrides retain group membership', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 3 }],
    formation: { type: 'line', spacing: 1 },
    palette
  });
  const original = swarm.getParticle('orbs:1');
  swarm.setParticleSizeTier('orbs:1', 'L');
  assert.equal(swarm.getParticle('orbs:1').sizeTier, 'L');
  assert.ok(swarm.getParticle('orbs:1').scale.x > original.scale.x);
  const personal = [
    { at: 0, color: '#ffffff' },
    { at: 1, color: '#ffffff' }
  ];
  swarm.setParticlePalette('orbs:1', { stops: personal });
  assert.ok(swarm.getFeatureColors('orbs:1', 0).every((item) => item.color === '#ffffff'));
  swarm.setParticlePosition('orbs:1', { x: 4, y: 5, z: 6 });
  assert.deepEqual(swarm.getParticle('orbs:1').position, { x: 4, y: 5, z: 6 });
  assert.equal(swarm.clearParticlePalette('orbs:1'), true);
});

test('group-specific formation transitions interpolate without replacing buffers', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'triangles', template: templates.triangle, count: 3 },
      { id: 'orbs', template: templates.orb, count: 3 }
    ],
    formation: { type: 'line', spacing: 0.5 }
  });
  const positions = swarm.positions;
  const before = swarm.getParticle('triangles:0').position;
  swarm.setGroupFormation('triangles', {
    type: 'ring', radius: 3, center: { x: 5, y: 0, z: 0 }
  }, { duration: 2, timeSeconds: 0 });
  const halfway = swarm.update(1).getParticle('triangles:0').position;
  const finished = swarm.update(2).getParticle('triangles:0').position;
  assert.notDeepEqual(halfway, before);
  assert.notDeepEqual(finished, halfway);
  assert.equal(swarm.positions, positions);
  assert.deepEqual(swarm.getParticle('orbs:0').position, { x: 0.25, y: 0, z: 0 });
});

test('group color modes override shared swarm defaults', () => {
  const swarm = new ParticleSwarmController({
    members: [{ id: 'triangles', template: makeTemplates().triangle, count: 2 }],
    palette,
    color: { mode: 'shared', speed: 0.2, featureSpread: 1, particleVariation: 0 }
  });
  const shared = swarm.getFeatureColors('triangles:0', 0);
  const sharedTips = shared.filter((item) => item.id.startsWith('vertex:'));
  assert.equal(new Set(sharedTips.map((item) => item.color)).size, 1);
  swarm.setGroupColorMode('triangles', 'feature-cycle');
  const cycling = swarm.getFeatureColors('triangles:0', 0);
  const cyclingTips = cycling.filter((item) => item.id.startsWith('vertex:'));
  assert.equal(new Set(cyclingTips.map((item) => item.color)).size, 3, JSON.stringify({ mode: swarm.groupColorModes.get('triangles'), config: swarm.color, colors: cyclingTips.map((item) => item.color) }));
});

test('swarm steering is bounded and moves the target formation without reallocating', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 5 }],
    formation: { type: 'line', spacing: 0.3 },
    connection: { enabled: true, neighborRadius: 1, maxNeighbors: 3 }
  });
  const positions = swarm.positions;
  const before = swarm.getParticle('orbs:0').position;
  swarm.coordinate();
  swarm.applySteering({ strength: 0.2, maxStep: 0.03 });
  const after = swarm.getParticle('orbs:0').position;
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z) <= 0.030001);
  assert.equal(swarm.positions, positions);
});


test('individual overrides take precedence over group defaults and can be cleared', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 3 }],
    formation: { type: 'line', spacing: 0.5 },
    palette,
    color: { mode: 'feature-cycle', speed: 0.1, featureSpread: 1, particleVariation: 0 }
  });

  swarm.setParticleSizeTier('orbs:1', 'L');
  swarm.setGroupSizeTier('orbs', 'S');
  assert.equal(swarm.getParticle('orbs:1').sizeTier, 'L');
  assert.equal(swarm.getParticle('orbs:0').sizeTier, 'S');
  swarm.clearParticleSizeOverride('orbs:1');
  assert.equal(swarm.getParticle('orbs:1').sizeTier, 'S');

  swarm.setParticlePosition('orbs:1', { x: 8, y: 9, z: 10 });
  swarm.setFormation({ type: 'ring', radius: 2 });
  assert.deepEqual(swarm.getParticle('orbs:1').position, { x: 8, y: 9, z: 10 });
  assert.equal(swarm.clearParticlePosition('orbs:1'), true);
  const restored = swarm.getParticle('orbs:1').position;
  assert.notDeepEqual(restored, { x: 8, y: 9, z: 10 });

  swarm.setGroupColorMode('orbs', 'shared');
  const shared = swarm.getFeatureColors('orbs:0', 0).map((item) => item.color);
  assert.equal(new Set(shared).size, 1, JSON.stringify({ mode: swarm.groupColorModes.get('orbs'), config: swarm.color, colors: shared.slice(0, 8) }));
  swarm.setParticleColorMode('orbs:0', 'feature-cycle');
  const individual = swarm.getFeatureColors('orbs:0', 0).map((item) => item.color);
  assert.ok(new Set(individual).size > 1);
  swarm.clearParticleColorMode('orbs:0');
  assert.deepEqual(swarm.getFeatureColors('orbs:0', 0).map((item) => item.color), shared);
});


test('validates nested feature palettes before storing them', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 1 }],
    palette
  });
  assert.throws(() => swarm.setGroupPalette('orbs', {
    stops: palette,
    features: {
      'vertex:0': [
        { at: 0.8, color: '#ffffff' },
        { at: 0.2, color: '#000000' }
      ]
    }
  }), /unique, ascending/);
  assert.throws(() => swarm.setParticlePalette('orbs:0', {
    stops: palette,
    features: ['not-a-feature-map']
  }), /feature-id to color-stop map/);
});


test('global, group, and particle effect graphs drive bounded visual channels with override precedence', () => {
  const templates = makeTemplates();
  const makeGraph = (scale, alpha = 1, emission = 0) => ({
    schemaVersion: 1,
    nodes: [
      { id: 'scale', op: 'constant', params: { value: scale } },
      { id: 'alpha', op: 'constant', params: { value: alpha } },
      { id: 'emission', op: 'constant', params: { value: emission } },
      { id: 'rotation', op: 'time' }
    ],
    outputs: [
      { target: 'scaleMultiplier', node: 'scale' },
      { target: 'alpha', node: 'alpha' },
      { target: 'emission', node: 'emission' },
      { target: 'rotationZ', node: 'rotation' }
    ]
  });

  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: templates.orb, count: 2 }],
    effectGraph: makeGraph(2, 0.8, 3)
  });
  swarm.update(0.25);
  const globalState = swarm.getParticle('orbs:0').visualState;
  assert.ok(Math.abs(globalState.alpha - 0.8) < 1e-6);
  assert.ok(Math.abs(globalState.emission - 3) < 1e-6);
  assert.ok(Math.abs(globalState.rotation.z - 0.25) < 1e-6);
  assert.ok(globalState.rotation.z > 0);

  swarm.setGroupEffectGraph('orbs', makeGraph(1.5, 0.6, 2));
  swarm.setParticleEffectGraph('orbs:0', makeGraph(0.5, 0.25, 1));
  swarm.update(0.25);
  assert.ok(Math.abs(swarm.getParticle('orbs:0').visualState.alpha - 0.25) < 1e-6);
  assert.ok(Math.abs(swarm.getParticle('orbs:0').visualState.emission - 1) < 1e-6);
  assert.ok(Math.abs(swarm.getParticle('orbs:1').visualState.alpha - 0.6) < 1e-6);
  assert.ok(Math.abs(swarm.getParticle('orbs:1').visualState.emission - 2) < 1e-6);
  assert.ok(swarm.getParticle('orbs:0').scale.x < swarm.getParticle('orbs:1').scale.x);
  swarm.clearParticleEffectGraph('orbs:0');
  assert.ok(Math.abs(swarm.getParticle('orbs:0').visualState.alpha - 0.6) < 1e-6);
});

test('effect graphs can address each particle feature independently', () => {
  const triangle = makeTemplates().triangle;
  const graph = new ParticleEffectGraph({
    schemaVersion: 1,
    nodes: [
      { id: 'feature', op: 'featureIndex' },
      { id: 'count', op: 'featureCount' },
      { id: 'ratio', op: 'divide', inputs: { a: 'feature', b: 'count' } },
      { id: 'alpha', op: 'mapRange', inputs: { value: 'ratio' }, params: {
        inMin: 0, inMax: 1, outMin: 0.2, outMax: 1
      } },
      { id: 'phase', op: 'multiply', inputs: { a: 'ratio', b: 'ratio' } }
    ],
    outputs: [
      { target: 'alpha', node: 'alpha' },
      { target: 'palettePhase', node: 'phase' }
    ]
  });
  const swarm = new ParticleSwarmController({
    members: [{ id: 'triangles', template: triangle, count: 1 }],
    palette,
    color: { mode: 'shared', speed: 0, featureSpread: 0, particleVariation: 0 },
    effectGraph: {
      schemaVersion: 1,
      nodes: [
        { id: 'feature', op: 'featureIndex' },
        { id: 'count', op: 'featureCount' },
        { id: 'ratio', op: 'divide', inputs: { a: 'feature', b: 'count' } },
        { id: 'alpha', op: 'mapRange', inputs: { value: 'ratio' }, params: {
          inMin: 0, inMax: 1, outMin: 0.2, outMax: 1
        } },
        { id: 'phase', op: 'multiply', inputs: { a: 'ratio', b: 'ratio' } }
      ],
      outputs: [
        { target: 'alpha', node: 'alpha' },
        { target: 'palettePhase', node: 'phase' }
      ]
    }
  });
  const colors = swarm.getFeatureColors('triangles:0', 0);
  const tips = colors.filter((item) => item.id.startsWith('vertex:'));
  assert.equal(tips.length, 3);
  assert.ok(tips[0].alpha < tips[1].alpha && tips[1].alpha < tips[2].alpha);
  assert.notEqual(tips[0].color, tips[2].color);
  assert.ok(graph);
});


test('rebuilds compatible-neighbor calls after particles move out of range', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 3 }],
    formation: { type: 'line', spacing: 0.2 },
    connection: { enabled: true, neighborRadius: 0.5, maxNeighbors: 2 }
  });
  const initial = swarm.sendSignal({
    from: 'orbs:0', channel: 'hello', payload: { value: 1 }
  });
  assert.equal(initial.delivered, 2);
  swarm.drainSignals();
  swarm.setParticlePosition('orbs:0', { x: 100, y: 100, z: 100 });
  const afterMove = swarm.sendSignal({
    from: 'orbs:0', channel: 'hello', payload: { value: 2 }
  });
  assert.equal(afterMove.delivered, 0);
});


test('forms heterogeneous swarms from exact sampled point targets and smooth transitions', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'triangles', template: templates.triangle, count: 3 },
      { id: 'orbs', template: templates.orb, count: 2 }
    ],
    formation: { type: 'line', spacing: 0.5 }
  });
  const targetPoints = new Float32Array([
    -3, 0, 0,
    0, 1, 0,
    1, 0, 0,
    0, -1, 0,
    0, 0, 1
  ]);
  const originalBuffer = targetPoints.slice();
  swarm.setFormationFromPoints(targetPoints, { duration: 2, timeSeconds: 0 });
  targetPoints.fill(99);
  const half = swarm.update(1);
  assert.ok(Math.abs(half.getParticle('triangles:0').position.x - (-2)) < 1e-6);
  const complete = swarm.update(2);
  assert.deepEqual(complete.getParticle('triangles:0').position, { x: -3, y: 0, z: 0 });
  assert.deepEqual(complete.getParticle('orbs:1').position, { x: 0, y: 0, z: 1 });
  assert.notDeepEqual(Array.from(targetPoints), Array.from(originalBuffer));
});

test('supports group-specific point targets while other groups retain the swarm formation', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'triangles', template: templates.triangle, count: 3 },
      { id: 'orbs', template: templates.orb, count: 2 }
    ],
    formation: { type: 'line', spacing: 0.5 }
  });
  swarm.setGroupFormationFromPoints('triangles', [
    { x: 10, y: 0, z: 0 },
    { x: 11, y: 0, z: 0 },
    { x: 12, y: 0, z: 0 }
  ]);
  assert.deepEqual(swarm.getParticle('triangles:0').position, { x: 10, y: 0, z: 0 });
  assert.deepEqual(swarm.getParticle('triangles:2').position, { x: 12, y: 0, z: 0 });
  assert.deepEqual(swarm.getParticle('orbs:0').position, { x: 0.5, y: 0, z: 0 });
});

test('rejects mismatched, non-finite, or oversized point formations', () => {
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: makeTemplates().orb, count: 2 }]
  });
  assert.throws(() => swarm.setFormationFromPoints([{ x: 0, y: 0, z: 0 }]), /exactly 2 positions/);
  assert.throws(() => swarm.setFormationFromPoints([
    { x: 0, y: 0, z: 0 }, { x: Infinity, y: 0, z: 0 }
  ]), /finite/);
  assert.throws(() => swarm.setFormationFromPoints(new Float32Array([0, 0, 0, NaN, 0, 0])), /finite/);
  assert.throws(() => swarm.setFormationFromPoints(new Float32Array(300003)), /100000/);
});


test('individual feature palettes override only one address and preserve inherited palette behavior', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    seed: 12,
    formation: { type: 'ring', radius: 1 },
    palette,
    members: [{ id: 'triangles', template: templates.triangle, count: 2 }]
  });
  const particleId = 'triangles:0';
  const before = swarm.getFeatureColors(particleId, 0);
  const inheritedFace = before.find((feature) => feature.id === 'face:0');
  const inheritedVertex = before.find((feature) => feature.id === 'vertex:0');
  const inheritedVertex1 = before.find((feature) => feature.id === 'vertex:1');

  swarm.setParticleFeaturePalette(particleId, 'vertex:0', [
    { at: 0, color: '#00ffff' },
    { at: 1, color: '#00ffff' }
  ]);
  const edited = swarm.getFeatureColors(particleId, 0);
  assert.equal(edited.find((feature) => feature.id === 'vertex:0').color, '#00ffff');
  assert.equal(edited.find((feature) => feature.id === 'face:0').color, inheritedFace.color);
  assert.equal(edited.find((feature) => feature.id === 'vertex:1').color, inheritedVertex1.color);

  assert.equal(swarm.clearParticleFeaturePalette(particleId, 'vertex:0'), true);
  assert.equal(swarm.getFeatureColors(particleId, 0).find((feature) => feature.id === 'vertex:0').color,
    inheritedVertex.color);
  assert.equal(swarm.clearParticleFeaturePalettes(particleId), false);
});

test('feature palette editing validates particle and concrete feature addresses', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    palette,
    members: [{ id: 'triangles', template: templates.triangle, count: 1 }]
  });
  const stops = [{ at: 0, color: '#fff000' }, { at: 1, color: '#fff000' }];
  assert.throws(() => swarm.setParticleFeaturePalette('missing:0', 'vertex:0', stops), /Unknown particle/);
  assert.throws(() => swarm.setParticleFeaturePalette('triangles:0', 'shell:0', stops), /Unknown feature address/);
  assert.throws(() => swarm.setParticleFeaturePalette('triangles:0', 'vertex:0', [
    { at: 0.5, color: '#fff000' }, { at: 0.5, color: '#000000' }
  ]), /unique, ascending/);
});


test('touch impulses are local and recover while a new formation continues converging', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'touch', template, count: 2 }],
    formation: { type: 'points', points: new Float32Array([0, 0, 0, 3, 0, 0]) },
    connection: { enabled: false },
    breathing: { amplitude: 0, frequency: 0 }
  });
  const affected = swarm.applyTouchImpulseAt({ x: 0, y: 0, z: 0 }, 0.5, 18);
  assert.equal(affected, 1);
  assert.ok(Math.hypot(swarm.touchVelocities[0], swarm.touchVelocities[1], swarm.touchVelocities[2]) > 0);
  assert.equal(Math.hypot(swarm.touchVelocities[3], swarm.touchVelocities[4], swarm.touchVelocities[5]), 0);

  swarm.setGroupFormationFromPoints('touch', new Float32Array([2, 0, 0, 5, 0, 0]), {
    duration: 0.45, timeSeconds: 0
  });
  for (let frame = 1; frame <= 180; frame += 1) swarm.update(frame / 60);
  assert.ok(Math.abs(swarm.positions[0] - 2) < 1e-5);
  assert.ok(Math.abs(swarm.renderPositions[0] - 2) < 0.03);
  assert.ok(Math.abs(swarm.renderPositions[1]) < 0.03);
  assert.ok(Math.abs(swarm.touchOffsets[0]) < 0.03);
});

test('touch impulse input rejects invalid geometry without mutating buffers', () => {
  const swarm = new ParticleSwarmController({
    members: [{ id: 'touch', template: makeTemplates().orb, count: 1 }],
    connection: { enabled: false }
  });
  const before = swarm.touchVelocities.slice();
  assert.equal(swarm.applyTouchImpulseAt({ x: NaN, y: 0, z: 0 }, 1, 1), 0);
  assert.equal(swarm.applyTouchImpulseAt({ x: 0, y: 0, z: 0 }, 0, 1), 0);
  assert.deepEqual(swarm.touchVelocities, before);
});


test('dynamic group registration appends stable particle indices and grows every simulation channel', () => {
  const templates = makeTemplates();
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: templates.orb, count: 2 }],
    formation: { type: 'line', spacing: 0.4 },
    breathing: { amplitude: 0.1, frequency: 0.5 }
  });
  const originalPositions = swarm.positions;
  const originalFirst = swarm.getParticle('orbs:0').position;
  swarm.setGroupFormation('orbs', { type: 'ring', radius: 1.5 }, {
    duration: 2, timeSeconds: 0
  });
  swarm.update(0.5);
  const beforeAppend = swarm.getParticle('orbs:0').position;
  const appended = swarm.addGroup({
    id: 'interface-glyphs',
    template: templates.orb,
    count: 3,
    formation: { type: 'grid', spacing: 0.2 }
  });

  assert.deepEqual(appended, {
    id: 'interface-glyphs',
    startIndex: 2,
    endIndex: 5,
    count: 3,
    particleIds: ['interface-glyphs:0', 'interface-glyphs:1', 'interface-glyphs:2']
  });
  assert.equal(swarm.count, 5);
  assert.notEqual(swarm.positions, originalPositions);
  assert.deepEqual(swarm.getParticle('orbs:0').position, beforeAppend);
  assert.equal(swarm.indexById.get('interface-glyphs:2'), 4);
  for (const name of [
    'targetPositions', 'positions', 'touchOffsets', 'touchVelocities',
    'renderPositions', 'scales', 'baseScales'
  ]) assert.equal(swarm[name].length, 15, name);
  for (const name of [
    'palettePhaseOffsets', 'breathPhaseOffsets', 'effectScaleMultiplier',
    'effectAlpha', 'effectEmission', 'effectPalettePhase',
    'effectRotationX', 'effectRotationY', 'effectRotationZ',
    'effectMorphAmount', 'effectTrailAmount'
  ]) assert.equal(swarm[name].length, 5, name);
  assert.ok(Array.from(swarm.renderPositions).every(Number.isFinite));
  assert.equal(swarm.getParticle('interface-glyphs:1').groupId, 'interface-glyphs');
});

test('dynamic group registration rejects duplicate IDs, invalid layouts and unsafe capacity growth', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'orbs', template: orb, count: 2 }]
  });
  assert.throws(() => swarm.addGroup({ id: 'orbs', template: orb, count: 1 }), /Duplicate swarm group/);
  assert.throws(() => swarm.addGroup({
    id: 'bad-layout', template: orb, count: 2,
    formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] }
  }), /exactly 2 positions/);
  assert.throws(() => swarm.addGroup({
    id: 'orbs', template: orb, count: 1
  }), /Duplicate swarm group/);
});


test('touch impulses can be scoped to one group in a shared population', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'stage', template: orb, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } },
      { id: 'interface', template: orb, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } }
    ],
    connection: { enabled: false }
  });
  const affected = swarm.applyTouchImpulseAt({ x: 0, y: 0, z: 0 }, 1, 5, { groupId: 'interface' });
  assert.equal(affected, 1);
  assert.equal(swarm.touchVelocities[1], 0);
  assert.notEqual(swarm.touchVelocities[4], 0);
});


test('touch impulses can exclude render groups with independent coordinate spaces', () => {
  const orb = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'organism', template: orb, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } },
      { id: 'interface-glyphs', template: orb, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } }
    ],
    connection: { enabled: false }
  });
  const affected = swarm.applyTouchImpulseAt(
    { x: 0, y: 0, z: 0 }, 1, 5, { excludeGroupIds: ['interface-glyphs'] }
  );
  assert.equal(affected, 1);
  assert.notEqual(swarm.touchVelocities[1], 0);
  assert.equal(swarm.touchVelocities[4], 0);
});

test('connection settings can be enabled on an existing shared population', () => {
  const swarm = new ParticleSwarmController({
    members: [{ id: 'interface', template: makeTemplates().orb, count: 1 }],
    connection: { enabled: false }
  });
  assert.equal(swarm.coordinator, null);
  assert.equal(swarm.setConnection({
    enabled: true, neighborRadius: 1.5, maxNeighbors: 4
  }), swarm);
  assert.ok(swarm.coordinator);
  assert.equal(swarm.connection.neighborRadius, 1.5);
  assert.equal(swarm.connection.maxNeighbors, 4);
  swarm.setConnection({ enabled: false });
  assert.equal(swarm.coordinator, null);
});


test('connection domains prevent links across interface and organism coordinate spaces', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'organism', template, count: 1, connectionDomain: 'world',
        formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } },
      { id: 'interface', template, count: 1, connectionDomain: 'interface',
        formation: { type: 'points', points: [{ x: 0.1, y: 0, z: 0 }] } }
    ],
    connection: { enabled: true, neighborRadius: 1, maxNeighbors: 4 }
  });
  const graph = swarm.coordinate();
  assert.equal(graph.edges.length, 0);
  assert.deepEqual(graph.neighbors.get('organism:0'), []);
  assert.deepEqual(graph.neighbors.get('interface:0'), []);
  assert.equal(graph.stats.particleCount, 2);
  assert.equal(swarm.setGroupConnectionDomain('interface', 'world'), swarm);
  const unified = swarm.coordinate();
  assert.equal(unified.edges.length, 1);
  assert.deepEqual(unified.neighbors.get('organism:0'), ['interface:0']);
});


test('retiring a group tombstones stable identities and never reuses its indices', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'keep', template, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } },
      { id: 'retire-me', template, count: 2, formation: { type: 'points', points: [{ x: 0.1, y: 0, z: 0 }, { x: 0.2, y: 0, z: 0 }] } }
    ],
    connection: { enabled: true, neighborRadius: 1, maxNeighbors: 4 }
  });
  const originalIndex = swarm.indexById.get('retire-me:0');
  assert.equal(swarm.coordinate().edges.length, 3);
  assert.equal(swarm.retireGroup('retire-me'), true);
  assert.equal(swarm.retireGroup('retire-me'), false);
  assert.equal(swarm.count, 3);
  assert.equal(swarm.activeCount, 1);
  assert.equal(swarm.indexById.get('retire-me:0'), originalIndex);
  assert.equal(swarm.getParticle('retire-me:0').retired, true);
  assert.equal(swarm.getParticle('keep:0').retired, false);
  assert.equal(swarm.coordinate().edges.length, 0);
  assert.equal(swarm.applyTouchImpulseAt({ x: 0.1, y: 0, z: 0 }, 1, 10, { groupId: 'retire-me' }), 0);
  assert.deepEqual(Array.from(swarm.scales.slice(originalIndex * 3, originalIndex * 3 + 3)), [0, 0, 0]);
  assert.throws(() => swarm.addGroup({ id: 'retire-me', template, count: 1 }), /Duplicate swarm group/);
  assert.throws(() => swarm.setGroupFormation('retire-me', { type: 'ring' }), /retired/);
  assert.throws(() => swarm.setGroupConnectionDomain('retire-me', 'world'), /retired/);
  const appended = swarm.addGroup({ id: 'replacement', template, count: 1 });
  assert.equal(appended.startIndex, 3);
  assert.equal(swarm.activeCount, 2);
  assert.equal(swarm.indexById.get('replacement:0'), 3);
  assert.throws(() => swarm.retireGroup('missing'), /Unknown swarm group/);
});

test('retired particles stay frozen while active particles continue transitions', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'live', template, count: 1, formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } },
      { id: 'old', template, count: 1, formation: { type: 'points', points: [{ x: 2, y: 0, z: 0 }] } }
    ],
    connection: { enabled: false }
  });
  swarm.retireGroup('old');
  const oldIndex = swarm.getParticle('old:0').index;
  const oldOffset = oldIndex * 3;
  const frozen = swarm.positions.slice(oldOffset, oldOffset + 3);
  swarm.setGroupFormationFromPoints('live', [{ x: 4, y: 0, z: 0 }], { duration: 1, timeSeconds: 0 });
  for (let time = 0.1; time <= 1; time += 0.1) swarm.update(time);
  assert.notEqual(swarm.getParticle('live:0').position.x, 0);
  assert.deepEqual(swarm.positions.slice(oldOffset, oldOffset + 3), frozen);
  assert.deepEqual(swarm.renderPositions.slice(oldOffset, oldOffset + 3), frozen);
});


test('living pulse persists for every shared group while idle, transitioning, and settled', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [
      { id: 'interface', template, count: 2,
        formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] } },
      { id: 'living-form', template, count: 2,
        formation: { type: 'points', points: [{ x: 0, y: 2, z: 0 }, { x: 1, y: 2, z: 0 }] } }
    ],
    breathing: { amplitude: 0.08, frequency: 0.42 },
    connection: { enabled: false }
  });

  const assertPulseAt = (timeSeconds) => {
    swarm.update(timeSeconds);
    for (const instance of swarm.instances) {
      if (instance.retired) continue;
      const offset = instance.index * 3;
      const phase = timeSeconds * swarm.breathing.frequency * Math.PI * 2
        + swarm.breathPhaseOffsets[instance.index];
      const expected = 1 + swarm.breathing.amplitude * Math.sin(phase);
      for (let axis = 0; axis < 3; axis += 1) {
        assert.ok(Math.abs(swarm.scales[offset + axis]
          - swarm.baseScales[offset + axis] * expected) < 1e-6);
      }
    }
  };

  assertPulseAt(0.25); // visible idle
  const idleScales = swarm.scales.slice();
  assertPulseAt(0.5);
  assert.notDeepEqual(swarm.scales, idleScales);

  swarm.setFormationFromPoints(new Float32Array([
    2, 0, 0, 3, 0, 0, 2, 2, 0, 3, 2, 0
  ]), { duration: 1, timeSeconds: 0.5 });
  assertPulseAt(0.75); // transition in progress
  assert.ok(swarm.transition);
  assert.ok(swarm.positions[0] > 0);
  assertPulseAt(1.5); // destination settled
  assert.equal(swarm.transition, null);
  assert.ok(Math.abs(swarm.positions[0] - 2) < 1e-5);
});

test('touch during a live formation transition deflects locally without stopping convergence', () => {
  const template = makeTemplates().orb;
  const swarm = new ParticleSwarmController({
    members: [{ id: 'living-form', template, count: 1,
      formation: { type: 'points', points: [{ x: 0, y: 0, z: 0 }] } }],
    connection: { enabled: false },
    breathing: { amplitude: 0.08, frequency: 0.42 }
  });

  swarm.setFormationFromPoints([{ x: 4, y: 0, z: 0 }], {
    duration: 1, timeSeconds: 0
  });
  swarm.update(0.4);
  const canonicalBeforeTouch = swarm.positions[0];
  assert.ok(canonicalBeforeTouch > 0 && canonicalBeforeTouch < 4);

  assert.equal(swarm.applyTouchImpulseAt({
    x: swarm.renderPositions[0],
    y: swarm.renderPositions[1],
    z: swarm.renderPositions[2]
  }, 1, 30), 1);

  swarm.update(0.42);
  assert.ok(swarm.transition, 'touch must not cancel the active formation transition');
  assert.ok(swarm.positions[0] > canonicalBeforeTouch,
    'canonical position must continue toward its destination');
  assert.ok(Math.hypot(
    swarm.renderPositions[0] - swarm.positions[0],
    swarm.renderPositions[1] - swarm.positions[1],
    swarm.renderPositions[2] - swarm.positions[2]
  ) > 0.05, 'rendered particle must be locally displaced from its canonical trajectory');

  const intermediate = swarm.positions[0];
  swarm.update(0.8);
  assert.ok(swarm.positions[0] > intermediate,
    'formation convergence must continue while touch recovery is active');
  swarm.update(1.2);
  assert.equal(swarm.transition, null);
  assert.ok(Math.abs(swarm.positions[0] - 4) < 1e-5);

  for (let frame = 1; frame <= 180; frame += 1) swarm.update(1.2 + frame / 60);
  assert.ok(Math.abs(swarm.renderPositions[0] - 4) < 0.03,
    'touch displacement must settle at the completed destination');
});
