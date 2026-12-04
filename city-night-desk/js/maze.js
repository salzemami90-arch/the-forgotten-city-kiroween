/* maze.js: Stage 1. A real retro maze on the awakened cabinet: collect 3 fragments, avoid the shadow, then the cabinet lies. */
(function(){
'use strict';
const {FC,Game}=window,City=Game.City,$=id=>document.getElementById(id);
const el=$('uiMaze'),cv=$('mazeCv'),ctx=cv.getContext('2d');
const CW=11,CH=7,TW=CW*2+1,TH=CH*2+1,TS=32;
cv.width=TW*TS; cv.height=TH*TS;
const DIRS={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
const KEYDIR={ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R'};
const capNar=el.querySelector('.nar'),capCab=el.querySelector('.cab'),capSh=el.querySelector('.sh');
const fragEl=$('mzFrag'),banner=$('mzBanner');
let M=null,base=null; const stack=[];
/* FINAL-CITY hunt tuning: the shadow sees along straight corridors, lunges when it does, follows you round the bend you
 * took (last-seen cell plus your heading), and only after that falls back to scent (a slower full-maze path).
 * Fair windows: you are faster than it, it falters briefly after a long close chase, and it startles when you take a fragment. */
const TUNE={playerStep:.115,interval:[.25,.23,.21,.19],seeRange:9,lungeK:.85,trackFor:2.5,predict:2,sniffK:1.15,
  chaseFalter:4.0,falterNear:4,falter:.6,startle:.5,startFrozen:2,caughtFrozen:3.4,invul:1.9,safeR:3,smooth:14,guideWait:5,guideStep:.5};
function sees(g,ax,ay,bx,by,range){
  if(ax===bx){ if(Math.abs(ay-by)>range) return false; const s=Math.sign(by-ay); for(let y=ay+s;y!==by;y+=s) if(g[y][ax]) return false; return true; }
  if(ay===by){ if(Math.abs(ax-bx)>range) return false; const s=Math.sign(bx-ax); for(let x=ax+s;x!==bx;x+=s) if(g[ay][x]) return false; return true; }
  return false;
}
function pathLen(g,ax,ay,bx,by){ const d=bfs(g,bx,by); return d[ay][ax]; }

function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function gen(seed){
  const R=rng(seed),g=[];for(let y=0;y<TH;y++)g.push(new Array(TW).fill(1));
  const seen=new Set(['0,0']),st=[[0,0]]; g[1][1]=0;
  while(st.length){
    const [cx,cy]=st[st.length-1];
    const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[cx+dx,cy+dy,dx,dy]).filter(([x,y])=>x>=0&&y>=0&&x<CW&&y<CH&&!seen.has(x+','+y));
    if(!nb.length){st.pop();continue;}
    const [nx,ny,dx,dy]=nb[(R()*nb.length)|0]; g[cy*2+1+dy][cx*2+1+dx]=0; g[ny*2+1][nx*2+1]=0; seen.add(nx+','+ny); st.push([nx,ny]);
  }
  for(let y=1;y<TH-1;y++)for(let x=1;x<TW-1;x++){ if(g[y][x]&&((x%2===0)!==(y%2===0))&&R()<.13){ const a=(x%2===0)?[g[y][x-1],g[y][x+1]]:[g[y-1][x],g[y+1][x]]; if(!a[0]&&!a[1]) g[y][x]=0; } }
  return g;
}
function bfs(g,sx,sy,blocked){
  const d=Array.from({length:TH},()=>new Array(TW).fill(-1)),q=[[sx,sy]]; d[sy][sx]=0;
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const k in DIRS){const nx=x+DIRS[k][0],ny=y+DIRS[k][1];if(nx<0||ny<0||nx>=TW||ny>=TH||g[ny][nx]||d[ny][nx]>=0||(blocked&&blocked(nx,ny)))continue;d[ny][nx]=d[y][x]+1;q.push([nx,ny]);}}
  return d;
}
function nextStep(g,fx,fy,tx,ty,blocked){
  const d=bfs(g,tx,ty,blocked); if(d[fy][fx]<0) return null; let best=null,bd=d[fy][fx];
  for(const k in DIRS){const nx=fx+DIRS[k][0],ny=fy+DIRS[k][1];if(nx<0||ny<0||nx>=TW||ny>=TH)continue;if(d[ny][nx]>=0&&d[ny][nx]<bd){bd=d[ny][nx];best=[nx,ny];}}
  return best;
}
function newMaze(){
  const g=gen(11),start={x:1,y:7},d0=bfs(g,start.x,start.y);
  /* real exit: the farthest cell on the north wall. false exit: a nearer, tempting door on the east wall */
  let bx=1;for(let x=1;x<TW-1;x+=2) if(d0[1][x]>d0[1][bx]) bx=x;
  const exitR={x:bx,y:0}; g[0][bx]=0;
  const east=[];for(let y=1;y<TH-1;y+=2) east.push({y,d:d0[y][TW-2]}); east.sort((a,b)=>a.d-b.d);
  const ep=east.find(c=>c.d>=14)||east[east.length>>1], exitF={x:TW-1,y:ep.y}; g[ep.y][TW-1]=0;
  const cells=[];for(let cy=0;cy<CH;cy++)for(let cx=0;cx<CW;cx++){const x=cx*2+1,y=cy*2+1;cells.push({x,y,d:d0[y][x]});}
  const maxD=Math.max.apply(null,cells.map(c=>c.d));
  const taken=[start,{x:exitR.x,y:1},{x:TW-2,y:exitF.y}];
  function pick(ratio){
    const tgt=maxD*ratio;
    const c=cells.filter(c=>c.d>6&&taken.every(a=>Math.abs(a.x-c.x)+Math.abs(a.y-c.y)>=8)).sort((a,b)=>Math.abs(a.d-tgt)-Math.abs(b.d-tgt))[0]||cells[cells.length>>1];
    taken.push(c); return c;
  }
  const frags=[pick(.32),pick(.6),pick(.88)];
  const home=cells.filter(c=>c.d>=12&&taken.every(a=>Math.abs(a.x-c.x)+Math.abs(a.y-c.y)>=5)).sort((a,b)=>(Math.abs(a.x-TW/2)+Math.abs(a.y-TH/2))-(Math.abs(b.x-TW/2)+Math.abs(b.y-TH/2)))[0]||cells[cells.length>>1];
  M={g,start,exitR,exitF,frags:frags.map(f=>({x:f.x,y:f.y,got:false})),home:{x:home.x,y:home.y},
     p:{x:start.x,y:start.y,ax:start.x,ay:start.y,cool:0,hx:0,hy:-1},s:{x:home.x,y:home.y,ax:home.x,ay:home.y,timer:0,frozen:TUNE.startFrozen,mode:'hunt',wait:false,sense:'sniff',lx:start.x,ly:start.y,lost:99,chaseT:0,saw:false},
     checkpoint:{x:start.x,y:start.y},got:0,caught:0,invul:0,phase:'hunt',t:0,flash:0,moved:false,falseHits:0,reward:0,msgUntil:0,sealedSaid:false,usedFalse:false};
  buildBase();
}
function buildBase(){
  base=document.createElement('canvas'); base.width=cv.width; base.height=cv.height; const b=base.getContext('2d'),g=M.g;
  b.fillStyle='#020a09'; b.fillRect(0,0,base.width,base.height);
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){ if(!g[y][x]){b.fillStyle='rgba(61,255,208,.07)';b.fillRect(x*TS+TS/2-1,y*TS+TS/2-1,2,2);} else {b.fillStyle='#0a2724';b.fillRect(x*TS,y*TS,TS,TS);} }
  b.strokeStyle='#2fe9c1'; b.lineWidth=2; b.beginPath();
  for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){ if(!g[y][x])continue;
    if(y>0&&!g[y-1][x]){b.moveTo(x*TS,y*TS+1);b.lineTo(x*TS+TS,y*TS+1);} if(y<TH-1&&!g[y+1][x]){b.moveTo(x*TS,y*TS+TS-1);b.lineTo(x*TS+TS,y*TS+TS-1);}
    if(x>0&&!g[y][x-1]){b.moveTo(x*TS+1,y*TS);b.lineTo(x*TS+1,y*TS+TS);} if(x<TW-1&&!g[y][x+1]){b.moveTo(x*TS+TS-1,y*TS);b.lineTo(x*TS+TS-1,y*TS+TS);} }
  b.stroke();
}
function say(k,text){ capNar.textContent=k==='nar'?text:capNar.textContent; if(k==='cab')capCab.textContent=text; if(k==='sh')capSh.textContent=text; }
function caps(nar,cab,sh){capNar.textContent=nar||'';capCab.textContent=cab||'';capSh.textContent=sh||'';}
function hud(){ fragEl.textContent='FRAGMENTS '+'◆'.repeat(M.got)+'◇'.repeat(3-M.got)+'  '+M.got+'/3'; }
function blockedForShadow(x,y){
  const e1=M.exitR,e2=M.exitF; if((x===e1.x&&y===e1.y)||(x===e2.x&&y===e2.y)) return true;
  return M.phase==='hunt'&&Math.abs(x-M.start.x)+Math.abs(y-M.start.y)<=TUNE.safeR;
}
function caught(){
  M.caught++; City.add('caught'); M.flash=.75; const c=M.checkpoint;
  Object.assign(M.p,{x:c.x,y:c.y,ax:c.x,ay:c.y,cool:.25}); Object.assign(M.s,{x:M.home.x,y:M.home.y,ax:M.home.x,ay:M.home.y,frozen:TUNE.caughtFrozen,timer:0,sense:'sniff',lost:99,chaseT:0}); M.invul=TUNE.invul;
  caps('The shadow found you. The cabinet sets you back where you were safe. Nothing is lost.','','');
}
function beginLie(){
  M.phase='lie'; M.s.mode='guide'; M.s.frozen=0; M.s.timer=0; banner.textContent='YOU WIN!   EXIT  →'; banner.classList.add('on');
  caps('One of them is lying.','CABINET ▸ Well done! The EXIT is that way →  Do not follow the shadow. It only wants to catch you.','SHADOW ▸ Not that way. The sign is lying. Come with me. I will wait for you.');
  City.note('maze:lie');
}
function falseDoor(){
  M.falseHits++; City.add('falseExit'); M.usedFalse=true; M.glitch=1.6;
  const back=nextStep(M.g,M.p.x,M.p.y,M.start.x,M.start.y); if(back){M.p.x=back[0];M.p.y=back[1];M.p.ax=back[0];M.p.ay=back[1];}
  caps('The door was only paint.','CABINET ▸ ...it was a joke. Try again!','SHADOW ▸ I told you. I am not angry. This way, whenever you are ready.');
}
function completeMaze(){
  M.phase='reward'; M.reward=0; banner.classList.remove('on'); City.set('followedGuide',!M.usedFalse); City.set('fragments',3);
  caps('The cabinet coughs up a torn map.','','');
}
function onEnter(){
  const p=M.p;
  for(const f of M.frags){ if(!f.got&&f.x===p.x&&f.y===p.y){ f.got=true; M.got++; M.checkpoint={x:p.x,y:p.y}; if(M.got===2) cabinetIncident(); if(window.Game&&Game.night) Game.night.log('maze.fragment',{n:M.got}); M.s.frozen=Math.max(M.s.frozen,TUNE.startle); hud(); caps('Fragment '+M.got+' of 3.','',''); if(M.got===3) beginLie(); } }
  if(M.phase==='lie'){
    if(p.x===M.exitF.x&&p.y===M.exitF.y) falseDoor();
    else if(p.x===M.exitR.x&&p.y===M.exitR.y) completeMaze();
  }
}
function tryMove(dir){
  const p=M.p,[dx,dy]=DIRS[dir],nx=p.x+dx,ny=p.y+dy;
  if(nx<0||ny<0||nx>=TW||ny>=TH||M.g[ny][nx]) return;
  const isEx=(nx===M.exitR.x&&ny===M.exitR.y)||(nx===M.exitF.x&&ny===M.exitF.y);
  if(isEx&&M.phase==='hunt'){ if(!M.sealedSaid){M.sealedSaid=true;caps('The door is sealed. Collect all three fragments first.','','');} return; }
  p.x=nx; p.y=ny; p.hx=dx; p.hy=dy; p.cool=TUNE.playerStep; M.moved=true; if(INC.facts&&INC.facts.moves.length<4000) INC.facts.moves.push(Game.night.now()); onEnter();
  if(M.phase==='hunt'&&M.invul<=0&&M.s.x===p.x&&M.s.y===p.y) caught();
}
function huntStep(dt){
  const p=M.p,s=M.s,g=M.g,see=sees(g,s.x,s.y,p.x,p.y,TUNE.seeRange);
  if(see){ if(s.sense!=='chase'&&!M.sawSaid){ M.sawSaid=true; caps('It has seen you. Break its line of sight at a bend.','',''); } s.sense='chase'; s.lx=p.x; s.ly=p.y; s.hx=p.hx; s.hy=p.hy; s.lost=0; }
  else { s.lost+=dt; if(s.sense==='chase') s.sense='track'; if(s.sense==='track'&&s.lost>TUNE.trackFor) s.sense='sniff'; }
  const close=Math.abs(s.x-p.x)+Math.abs(s.y-p.y)<=TUNE.falterNear;
  s.chaseT=(s.sense==='chase'&&close)?s.chaseT+dt:Math.max(0,s.chaseT-dt*2);
  if(s.chaseT>=TUNE.chaseFalter){ s.chaseT=0; s.frozen=TUNE.falter; M.falters=(M.falters||0)+1; return; }        // it falters: your window
  let iv=TUNE.interval[M.got]; if(s.sense==='chase') iv*=TUNE.lungeK; else if(s.sense==='sniff') iv*=TUNE.sniffK;
  s.timer+=dt; if(s.timer<iv) return; s.timer=0;
  let tx=p.x,ty=p.y;
  if(s.sense==='track'){
    /* where you went: the last cell it saw you in, carried on along your heading round the bend */
    tx=s.lx; ty=s.ly; for(let i=0;i<TUNE.predict;i++){ const qx=tx+(s.hx||0),qy=ty+(s.hy||0); if(qx<0||qy<0||qx>=TW||qy>=TH||g[qy][qx]||blockedForShadow(qx,qy)) break; tx=qx; ty=qy; }
    if(s.x===tx&&s.y===ty){ s.sense='sniff'; tx=p.x; ty=p.y; }
  }
  const nx=nextStep(g,s.x,s.y,tx,ty,blockedForShadow); if(nx){ s.x=nx[0]; s.y=nx[1]; }
}
/* ── KIOSK-LIVE-NIGHT-04 · EMPTY CABINET: while you play machine 1, machine 2 (the side housing) plays itself.
 * Triggered 0.6 s after your second fragment: a shadow takes machine 2's controls, then its screen flashes WINNER for 4 s
 * with its winning tune, then the shadow lets go. Every time is the run clock (Game.night.now()); the facts go to the
 * Night Desk only if the win was actually shown. The maze itself is not paused or changed. */
const INC={facts:null,phase:'idle',tShadow:0,tWin:0,tWinEnd:0,tEnd:0};
const m2=document.getElementById('m2Cv'),m2g=m2.getContext('2d');
function cabinetIncident(){
  if(INC.phase!=='idle'||!Game.night) return; const N=Game.night,now=N.now();
  INC.phase='armed'; INC.tShadow=now+.6; INC.tWin=now+1.8; INC.tWinEnd=INC.tWin+4; INC.tEnd=INC.tWinEnd+.6;
  INC.facts={open:INC.open==null?now:INC.open,shadow:[INC.tShadow,INC.tEnd],win:[INC.tWin,INC.tWinEnd],moves:(INC.facts&&INC.facts.moves)||[],fragments:[],end:null};
  N.log('arcade.incident.armed',{shadow:INC.tShadow,win:INC.tWin});
}
function incTick(){
  if(!Game.night||INC.phase==='idle'||INC.phase==='done') return; const N=Game.night,now=N.now();
  if(INC.phase==='armed'&&now>=INC.tShadow){ INC.phase='shadow'; N.log('arcade.shadow.on'); }
  if(INC.phase==='shadow'&&now>=INC.tWin){ INC.phase='win'; N.log('arcade.win.on'); if(window.CityMusic) CityMusic.sfx('win'); }
  if(INC.phase==='win'&&now>=INC.tWinEnd){ INC.phase='after'; N.log('arcade.win.off'); }
  if(INC.phase==='after'&&now>=INC.tEnd){ INC.phase='done'; N.log('arcade.shadow.off'); INC.facts.end=now+4; N.capture('cabinet',INC.facts); }
}
function incClose(){                       // leaving the cabinet mid-incident: keep only what was really shown
  if(!Game.night||INC.phase==='idle'||INC.phase==='done') return; const now=Game.night.now();
  if(INC.phase==='win'||INC.phase==='after'){ INC.facts.win[1]=Math.min(INC.facts.win[1],now); INC.facts.shadow[1]=Math.min(INC.facts.shadow[1],now); INC.facts.end=now+2; INC.phase='done'; Game.night.capture('cabinet',INC.facts); }
  else { INC.phase='idle'; INC.facts.shadow=null; }
}
function drawM2(){
  const g=m2g,N=Game.night,now=N?N.now():0,t=performance.now()/1000,win=INC.phase==='win',sh=INC.phase==='shadow'||INC.phase==='win'||INC.phase==='after';
  g.fillStyle='#0c0814'; g.fillRect(0,0,200,230);
  g.fillStyle='#1a1030'; g.beginPath(); g.moveTo(20,226); g.lineTo(20,40); g.lineTo(36,20); g.lineTo(164,20); g.lineTo(180,40); g.lineTo(180,226); g.closePath(); g.fill();
  g.fillStyle='#e2b24a'; g.fillRect(34,26,132,16); g.fillStyle='#2a1300'; g.font='700 11px "Courier New",monospace'; g.textAlign='center'; g.fillText('MACHINE 2',100,38);
  if(win){ g.fillStyle=Math.floor(t*6)%2?'#ffd24a':'#ff4a8a'; g.fillRect(40,50,120,86); g.fillStyle='#1a0a1a'; g.font='900 20px "Courier New",monospace'; g.fillText('WINNER!',100,100); }
  else { g.fillStyle='#081018'; g.fillRect(40,50,120,86); g.fillStyle='rgba(120,180,255,.55)'; g.font='700 10px "Courier New",monospace'; g.fillText('INSERT COIN',100,96); }
  g.fillStyle='#2a1a40'; g.fillRect(28,150,144,36); g.fillStyle='#c03030'; g.beginPath(); g.arc(70,166,7,0,6.3); g.fill(); g.fillStyle='#e0e040'; g.beginPath(); g.arc(118,170,6,0,6.3); g.fill(); g.beginPath(); g.arc(138,170,6,0,6.3); g.fill();
  if(sh){ g.save(); g.globalAlpha=.88; g.fillStyle='#000'; g.beginPath(); g.ellipse(68+Math.sin(t*9)*5,168,18,10,0,0,6.3); g.fill(); g.beginPath(); g.ellipse(130,166,15,9,0,0,6.3); g.fill(); g.fillRect(60,186,80,40); g.fillStyle='rgba(255,60,60,.8)'; g.fillRect(90,196,5,3); g.fillRect(106,196,5,3); g.restore(); }
  if(win){ g.strokeStyle='rgba(255,220,120,.7)'; g.lineWidth=2; for(let i=1;i<=2;i++){ g.beginPath(); g.arc(100,93,70+i*12+(t*40%12),-.5,.5); g.stroke(); g.beginPath(); g.arc(100,93,70+i*12+(t*40%12),Math.PI-.5,Math.PI+.5); g.stroke(); } }
}
function update(dt){
  incTick(); drawM2();
  if(!M) return; M.t+=dt; const p=M.p,s=M.s;
  if(M.phase==='reward'){ M.reward+=dt; if(M.reward>6) finish(); draw(dt); return; }
  p.cool-=dt; M.invul-=dt; M.flash=Math.max(0,M.flash-dt); M.glitch=Math.max(0,(M.glitch||0)-dt);
  if(p.cool<=0&&stack.length) tryMove(stack[stack.length-1]);
  if(M.phase==='hunt'){
    if(s.frozen>0) s.frozen-=dt;
    else if(M.moved){ huntStep(dt); if(M.invul<=0&&s.x===p.x&&s.y===p.y) caught(); }
  } else if(M.phase==='lie'){
    s.timer+=dt; if(s.timer>=TUNE.guideStep){ const dp=pathLen(M.g,s.x,s.y,p.x,p.y); s.wait=dp<0||dp>TUNE.guideWait; }
    if(!s.wait&&s.timer>=TUNE.guideStep){ s.timer=0; const nx=nextStep(M.g,s.x,s.y,M.exitR.x,M.exitR.y); if(nx&&!(nx[0]===M.exitR.x&&nx[1]===M.exitR.y)){s.x=nx[0];s.y=nx[1];} }
  }
  const k=Math.min(1,dt*16); p.ax+=(p.x-p.ax)*k; p.ay+=(p.y-p.ay)*k; s.ax+=(s.x-s.ax)*Math.min(1,dt*TUNE.smooth); s.ay+=(s.y-s.ay)*Math.min(1,dt*TUNE.smooth);
  draw(dt);
}
function drawExit(e,kind){
  const x=e.x*TS,y=e.y*TS,t=M.t;
  if(kind==='sealed'){ ctx.fillStyle='#10201e'; ctx.fillRect(x,y,TS,TS); ctx.strokeStyle='#3b5a55'; ctx.lineWidth=3; for(let i=-TS;i<TS*2;i+=9){ctx.beginPath();ctx.moveTo(x+i,y+TS);ctx.lineTo(x+i+TS,y);ctx.stroke();} return; }
  if(kind==='false'){ const a=.45+.35*Math.sin(t*9); ctx.fillStyle=`rgba(255,60,60,${a})`; ctx.fillRect(x,y,TS,TS); ctx.fillStyle='#ff6b6b'; ctx.font='700 15px "Courier New",monospace'; ctx.textAlign='right'; ctx.fillText('EXIT ▶',x-6,y+TS/2+5); return; }
  ctx.fillStyle=`rgba(232,200,114,${.14+.05*Math.sin(t*2)})`; ctx.fillRect(x,y,TS,TS); ctx.strokeStyle='rgba(232,200,114,.5)'; ctx.lineWidth=2; ctx.strokeRect(x+3,y+3,TS-6,TS-6);
}
function drawShadow(cx,cy,s){
  const t=M.t;
  if(s.mode==='hunt'){
    const dim=s.frozen>0?.35:1; ctx.save(); ctx.globalAlpha=dim; ctx.shadowColor='#a05cff'; ctx.shadowBlur=12; ctx.fillStyle='#240a30'; ctx.beginPath();
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=13+Math.sin(t*9+i*1.7)*3.2;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py);} ctx.closePath(); ctx.fill();
    ctx.shadowBlur=0; ctx.fillStyle=s.sense==='chase'&&s.frozen<=0?'#ff5a4a':'#fff'; ctx.fillRect(cx-7,cy-4,4,6); ctx.fillRect(cx+3,cy-4,4,6); ctx.restore();
  } else {
    const pulse=1+.12*Math.sin(t*2.4),rg=ctx.createRadialGradient(cx,cy,2,cx,cy,26*pulse);
    rg.addColorStop(0,'rgba(255,230,150,.95)'); rg.addColorStop(.45,'rgba(255,205,110,.45)'); rg.addColorStop(1,'rgba(255,205,110,0)');
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(cx,cy,26*pulse,0,6.28); ctx.fill();
    ctx.fillStyle='#fff6d6'; ctx.beginPath(); ctx.arc(cx,cy,9,0,6.28); ctx.fill();
    ctx.strokeStyle='#8a6a2a'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(cx-3.5,cy-1,2,.2,2.9); ctx.arc(cx+3.5,cy-1,2,.2,2.9); ctx.stroke();
  }
}
function draw(dt){
  const t=M.t,g=M.g; ctx.drawImage(base,0,0);
  drawExit(M.exitR,M.phase==='hunt'?'sealed':'real'); drawExit(M.exitF,M.phase==='hunt'?'sealed':'false');
  if(M.phase==='lie'){ /* gold trail along the true path */
    let x=M.s.x,y=M.s.y; ctx.fillStyle='rgba(255,214,120,.7)';
    for(let i=0;i<9;i++){ const n=nextStep(g,x,y,M.exitR.x,M.exitR.y); if(!n)break; x=n[0];y=n[1]; ctx.beginPath(); ctx.arc(x*TS+TS/2,y*TS+TS/2,3+(i%2),0,6.28); ctx.fill(); }
  }
  for(const f of M.frags){ if(f.got) continue; const cx=f.x*TS+TS/2,cy=f.y*TS+TS/2,w=7+Math.sin(t*4+f.x)*1.5; ctx.save(); ctx.translate(cx,cy); ctx.rotate(Math.PI/4); ctx.shadowColor='#ffd36b'; ctx.shadowBlur=10; ctx.fillStyle='#ffd36b'; ctx.fillRect(-w/2,-w/2,w,w); ctx.restore(); }
  drawShadow(M.s.ax*TS+TS/2,M.s.ay*TS+TS/2,M.s);
  const blink=M.invul>0&&((t*10)|0)%2===0; if(!blink){ ctx.fillStyle='#7ff7e6'; ctx.shadowColor='#2fe9c1'; ctx.shadowBlur=10; ctx.fillRect(M.p.ax*TS+7,M.p.ay*TS+7,TS-14,TS-14); ctx.shadowBlur=0; ctx.fillStyle='#022'; ctx.fillRect(M.p.ax*TS+11,M.p.ay*TS+12,3,4); ctx.fillRect(M.p.ax*TS+TS-14,M.p.ay*TS+12,3,4); }
  if(M.flash>0){ ctx.fillStyle=`rgba(255,255,255,${M.flash*.5})`; ctx.fillRect(0,0,cv.width,cv.height); }
  if(M.phase==='lie'&&(M.glitch>0||Math.sin(t*5)>.93)){ for(let i=0;i<4;i++){ const y=(Math.random()*cv.height)|0,h=6+((Math.random()*20)|0),o=((Math.random()-.5)*(M.glitch>0?40:14))|0; ctx.drawImage(cv,0,y,cv.width,h,o,y,cv.width,h); } }
  if(M.phase==='reward'){
    ctx.fillStyle='rgba(2,10,9,.88)'; ctx.fillRect(0,0,cv.width,cv.height);
    const k=Math.min(1,M.reward*1.2),w=250,h=344; ctx.save(); ctx.translate(cv.width/2-w/2,(cv.height-h)/2+(1-k)*30); ctx.globalAlpha=k; Game.drawMap(ctx,w,h,{}); ctx.restore();
    ctx.fillStyle='#2fe9c1'; ctx.font='600 14px "Courier New",monospace'; ctx.textAlign='center'; ctx.fillText('TORN MAP RECEIVED  ·  press Enter',cv.width/2,cv.height-14); ctx.textAlign='left';
  }
}
function finish(){ if(M.phase!=='reward'||M.finishing) return; M.finishing=true; banner.classList.remove('on'); Game.story.mazeDone(); }
function pressDir(d,on){ const i=stack.indexOf(d); if(i>=0) stack.splice(i,1); if(on) stack.push(d); }

const scr={el,opaque:true,
  open(){ if(Game.night&&INC.open==null){ INC.open=Game.night.now(); INC.facts={moves:[]}; Game.night.log('arcade.machine1',{open:INC.open}); } if(!M) newMaze(); stack.length=0; hud(); if(M.phase==='hunt') caps(M.got?'The shadow is waiting again.':'Collect the three ticket fragments. Keep out of the shadow.','',''); if(!M.shown){M.shown=true;Game.card('STAGE I','The Hallway That Lies');} draw(0); },
  close(){ stack.length=0; incClose(); },
  onKey(e){
    const d=KEYDIR[e.code];
    if(d){ e.preventDefault(); if(!e.repeat) pressDir(d,true); return; }
    if(e.code==='Escape'){ e.preventDefault(); if(M.phase==='reward'){finish();return;} Game.transition(()=>Game.close()); return; }
    if((e.code==='Enter'||e.code==='Space'||e.code==='KeyE')&&M.phase==='reward'){ e.preventDefault(); finish(); }
  },
  update
};
Game.reg('maze',scr);
Game.dbg=Game.dbg||{}; Game.dbg.maze=()=>M; /* read-only handle for the smoke test */
addEventListener('keyup',e=>{ const d=KEYDIR[e.code]; if(d) pressDir(d,false); });
addEventListener('blur',()=>{stack.length=0;});
el.querySelectorAll('#mzDpad button').forEach(b=>{ const d=b.dataset.d; b.addEventListener('pointerdown',e=>{e.preventDefault();pressDir(d,true);}); ['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,()=>pressDir(d,false))); });
el.addEventListener('click',()=>{ if(M&&M.phase==='reward') finish(); });
Game.Maze={state:()=>M,newMaze,reset(){M=null;},isDone:()=>!!(M&&M.finishing),tuning:TUNE,incident:()=>({phase:INC.phase,shadow:INC.tShadow,win:INC.tWin,winEnd:INC.tWinEnd,end:INC.tEnd,moves:INC.facts&&INC.facts.moves?INC.facts.moves.length:0})};
})();
