import assert from 'node:assert/strict';
import {figureIndex} from '../dist/cymavis.js';
import {artworkField} from '../dist/composition.js';
globalThis.self={};
let result;
globalThis.postMessage=message=>{if(message.progress===undefined)result=message};
await import('../dist/sim-worker.js');
const rate=12000;
function recording(order,seconds=4){
 const samples=Float32Array.from({length:seconds*rate},(_,i)=>{
  const t=i/rate,layer=order[Math.floor(order.length*t/seconds)];
  return .34*Math.sin(2*Math.PI*440*t)+.225*Math.sin(2*Math.PI*layer*t);
 });
 self.onmessage({data:{samples,rate}});
 assert(!result.error,result.error);
 return result;
}
const a=recording([174,659]),b=recording([174,963]),c=recording([659,174]);
function diff(a,b){
 let sum=0;
 for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
 return sum/a.length
}
for(const other of [b,c]){
 assert.equal(figureIndex(a.wholeHz),figureIndex(other.wholeHz));
 assert(a.mix.modeCount>=3);
 for(const n of [84,132,168]){
  const delta=diff(artworkField(a,a.wholeHz,n,true),artworkField(other,other.wholeHz,n,true));
  assert(delta>.03,'Composition failed to distinguish recordings');
  console.log('Same lead mode, field',n,'difference',delta.toFixed(3));
 }
 assert(diff(a.settled,other.settled)>100);
}
assert.deepEqual(a.mix.field,recording([174,659]).mix.field);
const long=recording([174,174,174,741],40);
const compare=recording([174,174,174,963],40);
assert.equal(long.duration,40);
assert(long.snapshots.byteLength<23000000);
assert(diff(long.mix.field,compare.mix.field)>.03);
console.log('Different final 10 seconds after 30 identical seconds passed. Same recording reproduced exactly.');
