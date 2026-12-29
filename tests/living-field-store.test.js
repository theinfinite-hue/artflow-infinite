import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeLivingField,encodeLivingField,readLivingField,writeLivingField,LIVING_FIELD_KEYS} from '../src/visual/LivingFieldStore.js';
function record(o={}){return{id:'org_42_test',type:'drawing',born:1700000000000,age:12.5,energy:.7,mood:-.2,memory:Array(16).fill(.1),lineage:[],color1:'#37e5ef',color2:'#f04a9a',baseScale:1,autonomy:.35,position:{x:1,y:-2,z:.5},rotation:{x:.1,y:.2,z:.3},...o};}
function memoryStorage(initial={}){const values=new Map(Object.entries(initial));return{getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),values};}
test('codec round-trips drawn organisms and stable identity',()=>{const r=record(),d=decodeLivingField(encodeLivingField([r],'2026-12-28T00:00:00.000Z'));assert.equal(d.forms[0].id,r.id);assert.equal(d.forms[0].type,'drawing');assert.deepEqual(d.forms[0].position,r.position);assert.deepEqual(d.forms[0].rotation,r.rotation);});
test('all existing palette shape types are accepted',()=>{
 const types=['metatron','flower','icosahedron','torus','merkabah','hypercube','sphere','box','octahedron','particles','drawing'];
 assert.equal(decodeLivingField(encodeLivingField(types.map((type,i)=>record({id:'org_'+i+'_type',type})))).forms.length,types.length);
});
test('drawing geometry is retained in the snapshot',()=>{
 const points=[{x:0,y:0,z:0},{x:1,y:2,z:0},{x:2,y:0,z:1}];
 assert.deepEqual(decodeLivingField(encodeLivingField([record({drawingPoints:points})])).forms[0].drawingPoints,points);
 assert.throws(()=>encodeLivingField([record({drawingPoints:[{x:0,y:0,z:0}]})]),/invalid drawing geometry/);
});
test('legacy v1 snapshots remain readable',()=>{const d=decodeLivingField(JSON.stringify({schema:'artflow-organism-field-v1',forms:[record()]}));assert.equal(d.schema,'artflow-organism-field-v2');});
test('rejects unsupported types, malformed positions, and duplicate identities',()=>{assert.throws(()=>encodeLivingField([record({type:'unknown'})]),/unsupported shape type/);assert.throws(()=>encodeLivingField([record({position:{x:1,y:NaN,z:2}})]),/invalid position/);assert.throws(()=>encodeLivingField([record({rotation:{x:0,y:Infinity,z:0}})]),/invalid rotation/);assert.throws(()=>encodeLivingField([record({memory:[]})]),/invalid memory/);assert.throws(()=>encodeLivingField([record(),record()]),/Duplicate LivingForm identity/);});
test('backs up previous valid snapshot before replacing primary',()=>{const s=memoryStorage(),a=record(),b=record({id:'org_43_next'});assert.equal(writeLivingField([a],s).ok,true);assert.equal(writeLivingField([b],s).ok,true);assert.equal(decodeLivingField(s.getItem(LIVING_FIELD_KEYS.backup)).forms[0].id,a.id);assert.equal(decodeLivingField(s.getItem(LIVING_FIELD_KEYS.primary)).forms[0].id,b.id);});
test('recovers corrupt primary from last valid backup',()=>{const s=memoryStorage({[LIVING_FIELD_KEYS.primary]:'{not-json',[LIVING_FIELD_KEYS.backup]:encodeLivingField([record()])});const r=readLivingField(s);assert.equal(r.status,'recovered');assert.equal(r.data.forms[0].id,'org_42_test');});
test('reports blocked storage as unavailable instead of treating it as corrupt',()=>{
 const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 assert.equal(readLivingField(blocked).status,'unavailable');
 assert.equal(writeLivingField([record()],blocked).ok,false);
});
test('does not truncate fields or replace primary when backup write fails',()=>{const s=memoryStorage();assert.equal(writeLivingField([record()],s).ok,true);const before=s.getItem(LIVING_FIELD_KEYS.primary);const broken={getItem:s.getItem.bind(s),setItem(k,v){if(k===LIVING_FIELD_KEYS.backup)throw Error('quota');s.setItem(k,v);}};assert.equal(writeLivingField([record({id:'org_44_new'})],broken).ok,false);assert.equal(s.getItem(LIVING_FIELD_KEYS.primary),before);const many=Array.from({length:501},(_,i)=>record({id:'org_'+i+'_many'}));assert.equal(decodeLivingField(encodeLivingField(many)).forms.length,501);});
