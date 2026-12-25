import {previewLook,previewWave} from './app.js';
import {compose,makeCode,drawCode} from './gift-art.js';

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const ease='cubic-bezier(.23,1,.32,1)';
const art=$('#art'),stage=$('.stage'),audio=$('#audio');
const ui=$('#gift-ui').content.cloneNode(true);
$('#export').before(ui.querySelector('#gift'));
document.body.append(ui);
const openButton=$('#gift'),dialog=$('#atelier'),scene=$('.scene'),mount=$('.mount');
const peek=$('#peek'),peekCanvas=peek.querySelector('canvas');
// Borrow the current palette only for the light outside the paper.
const mat=$('.mat');
function edgeLight(){
  const stops=all('#palettePreview .strip i, .palette-row .sw');
  if(!stops.length)return;
  mat.style.setProperty('--tone-a',stops[Math.min(1,stops.length-1)].style.backgroundColor);
  mat.style.setProperty('--tone-b',stops[Math.min(2,stops.length-1)].style.backgroundColor);
}
new MutationObserver(edgeLight).observe($('#palettePreview'),{childList:true});
document.addEventListener('input',e=>{if(e.target.type==='color')edgeLight()});
edgeLight();
const tip=document.createElement('span');
tip.className='gift-tip';
tip.setAttribute('aria-hidden','true');
tip.append(openButton.querySelector('svg').cloneNode(true),'Gift preview');
stage.append(tip);
const syncReady=()=>{
  openButton.disabled=$('#export').disabled;
  stage.toggleAttribute('data-ready',!openButton.disabled&&!document.body.classList.contains('expanded'));
};
new MutationObserver(syncReady).observe($('#export'),{attributes:true,attributeFilter:['disabled']});
new MutationObserver(syncReady).observe(document.body,{attributes:true,attributeFilter:['class']});
syncReady();
function sound(){document.body.classList.toggle('sounding',!audio.paused)}
audio.addEventListener('play',sound);audio.addEventListener('pause',sound);sound();

function animate(el,frames,duration,delay=0){
  if(reduced.matches||!el.animate)return;
  return el.animate(frames,{duration,easing:ease,delay,fill:'backwards'});
}
function lift(items,delay=0){
  items.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],250,delay+i*45));
}
if(!openButton.disabled){
  animate(stage,[{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],420);
  lift(all('.swatches .sample'));
}
// Sample the pending look on a small, independent canvas. Never change selection.
let hoverTimer,hoverTarget;
function dismissPeek(){
  clearTimeout(hoverTimer);hoverTarget=null;peek.classList.remove('show');
}
function preview(b){
  if(hoverTarget!==b)dismissPeek();
  hoverTarget=b;
  hoverTimer=setTimeout(()=>{
    if(!b.isConnected||openButton.disabled||dialog.open||!b.matches(':hover')||!b.matches(previewable))return;
    const rect=b.getBoundingClientRect(),mode=b.dataset.mode;
    const kind=mode?'mode':$('#tabs [aria-selected=true]').textContent;
    const name=mode||b.querySelector('.thumb + span').textContent;
    const left=mode?rect.left+rect.width/2-101:$('.inspector').getBoundingClientRect().left-216;
    if(left<6)return;
    const top=mode?rect.bottom+10:rect.top+rect.height/2-116;
    const colors=previewLook(peekCanvas,kind,b.dataset.surface??name);
    if(!colors)return;
    peek.querySelector('b').textContent=name;
    const dots=peek.querySelector('span');
    dots.replaceChildren(...colors.slice(0,5).map(c=>{
      const i=document.createElement('i');i.style.background=c;return i;
    }));
    peek.style.left=Math.min(innerWidth-210,left)+'px';
    peek.style.top=Math.max(6,Math.min(innerHeight-248,top))+'px';
    peek.style.transformOrigin=mode?'50% 0':'100% 50%';
    peek.classList.add('show');
  },170);
}
const previewable='#modes button:not(.selected), #pane .sample:not(.selected)';
document.addEventListener('pointerover',e=>{
  if(!fine.matches||e.pointerType==='touch'||innerWidth<=1000)return;
  const b=e.target.closest(previewable);
  if(b&&b!==hoverTarget)preview(b);
});
document.addEventListener('pointerout',e=>{if(hoverTarget&&!hoverTarget.contains(e.relatedTarget))dismissPeek()});
for(const event of ['scroll','resize','blur','keydown','pointerdown'])window.addEventListener(event,dismissPeek,{passive:true});
art.addEventListener('pointermove',e=>{
  if(!fine.matches||art.classList.contains('orbit'))return;
  const x=reduced.matches?art.clientWidth/2-tip.offsetWidth/2:Math.min(art.clientWidth-tip.offsetWidth-12,e.offsetX+12);
  const y=reduced.matches?art.clientHeight-tip.offsetHeight-16:Math.min(art.clientHeight-tip.offsetHeight-12,e.offsetY+14);
  tip.style.transform='translate('+x+'px,'+y+'px)';
});
// The old frame lifts to reveal the new pigments. It is never part of export.
document.addEventListener('click',e=>{
  const b=e.target.closest('#modes button:not(.selected),.sample,.suggest,.wheel,.paper-chips button,.grid button,.choices button,.engine-switch button[aria-pressed=false],#views button[aria-pressed=false],#resetLook');
  if(!b||reduced.matches||!e.detail||openButton.disabled)return;
  const box=art.getBoundingClientRect();
  if(box.bottom<0||box.top>innerHeight)return;
  const previous=stage.querySelector('.curtain');
  previous?.remove();
  const cover=document.createElement('canvas');
  cover.className='curtain';cover.setAttribute('aria-hidden','true');
  cover.width=cover.height=Math.min(art.width,1200);
  cover.getContext('2d').drawImage(art,0,0,cover.width,cover.height);
  stage.append(cover);
  const x=Math.min(100,Math.max(0,100*(e.clientX-box.left)/box.width));
  const y=Math.min(100,Math.max(0,100*(e.clientY-box.top)/box.height));
  const radial=r=>'circle('+r+'% at '+(100-x)+'% '+(100-y)+'%)';
  requestAnimationFrame(()=>{
    const fx=animate(cover,[{clipPath:radial(145),opacity:1},{clipPath:radial(38),opacity:.32},{clipPath:radial(0),opacity:0}],b.dataset.mode?460:290);
    if(fx)fx.onfinish=()=>cover.remove();else cover.remove();
    if(b.dataset.mode)lift(all('.swatches .sample'));
  });
},true);

const titleFont=document.fonts.load('600 64px Cormorant','İğŞÇöı');
const paper=$('#paper'),save=$('#saveGift'),test=$('#scanGift');
const inscription=$('#inscription'),note=$('#secret'),destination=$('#destination');
const options=$('#customise'),details=$('#qrDetail'),status=$('#giftStatus');
const artwork=document.createElement('canvas');
let waves,qr,format='frame',method='note',value='',zoomed=false,backTarget;
const names={frame:'Framed art print',sleeve:'Record sleeve',card:'Gift card'};
const files={frame:'print',sleeve:'sleeve',card:'card'};
const description={
  note:'Anyone who scans can read the note. Audio stays on this device.',
  link:'Use a link your recipient can access. Audio stays on this device.'
};
function redraw(){
  value=(method==='note'?note:destination).value.trim();
  let issue='';
  if(method==='link'){
    try{
      const url=new URL(value);
      if(url.protocol!=='https:'||url.username||url.password)throw Error();
      value=url.href;
    }catch{issue='Enter a complete HTTPS link to enable the QR code.'}
  }else if(!value)issue='Write a note to include in your QR code.';
  if(!issue&&new TextEncoder().encode(value).length>480)issue='Shorten the message or link for a clearer print.';
  qr=issue?null:makeCode(value);
  $('#qrHelp').textContent=issue||description[method];
  $('#qrHelp').classList.toggle('error',Boolean(issue));
  save.disabled=test.disabled=!qr;
  status.textContent='';
  compose(paper,format,artwork,waves,inscription.value.trim()||'For you',qr,document.body.dataset.mode);
  paper.setAttribute('aria-label',names[format]+' with '+(inscription.value.trim()||'For you')+(qr?' and a QR code':''));
}
function setZoom(next){
  zoomed=next;
  scene.classList.toggle('closer',next);
  mount.setAttribute('aria-pressed',String(next));
  mount.setAttribute('aria-label',next?'Zoom out of gift':'Zoom in on gift');
  $('#zoomPaper span').textContent=next?'Full view':'View detail';
}
function zoom(event){
  const r=mount.getBoundingClientRect();
  const x=event.currentTarget===mount&&event.detail?(event.clientX-r.left)/r.width:.5;
  const y=event.currentTarget===mount&&event.detail?(event.clientY-r.top)/r.height:.5;
  $('.exhibit').style.transformOrigin=(x*100)+'% '+(y*100)+'%';
  setZoom(!zoomed);
}
mount.onclick=$('#zoomPaper').onclick=zoom;
function selectProduct(next,motion){
  if(next===format)return;
  if(innerWidth<=880&&dialog.scrollTop>40)dialog.scrollTo({top:0,behavior:motion&&!reduced.matches?'smooth':'instant'});
  setZoom(false);
  const product=$('.product');
  const direction=Object.keys(files).indexOf(next)>Object.keys(files).indexOf(format)?1:-1;
  if(motion&&!reduced.matches){
    const old=product.cloneNode(true);
    old.className='product departing';
    old.dataset.kind=format;
    old.setAttribute('inert','');old.setAttribute('aria-hidden','true');
    const copy=old.querySelector('canvas');
    copy.removeAttribute('id');copy.getContext('2d').drawImage(paper,0,0);
    $('.exhibit').append(old);
    const fx=animate(old,[{opacity:1,translate:'0'},{opacity:0,translate:(-direction*24)+'%'}],250);
    if(fx)fx.onfinish=()=>old.remove();else old.remove();
  }
  format=scene.dataset.kind=product.dataset.kind=next;
  all('#formats button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.format===next)));
  save.querySelector('span').textContent='Save '+files[format];
  redraw();
  if(motion)animate(product,[{opacity:0,translate:(direction*24)+'%'},{opacity:1,translate:'0'}],420);
}
all('#formats button').forEach(b=>b.onclick=e=>selectProduct(b.dataset.format,e.detail));
all('#qrType button').forEach(b=>b.onclick=()=>{
  method=b.dataset.qr;
  all('#qrType button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  note.hidden=method==='link';destination.hidden=!note.hidden;
  const control=note.hidden?destination:note;
  $('.hidden-note label').htmlFor=control.id;
  $('.hidden-note label').textContent=note.hidden?'QR link':'Hidden note';
  redraw();control.focus({preventScroll:true});
});
for(const el of [note,inscription,destination])el.addEventListener('input',redraw);
function scan(show,animated=true){
  options.hidden=show;details.hidden=!show;
  if(show){
    const canvas=$('#largeQR');
    canvas.width=canvas.height=840;
    drawCode(canvas.getContext('2d'),qr,0,0,840);
    $('#qrHeading').textContent=method==='note'?'Scan to read':'Scan to open';
    $('#qrContents').textContent=value;
    $('#qrHeading').focus({preventScroll:true});
  }else test.focus({preventScroll:true});
  if(animated)lift([...(show?details:options).children]);
  dialog.setAttribute('aria-labelledby',show?'qrHeading':'gift-head');
}
test.onclick=e=>scan(true,e.detail);
$('#backGift').onclick=e=>scan(false,e.detail);
save.onclick=()=>{
  if(!qr)return;
  const file='CYMATICS-'+files[format]+'.png';
  const metadata=paper.width+' × '+paper.height;
  status.textContent='Preparing PNG…';
  paper.toBlob(blob=>{
    if(!blob){status.textContent='Could not save this print. Try again.';return}
    const link=document.createElement('a');
    link.download=file;link.href=URL.createObjectURL(blob);
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    status.textContent='PNG ready · '+metadata;
  });
};
function openGift(e){
  if(openButton.disabled||dialog.open)return;
  dismissPeek();setZoom(false);
  backTarget=e.currentTarget===art?openButton:e.currentTarget;
  const original=art.getBoundingClientRect();
  artwork.width=artwork.height=art.width;
  artwork.getContext('2d').drawImage(art,0,0);
  waves=previewWave();
  all('#formats canvas').forEach(c=>{
    c.width=c.height=160;c.getContext('2d').drawImage(artwork,0,0,160,160);
  });
  options.hidden=false;details.hidden=true;
  dialog.setAttribute('aria-labelledby','gift-head');
  $('.product').dataset.kind=format;
  redraw();
  dialog.showModal();
  dialog.scrollTop=0;
  if(e.detail&&!reduced.matches){
    const r=mount.getBoundingClientRect();
    const dx=original.left+original.width/2-r.left-r.width/2,dy=original.top+original.height/2-r.top-r.height/2;
    const scale=Math.min(1.7,Math.max(.97,original.width/r.width));
    animate($('.room'),[{transform:'scale(1.11)',opacity:.5},{transform:'none',opacity:1}],500);
    animate($('.exhibit'),[{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:.28},{transform:'none',opacity:1}],500);
    lift([$('.gift-kicker'),...options.children],80);
  }
  Promise.all([document.fonts.ready,titleFont]).then(()=>{if(dialog.open)redraw()});
}
openButton.onclick=openGift;
art.addEventListener('click',e=>{
  if(!art.classList.contains('orbit')&&stage.hasAttribute('data-ready'))openGift(e);
});
function closeGift(animated){
  if(!dialog.open)return;
  const finish=()=>{dialog.close();backTarget?.focus({preventScroll:true})};
  if(animated&&!reduced.matches){
    const fx=animate(dialog,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.97)'}],200);
    if(fx){fx.onfinish=finish;return}
  }
  finish();
}
$('#leaveGift').onclick=e=>closeGift(e.detail);
dialog.addEventListener('cancel',e=>{
  e.preventDefault();
  if(!details.hidden)scan(false,false);
  else if(zoomed)setZoom(false);
  else closeGift(false);
});
dialog.addEventListener('click',e=>{
  if(e.target===dialog)closeGift(true);
});
dialog.addEventListener('keydown',e=>{
  if(!details.hidden||e.target.matches('input,textarea')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  const btns=all('#formats button'),i=btns.findIndex(b=>b.dataset.format===format);
  const next=btns[(i+(e.key==='ArrowRight'?1:2))%3];
  next.focus({preventScroll:true});
  selectProduct(next.dataset.format,false);
});

// IRIS follows the cursor inside its own button and relaxes on exit.
const eye=$('#modes [data-mode=IRIS]'),pupil=eye.querySelector('.pupil');
eye.addEventListener('pointermove',event=>{
 if(reduced.matches||event.pointerType==='touch')return;
 const box=eye.getBoundingClientRect();
 const x=(event.clientX-box.left)/box.width*2-1;
 const y=(event.clientY-box.top)/box.height*2-1;
 pupil.style.transform='translate('+x*2.85+'px,'+y*1.35+'px)';
});
const relax=()=>pupil.style.removeProperty('transform');
eye.addEventListener('pointerleave',relax);
eye.addEventListener('pointercancel',relax);
reduced.addEventListener('change',relax);

// Let the photograph slide out as the full-resolution raw PNG renders.
// Keep the original frame and the optional paper print as separate files.
let recentPrint;
art.addEventListener('studio-printed',({detail})=>{
 if(recentPrint)recentPrint.printBlob=detail.blob;
});
art.addEventListener('studio-capture',({detail})=>{
 recentPrint?.remove();
 const tray=document.createElement('aside');
 tray.className='instant';tray.setAttribute('aria-label','Instant print');
 tray.innerHTML='<div class="film-window"><div class="film-print"><canvas></canvas><div><b></b><span></span></div></div></div><nav aria-label="Photo actions"><button>Save photo</button><button aria-label="Close photo">✕</button></nav>';
 const {mode,time}=detail;
 const stamp=new Date(time*1000).toISOString().slice(time>=3600?11:14,22);
 const paper=tray.querySelector('.film-print'),frame=paper.querySelector('canvas');
 frame.width=frame.height=art.width;
 frame.getContext('2d').drawImage(art,0,0);
 paper.querySelector('b').textContent=mode;
 paper.querySelector('span').textContent=stamp;
 frame.setAttribute('aria-label',mode+' at '+stamp);
 const [download,close]=tray.querySelectorAll('button');
 download.prepend($('#saveGift svg').cloneNode(true));
 let timer;
 function dismiss(){
  clearTimeout(timer);
  if(recentPrint!==tray)return;
  if(tray.contains(document.activeElement))$('#export').focus({preventScroll:true});
  recentPrint=null;
  const fx=animate(tray,[{opacity:1},{transform:'translateY(20px)',opacity:0}],160);
  if(fx)fx.onfinish=()=>tray.remove();else tray.remove();
 }
 function later(){clearTimeout(timer);timer=setTimeout(dismiss,13500)}
 close.onclick=dismiss;
 download.onclick=async()=>{
  let original;
  if(tray.printBlob&&typeof createImageBitmap==='function'){
   try{original=await createImageBitmap(tray.printBlob,{resizeWidth:2048,resizeHeight:2048,resizeQuality:'high'})}catch{}
  }
  const canvas=document.createElement('canvas'),s=original?.width||frame.width,pad=Math.round(s*.06);
  canvas.width=s+pad*2;canvas.height=s+pad*4;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fffcf5';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(original||frame,pad,pad);original?.close();
  ctx.fillStyle='#322622';ctx.font='700 '+Math.round(s*.056)+'px Manrope, sans-serif';
  ctx.fillText(mode,pad,s+pad*2.86);
  ctx.font='500 '+Math.round(s*.05)+'px Manrope, sans-serif';ctx.textAlign='right';
  ctx.fillText(stamp,s+pad,s+pad*2.86);
  canvas.toBlob(blob=>{
   if(!blob){download.textContent='Try again';return}
   const link=document.createElement('a');
   link.download='CYMATICS-'+mode+'-instant-'+time.toFixed(2)+'.png';
   link.href=URL.createObjectURL(blob);link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),10000);
   dismiss();
  });
 };
 tray.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
 tray.onpointerenter=()=>clearTimeout(timer);
 tray.onpointerleave=later;
 tray.addEventListener('focusin',()=>clearTimeout(timer));
 tray.addEventListener('focusout',later);
 document.body.append(tray);recentPrint=tray;
 animate(paper,[{transform:'translateY(-101%)'},{transform:'translateY(3%) rotate(0)',offset:.74},{transform:'translateY(6%) rotate(4deg)'}],1050);
 animate(frame,[{filter:'brightness(1.8) saturate(.15)',opacity:.18},{filter:'none',opacity:1}],1260,140);
 lift([tray.querySelector('nav')],670);
 later();
});
