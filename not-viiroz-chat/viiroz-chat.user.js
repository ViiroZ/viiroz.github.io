// ==UserScript==
// @name         Viiroz Chat — оформление Twitch
// @namespace    https://viiroz.github.io/not-viiroz-chat/
// @version      0.1.5
// @description  Карточки not_viiroz из студии чата. Не заменяет чат, не требует ключа OBS.
// @match        https://www.twitch.tv/*
// @match        https://twitch.tv/*
// @connect      not-viiroz-chat.not-viiroz.workers.dev
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @updateURL    https://viiroz.github.io/not-viiroz-chat/viiroz-chat.user.js
// @downloadURL  https://viiroz.github.io/not-viiroz-chat/viiroz-chat.user.js
// ==/UserScript==

(function(){
"use strict";
const DEFAULT_SETTINGS={fontSize:21,width:100,height:100,font:'Segoe UI',opacity:72,radius:12,gap:8,padding:10,badgeSize:19,emoteSize:29,nickWeight:700,messageLayout:'stacked',nickColor:'twitch',textColor:'#f6f3f5',maxMessages:10,lifetime:120,animation:'slide',speed:260,direction:'down',exitDuration:650,cardColor:'#0c0c0f',viewerTint:15,personal:true,requireApproval:true};
const DEFAULT_PROFILE={color:'#d75b83',accentEnabled:true,opacity:17,size:27,density:5,motion:'float',speed:5,motionAmplitude:8,motionPhase:'stagger',motionReverse:false,visualEffect:'none',background:'onyx',continuousBackground:false,bgColor:'#24141e',bgColor2:'#101016',bgOpacity:55,cropMode:'adaptive',cropX:50,cropY:50,cropZoom:100,backgroundImage:null,layout:'scatter',rotation:-12,emotes:[]};
const PATTERN_LAYOUTS=[
 ['scatter','Россыпь'],['grid','Равномерная сетка'],['checker','Шахматный узор'],['bricks','Кирпичная кладка'],
 ['diagonal','Диагональ ↗'],['diagonalDown','Диагональ ↘'],['cross','Крест'],['zigzag','Зигзаг'],
 ['wave','Волна'],['doubleWave','Двойная волна'],['ring','Овал'],['diamond','Ромб'],
 ['burst','Лучи из центра'],['frame','По периметру'],['edges','Сверху и снизу'],['corners','По углам'],
 ['cornerClusters','Кластеры по углам'],['sideColumns','Две боковые полосы'],['centerline','По центру'],
 ['top','Сверху'],['bottom','Снизу'],['left','У левого края'],['right','У правого края']
];
const PATTERN_MOTIONS=[
 ['float','Плавающее'],['drift','В сторону'],['pulse','Пульсация'],['bounce','Подпрыгивание'],
 ['wave','Волновое движение'],['spin','Вращение'],['swing','Маятник'],['orbit','По кругу'],
 ['twinkle','Мягкое мерцание'],['flip','Переворот'],['shake','Покачивание'],['rain','Падение'],
 ['rise','Всплытие'],['cascadeDown','Каскад вниз · справа налево'],['cascadeUp','Каскад вверх · справа налево'],
 ['cascadeDiagonalDown','Диагональное падение ↙'],['cascadeDiagonalUp','Диагональное всплытие ↖'],['roll','Прокатывание'],['zoom','Приближение / удаление'],['none','Без движения']
];
const CASCADE_MOTIONS=['cascadeDown','cascadeUp','cascadeDiagonalDown','cascadeDiagonalUp'];
// A real spatial start order: rightmost slot begins first, not the
// incidental order in which the selected layout enumerates its points.
function cascadeDelays(positions,speed,reverse=false){
 const ranked=positions.map(([x,y],i)=>({x,y,i})).sort((a,b)=>(reverse?a.x-b.x:b.x-a.x)||a.y-b.y||a.i-b.i);
 const out=[];ranked.forEach(({i},rank)=>{out[i]=rank===0?0:-Math.round((1-rank/ranked.length)*speed*1000)/1000});return out
}
const PATTERN_EFFECTS=[
 ['none','Оригинал'],['glow','Мягкое свечение'],['neon','Неоновое свечение'],['shadow','Объёмная тень'],
 ['mono','Чёрно-белый'],['sepia','Сепия'],['saturated','Яркие цвета'],['rainbow','Радужное переливание']
];
const PATTERN_PHASES=[['stagger','По очереди'],['sync','Синхронно'],['random','Вразнобой']];
const layoutValues=PATTERN_LAYOUTS.map(x=>x[0]),motionValues=PATTERN_MOTIONS.map(x=>x[0]),effectValues=PATTERN_EFFECTS.map(x=>x[0]),phaseValues=PATTERN_PHASES.map(x=>x[0]);
const LIMITS={fontSize:[12,36],width:[45,100],height:[40,100],opacity:[10,100],radius:[0,28],gap:[0,22],padding:[4,20],badgeSize:[12,32],emoteSize:[16,50],nickWeight:[400,800],maxMessages:[1,25],lifetime:[0,600],speed:[0,1000],exitDuration:[0,3000],viewerTint:[0,35]};
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const color=(v,f)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:f;const pick=(v,a,f)=>a.includes(v)?v:f;
function cleanSettings(input={}){if(!input||typeof input!=='object')input={};const d={...DEFAULT_SETTINGS};for(const [k,[a,b]] of Object.entries(LIMITS))d[k]=Math.round(clamp(input[k],a,b,d[k]));d.font=pick(input.font,['Segoe UI','Arial','Verdana','Tahoma','Trebuchet MS','system-ui'],d.font);d.nickColor=input.nickColor==='twitch'?'twitch':color(input.nickColor,'twitch');d.textColor=color(input.textColor,d.textColor);d.direction=pick(input.direction,['down','up'],d.direction);d.messageLayout=pick(input.messageLayout,['stacked','inline'],d.messageLayout);d.cardColor=color(input.cardColor,d.cardColor);d.animation=pick(input.animation,['slide','fade','none'],d.animation);d.personal=typeof input.personal==='boolean'?input.personal:d.personal;d.requireApproval=typeof input.requireApproval==='boolean'?input.requireApproval:d.requireApproval;return d}
function cleanProfile(input={}){if(!input||typeof input!=='object')input={};return {color:color(input.color,DEFAULT_PROFILE.color),accentEnabled:typeof input.accentEnabled==='boolean'?input.accentEnabled:DEFAULT_PROFILE.accentEnabled,opacity:Math.round(clamp(input.opacity,0,80,17)),size:Math.round(clamp(input.size,12,48,27)),density:Math.round(clamp(input.density,2,10,5)),motion:pick(input.motion,motionValues,'float'),speed:clamp(input.speed,1,20,5),motionAmplitude:Math.round(clamp(input.motionAmplitude,0,24,8)),motionPhase:pick(input.motionPhase,phaseValues,'stagger'),motionReverse:input.motionReverse===true,visualEffect:pick(input.visualEffect,effectValues,'none'),background:pick(input.background,['onyx','solid','gradient','image'],'onyx'),continuousBackground:input.continuousBackground===true,bgColor:color(input.bgColor,DEFAULT_PROFILE.bgColor),bgColor2:color(input.bgColor2,DEFAULT_PROFILE.bgColor2),bgOpacity:Math.round(clamp(input.bgOpacity,5,100,55)),cropMode:pick(input.cropMode,['adaptive','hybrid'],'adaptive'),cropX:Math.round(clamp(input.cropX,0,100,50)),cropY:Math.round(clamp(input.cropY,0,100,50)),cropZoom:Math.round(clamp(input.cropZoom,100,400,100)),backgroundImage:input.backgroundImage?.source==='upload'&&typeof input.backgroundImage.id==='string'&&/^[\w-]{1,128}$/.test(input.backgroundImage.id)?{source:'upload',id:input.backgroundImage.id}:null,layout:pick(input.layout,layoutValues,'scatter'),rotation:Math.round(clamp(input.rotation,-45,45,-12)),emotes:Array.isArray(input.emotes)?input.emotes.filter(e=>e&&['twitch','7tv','upload','demo'].includes(e.source)&&typeof e.id==='string'&&/^[\w-]{1,128}$/.test(e.id)).slice(0,6).map(({source,id})=>({source,id})):[]}}
const demoEmotes=[{source:'demo',id:'heart',name:'Сердце',emoji:'💗'},{source:'demo',id:'cat',name:'Котик',emoji:'🐈'},{source:'demo',id:'star',name:'Звезда',emoji:'✨'},{source:'demo',id:'cherry',name:'Вишня',emoji:'🍒'},{source:'demo',id:'moon',name:'Луна',emoji:'🌙'},{source:'demo',id:'fire',name:'Огонь',emoji:'🔥'}];
const demoMessages=[{id:'d1',userId:'mod',name:'serjlast',color:'#9ed196',badges:[{set_id:'moderator',id:'1'},{set_id:'subscriber',id:'3'}],text:'В бронзе тоже чемпы играют'},{id:'d2',userId:'viewer',name:'darkestrainn',color:'#d6c28d',badges:[{set_id:'subscriber',id:'0'}],text:'@serjlast их много'},{id:'d3',userId:'vip',name:'BrownieSWT',color:'#f49bab',badges:[{set_id:'vip',id:'1'},{set_id:'subscriber',id:'6'}],text:'Вообще обожаю бронзу'},{id:'d4',userId:'mod',name:'serjlast',color:'#9ed196',badges:[{set_id:'moderator',id:'1'},{set_id:'subscriber',id:'3'}],text:'Ахахах, хорошая игра'},{id:'d5',userId:'viewer',name:'1level',color:'#a9c5f2',badges:[],text:'Лучшие люди там'},{id:'d6',userId:'vip',name:'BrownieSWT',color:'#f49bab',badges:[{set_id:'vip',id:'1'},{set_id:'subscriber',id:'6'}],text:'Теперь у меня свой фон! 💗'}];
const SAMPLE_PROFILES={vip:{...DEFAULT_PROFILE,emotes:[demoEmotes[0],demoEmotes[1]]},mod:{...DEFAULT_PROFILE,color:'#4b9e83',emotes:[demoEmotes[2]],opacity:14}};
const badgeRoles={moderator:['⚔','#229653','Модератор'],vip:['◆','#c7398c','VIP'],subscriber:['★','#7353b5','Подписчик'],broadcaster:['●','#a73143','Стример'],founder:['✦','#8b62c9','Основатель'],premium:['♛','#674fad','Prime']};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
// OBS may use a different network stack from Chrome. Load the original image
// bytes via the same Worker used for chat, and preserve animated GIF/WebP.
let obsApi='';const mediaCache=new Map();let mediaCacheBytes=0;
function setObsImageTransport(base){obsApi=String(base||'').replace(/\/$/,'')}
function obsMediaUrl(e){
 if(!obsApi||!e)return '';
 if(e.source==='upload'&&/^[\w-]{1,128}$/.test(e.id||''))return obsApi+'/asset/'+encodeURIComponent(e.id)+'?v=021';
 if((e.source==='7tv'||e.source==='twitch'&&e.fallbackUrl)&&/^[\w-]{1,128}$/.test(e.id||''))return obsApi+'/emote/'+e.source+'/'+encodeURIComponent(e.id)+'?v=021';
 return '';
}
async function loadImageData(url){
 if(mediaCache.has(url)){const item=mediaCache.get(url);mediaCache.delete(url);mediaCache.set(url,item);return item.promise}
 const item={bytes:0,promise:null};mediaCache.set(url,item);
 item.promise=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),url.includes('/asset/')?45000:9000);
  try{
   const r=await vczMediaRequest(url,{signal:controller.signal});
   if(!r.ok||!/^image\/(png|gif|webp|avif|jpeg)(;|$)/i.test(r.headers.get('Content-Type')||''))throw Error('image response '+r.status);
   const blob=await r.blob();if(!blob.size||blob.size>(url.includes('/asset/')?20:5)*1024*1024)throw Error('image size');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
   item.bytes=data.length;mediaCacheBytes+=item.bytes;
   for(const [key,old] of mediaCache){if(mediaCacheBytes<=64*1024*1024&&mediaCache.size<=96)break;if(key===url||!old.bytes)continue;mediaCache.delete(key);mediaCacheBytes-=old.bytes}
   return data
  }finally{clearTimeout(timer)}
 })().catch(err=>{mediaCache.delete(url);throw err});return item.promise
}
// Warm a small, shared queue in the background. Recent/selected emotes have
// priority; actual messages still render immediately and share in-flight fetches.
const warmSeen=new Set(),warmQueue=[];let warmRunning=0;
function planObsWarmup(profiles,seven,recent=[]){
 const items=[],seen=new Set(),add=item=>{const url=obsMediaUrl(item);if(item?.source!=='7tv'||!url||seen.has(url))return;seen.add(url);items.push(item)};
 for(const msg of recent.slice(-120).reverse()){
  const m=msg.data||msg;if(msg.kind&&msg.kind!=='message')continue;
  const text=m.fragments?.length?m.fragments.filter(f=>f.type!=='emote').map(f=>f.text||'').join(' '):m.text;
  for(const token of String(text||'').split(/\s+/))if(Object.prototype.hasOwnProperty.call(seven||{},token))add(seven[token]);
 }
 for(const profile of Object.values(profiles||{}))for(const item of profile.emotes||[])add(item);
 for(const name of ['KEKW','OMEGALUL','LULW','PepeLaugh','peepoHey','Pog','PogU','Clap','Sadge','EZ','W','AINTNOWAY'])if(Object.prototype.hasOwnProperty.call(seven||{},name))add(seven[name]);
 // Current server stores the channel set after the global set; prefer the
 // tail of that catalog rather than downloading all of its hundreds of images.
 for(const item of Object.values(seven||{}).reverse())add(item);
 return items
}
function runWarmQueue(){
 while(warmRunning<2&&warmQueue.length){
  const url=warmQueue.shift();warmRunning++;
  loadImageData(url).catch(()=>{}).finally(()=>{warmRunning--;setTimeout(runWarmQueue,100)})
 }
}
function prewarmObsEmotes(items,limit=40){
 let count=0;for(const item of items||[]){
  if(count>=limit||warmSeen.size>=64)break;
  const url=obsMediaUrl(item);if(item?.source!=='7tv'||!url||warmSeen.has(url))continue;
  warmSeen.add(url);if(mediaCache.has(url))continue;warmQueue.push(url);count++
 }
 if(warmQueue.length)setTimeout(runWarmQueue,40);return count
}
function emoteNode(e,cls='emote'){
 if(!e)return null;if(e.emoji)return el('span',cls,e.emoji);if(typeof e.url!=='string')return null;
 const img=el('img',cls);img.alt=e.name||'';img.title=e.name||'';img.decoding='async';img.referrerPolicy='no-referrer';img.dataset.assetState='loading';img.style.visibility='hidden';img.dataset.assetSource=e.source||'unknown';if(e.name)img.dataset.assetName=e.name;
 const proxy=obsMediaUrl(e),routes=[],seen=new Set();function add(url,kind){if(url&&!seen.has(kind+url)){seen.add(kind+url);routes.push({url,kind})}}
 add(e.url,'direct');add(e.fallbackUrl,'worker');if(proxy){add(proxy,'worker');add(proxy,'data')}
 let idx=0;
 function next(){
  const route=routes[idx++];if(!route){img.dataset.assetState='error';if(cls==='emote'&&e.name&&typeof img.replaceWith==='function'){const label=el('span','emote-fallback',e.name);label.dataset.assetState='error';label.dataset.assetSource=e.source||'unknown';label.dataset.assetName=e.name;img.replaceWith(label)}else img.style.visibility='hidden';return}
  img.dataset.assetRoute=route.kind;
  if(route.kind==='data'){loadImageData(route.url).then(data=>{img.src=data}).catch(next)}else img.src=route.url
 }
 img.onload=()=>{img.dataset.assetState='loaded';img.style.visibility='visible'};img.onerror=()=>{img.style.visibility='hidden';img.dataset.assetState='loading';next()};next();return img
}
function twitchEmote(id){return `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`}
function sevenEmote(id){return `https://cdn.7tv.app/emote/${encodeURIComponent(id)}/2x.webp`}
function applySettings(container,s){s=cleanSettings(s);const v={font:`${s.fontSize}px`,family:s.font,opacity:s.opacity/100,radius:s.radius+'px',gap:s.gap+'px',pad:s.padding+'px',badge:s.badgeSize+'px',emote:s.emoteSize+'px',nickWeight:s.nickWeight,text:s.textColor,anim:s.speed+'ms',exit:s.exitDuration+'ms',cardColor:rgba(s.cardColor,s.opacity/100),width:s.width+'%',height:s.height+'%'};for(const [k,x] of Object.entries(v))container.style.setProperty('--'+k,x);container.dataset.animation=s.animation;container.dataset.direction=s.direction;return s}
function addTextWith7TV(parent,text,mapping){for(const token of String(text||'').split(/(\s+)/)){const m=Object.prototype.hasOwnProperty.call(mapping||{},token)?mapping[token]:null;if(m){const img=emoteNode(m);if(img)parent.append(img);else parent.append(document.createTextNode(token))}else parent.append(document.createTextNode(token))}}
function rgba(hex,opacity){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${opacity})`}
function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(k=>Math.round((x>>k&255)*t+(y>>k&255)*(1-t)).toString(16).padStart(2,'0')).join('')}
function patternPositions(layout,density){
 const out=[],n=Math.max(2,Math.min(10,Math.round(Number(density)||5)));
 const add=(x,y)=>{const a=Math.round(Math.max(0,Math.min(100,x))*100)/100,b=Math.round(Math.max(0,Math.min(100,y))*100)/100;if(!out.some(p=>p[0]===a&&p[1]===b))out.push([a,b])};
 const evenly=i=>8+84*i/(n-1);
 if(layout==='corners')return [[7,16],[93,16],[7,84],[93,84]];
 if(layout==='cornerClusters'){
  for(const x of [7,93])for(const y of [15,85]){
   add(x,y);add(x<50?x+10:x-10,y<50?y+17:y-17);
   if(n>=6)add(x<50?x+17:x-17,y)
  }return out
 }
 if(layout==='checker'){
  for(let row=0;row<3;row++)for(let col=0;col<n;col++)if((row+col)%2===0)add((col+.5)*100/n,16+34*row);
  return out
 }
 if(['ring','diamond','burst'].includes(layout)){
  const count=Math.max(6,n*2);
  for(let i=0;i<count;i++){
   const angle=i*2*Math.PI/count,cos=Math.cos(angle),sin=Math.sin(angle);
   const scale=layout==='diamond'?1/(Math.abs(cos)+Math.abs(sin)):layout==='burst'?(i%2?.46:1):1;
   add(50+42*cos*scale,50+36*sin*scale)
  }
  return out
 }
 for(let i=0;i<n;i++){
   const x=(i+.5)*100/n,t=i/(n-1);
   switch(layout){
    case 'grid':add(x,24);add(x,76);break;
    case 'bricks':add(x-20/n,25);add(x+20/n,75);break;
    case 'diagonal':add(evenly(i),84-68*t);break;
    case 'diagonalDown':add(evenly(i),16+68*t);break;
    case 'cross':add(evenly(i),16+68*t);add(evenly(i),84-68*t);break;
    case 'zigzag':add(evenly(i),i%2?78:22);break;
    case 'wave':add(evenly(i),50+31*Math.sin(t*2*Math.PI));break;
    case 'doubleWave':add(evenly(i),50+31*Math.sin(t*2*Math.PI+.4));add(evenly(i),50-31*Math.sin(t*2*Math.PI+.4));break;
    case 'frame':add(x,9);add(x,91);break;
    case 'edges':add(x,9);add(x,91);break;
    case 'top':add(x,15);break;
    case 'bottom':add(x,85);break;
    case 'centerline':add(x,50);break;
    case 'left':add(8,10+80*t);break;
    case 'right':add(92,10+80*t);break;
    case 'sideColumns':add(8,10+80*t);add(92,10+80*t);break;
    default:add(x,18+(i*37)%57);add(Math.max(3,Math.min(97,x+(i%2?7:-7))),25+(i*53+29)%65)
   }
 }
 if(layout==='frame'){add(4,50);add(96,50)}
 return out
}
function patternDelay(phase,index,count,speed){
 if(phase==='sync')return 0;
 const t=phase==='random'?((index*.61803398875+.19)%1):index/Math.max(1,count);
 return -Math.round(t*speed*1000)/1000
}
// Cascades use spatial order only in the ordered mode. Sync and random
// retain exactly the same phase behavior as the original animations.
function patternMotionDelays(profile,positions){
 if(CASCADE_MOTIONS.includes(profile.motion)&&profile.motionPhase==='stagger')return cascadeDelays(positions,profile.speed,profile.motionReverse);
 return positions.map((_,i)=>patternDelay(profile.motionPhase,i,positions.length,profile.speed))
}
// Crop metadata is non-destructive. The same geometry drives the source
// overview, studio preview, and live cards, including animated GIF/WebP.
// A width-relative reference height gives wide banners enough vertical
// reserve for short and medium messages. Once the actual card exceeds that
// reserve, cover enlarges the image just enough to fill it.
const HYBRID_REFERENCE_ASPECT=3.5;
function hybridBaseWidth(imageWidth,imageHeight,zoom=100){
 const ratio=Number(imageWidth)/Number(imageHeight);
 const z=clamp(zoom,100,400,100)/100;
 return z*Math.max(1,Number.isFinite(ratio)&&ratio>0?ratio/HYBRID_REFERENCE_ASPECT:1);
}
function cropGeometry(imageWidth,imageHeight,targetAspect,profile={}){
 const iw=Number(imageWidth),ih=Number(imageHeight),aspect=Number(targetAspect);
 if(!(iw>0&&ih>0&&aspect>0))return {left:0,top:0,width:1,height:1};
 const zoom=clamp(profile.cropZoom,100,400,100)/100,ratio=iw/ih;
 let width,height;
 if(profile.cropMode==='hybrid'){
  const scaleW=Math.max(hybridBaseWidth(iw,ih,profile.cropZoom),ratio/aspect);
  width=Math.min(1,1/scaleW);height=Math.min(1,ratio/(aspect*scaleW));
 }else{
  width=Math.min(1,aspect/ratio)/zoom;height=Math.min(1,ratio/aspect)/zoom;
 }
 return {left:(1-width)*clamp(profile.cropX,0,100,50)/100,top:(1-height)*clamp(profile.cropY,0,100,50)/100,width,height}
}
function cropFocusFromRect(left,top,geometry,profile={}){
 return {
  cropX:geometry.width<.99999?Math.round(clamp(left/(1-geometry.width)*100,0,100,50)):Math.round(clamp(profile.cropX,0,100,50)),
  cropY:geometry.height<.99999?Math.round(clamp(top/(1-geometry.height)*100,0,100,50)):Math.round(clamp(profile.cropY,0,100,50))
 }
}
const cropStates=new WeakMap();
function renderBackgroundCrop(image,profile){
 const x=Math.round(clamp(profile.cropX,0,100,50)),y=Math.round(clamp(profile.cropY,0,100,50)),zoom=clamp(profile.cropZoom,100,400,100)/100;
 image.style.objectPosition=`${x}% ${y}%`;
 if(profile.cropMode==='hybrid'){
  const iw=image.naturalWidth||profile.backgroundImage?.width,ih=image.naturalHeight||profile.backgroundImage?.height;
  const scaleW=hybridBaseWidth(iw,ih,profile.cropZoom);
  // A fixed width and natural aspect ratio preserve the chosen zoom. The
  // min-height and object-fit:cover grow only when a tall card needs it.
  // Positioning aligns the same focal point that cropGeometry previews.
  Object.assign(image.style,{width:`${scaleW*100}%`,height:'auto',minHeight:'100%',left:`${x}%`,top:`${y}%`,right:'auto',bottom:'auto',transformOrigin:'center',transform:`translate(-${x}%, -${y}%)`});
 }else{
  Object.assign(image.style,{width:'',height:'',minHeight:'',left:'',top:'',right:'',bottom:'',transformOrigin:`${x}% ${y}%`,transform:`scale(${zoom})`});
 }
}
function applyBackgroundCrop(image,profile={}){
 if(!image)return image;
 const cfg={cropMode:profile.cropMode,cropZoom:profile.cropZoom,cropX:profile.cropX,cropY:profile.cropY,backgroundImage:profile.backgroundImage?{width:profile.backgroundImage.width,height:profile.backgroundImage.height}:null};
 if(!cropStates.has(image)&&image.addEventListener)image.addEventListener('load',()=>renderBackgroundCrop(image,cropStates.get(image)));
 cropStates.set(image,cfg);
 renderBackgroundCrop(image,cfg);return image
}
// Assign the run at message arrival, before visual pruning/deletion.
// A removed intervening message must never make two distinct runs merge.
function nextBackgroundRun(previous,message){
 const userId=String(message.userId||'');
 return userId&&previous?.userId===userId?previous:{userId,id:String(message.id||'')}
}
function layoutBackgroundRuns(list){
 const entries=[...list.children].filter(c=>!c.classList.contains('leaving')).map(card=>({card,layer:card.querySelector('.background-continuation'),top:card.offsetTop,height:card.offsetHeight}));
 const groups=[];let group=[];
 for(const entry of entries){
  if(!entry.layer){if(group.length)groups.push(group);group=[];continue}
  const prev=group.at(-1),d=entry.card.dataset;
  if(prev&&(!d.backgroundRun||prev.card.dataset.backgroundRun!==d.backgroundRun||prev.card.dataset.user!==d.user)){
   groups.push(group);group=[]
  }
  group.push(entry)
 }
 if(group.length)groups.push(group);
 for(const run of groups){
  const first=run[0],last=run.at(-1),height=Math.max(first.height,last.top+last.height-first.top);
  for(const entry of run){
   const h=run.length>1&&height>0?height+'px':'100%',top=run.length>1?(first.top-entry.top)+'px':'0px';
   if(entry.layer.style.getPropertyValue('--series-height')!==h)entry.layer.style.setProperty('--series-height',h);
   if(entry.layer.style.getPropertyValue('--series-top')!==top)entry.layer.style.setProperty('--series-top',top);
   entry.card.dataset.seriesSize=String(run.length)
  }
 }
}
function createCard(m,settings,profiles={},badges={},seven={},ownerId=''){
 const card=el('div','chat-card');card.dataset.id=m.id||'';card.dataset.user=m.userId||'';card.dataset.messageLayout=settings.messageLayout==='inline'?'inline':'stacked';const tags=m.badges||[];const vip=(ownerId&&String(m.userId)===String(ownerId))||tags.some(b=>['moderator','vip','broadcaster'].includes(b.set_id));const candidate=profiles[String(m.userId)];const raw=settings.personal&&(vip||candidate?.ownerAssigned===true)?candidate:null;card.dataset.profileState=!settings.personal?'disabled':raw?'applied':!vip?'role':'missing';
 const nick=color(settings.nickColor==='twitch'?m.color:settings.nickColor,'#e5b3c1'),base=color(settings.cardColor,DEFAULT_SETTINGS.cardColor),alpha=clamp(settings.opacity,10,100,DEFAULT_SETTINGS.opacity)/100;
 // Ordinary and uncustomized cards follow the visible nickname color, at
 // intentionally low saturation so the message remains easy to read on stream.
 if(!raw){
  // The tinted layer has its own opacity: reducing the neutral background
  // opacity must not erase the user's nickname colour on a game scene.
  const strength=clamp(settings.viewerTint,0,35,DEFAULT_SETTINGS.viewerTint)/100;
  const tint=Math.round(Math.min(.64,strength*2)*1000)/1000;
  card.style.background=tint>0?`linear-gradient(105deg,${rgba(nick,tint)} 0%,${rgba(nick,Math.round(tint*.52*1000)/1000)} 38%,${rgba(nick,0)} 92%), ${rgba(base,alpha)}`:rgba(base,alpha)
 }

 if(raw){
  const profile={...raw,...cleanProfile(raw),emotes:raw.emotes||[],backgroundImage:raw.backgroundImage};
  card.classList.add('personalized');card.dataset.background=profile.background;card.dataset.patternCount=String(profile.emotes.length);card.dataset.backgroundImage=profile.backgroundImage?.url?'yes':'no';card.dataset.patternOpacity=String(profile.opacity);card.dataset.accent=profile.accentEnabled?'on':'off';card.style.setProperty('--accent',profile.accentEnabled?profile.color:base);card.style.setProperty('--accent-line',profile.accentEnabled?rgba(profile.color,.55):'transparent');
  let background=profile.accentEnabled?`linear-gradient(105deg,${rgba(mix(profile.color,'#0f0d10',.23),alpha)},${rgba(base,alpha)} 88%)`:rgba(base,alpha);
  if(profile.background==='solid'||profile.background==='image')background=rgba(profile.bgColor,alpha);
  if(profile.background==='gradient')background=`linear-gradient(110deg,${rgba(profile.bgColor,alpha)},${rgba(profile.bgColor2,alpha)})`;
  card.style.background=background;
  if(profile.background==='image'&&profile.backgroundImage?.url){
   const image=emoteNode(profile.backgroundImage,'card-bg');if(image){image.style.opacity=profile.bgOpacity/100;applyBackgroundCrop(image,profile);
    if(profile.continuousBackground){const layer=el('div','background-continuation');layer.append(image);card.dataset.backgroundRun=m.backgroundRun||'';card.append(layer,el('div','card-shade'))}
    else card.append(image,el('div','card-shade'))
   }
  }
  if(profile.emotes.length){
    const pat=el('div','pattern');pat.style.setProperty('--p-opacity',profile.opacity/100);pat.style.setProperty('--p-size',profile.size+'px');pat.style.setProperty('--p-speed',profile.speed+'s');pat.style.setProperty('--p-angle',profile.rotation+'deg');pat.style.setProperty('--p-travel',profile.motionAmplitude+'px');pat.style.setProperty('--p-glow',profile.accentEnabled?rgba(profile.color,.85):'rgba(255,255,255,.7)');pat.dataset.motion=profile.motion;pat.dataset.effect=profile.visualEffect;pat.dataset.reverse=profile.motionReverse?'yes':'no';
    const positions=patternPositions(profile.layout,profile.density),delays=patternMotionDelays(profile,positions);
    positions.forEach(([x,y],i)=>{const emoji=emoteNode(profile.emotes[i%profile.emotes.length],'pattern-emote');if(emoji){const slot=el('div','pattern-slot');slot.style.left=x+'%';slot.style.top=y+'%';slot.style.setProperty('--p-delay',delays[i]+'s');emoji.style.setProperty('--i',i);slot.append(emoji);pat.append(slot)}});card.append(pat)
  }
 }
 const content=el('div','chat-content'),line=el('div','identity');for(const b of tags){const badge=badges[b.set_id+':'+b.id];if(badge){const i=el('img','chat-badge');i.src=badge;i.alt=b.set_id;i.title=b.set_id;i.onerror=()=>i.remove();line.append(i)}else if(badgeRoles[b.set_id]){const [glyph,c,desc]=badgeRoles[b.set_id];const i=el('span','fake-badge',glyph);i.style.background=c;i.title=desc;line.append(i)}}const name=el('span','chat-name',(m.name||'')+(card.dataset.messageLayout==='inline'?':':''));name.style.color=nick;line.append(name);const body=el('div','chat-text');if(m.fragments?.length){for(const f of m.fragments){if(f.type==='emote'&&f.id){const i=emoteNode({source:'twitch',id:f.id,url:twitchEmote(f.id),name:f.text});if(i)body.append(i)}else addTextWith7TV(body,f.text,seven)}}else addTextWith7TV(body,m.text,seven);content.append(line,body);card.append(content);return card}

function retireCard(card,duration){
 if(card.classList.contains('leaving'))return;
 if(!duration){card.remove();return}
 card.classList.remove('new');card.style.maxHeight=card.offsetHeight+'px';void card.offsetHeight;
 card.classList.add('leaving');setTimeout(()=>card.remove(),duration+40)
}

const VCZ_CSS=".vcz-decoration .pattern{position:absolute;inset:-10px;display:grid;grid-template-columns:repeat(var(--p-density),minmax(0,1fr));grid-auto-rows:calc(var(--p-size)*1.2);align-items:center;justify-items:center;opacity:var(--p-opacity);pointer-events:none;overflow:hidden;transform:rotate(-13deg);font-size:var(--p-size);z-index:0}\n.vcz-decoration .pattern-emote{max-width:calc(var(--p-size)*1.5);height:var(--p-size);object-fit:contain;line-height:1;animation:vcz-pfloat var(--p-speed) ease-in-out infinite alternate;animation-delay:calc(var(--i)*-.38s)}\n.vcz-decoration .pattern[data-motion=drift] .pattern-emote{animation-name:vcz-pdrift}\n.vcz-decoration .pattern[data-motion=pulse] .pattern-emote{animation-name:vcz-ppulse}\n.vcz-decoration .pattern[data-motion=none] .pattern-emote{animation:none}\n@keyframes vcz-pfloat{from{transform:translateY(-4px) rotate(-8deg) scale(.93)}to{transform:translateY(4px) rotate(9deg) scale(1.08)}}\n@keyframes vcz-pdrift{from{transform:translateX(-10px)}to{transform:translateX(10px)}}\n@keyframes vcz-ppulse{from{transform:scale(.75)}to{transform:scale(1.12)}}\n.vcz-decoration .card-bg,.vcz-decoration .card-shade{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:0}\n.vcz-decoration .card-shade{background:linear-gradient(90deg,rgba(0,0,0,.42),rgba(0,0,0,.12))}\n.vcz-decoration .pattern{inset:0;display:block;transform:none;overflow:hidden}\n.vcz-decoration .pattern-slot{position:absolute;transform:translate(-50%,-50%) rotate(var(--p-angle));display:flex;align-items:center;justify-content:center;line-height:1}\n.vcz-decoration .pattern-emote{max-width:calc(var(--p-size)*1.5);max-height:var(--p-size)}\n.vcz-decoration .card-bg,.vcz-decoration .card-shade,.vcz-decoration .pattern{isolation:isolate}\n.vcz-decoration .pattern{--p-travel:8px;--p-glow:#ffffffaa}\n.vcz-decoration .pattern-slot{transform-origin:center;filter:none}\n.vcz-decoration .pattern-emote{animation-delay:var(--p-delay,0s);transform-origin:center;animation-duration:var(--p-speed);animation-iteration-count:infinite}\n.vcz-decoration .pattern[data-motion=float] .pattern-emote{animation-name:vcz-pfloat2}\n.vcz-decoration .pattern[data-motion=drift] .pattern-emote{animation-name:vcz-pdrift2}\n.vcz-decoration .pattern[data-motion=pulse] .pattern-emote{animation-name:vcz-ppulse}\n.vcz-decoration .pattern[data-motion=bounce] .pattern-emote{animation-name:vcz-pbounce;animation-timing-function:ease-in-out}\n.vcz-decoration .pattern[data-motion=wave] .pattern-emote{animation-name:vcz-pwave;animation-timing-function:ease-in-out}\n.vcz-decoration .pattern[data-motion=spin] .pattern-emote{animation-name:vcz-pspin;animation-timing-function:linear;animation-direction:normal}\n.vcz-decoration .pattern[data-motion=swing] .pattern-emote{animation-name:vcz-pswing}\n.vcz-decoration .pattern[data-motion=orbit] .pattern-emote{animation-name:vcz-porbit;animation-timing-function:linear;animation-direction:normal}\n.vcz-decoration .pattern[data-motion=twinkle] .pattern-emote{animation-name:vcz-ptwinkle}\n.vcz-decoration .pattern[data-motion=flip] .pattern-emote{animation-name:vcz-pflip;animation-direction:normal;animation-timing-function:ease-in-out}\n.vcz-decoration .pattern[data-motion=shake] .pattern-emote{animation-name:vcz-pshake;animation-direction:normal}\n.vcz-decoration .pattern[data-motion=rain] .pattern-emote{animation-name:vcz-prain;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=rise] .pattern-emote{animation-name:vcz-prise;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=roll] .pattern-emote{animation-name:vcz-proll;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=zoom] .pattern-emote{animation-name:vcz-pzoom}\n.vcz-decoration .pattern[data-motion=none] .pattern-emote{animation:none}\n.vcz-decoration .pattern[data-reverse=yes] .pattern-emote{animation-direction:alternate-reverse}\n.vcz-decoration .pattern[data-reverse=yes][data-motion=spin] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=orbit] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=flip] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=shake] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=rain] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=rise] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=roll] .pattern-emote{animation-direction:reverse}\n.vcz-decoration .pattern[data-effect=glow] .pattern-slot{filter:drop-shadow(0 0 3px var(--p-glow))}\n.vcz-decoration .pattern[data-effect=neon] .pattern-slot{filter:drop-shadow(0 0 2px var(--p-glow)) drop-shadow(0 0 6px var(--p-glow)) saturate(1.2)}\n.vcz-decoration .pattern[data-effect=shadow] .pattern-slot{filter:drop-shadow(2px 3px 2px #000b)}\n.vcz-decoration .pattern[data-effect=mono] .pattern-slot{filter:grayscale(1)}\n.vcz-decoration .pattern[data-effect=sepia] .pattern-slot{filter:sepia(.9)}\n.vcz-decoration .pattern[data-effect=saturated] .pattern-slot{filter:saturate(1.65) brightness(1.12)}\n.vcz-decoration .pattern[data-effect=rainbow] .pattern-slot{animation:vcz-phue var(--p-speed) linear infinite;animation-delay:var(--p-delay,0s)}\n@keyframes vcz-pfloat2{from{transform:translateY(calc(var(--p-travel)*-.5)) rotate(-8deg) scale(.93)}to{transform:translateY(calc(var(--p-travel)*.5)) rotate(9deg) scale(1.08)}}\n@keyframes vcz-pdrift2{from{transform:translateX(calc(var(--p-travel)*-1))}to{transform:translateX(var(--p-travel))}}\n@keyframes vcz-pbounce{0%,100%{transform:translateY(0) scale(1.06,.94)}50%{transform:translateY(calc(var(--p-travel)*-1)) scale(.98,1.04)}}\n@keyframes vcz-pwave{0%{transform:translateY(calc(var(--p-travel)*-1))}50%{transform:translateY(0) rotate(5deg)}100%{transform:translateY(var(--p-travel))}}\n@keyframes vcz-pspin{from{transform:rotate(0)}to{transform:rotate(360deg)}}\n@keyframes vcz-pswing{from{transform:rotate(-25deg)}to{transform:rotate(25deg)}}\n@keyframes vcz-porbit{0%,100%{transform:translate(var(--p-travel),0)}25%{transform:translate(0,var(--p-travel))}50%{transform:translate(calc(var(--p-travel)*-1),0)}75%{transform:translate(0,calc(var(--p-travel)*-1))}}\n@keyframes vcz-ptwinkle{0%{opacity:.42;transform:scale(.94)}100%{opacity:1;transform:scale(1.06)}}\n@keyframes vcz-pflip{0%,100%{transform:perspective(130px) rotateY(0)}50%{transform:perspective(130px) rotateY(180deg)}}\n@keyframes vcz-pshake{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(calc(var(--p-travel)*-.45)) rotate(-9deg)}75%{transform:translateX(calc(var(--p-travel)*.45)) rotate(9deg)}}\n@keyframes vcz-prain{0%{transform:translateY(calc(var(--p-travel)*-1));opacity:0}20%,80%{opacity:1}100%{transform:translateY(var(--p-travel));opacity:0}}\n@keyframes vcz-prise{0%{transform:translateY(var(--p-travel));opacity:0}20%,80%{opacity:1}100%{transform:translateY(calc(var(--p-travel)*-1));opacity:0}}\n@keyframes vcz-proll{0%{transform:translateX(calc(var(--p-travel)*-1)) rotate(-180deg);opacity:0}20%,80%{opacity:1}100%{transform:translateX(var(--p-travel)) rotate(180deg);opacity:0}}\n@keyframes vcz-pzoom{from{transform:scale(.62);opacity:.65}to{transform:scale(1.35);opacity:1}}\n@keyframes vcz-phue{from{filter:hue-rotate(0deg) saturate(1.2)}to{filter:hue-rotate(360deg) saturate(1.2)}}\n.vcz-decoration .background-continuation{position:absolute;top:var(--series-top,0px);left:0;right:0;height:var(--series-height,100%);overflow:hidden;pointer-events:none;z-index:0}\n.vcz-decoration .pattern[data-motion=cascadeDown] .pattern-emote{animation-name:vcz-pcascadeDown;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=cascadeUp] .pattern-emote{animation-name:vcz-pcascadeUp;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=cascadeDiagonalDown] .pattern-emote{animation-name:vcz-pcascadeDiagonalDown;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-motion=cascadeDiagonalUp] .pattern-emote{animation-name:vcz-pcascadeDiagonalUp;animation-direction:normal;animation-timing-function:linear}\n.vcz-decoration .pattern[data-reverse=yes][data-motion=cascadeDown] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=cascadeUp] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=cascadeDiagonalDown] .pattern-emote,.vcz-decoration .pattern[data-reverse=yes][data-motion=cascadeDiagonalUp] .pattern-emote{animation-direction:normal}\n@keyframes vcz-pcascadeDown{0%{transform:translateY(calc(var(--p-travel)*-2));opacity:0}9%{opacity:1}38%{opacity:1}55%,100%{transform:translateY(calc(var(--p-travel)*2));opacity:0}}\n@keyframes vcz-pcascadeUp{0%{transform:translateY(calc(var(--p-travel)*2));opacity:0}9%{opacity:1}38%{opacity:1}55%,100%{transform:translateY(calc(var(--p-travel)*-2));opacity:0}}\n@keyframes vcz-pcascadeDiagonalDown{0%{transform:translate(calc(var(--p-travel)*1.6),calc(var(--p-travel)*-2));opacity:0}9%{opacity:1}38%{opacity:1}55%,100%{transform:translate(calc(var(--p-travel)*-1.6),calc(var(--p-travel)*2));opacity:0}}\n@keyframes vcz-pcascadeDiagonalUp{0%{transform:translate(calc(var(--p-travel)*1.6),calc(var(--p-travel)*2));opacity:0}9%{opacity:1}38%{opacity:1}55%,100%{transform:translate(calc(var(--p-travel)*-1.6),calc(var(--p-travel)*-2));opacity:0}}\n/* Only script-owned layers are styled; Twitch's controls and original text stay native. */\n.vcz-decorated{position:relative!important;isolation:isolate}\n.vcz-decorated.vcz-room{padding-top:var(--vcz-room-top)!important;padding-bottom:var(--vcz-room-bottom)!important;min-height:var(--vcz-room-height)!important}\n.vcz-decoration.chat-card{position:absolute!important;inset:var(--vcz-gap,2px) 3px!important;z-index:-1!important;pointer-events:none!important;overflow:hidden!important;border-radius:var(--vcz-local-radius,var(--vcz-radius,8px));padding:0!important;margin:0!important;opacity:var(--vcz-local-opacity,.9);box-shadow:inset 0 1px 0 #ffffff17}\n.vcz-decoration.chat-card.personalized{box-shadow:inset 0 1px 0 var(--accent-line,#d65b8188)}\n.vcz-decoration .pattern,.vcz-decoration .card-bg,.vcz-decoration .card-shade,.vcz-decoration .background-continuation{pointer-events:none!important}\n.vcz-decoration img[data-asset-state=\"loading\"]{visibility:hidden!important}\n.vcz-no-motion .vcz-decoration .pattern-emote,.vcz-no-motion .vcz-decoration .pattern-slot{animation:none!important}\n.tw-root--theme-light .vcz-decoration,.tw-root--theme-light[data-theme=\"light\"] .vcz-decoration{opacity:calc(var(--vcz-local-opacity,.9)*.35)}\n\n/* No permanent button: the ordinary panel lives in Twitch's settings menu. */\n#vcz-ui{box-sizing:border-box;color:var(--color-text-base,#efeff1);font:inherit;text-align:left;min-width:0}\n#vcz-ui *{box-sizing:border-box}\n#vcz-ui button,#vcz-ui a,#vcz-ui input{font:inherit}\n#vcz-ui button{cursor:pointer;color:inherit;background:transparent;border:0}\n#vcz-ui .vcz-toggle{display:flex;align-items:center;gap:8px;min-height:36px;width:100%;padding:8px 10px;text-align:left;border-radius:4px;font-weight:400}\n#vcz-ui .vcz-toggle:hover,#vcz-ui .vcz-toggle:focus-visible{background:var(--color-background-interactable-hover,rgba(127,127,127,.17))}\n#vcz-ui .vcz-mode{margin-left:auto;font-size:.8em;color:var(--color-text-alt,#adadb8);white-space:nowrap}\n#vcz-ui .vcz-chevron{font-size:1.55em;line-height:1;transition:transform .15s ease}\n#vcz-ui .vcz-toggle[aria-expanded=true] .vcz-chevron{transform:rotate(90deg)}\n#vcz-ui .vcz-panel{padding:10px 12px 12px;margin:0 6px 6px;border-radius:5px;background:var(--color-background-base,#18181b);border:1px solid var(--color-border-base,rgba(127,127,127,.22))}\n#vcz-ui .vcz-panel[hidden]{display:none!important}\n#vcz-ui .vcz-status{color:var(--color-text-alt,#adadb8);font-size:.85em;margin:0 0 10px;overflow-wrap:anywhere}\n#vcz-ui label{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}\n#vcz-ui label input[type=checkbox]{width:17px;height:17px;flex-shrink:0;margin:0}\n#vcz-ui input[type=checkbox],#vcz-ui input[type=range]{accent-color:var(--color-accent,#9147ff)}\n#vcz-ui input[type=range]{width:100%;margin:2px 0}\n#vcz-ui .vcz-panel button{display:block;width:100%;padding:7px 8px;border-radius:4px;background:var(--color-background-button-secondary-default,rgba(127,127,127,.25))}\n#vcz-ui .vcz-panel button:hover{background:var(--color-background-button-secondary-hover,rgba(127,127,127,.4))}\n#vcz-ui .vcz-panel a{display:block;color:var(--color-text-link,#bf94ff);margin-top:10px;text-decoration:underline}\n#vcz-ui.vcz-menu{display:block;width:100%;flex-shrink:0}\n#vcz-ui.vcz-manual{position:fixed;right:12px;bottom:72px;width:min(280px,calc(100vw - 24px));max-height:calc(100vh - 100px);overflow:auto;z-index:2147482000;background:var(--color-background-base,#18181b);border:1px solid var(--color-border-base,#53535f);border-radius:8px;padding:4px;box-shadow:0 5px 20px #0006;font-size:13px}\n#vcz-ui.vcz-manual .vcz-toggle[aria-expanded=true] .vcz-chevron{transform:none}\n\n#vcz-ui .vcz-radius-reset{margin-bottom:8px}\n";
// The published Worker is the only service contacted by the userscript.
const CHANNEL='not_viiroz', API='https://not-viiroz-chat.not-viiroz.workers.dev', SITE='https://viiroz.github.io/not-viiroz-chat/';
const ROW_SELECTOR='[data-a-target="chat-line-message"],.chat-line__message,.seventv-chat-message,.seventv-message,[msg-id]';
const LIST_SELECTOR='.chat-scrollable-area__message-container,[data-test-selector="chat-scrollable-area__message-container"],.chat-list--default,.seventv-chat-list';
const USER_SELECTORS=['[data-a-target="chat-message-username"]','[data-test-selector="chat-message-username"]','.seventv-chat-user-username','.chat-author__display-name','.chat-line__username [data-a-user]','.chat-line__username','.seventv-chat-user-name'];
const REPLY_SELECTOR='[data-a-target="chat-message-reply"],[data-a-target="chat-reply-message"],[data-test-selector="chat-reply-message"],.chat-line__message--reply,.seventv-chat-message-reply';
const LOGIN=/^[a-z0-9_]{1,25}$/i,ID=/^\d{1,32}$/;
const safeLogin=x=>LOGIN.test(String(x||'').trim())?String(x).trim().toLowerCase():'';
const attr=(node,names)=>{for(const n of names){const v=node?.getAttribute?.(n);if(v)return v}return ''};
function isTargetPage(pathname){
 const parts=String(pathname).toLowerCase().split('/').filter(Boolean);
 return parts[0]===CHANNEL&&parts.length===1||(['popout','embed'].includes(parts[0])&&parts[1]===CHANNEL&&parts[2]==='chat');
}
// Twitch and alternative chat settings menus can have different wrappers.
// Match the exact menu title AND a native settings row, never chat messages.
const SETTINGS_TITLES=new Set(['настройки чата','chat settings']);
const APPEARANCE_LABELS=new Set(['внешний вид чата','chat appearance','chat appearance settings']);
const SETTINGS_LABELS=new Set(['мои настройки','my settings','показывать значки модераторов','show moderator icons','показать действия модератора','show moderation actions','чат в отдельном окне','popout chat','chat in a separate window','приостановка чата','pause chat','режимы канала','channel modes']);
const settingsText=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
function visibleSettingsNode(n){
 return !!n?.getClientRects().length&&!n.closest('[hidden],[aria-hidden="true"],#vcz-ui,.vcz-decoration,'+LIST_SELECTOR)&&getComputedStyle(n).visibility!=='hidden';
}
function findChatSettingsAnchor(doc){
 const titles=[],appearance=[],markers=[];
 const walker=doc.createTreeWalker(doc.body,4); // SHOW_TEXT
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const label=settingsText(node.nodeValue);
  const group=SETTINGS_TITLES.has(label)?titles:APPEARANCE_LABELS.has(label)?appearance:SETTINGS_LABELS.has(label)?markers:null;
  if(group&&visibleSettingsNode(node.parentElement))group.push(node.parentElement);
 }
 for(const title of titles){
  for(let root=title.parentElement,depth=0;root&&root!==doc.body&&depth<12;root=root.parentElement,depth++){
   const w=root.getBoundingClientRect().width;
   if(w<160||w>680)continue;
   const item=appearance.find(n=>root.contains(n));
   const related=markers.filter(n=>root.contains(n));
   // The fallback also covers menus without an Appearance entry.
   if(!item&&related.length<2)continue;
   const node=item||related[0];
   let anchor=node.closest('button,[role="button"],[role="menuitem"],a');
   if(!anchor||!root.contains(anchor)){
    anchor=node;
    // Locate the full-width setting row, not its text/icon span.
    while(anchor.parentElement&&anchor.parentElement!==root&&anchor.getBoundingClientRect().width<w*.65)anchor=anchor.parentElement;
   }
   if(anchor===root||!anchor.parentElement||!root.contains(anchor.parentElement))continue;
   // Don't put the new row into a horizontal flex group beside a label.
   while(anchor.parentElement!==root){
    const style=getComputedStyle(anchor.parentElement);
    if(!['flex','inline-flex'].includes(style.display)||style.flexDirection.startsWith('column'))break;
    anchor=anchor.parentElement;
   }
   if(anchor.parentElement&&visibleSettingsNode(anchor))return anchor;
  }
 }
 return null;
}
function normalizeAppearance(data){
 if(data?.schema!==1||data.channel!==CHANNEL||!Array.isArray(data.profiles))throw Error('Неверные данные оформления');
 const byId=new Map(),byLogin=new Map();
 function media(x){
  if(!x||!['upload','twitch','7tv'].includes(x.source)||typeof x.id!=='string'||!/^[\w-]{1,128}$/.test(x.id))return null;
  let url;try{url=new URL(x.url)}catch{return null}
  const hosts={'upload':[new URL(API).hostname],'twitch':['static-cdn.jtvnw.net'],'7tv':['cdn.7tv.app']};
  if(url.protocol!=='https:'||!hosts[x.source].includes(url.hostname)||url.username||url.password||url.port)return null;
  const item={source:x.source,id:x.id,url:url.href,width:Number(x.width)||undefined,height:Number(x.height)||undefined};
  // Derive fallback exclusively from our own Worker; never trust an arbitrary URL.
  if(x.source!=='upload')item.fallbackUrl=API+'/emote/'+x.source+'/'+encodeURIComponent(x.id)+'?v=021';
  return item
 }
 for(const x of data.profiles.slice(0,2000)){
  if(!ID.test(String(x?.id||''))||!x.profile||typeof x.profile!=='object')continue;
  const id=String(x.id),login=safeLogin(x.login),profile={...x.profile,ownerAssigned:true,backgroundImage:media(x.profile.backgroundImage),emotes:Array.isArray(x.profile.emotes)?x.profile.emotes.slice(0,6).map(media).filter(Boolean):[]};
  const item={id,login,profile};byId.set(id,item);
  if(login)byLogin.set(login,item)
 }
 return {settings:cleanSettings(data.settings),byId,byLogin,revision:String(data.revision||''),partial:data.partial===true}
}
function resolveProfile(config,author){
 if(!config?.settings.personal)return null;
 // An explicit Twitch ID is more authoritative than a visible display name.
 return author.id?config.byId.get(author.id)||null:config.byLogin.get(author.login)||null
}
function nativeAuthor(row){
 let nameEl=null;
 for(const selector of USER_SELECTORS){
  nameEl=[...row.querySelectorAll(selector)].find(n=>!n.closest(REPLY_SELECTOR));
  if(nameEl)break
 }
 if(!nameEl)return null;
 const id=attr(nameEl,['data-user-id','data-a-user-id'])||attr(row,['data-user-id','data-a-user-id']);
 const direct=attr(nameEl,['data-a-user','data-user-login','data-login','data-username'])||attr(row,['data-a-user','data-user-login','data-login','data-username'])||attr(nameEl.closest('[data-a-user],[data-user-login],[data-login]'),['data-a-user','data-user-login','data-login']);
 const visible=(nameEl.textContent||'').trim().replace(/:$/,'').trim();
 const login=safeLogin(direct)||safeLogin(visible);
 if(!login&&!ID.test(id))return null;
 return {id:ID.test(id)?id:'',login,nameEl}
}
function findRows(doc){
 const roots=[...doc.querySelectorAll(LIST_SELECTOR)].filter(n=>n.getClientRects().length>0);
 // Nested list wrappers point to the same messages. Dedupe before sorting.
 const candidates=new Set();
 for(const root of roots)for(const row of root.querySelectorAll(ROW_SELECTOR)){
  if(row.getClientRects().length===0||row.closest(REPLY_SELECTOR))continue;
  candidates.add(row)
 }
 const rows=[...candidates].filter(row=>{
  // Prefer one outer message row, never decorate nested spans/wrappers twice.
  for(let p=row.parentElement;p;p=p.parentElement){if(candidates.has(p))return false}
  return true
 });
 rows.sort((a,b)=>a===b?0:a.compareDocumentPosition(b)&4?-1:1);
 return rows.slice(-240)
}
function cssColor(value){
 const s=String(value||'').trim();
 if(/^#[0-9a-f]{6}$/i.test(s))return s;
 const m=s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
 return m?'#'+m.slice(1).map(x=>Math.max(0,Math.min(255,+x)).toString(16).padStart(2,'0')).join(''):'#e5b3c1'
}
// Some Twitch/7TV emotes are visually larger than their inline layout box
// (negative margins, positioned layers, enlarged images). Never size a
// decoration from the nominal text line alone.
const NATIVE_CONTENT_SELECTOR=['img','video','canvas','svg','picture',
 '[data-a-target="chat-line-message-body"]','[data-a-target="chat-message-text"]',
 '.chat-line__message-body','.text-fragment','.seventv-chat-message-body',
 '.seventv-chat-message-part','.seventv-emote','.seventv-chat-emote',
 '.seventv-emote-container','.seventv-emote-box','seventv-emote','.chat-image',
 ...USER_SELECTORS].join(',');
const NON_CONTENT_SELECTOR='.vcz-decoration,[role="tooltip"],[role="dialog"],[role="menu"],[popover],[hidden],[data-a-target*="tooltip"],.tw-tooltip,.seventv-tooltip';
const px=n=>typeof n==='number'?Math.max(0,n):/^-?\d+(?:\.\d+)?(?:px)?$/.test(String(n||'').trim())?Math.max(0,parseFloat(n)||0):0;
const MAX_EXTRA=180;
const verticalGap=settings=>Math.max(1,Math.min(3,(Number(settings.gap)||0)/2));
function nativeMessageBounds(row){
 const box=row.getBoundingClientRect();
 let top=Infinity,bottom=-Infinity;
 for(const node of row.querySelectorAll(NATIVE_CONTENT_SELECTOR)){
  if(node.closest(NON_CONTENT_SELECTOR))continue;
  for(const rect of node.getClientRects()){
   if(rect.width<=0||rect.height<=0||rect.right<box.left-24||rect.left>box.right+24)continue;
   // Exclude unrelated floating UI and bogus dimensions; inline emotes
   // may extend well above and below the normal line.
   if(rect.top<box.top-MAX_EXTRA||rect.bottom>box.bottom+MAX_EXTRA)continue;
   top=Math.min(top,rect.top);bottom=Math.max(bottom,rect.bottom)
  }
 }
 if(!Number.isFinite(top)){top=box.top;bottom=box.bottom}
 const quantize=n=>Math.round(n*4)/4;
 return {box,top,bottom,key:[box.width,box.height,top-box.top,bottom-box.top].map(quantize).join(':')};
}
function nativeRoomPlan(bounds,gap,style){
 const {box,top,bottom}=bounds,space=gap+2;
 const extraTop=Math.min(MAX_EXTRA,Math.max(0,Math.ceil(box.top+space-top)));
 const extraBottom=Math.min(MAX_EXTRA,Math.max(0,Math.ceil(bottom-box.bottom+space)));
 const paddingTop=px(style.paddingTop)+extraTop,paddingBottom=px(style.paddingBottom)+extraBottom;
 // Account for explicit fixed heights and both CSS box-sizing modes.
 const outerHeight=box.height+extraTop+extraBottom;
 const minHeight=Math.max(px(style.minHeight),style.boxSizing==='border-box'?outerHeight:
  outerHeight-paddingTop-paddingBottom-px(style.borderTopWidth)-px(style.borderBottomWidth));
 return {extraTop,extraBottom,paddingTop,paddingBottom,minHeight:Math.max(0,Math.ceil(minHeight))};
}
const ROOM_PROPERTIES=['--vcz-room-top','--vcz-room-bottom','--vcz-room-height'];
function clearNativeRoom(row){
 row.classList.remove('vcz-room');
 for(const property of ROOM_PROPERTIES)row.style.removeProperty(property);
}
// Batch baseline reads and writes to avoid a forced reflow for every chat
// row. Refit only when the actual measured layout changes, not for GIF frames.
function fitNativeRows(entries,gap){
 const changed=[],now=Date.now(),sizeKey=box=>Math.round(box.width*4)+':'+Math.round(box.height*4);
 for(const {row,record} of entries){
  if(!record.card)continue;
  // Read only the row size on rapid chat arrivals. Native media changes
  // mark the row dirty; even without a load event, recheck visual bounds
  // periodically (e.g. a 7TV emote size setting or a CSS-only change).
  const size=sizeKey(row.getBoundingClientRect());
  if(record.roomKey&&record.roomGap===gap&&!record.roomDirty&&record.roomSize===size&&now-record.roomChecked<1000)continue;
  const bounds=nativeMessageBounds(row);
  record.roomDirty=false;record.roomSize=size;record.roomChecked=now;
  if(record.roomKey===bounds.key&&record.roomGap===gap)continue;
  changed.push({row,record});
 }
 if(!changed.length)return;
 for(const {row} of changed)clearNativeRoom(row);
 for(const entry of changed)entry.plan=nativeRoomPlan(nativeMessageBounds(entry.row),gap,getComputedStyle(entry.row));
 for(const {row,plan} of changed){
  if(!plan.extraTop&&!plan.extraBottom)continue;
  row.style.setProperty('--vcz-room-top',plan.paddingTop+'px');
  row.style.setProperty('--vcz-room-bottom',plan.paddingBottom+'px');
  row.style.setProperty('--vcz-room-height',plan.minHeight+'px');
  row.classList.add('vcz-room');
 }
 for(const {row,record} of changed){
  // Store the post-fit geometry, so ResizeObserver / polling do not
  // continuously add more padding to an already fitted row.
  const fitted=nativeMessageBounds(row);
  record.roomKey=fitted.key;record.roomSize=sizeKey(fitted.box);record.roomGap=gap;
 }
}
// null means the viewer follows the existing studio-derived card radius.
function normalizeLocalRadius(value){
 if(typeof value!=='number'&&(typeof value!=='string'||!value.trim()))return null;
 const n=Number(value);
 return Number.isFinite(n)?Math.min(28,Math.max(0,Math.round(n))):null
}
function studioNativeRadius(config){return Math.min(18,config?.settings?.radius??DEFAULT_SETTINGS.radius)}
function decorateNative(row,author,config){
 const saved=resolveProfile(config,author),id=saved?.id||author.id||author.login,profiles=Object.create(null);
 if(saved)profiles[id]=saved.profile;
 const card=createCard({id:'',userId:id,name:'',color:cssColor(getComputedStyle(author.nameEl).color),badges:[],text:''},config.settings,profiles);
 card.querySelector('.chat-content')?.remove();
 card.classList.add('vcz-decoration');card.removeAttribute('data-id');card.setAttribute('aria-hidden','true');card.setAttribute('inert','');
 card.style.setProperty('--vcz-radius',studioNativeRadius(config)+'px');
 card.style.setProperty('--vcz-gap',verticalGap(config.settings)+'px');
 // All decoration is a noninteractive sibling of the original Twitch content.
 // No original DOM nodes, text, badges, click handlers or input are replaced.
 row.classList.add('vcz-decorated');row.append(card);
 return card
}
function placeNativeRuns(records){
 const groups=[];let group=[];
 for(const rec of records){
  const layer=rec?.card?.querySelector('.background-continuation');
  if(!layer){if(group.length)groups.push(group);group=[];continue}
  const previous=group.at(-1);
  if(previous&&(previous.rec.run!==rec.run||previous.rec.authorKey!==rec.authorKey)){
   groups.push(group);group=[]
  }
  group.push({rec,layer,rect:rec.card.getBoundingClientRect()})
 }
 if(group.length)groups.push(group);
 for(const g of groups){
  const start=g[0].rect.top,end=g.at(-1).rect.bottom,total=Math.max(1,end-start);
  for(const entry of g){
   const h=g.length===1?'100%':total+'px',y=g.length===1?'0px':(start-entry.rect.top)+'px';
   if(entry.layer.style.getPropertyValue('--series-height')!==h)entry.layer.style.setProperty('--series-height',h);
   if(entry.layer.style.getPropertyValue('--series-top')!==y)entry.layer.style.setProperty('--series-top',y)
  }
 }
}
function assignNativeRun(previous,authorKey,nextId){
 return authorKey&&previous?.authorKey===authorKey?previous.run:nextId
}
// Fallback for media rejected by direct Twitch/CDN image loading. Requests
// stay on the same permitted Worker host, without credentials or Twitch data.
async function vczMediaRequest(url,{signal}={}){
 const u=new URL(url);
 if(u.origin!==API||!/^\/(asset|emote)\//.test(u.pathname))throw Error('Недопустимый адрес медиа');
 return new Promise((resolve,reject)=>{
  let request=null;
  const abort=()=>{request?.abort?.();reject(Error('Запрос отменён'))};
  if(signal?.aborted)return abort();
  signal?.addEventListener('abort',abort,{once:true});
  const done=fn=>v=>{signal?.removeEventListener('abort',abort);fn(v)};
  request=GM_xmlhttpRequest({method:'GET',url:u.href,anonymous:true,responseType:'arraybuffer',timeout:u.pathname.startsWith('/asset/')?45000:9000,
   onload:done(r=>{
    try{const type=(r.responseHeaders||'').match(/^content-type:\s*([^\r\n]+)/im)?.[1]||'';
      if(r.status!==200||!r.response||!/^image\/(png|gif|webp|avif|jpeg)(;|$)/i.test(type))throw Error('Медиа недоступно');
      resolve(new Response(r.response,{status:200,headers:{'Content-Type':type}}))
    }catch(e){reject(e)}
   }),onerror:done(()=>reject(Error('Медиа недоступно'))),ontimeout:done(()=>reject(Error('Таймаут медиа')))
  })
 })
}
function startViirozChat(){
 setObsImageTransport(API);
 let opts={radius:normalizeLocalRadius(GM_getValue('radius',null)),enabled:GM_getValue('enabled',true)!==false,motion:GM_getValue('motion',true)!==false,opacity:Math.min(100,Math.max(10,Number(GM_getValue('opacity',100))||100))};
 let active=false,config=null,panel=null,status=null,button=null,modeLabel=null,menuAnchor=null,manualMode=false,menuTimer=null,generation=0,requesting=false,latestSuccess=0,lastAttempt=0,refreshError='',seq=0,timer=null,renderVersion=0,scriptStyle=null;
 let radiusInput=null,radiusReadout=null;
 const records=new Map();
 const resizeObs=typeof ResizeObserver==='function'?new ResizeObserver(scheduleScan):null;
 function markRoomDirty(node){for(let el=node;el;el=el.parentElement){const record=records.get(el);if(record){record.roomDirty=true;return}}}
 function refreshRadiusUI(){
  if(!radiusInput||!radiusReadout)return;
  const px=String(opts.radius??studioNativeRadius(config)),caption=px+' px'+(opts.radius===null?' (студия)':'');
  if(radiusInput.value!==px)radiusInput.value=px;
  if(radiusReadout.textContent!==caption)radiusReadout.textContent=caption;
 }
 function applyLocalRadius(){
  const style=document.documentElement.style;
  if(opts.radius===null)style.removeProperty('--vcz-local-radius');
  else style.setProperty('--vcz-local-radius',opts.radius+'px');
 }
 function say(){
  const message=!opts.enabled?'Выключено':requesting?'Обновление…':refreshError?(config?'Временно нет связи · сохранённый дизайн':refreshError):config?'Карточек: '+config.byId.size+(config.partial?' · неполный список ролей':''):'Подключение…';
  if(status&&status.textContent!==message)status.textContent=message;
  const state=opts.enabled?'ВКЛ':'ВЫКЛ';
  if(modeLabel&&modeLabel.textContent!==state)modeLabel.textContent=state;
  refreshRadiusUI();
  if(panel)for(const k of ['enabled','motion']){const input=panel.querySelector('[data-vcz-option="'+k+'"]');if(input)input.checked=opts[k]}
 }
 function removeRecord(row,record){record?.card?.remove();clearNativeRoom(row);row.classList.remove('vcz-decorated');resizeObs?.unobserve(row)}
 function clearDecorations(){for(const [row,r] of records)removeRecord(row,r);records.clear()}
 function applyOptions(){document.documentElement.classList.toggle('vcz-no-motion',!opts.motion);document.documentElement.style.setProperty('--vcz-local-opacity',String(opts.opacity/100));applyLocalRadius();if(!opts.enabled)clearDecorations();else scheduleScan();say()}
 function setOption(k,v){
  if(k==='radius'){
   v=normalizeLocalRadius(v);
   if(opts.radius!==v){opts.radius=v;GM_setValue(k,v)}
   // Updating an inherited custom property affects existing and new cards.
   // No message rebuilding or network refresh while a viewer drags the slider.
   applyLocalRadius();refreshRadiusUI();return
  }
  opts[k]=v;GM_setValue(k,v);applyOptions();if(k==='enabled'&&v&&active)sync(true)
 }
 function removeUI(){panel?.remove();panel=status=button=modeLabel=menuAnchor=radiusInput=radiusReadout=null;manualMode=false}
 function makeUI(anchor=null,manual=false){
  removeUI();manualMode=manual;menuAnchor=anchor;
  panel=document.createElement('div');panel.id='vcz-ui';
  panel.className=manual?'vcz-manual':'vcz-menu';
  button=document.createElement('button');button.type='button';button.className='vcz-toggle';button.title='Оформление чата not_viiroz';
  const labelText=document.createElement('span');labelText.textContent='Оформление чата not_viiroz';
  modeLabel=document.createElement('span');modeLabel.className='vcz-mode';
  const chevron=document.createElement('span');chevron.className='vcz-chevron';chevron.textContent='›';chevron.setAttribute('aria-hidden','true');
  button.append(labelText,modeLabel,chevron);
  const inner=document.createElement('div');inner.className='vcz-panel';inner.id='vcz-panel';inner.hidden=!manual;
  status=document.createElement('p');status.className='vcz-status';inner.append(status);
  function checkbox(k,label){const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.vczOption=k;input.checked=opts[k];input.addEventListener('change',()=>setOption(k,input.checked));row.append(input,document.createTextNode(label));inner.append(row)}
  checkbox('enabled','Оформление');checkbox('motion','Движение узора');
  const label=document.createElement('label');label.textContent='Прозрачность ';const value=document.createElement('span');value.textContent=opts.opacity+'%';const range=document.createElement('input');range.type='range';range.min='10';range.max='100';range.value=opts.opacity;range.setAttribute('aria-label','Прозрачность карточек');range.oninput=()=>{value.textContent=range.value+'%';setOption('opacity',Number(range.value))};label.append(value,range);inner.append(label);
  const radiusLabel=document.createElement('label');radiusLabel.textContent='Закругление углов ';
  radiusReadout=document.createElement('span');radiusInput=document.createElement('input');radiusInput.type='range';radiusInput.dataset.vczRadius='';radiusInput.min='0';radiusInput.max='28';radiusInput.step='1';radiusInput.setAttribute('aria-label','Закругление углов карточек');
  radiusInput.oninput=()=>setOption('radius',Number(radiusInput.value));radiusLabel.append(radiusReadout,radiusInput);inner.append(radiusLabel);refreshRadiusUI();
  const resetRadius=document.createElement('button');resetRadius.type='button';resetRadius.className='vcz-radius-reset';resetRadius.textContent='Сбросить закругление';resetRadius.onclick=()=>setOption('radius',null);inner.append(resetRadius);
  const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Обновить оформления';refresh.onclick=()=>sync(true);
  const studio=document.createElement('a');studio.href=SITE;studio.target='_blank';studio.rel='noopener noreferrer';studio.textContent='Студия чата';inner.append(refresh,studio);
  button.setAttribute('aria-controls',inner.id);button.setAttribute('aria-expanded',String(manual));
  button.onclick=()=>{if(manual){removeUI();return}inner.hidden=!inner.hidden;button.setAttribute('aria-expanded',String(!inner.hidden))};
  if(manual){chevron.textContent='×';button.title='Закрыть настройки';button.setAttribute('aria-label','Закрыть настройки оформления чата not_viiroz')}
  panel.append(button,inner);
  if(manual)document.body.append(panel);
  else anchor.parentElement.insertBefore(panel,anchor.nextSibling);
  say()
 }
 function attachSettings(){
  if(!active||manualMode)return;
  // Keep the open subsection on ordinary Twitch/7TV rerenders; rebuild only
  // if the native menu actually vanished or was recreated.
  if(panel?.isConnected&&menuAnchor?.isConnected&&visibleSettingsNode(menuAnchor)&&panel.parentElement===menuAnchor.parentElement)return;
  const anchor=findChatSettingsAnchor(document);
  if(!anchor){if(panel)removeUI();return}
  makeUI(anchor);
 }
 function scheduleMenu(){
  if(!active||menuTimer!==null)return;
  menuTimer=setTimeout(()=>{menuTimer=null;attachSettings()},100);
 }
 function scan(){
  timer=null;if(!active||!opts.enabled||!config)return;
  try{
   const rows=findRows(document),present=new Set(rows);
   for(const [row,record] of records)if(!present.has(row)){removeRecord(row,record);records.delete(row)}
   let previous=null;const ordered=[],fitEntries=[];
   for(const row of rows){
    const author=nativeAuthor(row);
    if(!author){const record=records.get(row);if(record){removeRecord(row,record);records.delete(row)}previous=null;ordered.push(null);continue}
    const authorKey=author.id||author.login;
    // msg-id is present in some chat renderers. Otherwise the element and
    // original text identity are tracked locally (never sent anywhere).
    const msgId=attr(row,['msg-id','data-message-id']);
    const body=row.querySelector('[data-a-target="chat-line-message-body"],.seventv-chat-message-body');
    const signature=msgId||String(body?.textContent||row.textContent||'').slice(0,250);
    let r=records.get(row);
    if(!r||r.authorKey!==authorKey||r.signature!==signature){
     if(r)removeRecord(row,r);
     r={authorKey,signature,run:assignNativeRun(previous,authorKey,'run-'+(++seq)),card:null,renderVersion:-1};
     records.set(row,r);resizeObs?.observe(row)
    }
   if(!r.card||r.renderVersion!==renderVersion||r.card.parentNode!==row||!row.classList.contains('vcz-decorated')){
     r.card?.remove();r.card=decorateNative(row,author,config);r.renderVersion=renderVersion
    }
    previous=r;ordered.push(r);fitEntries.push({row,record:r})
   }
   fitNativeRows(fitEntries,verticalGap(config.settings));
   placeNativeRuns(ordered)
  }catch(e){console.warn('[Viiroz Chat] Не удалось оформить строку:',e.message)}
 }
 function scheduleScan(){if(!active||timer!==null)return;timer=setTimeout(scan,90)}
 async function sync(force=false){
  if(!active||requesting||!opts.enabled)return;
  if(!force&&Date.now()-lastAttempt<30000)return;
  requesting=true;lastAttempt=Date.now();say();const g=generation;
  try{
   const result=await new Promise((resolve,reject)=>GM_xmlhttpRequest({method:'GET',url:API+'/api/public/appearance',anonymous:true,timeout:12000,onload:r=>{if(r.status!==200)return reject(Error('Worker: '+r.status+' · обнови сервер'));if(String(r.responseText||'').length>4*1024*1024)return reject(Error('Слишком большой ответ'));try{resolve(JSON.parse(r.responseText))}catch{reject(Error('Некорректный ответ Worker'))}},onerror:()=>reject(Error('Worker недоступен')),ontimeout:()=>reject(Error('Таймаут Worker'))}));
   if(g!==generation||!active)return;
   const next=normalizeAppearance(result);
   // Role membership can change without a profile revision. Compare the public
   // payload as well; unchanged polls don't recreate images or restart motion.
   const fingerprint=JSON.stringify(result);
   if(!config||config.fingerprint!==fingerprint){next.fingerprint=fingerprint;config=next;renderVersion++;scheduleScan()}
   latestSuccess=Date.now();refreshError=''
  }catch(e){if(g===generation){refreshError=e.message;if(config&&Date.now()-latestSuccess>300000){config=null;clearDecorations()}}}
  finally{if(g===generation){requesting=false;say()}}
 }
 function route(){
  const target=isTargetPage(location.pathname);
  if(target===active)return;
  generation++;active=target;config=null;requesting=false;lastAttempt=0;refreshError='';latestSuccess=0;
  if(active){if(!scriptStyle)scriptStyle=GM_addStyle(VCZ_CSS);attachSettings();applyOptions();sync(true)}
  else{clearDecorations();removeUI();document.documentElement.classList.remove('vcz-no-motion');document.documentElement.style.removeProperty('--vcz-local-opacity');document.documentElement.style.removeProperty('--vcz-local-radius')}
 }
 const observer=new MutationObserver(changes=>{
  if(!active)return;
  let nativeChange=false;
  for(const c of changes){
   const node=c.target.nodeType===1?c.target:c.target.parentElement;
   if(node?.closest('#vcz-ui,.vcz-decoration'))continue;
   if(c.type==='childList'&&c.addedNodes.length+c.removedNodes.length>0&&[...c.addedNodes,...c.removedNodes].every(n=>n.nodeType===1&&(n.classList.contains('vcz-decoration')||n.id==='vcz-ui')))continue;
   markRoomDirty(node);nativeChange=true;
  }
  if(nativeChange)scheduleScan()
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-a-user','data-user-login','data-user-id','data-message-id','msg-id']});
 window.addEventListener('resize',scheduleScan,{passive:true});
 // Image loads can change an emote's dimensions without changing the
 // nominal height of the surrounding native text line.
 document.addEventListener('load',e=>{if(active&&e.target?.closest?.(ROW_SELECTOR)&&!e.target.closest('.vcz-decoration')){markRoomDirty(e.target);scheduleScan()}},true);
 document.addEventListener('click',e=>{if(!e.target?.closest?.('#vcz-ui'))scheduleMenu()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&manualMode)removeUI();else if(e.key==='Enter'||e.key===' '||e.key==='Escape')scheduleMenu()},true);
 GM_registerMenuCommand('Оформление чата not_viiroz: настройки',()=>{if(active){if(manualMode)removeUI();else makeUI(null,true)}});
 GM_registerMenuCommand('Оформление чата not_viiroz: включить / выключить',()=>setOption('enabled',!opts.enabled));
 GM_registerMenuCommand('Оформление чата not_viiroz: обновить оформления',()=>sync(true));
 setInterval(()=>{route();if(active){attachSettings();sync();if(opts.enabled&&config)scheduleScan()}},1000);
 route()
}

startViirozChat();
})();
