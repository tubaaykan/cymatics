import assert from 'node:assert/strict';
import {modes} from '../dist/presets.js';
import {livePigment} from '../dist/raster.js';
import {renderRelief} from '../dist/relief.js';
const ctx={
 fillRect(){},
 createImageData(n){return {width:n,data:new Uint8ClampedArray(n*n*4)}},
 getImageData(){return {data:new Uint8ClampedArray(160*160*4).fill(243)}},
 putImageData(img){this.frame=img.data.slice()}
};
const canvas={width:400,getContext:()=>ctx};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const clip={tone:528,frames:[[.25]],fps:1};
const distance=(a,b)=>{
 let delta=0;
 for(let j=0;j<a.length;j++)delta+=Math.abs(a[j]-b[j]);
 return delta/(a.length*.75)
};
for(const mode of ['GAIA','IRIS'])for(const engine of ['studio','relief']){
 const definition=modes[mode],seen=[];
 const state={mode,fx:new Set(),surface:0,colors:['#803457','#226088','#cd564b'],strength:75,effectStrength:85,yaw:-.42,tilt:.84};
 let closest=255,pair;
 for(const material of Object.keys(definition.materials)){
  state.material=material;
  const draw=()=>engine==='studio'?livePigment(canvas,state,528,.8,.5):renderRelief(canvas,clip,state,0,true);
  draw();
  const frame=ctx.frame;
  for(const [prev,img] of seen){
   const delta=distance(frame,img);
   if(delta<closest){closest=delta;pair=[material,prev]}
  }
  seen.push([material,frame]);
  for(const effect of ['Dry brush','Pigment pooling','Iridescence'].filter(f=>definition.effects.includes(f))){
   state.fx.add(effect);draw();
   assert(distance(frame,ctx.frame)>1,material+' / '+effect);
   state.fx.delete(effect)
  }
 }
 console.log(mode,engine,'Smallest mean RGB change at fixed colors',closest.toFixed(2),pair);
 assert(closest>(engine==='studio'?9:2));
}

// Exercise the actual single-channel choices, metal guards, paper stock,
// and a neon cross section. A saturated rim must fall off into a wider glow.
const {isMetal,stockColor}=await import('../dist/presets.js');
const {pigment,ramp}=await import('../dist/pigments.js');
const {texture}=await import('../dist/art.js');
for(const [mode,definition] of Object.entries(modes)){
 for(const material of Object.keys(definition.materials)){
  assert.equal(isMetal({mode,material}),['Gold','Silver','Copper'].includes(material));
 }
 const natural=stockColor({mode,surface:0});
 assert.equal(natural,definition.background[0]);
 assert.equal(stockColor({mode,surface:0,stocks:{0:'#ffffff'}}),'#ffffff');
 assert.equal(stockColor({mode,surface:1,stocks:{0:'#000000'}}),definition.background[1]);
 assert.notEqual(texture(mode,0,natural),texture(mode,0,'#000000'));
}
const look={mode:'NYX',material:'Neon',strength:85,fx:new Set(),colors:['#ff0088']};
const line=pigment(look,ramp(look.colors));
const sample=(f,slope)=>{
 const p=new Uint8ClampedArray(4);
 line(p,0,[0,0,0,255],0,.5,.5,f,1,1,0,slope);
 return [...p];
};
const core=sample(0,.01),rim=sample(.067,.01),halo=sample(.19,.01),far=sample(.85,.01);
assert(core[0]>225&&core[1]>200&&core[2]>225);
assert(rim[0]>200&&rim[1]<40&&rim[2]>90);
assert(halo[0]>far[0]*2&&halo[0]<rim[0]);
assert.deepEqual(sample(.067,.01),sample(.067,.01));
console.log('Metal locks, paper colors and luminous neon cross section passed');
