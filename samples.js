import {livePigment} from './raster.js';
import {decorate} from './effects.js';

// A shared reference tone makes the effect swatches directly comparable.
// Choose the crop with the strongest change from uncoated pigment, so even
// a single small glint or an irregular band of leaf is visible on a phone.
const cache=new Map();
const side=352;
function reference(state,effect){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=side;
 const look={...state,fx:new Set(effect?[effect]:[]),strength:78,effectStrength:90};
 const field=livePigment(canvas,look,528,.8,0);
 decorate(canvas,look,field,0);
 const colors=canvas.getContext('2d').getImageData(0,0,side,side).data;
 return {canvas,colors};
}
export function sampleEffect(state,effect){
 const key=[state.palette,state.mode,state.surface,state.stocks?.[state.surface],state.material,...state.colors].join('/');
 if(!cache.has(key)){
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  cache.set(key,{base:reference(state).colors,tiles:new Map()});
 }
 const {base,tiles}=cache.get(key);
 if(tiles.has(effect))return tiles.get(effect);
 const {canvas,colors}=reference(state,effect),tile=document.createElement('canvas');
 tile.width=178;tile.height=122;
 let best=-1,x=0,y=0;
 for(let left=14;left+tile.width<side-10;left+=24)for(let top=14;top+tile.height<side-10;top+=24){
  let score=0;
  for(let i=top;i<top+tile.height;i+=3)for(let j=left;j<left+tile.width;j+=3){
   const k=(i*side+j)*4;
   score+=Math.abs(base[k]-colors[k])+Math.abs(base[k+1]-colors[k+1])+Math.abs(base[k+2]-colors[k+2]);
  }
  if(score>best){best=score;x=left;y=top}
 }
 tile.getContext('2d').drawImage(canvas,-x,-y);
 tile.setAttribute('aria-hidden','true');
 tiles.set(effect,tile);
 return tile
}
