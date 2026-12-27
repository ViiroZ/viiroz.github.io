export const DEFAULT_SETTINGS={fontSize:21,width:100,height:100,font:'Segoe UI',opacity:72,radius:12,gap:8,padding:10,badgeSize:19,emoteSize:29,nickWeight:700,messageLayout:'stacked',nickColor:'twitch',textColor:'#f6f3f5',maxMessages:10,lifetime:120,animation:'slide',speed:260,direction:'down',exitDuration:650,cardColor:'#0c0c0f',viewerTint:15,personal:true,requireApproval:true};
export const DEFAULT_PROFILE={color:'#d75b83',accentEnabled:true,opacity:17,size:27,density:5,motion:'float',speed:5,motionAmplitude:8,motionPhase:'stagger',motionReverse:false,visualEffect:'none',background:'onyx',continuousBackground:false,bgColor:'#24141e',bgColor2:'#101016',bgOpacity:55,cropMode:'adaptive',cropX:50,cropY:50,cropZoom:100,backgroundImage:null,layout:'scatter',rotation:-12,emotes:[]};
export const PATTERN_LAYOUTS=[
 ['scatter','Россыпь'],['grid','Равномерная сетка'],['checker','Шахматный узор'],['bricks','Кирпичная кладка'],
 ['diagonal','Диагональ ↗'],['diagonalDown','Диагональ ↘'],['cross','Крест'],['zigzag','Зигзаг'],
 ['wave','Волна'],['doubleWave','Двойная волна'],['ring','Овал'],['diamond','Ромб'],
 ['burst','Лучи из центра'],['frame','По периметру'],['edges','Сверху и снизу'],['corners','По углам'],
 ['cornerClusters','Кластеры по углам'],['sideColumns','Две боковые полосы'],['centerline','По центру'],
 ['top','Сверху'],['bottom','Снизу'],['left','У левого края'],['right','У правого края']
];
export const PATTERN_MOTIONS=[
 ['float','Плавающее'],['drift','В сторону'],['pulse','Пульсация'],['bounce','Подпрыгивание'],
 ['wave','Волновое движение'],['spin','Вращение'],['swing','Маятник'],['orbit','По кругу'],
 ['twinkle','Мягкое мерцание'],['flip','Переворот'],['shake','Покачивание'],['rain','Падение'],
 ['rise','Всплытие'],['cascadeDown','Каскад вниз · справа налево'],['cascadeUp','Каскад вверх · справа налево'],
 ['cascadeDiagonalDown','Диагональное падение ↙'],['cascadeDiagonalUp','Диагональное всплытие ↖'],['roll','Прокатывание'],['zoom','Приближение / удаление'],['none','Без движения']
];
export const CASCADE_MOTIONS=['cascadeDown','cascadeUp','cascadeDiagonalDown','cascadeDiagonalUp'];
// A real spatial start order: rightmost slot begins first, not the
// incidental order in which the selected layout enumerates its points.
export function cascadeDelays(positions,speed,reverse=false){
 const ranked=positions.map(([x,y],i)=>({x,y,i})).sort((a,b)=>(reverse?a.x-b.x:b.x-a.x)||a.y-b.y||a.i-b.i);
 const out=[];ranked.forEach(({i},rank)=>{out[i]=rank===0?0:-Math.round((1-rank/ranked.length)*speed*1000)/1000});return out
}
export const PATTERN_EFFECTS=[
 ['none','Оригинал'],['glow','Мягкое свечение'],['neon','Неоновое свечение'],['shadow','Объёмная тень'],
 ['mono','Чёрно-белый'],['sepia','Сепия'],['saturated','Яркие цвета'],['rainbow','Радужное переливание']
];
export const PATTERN_PHASES=[['stagger','По очереди'],['sync','Синхронно'],['random','Вразнобой']];
const layoutValues=PATTERN_LAYOUTS.map(x=>x[0]),motionValues=PATTERN_MOTIONS.map(x=>x[0]),effectValues=PATTERN_EFFECTS.map(x=>x[0]),phaseValues=PATTERN_PHASES.map(x=>x[0]);
export const LIMITS={fontSize:[12,36],width:[45,100],height:[40,100],opacity:[10,100],radius:[0,28],gap:[0,22],padding:[4,20],badgeSize:[12,32],emoteSize:[16,50],nickWeight:[400,800],maxMessages:[1,25],lifetime:[0,600],speed:[0,1000],exitDuration:[0,3000],viewerTint:[0,35]};
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const color=(v,f)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:f;const pick=(v,a,f)=>a.includes(v)?v:f;
export function cleanSettings(input={}){if(!input||typeof input!=='object')input={};const d={...DEFAULT_SETTINGS};for(const [k,[a,b]] of Object.entries(LIMITS))d[k]=Math.round(clamp(input[k],a,b,d[k]));d.font=pick(input.font,['Segoe UI','Arial','Verdana','Tahoma','Trebuchet MS','system-ui'],d.font);d.nickColor=input.nickColor==='twitch'?'twitch':color(input.nickColor,'twitch');d.textColor=color(input.textColor,d.textColor);d.direction=pick(input.direction,['down','up'],d.direction);d.messageLayout=pick(input.messageLayout,['stacked','inline'],d.messageLayout);d.cardColor=color(input.cardColor,d.cardColor);d.animation=pick(input.animation,['slide','fade','none'],d.animation);d.personal=typeof input.personal==='boolean'?input.personal:d.personal;d.requireApproval=typeof input.requireApproval==='boolean'?input.requireApproval:d.requireApproval;return d}
export function cleanProfile(input={}){if(!input||typeof input!=='object')input={};return {color:color(input.color,DEFAULT_PROFILE.color),accentEnabled:typeof input.accentEnabled==='boolean'?input.accentEnabled:DEFAULT_PROFILE.accentEnabled,opacity:Math.round(clamp(input.opacity,0,80,17)),size:Math.round(clamp(input.size,12,48,27)),density:Math.round(clamp(input.density,2,10,5)),motion:pick(input.motion,motionValues,'float'),speed:clamp(input.speed,1,20,5),motionAmplitude:Math.round(clamp(input.motionAmplitude,0,24,8)),motionPhase:pick(input.motionPhase,phaseValues,'stagger'),motionReverse:input.motionReverse===true,visualEffect:pick(input.visualEffect,effectValues,'none'),background:pick(input.background,['onyx','solid','gradient','image'],'onyx'),continuousBackground:input.continuousBackground===true,bgColor:color(input.bgColor,DEFAULT_PROFILE.bgColor),bgColor2:color(input.bgColor2,DEFAULT_PROFILE.bgColor2),bgOpacity:Math.round(clamp(input.bgOpacity,5,100,55)),cropMode:pick(input.cropMode,['adaptive','hybrid'],'adaptive'),cropX:Math.round(clamp(input.cropX,0,100,50)),cropY:Math.round(clamp(input.cropY,0,100,50)),cropZoom:Math.round(clamp(input.cropZoom,100,400,100)),backgroundImage:input.backgroundImage?.source==='upload'&&typeof input.backgroundImage.id==='string'&&/^[\w-]{1,128}$/.test(input.backgroundImage.id)?{source:'upload',id:input.backgroundImage.id}:null,layout:pick(input.layout,layoutValues,'scatter'),rotation:Math.round(clamp(input.rotation,-45,45,-12)),emotes:Array.isArray(input.emotes)?input.emotes.filter(e=>e&&['twitch','7tv','upload','demo'].includes(e.source)&&typeof e.id==='string'&&/^[\w-]{1,128}$/.test(e.id)).slice(0,6).map(({source,id})=>({source,id})):[]}}
export const demoEmotes=[{source:'demo',id:'heart',name:'Сердце',emoji:'💗'},{source:'demo',id:'cat',name:'Котик',emoji:'🐈'},{source:'demo',id:'star',name:'Звезда',emoji:'✨'},{source:'demo',id:'cherry',name:'Вишня',emoji:'🍒'},{source:'demo',id:'moon',name:'Луна',emoji:'🌙'},{source:'demo',id:'fire',name:'Огонь',emoji:'🔥'}];
export const demoMessages=[{id:'d1',userId:'mod',name:'serjlast',color:'#9ed196',badges:[{set_id:'moderator',id:'1'},{set_id:'subscriber',id:'3'}],text:'В бронзе тоже чемпы играют'},{id:'d2',userId:'viewer',name:'darkestrainn',color:'#d6c28d',badges:[{set_id:'subscriber',id:'0'}],text:'@serjlast их много'},{id:'d3',userId:'vip',name:'BrownieSWT',color:'#f49bab',badges:[{set_id:'vip',id:'1'},{set_id:'subscriber',id:'6'}],text:'Вообще обожаю бронзу'},{id:'d4',userId:'mod',name:'serjlast',color:'#9ed196',badges:[{set_id:'moderator',id:'1'},{set_id:'subscriber',id:'3'}],text:'Ахахах, хорошая игра'},{id:'d5',userId:'viewer',name:'1level',color:'#a9c5f2',badges:[],text:'Лучшие люди там'},{id:'d6',userId:'vip',name:'BrownieSWT',color:'#f49bab',badges:[{set_id:'vip',id:'1'},{set_id:'subscriber',id:'6'}],text:'Теперь у меня свой фон! 💗'}];
export const SAMPLE_PROFILES={vip:{...DEFAULT_PROFILE,emotes:[demoEmotes[0],demoEmotes[1]]},mod:{...DEFAULT_PROFILE,color:'#4b9e83',emotes:[demoEmotes[2]],opacity:14}};
export const badgeRoles={moderator:['⚔','#229653','Модератор'],vip:['◆','#c7398c','VIP'],subscriber:['★','#7353b5','Подписчик'],broadcaster:['●','#a73143','Стример'],founder:['✦','#8b62c9','Основатель'],premium:['♛','#674fad','Prime']};
export function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
// OBS may use a different network stack from Chrome. Load the original image
// bytes via the same Worker used for chat, and preserve animated GIF/WebP.
let obsApi='';const mediaCache=new Map();let mediaCacheBytes=0;
export function setObsImageTransport(base){obsApi=String(base||'').replace(/\/$/,'')}
export function obsMediaUrl(e){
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
   const r=await fetch(url,{mode:'cors',credentials:'omit',signal:controller.signal});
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
export function planObsWarmup(profiles,seven,recent=[]){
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
export function prewarmObsEmotes(items,limit=40){
 let count=0;for(const item of items||[]){
  if(count>=limit||warmSeen.size>=64)break;
  const url=obsMediaUrl(item);if(item?.source!=='7tv'||!url||warmSeen.has(url))continue;
  warmSeen.add(url);if(mediaCache.has(url))continue;warmQueue.push(url);count++
 }
 if(warmQueue.length)setTimeout(runWarmQueue,40);return count
}
export function emoteNode(e,cls='emote'){
 if(!e)return null;if(e.emoji)return el('span',cls,e.emoji);if(typeof e.url!=='string')return null;
 const img=el('img',cls);img.alt=e.name||'';img.title=e.name||'';img.decoding='async';img.referrerPolicy='no-referrer';img.dataset.assetState='loading';img.style.visibility='hidden';img.dataset.assetSource=e.source||'unknown';if(e.name)img.dataset.assetName=e.name;
 const proxy=obsMediaUrl(e),routes=[],seen=new Set();function add(url,kind){if(url&&!seen.has(kind+url)){seen.add(kind+url);routes.push({url,kind})}}
 if(proxy){add(proxy,'data');add(proxy,'worker')}
 add(e.url,'direct');add(e.fallbackUrl,'worker');
 let idx=0;
 function next(){
  const route=routes[idx++];if(!route){img.dataset.assetState='error';if(cls==='emote'&&e.name&&typeof img.replaceWith==='function'){const label=el('span','emote-fallback',e.name);label.dataset.assetState='error';label.dataset.assetSource=e.source||'unknown';label.dataset.assetName=e.name;img.replaceWith(label)}else img.style.visibility='hidden';return}
  img.dataset.assetRoute=route.kind;
  if(route.kind==='data'){loadImageData(route.url).then(data=>{img.src=data}).catch(next)}else img.src=route.url
 }
 img.onload=()=>{img.dataset.assetState='loaded';img.style.visibility='visible'};img.onerror=()=>{img.style.visibility='hidden';img.dataset.assetState='loading';next()};next();return img
}
export function twitchEmote(id){return `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`}
export function sevenEmote(id){return `https://cdn.7tv.app/emote/${encodeURIComponent(id)}/2x.webp`}
export function applySettings(container,s){s=cleanSettings(s);const v={font:`${s.fontSize}px`,family:s.font,opacity:s.opacity/100,radius:s.radius+'px',gap:s.gap+'px',pad:s.padding+'px',badge:s.badgeSize+'px',emote:s.emoteSize+'px',nickWeight:s.nickWeight,text:s.textColor,anim:s.speed+'ms',exit:s.exitDuration+'ms',cardColor:rgba(s.cardColor,s.opacity/100),width:s.width+'%',height:s.height+'%'};for(const [k,x] of Object.entries(v))container.style.setProperty('--'+k,x);container.dataset.animation=s.animation;container.dataset.direction=s.direction;return s}
function addTextWith7TV(parent,text,mapping){for(const token of String(text||'').split(/(\s+)/)){const m=Object.prototype.hasOwnProperty.call(mapping||{},token)?mapping[token]:null;if(m){const img=emoteNode(m);if(img)parent.append(img);else parent.append(document.createTextNode(token))}else parent.append(document.createTextNode(token))}}
function rgba(hex,opacity){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${opacity})`}
function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(k=>Math.round((x>>k&255)*t+(y>>k&255)*(1-t)).toString(16).padStart(2,'0')).join('')}
export function patternPositions(layout,density){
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
export function patternDelay(phase,index,count,speed){
 if(phase==='sync')return 0;
 const t=phase==='random'?((index*.61803398875+.19)%1):index/Math.max(1,count);
 return -Math.round(t*speed*1000)/1000
}
// Cascades use spatial order only in the ordered mode. Sync and random
// retain exactly the same phase behavior as the original animations.
export function patternMotionDelays(profile,positions){
 if(CASCADE_MOTIONS.includes(profile.motion)&&profile.motionPhase==='stagger')return cascadeDelays(positions,profile.speed,profile.motionReverse);
 return positions.map((_,i)=>patternDelay(profile.motionPhase,i,positions.length,profile.speed))
}
// Crop metadata is non-destructive. The same geometry drives the source
// overview, studio preview, and live cards, including animated GIF/WebP.
// A width-relative reference height gives wide banners enough vertical
// reserve for short and medium messages. Once the actual card exceeds that
// reserve, cover enlarges the image just enough to fill it.
export const HYBRID_REFERENCE_ASPECT=3.5;
export function hybridBaseWidth(imageWidth,imageHeight,zoom=100){
 const ratio=Number(imageWidth)/Number(imageHeight);
 const z=clamp(zoom,100,400,100)/100;
 return z*Math.max(1,Number.isFinite(ratio)&&ratio>0?ratio/HYBRID_REFERENCE_ASPECT:1);
}
export function cropGeometry(imageWidth,imageHeight,targetAspect,profile={}){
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
export function cropFocusFromRect(left,top,geometry,profile={}){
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
export function applyBackgroundCrop(image,profile={}){
 if(!image)return image;
 const cfg={cropMode:profile.cropMode,cropZoom:profile.cropZoom,cropX:profile.cropX,cropY:profile.cropY,backgroundImage:profile.backgroundImage?{width:profile.backgroundImage.width,height:profile.backgroundImage.height}:null};
 if(!cropStates.has(image)&&image.addEventListener)image.addEventListener('load',()=>renderBackgroundCrop(image,cropStates.get(image)));
 cropStates.set(image,cfg);
 renderBackgroundCrop(image,cfg);return image
}
// Assign the run at message arrival, before visual pruning/deletion.
// A removed intervening message must never make two distinct runs merge.
export function nextBackgroundRun(previous,message){
 const userId=String(message.userId||'');
 return userId&&previous?.userId===userId?previous:{userId,id:String(message.id||'')}
}
export function layoutBackgroundRuns(list){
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
export function createCard(m,settings,profiles={},badges={},seven={},ownerId=''){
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

export function retireCard(card,duration){
 if(card.classList.contains('leaving'))return;
 if(!duration){card.remove();return}
 card.classList.remove('new');card.style.maxHeight=card.offsetHeight+'px';void card.offsetHeight;
 card.classList.add('leaving');setTimeout(()=>card.remove(),duration+40)
}
