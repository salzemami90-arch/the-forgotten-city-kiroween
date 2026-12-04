/* memory.js: Stage 4 (arrange the evidence in the memory room) and the two endings. */
(function(){
'use strict';
const {FC,Game}=window,City=Game.City,$=id=>document.getElementById(id);

/* ── Stage 4 ── */
const el=$('uiMemory'),cardsEl=$('memCards'),slotsEl=$('memSlots'),cluesEl=$('memClues'),msgEl=$('memMsg');
const SLOT_NAMES=['First','Second','Third','Last'];
function cardList(){
  const give=City.facts.choice==='give';
  return [
    {id:'ticket',title:"The visitor's ticket",text:'ADMIT ONE · LAST SHOW. Stamped 11:20 PM at the gate. One corner is missing.',order:0},
    {id:'map',title:'The torn map',text:"A child's pencil marks. The lab is circled twice, and no time is written beside it.",order:1},
    {id:'log',title:'The closing log',text:'11:52 PM. Power fault in the lab. The Keeper is ordered to sleep. One visitor is still inside.',order:2},
    {id:'voice',title:"Marlow's recollection",text:give?'"They promised to come back. The Keeper left the gate unlocked, and kept the lights ready. I will carry the ticket and the log to it myself."'
      :'"They promised to come back. The Keeper left the gate unlocked, and kept the lights ready. You carry the ticket now. Be careful what the Keeper takes you for."',order:3}
  ];
}
const CLUES=[
  'A visitor has to arrive before anything else can happen.',
  'The log puts the fault at 11:52. The pencil marks on the map were made earlier than that.',
  'Marlow only speaks of the promise once the lights were already out.'
];
const Mr={cards:[],slots:[null,null,null,null],sel:null,mark:[null,null,null,null],markUntil:0,t:0,tries:0,done:false,fired:false};
function render(){
  cardsEl.innerHTML=''; slotsEl.innerHTML='';
  Mr.cards.forEach((c,i)=>{
    const b=document.createElement('button'); b.className='card'+(Mr.sel===i?' sel':'')+(Mr.slots.indexOf(i)>=0?' used':''); b.id='memCard'+i;
    b.innerHTML='<b>'+(i+1)+' · '+c.title+'</b>'+c.text; b.addEventListener('click',()=>clickCard(i)); cardsEl.appendChild(b);
  });
  SLOT_NAMES.forEach((n,s)=>{
    const b=document.createElement('button'); const cs=Mr.slots[s]; b.id='memSlot'+s;
    b.className='slot'+(Mr.mark[s]==='ok'?' ok':Mr.mark[s]==='no'?' no':'');
    b.innerHTML='<small>'+(s+1)+' · '+n+'</small>'+(cs===null?'<span style="color:#7f8aa8">Empty. Choose a card, then choose this place.</span>':'<b style="color:#d8b46a">'+Mr.cards[cs].title+'</b>');
    b.addEventListener('click',()=>clickSlot(s)); slotsEl.appendChild(b);
  });
}
function clickCard(i){
  if(Mr.done) return; const at=Mr.slots.indexOf(i);
  if(at>=0){Mr.slots[at]=null;Mr.sel=i;} else Mr.sel=(Mr.sel===i?null:i);
  Mr.mark=[null,null,null,null]; render(); focusCard(i);
}
function clickSlot(s){
  if(Mr.done) return;
  if(Mr.sel!==null){
    const from=Mr.slots.indexOf(Mr.sel); if(from>=0) Mr.slots[from]=null;
    Mr.slots[s]=Mr.sel; Mr.sel=null;
  } else if(Mr.slots[s]!==null){ Mr.sel=Mr.slots[s]; Mr.slots[s]=null; }
  Mr.mark=[null,null,null,null]; render(); const b=$('memSlot'+s); if(b) b.focus();
}
function focusCard(i){const b=$('memCard'+i); if(b) b.focus();}
function msg(t,k){msgEl.textContent=t;msgEl.className='msg'+(k?' '+k:'');}
function check(){
  if(Mr.done) return;
  if(Mr.slots.some(x=>x===null)){msg('Place all four first. The night has four parts.','bad');return;}
  const ok=Mr.slots.map((ci,s)=>Mr.cards[ci].order===s); const n=ok.filter(Boolean).length; Mr.tries++; City.set('memoryTries',Mr.tries);
  Mr.mark=ok.map(v=>v?'ok':'no'); Mr.markUntil=Mr.t+2.4; render();
  if(n===4){ Mr.done=true; Mr.mark=['ok','ok','ok','ok']; render(); msg('It fits. The whole night turns over and shows its face.','good'); Mr.t=0; }
  else msg(n+' of 4 sit true. Read the clues again. Take your time, nothing here is lost.','bad');
}
$('memCheck').addEventListener('click',check);
$('memLeave').addEventListener('click',()=>Game.transition(()=>Game.close()));
const scr={el,opaque:true,
  open(){
    if(!Mr.cards.length){ const c=cardList(),shuffle=[2,3,0,1]; Mr.cards=shuffle.map(i=>c[i]); }
    cluesEl.innerHTML='<b style="color:#d8b46a;letter-spacing:.2em;font-size:11px">CLUES</b><br>'+CLUES.map(x=>'• '+x).join('<br>');
    Mr.sel=null; Mr.mark=[null,null,null,null]; render();
    if(!Mr.shown){Mr.shown=true;Game.card('STAGE IV','The Memory Room');} msg('Four things lie on the table. Put them in the order they happened.');
  },
  onKey(e){
    if(Game.isButtonKey(e)) return;
    if(e.code==='Escape'){e.preventDefault();Game.transition(()=>Game.close());return;}
    const d={Digit1:0,Digit2:1,Digit3:2,Digit4:3}[e.code]; if(d!==undefined){e.preventDefault();clickCard(d);return;}
    const s={KeyQ:0,KeyW:1,KeyE:2,KeyR:3}[e.code]; if(s!==undefined){e.preventDefault();clickSlot(s);return;}
    if(e.code==='Enter'){e.preventDefault();check();}
  },
  update(dt){ Mr.t+=dt; if(Mr.markUntil&&Mr.t>Mr.markUntil&&!Mr.done){Mr.markUntil=0;Mr.mark=[null,null,null,null];render();} if(Mr.done&&Mr.t>2.6&&!Mr.fired){Mr.fired=true;Game.story.memoryDone();} }
};
Game.reg('memory',scr);
Game.Memory={state:()=>Mr,correctOrder:()=>['ticket','map','log','voice']};

/* ── Endings ── */
const ENDINGS={
  give:{title:'A Name Returned',sub:'ENDING I OF II',paras:[
    'Marlow climbs to the Keeper\'s room with the ticket and the log held flat against his coat. Under the plaza, the long machine of the park takes its first full breath in years.',
    'The Keeper does not thank you. It says a name, and the name is not yours. Then, quietly: "I am sorry I mistook you."',
    'The lights do not blaze. They rise the way morning rises. The carousel turns once, slowly, for the child who never came back, and for the stranger who did.',
    'At the gate, the iron stands open. Marlow tips his cap. "You can go now. The city remembers who it was, and it remembers that you helped."',
    'You walk out into a morning that belongs only to you.']},
  keep:{title:'The Promise Kept',sub:'ENDING II OF II',paras:[
    'You keep the ticket. It is warm in your hand, as if someone has only just let go of it.',
    'Under the plaza the Keeper wakes, and for the first time all night it does not hesitate. "You came back," it says. It is not a question.',
    'You could tell it the truth. But the ticket is heavy, and the lights are so gentle, and nobody has waited for you this long before.',
    'Behind you the gate closes with a sound like a held breath. The carousel begins to turn. Marlow punches a ticket that has been waiting a very long time for a name. "Welcome home," he says, and he almost sounds as if he means it.',
    'The city is awake. It has its visitor. It will not forget you again.']}
};
const eel=$('uiEnding'),etitle=$('endTitle'),esub=$('endSub'),etext=$('endText'),efacts=$('endFacts'),ebtn=$('endBtn');
const E={kind:null,i:0,ty:null,wait:0,phase:'idle',cur:null};
function facts(){
  const f=City.facts,L=[];
  L.push('You opened the gate '+({key:'with a keypress',click:'by pushing it with your own hand',touch:'with a tap'}[f.gateVia]||'at the very start')+'.');
  L.push(f.caught?('The shadow caught you '+f.caught+' time'+(f.caught>1?'s':'')+'. It never raised its voice.'):'The shadow never caught you.');
  L.push(f.falseExit?('You walked up to the painted door '+f.falseExit+' time'+(f.falseExit>1?'s':'')+'.'):'You never trusted the sign.');
  L.push('The sigil took '+f.runeTries+' attempt'+(f.runeTries===1?'':'s')+'. You put the night in order '+(f.memoryTries===1?'on your first attempt.':'after '+(f.memoryTries-1)+' earlier attempt'+(f.memoryTries===2?'':'s')+'.'));
  L.push(f.choice==='give'?'You gave Marlow the evidence.':'You kept the evidence.');
  return L.join('<br>');
}
Game.ending=function(kind){
  const d=ENDINGS[kind]; E.kind=kind; E.i=-1; E.phase='title'; E.wait=0; E.cur=null;
  City.set('ending',kind); City.save();
  etitle.textContent=d.title; esub.textContent=d.sub; etext.innerHTML=''; efacts.innerHTML=facts(); ebtn.style.display='none'; etitle.classList.remove('on'); efacts.classList.remove('on');
  Game.open('ending');
};
function nextPara(){
  const d=ENDINGS[E.kind]; E.i++;
  if(E.i>=d.paras.length){ E.phase='facts'; efacts.classList.add('on'); ebtn.style.display='inline-block'; ebtn.focus(); return; }
  const p=document.createElement('p'); p.style.margin='0 0 14px'; etext.appendChild(p); E.cur=p; E.phase='type'; E.wait=0; E.ty=Game.type(p,d.paras[E.i],34);
}
const endScr={el:eel,opaque:true,
  open(){ etitle.classList.add('on'); E.phase='title'; E.wait=0; },
  onKey(e){
    if(Game.isButtonKey(e)) return;
    if(['Enter','Space','KeyE'].indexOf(e.code)>=0){ e.preventDefault(); skip(); }
  },
  update(dt){
    E.wait+=dt;
    if(E.phase==='title'&&E.wait>2.2) nextPara();
    else if(E.phase==='type'&&E.ty&&E.ty.fin){ E.phase='hold'; E.wait=0; }
    else if(E.phase==='hold'&&E.wait>1.6) nextPara();
  }
};
function skip(){ if(E.phase==='type'&&E.ty&&!E.ty.fin){Game.finishType(E.ty);} else if(E.phase==='hold'||E.phase==='title') nextPara(); }
eel.addEventListener('click',e=>{ if(e.target!==ebtn) skip(); });
ebtn.addEventListener('click',()=>location.reload());
Game.reg('ending',endScr);
Game.Ending={state:()=>E,ENDINGS};
})();
