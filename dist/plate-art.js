import {medium} from './media.js';
import {random,stockColor} from './presets.js';
import {texture} from './art.js';

const grainStyles=new Map();
function grains(count){
 if(!grainStyles.has(count)){
  if(grainStyles.size>3)grainStyles.clear();
  const rng=random(80341);
  grainStyles.set(count,Array.from({length:count},()=>[rng(),rng(),rng()]));
 }
 return grainStyles.get(count);
}
const TAU=Math.PI*2;
const haloCache=new Map();
function halo(color){
 if(haloCache.has(color))return haloCache.get(color);
 const c=typeof document==='undefined'?new OffscreenCanvas(80,80):document.createElement('canvas');
 c.width=c.height=80;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(40,40,0,40,40,40);
 g.addColorStop(0,'#ffffff');g.addColorStop(.10,color);g.addColorStop(.36,color+'55');g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.fillRect(0,0,80,80);
 if(haloCache.size>24)haloCache.clear();
 haloCache.set(color,c);return c;
}
const rainbow=['#007dde','#30daba','#ffe877','#fe568c','#843adc','#0088db'];
export function renderPlate(canvas,clip,state,time,whole){
 const ctx=canvas.getContext('2d');
 const size=canvas.width,margin=43,span=1000-2*margin;
 const {fps,frames}=clip,count=whole?clip.settled.length/2:clip.count;
 const snapshots=whole?clip.settled:clip.snapshots;
 const dark=state.mode==='NYX',material=state.material;
 const colors=state.colors,strength=state.strength/100,styles=grains(count);
 ctx.setTransform(size/1000,0,0,size/1000,0,0);
 ctx.globalAlpha=1;
 ctx.fillStyle=ctx.createPattern(texture(state.mode,state.surface,stockColor(state)),'repeat');
 ctx.fillRect(0,0,1000,1000);
 ctx.strokeStyle=dark?'#bfb4a251':'#685b4a3f';
 ctx.lineWidth=1;
 ctx.strokeRect(margin-1,margin-1,span+2,span+2);
 ctx.save();
 ctx.beginPath();ctx.rect(margin,margin,span,span);ctx.clip();
 if(whole&&!clip.wholeHz){ctx.restore();return}
 const frame=whole?0:Math.min(frames.length-1,Math.max(0,time*fps));
 const low=Math.floor(frame),high=whole?low:Math.min(frames.length-1,low+1),t=frame-low;
 const power=(state.effectStrength??85)/100;
 const dry=state.fx.has('Dry brush')?power:0;
 const iridescence=state.fx.has('Iridescence')?power:0;
 const points=[],scan=medium(material);
 const neon=material==='Neon';
 if(neon)ctx.globalCompositeOperation='screen';
 // Long songs store fewer positions per frame. Render visible clusters
 // around those measured positions without allocating more snapshots.
 const total=Math.max(count,9500),sprout=random(9823);
 for(let i=0;i<total;i++){
  const [shade,width,shine]=styles[i%count],j=(i%count)*2;
  const a=low*count*2+j,b=high*count*2+j;
  const x=margin+(snapshots[a]+(snapshots[b]-snapshots[a])*t)*span/65535+(i<count?0:(sprout()-.5)*12);
  const y=margin+(snapshots[a+1]+(snapshots[b+1]-snapshots[a+1])*t)*span/65535+(i<count?0:(sprout()-.5)*12);
  if(i%4===0)points.push(x,y);
  if(dry&&(shine<.36*dry||Math.sin((x*.46+y)/4)>.98-.59*dry))continue;
  const n=(x+y)/2000;
  const k=4*((Math.floor(y*1.024)*1024)+Math.floor(x*1.024));
  const spec=scan?scan[k+1]/255:shine;
  const band=Math.max(0,Math.min(.99999,n+.08*(shade-.5)+.058*Math.sin((x-y)*.015)));
  let col=colors[Math.floor((neon||scan?band:shade)*colors.length)];
  if(iridescence&&shine<iridescence)col=rainbow[Math.floor(((x+y+Math.sin(x*.014)*68)/66+10)%rainbow.length)];
  ctx.fillStyle=col;
  ctx.globalAlpha=strength*(.46+shine*.51);
  const r=1+width*2.7;
  switch(material){
   case 'Neon':{
    const w=4.2*r+4;
    ctx.globalAlpha=strength*.38;ctx.drawImage(halo(col),x-w,y-w,2*w,2*w);
    ctx.globalAlpha=strength*.89;
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    if(shine>.52){ctx.fillStyle='#fffbfe';ctx.beginPath();ctx.arc(x,y,r*.54,0,TAU);ctx.fill()}
    break
   }
   case 'Colored pencil':case 'Graphite':{
    const dx=r*(material==='Graphite'?1.95:2.9),dy=dx*(material==='Graphite'&&shine>.6?.8:-.67);
    ctx.strokeStyle=col;ctx.lineWidth=material==='Graphite'?1.41:1.8;
    ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);ctx.stroke();break
   }
   case 'Wax crayon':case 'White chalk':
    ctx.fillRect(x,y,1+r*1.6,r+.9);ctx.fillRect(x-2,y+r,r,1);break;
   case 'Watercolor':
    ctx.globalAlpha=strength*(.066+.21*(1-spec));ctx.beginPath();ctx.arc(x,y,r*3.1,0,TAU);ctx.fill();
    if(shine>.73){ctx.strokeStyle=col;ctx.lineWidth=.85;ctx.stroke()}
    break;
   case 'Acrylic':case 'Poured acrylic':{
    const poured=material==='Poured acrylic';
    if(poured&&!iridescence)ctx.fillStyle=colors[Math.floor((band+.5*spec)%1*colors.length)];
    ctx.beginPath();ctx.ellipse(x,y,r*(poured?3.5:2.2),r*(poured?1.52:1),poured?Math.sin(n*28):.65,0,TAU);ctx.fill();
    if(spec>(poured?.66:.9)){ctx.fillStyle='#fffbef';ctx.fillRect(x-r,y-1,r*2,.95)}
    break
   }
   case 'Pastel':
    ctx.globalAlpha=strength*.24;ctx.fillRect(x-r,y-r,r*3.5,r*3.5);
    ctx.globalAlpha=strength*.72;ctx.fillRect(x,y,2,2);break;
   case 'Colored ink':
    ctx.beginPath();ctx.arc(x,y,r*1.1,0,TAU);ctx.fill();break;
   case 'Spray paint':
    ctx.beginPath();ctx.arc(x,y,r*.95,0,TAU);ctx.fill();
    ctx.globalAlpha=strength*.62;
    ctx.beginPath();ctx.arc(x+(shade-.5)*82,y+(width-.5)*82,.4+r*.55,0,TAU);ctx.fill();break;
   case 'Opal':{
    if(scan&&state.palette!=='Custom palette'&&!iridescence){
     const glow=1.1*(.75+.48*shine);
     ctx.fillStyle='rgb('+[0,1,2].map(a=>Math.min(255,scan[k+a]*glow|0)).join(',')+')';
    }
    ctx.globalAlpha=strength*.77;ctx.beginPath();
    ctx.ellipse(x,y,r*2.35,r*1.6,-.6,0,TAU);ctx.fill();
    if(shine>.84){ctx.globalAlpha=strength*.9;ctx.fillStyle='#fffef6';ctx.fillRect(x-r*.5,y-r,r*1.3,1)}
    break
   }
   case 'Pearlescent pigment':
    if(!iridescence)ctx.fillStyle=colors[Math.floor(((Math.sin(n*27)+1)*.499)*colors.length)];
    ctx.globalAlpha=strength*.66;ctx.beginPath();ctx.ellipse(x,y,r*2.6,r*1.12,-.63,0,TAU);ctx.fill();
    ctx.fillStyle='#fffaf6';ctx.globalAlpha=strength*spec**3;
    ctx.beginPath();ctx.ellipse(x-.56*r,y-.5*r,r*2.1,r*.91,-.63,0,TAU);ctx.fill();break;
   default:{
    const radius=1.42+width*2.65;
    ctx.fillRect(x,y,radius,radius);
    if(shine>.93){ctx.fillStyle='#fff1cd';ctx.fillRect(x,y,radius*1.36,radius*.7)}
   }
  }
 }
 ctx.restore();ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);
 return {points};
}
