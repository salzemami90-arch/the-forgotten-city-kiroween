/* kit.js: shared procedural materials and props for the cart ride and the House of Mirrors.
 * Everything is generated locally (canvas textures + Three.js primitives). No external assets. */
(function(){
'use strict';
const FC=window.FC,T=FC.THREE,R=FC.renderer;
const Kit=window.Kit={};
const TAU=Math.PI*2;
Kit.rng=function(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
const cnv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
Kit.cnv=cnv;
const ANI=Math.min(8,R.capabilities.getMaxAnisotropy());
Kit.tex=function(c,rx,ry,srgb){const t=new T.CanvasTexture(c);if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=ANI;return t;};
const rgb=(hex,k)=>{k=k===undefined?1:k;const r=Math.min(255,((hex>>16)&255)*k)|0,g=Math.min(255,((hex>>8)&255)*k)|0,b=Math.min(255,(hex&255)*k)|0;return 'rgb('+r+','+g+','+b+')';};
Kit.rgb=rgb;
/* ───────── canvas painters ───────── */
Kit.checkerCanvas=function(c1,c2,seed,o){
  o=o||{}; const S=512,H=S/2,c=cnv(S,S),g=c.getContext('2d'),r=Kit.rng(seed||1);
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const col=(i+j)%2?c1:c2,x=i*H,y=j*H;
    const gr=g.createLinearGradient(x,y,x+H,y+H); gr.addColorStop(0,rgb(col,1.08)); gr.addColorStop(1,rgb(col,.9)); g.fillStyle=gr; g.fillRect(x,y,H,H);
    g.save(); g.beginPath(); g.rect(x,y,H,H); g.clip();
    g.lineWidth=1.2; for(let k=0;k<7;k++){ g.strokeStyle='rgba('+(((i+j)%2)?'255,240,220':'0,0,0')+','+(.05+r()*.06)+')'; g.beginPath(); let px=x+r()*H,py=y+r()*H; g.moveTo(px,py); for(let s=0;s<5;s++){px+=(r()-.4)*50;py+=(r()-.4)*50;g.lineTo(px,py);} g.stroke(); }
    for(let k=0;k<4;k++){ const cx=x+r()*H,cy=y+r()*H,rr=30+r()*60,rg=g.createRadialGradient(cx,cy,0,cx,cy,rr); rg.addColorStop(0,'rgba(255,235,210,'+(.07+r()*.07)+')'); rg.addColorStop(1,'rgba(255,235,210,0)'); g.fillStyle=rg; g.fillRect(x,y,H,H); }
    g.restore();
    if(o.inlay){ g.strokeStyle=rgb(o.inlay,1); g.globalAlpha=.35; g.lineWidth=2; g.strokeRect(x+14,y+14,H-28,H-28); g.globalAlpha=1; }
  }
  for(let k=0;k<2600;k++){ g.fillStyle='rgba('+(r()<.5?'0,0,0':'255,245,230')+','+(.03+r()*.05)+')'; g.fillRect(r()*S,r()*S,1+r()*2,1+r()*2); }
  g.strokeStyle='rgba(255,250,235,.10)'; g.lineWidth=1; for(let k=0;k<40;k++){ const x=r()*S,y=r()*S,a=r()*TAU,l=10+r()*50; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); }
  g.strokeStyle='rgba(20,8,8,.7)'; g.lineWidth=3; g.strokeRect(0,0,S,S); g.beginPath(); g.moveTo(H,0); g.lineTo(H,S); g.moveTo(0,H); g.lineTo(S,H); g.stroke();
  return c;
};
Kit.woodCanvas=function(base,seed,rows){
  const S=512,c=cnv(S,S),g=c.getContext('2d'),r=Kit.rng(seed||3),n=rows||8,ph=S/n;
  for(let p=0;p<n;p++){
    const k=.78+r()*.4; g.fillStyle=rgb(base,k); g.fillRect(0,p*ph,S,ph);
    for(let l=0;l<22;l++){ g.strokeStyle='rgba('+(r()<.5?'30,12,4':'255,210,150')+','+(.05+r()*.08)+')'; g.lineWidth=.6+r()*1.4; const y0=p*ph+r()*ph; g.beginPath(); g.moveTo(0,y0); for(let x=0;x<=S;x+=64) g.lineTo(x,y0+Math.sin(x*.02+l)*2.2); g.stroke(); }
    if(r()<.5){ const kx=r()*S,ky=p*ph+ph*(.3+r()*.4); g.strokeStyle='rgba(30,12,4,.35)'; g.lineWidth=1.5; g.beginPath(); g.ellipse(kx,ky,8,4,0,0,TAU); g.stroke(); g.beginPath(); g.ellipse(kx,ky,14,7,0,0,TAU); g.stroke(); }
    g.fillStyle='rgba(15,5,2,.6)'; g.fillRect(0,p*ph,S,2);
    for(let b=0;b<2;b++){ g.fillStyle='rgba(15,5,2,.45)'; g.fillRect(r()*S,p*ph,2,ph); }
  }
  for(let k=0;k<1400;k++){ g.fillStyle='rgba(0,0,0,'+(.03+r()*.05)+')'; g.fillRect(r()*S,r()*S,1+r()*2,1+r()*2); }
  return c;
};
Kit.velvetCanvas=function(base,seed,wear){
  const W=256,Hh=256,c=cnv(W,Hh),g=c.getContext('2d'),r=Kit.rng(seed||5);
  for(let x=0;x<W;x++){ const t=x/W,f=.5+.5*Math.sin(t*TAU*6+Math.sin(t*TAU*2)*1.4); g.fillStyle=rgb(base,.5+.75*f); g.fillRect(x,0,1,Hh); }
  const vg=g.createLinearGradient(0,0,0,Hh); vg.addColorStop(0,'rgba(0,0,0,.28)'); vg.addColorStop(.4,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.34)'); g.fillStyle=vg; g.fillRect(0,0,W,Hh);
  for(let k=0;k<3500;k++){ g.fillStyle='rgba('+(r()<.5?'255,160,150':'0,0,0')+','+(.02+r()*.05)+')'; g.fillRect(r()*W,r()*Hh,1,1+r()*3); }
  const wn=wear===undefined?.5:wear;
  for(let k=0;k<7;k++){ const cx=r()*W,cy=r()*Hh,rr=16+r()*34,rg=g.createRadialGradient(cx,cy,0,cx,cy,rr); rg.addColorStop(0,'rgba(210,150,140,'+(.13*wn)+')'); rg.addColorStop(1,'rgba(210,150,140,0)'); g.fillStyle=rg; g.fillRect(0,0,W,Hh); }
  return c;
};
Kit.damaskCanvas=function(bg,fg,seed,o){
  o=o||{}; const S=256,c=cnv(S,S),g=c.getContext('2d'),r=Kit.rng(seed||9);
  g.fillStyle=rgb(bg,1); g.fillRect(0,0,S,S);
  for(let x=0;x<S;x+=32){ g.fillStyle=rgb(bg,1.12); g.fillRect(x,0,16,S); }
  g.strokeStyle=rgb(fg,1); g.globalAlpha=.4; g.lineWidth=2;
  for(let i=-1;i<=2;i++){ g.beginPath(); g.moveTo(i*128,0); g.lineTo(i*128+128,128); g.lineTo(i*128,256); g.moveTo(i*128+128,0); g.lineTo(i*128,128); g.lineTo(i*128+128,256); g.stroke(); }
  g.globalAlpha=.5; g.fillStyle=rgb(fg,1);
  for(const [px,py] of [[0,0],[128,0],[0,128],[128,128],[256,0],[256,128],[0,256],[128,256],[256,256]]){ g.beginPath(); g.ellipse(px,py,9,13,0,0,TAU); g.fill(); g.beginPath(); g.ellipse(px,py,15,5,0,0,TAU); g.fill(); }
  for(const [px,py] of [[64,64],[192,64],[64,192],[192,192]]){ g.beginPath(); g.arc(px,py,6,0,TAU); g.fill(); g.lineWidth=1.5; g.beginPath(); g.arc(px,py,14,0,TAU); g.stroke(); }
  g.globalAlpha=1;
  for(let k=0;k<2200;k++){ g.fillStyle='rgba(0,0,0,'+(.03+r()*.05)+')'; g.fillRect(r()*S,r()*S,1+r()*2,1+r()*2); }
  if(o.stains){ for(let k=0;k<5;k++){ const cx=r()*S,cy=r()*S,rr=30+r()*50,rg=g.createRadialGradient(cx,cy,0,cx,cy,rr); rg.addColorStop(0,'rgba(0,0,0,.18)'); rg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S); } }
  return c;
};
Kit.brassCanvas=function(seed){
  const S=256,c=cnv(S,S),g=c.getContext('2d'),r=Kit.rng(seed||11);
  g.fillStyle='#b8924a'; g.fillRect(0,0,S,S);
  for(let k=0;k<40;k++){ const cx=r()*S,cy=r()*S,rr=12+r()*50,rg=g.createRadialGradient(cx,cy,0,cx,cy,rr); const dark=r()<.6; rg.addColorStop(0,dark?'rgba(80,45,10,.28)':'rgba(255,225,150,.2)'); rg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S); }
  for(let k=0;k<1200;k++){ g.fillStyle='rgba(50,25,5,'+(.05+r()*.12)+')'; g.fillRect(r()*S,r()*S,1+r()*2,1+r()*2); }
  for(let k=0;k<60;k++){ g.strokeStyle='rgba(255,235,170,.18)'; g.lineWidth=1; const x=r()*S,y=r()*S; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(r()-.5)*40,y+(r()-.5)*40); g.stroke(); }
  return c;
};
Kit.starCanvas=function(bg,fg){
  const S=256,c=cnv(S,S),g=c.getContext('2d');
  g.fillStyle=rgb(bg,1); g.fillRect(0,0,S,S);
  g.strokeStyle=rgb(fg,1); g.lineWidth=7; g.strokeRect(10,10,S-20,S-20); g.lineWidth=2; g.strokeRect(22,22,S-44,S-44);
  g.fillStyle=rgb(fg,1); g.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5,rr=i%2?42:92; g.lineTo(S/2+Math.cos(a)*rr,S/2+Math.sin(a)*rr); } g.closePath(); g.fill();
  g.strokeStyle=rgb(fg,.8); g.lineWidth=3; g.beginPath(); g.arc(S/2,S/2,108,0,TAU); g.stroke();
  return c;
};
/* glass: faint scratches (alpha) and a diagonal sheen (additive) */
Kit.scratchCanvas=function(seed){
  const S=512,c=cnv(S,S),g=c.getContext('2d'),r=Kit.rng(seed||21);
  g.lineCap='round';
  for(let k=0;k<26;k++){ const x=r()*S,y=r()*S,a=(r()<.6?-.9:.5)+(r()-.5)*.5,l=40+r()*170; g.strokeStyle='rgba(255,255,255,'+(.10+r()*.16)+')'; g.lineWidth=.6+r()*.7; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); }
  for(let k=0;k<5;k++){ const cx=r()*S,cy=r()*S,rr=20+r()*60; g.strokeStyle='rgba(255,255,255,.10)'; g.lineWidth=.8; g.beginPath(); g.arc(cx,cy,rr,r()*TAU,r()*TAU+1.2); g.stroke(); }
  for(let k=0;k<4;k++){ const cx=r()*S,cy=r()*S,rr=60+r()*90,rg=g.createRadialGradient(cx,cy,0,cx,cy,rr); rg.addColorStop(0,'rgba(255,255,255,.06)'); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S); }
  return c;
};
Kit.sheenCanvas=function(){
  const W=256,Hh=256,c=cnv(W,Hh),g=c.getContext('2d');
  g.clearRect(0,0,W,Hh);
  const band=(x,w,a)=>{ const gr=g.createLinearGradient(x-w,0,x+w,0); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(.5,'rgba(255,255,255,'+a+')'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.save(); g.translate(W/2,Hh/2); g.rotate(.5); g.translate(-W/2,-Hh/2); g.fillStyle=gr; g.fillRect(x-w,-120,w*2,Hh+240); g.restore(); };
  band(70,26,.55); band(120,8,.4); band(185,38,.3);
  return c;
};
Kit.glowCanvas=function(){
  const S=64,c=cnv(S,S),g=c.getContext('2d'),gr=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.18,'rgba(255,255,255,.55)'); gr.addColorStop(.5,'rgba(255,255,255,.12)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,S,S); return c;
};
Kit.glowTex=new T.CanvasTexture(Kit.glowCanvas());
/* ───────── environment map (warm bulbs above, cooler fill from the side) ───────── */
Kit.makeEnv=function(warm,cool){
  const sc=new T.Scene(),gc=cnv(4,256),g=gc.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,warm.top); gr.addColorStop(.5,warm.mid); gr.addColorStop(.72,warm.low); gr.addColorStop(1,warm.floor);
  g.fillStyle=gr; g.fillRect(0,0,4,256);
  const tx=new T.CanvasTexture(gc); tx.colorSpace=T.SRGBColorSpace;
  sc.add(new T.Mesh(new T.SphereGeometry(30,24,12),new T.MeshBasicMaterial({map:tx,side:T.BackSide})));
  const bm=(r,g2,b,s,x,y,z)=>{ const m=new T.Mesh(new T.BoxGeometry(s,s*.5,s),new T.MeshBasicMaterial({color:new T.Color().setRGB(r,g2,b)})); m.position.set(x,y,z); sc.add(m); };
  for(let i=0;i<9;i++){ const a=i/9*TAU; bm(5,3.3,1.5,1.6,Math.cos(a)*16,14,Math.sin(a)*16); }
  bm(5,3.6,1.8,4,0,22,0);
  bm(cool.r,cool.g,cool.b,9,-22,6,-6); bm(cool.r*.6,cool.g*.6,cool.b*.6,6,20,2,10);
  const pm=new T.PMREMGenerator(R),t=pm.fromScene(sc,0.025).texture; pm.dispose(); return t;
};
/* ───────── materials ───────── */
Kit.mats=function(){
  const M={},brassMap=Kit.tex(Kit.brassCanvas(11),2,2);
  M.brass=new T.MeshStandardMaterial({color:0xffffff,map:brassMap,metalness:1,roughness:.34,envMapIntensity:1.25});
  M.brassDim=new T.MeshStandardMaterial({color:0xb08a44,map:brassMap,metalness:1,roughness:.5,envMapIntensity:1});
  M.steel=new T.MeshStandardMaterial({color:0x9aa0aa,metalness:.9,roughness:.38,envMapIntensity:1});
  M.iron=new T.MeshStandardMaterial({color:0x2a2630,metalness:.8,roughness:.55});
  M.black=new T.MeshStandardMaterial({color:0x120d12,roughness:.7});
  M.skin=new T.MeshStandardMaterial({color:0xd9a98a,roughness:.7});
  M.bulb=new T.MeshBasicMaterial({color:new T.Color().setRGB(1.9,1.3,.55)});
  M.bulbCool=new T.MeshBasicMaterial({color:new T.Color().setRGB(.9,1.8,2.6)});
  return M;
};
Kit.velvet=function(base,seed,rx,ry,wear){ return new T.MeshStandardMaterial({color:0xffffff,map:Kit.tex(Kit.velvetCanvas(base,seed,wear),rx||1,ry||1),roughness:.95,metalness:0,side:T.DoubleSide}); };
Kit.wood=function(base,seed,rx,ry,rows){ return new T.MeshStandardMaterial({color:0xffffff,map:Kit.tex(Kit.woodCanvas(base,seed,rows),rx||1,ry||1),roughness:.72,metalness:0}); };
/* ───────── glow points (soft halo for bulbs and lamps) ───────── */
Kit.glowPoints=function(pos,size,color,opacity){
  const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const m=new T.PointsMaterial({map:Kit.glowTex,size:size,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:color||0xffc878,opacity:opacity===undefined?.85:opacity});
  const p=new T.Points(geo,m); p.frustumCulled=false; p.renderOrder=20; return p;
};
/* a string of bulbs along a catenary-like curve */
Kit.bulbString=function(a,b,sag,n,mats,cool){
  const g=new T.Group(),geo=new T.SphereGeometry(.055,8,6),im=new T.InstancedMesh(geo,cool?mats.bulbCool:mats.bulb,n+1),m4=new T.Matrix4(),pos=[],pts=[];
  for(let i=0;i<=n;i++){ const t=i/n,p=new T.Vector3().lerpVectors(a,b,t); p.y-=Math.sin(Math.PI*t)*sag; pts.push(p); m4.makeTranslation(p.x,p.y,p.z); im.setMatrixAt(i,m4); pos.push(p.x,p.y,p.z); }
  g.add(im);
  const wire=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x1a1014})); g.add(wire);
  g.add(Kit.glowPoints(pos,.46,cool?0x7ad6ff:0xffb860,.5)); return g;
};
Kit.blob=function(r,op){
  const c=cnv(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(0,0,0,.75)'); gr.addColorStop(.6,'rgba(0,0,0,.28)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64);
  const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:op===undefined?.8:op,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.renderOrder=2; return m;
};
/* ───────── the player: top hat, burgundy coat, brass trim. Faces +Z. ───────── */
Kit.avatar=function(o,mats){
  o=o||{}; const g=new T.Group(),holo=!!o.holo,list=[];
  let coatM,trimM,darkM,skinM,bandM,hm;
  if(holo){ hm=new T.MeshBasicMaterial({color:o.color||0x7ff0ff,transparent:true,opacity:o.opacity||.62,blending:T.AdditiveBlending,depthWrite:false}); coatM=trimM=darkM=skinM=bandM=hm; list.push(hm); }
  else {
    coatM=new T.MeshStandardMaterial({color:o.coat||0x6a1428,roughness:.78,metalness:0});
    trimM=new T.MeshStandardMaterial({color:0xd9a63a,roughness:.35,metalness:1,envMapIntensity:1.2});
    darkM=new T.MeshStandardMaterial({color:0x1a1015,roughness:.6,metalness:.1});
    skinM=new T.MeshStandardMaterial({color:0xd6a384,roughness:.7});
    bandM=new T.MeshStandardMaterial({color:0x8a1c2c,roughness:.7});
    list.push(coatM,trimM,darkM,skinM,bandM);
  }
  const rig=new T.Group(); g.add(rig);
  const mk=(geo,mat,x,y,z,par)=>{ const m=new T.Mesh(geo,mat); m.position.set(x,y,z); (par||rig).add(m); return m; };
  const legs=[];
  for(const sx of [-1,1]){
    const pv=new T.Group(); pv.position.set(sx*.1,.88,0); rig.add(pv);
    mk(new T.CylinderGeometry(.075,.064,.74,10),darkM,0,-.4,0,pv);
    mk(new T.CylinderGeometry(.08,.09,.2,10),darkM,0,-.77,0,pv);
    mk(new T.BoxGeometry(.14,.07,.25),darkM,0,-.86,.06,pv);
    legs.push(pv);
  }
  const prof=[[0,.5],[.27,.5],[.27,.56],[.245,.82],[.2,1.08],[.185,1.27],[.215,1.38],[.14,1.46],[0,1.47]].map(p=>new T.Vector2(p[0],p[1]));
  const coat=mk(new T.LatheGeometry(prof,22),coatM,0,0,0); coat.scale.z=.7;
  const hem=mk(new T.TorusGeometry(.272,.014,6,28),trimM,0,.52,0); hem.rotation.x=Math.PI/2; hem.scale.y=.7;
  const col=mk(new T.TorusGeometry(.135,.02,6,20),trimM,0,1.43,0); col.rotation.x=Math.PI/2; col.scale.y=.75;
  for(let i=0;i<6;i++){ const y=.68+i*.1,rr=(.27-(y-.5)*.09)*.7; mk(new T.SphereGeometry(.014,6,5),trimM,-.04,y,rr+.005); mk(new T.SphereGeometry(.014,6,5),trimM,.04,y,rr+.005); }
  const tail=mk(new T.BoxGeometry(.012,.52,.01),trimM,0,.78,-.2); 
  const arms=[];
  for(const sx of [-1,1]){
    const pv=new T.Group(); pv.position.set(sx*.235,1.36,0); rig.add(pv);
    mk(new T.CylinderGeometry(.052,.045,.56,8),coatM,0,-.29,0,pv);
    mk(new T.TorusGeometry(.05,.011,5,12),trimM,0,-.5,0,pv).rotation.x=Math.PI/2;
    mk(new T.SphereGeometry(.05,8,6),skinM,0,-.62,0,pv);
    mk(new T.SphereGeometry(.062,8,6),trimM,0,.02,0,pv);
    arms.push(pv);
  }
  mk(new T.SphereGeometry(.112,14,10),skinM,0,1.59,0);
  mk(new T.CylinderGeometry(.205,.205,.018,20),darkM,0,1.69,0);
  mk(new T.CylinderGeometry(.122,.135,.25,18),darkM,0,1.82,0);
  mk(new T.CylinderGeometry(.139,.139,.05,18),bandM,0,1.72,0);
  mk(new T.BoxGeometry(.05,.04,.012),trimM,0,1.72,.137);
  if(!holo){ mk(new T.SphereGeometry(.014,6,5),darkM,-.04,1.6,.1); mk(new T.SphereGeometry(.014,6,5),darkM,.04,1.6,.1); }
  const shadow=Kit.blob(.5,.7); shadow.position.y=.012; if(!holo) g.add(shadow);
  const api={group:g,rig,legs,arms,mats:list,shadow,
    walk(phase,amp){ legs[0].rotation.x=Math.sin(phase)*.75*amp; legs[1].rotation.x=-Math.sin(phase)*.75*amp; arms[0].rotation.x=-Math.sin(phase)*.55*amp; arms[1].rotation.x=Math.sin(phase)*.55*amp; rig.position.y=Math.abs(Math.sin(phase))*.035*amp; },
    sit(on){ for(const l of legs) l.rotation.x=on?-1.5:0; },
    setClip(planes){ for(const m of list){ m.clippingPlanes=planes; m.clipShadows=false; m.needsUpdate=true; } }
  };
  return api;
};
/* ───────── ornate brass frame (opening w×h centred at the origin, face toward +Z) ───────── */
Kit.frame=function(w,h,o,M){
  o=o||{}; const g=new T.Group(),t=o.t||.28,d=o.d||.22,style=o.style||'shell';
  const ring=(ow,oh,iw,ih)=>{ const s=new T.Shape(); s.moveTo(-ow/2,-oh/2); s.lineTo(ow/2,-oh/2); s.lineTo(ow/2,oh/2); s.lineTo(-ow/2,oh/2); s.closePath(); const p=new T.Path(); p.moveTo(-iw/2,-ih/2); p.lineTo(-iw/2,ih/2); p.lineTo(iw/2,ih/2); p.lineTo(iw/2,-ih/2); p.closePath(); s.holes.push(p); return s; };
  const ext=(shape,depth,z,bev,mat)=>{ const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:2,steps:1}),mat||M.brass); m.position.z=z; g.add(m); return m; };
  ext(ring(w+2*t,h+2*t,w+.08,h+.08),d*.55,0,.035);
  ext(ring(w+2*t*.6,h+2*t*.6,w,h),d*.55,d*.5,.03);
  /* rope bead along the opening */
  const per=[],step=.1,hw=w/2+.02,hh=h/2+.02;
  for(let x=-hw;x<=hw;x+=step){ per.push([x,-hh],[x,hh]); }
  for(let y=-hh+step;y<hh;y+=step){ per.push([-hw,y],[hw,y]); }
  const beads=new T.InstancedMesh(new T.SphereGeometry(.03,8,6),M.brass,per.length),m4=new T.Matrix4();
  per.forEach((p,i)=>{ m4.makeTranslation(p[0],p[1],d*1.12); beads.setMatrixAt(i,m4); }); g.add(beads);
  /* corner rosettes */
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const cx=sx*(w/2+t*.5),cy=sy*(h/2+t*.5),rg=new T.Group(); rg.position.set(cx,cy,d*1.1);
    const disc=new T.Mesh(new T.CylinderGeometry(t*.62,t*.62,.07,18),M.brass); disc.rotation.x=Math.PI/2; rg.add(disc);
    const tor=new T.Mesh(new T.TorusGeometry(t*.5,.022,6,18),M.brassDim); tor.position.z=.045; rg.add(tor);
    const ctr=new T.Mesh(new T.SphereGeometry(t*.2,10,8),M.brass); ctr.position.z=.06; rg.add(ctr); g.add(rg);
  }
  /* mid-rail ornaments */
  for(const sx of [-1,1]){ const o2=new T.Mesh(new T.SphereGeometry(t*.28,10,8),M.brass); o2.position.set(sx*(w/2+t*.5),0,d*1.05); g.add(o2); }
  const topY=h/2+t;
  if(style==='shell'||style==='scroll'){
    const cw=Math.min(w*.62,2.4),ch=.62+(style==='scroll'?.12:0),s=new T.Shape();
    s.moveTo(-cw/2,0); s.quadraticCurveTo(-cw/2,ch*.55,-cw*.24,ch*.58); s.bezierCurveTo(-cw*.13,ch*.62,-cw*.12,ch*.98,0,ch); s.bezierCurveTo(cw*.12,ch*.98,cw*.13,ch*.62,cw*.24,ch*.58); s.quadraticCurveTo(cw/2,ch*.55,cw/2,0); s.closePath();
    const cr=ext(s,.1,0,.025); cr.position.set(0,topY-.04,0);
    const star=new T.Mesh(new T.CylinderGeometry(.13,.13,.06,16),M.brassDim); star.rotation.x=Math.PI/2; star.position.set(0,topY+ch*.34,.16); g.add(star);
    for(let i=0;i<5;i++){ const a=-.9+i*.45,fn=new T.Mesh(new T.CylinderGeometry(.015,.03,ch*.42,6),M.brass); fn.position.set(Math.sin(a)*.34,topY+ch*.62,.12); fn.rotation.z=-a; g.add(fn); }
  } else if(style==='deco'){
    const n=9,cw=Math.min(w*.7,2.6);
    for(let i=0;i<n;i++){ const k=i/(n-1),hh2=.22+.5*Math.sin(Math.PI*k),b=new T.Mesh(new T.BoxGeometry(cw/n*.7,hh2,.1),M.brass); b.position.set(-cw/2+cw*k,topY+hh2/2-.02,.06); g.add(b); const tip=new T.Mesh(new T.SphereGeometry(cw/n*.35,8,6),M.brass); tip.position.set(b.position.x,topY+hh2-.02,.06); g.add(tip); }
  } else if(style==='arch'){
    const arc=new T.Mesh(new T.TorusGeometry(w*.34,.07,8,28,Math.PI),M.brass); arc.position.set(0,topY-.02,.1); g.add(arc);
    const arc2=new T.Mesh(new T.TorusGeometry(w*.26,.04,8,28,Math.PI),M.brassDim); arc2.position.set(0,topY-.02,.12); g.add(arc2);
    const keystone=new T.Mesh(new T.CylinderGeometry(.16,.16,.08,16),M.brass); keystone.rotation.x=Math.PI/2; keystone.position.set(0,topY+w*.34,.15); g.add(keystone);
  }
  /* feet */
  for(const sx of [-1,1]){ const f=new T.Mesh(new T.BoxGeometry(t*1.5,.16,d*1.3),M.brassDim); f.position.set(sx*(w/2+t*.5),-h/2-t-.04,d*.5); g.add(f); }
  return g;
};
/* ───────── velvet curtain with folds, rod and tassel ───────── */
Kit.curtain=function(w,h,o,M){
  o=o||{}; const g=new T.Group(),seg=Math.max(8,Math.round(w*12)),geo=new T.PlaneGeometry(w,h,seg,6),pos=geo.attributes.position,fr=o.folds||Math.max(3,Math.round(w*3.4));
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i),y=pos.getY(i),u=(x/w+.5),amp=(o.amp||.09)*(1+(.5-y/h)*.5); pos.setZ(i,Math.sin(u*TAU*fr)*amp); }
  geo.computeVertexNormals();
  const mat=o.mat||Kit.velvet(o.color||0x7a1226,o.seed||5,Math.max(1,w/1.4),1,.55);
  const cur=new T.Mesh(geo,mat); g.add(cur);
  const rod=new T.Mesh(new T.CylinderGeometry(.035,.035,w+.3,8),M.brass); rod.rotation.z=Math.PI/2; rod.position.set(0,h/2+.05,.08); g.add(rod);
  for(const sx of [-1,1]){ const f=new T.Mesh(new T.SphereGeometry(.07,8,6),M.brass); f.position.set(sx*(w/2+.15),h/2+.05,.08); g.add(f); }
  if(o.tassel){ const tr=new T.Mesh(new T.CylinderGeometry(.015,.015,.5,5),M.brass); tr.position.set(o.tassel*w*.5,-h*.15,.16); g.add(tr); const tb=new T.Mesh(new T.ConeGeometry(.06,.2,8),M.brass); tb.rotation.x=Math.PI; tb.position.set(o.tassel*w*.5,-h*.15-.34,.16); g.add(tb); }
  g.userData.cloth=cur; return g;
};
/* ───────── faceted rock mass for cliffs ───────── */
Kit.rock=function(w,h,d,seed,c1,c2,seg){
  const r=Kit.rng(seed),s=seg||4,geo=new T.BoxGeometry(w,h,d,Math.max(1,Math.round(w/s)),Math.max(1,Math.round(h/s)),Math.max(1,Math.round(d/s))),p=geo.attributes.position,cols=[],a=new T.Color(c1),b=new T.Color(c2),tmp=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),top=y>=h/2-.01,side=(Math.abs(x)>=w/2-.01||Math.abs(z)>=d/2-.01);
    const j=top?0:(side?1:.1),band=Math.sin(y*.9+seed)*.5+Math.sin(y*.37)*.5;
    p.setXYZ(i,x+(side&&!top?(r()-.5)*s*.55*(Math.abs(x)>=w/2-.01?1:0):0)+0,y+(top?0:(r()-.5)*s*.3*j),z+(side&&!top?(r()-.5)*s*.55*(Math.abs(z)>=d/2-.01?1:0):0));
    const k=Math.max(0,Math.min(1,(y/h)+.5)); tmp.copy(b).lerp(a,Math.pow(k,.8)); tmp.multiplyScalar(.82+r()*.22+band*.08); cols.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3)); geo.computeVertexNormals();
  return new T.Mesh(geo.toNonIndexed(),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,metalness:0}));
};
/* ───────── fixed-step key tracking that cannot go stale ───────── */
Kit.keyTracker=function(){
  const k={down:{},clear(){ this.down={}; }};
  const up=e=>{ delete k.down[e.code]; };
  addEventListener('keyup',up); addEventListener('blur',()=>k.clear()); document.addEventListener('visibilitychange',()=>k.clear());
  return k;
};
})();
