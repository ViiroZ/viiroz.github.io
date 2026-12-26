export const DEFAULT_SETTINGS={fontSize:21,width:100,height:100,font:'Segoe UI',opacity:72,radius:12,gap:8,padding:10,badgeSize:19,emoteSize:29,nickWeight:700,nickColor:'twitch',textColor:'#f6f3f5',maxMessages:10,lifetime:120,animation:'slide',speed:260,direction:'down',exitDuration:650,cardColor:'#0c0c0f',personal:true,requireApproval:true};
export const DEFAULT_PROFILE={color:'#d75b83',opacity:17,size:27,density:5,motion:'float',speed:5,background:'onyx',bgColor:'#24141e',bgColor2:'#101016',bgOpacity:55,backgroundImage:null,layout:'scatter',rotation:-12,emotes:[]};
export const LIMITS={fontSize:[12,36],width:[45,100],height:[40,100],opacity:[10,100],radius:[0,28],gap:[0,22],padding:[4,20],badgeSize:[12,32],emoteSize:[16,50],nickWeight:[400,800],maxMessages:[1,25],lifetime:[0,600],speed:[0,1000],exitDuration:[0,3000]};
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const color=(v,f)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:f;const pick=(v,a,f)=>a.includes(v)?v:f;
export function cleanSettings(input={}){if(!input||typeof input!=='object')input={};const d={...DEFAULT_SETTINGS};for(const [k,[a,b]] of Object.entries(LIMITS))d[k]=Math.round(clamp(input[k],a,b,d[k]));d.font=pick(input.font,['Segoe UI','Arial','Verdana','Tahoma','Trebuchet MS','system-ui'],d.font);d.nickColor=input.nickColor==='twitch'?'twitch':color(input.nickColor,'twitch');d.textColor=color(input.textColor,d.textColor);d.direction=pick(input.direction,['down','up'],d.direction);d.cardColor=color(input.cardColor,d.cardColor);d.animation=pick(input.animation,['slide','fade','none'],d.animation);d.personal=typeof input.personal==='boolean'?input.personal:d.personal;d.requireApproval=typeof input.requireApproval==='boolean'?input.requireApproval:d.requireApproval;return d}
export function cleanProfile(input={}){if(!input||typeof input!=='object')input={};return {color:color(input.color,DEFAULT_PROFILE.color),opacity:Math.round(clamp(input.opacity,0,80,17)),size:Math.round(clamp(input.size,12,48,27)),density:Math.round(clamp(input.density,2,8,5)),motion:pick(input.motion,['float','drift','pulse','none'],'float'),speed:clamp(input.speed,2,15,5),background:pick(input.background,['onyx','solid','gradient','image'],'onyx'),bgColor:color(input.bgColor,DEFAULT_PROFILE.bgColor),bgColor2:color(input.bgColor2,DEFAULT_PROFILE.bgColor2),bgOpacity:Math.round(clamp(input.bgOpacity,5,100,55)),backgroundImage:input.backgroundImage?.source==='upload'&&typeof input.backgroundImage.id==='string'&&/^[\w-]{1,128}$/.test(input.backgroundImage.id)?{source:'upload',id:input.backgroundImage.id}:null,layout:pick(input.layout,['scatter','grid','edges','corners','left','right'],'scatter'),rotation:Math.round(clamp(input.rotation,-45,45,-12)),emotes:Array.isArray(input.emotes)?input.emotes.filter(e=>e&&['twitch','7tv','upload','demo'].includes(e.source)&&typeof e.id==='string'&&/^[\w-]{1,128}$/.test(e.id)).slice(0,6).map(({source,id})=>({source,id})):[]}}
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
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
   const r=await fetch(url,{mode:'cors',credentials:'omit',signal:controller.signal});
   if(!r.ok||!/^image\/(png|gif|webp|avif|jpeg)(;|$)/i.test(r.headers.get('Content-Type')||''))throw Error('image response '+r.status);
   const blob=await r.blob();if(!blob.size||blob.size>5*1024*1024)throw Error('image size');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
   item.bytes=data.length;mediaCacheBytes+=item.bytes;
   for(const [key,old] of mediaCache){if(mediaCacheBytes<=32*1024*1024&&mediaCache.size<=96)break;if(key===url||!old.bytes)continue;mediaCache.delete(key);mediaCacheBytes-=old.bytes}
   return data
  }finally{clearTimeout(timer)}
 })().catch(err=>{mediaCache.delete(url);throw err});return item.promise
}
export function emoteNode(e,cls='emote'){
 if(!e)return null;if(e.emoji)return el('span',cls,e.emoji);if(typeof e.url!=='string')return null;
 const img=el('img',cls);img.alt=e.name||'';img.title=e.name||'';img.decoding='async';img.referrerPolicy='no-referrer';img.dataset.assetState='loading';img.dataset.assetSource=e.source||'unknown';if(e.name)img.dataset.assetName=e.name;
 const proxy=obsMediaUrl(e),routes=[],seen=new Set();function add(url,kind){if(url&&!seen.has(kind+url)){seen.add(kind+url);routes.push({url,kind})}}
 if(proxy){add(proxy,'data');add(proxy,'worker')}
 add(e.url,'direct');add(e.fallbackUrl,'worker');
 let idx=0;
 function next(){
  const route=routes[idx++];if(!route){img.dataset.assetState='error';if(cls==='emote'&&e.name&&typeof img.replaceWith==='function'){const label=el('span','emote-fallback',e.name);label.dataset.assetState='error';label.dataset.assetSource=e.source||'unknown';label.dataset.assetName=e.name;img.replaceWith(label)}else img.style.visibility='hidden';return}
  img.dataset.assetRoute=route.kind;
  if(route.kind==='data'){loadImageData(route.url).then(data=>{img.src=data}).catch(next)}else img.src=route.url
 }
 img.onload=()=>{img.dataset.assetState='loaded'};img.onerror=next;next();return img
}
export function twitchEmote(id){return `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`}
export function sevenEmote(id){return `https://cdn.7tv.app/emote/${encodeURIComponent(id)}/2x.webp`}
export function applySettings(container,s){s=cleanSettings(s);const v={font:`${s.fontSize}px`,family:s.font,opacity:s.opacity/100,radius:s.radius+'px',gap:s.gap+'px',pad:s.padding+'px',badge:s.badgeSize+'px',emote:s.emoteSize+'px',nickWeight:s.nickWeight,text:s.textColor,anim:s.speed+'ms',exit:s.exitDuration+'ms',cardColor:rgba(s.cardColor,s.opacity/100),width:s.width+'%',height:s.height+'%'};for(const [k,x] of Object.entries(v))container.style.setProperty('--'+k,x);container.dataset.animation=s.animation;container.dataset.direction=s.direction;return s}
function addTextWith7TV(parent,text,mapping){for(const token of String(text||'').split(/(\s+)/)){const m=Object.prototype.hasOwnProperty.call(mapping||{},token)?mapping[token]:null;if(m){const img=emoteNode(m);if(img)parent.append(img);else parent.append(document.createTextNode(token))}else parent.append(document.createTextNode(token))}}
function rgba(hex,opacity){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${opacity})`}
function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(k=>Math.round((x>>k&255)*t+(y>>k&255)*(1-t)).toString(16).padStart(2,'0')).join('')}
export function patternPositions(layout,density){
 const out=[],n=Math.max(2,Math.min(8,density));
 if(layout==='corners')return [[7,16],[93,16],[7,84],[93,84]];
 for(let i=0;i<n;i++){
   let x=(i+.5)*100/n;
   if(layout==='grid')out.push([x,24],[x,76]);
   else if(layout==='edges')out.push([x,9],[x,91]);
   else if(layout==='left'||layout==='right'){let a=layout==='left'?8:92;out.push([a,10+80*i/(n-1)])}
   else out.push([x,18+(i*37)%57],[Math.max(3,Math.min(97,x+(i%2?7:-7))),25+(i*53+29)%65]);
 }
 return out
}
export function createCard(m,settings,profiles={},badges={},seven={},ownerId=''){
 const card=el('div','chat-card');card.dataset.id=m.id||'';card.dataset.user=m.userId||'';const tags=m.badges||[];const vip=(ownerId&&String(m.userId)===String(ownerId))||tags.some(b=>['moderator','vip','broadcaster'].includes(b.set_id));const raw=settings.personal&&vip?profiles[String(m.userId)]:null;card.dataset.profileState=!settings.personal?'disabled':raw?'applied':!vip?'role':'missing';
 if(raw){
  const profile={...raw,...cleanProfile(raw),emotes:raw.emotes||[],backgroundImage:raw.backgroundImage};
  const alpha=settings.opacity/100;card.classList.add('personalized');card.dataset.background=profile.background;card.dataset.patternCount=String(profile.emotes.length);card.dataset.backgroundImage=profile.backgroundImage?.url?'yes':'no';card.dataset.patternOpacity=String(profile.opacity);card.style.setProperty('--accent',profile.color);card.style.setProperty('--accent-line',rgba(profile.color,.55));
  let background=`linear-gradient(105deg,${rgba(mix(profile.color,'#0f0d10',.23),alpha)},${rgba(settings.cardColor||'#0c0c0f',alpha)} 88%)`;
  if(profile.background==='solid'||profile.background==='image')background=rgba(profile.bgColor,alpha);
  if(profile.background==='gradient')background=`linear-gradient(110deg,${rgba(profile.bgColor,alpha)},${rgba(profile.bgColor2,alpha)})`;
  card.style.background=background;
  if(profile.background==='image'&&profile.backgroundImage?.url){
   const image=emoteNode(profile.backgroundImage,'card-bg');if(image){image.style.opacity=profile.bgOpacity/100;card.append(image,el('div','card-shade'))}
  }
  if(profile.emotes.length){
    const pat=el('div','pattern');pat.style.setProperty('--p-opacity',profile.opacity/100);pat.style.setProperty('--p-size',profile.size+'px');pat.style.setProperty('--p-speed',profile.speed+'s');pat.style.setProperty('--p-angle',profile.rotation+'deg');pat.dataset.motion=profile.motion;
    patternPositions(profile.layout,profile.density).forEach(([x,y],i)=>{const emoji=emoteNode(profile.emotes[i%profile.emotes.length],'pattern-emote');if(emoji){const slot=el('div','pattern-slot');slot.style.left=x+'%';slot.style.top=y+'%';emoji.style.setProperty('--i',i);slot.append(emoji);pat.append(slot)}});card.append(pat)
  }
 }
 const content=el('div','chat-content'),line=el('div','identity');for(const b of tags){const badge=badges[b.set_id+':'+b.id];if(badge){const i=el('img','chat-badge');i.src=badge;i.alt=b.set_id;i.title=b.set_id;i.onerror=()=>i.remove();line.append(i)}else if(badgeRoles[b.set_id]){const [glyph,c,desc]=badgeRoles[b.set_id];const i=el('span','fake-badge',glyph);i.style.background=c;i.title=desc;line.append(i)}}const name=el('span','chat-name',m.name);name.style.color=settings.nickColor==='twitch'?(m.color||'#e5b3c1'):settings.nickColor;line.append(name);const body=el('div','chat-text');if(m.fragments?.length){for(const f of m.fragments){if(f.type==='emote'&&f.id){const i=emoteNode({source:'twitch',id:f.id,url:twitchEmote(f.id),name:f.text});if(i)body.append(i)}else addTextWith7TV(body,f.text,seven)}}else addTextWith7TV(body,m.text,seven);content.append(line,body);card.append(content);return card}

export function retireCard(card,duration){
 if(card.classList.contains('leaving'))return;
 if(!duration){card.remove();return}
 card.classList.remove('new');card.style.maxHeight=card.offsetHeight+'px';void card.offsetHeight;
 card.classList.add('leaving');setTimeout(()=>card.remove(),duration+40)
}
