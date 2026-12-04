/* ride.js: "Draw to Play". The player draws one rail across a gap, watches it take the shape of the stroke,
 * boards the cart and rides to the entrance of the House of Mirrors. Own Three.js scene, rendered with the city's renderer. */
(function(){
'use strict';
const {FC,Game}=window,T=FC.THREE,Kit=window.Kit,City=Game.City,$=id=>document.getElementById(id);
const el=$('uiRide'),ink=$('rdInk'),ictx=ink.getContext('2d'),promptEl=$('rdPrompt'),goalEl=$('rdGoal'),btnBoard=$('rdBoard'),btnRetry=$('rdRetry'),btnEnter=$('rdEnter'),pinEl=$('rdPin'),tray=$('rdTray');
const UP=new T.Vector3(0,1,0);
const Lp=new T.Vector3(-5,0,0),Rp=new T.Vector3(5.5,.6,0);
const CART_X=-7.4,STOP_Z=-15.6;
const DRAW_CAM={p:new T.Vector3(-7.6,2.9,8.8),t:new T.Vector3(1.6,1.1,-4)};
const INTRO_CAM={p:new T.Vector3(8.5,3.6,-6.5),t:new T.Vector3(18,3.8,-22)};
let built=false,scene,cam,M,mats,keys=Kit.keyTracker();
let cartG,cartAv,wheels=[],headGlow,sparks,sparkPos,sparkLife,sparkI=0,endRings=[],wfTex,wheelSpin=0;
let bridgeGrp=null,bridgeTrack=null,leftTrack,rightTrack,buildHead;
let gen=0;
const S={phase:'intro',t:0,raw:[],drawing:false,fail:null,pointer:null,tries:0,fails:0,path:null,total:0,rideT:0,rideDur:1,boardT:0,boarded:false,camBlend:0,arrivedT:0,punched:false,entering:false,shake:0};
function lerpV(a,b,k,out){ return out.copy(a).lerp(b,k); }
const ease=k=>k*k*(3-2*k);
/* ═════════════ scene ═════════════ */
function skyTex(){
  const c=Kit.cnv(8,512),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);
  gr.addColorStop(0,'#1f1640'); gr.addColorStop(.38,'#5a2f66'); gr.addColorStop(.6,'#b2506a'); gr.addColorStop(.78,'#f0905a'); gr.addColorStop(.9,'#f7c27a'); gr.addColorStop(1,'#3a2438');
  g.fillStyle=gr; g.fillRect(0,0,8,512); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t;
}
function cloudTex(seed){
  const c=Kit.cnv(256,96),g=c.getContext('2d'),r=Kit.rng(seed);
  for(let i=0;i<14;i++){ const x=30+r()*196,y=30+r()*36,rr=18+r()*30,gr=g.createRadialGradient(x,y,0,x,y,rr); gr.addColorStop(0,'rgba(255,190,150,.5)'); gr.addColorStop(1,'rgba(255,150,130,0)'); g.fillStyle=gr; g.fillRect(0,0,256,96); }
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t;
}
function waterTex(){
  const c=Kit.cnv(128,256),g=c.getContext('2d'),r=Kit.rng(77);
  g.fillStyle='rgba(200,225,245,.55)'; g.fillRect(0,0,128,256);
  for(let i=0;i<70;i++){ const x=r()*128,w=1+r()*5,y=r()*256,h=30+r()*110; const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(.5,'rgba(255,255,255,'+(.3+r()*.5)+')'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(x,y,w,h); g.fillRect(x,y-256,w,h); }
  const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace; return t;
}
function stripeTex(c1,c2,n){
  const c=Kit.cnv(256,32),g=c.getContext('2d'); for(let i=0;i<n;i++){ g.fillStyle=i%2?c1:c2; g.fillRect(i*256/n,0,256/n+1,32); }
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.wrapS=T.RepeatWrapping; return t;
}
function plank(w,d,h,mat,x,y,z,g){ const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); (g||scene).add(m); return m; }
function lampPost(x,y,z,h,withLight){
  const g=new T.Group(); g.position.set(x,y,z);
  const base=new T.Mesh(new T.CylinderGeometry(.16,.22,.5,10),M.brass); base.position.y=.25; g.add(base);
  const pole=new T.Mesh(new T.CylinderGeometry(.05,.07,h,8),M.brass); pole.position.y=h/2; g.add(pole);
  const cup=new T.Mesh(new T.CylinderGeometry(.2,.1,.14,10),M.brass); cup.position.y=h; g.add(cup);
  const glass=new T.Mesh(new T.CylinderGeometry(.17,.14,.34,10),M.bulb); glass.position.y=h+.25; g.add(glass);
  const cap=new T.Mesh(new T.ConeGeometry(.22,.2,10),M.brass); cap.position.y=h+.5; g.add(cap);
  g.add(Kit.glowPoints([0,h+.25,0],2.4,0xffc062,.9));
  if(withLight){ const L=new T.PointLight(0xffb060,22,16,1.6); L.position.set(0,h+.3,0); g.add(L); }
  scene.add(g); return g;
}
function stanchions(x0,x1,z,y,n){
  const pts=[];
  for(let i=0;i<n;i++){
    const x=x0+(x1-x0)*i/(n-1),g=new T.Group(); g.position.set(x,y,z);
    const b=new T.Mesh(new T.CylinderGeometry(.2,.26,.12,12),M.brass); b.position.y=.06; g.add(b);
    const p=new T.Mesh(new T.CylinderGeometry(.045,.055,1.1,8),M.brass); p.position.y=.62; g.add(p);
    const s=new T.Mesh(new T.SphereGeometry(.12,12,10),M.brass); s.position.y=1.22; g.add(s); scene.add(g); pts.push(new T.Vector3(x,y+1.08,z));
  }
  const rope=new T.MeshStandardMaterial({color:0x9a1428,roughness:.9});
  for(let i=0;i<n-1;i++){
    const a=pts[i],b=pts[i+1],mid=a.clone().lerp(b,.5); mid.y-=.32;
    const cv=new T.QuadraticBezierCurve3(a,mid.clone().setY(mid.y-.1),b);
    const tube=new T.Mesh(new T.TubeGeometry(cv,14,.045,6,false),rope); scene.add(tube);
  }
}
function ferris(x,y,z,r){
  const g=new T.Group(); g.position.set(x,y,z); const wheel=new T.Group(); g.add(wheel);
  const rim=new T.Mesh(new T.TorusGeometry(r,.18,6,48),M.brass); wheel.add(rim);
  const rim2=new T.Mesh(new T.TorusGeometry(r*.55,.12,6,32),M.brass); wheel.add(rim2);
  const bp=[],cabs=[]; 
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2,sp=new T.Mesh(new T.BoxGeometry(r*2,.1,.1),M.brassDim); sp.rotation.z=a; if(i<6) wheel.add(sp);
    const cx=Math.cos(a)*r,cy=Math.sin(a)*r,cab=new T.Group(); cab.position.set(cx,cy,0);
    const body=new T.Mesh(new T.BoxGeometry(1.5,1.1,1.2),new T.MeshStandardMaterial({color:i%2?0xc0283c:0xf0dcb0,roughness:.6})); body.position.y=-.7; cab.add(body);
    const roof=new T.Mesh(new T.ConeGeometry(1.1,.5,4),M.brass); roof.position.y=-.02; roof.rotation.y=Math.PI/4; cab.add(roof); wheel.add(cab); cabs.push(cab);
  }
  for(let i=0;i<48;i++){ const a=i/48*Math.PI*2; bp.push(Math.cos(a)*r,Math.sin(a)*r,.2); }
  wheel.add(Kit.glowPoints(bp,1.3,0xffc470,.8));
  const star=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.3,16),M.brass); star.rotation.x=Math.PI/2; wheel.add(star);
  for(const sx of [-1,1]){ const leg=new T.Mesh(new T.BoxGeometry(.4,r*1.15,.4),M.brassDim); leg.position.set(sx*r*.42,-r*.52,0); leg.rotation.z=sx*.38; g.add(leg); }
  scene.add(g); return {g,wheel,cabs};
}
function carousel(x,y,z){
  const g=new T.Group(); g.position.set(x,y,z);
  const base=new T.Mesh(new T.CylinderGeometry(3.4,3.6,.5,24),Kit.wood(0x6a3a22,31,3,1)); base.position.y=.25; g.add(base);
  const tex=stripeTex('#c0283c','#f3e2bc',12); tex.repeat.set(1,1);
  const roof=new T.Mesh(new T.ConeGeometry(3.9,2.2,24,1,true),new T.MeshStandardMaterial({map:tex,roughness:.7,side:T.DoubleSide})); roof.position.y=4.6; g.add(roof);
  const rim=new T.Mesh(new T.CylinderGeometry(3.9,3.9,.4,24,1,true),new T.MeshStandardMaterial({color:0x8a1c2c,roughness:.7,side:T.DoubleSide})); rim.position.y=3.5; g.add(rim);
  const ctr=new T.Mesh(new T.CylinderGeometry(.5,.5,3.4,12),M.brass); ctr.position.y=1.9; g.add(ctr);
  const bp=[]; for(let i=0;i<10;i++){ const a=i/10*Math.PI*2,px=Math.cos(a)*2.6,pz=Math.sin(a)*2.6; const pole=new T.Mesh(new T.CylinderGeometry(.04,.04,3,6),M.brass); pole.position.set(px,2,pz); g.add(pole); const horse=new T.Mesh(new T.CapsuleGeometry(.22,.5,4,8),new T.MeshStandardMaterial({color:i%2?0xf2e3c0:0xd8d0e0,roughness:.5})); horse.rotation.x=Math.PI/2; horse.position.set(px,1.6+(i%2)*.25,pz); horse.rotation.z=a; g.add(horse); }
  for(let i=0;i<32;i++){ const a=i/32*Math.PI*2; bp.push(Math.cos(a)*3.9,3.3,Math.sin(a)*3.9); }
  g.add(Kit.glowPoints(bp,.9,0xffc470,.9)); const star=new T.Mesh(new T.SphereGeometry(.2,8,6),M.bulb); star.position.y=5.8; g.add(star);
  scene.add(g); return g;
}
function coaster(){
  const g=new T.Group(),pts=[]; for(let i=0;i<=40;i++){ const t=i/40; pts.push(new T.Vector3(-60+t*100,14+Math.sin(t*9)*7+Math.sin(t*3)*5,-52)); }
  const cv=new T.CatmullRomCurve3(pts),mat=new T.MeshStandardMaterial({color:0x4a2a44,roughness:.8});
  for(const o of [-.5,.5]){ const tb=new T.Mesh(new T.TubeGeometry(cv,120,.16,5,false),mat); tb.position.z=o; g.add(tb); }
  const N=34,im=new T.InstancedMesh(new T.BoxGeometry(.3,1,.3),mat,N),m4=new T.Matrix4();
  for(let i=0;i<N;i++){ const p=cv.getPoint(i/(N-1)),h=p.y+20; m4.makeScale(1,h,1); m4.setPosition(p.x,p.y-h/2,p.z); im.setMatrixAt(i,m4); } g.add(im); scene.add(g);
}
/* house of mirrors exterior: the destination */
function house(x,y,z){
  const g=new T.Group(); g.position.set(x,y,z);
  const wallM=new T.MeshStandardMaterial({color:0xffffff,map:Kit.tex(Kit.damaskCanvas(0x5a1426,0xc79a4a,4,{stains:true}),5,3),roughness:.85});
  plank(26,3,10,wallM,0,5,0,g);
  plank(26.6,3.4,.6,M.brassDim,0,10.1,0,g); plank(26.6,3.4,.5,M.brassDim,0,.35,0,g);
  const roof=new T.Shape(); roof.moveTo(-13.3,0); roof.lineTo(0,5.4); roof.lineTo(13.3,0); roof.closePath();
  const pg=new T.Mesh(new T.ExtrudeGeometry(roof,{depth:2.6,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:1}),new T.MeshStandardMaterial({color:0x7a1a30,roughness:.8})); pg.position.set(0,10.4,-1.3); g.add(pg);
  const edge=[new T.Vector3(-13.3,10.5,1.6),new T.Vector3(0,15.9,1.6),new T.Vector3(13.3,10.5,1.6)];
  g.add(Kit.bulbString(edge[0],edge[1],0,16,mats)); g.add(Kit.bulbString(edge[1],edge[2],0,16,mats));
  g.add(Kit.bulbString(new T.Vector3(-13,10.2,1.7),new T.Vector3(13,10.2,1.7),0,34,mats));
  const star=new T.Mesh(new T.CylinderGeometry(1.7,1.7,.4,20),new T.MeshStandardMaterial({map:Kit.tex(Kit.starCanvas(0x7a1020,0xf0c060),1,1),roughness:.5,metalness:.4,emissive:0x552200,emissiveMap:null})); star.rotation.x=Math.PI/2; star.position.set(0,12.6,1.7); g.add(star);
  g.add(Kit.glowPoints([0,12.6,2.2],8,0xffb860,.5));
  /* door: gilded arch, curtains, warm light */
  const door=Kit.frame(3.6,5.6,{style:'arch',t:.4,d:.3},M); door.position.set(0,3.2,1.5); g.add(door);
  /* a short lit passage behind the door gives the entrance depth */
  const gradTex=(c1,c2)=>{ const c=Kit.cnv(4,128),k=c.getContext('2d'),gr=k.createLinearGradient(0,0,0,128); gr.addColorStop(0,c1); gr.addColorStop(1,c2); k.fillStyle=gr; k.fillRect(0,0,4,128); return Kit.tex(c,1,1); };
  const inner=new T.Mesh(new T.PlaneGeometry(3.6,5.6),new T.MeshBasicMaterial({map:gradTex('#fff0c8','#f6b46a')})); inner.position.set(0,3.2,-1.9); g.add(inner);
  const sideM=new T.MeshStandardMaterial({map:Kit.tex(Kit.velvetCanvas(0x7a1226,8,.4),2,1),roughness:.9,side:T.DoubleSide,emissive:0x3a0a10,emissiveIntensity:.7});
  for(const sx of [-1,1]){ const w2=new T.Mesh(new T.PlaneGeometry(3.4,5.6),sideM); w2.position.set(sx*1.8,3.2,-.2); w2.rotation.y=Math.PI/2; g.add(w2); }
  const ceil2=new T.Mesh(new T.PlaneGeometry(3.6,3.4),new T.MeshBasicMaterial({color:0xf2b672})); ceil2.rotation.x=Math.PI/2; ceil2.position.set(0,6,-.2); g.add(ceil2);
  const cp2=new T.Mesh(new T.PlaneGeometry(3.6,3.4),Kit.velvet(0x9a1830,3,1,1,.8)); cp2.rotation.x=-Math.PI/2; cp2.position.set(0,.03,-.2); g.add(cp2);
  g.add(Kit.glowPoints([0,3.2,-1.6],9,0xffd89a,.55));
  for(const sx of [-1,1]){ const cu=Kit.curtain(1.5,5.8,{color:0x8a1428,seed:7,amp:.1,tassel:-sx},M); cu.position.set(sx*2.2,3.2,1.75); g.add(cu); }
  const dl=new T.PointLight(0xffc27a,60,24,1.6); dl.position.set(0,3,5); g.add(dl);
  /* flanking mirrors */
  const glassM=new T.MeshStandardMaterial({color:0xaec2d6,metalness:1,roughness:.06,envMapIntensity:1.6});
  for(const sx of [-1,1])for(const k of [0,1]){
    const px=sx*(7.2+k*4.6),w=k?2.4:3.0,h=k?5:6;
    const f=Kit.frame(w,h,{style:k?'deco':'shell',t:.34,d:.26},M); f.position.set(px,k?4.1:4.6,1.55); g.add(f);
    const m=new T.Mesh(new T.PlaneGeometry(w,h),glassM); m.position.set(px,k?4.1:4.6,1.56); g.add(m);
    const sc=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:Kit.tex(Kit.sheenCanvas(),1,1),transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false})); sc.position.set(px,k?4.1:4.6,1.58); g.add(sc);
  }
  /* entrance platform and red carpet that ends the ride */
  plank(30,12,.5,Kit.wood(0x6a4026,12,6,2),0,-.25,8.2,g);
  const carpet=new T.Mesh(new T.PlaneGeometry(3.2,10),Kit.velvet(0x9a1830,3,1,3,.8)); carpet.rotation.x=-Math.PI/2; carpet.position.set(0,.02,7); g.add(carpet);
  for(const sx of [-1,1]){ const s=new T.Mesh(new T.PlaneGeometry(.12,10),M.brassDim); s.rotation.x=-Math.PI/2; s.position.set(sx*1.7,.03,7); g.add(s); }
  /* light shaft above the door: "this is where you are going" */
  const sh=new T.Mesh(new T.CylinderGeometry(1.5,2.8,22,20,1,true),new T.MeshBasicMaterial({color:0xffc878,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); sh.position.set(0,20,2.4); g.add(sh);
  scene.add(g); g.userData.shaft=sh; return g;
}
function build(){
  scene=new T.Scene(); scene.background=new T.Color(0x3a2438); scene.fog=new T.FogExp2(0x6a4262,.0125);
  cam=new T.PerspectiveCamera(50,1,.1,500);
  scene.environment=Kit.makeEnv({top:'#241446',mid:'#8a4a5a',low:'#f08a50',floor:'#2a1620'},{r:.5,g:.9,b:1.6});
  mats=M=Kit.mats();
  const sky=new T.Mesh(new T.SphereGeometry(300,24,16),new T.MeshBasicMaterial({map:skyTex(),side:T.BackSide,fog:false,depthWrite:false})); sky.renderOrder=-10; scene.add(sky);
  for(let i=0;i<7;i++){ const sp=new T.Sprite(new T.SpriteMaterial({map:cloudTex(i+3),fog:false,transparent:true,opacity:.7,depthWrite:false})); sp.scale.set(90,34,1); sp.position.set(-120+i*50,45+(i%3)*14,-210); scene.add(sp); }
  scene.add(new T.HemisphereLight(0x9a78b8,0x3a2028,1.15));
  const sun=new T.DirectionalLight(0xffa86a,2.0); sun.position.set(22,10,-18); scene.add(sun);
  const fill=new T.DirectionalLight(0x7a90d8,.55); fill.position.set(-14,8,16); scene.add(fill);
  /* cliffs and chasm */
  const rk=(w,h,d,x,y,z,seed,c1,c2)=>{ const r=Kit.rock(w,h,d,seed,c1,c2,4); r.position.set(x,y,z); scene.add(r); return r; };
  rk(34,50,22,-22.4,-25.5,-3,3,0xa87a86,0x3a2a42);
  rk(46,50,34,28.9,-25.5,-9,5,0xa87a86,0x3a2a42);
  rk(70,60,14,-6,-30,-32,8,0x6a4a62,0x241a2c);
  rk(10,40,12,0,-22,-26,9,0x6a4a62,0x241a2c);
  const bk=[[ -4,-6,-18],[ 4,-8,-19]];
  /* decks (wood planks over the rock) */
  const deckMat=Kit.wood(0x6a4a3a,17,6,1.2,6);
  plank(34,22,.3,deckMat,-22.4,-.3,-3,scene); plank(46,34,.3,deckMat,28.9,-.3,-9,scene);
  /* shrubs on the ledges */
  const shr=Kit.rng(12); for(let i=0;i<22;i++){ const side=i%2?1:-1,bx=side>0?7+shr()*14:-6.2-shr()*9,bz=side>0?(-16-shr()*6):(-6+shr()*3),sz=.25+shr()*.4; const b=new T.Mesh(new T.IcosahedronGeometry(sz,0),new T.MeshStandardMaterial({color:new T.Color().setHSL(.33+shr()*.08,.45,.18+shr()*.1),flatShading:true,roughness:1})); b.position.set(bx,-.1+sz*.35,bz-(i%3)*2); b.scale.y=.7; scene.add(b); }
  /* foreground drapery and brass stanchions */
  stanchions(-15,-2.2,7.4,-.15,7); stanchions(8.5,16,6.2,-.15,5);
  for(let i=0;i<3;i++){ const b=new T.Mesh(new T.PlaneGeometry(1.4,3.2),new T.MeshStandardMaterial({map:Kit.tex(Kit.starCanvas(0x8a1428,0xe8b850),1,1),roughness:.8,side:T.DoubleSide})); b.position.set(-24+i*4.5,2.3,3.2); scene.add(b); const pl=new T.Mesh(new T.CylinderGeometry(.04,.04,4.2,6),M.brass); pl.position.set(-24+i*4.5,2.1,3.3); scene.add(pl); }
  /* lamp posts (two with real light) */
  lampPost(-12.6,-.15,2.4,2.6,true); lampPost(9.2,-.15,3.2,2.6,true); lampPost(-20,-.15,2.6,2.6,false); lampPost(24,-.15,3,2.6,false); lampPost(14.2,-.15,-15.4,2.6,false); lampPost(21.8,-.15,-15.4,2.6,false);
  /* distant fairground */
  const fw=ferris(-14,18,-44,11); S.ferris=fw;
  carousel(-24,-.3,-12);
  coaster();
  for(let i=0;i<10;i++){ const x=-46+i*5.4,tr=new T.Mesh(new T.ConeGeometry(2.2+(i%3),6+(i%4)*2,6),new T.MeshStandardMaterial({color:0x2c2a3e,roughness:1,flatShading:true})); tr.position.set(x,12+(i%3),-48-(i%2)*4); scene.add(tr); }
  /* waterfall */
  wfTex=waterTex(); wfTex.repeat.set(1,1.5);
  const wf=new T.Mesh(new T.PlaneGeometry(3.4,34),new T.MeshBasicMaterial({map:wfTex,transparent:true,opacity:.85,depthWrite:false,fog:true})); wf.position.set(0,-14.5,-19.8); scene.add(wf);
  const lip=new T.Mesh(new T.BoxGeometry(5,.8,1.4),new T.MeshStandardMaterial({color:0x3a2a3a,roughness:1})); lip.position.set(0,2.2,-20.4); scene.add(lip);
  const mist=[],rr=Kit.rng(5); for(let i=0;i<40;i++) mist.push((rr()-.5)*8,-30+rr()*4,-19.5+rr()*3);
  scene.add(Kit.glowPoints(mist,5,0xcfe0ff,.22));
  /* the house of mirrors, far right: the destination */
  S.house=house(18,0,-22);
  /* string lights across the gap */
  const sg=Kit.bulbString(new T.Vector3(-12.6,3.2,2.4),new T.Vector3(9.2,3.2,3.2),1.1,26,mats); scene.add(sg);
  scene.add(Kit.bulbString(new T.Vector3(9.2,3.2,3.2),new T.Vector3(24,3.2,3),.7,16,mats));
  scene.add(Kit.bulbString(new T.Vector3(-20,3.2,2.6),new T.Vector3(-12.6,3.2,2.4),.6,10,mats));
  /* tracks */
  leftTrack=makeTrack(new T.LineCurve3(new T.Vector3(-34,0,0),Lp.clone()),{});
  leftTrack.setFrac(1); scene.add(leftTrack.group);
  const rc=new T.CatmullRomCurve3([Rp.clone(),new T.Vector3(9.5,.6,0),new T.Vector3(13.5,.6,-.8),new T.Vector3(16.6,.6,-4),new T.Vector3(18,.6,-8.5),new T.Vector3(18,.6,-12),new T.Vector3(18,.6,-15.8)],false,'centripetal');
  rightTrack=makeTrack(rc,{}); rightTrack.setFrac(1); scene.add(rightTrack.group); S.rightCurve=rc;
  /* buffer at the end of the line, in front of the door */
  const bf=new T.Group(); bf.position.set(18,.6,-16.1); const bar=new T.Mesh(new T.BoxGeometry(1.7,.22,.2),M.brass); bar.position.y=.34; bf.add(bar);
  for(const sx of [-.7,.7]){ const sp=new T.Mesh(new T.SphereGeometry(.14,10,8),M.brass); sp.position.set(sx,.34,0); bf.add(sp); const pst=new T.Mesh(new T.BoxGeometry(.12,.45,.12),M.brassDim); pst.position.set(sx,.14,.06); bf.add(pst); }
  scene.add(bf);
  /* rail ends: lamp + pulsing ring that read from far away */
  for(const P of [Lp,Rp]){
    const ring=new T.Mesh(new T.TorusGeometry(.8,.045,8,40),new T.MeshBasicMaterial({color:0xffd070,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    ring.position.copy(P).add(new T.Vector3(0,.25,0)); scene.add(ring); endRings.push(ring);
    const cap=new T.Mesh(new T.CylinderGeometry(.09,.09,1.7,8),M.brass); cap.rotation.x=Math.PI/2; cap.position.copy(P).add(new T.Vector3(0,.04,0)); scene.add(cap);
    scene.add(Kit.glowPoints([P.x,P.y+.35,P.z],3.2,0xffc870,.9));
  }
  /* cart */
  makeCart(); scene.add(cartG);
  placeCart(0,true);
  /* builder light that runs along the new rail */
  buildHead=new T.Mesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:new T.Color().setRGB(3,2.4,1.2),fog:false})); buildHead.visible=false; scene.add(buildHead);
  buildHead.add(new T.PointLight(0xffcc70,26,9,1.6));
  /* sparks */
  sparkPos=new Float32Array(30*3); sparkLife=new Float32Array(30);
  sparks=Kit.glowPoints(sparkPos,.35,0xffd890,1); sparks.geometry.attributes.position.setUsage(T.DynamicDrawUsage); scene.add(sparks);
  for(let i=0;i<30;i++) sparkPos[i*3+1]=-999;
  built=true;
}
/* ═════════════ track builder ═════════════ */
function makeTrack(curve,o){
  const len=curve.getLength(),n=Math.max(6,Math.round(len/.25)),P=curve.getSpacedPoints(n);
  const tans=P.map((p,i)=>P[Math.min(n,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize());
  const lat=tans.map(t=>new T.Vector3().crossVectors(UP,t).normalize());
  const g=new T.Group(),ranges=[],insts=[];
  const rmat=o.gold?M.brass:M.brassDim;
  for(const s of [-1,1]){
    const pts=P.map((p,i)=>p.clone().addScaledVector(lat[i],s*.55).add(new T.Vector3(0,.03,0)));
    const tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,.05,6,false),rmat); g.add(tb); ranges.push({m:tb,seg:n,per:36});
  }
  const ns=Math.max(2,Math.floor(len/.5)),sl=new T.InstancedMesh(new T.BoxGeometry(.17,.1,1.6),Kit.wood(0x5a3820,23,1,3),ns),m4=new T.Matrix4(),zx=new T.Vector3(),yy=new T.Vector3();
  for(let i=0;i<ns;i++){ const k=Math.min(n,Math.round(i*n/(ns-1))),t=tans[k],l=lat[k]; yy.crossVectors(l,t).normalize(); m4.makeBasis(t,yy,l); m4.setPosition(P[k].x,P[k].y-.07,P[k].z); sl.setMatrixAt(i,m4); }
  g.add(sl); insts.push({m:sl,per:1,units:ns});
  if(o.trestle){
    const nb=Math.max(2,Math.floor(len/1.5)),LV=[-1.6,-6.2,-10.8,-15.4,-20,-24.6],woodM=M.woodT||(M.woodT=Kit.wood(0x5a3a22,29,1,3));
    const post=new T.InstancedMesh(new T.BoxGeometry(.2,1,.2),woodM,nb*2),beam=new T.InstancedMesh(new T.BoxGeometry(.14,.16,1),woodM,nb*7),dia=new T.InstancedMesh(new T.BoxGeometry(.1,.1,1),woodM,nb*14);
    const zero=new T.Matrix4().makeScale(0,0,0); for(let i=0;i<beam.count;i++) beam.setMatrixAt(i,zero); for(let i=0;i<dia.count;i++) dia.setMatrixAt(i,zero);
    let bi=0,di=0,pi=0; const q=new T.Quaternion(),sc=new T.Vector3(),pos=new T.Vector3(),dl=new T.Vector3(),bz=new T.Matrix4();
    for(let b=0;b<nb;b++){
      bi=b*7; di=b*14; const k=Math.min(n,Math.round((b+.5)*n/nb)),p=P[k],t=tans[k],l=lat[k],bot=-26,H=p.y-bot;
      yy.crossVectors(l,t).normalize(); m4.makeBasis(t,yy,l); q.setFromRotationMatrix(m4);
      for(const s of [-1,1]){ sc.set(1,H,1); pos.set(p.x+l.x*s*.85,bot+H/2-.3,p.z+l.z*s*.85); m4.compose(pos,q,sc); post.setMatrixAt(pi++,m4); }
      const lv=[p.y-.75].concat(LV.filter(y=>y<p.y-2.3));
      for(let i=0;i<lv.length;i++){
        sc.set(1,1,1.7); pos.set(p.x,lv[i],p.z); m4.compose(pos,q,sc); beam.setMatrixAt(bi++,m4);
        if(i<lv.length-1){ const dy=lv[i]-lv[i+1]; for(const sg of [-1,1]){ dl.set(0,0,0).addScaledVector(l,1.7*sg).addScaledVector(UP,-dy); const ln=dl.length(); dl.normalize(); bz.makeBasis(t,new T.Vector3().crossVectors(dl,t).normalize(),dl); const q2=new T.Quaternion().setFromRotationMatrix(bz); sc.set(1,1,ln); pos.set(p.x-l.x*.85*sg,(lv[i]+lv[i+1])/2,p.z-l.z*.85*sg); m4.compose(pos,q2,sc); dia.setMatrixAt(di++,m4); } }
      }
    }
    g.add(post,beam,dia); insts.push({m:post,per:2,units:nb},{m:beam,per:7,units:nb},{m:dia,per:14,units:nb});
    /* stringers under the sleepers */
    for(const s of [-1,1]){ const pts=P.map((p,i)=>p.clone().addScaledVector(lat[i],s*.85).add(new T.Vector3(0,-.2,0))); const tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,.1,4,false),woodM); g.add(tb); ranges.push({m:tb,seg:n,per:16}); }
  }
  if(o.guard){
    for(const s of [-1,1]){ const pts=P.map((p,i)=>p.clone().addScaledVector(lat[i],s*1.05).add(new T.Vector3(0,.85,0))); const tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,.04,6,false),M.brass); g.add(tb); ranges.push({m:tb,seg:n,per:36});
      const np=Math.floor(len/1.6)+1,pp=new T.InstancedMesh(new T.CylinderGeometry(.035,.035,.9,6),M.brassDim,np); for(let i=0;i<np;i++){ const k=Math.min(n,Math.round(i*n/Math.max(1,np-1))); m4.makeTranslation(P[k].x+lat[k].x*s*1.05,P[k].y+.4,P[k].z+lat[k].z*s*1.05); pp.setMatrixAt(i,m4); } g.add(pp); insts.push({m:pp,per:1,units:np}); }
  }
  return {group:g,curve,len,P,
    setFrac(f){ f=Math.max(0,Math.min(1,f)); for(const r of ranges){ r.m.geometry.setDrawRange(0,Math.floor(f*r.seg)*r.per); } for(const i of insts){ i.m.count=Math.floor(f*i.units+1e-6)*i.per; } },
    dispose(){ g.traverse(c=>{ if(c.geometry) c.geometry.dispose(); }); }
  };
}
/* ═════════════ cart ═════════════ */
function makeCart(){
  const g=new T.Group(),red=new T.MeshStandardMaterial({color:0xb01c30,roughness:.38,metalness:.1,envMapIntensity:.9}),vel=Kit.velvet(0x8a1224,19,1.2,1,.7);
  const side=new T.Shape(); side.moveTo(-1.15,.42); side.lineTo(1.12,.42); side.quadraticCurveTo(1.42,.46,1.34,.82); side.lineTo(1.18,.9); side.lineTo(.35,.86); side.quadraticCurveTo(-.2,.82,-.55,.92); side.lineTo(-1.05,1.0); side.quadraticCurveTo(-1.28,1.1,-1.24,1.34); side.lineTo(-1.14,1.4); side.quadraticCurveTo(-1.38,1.0,-1.3,.7); side.closePath();
  const sg=new T.ExtrudeGeometry(side,{depth:.09,bevelEnabled:true,bevelSize:.035,bevelThickness:.03,bevelSegments:2}); sg.rotateY(-Math.PI/2);
  for(const sx of [-1,1]){ const s=new T.Mesh(sg,red); s.position.set(sx*.7+(sx<0?.09:0),0,0); s.scale.x=1; g.add(s);
    const badge=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.MeshStandardMaterial({map:Kit.tex(Kit.starCanvas(0x8a1428,0xf0c060),1,1),roughness:.5,metalness:.3,side:T.DoubleSide})); badge.position.set(sx*.8,.66,.1); badge.rotation.y=sx*Math.PI/2; g.add(badge);
    const trim=new T.CatmullRomCurve3([[-1.25,1.36],[-1.0,1.03],[-.55,.94],[.35,.88],[1.18,.92],[1.36,.83]].map(p=>new T.Vector3(sx*.77,p[1],p[0])));
    g.add(new T.Mesh(new T.TubeGeometry(trim,24,.032,6,false),M.brass));
  }
  /* floor, seat, back roll (worn red velvet) */
  const fl=new T.Mesh(new T.BoxGeometry(1.4,.08,2.4),Kit.wood(0x3a2418,6,1,2)); fl.position.set(0,.44,.1); g.add(fl);
  const seat=new T.Mesh(new T.BoxGeometry(1.3,.24,.8),vel); seat.position.set(0,.6,-.55); g.add(seat);
  const back=new T.Mesh(new T.CapsuleGeometry(.2,1.2,6,12),vel); back.rotation.z=Math.PI/2; back.position.set(0,1.08,-1.08); g.add(back);
  const bmat=M.brass,bg=new T.SphereGeometry(.028,6,5),bi=new T.InstancedMesh(bg,bmat,12),m4=new T.Matrix4(); let k=0;
  for(let a=0;a<4;a++)for(let b=0;b<3;b++){ m4.makeTranslation(-.45+a*.3,1.1+(b-1)*.08,-.88); bi.setMatrixAt(k++,m4); } g.add(bi);
  const front=new T.Mesh(new T.BoxGeometry(1.4,.34,.1),red); front.position.set(0,.62,1.3); g.add(front);
  /* chassis, wheels, bumper, lamp, grab bar */
  const ch=new T.Mesh(new T.BoxGeometry(1.0,.14,2.5),M.iron); ch.position.set(0,.3,0); g.add(ch);
  for(const z of [-.8,.85]){ const ax=new T.Mesh(new T.CylinderGeometry(.04,.04,1.3,8),M.steel); ax.rotation.z=Math.PI/2; ax.position.set(0,.26,z); g.add(ax);
    for(const sx of [-1,1]){ const w=new T.Group(); w.position.set(sx*.58,.26,z); const tire=new T.Mesh(new T.CylinderGeometry(.26,.26,.11,18),M.iron); tire.rotation.z=Math.PI/2; w.add(tire); const hub=new T.Mesh(new T.CylinderGeometry(.13,.13,.13,12),M.brass); hub.rotation.z=Math.PI/2; w.add(hub); for(let i=0;i<4;i++){ const sp=new T.Mesh(new T.BoxGeometry(.05,.44,.04),M.brassDim); sp.rotation.x=i*Math.PI/4; w.add(sp); } g.add(w); wheels.push(w); } }
  const bump=new T.Mesh(new T.CylinderGeometry(.06,.06,1.2,8),M.brass); bump.rotation.z=Math.PI/2; bump.position.set(0,.5,1.5); g.add(bump);
  for(const sx of [-.6,.6]){ const bs=new T.Mesh(new T.SphereGeometry(.1,10,8),M.brass); bs.position.set(sx,.5,1.5); g.add(bs); }
  const grab=new T.Mesh(new T.TorusGeometry(.5,.03,6,20,Math.PI),M.brass); grab.position.set(0,.88,.78); g.add(grab);
  const lamp=new T.Mesh(new T.CylinderGeometry(.1,.14,.2,10),M.brass); lamp.rotation.x=Math.PI/2; lamp.position.set(0,.62,1.42); g.add(lamp);
  const lens=new T.Mesh(new T.CircleGeometry(.09,12),M.bulb); lens.position.set(0,.62,1.53); g.add(lens);
  headGlow=Kit.glowPoints([0,.62,1.6],1.6,0xffd080,.85); g.add(headGlow);
  for(const sx of [-1,1]){ const f=new T.Mesh(new T.SphereGeometry(.07,8,6),M.brass); f.position.set(sx*.68,1.4,-1.2); g.add(f); }
  const sh=Kit.blob(1.5,.0); g.add(sh);
  /* the passenger */
  cartAv=Kit.avatar({},mats); cartAv.group.scale.setScalar(.96); cartAv.group.position.set(0,-.08,-.5); cartAv.sit(true); cartAv.shadow.visible=false; cartAv.group.visible=false; g.add(cartAv.group);
  /* soft highlight ring when it is ready to board */
  const hl=new T.Mesh(new T.RingGeometry(1.5,1.62,40),new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false})); hl.rotation.x=-Math.PI/2; hl.position.y=.05; g.add(hl); g.userData.hl=hl;
  cartG=g;
}
/* ═════════════ ride path ═════════════ */
function assemblePath(){
  const pts=[]; const left=new T.LineCurve3(new T.Vector3(CART_X,0,0),Lp.clone()).getSpacedPoints(Math.round(Math.abs(CART_X-Lp.x)/.1));
  for(const p of left) pts.push(p);
  for(const p of bridgeTrack.curve.getSpacedPoints(Math.round(bridgeTrack.len/.1)).slice(1)) pts.push(p);
  for(const p of S.rightCurve.getSpacedPoints(Math.round(S.rightCurve.getLength()/.1)).slice(1)) pts.push(p);
  const d=[0]; for(let i=1;i<pts.length;i++) d.push(d[i-1]+pts[i].distanceTo(pts[i-1]));
  S.path={pts,d}; S.total=d[d.length-1];
}
function at(s,out){
  const P=S.path; s=Math.max(0,Math.min(S.total,s)); let lo=0,hi=P.d.length-1;
  while(hi-lo>1){ const m=(lo+hi)>>1; if(P.d[m]<s) lo=m; else hi=m; }
  const k=(s-P.d[lo])/((P.d[hi]-P.d[lo])||1); return out.copy(P.pts[lo]).lerp(P.pts[hi],k);
}
const _a=new T.Vector3(),_b=new T.Vector3(),_f=new T.Vector3(),_r=new T.Vector3(),_u=new T.Vector3(),_m=new T.Matrix4(),_c=new T.Vector3();
function placeCart(s,rest){
  if(rest){ cartG.position.set(CART_X,.0,0); cartG.quaternion.identity(); cartG.rotation.y=Math.PI/2; return; }
  at(s+.75,_a); at(s-.75,_b); _f.copy(_a).sub(_b).normalize(); _r.crossVectors(UP,_f).normalize(); _u.crossVectors(_f,_r).normalize();
  _m.makeBasis(_r,_u,_f); cartG.quaternion.setFromRotationMatrix(_m); cartG.position.copy(_a).add(_b).multiplyScalar(.5);
}
/* ═════════════ stroke → rail ═════════════ */
const _rc=new T.Raycaster(),_v2=new T.Vector2(),_hit=new T.Vector3(),_pl=new T.Plane(new T.Vector3(0,0,1),0);
function toPlane(px,py){
  _v2.set(px/innerWidth*2-1,-(py/innerHeight)*2+1); _rc.setFromCamera(_v2,cam); return _rc.ray.intersectPlane(_pl,_hit)?_hit.clone():null;
}
function proj(v){ const p=v.clone().project(cam); return {x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight}; }
function snapR(){ return Math.max(64,Math.min(130,innerWidth*.085)); }
function nearEnd(p,e){ return Math.hypot(p.x-e.x,p.y-e.y)<=snapR(); }
function strokeLen(a){ let s=0; for(let i=1;i<a.length;i++) s+=Math.hypot(a[i].x-a[i-1].x,a[i].y-a[i-1].y); return s; }
function evaluate(a){
  const eL=proj(Lp.clone().add(new T.Vector3(0,.2,0))),eR=proj(Rp.clone().add(new T.Vector3(0,.2,0)));
  if(a.length<2||strokeLen(a)<50) return {ok:false,msg:'Draw one line from a glowing rail end to the other.'};
  const p0=a[0],p1=a[a.length-1];
  const fwd=nearEnd(p0,eL)&&nearEnd(p1,eR),rev=nearEnd(p0,eR)&&nearEnd(p1,eL);
  if(fwd||rev) return {ok:true,rev};
  if(!nearEnd(p0,eL)&&!nearEnd(p0,eR)) return {ok:false,msg:'Start on a glowing rail end. Press and draw again.'};
  return {ok:false,msg:'Almost. Keep going until you reach the other glowing end.'};
}
function buildProfile(a,rev){
  let pts=a.map(p=>toPlane(p.x,p.y)).filter(Boolean); if(rev) pts.reverse();
  const xs=[Lp.x],ys=[Lp.y]; let mx=Lp.x;
  for(const p of pts){ const x=Math.max(Lp.x,Math.min(Rp.x,p.x)); if(x>mx+.08){ xs.push(x); ys.push(Math.max(-2.2,Math.min(4.6,p.y))); mx=x; } }
  if(xs[xs.length-1]<Rp.x-.05){ xs.push(Rp.x); ys.push(Rp.y); } else { xs[xs.length-1]=Rp.x; ys[ys.length-1]=Rp.y; }
  const N=Math.round((Rp.x-Lp.x)/.3),out=[]; let j=1;
  for(let i=0;i<=N;i++){ const x=Lp.x+(Rp.x-Lp.x)*i/N; while(j<xs.length-1&&xs[j]<x) j++; const k=(x-xs[j-1])/((xs[j]-xs[j-1])||1); out.push(ys[j-1]+(ys[j]-ys[j-1])*Math.max(0,Math.min(1,k))); }
  for(let it=0;it<5;it++){ const c=out.slice(); for(let i=1;i<N;i++){ let s=0,w=0; for(let q=-2;q<=2;q++){ const m=Math.max(0,Math.min(N,i+q)); s+=c[m]; w++; } out[i]=s/w; } }
  const dx=(Rp.x-Lp.x)/N;
  for(let i=0;i<=N;i++){ const x=i*dx,w=ease(Math.min(1,Math.min(x,(N*dx)-x)/1.4)); const base=Lp.y+(Rp.y-Lp.y)*i/N; out[i]=base*(1-w)+out[i]*w; }
  for(let it=0;it<3;it++){ for(let i=1;i<=N;i++){ const m=1.15*dx; out[i]=Math.max(out[i-1]-m,Math.min(out[i-1]+m,out[i])); } for(let i=N-1;i>=0;i--){ const m=1.15*dx; out[i]=Math.max(out[i+1]-m,Math.min(out[i+1]+m,out[i])); } }
  out[0]=Lp.y; out[N]=Rp.y;
  return out.map((y,i)=>new T.Vector3(Lp.x+i*dx,y,0));
}
function setBridge(pts){ S.profile=pts?pts.map(p=>p.y):null;
  if(bridgeTrack){ scene.remove(bridgeTrack.group); bridgeTrack.dispose(); bridgeTrack=null; }
  if(!pts) return;
  bridgeTrack=makeTrack(new T.CatmullRomCurve3(pts,false,'centripetal'),{trestle:true,guard:true,gold:true}); bridgeTrack.setFrac(0); scene.add(bridgeTrack.group);
}
/* ═════════════ phases ═════════════ */
function say(t,bad){ promptEl.textContent=t; promptEl.classList.toggle('bad',!!bad); promptEl.style.display=t?'':'none'; }
function show(b,v){ b.style.display=v?'block':'none'; }
function setPhase(p){
  S.phase=p; S.t=0;
  show(btnBack,p==='intro'||p==='draw'||p==='building'||p==='built');
  show(btnBoard,p==='built'); show(btnRetry,(p==='built')||(p==='draw'&&S.fails>0)); show(btnEnter,p==='arrived');
  btnRetry.textContent=p==='built'?'Redraw the rail · R':'Try again · R';
  const goals={intro:'Look ahead: The Mirror House',draw:'Draw the missing rail: from the glowing end on the left to the glowing end on the right',building:'The rail takes the shape of your line',built:'Board the cart',riding:'Riding to The Mirror House',arrived:'You have reached The Mirror House'};
  goalEl.textContent=goals[p]||'';
  pinEl.style.opacity=(p==='intro'||p==='draw'||p==='building'||p==='built')?1:0;
  if(p==='intro') say('');
  if(p==='draw') say(S.fails?'Draw again. A glowing end to the other glowing end.':'Press and drag from the left glowing end across the gap to the right one.');
  if(p==='building') say('Building your rail…');
  if(p==='built') say('Rail ready. Board the cart: click it, press Space or use the button.');
  if(p==='riding') say('Hold on.');
  if(p==='arrived') say('The ride ends at the entrance. Step into The Mirror House.');
}
function resetRide(){
  S.raw=[]; S.drawing=false; S.fail=null; S.boarded=false; S.boardT=0; S.camBlend=0; S.rideT=0; S.punched=false;
  setBridge(null); S.path=null; placeCart(0,true); cartAv.group.visible=false; cartAv.shadow.visible=false; buildHead.visible=false;
  show(btnEnter,false); renderTray();
}
function renderTray(){
  const G=Game.G||{evidence:{}},ev=G.evidence||{},f=City.facts||{};
  tray.innerHTML='<div class="trayT">CARRIED FROM THE ARCADE</div>'+
    '<div class="chip'+(ev.ticket?' on':'')+(S.punched?' punch':'')+'"><i>🎟</i><span><b>'+(S.punched?'Ticket accepted':'Ticket')+'</b><em>ADMIT ONE · LAST SHOW</em></span></div>'+
    '<div class="chip'+(ev.map?' on':'')+'"><i>🗺</i><span><b>Torn map</b><em>'+(f.caught?('Caught by the shadow ×'+f.caught):'Never caught')+'</em></span></div>';
}
function board(){
  if(S.phase!=='built') return;
  S.boarded=true; S.boardT=0; S.rideT=0; cartAv.group.visible=true; setPhase('riding');
}
function retry(){
  if(S.phase==='built'){ resetRide(); setPhase('draw'); }
  else if(S.phase==='draw'){ S.fail=null; S.raw=[]; S.drawing=false; S.fails=Math.max(0,S.fails); say('Press and drag from a glowing end to the other.'); show(btnRetry,false); }
}
function enterHouse(){
  if(S.phase!=='arrived'||S.entering) return; S.entering=true; const g=gen;
  City.note('ride:arrived');
  Game.transition(()=>{ if(g!==gen) return; Game.story.rideDone(S.profile||[0,0.6]); Game.open('mirrors',{room:(window.__startRoom||1)}); });
}
/* ═════════════ input ═════════════ */
function pt(e){ return {x:e.clientX,y:e.clientY}; }
ink.addEventListener('pointerdown',e=>{
  if(Game.cur!==scr||FC.S.paused) return;
  e.preventDefault();
  if(S.phase==='intro'){ setPhase('draw'); return; }
  if(S.phase==='built'){ const cp=proj(cartG.position.clone().add(new T.Vector3(0,.8,0))); if(Math.hypot(e.clientX-cp.x,e.clientY-cp.y)<120){ board(); return; } return; }
  if(S.phase!=='draw') return;
  try{ ink.setPointerCapture(e.pointerId); }catch(_){}
  S.drawing=true; S.fail=null; S.raw=[pt(e)]; S.pointer=pt(e); S.pid=e.pointerId; say('Keep going to the other glowing end.'); show(btnRetry,false);
});
ink.addEventListener('pointermove',e=>{
  S.pointer=pt(e); if(!S.drawing||e.pointerId!==S.pid) return;
  const q=S.raw[S.raw.length-1],p=pt(e); if(Math.hypot(p.x-q.x,p.y-q.y)>3) S.raw.push(p);
});
function endStroke(e,cancel){
  if(!S.drawing) return; S.drawing=false; try{ ink.releasePointerCapture(S.pid); }catch(_){}
  if(e&&e.clientX!==undefined&&!cancel){ const p=pt(e),q=S.raw[S.raw.length-1]; if(Math.hypot(p.x-q.x,p.y-q.y)>1) S.raw.push(p); }
  const r=evaluate(S.raw);
  if(!r.ok){ S.fails++; S.tries++; S.fail={pts:S.raw.slice(),t:0}; S.raw=[]; say(r.msg,true); show(btnRetry,true); return; }
  S.tries++; const prof=buildProfile(S.raw,r.rev); S.raw=[];
  setBridge(prof); assemblePath(); setPhase('building'); S.shake=0;
}
ink.addEventListener('pointerup',e=>endStroke(e)); ink.addEventListener('pointercancel',e=>endStroke(e,true));
ink.addEventListener('lostpointercapture',e=>{ if(S.drawing&&!e.buttons) endStroke(null,true); });
const btnBack=$('rdBack');
function leaveRide(){ if(S.phase==='riding'||S.phase==='arrived'||S.leaving) return; S.leaving=true; const g=gen; Game.transition(()=>{ if(g!==gen) return; Game.story.rideBack(); }); }
for(const [b,fn] of [[btnBoard,board],[btnRetry,retry],[btnEnter,enterHouse],[btnBack,leaveRide]]){ b.addEventListener('mousedown',e=>e.preventDefault()); b.addEventListener('click',e=>{ fn(); b.blur(); }); }
/* ═════════════ screen ═════════════ */
function sizeInk(){ const w=innerWidth,h=innerHeight; if(ink.width!==w||ink.height!==h){ ink.width=w; ink.height=h; } }
function drawInk(dt){
  sizeInk(); ictx.clearRect(0,0,ink.width,ink.height);
  const w=ink.width,h=ink.height,tm=S.t+performance.now()*0;
  if(S.phase==='draw'||S.phase==='intro'){
    const eL=proj(Lp.clone().add(new T.Vector3(0,.25,0))),eR=proj(Rp.clone().add(new T.Vector3(0,.25,0))),sr=snapR(),now=performance.now()/1000;
    for(const e of [eL,eR]){
      const hot=S.drawing&&S.pointer&&nearEnd(S.pointer,e),pul=1+.07*Math.sin(now*5);
      ictx.save(); ictx.strokeStyle=hot?'#fff6c0':'#ffd36a'; ictx.globalAlpha=S.phase==='draw'?(hot?1:.6):.25; ictx.lineWidth=hot?4:2.5; ictx.setLineDash([10,9]); ictx.lineDashOffset=-now*22; ictx.shadowColor='#ffbf3a'; ictx.shadowBlur=hot?24:10; ictx.beginPath(); ictx.arc(e.x,e.y,sr*.8*pul,0,7); ictx.stroke(); ictx.restore();
    }
  }
  if(S.drawing&&S.raw.length>1){
    const e2=proj(S.raw.length&&Rp.clone().add(new T.Vector3(0,.25,0))),eL=proj(Lp.clone().add(new T.Vector3(0,.25,0)));
    const reached=S.pointer&&(nearEnd(S.pointer,e2)||nearEnd(S.pointer,eL))&&strokeLen(S.raw)>140;
    strokeInk(S.raw,reached?'#8affb0':'#ffb020',reached?'#e8fff0':'#fff3b0');
  }
  if(S.fail){ S.fail.t+=dt; const k=S.fail.t/1.1; if(k>=1) S.fail=null; else { ictx.save(); ictx.translate(Math.sin(S.fail.t*60)*6*(1-k),0); ictx.globalAlpha=1-k; strokeInk(S.fail.pts,'#ff4a3a','#ffb0a0'); ictx.restore(); } }
  /* destination pin */
  if(S.house&&pinEl.style.opacity!=='0'){
    const p=proj(new T.Vector3(18,15.8,-20)),m=46,x=Math.max(m,Math.min(w-m,p.x)),y=Math.max(innerWidth<1000?196:110,Math.min(h-120,p.y));
    pinEl.style.transform='translate('+(x|0)+'px,'+(y|0)+'px) translate(-50%,-100%)';
  }
}
function strokeInk(a,col,core){
  ictx.save(); ictx.lineCap='round'; ictx.lineJoin='round'; ictx.strokeStyle=col; ictx.lineWidth=12; ictx.shadowColor=col; ictx.shadowBlur=22; ictx.beginPath(); a.forEach((q,i)=>i?ictx.lineTo(q.x,q.y):ictx.moveTo(q.x,q.y)); ictx.stroke();
  ictx.shadowBlur=0; ictx.strokeStyle=core; ictx.lineWidth=4; ictx.beginPath(); a.forEach((q,i)=>i?ictx.lineTo(q.x,q.y):ictx.moveTo(q.x,q.y)); ictx.stroke(); ictx.restore();
}
function emitSpark(p){ const i=sparkI++%30; sparkPos[i*3]=p.x+(Math.random()-.5)*.3; sparkPos[i*3+1]=p.y+.1; sparkPos[i*3+2]=p.z+(Math.random()-.5)*.3; sparkLife[i]=.55; sparkVel[i*3]=(Math.random()-.5)*1.5; sparkVel[i*3+1]=1+Math.random()*1.5; sparkVel[i*3+2]=(Math.random()-.5)*1.5; }
const sparkVel=new Float32Array(90);
const camP=new T.Vector3(),camT=new T.Vector3(),tmpP=new T.Vector3(),tmpT=new T.Vector3(),look=new T.Vector3();
function cameraFor(dt){
  const ph=S.phase;
  if(ph==='intro'){ const k=ease(Math.min(1,S.t/3.6)); lerpV(INTRO_CAM.p,DRAW_CAM.p,k,camP); lerpV(INTRO_CAM.t,DRAW_CAM.t,k,camT); if(S.t>3.7) setPhase('draw'); return; }
  if(ph==='draw'||ph==='building'||ph==='built'){ camP.copy(DRAW_CAM.p); camT.copy(DRAW_CAM.t); return; }
  /* riding / arrived: chase camera behind the cart, then a framing of the entrance */
  const f=_f.clone(); at(S.rideS+.8,_a); at(S.rideS-.8,_b); f.copy(_a).sub(_b).normalize();
  const chaseP=cartG.position.clone().addScaledVector(f,-5.8).add(new T.Vector3(0,1.9,0)).addScaledVector(new T.Vector3().crossVectors(UP,f).normalize(),-1.1);
  const chaseT=cartG.position.clone().addScaledVector(f,7).add(new T.Vector3(0,1.0,0));
  S.camBlend=Math.min(1,S.camBlend+dt/.9);
  if(ph==='riding'){ lerpV(DRAW_CAM.p,chaseP,ease(S.camBlend),camP); lerpV(DRAW_CAM.t,chaseT,ease(S.camBlend),camT); S.lastChase=[chaseP.clone(),chaseT.clone()]; }
  else { const endP=new T.Vector3(11.4,2.5,-7.2),endT=new T.Vector3(17.6,2.3,-17.5),k=ease(Math.min(1,S.t/2.2)); lerpV(S.lastChase[0],endP,k,camP); lerpV(S.lastChase[1],endT,k,camT); }
}
function update(dt){
  if(!built||Game.cur!==scr) return; if(FC.S.paused) return;
  S.t+=dt; S.time=(S.time||0)+dt;
  const tt=S.time;
  /* ambient motion */
  wfTex.offset.y-=dt*.55; S.ferris.wheel.rotation.z+=dt*.05; for(const c of S.ferris.cabs) c.rotation.z=-S.ferris.wheel.rotation.z;
  S.house.userData.shaft.material.opacity=.09+.03*Math.sin(tt*2);
  for(const r of endRings){ const k=1+.1*Math.sin(tt*5); r.scale.set(k,k,k); r.material.opacity=(S.phase==='draw'||S.phase==='intro'||S.phase==='building')?.95:.0; r.lookAt(cam.position); }
  cartG.userData.hl.material.opacity=S.phase==='built'?.45+.35*Math.sin(tt*6):0;
  if(S.phase==='building'){
    const k=Math.min(1,S.t/1.5); bridgeTrack.setFrac(ease(k)); const hp=bridgeTrack.curve.getPointAt(Math.min(.999,ease(k))); buildHead.visible=true; buildHead.position.copy(hp).add(new T.Vector3(0,.2,0));
    if(Math.random()<.6) emitSpark(hp);
    if(k>=1){ buildHead.visible=false; bridgeTrack.setFrac(1); setPhase('built'); }
  }
  if(S.phase==='built'||S.phase==='draw'||S.phase==='intro'){ /* the passenger waits beside the cart */ }
  if(S.phase==='riding'){
    S.rideT+=dt; const k=Math.min(1,S.rideT/S.rideDur0()),e=.5-.5*Math.cos(Math.PI*k); S.rideS=e*(S.total-1.9); placeCart(S.rideS);
    wheelSpin=S.rideS/.26; for(const w of wheels) w.rotation.x=wheelSpin;
    if(Math.random()<.7) emitSpark(cartG.position);
    if(k>=1){ setPhase('arrived'); S.arrivedT=0; }
  }
  if(S.phase==='arrived'){ S.arrivedT+=dt; if(S.arrivedT>.9&&!S.punched){ S.punched=true; renderTray(); } }
  /* sparks */
  for(let i=0;i<30;i++){ if(sparkLife[i]>0){ sparkLife[i]-=dt; sparkPos[i*3]+=sparkVel[i*3]*dt; sparkPos[i*3+1]+=sparkVel[i*3+1]*dt; sparkVel[i*3+1]-=5*dt; sparkPos[i*3+2]+=sparkVel[i*3+2]*dt; if(sparkLife[i]<=0) sparkPos[i*3+1]=-999; } }
  sparks.geometry.attributes.position.needsUpdate=true;
  headGlow.material.opacity=.6+.25*Math.sin(tt*9);
  cameraFor(dt);
  cam.position.copy(camP); cam.lookAt(camT); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  drawInk(dt);
}
S.rideDur0=()=>S.total/6.6+.9;
function render(r){
  if(!built) return false;
  const sz=r.getSize(_v2); const a=sz.x/Math.max(1,sz.y); const fov=a<1.5?50*1.5/a*.78:50; if(cam.aspect!==a||cam.fov!==fov){ cam.aspect=a; cam.fov=Math.min(80,fov); cam.updateProjectionMatrix(); }
  const ex=r.toneMappingExposure; r.toneMappingExposure=1.05; r.render(scene,cam); r.toneMappingExposure=ex; return true;
}
const scr={el,opaque:false,scene3d:true,
  open(){
    if(!built) build(); gen++; S.entering=false; S.leaving=false; S.fails=0; keys.clear(); S.time=0;
    resetRide(); sizeInk(); setPhase('intro'); Game.card('BROKEN BRIDGE','Draw the missing rail');
    cam.position.copy(INTRO_CAM.p); cam.lookAt(INTRO_CAM.t); cam.updateMatrixWorld();
  },
  close(){ gen++; keys.clear(); S.drawing=false; S.raw=[]; S.fail=null; },
  update,render,
  onKey(e){
    if(FC.S.paused) return; if(Game.isButtonKey(e)) return;
    if(e.code==='Space'||e.code==='Enter'){ e.preventDefault(); if(e.repeat) return; if(S.phase==='intro') setPhase('draw'); else if(S.phase==='built') board(); else if(S.phase==='arrived') enterHouse(); return; }
    if(e.code==='KeyR'||e.code==='Escape'){ e.preventDefault(); if(S.phase==='built'||S.phase==='draw') retry(); }
  }
};
Game.reg('ride',scr);
window.__ride={S,scr,state:()=>({phase:S.phase,fails:S.fails,tries:S.tries,boarded:S.boarded,punched:S.punched,cart:cartG&&cartG.position.toArray().map(v=>+v.toFixed(2)),bridge:bridgeTrack?bridgeTrack.len:0}),
  ends:()=>({L:proj(Lp.clone().add(new T.Vector3(0,.2,0))),R:proj(Rp.clone().add(new T.Vector3(0,.2,0)))}),
  cartScreen:()=>proj(cartG.position.clone().add(new T.Vector3(0,.8,0)))};
})();
