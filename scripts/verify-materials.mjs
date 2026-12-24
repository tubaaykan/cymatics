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
