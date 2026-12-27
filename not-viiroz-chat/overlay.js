import {api,apiBase} from './client.js?v=032';
import {DEFAULT_SETTINGS,applySettings,createCard,retireCard,setObsImageTransport,planObsWarmup,prewarmObsEmotes,nextBackgroundRun,layoutBackgroundRuns} from './shared.js?v=032';
const params=new URLSearchParams(location.hash.slice(1)),key=params.get('key')||'',debug=params.get('debug')==='1'||new URLSearchParams(location.search).get('debug')==='1';
setObsImageTransport(apiBase);
const root=document.querySelector('#root'),list=document.querySelector('#list'),info=document.querySelector('#info');
let settings=DEFAULT_SETTINGS,profiles={},badges={},seven={},rev='',cursor=0,events=[],delay=1500,connected=false,ownerId='',workerVersion='?',lastBackgroundRun=null;
function status(message){if(debug||!key){info.hidden=false;info.textContent=message}}
function debugStatus(){
 if(!debug||!connected)return;
 const assets=[...list.querySelectorAll('[data-asset-state]')],count=nodes=>nodes.filter(x=>x.dataset.assetState==='loaded').length+'/'+nodes.length+' (ошибок '+nodes.filter(x=>x.dataset.assetState==='error').length+')';
 const bg=assets.filter(x=>x.classList.contains('card-bg')),pattern=assets.filter(x=>x.classList.contains('pattern-emote')),inline=assets.filter(x=>x.dataset.assetSource==='7tv'&&!x.classList.contains('pattern-emote'));
 const active=[...list.children].filter(x=>!x.classList.contains('leaving')),last=active[active.length-1],d=last?.dataset;
 const mode={applied:'применён',disabled:'выключен в настройках',role:'нет VIP/мод/владелец',missing:'нет сохранённого профиля'}[d?.profileState]||'нет сообщений';
 status('OBS 0.3.2 · Worker '+workerVersion+' · подключено\nПрофилей: '+Object.keys(profiles).length+' · 7TV в каталоге: '+Object.keys(seven).length+'\nПоследняя карточка: '+mode+(d?.background?' · '+d.background+(d.background==='image'&&d.backgroundImage!=='yes'?' (нет одобренного файла)':'')+' · узор '+d.patternCount+' / '+d.patternOpacity+'%':'')+'\nФон: '+count(bg)+' · узор: '+count(pattern)+' · 7TV в тексте: '+count(inline))
}
function redraw(){const now=Date.now();events=events.filter(m=>!settings.lifetime||now-m.at<settings.lifetime*1000).slice(-settings.maxMessages);list.replaceChildren(...events.map(m=>createCard(m,settings,profiles,badges,seven,ownerId)));prune()}
function removeMatching(test){events=events.filter(m=>!test(m.id,m.userId));for(const n of [...list.children])if(test(n.dataset.id,n.dataset.user))n.remove()}
function consume(items){
 for(const item of items){
  if(item.seq<=cursor)continue;cursor=item.seq;
  if(item.kind==='message'&&!events.some(m=>m.id===item.data.id)){
   lastBackgroundRun=nextBackgroundRun(lastBackgroundRun,item.data);const message={...item.data,at:item.at,backgroundRun:lastBackgroundRun.id};
   if(settings.lifetime&&Date.now()-item.at>=settings.lifetime*1000)continue;
   events.push(message);const card=createCard(message,settings,profiles,badges,seven,ownerId);card.classList.add('new');list.append(card);setTimeout(()=>card.classList.remove('new'),settings.speed+40)
  }else if(item.kind==='delete')removeMatching(id=>id===item.data.id);
  else if(item.kind==='clearUser')removeMatching((id,u)=>u===item.data.userId);
  else if(item.kind==='clear'){events=[];lastBackgroundRun=null;list.replaceChildren()}
 }
 prune()
}
function prune(){
 const now=Date.now();events=events.filter(m=>!settings.lifetime||now-m.at<settings.lifetime*1000).slice(-settings.maxMessages);
 const keep=new Set(events.map(m=>m.id));for(const n of [...list.children])if(!keep.has(n.dataset.id))retireCard(n,settings.exitDuration);
 const active=[...list.children].filter(n=>!n.classList.contains('leaving'));let available=Math.max(0,root.clientHeight*settings.height/100-8),total=active.reduce((h,n)=>h+n.offsetHeight+settings.gap,0);
 // Leave the newest message visible even if it is taller than the source.
 while(active.length>1&&total>available){const n=active.shift();total-=n.offsetHeight+settings.gap;events=events.filter(m=>m.id!==n.dataset.id);retireCard(n,settings.exitDuration)}
 layoutBackgroundRuns(list);debugStatus()
}
async function loop(){
 if(!key){status('Добавь ссылку OBS из админ-панели');return}
 try{
  const d=await api('/api/feed?after='+cursor+'&rev='+encodeURIComponent(rev),{auth:false,key});
  workerVersion=d.version||'старая';const updated=!!d.config;if(d.config){ownerId=d.config.ownerId||'';settings=applySettings(root,d.config.settings);profiles=d.config.profiles||{};badges=d.config.badges||{};seven=d.config.seven||{};rev=d.rev;redraw()}
  consume(d.events||[]);if(updated)prewarmObsEmotes(planObsWarmup(profiles,seven,[...events,...(d.events||[])]));cursor=Math.max(cursor,d.cursor||0);delay=1500;connected=true;status('Подключено');debugStatus()
 }catch(e){connected=false;delay=Math.min(30000,Math.max(3000,delay*1.6));status('Переподключение: '+e.message)}
 setTimeout(loop,delay)
}
applySettings(root,settings);setInterval(prune,250);window.addEventListener('resize',prune);loop();
