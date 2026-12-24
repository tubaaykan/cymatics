import {squareFigureForFrequency} from './cymavis.js';
import {inRange} from './frequencies.js';

export const GRID=85;
const grids=new Map();

// Classic square standing wave on [0,1]². Both renderers use exactly the
// (m, n, sign) of cymatics_frequency, with no interpolation between modes.
export function plateGrid(hz,steps){
 if(!inRange(hz))return null;
 const mode=squareFigureForFrequency(hz);
 if(!grids.has(steps))grids.set(steps,new Map());
 const cache=grids.get(steps);
 if(cache.has(mode))return cache.get(mode);
 const {m,n,s}=mode;
 const cosines=k=>Float64Array.from({length:steps+1},(_,x)=>Math.cos(k*Math.PI*x/steps));
 const a=cosines(m),b=cosines(n), shape=new Float32Array((steps+1)**2);
 for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
  const value=(a[x]*b[y]+s*b[x]*a[y])*.5;
  shape[y*(steps+1)+x]=Math.abs(value)<1e-12?0:value;
 }
 cache.set(mode,shape);
 return shape;
}

const energies=new Map();
export function vibration(hz){
 const shape=plateGrid(hz,GRID-1);
 if(!shape)return null;
 if(!energies.has(shape)){
  const field=shape.map(v=>v*v);
  const mean=field.reduce((sum,v)=>sum+v,0)/field.length;
  energies.set(shape,{field,mean});
 }
 return energies.get(shape);
}
