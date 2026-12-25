import {GRID,vibration} from './plate.js';
import {collect,score,compose,artworkField} from './composition.js';
import {inRange} from './frequencies.js';
import {random} from './presets.js';

const FPS=15, COUNT=12500, FFT_SIZE=4096, SPAN=GRID-1;
const windowWeights=Float64Array.from({length:FFT_SIZE},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(FFT_SIZE-1)));


function spectrum(samples,center){
 const real=new Float64Array(FFT_SIZE),imag=new Float64Array(FFT_SIZE);
 let rms=0,peak=0,count=0;
 for(let i=0,j=0;i<FFT_SIZE;i++){
  const index=center+i-FFT_SIZE/2;
  const sample=samples[index]||0;
  if(index>=0&&index<samples.length){rms+=sample*sample;peak=Math.max(peak,Math.abs(sample));count++}
  real[j]=sample*windowWeights[i];
  let bit=FFT_SIZE>>1;
  for(;bit&&(j&bit);bit>>=1)j^=bit;
  j^=bit;
 }
 for(let stride=2;stride<=FFT_SIZE;stride*=2){
  for(let j=0;j<stride/2;j++){
   const phase=-2*Math.PI*j/stride,c=Math.cos(phase),s=Math.sin(phase);
   for(let i=j;i<FFT_SIZE;i+=stride){
    const k=i+stride/2,x=real[k]*c-imag[k]*s,y=real[k]*s+imag[k]*c;
    real[k]=real[i]-x;imag[k]=imag[i]-y;real[i]+=x;imag[i]+=y;
   }
  }
 }
 const mag=real.slice(0,FFT_SIZE/2).map((v,i)=>Math.hypot(v,imag[i])*4/FFT_SIZE);
 return {mag,rms:Math.sqrt(rms/Math.max(1,count)),peak};
}

function measure(samples,rate,center){
 const {mag,rms,peak}=spectrum(samples,center);
 const hzPerBin=rate/FFT_SIZE;
 const peaks=[],bands=new Float32Array(32);
 let dominant=0,total=0,totalPower=0,weighted=0;
 for(let i=1;i<mag.length;i++){
  const v=mag[i],hz=i*hzPerBin;
  if(v>mag[dominant]||dominant===0)dominant=i;
  if(hz>=20-hzPerBin&&hz<=5000+hzPerBin&&v>1e-10&&v>mag[i-1]&&v>mag[i+1]){
   const middle=Math.log(v),left=Math.log(Math.max(1e-12,mag[i-1])),right=Math.log(Math.max(1e-12,mag[i+1]));
   const offset=.5*(left-right)/(left-2*middle+right);
   const measured=(i+offset)*hzPerBin;
   // At the two end points the peak estimator may miss by a fraction of a Hz.
   const frequency=Math.abs(measured-20)<.1?20:Math.abs(measured-5000)<.1?5000:measured;
   if(inRange(frequency))peaks.push([frequency,Math.exp(middle-.25*(left-right)*offset)]);
  }
  if(inRange(hz)){
   const band=Math.min(31,Math.floor(32*Math.log(hz/20)/Math.log(5000/20)));
   bands[band]+=v*v;
  }
  total+=v;totalPower+=v*v;weighted+=hz*v;
 }
 let inside=0,cut=0;
 if(totalPower)while(cut<mag.length-1&&inside<.85*totalPower){cut++;inside+=mag[cut]**2}
 const levels=[...bands].map(v=>Math.max(0,1+20*Math.log10(Math.max(1e-8,Math.sqrt(v)))/80));
 return {frame:[rms,peak,rms>1e-6?dominant*hzPerBin:0,total?weighted/total:0,...levels],
  rolloff:cut*hzPerBin,tones:peaks};
}

function waveform(samples){
 const wave=new Array(140).fill(0);
 for(let i=0;i<samples.length;i++){
  const bin=Math.floor(i*wave.length/samples.length);
  wave[bin]=Math.max(wave[bin],Math.abs(samples[i]));
 }
 const max=Math.max(1e-6,...wave);
 return wave.map(value=>value/max);
}

function sample(field,x,y){
 const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy,i=iy*GRID+ix;
 const a=field[i]+dx*(field[i+1]-field[i]);
 const b=field[i+GRID]+dx*(field[i+GRID+1]-field[i+GRID]);
 return a+dy*(b-a);
}

function settle(grains,{field,mean},rng,activity){
 if(activity<.0001)return;
 for(let step=0;step<3;step++)for(let i=0;i<grains.length;i+=2){
  const x=grains[i],y=grains[i+1],here=sample(field,x,y);
  // Stochastic rolling and bouncing is stronger where the plate accelerates.
  const jump=activity*(.035+1.25*Math.sqrt(here/(mean+here)));
  const angle=rng()*2*Math.PI;
  const x2=Math.max(.025,Math.min(SPAN-.025,x+jump*Math.cos(angle)));
  const y2=Math.max(.025,Math.min(SPAN-.025,y+jump*Math.sin(angle)));
  const rise=(sample(field,x2,y2)-here)/(mean+.00001);
  if(rise<0||rng()<Math.exp(-rise*6)){
   grains[i]=x2;grains[i+1]=y2;
  }
 }
}

function snapshot(target,offset,grains){
 for(let i=0;i<grains.length;i++)target[offset+i]=Math.round(grains[i]*65535/SPAN);
}

self.onmessage=({data:{samples,rate,tone}})=>{
 try{
  if(tone!==undefined&&(!inRange(tone)||!Number.isInteger(tone)))throw Error('Invalid tone');
  const duration=samples.length/rate,frames=[],rolloff=[],resonances=[];
  // Keep the full audio timeline, using fewer live grains for long tracks.
  const length=Math.ceil(duration*FPS)+1;
  const count=Math.max(1,Math.min(COUNT,Math.floor(5650000/length)));
  const snapshots=new Uint16Array(length*count*2);
  const rng=random(2733),grains=Float32Array.from({length:count*2},()=>.025+rng()*(SPAN-.05));
  const wave=waveform(samples);
  const totals=score();
  for(let index=0;index<length;index++){
   const center=Math.min(samples.length-1,Math.round(index*rate/FPS));
   const {frame,rolloff:cut,tones}=measure(samples,rate,center);
   let hz=tone||0, strongest=0;
   // A selected tone is known exactly. Do not quantize it to the FFT bins.
   // For recordings, score every in-range peak, including the upper octaves.
   if(!tone&&frame[0]>=.0001)for(const [f,amp] of tones){
    if(amp>strongest){strongest=amp;hz=f}
    collect(totals,f,amp,center/Math.max(1,samples.length-1));
   }
   if(hz)frame[2]=hz;
   frames.push(frame);rolloff.push(Math.round(cut));resonances.push(hz);
   if(index&&hz)settle(grains,vibration(hz),rng,Math.min(1,frame[0]*32));
   snapshot(snapshots,index*grains.length,grains);
   if(index%45===0)postMessage({progress:Math.round(index*100/length)});
  }
  // The representative is a measured peak, never an invented average frequency.
  const wholeHz=tone||totals.reduce((a,b)=>a.power>=b.power?a:b).hz;
  const mix=tone?null:compose(totals);
  const settled=new Uint16Array(COUNT*2);
  if(wholeHz){
   const field=artworkField({mix},wholeHz,SPAN,true).map(x=>x*x);
   const steady={field,mean:field.reduce((sum,n)=>sum+n,0)/field.length};
   const finalRng=random(775);
   const full=Float32Array.from({length:COUNT*2},()=>.025+finalRng()*(SPAN-.05));
   for(let i=0;i<75;i++)settle(full,steady,finalRng,1);
   snapshot(settled,0,full);
  }
  postMessage({duration,fps:FPS,count,mix,frames,rolloff,resonances,wave,snapshots,
   tone,wholeHz,settled},[snapshots.buffer,settled.buffer,...(mix?[mix.field.buffer]:[])]);
 }catch(error){postMessage({error:error.message})}
};
