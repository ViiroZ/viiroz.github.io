import {API_BASE} from './config.js?v=030';
export const apiBase=(API_BASE||location.origin).replace(/\/$/,'');
export const token=()=>sessionStorage.getItem('viiroz.session')||'';
export function setToken(x){if(x)sessionStorage.setItem('viiroz.session',x);else sessionStorage.removeItem('viiroz.session')}
export async function api(path,{method='GET',body,auth=true,key,raw=false}={}){const headers={};if(auth&&token())headers.Authorization='Bearer '+token();if(key)headers['X-Overlay-Key']=key;if(body!==undefined&&!raw){headers['Content-Type']='application/json';body=JSON.stringify(body)}const r=await fetch(apiBase+path,{method,headers,body,cache:'no-store'});let d;try{d=await r.json()}catch{throw Error('Сервер недоступен: '+r.status)}if(!r.ok)throw Error(d.error||'Ошибка '+r.status);return d}
