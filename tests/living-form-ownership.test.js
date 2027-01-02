import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LivingForm} from '../src/visual/LivingForm.js';
function createMesh(){return{rotation:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},scale:{value:1,setScalar(v){this.value=v;}},traverse(fn){fn(this);}};}
test('LivingForm advances domain state without mutating its mesh', () => {
  const mesh = createMesh();
  const form = new LivingForm({ mesh });
  const initialRotation = { ...mesh.rotation };
  const initialPosition = { ...mesh.position };
  const initialScale = mesh.scale.value;
  const expression = form.tick(0.032, { bass: 0.1, mid: 0.2, high: 0.05 }, 7.8);
  assert.equal(form.age, 0.032);
  assert.deepEqual(mesh.rotation, initialRotation);
  assert.deepEqual(mesh.position, initialPosition);
  assert.equal(mesh.scale.value, initialScale);
  assert.ok(Number.isFinite(expression.scaleMultiplier));
  assert.ok(Number.isFinite(expression.rotationDelta.x));
  assert.ok(Number.isFinite(expression.positionDelta.x));
  assert.ok(form.energy > 0);
});

test('VisualEngine applies restored position and rotation during LivingForm registration', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('visualEngine.registerLivingShape =');
  const end = source.indexOf('visualEngine.unregisterLivingShape =', start);
  const registration = source.slice(start, end);
  assert.match(registration, /if \(form\.restoreTransform\?\.position\)/);
  assert.match(registration, /entry\.mesh\.position\.set\(position\.x, position\.y, position\.z\)/);
  assert.match(registration, /entry\.mesh\.rotation\.set\(rotation\.x, rotation\.y, rotation\.z\)/);
  assert.match(registration, /form\.restoreTransform = null/);
});

test('VisualEngine composes each LivingForm once with bounded frame delta', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /const expression = form\?\.tick\(dt, bands, state\.pulse\)/);
  assert.equal((source.match(/form\?\.tick\(dt, bands, state\.pulse\)/g) || []).length, 1);
  assert.match(source, /composeVisualTransform\(\{/);
  assert.match(source, /mesh\.scale\.setScalar\(transform\.scale\)/);
  assert.match(source, /mesh\.rotation\.set\(transform\.rotation\.x/);
  assert.match(source, /mesh\.position\.set\(transform\.position\.x/);
  assert.doesNotMatch(source, /tick\(0\.016|tick\(0\.25/);
  assert.match(source, /const dt = Math\.min\(this\.clock\.getDelta\(\), 0\.05\)/);
});

test('starter, palette, drawing, and restored shapes share one registration path',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(s,/const restoreStatus = restoreLivingField\(visual\);[\s\S]{0,180}visual\.addShape\('metatron'\)/);assert.match(s,/visualEngine\.addShape = function\(type, savedRecord = null\)/);assert.match(s,/LivingForm\.fromJSON\(savedRecord, \(\) => entry\.mesh\)/);assert.match(s,/this\.registerLivingShape\?\.\(entry\);\s*this\.persistLivingField\?\.\(\)/);assert.match(s,/this\.unregisterLivingShape\?\.\(removed\)/);assert.match(s,/visualEngine\.livingFormsByShapeId\.set\(entry\.id, form\)/);});
test('mobile background transitions checkpoint the field',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(s,/document\.addEventListener\('visibilitychange',[\s\S]{0,150}document\.visibilityState === 'hidden'[\s\S]{0,80}saveLivingField\(\)/);assert.match(s,/window\.addEventListener\('pagehide', saveLivingField\)/);assert.match(s,/setInterval\(saveLivingField, 30000\)/);});
test('drawn organism paths and restore transforms survive serialization without LivingForm mesh writes',()=>{
 const points=[{x:0,y:0,z:0},{x:1,y:2,z:0},{x:2,y:0,z:1}];
 const mesh=createMesh(); mesh.position.set(1,2,3); mesh.rotation.set(.1,.2,.3);
 const form=new LivingForm({mesh}); form.id='org_drawing_roundtrip'; form.drawingPoints=points;
 const previousStorage=globalThis.localStorage;
 globalThis.localStorage={
  getItem(key){return key==='artflow-lang-org_drawing_roundtrip'?JSON.stringify({firstSpawn:{signal:'spinBurst',strength:.7,timesUsed:0,lastUsed:0,inventedAt:1700000000000}}):null;},
  setItem(){}
 };
 try {
  const restoredMesh=createMesh();
  const restored=LivingForm.fromJSON(form.toJSON(),()=>restoredMesh);
  assert.deepEqual(restored.drawingPoints,points);
  assert.deepEqual(restored.restoreTransform,{position:{x:1,y:2,z:3},rotation:{x:.1,y:.2,z:.3}});
  assert.deepEqual(restored.mesh.position,{x:0,y:0,z:0,set:restored.mesh.position.set});
  assert.deepEqual({x:restored.mesh.rotation.x,y:restored.mesh.rotation.y,z:restored.mesh.rotation.z},{x:0,y:0,z:0});
  assert.equal(restored.id,form.id);
 } finally {
  if(previousStorage===undefined) delete globalThis.localStorage;
  else globalThis.localStorage=previousStorage;
 }
});
test('drawing restoration rebuilds tube geometry instead of a fallback primitive',async()=>{
 const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(s,/function createDrawingMesh\(points, color, brightness\)/);
 assert.match(s,/createDrawingMesh\(savedRecord\.drawingPoints, c1, state\.brightness\)/);
 assert.match(s,/drawingPoints: this\.drawingPoints\.map/);
});
test('Cultivate has no competing simulation or autosave timer',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');const t=s.slice(s.indexOf('function toggleCultivate()'),s.indexOf('function restoreLivingField('));assert.doesNotMatch(t,/\.tick\(|setInterval|clearInterval/);});
