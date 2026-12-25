// A full-size capture must not freeze the live view or interrupt the print animation.
import {paint} from './paint.js';
import {registerSample} from './media.js';
self.onmessage=async({data:{clip,look,time,whole,size,map}})=>{
 try{
  registerSample(look.material,map);
  const target=new OffscreenCanvas(size,size);
  paint(target,clip,look,time,whole);
  const blob=await target.convertToBlob({type:'image/png'});
  self.postMessage({blob});
 }catch{self.postMessage({fallback:true})}
};
