// Pure playback clock. Only metadata and playback position are used; no audio.
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
export function clockAnchor(data,receivedAt){
 const p=data?.playback,total=data?.currentlyPlaying?.durationMs;
 if(data?.status!=='ok'||!p||!Number.isFinite(total)||total<=0||
    !Number.isFinite(p.positionMs)||!Number.isFinite(p.sampledAt)||
    !Number.isFinite(data.serverTime)||!Number.isFinite(receivedAt)||
    typeof p.isPlaying!=='boolean')return null;
 const serverAge=p.isPlaying?Math.max(0,data.serverTime-p.sampledAt):0;
 return {position:clamp(p.positionMs+serverAge,0,total),total,playing:p.isPlaying,receivedAt}
}
export function readClock(anchor,at){
 if(!anchor)return null;
 const position=clamp(anchor.position+(anchor.playing?Math.max(0,at-anchor.receivedAt):0),0,anchor.total);
 return {position,total:anchor.total,remaining:Math.max(0,anchor.total-position),fraction:position/anchor.total,playing:anchor.playing}
}
export function clockText(ms,round=Math.floor){
 if(!Number.isFinite(ms)||ms<0)return '—';
 const sec=round(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
