import assert from 'node:assert/strict';
import {calibrationTone} from '../dist/audio-input.js';
import {renderPlate} from '../dist/plate-art.js';
import {frequencyFacts} from '../dist/cymavis.js';
import {shownFrequency} from '../dist/frequencies.js';

globalThis.self={};
let result;
globalThis.postMessage=message=>{if(message.progress===undefined)result=message};
await import('../dist/sim-worker.js');
const run=input=>{
 result=null;
 self.onmessage({data:input});
 assert(!result.error,result.error);
 return result;
};
let marks=0;
const ctx={
 setTransform(){},fillRect(...coords){assert(coords.every(Number.isFinite));marks++},
 createPattern(){},strokeRect(){},save(){},restore(){},beginPath(){},clip(){},rect(){}
};
const canvas={width:1024,getContext:()=>ctx};
globalThis.document={createElement:()=>({...canvas})};
const style={mode:'NYX',material:'Gold',surface:0,colors:['#ffd699'],strength:75,fx:new Set()};
function verifyDrawing(clip,whole){
 marks=0;
 renderPlate(canvas,clip,style,.37,whole);
 assert(marks>clip.count);
}
for(const hz of [20,440,528,5000]){
 const input=calibrationTone(hz);
 const clip=run(input);
 assert.equal(clip.wholeHz,hz);
 assert(clip.resonances.every(f=>f===hz));
 verifyDrawing(clip,true);
 verifyDrawing(clip,false);
 const measured=run({samples:input.samples.slice(12000,24000),rate:input.rate});
 const observed=shownFrequency(measured,.5,false);
 assert(Math.abs(observed-hz)<.1,'Peak mismatch at '+hz+' Hz: '+observed);
 assert.equal(frequencyFacts(observed).chladniMode,frequencyFacts(hz).chladniMode);
 assert.equal(frequencyFacts(measured.wholeHz).chladniMode,frequencyFacts(hz).chladniMode);
 console.log('Tone, audio analysis and grain snapshots OK',hz,observed,measured.wholeHz);
}
const silent=run({samples:new Float32Array(12000),rate:12000});
assert.equal(silent.wholeHz,0);
assert(silent.resonances.every(f=>!f));
