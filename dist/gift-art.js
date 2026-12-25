// The QR carries only the chosen text or HTTPS URL. No external API or upload.
import QRCode from './vendor/qr.js';
export function makeCode(value) {
  const qr=new QRCode(0,0);
  qr.addData(String.fromCharCode(...new TextEncoder().encode(value)));
  qr.make();
  return qr;
}
export function drawCode(ctx,qr,x,y,size){
  const n=qr.getModuleCount(),pitch=Math.floor(size/(n+8));
  const pad=Math.floor((size-n*pitch)/2);
  ctx.fillStyle='#fff';
  ctx.fillRect(x,y,size,size);
  ctx.fillStyle='#14110f';
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    if(qr.isDark(row,col))ctx.fillRect(x+pad+col*pitch,y+pad+row*pitch,pitch,pitch);
  }
}
function line(ctx,x1,y1,x2,y2,stroke) {
  ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function text(ctx,value,x,y,width,size,color,align='left',type='Cormorant'){
  ctx.textAlign=align;
  ctx.fillStyle=color;
  ctx.font='600 '+size+'px '+type+', sans-serif';
  const fit=Math.min(1,width/Math.max(1,ctx.measureText(value).width));
  if(fit<1)ctx.font='600 '+Math.floor(size*fit)+'px '+type+', sans-serif';
  ctx.fillText(value,x,y,width);
}
function wave(ctx,samples,start,y,width,color){
  const count=Math.floor(width/12);
  ctx.fillStyle=color;
  for(let i=0;i<count;i++){
    const lo=Math.floor(i*samples.length/count),hi=Math.floor((i+1)*samples.length/count);
    let amplitude=0;
    for(let j=lo;j<hi;j++)amplitude=Math.max(amplitude,samples[j]);
    const height=6+amplitude*74;
    ctx.fillRect(start+i*12,y-height/2,5,height);
  }
}
// Render the printable design once. The room, frame, record and envelope are
// presentation only. The downloadable PNG uses these exact pixels.
export function compose(canvas,kind,art,waves,title,qr,mode){
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  const ink='#28221d',accent='#966537',paper='#faf6eb';
  const isCard=kind==='card',isSleeve=kind==='sleeve';
  const w=isCard?2520:2000,h=isCard?1440:isSleeve?2000:2500;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.fillStyle=isSleeve?'#191817':paper;ctx.fillRect(0,0,w,h);
  const mark='C Y M A T I C S';
  if(isCard){
    ctx.drawImage(art,74,74,1292,1292);
    text(ctx,mark,1940,255,930,39,accent,'center','Manrope');
    text(ctx,title,1940,575,965,162,ink,'center');
    wave(ctx,waves,1610,715,660,accent);
    if(qr)drawCode(ctx,qr,1740,860,400);
  }else if(isSleeve){
    // Extend the edge color into the spine, preserving the complete square.
    ctx.drawImage(art,0,0,1,art.height,0,0,210,1580);
    ctx.drawImage(art,art.width-1,0,1,art.height,1790,0,210,1580);
    ctx.fillStyle='#14110f88';ctx.fillRect(0,0,2000,1580);
    ctx.drawImage(art,210,0,1580,1580);
    ctx.save();ctx.translate(124,1490);ctx.rotate(-Math.PI/2);
    text(ctx,mark,0,0,980,42,'#fff6e2','left','Manrope');
    ctx.restore();
    ctx.fillStyle=paper;ctx.fillRect(0,1580,w,420);
    text(ctx,title,88,1773,1370,145,ink);
    text(ctx,mark+'     /     '+mode,95,1900,650,34,accent,'left','Manrope');
    wave(ctx,waves,730,1888,722,accent);
    if(qr)drawCode(ctx,qr,1580,1625,330);
  }else{
    ctx.drawImage(art,120,120,1760,1760);
    text(ctx,title,114,2135,1250,162,ink);
    wave(ctx,waves,124,2252,1200,accent);
    text(ctx,mark+'     /     '+mode,122,2380,1250,39,ink,'left','Manrope');
    line(ctx,1414,1998,1414,2380,'#c7bfac');
    if(qr)drawCode(ctx,qr,1490,1990,390);
  }
}
