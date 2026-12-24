import {frequencyFacts} from './cymavis.js';
import {presets,inRange,shownFrequency,describe} from './frequencies.js';
import {sampleEffect} from './samples.js';
import {modes,materials} from './presets.js';
import {texture} from './art.js';
import {decorate} from './effects.js';
import {renderPlate} from './plate-art.js';
import {renderStudio} from './studio-art.js';
import {decodeClip, calibrationTone, simulate} from './audio-input.js';
import {renderRelief,releaseRelief} from './relief.js';
const $=s=>document.getElementById(s);
const paths={audio:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',analysis:'M3 18v-4m5 4V7m5 11V4m5 14v-9',volume:'M3 10h4l5-4v12l-5-4H3z M16 8q5 4 0 8',restart:'M5 9a8 8 0 1 1-1 6 M4 4v6h6',play:'m8 5 11 7-11 7z',pause:'M8 5v14m7-14v14',layers:'m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',image:'M3 4h18v16H3z M4 17l5-6 4 4 3-4 5 6 M7 8h1',video:'M3 6h13v12H3z M16 10l5-3v10l-5-3',download:'M12 3v11m-5-5 5 5 5-5 M4 16v4h16v-4',camera:'M3 7h4l2-3h6l2 3h4v13H3z M15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',adjust:'M3 6h8m4 0h6M3 12h2m4 0h12M3 18h10m4 0h4 M11 3v6M5 9v6m8 0v6'};
Object.assign(paths,{
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.5',
 close:'m5 5 14 14M19 5 5 19',chevron:'m6 9 6 6 6-6',
 upload:'M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M7 9l5-5 5 5M12 4v12',
 restart:'M5 5v14m14 0L8 12l11-7z',play:'M8 5.5v13L19 12z',pause:'M8.5 5.5v13m7-13v13',
 repeat:'m16 2 3.5 3.5L16 9M19 5.5H7A4 4 0 0 0 3 9.5V12m5 10-3.5-3.5L8 15m-3 3.5h12a4 4 0 0 0 4-4V12',
 volume:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M18.8 5.8q6.2 6.2 0 12.4',
 muted:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
 reset:'M4 5v5h5m-5 0a8.6 8.6 0 1 1 1.5 7',
 studio:'M12 2C7 6 7 18 12 22c5-4 5-16 0-20ZM2 12c4-5 16-5 20 0-4 5-16 5-20 0ZM5 5c0 8 6 14 14 14 0-8-6-14-14-14Zm14 0C11 5 5 11 5 19c8 0 14-6 14-14Z',
 grain:'M4 6h.1M12 6h.1M20 6h.1M8 12h.1M16 12h.1M4 18h.1M12 18h.1M20 18h.1',
 cube:'M12 2.5 21 7.5v10l-9 5-9-5v-10zM3 7.5l9 5 9-5m-9 5v10',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',shrink:'M9 4v5H4m11-5v5h5m0 6h-5v5m-6 0v-5H4',
 check:'m4 12 5 5 11-11',orbit:'M4 9c-5 3-1 7 8 7s13-4 8-7M9 13l4 3-4 3M5 12a7 7 0 0 1 14 0M7 18q5 5 10 0',
 NYX:'M20 15.1A9.1 9.1 0 0 1 9 3.2 9.3 9.3 0 1 0 20 15.1ZM16 2v6m-3-3h6m2 4v2m-1-1h2',
 GAIA:'M5 18C.5 5.5 13 6 20.5 3 21 14 18 22 5 18Zm-2 3L16 8m-7 7v-4m3 1h4',
 IRIS:'M2 12C8 3 16 3 22 12 16 21 8 21 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 3V1m0 22v-2'
});
function icon(n){return '<svg viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n==='grain'?3:n==='pause'?3.5:1.55)+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('emblem').innerHTML='<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width=".9">'+Array.from({length:8},(_,i)=>'<ellipse cx="20" cy="20" rx="8" ry="18" transform="rotate('+i*22.5+' 20 20)"/>').join('')+'</svg>';
const state={engine:'studio',mode:'NYX',tab:'Material',view:'Whole-clip artwork',surface:0,material:'Gold',colors:[],fx:new Set(),strength:75,effectStrength:85,picker:'Wheel',active:0,palette:'Sound palette',yaw:-.42,tilt:.84};
const looks=new Map();
const motionOK=matchMedia('(prefers-reduced-motion: no-preference)');
function slide(target,amount=6){
 if(!motionOK.matches||!window.gsap)return;
 gsap.fromTo(target,{y:amount,opacity:.35},{y:0,opacity:1,duration:.22,ease:'power2.out',overwrite:true,clearProps:'transform,opacity'});
}
const buttonIcon=(id,name,label)=>{
 const b=$(id);
 b.innerHTML=icon(name);
 b.title=label;
 b.setAttribute('aria-label',label);
};
function trackFill(input){
 input.style.setProperty('--amount',(input.valueAsNumber-Number(input.min))*100/(Number(input.max)-Number(input.min))+'%');
}
function trackAll(){document.querySelectorAll('input[type=range]:not(#seek)').forEach(trackFill)}
document.addEventListener('input',e=>{if(e.target.type==='range')trackFill(e.target)});
let alertTimeout;
function notice(message,duration=3200){
 clearTimeout(alertTimeout);
 $('message').textContent=message;
 if(message&&duration)alertTimeout=setTimeout(()=>$('message').textContent='',duration)
}
const audio=$('audio');audio.volume=.8;
let data,previewTone,frameTime=0,lastTick=-1,exporting=false;
const mode=()=>modes[state.mode];
const stamp=t=>{const seconds=Math.max(0,Math.floor(t));return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};
function soundPalette(base=mode().colors){
 const tones=[...base];
 if(!data)return tones;
 const centroid=data.frames.reduce((sum,frame)=>sum+frame[3],0)/data.frames.length;
 const warmth=Math.min(.11,Math.max(-.09,(centroid-1600)/15500));
 return tones.map(color=>'#'+color.match(/\w\w/g).map((part,i)=>Math.min(255,Math.round(parseInt(part,16)*(1+warmth*(i-1)))).toString(16).padStart(2,'0')).join(''))
}
const suggested=()=>soundPalette(materials[state.mode]?.[state.material]||mode().colors);
function rememberLook(){
 const {surface,material,colors,fx,strength,effectStrength,picker,active,palette}=state;
 looks.set(state.mode,{surface,material,colors,fx,strength,effectStrength,picker,active,palette});
}
function setMode(m,reset=false){
 const prev=state.mode;
 if(prev!==m&&state.colors.length)rememberLook();
 state.mode=m;
 if(looks.has(m)&&!reset)Object.assign(state,looks.get(m));
 else Object.assign(state,{surface:0,material:Object.keys(mode().materials)[0],fx:new Set(m==='NYX'?['Particles']:[]),strength:75,effectStrength:85,active:0,palette:'Sound palette'});
 if(state.palette==='Sound palette'){state.colors=suggested();state.active=Math.min(state.colors.length-1,state.active)}
 document.body.dataset.mode=document.documentElement.dataset.mode=m;
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bar').trim();
 for(const button of $('modes').children){
  const current=button.dataset.mode===m;
  button.classList.toggle('selected',current);button.setAttribute('aria-pressed',String(current));
 }
 $('edition').textContent=m+' / '+mode().sub;$('series').textContent=m+' collection';$('artname').textContent=mode().title;
 inspector();draw();update();
 if(prev!==m){slide($('pane'));slide(document.querySelector('.caption'),4)}
}
$('modes').innerHTML=Object.entries(modes).map(([m,v])=>'<button data-mode="'+m+'" title="'+v.sub+'" aria-label="'+m+', '+v.sub+'">'+icon(m)+'<span><strong>'+m+'</strong><small>'+v.sub+'</small></span></button>').join('');
$('modes').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.mode!==state.mode)setMode(b.dataset.mode)};
$('resetLook').onclick=()=>{setMode(state.mode,true);notice('Appearance reset')};
document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>{
 document.body.dataset.panel=button.dataset.panel;
 for(const b of document.querySelectorAll('.mobile-nav [data-panel]'))b.setAttribute('aria-pressed',String(b===button));
 update();
});

const tabs=['Surface','Material','Palette','Effects'];
function inspector(){
 const p=$('pane'),tab=state.tab;
 p.replaceChildren();$('palettePreview').replaceChildren();
 $('tabs').innerHTML=tabs.map(t=>'<button role="tab" id="tab'+t+'" aria-controls="pane" aria-selected="'+(tab===t)+'" tabindex="'+(tab===t?0:-1)+'">'+t+'</button>').join('');
 p.setAttribute('aria-labelledby','tab'+tab);
 if(tab==='Palette'){palette(p);return}
 const labels=tab==='Material'?Object.keys(mode().materials):tab==='Surface'?mode().surface:mode().effects;
 const grid=document.createElement('div');grid.className='swatches';p.append(grid);
 labels.forEach((name,i)=>{
  const active=tab==='Material'?state.material===name:tab==='Surface'?state.surface===i:state.fx.has(name);
  const b=document.createElement('button');b.className='sample'+(active?' selected':'');b.setAttribute('aria-pressed',active);
  const check=active?'<span class="check">'+icon('check')+'</span>':'';
  b.innerHTML='<span class="thumb"></span><span>'+name+'</span>'+check;
  if(tab==='Material'){
   const at={NYX:0,GAIA:6,IRIS:12}[state.mode]+i;
   const photo=document.createElement('i');photo.className='material-atlas';
   photo.style.backgroundPosition=(at%3)*50+'% '+Math.floor(at/3)*20+'%';
   b.firstChild.append(photo);
  }else if(tab==='Effects'){
   b.firstChild.append(sampleEffect(state,name));
  }else{
   const img=state.mode==='GAIA'?'assets/'+['paper','linen','sketch','kraft'][i]+'.webp':texture(state.mode,i).toDataURL();
   b.firstChild.style.backgroundImage='url("'+img+'")';
  }
  b.onclick=()=>{
   if(tab==='Material'){
    state.material=name;
    if(state.palette==='Sound palette'){state.colors=suggested();state.active=0}
   }else if(tab==='Surface')state.surface=i;
   else if(state.fx.has(name))state.fx.delete(name);else state.fx.add(name);
   inspector();draw();
   p.querySelectorAll('.sample')[i]?.focus({preventScroll:true})
  };
  grid.append(b)
 });
 if(tab!=='Surface'){
  const l=document.createElement('label');l.className='ins-foot';
  const fx=tab==='Effects',key=fx?'effectStrength':'strength',label=fx?'Effect strength':'Intensity';
  l.innerHTML=label+' <input aria-label="'+label+'" type="range" min="10" max="100" value="'+state[key]+'"><output>'+state[key]+'%</output>';
  l.querySelector('input').oninput=e=>{state[key]=+e.target.value;l.lastChild.textContent=state[key]+'%';draw()};
  p.append(l);trackFill(l.querySelector('input'));
 }
 $('palettePreview').innerHTML='<div class="palette-caption">'+state.palette+'<button id="editPalette">Edit</button></div><button class="strip" aria-label="Edit palette">'+state.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</button>';
 $('palettePreview').querySelectorAll('button').forEach(b=>b.onclick=()=>openTab('Palette'));
}
function openTab(tab){
 if(tab===state.tab)return;
 state.tab=tab;inspector();$('tabs').children[tabs.indexOf(tab)].focus({preventScroll:true});
 slide($('pane'));
}
$('tabs').onclick=e=>{if(e.target.matches('button'))openTab(e.target.textContent)};
$('tabs').onkeydown=e=>{
 let index=tabs.indexOf(state.tab);
 if(e.key==='Home')index=0;else if(e.key==='End')index=3;
 else if(['ArrowRight','ArrowLeft'].includes(e.key))index=(index+(e.key==='ArrowRight'?1:3))%4;else return;
 e.preventDefault();openTab(tabs[index]);
};

// The wheel is drawn from the very same HSL function as the click target.
let wheelImage;
function wheelSurface(){
 if(wheelImage)return wheelImage;
 const size=420,half=size/2,c=document.createElement('canvas');
 c.width=c.height=size;
 const ctx=c.getContext('2d'),img=ctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=x-half,dy=y-half,r=Math.min(1,Math.hypot(dx,dy)/half);
  const color=hsl((360-Math.atan2(dy,dx)*180/Math.PI)%360,90,100-50*r);
  const i=4*(y*size+x);
  for(let n=0;n<3;n++)img.data[i+n]=parseInt(color.slice(1+n*2,3+n*2),16);
  img.data[i+3]=255
 }
 ctx.putImageData(img,0,0);
 return wheelImage='url('+c.toDataURL()+')';
}
function choose(color){state.colors[state.active]=color;state.palette='Custom palette';inspector();draw()}
function palette(p){
 function row(cls){const el=document.createElement('div');el.className=cls;p.append(el);return el}
 function btn(parent,label,fn,active=false){const b=document.createElement('button');b.textContent=label;b.className=active?'selected':'';if(parent.classList.contains('choices')&&label!=='− Color'&&label!=='+ Color')b.setAttribute('aria-pressed',String(active));b.onclick=fn;parent.append(b);return b}
 const presets=row('choices');for(const n of ['Sound palette','Custom palette'])btn(presets,n,()=>{state.palette=n;if(n==='Sound palette'){state.colors=suggested();state.active=0}inspector();draw()},state.palette===n);
 const colors=row('palette-row');state.colors.forEach((v,i)=>{const b=btn(colors,'',()=>{state.active=i;inspector()},i===state.active);b.classList.add('sw');b.style.background=v;b.setAttribute('aria-label','Select color '+v)});
 const edits=row('choices');btn(edits,'+ Color',()=>{state.colors.push('#c99c94');state.active=state.colors.length-1;choose('#c99c94')}).disabled=state.colors.length>=8;btn(edits,'− Color',()=>{state.colors.splice(state.active,1);state.active=0;choose(state.colors[0])}).disabled=state.colors.length<2;
 const switcher=row('choices');for(const n of ['Wheel','Grid'])btn(switcher,n,()=>{state.picker=n;inspector()},state.picker===n);
 if(state.picker==='Wheel'){const w=btn(p,'',e=>{if(!e.detail){native.click();return}const box=w.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;choose(hsl((360-Math.atan2(y,x)*180/Math.PI+360)%360,90,100-50*Math.min(1,Math.hypot(x,y)/(box.width/2))))});w.className='wheel';w.style.backgroundImage=wheelSurface();w.style.display='block';w.setAttribute('aria-label','Choose hue on color wheel');const native=document.createElement('input');native.type='color';native.value=state.colors[state.active];native.hidden=true;native.oninput=e=>choose(e.target.value);p.append(native)}
 else{const grid=row('grid');for(let i=0;i<40;i++){const color=hsl(i%8*45,70,82-Math.floor(i/8)*13),b=btn(grid,'',()=>choose(color));b.style.background=color;b.setAttribute('aria-label','Choose '+color)}}
 const editor=row('colorValue');
 editor.innerHTML='<span>Selected color</span><strong>'+state.colors[state.active].toUpperCase()+'</strong><input type="color" aria-label="Pick exact color" value="'+state.colors[state.active]+'">';
 const colorInput=editor.querySelector('input');
 colorInput.oninput=()=>{
  state.palette='Custom palette';state.colors[state.active]=colorInput.value;editor.querySelector('strong').textContent=colorInput.value.toUpperCase();
  colors.children[state.active].style.background=colorInput.value;draw()
 };
 colorInput.onchange=()=>inspector();
 const title=row('pane-title');title.textContent='Suggested palettes';for(const [i,comb] of [mode().colors,mode().alternate].entries()){const b=btn(p,'',()=>{state.colors=[...comb];state.active=0;choose(comb[0])});b.className='suggest';b.setAttribute('aria-label','Apply suggested palette '+(i+1));b.innerHTML=comb.map(c=>'<i style="background:'+c+'"></i>').join('')}
}
function hsl(h,s,l){s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)}
let keepWhole=false;
const live=()=>state.view==='Live video';
function views(){
 const labels=['Whole-clip artwork','Live video'];
 const liveNow=live();
 $('views').innerHTML=labels.map((v,i)=>'<button class="view" aria-pressed="'+(state.view===v)+'" title="'+v+'">'+icon(i?'audio':'image')+(i?'Live':'Whole clip')+'</button>').join('');
 [...$('views').children].forEach((b,i)=>b.onclick=()=>{
  state.view=labels[i];keepWhole=i===0;views();draw();$('views').children[i].focus({preventScroll:true})
 });
 $('export').innerHTML=icon(liveNow?'camera':'download')+(liveNow?'Capture frame':'Export PNG');
 $('export').title='Save a 4096 × 4096 PNG';
 $('canvasView').textContent=liveNow?'Live video':'Whole clip';
 $('viewHint').textContent=liveNow?'Follow the current note as it plays.':data?.tone?'See the settled pattern for this tone.':'The song unfolds from center to edge.';
}
function paint(canvas,data,state,time,whole){
 const render={studio:renderStudio,plate:renderPlate,relief:renderRelief}[state.engine];
 const geometry=render(canvas,data,state,time,whole);
 decorate(canvas,state,geometry,whole?0:time);
}
function selectEngine(engine){
 if(state.engine===engine)return;
 state.engine=engine;
 for(const n of ['studio','plate','relief'])$(n+'Engine').setAttribute('aria-pressed',String(engine===n));
 const relief=engine==='relief';
 $('rotateHint').hidden=!relief;
 $('art').classList.toggle('orbit',relief);
 $('art').tabIndex=relief?0:-1;
 if(!relief)releaseRelief();
 draw();slide($('art'),3);
}
for(const n of ['studio','plate','relief'])$(n+'Engine').onclick=()=>selectEngine(n);
let grab;
const stage=$('art');
stage.addEventListener('pointerdown',e=>{
 if(state.engine!=='relief')return;
 stage.setPointerCapture(e.pointerId);
 grab=[e.clientX,e.clientY,state.yaw,state.tilt];
});
function turn(yaw,tilt){
 state.yaw=yaw;state.tilt=Math.min(1.34,Math.max(.05,tilt));draw()
}
let rotateFrame;
stage.addEventListener('pointermove',e=>{
 if(!grab||!stage.hasPointerCapture(e.pointerId))return;
 const x=grab[2]+(e.clientX-grab[0])*5/stage.clientWidth,y=grab[3]+(e.clientY-grab[1])*2.4/stage.clientHeight;
 cancelAnimationFrame(rotateFrame);
 rotateFrame=requestAnimationFrame(()=>turn(x,y));
});
stage.addEventListener('lostpointercapture',()=>grab=null);
$('recenter').onclick=()=>turn(-.42,.84);
stage.onkeydown=e=>{
 if(state.engine!=='relief')return;
 if(e.key==='Home')$('recenter').click();
 else if(e.key.startsWith('Arrow'))turn(state.yaw+({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0),state.tilt+({ArrowUp:-.1,ArrowDown:.1}[e.key]||0));
 else return;
 e.preventDefault();
};
function focusArt(open){
 document.body.classList.toggle('expanded',open);
 for(const el of document.querySelectorAll('.mast,.mobile-nav,.left,.inspector,footer'))el.inert=open;
 buttonIcon('expand',open?'shrink':'expand',open?'Exit expanded view':'Expand artwork');
 $('expand').focus({preventScroll:true});
 draw();
}
$('expand').onclick=()=>focusArt(!document.body.classList.contains('expanded'));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('expanded'))focusArt(false);
 if(e.code==='Space'&&!e.repeat&&!$('notes').open&&['BODY','CANVAS'].includes(e.target.tagName)){
  e.preventDefault();$('play').click()
 }
});
stage.getContext('2d',{willReadFrequently:true});
// Keep a small, live return target between the phone controls when editing
// below the artwork. Copy the last frame instead of drawing a second scene.
const phone=matchMedia('(max-width:740px)');
const backToArt=$('backToArt'),mini=backToArt.querySelector('canvas');
let outOfView=false;
function refreshMini(){
 backToArt.hidden=!outOfView||!phone.matches||!data;
 if(!backToArt.hidden)mini.getContext('2d').drawImage(stage,0,0,mini.width,mini.height);
}
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 outOfView=entry.intersectionRatio<.25&&entry.boundingClientRect.top<0;
 refreshMini();
},{threshold:[0,.25]}).observe(stage);
phone.addEventListener('change',refreshMini);
backToArt.onclick=()=>{
 $('expand').focus({preventScroll:true});
 document.querySelector('.center').scrollIntoView({block:'start',behavior:motionOK.matches?'smooth':'instant'});
};
let previousCaption='';
function draw(){
 if(!data)return;
 const c=$('art'),side=Math.round(Math.min(c.clientWidth,c.clientHeight));
 if(!side)return;
 const budget=live()&&!audio.paused?(state.engine==='plate'?830:state.mode==='NYX'?720:600):1920;
 const w=Math.min(budget,Math.round(side*Math.max(1.5,Math.min(2,devicePixelRatio))));
 if(c.width!==w||c.height!==w)c.width=c.height=w;
 frameTime=live()?audio.currentTime:data.duration;
 const preview=state.engine!=='plate'&&previewTone;
 const display=preview||data,whole=!!preview||!live();
 paint(c,display,state,frameTime,whole);
 if(outOfView)refreshMini();
 const hz=shownFrequency(display,frameTime,whole);
 c.parentElement.style.background=mode().background[state.surface];
 const composite=whole&&display.mix;
 const caption=[hz,composite?.modeCount,display.duration,state.mode,state.material,state.surface,state.engine].join('/');
 if(caption===previousCaption)return;
 previousCaption=caption;
 if(composite){
  const n=composite.modeCount;
  $('resonance').innerHTML=n+' mode'+(n>1?'s':'')+'<small><span>Whole clip</span><span>'+stamp(Math.round(display.duration))+'</span></small>';
 }else if(hz){
  const facts=frequencyFacts(hz);
  $('resonance').innerHTML=Number(hz.toFixed(2))+' Hz<small><span>'+facts.note+'</span><span>Mode '+facts.chladniMode+'</span></small>';
 }else $('resonance').textContent='No active mode';
 $('materialline').textContent=state.material+' on '+mode().surface[state.surface].toLowerCase();
 c.setAttribute('aria-label',mode().title+', '+$('materialline').textContent+', '+(composite?$('resonance').innerText:describe(hz))+(state.engine==='relief'?'. Drag or use arrow keys to rotate.':''));
}
function graph(id,values,waveform){
 const el=$(id),ctx=el.getContext('2d');
 const w=el.clientWidth*2,h=el.clientHeight*2;
 if(!w||!h)return;
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 else ctx.clearRect(0,0,w,h);
 const style=getComputedStyle(document.documentElement);
 const accent=style.getPropertyValue('--accent').trim(),progress=audio.currentTime/data.duration;
 ctx.fillStyle=accent;
 if(!waveform){
  const gradient=ctx.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,style.getPropertyValue('--thumb').trim());
  gradient.addColorStop(.55,accent);gradient.addColorStop(1,accent+'68');
  ctx.fillStyle=gradient;
 }
 const count=waveform?Math.min(values.length,Math.floor(w/5)):values.length;
 const step=w/count;
 for(let i=0;i<count;i++){
  const start=Math.floor(i*values.length/count),end=Math.floor((i+1)*values.length/count);
  let sample=0;
  for(let j=start;j<end;j++)sample=Math.max(sample,values[j]);
  const x=i*step;
  ctx.globalAlpha=waveform&&i/count>progress?.64:1;
  const bar=Math.min(h,Math.max(3,sample*h*.97));
  ctx.beginPath();ctx.roundRect(x,waveform?(h-bar)/2:h-bar,Math.max(2,step*(waveform?.55:.72)),bar,waveform?2:1.5);ctx.fill()
 }
 if(waveform){
  ctx.globalAlpha=1;ctx.fillStyle=style.getPropertyValue('--text');ctx.fillRect(Math.min(w-2,w*progress),0,2,h)
 }
}
function wave(){if(data)graph('wave',data.wave,true)}
function update(){
 if(!data)return;
 $('now').textContent=stamp(audio.currentTime);
 $('seek').value=audio.currentTime;
 $('seek').setAttribute('aria-valuetext',stamp(audio.currentTime)+' of '+stamp(data.duration));
 wave();
 if(!$('analysis').open||!$('spectrum').clientWidth)return;
 const index=Math.max(0,Math.min(data.frames.length-1,Math.floor(audio.currentTime*data.fps)));
 const f=data.frames[index];graph('spectrum',f.slice(4),false);
 const db=x=>x>1e-8?(20*Math.log10(x)).toFixed(1)+' dBFS':'−∞ dBFS';
 const metrics=[['RMS level',db(f[0])],['Peak level',db(f[1])],['Spectral peak',Math.round(f[2])+' Hz'],['Centroid',Math.round(f[3])+' Hz'],['85% rolloff',data.rolloff[index]+' Hz']];
 if(!$('metrics').children.length)$('metrics').innerHTML=metrics.map(([k])=>'<div class="metric"><span>'+k+'</span><span></span></div>').join('');
 metrics.forEach(([,value],i)=>{$('metrics').children[i].lastChild.textContent=value})
}
let raf=0;
function tick(ms){
 if(ms-lastTick>=(1000/(state.engine==='plate'?30:15)-1)){if(live())draw();update();lastTick=ms}
 if(!audio.paused)raf=requestAnimationFrame(tick)
}
$('play').onclick=async()=>{
 if(!audio.paused){audio.pause();return}
 try{
  if(!live()&&!keepWhole){state.view='Live video';views();draw()}
  if(audio.ended)audio.currentTime=0;
  await audio.play()
 }catch{notice('Audio playback unavailable.')}
};
function player(){
 const paused=audio.paused;
 buttonIcon('play',paused?'play':'pause',paused?'Play':'Pause');
 $('status').textContent=paused?'Studio ready':data?.tone?'Playing '+data.tone+' Hz':'Playing '+$('trackTitle').textContent;
 cancelAnimationFrame(raf);
 if(!paused)raf=requestAnimationFrame(tick);
 else{update();if(live())draw()}
}
audio.onplay=player;audio.onpause=player;audio.onended=player;
audio.onseeked=()=>{update();if(live())draw()};
$('restart').onclick=()=>{audio.currentTime=0;update();if(live())draw()};
$('seek').oninput=e=>{audio.currentTime=Number(e.target.value);update();if(live())draw()};
$('repeat').onclick=()=>{audio.loop=!audio.loop;$('repeat').setAttribute('aria-pressed',String(audio.loop))};
function volumeUI(){
 const quiet=audio.muted||audio.volume===0;
 buttonIcon('mute',quiet?'muted':'volume',quiet?'Unmute':'Mute');
 $('volume').value=audio.muted?0:audio.volume;trackFill($('volume'))
}
$('mute').onclick=()=>{
 if(!audio.volume){audio.muted=false;audio.volume=.8}else audio.muted=!audio.muted;
 volumeUI()
};
$('volume').oninput=e=>{audio.muted=false;audio.volume=+e.target.value;volumeUI()};
$('analysis').ontoggle=update;
$('export').onclick=async()=>{
 if(!data||loading||exporting)return;
 const clip=data,snapshot={...state,colors:[...state.colors],fx:new Set(state.fx)};
 const frame=live(),time=frame?frameTime:clip.duration;
 const b=$('export');b.disabled=exporting=true;notice('Rendering PNG…',0);
 const name=state.mode+'-'+({studio:'Studio',plate:'Plate',relief:'Relief'}[state.engine])+(clip.tone?'-'+clip.tone+'Hz':'');
 let done=false;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 for(const size of [4096,2048,1024]){
  const can=document.createElement('canvas');
  try{
   can.width=can.height=size;
   paint(can,clip,snapshot,time,!frame);
   const blob=await new Promise((yes,no)=>can.toBlob(v=>v?yes(v):no(),'image/png'));
   const header=new DataView(await blob.slice(0,24).arrayBuffer());
   if(header.getUint32(0)!==0x89504e47||header.getUint32(16)!==size||header.getUint32(20)!==size)throw Error('Invalid PNG');
   const a=document.createElement('a');
   a.download='CYMATICS-'+name+'-'+(frame?'frame-'+time.toFixed(2):'whole-clip')+'.png';
   a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
   notice('PNG ready, '+size+' × '+size);done=true;break
  }catch{continue}finally{can.width=can.height=1}
 }
 if(!done)notice('Export unavailable on this device.');
 exporting=false;b.disabled=loading
};
$('credits').onclick=()=>{$('notes').showModal();slide($('notes'),8)};
$('closeNotes').onclick=()=>$('notes').close();
$('notes').onclick=e=>{const rect=$('notes').getBoundingClientRect();if(e.target===$('notes')&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))$('notes').close()};
views();setMode('NYX');trackAll();
$('play').disabled=$('export').disabled=true;
let localUrl,recording,loading=false,pending,delay,version=0;
const sampleTitle='Rondo alla Turca';

function enableAudioControls(enabled){
 for(const id of ['play','export','seek','restart'])$(id).disabled=!enabled||(id==='export'&&exporting);
}

function sourcePanel(tone){
 $('recordingPanel').hidden=tone;
 $('tonePanel').hidden=!tone;
 $('recordingTab').setAttribute('aria-pressed',String(!tone));
 $('toneTab').setAttribute('aria-pressed',String(tone));
}

function showClip(clip,view){
 previewTone=null;
 if(localUrl)URL.revokeObjectURL(localUrl);
 localUrl=URL.createObjectURL(clip.blob);
 audio.src=localUrl;
 audio.load();
 data=clip.result;
 $('loading').hidden=true;
 $('sample').hidden=clip.artist!=='Local audio';
 $('clipNote').classList.toggle('sr-only',$('sample').hidden);
 sourcePanel(!!data.tone);
 if(!data.tone){
  recording=clip;
  $('trackTitle').textContent=clip.title;
  $('trackArtist').textContent=clip.artist;
  $('trackInfo').textContent=clip.info;
  $('clipNote').textContent='Processed on this device';
 }
 $('duration').textContent=stamp(Math.ceil(data.duration-.001));
 $('seek').max=data.duration;
 if(state.palette==='Sound palette'){state.colors=suggested();state.active=Math.min(state.colors.length-1,state.active)}
 state.view=view;keepWhole=Boolean(clip.keepWhole);
 views();
 inspector();
 player();trackAll();
 if(!live())draw();
}

function beginChange(){
 previewTone=null;
 clearTimeout(delay);
 pending?.terminate();
 pending=null;
 audio.pause();
 loading=true;
 enableAudioControls(false);
 notice('');
 return ++version;
}

function finishChange(){
 loading=false;
 enableAudioControls(Boolean(data));
 $('upload').disabled=$('sample').disabled=$('recordingTab').disabled=$('toneTab').disabled=false;
 $('upload').labels[0].removeAttribute('aria-disabled');
}

async function loadClip(makeInput,title,artist,info,view,request=beginChange()){
 $('status').textContent='Reading audio…';
 if(title){
  $('loading').textContent='Reading audio…';$('loading').hidden=false;
  $('upload').disabled=$('sample').disabled=$('toneTab').disabled=true;
  $('upload').labels[0].setAttribute('aria-disabled','true');
 }
 const worker=new Worker(new URL('./sim-worker.js',import.meta.url),{type:'module'});
 pending=worker;
 try{
  const input=await makeInput();
  if(request!==version)return;
  if(input.samples.length<64)throw Error('Empty clip');
  const result=await simulate(worker,input,percent=>{
   if(request===version){
    $('status').textContent='Analyzing frequencies '+percent+'%';
    if(!$('loading').hidden)$('loading').textContent='Analyzing recording… '+percent+'%';
   }
  });
  if(request===version)showClip({result,blob:input.blob,title,artist,info,keepWhole:keepWhole&&!input.tone},view);
 }catch(error){
  if(request!==version)return;
  previewTone=null;
  draw();
  console.error(error);
  $('status').textContent=data?'Previous clip ready':'Studio needs audio';
  $('loading').hidden=true;notice(title?'This audio could not be processed. Try a WAV, MP3 or Ogg file.':'Unable to prepare this tone.',6500);
  sourcePanel(Boolean(data?.tone));
  if(data?.tone)displayTone(data.tone);
 }finally{
  worker.terminate();
  if(request===version){pending=null;finishChange()}
 }
}

function loadSample(initial=false){
 return loadClip(async()=>{
  const sample=await fetch('assets/mozart.wav');
  if(!sample.ok)throw Error('Sample unavailable');
  return decodeClip(await sample.arrayBuffer());
 },sampleTitle,'Wolfgang A. Mozart','Piano Sonata No. 11, K. 331',initial||!live()?'Whole-clip artwork':'Live video');
}

$('upload').onchange=()=>{
 const file=$('upload').files[0];
 if(file)loadClip(()=>decodeClip(file),file.name,'Local audio','Full recording',live()?'Live video':'Whole-clip artwork');
 $('upload').value='';
};
$('sample').onclick=()=>loadSample();

function displayTone(hz){
 const {note,cents,chladniMode}=frequencyFacts(hz);
 $('toneError').textContent='';
 $('tone').removeAttribute('aria-invalid');
 if($('tone').valueAsNumber!==hz)$('tone').value=hz;
 $('toneRange').value=hz;trackFill($('toneRange'));
 $('toneNote').textContent=note+(cents?' '+(cents>0?'+':'')+cents+'¢':'');
 $('modeLabel').textContent=chladniMode;
 for(const b of $('tonePresets').children)b.setAttribute('aria-pressed',String(+b.value===hz));
}

function chooseTone(hz,wait=0){
 const request=beginChange();
 if(!inRange(hz)||!Number.isInteger(hz)){
  draw();
  $('tone').setAttribute('aria-invalid','true');
  $('toneError').textContent='Enter a whole number from 20 to 5,000 Hz.';
  $('status').textContent='Waiting for a valid frequency';
  $('toneNote').textContent=$('modeLabel').textContent='';
  for(const b of $('tonePresets').children)b.setAttribute('aria-pressed','false');
  return;
 }
 displayTone(hz);
 // Show the exact contours immediately while the worker settles the grains.
 if(data){
  previewTone={tone:hz,frames:[[1]],fps:1};
  if(state.engine!=='plate')draw();
 }
 $('status').textContent='Preparing '+hz+' Hz…';
 // Only the last selection may replace the active track. Audio never autoplays.
 delay=setTimeout(()=>loadClip(()=>calibrationTone(hz),null,null,null,'Whole-clip artwork',request),wait);
}

for(const hz of presets){
 const b=document.createElement('button');
 b.type='button';
 b.value=hz;
 b.textContent=hz;
 b.setAttribute('aria-label',hz+' Hz');
 b.title=describe(hz);
 b.onclick=()=>chooseTone(hz);
 $('tonePresets').append(b);
}
$('tone').oninput=e=>chooseTone(e.target.valueAsNumber,240);
$('toneRange').oninput=e=>chooseTone(e.target.valueAsNumber,95);
$('toneTab').onclick=()=>{
 if(!$('tonePanel').hidden)return;
 if(recording){recording.view=state.view;recording.keepWhole=keepWhole}
 sourcePanel(true);
 chooseTone($('toneRange').valueAsNumber);
};
$('recordingTab').onclick=()=>{
 if(!$('recordingPanel').hidden)return;
 beginChange();
 sourcePanel(false);
 if(recording){
  showClip(recording,recording.view);
  finishChange();
 }else loadSample(true);
};
audio.addEventListener('error',()=>{
 if(!loading)notice('Audio playback unavailable.');
});
const observer=new ResizeObserver(()=>{draw();update()});
for(const el of ['art','wave','spectrum'])observer.observe($(el));
const requested=new URLSearchParams(location.search).get('f');
if(requested&&/^\d+$/.test(requested)&&inRange(Number(requested))){
 sourcePanel(true);
 chooseTone(Number(requested));
}else await loadSample(true);
