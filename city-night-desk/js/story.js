/* story.js: one continuous, walkable route.
 * Gate → The Arcade (maze, torn map, ticket) → walk to the Broken Bridge → draw the rail and ride → The Mirror House (the four-trick labyrinth)
 * → step outside → walk to The Haunted House → the Lantern Maze (./lantern) → back outdoors, route complete. */
(function(){
'use strict';
const {FC,Game}=window,H=FC.hooks,City=Game.City,W=FC.world,P=FC.player,POI=W.POI,CV=window.Carnival,$=id=>document.getElementById(id);
const G=Game.G={evidence:{ticket:false,map:false},choice:null,bridgeProfile:null,rideDone:false,mirrorsExit:false,hauntedDone:false};
Game.phase='gate';
const S=Game.story={};
const R=Game.route;
const ARC={x:POI.arcade.x,z:POI.arcade.z};
const dist=(x,z)=>Math.hypot(P.x-x,P.z-z);
/* ── one quiet top-centre label for all outdoor navigation: destination name + real live metres ── */
const OBJ={gate:{goal:'gate'},arcade:{goal:'arcade'},bridge:{goal:'bridge'},ride:{goal:'bridge'},haunted:{goal:'haunted'},desk:{goal:'desk'},done:{goal:null},inside:{goal:null}};
const NAV={
  gate:   {dest:'The Gate',wp:{x:0,z:0}},
  arcade: {dest:'The Arcade',wp:{x:ARC.x,z:ARC.z}},
  bridge: {dest:'The Mirror House',via:'Broken Bridge',wp:{x:POI.bridge.x,z:POI.bridge.z}},      // metres to the broken span
  haunted:{dest:'The Haunted House',wp:{x:POI.haunted.x,z:POI.haunted.z}},                        // metres to the actual door
  desk:   {dest:'The Night Desk',wp:{x:POI.desk.x,z:POI.desk.z}}                                     // metres to the booth's front step (where E works)
};
const navEl=$('navLabel'),mapBtn=$('bMap');
function metres(d){ return d>=10?String(Math.round(d)):d.toFixed(1); }
function setObjective(){
  const o=OBJ[Game.phase]||OBJ.done; R.goal=o.goal===undefined?R.goal:o.goal;
  mapBtn.style.display=G.evidence.map?'':'none';
  S.refreshHud(true);
}
Game.setObjective=setObjective;
function placeName(){
  if(P.z>2) return 'Outside the gate';
  let best=null,bd=1e9; for(const id of Game.routeOrder){ const p=POI[id]; const d=Math.hypot(P.x-p.x,P.z-p.z); const lim=id==='gate'?6:(id==='haunted'||id==='mirror'?9:6.5); if(d<lim&&d<bd){ bd=d; best=id; } }
  if(best) return 'Near '+POI[best].name;
  if(P.x>27.5) return 'East of the chasm';
  if(P.x>17&&P.x<27) return 'At the chasm';
  if(Math.abs(P.x)<3.8) return 'On the carnival road';
  return 'Carnival grounds';
}
S.refreshHud=function(){
  const nav=NAV[Game.phase];
  /* no destination (route complete), a screen or mini-game open, or a menu up: no label and no metres */
  const show=!!nav&&FC.S.started&&!Game.cur&&!FC.S.paused&&$('overlay').classList.contains('hide');
  if(!show){ navEl.classList.remove('on'); return; }
  const d=dist(nav.wp.x,nav.wp.z),txt=nav.dest+(nav.via?' · via '+nav.via:'')+' · '+metres(d)+' m';
  navEl.classList.add('on'); if(txt!==navEl.textContent) navEl.textContent=txt; navEl.dataset.m=d.toFixed(1);
};
const DESK_R=1.8;                                                   // The Night Desk: E works within 1.8 m of its counter point (-10, -51.2)
function near(id){ const r={arcade:2.9,bridge:3.3,haunted:4.6,desk:DESK_R}[id]; return dist(POI[id].x,POI[id].z)<r; }
function cabLit(){const c=FC.arcade.list[FC.arcade.chosen];return c?c.lit:0;}
S.update=function(dt){
  if(!FC.S.started) return;
  if(Game.phase==='gate'&&FC.gate.state==='open'&&P.z<-1){ Game.phase='arcade'; R.visited.gate=true; setObjective(); Game.whisper('Something in the arcade has noticed you.',5); City.note('entered'); }
  CV.update(dt);
  S.hudT=(S.hudT||0)+dt; if(S.hudT>.05){ S.hudT=0; S.refreshHud(false); }
};
H.onStart=()=>{ if(testJump()) return; setObjective(); Game.whisper('The lights hold very still, as if the whole fairground were listening.',5); };
H.onGate=via=>City.set('gateVia',via);
/* ── prompts (bottom of the screen) ── */
H.prompt=(place,dg)=>{
  const ph=Game.phase,g=FC.gate;
  if(ph==='gate'){ if(g.state==='closed') return dg<7.6?'Press E or click the gate to open':'Approach the gate'; if(g.state==='opening') return '…'; return 'Step inside'; }
  if(ph==='arcade'){ const d=dist(ARC.x,ARC.z); if(near('arcade')&&cabLit()>.6) return 'Press E to play the awakened machine'; if(d<9) return 'One machine hums. Come closer.'; return 'The path is open · The arcade is on your right'; }
  if(ph==='bridge') return near('bridge')?'Press E at the broken span to draw the missing rail':'Broken Bridge is east of the road, along the cobbled spur';
  if(ph==='haunted') return near('haunted')?'Press E to enter The Haunted House':'The Haunted House is along the lane to the north';
  if(ph==='desk'||ph==='done'){
    if(near('desk')) return R.returnSpan?'Press E to investigate':'The Night Desk is dark. Mend the return bridge first.';
    if(!R.returnSpan&&Game.mend&&Game.mend.standNear()) return 'Press E to draw the missing piece of the bridge';
    if(!R.returnSpan) return 'Follow the trail west to the broken return bridge';
    return ph==='desk'?'The Night Desk is across the old city, on the Memory Room site':'The route is complete. The Night Desk is open whenever you want to look again.'; }
  return '';
};
let busy=false;
function go(fn){ if(busy) return; busy=true; Game.transition(fn); setTimeout(()=>{busy=false;},1400); }
H.interact=via=>{
  const ph=Game.phase;
  if(ph==='gate') return false;
  if(busy) return true;
  if(ph==='arcade'&&near('arcade')){ if(cabLit()>.6){ go(()=>Game.open('maze')); } else FC.flashPrompt('The machine is still waking. Stay close.'); return true; }
  if(ph==='bridge'&&near('bridge')){ go(()=>{ Game.open('ride'); }); return true; }
  if(ph==='haunted'&&near('haunted')){ go(()=>{ Game.open('haunted'); }); return true; }
  if((ph==='desk'||ph==='done')&&!R.returnSpan&&Game.mend&&Game.mend.standNear()){ go(()=>Game.open('mend')); return true; }
  if((ph==='desk'||ph==='done')&&near('desk')&&!R.returnSpan){ FC.flashPrompt('The Night Desk is dark. Mend the return bridge first.'); return true; }
  if((ph==='desk'||ph==='done')&&near('desk')){ go(()=>{ if(!R.visited.desk){ R.visited.desk=true; Game.phase='done'; City.note('desk:visited'); } Game.open('desk'); }); return true; }
  if(ph!=='done') FC.flashPrompt('Nothing here answers.'); return true;
};
/* ── stage transitions ── */
S.mazeDone=function(){
  /* the reward: leave the cabinet and keep walking, right where the arcade is */
  Game.transition(()=>{
    Game.close(); for(const k in FC.keys) FC.keys[k]=false;
    G.evidence.ticket=true; G.evidence.map=true; R.visited.arcade=true; Game.phase='bridge'; setObjective(); City.note('maze:done');
    Game.whisper('The torn map shows the way: Broken Bridge first, then The Mirror House. Press M for the map.',7);
  });
};
S.rideBack=function(){          // leaving the drawing screen without finishing: back on the walk to the span
  Game.transition(()=>{ Game.close(); for(const k in FC.keys) FC.keys[k]=false; FC.setPose(POI.bridge.x-.6,POI.bridge.z,-Math.PI/2,.05); setObjective(); });
};
S.rideDone=function(profile){   // called under the fade when the cart reaches the entrance
  G.rideDone=true; G.bridgeProfile=profile; R.visited.bridge=true; R.repaired=true; CV.buildBridge(profile); City.note('ride:done');
};
S.mirrorsDone=function(){
  Game.transition(()=>{
    Game.close(); for(const k in FC.keys) FC.keys[k]=false;
    G.mirrorsExit=true; R.visited.mirror=true; Game.phase='haunted'; City.note('mirrors:done');
    FC.setPose(POI.mirror.x-3.6,POI.mirror.z+1.6,-Math.PI/2,.05);       // outside the entrance, facing the door
    setObjective(); Game.whisper('You are outside The Mirror House. Next: The Haunted House, along the lane to the north.',7);
  });
};
S.hauntedDone=function(stats){
  Game.transition(()=>{
    Game.close(); for(const k in FC.keys) FC.keys[k]=false;
    G.hauntedDone=true; R.visited.haunted=true; Game.phase=R.visited.desk?'done':'desk'; City.note('haunted:done');
    FC.setPose(POI.haunted.x-3.3,POI.haunted.z+2.6,Math.atan2(-(28.6-(POI.haunted.x-3.3)),-(-52-(POI.haunted.z+2.6))),.05);   // outside the door, facing the trail west to the return bridge
    setObjective(); Game.whisper('You are back outside The Haunted House. Next: The Night Desk, back across the chasm on the old Memory Room site. Follow the trail west to the broken return bridge.',10); if(Game.night) Game.night.log('route.done');
  });
};
S.hauntedBack=function(){      // left backstage without finishing: stand in front of the door again
  Game.transition(()=>{ Game.close(); for(const k in FC.keys) FC.keys[k]=false; FC.setPose(POI.haunted.x-3.3,POI.haunted.z+2.6,-Math.PI/2,.05); setObjective(); });
};
/* ── development jumps: index.html#bridge | #ride | #mirror | #mirror2..4 (labyrinth practice start) | #haunted | #hauntedroom (pressed after Start) ── */
function defaultProfile(){ const a=[]; for(let i=0;i<=20;i++){ const t=i/20; a.push(.6*t+Math.sin(Math.PI*t)*1.1); } return a; }
function testJump(){
  const m=/#(bridge|ride|mirror[234]?|room[123]|exit|hauntedroom|haunted|nightdesk)/.exec(location.hash||''); if(!m) return false;
  const k=m[1]; G.evidence.ticket=true; G.evidence.map=true; City.facts.fragments=3; R.visited.gate=true; R.visited.arcade=true; Game.phase='bridge';
  window.__startRoom=k.indexOf('room')===0?+k.slice(4):1;
  if(k==='bridge'){ FC.setPose(6.2,-14.8,-Math.PI/2,.05); setObjective(); return true; }
  if(k==='ride'){ setObjective(); setTimeout(()=>Game.transition(()=>Game.open('ride')),200); return true; }
  if(/^room|exit|mirror/.test(k)){ const pr=/^mirror\d$/.test(k)?+k.slice(6):0; S.rideDone(defaultProfile()); setObjective(); setTimeout(()=>Game.transition(()=>Game.open('mirrors',{practice:pr})),200); return true; }
  S.rideDone(defaultProfile()); R.visited.mirror=true; Game.phase='haunted';
  if(k==='nightdesk'){ G.hauntedDone=true; R.visited.haunted=true; Game.phase='desk'; FC.setPose(POI.haunted.x-3.3,POI.haunted.z+2.6,Math.atan2(-(28.6-(POI.haunted.x-3.3)),-(-52-(POI.haunted.z+2.6))),.05); setObjective(); return true; }   // the return span stays unsolved
  if(k==='haunted'){ FC.setPose(POI.mirror.x-3.6,POI.mirror.z+1.6,-Math.PI/2,.05); setObjective(); return true; }
  setObjective(); setTimeout(()=>Game.transition(()=>Game.open('haunted')),200); return true;
}
/* ── Journal: the same parchment map, live ── */
const jel=$('uiJournal'),jmap=$('jrMap'),jev=$('jrEvid'),jmem=$('jrMem');
function drawJournalMap(){
  const c=jmap.getContext('2d'); c.clearRect(0,0,jmap.width,jmap.height);
  if(G.evidence.map) Game.drawMap(c,jmap.width,jmap.height,{player:{x:P.x,z:P.z,yaw:P.yaw},t:FC.S.time});
  else { c.fillStyle='#14171f'; c.fillRect(0,0,jmap.width,jmap.height); c.fillStyle='#6b7390'; c.font='italic 15px Georgia,serif'; c.textAlign='center'; c.fillText('No map yet.',jmap.width/2,jmap.height/2); }
}
function journalFill(){
  drawJournalMap();
  const e=G.evidence,L=[];
  L.push(e.ticket?'<div><b>The visitor\'s ticket</b><br>Three fragments, joined. ADMIT ONE · LAST SHOW.</div>':'<div style="opacity:.45"><b>???</b><br>Something the arcade keeps.</div>');
  L.push(e.map?'<div><b>The torn map</b><br>Six stops: The Gate, The Arcade, Broken Bridge, The Mirror House, The Haunted House, The Night Desk.</div>':'');
  L.push(R.repaired?'<div><b>The rail you drew</b><br>It now spans the chasm at Broken Bridge.</div>':'');
  L.push(R.returnSpan?'<div><b>The piece you drew</b><br>The return bridge now leads back to the old city.</div>':'');
  if(G.mirrorProgress){ const pv=G.mirrorProgress,ks=['t1','t2','t3','t4'],nm=['the curtain','the echo parlor','the wheeled mirror','the echo span'],sk=ks.filter(k=>pv[k]==='skipped').map(k=>nm[ks.indexOf(k)]); L.push('<div><b>The Mirror House</b><br>You walked out. '+(sk.length?'Skipped: '+sk.join(', ')+'.':'Every trick solved.')+'</div>'); }
  jev.innerHTML=L.join('')||'<div style="opacity:.5">Nothing recovered yet.</div>';
  const f=City.facts,M=[];
  const st=Game.routeOrder.map(id=>'<div>'+(R.visited[id]?'✓ ':(R.goal===id?'◉ ':'○ '))+POI[id].name+(R.visited[id]?' · visited':(R.goal===id?' · next stop':''))+'</div>').join('');
  M.push(st);
  M.push('<div style="margin-top:8px">Now: '+placeName()+'.</div>');
  if(f.caught||G.evidence.ticket) M.push('<div>Caught by the shadow: '+f.caught+'.</div>');
  jmem.innerHTML=M.join('');
}
Game.reg('journal',{el:jel,opaque:true,open(){journalFill(); this.t=0;},
  update(dt){ this.t=(this.t||0)+dt; if(this.t>.12){ this.t=0; drawJournalMap(); } },
  onKey(e){ if(Game.isButtonKey(e)) return; if(e.code==='Escape'||e.code==='KeyM'||e.code==='KeyJ'){e.preventDefault();Game.close();} }
});
$('jrClose').addEventListener('click',()=>Game.close());
H.onKey=e=>{ if(e.code==='KeyM'||e.code==='KeyJ'){ if(!G.evidence.map){FC.flashPrompt('The map comes from the arcade.');return;} if(!busy) Game.open('journal'); } };
$('bMap').addEventListener('click',()=>{ if(!FC.S.started||FC.S.paused||Game.cur||busy) return; if(!G.evidence.map){ FC.flashPrompt('The map comes from the arcade.'); return; } Game.open('journal'); });
/* the label also disappears the moment the pause / start menu opens */
new MutationObserver(()=>S.refreshHud()).observe($('overlay'),{attributes:true,attributeFilter:['class']});
window.__cg=Game;
})();
