/* mirrorhouse.js: The Mirror House. Runs the approved full labyrinth (copied to ./mirror: four tricks, the moving curtain,
 * tap-E grip, Hint, Show me how, Skip) in an embedded frame, like the Haunted House.
 * Contract (postMessage, '*' because file:// pages are opaque origins):
 *   frame → city  {type:'mirror-ready'}                         the labyrinth has started
 *                 {type:'mirror-event', e:{t,type,data}}        every labyrinth event (kept in window.__mlog for QA timing)
 *                 {type:'mirror-done', progress:{t1..t4}, seconds}  the player walked out of the exit lane
 *                 {type:'mirror-reply', id, value}              answer to a QA command (only with ?qa=1)
 *   city → frame  {type:'mh-cmd', id, cmd, args}                QA commands (only with ?qa=1), see mirror/js/game.js
 * On 'mirror-done' the city waits a moment, then puts the player outside the Mirror House door (story.mirrorsDone). */
(function(){
'use strict';
const {FC,Game}=window,$=id=>document.getElementById(id);
const el=$('uiMirror'),frame=$('mrFrame');
const QA=/[?&]qa=1/.test(location.search);
let gen=0,done=false,qid=0;const waits={};
window.__mlog=[];
function focusFrame(){ try{ frame.contentWindow.focus(); }catch(e){} }
frame.addEventListener('load',()=>{ if(Game.cur===scr) focusFrame(); });
addEventListener('message',e=>{
  const d=e.data||{}; if(!d||typeof d.type!=='string'||d.type.indexOf('mirror-')!==0) return;
  if(e.source!==frame.contentWindow) return;
  if(d.type==='mirror-event'){ window.__mlog.push(d.e); if(window.__mlog.length>400) window.__mlog.shift(); return; }
  if(d.type==='mirror-reply'){ const w=waits[d.id]; if(w){ delete waits[d.id]; w(d.value); } window.__mreply=d; return; }
  if(Game.cur!==scr) return;
  if(d.type==='mirror-ready'){ focusFrame(); return; }
  if(d.type==='mirror-done'&&!done){
    done=true; Game.G.mirrorProgress=d.progress||null; Game.City.note('mirrors:solved',{progress:d.progress||null,seconds:d.seconds});
    const g=gen; setTimeout(()=>{ if(g!==gen||Game.cur!==scr) return; Game.story.mirrorsDone(); },2200);   // let "you walked out" breathe
  }
});
const scr={el,opaque:true,scene3d:true,
  open(args){
    gen++; done=false; const pr=(args&&args.practice)||'';
    frame.src='mirror/index.html?embed=1'+(pr?'&practice='+pr:'')+(QA?'&qa=1':'')+'&t='+Date.now();
    setTimeout(focusFrame,300);
  },
  close(){ gen++; frame.src='about:blank'; try{ window.focus(); }catch(e){} },
  /* keys only reach this handler when the city page (not the frame) has focus: hand focus back to the frame */
  onKey(e){ if(FC.S.paused) return; focusFrame(); }
};
Game.reg('mirrors',scr);
/* QA: send a command to the embedded labyrinth (requires index.html?qa=1); resolves with the frame's answer */
window.__mirrorQA={
  enabled:QA,isOpen:()=>Game.cur===scr,isDone:()=>done,log:()=>window.__mlog.slice(),
  send(cmd,args){ return new Promise(res=>{ const id=++qid; waits[id]=res; try{ frame.contentWindow.postMessage({type:'mh-cmd',id,cmd,args:args||null},'*'); }catch(e){ delete waits[id]; res({error:String(e)}); } setTimeout(()=>{ if(waits[id]){ delete waits[id]; res({error:'timeout'}); } },4000); }); }
};
window.__mirror_screen={isDone:()=>done};
})();
