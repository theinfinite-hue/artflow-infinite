import test from 'node:test';
import assert from 'node:assert/strict';
import { LivingForm } from '../src/visual/LivingForm.js';
import { composeVisualTransform } from '../src/visual/transformComposer.js';

test('LivingForm tick is renderer-neutral and bounds frame inputs', () => {
  const writes = [];
  const mesh = { rotation:{x:.1,y:.2,z:.3}, position:{x:2,y:-1,z:.5}, scale:{setScalar(v){writes.push(v);}} };
  const form = new LivingForm({mesh});
  const before = JSON.stringify({rotation:mesh.rotation,position:mesh.position});
  const expression = form.tick(4,{bass:9,mid:-2,high:.5},7.8);
  assert.equal(form.age,.05);
  assert.equal(JSON.stringify({rotation:mesh.rotation,position:mesh.position}),before);
  assert.deepEqual(writes,[]);
  assert.ok(expression.scaleMultiplier>=.75 && expression.scaleMultiplier<=1.35);
});

test('transform composer combines scales and never mutates source transforms', () => {
  const rotation={x:.1,y:.2,z:.3}, position={x:1,y:2,z:3};
  const result=composeVisualTransform({baseScale:2,audioScale:1.1,organismScale:1.05,rotation,rotationDelta:{x:.01,y:.02,z:.03},rotationZ:.4,position,positionDelta:{x:.1,y:-.2,z:0}});
  assert.ok(Math.abs(result.scale-2.31)<1e-12);
  assert.ok(Math.abs(result.rotation.z-.43)<1e-12);
  assert.deepEqual(result.position,{x:1.1,y:1.8,z:3});
  assert.deepEqual(rotation,{x:.1,y:.2,z:.3});
  assert.deepEqual(position,{x:1,y:2,z:3});
});
