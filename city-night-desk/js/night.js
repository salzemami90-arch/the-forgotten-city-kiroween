/* night.js · KIOSK-LIVE-NIGHT-04: this run's incident log and The Night Desk.
 * A run begins when the page loads (a fresh runId) and its clock starts at the Start button. Each attraction reports
 * what really happened in this run: the Arcade directly (js/maze.js), the Mirror House and the Haunted House by
 * postMessage from their frames (types 'mirror-incident' / 'lantern-incident', checked against the frame's window).
 * Facts are stored in run seconds. The Night Desk (desk/index.html?embed=1) receives only this run's captured cases
 * ('desk-load'); its progress comes back ('desk-state') and is kept for this run only. Refresh = new run, nothing stale. */
(function(){
'use strict';
const {FC,Game}=window,$=id=>document.getElementById(id),CM=window.CityMusic;
const N=Game.night={
  runId:'run-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*1e6).toString(36), t0:null, events:[], cases:{}, deskState:null, deskOpened:0,
  now(){ return N.t0===null?0:+((performance.now()-N.t0)/1000).toFixed(3); },
  log(type,data){ const e={t:N.now(),type,data:data||null}; N.events.push(e); if(N.events.length>600) N.events.shift(); return e; },
  capture(id,facts){ if(!facts) return; N.cases[id]=facts; N.log('case.captured',{case:id}); refreshDeskBtn(); },
  captured(){ return Object.keys(N.cases); }
};
/* the run clock starts with the first Start press (also the gesture that unlocks the soundtrack) */
$('startBtn').addEventListener('click',()=>{ if(N.t0===null){ N.t0=performance.now(); N.log('run.start',{runId:N.runId}); } if(CM) CM.unlock(); });
/* ── incidents reported by the house frames ── */
addEventListener('message',e=>{
  const d=e.data||{}; if(!d||typeof d.type!=='string') return;
  const mf=$('mrFrame'),hf=$('hnFrame'),df=$('dkFrame');
  if(d.type==='mirror-incident'&&mf&&e.source===mf.contentWindow){ const age=+d.age||0,f=d.facts; f.start=+(N.now()-age).toFixed(3); N.capture('door',f); return; }
  if(d.type==='lantern-incident'&&hf&&e.source===hf.contentWindow){ N.capture('bell',toRun(d.facts,+d.now||0)); return; }
  if((d.type==='lantern-ready'&&hf&&e.source===hf.contentWindow)||(d.type==='mirror-ready'&&mf&&e.source===mf.contentWindow)){ if(CM) try{ e.source.postMessage({type:'fc-sound',on:CM.on},'*'); }catch(_){} }
  if(d.type==='fc-sound-pref'&&[hf,df,mf].some(f=>f&&e.source===f.contentWindow)){ if(CM&&CM.on!==!!d.on) CM.setOn(!!d.on); return; }
  if(df&&e.source===df.contentWindow){
    if(d.type==='desk-ready') sendDesk();
    else if(d.type==='desk-state'&&d.runId===N.runId) N.deskState=d.state;
    else if(d.type==='desk-stamped'&&d.runId===N.runId) N.log('desk.stamped',{case:d.caseId});
  }
});
/* the lantern sends its own clock; convert every time field to run seconds (now − (its now − its t)) */
function toRun(F,childNow){
  const R=N.now(),c=t=>t==null?null:+(R-(childNow-t)).toFixed(3),o={};
  ['ring1','ring2','crtOpen','crtSolved','doorOpen','doorShut','entered'].forEach(k=>{ o[k]=c(F[k]); });
  o.typed=F.typed; o.inside=F.inside; o.visitor=(F.visitor||[]).map(s=>[c(s[0]),s[1],s[2],s[3]]); return o;
}
/* ── The Night Desk screen ── */
const el=$('uiDesk'),frame=$('dkFrame'),back=$('dkBack');
function sendDesk(){ try{ frame.contentWindow.postMessage({type:'desk-load',runId:N.runId,startedAt:N.t0,cases:JSON.parse(JSON.stringify(N.cases)),state:N.deskState,sound:CM?CM.on:true},'*'); }catch(e){} }
function focusFrame(){ try{ frame.contentWindow.focus(); }catch(e){} }
frame.addEventListener('load',()=>{ if(Game.cur===scr) focusFrame(); });
let returnPose=null,leaving=false;
const scr={el,opaque:true,scene3d:true,
  open(){ leaving=false; N.deskOpened++; N.log('desk.open',{cases:N.captured(),from:{x:+FC.player.x.toFixed(2),z:+FC.player.z.toFixed(2)}}); returnPose={x:FC.world.POI.desk.x,z:FC.world.POI.desk.z,yaw:0}; /* back out onto the front step, facing the booth */ frame.src='desk/index.html?embed=1&t='+Date.now(); setTimeout(focusFrame,300); },
  close(){ frame.src='about:blank'; try{ window.focus(); }catch(e){} N.log('desk.close'); },
  onKey(e){ if(FC.S.paused) return; focusFrame(); }
};
Game.reg('desk',scr);
function leave(){ if(Game.cur!==scr||leaving) return; leaving=true; Game.transition(()=>{ Game.close(); for(const k in FC.keys) FC.keys[k]=false; if(returnPose) FC.setPose(returnPose.x,returnPose.z,returnPose.yaw,.05); Game.setObjective&&Game.setObjective(); }); }
back.addEventListener('mousedown',e=>e.preventDefault()); back.addEventListener('click',leave);
/* the route there is on foot (DESK-MEMORY-SPAN-07): over the mended return bridge to the booth on the Memory Room site, E at its front step (story.js) */
function refreshDeskBtn(){}
/* the shared Sound toggle (button or U) */
const sb=$('bSound');
function soundUi(on){ [sb].concat(Array.prototype.slice.call(document.querySelectorAll('.sndB'))).forEach(b=>{ b.textContent=on?'♪ Sound on':'♪ Sound off'; b.setAttribute('aria-pressed',on?'true':'false'); }); }
document.querySelectorAll('.sndB').forEach(b=>{ b.addEventListener('mousedown',e=>e.preventDefault()); b.addEventListener('click',()=>{ if(CM) CM.setOn(!CM.on); }); });
if(CM){ CM.onchange=soundUi; soundUi(CM.on); CM.frames=[$('mrFrame'),$('hnFrame'),frame].filter(Boolean); }
sb.addEventListener('click',()=>{ if(CM) CM.setOn(!CM.on); });
addEventListener('keydown',e=>{ if(e.code==='KeyU'&&!e.repeat&&CM){ CM.setOn(!CM.on); } });
/* the scene decides the track; the Haunted House plays its own lantern music in its frame */
const SCENE={maze:'arcade',mirrors:'mirror',haunted:null,desk:'desk'};
setInterval(()=>{ refreshDeskBtn(); if(!CM) return; const c=Game.cur; CM.setScene(c?(c.name in SCENE?SCENE[c.name]:'title'):'title'); },250);
/* QA (read only): window.__night.snapshot() */
window.__night={snapshot:()=>({runId:N.runId,runClock:N.now(),phase:Game.phase,open:Game.cur&&Game.cur.name,captured:N.captured(),cases:JSON.parse(JSON.stringify(N.cases,(k,v)=>Array.isArray(v)&&v.length>12&&typeof v[0]!=='string'?('['+v.length+' samples]'):v)),events:N.events.slice(-30),desk:N.deskState?Object.keys(N.deskState).map(k=>({case:k,pins:N.deskState[k].pins.length,closed:N.deskState[k].closed,tries:N.deskState[k].tries})):[],music:CM?CM.state():null}),
  deskFront:()=>({x:FC.world.POI.desk.x,z:FC.world.POI.desk.z,radius:1.8,boothCentre:{x:-10,z:-53.2},boothBox:{x0:-11.8,x1:-8.2,z0:-54.7,z1:-51.7},dist:+Math.hypot(FC.player.x-FC.world.POI.desk.x,FC.player.z-FC.world.POI.desk.z).toFixed(2),returnSpan:!!Game.route.returnSpan,phase:Game.phase,nav:document.getElementById('navLabel').textContent})};
})();
