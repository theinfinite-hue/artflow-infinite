import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LivingForm} from '../src/visual/LivingForm.js';
function createMesh(){return{rotation:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},scale:{value:1,setScalar(v){this.value=v;}},traverse(fn){fn(this);}};}
test('LivingForm advances by supplied frame delta and owns mesh transforms',()=>{const m=createMesh(),f=new LivingForm({mesh:m});f.autonomy=1;f.mood=.2;const energy=f.energy;f.tick(.032,{bass:.1,mid:.2,high:.05},7.8);assert.equal(f.age,.032);assert.notEqual(m.rotation.x,0);assert.notEqual(m.rotation.y,0);assert.notEqual(m.scale.value,1);assert.ok(Number.isFinite(m.position.x)&&Number.isFinite(m.position.y));assert.ok(f.energy>0&&energy>0);});
test('live scene advances LivingForms once per frame with capped real delta',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(s,/this\.livingFormsByShapeId\?\.forEach\(\(form\) => form\.tick\(dt, bands, state\.pulse\)\)/);assert.equal((s.match(/form\.tick\(dt, bands, state\.pulse\)/g)||[]).length,1);assert.doesNotMatch(s,/tick\(0\.016|tick\(0\.25/);assert.match(s,/const dt = Math\.min\(this\.clock\.getDelta\(\), 0\.05\)/);});
test('starter, palette, drawing, and restored shapes share one registration path',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(s,/const restoreStatus = restoreLivingField\(visual\);[\s\S]{0,180}visual\.addShape\('metatron'\)/);assert.match(s,/visualEngine\.addShape = function\(type, savedRecord = null\)/);assert.match(s,/LivingForm\.fromJSON\(savedRecord, \(\) => entry\.mesh\)/);assert.match(s,/this\.registerLivingShape\?\.\(entry\);\s*this\.persistLivingField\?\.\(\)/);assert.match(s,/this\.unregisterLivingShape\?\.\(removed\)/);assert.match(s,/visualEngine\.livingFormsByShapeId\.set\(entry\.id, form\)/);});
test('mobile background transitions checkpoint the field',async()=>{const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(s,/document\.addEventListener\('visibilitychange',[\s\S]{0,150}document\.visibilityState === 'hidden'[\s\S]{0,80}saveLivingField\(\)/);assert.match(s,/window\.addEventListener\('pagehide', saveLivingField\)/);assert.match(s,/setInterval\(saveLivingField, 30000\)/);});
test('drawn organism paths survive LivingForm serialization and restoration',()=>{
 const points=[{x:0,y:0,z:0},{x:1,y:2,z:0},{x:2,y:0,z:1}];
 const mesh=createMesh(); mesh.position.set(1,2,3); mesh.rotation.set(.1,.2,.3);
 const form=new LivingForm({mesh}); form.id='org_drawing_roundtrip'; form.drawingPoints=points;
 const previousStorage=globalThis.localStorage;
 globalThis.localStorage={
  getItem(key){return key==='artflow-lang-org_drawing_roundtrip'?JSON.stringify({firstSpawn:{signal:'spinBurst',strength:.7,timesUsed:0,lastUsed:0,inventedAt:1700000000000}}):null;},
  setItem(){}
 };
 try {
  const restored=LivingForm.fromJSON(form.toJSON(),()=>createMesh());
  assert.deepEqual(restored.drawingPoints,points);
  assert.deepEqual(restored.mesh.position,{x:1,y:2,z:3,set:restored.mesh.position.set});
  assert.deepEqual({x:restored.mesh.rotation.x,y:restored.mesh.rotation.y,z:restored.mesh.rotation.z},{x:.1,y:.2,z:.3});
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
