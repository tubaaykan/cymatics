// Final marks are anchored to the deposited grains, the visible mesh, or
// zero crossings on the current plate. Export uses these same coordinates.
import {random} from './presets.js';
const paths=new WeakMap(),tau=2*Math.PI;
function contours(field){
 if(paths.has(field))return paths.get(field);
 const pitch=Math.sqrt(field.length),last=pitch-1,pts=[];
 for(let y=2;y<last-2;y++)for(let x=2;x<last-2;x++){
  const i=y*pitch+x,v=field[i];
  for(const a of [1,pitch]){
   const w=field[i+a];
   if((v<0)===(w<0))continue;
   const t=v/(v-w),u=(x+(a===1?t:0))/last,b=(y+(a===1?0:t))/last;
   if((u-.5)**2+(b-.5)**2<.285)pts.push(32+936*u,32+936*b);
  }
 }
 paths.set(field,pts);return pts;
}
function visible({field,xy,size,depth}){
 const pts=[];
 for(let i=0;i<field.length;i++){
  if(Math.abs(field[i])>.15)continue;
  const x=xy[3*i],y=xy[3*i+1],z=xy[3*i+2];
  if(depth[(y|0)*size+(x|0)]-z>.003)continue;
  pts.push(x*1000/size,y*1000/size);
 }
 return pts;
}
function tint(col,factor){
 return '#'+col.slice(1).match(/../g).map(s=>Math.min(255,parseInt(s,16)*factor|0).toString(16).padStart(2,'0')).join('');
}
function cloud(ctx,x,y,r,color,strength){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(.4,color+'84');g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.globalAlpha=strength;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function flecks(ctx,points,swatches,intensity,mist){
 const rng=random(mist?4482:561);
 const groups=Math.round((mist?115:185)*intensity);
 const dots=Array.from(swatches,()=>new Path2D());
 const count=mist?64:26;
 for(let a=0;a<groups;a++){
  const j=2*Math.floor(rng()*points.length/2),x=points[j],y=points[j+1];
  const color=Math.floor(rng()*swatches.length),angle=rng()*tau;
  const spread=mist?32+rng()*108:18+rng()*48;
  const reach=mist?spread*.52:spread*.26;
  const ax=x+Math.sin(angle)*reach,ay=y+Math.cos(angle)*reach;
  if(mist)cloud(ctx,ax,ay,spread*.77,swatches[color],.33*intensity);
  for(let i=0;i<count;i++){
   const theta=rng()*tau,dist=spread*rng()**1.25;
   const px=ax+dist*Math.cos(theta),py=ay+dist*Math.sin(theta);
   const r=(mist?.75+rng()**4*4.8:.68+rng()**3*3.1)*(.55+.55*intensity);
   const path=dots[color];
   path.moveTo(px+r,py);path.arc(px,py,r,0,tau);
  }
 }
 for(let i=0;i<dots.length;i++){
  ctx.fillStyle=swatches[i];ctx.globalAlpha=Math.min(1,.27+.58*intensity);ctx.fill(dots[i]);
 }
}
function gold(ctx,points,power){
 const rng=random(80391);
 for(let i=0;i<Math.floor(85*power)+3;i++){
  const j=2*Math.floor(rng()*points.length/2),x=points[j],y=points[j+1];
  const scale=(.65+power*.54)*(8+25*rng());
  const foil=ctx.createLinearGradient(x-scale,y+scale,x+scale,y-scale);
  for(const [n,c] of ['#915219','#ffd869','#fff4b1','#b9710e','#f7bc32','#fff4a8','#a85b0c'].entries())foil.addColorStop(n/6,c);
  ctx.fillStyle=foil;ctx.strokeStyle='#935418';ctx.lineWidth=.68;
  for(let chip=0;chip<16;chip++){
   const dx=x+(rng()-.5)*scale*2.4,dy=y+(rng()-.5)*scale*2.4;
   const len=chip===0?scale*.82:scale*(.065+rng()**2*.46),a=rng()*tau;
   ctx.beginPath();
   for(let v=0;v<8;v++){
    const angle=a+v*tau/8,r=len*(.40+rng()*.87);
    ctx.lineTo(dx+Math.cos(angle)*r,dy+Math.sin(angle)*r*.83);
   }
   ctx.closePath();ctx.globalAlpha=.52+.45*power;ctx.stroke();ctx.fill();
   if(len>5){
    ctx.globalAlpha=.7*power;ctx.fillStyle=rng()>.45?'#fffbd9':'#a75e00';
    ctx.beginPath();ctx.moveTo(dx-len*.5,dy);ctx.lineTo(dx,dy-len*.44);
    ctx.lineTo(dx+len*.66,dy+len*.2);ctx.fill();ctx.fillStyle=foil;
   }
  }
 }
}
function sparkle(ctx,points,power,phase){
 const rng=random(120);
 for(let i=0;i<Math.floor(66*power)+3;i++){
  const j=2*Math.floor(rng()*points.length/2),x=points[j]+(rng()-.5)*66,y=points[j+1]+(rng()-.5)*66;
  const flare=.92+.13*Math.cos(phase*3+tau*rng());
  const r=(i<16?24+18*rng():7+14*rng())*flare*(.64+.47*power);
  const c=['#743ad8','#008dc4','#da327d','#ec8729'][i%4];
  cloud(ctx,x,y,r*1.54,c,.92*power);
  ctx.save();ctx.translate(x,y);ctx.rotate((rng()-.5)*.8);
  ctx.strokeStyle=c;ctx.lineWidth=2.3;ctx.globalAlpha=.91*power;
  ctx.fillStyle='#fffeef';ctx.beginPath();
  for(let k=0;k<16;k++){
   const radius=k%4===0?r:k%2===0?r*.49:r*.14;
   ctx.lineTo(Math.cos(k*tau/16)*radius*.76,Math.sin(k*tau/16)*radius);
  }
  ctx.closePath();ctx.stroke();ctx.globalAlpha=Math.min(1,power*1.4);ctx.fill();
  ctx.restore()
 }
}
function scratches(ctx,points,swatches,power){
 const rng=random(233);
 for(let i=0;i<Math.ceil(power*190);i++){
  const j=2*Math.floor(rng()*points.length/2),x=points[j],y=points[j+1];
  const angle=.43+(rng()-.5)*.36+(i%4===0?1.69:0),len=12+rng()**2*105;
  for(let k=0;k<3;k++){
   const w=len*(.33+.67*rng()),a=x+4*k,b=y+2*k;
   ctx.lineWidth=.6+rng()*1.7;ctx.strokeStyle=k?'#fff4cf':swatches[i%swatches.length];
   ctx.globalAlpha=(.28+.67*rng())*power;
   ctx.beginPath();ctx.moveTo(a-w*.3*Math.cos(angle),b-w*.3*Math.sin(angle));
   ctx.lineTo(a+w*Math.cos(angle),b+w*Math.sin(angle));ctx.stroke();
  }
 }
}
function pools(ctx,points,swatches,power){
 const rng=random(867);
 for(let i=0;i<Math.round(51*power);i++){
  const j=2*Math.floor(rng()*points.length/2),x=points[j],y=points[j+1];
  const r=11+rng()*41,col=swatches[i%swatches.length];
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'28');g.addColorStop(.71,col+'76');g.addColorStop(.97,col);g.addColorStop(1,col+'00');
  ctx.beginPath();ctx.fillStyle=g;ctx.strokeStyle=col;
  for(let k=0;k<52;k++){
   const t=tau*k/52,l=r*(.89+.083*Math.sin(t*5+i)+.06*rng());
   ctx.lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l);
  }
  ctx.closePath();ctx.globalAlpha=.84*power;ctx.fill();ctx.lineWidth=2.1;ctx.stroke();
 }
}
export function decorate(canvas,state,geometry,time){
 const fx=state.fx;
 const specks=state.engine==='studio'&&['Spray paint','Colored ink'].includes(state.material);
 if(!geometry||(!fx.size&&!specks))return;
 const points=geometry.points||(geometry.xy?visible(geometry):contours(geometry));
 if(!points.length)return;
 const ctx=canvas.getContext('2d'),scale=canvas.width/1000,dark=state.mode==='NYX';
 const power=(state.effectStrength??85)/100;
 ctx.save();ctx.setTransform(scale,0,0,scale,0,0);
 const colors=state.colors.map(c=>tint(c,dark?1.2:.81));
 if(specks)splashes(ctx,points,state.colors,state.material==='Spray paint',state.strength*.01);
 if(fx.has('Glow')){
  ctx.globalCompositeOperation='screen';
  const rng=random(541);
  for(let i=0;i<200;i++){
   const j=2*Math.floor(rng()*points.length/2);
   cloud(ctx,points[j],points[j+1],28+62*rng(),colors[i%colors.length],.37*power)
  }
  ctx.globalCompositeOperation='source-over'
 }
 if(fx.has('Spray'))flecks(ctx,points,colors,power,true);
 if(fx.has('Pigment pooling'))pools(ctx,points,colors,power);
 if(fx.has('Particles'))flecks(ctx,points,colors,state.material==='Neon'?power*.24:power,false);
 if(fx.has('Scratches'))scratches(ctx,points,colors,power);
 if(fx.has('Gold leaf'))gold(ctx,points,power);
 if(fx.has('Magical sparkle'))sparkle(ctx,points,power,time);
 ctx.restore()
}

// Fine spray and cohesive ink drops travel different distances from nodes.
function splashes(ctx,points,colors,aerosol,strength){
 const rng=random(aerosol?744:681),groups=aerosol?92:27;
 const paths=colors.map(()=>new Path2D());
 for(let j=0;j<groups;j++){
  const i=2*Math.floor(rng()*points.length/2),x=points[i],y=points[i+1];
  const turn=rng()*tau,len=16+rng()*(aerosol?86:60);
  const ax=x+Math.sin(turn)*len,ay=y+Math.cos(turn)*len;
  const path=paths[Math.min(colors.length-1,Math.floor((.62*x+.38*y)/1000*colors.length))];
  for(let k=0;k<(aerosol?74:13);k++){
   const r=(.4+rng()**5*(aerosol?2.58:3.72))*(.36+.84*strength);
   const phi=rng()*tau,delta=rng()**1.5*(aerosol?62:36);
   const a=ax+Math.cos(phi)*delta,b=ay+Math.sin(phi)*delta;
   if(a<24||b<24||a>976||b>976)continue;
   path.moveTo(a+r,b);path.arc(a,b,r,0,tau);
  }
 }
 for(const [i,path] of paths.entries()){
  ctx.fillStyle=colors[i];ctx.globalAlpha=strength*.96;ctx.fill(path);
 }
}
