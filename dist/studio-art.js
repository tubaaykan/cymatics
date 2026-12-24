import {livePigment} from './raster.js';
import {texture} from './art.js';
import {random,modes} from './presets.js';
import {artworkField} from './composition.js';
import {shownFrequency} from './frequencies.js';
import {figureIndex} from './cymavis.js';

const GRID=168,STEP=936/GRID,SIZE=1000;
const profiles=new WeakMap(),outlines=new Map();
const levels=[0,.036,.078,.134,.21,.31,.43,.57,.72];
const paths=n=>Array.from({length:n},()=>new Path2D());

function profile(clip){
 if(!profiles.has(clip))profiles.set(clip,Math.sqrt(clip.frames.reduce((sum,f)=>sum+f[0]**2,0)/clip.frames.length));
 return profiles.get(clip)
}

// March the unmodified signed plate. Each stroke follows a real iso-level.
// Grain offsets describe the width of deposited pigment, not a second wave.
function contour(values,level,bundle,detail,rng){
 const pitch=GRID+1,coords=new Float64Array(8);
 const {filament,powder,scatter,glints}=bundle;
 for(let row=0;row<GRID;row++)for(let col=0;col<GRID;col++){
  const i=row*pitch+col;
  const a=values[i]-level,b=values[i+1]-level,c=values[i+pitch+1]-level,d=values[i+pitch]-level;
  if((a>=0&&b>=0&&c>=0&&d>=0)||(a<0&&b<0&&c<0&&d<0))continue;
  const x=32+col*STEP,y=32+row*STEP;
  let idx=0;
  if((a>=0)!==(b>=0)){coords[idx++]=x+STEP*a/(a-b);coords[idx++]=y}
  if((b>=0)!==(c>=0)){coords[idx++]=x+STEP;coords[idx++]=y+STEP*b/(b-c)}
  if((c>=0)!==(d>=0)){coords[idx++]=x+STEP-STEP*c/(c-d);coords[idx++]=y+STEP}
  if((d>=0)!==(a>=0)){coords[idx++]=x;coords[idx++]=y+STEP-STEP*d/(d-a)}
  const first=idx===8&&(a+b+c+d>=0)!==(a>=0)?2:0;
  for(let k=first;k<idx;k+=4){
   const x0=coords[k],y0=coords[k+1],x1=coords[(k+2)%idx],y1=coords[(k+3)%idx];
   const vx=x1-x0,vy=y1-y0,len=Math.sqrt(vx*vx+vy*vy);
   if(len<.001)continue;
   filament.moveTo(x0,y0);filament.lineTo(x1,y1);
   const main=detail===0;
   const flakes=Math.round(len*(main?4.2:detail===1?1.12:detail<5?.45:.14));
   for(let j=0;j<flakes;j++){
    const t=rng(),px=x0+vx*t,py=y0+vy*t,grain=rng();
    // Distribute along the local normal with a narrow core and sparser shoulders.
    const delta=(rng()-.5)*(main?2+16*rng()**2:2+detail*.6);
    const sx=px+delta*vy/len,sy=py-delta*vx/len;
    const r=(.35+grain*grain*(main?1.9:1.05));
    const bucket=Math.floor(rng()*4);
    powder[bucket].rect(sx-r*.5,sy-r*.5,r,r*(.58+rng()*.62));
    if(!main)continue;
    if(grain>.984)glints.push([sx,sy,r,rng()]);
    if(rng()<.72){
     const reach=2+rng()**2*53,angle=rng()*Math.PI*2;
     const radius=.45+1.4*rng()**3;
     scatter[bucket].rect(px+Math.cos(angle)*reach,py+Math.sin(angle)*reach,radius,radius);
    }
   }
  }
 }
}
function geometry(clip,hz){
 const index=clip.mix?.field||figureIndex(hz);
 if(outlines.has(index))return outlines.get(index);
 const field=artworkField(clip,hz,GRID,true);
 const stack=levels.map((level,detail)=>{
  const layer={filament:new Path2D(),powder:paths(4),scatter:paths(4),glints:[]};
  const rng=random((figureIndex(hz)+1)*7301+detail);
  contour(field,level,layer,detail,rng);
  if(level)contour(field,-level,layer,detail,rng);
  return layer
 });
 if(outlines.size>=6)outlines.delete(outlines.keys().next().value);
 outlines.set(index,stack);
 return stack
}

function pigment(ctx,state,phase){
 const colors=state.colors;
 if(colors.length===1)return colors[0];
 const ink=ctx.createLinearGradient(98+phase,80,900,930-phase);
 colors.forEach((v,i)=>ink.addColorStop(i/(colors.length-1),v));
 return ink
}

function gild(ctx,state,phase){
 if(state.palette==='Custom palette'||!['Gold','Silver','Copper'].includes(state.material))return pigment(ctx,state,phase);
 const map={
 Gold:['#9c652c','#e9bb6c','#ffebb1','#dba85a','#fff2c1','#b57932','#f2ca78','#ffdda1','#ad733a'],
 Silver:['#9dabad','#f3f5f8','#dee6ed','#8c9cab','#fffdfa','#7d8c99','#b0c2cf','#dfecf3','#93a3b4'],
 Copper:['#893c1c','#db7c48','#ffdbb4','#d4874e','#ffefc9','#ad562b','#d58d58','#ffd1ae','#ad623e']
 };
 const colors=map[state.material],gold=ctx.createLinearGradient(106+phase,90,850,890-phase);
 colors.forEach((v,i)=>gold.addColorStop(i/(colors.length-1),i===3?state.colors[0]:v));
 return gold
}
function vignette(ctx,color){
 const v=ctx.createRadialGradient(500,500,0,500,500,625);
 v.addColorStop(.48,color+'00');v.addColorStop(.68,color+'11');
 v.addColorStop(.82,color+'99');v.addColorStop(1,color+'ff');
 ctx.fillStyle=v;ctx.globalAlpha=1;ctx.fillRect(0,0,SIZE,SIZE);
 const fade=ctx.createLinearGradient(0,0,0,SIZE);
 fade.addColorStop(0,color);fade.addColorStop(.03,color+'ee');fade.addColorStop(.08,color+'00');
 fade.addColorStop(.92,color+'00');fade.addColorStop(.97,color+'ee');fade.addColorStop(1,color);
 ctx.fillStyle=fade;ctx.fillRect(0,0,SIZE,SIZE);
 ctx.translate(1000,0);ctx.rotate(Math.PI*.5);ctx.fillRect(0,0,SIZE,SIZE)
}

export function renderStudio(canvas,clip,state,time,whole){
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),scale=canvas.width/SIZE;
 ctx.save();ctx.setTransform(scale,0,0,scale,0,0);
 ctx.fillStyle=ctx.createPattern(texture(state.mode,state.surface),'repeat');
 ctx.fillRect(0,0,SIZE,SIZE);
 const rms=profile(clip),hz=shownFrequency(clip,time,whole);
 if(!hz||rms<1e-5){ctx.restore();return}
 const frame=clip.frames[Math.min(clip.frames.length-1,Math.floor(time*clip.fps))];
 const energy=Math.min(1,(whole?rms:frame[0])/(rms*1.6));
 if(!whole||state.mode!=='NYX'||!['Gold','Silver','Copper'].includes(state.material)){
  ctx.restore();return livePigment(canvas,state,hz,energy,time,clip,whole)
 }
 const weight=Math.min(1,.16+state.strength*.011)*(.84+.16*energy);
 const stack=geometry(clip,hz),name=state.material;
 const fx=(state.effectStrength??85)*.01;
 const glow=state.fx.has('Glow')?fx:0;
 const ink=gild(ctx,state,0),base=pigment(ctx,state,0);
 const peak=state.palette==='Custom palette'?state.colors.at(-1):({Gold:'#fff3c8',Silver:'#f1f8ff',Copper:'#ffdcbd'}[name]||ink);
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=base;
 for(const [width,alpha] of [[55,.036],[28,.07],[11,.14]]){
  ctx.globalAlpha=weight*alpha*(1+1.6*glow);ctx.lineWidth=width*(.72+energy*.46);
  ctx.stroke(stack[0].filament)
 }
 const opacities=[1,.85,.67,.5,.36,.25,.22,.17,.12];
 for(let i=stack.length-1;i>=0;i--){
  const {filament,powder}=stack[i],opacity=weight*opacities[i];
  ctx.globalAlpha=opacity*(i===0?.85:.75);ctx.strokeStyle=ink;
  ctx.lineWidth=i===0?2.1:i===1?1.4:1.04;
  ctx.stroke(filament);
  for(let j=0;j<4;j++){
   ctx.fillStyle=j===3?peak:j===0?base:ink;
   ctx.globalAlpha=Math.min(1,(.25+j*.25)*weight*(i===0?1:i<3?.85:.6));
   ctx.fill(powder[j])
  }
 }
 const {scatter,glints}=stack[0];
 if(state.fx.has('Particles'))for(let i=0;i<4;i++){
  ctx.fillStyle=i===3?peak:base;ctx.globalAlpha=weight*fx*(.19+i*.17);
  ctx.fill(scatter[i])
 }
 for(const [x,y,size,n] of glints){
  ctx.globalAlpha=weight*(.65+.34*Math.cos(n*95));
  ctx.fillStyle=peak;
  const r=size*1.2;
  if(state.fx.has('Scratches'))ctx.fillRect(x,y,.8,r*8*fx);
  else ctx.fillRect(x,y,r,r);
 }
 vignette(ctx,modes[state.mode].background[state.surface]);
 ctx.restore();
 return artworkField(clip,hz,GRID,true);
}
