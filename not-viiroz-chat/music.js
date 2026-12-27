import {api,apiBase,token} from './client.js?v=033';
const $=s=>document.querySelector(s),el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const statusText={ok:'Очередь обновляется автоматически',loading:'Загрузка очереди…',stale:'Последнее доступное обновление',not_connected:'Spotify пока не подключён',reconnect:'Spotify нужно подключить заново',restricted:'Доступ к очереди Spotify ограничен',unavailable:'Spotify временно недоступен'};
let timer=null,busy=false,lastData=null,admin=false,generation=0;
function duration(ms){if(!Number.isFinite(ms)||ms<0)return '';const sec=Math.round(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function trackLink(x){
 try{const u=new URL(x?.url);return u.origin==='https://open.spotify.com'&&/^\/(track|episode)\/[a-zA-Z0-9]+$/.test(u.pathname)?u.href:null}catch{return null}
}
function artwork(x){
 const cover=el('div','music-cover'),fallback=el('span','','♪');fallback.setAttribute('aria-hidden','true');cover.append(fallback);
 try{
  const u=new URL(x.cover);
  if(u.protocol!=='https:'||u.port||u.username||u.password||!(/(^|\.)scdn\.co$|(^|\.)spotifycdn\.com$/i.test(u.hostname)))return cover;
  const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onload=()=>fallback.remove();img.onerror=()=>img.remove();img.src=u.href;cover.append(img)
 }catch{}
 return cover
}
function track(x,index){
 const url=trackLink(x);if(!url)return null;
 const link=el('a','music-track');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 if(index!==undefined)link.append(el('span','music-index',String(index+1)));
 const info=el('div','music-track-info');info.append(el('div','music-track-name',x.title),el('div','music-track-artist',x.artist||''));
 link.append(artwork(x),info,el('span','music-duration',duration(x.durationMs)));
 return link
}
function render(data){
 const state=data?.status||'unavailable';$('#musicStatus').dataset.state=state;
 $('#statusText').textContent=statusText[state]||statusText.unavailable;
 $('#updateTime').textContent=data?.updatedAt?'Обновлено в '+new Date(data.updatedAt).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
 // Keep cards/cover elements mounted if the same tracks remain in the queue.
 const key=JSON.stringify([data?.currentlyPlaying||null,data?.queue||[],state==='ok'||state==='stale'?'live':state]);
 if(lastData===key)return;lastData=key;
 const playing=data?.currentlyPlaying&&track(data.currentlyPlaying);
 const now=$('#nowPlaying');now.className=playing?'':'music-empty';now.replaceChildren(playing||document.createTextNode(state==='ok'||state==='stale'?'Нет текущего трека':statusText[state]||statusText.unavailable));
 const list=$('#musicQueue'),rows=(data?.queue||[]).slice(0,10).map((x,i)=>track(x,i)).filter(Boolean).map(a=>{const li=el('li');li.append(a);return li});
 list.replaceChildren(...rows);list.hidden=!rows.length;
 $('#queueEmpty').hidden=!!rows.length;$('#queueEmpty').textContent=state==='ok'||state==='stale'?'Очередь пуста':statusText[state]||statusText.unavailable;
 $('#queueCount').textContent=rows.length?rows.length+' / 10':'';
}
function notice(message,ok=false){const n=$('#musicNotice');n.textContent=message;n.classList.toggle('ok',ok);n.hidden=false}
async function load(){
 if(busy||document.hidden)return;busy=true;clearTimeout(timer);const requestGeneration=generation;
 try{const data=await api('/api/public/music',{auth:false});if(requestGeneration===generation)render(data)}
 catch{if(requestGeneration===generation)render({status:'unavailable'})}
 finally{busy=false;timer=setTimeout(load,30000)}
}
async function adminPanel(){
 if(!token())return;
 try{
  const {user}=await api('/api/me');
  $('#musicSession').textContent=user.name||'';
  if(user.role!=='admin')return;
  admin=true;
  const s=await api('/api/admin/music');
  $('#musicAdmin').hidden=false;
  $('#spotifyConnect').hidden=false;
  $('#spotifyConnect').textContent=s.connected?'Переподключить Spotify':'Подключить Spotify';
  $('#spotifyConnect').disabled=!s.configured;
  $('#spotifyDisconnect').hidden=!s.connected;
  $('#adminStatus').textContent=!s.configured?'Добавь SPOTIFY_CLIENT_ID и SPOTIFY_CLIENT_SECRET в Cloudflare.':s.connected?'Очередь публична. Отключение остановит публикацию.':'Подключи свой Spotify, чтобы все зрители могли видеть очередь.';
 }catch{}
}
$('#spotifyConnect').onclick=async()=>{
 if(!admin||!confirm('Показывать текущий трек и следующие 10 треков твоего Spotify всем посетителям сайта?'))return;
 const b=$('#spotifyConnect');b.disabled=true;
 try{
  const {url}=await api('/api/admin/music/connect',{method:'POST'});
  const target=new URL(url),expected=new URL(apiBase);
  if(target.origin!==expected.origin||target.pathname!=='/spotify/start')throw Error('Неверная ссылка авторизации');
  location.assign(target.href)
 }catch(e){b.disabled=false;notice(e.message)}
};
$('#spotifyDisconnect').onclick=async()=>{
 if(!admin||!confirm('Отключить Spotify и скрыть очередь для всех зрителей?'))return;
 const b=$('#spotifyDisconnect');b.disabled=true;
 try{await api('/api/admin/music/disconnect',{method:'POST'});generation++;render({status:'not_connected'});notice('Spotify отключён.',true);await adminPanel()}
 catch(e){notice(e.message)}finally{b.disabled=false}
};
const result=new URLSearchParams(location.hash.slice(1)).get('spotify');
if(result){history.replaceState(null,'',location.pathname+location.search);const messages={connected:'Spotify подключён. Очередь доступна зрителям.',cancelled:'Авторизация отменена.',expired:'Авторизация истекла. Попробуй ещё раз.',error:'Не удалось подключить Spotify. Проверь Client ID, Client Secret, Redirect URI и доступ приложения.'};if(messages[result])notice(messages[result],result==='connected')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else load()});
load();adminPanel();
