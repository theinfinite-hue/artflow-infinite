const PRIMARY_KEY='artflow-living-field', BACKUP_KEY='artflow-living-field-backup';
const SCHEMA='artflow-organism-field-v2', LEGACY_SCHEMA='artflow-organism-field-v1';
const VALID_TYPES=new Set(['metatron','flower','icosahedron','torus','merkabah','hypercube','sphere','box','octahedron','particles','drawing']);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function validateRecord(r,i){
 const fail=s=>{throw new TypeError(`Living Field record ${i}: ${s}`);};
 if(!r||typeof r!=='object'||Array.isArray(r))fail('expected an object');
 if(typeof r.id!=='string'||!r.id.trim()||r.id.length>200)fail('invalid identity');
 if(!VALID_TYPES.has(r.type))fail('unsupported shape type');
 if(!finite(r.born)||r.born<=0)fail('invalid birth timestamp');
 if(r.age!==undefined&&(!finite(r.age)||r.age<0))fail('invalid age');
 if(r.energy!==undefined&&(!finite(r.energy)||r.energy<0||r.energy>2))fail('invalid energy');
 if(r.mood!==undefined&&(!finite(r.mood)||r.mood< -1||r.mood>1))fail('invalid mood');
 if(r.baseScale!==undefined&&(!finite(r.baseScale)||r.baseScale<=0||r.baseScale>100))fail('invalid base scale');
 if(r.autonomy!==undefined&&(!finite(r.autonomy)||r.autonomy<0||r.autonomy>1))fail('invalid autonomy');
 if(r.memory!==undefined&&(!Array.isArray(r.memory)||r.memory.length<1||r.memory.length>256||!r.memory.every(finite)))fail('invalid memory');
 if(r.lineage!==undefined&&(!Array.isArray(r.lineage)||r.lineage.length>1000))fail('invalid lineage');
 for(const k of ['color1','color2'])if(r[k]!==undefined&&(typeof r[k]!=='string'||r[k].length>64))fail('invalid '+k);
 if(r.position!==undefined&&r.position!==null){const p=r.position;if(!p||!finite(p.x)||!finite(p.y)||!finite(p.z))fail('invalid position');}
 if(r.rotation!==undefined&&r.rotation!==null){const v=r.rotation;if(!v||!finite(v.x)||!finite(v.y)||!finite(v.z))fail('invalid rotation');}
 if(r.drawingPoints!==undefined&&r.drawingPoints!==null){
  if(r.type!=='drawing'||!Array.isArray(r.drawingPoints)||r.drawingPoints.length<3||r.drawingPoints.length>4096)fail('invalid drawing geometry');
  if(!r.drawingPoints.every(p=>p&&finite(p.x)&&finite(p.y)&&finite(p.z)))fail('invalid drawing point');
 }
 return r;
}
export function decodeLivingField(raw){
 const p=typeof raw==='string'?JSON.parse(raw):raw;
 if(!p||typeof p!=='object'||Array.isArray(p))throw new TypeError('Invalid Living Field snapshot');
 if(p.schema!==SCHEMA&&p.schema!==LEGACY_SCHEMA)throw new TypeError('Unsupported Living Field schema');
 if(!Array.isArray(p.forms))throw new TypeError('Living Field forms must be an array');
 const ids=new Set(),forms=p.forms.map((r,i)=>{validateRecord(r,i);if(ids.has(r.id))throw new TypeError('Duplicate LivingForm identity: '+r.id);ids.add(r.id);return r;});
 return {schema:SCHEMA,savedAt:typeof p.savedAt==='string'?p.savedAt:null,forms};
}
export function encodeLivingField(forms,savedAt=new Date().toISOString()){
 if(!Array.isArray(forms))throw new TypeError('Living Field forms must be an array');
 const ids=new Set(),validated=forms.map((r,i)=>{validateRecord(r,i);if(ids.has(r.id))throw new TypeError('Duplicate LivingForm identity: '+r.id);ids.add(r.id);return r;});
 return JSON.stringify({schema:SCHEMA,savedAt,forms:validated});
}
function readKey(storage,key){
 let raw;
 try { raw=storage.getItem(key); }
 catch(error) { return {status:'unavailable',error}; }
 if(raw===null) return {status:'missing'};
 try { return {status:'ok',data:decodeLivingField(raw),raw}; }
 catch(error) { return {status:'corrupt',error}; }
}
export function readLivingField(storage){
 if(!storage||typeof storage.getItem!=='function')return{status:'unavailable'};
 const primary=readKey(storage,PRIMARY_KEY);
 if(primary.status==='ok')return{status:'ok',data:primary.data};
 const backup=readKey(storage,BACKUP_KEY);
 if(backup.status==='ok')return{status:'recovered',data:backup.data,error:primary.error};
 if(primary.status==='missing'&&backup.status==='missing')return{status:'missing'};
 if(primary.status==='unavailable'||backup.status==='unavailable')return{status:'unavailable',error:primary.error||backup.error};
 return{status:'corrupt',error:primary.error||backup.error};
}
export function writeLivingField(forms,storage){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function')return{ok:false,error:new Error('Local storage is unavailable')};
 try{
  const next=encodeLivingField(forms),current=readKey(storage,PRIMARY_KEY);
  if(current.status==='unavailable')return{ok:false,error:current.error};
  if(current.status==='ok')storage.setItem(BACKUP_KEY,current.raw);
  storage.setItem(PRIMARY_KEY,next);
  return{ok:true,bytes:next.length};
 }catch(error){return{ok:false,error};}
}
export const LIVING_FIELD_KEYS=Object.freeze({primary:PRIMARY_KEY,backup:BACKUP_KEY});
