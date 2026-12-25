import {modes,random} from './presets.js';

const textures=new Map();
export function texture(mode,index,color=modes[mode].background[index]){
 const key=mode+index+color;
 if(textures.has(key))return textures.get(key);
 const tile=typeof document==='undefined'?new OffscreenCanvas(160,160):document.createElement('canvas');
 tile.width=tile.height=160;
 const ctx=tile.getContext('2d'),rng=random(827+index);
 ctx.fillStyle=color;ctx.fillRect(0,0,160,160);
 const name=modes[mode].surface[index].toLowerCase(),weave=/linen|canvas/.test(name),smooth=/smooth/.test(name);
 const press=/watercolor|textured/.test(name);
 // Pits in cold-pressed paper have paired light and shadow edges. Retint
 // the stock without changing the registered grain underneath a wash.
 if(press){
  for(let i=0;i<1950;i++){
   const x=rng()*160,y=rng()*160,w=1+2.7*rng();
   ctx.globalAlpha=.018+.06*rng();
   ctx.fillStyle='#000';ctx.fillRect(x,y,w,1.44);
   ctx.fillStyle='#fff';ctx.fillRect(x+.44,y+1.3,w,1.25);
  }
 }
 for(let i=0;i<4000;i++){
  ctx.fillStyle=rng()>.47?'#ffffff':'#000000';
  ctx.globalAlpha=rng()*(smooth?.013:.038);
  ctx.fillRect(rng()*160,rng()*160,rng()*(weave?2:3)+.4,.5+rng());
 }
 if(weave)for(let i=0;i<160;i+=3){
  ctx.globalAlpha=.08;
  ctx.fillStyle='#000';ctx.fillRect(i,0,.8,160);
  ctx.fillStyle='#fff';ctx.fillRect(0,i,160,.8);
 }
 if(textures.size>=24)textures.delete(textures.keys().next().value);
 textures.set(key,tile);return tile;
}
