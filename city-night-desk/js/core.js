/* core.js: city memory (offline narrative state), screen manager, transitions, typewriter. */
(function(){
'use strict';
const FC=window.FC,H=FC.hooks,$=id=>document.getElementById(id);
const Game=window.Game={FC,screens:{},cur:null,t:0,typers:[],_wUntil:0};

/* ── City memory: everything the city "remembers" about this visitor. Local only, no network, no AI service. ── */
const KEY='forgotten-city-memory-v1';
const City=Game.City={
  facts:{gateVia:null,caught:0,falseExit:0,followedGuide:false,fragments:0,runeTries:0,runeOk:false,memoryTries:0,choice:null,ending:null,arcadeAt:null},
  log:[],past:null,
  load(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&j.v===1)this.past=j;}catch(e){}},
  save(){try{localStorage.setItem(KEY,JSON.stringify({v:1,ending:this.facts.ending,choice:this.facts.choice,caught:this.facts.caught,runs:((this.past&&this.past.runs)||0)+1}));}catch(e){}},
  note(type,data){this.log.push({t:+Game.t.toFixed(1),type,data:data||null});},
  set(k,v){this.facts[k]=v;this.note('set:'+k,v);},
  add(k,n){this.facts[k]=(this.facts[k]||0)+(n===undefined?1:n);this.note('add:'+k,this.facts[k]);}
};
City.load();

/* ── Screens ── */
Game.reg=(name,scr)=>{scr.name=name;Game.screens[name]=scr;};
Game.open=function(name,args){
  const scr=Game.screens[name]; if(!scr) return;
  if(Game.cur&&Game.cur!==scr) Game.close();
  Game.cur=scr; for(const k in FC.keys) FC.keys[k]=false;
  document.body.classList.toggle('scene3d',!!scr.scene3d); scr.el.classList.add('on'); if(scr.open) scr.open(args||{});
};
Game.close=function(){
  const c=Game.cur; if(!c) return;
  c.el.classList.remove('on'); Game.cur=null; document.body.classList.remove('scene3d'); if(c.close) c.close();
  if(document.activeElement&&document.activeElement.blur) document.activeElement.blur();
};
/* black fade → run fn while black → fade back in. Used for every stage entry/exit. */
Game.transition=function(fn){
  const f=$('fade'); f.classList.add('on');
  setTimeout(()=>{ try{fn();}finally{ setTimeout(()=>f.classList.remove('on'),160); } },500);
};
Game.card=function(sub,title){
  const c=$('titlecard'); c.querySelector('small').textContent=sub; c.querySelector('h2').textContent=title;
  c.classList.add('on'); clearTimeout(Game._cardT); Game._cardT=setTimeout(()=>c.classList.remove('on'),2800);
};
Game.whisper=function(text,sec){ const w=$('whisper'); w.textContent=text; w.classList.add('on'); Game._wUntil=Game.t+(sec||4.5); };

/* ── Typewriter driven by game time (deterministic) ── */
Game.type=function(el,text,cps,done){
  el.textContent=''; Game.typers=Game.typers.filter(x=>x.el!==el);
  const ty={el,text,i:0,acc:0,cps:cps||48,done:done||null,fin:false}; Game.typers.push(ty); return ty;
};
Game.finishType=function(ty){ if(!ty||ty.fin) return; ty.fin=true; ty.el.textContent=ty.text; if(ty.done) ty.done(); };
function stepTypers(dt){
  for(const ty of Game.typers){ if(ty.fin) continue; ty.acc+=dt*ty.cps; const n=Math.floor(ty.acc); if(n>0){ty.acc-=n;ty.i=Math.min(ty.text.length,ty.i+n);ty.el.textContent=ty.text.slice(0,ty.i);if(ty.i>=ty.text.length){ty.fin=true;if(ty.done)ty.done();}} }
  Game.typers=Game.typers.filter(x=>!x.fin);
}

/* ── Hooks into the 3D world loop ── */
H.uiOpen=()=>!!Game.cur;
H.uiKey=e=>{ const c=Game.cur; if(!c) return; if(c.onKey) c.onKey(e); };
H.throttle=()=>!!(Game.cur&&Game.cur.opaque);
H.render=r=>{ const c=Game.cur; return !!(c&&c.render&&c.render(r)); };
H.onUpdate=dt=>{
  Game.t+=dt; stepTypers(dt);
  if(Game._wUntil&&Game.t>Game._wUntil){ $('whisper').classList.remove('on'); Game._wUntil=0; }
  if(Game.cur&&Game.cur.update) Game.cur.update(dt);
  if(Game.story) Game.story.update(dt);
};
/* Enter / Space on a focused button should click it; everything else belongs to the screen */
Game.isButtonKey=e=>e.target&&e.target.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space');
})();
