// Whole recordings preserve the distribution AND order of measured peaks.
// Each column contains power for an interval of the original recording.
// Single oscillator inputs and live frames keep the exact plate modes.
import {FIGURES,figureIndex} from './cymavis.js';
import {plateGrid} from './plate.js';

const BINS=14, STEPS=168;
export function score(){
 return FIGURES.map(()=>({power:0,peak:0,hz:0,parts:new Float64Array(BINS)}));
}
export function collect(totals,frequency,amplitude,position){
 const entry=totals[figureIndex(frequency)],p=amplitude*amplitude;
 entry.power+=p;
 if(amplitude>entry.peak){entry.peak=amplitude;entry.hz=frequency}
 const time=position*(BINS-1),k=Math.min(BINS-2,Math.floor(time)),t=time-k;
 entry.parts[k]+=p*(1-t);
 entry.parts[k+1]+=p*t;
}

export function compose(totals){
 const power=totals.reduce((sum,m)=>sum+m.power,0);
 if(!power)return null;
 const temporal=Float64Array.from({length:BINS},(_,i)=>totals.reduce((sum,m)=>sum+m.parts[i],0));
 const max=Math.max(...temporal);
 // Suppress FFT leakage. A brief note can still qualify in a single interval.
 const modes=totals.filter(m=>m.power>=power*.00065||m.parts.some(p=>p>max*.005));
 const levels=temporal.map(v=>Math.sqrt(v/max));
 const n=STEPS+1,mixed=new Float32Array(n*n);
 // A radius follows the performance from the opening at the centre to
 // the end near the outer contour. Smoothly interpolate adjacent intervals.
 const radius=Float32Array.from(mixed,(_,i)=>{
  const u=(i%n)/STEPS-.5,v=Math.floor(i/n)/STEPS-.5;
  return Math.min(BINS-1.00001,Math.hypot(u,v)*1.95*(BINS-1));
 });
 const spatial=Float32Array.from(radius,r=>{
  const k=Math.floor(r),t=r-k;
  return k+t*t*(3-2*t);
 });
 for(const entry of modes){
  const field=plateGrid(entry.hz,STEPS);
  const overall=Math.sqrt(entry.power/power);
  const weights=entry.parts.map((p,i)=>{
   const share=Math.sqrt(p/Math.max(temporal[i],max*.045));
   return (.43*overall+.82*share)*(.55+.45*levels[i]);
  });
  for(let i=0;i<mixed.length;i++){
   const r=spatial[i],k=Math.min(BINS-2,Math.floor(r));
   mixed[i]+=field[i]*(weights[k]+(weights[k+1]-weights[k])*(r-k));
  }
 }
 let energy=0;
 for(const v of mixed)energy+=v*v;
 const scale=.315/Math.max(1e-8,Math.sqrt(energy/mixed.length));
 for(let i=0;i<mixed.length;i++)mixed[i]=Math.tanh(mixed[i]*scale*1.35);
 return {field:mixed,modeCount:modes.length};
}

const samples=new WeakMap();
export function artworkField(clip,hz,steps,whole){
 const source=whole&&clip?.mix?.field;
 if(!source)return plateGrid(hz,steps);
 if(steps===STEPS)return source;
 if(!samples.has(source))samples.set(source,new Map());
 const cache=samples.get(source);
 if(!cache.has(steps)){
  const grid=new Float32Array((steps+1)**2),n=STEPS+1;
  for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
   const px=x*STEPS/steps,py=y*STEPS/steps;
   const ix=Math.min(STEPS-1,Math.floor(px)),iy=Math.min(STEPS-1,Math.floor(py));
   const u=px-ix,v=py-iy,i=iy*n+ix;
   const a=source[i]+u*(source[i+1]-source[i]),b=source[i+n]+u*(source[i+n+1]-source[i+n]);
   grid[y*(steps+1)+x]=a+v*(b-a);
  }
  cache.set(steps,grid);
 }
 return cache.get(steps);
}
