/* routemap.js: the one parchment map used for the arcade reward and for the journal.
 * Every landmark is drawn from FC.world.POI (real world coordinates); visited / next state comes from Game.route. */
(function(){
'use strict';
const {FC,Game}=window,W=FC.world,P=W.POI,CH=W.CHASM;
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const ORDER=['gate','arcade','bridge','mirror','haunted','desk'];
Game.route={visited:{gate:false,arcade:false,bridge:false,mirror:false,haunted:false,desk:false},goal:'gate',repaired:false,returnSpan:false};
Game.routeOrder=ORDER;
/* world window shown on the map */
const X0=-14,X1=57,Z0=-66,Z1=17;
Game.drawMap=function(c,w,h,o){
  o=o||{}; const R=Game.route,sc=Math.max(.9,w/250),f=n=>Math.round(n*sc);
  c.save();
  const g=c.createLinearGradient(0,0,w,h); g.addColorStop(0,'#d6c498'); g.addColorStop(1,'#b09a6c'); c.fillStyle=g; c.fillRect(0,0,w,h);
  const r=rng(17); for(let i=0;i<420;i++){c.fillStyle=`rgba(${r()<.5?'70,50,30':'255,245,215'},${r()*.09})`;c.fillRect(r()*w,r()*h,1+r()*6,1+r()*2);}
  const ink='#3a2814',red='#8a2a22',green='#2c6a3a';
  c.strokeStyle='rgba(70,50,30,.7)'; c.lineWidth=2.5; c.strokeRect(5,5,w-10,h-10); c.lineWidth=1; c.strokeRect(9,9,w-18,h-18);
  c.font=`700 ${f(14)}px Georgia,serif`; c.fillStyle=ink; c.textAlign='center'; c.fillText('CARNIVAL ROUTE',w/2,f(26));
  /* key at the bottom: one name per stop (six), one per row, never drawn over the map */
  const rowH=f(17),keyH=rowH*ORDER.length+f(30),mapT=f(34),mapB=h-keyH-f(6),aw=w-f(24),ah=mapB-mapT;
  const s=Math.min(aw/(X1-X0),ah/(Z1-Z0)),ox=(w-(X1-X0)*s)/2,oz=mapT+(ah-(Z1-Z0)*s)/2;
  const mx=x=>ox+(x-X0)*s,mz=z=>oz+(Z1-z)*s;
  c.save(); c.beginPath(); c.rect(mx(X0),mz(Z1),(X1-X0)*s,(Z1-Z0)*s); c.clip();
  c.fillStyle='rgba(120,100,62,.18)'; c.fillRect(mx(X0),mz(Z1),(X1-X0)*s,(Z1-Z0)*s);
  /* chasm */
  const cx0=mx(CH.x0),cx1=mx(CH.x1),cz0=mz(CH.z1),cz1=mz(Z0);
  c.fillStyle='rgba(58,40,30,.62)'; c.fillRect(cx0,cz0,cx1-cx0,cz1-cz0);
  c.strokeStyle='rgba(30,18,10,.5)'; c.lineWidth=1; for(let y=cz0;y<cz1;y+=f(7)){ c.beginPath(); c.moveTo(cx0,y); c.lineTo(cx1,y+f(4)); c.stroke(); }
  /* fence line at the gate and the main road */
  c.strokeStyle=ink; c.lineWidth=1.3; c.setLineDash([f(5),f(4)]); c.beginPath(); c.moveTo(mx(X0),mz(0)); c.lineTo(mx(X1),mz(0)); c.stroke(); c.setLineDash([]);
  c.strokeStyle='rgba(70,50,30,.38)'; c.lineWidth=Math.max(5,s*3.6); c.lineCap='round'; c.beginPath(); c.moveTo(mx(0),mz(Z1)); c.lineTo(mx(0),mz(-47)); c.stroke();
  const seg=(pts,st)=>{ c.beginPath(); pts.forEach((p,i)=>i?c.lineTo(mx(p[0]),mz(p[1])):c.moveTo(mx(p[0]),mz(p[1]))); c.strokeStyle=st.col; c.lineWidth=st.w; c.setLineDash(st.dash||[]); c.stroke(); c.setLineDash([]); };
  const done=id=>R.visited[id],lw=Math.max(2,s*.8);
  seg([[0,2],[0,-14.8],[P.arcade.x-1,-14.8]],{col:done('gate')?ink:'rgba(58,40,20,.6)',w:lw,dash:[f(2),f(4)]});
  seg([[0,-14.8],[0,-23.2],[P.bridge.x,-23.2]],{col:done('arcade')?ink:'rgba(58,40,20,.6)',w:lw,dash:[f(2),f(4)]});
  if(R.repaired) seg([[CH.x0-1,-23.2],[22,-21.4],[CH.x1+1,-23.2]],{col:'#9a6a14',w:Math.max(3,s*1.2)}); else seg([[CH.x0-1,-23.2],[CH.x1+1,-23.2]],{col:red,w:Math.max(2.4,s*.9),dash:[f(3),f(4)]});
  seg([[CH.x1+1,-23.2],[P.mirror.x-1.5,-23.2]],{col:R.repaired?ink:'rgba(58,40,20,.5)',w:lw,dash:[f(2),f(4)]});
  seg([[40.5,-23.2],[40.5,P.haunted.z],[P.haunted.x-2,P.haunted.z]],{col:done('mirror')?ink:'rgba(58,40,20,.5)',w:lw,dash:[f(2),f(4)]});
  /* the way back: from the Haunted House path west over the return bridge to The Night Desk */
  seg([[40.5,-52],[CH.x1+1,-52]],{col:done('haunted')?ink:'rgba(58,40,20,.5)',w:lw,dash:[f(2),f(4)]});
  if(R.returnSpan) seg([[CH.x0-1,-52],[22,-52.6],[CH.x1+1,-52]],{col:'#9a6a14',w:Math.max(3,s*1.2)}); else seg([[CH.x0-1,-52],[CH.x1+1,-52]],{col:red,w:Math.max(2.4,s*.9),dash:[f(3),f(4)]});
  seg([[CH.x0-1,-52],[P.desk.x+1.6,-51.4],[P.desk.x,P.desk.z]],{col:R.returnSpan?ink:'rgba(58,40,20,.5)',w:lw,dash:[f(2),f(4)]});
  c.restore();
  /* numbered markers only (names are in the key) */
  const mr=f(9.5);
  ORDER.forEach((id,i)=>{
    const p=P[id],x=mx(p.x),y=mz(p.z),isGoal=R.goal===id,vis=R.visited[id];
    if(isGoal){ const k=.5+.5*Math.sin((o.t||performance.now()/1000)*4); c.strokeStyle='rgba(138,42,34,'+(.5+.4*k)+')'; c.lineWidth=2.5; c.beginPath(); c.arc(x,y,mr+f(3+2*k),0,6.28); c.stroke(); }
    c.fillStyle=vis?green:(isGoal?red:ink); c.beginPath(); c.arc(x,y,mr,0,6.28); c.fill(); c.strokeStyle='#f4e8c8'; c.lineWidth=1.8; c.stroke();
    c.fillStyle='#f8eed2'; c.font=`700 ${f(13)}px Georgia,serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText(String(i+1),x,y+f(.6)); c.textBaseline='alphabetic';
  });
  /* live player marker (journal): a dot, not an arrow */
  if(o.player){ const px=mx(Math.max(X0,Math.min(X1,o.player.x))),pz=mz(Math.max(Z0,Math.min(Z1,o.player.z))); c.fillStyle='#2a62d0'; c.strokeStyle='#fff6dc'; c.lineWidth=2; c.beginPath(); c.arc(px,pz,f(5),0,6.28); c.fill(); c.stroke(); }
  /* the key */
  const kt=h-keyH+f(4); c.strokeStyle='rgba(58,40,20,.45)'; c.lineWidth=1; c.beginPath(); c.moveTo(f(16),kt-f(4)); c.lineTo(w-f(16),kt-f(4)); c.stroke();
  ORDER.forEach((id,i)=>{
    const y=kt+i*rowH+rowH/2,vis=R.visited[id],isGoal=R.goal===id;
    if(isGoal){ c.fillStyle='rgba(138,42,34,.14)'; c.fillRect(f(14),y-rowH/2+1,w-f(28),rowH-2); }
    c.fillStyle=vis?green:(isGoal?red:ink); c.beginPath(); c.arc(f(28),y,f(7.5),0,6.28); c.fill();
    c.fillStyle='#f8eed2'; c.font=`700 ${f(11)}px Georgia,serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText(String(i+1),f(28),y+.5);
    c.textAlign='left'; c.fillStyle=isGoal?red:ink; c.font=`${isGoal?'700':'600'} ${f(13.5)}px Georgia,serif`; c.fillText(P[id].name,f(42),y+.5);
    c.textAlign='right'; c.font=`600 ${f(11.5)}px Georgia,serif`; c.fillStyle=vis?green:(isGoal?red:'rgba(58,40,20,.7)'); c.fillText(vis?'✓ visited':(isGoal?'◉ next':''),w-f(18),y+.5); c.textBaseline='alphabetic';
  });
  c.font=`italic ${f(10.5)}px Georgia,serif`; c.fillStyle='rgba(58,40,20,.85)'; c.textAlign='center'; c.fillText(o.player?'blue dot: you are here':'dashed line: the way on foot',w/2,h-f(13));
  c.restore();
};
})();
