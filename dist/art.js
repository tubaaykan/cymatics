import {modes,random} from './presets.js';
const TAU=2*Math.PI, sin=Math.sin,cos=Math.cos;
const textures=new Map();
export function texture(mode,index){
 const key=mode+index;if(textures.has(key))return textures.get(key);
 const tile=document.createElement('canvas');tile.width=tile.height=160;const ctx=tile.getContext('2d'),rng=random(827+index);
 ctx.fillStyle=modes[mode].background[index];ctx.fillRect(0,0,160,160);
 const name=modes[mode].surface[index].toLowerCase(),weave=/linen|canvas/.test(name),smooth=/smooth/.test(name);
 for(let i=0;i<4000;i++){ctx.fillStyle=rng()>.47?'#ffffff':'#000000';ctx.globalAlpha=rng()*(smooth?.013:.038);ctx.fillRect(rng()*160,rng()*160,rng()*(weave?2:3)+.4,.5+rng());}
 if(weave){for(let i=0;i<160;i+=3){ctx.globalAlpha=.08;ctx.fillStyle='#000';ctx.fillRect(i,0,.8,160);ctx.fillStyle='#fff';ctx.fillRect(0,i,160,.8)}}
 textures.set(key,tile);return tile;
}
