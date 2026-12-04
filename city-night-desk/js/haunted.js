/* haunted.js: The Haunted House. Runs the Lantern Maze (./lantern, a self-contained copy of haunted-lantern-maze-playtest:
 * bell, door screen, cord, skeleton reveal, staff, chalk tutorial, lantern + living hand, two-chance patrols, palm reader,
 * brass key, exit, music) in an embedded frame. The previous backstage house is kept in ./haunted and can still be
 * opened with index.html?house=backstage (recovery). The original wrapper is in _recovery/pre-lantern/haunted.js.
 * Contract (postMessage, '*' because file:// pages are opaque origins; every message is checked against the frame's window):
 *   frame → city  {type:'lantern-ready'} · {type:'lantern-event', e:{t,type,data}} (kept in window.__hlantern)
 *                 {type:'haunted-done', house, secs, caught, readerTries}  only after the player walks out of the exit
 *                 {type:'lantern-reply', id, cmd, value} · {type:'lantern-qa-ready'}   (QA only, see below)
 *   city → frame  {type:'hh-cmd', id, cmd, args}   QA only: the city forwards ?qa=1 to the frame only if it has ?qa=1 itself
 *                 {type:'lantern-music', cmd:'stop'} on leaving (the frame is also unloaded, which ends its audio) */
(function(){
'use strict';
const {FC,Game}=window,$=id=>document.getElementById(id);
const el=$('uiHaunted'),frame=$('hnFrame'),back=$('hnBack');
const QA=/[?&]qa=1/.test(location.search), BACKSTAGE=/[?&]house=backstage/.test(location.search);
let gen=0,done=false,leaving=false,qid=0; const waits={};
window.__hlantern=[];
function focusFrame(){ try{ frame.contentWindow.focus(); }catch(e){} }
frame.addEventListener('load',()=>{ if(Game.cur===scr) focusFrame(); });
addEventListener('message',e=>{
  const d=e.data||{}; if(d.type==='drive-log'){ (window.__hlog=window.__hlog||[]).push(d.msg); return; }
  if(e.source!==frame.contentWindow) return;                                     // only the house frame may talk to us
  if(d.type==='lantern-event'){ window.__hlantern.push(d.e); if(window.__hlantern.length>400) window.__hlantern.shift(); return; }
  if(d.type==='lantern-reply'){ const w=waits[d.id]; if(w){ delete waits[d.id]; w(d.value); } window.__hreply=d; return; }
  if(d.type==='lantern-ready'||d.type==='lantern-qa-ready'){ if(Game.cur===scr) focusFrame(); return; }
  if(Game.cur!==scr||done||d.type!=='haunted-done') return;
  done=true; Game.City.note('haunted:solved',{house:d.house||'backstage',secs:d.secs,caught:d.caught}); const g=gen;
  setTimeout(()=>{ if(g!==gen||Game.cur!==scr) return; Game.story.hauntedDone(d); },1700);   // let the end card breathe
});
back.addEventListener('mousedown',e=>e.preventDefault());
back.addEventListener('click',()=>{ if(Game.cur!==scr||done||leaving) return; leaving=true; const g=gen; Game.transition(()=>{ if(g!==gen) return; Game.story.hauntedBack(); }); });
function teardown(){ try{ frame.contentWindow.postMessage({type:'lantern-music',cmd:'stop'},'*'); }catch(e){} frame.src='about:blank'; }
const scr={el,opaque:true,scene3d:true,
  open(){
    gen++; done=false; leaving=false;
    frame.src=BACKSTAGE ? 'haunted/index.html?embed=1&t='+Date.now()+(window.__driveHaunted?'&drive=1':'')
                        : 'lantern/index.html?embed=1'+(QA?'&qa=1':'')+'&t='+Date.now();
    setTimeout(focusFrame,300);
  },
  close(){ gen++; teardown(); try{ window.focus(); }catch(e){} },
  /* keys only reach this handler when the city page (not the frame) has focus: give focus back to the frame */
  onKey(e){ if(FC.S.paused) return; if(e.code==='Escape'){ return; } focusFrame(); }
};
Game.reg('haunted',scr);
/* hiding the city tab: the frame pauses its own music (visibilitychange reaches it too) */
window.__haunted_screen={isDone:()=>done,house:()=>BACKSTAGE?'backstage':'lantern'};
/* QA (index.html?qa=1 only): send a command to the house frame; resolves with its reply (also kept in window.__hreply) */
window.__hauntedQA={
  enabled:QA,isOpen:()=>Game.cur===scr,isDone:()=>done,log:()=>window.__hlantern.slice(),
  send(cmd,args){ return new Promise(res=>{ if(!QA){ res({error:'open index.html?qa=1'}); return; } const id=++qid; waits[id]=res; try{ frame.contentWindow.postMessage({type:'hh-cmd',id,cmd,args:args||null},'*'); }catch(e){ delete waits[id]; res({error:String(e)}); } setTimeout(()=>{ if(waits[id]){ delete waits[id]; res({error:'timeout'}); } },8000); }); }
};
})();
