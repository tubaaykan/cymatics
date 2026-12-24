// Fixed coordinates keep paper fibres, pigment edges and highlights in the
// same place on the small preview, on the mesh and in print.
import {random} from './presets.js';
const side=1024,area=side*side;
let paper;
function makePaper(){
 const rng=random(1153),tooth=new Uint8Array(area),wash=new Float32Array(area);
 const chalk=new Uint8Array(area),bristle=new Uint8Array(area);
 for(let i=0;i<area;i++)tooth[i]=rng()*256;
 for(const [span,strength] of [[128,.55],[48,.33],[17,.2],[7,.14],[3,.08]]){
  const pitch=Math.ceil(side/span)+2,points=Float32Array.from({length:pitch*pitch},()=>rng()-.5);
  for(let y=0;y<side;y++){
   const sy=y/span,k=Math.floor(sy),ry=sy-k,v=ry*ry*(3-2*ry);
   for(let x=0;x<side;x++){
    const sx=x/span,l=Math.floor(sx),rx=sx-l,u=rx*rx*(3-2*rx);
    const j=k*pitch+l,a=points[j]+u*(points[j+1]-points[j]),b=points[j+pitch]+u*(points[j+pitch+1]-points[j+pitch]);
    wash[y*side+x]+=strength*(a+v*(b-a));
   }
  }
 }
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const i=y*side+x;
  const coarse=tooth[(y>>2)*side+(x>>2)],fine=tooth[(y>>1)*side+(x>>1)];
  chalk[i]=.38*coarse+.45*fine+.17*tooth[i];
  bristle[i]=tooth[((y+Math.floor(x*.42))&1023)*side+(x>>5)];
 }
 return {tooth,wash,chalk,bristle}
}
const clamp=v=>v<0?0:v>1?1:v;
const fract=x=>x-Math.floor(x);
const tent=(v,c,w)=>Math.max(0,1-Math.abs(v-c)/w);
const dye=['#0847ad','#00ead9','#bafe94','#fcb66c','#ff3d9b','#8438fe','#0847ad'];
export function ramp(colors){
 const rgb=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))),out=new Float32Array(3072);
 for(let i=0;i<1024;i++){
  const t=(rgb.length-1)*i/1023,idx=Math.floor(t),u=t-idx;
  for(let n=0;n<3;n++)out[3*i+n]=rgb[idx][n]*(1-u)+rgb[Math.min(idx+1,rgb.length-1)][n]*u;
 }
 return out;
}
const spectrum=ramp(dye);
const types={'Watercolor':1,'Acrylic':2,'Colored pencil':3,'Wax crayon':4,'Pastel':5,'Graphite':6,'Colored ink':7,'Spray paint':8,'Poured acrylic':9,'Opal':10,'Pearlescent pigment':11,'White chalk':12,'Neon':13};
export function pigment(state,ink,relief=false){
 const {tooth,wash,chalk,bristle}=paper??=makePaper();
 const kind=types[state.material]||0;
 const amount=state.strength*.01;
 const power=(state.effectStrength??85)*.01;
 const dry=state.fx.has('Dry brush')?power:0;
 const pool=state.fx.has('Pigment pooling')?power:0;
 const iridescence=state.fx.has('Iridescence')?power:0;
 // signed is the interpolated displacement, not a second synthetic wave.
 return function deposit(p,j,bg,k,u,v,signed,mask,light=1,wire=0){
  const x=Math.min(1023,u*1024|0),y=Math.min(1023,v*1024|0),i=y*side+x;
  const n=wash[i],g=tooth[i]/255,d=chalk[i]/255,h=bristle[i]/255;
  const f=Math.abs(signed),soft=clamp(1-2.85*f),core=clamp(1-10*f);
  const position=.52*u+.48*v,weight=clamp(.05+.92*position+.28*n);
  let alpha=0,t=weight,gloss=0,shade=1;
  switch(kind){
   case 1:{ // water migrates, leaving an uneven darker rim
    const a=Math.abs(signed+.18*n+.048*(d-.5));
    const tide=.24+.29*n+.08*d;
    alpha=.46*clamp(1-a/.52)+.18*clamp(1-a/.72)+.23*core+
      .31*tent(a,tide,.017)+.16*tent(a,tide*.5,.014)+.14*tent(a,.43+n*.34,.022);
    alpha*=.76+.36*g+.3*n;
    shade=.96+.17*d-.14*core;
    t=clamp(weight+.64*n+signed*.24);
    break
   }
   case 2:{ // loaded flat brush with opaque, bristled edges
    const ridge=fract(21*signed+.7*n+.22*h),body=clamp((.205+.10*n+.09*h-f)*52);
    alpha=body*(.87+.2*h)+.7*tent(f,.32+n*.18,.026)*h+.52*tent(f,.43,.01);
    t=clamp(Math.round((weight+signed*.52+.12*n)*5)/5+.04*h);
    gloss=.29*tent(ridge,.26,.12)+.52*tent(f,.183+.08*n,.009);
    shade=.76+.33*h+.13*ridge;
    break
   }
   case 3:{ // fine parallel pencil marks, multiple sharp contour passes
    const a=Math.abs(signed+.013*(d-.5)+.011*n);
    const lead=tent(fract(4.5*a),0,.085)+tent(fract(4.5*a),1,.085);
    const stroke=tent(fract((x*.58+y+.8*g+4*n)/5),.44,.27);
    alpha=(.78*lead*clamp(1-a)+.64*stroke*soft+.72*tent(a,.067,.012)+.5*tent(a,.12,.008)+.6*core)*(.52+.70*g);
    t=clamp(weight+.23*signed+.12*stroke);
    shade=.7+.23*h;
    break
   }
   case 4:{ // broad pressure ridges broken by the tooth of the paper
    const a=f+.105*(d-.5)+.044*n;
    const wax=a<.15||a>.215&&a<.305||a>.393&&a<.428;
    const tooth=d+.43*h+.18*g;
    alpha=(wax?(tooth>.61?.97:.13):tooth>1.01?.44:.025)*clamp(1.34-f*1.65);
    t=clamp(Math.round((position+.19*n+signed*.41)*3)/3);
    shade=.84+.26*g;
    break
   }
   case 5:{ // soft pastel sticks leave a dusty halo around a dense centre
    const smudge=clamp(1-Math.abs(signed+.136*n)/(.52+.21*n));
    alpha=smudge*(.36+.6*g+.42*d)+.23*soft+.55*tent(f,.245,.052)*d*d;
    if(g>.86)alpha+=.39*clamp(1.2-f*1.53);
    t=clamp(weight+.39*n+.37*signed);
    shade=.86+.19*d;gloss=.18*d;
    break
   }
   case 6:{ // graphite with fine, crossing hatch directions
    const hatch=fract((y+.86*x+3*n)/4.2)<.32;
    const cross=fract((x-.54*y+1.6*g)/5.5)<.2;
    const contour=tent(f,.035,.01)+tent(f,.11,.008)+tent(f,.29,.007);
    alpha=(.95*clamp(1-f*37)+.61*contour+soft*(.08+(hatch?.6:0)+(cross?.52:0))+.17*clamp(1-f*1.65))*(.62+.54*g);
    t=clamp(.16+1.4*f+.27*g);shade=.6+.33*d;
    break
   }
   case 7:{ // coloured ink with a crisp nib and fine satellite lines
    const a=Math.abs(signed+.012*n);
    alpha=.96*clamp((.06+.037*n-a)*96)+.85*tent(a,.105,.012)+.72*tent(a,.171,.007)+.48*tent(a,.32,.005)+.36*soft*soft;
    t=clamp(1.15*position-.07+.32*signed+.10*n);
    shade=.76+.22*soft;break
   }
   case 8:{ // atomized pigment and sparse heavy droplets
    const spray=clamp(1-f*1.96+n*.52),spot=tooth[(y>>2)*side+(x>>2)]/255;
    alpha=.3*spray*spray+(g<.58*spray*spray?.98:0)+(spot>.94&&spray>.09?.94:0)+(d>.70&&soft>.2?.62:0);
    t=clamp(weight+.48*n+.24*(spot-.5));shade=.8+.24*g;break
   }
   case 9:{ // fluid acrylic, folded bands with white seams and lacquer
    const a=signed+.135*n+.037*Math.sin(20*n+signed*17);
    const flow=fract(3.55*a+n*.55+position*1.1);
    const body=clamp((.455+.31*n-f)*45);
    alpha=body*.98+.8*tent(f,.515+.24*n,.021);
    t=clamp(.03+.94*flow);
    gloss=.86*tent(flow,.04,.05)+.38*tent(flow,.79,.095)+.57*tent(f,.42+.3*n,.013);
    shade=.77+.28*flow;
    break
   }
   case 10:{ // opal fragments with planar flashes under translucent milk
    const a=(x+.42*y)/36+n*1.3,b=(y-.24*x)/32+n*.86;
    const facet=(Math.floor(a)*79+Math.floor(b)*161+(fract(a)+fract(b)<1?0:67))&1023;
    const flash=tooth[facet]/255;
    alpha=clamp((.225+.19*n+.16*flash-f)*12)*(.76+.32*d)+.68*tent(f,.402,.013)+.45*tent(f,.49,.008);
    t=clamp(.36*position+.64*flash+.33*n);
    shade=.69+.34*flash-.2*core;
    gloss=.11+.29*flash+.37*tent(fract(a+b),.46,.11)+(g>.976?.52:0);
    break
   }
   case 11:{ // nacre catches long pearly highlights instead of facets
    const sheen=.5+.5*Math.sin(23*signed+1.4*n+u*7-v*4);
    const pearl=.5+.5*Math.cos(8*signed+v*9+1.8*n);
    alpha=clamp((.54-f)*5)*(.71+.24*pearl)+.7*tent(f,.57,.012);
    t=clamp(.5*weight+.48*pearl+.1*n);
    gloss=.11+.64*sheen**3+.2*pearl**3+(g>.95?.29:0);
    shade=.63+.42*pearl+.075*g;
    break
   }
   case 12:{
    alpha=clamp(1-f*5)*(.1+g*1.4)+.43*tent(f,.28,.044)*d;
    if(d<.3)alpha*=.25;
    break
   }
   case 13:{
    alpha=1.2*core+.43*soft*soft+.83*tent(f,.18,.012);
    gloss=.88*clamp(1-f*56);break
   }
   default:{
    alpha=.38*soft+.86*core+.52*tent(f,.18,.009);
    shade=.93+.41*h;break
   }
  }
  if(relief){
   alpha=.21+.63*alpha+.22*soft+wire*.35;
   shade*=.64+.5*light;
   gloss+=wire*.29+.14*clamp((light-.75)*2);
  }
  if(pool){
   const edge=tent(f,.25+.28*n,.062),puddle=clamp(1.6-4.9*f+1.4*n);
   alpha+=pool*(.77*edge+.7*puddle);
   shade*=1-pool*(.37*puddle+.21*edge);
  }
  if(dry){
   const scrape=fract((y+x*.46+12*n)/17);
   alpha*=1-dry*(h<.35||d<.30||scrape<.29?1.04:.08);
   if(h>.81&&scrape>.37)alpha+=.54*dry*clamp(1.6-2.6*f);
  }
  alpha=clamp(alpha)*clamp(mask*(.05+1.16*amount));
  const q=(t*1023|0)*3;
  let r=ink[q]*shade,b=ink[q+2]*shade,green=ink[q+1]*shade;
  if(iridescence){
   const band=fract(1.47*u+.76*v+1.1*signed+.87*n+.17*(1-light));
   const bq=(band*1023|0)*3,z=clamp(1.04*iridescence);
   r+=(spectrum[bq]-r)*z;green+=(spectrum[bq+1]-green)*z;b+=(spectrum[bq+2]-b)*z;
   alpha=clamp(alpha+.6*iridescence*soft*mask);gloss*=.44;
  }
  gloss=clamp(gloss);
  p[j]=bg[k]*(1-alpha)+alpha*(r+(255-r)*gloss);
  p[j+1]=bg[k+1]*(1-alpha)+alpha*(green+(255-green)*gloss);
  p[j+2]=bg[k+2]*(1-alpha)+alpha*(b+(255-b)*gloss);
  p[j+3]=255;
 }
}
