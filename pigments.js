import {medium} from './media.js';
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
// Smooth transitions without grey seams between complementary mixtures.
function bunch(x,n){
 const a=clamp(x)*(n-1),k=Math.floor(a),t=clamp((a-k-.25)*2);
 return n<2?0:(k+t*t*(3-2*t))/(n-1)
}
const types={'Watercolor':1,'Acrylic':2,'Colored pencil':3,'Wax crayon':4,'Pastel':5,'Graphite':6,'Colored ink':7,'Spray paint':8,'Poured acrylic':9,'Opal':10,'Pearlescent pigment':11,'White chalk':12,'Neon':13};
export function pigment(state,ink,relief=false){
 const {tooth,wash,chalk,bristle}=paper??=makePaper();
 const kind=types[state.material]||0;
 const scan=medium(state.material),count=state.colors.length,custom=state.palette==='Custom palette';
 const gaia=state.mode==='GAIA';
 const amount=state.strength*.01;
 const power=(state.effectStrength??85)*.01;
 const dry=state.fx.has('Dry brush')?power:0;
 const pool=state.fx.has('Pigment pooling')?power:0;
 const iridescence=state.fx.has('Iridescence')?power:0;
 // signed is the interpolated displacement, not a second synthetic wave.
 return function deposit(p,j,bg,k,u,v,signed,mask,light=1,wire=0,slope=.014,incidence=0){
  const x=Math.min(1023,u*1024|0),y=Math.min(1023,v*1024|0),i=y*side+x;
  const n=wash[i],g=tooth[i]/255,d=chalk[i]/255,h=bristle[i]/255;
  const f=Math.abs(signed),soft=clamp(1-2.85*f),core=clamp(1-10*f);
  const position=.52*u+.48*v,weight=clamp(.05+.92*position+.28*n);
  let alpha=0,t=weight,gloss=0,shade=1,fire=0,depth=0;
  let m=i*4;
  if(scan&&(kind===9||kind===7||kind===11)){
   // Stretch marbling with the local displacement, never with time.
   const w=kind===9?42:30;
   const a=clamp(.065+.87*u+(signed*w+n*18)/1024);
   const b=clamp(.065+.87*v+(-signed*w*.44+n*23)/1024);
   m=((a*1023|0)+(b*1023|0)*1024)*4;
  }
  const tone=scan?scan[m+1]/255:.5+n*.52,grain=scan?scan[m]/255:.5+n*.8;
  const body=.52*u+.48*v+.37*n;
  const distance=f/(.0036+.78*slope);
  const lip=clamp(.5+incidence*.5);
  switch(kind){
   case 1:{ // Water migrates and dries at the edges of overlapping washes.
    const dye=clamp(1.09-tone*1.12);
    const wet=gaia?.7:.84;
    const pool=Math.abs(signed+.22*n+.12*(tone-.5)+.019*(d-.5));
    const a=clamp(1-pool/(.42+.18*n)),b=clamp(1-Math.abs(signed-.14*n-.14)/.52);
    const edge=pool-.265-.23*n-.072*(dye-.4);
    const bloom=.75*tent(edge,0,.025)+.28*tent(edge,-.042,.059);
    const stain=clamp(.86-1.42*f+.65*n);
    const sediment=.36+1.25*dye+.14*(g-.5);
    alpha=wet*((a*.69+b*.38+stain*.37)*sediment+.19*soft+.45*bloom+.18*tent(pool,.13,.025)*dye);
    alpha+=clamp((dye-.54)*3)*clamp(1.12-f*1.12)*.44;
    shade=1.02-.37*dye+.10*d-.16*bloom;
    t=bunch(.60*u+.40*v+.53*n-.16*signed+.13*(tone-.5),count)*.70+.30*clamp(body+signed*.24);
    break
   }
   case 2:{ // Dense acrylic under raking light. Edge impasto and dry bristles.
    const height=scan?clamp((tone-.55)*2.65):d;
    const bristles=fract(21*signed+1.4*n+.08*h);
    const width=.256+.14*n+.069*(height-.5)+.019*(h-.5);
    const border=width-f;
    const blade=clamp(.65+border*95);
    const edge=tent(border,.012,.024);
    const skip=tent(border,-.036,.05)*clamp((height-.5)*3);
    const trail=tent(bristles,.45,.28);
    alpha=1.18*blade+skip*.92+.86*tent(border,-.052,.008)*height;
    const w=clamp(.48*u+.52*v+.21*n+signed*.36+.083*(height-.5));
    t=bunch(w,count)*.87+w*.13;
    shade=.32+.81*height+.11*trail-.20*edge*lip;
    gloss=.62*clamp((tone-.88)*10)+.1*trail*height+.61*edge*(1-lip);
    depth=.28*tent(border,-.012,.03)*lip;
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
   case 5:{ // Matte dry powder picks up on the tooth, with softer rubbed areas.
    const rub=clamp(1-Math.abs(signed+.15*n)/(.49+.33*n));
    const grit=clamp(.63*d+.37*g+.66*(tone-.72));
    const drag=clamp(1.12-2.6*f+.18*n+.28*(grain-.74));
    const dust=clamp((grit-.27)*3.9);
    alpha=rub*(.45+.56*dust)+.68*drag*dust+.31*tent(f,.19+.135*n,.06)*grit;
    if(g>.92||tone>.94)alpha+=.39*clamp(1.18-f*1.55);
    t=bunch(body+.20*signed+.1*(grain-tone),count)*.69+.31*clamp(body-.12*signed);
    shade=.76+.37*grit;
    gloss=(gaia?.14:.18)+.32*grit+.18*clamp((tone-.8)*6);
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
   case 7:{ // Alcohol ink on sealed paper. Translucent veils and very dark run lines.
    const film=scan?(.46*grain+.36*tone+.18*scan[m+2]/255):d;
    const dark=clamp((.36-film)*4.5);
    const fold=signed+.12*n;
    const lobe=clamp(.52+(.226+.14*n+.075*film-Math.abs(fold))*32);
    const ribbon=clamp(1-Math.abs(fold+.155)/.24);
    const rim=tent(Math.abs(fold),.226+.14*n+.075*film,.011);
    const nib=clamp((.023+.015*n-Math.abs(signed))*118);
    const hair=tent(fold,-.074,.005)+tent(fold,.109,.006);
    alpha=.84*nib+lobe*(.35+.66*dark+.34*(1-film))+.46*ribbon+.65*rim+.58*hair;
    alpha+=.54*dark*clamp(1.1-f*1.6);
    t=clamp(.68*u+.32*v+.32*n+.41*signed+.19*(grain-tone));
    shade=1.12-.63*dark-.31*nib-.36*rim-.33*hair;
    gloss=.10*clamp((film-.45)*4);
    break
   }
   case 8:{ // The dense nozzle path falls away into an aerosol of separate drops.
    const mist=1/(1+distance*distance*.0023);
    const cloud=clamp(1.1-f*1.76+.22*n);
    const dense=clamp(.84*mist+.47*cloud*cloud);
    const droplet=clamp((.27-tone)*5.8);
    const speck=g<.56*dense*dense?1:g<.65*dense?.51:0;
    alpha=.76*dense*dense+.28*cloud*mist+.65*speck+droplet*clamp(1.12-f*.91)+.14*(1-tone)*cloud;
    t=bunch(.62*u+.38*v+.16*n-.14*signed,count);
    shade=.82+.16*g+.18*mist;
    break
   }
   case 9:{ // Pigment streams fold into one another with wet white cellular lacing.
    const flow=signed+.15*n+.028*Math.sin(16*n+signed*8+u*5);
    const swirl=.49+.46*Math.sin(flow*10.4-2.9*u+3.1*v+.55*(tone-grain));
    const lace=clamp((tone-.59)*3.5);
    const glaze=clamp(1.07-1.4*f+.12*n);
    const band=tent(flow,.12+.098*n,.016)+tent(flow,-.22+.12*n,.022);
    const fine=tent(flow,.072,.005)+tent(flow,-.187,.005);
    alpha=1.24*clamp((.374+.22*n+.105*tone-f)*23);
    t=clamp(.22*body+.61*swirl+.24*grain+.084*(grain-tone));
    shade=.55+.86*clamp(tone*1.15)+.15*glaze;
    gloss=(.77*lace+.72*band+.48*fine+.20*tent(flow,-.08,.06))*(.71+.28*glaze);
    break
   }
   case 10:{ // Luminous fire suspended at depth beneath a polished opal surface.
    const blue=scan?scan[m+2]/255:g;
    const ir=scan?Math.max(grain,tone,blue)-Math.min(grain,tone,blue):.27;
    const gem=clamp(1-f/(.53+.15*n));
    const reflection=clamp(1-Math.abs(signed+.11+.12*n)/.064);
    const glass=tent(signed,-.19-.11*n,.019);
    const flash=clamp(2.35*ir-.12);
    const contour=tent(signed,.26+.1*n,.063);
    t=clamp(.22+.39*body+.26*signed+.40*(grain-tone)+.32*n);
    alpha=1.22*clamp(gem*1.8)+.59*flash*clamp(1.32-f*1.65);
    const base=clamp(.25+.74*gem+.25*(blue-.64));
    fire=scan?(custom?.16:.99)*clamp(.41+.78*flash+.21*gem):0;
    shade=.41+.68*base-.27*contour+.23*(1-lip)*gem;
    gloss=.04+.24*gem+.36*reflection*reflection+.49*glass*(1-lip);
    gloss*=1-.76*flash;
    break
   }
   case 11:{ // Mica catches light in broad satin folds and pinpoint highlights.
    const sheen=.5+.5*Math.cos(5.8*signed+2.6*n+u*7+v*6);
    const pearl=.5+.5*Math.sin(4*signed+u*5+v*6+1.2*n);
    const lustre=clamp((tone-.55)*2.45);
    const dust=clamp((g-.95)*18)*(.42+.58*sheen);
    const light=clamp(.16+.48*sheen+.36*lustre);
    alpha=clamp(1.27-.88*f+.24*n+.12*lustre)*(.91+.22*pearl);
    t=clamp(.24*body+.68*pearl+.14*lustre+.16*n);
    shade=.61+.34*sheen+.28*lustre+.06*d;
    gloss=.16+.64*light**4+.55*clamp((tone-.86)*6.8)+.48*dust;
    fire=scan?(custom?.07:.49):0;
    break
   }
   case 12:{
    alpha=clamp(1-f*5)*(.1+g*1.4)+.43*tent(f,.28,.044)*d;
    if(d<.3)alpha*=.25;
    break
   }
   case 13:{ // Use physical distance to the nodal line for a uniform neon tube.
    const r=distance*(1.20-.38*amount);
    const tube=clamp((5.1-r)*1.4);
    const spine=clamp((2.94-r)*1.5);
    const gas=1/(1+.012*r*r),spill=1/(1+.0017*r*r);
    alpha=.49*spill+.87*gas+.86*tube;
    t=bunch(.055+.59*u+.33*v+.105*n,count)*.66+.34*weight;
    shade=1.11+.56*gas+.20*tube;
    gloss=(.85*spine+.17*tube+.33*tent(r,4.24,.42))*clamp((ink[(t*1023|0)*3]+ink[(t*1023|0)*3+1]+ink[(t*1023|0)*3+2])/128);
    break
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
  const q=(clamp(t)*1023|0)*3;
  let r=ink[q]*shade,b=ink[q+2]*shade,green=ink[q+1]*shade;
  if(fire){
   // Saturated inclusions are strongest in the stone. A custom pigment
   // shifts their base while preserving the fine-scale luminance response.
   const sat=kind===10?2.16:1.21;
   const neutral=(scan[m]+scan[m+1]+scan[m+2])/3;
   r+=(shade*(neutral+(scan[m]-neutral)*sat)-r)*fire;
   green+=(shade*(neutral+(scan[m+1]-neutral)*sat)-green)*fire;
   b+=(shade*(neutral+(scan[m+2]-neutral)*sat)-b)*fire;
  }
  if(depth)depth*=mask*amount*(1-alpha);
  if(iridescence){
   const band=fract(1.47*u+.76*v+1.1*signed+.87*n+.17*(1-light));
   const bq=(band*1023|0)*3,z=clamp(1.04*iridescence);
   r+=(spectrum[bq]-r)*z;green+=(spectrum[bq+1]-green)*z;b+=(spectrum[bq+2]-b)*z;
   alpha=clamp(alpha+.6*iridescence*soft*mask);gloss*=.44;
  }
  gloss=clamp(gloss);
  p[j]=bg[k]*(1-alpha-depth)+alpha*(r+(255-r)*gloss);
  p[j+1]=bg[k+1]*(1-alpha-depth)+alpha*(green+(255-green)*gloss);
  p[j+2]=bg[k+2]*(1-alpha-depth)+alpha*(b+(255-b)*gloss);
  p[j+3]=255;
 }
}
