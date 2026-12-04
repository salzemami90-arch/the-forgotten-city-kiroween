/* rune.js: the torn map drawing (shared), Stage 2 sigil lock, and the memory reveal screen. */
(function(){
'use strict';
const {FC,Game}=window,City=Game.City,$=id=>document.getElementById(id);
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}

/* sigil: 3x3 points, 5 links. The map shows it with one corner torn away (it is symmetrical). */
const TARGET=[[0,4],[2,4],[4,7],[6,7],[7,8]];
const key=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const targetSet=new Set(TARGET.map(([a,b])=>key(a,b)));

/* ── torn map ── world x∈[-29,29], z∈[10,-57] */
const mx=(x,w)=>(x+29)/58*w, mz=(z,h)=>(10-z)/67*h;
Game.drawMap=function(c,w,h,o){
  o=o||{}; c.save();
  const g=c.createLinearGradient(0,0,w,h); g.addColorStop(0,'#cdbb8f'); g.addColorStop(1,'#a69168'); c.fillStyle=g; c.fillRect(0,0,w,h);
  const r=rng(17); for(let i=0;i<420;i++){c.fillStyle=`rgba(${r()<.5?'70,50,30':'255,245,215'},${r()*.09})`;c.fillRect(r()*w,r()*h,1+r()*6,1+r()*2);}
  const ink='#46321e'; c.strokeStyle=ink; c.fillStyle=ink; c.lineJoin='round';
  c.lineWidth=7; c.strokeStyle='rgba(70,50,30,.32)'; c.beginPath(); c.moveTo(mx(0,w),mz(8,h)); c.lineTo(mx(0,w),mz(-47,h)); c.stroke();
  c.strokeStyle=ink; c.lineWidth=1.6; c.setLineDash([5,4]); c.beginPath(); c.moveTo(mx(-29,w),mz(0,h)); c.lineTo(mx(29,w),mz(0,h)); c.stroke(); c.setLineDash([]);
  c.lineWidth=2.4; c.beginPath(); c.arc(mx(0,w),mz(0,h),9,Math.PI,0); c.moveTo(mx(0,w)-9,mz(0,h)); c.lineTo(mx(0,w)-9,mz(0,h)+6); c.moveTo(mx(0,w)+9,mz(0,h)); c.lineTo(mx(0,w)+9,mz(0,h)+6); c.stroke();
  c.font='italic 11px Georgia,serif'; c.textAlign='center'; c.fillText('the gate',mx(0,w),mz(0,h)+19);
  const box=(x,z,ww,hh,label)=>{c.lineWidth=1.8;c.strokeRect(mx(x,w)-ww/2,mz(z,h)-hh/2,ww,hh);c.textAlign='center';c.fillText(label,mx(x,w),mz(z,h)+hh/2+12);};
  box(10.6,-14.5,20,14,'arcade'); box(-9.6,-13,20,12,'lost & found');
  c.lineWidth=1.8; c.beginPath(); c.arc(mx(-15,w),mz(-30,h),14,0,6.28); c.stroke(); c.fillText('carousel',mx(-15,w),mz(-30,h)+26);
  c.beginPath(); c.arc(mx(15,w),mz(-54,h),20,0,6.28); c.stroke(); for(let i=0;i<8;i++){const a=i/8*6.28;c.beginPath();c.moveTo(mx(15,w),mz(-54,h));c.lineTo(mx(15,w)+Math.cos(a)*20,mz(-54,h)+Math.sin(a)*20);c.stroke();} c.fillText('wheel',mx(15,w),mz(-54,h)-26);
  c.beginPath(); c.arc(mx(0,w),mz(-47,h),13,0,6.28); c.stroke(); c.fillText('plaza',mx(0,w),mz(-47,h)+27);
  c.beginPath(); c.moveTo(mx(-10,w)-11,mz(-53.2,h)+6); c.lineTo(mx(-10,w)-11,mz(-53.2,h)-6); c.lineTo(mx(-10,w),mz(-53.2,h)-15); c.lineTo(mx(-10,w)+11,mz(-53.2,h)-6); c.lineTo(mx(-10,w)+11,mz(-53.2,h)+6); c.closePath(); c.stroke();
  /* the lab: circled twice, marked with an X, reached by a dotted lane */
  const lx=mx(-17,w),lz=mz(-40,h); c.lineWidth=2; c.strokeRect(lx-16,lz-13,32,26);
  c.strokeStyle='#7a2a22'; c.lineWidth=2.6; c.beginPath(); c.moveTo(lx-9,lz-7); c.lineTo(lx+9,lz+7); c.moveTo(lx+9,lz-7); c.lineTo(lx-9,lz+7); c.stroke();
  c.lineWidth=1.8; c.beginPath(); c.ellipse(lx,lz,26,22,-.1,0,6.28); c.stroke(); c.beginPath(); c.ellipse(lx,lz,30,25,.2,0,6.28); c.stroke();
  c.setLineDash([3,5]); c.strokeStyle='#7a2a22'; c.beginPath(); c.moveTo(mx(-3.6,w),lz); c.lineTo(lx+32,lz); c.stroke(); c.setLineDash([]);
  c.fillStyle='#7a2a22'; c.beginPath(); c.moveTo(lx+34,lz); c.lineTo(lx+43,lz-5); c.lineTo(lx+43,lz+5); c.closePath(); c.fill();
  c.fillStyle=ink; c.textAlign='center'; c.font='italic 12px Georgia,serif'; c.fillText('the lab',lx,lz+42);
  /* sigil frame, bottom right: the tear will take its last corner */
  const rx=w-112,ry=h-112; c.strokeStyle=ink; c.lineWidth=2; c.strokeRect(rx,ry,100,100);
  const P=i=>[rx+22+(i%3)*28,ry+22+((i/3)|0)*28];
  c.lineWidth=3; TARGET.forEach(([a,b])=>{const A=P(a),B=P(b);c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.stroke();});
  for(let i=0;i<9;i++){const p=P(i);c.fillStyle=ink;c.beginPath();c.arc(p[0],p[1],3.2,0,6.28);c.fill();}
  c.font='italic 10px Georgia,serif'; c.fillText('the seal',rx+50,ry-6);
  /* tears */
  c.globalCompositeOperation='destination-out'; c.fillStyle='#000';
  const pts=[[w+2,h-74],[w-10,h-64],[w-7,h-56],[w-24,h-50],[w-30,h-40],[w-43,h-36],[w-41,h-25],[w-52,h-15],[w-47,h-3],[w+2,h+2]];
  c.beginPath(); pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-2,-2); [[18,-2],[10,8],[22,14],[12,24],[-2,30]].forEach(p=>c.lineTo(p[0],p[1])); c.closePath(); c.fill();
  c.restore();
};

/* ── Stage 2: sigil lock ── */
const el=$('uiRune'),lock=$('runeLock'),lc=lock.getContext('2d'),msgEl=$('runeMsg'),mapC=$('runeMap');
const NODES=[];for(let r=0;r<3;r++)for(let q=0;q<3;q++)NODES.push({x:90+q*120,y:90+r*120});
const R={links:[],sel:null,cur:4,drag:null,mx:0,my:0,bad:new Set(),badUntil:0,done:false,seal:0,tries:0,t:0,kb:false};
function msg(t,k){msgEl.textContent=t;msgEl.className='msg'+(k?' '+k:'');}
function nodeAt(x,y){for(let i=0;i<9;i++){if(Math.hypot(NODES[i].x-x,NODES[i].y-y)<34)return i;}return -1;}
function ptr(e){const b=lock.getBoundingClientRect();return{x:(e.clientX-b.left)*lock.width/b.width,y:(e.clientY-b.top)*lock.height/b.height};}
function addLink(a,b){
  if(a===b||R.done) return; const k=key(a,b);
  if(R.links.some(l=>key(l[0],l[1])===k)){msg('That link is already drawn.');return;}
  R.links.push([a,b]); R.bad=new Set(); msg(R.links.length+' link'+(R.links.length>1?'s':'')+' drawn.');
}
function submit(){
  if(R.done) return;
  if(!R.links.length){msg('Draw something first. The seal listens for a shape.','bad');return;}
  R.tries++; City.set('runeTries',R.tries);
  const good=R.links.filter(l=>targetSet.has(key(l[0],l[1]))).length,extra=R.links.length-good;
  if(good===TARGET.length&&extra===0){
    R.done=true; R.seal=0; msg('The sigil takes its shape. Something behind the door lets go.','good'); City.set('runeOk',true);
  } else {
    R.bad=new Set(R.links.filter(l=>!targetSet.has(key(l[0],l[1]))).map(l=>key(l[0],l[1]))); R.badUntil=R.t+1.6;
    msg('The seal hums out of tune. '+good+' of '+TARGET.length+' links ring true'+(extra?', '+extra+' ring false':'')+'. Look at the map again. Nothing is lost.','bad');
  }
}
function drawLock(){
  const c=lc,t=R.t; c.clearRect(0,0,420,420);
  const bg=c.createRadialGradient(210,210,20,210,210,300); bg.addColorStop(0,'#0f1a1c'); bg.addColorStop(1,'#070a0d'); c.fillStyle=bg; c.fillRect(0,0,420,420);
  c.strokeStyle='rgba(111,232,214,.10)'; c.lineWidth=2; for(let i=0;i<9;i++){const q=i%3,r=(i/3)|0;if(q<2){c.beginPath();c.moveTo(NODES[i].x,NODES[i].y);c.lineTo(NODES[i+1].x,NODES[i+1].y);c.stroke();}if(r<2){c.beginPath();c.moveTo(NODES[i].x,NODES[i].y);c.lineTo(NODES[i+3].x,NODES[i+3].y);c.stroke();}}
  const flash=t<R.badUntil;
  R.links.forEach(l=>{const bad=flash&&R.bad.has(key(l[0],l[1]));c.save();c.strokeStyle=bad?'#ff6b5a':(R.done?'#c9fff4':'#6fe8d6');c.shadowColor=bad?'#ff3b2a':'#2fe9c1';c.shadowBlur=14;c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(NODES[l[0]].x,NODES[l[0]].y);c.lineTo(NODES[l[1]].x,NODES[l[1]].y);c.stroke();c.restore();});
  if(R.drag){c.strokeStyle='rgba(255,243,200,.6)';c.lineWidth=3;c.setLineDash([6,6]);c.beginPath();c.moveTo(NODES[R.drag.from].x,NODES[R.drag.from].y);c.lineTo(R.mx,R.my);c.stroke();c.setLineDash([]);}
  for(let i=0;i<9;i++){const n=NODES[i],sel=R.sel===i;c.fillStyle=sel?'#fff3c8':(R.done?'#c9fff4':'#6fe8d6');c.shadowColor='#2fe9c1';c.shadowBlur=sel?20:10;c.beginPath();c.arc(n.x,n.y,sel?13:10,0,6.28);c.fill();c.shadowBlur=0;}
  if(R.kb&&!R.done){const n=NODES[R.cur];c.strokeStyle='#d8b46a';c.lineWidth=3;c.beginPath();c.arc(n.x,n.y,24+Math.sin(t*6)*2,0,6.28);c.stroke();}
  if(R.done){const k=Math.min(1,R.seal);c.fillStyle=`rgba(200,255,244,${.25*k})`;c.fillRect(0,0,420,420);}
}
function drawRuneMap(){ const c=mapC.getContext('2d'); c.clearRect(0,0,mapC.width,mapC.height); Game.drawMap(c,mapC.width,mapC.height,{}); }
lock.addEventListener('pointerdown',e=>{ if(R.done) return; e.preventDefault(); try{lock.setPointerCapture(e.pointerId);}catch(_){} const p=ptr(e),i=nodeAt(p.x,p.y); R.kb=false; R.mx=p.x;R.my=p.y;
  if(i<0){R.sel=null;R.drag=null;return;}
  if(R.sel!==null&&R.sel!==i){addLink(R.sel,i);R.sel=i;R.drag=null;} else {R.sel=i;R.drag={from:i};} });
lock.addEventListener('pointermove',e=>{ const p=ptr(e); R.mx=p.x;R.my=p.y; });
function up(e){ if(!R.drag) return; const p=ptr(e),j=nodeAt(p.x,p.y); if(j>=0&&j!==R.drag.from){addLink(R.drag.from,j);R.sel=j;} R.drag=null; }
lock.addEventListener('pointerup',up); lock.addEventListener('pointercancel',()=>{R.drag=null;});
$('rnTry').addEventListener('click',submit);
$('rnUndo').addEventListener('click',()=>{if(!R.done){R.links.pop();R.bad=new Set();msg(R.links.length?R.links.length+' link(s) drawn.':'');}});
$('rnClear').addEventListener('click',()=>{if(!R.done){R.links=[];R.sel=null;R.bad=new Set();msg('Cleared. Start again whenever you like.');}});
$('rnClose').addEventListener('click',()=>Game.transition(()=>Game.close()));

const scr={el,opaque:true,
  open(){ R.kb=false; R.sel=null; R.drag=null; drawRuneMap(); if(!R.shown){R.shown=true;Game.card('STAGE II','The Sigil Lock');} msg(R.links.length?R.links.length+' link(s) drawn.':'Study the torn map. The sigil has lost a piece, but it is symmetrical.'); drawLock(); },
  onKey(e){
    if(Game.isButtonKey(e)) return;
    const k=e.code;
    if(k==='Escape'){e.preventDefault();Game.transition(()=>Game.close());return;}
    if(R.done) return;
    const mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}[k];
    if(mv){e.preventDefault();R.kb=true;const q=R.cur%3,r=(R.cur/3)|0;R.cur=clamp(r+mv[1],0,2)*3+clamp(q+mv[0],0,2);return;}
    if(k==='Space'){e.preventDefault();R.kb=true;if(R.sel===null)R.sel=R.cur;else if(R.sel!==R.cur){addLink(R.sel,R.cur);R.sel=R.cur;}else R.sel=null;return;}
    if(k==='Enter'){e.preventDefault();submit();return;}
    if(k==='Backspace'){e.preventDefault();R.links.pop();R.bad=new Set();return;}
    if(k==='KeyC'){R.links=[];R.sel=null;R.bad=new Set();msg('Cleared. Start again whenever you like.');}
  },
  update(dt){ R.t+=dt; if(R.done){ R.seal+=dt; if(R.seal>1.7&&!R.fired){R.fired=true;Game.story.runeDone();} } drawLock(); }
};
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
Game.reg('rune',scr);
Game.Rune={state:()=>R,TARGET,reset(){R.links=[];R.done=false;R.fired=false;}};

/* ── Memory reveal: typed text over black; auto-continues, Enter or click speeds it up ── */
const rel=$('uiReveal'),rt=$('revText'),rtt=$('revTitle');
const rev={el:rel,opaque:true,ty:null,wait:0,fin:false,done:null,
  open(a){ rtt.textContent=a.title||''; this.fin=false; this.wait=0; this.done=a.done||null; this.ty=Game.type(rt,a.text||'',a.cps||36); },
  advance(){ if(this.ty&&!this.ty.fin){Game.finishType(this.ty);return;} if(this.fin)return; this.fin=true; const d=this.done; if(d)d(); },
  onKey(e){ if(['Enter','Space','KeyE'].indexOf(e.code)>=0){e.preventDefault();this.advance();} },
  update(dt){ if(this.ty&&this.ty.fin){ this.wait+=dt; if(this.wait>5.5) this.advance(); } }
};
rel.addEventListener('click',()=>rev.advance());
Game.reg('reveal',rev);
})();
