// These are local pigment and surface samples, not substitute artwork.
// Keep decoded channels registered to the same UV space at every output size.
export const finishes={
  Watercolor:'wash', Acrylic:'acrylic', Pastel:'stick', 'Colored ink':'ink',
  'Spray paint':'aerosol','Poured acrylic':'pour',Opal:'opal','Pearlescent pigment':'pearl'
};
const scans=new Map();
export function medium(name){return scans.get(finishes[name])}
let loading;
export function loadMedia(){
 if(typeof Image==='undefined')return Promise.resolve();
 return loading??=Promise.all(Object.values(finishes).map(async key=>{
   const image=new Image();
   image.src=new URL('./assets/media/'+key+'.webp',import.meta.url).href;
   try{
    await image.decode();
    const tile=document.createElement('canvas');
    tile.width=tile.height=1024;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,1024,1024);
    scans.set(key,ctx.getImageData(0,0,1024,1024).data);
    tile.width=tile.height=1;
   }catch{
    // The procedural pigment still works if individual maps cannot decode.
    console.warn('Using procedural pigment for '+key);
   }
 }));
}
export function registerSample(name,map){
 if(map&&finishes[name])scans.set(finishes[name],map);
}
