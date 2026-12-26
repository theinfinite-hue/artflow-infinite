const clamp=(v,a,b,f=0)=>{const n=Number(v);return Number.isFinite(n)?Math.max(a,Math.min(b,n)):f};
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function normalizeAudioBands(b={}){return{bass:clamp(b?.bass,0,1),mid:clamp(b?.mid,0,1),high:clamp(b?.high,0,1)}}
function signalState(form){
 const s=form.expressionState ||= {};
 s.spinBoost=clamp(s.spinBoost??form._spinBoost,0,8);s.tremor=clamp(s.tremor??form._tremor,0,1);
 s.orbitTime=finite(s.orbitTime??form._orbitT);s.orbitAmplitude=clamp(s.orbitAmplitude??form._orbitAmp,0,.5);
 s.driftX=clamp(s.driftX,-1,1);s.driftY=clamp(s.driftY,-1,1);
 s.scalePulse=s.scalePulse&&typeof s.scalePulse==='object'?s.scalePulse:{elapsed:1,duration:.38,amplitude:0};
 s.heartbeat=s.heartbeat&&typeof s.heartbeat==='object'?s.heartbeat:{elapsed:1,amplitude:0};
 s.moodScale=clamp(s.moodScale??1,.75,1.25,1);return s;
}
/** Domain-only update. Never reads or writes the renderer projection. */
export function advanceLivingState(form,dt,bands={},pulseHz=7.8,{cultivate=false,maxDelta=.05}={}){
 if(!form||typeof form!=='object')throw new TypeError('LivingForm required');
 const d=clamp(dt,0,maxDelta),a=normalizeAudioBands(bands),s=signalState(form);
 form.age=Math.max(0,finite(form.age)+d);
 const energy=finite(form.energy,.55),target=clamp(.35+a.bass*.5+Math.sin(form.age*.07)*.08,0,1.2,.35);
 form.energy=clamp(energy+(target-energy)*Math.min(1,d*2.4),0,1.2,.55);
 form.mood=clamp(finite(form.mood)+(a.mid-.3)*d*.6,-1,1);
 if(form.memory?.length){const i=Math.floor(form.age*.1)%form.memory.length,k=Math.pow(.98,d*60);form.memory[i]=clamp(finite(form.memory[i])*k+form.energy*(1-k),0,1)}
 s.spinBoost*=Math.pow(.96,d*60);s.tremor*=Math.pow(.94,d*60);s.orbitTime+=d*2.2;s.orbitAmplitude*=Math.pow(.985,d*60);s.driftX*=Math.pow(.985,d*60);s.driftY*=Math.pow(.985,d*60);
 s.scalePulse.elapsed=Math.min(s.scalePulse.duration||.38,finite(s.scalePulse.elapsed)+d);s.heartbeat.elapsed=Math.min(.54,finite(s.heartbeat.elapsed)+d);
 if(cultivate)form.energy=clamp(form.energy+d*.004*clamp(form.autonomy,0,1),0,1.2);
 form._spinBoost=s.spinBoost;form._tremor=s.tremor;form._orbitT=s.orbitTime;form._orbitAmp=s.orbitAmplitude;return d;
}
export function getLivingExpression(form,{dt=0,bands={},globalPulse=7.8,reducedMotion=false}={}){
 const s=signalState(form),a=normalizeAudioBands(bands),age=Math.max(0,finite(form.age)),energy=clamp(form.energy,0,1.2,.5),mood=clamp(form.mood,-1,1),auto=clamp(form.autonomy,0,1),d=clamp(dt,0,.05);
 const p=s.scalePulse,pp=p.duration>0?clamp(p.elapsed/p.duration,0,1):1;
 const ps=reducedMotion?1:1+clamp(p.amplitude,0,.5)*Math.sin(Math.PI*pp)*(1-smooth(pp));
 const bt=finite(s.heartbeat.elapsed),be=bt<.28?Math.sin(Math.PI*bt/.28):bt>=.32&&bt<.54?Math.sin(Math.PI*(bt-.32)/.22)*.65:0;
 const bs=reducedMotion?1:1+clamp(s.heartbeat.amplitude,0,.5)*Math.max(0,be);
 const breathe=reducedMotion?1:1+Math.sin(age*clamp(globalPulse,0,20,7.8)*.5)*.04*energy+a.bass*.12,natural=reducedMotion?0:auto*(.4+energy);
 return{scale:clamp(breathe*ps*bs*s.moodScale,.75,1.8,1),rotation:{x:reducedMotion?0:d*(.02+a.high*.05)*natural,y:reducedMotion?0:d*(.04+mood*.03+a.mid*.1)*natural+(reducedMotion?0:s.spinBoost*d),z:reducedMotion?0:s.tremor*.025*Math.sin(age*71)+Math.sin(age*.11+mood)*.12*energy},position:{x:reducedMotion?0:clamp(s.driftX+Math.cos(s.orbitTime)*s.orbitAmplitude*.12+Math.sin(age*.03+String(form.id||'').length)*.0015*natural,-.5,.5),y:reducedMotion?0:clamp(s.driftY+Math.sin(s.orbitTime)*s.orbitAmplitude*.12+Math.cos(age*.025)*.0012*natural,-.5,.5),z:0}};
}
export function composeLivingTransform(base={},legacy={},expression={}){
 const bp=base.position||{},br=base.rotation||{},lp=legacy.position||{},lr=legacy.rotation||{},ep=expression.position||{},er=expression.rotation||{};
 const axis=(...v)=>clamp(v.reduce((n,x)=>n+finite(x),0),-1e4,1e4);
 return{scale:clamp(finite(base.scale,1)*finite(legacy.scale,1)*finite(expression.scale,1),.05,20,1),position:{x:axis(bp.x,lp.x,ep.x),y:axis(bp.y,lp.y,ep.y),z:axis(bp.z,lp.z,ep.z)},rotation:{x:axis(br.x,lr.x,er.x),y:axis(br.y,lr.y,er.y),z:axis(br.z,lr.z,er.z)}};
}
/** Kinetic PrivateLanguage adapter: expression state only, no mesh access. */
export function applyLivingSignal(form,name,intensity){
 if(!form)return false;const s=signalState(form),v=clamp(intensity,.15,1,.15);
 switch(name){
 case'scalePulse':s.scalePulse={elapsed:0,duration:.38,amplitude:.4*v};return true;
 case'scaleHold':form.baseScale=clamp(finite(form.baseScale,1)*(1+.22*(v>.5?1:-.7)),.2,3);return true;
 case'spinBurst':s.spinBoost=clamp(s.spinBoost+3.2*v,0,8);return true;
 case'tremor':s.tremor=Math.max(s.tremor,v);return true;
 case'drift':{const seed=(String(form.id||'org').charCodeAt(5)||3)*.9;s.driftX=clamp(s.driftX+Math.cos(seed)*.18*v,-.5,.5);s.driftY=clamp(s.driftY+Math.sin(seed)*.18*v,-.5,.5);return true}
 case'orbit':s.orbitTime=0;s.orbitAmplitude=Math.max(s.orbitAmplitude,.12*v);return true;
 case'heartbeat':s.heartbeat={elapsed:0,amplitude:.28*v};return true;
 case'gentleDriftGlow':s.driftX=clamp(s.driftX+.08*v,-.5,.5);return true;
 case'moodWarm':s.moodScale=clamp(1+.08*v,.75,1.25);return true;
 case'moodCool':s.moodScale=clamp(1-.06*v,.75,1.25);return true;
 default:return false;
 }
}
