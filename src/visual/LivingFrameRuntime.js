import{advanceLivingState,composeLivingTransform,getLivingExpression,normalizeAudioBands}from'./LivingExpression.js';
const n=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f,clamp=(v,a,b,f=0)=>Math.max(a,Math.min(b,n(v,f)));
export function captureBaseTransform(mesh){if(!mesh)throw new TypeError('mesh required');return{scale:n(mesh.scale?.x,1),position:{x:n(mesh.position?.x),y:n(mesh.position?.y),z:n(mesh.position?.z)},rotation:{x:n(mesh.rotation?.x),y:n(mesh.rotation?.y),z:n(mesh.rotation?.z)}}}
/** Single frame owner. Each LivingForm advances once; each shape receives one transform write. */
export function composeVisualFrame({shapes=[],forms=[],dt=0,elapsedTime=0,bands={},pulseHz=7.8,visualMode='hybrid',rotation=.45,depth=.5,bassMap=.7,midMap=.6,highMap=.35,cultivate=false,reducedMotion=false,applyTransform}={}){
 if(typeof applyTransform!=='function')throw new TypeError('applyTransform callback required');
 const d=clamp(dt,0,.05),a=normalizeAudioBands(bands),byId=new Map(forms.map(f=>[f.id,f]));
 const active=visualMode!=='independent'&&!reducedMotion,pulse=visualMode==='audio'||reducedMotion?0:Math.sin(elapsedTime*Math.PI*2*clamp(pulseHz,0,20,7.8)),expand=active?a.bass*clamp(bassMap,0,1):0;
 let livingUpdates=0,writes=0;
 shapes.forEach((entry,i)=>{
  const base=entry.baseTransform||captureBaseTransform(entry.mesh);entry.baseTransform||=base;entry.legacyRotation||={x:0,y:0};
  const form=entry.livingId?byId.get(entry.livingId):null;if(form){advanceLivingState(form,d,a,pulseHz,{cultivate});livingUpdates++}
  const legacy={scale:1+expand*.45+pulse*.03*clamp(depth,0,1),rotation:{x:0,y:0,z:0}};
  if(!reducedMotion){entry.legacyRotation.y+=d*(.06+a.mid*clamp(midMap,0,1)*.7)*clamp(rotation,0,1)*(i%2?1:-.85);entry.legacyRotation.x+=d*(.03+a.high*clamp(highMap,0,1)*.35);legacy.rotation.x=entry.legacyRotation.x;legacy.rotation.y=entry.legacyRotation.y;legacy.rotation.z=Math.sin(elapsedTime*.11+i)*.1*clamp(depth,0,1)-base.rotation.z}
  let expression={scale:1,position:{},rotation:{}};
  if(form){expression=getLivingExpression(form,{dt:d,bands:a,globalPulse:pulseHz,reducedMotion});const original=n(entry.baseScale,base.scale)||1;expression.scale*=clamp(n(form.baseScale,original)/original,.2,3,1)}
  applyTransform(entry,composeLivingTransform(base,legacy,expression));writes++;
 });
 return{delta:d,livingUpdates,writes,bands:a};
}

/** Register one organism against its live shape projection without duplicates. */
export function registerLivingForm(forms, entry, form) {
 if (!Array.isArray(forms) || !entry?.mesh || !form) return null;
 const existing = forms.find((item) => item.id === form.id);
 if (existing) {
  entry.livingId = existing.id;
  return existing;
 }
 form.mesh = entry.mesh;
 if (!Number.isFinite(form.baseScale) || form.baseScale <= 0) {
  form.baseScale = Number(entry.baseScale) || Number(entry.mesh.scale?.x) || 1;
 }
 entry.baseTransform ||= captureBaseTransform(entry.mesh);
 entry.livingId = form.id;
 forms.push(form);
 return form;
}

/** Remove the organism/projection association while preserving the caller's array identity. */
export function removeLivingForm(forms, entry) {
 if (!Array.isArray(forms) || !entry?.livingId) return false;
 const index = forms.findIndex((form) => form.id === entry.livingId);
 if (index >= 0) forms.splice(index, 1);
 entry.livingId = null;
 return index >= 0;
}

/** Dispose a deleted mesh projection and unregister its LivingForm exactly once. */
export function disposeLivingEntry({ forms = [], entry, root } = {}) {
 if (!entry?.mesh || entry.disposed) return false;
 entry.disposed = true;
 root?.remove(entry.mesh);
 removeLivingForm(forms, entry);
 const geometries = new Set();
 const materials = new Set();
 entry.mesh.traverse((object) => {
  if (object.geometry) geometries.add(object.geometry);
  if (object.material) {
   for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
    if (material) materials.add(material);
   }
  }
 });
 geometries.forEach((geometry) => geometry.dispose?.());
 materials.forEach((material) => material.dispose?.());
 return true;
}
