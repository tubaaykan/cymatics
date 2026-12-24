import assert from 'node:assert/strict';
import {modes} from '../dist/presets.js';
import {renderRelief,releaseRelief} from '../dist/relief.js';
import {livePigment} from '../dist/raster.js';

// Exercise the real pixel loops with a neutral paper sample and a memory
// canvas. No browser or drawing libraries are required for these checks.
const pixels=n=>new Uint8ClampedArray(n*n*4);
const ctx={
 fillRect(){},
 createImageData(n){return {width:n,data:pixels(n)}},
 getImageData(){return {data:pixels(160).fill(64)}},
 putImageData(img){this.frame=img.data.slice()}
};
const canvas={width:192,getContext:()=>ctx};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const clip={tone:528,frames:[[.25]],fps:1};
function checkFrame(){
 const image=ctx.frame;
 assert.equal(image.length,canvas.width**2*4);
 let marked=0;
 for(let i=0;i<image.length;i+=4){
  assert.equal(image[i+3],255);
  if(image[i]!==64||image[i+1]!==64||image[i+2]!==64)marked++;
 }
 assert(marked>canvas.width**2/100);
 return image
}
for(const [mode,definition] of Object.entries(modes)){
 const look={mode,material:Object.keys(definition.materials)[0],fx:new Set(),surface:0,
  colors:definition.colors,strength:75,yaw:-.42,tilt:.84};
 livePigment(canvas,look,528,.8,.5);
 const front=checkFrame();
 livePigment(canvas,look,528,.8,.5);
 assert.deepEqual(ctx.frame,front,'Paused frame changed');
 livePigment(canvas,look,963,.8,.5);
 assert(!front.every((v,i)=>ctx.frame[i]===v),'Frequency did not change contours');
 renderRelief(canvas,clip,look,0,true);
 const initial=checkFrame();
 renderRelief(canvas,clip,{...look,yaw:1.55},0,true);
 assert(!initial.every((v,i)=>ctx.frame[i]===v),'Camera did not turn');
 releaseRelief();
 renderRelief(canvas,clip,look,0,true);
 assert.deepEqual(ctx.frame,initial,'Reset camera did not restore relief');
 for (const material of Object.keys(definition.materials)){
  const single={...look,colors:['#852594'],fx:new Set(definition.effects),material};
  livePigment(canvas,single,440,1,1);
  checkFrame();
  renderRelief(canvas,clip,single,0,false);
  checkFrame();
 }
 releaseRelief();
 console.log(mode,'passed live pigment, 3D camera, materials and single-color palette checks');
}
