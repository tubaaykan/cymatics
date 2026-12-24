import {random} from './presets.js';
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
 ctx.fillStyle=ctx.createPattern(texture(state.mode,state.surface),'repeat');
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
 const points=[];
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
  let col=colors[Math.floor(shade*colors.length)];
  if(iridescence&&shine<iridescence)col=rainbow[Math.floor(((x+y+Math.sin(x*.014)*68)/66+10)%rainbow.length)];
  ctx.fillStyle=col;
  ctx.globalAlpha=strength*(.46+shine*.51);
  const r=1+width*2.7;
  switch(material){
   case 'Colored pencil':case 'Graphite':{
    const dx=r*(material==='Graphite'?1.95:2.9),dy=dx*(material==='Graphite'&&shine>.6?.8:-.67);
    ctx.strokeStyle=col;ctx.lineWidth=material==='Graphite'?1.41:1.8;
    ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);ctx.stroke();break
   }
   case 'Wax crayon':case 'White chalk':
    ctx.fillRect(x,y,1+r*1.6,r+.9);ctx.fillRect(x-2,y+r,r,1);break;
   case 'Watercolor':
    ctx.globalAlpha=strength*.135;ctx.beginPath();ctx.arc(x,y,r*3.1,0,TAU);ctx.fill();
    if(shine>.73){ctx.strokeStyle=col;ctx.lineWidth=.85;ctx.stroke()}
    break;
   case 'Acrylic':case 'Poured acrylic':{
    const poured=material==='Poured acrylic';
    if(poured&&!iridescence)ctx.fillStyle=colors[Math.floor((n*3+.07*shade)%1*colors.length)];
    ctx.beginPath();ctx.ellipse(x,y,r*(poured?3.5:2.2),r*(poured?1.52:1),poured?Math.sin(n*28):.65,0,TAU);ctx.fill();
    if(shine>.82){ctx.fillStyle='#fffbef';ctx.fillRect(x-r,y-1,r*2,.95)}
    break
   }
   case 'Pastel':
    ctx.globalAlpha=strength*.24;ctx.fillRect(x-r,y-r,r*3.5,r*3.5);
    ctx.globalAlpha=strength*.72;ctx.fillRect(x,y,2,2);break;
   case 'Colored ink':
    ctx.beginPath();ctx.arc(x,y,r*1.1,0,TAU);ctx.fill();break;
   case 'Spray paint':
    ctx.fillRect(x,y,3.8,3.8);ctx.fillRect(x+(shade-.5)*52,y+(width-.5)*52,r,r);break;
   case 'Opal':
    ctx.beginPath();ctx.moveTo(x-2*r,y+r);ctx.lineTo(x+r*.68,y-r*2.4);ctx.lineTo(x+2*r,y+r*1.4);ctx.fill();
    if(shine>.62){ctx.strokeStyle='#fffbf2';ctx.lineWidth=1.3;ctx.stroke()}break;
   case 'Pearlescent pigment':
    if(!iridescence)ctx.fillStyle=colors[Math.floor(((Math.sin(n*37)+1)*.499)*colors.length)];
    ctx.beginPath();ctx.arc(x,y,r*1.7,0,TAU);ctx.fill();
    ctx.fillStyle='#fffef5';ctx.globalAlpha=strength*.88;
    ctx.beginPath();ctx.arc(x-.56*r,y-.5*r,r*.84,0,TAU);ctx.fill();break;
   default:{
    const radius=1.42+width*2.65;
    ctx.fillRect(x,y,radius,radius);
    if(shine>.93){ctx.fillStyle='#fff1cd';ctx.fillRect(x,y,radius*1.36,radius*.7)}
    if(material==='Neon'){ctx.globalAlpha=.22;ctx.fillRect(x-3,y-3,6,6)}
   }
  }
 }
 ctx.restore();ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);
 return {points};
}
