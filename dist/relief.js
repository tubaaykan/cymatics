// The software projection uses Three's scene graph, mesh and orthographic
// camera. It works without a WebGL context, including on the PNG canvas.
import {Scene, OrthographicCamera, Mesh, PlaneGeometry, MeshBasicMaterial, Matrix4} from './vendor/three-core.js';
import {artworkField} from './composition.js';
import {shownFrequency} from './frequencies.js';
import {buffer} from './raster.js';
import {pigment as makePigment} from './pigments.js';
import {random} from './presets.js';

const steps=132,N=steps+1;
let rig;
function setup(){
 const scene=new Scene(),camera=new OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,12);
 const surface=new Mesh(new PlaneGeometry(2,2,steps,steps),new MeshBasicMaterial());
 camera.position.z=5;scene.add(surface,camera);
 const rng=random(827);
 return {scene,camera,surface,matrix:new Matrix4(),xy:new Float32Array(N*N*3),
  dust:Float32Array.from({length:N*N},rng)};
}
export function releaseRelief(){
 if(!rig)return;
 rig.surface.geometry.dispose();rig.surface.material.dispose();
 rig.scene.clear();rig=null;
}

export function renderRelief(canvas,clip,state,time,whole){
 const {ctx,size,image,pixels:p,ink,bg,coords}=buffer(canvas,state);
 const hz=shownFrequency(clip,time,whole);
 for(let y=0;y<size;y++){
  const tile=coords[y]*160;
  for(let x=0;x<size;x++){
   const j=4*(y*size+x),k=4*(tile+coords[x]);
   p[j]=bg[k];p[j+1]=bg[k+1];p[j+2]=bg[k+2];p[j+3]=255;
  }
 }
 if(!hz){ctx.putImageData(image,0,0);return}
 const {scene,camera,surface,matrix,xy,dust}=rig??=setup();
 const field=artworkField(clip,hz,steps,whole);
 const strength=state.strength/100;
 const frame=clip.frames[Math.min(clip.frames.length-1,Math.floor(time*clip.fps))];
 const energy=whole?1:Math.min(1,frame[0]*12);
 const amplitude=.09+.16*energy;
 surface.rotation.set(-state.tilt,0,state.yaw);
 scene.updateMatrixWorld(true);
 matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(surface.matrixWorld);
 const pos=surface.geometry.getAttribute('position'),m=matrix.elements;
 for(let i=0;i<field.length;i++){
  const x=pos.getX(i),y=pos.getY(i),z=field[i]*amplitude;
  pos.setZ(i,z);
  xy[3*i]=size*.5*(1+m[0]*x+m[4]*y+m[8]*z+m[12]);
  xy[3*i+1]=size*.5*(1-m[1]*x-m[5]*y-m[9]*z-m[13]);
  xy[3*i+2]=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
 }
 pos.needsUpdate=true;
 if(size<=2000&&rig.depth?.length!==size*size)rig.depth=new Float32Array(size*size);
 const depth=size>2000?new Float32Array(size*size):rig.depth;
 depth.fill(-Infinity);
 const dark=state.mode==='NYX',grain=state.fx.has('Particles')||state.fx.has('Spray');
 const chalk=/chalk|crayon|graphite|pastel|pencil/i.test(state.material);
 const shine=state.fx.has('Glow')||state.fx.has('Magical sparkle')||state.material==='Neon';
 const dry=state.fx.has('Dry brush'),scratch=state.fx.has('Scratches');
 const leaf=state.fx.has('Gold leaf'),pool=state.fx.has('Pigment pooling');
 const painted=dark&&['Gold','Silver','Copper'].includes(state.material)?null:makePigment(state,ink,true);
 const width=Math.min(.29,.125+55/size);
 const indices=surface.geometry.index.array;
 // Rasterize the actual triangles with a depth test so that turning the
 // surface cannot make the rear of a ridge draw through its front.
 for(let t=0;t<indices.length;t+=3){
  const ia=indices[t],ib=indices[t+1],ic=indices[t+2];
  const a=3*ia,b=3*ib,c=3*ic;
  const ax=xy[a],ay=xy[a+1],bx=xy[b],by=xy[b+1],cx=xy[c],cy=xy[c+1];
  const u=bx-ax,v=by-ay,w=cx-ax,h=cy-ay;
  const determinant=u*h-w*v;
  if(Math.abs(determinant)<.00001)continue;
  const dx1=h/determinant,dy1=-w/determinant,dx2=-v/determinant,dy2=u/determinant;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(size-1,Math.floor(Math.max(ay,by,cy)-.5));
  const az=xy[a+2],z1=xy[b+2]-az,z2=xy[c+2]-az;
  const f=field[ia],f1=field[ib]-f,f2=field[ic]-f;
  const q=(dx1*z1+dx2*z2)*size*1.9,r=(dy1*z1+dy2*z2)*size*1.9;
  const light=(.69+.66*(.24+.32*q-.55*r)/Math.sqrt(1+q*q+r*r))*(determinant>0?.72:1);
  const irid=dust[ia],seed=irid*19;
  const face=(dry&&irid<.24?.55:1)*(chalk?.84:1);
  const pigment=3*Math.floor(Math.max(0,Math.min(1023,1023*(.6*ax+.4*ay)/size)));
  const odd=t%6!==0;
  for(let y=y0;y<=y1;y++){
   let l1=dx1*(x0+.5-ax)+dy1*(y+.5-ay),l2=dx2*(x0+.5-ax)+dy2*(y+.5-ay);
   const tile=coords[y]*160;
   for(let x=x0;x<=x1;x++,l1+=dx1,l2+=dx2){
    if(l1<-.00001||l2<-.00001||l1+l2>1.00001)continue;
    const k=y*size+x,z=az+l1*z1+l2*z2;
    if(z<depth[k])continue;
    depth[k]=z;
    const value=Math.abs(f+l1*f1+l2*f2);
    const across=odd?l2:l1,along=odd?1-l1-l2:l2;
    const line=Math.max(0,1-across/width);
    const trace=Math.max(0,1-along/(scratch?.34:width*.56));
    if(painted){
     const u=(ia%N+l1*(ib%N-ia%N)+l2*(ic%N-ia%N))/steps;
     const v=(Math.floor(ia/N)+l1*(Math.floor(ib/N)-Math.floor(ia/N))+l2*(Math.floor(ic/N)-Math.floor(ia/N)))/steps;
     painted(p,k*4,bg,(tile+coords[x])*4,Math.max(0,u),Math.max(0,v),f+l1*f1+l2*f2,1,light,line+.23*trace);
     continue;
    }
    const node=Math.max(0,1-value*(pool?7:15));
    const fleck=grain&&((x*43+y*67+seed)%100>91);
    const intensity=(.18+.82*strength)*face*(.11+.34*light+line*(.48+light*.48)+trace*.21+node*.43+(fleck?.24:0));
    const alpha=Math.min(1,intensity),bright=dark?.77+.46*light+(shine?.3:0)+node*.18:1;
    const at=k*4,base=(tile+coords[x])*4;
    const foil=leaf&&irid>.924;
    p[at]=bg[base]*(1-alpha)+alpha*(foil?225:ink[pigment]*bright);
    p[at+1]=bg[base+1]*(1-alpha)+alpha*(foil?168:ink[pigment+1]*bright);
    p[at+2]=bg[base+2]*(1-alpha)+alpha*(foil?55:ink[pigment+2]*bright);
   }
  }
 }
 ctx.putImageData(image,0,0);
 return {xy,depth,field,size}
}
