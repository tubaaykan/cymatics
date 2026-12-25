import {stockColor,isMetal} from './presets.js';
// A small CPU rasterizer shared by live playback and the 3D mesh.
// The grid, pigments and camera are independent of output resolution.
import {artworkField} from './composition.js';
import {pigment,ramp} from './pigments.js';
import {texture} from './art.js';

const frames=new WeakMap(),tiles=new WeakMap();
export function buffer(canvas,state){
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const size=canvas.width;
 let image=frames.get(canvas);
 if(image?.width!==size){
  image=ctx.createImageData(size,size);
  if(size<=2000)frames.set(canvas,image);
 }
 const paper=texture(state.mode,state.surface,stockColor(state));
 if(!tiles.has(paper))tiles.set(paper,paper.getContext('2d').getImageData(0,0,160,160).data);
 const bg=tiles.get(paper),pixels=image.data;
 const ink=ramp(state.colors);
 const coords=new Uint16Array(size);
 for(let i=0;i<size;i++)coords[i]=Math.floor(i*1000/size)%160;
 return {image,ctx,size,bg,pixels,ink,coords};
}
const D=4096,table=new Float32Array(D),md=new Float32Array(D);
const levels=[0,.036,.078,.134,.21,.31,.43,.57,.72];
const strength=[.88,.5,.34,.28,.2,.17,.14,.12,.08];
for(let i=0;i<D;i++){
 const a=i/(D-1);
 md[i]=Math.exp(-a*16);
 table[i]=.34*md[i]+.13*Math.exp(-a*4);
 for(let j=0;j<levels.length;j++)table[i]+=strength[j]*Math.exp(-(((a-levels[j])/(j===0?.013:.006))**2));
}
function hash(n){
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 return (n^(n>>>16))>>>0
}
function coordinate(size,steps){
 const out=new Float32Array(size),ix=new Uint16Array(size),fade=new Float32Array(size),pos=new Float32Array(size);
 for(let x=0;x<size;x++){
  const p=(x+.5)/size;
  const u=Math.max(0,Math.min(steps-.0001,(p-.032)*steps/.936));
  ix[x]=Math.floor(u);out[x]=u-ix[x];
  fade[x]=Math.min(1,Math.max(0,(Math.min(p,1-p)-.025)*18));
  pos[x]=(p-.5)**2;
 }
 return {out,ix,fade,pos}
}
// Differentiate on the grid, then interpolate the derivative itself. A
// per-cell derivative produces visible steps in the halo of a narrow tube.
const derivatives=new WeakMap();
function normals(field,steps){
 if(derivatives.has(field))return derivatives.get(field);
 const pitch=steps+1,dx=new Float32Array(field.length),dy=new Float32Array(field.length);
 for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
  const i=y*pitch+x;
  dx[i]=x===0?field[i+1]-field[i]:x===steps?field[i]-field[i-1]:(field[i+1]-field[i-1])*.5;
  dy[i]=y===0?field[i+pitch]-field[i]:y===steps?field[i]-field[i-pitch]:(field[i+pitch]-field[i-pitch])*.5;
 }
 const result={dx,dy};
 derivatives.set(field,result);
 return result;
}
function blend(a,i,b,u,v){
 const top=a[i]+u*(a[i+1]-a[i]);
 return top+v*(a[b]+u*(a[b+1]-a[b])-top);
}
export function livePigment(canvas,state,hz,energy,time,clip=null,whole=false){
 const painted=!isMetal(state);
 const {ctx,size,image,pixels:p,ink,bg,coords}=buffer(canvas,state);
 const inked=painted?pigment(state,ink):null;
 const steps=168,field=artworkField(clip,hz,steps,whole),{out,ix,fade,pos}=coordinate(size,steps);
 const grad=painted&&['Neon','Spray paint','Acrylic','Opal'].includes(state.material)?normals(field,steps):null;
 const amount=(state.effectStrength??85)/100;
 const spray=state.fx.has('Particles');
 const glow=state.fx.has('Glow');
 const scratches=state.fx.has('Scratches');
 const strength=(.12+state.strength*.011)*(.68+.32*energy);
 const shift=Math.sin(time*2)*.035,motion=Math.floor(time*5);
 const scale=1000/size;
 for(let y=0;y<size;y++){
  const v=out[y],start=ix[y]*(steps+1),paper=coords[y]*160;
  const gy=Math.floor(y*scale*(scratches?.35:1))*2048;
  for(let x=0;x<size;x++){
   const j=(y*size+x)*4,k=(paper+coords[x])*4;
   const weight=fade[y]*fade[x]*Math.max(0,Math.min(1,1.96-5.8*(pos[y]+pos[x])));
   const i=start+ix[x],u=out[x],b=i+steps+1;
   const a=field[i]+u*(field[i+1]-field[i]);
   const value=a+v*(field[b]+u*(field[b+1]-field[b])-a);
   if(inked){
    let slope=.014,incidence=0;
    if(grad){
     const dx=blend(grad.dx,i,b,u,v),dy=blend(grad.dy,i,b,u,v);
     const length=Math.sqrt(dx*dx+dy*dy)+.0001;
     slope=length*steps/936;incidence=(dx*.5+dy*.86)/length;
    }
    inked(p,j,bg,k,(x+.5)/size,(y+.5)/size,value,weight*(whole?1:.73+.27*energy),1,0,slope,incidence);
    continue
   }
   const f=Math.min(D-1,Math.floor(Math.abs(value)*D));
   const noise=hash(gy+Math.floor(x*scale));
   const grain=(noise&1023)/1023,shade=((noise>>>10)&1023)/1023;
   const dense=md[f];
   let opacity=table[f]*(.28+1.02*grain);

   if(glow)opacity+=dense*.65*amount;
   if(spray&&grain>.953&&shade<(dense+.07))opacity+=(shade+.28)*amount;
   opacity=Math.min(1,opacity*strength*weight);
   const accent=grain>.955;
   const shimmer=((noise>>>20)+motion*73)%512;
   const light=.85+shade*.51+(accent?shimmer*.001:0);
   const q=3*Math.floor(Math.min(1,Math.max(0,(x*.52+y*.48)/size+shift))*1023);
   p[j]=bg[k]*(1-opacity)+ink[q]*light*opacity;
   p[j+1]=bg[k+1]*(1-opacity)+ink[q+1]*light*opacity;
   p[j+2]=bg[k+2]*(1-opacity)+ink[q+2]*light*opacity;
   p[j+3]=255;
  }
 }
 ctx.putImageData(image,0,0);
 return field;
}
