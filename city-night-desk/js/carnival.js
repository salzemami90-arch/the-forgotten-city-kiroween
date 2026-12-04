/* carnival.js: the walkable carnival map. Adds, in real world coordinates, everything that connects the attractions:
 * the chasm with the Broken Bridge, The Mirror House and The Haunted House facades, paths, signs, fences and colliders.
 * Positions come from FC.world.POI, so the map, the top label and the signs always agree with the world. */
(function(){
'use strict';
const FC=window.FC,T=FC.THREE,Kit=window.Kit,W=FC.world,P=W.POI,CH=W.CHASM,scene=FC.scene;
const {mk,box,cyl,sph,M,MAT,glow,signTex,signMat}=FC;
const KM=Kit.mats(),Z0=P.bridge.z;                 // the rail line runs along z = -23.2
const GAUGE=.55,RAILY=.16;
const C=window.Carnival={bridgeBuilt:false,parts:{}};
const wood=(c,seed,rx,ry,rows)=>Kit.wood(c,seed,rx,ry,rows);
function col(x0,x1,z0,z1){ return W.addBox((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0); }
function plane(w,h,mat,x,y,z,rx,ry,parent){ const m=new T.Mesh(new T.PlaneGeometry(w,h),mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); (parent||scene).add(m); return m; }
function gradTex(stops,w,h){ const c=Kit.cnv(w||4,h||128),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,c.height); stops.forEach(s=>gr.addColorStop(s[0],s[1])); g.fillStyle=gr; g.fillRect(0,0,c.width,c.height); return Kit.tex(c,1,1); }
function board(text,w,h,x,y,z,ry,o){
  o=o||{}; const tex=signTex(text,{w:o.tw||768,h:o.th||Math.round((o.tw||768)*h/w),size:o.size||60,bg:o.bg||'#17110d',fg:o.fg||'#ecd18e',border:o.border||'#c9a24a'});
  const g=new T.Group(); g.position.set(x,y,z); g.rotation.y=ry||0; scene.add(g);
  const back=mk(box(w+.12,h+.12,.08),MAT.iron,[0,0,-.04],g,{cast:false}); const face=mk(new T.PlaneGeometry(w,h),signMat(tex,o.ei||.55),[0,0,.005],g);
  return g;
}
function post(x,z,h,parent){ return mk(cyl(.07,.09,h,8),MAT.iron,[x,h/2,z],parent,{cast:false}); }
function lampPost(x,z,color,withLight,h){
  h=h||3.0; const g=new T.Group(); g.position.set(x,0,z); scene.add(g);
  mk(cyl(.16,.24,.4,10),MAT.ironLt,[0,.2,0],g); mk(cyl(.05,.07,h,8),MAT.iron,[0,h/2,0],g);
  mk(new T.ConeGeometry(.28,.22,6),MAT.iron,[0,h+.44,0],g); mk(cyl(.17,.2,.4,8),new T.MeshBasicMaterial({color:new T.Color(color||0xffc27a).multiplyScalar(1.6)}),[0,h+.18,0],g);
  glow(g,0,h+.18,0,color||0xffb560,3.4,.7,true);
  let l=null; if(withLight) l=W.pointLight(x,h+.2,z,color||0xffb560,95,14,true);
  C.parts.lamps=(C.parts.lamps||[]); C.parts.lamps.push(g); return l;
}
/* ───────────── colliders: nobody falls into the chasm or walks around the carnival ───────────── */
/* DESK-MEMORY-SPAN-07: the lips have one opening at the return bridge (z = RZ ± 1.1); its gates close it until the span is mended */
const RZ=-52,RW=1.1;
col(16.95,17.6,RZ+RW,CH.z1+.2); col(16.95,17.6,CH.z0-1,RZ-RW);           // west lip
col(26.4,27.05,RZ+RW,CH.z1+.2); col(26.4,27.05,CH.z0-1,RZ-RW);           // east lip
C.returnGates=[col(16.95,17.6,RZ-RW,RZ+RW),col(26.4,27.05,RZ-RW,RZ+RW)];
col(17.6,26.4,RZ-RW-.25,RZ-RW); col(17.6,26.4,RZ+RW,RZ+RW+.25);          // the span's side rails (only reachable once it is built)
col(CH.x0,CH.x1,CH.z0-1.2,CH.z0);                        // north cap of the chasm
col(-31,16.95,-58.2,-57.2);                              // north edge of the old city
/* ───────────── chasm ───────────── */
(function chasm(){
  const rock=Kit.cnv(64,256),g=rock.getContext('2d'),r=Kit.rng(5);
  const gr=g.createLinearGradient(0,0,0,256); gr.addColorStop(0,'#2e2828'); gr.addColorStop(.18,'#161216'); gr.addColorStop(.6,'#050408'); gr.addColorStop(1,'#010104'); g.fillStyle=gr; g.fillRect(0,0,64,256);
  for(let i=0;i<60;i++){ g.fillStyle='rgba(0,0,0,'+(.1+r()*.25)+')'; g.fillRect(0,r()*256,64,1+r()*3); g.fillStyle='rgba(255,230,200,'+(r()*.05)+')'; g.fillRect(0,r()*256,64,1); }
  const tex=Kit.tex(rock,1,1),wall=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),H=CH.depth,len=CH.z1-CH.z0,cx=(CH.x0+CH.x1)/2,cz=(CH.z0+CH.z1)/2;
  const mkw=(w,x,z,ry)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,H),wall); m.position.set(x,-H/2,z); m.rotation.y=ry; scene.add(m); return m; };
  const wm=mkw(len,CH.x0,cz,Math.PI/2); wm.material=wall.clone(); wm.material.map=tex.clone(); wm.material.map.needsUpdate=true; wm.material.map.repeat.set(Math.round(len/6),1);
  const em=mkw(len,CH.x1,cz,-Math.PI/2); em.material=wm.material;
  const nm=mkw(CH.x1-CH.x0,cx,CH.z0,0), sm=mkw(CH.x1-CH.x0,cx,CH.z1,Math.PI);
  const floor=plane(CH.x1-CH.x0,len,new T.MeshBasicMaterial({color:0x04040a}),cx,-H,cz,-Math.PI/2,0);
  /* a thin river glint and mist so the drop reads at night */
  const glint=plane(3.2,len,new T.MeshBasicMaterial({color:0x2a4a7a,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}),cx,-H+.2,cz,-Math.PI/2,0);
  const mist=[],rr=Kit.rng(8); for(let i=0;i<70;i++) mist.push(CH.x0+rr()*(CH.x1-CH.x0),-4-rr()*14,CH.z1-rr()*len*.9);
  scene.add(Kit.glowPoints(mist,5.5,0x7a8ec8,.16));
  /* lip stones */
  const stone=M(0x6a6258,{r:.95});
  mk(box(.9,.35,len),stone,[CH.x0-.05,.1,cz]); mk(box(.9,.35,len),stone,[CH.x1+.05,.1,cz]);
  /* timber posts and cross-bracing falling away under both lips */
  const tm=wood(0x4a3220,41,1,3,4);
  for(let i=0;i<4;i++){ const z=Z0-1.1+(i%2?2.2:0)+(i>1?0:0); }
  for(const [x,dir] of [[CH.x0,1],[CH.x1,-1]]) for(const dz of [-.9,.9]){ const p=mk(box(.22,9,.22),tm,[x+dir*.5,-4.3,Z0+dz]); p.rotation.z=dir*.05; }
})();
/* ───────────── paths, decks, signs ───────────── */
const cobble=T.CanvasTexture?null:null;
function cobbleMat(rx,ry){ const t=FC.T.cobble.clone(); t.needsUpdate=true; t.repeat.set(rx,ry); return new T.MeshStandardMaterial({color:0xb9b1a8,roughness:.6,metalness:.02,map:t}); }
(function paths(){
  /* spur from the hedge gap to the lip: the Broken Bridge walk */
  plane(13.6,5.4,cobbleMat(7,2.7),10.2,.012,Z0,-Math.PI/2,0);
  /* east side: deck under the rail, then the cobbled walk north to The Haunted House */
  plane(18.6,5.4,cobbleMat(9,2.7),37,.012,Z0,-Math.PI/2,0);
  plane(3.4,38,cobbleMat(1.7,19),40.5,.012,(Z0+P.haunted.z)/2-2,-Math.PI/2,0);
  plane(8,3.4,cobbleMat(4,1.7),44.2,.012,P.haunted.z,-Math.PI/2,0);
  /* DESK-MEMORY-SPAN-07: the trail back: west from the Haunted House path to the return bridge, then across the old city to the desk */
  plane(40.5-27.6,2.6,cobbleMat(6,1.3),(40.5+27.6)/2,.013,RZ,-Math.PI/2,0);
  plane(16.4-(P.desk.x+1.6),2.6,cobbleMat(12,1.3),(16.4+P.desk.x+1.6)/2,.013,RZ+.6,-Math.PI/2,0);
  /* signs along the spur */
  board('THE MIRROR HOUSE  ▶',2.6,.5,5.8,2.2,Z0+2.35,-Math.PI/2,{tw:640,th:120,size:44});
  board('BROKEN BRIDGE',2.2,.5,14.2,1.7,Z0+2.1,Math.PI/2*0+Math.PI,{tw:640,th:120,size:46,bg:'#2a0f10',fg:'#ffd9b0',border:'#d9573a'});
  post(5.8,Z0+2.35,2.5); post(14.2,Z0+2.1,2.0);
  /* The Arcade signage: fitted to the existing cabinets */
  const arc=board('THE ARCADE',3.6,.62,7.62,2.95,-14.8,-Math.PI/2,{tw:768,th:130,size:56,bg:'#0f1418',fg:'#9fe6da',border:'#5b8a86',ei:.7});
  post(7.62,-12.6,2.7); post(7.62,-17.0,2.7);
  glow(scene,7.4,3.0,-14.8,0x9fe6da,5,.35,false);
})();
/* ───────────── lights along the way ───────────── */
lampPost(4.4,Z0+1.8,0xffb560,false); lampPost(9.8,Z0-1.9,0xffb560,false); lampPost(14.6,Z0+2.0,0xffb560,true,3.0);
lampPost(29.5,Z0-2.2,0xffb560,false); lampPost(36,Z0+2.2,0xffb560,false);
lampPost(40.5+2.4,-34,0xffb560,false); lampPost(38.6,-44,0xffb560,false); lampPost(42.4,-53,0xffb560,false);
/* ───────────── the broken rail on both lips, and the red cart parked on the west side ───────────── */
function railStub(x0,x1,dir){
  /* rails and sleepers from x0 to x1 along z=Z0; the last piece at x1 is snapped and hangs into the gap */
  const g=new T.Group(); scene.add(g); const len=Math.abs(x1-x0),sx=Math.min(x0,x1);
  const sl=wood(0x5a3a20,23,1,2,3),ballast=M(0x2a2622,{r:1});
  mk(box(len,.14,2.2),ballast,[(x0+x1)/2,.07,Z0],g);
  const n=Math.floor(len/.62);
  for(let i=0;i<n;i++){ const x=x0+dir*(i*.62+.3),s=mk(box(.18,.1,1.75),sl,[x,.19,Z0],g,{cast:false}); if(i>=n-2) { s.rotation.z=dir*(i===n-1?.55:.2); s.position.y-=i===n-1?.18:.04; s.position.x+=dir*(i===n-1?.1:0); } }
  const rail=M(0x8a7a5a,{r:.35,m:.8});
  for(const z of [-GAUGE,GAUGE]){
    const main=mk(box(len-.9,.08,.09),rail,[(x0+x1)/2-dir*.45,RAILY+.04,Z0+z],g); 
    const bent=mk(box(1.1,.08,.09),rail,[x1-dir*.45,RAILY+.04-.18,Z0+z],g); bent.rotation.z=dir*-.32+0; bent.position.x=x1-dir*.5;
    bent.rotation.z=-dir*.3; bent.position.y=RAILY-.1; bent.userData.bent=true;
  }
  C.parts.stubs=C.parts.stubs||[]; C.parts.stubs.push(g); return g;
}
railStub(7.4,16.7,1); railStub(46.2,27.2,-1);
(function cart(){
  const g=new T.Group(); g.position.set(11.4,.16,Z0); scene.add(g);
  const red=M(0xb01c30,{r:.4,m:.15}),vel=Kit.velvet(0x8a1224,19,1.2,1,.6);
  mk(box(2.2,.5,1.3),red,[0,.55,0],g,{cast:true}); mk(box(.5,.7,1.3),red,[-.85,.95,0],g,{cast:true});
  mk(box(1.4,.18,1.0),vel,[.1,.88,0],g); mk(box(2.3,.06,1.4),KM.brass,[0,.82,0],g);
  const badge=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshStandardMaterial({map:Kit.tex(Kit.starCanvas(0x8a1428,0xf0c060),1,1),roughness:.5,metalness:.3,side:T.DoubleSide})); badge.position.set(0,.6,.67); g.add(badge); const b2=badge.clone(); b2.position.z=-.67; g.add(b2);
  for(const x of [-.75,.75]) for(const z of [-GAUGE,GAUGE]){ const w=mk(cyl(.26,.26,.1,14),MAT.iron,[x,.12,z],g); w.rotation.x=Math.PI/2; const h=mk(cyl(.12,.12,.12,10),KM.brass,[x,.12,z],g); h.rotation.x=Math.PI/2; }
  mk(cyl(.05,.05,1.2,8),KM.brass,[1.18,.55,0],g).rotation.x=Math.PI/2;
  const bar=mk(new T.TorusGeometry(.4,.03,6,16,Math.PI),KM.brass,[.55,.95,0],g); bar.rotation.y=Math.PI/2;
  C.parts.cart=g; g.visible=true; W.addBox(11.4,Z0,2.5,1.7);
})();
/* hazard barrier and warning lanterns at the lips (they stay at the sides, the walk to the span is open) */
(function hazard(){
  const stripe=Kit.cnv(128,16),g=stripe.getContext('2d'); for(let i=0;i<8;i++){ g.fillStyle=i%2?'#f2e8d0':'#b0242a'; g.fillRect(i*16,0,17,16); }
  const sm=new T.MeshStandardMaterial({map:Kit.tex(stripe,2,1),roughness:.7});
  for(const dz of [-2.1,2.1]) { mk(box(.12,1.2,.12),MAT.iron,[16.2,.6,Z0+dz]); mk(box(.08,.22,1.5),sm,[16.2,1.05,Z0+dz+(dz>0?-.6:.6)]); }
  for(const dz of [-2.1,2.1]) { mk(box(.12,1.2,.12),MAT.iron,[27.8,.6,Z0+dz]); mk(box(.08,.22,1.5),sm,[27.8,1.05,Z0+dz+(dz>0?-.6:.6)]); }
  glow(scene,16.2,1.35,Z0-2.1,0xff6a3a,1.6,.8,true); glow(scene,16.2,1.35,Z0+2.1,0xff6a3a,1.6,.8,true);
  /* the ring on the ground that says "stand here" */
  const ring=new T.Mesh(new T.RingGeometry(.9,1.05,40),new T.MeshBasicMaterial({color:0xffc060,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); ring.rotation.x=-Math.PI/2; ring.position.set(P.bridge.x,.05,Z0); scene.add(ring); C.parts.ring=ring;
})();
/* ───────────── The Mirror House ───────────── */
(function mirrorHouse(){
  const g=new T.Group(); g.position.set(P.mirror.x+2.1,0,P.mirror.z); g.rotation.y=-Math.PI/2; scene.add(g);   // local +z faces west, toward the bridge
  const wallM=new T.MeshStandardMaterial({color:0xffffff,map:Kit.tex(Kit.damaskCanvas(0x5a1426,0xc79a4a,4,{stains:true}),4,2),roughness:.85});
  mk(box(16,7.6,4.2),wallM,[0,3.8,0],g,{cast:true});
  mk(box(16.5,.5,4.6),KM.brassDim,[0,7.7,0],g); mk(box(16.5,.4,4.6),KM.brassDim,[0,.2,0],g);
  const roof=new T.Shape(); roof.moveTo(-8.3,0); roof.lineTo(0,3.6); roof.lineTo(8.3,0); roof.closePath();
  const pg=new T.Mesh(new T.ExtrudeGeometry(roof,{depth:3,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:1}),new T.MeshStandardMaterial({color:0x7a1a30,roughness:.8})); pg.position.set(0,7.9,-1.5); g.add(pg);
  g.add(Kit.bulbString(new T.Vector3(-8.3,7.9,2.2),new T.Vector3(0,11.5,2.2),0,14,KM)); g.add(Kit.bulbString(new T.Vector3(0,11.5,2.2),new T.Vector3(8.3,7.9,2.2),0,14,KM));
  g.add(Kit.bulbString(new T.Vector3(-8,7.7,2.3),new T.Vector3(8,7.7,2.3),0,30,KM));
  const star=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.3,20),new T.MeshStandardMaterial({map:Kit.tex(Kit.starCanvas(0x7a1020,0xf0c060),1,1),roughness:.5,metalness:.4,emissive:0x442200})); star.rotation.x=Math.PI/2; star.position.set(0,9.3,2.2); g.add(star);
  /* the sign */
  const sg=new T.Group(); sg.position.set(0,6.55,2.3); g.add(sg); const sb=mk(box(7.2,.95,.12),MAT.iron,[0,0,0],sg); mk(new T.PlaneGeometry(7,.85),signMat(signTex('THE MIRROR HOUSE',{w:1024,h:124,size:70,bg:'#2a0c18',fg:'#ffe2a0',border:'#d9a63a'}),.8),[0,0,.07],sg);
  /* gilded door with warm light behind curtains */
  const door=Kit.frame(2.8,4.6,{style:'arch',t:.34,d:.3},KM); door.position.set(0,2.5,2.2); g.add(door);
  plane(2.8,4.6,new T.MeshBasicMaterial({map:gradTex([[0,'#fff0c8'],[1,'#f6b46a']])}),0,2.5,2.12,0,0,g);
  for(const sx of [-1,1]){ const cu=Kit.curtain(1.2,4.8,{color:0x8a1428,seed:7,amp:.1,tassel:-sx},KM); cu.position.set(sx*1.9,2.6,2.45); g.add(cu); }
  glow(g,0,2.6,3.0,0xffd89a,7,.6,false);
  const dl=W.pointLight(P.mirror.x-2.5,3.2,P.mirror.z,0xffc27a,120,16,false);
  /* flanking mirrors */
  const glassM=new T.MeshStandardMaterial({color:0xaec2d6,metalness:1,roughness:.06,envMapIntensity:1.4});
  for(const sx of [-1,1]) for(const k of [0,1]){ const px=sx*(4.9+k*3.1),w=k?1.7:2.1,h=k?3.2:4.0;
    const f=Kit.frame(w,h,{style:k?'deco':'shell',t:.26,d:.22},KM); f.position.set(px,k?3.2:3.6,2.2); g.add(f);
    plane(w,h,glassM,px,k?3.2:3.6,2.15,0,0,g); }
  /* platform and carpet right up to the door: the end of the ride */
  const deck=mk(box(20,.3,12),wood(0x6a4a3a,17,6,3,6),[P.mirror.x-9.4,-.0,Z0]); deck.scale.set(1,1,1); deck.position.y=.0; deck.position.x=P.mirror.x-8.8;
  const carpet=new T.Mesh(new T.PlaneGeometry(6,2.6),Kit.velvet(0x9a1830,3,3,1,.8)); carpet.rotation.x=-Math.PI/2; carpet.position.set(P.mirror.x-3.2,.2,Z0); scene.add(carpet);
  const buf=new T.Group(); buf.position.set(P.mirror.x-4.4,RAILY,Z0); scene.add(buf); const bb=mk(box(.2,.25,1.7),KM.brass,[0,.28,0],buf);
  C.parts.mirror=g;
  W.addBox(P.mirror.x+2.1,Z0,4.4,16.4);
  lampPost(P.mirror.x-3.2,Z0-3.2,0xffc27a,false,3.2); lampPost(P.mirror.x-3.2,Z0+3.2,0xffc27a,false,3.2);
})();
/* ───────────── The Haunted House ───────────── */
(function hauntedHouse(){
  const hz=P.haunted.z,g=new T.Group(); g.position.set(P.haunted.x+3.2,0,hz); g.rotation.y=-Math.PI/2; scene.add(g);
  const boards=wood(0x2e2622,71,4,3,9),dark=M(0x1a1618,{r:.95}),roofM=M(0x211b22,{r:.9});
  const eerie=new T.MeshBasicMaterial({color:new T.Color().setRGB(.45,1.6,.8)}),eerie2=new T.MeshBasicMaterial({color:new T.Color().setRGB(1.4,1.1,.3)});
  mk(box(13,6.2,6.4),boards,[0,3.1,0],g,{cast:true});
  /* upper story, crooked */
  const up=mk(box(9,4.2,5),boards,[.3,8.2,0],g,{cast:true}); up.rotation.z=.025;
  const gable=(w,d,h,x,y,z,rz)=>{ const s=new T.Shape(); s.moveTo(-w/2,0); s.lineTo(0,h); s.lineTo(w/2,0); s.closePath(); const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),roofM); m.position.set(x,y,z-d/2); m.rotation.z=rz||0; m.castShadow=true; g.add(m); return m; };
  gable(14.4,7.2,3.2,0,6.2,0,-.01); gable(10.4,5.8,3.6,.3,10.3,0,.03);
  /* leaning tower with a bent spire */
  const tw=mk(box(2.6,10,2.6),boards,[-4.6,5,1.6],g,{cast:true}); tw.rotation.z=-.045;
  const spire=mk(new T.ConeGeometry(2,4.2,6),roofM,[-4.9,12.2,1.6],g,{cast:true}); spire.rotation.z=-.16;
  mk(cyl(.04,.04,1.6,5),MAT.iron,[-5.35,14.7,1.6],g).rotation.z=-.22;
  /* windows: sick green, some boarded */
  const win=(x,y,w,h,m)=>{ plane(w,h,m||eerie,x,y,3.22,0,0,g); mk(box(.1,h+.1,.1),dark,[x,y,3.28],g); mk(box(w+.1,.1,.1),dark,[x,y,3.28],g); mk(box(w+.4,.18,.2),dark,[x,y-h/2-.1,3.3],g); };
  win(-4.2,3.4,1.1,1.6); win(4.2,3.4,1.1,1.6); win(-1.6,8.6,1.1,1.5); win(2.3,8.6,1.1,1.5,eerie2); win(-4.6,7.3,.9,1.4,eerie);
  for(let i=0;i<3;i++){ const b=mk(box(1.4,.2,.08),wood(0x3a2a22,73,1,1,2),[4.2,2.8+i*.45,3.32],g); b.rotation.z=(i-1)*.25; }
  /* heavy door, ajar, light leaking out */
  const frame=mk(box(2.8,3.8,.5),dark,[0,1.9,3.25],g); plane(2.2,3.3,new T.MeshBasicMaterial({map:gradTex([[0,'#5cff9a'],[1,'#0d3a22']])}),0,1.75,3.52,0,0,g);
  const leaf=mk(box(1.1,3.3,.12),wood(0x3a2a22,75,1,2,4),[-.78,1.75,3.8],g); leaf.rotation.y=-.9; leaf.position.x=-.6; leaf.position.z=4.2;
  mk(box(3.6,.3,1.6),M(0x3a3430,{r:.95}),[0,.15,4.2],g); mk(box(3.0,.3,1.2),M(0x3a3430,{r:.95}),[0,.45,4.1],g);
  /* sign: crooked */
  const sg=new T.Group(); sg.position.set(0,5.55,3.4); sg.rotation.z=.05; g.add(sg); mk(box(6.2,.95,.14),dark,[0,0,0],sg); mk(new T.PlaneGeometry(6,.82),signMat(signTex('THE HAUNTED HOUSE',{w:1024,h:140,size:68,bg:'#120d12',fg:'#9dffb8',border:'#4a8a60'}),.9),[0,0,.08],sg);
  /* fence, dead trees, mist, green glow */
  for(let i=0;i<9;i++){ const z=-6+i*1.5; if(Math.abs(z)<2.2) continue; mk(box(.08,1.5,.08),MAT.iron,[0,.75,z],g).position.set(5.8,.75,z); const t=mk(new T.ConeGeometry(.07,.3,5),MAT.iron,[5.8,1.65,z],g); }
  for(const [x,z,h] of [[6.2,-5,6],[6.4,5.2,5],[2.8,6.6,4]]){ const t=mk(cyl(.12,.3,h,6),dark,[x,h/2,z],g); t.rotation.z=.12; for(let b=0;b<3;b++){ const br=mk(cyl(.03,.07,2,5),dark,[x+.4,h*.55+b*.7,z+(b-1)*.4],g); br.rotation.z=-.9+b*.3; } }
  const mist=[],rr=Kit.rng(3); for(let i=0;i<40;i++) mist.push(-5+rr()*10,.2+rr()*.8,3.5+rr()*5);
  g.add(Kit.glowPoints(mist,3.2,0x8affb8,.12));
  glow(g,0,1.9,4.2,0x6aff9a,6,.55,true); glow(g,-4.2,3.4,3.5,0x6aff9a,3.4,.5,true); glow(g,4.2,3.4,3.5,0x6aff9a,3.4,.5,true); glow(g,2.3,8.6,3.4,0xffd45a,3,.4,true);
  C.parts.hauntLight=W.pointLight(P.haunted.x-2.2,2.4,hz,0x66ff99,90,13,true);
  C.parts.haunted=g;
  W.addBox(P.haunted.x+3.2,hz,6.8,13.4); W.addCircle(P.haunted.x-2.6,hz-5.6,.4);
  lampPost(P.haunted.x-3.8,hz-3.4,0xa8ffc8,false,2.8);
})();
/* ───────────── The Night Desk: a small lit investigation booth on the original Memory Room site ───────────── */
(function nightDesk(){
  const fx=P.desk.x,fz=P.desk.z,cx=-10,cz=-53.2,g=new T.Group(); g.position.set(cx,0,cz); scene.add(g);   // MEMR centre; the counter faces south (+z)
  const boards=wood(0x2a2220,77,3,2,7),dark=M(0x161214,{r:.9}),roofM=M(0x2a1a14,{r:.85});
  mk(box(3.4,2.8,2.8),boards,[0,1.4,0],g,{cast:true});
  mk(box(3.9,.18,3.3),roofM,[0,2.9,0],g,{cast:true}); mk(box(3.6,.5,.12),dark,[0,2.6,1.46],g);
  plane(2.1,1.1,new T.MeshBasicMaterial({map:gradTex([[0,'#3aff9a'],[1,'#0a3a22']])}),0,1.65,1.41,0,0,g);
  mk(box(2.4,.08,.36),MAT.gold,[0,1.06,1.55],g); mk(box(2.3,.1,.1),dark,[0,2.24,1.44],g); mk(box(.1,1.2,.1),dark,[-1.1,1.65,1.44],g); mk(box(.1,1.2,.1),dark,[1.1,1.65,1.44],g);
  mk(box(.9,.5,.5),M(0x2a2620,{r:.6}),[-.35,1.35,1.1],g); plane(.7,.4,new T.MeshBasicMaterial({color:new T.Color(.4,1.6,.8)}),-.35,1.38,1.36,0,0,g);
  const sg=new T.Group(); sg.position.set(0,3.35,1.35); g.add(sg); mk(box(3.3,.6,.12),dark,[0,0,0],sg);
  mk(new T.PlaneGeometry(3.15,.5),signMat(signTex('THE NIGHT DESK',{w:1024,h:160,size:84,bg:'#0c1410',fg:'#b8ffd8',border:'#4aa874'}),.95),[0,0,.07],sg);
  glow(g,0,3.35,1.6,0x9fffd0,4.2,.45,false); C.parts.deskGlow=glow(g,0,1.65,1.7,0x6aff9a,3.2,.5,true);
  plane(1.8,1.0,M(0x5a2a22,{r:.95}),fx-cx,.02,fz-cz,-Math.PI/2,0,g);                           // the mat at the counter (where E works)
  C.parts.deskLight=W.pointLight(fx,2.2,fz-.4,0x9fffd0,70,9,false);
  C.parts.desk=g;
  W.addBox(cx,cz,3.6,3.0);                                                                       // z −54.7 … −51.7; the counter point is 0.5 m in front
  lampPost(cx+2.6,fz+.3,0xa8ffc8,false,2.8);
})();
/* ───────────── the return bridge: two broken stubs over the chasm at z = RZ; the player draws the missing piece ───────────── */
const RB={x0:CH.x0-.6,x1:CH.x1+.6,gap0:CH.x0+2.4,gap1:CH.x1-2.4,y:.3,built:false};   // deck above the lip curb
C.returnBridge=RB;
(function returnStubs(){
  const deck=wood(0x5a3820,41,1,3),rail=KM.brassDim,g=new T.Group(); scene.add(g); RB.stubs=g;
  for(const [a,b] of [[RB.x0,RB.gap0],[RB.gap1,RB.x1]]){
    const n=Math.floor((b-a)/.45); for(let i=0;i<n;i++){ const x=a+(i+.5)*(b-a)/n,brk=(a===RB.x0?i===n-1:i===0); const p=mk(box(.4,.1,2.0),deck,[x,RB.y+(brk?-.05:0),RZ],g); if(brk) p.rotation.z=a===RB.x0?-.22:.22; }
    for(const s of [-1,1]) mk(box(b-a,.05,.05),rail,[(a+b)/2,RB.y+.95,RZ+s*.95],g);
  }
  /* the two visible ends: glowing rings on the stub tips */
  RB.endGlow=[glow(g,RB.gap0,RB.y+.6,RZ,0xffd27a,1.6,.8,true),glow(g,RB.gap1,RB.y+.6,RZ,0xffd27a,1.6,.8,true)];
  board('RETURN BRIDGE \u00b7 MISSING PIECE',3.2,.5,RB.x1+1.6,1.9,RZ-2.4,-Math.PI/2,{tw:900,th:140,size:46,bg:'#2a0f10',fg:'#ffd9b0',border:'#d9573a'}); post(RB.x1+1.6,RZ-2.4,1.7);
  board('THE NIGHT DESK',2.4,.5,RB.x1+5,1.9,RZ+2.2,-Math.PI/2,{tw:640,th:120,size:44,bg:'#0c1410',fg:'#b8ffd8',border:'#4aa874'}); post(RB.x1+5,RZ+2.2,1.7);
})();
/* the mended span: continuous planks along the shape the player drew (sag clamped), rails, posts, warm lamps; opens the lip gates */
C.buildReturn=function(profile){
  if(RB.built) return; RB.built=true; const g=new T.Group(); scene.add(g); RB.span=g;
  const deck=wood(0x6a4424,43,1,3),N=Math.max(2,(profile||[]).length-1),n=Math.ceil((RB.x1-RB.x0)/.42);
  const sag=u=>{ if(!profile||profile.length<2) return 0; const k=u*N,i=Math.min(N-1,Math.floor(k)),f=k-i,lin=profile[0]+(profile[N]-profile[0])*u; return Math.max(-.15,Math.min(.35,(profile[i]+(profile[i+1]-profile[i])*f)-lin))*.6; };
  for(let i=0;i<n;i++){ const u=(i+.5)/n,x=RB.x0+u*(RB.x1-RB.x0),yy=RB.y+(x>RB.x0+.6&&x<RB.x1-.6?-sag(u):0); mk(box(.38,.1,2.0),deck,[x,yy,RZ],g); }
  for(const s of [-1,1]){ mk(box(RB.x1-RB.x0,.05,.05),KM.brass,[(RB.x0+RB.x1)/2,RB.y+.95,RZ+s*.95],g); for(let x=RB.x0;x<=RB.x1;x+=1.4) mk(cyl(.03,.03,.95,6),KM.brassDim,[x,RB.y+.47,RZ+s*.95],g); }
  for(const x of [RB.x0+2,(RB.x0+RB.x1)/2,RB.x1-2]) glow(g,x,RB.y+1.1,RZ+1.0,0xffc27a,2.0,.8,true);
  RB.stubs.visible=false; C.returnGates.forEach(b=>{ b.on=false; });
};
/* ───────────── east fence ───────────── */
(function eastFence(){
  const bars=(x0,z0,x1,z1)=>{ const len=Math.hypot(x1-x0,z1-z0),n=Math.floor(len/.45),im=new T.InstancedMesh(new T.BoxGeometry(.05,1.7,.05),MAT.iron,n),m4=new T.Matrix4(); for(let i=0;i<n;i++){ const t=(i+.5)/n; m4.makeTranslation(x0+(x1-x0)*t,.85,z0+(z1-z0)*t); im.setMatrixAt(i,m4); } scene.add(im);
    const rail=mk(box(Math.abs(x1-x0)||.06,.06,Math.abs(z1-z0)||.06),MAT.iron,[(x0+x1)/2,1.45,(z0+z1)/2]); const rail2=rail.clone(); rail2.position.y=.5; scene.add(rail2); };
  bars(58.1,0,58.1,-82.1); bars(CH.x1,-82.1,58.1,-82.1);
})();
/* ───────────── the repaired bridge: the real rail takes the shape the player drew ───────────── */
C.buildBridge=function(profile){
  if(C.bridgeBuilt) return; C.bridgeBuilt=true;
  const N=profile.length-1,x0=CH.x0-.6,x1=CH.x1+.6,pts=[]; 
  for(let i=0;i<=N;i++){ const t=i/N,lin=profile[0]+(profile[N]-profile[0])*t,dy=Math.max(-.2,Math.min(2.2,profile[i]-lin)); pts.push(new T.Vector3(x0+(x1-x0)*t,RAILY+dy,Z0)); }
  /* bring the ends flush with the broken stubs */
  pts.unshift(new T.Vector3(x0-2,RAILY,Z0)); pts.push(new T.Vector3(x1+2,RAILY,Z0));
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal'),len=curve.getLength(),n=Math.round(len/.3),P0=curve.getSpacedPoints(n),g=new T.Group(); scene.add(g);
  const up=new T.Vector3(0,1,0),tans=P0.map((p,i)=>P0[Math.min(n,i+1)].clone().sub(P0[Math.max(0,i-1)]).normalize()),lat=tans.map(t=>new T.Vector3().crossVectors(up,t).normalize());
  for(const s of [-1,1]){ const rp=P0.map((p,i)=>p.clone().addScaledVector(lat[i],s*GAUGE).add(new T.Vector3(0,.04,0))); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rp),n,.055,6,false),KM.brass));
    const gp=P0.map((p,i)=>p.clone().addScaledVector(lat[i],s*1.1).add(new T.Vector3(0,.95,0))); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(gp),n,.04,6,false),KM.brass));
    const sp=P0.map((p,i)=>p.clone().addScaledVector(lat[i],s*.9).add(new T.Vector3(0,-.25,0))); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp),n,.1,4,false),wood(0x5a3a22,29,1,3)))}
  const ns=Math.floor(len/.55),sl=new T.InstancedMesh(new T.BoxGeometry(.17,.1,1.7),wood(0x5a3820,23,1,3),ns),m4=new T.Matrix4(),yy=new T.Vector3();
  for(let i=0;i<ns;i++){ const k=Math.min(n,Math.round(i*n/(ns-1))); yy.crossVectors(lat[k],tans[k]).normalize(); m4.makeBasis(tans[k],yy,lat[k]); m4.setPosition(P0[k].x,P0[k].y-.07,P0[k].z); sl.setMatrixAt(i,m4); } g.add(sl);
  const np=Math.floor(len/1.5),pp=new T.InstancedMesh(new T.CylinderGeometry(.035,.035,.95,6),KM.brassDim,np*2);
  for(let i=0;i<np;i++){ const k=Math.min(n,Math.round(i*n/np)); for(const s of [-1,1]){ m4.makeTranslation(P0[k].x+lat[k].x*s*1.1,P0[k].y+.45,P0[k].z+lat[k].z*s*1.1); pp.setMatrixAt(i*2+(s>0?1:0),m4); } } g.add(pp);
  /* trestle legs down into the chasm */
  const tm=wood(0x5a3a22,31,1,3),nb=Math.floor(len/2.2),legs=new T.InstancedMesh(new T.BoxGeometry(.22,1,.22),tm,nb*2);
  for(let b=0;b<nb;b++){ const k=Math.min(n,Math.round((b+.5)*n/nb)); for(const s of [-1,1]){ const H=P0[k].y+CH.depth-1; m4.makeScale(1,H,1); m4.setPosition(P0[k].x+lat[k].x*s*.85,-CH.depth+1+H/2,P0[k].z+lat[k].z*s*.85); legs.setMatrixAt(b*2+(s>0?1:0),m4); } } g.add(legs);
  for(const k0 of [.1,.5,.9]){ const k=Math.round(n*k0); glow(g,P0[k].x,P0[k].y+1.1,P0[k].z+1.1,0xffc27a,2.2,.8,true); }
  C.parts.bridge=g; C.parts.ring.visible=false;
  for(const s of C.parts.stubs||[]) s.children.forEach(m=>{ if(m.userData&&m.userData.bent) m.visible=false; });
  /* a collider-free span: the rail is for the cart, not for walking */
};
/* the ground ring at the span pulses; there is no arrow or beacon anywhere on the route */
C.update=function(dt){ if(C.parts.ring){ const k=1+.08*Math.sin(FC.S.time*4); C.parts.ring.scale.set(k,k,k); C.parts.ring.material.opacity=.45+.3*Math.sin(FC.S.time*4); } };
C.cartAt=function(visible){ if(C.parts.cart) C.parts.cart.visible=visible; };
})();
