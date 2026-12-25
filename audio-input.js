const RATE=12000;


function waveBlob(channels,rate){
 const count=channels[0].length, stride=channels.length*2;
 const buffer=new ArrayBuffer(44+count*stride),header=new DataView(buffer);
 const ascii=(offset,value)=>[...value].forEach((ch,i)=>header.setUint8(offset+i,ch.charCodeAt(0)));
 ascii(0,'RIFF');header.setUint32(4,buffer.byteLength-8,true);
 ascii(8,'WAVE');ascii(12,'fmt ');header.setUint32(16,16,true);
 header.setUint16(20,1,true);header.setUint16(22,channels.length,true);
 header.setUint32(24,rate,true);header.setUint32(28,rate*stride,true);
 header.setUint16(32,stride,true);header.setUint16(34,16,true);
 ascii(36,'data');header.setUint32(40,count*stride,true);
 for(let i=0;i<count;i++)for(let ch=0;ch<channels.length;ch++){
  header.setInt16(44+i*stride+2*ch,Math.round(32767*Math.max(-1,Math.min(1,channels[ch][i]))),true);
 }
 return new Blob([buffer],{type:'audio/wav'});
}

export async function decodeClip(input){
 // Keep the original file for playback. Decode at the analysis rate so the
 // full song and the playback clock share one duration without a 30s cut.
 const file=input instanceof Blob?input:new Blob([input],{type:'audio/wav'});
 const decoder=new OfflineAudioContext(1,1,RATE);
 const source=await decoder.decodeAudioData(await file.arrayBuffer());
 const samples=source.getChannelData(0).slice();
 if(source.numberOfChannels>1){
  const right=source.getChannelData(1);
  let mono=0,left=0;
  for(let i=0;i<samples.length;i++){
   left+=samples[i]**2;
   samples[i]=(samples[i]+right[i])*.5;
   mono+=samples[i]**2;
  }
  // Opposite-phase stereo can otherwise cancel the entire recording.
  if(mono<left*.0001)samples.set(source.getChannelData(0));
 }
 return {samples,rate:source.sampleRate,blob:file};
}

export function calibrationTone(hz) {
 const samples=Float32Array.from({length:8*RATE},(_,i)=>
  .12*Math.sin(2*Math.PI*hz*i/RATE)*Math.min(1,i/360,(8*RATE-i-1)/360));
 return {samples,rate:RATE,blob:waveBlob([samples],RATE),tone:hz};
}

export function simulate(worker,input,onProgress){
 return new Promise((resolve,reject)=>{
  worker.onmessage=({data})=>{
   if(data.error)reject(Error(data.error));
   else if(data.progress!==undefined)onProgress(data.progress);
   else resolve(data);
  };
  worker.onerror=event=>reject(Error(event.message));
  worker.postMessage({samples:input.samples,rate:input.rate,tone:input.tone},[input.samples.buffer]);
 });
}
