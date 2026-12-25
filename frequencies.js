import {frequencyFacts} from './cymavis.js';

// The union of the CymaVis frequency guide, its Solfeggio guide and the
// Chladni simulator's shortcuts. A tone listed twice has one button.
export const presets = [...new Set([
 40, 100, 256, 432, 440, 528,                       // cymavis.com/frequency
 174, 285, 396, 417, 528, 639, 741, 852, 963,        // /learn/solfeggio-frequencies
 60, 120, 220, 440, 528, 880, 1760, 3520             // /chladni
])].sort((a,b)=>a-b);

export const inRange=hz=>Number.isFinite(hz)&&hz>=20&&hz<=5000;

// The MCP cymatics_link result for the classic square mode (integer f).
export function referenceLink(hz){
 if(!inRange(hz))throw RangeError('Outside the CymaVis simulator range');
 return 'https://cymavis.com/chladni?f='+Math.round(hz)+'&mode=chladni&color=gold&utm_source=cymavis-mcp&utm_medium=agent';
}

export function shownFrequency(clip,time,whole){
 if(clip.tone)return clip.tone;
 if(whole)return clip.wholeHz;
 const index=Math.max(0,Math.min(clip.frames.length-1,Math.floor(time*clip.fps)));
 return clip.resonances[index];
}

export function describe(hz){
 if(!inRange(hz))return 'No active mode';
 const {note,chladniMode}=frequencyFacts(hz);
 return Number(hz.toFixed(2))+' Hz · '+note+' · '+chladniMode;
}
