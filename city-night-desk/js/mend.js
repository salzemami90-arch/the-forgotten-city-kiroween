/* mend.js · DESK-MEMORY-SPAN-07: the return bridge's missing piece. At either broken stub (E within MEND_R of its end)
 * a side view of the gap opens; one mouse / touch stroke from one glowing end to the other lays the piece. Strokes that
 * start away from an end or stop short are gently returned. Success builds the real span in the world
 * (Carnival.buildReturn) and opens the lip gates; nothing moves the player. */
(function(){
'use strict';
const {FC,Game}=window,$=id=>document.getElementById(id),C=window.Carnival,RB=C.returnBridge;
const el=$('uiMend'),cv=$('mendCv'),g=cv.getContext('2d'),msg=$('mendMsg');
const W=cv.width,H=cv.height,A={x:250,y:190},B={x:550,y:190},END_R=34,MIN_FRAC=.85;
const MEND_R=2.5,STANDS={east:{x:RB.x1+1.0,z:-52},west:{x:RB.x0-1.0,z:-52}};
const M=Game.mend={built:false,tries:0,last:'',open:false,stroke:[],anim:0,profile:null};
function say(t,kind){ msg.textContent=t; msg.className='msg'+(kind?' '+kind:''); M.last=t; }
function draw(){
  g.fillStyle='#0b1020'; g.fillRect(0,0,W,H);
  /* the two cliffs and the drop */
  g.fillStyle='#2a2a30'; g.fillRect(0,200,170,H-200); g.fillRect(630,200,W-630,H-200);
  const gr=g.createLinearGradient(0,200,0,H); gr.addColorStop(0,'#14121a'); gr.addColorStop(1,'#020104'); g.fillStyle=gr; g.fillRect(170,200,460,H-200);
  /* the broken stubs */
  g.fillStyle='#6a4424'; for(let x=150;x<A.x;x+=16) g.fillRect(x,194,13,9); for(let x=B.x+4;x<650;x+=16) g.fillRect(x,194,13,9);
  g.strokeStyle='#c9a04a'; g.lineWidth=3; g.beginPath(); g.moveTo(150,170); g.lineTo(A.x,170); g.moveTo(B.x,170); g.lineTo(650,170); g.stroke();
  /* the glowing ends */
  const t=performance.now()/1000; for(const p of [A,B]){ g.fillStyle='rgba(255,210,120,'+(.35+.25*Math.sin(t*4))+')'; g.beginPath(); g.arc(p.x,p.y,END_R*.7,0,6.3); g.fill(); g.fillStyle='#ffe9a8'; g.beginPath(); g.arc(p.x,p.y,8,0,6.3); g.fill(); }
  /* the stroke, then the planks along it */
  const s=M.stroke; if(s.length>1){ g.strokeStyle=M.built?'#c9a04a':'#ffe08a'; g.lineWidth=M.built?10:5; g.lineCap='round'; g.beginPath(); s.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)); g.stroke(); }
  if(M.built){ const n=Math.floor(M.anim*24); g.fillStyle='#8a5a2e'; for(let i=0;i<n&&i<24;i++){ const u=i/23,x=A.x+(B.x-A.x)*u,y=yAt(x); g.fillRect(x-7,y-2,12,10); } }
  g.fillStyle='#e9e3d2'; g.font='600 16px Georgia,serif'; g.textAlign='center'; g.fillText(M.built?'The span holds.':'Drag from one glowing end to the other.',W/2,42);
}
function yAt(x){ const s=M.stroke; let best=s[0],bd=1e9; for(const p of s){ const d=Math.abs(p.x-x); if(d<bd){bd=d;best=p;} } return best?best.y:A.y; }
function len(s){ let L=0; for(let i=1;i<s.length;i++) L+=Math.hypot(s[i].x-s[i-1].x,s[i].y-s[i-1].y); return L; }
function pt(e){ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }
let drawing=false;
cv.addEventListener('pointerdown',e=>{ if(M.built) return; e.preventDefault(); drawing=true; M.stroke=[pt(e)]; try{ cv.setPointerCapture(e.pointerId); }catch(_){} say(''); });
cv.addEventListener('pointermove',e=>{ if(!drawing) return; const p=pt(e),l=M.stroke[M.stroke.length-1]; if(Math.hypot(p.x-l.x,p.y-l.y)>2) M.stroke.push(p); });
function end(){ if(!drawing) return; drawing=false; judge(); }
cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
function judge(){
  const s=M.stroke; if(s.length<2){ return; }
  M.tries++; const a=s[0],b=s[s.length-1],dA=p=>Math.hypot(p.x-A.x,p.y-A.y),dB=p=>Math.hypot(p.x-B.x,p.y-B.y);
  const startsA=dA(a)<=END_R,startsB=dB(a)<=END_R,endsA=dA(b)<=END_R,endsB=dB(b)<=END_R,need=Math.hypot(B.x-A.x,B.y-A.y)*MIN_FRAC,L=len(s);
  if(!startsA&&!startsB){ say('Start on one of the glowing ends, then drag across.','bad'); FC&&Game.City.note('mend:retry',{why:'start'}); return; }
  if(L<need||!(startsA?endsB:endsA)){ say('Almost. Keep the line going all the way to the other glowing end.','bad'); Game.City.note('mend:retry',{why:'short',len:Math.round(L)}); return; }
  if(s.some(p=>p.y>330||p.y<70)){ say('Keep the piece above the drop and below the sky. Try once more.','bad'); Game.City.note('mend:retry',{why:'off'}); return; }
  /* accepted: the stroke's height becomes the span's gentle shape (60 px = 1 m), left → right */
  const ord=startsA?s:s.slice().reverse(),prof=[]; for(let i=0;i<=20;i++){ const x=A.x+(B.x-A.x)*i/20; let best=ord[0],bd=1e9; for(const p of ord){ const d=Math.abs(p.x-x); if(d<bd){bd=d;best=p;} } prof.push((A.y-best.y)/60); }
  M.stroke=ord; M.profile=prof; M.built=true; M.anim=0; say('The span holds. Walk across when you are ready.','good'); Game.City.note('mend:done',{tries:M.tries});
}
$('mendRetry').addEventListener('click',()=>{ if(M.built) return; M.stroke=[]; say(''); });
$('mendBack').addEventListener('click',()=>leave());
function leave(){ if(Game.cur!==scr) return; Game.transition(()=>{ Game.close(); for(const k in FC.keys) FC.keys[k]=false; Game.setObjective&&Game.setObjective(); }); }
const scr={el,opaque:true,
  open(){ M.open=true; if(!M.built){ M.stroke=[]; say(''); } },
  close(){ M.open=false; if(M.built&&!RB.built){ C.buildReturn(M.profile); Game.route.returnSpan=true; if(Game.night) Game.night.log('return.span.built',{tries:M.tries}); } },
  update(dt){ if(M.built){ M.anim=Math.min(1.2,M.anim+dt); if(M.anim>=1.2&&!M.leaving){ M.leaving=true; setTimeout(leave,900); } } draw(); },
  onKey(e){ if(e.code==='Escape'){ e.preventDefault(); leave(); } }
};
Game.reg('mend',scr);
/* where E works for the repair: within MEND_R of the stand point at either broken end */
M.standNear=function(){ const P=FC.player; for(const k in STANDS){ const s=STANDS[k]; if(Math.hypot(P.x-s.x,P.z-s.z)<MEND_R) return k; } return null; };
/* QA (read only) */
window.__mend={info:()=>({built:RB.built,strokeAccepted:M.built,tries:M.tries,last:M.last,open:M.open,stands:STANDS,radius:MEND_R,canvas:{w:W,h:H,endA:A,endB:B,endRadius:END_R,minFraction:MIN_FRAC},world:{z:-52,stub0:RB.gap0,stub1:RB.gap1,span:[RB.x0,RB.x1]},gatesOn:C.returnGates.map(b=>b.on)})};
})();
