(function(){
'use strict';
const $=id=>document.getElementById(id);
if(typeof THREE==='undefined'){ $('fatal').style.display='flex'; return; }

/* ───────────────────────── أدوات عامة ───────────────────────── */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const RND=rng(20251117);
const rr=(a,b)=>a+(b-a)*RND();

/* ───────────────────────── المُصيِّر والمشهد ───────────────────────── */
let renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});
}catch(e){ $('fatal').style.display='flex'; return; }
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

const scene=new THREE.Scene();
const FOG=0x171e2b;
scene.fog=new THREE.FogExp2(FOG,0.0118);
scene.background=new THREE.Color(FOG);
const camera=new THREE.PerspectiveCamera(68,1,0.1,420);
camera.rotation.order='YXZ';

/* حد الحمل على الماك: دقة الشاشة ≤1.5 وسقف للبكسلات الكلية */
const MAX_PIXELS=2.4e6;
function fit(){
  const w=window.innerWidth,h=window.innerHeight;
  let pr=Math.min(window.devicePixelRatio||1,1.5);
  if(w*h*pr*pr>MAX_PIXELS) pr=Math.sqrt(MAX_PIXELS/(w*h));
  renderer.setPixelRatio(pr);
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
}
window.addEventListener('resize',fit); fit();

/* ───────────────────────── تكستشرات إجرائية ───────────────────────── */
const MAXA=Math.min(8,renderer.capabilities.getMaxAnisotropy());
function canvasTex(w,h,paint,o){
  o=o||{};
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  paint(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
  if(o.repeat) t.repeat.set(o.repeat[0],o.repeat[1]);
  t.colorSpace=o.linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
  t.anisotropy=MAXA;
  return t;
}
function withRepeat(tex,x,y){const t=tex.clone();t.needsUpdate=true;t.repeat.set(x,y);return t;}

const T={};
T.cobble=canvasTex(512,512,(g,w,h)=>{
  const r=rng(7); g.fillStyle='#3d3c3a'; g.fillRect(0,0,w,h);
  const pw=64,ph=32;
  for(let row=0;row<h/ph;row++){
    const off=(row%2)*pw/2;
    for(let col=-1;col<=w/pw;col++){
      const x=col*pw+off,y=row*ph, s=138+r()*52;
      const warm=r()*10;
      g.fillStyle=`rgb(${s+warm|0},${s-3+warm*.6|0},${s-14|0})`;
      g.fillRect(x+2,y+2,pw-4,ph-4);
      g.fillStyle=`rgba(255,255,255,${r()*.06})`; g.fillRect(x+2,y+2,pw-4,3);
      g.fillStyle=`rgba(0,0,0,${r()*.12})`; g.fillRect(x+2,y+ph-6,pw-4,4);
    }
  }
  for(let i=0;i<46;i++){
    const x=r()*w,y=r()*h,rad=20+r()*60;
    for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
      const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,rad);
      gr.addColorStop(0,'rgba(70,95,55,.20)');gr.addColorStop(1,'rgba(70,95,55,0)');
      g.fillStyle=gr; g.fillRect(x+dx-rad,y+dy-rad,rad*2,rad*2);
    }
  }
},{repeat:[3.5,35]});
T.brick=canvasTex(256,256,(g,w,h)=>{
  const r=rng(11); g.fillStyle='#b9ad99'; g.fillRect(0,0,w,h);
  const bw=32,bh=16;
  for(let row=0;row<h/bh;row++){
    const off=(row%2)*bw/2;
    for(let col=-1;col<=w/bw;col++){
      const x=col*bw+off,y=row*bh;
      g.fillStyle=`rgb(${128+r()*38|0},${66+r()*20|0},${50+r()*16|0})`;
      g.fillRect(x+1.5,y+1.5,bw-3,bh-3);
      g.fillStyle=`rgba(0,0,0,${r()*.18})`; g.fillRect(x+1.5,y+bh-5,bw-3,3.5);
    }
  }
});
T.wood=canvasTex(256,256,(g,w,h)=>{
  const r=rng(3); g.fillStyle='#bdb0a0'; g.fillRect(0,0,w,h);
  const pw=32;
  for(let i=0;i<w/pw;i++){
    const s=170+r()*50; g.fillStyle=`rgb(${s|0},${s-8|0},${s-22|0})`; g.fillRect(i*pw+1,0,pw-2,h);
    g.strokeStyle='rgba(60,40,25,.28)'; g.lineWidth=1;
    for(let k=0;k<7;k++){const x=i*pw+4+r()*(pw-8);g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+3,h*.3,x-3,h*.6,x+2,h);g.stroke();}
    g.fillStyle='rgba(0,0,0,.45)'; g.fillRect(i*pw,0,2,h);
  }
});
T.grass=canvasTex(256,256,(g,w,h)=>{
  const r=rng(21); g.fillStyle='#2a312d'; g.fillRect(0,0,w,h);
  for(let i=0;i<1400;i++){
    const s=r(); g.fillStyle=s<.5?`rgba(60,74,60,${.15+r()*.2})`:`rgba(18,28,24,${.2+r()*.2})`;
    g.fillRect(r()*w,r()*h,1+r()*3,2+r()*6);
  }
});
T.leaf=canvasTex(256,256,(g,w,h)=>{
  const r=rng(31); g.fillStyle='#a2a2a2'; g.fillRect(0,0,w,h);
  for(let i=0;i<2400;i++){const v=60+r()*195|0;g.fillStyle=`rgba(${v},${v},${v},.55)`;g.save();g.translate(r()*w,r()*h);g.rotate(r()*6.28);g.beginPath();g.ellipse(0,0,1.5+r()*4,.8+r()*2,0,0,6.28);g.fill();g.restore();}
});
T.glow=canvasTex(64,64,(g)=>{
  const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.22,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,64,64);
},{clamp:true});
function stripeTex(c1,c2,n){
  return canvasTex(256,64,(g,w,h)=>{
    const r=rng(9),sw=w/n;
    for(let i=0;i<n;i++){g.fillStyle=i%2?c2:c1;g.fillRect(i*sw,0,sw+1,h);}
    for(let i=0;i<500;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},${r()*.07})`;g.fillRect(r()*w,r()*h,2+r()*8,1+r()*3);}
  });
}
function signTex(text,o){
  o=o||{}; const w=o.w||1024,h=o.h||180;
  return canvasTex(w,h,(g)=>{
    g.fillStyle=o.bg||'#14100d'; g.fillRect(0,0,w,h);
    g.strokeStyle=o.border||'#c9a24a'; g.lineWidth=7; g.strokeRect(10,10,w-20,h-20);
    g.lineWidth=2; g.strokeRect(24,24,w-48,h-48);
    let size=o.size||70; g.textAlign='center'; g.textBaseline='middle';
    do{ g.font=`600 ${size}px Georgia,"Times New Roman",serif`; size-=2; }while(g.measureText(text).width>w-130&&size>20);
    if('letterSpacing' in g) g.letterSpacing='4px';
    g.fillStyle=o.fg||'#ecd18e'; g.shadowColor='rgba(255,200,90,.45)'; g.shadowBlur=14;
    g.fillText(text,w/2,o.sub?h*.43:h/2+3);
    if(o.sub){ g.shadowBlur=0; g.font='500 26px Georgia,serif'; if('letterSpacing' in g) g.letterSpacing='6px'; g.fillStyle='#b99a5c'; g.fillText(o.sub,w/2,h*.75); }
  },{clamp:true});
}
T.poster=canvasTex(256,360,(g,w,h)=>{
  g.fillStyle='#e6dcc3'; g.fillRect(0,0,w,h);
  g.strokeStyle='#31575c'; g.lineWidth=6; g.strokeRect(8,8,w-16,h-16);
  g.translate(w/2,150); g.strokeStyle='#31575c'; g.lineWidth=5;
  g.beginPath(); g.arc(0,0,70,0,Math.PI*2); g.stroke(); g.beginPath(); g.arc(0,0,22,0,Math.PI*2); g.stroke();
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*70,Math.sin(a)*70);g.stroke();}
  g.setTransform(1,0,0,1,0,0); g.fillStyle='#7a2a2e'; g.textAlign='center'; g.font='700 26px Georgia,serif';
  g.fillText('LIVE MORE',w/2,278); g.fillText('WONDER',w/2,312);
},{clamp:true});
/* ───────────────────────── مواد وأدوات مجسمات ───────────────────────── */
const MCACHE={};
const M=(color,o)=>{o=o||{};
  const key=o.unique?null:[color,o.r,o.m,o.map?o.map.uuid:'',o.e,o.ei,o.t,o.op,o.side].join('|');
  if(key&&MCACHE[key]) return MCACHE[key];
  const m=new THREE.MeshStandardMaterial({color,roughness:o.r!==undefined?o.r:.8,metalness:o.m!==undefined?o.m:.05,
    map:o.map||null,emissive:o.e||0x000000,emissiveIntensity:o.ei||0,transparent:!!o.t,opacity:o.op!==undefined?o.op:1,side:o.side||THREE.FrontSide});
  if(key) MCACHE[key]=m; return m;};
function signMat(tex,ei){return new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:ei});}
function mk(geo,mat,p,parent,o){
  o=o||{}; const m=new THREE.Mesh(geo,mat);
  if(p) m.position.set(p[0],p[1],p[2]);
  m.castShadow=!!o.cast; m.receiveShadow=o.recv!==false;
  (parent||scene).add(m); return m;
}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(a,b,h,s)=>new THREE.CylinderGeometry(a,b,h,s||12);
const sph=(r,a,b)=>new THREE.SphereGeometry(r,a||16,b||12);

const MAT={
  iron:  M(0x1b1d24,{r:.5,m:.55}),
  ironLt:M(0x2a2d36,{r:.5,m:.5}),
  gold:  M(0xa4883f,{r:.42,m:.7}),
  goldDim:M(0x6e5a2e,{r:.5,m:.65}),
  cream: M(0xdcd4bf,{r:.85}),
  stone: M(0xb9b09b,{r:.9}),
  dark:  M(0x0c0c10,{r:.5,m:.2}),
  leaf:  M(0x2f5a3a,{r:.9}),
  bulb:  M(0xffe8bd,{r:.4,e:0xffc77a,ei:2.2}),
  bulbOff:M(0x7c7466,{r:.5,e:0x3a3428,ei:.12}),
  glass: M(0xffe2ac,{r:.4,e:0xffb45a,ei:2.4}),
};
const brickCache={};
function brickMat(w,h){
  const k=w.toFixed(1)+'x'+h.toFixed(1);
  if(!brickCache[k]) brickCache[k]=M(0xcdc0b8,{r:.9,map:withRepeat(T.brick,w/1.92,h/1.2)});
  return brickCache[k];
}
const INST=new THREE.Object3D();

/* ───────────────────────── إضاءة أساسية ───────────────────────── */
const hemi=new THREE.HemisphereLight(0x7a869e,0x26272e,1.18); scene.add(hemi);
const moonL=new THREE.DirectionalLight(0xa4b2cc,1.75);
moonL.castShadow=true;
moonL.shadow.mapSize.set(1536,1536);
moonL.shadow.camera.left=-30; moonL.shadow.camera.right=30; moonL.shadow.camera.top=30; moonL.shadow.camera.bottom=-30;
moonL.shadow.camera.near=1; moonL.shadow.camera.far=120; moonL.shadow.bias=-0.0006; moonL.shadow.normalBias=0.04;
scene.add(moonL); scene.add(moonL.target);

const flick=[];   // {light, base, ph}
const glows=[];   // {s, base, ph}
function glow(parent,x,y,z,color,size,op,flickers){
  const m=new THREE.SpriteMaterial({map:T.glow,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});
  const s=new THREE.Sprite(m); s.position.set(x,y,z); s.scale.set(size,size,1); parent.add(s);
  const rec={s,base:op,ph:Math.random()*6.28,fl:!!flickers}; glows.push(rec); return rec;
}
function pointLight(x,y,z,color,intensity,dist,flickers){
  const l=new THREE.PointLight(color,intensity,dist,2); l.position.set(x,y,z); scene.add(l);
  if(flickers) flick.push({light:l,base:intensity,ph:Math.random()*6.28});
  return l;
}

/* ───────────────────────── سماء وقمر ونجوم وبيئة ───────────────────────── */
const skyTex=canvasTex(16,512,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#050811');gr.addColorStop(.26,'#0b1222');gr.addColorStop(.44,'#192439');
  gr.addColorStop(.5,'#27324a');gr.addColorStop(.53,'#131a28');gr.addColorStop(1,'#090c14');
  g.fillStyle=gr; g.fillRect(0,0,w,h);
},{clamp:true});
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false}));
sky.renderOrder=-10; scene.add(sky);

(function stars(){
  const r=rng(77),n=650,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const th=r()*Math.PI*2, ph=Math.acos(.06+r()*.94), R=280;
    pos[i*3]=R*Math.sin(ph)*Math.cos(th); pos[i*3+1]=R*Math.cos(ph); pos[i*3+2]=R*Math.sin(ph)*Math.sin(th);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xdfe6ff,size:1.7,sizeAttenuation:false,fog:false,transparent:true,opacity:.55,depthWrite:false}));
  p.renderOrder=-9; scene.add(p);
})();
const moonTex=canvasTex(256,256,(g,w,h)=>{
  let gr=g.createRadialGradient(128,128,40,128,128,128);
  gr.addColorStop(0,'rgba(170,180,200,.10)');gr.addColorStop(1,'rgba(170,180,200,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h);
  g.fillStyle='#aeb5c1'; g.beginPath(); g.arc(128,128,40,0,Math.PI*2); g.fill();
  const r=rng(4); g.fillStyle='rgba(95,105,125,.5)';
  for(let i=0;i<9;i++){g.beginPath();g.arc(112+r()*34,112+r()*34,3+r()*9,0,Math.PI*2);g.fill();}
},{clamp:true});
const moonSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,fog:false,depthWrite:false,transparent:true,opacity:.9}));
moonSprite.position.set(-95,78,-170); moonSprite.scale.set(62,62,1); moonSprite.renderOrder=-8; scene.add(moonSprite);

try{ /* انعكاسات خفيفة للمعادن والبرك من السماء (تُحسب مرة واحدة) */
  const envScene=new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide})));
  const warm=new THREE.Mesh(new THREE.SphereGeometry(6,12,8),new THREE.MeshBasicMaterial({color:0xffb86a})); warm.position.set(0,6,-30); envScene.add(warm);
  const mn=new THREE.Mesh(new THREE.SphereGeometry(5,12,8),new THREE.MeshBasicMaterial({color:0xcfdcff})); mn.position.set(-30,30,-30); envScene.add(mn);
  const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(envScene,0.03).texture; pm.dispose();
}catch(e){ console.warn('env map skipped',e); }

/* ───────────────────────── التصادم ───────────────────────── */
const BOXES=[],CIRCLES=[];
const BOUNDS={x0:-29,x1:58,z0:-82,z1:24};
/* walkable carnival map: the real positions every system (map, top label, journal) reads */
const CHASM={x0:17,x1:27,z0:-82,z1:-1.5,depth:26};
const POI={
  gate:{id:'gate',name:'The Gate',x:0,z:0},
  arcade:{id:'arcade',name:'The Arcade',x:7.55,z:-14.8},
  bridge:{id:'bridge',name:'Broken Bridge',x:15.4,z:-23.2},
  mirror:{id:'mirror',name:'The Mirror House',x:46.5,z:-23.2},
  haunted:{id:'haunted',name:'The Haunted House',x:47.6,z:-60},
  /* DESK-MEMORY-SPAN-07: The Night Desk stands on the original Memory Room site (MEMR centre -10,-53.2); this is its counter / door */
  desk:{id:'desk',name:'The Night Desk',x:-10,z:-51.2}
};
const PR=0.36;
function addBox(cx,cz,w,d){const b={x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,on:true};BOXES.push(b);return b;}
function addCircle(x,z,r){CIRCLES.push({x,z,r});}
function resolve(p){
  for(let it=0;it<3;it++){
    for(const b of BOXES){
      if(!b.on) continue;
      const qx=clamp(p.x,b.x0,b.x1),qz=clamp(p.z,b.z0,b.z1);
      const dx=p.x-qx,dz=p.z-qz,d2=dx*dx+dz*dz;
      if(d2<PR*PR){
        if(d2>1e-8){const d=Math.sqrt(d2);p.x=qx+dx/d*PR;p.z=qz+dz/d*PR;}
        else{const l=p.x-b.x0,r=b.x1-p.x,t=p.z-b.z0,bt=b.z1-p.z,m=Math.min(l,r,t,bt);
          if(m===l)p.x=b.x0-PR;else if(m===r)p.x=b.x1+PR;else if(m===t)p.z=b.z0-PR;else p.z=b.z1+PR;}
      }
    }
    for(const c of CIRCLES){
      const dx=p.x-c.x,dz=p.z-c.z,rad=c.r+PR,d2=dx*dx+dz*dz;
      if(d2<rad*rad){const d=Math.sqrt(d2)||1e-4;p.x=c.x+dx/d*rad;p.z=c.z+dz/d*rad;}
    }
    p.x=clamp(p.x,BOUNDS.x0,BOUNDS.x1); p.z=clamp(p.z,BOUNDS.z0,BOUNDS.z1);
  }
}

/* ───────────────────────── الأرض والطريق المرصوف ───────────────────────── */
const groundShape=new THREE.Shape(); groundShape.moveTo(-260,-260); groundShape.lineTo(260,-260); groundShape.lineTo(260,260); groundShape.lineTo(-260,260); groundShape.closePath();
{const hp=new THREE.Path(); hp.moveTo(CHASM.x0,-CHASM.z0); hp.lineTo(CHASM.x0,-CHASM.z1); hp.lineTo(CHASM.x1,-CHASM.z1); hp.lineTo(CHASM.x1,-CHASM.z0); hp.closePath(); groundShape.holes.push(hp);}
const groundGeo=new THREE.ShapeGeometry(groundShape);
{const p=groundGeo.attributes.position,uv=groundGeo.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)+260)/520,(p.getY(i)+260)/520);}
const ground=mk(groundGeo,M(0xffffff,{r:1,map:withRepeat(T.grass,130,130)}),[0,-0.03,0]);
ground.rotation.x=-Math.PI/2;
const path=mk(new THREE.PlaneGeometry(7,72),M(0xb9b1a8,{r:.6,m:.02,map:T.cobble}),[0,0,-12]);
path.rotation.x=-Math.PI/2;
[-3.78,3.78].forEach(x=>{ mk(box(.42,.17,72),M(0xb5ad9b,{r:.85}),[x,.085,-12],null,{cast:false}); });
/* برك مياه تعكس الضوء */
const puddleMat=new THREE.MeshStandardMaterial({color:0x4a5f8c,roughness:.06,metalness:.25,transparent:true,opacity:.42,polygonOffset:true,polygonOffsetFactor:-2});
[[1.3,10.5,.8,.5],[-1.7,13.5,.6,.4],[.6,4.6,.5,.35],[-1.2,-9,.7,.45],[1.5,-24,.8,.5]].forEach(([x,z,sx,sz])=>{
  const m=mk(new THREE.CircleGeometry(1,28),puddleMat,[x,.012,z]); m.rotation.x=-Math.PI/2; m.scale.set(sx,sz*1.4,1);
});

/* ───────────────────────── السور + البوابة ───────────────────────── */
const barGeo=cyl(.02,.02,1,6), tipGeo=new THREE.ConeGeometry(.045,.26,6);
function ironFence(side){
  const x0=5.45,x1=side>0?58.2:30.2,len=x1-x0,cx=side*(x0+x1)/2;
  mk(box(len,.85,.5),brickMat(len,.85),[cx,.425,0],null,{cast:true});
  mk(box(len,.1,.64),MAT.cream,[cx,.9,0]);
  const n=Math.floor(len/.2);
  const bars=new THREE.InstancedMesh(barGeo,MAT.iron,n), tips=new THREE.InstancedMesh(tipGeo,MAT.gold,n);
  for(let i=0;i<n;i++){
    const x=side*(x0+.1+i*.2);
    INST.position.set(x,.95+.65,0); INST.scale.set(1,1.3,1); INST.updateMatrix(); bars.setMatrixAt(i,INST.matrix);
    INST.position.set(x,.95+1.3+.12,0); INST.scale.set(1,1,1); INST.updateMatrix(); tips.setMatrixAt(i,INST.matrix);
  }
  scene.add(bars,tips);
  [1.15,2.0].forEach(y=>mk(box(len,.05,.05),MAT.iron,[cx,y,0]));
  for(let px=x0+1.2;px<x1;px+=4.2){
    const x=side*px;
    mk(box(.62,2.2,.62),brickMat(.62,2.2),[x,1.1,0],null,{cast:true});
    mk(box(.8,.14,.8),MAT.cream,[x,2.27,0]);
    mk(sph(.17,10,8),MAT.cream,[x,2.5,0]);
  }
  addBox(cx,0,len+.6,.62);
}
ironFence(-1); ironFence(1);

/* أعمدة البوابة */
const lanterns=[];
function lantern(parent,x,y,z,withGlow){
  const g=new THREE.Group(); g.position.set(x,y,z); parent.add(g);
  mk(new THREE.ConeGeometry(.2,.17,4),MAT.iron,[0,.27,0],g).rotation.y=Math.PI/4;
  mk(box(.24,.04,.24),MAT.iron,[0,.19,0],g); mk(box(.2,.3,.2),MAT.glass,[0,0,0],g,{recv:false});
  mk(box(.26,.04,.26),MAT.iron,[0,-.17,0],g);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>mk(box(.025,.34,.025),MAT.iron,[a*.115,0,b*.115],g));
  if(withGlow!==false) lanterns.push(glow(g,0,0,0,0xffb560,1.55,.6,true));
  return g;
}
function vine(x,z,h0,h1,side){
  const pts=[],n=10;
  for(let i=0;i<=n;i++){const t=i/n;pts.push(new THREE.Vector3(x+side*(.05+Math.sin(t*9)*.07),lerp(h0,h1,t),z+Math.cos(t*9)*.06));}
  const curve=new THREE.CatmullRomCurve3(pts);
  mk(new THREE.TubeGeometry(curve,40,.035,5),M(0x2a3326,{r:.95}),null,null);
  const nl=36,leaves=new THREE.InstancedMesh(sph(.11,6,5),M(0x3e5236,{r:.95}),nl);
  for(let i=0;i<nl;i++){const p=curve.getPoint(i/(nl-1));
    INST.position.set(p.x+rr(-.12,.12),p.y,p.z+rr(0,.12)); INST.rotation.set(rr(0,3),rr(0,3),rr(0,3)); INST.scale.set(1,.6,.35); INST.updateMatrix(); leaves.setMatrixAt(i,INST.matrix);}
  INST.rotation.set(0,0,0); INST.scale.set(1,1,1); scene.add(leaves);
}
function pillar(x){
  const g=new THREE.Group(); g.position.set(x,0,0); scene.add(g);
  mk(box(2.1,.45,2.1),MAT.stone,[0,.225,0],g,{cast:true});
  mk(box(1.65,5.2,1.65),brickMat(1.65,5.2),[0,3.05,0],g,{cast:true});
  mk(box(1.9,.18,1.9),MAT.cream,[0,5.7,0],g);
  mk(box(2.1,.34,2.1),MAT.cream,[0,5.94,0],g,{cast:true});
  mk(box(1.5,.22,1.5),MAT.stone,[0,6.22,0],g);
  mk(sph(.44,18,14),M(0xfff0d0,{r:.35,e:0xffd9a0,ei:1.1}),[0,6.75,0],g);
  glow(g,0,6.75,0,0xffd9a0,1.7,.32,false);
  const sgn=Math.sign(x);
  lantern(g,-sgn*.55,3.4,.98+.2);
  mk(box(.05,.05,.35),MAT.iron,[-sgn*.55,3.72,.98+.02],g);
  addBox(x,0,2.1,2.1);
}
pillar(-4.4); pillar(4.4);
vine(-3.6,.9,.4,5.1,-1); vine(3.6,.9,.4,4.8,1);

/* القوس واللافتة */
const archBulbMat=M(0xffe8bd,{r:.4,e:0xffc77a,ei:1.0,unique:true});
const archGlows=[];
(function arch(){
  const pts=[]; for(let i=0;i<=48;i++){const a=Math.PI-i/48*Math.PI;pts.push(new THREE.Vector3(Math.cos(a)*3.7,5.95+Math.sin(a)*1.95,0));}
  const curve=new THREE.CatmullRomCurve3(pts);
  mk(new THREE.TubeGeometry(curve,96,.13,8),M(0x201c19,{r:.4,m:.6}),null,null,{cast:true});
  const inner=pts.map(p=>new THREE.Vector3(p.x*.95,5.95+(p.y-5.95)*.9,0));
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inner),96,.05),MAT.gold);
  const nb=26, bulbs=new THREE.InstancedMesh(sph(.075,8,6),archBulbMat,nb);
  for(let i=0;i<nb;i++){
    const p=curve.getPoint(i/(nb-1)); INST.position.set(p.x,p.y,.17); INST.scale.set(1,1,1); INST.updateMatrix(); bulbs.setMatrixAt(i,INST.matrix);
    if(i%2===0) archGlows.push(glow(scene,p.x,p.y,.25,0xffc27a,.8,.3,false));
  }
  scene.add(bulbs);
  [-2.3,2.3].forEach(x=>mk(cyl(.025,.025,.75,6),MAT.goldDim,[x,7.1,.02]));
  mk(box(5.5,1.08,.14),M(0x14100d,{r:.5,m:.3}),[0,6.2,0],null,{cast:true});
  mk(new THREE.PlaneGeometry(5.3,.92),signMat(signTex('THE FORGOTTEN CITY',{sub:'ADMISSION · ONE MEMORY PER GUEST',size:84}),.5),[0,6.2,.085]);
  /* لوحة تحمل الأرجوز */
  mk(box(1.3,.14,.5),MAT.gold,[0,7.93,0]);
})();

/* مصراعا البوابة الحديدية (يدوران حول مفصلات عند الأعمدة) */
const gate={state:'closed',angle:0,target:1.78,boxOn:null,leaves:[],pick:null};
function topCurve(xw){return 4.5+.62*(1-Math.pow(xw/3.55,2));}
function leaf(side){
  const pivot=new THREE.Group(); pivot.position.set(side*3.55,0,0); pivot.userData.dynamic=true; scene.add(pivot);
  const ext=-side, n=20, span=3.42;
  const bars=new THREE.InstancedMesh(barGeo,MAT.iron,n), tips=new THREE.InstancedMesh(tipGeo,MAT.gold,n);
  for(let i=0;i<n;i++){
    const u=.08+i*(span-.08)/(n-1), lx=ext*u, xw=Math.abs(side*3.55+lx), top=topCurve(xw);
    INST.position.set(lx,(top-.05)/2+.05,0); INST.scale.set(1,top-.1,1); INST.updateMatrix(); bars.setMatrixAt(i,INST.matrix);
    INST.position.set(lx,top+.1,0); INST.scale.set(1,1,1); INST.updateMatrix(); tips.setMatrixAt(i,INST.matrix);
  }
  pivot.add(bars,tips);
  [.3,2.4].forEach(y=>mk(box(3.5,.07,.07),MAT.iron,[ext*1.76,y,0],pivot,{cast:true}));
  const rp=[]; for(let u=0;u<=3.5;u+=.35){rp.push(new THREE.Vector3(ext*u,topCurve(Math.abs(side*3.55+ext*u))-.5,0));}
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp),24,.035,6),MAT.iron,null,pivot);
  const rings=new THREE.InstancedMesh(new THREE.TorusGeometry(.13,.018,6,16),MAT.gold,8);
  for(let i=0;i<8;i++){INST.position.set(ext*(.3+i*.43),1.3,0);INST.scale.set(1,1,1);INST.updateMatrix();rings.setMatrixAt(i,INST.matrix);}
  pivot.add(rings);
  mk(box(.12,5,.12),MAT.iron,[0,2.55,0],pivot);
  mk(sph(.1,8,6),MAT.gold,[0,5.12,0],pivot);
  if(side===-1) mk(new THREE.TorusGeometry(.3,.04,8,20),MAT.gold,[ext*3.4,2.5,.07],pivot);
  gate.leaves.push({pivot,side});
  return pivot;
}
leaf(-1); leaf(1);
gate.boxOn=addBox(0,0,7.2,.5);
gate.pick=new THREE.Mesh(new THREE.PlaneGeometry(7.4,5.4),new THREE.MeshBasicMaterial({visible:false}));
gate.pick.position.set(0,2.7,.3); scene.add(gate.pick);

/* ───────────────────────── رأس الأرجوز ───────────────────────── */
const clown={group:null,iris:null,eyeGlows:[]};
(function buildClown(){
  const g=new THREE.Group(); g.position.set(0,9.3,.1); g.scale.setScalar(1.04); g.userData.dynamic=true; scene.add(g); clown.group=g;
  const faceTex=canvasTex(2048,1024,(c,w,h)=>{
    const P=(az,el)=>[w*(.25+az/360),h*(.5-el/180)], r=rng(5);
    c.fillStyle='#d6caae'; c.fillRect(0,0,w,h);
    let gr=c.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(120,100,80,.28)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(90,80,70,.34)');
    c.fillStyle=gr; c.fillRect(0,0,w,h);
    for(let i=0;i<300;i++){const x=r()*w,y=r()*h,rad=10+r()*70,rg=c.createRadialGradient(x,y,0,x,y,rad);
      rg.addColorStop(0,`rgba(95,78,52,${.06+r()*.11})`);rg.addColorStop(1,'rgba(105,85,55,0)');c.fillStyle=rg;c.fillRect(x-rad,y-rad,rad*2,rad*2);}
    c.strokeStyle='rgba(70,52,40,.4)'; c.lineWidth=2.5;
    for(let k=0;k<16;k++){let [x,y]=P(rr(-60,60),rr(-50,45));c.beginPath();c.moveTo(x,y);for(let s=0;s<6;s++){x+=rr(-26,26);y+=rr(6,26);c.lineTo(x,y);}c.stroke();}
    [-1,1].forEach(s=>{ /* خدود حمراء */
      const [x,y]=P(s*38,-9),rad=95,rg=c.createRadialGradient(x,y,0,x,y,rad);rg.addColorStop(0,'rgba(150,60,55,.38)');rg.addColorStop(1,'rgba(150,60,55,0)');c.fillStyle=rg;c.fillRect(x-rad,y-rad,rad*2,rad*2);
      const [ex,ey]=P(s*23,7); /* بقع العيون */
      c.fillStyle='#150a0c'; c.beginPath();
      [[-104,8],[-26,-82],[106,-16],[30,76]].forEach(([dx,dy],i)=>{const X=ex+dx*s,Y=ey+dy;i?c.lineTo(X,Y):c.moveTo(X,Y);}); c.closePath(); c.fill();
      c.strokeStyle='#3d1519'; c.lineWidth=7; c.stroke();
      const [b0x,b0y]=P(s*37,27),[b1x,b1y]=P(s*9,17); /* حاجبان غاضبان */
      c.strokeStyle='#1b0c0d'; c.lineWidth=22; c.lineCap='round'; c.beginPath(); c.moveTo(b0x,b0y); c.lineTo(b1x,b1y); c.stroke();
    });
    /* الفم */
    c.beginPath(); let a=P(-38,-23),b=P(0,-35),d=P(38,-23),e=P(0,-64);
    c.moveTo(a[0],a[1]); c.quadraticCurveTo(b[0],b[1],d[0],d[1]); c.quadraticCurveTo(e[0],e[1],a[0],a[1]); c.closePath();
    c.fillStyle='#2a0b0f'; c.fill();
    c.save(); c.clip();
    for(let i=0;i<=10;i++){const t=i/10,x=(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*d[0],y=(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*d[1];
      c.fillStyle='#f1e8d0'; c.fillRect(x-19,y-4,38,42+Math.sin(t*3.14)*8); c.strokeStyle='#5a3a30'; c.lineWidth=3; c.strokeRect(x-19,y-4,38,42+Math.sin(t*3.14)*8);}
    c.restore();
    c.strokeStyle='#120506'; c.lineWidth=10; c.lineJoin='round'; c.beginPath(); c.moveTo(a[0],a[1]); c.quadraticCurveTo(b[0],b[1],d[0],d[1]); c.quadraticCurveTo(e[0],e[1],a[0],a[1]); c.stroke();
  },{clamp:true});
  const face=mk(sph(1.1,56,36),M(0xffffff,{r:.7,map:faceTex}),[0,0,0],g,{cast:true}); face.scale.set(1,1.08,.92);
  const nose=mk(sph(.2,16,12),M(0x8e2a2f,{r:.55}),[0,-.13,1.05],g);
  clown.iris=M(0x2a0b0b,{r:.35,e:0xff2410,ei:0,unique:true});
  [-1,1].forEach(s=>{
    const az=s*23*Math.PI/180,el=7*Math.PI/180;
    const ex=1.1*Math.cos(el)*Math.sin(az),ey=1.1*1.08*Math.sin(el),ez=1.1*.92*Math.cos(el)*Math.cos(az);
    const eye=mk(sph(.17,16,12),clown.iris,[ex,ey,ez+.03],g); eye.scale.set(1,1,.5);
    clown.eyeGlows.push(glow(g,ex,ey,ez+.15,0xff2a14,1.5,0,false));
  });
  /* القبعة: كرات متدرجة على منحنيات */
  const lobeMats=[M(0x5c2630,{r:.75}),M(0x2d4a50,{r:.75}),M(0x4a2028,{r:.75})];
  function lobe(p0,p1,p2,mat,r0,r1){
    const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p0),new THREE.Vector3(...p1),new THREE.Vector3(...p2));
    for(let i=0;i<11;i++){const t=i/10,p=c.getPoint(t);mk(sph(lerp(r0,r1,Math.pow(t,.8)),14,10),mat,[p.x,p.y,p.z],g,{cast:i%3===0});}
    const e=c.getPoint(1); mk(sph(.2,12,10),MAT.gold,[e.x,e.y-.1,e.z],g);
  }
  lobe([-.55,.95,0],[-1.9,1.9,0],[-2.45,.5,0],lobeMats[0],.5,.22);
  lobe([.55,.95,0],[1.9,1.9,0],[2.45,.5,0],lobeMats[1],.5,.22);
  lobe([0,1.0,0],[.05,2.3,0],[.45,2.9,0],lobeMats[2],.46,.2);
  const band=mk(new THREE.TorusGeometry(.88,.15,10,36),M(0x44161d,{r:.7}),[0,.74,-.03],g); band.rotation.x=Math.PI/2; band.scale.set(1,1,.92);
  for(let i=0;i<9;i++){const a2=-.9+i*.225;mk(sph(.07,8,6),MAT.gold,[Math.sin(a2)*.9,.74,Math.cos(a2)*.84],g);}
  for(let i=0;i<12;i++){const a2=i/12*Math.PI*2;mk(sph(.24,10,8),i%2?M(0x2d4a50,{r:.8}):M(0x5c2630,{r:.8}),[Math.cos(a2)*.9,-1.0,Math.sin(a2)*.62-.1],g);}
})();
const gateSpot=new THREE.SpotLight(0xffd3a0,420,40,.55,.75,2); gateSpot.position.set(0,3.2,13); gateSpot.target.position.set(0,5,0); scene.add(gateSpot,gateSpot.target);
const clownSpot=new THREE.SpotLight(0xffe0b8,520,36,.3,.8,2); clownSpot.position.set(1.2,6.8,12); clownSpot.target.position.set(0,9.5,0); scene.add(clownSpot,clownSpot.target);

/* ───────────────────────── الأعلام والزينة ───────────────────────── */
const flagGeo=new THREE.BufferGeometry();
flagGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.17,0,0,.17,0,0,0,-.4,0]),3));
flagGeo.computeVertexNormals();
function bunting(a,b,sag,n){
  const flags=new THREE.InstancedMesh(flagGeo,M(0xffffff,{r:.9,side:THREE.DoubleSide}),n);
  const cols=[0x4b5d60,0x6e4a4c,0x8b7b56,0x9a9588].map(c=>new THREE.Color(c));
  const pts=[];
  for(let i=0;i<=n;i++){const t=i/n;const p=new THREE.Vector3().lerpVectors(a,b,t);p.y-=sag*4*t*(1-t);pts.push(p);}
  for(let i=0;i<n;i++){const p=new THREE.Vector3().lerpVectors(pts[i],pts[i+1],.5);INST.position.copy(p);INST.rotation.set(0,0,Math.atan2(pts[i+1].y-pts[i].y,pts[i+1].x-pts[i].x));INST.scale.set(1,1,1);INST.updateMatrix();flags.setMatrixAt(i,INST.matrix);flags.setColorAt(i,cols[i%4]);}
  INST.rotation.set(0,0,0);
  scene.add(flags,new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x0a0a0a})));
}
bunting(new THREE.Vector3(-4.4,6.75,.5),new THREE.Vector3(-2.3,9.5,.3),.7,8);
bunting(new THREE.Vector3(4.4,6.75,.5),new THREE.Vector3(2.3,9.5,.3),.7,8);
function stringLight(a,b,sag,n,glowEvery){
  const pts=[];
  for(let i=0;i<=n;i++){const t=i/n;const p=new THREE.Vector3().lerpVectors(a,b,t);p.y-=sag*4*t*(1-t);pts.push(p);}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x0b0b0b})));
  const bulbs=new THREE.InstancedMesh(sph(.075,8,6),MAT.bulb,n-1);
  for(let i=1;i<n;i++){INST.position.copy(pts[i]);INST.position.y-=.08;INST.scale.set(1,1,1);INST.updateMatrix();bulbs.setMatrixAt(i-1,INST.matrix);
    if(i%glowEvery===0) glow(scene,pts[i].x,pts[i].y-.08,pts[i].z,0xffc27a,.9,.38,true);}
  scene.add(bulbs);
}
/* ───────────────────────── مصابيح الطريق ───────────────────────── */
function lamp(x,z,withLight,intensity){
  const dir=-Math.sign(x);
  mk(cyl(.15,.19,.5,10),MAT.iron,[x,.25,z],null,{cast:true}); mk(cyl(.055,.075,4.4,10),MAT.iron,[x,2.7,z],null,{cast:true});
  mk(new THREE.TorusGeometry(.1,.025,6,12),MAT.gold,[x,1.0,z]).rotation.x=Math.PI/2;
  const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,4.85,z),new THREE.Vector3(x+dir*.5,5.25,z),new THREE.Vector3(x+dir*1.0,4.75,z));
  mk(new THREE.TubeGeometry(c,16,.035,6),MAT.iron);
  lantern(scene,x+dir*1.0,4.45,z);
  if(withLight) pointLight(x+dir*1.0,4.3,z,0xffbd78,intensity||110,26,true);
}
lamp(-5.4,6,true,120); lamp(5.4,6,true,120);

/* ───────────────────────── أكشاك التذاكر والمعلومات ───────────────────────── */
function booth(o){
  const g=new THREE.Group(); g.position.set(o.x,0,o.z); g.rotation.y=o.rot||0; scene.add(g);
  const W=3.6,D=2.6,H=2.8;
  mk(box(W+.3,.28,D+.3),MAT.stone,[0,.14,0],g,{cast:true});
  mk(box(W,H,D),M(o.wall,{r:.85,map:T.wood}),[0,H/2+.1,0],g,{cast:true});
  mk(new THREE.PlaneGeometry(2.1,1.05),M(0x120d0a,{r:.3,m:.2,e:0x6b3a14,ei:.4}),[-.25,1.8,D/2+.01],g);
  [[0,.56,2.3,.08],[0,-.56,2.3,.08],[-1.05,0,.08,1.2],[1.05,0,.08,1.2]].forEach(([dx,dy,w,h])=>mk(box(w,h,.06),MAT.cream,[-.25+dx,1.8+dy,D/2+.03],g));
  mk(box(2.6,.08,.5),MAT.cream,[-.25,1.2,D/2+.22],g);
  mk(box(W+.55,.24,D+.55),M(o.trim,{r:.7,m:.2}),[0,H+.22,0],g,{cast:true});
  const rg=new THREE.ConeGeometry(1,1.5,4); rg.rotateY(Math.PI/4);
  const roof=mk(rg,M(0xffffff,{r:.85,map:withRepeat(stripeTex(o.stripeA,o.stripeB,8),8,1)}),[0,H+.34+.75,0],g,{cast:true});
  roof.scale.set((W+.55)/2*Math.SQRT2,1,(D+.55)/2*Math.SQRT2);
  mk(cyl(.04,.04,.9,6),MAT.gold,[0,H+1.65,0],g); mk(sph(.12,8,6),MAT.gold,[0,H+2.12,0],g);
  mk(new THREE.PlaneGeometry(3.0,.58),signMat(signTex(o.label,{w:768,h:150,size:62,bg:o.signBg}),.4),[0,2.5,D/2+.02],g);
  mk(new THREE.PlaneGeometry(.74,1.04),M(0xffffff,{r:.7,map:T.poster}),[1.38,1.55,D/2+.02],g).rotation.z=.02;
  const nb=9,bulbs=new THREE.InstancedMesh(sph(.1,10,8),MAT.bulb,nb);
  for(let i=0;i<nb;i++){INST.position.set(-1.75+i*.4375,H+.02,D/2+.32);INST.scale.set(1,1,1);INST.updateMatrix();bulbs.setMatrixAt(i,INST.matrix);
    if(i%3===1) glow(g,-1.75+i*.4375,H+.02,D/2+.35,0xffc27a,1.0,.32,true);}
  g.add(bulbs);
  const swap=Math.abs(Math.sin(o.rot||0))>.5;
  addBox(o.x,o.z,(swap?D:W)+.3,(swap?W:D)+.3);
  return g;
}
booth({x:-10.4,z:2.6,rot:.12,label:'TICKETS',wall:0x4a3030,trim:0x4a2a2c,stripeA:'#6a3438',stripeB:'#b8ae98',signBg:'#1a1010'});
booth({x:10.4,z:2.6,rot:-.12,label:'INFORMATION',wall:0x2c3f44,trim:0x2a3f44,stripeA:'#3a5a60',stripeB:'#b0ac9c',signBg:'#0f1618'});
booth({x:-9.6,z:-13,rot:Math.PI/2,label:'LOST & FOUND',wall:0x45332a,trim:0x45291c,stripeA:'#5e3234',stripeB:'#b0a58e',signBg:'#17110d'});
booth({x:10.6,z:-14.5,rot:-Math.PI/2,label:'THE ARCADE',wall:0x2a3c46,trim:0x26363f,stripeA:'#365257',stripeB:'#aaa594',signBg:'#0e1519'});

/* ───────────────────────── أشجار وشجيرات ───────────────────────── */
function lumpy(geo,amp,seed){
  const p=geo.attributes.position,r=rng(seed);
  const a=[r()*6,r()*6,r()*6],b=[r()*6,r()*6,r()*6];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z);
    const n=Math.sin(x*3.1+a[0])*Math.cos(y*2.7+a[1])+Math.sin(z*3.6+a[2])*Math.cos(x*2.2+b[0])+Math.sin((y+z)*4.1+b[1])*.5;
    const k=1+amp*n; p.setXYZ(i,x*k,y*k,z*k);
    if(l===0) continue;
  }
  geo.computeVertexNormals(); return geo;
}
const blobs=[lumpy(sph(1,20,14),.15,1),lumpy(sph(1,20,14),.18,2),lumpy(sph(1,20,14),.14,3)];
const folMats=[0,1,2].map(()=>{const m=M(0xffffff,{r:1,map:withRepeat(T.leaf,4,3)});m.envMapIntensity=.25;return m;});
const FOL_TONES=['#2a4339','#2f493d','#25403c','#2f463a','#28423f','#2d443c'].map(c=>new THREE.Color(c));
const trunkMat=M(0x3a2a22,{r:.95});
const TR={trunks:[],blobs:{},bushes:{}};
function pushBlob(store,gi,mi,x,y,z,sx,sy,sz,ry){const k=gi+'_'+mi;(store[k]=store[k]||[]).push([x,y,z,sx,sy,sz,ry||0]);}
function tree(x,z,s){
  if(x>13&&z<6&&z>-95) return;
  TR.trunks.push([x,2.2*s,z,s]);
  const nb=5+(RND()*3|0);
  for(let i=0;i<nb;i++){
    const a=i/nb*Math.PI*2+RND(),rad=i===0?0:rr(1.0,1.9)*s,rs=rr(1.7,2.6)*s;
    pushBlob(TR.blobs,i%3,(RND()*3)|0,x+Math.cos(a)*rad,(i===0?6.4:rr(4.7,6.6))*s,z+Math.sin(a)*rad,rs,rs*.85,rs,RND()*6);
  }
  addCircle(x,z,.55*s);
}
function bush(x,z,r,collide){
  if(x>13&&z<0) return;
  pushBlob(TR.bushes,(RND()*3)|0,(RND()*3)|0,x,r*.55,z,r*1.15,r*.8,r,RND()*6);
  if(collide) addCircle(x,z,r*.78);
}
function buildInstanced(store,cast){
  Object.keys(store).forEach(k=>{
    const [gi,mi]=k.split('_').map(Number),arr=store[k],im=new THREE.InstancedMesh(blobs[gi],folMats[mi],arr.length);
    arr.forEach((v,i)=>{INST.position.set(v[0],v[1],v[2]);INST.rotation.set(0,v[6],0);INST.scale.set(v[3],v[4],v[5]);INST.updateMatrix();im.setMatrixAt(i,INST.matrix);
      im.setColorAt(i,FOL_TONES[(RND()*FOL_TONES.length)|0].clone().multiplyScalar(.72+RND()*.5));});
    INST.rotation.set(0,0,0); im.castShadow=!!cast; im.receiveShadow=true; im.frustumCulled=false; scene.add(im);
  });
}
function finalizeTrees(){
  const im=new THREE.InstancedMesh(cyl(.26,.42,4.4,8),trunkMat,TR.trunks.length);
  TR.trunks.forEach((t,i)=>{INST.position.set(t[0],t[1],t[2]);INST.scale.set(t[3],t[3],t[3]);INST.updateMatrix();im.setMatrixAt(i,INST.matrix);});
  INST.scale.set(1,1,1); im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false; scene.add(im);
  buildInstanced(TR.blobs,true); buildInstanced(TR.bushes,false);
}
[[-14,10,1.3],[15,11,1.4],[-23,5,1.5],[24,7,1.6],[-8.5,19,1.1],[9,20,1.2],[-27,-6,1.5],[27,-8,1.6]].forEach(t=>tree(...t));
[[-21,-9,1.5],[-25,-22,1.6],[-26,-36,1.5],[-22,-50,1.5],[-17,-52,1.2],[8,-52,1.2],[22,-8,1.5],[25,-26,1.6],[9.5,-30,1.5],[26,-40,1.5],[-7.5,-40,1.2],[-18,-17,1.3]].forEach(t=>tree(...t));
for(let z=-56;z<22;z+=8){ tree(-28.2,z+rr(-2,2),1.5); tree(28.2,z+rr(-2,2),1.5); }
for(let x=-26;x<=26;x+=8){ tree(x+rr(-2,2),-56.5,1.5); }
for(let z=3.5;z<22;z+=3.4){ bush(-5.75,z,.7,true); bush(5.75,z,.7,true); }
for(let i=0;i<22;i++){ const s=i%2?1:-1; bush(s*rr(7.2,17),rr(1.8,3.2),rr(.7,1.1),false); }
for(let z=-3;z>-45;z-=3.4){
  if(z<-9&&z>-19) continue;
  if(!(z<-38.5&&z>-42)) bush(-5.3,z,.9,true);
  if(z<-22&&z>-28) continue;
  bush(5.3,z,.9,true);
}
[[-14,-6],[-17,-15],[13,-6],[16,-20],[-12,-46],[13,-44]].forEach(([x,z])=>bush(x,z,1.3,true));
finalizeTrees();

/* ───────────────────────── الداخل: أعمدة إنارة، حبال لمبات، كراسي ───────────────────────── */
[[-4.5,-8,true],[4.5,-20,true],[-4.5,-32,true],[4.5,-44,true],[4.5,-8,false],[-4.5,-20,false],[4.5,-32,false],[-4.5,-44,false]].forEach(([x,z,l])=>lamp(x,z,l,150));
[-8,-20,-32,-44].forEach(z=>stringLight(new THREE.Vector3(-4.5,4.8,z),new THREE.Vector3(4.5,4.8,z),.9,16,3));
stringLight(new THREE.Vector3(-4.5,4.8,-8),new THREE.Vector3(-12,6.3,-25),1.4,14,3);
stringLight(new THREE.Vector3(4.5,4.8,-20),new THREE.Vector3(10,7.2,-34),1.2,12,3);
function bench(x,z,rot){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; scene.add(g);
  const wood=M(0x6a4128,{r:.8,map:T.wood});
  for(let i=0;i<4;i++) mk(box(1.7,.05,.1),wood,[0,.48,-.22+i*.14],g,{cast:true});
  for(let i=0;i<3;i++) mk(box(1.7,.12,.04),wood,[0,.78+i*.16,-.26],g,{cast:true});
  [-.75,.75].forEach(dx=>{mk(box(.07,.5,.55),MAT.iron,[dx,.25,0],g);mk(box(.07,.9,.05),MAT.iron,[dx,.62,-.27],g);});
  const swap=Math.abs(Math.sin(rot))>.5; addBox(x,z,swap?.7:1.8,swap?1.8:.7);
}
bench(6.3,-26,-Math.PI/2); bench(-6.3,-37,Math.PI/2); bench(6.3,-38,-Math.PI/2);

/* ───────────────────────── الكاروسيل (ساكن ومطفأ) ───────────────────────── */
(function carousel(){
  const g=new THREE.Group(); g.position.set(-15,0,-30); scene.add(g);
  mk(cyl(4.9,5.1,.2,32),MAT.stone,[0,.1,0],g,{cast:true}); mk(cyl(4.6,4.6,.3,32),M(0x4a2f22,{r:.8,map:T.wood}),[0,.35,0],g,{cast:true});
  mk(cyl(.28,.28,4.6,12),MAT.gold,[0,2.7,0],g);
  const rim=mk(cyl(5.1,5.1,.55,32),M(0xffffff,{r:.8,map:withRepeat(stripeTex('#6a3438','#b3a992',16),16,1)}),[0,4.95,0],g,{cast:true});
  const cone=mk(new THREE.ConeGeometry(5.3,2.3,32),M(0xffffff,{r:.85,map:withRepeat(stripeTex('#6a3438','#b3a992',16),16,1)}),[0,6.4,0],g,{cast:true});
  mk(sph(.22,10,8),MAT.gold,[0,7.65,0],g);
  const nb=24,bulbs=new THREE.InstancedMesh(sph(.09,8,6),MAT.bulbOff,nb);
  for(let i=0;i<nb;i++){const a=i/nb*Math.PI*2;INST.position.set(Math.cos(a)*5.1,4.6,Math.sin(a)*5.1);INST.scale.set(1,1,1);INST.updateMatrix();bulbs.setMatrixAt(i,INST.matrix);}
  g.add(bulbs);
  const horseMat=M(0xbab2a2,{r:.75}),maneMat=M(0x5e3034,{r:.75});
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2,h=new THREE.Group(); h.position.set(Math.cos(a)*3.3,1.15+(i%2)*.55,Math.sin(a)*3.3); h.rotation.y=-a; g.add(h);
    mk(cyl(.03,.03,3.5,6),MAT.gold,[0,1.9,0],h);
    const body=mk(new THREE.CapsuleGeometry(.3,.85,4,10),horseMat,[0,.5,0],h,{cast:true}); body.rotation.z=Math.PI/2;
    const neck=mk(new THREE.CapsuleGeometry(.14,.5,4,8),horseMat,[.55,.95,0],h); neck.rotation.z=-.55;
    const head=mk(new THREE.CapsuleGeometry(.12,.32,4,8),horseMat,[.9,1.18,0],h); head.rotation.z=-1.2;
    [[.38,.17],[.38,-.17],[-.38,.17],[-.38,-.17]].forEach(([lx,lz])=>mk(cyl(.055,.045,.6,6),horseMat,[lx,-.1,lz],h));
    mk(box(.5,.26,.04),maneMat,[.55,1.15,0],h).rotation.z=-.5;
    mk(box(.1,.45,.08),maneMat,[-.7,.5,0],h).rotation.z=.3;
    mk(box(.5,.04,.34),M(0x5a2a2e,{r:.75}),[0,.84,0],h);
  }
  addCircle(-15,-30,5.0);
})();

/* ───────────────────────── العجلة الدوّارة (بعيدة، ساكنة، مطفأة) ───────────────────────── */
(function wheel(){
  const g=new THREE.Group(); g.position.set(-24,0,-54); scene.add(g);      // DESK-MEMORY-SPAN-07: moved 16 m west so the Memory Room site is free
  const R=10.5,hubY=12.4, frame=M(0x5f6272,{r:.55,m:.5});
  const rim=mk(new THREE.TorusGeometry(R,.17,8,72),frame,[0,hubY,0],g,{cast:true});
  mk(new THREE.TorusGeometry(R*.58,.09,8,48),frame,[0,hubY,0],g);
  /* انعكاس قمري فضي خافت على مقطع قصير من الإطار فقط: ثابت، بلا وميض ولا ضوء، يتلاشى عند الطرفين */
  (function(){
    const seg=40,arc=.62,tg=new THREE.TorusGeometry(R+.012,.2,8,seg,arc),n=tg.attributes.position.count,col=new Float32Array(n*3);
    for(let k=0;k<n;k++){const t=(k%(seg+1))/seg,w=Math.pow(Math.sin(Math.PI*t),1.7);col[k*3]=.30*w;col[k*3+1]=.34*w;col[k*3+2]=.42*w;}
    tg.setAttribute('color',new THREE.BufferAttribute(col,3));
    const sheen=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    sheen.position.set(0,hubY,0); sheen.rotation.z=2.0; g.add(sheen);
  })();
  const spokes=new THREE.InstancedMesh(cyl(.05,.05,1,6),frame,16);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;INST.position.set(Math.cos(a)*R/2,hubY+Math.sin(a)*R/2,0);INST.rotation.set(0,0,a-Math.PI/2);INST.scale.set(1,R,1);INST.updateMatrix();spokes.setMatrixAt(i,INST.matrix);}
  INST.rotation.set(0,0,0); g.add(spokes);
  mk(cyl(.7,.7,1.2,16),MAT.goldDim,[0,hubY,0],g).rotation.x=Math.PI/2;
  const cols=[0x6a3438,0x365257,0x8a7a55,0x4a4258];
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
    mk(box(.95,.75,.8),M(cols[i%4],{r:.7}),[Math.cos(a)*R,hubY+Math.sin(a)*R-.6,0],g,{cast:true});
    mk(box(.06,.5,.06),frame,[Math.cos(a)*R,hubY+Math.sin(a)*R-.12,0],g);}
  function strut(a,b,r){const d=new THREE.Vector3().subVectors(b,a),m=mk(cyl(r,r*1.15,d.length(),8),frame,null,g,{cast:true});m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
  [-1.1,1.1].forEach(z=>{strut(new THREE.Vector3(0,hubY,z),new THREE.Vector3(-6,0,z*1.7),.2);strut(new THREE.Vector3(0,hubY,z),new THREE.Vector3(6,0,z*1.7),.2);});
  strut(new THREE.Vector3(-3.1,6,-1.1),new THREE.Vector3(3.1,6,-1.1),.1);
  mk(box(13,.3,4.4),MAT.stone,[0,.15,0],g);
  addBox(-24,-54,13,4.4);
})();

/* ───────────────────────── ساحة نهاية الطريق ───────────────────────── */
(function plaza(){
  const g=new THREE.Group(); g.position.set(0,0,-47); scene.add(g);
  const ringTex=canvasTex(256,16,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=i%2?'#e8e1cf':'#16171c';c.fillRect(i*16,0,17,h);}});
  mk(new THREE.CylinderGeometry(4.2,4.2,.24,48,1,true),M(0xffffff,{r:.8,map:withRepeat(ringTex,3,1),side:THREE.DoubleSide}),[0,.12,0],g);
  const floor=mk(new THREE.CircleGeometry(4.2,48),M(0xffffff,{r:.6,map:withRepeat(T.cobble,2.4,2.4)}),[0,.005,0],g); floor.rotation.x=-Math.PI/2;
  mk(cyl(.9,1.05,.6,20),MAT.stone,[0,.3,0],g,{cast:true});
  mk(new THREE.CapsuleGeometry(.28,.75,6,12),MAT.cream,[0,1.3,0],g,{cast:true});
  mk(sph(.22,14,10),MAT.cream,[0,2.0,0],g,{cast:true});
  mk(box(3.4,.7,.1),signMat(signTex('MEMORY ROAD',{w:768,h:140,size:56}),.4),[0,2.2,-2.6],g);
  [-1.6,1.6].forEach(x=>mk(cyl(.05,.05,2.4,6),MAT.iron,[x,1.2,-2.6],g));
  addCircle(0,-47,1.15); addBox(0,-49.6,3.6,.3);
})();

/* ───────────────────────── أجهزة الأركيد (واحد فقط يستيقظ) ───────────────────────── */
const arcade={chosen:2,list:[],radius:2.6,light:null};
(function cabinets(){
  const z0=-12.0,dz=1.4, colors=[0x4e2a30,0x2a3c52,0x40324f,0x2b4439], X=7.55;
  const scrTex=canvasTex(128,96,(c,w,h)=>{c.fillStyle='#04120f';c.fillRect(0,0,w,h);},{clamp:true});
  for(let i=0;i<4;i++){
    const g=new THREE.Group(); g.position.set(X,0,z0-i*dz); g.rotation.y=-Math.PI/2; scene.add(g);
    const body=M(colors[i],{r:.55,m:.1}), dark=M(0x0d0e13,{r:.4,m:.3});
    mk(box(.8,1.0,.7),body,[0,.5,0],g,{cast:true});
    mk(box(.8,.85,.52),body,[0,1.42,-.09],g,{cast:true});
    const panel=mk(box(.8,.1,.42),dark,[0,1.02,.34],g); panel.rotation.x=-.3;
    const scrMat=new THREE.MeshStandardMaterial({color:0x07090b,roughness:.15,metalness:.35,emissive:0x000000,emissiveIntensity:0});
    const marqMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,map:signTex('ARCADE',{w:256,h:72,size:40,bg:'#0f1114',fg:'#6b6f7a',border:'#4a4d57'}),emissive:0x000000,emissiveIntensity:0});
    mk(box(.64,.5,.04),dark,[0,1.45,.185],g);
    const screen=mk(new THREE.PlaneGeometry(.56,.42),scrMat,[0,1.45,.21],g); screen.rotation.x=-.12;
    const marq=mk(new THREE.PlaneGeometry(.74,.2),marqMat,[0,1.97,.172],g);
    for(let k=0;k<3;k++) mk(cyl(.03,.03,.03,10),M([0xaa3030,0x3060aa,0xb89545][k],{r:.4}),[-.2+k*.14,1.08,.4],g);
    mk(cyl(.015,.015,.14,6),MAT.iron,[.26,1.1,.38],g); mk(sph(.04,8,6),M(0xaa3030,{r:.4}),[.26,1.18,.38],g);
    addBox(X,z0-i*dz,.72,.82);
    const rec={g,scrMat,marqMat,lit:0,isChosen:i===arcade.chosen,z:z0-i*dz,x:X};
    if(rec.isChosen){ scrMat.emissive.set(0x66ffd2); scrMat.emissiveMap=scrTex; rec.tex=scrTex; marqMat.emissive.set(0x66ffd2); marqMat.emissiveMap=marqMat.map; rec.glow=glow(g,0,1.5,.55,0x66ffd2,2.6,0,false); }
    arcade.list.push(rec);
  }
  arcade.light=pointLight(X-2.3,1.6,z0-arcade.chosen*dz,0x6affc8,0,10,false);
  arcade.tex=scrTex;
})();
function paintArcade(t){
  const c=arcade.tex.image.getContext('2d'),w=128,h=96;
  c.fillStyle='#052019'; c.fillRect(0,0,w,h);
  c.fillStyle='rgba(102,255,210,.55)';
  for(let y=0;y<h;y+=4){c.fillRect(0,y,w,1);}
  const k=(Math.sin(t*1.7)*.5+.5);
  c.fillStyle=`rgba(150,255,225,${.35+.4*k})`; c.fillRect(w/2-4,h/2-12,8,24); c.fillRect(w/2-12,h/2-4,24,8);
  c.fillStyle='rgba(255,255,255,.2)'; c.fillRect(0,(t*40)%h,w,6);
  arcade.tex.needsUpdate=true;
}

/* ───────────────────────── عالم اللعبة: المختبر، غرفة الذاكرة، مارلو، الإرشاد ───────────────────────── */
const LAB={x:-17,z:-40,doorX:-14,doorZ:-40};
const MEMR={x:-10,z:-53.2,doorX:-10,doorZ:-51.2};
const MARLOW={x:2.3,z:-44.3};
const GW={lab:{door:null,sigil:null,glow:null,inner:null,lit:0,open:0,unsealed:false},marlow:null,beacon:null};

/* المختبر: مبنى خرساني بارد عند نهاية ممر جانبي من نفس الرصف */
(function buildLab(){ return;
  const spur=mk(new THREE.PlaneGeometry(9.2,2.4),M(0xb9b1a8,{r:.6,m:.02,map:withRepeat(T.cobble,4.6,1.2)}),[-8.2,.004,LAB.z]);
  spur.rotation.x=-Math.PI/2;
  const g=new THREE.Group(); g.position.set(LAB.x,0,LAB.z); scene.add(g);
  const WW=6,DD=5,HH=4.2,conc=M(0x58606a,{r:.95});
  mk(box(WW+.5,.3,DD+.5),MAT.stone,[0,.15,0],g,{cast:true});
  mk(box(WW,HH,DD),conc,[0,HH/2+.3,0],g,{cast:true});
  mk(box(WW+.6,.3,DD+.6),M(0x3a4048,{r:.9}),[0,HH+.45,0],g,{cast:true});
  [-1.8,-.3,1.2].forEach(x=>mk(cyl(.3,.34,.6,10),MAT.iron,[x,HH+.9,-1.2],g,{cast:true}));
  mk(cyl(.4,.5,2.6,10),MAT.ironLt,[2,HH+1.6,1.3],g,{cast:true});
  [3.0,3.5].forEach(y=>{const p=mk(cyl(.06,.06,DD-.6,8),MAT.ironLt,[WW/2+.1,y,0],g);p.rotation.x=Math.PI/2;});
  [-1.9,1.9].forEach(z=>mk(box(.08,.7,.9),M(0x0a1214,{r:.2,m:.4,e:0x1a3a3c,ei:.18}),[WW/2+.02,3.1,z],g));
  mk(box(.22,2.9,.16),MAT.iron,[WW/2+.05,1.75,-.95],g); mk(box(.22,2.9,.16),MAT.iron,[WW/2+.05,1.75,.95],g); mk(box(.22,.18,2.05),MAT.iron,[WW/2+.05,3.2,0],g);
  const inner=new THREE.MeshStandardMaterial({color:0x120c08,roughness:.8,emissive:0xff9a4a,emissiveIntensity:0});
  mk(box(.04,2.6,1.7),inner,[WW/2-.02,1.65,0],g);
  const door=mk(box(.12,2.55,1.7),M(0x232a30,{r:.55,m:.5}),[WW/2+.06,1.65,0],g,{cast:true}); door.userData.dynamic=true;
  const rot=m=>{m.rotation.y=Math.PI/2;return m;};
  rot(mk(new THREE.PlaneGeometry(3.0,.56),signMat(signTex('EXPERIMENT LAB',{w:768,h:150,size:60,bg:'#10161a',fg:'#9fe6da',border:'#5b8a86'}),.35),[WW/2+.09,3.82,0],g));
  /* قفل الرمز بجانب الباب: خافت حتى يُفتح */
  const sigTex=canvasTex(256,256,(c,w,h)=>{
    c.fillStyle='#1b2024'; c.fillRect(0,0,w,h); c.strokeStyle='#4f6a70'; c.lineWidth=6; c.strokeRect(8,8,w-16,h-16); c.strokeStyle='#33474c'; c.lineWidth=2; c.strokeRect(20,20,w-40,h-40);
    for(let r=0;r<3;r++)for(let q=0;q<3;q++){const x=50+q*78,y=50+r*78;c.fillStyle='#6fe8d6';c.beginPath();c.arc(x,y,9,0,6.28);c.fill();c.strokeStyle='#2a3d41';c.lineWidth=3;if(q<2){c.beginPath();c.moveTo(x,y);c.lineTo(x+78,y);c.stroke();}if(r<2){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+78);c.stroke();}}
  },{clamp:true});
  const sig=new THREE.MeshStandardMaterial({color:0xffffff,map:sigTex,roughness:.6,metalness:.3,emissive:0x7ff0e0,emissiveMap:sigTex,emissiveIntensity:.12});
  mk(box(.08,1.75,1.75),MAT.iron,[WW/2+.03,1.75,-2.0],g);
  rot(mk(new THREE.PlaneGeometry(1.5,1.5),sig,[WW/2+.08,1.75,-2.0],g));
  GW.lab.glow=glow(g,WW/2+.4,1.75,-2.0,0x7ff0e0,2.3,0,false);
  lantern(g,WW/2+.35,2.9,1.55);
  mk(box(.5,.05,.05),MAT.iron,[WW/2+.2,2.75,1.55],g);
  GW.lab.door=door; GW.lab.sigil=sig; GW.lab.inner=inner;
  addBox(LAB.x,LAB.z,WW+.6,DD+.6);
})();

/* غرفة الذاكرة: كوخ طوب صغير خلف الساحة */
(function buildMemoryRoom(){ return;
  const g=new THREE.Group(); g.position.set(MEMR.x,0,MEMR.z); scene.add(g);
  const WW=5.6,DD=4,HH=3.2;
  mk(box(WW+.5,.3,DD+.5),MAT.stone,[0,.15,0],g,{cast:true});
  mk(box(WW,HH,DD),brickMat(WW,HH),[0,HH/2+.3,0],g,{cast:true});
  mk(box(WW+.7,.22,DD+.7),M(0x3a3236,{r:.9}),[0,HH+.4,0],g,{cast:true});
  const rg=new THREE.ConeGeometry(1,1.9,4); rg.rotateY(Math.PI/4);
  const roof=mk(rg,M(0x3a3438,{r:.95}),[0,HH+.51+.95,0],g,{cast:true}); roof.scale.set((WW+.7)/2*Math.SQRT2,1,(DD+.7)/2*Math.SQRT2);
  mk(cyl(.05,.05,.8,6),MAT.goldDim,[0,HH+2.8,0],g);
  const fz=DD/2;
  mk(box(.22,2.5,.18),MAT.iron,[-.85,1.55,fz+.02],g); mk(box(.22,2.5,.18),MAT.iron,[.85,1.55,fz+.02],g); mk(box(1.92,.2,.18),MAT.iron,[0,2.82,fz+.02],g);
  mk(new THREE.PlaneGeometry(1.5,2.5),new THREE.MeshStandardMaterial({color:0x140c08,roughness:.9,emissive:0xff9a4a,emissiveIntensity:.35}),[0,1.55,fz+.015],g);
  mk(box(2.4,.18,.9),MAT.stone,[0,.12,fz+.55],g);
  mk(new THREE.PlaneGeometry(2.6,.5),signMat(signTex('MEMORY ROOM',{w:768,h:150,size:60,bg:'#17110d',fg:'#e6c88a'}),.45),[0,3.2,fz+.02],g);
  lantern(g,-1.7,2.4,fz+.3); lantern(g,1.7,2.4,fz+.3);
  [-2.1,2.1].forEach(x=>mk(cyl(.17,.17,.05,12),M(0x140c08,{r:.9,e:0xff9a4a,ei:.3}),[x,2.1,fz+.03],g).rotation.x=Math.PI/2);
  addBox(MEMR.x,MEMR.z,WW+.5,DD+.5);
})();

/* مارلو: أمين التذاكر القديم في الساحة (يتحرك قليلًا، لذلك لا يُدمج) */
(function buildMarlow(){ return;
  const g=new THREE.Group(); g.position.set(MARLOW.x,0,MARLOW.z); g.rotation.y=-.35; g.userData.dynamic=true; scene.add(g);
  const coat=M(0x4a3036,{r:.85}),dark=M(0x26262c,{r:.8}),skin=M(0xcfc4ac,{r:.7}),navy=M(0x1f2a3a,{r:.85}),gold=MAT.gold;
  [-.12,.12].forEach(x=>mk(cyl(.09,.08,.7,8),dark,[x,.35,0],g,{cast:true}));
  mk(new THREE.CapsuleGeometry(.24,.55,4,10),coat,[0,1.12,0],g,{cast:true});
  for(let i=0;i<3;i++) mk(sph(.025,6,5),gold,[0,1.3-i*.17,.235],g);
  [-1,1].forEach(s=>{const a=mk(new THREE.CapsuleGeometry(.07,.5,4,8),coat,[s*.33,1.1,.04],g,{cast:true});a.rotation.z=s*.18;mk(sph(.065,8,6),skin,[s*.4,.8,.06],g);});
  const faceTex=canvasTex(256,128,(c,w,h)=>{
    const P=(az,el)=>[w*(.25+az/360),h*(.5-el/180)];
    c.fillStyle='#d6cbb2'; c.fillRect(0,0,w,h);
    const r=rng(8);for(let i=0;i<120;i++){c.fillStyle=`rgba(90,70,50,${r()*.08})`;c.fillRect(r()*w,r()*h,2+r()*5,1+r()*3);}
    [-1,1].forEach(s=>{const [x,y]=P(s*17,6);c.fillStyle='#14100f';c.beginPath();c.arc(x,y,5,0,6.28);c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x-1.5,y-2.5,2,2);
      const [cx,cy]=P(s*27,-6);c.fillStyle='rgba(160,70,60,.35)';c.beginPath();c.arc(cx,cy,6,0,6.28);c.fill();});
    c.strokeStyle='#3a2420';c.lineWidth=2;const a=P(-14,-16),b=P(0,-23),d=P(14,-16);c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(b[0],b[1],d[0],d[1]);c.stroke();
    for(let i=-2;i<=2;i++){const q=P(i*5,-16+Math.abs(i)*.4);c.beginPath();c.moveTo(q[0],q[1]-2);c.lineTo(q[0],q[1]+3);c.stroke();}
  },{clamp:true});
  mk(sph(.2,20,14),M(0xffffff,{r:.7,map:faceTex}),[0,1.64,0],g,{cast:true});
  mk(cyl(.22,.25,.1,14),navy,[0,1.83,0],g); const brim=mk(box(.3,.025,.2),navy,[0,1.79,.2],g); brim.rotation.x=.12;
  [-1,1].forEach(s=>{const c=mk(new THREE.ConeGeometry(.06,.14,6),M(0x7a2a2e,{r:.8}),[s*.08,1.43,.22],g);c.rotation.z=-s*Math.PI/2;});
  mk(box(.1,.05,.18),gold,[.4,.8,.18],g);
  mk(box(.12,.16,.12),MAT.glass,[-.4,.78,.12],g);
  glow(g,-.4,.78,.12,0xffb560,1.1,.5,true);
  GW.marlow=g; addCircle(MARLOW.x,MARLOW.z,.5);
})();

/* لوحات إرشاد عند أول الطريق */
(function signpost(){
  const x=3.1,z=-5.5;
  mk(cyl(.06,.08,3.4,8),MAT.iron,[x,1.7,z],null,{cast:true});
  [['THE ARCADE  ▶',2.95,.18],['BROKEN BRIDGE  ▶',2.3,.06]].forEach(([t,y,ry])=>{
    const b=mk(box(2.5,.5,.06),M(0x2a2018,{r:.85,map:T.wood}),[x,y,z-.03],null);b.rotation.y=ry;
    const p=mk(new THREE.PlaneGeometry(2.4,.44),signMat(signTex(t,{w:512,h:96,size:40,bg:'#17110d',fg:'#e6c88a'}),.35),[x+Math.sin(ry)*.03,y,z+.01],null);p.rotation.y=ry;
  });
  addCircle(x,z,.25);
})();

/* عمود ضوء إرشادي خافت (مساعدة اتجاه فقط، لا إضاءة للألعاب) */
(function beacon(){
  const mat=new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.16,.5,22,16,1,true),mat); mesh.position.y=11; mesh.visible=false; scene.add(mesh);
  const gl=glow(scene,0,.5,0,0xffe2a0,3.4,0,false);
  GW.beacon={mat,mesh,gl,on:false,x:0,z:0};
})();
function setBeacon(x,z,color){const b=GW.beacon;b.on=true;b.x=x;b.z=z;b.mesh.position.x=x;b.mesh.position.z=z;b.mesh.visible=true;b.gl.s.position.set(x,.6,z);b.mat.color.setHex(color||0xffe2a0);b.gl.s.material.color.setHex(color||0xffe2a0);}
function hideBeacon(){const b=GW.beacon;b.on=false;b.mesh.visible=false;b.gl.s.material.opacity=0;}
function unseal(){GW.lab.unsealed=true;}
function worldGameUpdate(dt){
  const b=GW.beacon;
  if(b.on){const d=Math.hypot(player.x-b.x,player.z-b.z),f=clamp((d-3.5)/6,0,1);b.mat.opacity=(.11+.04*Math.sin(S.time*2))*f;b.gl.s.material.opacity=.5*f;}
}
/* ───────────────────────── دمج المجسمات الثابتة حسب المادة (تقليل draw calls) ───────────────────────── */
function mergeStatic(root,local){
  root.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups=new Map(),old=[];
  (function walk(o){
    if(o!==root&&o.userData.dynamic&&!local) return;
    if(o.isMesh&&!o.isInstancedMesh&&o.material&&o.material.isMeshStandardMaterial&&!o.material.transparent&&o.geometry&&o.geometry.attributes.position){
      const key=o.material.uuid+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0);
      let g=groups.get(key); if(!g){g={mat:o.material,cast:o.castShadow,recv:o.receiveShadow,list:[]};groups.set(key,g);}
      g.list.push(o); old.push(o);
    }
    for(let i=0;i<o.children.length;i++) walk(o.children[i]);
  })(root);
  groups.forEach(g=>{
    const parts=[];let total=0;
    g.list.forEach(m=>{
      const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      geo.applyMatrix4(local?new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld):m.matrixWorld);
      parts.push(geo); total+=geo.attributes.position.count;
    });
    const pos=new Float32Array(total*3),nor=new Float32Array(total*3),uv=new Float32Array(total*2);let o3=0,o2=0;
    parts.forEach(geo=>{pos.set(geo.attributes.position.array,o3);nor.set(geo.attributes.normal.array,o3);
      if(geo.attributes.uv) uv.set(geo.attributes.uv.array,o2);
      o3+=geo.attributes.position.count*3;o2+=geo.attributes.position.count*2;geo.dispose();});
    const bg=new THREE.BufferGeometry();
    bg.setAttribute('position',new THREE.BufferAttribute(pos,3));bg.setAttribute('normal',new THREE.BufferAttribute(nor,3));bg.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    bg.computeBoundingSphere();
    const mesh=new THREE.Mesh(bg,g.mat);mesh.castShadow=g.cast;mesh.receiveShadow=g.recv;root.add(mesh);
  });
  old.forEach(m=>m.parent&&m.parent.remove(m));
  return old.length;
}
const MERGED=mergeStatic(scene,false)+mergeStatic(clown.group,true);

/* ───────────────────────── اللاعب والتحكم ───────────────────────── */
const START={x:0,z:15,yaw:0,pitch:.1};
const player={x:START.x,z:START.z,yaw:START.yaw,pitch:START.pitch,bob:0,moving:false};
const S={started:false,paused:false,running:false,eye:0,woken:false,time:0,place:'out'};
const keys={}, touchK={f:0,b:0,l:0,r:0};
const H={uiOpen:()=>false,uiKey:null,interact:null,onUpdate:null,prompt:null,throttle:()=>false,onStart:null,onGate:null,onKey:null,render:null};
function setPose(x,z,yaw,pitch){player.x=x;player.z=z;player.yaw=yaw||0;player.pitch=pitch===undefined?.05:pitch;applyCamera(0);}
function applyCamera(){
  camera.position.set(player.x,1.62+Math.sin(player.bob)*.022,player.z);
  camera.rotation.set(player.pitch,player.yaw,0);
}
const promptEl=$('prompt'),placeEl=$('place');
let promptText='';
function setPrompt(t){ if(t!==promptText){promptText=t;promptEl.textContent=t;} }
let flashUntil=0;
function flashPrompt(t){ setPrompt(t); flashUntil=performance.now()+1800; }
function distGate(){return Math.hypot(player.x,player.z);}
function tryOpenGate(via){
  if(gate.state!=='closed') return;
  if(player.z<0||distGate()>7.6){ flashPrompt('Move closer to the gate'); return; }
  gate.state='opening'; gate.via=via||'key'; if(H.onGate) H.onGate(gate.via);
}
function interact(via){ if(H.interact&&H.interact(via)) return; tryOpenGate(via); }
addEventListener('keydown',e=>{
  if(!S.started) return;
  if(H.uiOpen()){ if(H.uiKey) H.uiKey(e); return; }
  if(S.paused) return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0) e.preventDefault();
  keys[e.code]=true;
  if(e.code==='KeyE'&&!e.repeat) interact('key');
  else if(H.onKey&&!e.repeat) H.onKey(e);
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});

const cv=$('view'); let drag=null;
const ray=new THREE.Raycaster();
cv.addEventListener('pointerdown',e=>{
  if(!S.started||S.paused||H.uiOpen()) return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0}; cv.classList.add('drag');
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
});
cv.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY; drag.moved+=Math.abs(dx)+Math.abs(dy);
  const k=e.pointerType==='touch'?.0046:.0032;
  player.yaw-=dx*k; player.pitch=clamp(player.pitch-dy*k,-1.25,1.25);
});
function endDrag(e){
  if(!drag||e.pointerId!==drag.id) return;
  const moved=drag.moved; drag=null; cv.classList.remove('drag');
  if(moved<7&&e.type==='pointerup') pickGate(e.clientX,e.clientY);
}
cv.addEventListener('pointerup',endDrag); cv.addEventListener('pointercancel',endDrag);
function pickGate(cx,cy){
  ray.setFromCamera(new THREE.Vector2(cx/innerWidth*2-1,-(cy/innerHeight)*2+1),camera);
  const hit=ray.intersectObject(gate.pick,false);
  if(hit.length) tryOpenGate('click');
}
/* أزرار اللمس */
if(window.matchMedia&&matchMedia('(pointer:coarse)').matches){
  $('touch').style.display='flex';
  document.querySelectorAll('#touch button').forEach(b=>{
    const k=b.dataset.k;
    const on=ev=>{ev.preventDefault();if(k==='e')interact('touch');else touchK[k]=1;};
    const off=ev=>{ev.preventDefault();if(k!=='e')touchK[k]=0;};
    b.addEventListener('pointerdown',on); b.addEventListener('pointerup',off); b.addEventListener('pointercancel',off); b.addEventListener('pointerleave',off);
  });
}

/* ───────────────────────── التحديث ───────────────────────── */
const fwd=new THREE.Vector3();
function update(dt){
  S.time+=dt;
  const lk=H.uiOpen();
  const f=lk?0:(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+touchK.f-touchK.b;
  const st=lk?0:(keys.KeyD?1:0)-(keys.KeyA?1:0)+touchK.r-touchK.l;
  const turn=lk?0:(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);
  player.yaw+=turn*1.9*dt;
  let mx=0,mz=0;
  if(f||st){
    const sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);
    mx=-sy*f+cy*st; mz=-cy*f-sy*st;
    const l=Math.hypot(mx,mz)||1; const sp=(keys.ShiftLeft||keys.ShiftRight)?5.2:3.1;
    mx=mx/l*sp*dt; mz=mz/l*sp*dt;
  }
  player.moving=(mx!==0||mz!==0);
  if(player.moving){ const p={x:player.x+mx,z:player.z+mz}; resolve(p); player.x=p.x; player.z=p.z; player.bob+=dt*(keys.ShiftLeft?11:8); }
  applyCamera();

  /* البوابة والأرجوز */
  const dg=distGate();
  if(!S.woken&&player.z>-2&&dg<10.5) S.woken=true;
  S.eye=clamp(S.eye+(S.woken?dt*.55:-dt*.2),0,1);
  if(gate.state==='opening'){
    const rate=.9; gate.angle=Math.min(gate.target,gate.angle+dt*rate*(1.1-gate.angle/gate.target*.6));
    gate.leaves.forEach(L=>{L.pivot.rotation.y=-L.side*gate.angle;});
    if(gate.angle>.5) gate.boxOn.on=false;
    if(gate.angle>=gate.target-1e-3) gate.state='open';
  }
  /* أرجوز: توهج العيون واستجابة لمبات القوس */
  clown.iris.emissiveIntensity=S.eye*3.6; clown.iris.color.setRGB(.16+S.eye*.5,.04,.04);
  clown.eyeGlows.forEach(g=>g.s.material.opacity=S.eye*.85);
  archBulbMat.emissiveIntensity=lerp(.9,2.5,S.eye);
  archGlows.forEach(g=>g.s.material.opacity=lerp(.2,.55,S.eye));
  clown.group.rotation.z=Math.sin(S.time*1.1)*.035*S.eye; clown.group.rotation.y=Math.sin(S.time*.7)*.05*S.eye;

  /* جهاز الأركيد المحدد فقط */
  arcade.list.forEach(c=>{
    if(!c.isChosen) return;
    const d=Math.hypot(player.x-c.x,player.z-c.z);
    const target=(d<arcade.radius&&player.x>2)?1:0;
    c.lit=clamp(c.lit+(target?dt*.9:-dt*.5),0,1);
    const fl=.9+.1*Math.sin(S.time*23)*Math.sin(S.time*7.3);
    c.scrMat.emissiveIntensity=c.lit*1.5*fl; c.marqMat.emissiveIntensity=c.lit*.9*fl;
    c.glow.s.material.opacity=c.lit*.55;
    arcade.light.intensity=c.lit*9*fl;
    if(c.lit>.02&&((S.time*20|0)%2===0)) paintArcade(S.time);
  });

  worldGameUpdate(dt); if(H.onUpdate) H.onUpdate(dt);
  /* واجهة */
  const place=player.z<-1?'in':'out';
  if(place!==S.place){S.place=place;placeEl.textContent=place==='in'?'Inside the city':'Outside the city';}
  if(performance.now()>flashUntil){
    const hp=H.prompt?H.prompt(place,dg):null;
    if(hp!==null&&hp!==undefined) setPrompt(hp);
    else if(place==='in') setPrompt('The path is open · Drag to look around');
    else if(gate.state==='closed') setPrompt(dg<7.6?'Press E or click the gate to open':'Approach the gate');
    else if(gate.state==='opening') setPrompt('…');
    else setPrompt('Enter the city');
  }
}

/* حركة الزينة الثابتة (وميض خفيف) */
function ambient(t){
  flick.forEach(f=>{f.light.intensity=f.base*(.93+.07*Math.sin(t*2.3+f.ph)+.03*Math.sin(t*11+f.ph*2));});
  glows.forEach(g=>{ if(g.fl&&g.s.material.opacity>0) g.s.material.opacity=g.base*(.88+.12*Math.sin(t*2.7+g.ph)); });
}
function follow(){
  moonL.position.set(player.x-16,34,player.z+22);
  moonL.target.position.set(player.x,0,player.z-4); moonL.target.updateMatrixWorld();
  sky.position.copy(camera.position);
}
function renderOnce(){ if(H.render&&H.render(renderer)) return; follow(); renderer.render(scene,camera); }

/* ───────────────────────── الحلقة + الإيقاف عند اختفاء النافذة ───────────────────────── */
let raf=0,last=0,fcount=0;
function frame(now){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000); last=now;
  if(S.started&&!S.paused) update(dt); else S.time+=dt;
  ambient(S.time); if(!(H.throttle()&&((fcount++)&3))) renderOnce();
}
function startLoop(){ if(S.running) return; S.running=true; last=performance.now(); raf=requestAnimationFrame(frame); }
function stopLoop(){ S.running=false; cancelAnimationFrame(raf); }
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ stopLoop(); for(const k in keys)keys[k]=false; } else if(!S.paused||!S.started) startLoop(); });

/* أزرار الواجهة */
const overlay=$('overlay'),startBtn=$('startBtn');
function setPaused(p){
  S.paused=p;
  if(p){ overlay.classList.remove('hide'); startBtn.textContent='Resume'; for(const k in keys)keys[k]=false; setTimeout(()=>{ if(S.paused) stopLoop(); },120); }
  else { overlay.classList.add('hide'); startLoop(); }
}
startBtn.addEventListener('click',()=>{ if(!S.started){S.started=true; overlay.classList.add('hide'); startLoop(); if(H.onStart) H.onStart();} else setPaused(false); });
$('bPause').addEventListener('click',()=>{ if(S.started&&!S.paused) setPaused(true); });
$('bGate').addEventListener('click',()=>{ setPose(START.x,START.z,START.yaw,START.pitch); });
$('bHelp').addEventListener('click',()=>$('help').classList.toggle('on'));

fit(); applyCamera(); setPrompt(''); startLoop();

/* واجهة اختبار (للمطوّر فقط) */
window.FC={THREE,scene,camera,renderer,player,S,keys,gate,arcade,hooks:H,setPrompt,flashPrompt,tryOpenGate,interact,update,renderOnce,startLoop,stopLoop,setPose,T,M,MAT,mk,box,cyl,sph,glow,signTex,signMat,canvasTex,clamp,lerp,world:{LAB,MEMR,MARLOW,GW,setBeacon,hideBeacon,unseal,POI,CHASM,BOUNDS,addBox,addCircle,BOXES,CIRCLES,lantern,pointLight}};
window.__fc={MERGED,S,player,gate,arcade,camera,scene,renderer,keys,BOXES,CIRCLES,START,update,renderOnce,setPose,tryOpenGate,startLoop,stopLoop,
  look:(dx,dy)=>{player.yaw-=dx;player.pitch=clamp(player.pitch-dy,-1.25,1.25);},
  project:(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(camera);return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight,z:v.z};},
  info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geos:renderer.info.memory.geometries,tex:renderer.info.memory.textures,pr:renderer.getPixelRatio()}),
  lights:()=>{let n=0;scene.traverse(o=>{if(o.isLight)n++;});return n;}};
})();