/* world.js · the whole Mirror House as one walkable 3D maze.
 * A coarse grid (2 m cells) defines floors, walls and the chasm; everything visible is generated geometry:
 * merged wall/floor/ceiling quads with worn procedural textures, gilded frames, velvet, lamps, bulbs, mirrors.
 * Coordinates: x east, z south, y up. The entrance is at the south (z ~ 92); the exit lane is at the far north (z ~ 0). */
(function () {
'use strict';
var T = THREE, MH = window.MH, P = MH.paint;
var C = 2, COLS = 24, ROWS = 48;
var W = MH.world = { C: C, COLS: COLS, ROWS: ROWS, lamps: [], mirrors: [], planars: [], props: {}, colliders: [] };
var G = [], A = [], r, c;
for (r = 0; r < ROWS; r++) { G.push(new Uint8Array(COLS)); A.push(new Array(COLS).fill('')); }
function rect(c0, r0, c1, r1, type, area) { for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) { G[rr][cc] = type; A[rr][cc] = area; } }
/* 0 solid · 1 floor · 2 void (the chasm) */
rect(8, 44, 12, 45, 1, 'vest');
rect(10, 37, 10, 43, 1, 'corr');
rect(7, 31, 13, 36, 1, 'f1');
rect(3, 36, 6, 36, 1, 'nook'); rect(3, 34, 4, 35, 1, 'nook');
rect(14, 33, 16, 33, 1, 'corr'); rect(16, 25, 16, 32, 1, 'corr');
rect(13, 18, 19, 24, 1, 'e1'); rect(20, 20, 20, 21, 1, 'e1');
rect(16, 16, 16, 17, 1, 'corr'); rect(13, 16, 15, 16, 1, 'corr');
rect(3, 13, 12, 17, 1, 'h');
rect(3, 10, 12, 12, 2, 'chasm');
rect(3, 9, 4, 9, 1, 'h'); rect(9, 9, 10, 9, 1, 'h'); rect(3, 7, 4, 8, 1, 'h');
rect(8, 3, 14, 8, 1, 'x');
rect(11, 0, 11, 2, 1, 'lane');
W.G = G; W.A = A;
var AREAS = {
  vest: { h: 4.4, wall: 'red', floor: 'vest' }, corr: { h: 3.8, wall: 'red', floor: 'corr' }, f1: { h: 4.8, wall: 'teal', floor: 'f1' },
  nook: { h: 3.6, wall: 'red', floor: 'wood' }, e1: { h: 4.6, wall: 'wine', floor: 'wood2' }, h: { h: 5.4, wall: 'plum', floor: 'stone' },
  x: { h: 5.0, wall: 'red', floor: 'marble' }, lane: { h: 3.6, wall: 'red', floor: 'stone' }, chasm: { h: 5.4, wall: 'plum', floor: 'stone' }
};
W.AREAS = AREAS;
W.cellType = function (cc, rr) { return (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) ? 0 : G[rr][cc]; };
W.areaAt = function (x, z) { var cc = Math.floor(x / C), rr = Math.floor(z / C); return (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) ? '' : A[rr][cc]; };
/* key places (world metres) */
var K = W.K = {
  start: { x: 21, z: 89.6 },
  f1Mirror: { x: 21, z: 62.02, w: 12.2, h: 3.5 },
  plinthA: { x: 30.4, z: 44.8 }, crank: { x: 41.4, z: 41.0 }, shutter: { x: 33, z: 36, w: 2.0, h: 3.5 },
  plinthB: { x: 14.4, z: 33.4 }, track: { z: 27.8, x0: 8, x1: 24, rest: 14 }, srcLen: 8.0,
  landing: { real: { x0: 18.4, x1: 21.6 }, decoy: { x0: 6.4, x1: 9.6 }, zMin: 18.0, zMax: 20.3, zLand: 19.4 },
  exit: { x: 23, z: 6 }, lamps: [],
  /* CURTAIN-ECHO-F1: the real side exit is the east-wall drape (z 66..68); the masking curtain hangs over the east part of the F1 glass */
  drape: { x: 27.93, zA: 66, zB: 68, wz0: 62.25, wz1: 73.75, h: 4.8 },
  mask: { x0: 23.7, x1: 25.1, z: 62.4 }
};

/* ───────── materials ───────── */
var mats = W.mats = {};
function std(map, o) { o = o || {}; return new T.MeshStandardMaterial({ map: map || null, color: o.color || 0xffffff, roughness: o.r == null ? .88 : o.r, metalness: o.m || 0, envMapIntensity: o.env == null ? .35 : o.env, side: o.side || T.FrontSide, emissive: o.e || 0, emissiveIntensity: o.ei || 0, transparent: !!o.t, opacity: o.op == null ? 1 : o.op }); }
W.initMaterials = function (renderer) {
  MH.setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  mats.wallred = std(MH.tex(P.damask(0x4a0f1c, 0xd0a24c, 14, true), 1, 1), { env: .2 });
  mats.wallteal = std(MH.tex(P.damask(0x0e3b3a, 0xc9a04c, 24, true), 1, 1), { env: .2 });
  mats.wallwine = std(MH.tex(P.damask(0x5a1626, 0xc09050, 34, true), 1, 1), { env: .2 });
  mats.wallplum = std(MH.tex(P.damask(0x2a1640, 0xb89ad0, 44, true), 1, 1), { env: .2 });
  mats.panel = std(MH.tex(P.panel(0x5a301a, 4), 1, 1), { env: .25, r: .7 });
  mats.floorvest = std(MH.tex(P.checker(0x1c2c2c, 0xe0d2b0, 3, 0xc8a04a), 1, 1), { r: .38, m: .05, env: .5 });
  mats.floorcorr = std(MH.tex(P.checker(0x3a1018, 0xd8c8a0, 5), 1, 1), { r: .45, env: .4 });
  mats.floorf1 = std(MH.tex(P.checker(0x0e4a40, 0xeadfb4, 15, 0xc8a04a), 1, 1), { r: .3, m: .05, env: .6 });
  mats.floorwood = std(MH.tex(P.wood(0x5a3820, 61, 8, false), 1, 1), { r: .5, env: .3 });
  mats.floorwood2 = std(MH.tex(P.wood(0x6a4026, 62, 10, false), 1, 1), { r: .42, env: .35 });
  mats.floorstone = std(MH.tex(P.stone(7), 1, 1), { r: .7, env: .3 });
  mats.floormarble = std(MH.tex(P.marble(3), 1, 1), { r: .3, m: .05, env: .6 });
  mats.runner = std(MH.tex(P.velvet(0x7a1226, 8, .8), 1, 1), { r: .95, env: .1, side: T.DoubleSide });
  mats.ceil = std(MH.tex(P.wood(0x2e1810, 71, 6, false), 1, 1), { r: .9, env: .1 });
  mats.rock = std(MH.tex(P.rock(8), 1, 1), { r: 1, env: .05, side: T.DoubleSide });
  mats.pit = new T.MeshBasicMaterial({ color: 0x020104 });
  mats.brass = new T.MeshStandardMaterial({ map: MH.tex(P.brass(11), 2, 2), metalness: 1, roughness: .34, envMapIntensity: 1.3 });
  mats.brassDim = new T.MeshStandardMaterial({ map: MH.tex(P.brass(12), 2, 2), color: 0xcaa860, metalness: 1, roughness: .5, envMapIntensity: 1 });
  mats.woodDark = std(MH.tex(P.wood(0x3a2214, 72, 6, false), 1, 1), { r: .6, env: .3 });
  mats.velvet = std(MH.tex(P.velvet(0x8a1428, 9, .7), 2, 1), { r: .95, env: .1, side: T.DoubleSide });
  mats.velvetDark = std(MH.tex(P.velvet(0x4a0a16, 10, .5), 2, 1), { r: .95, env: .1, side: T.DoubleSide });
  mats.bevel = new T.MeshStandardMaterial({ color: 0xd8e4ee, metalness: 1, roughness: .12, envMapIntensity: 1.4 });
  mats.glass = new T.MeshStandardMaterial({ color: 0xaec2d0, metalness: 1, roughness: .05, envMapIntensity: 1.6 });
  mats.bulb = new T.MeshBasicMaterial({ color: new T.Color().setRGB(1.9, 1.35, .6) });
  mats.globe = new T.MeshBasicMaterial({ color: new T.Color().setRGB(2.2, 1.6, .8) });
  mats.black = std(null, { color: 0x120d12, r: .7 });
  mats.planks = std(MH.tex(P.planks(31), 1, 1), { r: .45, m: .45, env: 1, e: 0x3a2204, ei: .5 });
  mats.ghostGold = new T.MeshBasicMaterial({ map: MH.tex(P.planks(32), 1, 1), color: 0xffffff, transparent: true, opacity: .62, blending: T.AdditiveBlending, depthWrite: false });
  mats.past = std(MH.tex(P.damask(0x2a1810, 0x9a7a3c, 55, true), 1, 1), { env: .1, side: T.DoubleSide });
  mats.curtainTorn = new T.MeshStandardMaterial({ map: MH.tex(P.tornCurtain(), 1, 1), alphaTest: .5, roughness: .95, side: T.DoubleSide, envMapIntensity: .1 });
  mats.painted = new T.MeshBasicMaterial({ map: MH.tex(P.painted(), 1, 1), color: 0xffe8c0 });
  mats.sparkTex = MH.tex(P.glow(), 1, 1, false);
};
function wallMat(area) { return mats['wall' + AREAS[area].wall]; }
function floorMat(area) { return mats['floor' + AREAS[area].floor]; }

/* ───────── merged wall / floor / ceiling ───────── */
function build(scene) {
  var acc = {}; function A_(k) { return acc[k] || (acc[k] = new MH.Acc()); }
  function wallQ(a, cx, cz, len, nx, nz, y0, y1, tu, tv, v0) {          // wall piece facing (nx,nz), centre (cx,cz)
    var dx = nz, dz = -nx, h = len / 2, p0 = [cx - dx * h, y0, cz - dz * h], p1 = [cx + dx * h, y0, cz + dz * h], p2 = [cx + dx * h, y1, cz + dz * h], p3 = [cx - dx * h, y1, cz - dz * h];
    a.quad(p0, p1, p2, p3, [0, (v0 || 0) / tv, len / tu, (v0 || 0) / tv, len / tu, (v0 || 0) / tv + (y1 - y0) / tv, 0, (v0 || 0) / tv + (y1 - y0) / tv]);
  }
  var skipWall = {}, rr, cc, d, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  /* the wide entrance doors on the south side of the vestibule are open: no wall there */
  [9, 10, 11].forEach(function (c0) { skipWall[c0 + ',45,2'] = true; });
  for (rr = 0; rr < ROWS; rr++) for (cc = 0; cc < COLS; cc++) {
    var t = G[rr][cc]; if (t === 0) continue;
    var ar = A[rr][cc], H = AREAS[ar].h, x0 = cc * C, z0 = rr * C, x1 = x0 + C, z1 = z0 + C;
    if (t === 1) {
      var fa = A_('floor' + AREAS[ar].floor), tile = (ar === 'wood' || ar === 'e1') ? 2.0 : 1.8;
      fa.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [x0 / tile, z1 / tile, x1 / tile, z1 / tile, x1 / tile, z0 / tile, x0 / tile, z0 / tile]);
      var ca = A_('ceil'); ca.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [x0 / 2.4, z0 / 2.4, x1 / 2.4, z0 / 2.4, x1 / 2.4, z1 / 2.4, x0 / 2.4, z1 / 2.4]);
    } else {
      var pa = A_('pit'); pa.quad([x0, -9, z1], [x1, -9, z1], [x1, -9, z0], [x0, -9, z0]);
      var cb = A_('ceil'); cb.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [x0 / 2.4, z0 / 2.4, x1 / 2.4, z0 / 2.4, x1 / 2.4, z1 / 2.4, x0 / 2.4, z1 / 2.4]);
    }
    for (d = 0; d < 4; d++) {
      var dc = cc + DIRS[d][0], dr = rr + DIRS[d][1], nt = W.cellType(dc, dr); if (skipWall[cc + ',' + rr + ',' + d]) continue;
      var ex = DIRS[d][0] === 0 ? x0 + C / 2 : (DIRS[d][0] > 0 ? x1 : x0), ez = DIRS[d][1] === 0 ? z0 + C / 2 : (DIRS[d][1] > 0 ? z1 : z0), nx = -DIRS[d][0], nz = -DIRS[d][1];
      if (nt === 0) {
        if (t === 1) { wallQ(A_('panel'), ex, ez, C, nx, nz, 0, 1.15, 1.15, 1.15); wallQ(A_('wall' + AREAS[ar].wall), ex, ez, C, nx, nz, 1.15, H, 1.7, 1.7, 1.15); }
        else { wallQ(A_('rock'), ex, ez, C, nx, nz, -9, 0, 2, 2, 0); wallQ(A_('panel'), ex, ez, C, nx, nz, 0, 1.15, 1.15, 1.15); wallQ(A_('wall' + AREAS[ar].wall), ex, ez, C, nx, nz, 1.15, H, 1.7, 1.7, 1.15); }
      } else if (t === 1 && nt === 2) {                       // lip of the chasm: the vertical face under the floor edge
        wallQ(A_('rock'), ex, ez, C, DIRS[d][0], DIRS[d][1], -9, 0, 2, 2, 0);
      } else if (t === 1 && nt === 1) {
        var nh = AREAS[A[dr][dc]].h; if (nh < H - .01) wallQ(A_('wall' + AREAS[ar].wall), ex, ez, C, nx, nz, nh, H, 1.7, 1.7, 0);
      }
    }
  }
  Object.keys(acc).forEach(function (k) {
    if (k === 'trim') return;
    var m = k === 'ceil' ? mats.ceil : k === 'pit' ? mats.pit : k === 'rock' ? mats.rock : k === 'panel' ? mats.panel : mats[k];
    var mesh = new T.Mesh(acc[k].geometry(), m); mesh.frustumCulled = false; mesh.name = 'static:' + k; scene.add(mesh);
  });
}

/* ───────── props ───────── */
function addGlow(scene, pts, size, color, op) {
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  var m = new T.PointsMaterial({ map: mats.sparkTex, size: size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: color, opacity: op, fog: false });
  var p = new T.Points(g, m); p.frustumCulled = false; scene.add(p); return p;
}
function frame3D(w, h, o) {
  o = o || {}; var g = new T.Group(), t = o.t || .26, d = o.d || .2;
  function ring(ow, oh, iw, ih) { var s = new T.Shape(); s.moveTo(-ow / 2, -oh / 2); s.lineTo(ow / 2, -oh / 2); s.lineTo(ow / 2, oh / 2); s.lineTo(-ow / 2, oh / 2); s.closePath(); var p = new T.Path(); p.moveTo(-iw / 2, -ih / 2); p.lineTo(-iw / 2, ih / 2); p.lineTo(iw / 2, ih / 2); p.lineTo(iw / 2, -ih / 2); p.closePath(); s.holes.push(p); return s; }
  function ext(shape, depth, z, bev) { var m = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, steps: 1 }), mats.brass); m.position.z = z; g.add(m); return m; }
  ext(ring(w + 2 * t, h + 2 * t, w + .06, h + .06), d * .55, 0, .03); ext(ring(w + 2 * t * .6, h + 2 * t * .6, w, h), d * .55, d * .5, .025);
  var per = [], step = .1, hw = w / 2 + .02, hh = h / 2 + .02, x, y;
  for (x = -hw; x <= hw; x += step) { per.push([x, -hh], [x, hh]); } for (y = -hh + step; y < hh; y += step) { per.push([-hw, y], [hw, y]); }
  var beads = new T.InstancedMesh(new T.SphereGeometry(.028, 8, 6), mats.brass, per.length), m4 = new T.Matrix4();
  per.forEach(function (p, i) { m4.makeTranslation(p[0], p[1], d * 1.1); beads.setMatrixAt(i, m4); }); g.add(beads);
  [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { var rg = new T.Group(); rg.position.set(sx * (w / 2 + t * .5), sy * (h / 2 + t * .5), d * 1.1); var disc = new T.Mesh(new T.CylinderGeometry(t * .62, t * .62, .07, 18), mats.brass); disc.rotation.x = Math.PI / 2; rg.add(disc); var tor = new T.Mesh(new T.TorusGeometry(t * .5, .02, 6, 18), mats.brassDim); tor.position.z = .045; rg.add(tor); var ct = new T.Mesh(new T.SphereGeometry(t * .2, 10, 8), mats.brass); ct.position.z = .06; rg.add(ct); g.add(rg); }); });
  var top = h / 2 + t;
  if (o.crest !== false) { var cw = Math.min(w * .5, 2.2), ch = .6, s = new T.Shape(); s.moveTo(-cw / 2, 0); s.quadraticCurveTo(-cw / 2, ch * .55, -cw * .24, ch * .58); s.bezierCurveTo(-cw * .13, ch * .62, -cw * .12, ch * .98, 0, ch); s.bezierCurveTo(cw * .12, ch * .98, cw * .13, ch * .62, cw * .24, ch * .58); s.quadraticCurveTo(cw / 2, ch * .55, cw / 2, 0); s.closePath(); var cr = ext(s, .1, 0, .025); cr.position.set(0, top - .04, 0); var star = new T.Mesh(new T.CylinderGeometry(.12, .12, .06, 16), mats.brassDim); star.rotation.x = Math.PI / 2; star.position.set(0, top + ch * .34, .16); g.add(star); }
  [-1, 1].forEach(function (sx) { var f = new T.Mesh(new T.BoxGeometry(t * 1.5, .14, d * 1.3), mats.brassDim); f.position.set(sx * (w / 2 + t * .5), -h / 2 - t - .03, d * .5); g.add(f); });
  return g;
}
W.frame3D = frame3D;
function bevelStrips(w, h) {                       // the angled edge of a thick mirror: four tilted strips catching the light
  var bw = .085, a = new MH.Acc(), hw = w / 2, hh = h / 2, z0 = 0, z1 = .035;
  a.quad([-hw, -hh, z0], [hw, -hh, z0], [hw + bw, -hh - bw, z1], [-hw - bw, -hh - bw, z1]);
  a.quad([hw, -hh, z0], [hw, hh, z0], [hw + bw, hh + bw, z1], [hw + bw, -hh - bw, z1]);
  a.quad([hw, hh, z0], [-hw, hh, z0], [-hw - bw, hh + bw, z1], [hw + bw, hh + bw, z1]);
  a.quad([-hw, hh, z0], [-hw, -hh, z0], [-hw - bw, -hh - bw, z1], [-hw - bw, hh + bw, z1]);
  return new T.Mesh(a.geometry(), mats.bevel);
}
W.bevelStrips = bevelStrips;
function curtain(w, h, seed, mat) {
  var seg = Math.max(8, Math.round(w * 12)), geo = new T.PlaneGeometry(w, h, seg, 6), pos = geo.attributes.position, fr = Math.max(3, Math.round(w * 3.4)), i;
  for (i = 0; i < pos.count; i++) { var x = pos.getX(i), y = pos.getY(i), u = x / w + .5; pos.setZ(i, Math.sin(u * Math.PI * 2 * fr) * .09 * (1 + (.5 - y / h) * .5)); }
  geo.computeVertexNormals(); var g = new T.Group(), m = new T.Mesh(geo, mat || mats.velvet); g.add(m);
  var rod = new T.Mesh(new T.CylinderGeometry(.035, .035, w + .3, 8), mats.brass); rod.rotation.z = Math.PI / 2; rod.position.set(0, h / 2 + .05, .08); g.add(rod);
  [-1, 1].forEach(function (sx) { var f = new T.Mesh(new T.SphereGeometry(.07, 8, 6), mats.brass); f.position.set(sx * (w / 2 + .15), h / 2 + .05, .08); g.add(f); });
  return g;
}
W.curtain = curtain;
function sconce(scene, x, y, z, nx, nz) {
  var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(nx, nz); scene.add(g);
  var arm = new T.Mesh(new T.CylinderGeometry(.03, .03, .22, 8), mats.brass); arm.rotation.x = Math.PI / 2; arm.position.z = .11; g.add(arm);
  var plate = new T.Mesh(new T.CylinderGeometry(.1, .12, .04, 12), mats.brass); plate.rotation.x = Math.PI / 2; g.add(plate);
  var globe = new T.Mesh(new T.SphereGeometry(.13, 14, 10), mats.globe); globe.position.z = .26; g.add(globe);
  var cup = new T.Mesh(new T.CylinderGeometry(.1, .06, .1, 10), mats.brass); cup.position.set(0, -.14, .26); g.add(cup);
  W.lamps.push({ x: x + nx * .45, y: y, z: z + nz * .45 }); W.glowPts.push(x + nx * .3, y, z + nz * .3);
}
function lampStand(scene, x, z, h) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g); h = h || 1.5;
  var b = new T.Mesh(new T.CylinderGeometry(.2, .26, .14, 12), mats.brass); b.position.y = .07; g.add(b);
  var p = new T.Mesh(new T.CylinderGeometry(.04, .05, h, 8), mats.brass); p.position.y = h / 2; g.add(p);
  var gl = new T.Mesh(new T.SphereGeometry(.17, 14, 10), mats.globe); gl.position.y = h + .15; g.add(gl);
  W.lamps.push({ x: x, y: h + .2, z: z }); W.glowPts.push(x, h + .2, z);
}
function bulbString(scene, a, b, sag, n) {
  var pts = [], gp = [], im = new T.InstancedMesh(new T.SphereGeometry(.055, 8, 6), mats.bulb, n + 1), m4 = new T.Matrix4(), i;
  for (i = 0; i <= n; i++) { var t = i / n, p = new T.Vector3().lerpVectors(a, b, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); m4.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m4); gp.push(p.x, p.y, p.z); }
  scene.add(im); scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x1a1014 }))); W.glowPts.push.apply(W.glowPts, gp);
}
function box(scene, w, h, d, mat, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; }
function colBox(x0, z0, x1, z1) { W.colliders.push({ x0: x0, z0: z0, x1: x1, z1: z1 }); }
W.colBox = colBox;

/* a planar mirror set into a wall (or standing free): returns the Planar */
function wallMirror(scene, id, x, y, z, nx, nz, w, h, o) {
  o = o || {};
  var pl = new MH.Planar({ id: id, w: w, h: h, layers: o.layers || [0, 1, 2], size: o.size || 512, tint: o.tint, cool: o.cool, seed: o.seed });
  var grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = Math.atan2(nx, nz); scene.add(grp);
  grp.add(pl.mesh);
  var bv = bevelStrips(w, h); grp.add(bv);
  var fr = frame3D(w, h, { t: o.t || .26, crest: o.crest }); fr.position.z = .02; grp.add(fr);
  W.planars.push(pl); pl.group = grp; return pl;
}
W.wallMirror = wallMirror;
function fakeMirror(scene, x, y, z, nx, nz, w, h) {
  var grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = Math.atan2(nx, nz); scene.add(grp);
  var g = new T.Mesh(new T.PlaneGeometry(w, h), mats.glass); grp.add(g);
  var dust = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: MH.tex(P.dust(Math.floor(x * 7 + z)), 1, 1, false), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .8 })); dust.position.z = .004; grp.add(dust);
  grp.add(bevelStrips(w, h)); var fr = frame3D(w, h, { t: .2, crest: false }); fr.position.z = .02; grp.add(fr);
}

/* ───────── the whole house ───────── */
W.buildAll = function (scene) {
  W.glowPts = [];
  build(scene);
  var i, pl;
  /* —— vestibule: wide open doors, ticket rail, the glimpse of the outdoor rail and cart —— */
  var vz = 92;
  box(scene, 6.4, .12, .12, mats.brass, 21, 1.0, vz - .5); [-3.2, -1.6, 0, 1.6, 3.2].forEach(function (dx) { box(scene, .08, 1.0, .08, mats.brass, 21 + dx, .5, vz - .5); box(scene, .2, .2, .2, mats.brass, 21 + dx, 1.08, vz - .5).geometry = new T.SphereGeometry(.1, 10, 8); });
  var rope = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(18, .95, vz - .5), new T.Vector3(19.6, .78, vz - .5), new T.Vector3(21, .74, vz - .5), new T.Vector3(22.4, .78, vz - .5), new T.Vector3(24, .95, vz - .5)]), 20, .04, 6), mats.velvet); scene.add(rope);
  colBox(15, vz - .7, 27, vz + 1);
  [[16.3, 4.4], [25.7, 4.4]].forEach(function (p) { var dr = frame3D(.1, 3.2, { t: .3, crest: false }); dr.position.set(p[0], 1.7, vz - .12); scene.add(dr); });
  var arch = new T.Mesh(new T.TorusGeometry(3.2, .22, 8, 28, Math.PI), mats.brass); arch.position.set(21, 3.1, vz - .1); scene.add(arch);
  for (i = 0; i < 2; i++) { var cu = curtain(1.9, 3.7, i + 4); cu.position.set(i ? 25.2 : 16.8, 1.95, vz - .35); scene.add(cu); }
  bulbString(scene, new T.Vector3(15.6, 3.7, vz - .5), new T.Vector3(26.4, 3.7, vz - .5), .5, 22);
  /* outdoors, seen through the doors: deck, the repaired rail, the red cart, lamps, night */
  var deck = new T.Mesh(new T.PlaneGeometry(26, 26), std(MH.tex(P.wood(0x4a3020, 81, 10), 6, 6), { r: .7 })); deck.rotation.x = -Math.PI / 2; deck.position.set(21, -.02, 105); scene.add(deck);
  var railM = new T.MeshStandardMaterial({ color: 0xd6aa4a, metalness: 1, roughness: .3, envMapIntensity: 1.2 });
  [-.55, .55].forEach(function (dx) { box(scene, .09, .1, 24, railM, 21 + dx, .12, 104); });
  for (i = 0; i < 40; i++) box(scene, 1.7, .08, .16, mats.woodDark, 21, .05, 93.3 + i * .6);
  var cart = new T.Group(); cart.position.set(21, .16, 97.4); cart.rotation.y = Math.PI; scene.add(cart);
  var red = std(null, { color: 0xb01c30, r: .38, m: .1, env: .9 });
  box(cart, 1.5, .5, 2.5, red, 0, .5, 0); box(cart, 1.5, .8, .5, red, 0, .85, -1.1); var seat = box(cart, 1.3, .22, .9, mats.velvet, 0, .8, -.4); box(cart, 1.6, .06, 2.6, mats.brass, 0, .8, 0);
  [-.7, .7].forEach(function (dx) { [-.8, .85].forEach(function (dz) { var w = new T.Mesh(new T.CylinderGeometry(.26, .26, .1, 14), mats.black); w.rotation.z = Math.PI / 2; w.position.set(dx, .26, dz); cart.add(w); var hb = new T.Mesh(new T.CylinderGeometry(.12, .12, .12, 10), mats.brass); hb.rotation.z = Math.PI / 2; hb.position.set(dx, .26, dz); cart.add(hb); }); });
  var lens = new T.Mesh(new T.CircleGeometry(.1, 12), mats.globe); lens.position.set(0, .62, 1.27); cart.add(lens); W.glowPts.push(21, .8, 99.1);
  box(scene, 1.4, .3, .2, mats.brass, 21, .35, 94.4);
  lampStand(scene, 17.2, 98, 2.6); lampStand(scene, 24.8, 98, 2.6); lampStand(scene, 17.2, 106, 2.6); lampStand(scene, 24.8, 106, 2.6);
  var gold = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(21, .3, 110), new T.Vector3(21, 1.3, 120), new T.Vector3(21, 1.9, 128), new T.Vector3(21, .9, 138), new T.Vector3(21, .3, 146)]), 40, .12, 8), railM); scene.add(gold);
  for (i = 0; i < 6; i++) { W.glowPts.push(21, 1.2 + i * .05, 112 + i * 6); }
  var night = new T.Mesh(new T.SphereGeometry(160, 16, 10), new T.MeshBasicMaterial({ color: 0x0a1030, side: T.BackSide, fog: false })); night.position.set(21, 0, 110); scene.add(night);
  var stars = []; var rg = MH.rng(5); for (i = 0; i < 160; i++) stars.push(21 + (rg() - .5) * 220, 8 + rg() * 60, 110 + rg() * 90);
  addGlow(scene, stars, 1.6, 0xcfe0ff, .9);
  /* —— corridor 1: gilded fake-glass panels, sconces, a runner —— */
  for (i = 0; i < 4; i++) { fakeMirror(scene, 21.97, 1.9, 76.2 + i * 3.6, -1, 0, 2.2, 3.1); sconce(scene, 20.04, 2.2, 77.9 + i * 3.6, 1, 0); }
  /* runners */
  function runner(x0, z0, x1, z1, w) { var m = new T.Mesh(new T.PlaneGeometry(Math.abs(x1 - x0) || w, Math.abs(z1 - z0) || w), mats.runner); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, .012, (z0 + z1) / 2); m.material = mats.runner.clone(); m.material.map = mats.runner.map.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(Math.max(1, (x1 - x0 || w) * .5), Math.max(1, (z1 - z0 || w) * .5)); scene.add(m); }
  runner(20.4, 75, 21.6, 87.5, 1.2); runner(20.4, 61.8, 21.6, 75, 1.2); runner(29, 66.2, 33, 67.4, 1.2); runner(31.8, 50.2, 33.2, 66.8, 1.2); runner(31.8, 36, 33.2, 50, 1.2);
  /* —— F1, the gallery of the false doorway —— */
  var m1 = wallMirror(scene, 'F1', K.f1Mirror.x, 1.95, K.f1Mirror.z, 0, 1, K.f1Mirror.w, K.f1Mirror.h, { layers: [0, 1, 2], size: 640, tint: 0xa9c4ff, seed: 21 });
  pl = m1; pl.priority = 3;
  [15.2, 21, 26.8].forEach(function (mx) { var pil = box(scene, .5, 4.2, .35, mats.brass, mx, 2.3, 62.2); });
  box(scene, 13.2, .5, .4, mats.brass, 21, 4.1, 62.25);
  for (i = 0; i < 5; i++) sconce(scene, 15.8 + i * 2.6, 2.6, 73.9, 0, -1);
  [14.3, 27.7].forEach(function (cx) { var cu3 = curtain(1.5, 4.0, 30); cu3.position.set(cx, 2.1, 62.35); scene.add(cu3); });
  for (i = 0; i < 4; i++) { lampStand(scene, 16 + i * 3.4, 69.6, 1.6); }
  /* the past, seen only in this glass: an old partition with a doorway, a torn curtain, a flat painting, a warm light */
  var past = [];
  var ps = new T.Group(); ps.position.set(0, 0, 0); scene.add(ps);
  var py = 4.0, pz = 65.2, dwx = 24.2, dww = 2.3, dwh = 3.2;
  function pbox(w, h, d, mat, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); ps.add(m); }
  pbox(dwx - dww / 2 - 21.8, py, .3, mats.past, (dwx - dww / 2 + 21.8) / 2, py / 2, pz);                    // old wall to the left of the doorway
  pbox(27.8 - (dwx + dww / 2), py, .3, mats.past, (dwx + dww / 2 + 27.8) / 2, py / 2, pz);                   // to the right
  pbox(dww, py - dwh, .3, mats.past, dwx, (py + dwh) / 2, pz);                                               // lintel
  var dfr = frame3D(dww, dwh, { t: .24, crest: true }); dfr.position.set(dwx, dwh / 2, pz + .17); dfr.rotation.y = Math.PI; ps.add(dfr);
  var back = new T.Mesh(new T.PlaneGeometry(dww + .6, dwh + .3), mats.painted); back.position.set(dwx, dwh / 2, pz + 1.9); back.rotation.y = Math.PI; ps.add(back);   // the flat 2D layer
  var warm = new T.Mesh(new T.PlaneGeometry(dww + .6, dwh + .3), new T.MeshBasicMaterial({ color: 0xffd48a, transparent: true, opacity: .0 })); ps.add(warm);
  addGlow(ps, [dwx, 1.6, pz + 1.7], 6, 0xffcc80, .85); ps.children[ps.children.length - 1].layers.set(1);
  var tc = new T.Mesh(new T.PlaneGeometry(dww + .3, dwh + .1, 18, 8), mats.curtainTorn); tc.position.set(dwx, dwh / 2 + .02, pz - .75); tc.rotation.y = Math.PI; tc.userData.sway = true; ps.add(tc); W.props.tornCurtain = tc;
  for (i = 0; i < 4; i++) { var dl = new T.Mesh(new T.SphereGeometry(.14, 10, 8), mats.globe); dl.position.set(22.6 + i * 1.0, 3.7, pz + .3); ps.add(dl); }
  ps.traverse(function (o) { o.layers.set(1); }); W.props.pastF1 = ps;
  ps.visible = false;                                   // CURTAIN-ECHO-F1 replaces the false-doorway trick: the old past is gone from the glass
  W.buildCurtainEcho(scene);
  /* west nook (harmless dead end) */
  lampStand(scene, 6.6, 70.6, 1.4); sconce(scene, 7.9, 2.4, 70.2, 1, 0);
  var trunk = box(scene, 1.4, .8, .8, mats.woodDark, 7.2, .4, 68.6); box(scene, 1.5, .08, .9, mats.brass, 7.2, .82, 68.6); colBox(6.4, 68, 8, 69.2);
  fakeMirror(scene, 6.02, 1.8, 69.0, 1, 0, 1.8, 2.8);
  /* —— corridor 2 → E1, the Echo Parlor —— */
  for (i = 0; i < 3; i++) sconce(scene, 33.98, 2.3, 58 + i * 5, -1, 0);
  for (i = 0; i < 3; i++) sconce(scene, 30.02, 2.3, 56 + i * 5, 1, 0);
  /* E1 */
  var mA = wallMirror(scene, 'E1A', 26.02, 2.0, 41.0, 1, 0, 2.4, 3.3, { layers: [0, 1, 2], size: 512, tint: 0xb4c8ff, seed: 22 });
  var mB = wallMirror(scene, 'E1B', 26.02, 2.0, 45.2, 1, 0, 2.4, 3.3, { layers: [0, 1, 3], size: 512, tint: 0xb4c8ff, seed: 23 }); mB.lag = true;
  [39.0, 43.1, 47.3].forEach(function (zz) { box(scene, .3, 4.0, .45, mats.brass, 26.15, 2.2, zz); });
  for (i = 0; i < 4; i++) sconce(scene, 26.1, 2.9, 38.4 + i * 3.4, 1, 0);
  [[40.0, 38.2], [40.0, 48.6]].forEach(function (p) { sconce(scene, p[0] - .1, 2.9, p[1], -1, 0); });
  for (i = 0; i < 3; i++) bulbString(scene, new T.Vector3(26.3, 4.0, 36.6 + i * 4.6), new T.Vector3(39.7, 4.0, 36.6 + i * 4.6), .5, 18);
  var rug = new T.Mesh(new T.PlaneGeometry(6, 9), mats.runner.clone()); rug.material.map = mats.runner.map.clone(); rug.material.map.needsUpdate = true; rug.material.map.repeat.set(4, 6); rug.rotation.x = -Math.PI / 2; rug.position.set(30.4, .015, 43); scene.add(rug);
  /* plinth A */
  W.props.plinthA = makePlinth(scene, K.plinthA.x, K.plinthA.z);
  /* crank alcove */
  W.props.crank = makeCrank(scene, K.crank.x, K.crank.z);
  var shut = makeShutter(scene, K.shutter.x, K.shutter.z); W.props.shutter = shut;
  /* curios: a distorting cheval glass and an old carousel horse in the parlour (decor) */
  var horse = new T.Group(); horse.position.set(38.4, 0, 47.6); scene.add(horse); box(horse, .5, 1.1, 1.5, std(null, { color: 0xe8dcc0, r: .5 }), 0, .9, 0); box(horse, .3, .6, .5, std(null, { color: 0xe8dcc0, r: .5 }), 0, 1.6, .75); var pole = new T.Mesh(new T.CylinderGeometry(.04, .04, 3, 8), mats.brass); pole.position.y = 1.5; horse.add(pole); colBox(37.6, 46.7, 39.2, 48.5);
  /* —— corridor 3 and the Span Hall: the chasm, the track, two landings —— */
  sconce(scene, 31.98, 2.4, 33.6, 1, 0); sconce(scene, 34.02, 2.4, 33.6, -1, 0);
  sconce(scene, 32.02, 2.4, 29.4, 1, 0); sconce(scene, 33.98, 2.4, 29.4, -1, 0); sconce(scene, 28.2, 2.4, 33.98, 0, -1);
  var hz = K.track.z;
  /* near platform dressing: brass track rails with sleepers, end stops, a plinth, lamp stands, curtains */
  [-.38, .38].forEach(function (dz) { box(scene, 17.6, .06, .07, mats.brass, 16, .07, hz + dz); });
  for (i = 0; i < 36; i++) box(scene, .12, .05, 1.1, mats.woodDark, 7.5 + i * .5, .03, hz);
  [7.2, 24.8].forEach(function (sx) { box(scene, .3, .4, 1.2, mats.brass, sx, .22, hz); });
  box(scene, 20.2, .12, .16, mats.brass, 16, .06, 26.1);                                       // brass lip trim along the edge
  [6.4, 25.6].forEach(function (px) { box(scene, .1, 1.0, .1, mats.brass, px, .5, 26.3); var kn = new T.Mesh(new T.SphereGeometry(.1, 10, 8), mats.brass); kn.position.set(px, 1.05, 26.3); scene.add(kn); });
  W.props.plinthB = makePlinth(scene, K.plinthB.x, K.plinthB.z);
  [[7.0, 31.5], [25.0, 31.5], [7.0, 35.2], [25.0, 35.2]].forEach(function (p) { lampStand(scene, p[0], p[1], 1.7); });
  for (i = 0; i < 4; i++) { sconce(scene, 6.04, 3.3, 28.5 + i * 2.6, 1, 0); sconce(scene, 25.96, 3.3, 28.5 + i * 2.6, -1, 0); }
  var chand = new T.Group(); chand.position.set(16, 5.0, 31); scene.add(chand); var chr = new T.Mesh(new T.TorusGeometry(1.5, .06, 8, 36), mats.brass); chr.rotation.x = Math.PI / 2; chand.add(chr); for (i = 0; i < 12; i++) { var a2 = i / 12 * Math.PI * 2, bl = new T.Mesh(new T.SphereGeometry(.1, 8, 6), mats.globe); bl.position.set(Math.cos(a2) * 1.5, .1, Math.sin(a2) * 1.5); chand.add(bl); W.glowPts.push(16 + Math.cos(a2) * 1.5, 5.1, 31 + Math.sin(a2) * 1.5); }
  var chn = new T.Mesh(new T.CylinderGeometry(.02, .02, 1, 6), mats.brass); chn.position.y = .5; chand.add(chn); W.lamps.push({ x: 16, y: 4.7, z: 31 });
  /* the far side: the real landing (arch, drawn-back velvet, warm hall beyond) and the decoy landing (a gilded door that is only paint) */
  var arch2 = new T.Mesh(new T.TorusGeometry(2.3, .2, 8, 28, Math.PI), mats.brass); arch2.position.set(20, 3.0, 19.96); scene.add(arch2);
  [-2.25, 2.25].forEach(function (dx, k) { var pil = new T.Mesh(new T.CylinderGeometry(.22, .26, 3.2, 12), mats.brass); pil.position.set(20 + dx, 1.6, 19.96); scene.add(pil); var cu = curtain(1.0, 3.6, 40 + k); cu.position.set(20 + dx * .55, 1.9, 19.9); scene.add(cu); });
  box(scene, 3.4, .08, .5, mats.brass, 20, .04, 19.6);
  lampStand(scene, 17.2, 18.6, 1.6); lampStand(scene, 22.8, 18.6, 1.6);
  var dec = new T.Group(); dec.position.set(8, 0, 14.04); dec.rotation.y = 0; scene.add(dec);
  var dfr2 = frame3D(2.2, 3.4, { t: .26, crest: true }); dfr2.position.set(0, 1.8, 0); dec.add(dfr2);
  var paintedDoor = new T.Mesh(new T.PlaneGeometry(2.2, 3.4), new T.MeshBasicMaterial({ map: MH.tex(P.painted(), 1, 1), color: 0xcfa070 })); paintedDoor.position.set(0, 1.8, .03); dec.add(paintedDoor);
  var knob2 = new T.Mesh(new T.SphereGeometry(.08, 10, 8), mats.brass); knob2.position.set(.8, 1.7, .08); dec.add(knob2);
  [-1.6, 1.6].forEach(function (dx) { lampStand(scene, 8 + dx, 15.2, 1.5); });
  rBox();
  function rBox() { box(scene, 3.2, .1, 3.2, mats.brass, 8, .05, 16.2).material = mats.runner; }
  sconce(scene, 6.04, 2.8, 16, 1, 0); sconce(scene, 9.96, 2.8, 16, -1, 0);
  /* the decoy landing seen from across: a little brass sign-less lamp pair and a velvet rope */
  /* —— Hall X: marble hall with a mirror that shows an exit that is not there —— */
  var m5 = wallMirror(scene, 'X1', 29.98, 2.0, 12, -1, 0, 5.6, 3.4, { layers: [0, 1, 2], size: 512, tint: 0xb4c8ff, seed: 26 }); m5.priority = 2;
  [9.0, 15.0].forEach(function (zz) { box(scene, .3, 4.4, .5, mats.brass, 29.85, 2.3, zz); });
  [[16.05, 8.4, 1, 0], [16.05, 15.6, 1, 0], [23, 17.95, 0, -1], [27, 17.95, 0, -1], [19, 17.95, 0, -1]].forEach(function (p) { sconce(scene, p[0], 3.0, p[1], p[2], p[3]); });
  [[18.4, 9.4], [28.2, 9.4], [18.4, 15.8], [28.2, 15.8]].forEach(function (p) { lampStand(scene, p[0], p[1], 1.7); });
  var pastX = new T.Group(); scene.add(pastX);
  var fdr = frame3D(2.0, 3.2, { t: .24, crest: true }); fdr.position.set(26.4, 1.6, 12); fdr.rotation.y = -Math.PI / 2; pastX.add(fdr);
  var fdp = new T.Mesh(new T.PlaneGeometry(2.0, 3.2), new T.MeshBasicMaterial({ map: MH.tex(MH.paint.exitSign('EXIT'), 1, 1), color: 0xffffff })); var fgl = new T.Mesh(new T.PlaneGeometry(2.0, 3.2), new T.MeshBasicMaterial({ map: MH.tex(P.painted(), 1, 1), color: 0xffe0a0 })); fgl.position.set(25.6, 1.6, 12); fgl.rotation.y = -Math.PI / 2; pastX.add(fgl);
  fdp.scale.set(.5, .35, 1); fdp.position.set(26.36, 3.85, 12); fdp.rotation.y = -Math.PI / 2; pastX.add(fdp);
  pastX.traverse(function (o) { o.layers.set(1); });
  /* the real way out: doors ajar at the north wall, a short lane, moonlit air */
  var ex = new T.Group(); ex.position.set(23, 0, 6.02); scene.add(ex);
  var efr = frame3D(2.4, 3.2, { t: .26, crest: true }); efr.position.set(0, 1.7, .04); ex.add(efr);
  [-1, 1].forEach(function (sx) { var lf = new T.Mesh(new T.BoxGeometry(1.0, 3.1, .08), mats.woodDark); lf.position.set(sx * 1.05, 1.65, .55); lf.rotation.y = sx * -1.15; ex.add(lf); });
  var sign = new T.Mesh(new T.PlaneGeometry(1.5, .48), new T.MeshBasicMaterial({ map: MH.tex(MH.paint.exitSign('EXIT'), 1, 1) })); sign.position.set(0, 3.6, .1); ex.add(sign);
  var moon = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ color: 0x4a6aa8 })); moon.position.set(23, 1.6, -3.4); scene.add(moon);
  var stars2 = []; var r2 = MH.rng(9); for (i = 0; i < 40; i++) stars2.push(20 + r2() * 6, .2 + r2() * 3.4, -3.2); addGlow(scene, stars2, .6, 0xe8f0ff, .9);
  sconce(scene, 22.02, 2.6, 4.0, 1, 0); sconce(scene, 23.98, 2.6, 4.0, -1, 0); sconce(scene, 22.02, 2.6, 1.6, 1, 0); sconce(scene, 23.98, 2.6, 1.6, -1, 0);
  W.exitZ = 1.4;
  /* ambient: dust motes drifting in the big rooms */
  function motes(x0, z0, x1, z1, y1, n, seed) { var rg = MH.rng(seed), pts = []; for (var k = 0; k < n; k++) pts.push(x0 + rg() * (x1 - x0), .3 + rg() * y1, z0 + rg() * (z1 - z0)); var p = addGlow(scene, pts, .07, 0xffe6b0, .5); p.userData.motes = true; p.userData.base = pts.slice(); W.props.motes = W.props.motes || []; W.props.motes.push(p); }
  motes(14, 62, 28, 74, 4, 120, 1); motes(26, 36, 40, 50, 4, 120, 2); motes(6, 20, 26, 36, 5, 160, 3); motes(16, 6, 30, 18, 4, 90, 4); motes(19, 76, 23, 90, 3, 60, 5);
  W.props.glow = addGlow(scene, W.glowPts, 1.6, 0xffb860, .55);
}
function makePlinth(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  var base = new T.Mesh(new T.CylinderGeometry(.42, .5, .2, 20), mats.brass); base.position.y = .1; g.add(base);
  var col = new T.Mesh(new T.CylinderGeometry(.2, .26, .78, 16), mats.woodDark); col.position.y = .6; g.add(col);
  var cap = new T.Mesh(new T.CylinderGeometry(.34, .24, .12, 18), mats.brass); cap.position.y = 1.04; g.add(cap);
  var domeM = new T.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2a1a, emissiveIntensity: .6, transparent: true, opacity: .85, roughness: .15 });
  var dome = new T.Mesh(new T.SphereGeometry(.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.y = 1.1; g.add(dome);
  var ringM = new T.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  var ring = new T.Mesh(new T.RingGeometry(1.05, 1.35, 40), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
  W.colliders.push({ x0: x - .5, z0: z - .5, x1: x + .5, z1: z + .5 });
  return { group: g, dome: domeM, ring: ringM, x: x, z: z };
}
function makeCrank(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 1.25, z); scene.add(g);
  var plate = new T.Mesh(new T.CylinderGeometry(.55, .6, .08, 24), mats.brass); plate.rotation.z = Math.PI / 2; plate.position.x = .62; g.add(plate);
  var wheel = new T.Group(); wheel.position.x = .5; g.add(wheel);
  var rim = new T.Mesh(new T.TorusGeometry(.38, .04, 8, 24), mats.brass); rim.rotation.y = Math.PI / 2; wheel.add(rim);
  for (var i = 0; i < 6; i++) { var sp = new T.Mesh(new T.BoxGeometry(.05, .04, .76), mats.brass); sp.rotation.x = i * Math.PI / 6; sp.position.x = 0; wheel.add(sp); }
  var hub = new T.Mesh(new T.CylinderGeometry(.09, .09, .14, 12), mats.brass); hub.rotation.z = Math.PI / 2; wheel.add(hub);
  var knob = new T.Mesh(new T.SphereGeometry(.07, 10, 8), mats.brass); knob.position.set(-.04, .38, 0); wheel.add(knob);
  var lampM = new T.MeshStandardMaterial({ color: 0x224422, emissive: 0x33ff66, emissiveIntensity: .05 });
  var lamp = new T.Mesh(new T.SphereGeometry(.07, 10, 8), lampM); lamp.position.set(.6, .72, 0); g.add(lamp);
  var hit = new T.Mesh(new T.SphereGeometry(.7, 10, 8), new T.MeshBasicMaterial({ visible: false })); hit.userData.hold = 'crank'; g.add(hit);
  sconce(scene, x + .55, 2.6, z - 1.2, -1, 0); sconce(scene, x + .55, 2.6, z + 1.2, -1, 0);
  return { group: g, wheel: wheel, lamp: lampM, hit: hit, x: x - .3, z: z };
}
/* CURTAIN-ECHO-F1: an unbroken carnival drape along the whole east wall of F1 (the middle slice is the real exit and can sweep aside),
 * plus the masking curtain that hangs over the east part of the mirror. */
W.buildCurtainEcho = function (scene) {
  var D = K.drape, M = K.mask, H = D.h, TAU = Math.PI * 2, i;
  var c = MH.cnv(256, 256), g = c.getContext('2d'), rg = MH.rng(91), cols = ['#8c1530', '#eadcb0', '#8c1530', '#1b5a52'];
  for (i = 0; i < 4; i++) { g.fillStyle = cols[i]; g.fillRect(i * 64, 0, 64, 256); g.fillStyle = 'rgba(214,170,80,.85)'; g.fillRect(i * 64, 0, 3, 256); }
  for (i = 0; i < 2600; i++) { g.fillStyle = 'rgba(' + (rg() < .5 ? '255,235,200' : '0,0,0') + ',' + (.02 + rg() * .05) + ')'; g.fillRect(rg() * 256, rg() * 256, 1, 1 + rg() * 4); }
  var tx = MH.tex(c, 1, 1), dm = new T.MeshStandardMaterial({ map: tx, roughness: .92, metalness: 0, envMapIntensity: .12, side: T.DoubleSide });
  function fold(zb, y, gather, sw) {            // x offset of the cloth at world z (original coordinate zb) and height y
    var k = Math.max(0, Math.min(1, (H - y) / .7));        // cinched at the rail
    return -(.07 + .06 * Math.sin(TAU * (zb - D.wz0) / .5 - .6)) * (.35 + .65 * k) * (1 + 3.4 * gather) - .3 * sw;
  }
  function strip(z0, z1, move) {
    var nx = Math.max(6, Math.round((z1 - z0) * 18)), ny = 10, n = (nx + 1) * (ny + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [], ix, iy, k = 0;
    for (iy = 0; iy <= ny; iy++) for (ix = 0; ix <= nx; ix++, k++) {
      var zb = z0 + (z1 - z0) * ix / nx, y = H * (1 - iy / ny);
      pos[k * 3] = D.x + fold(zb, y, 0, 0); pos[k * 3 + 1] = y; pos[k * 3 + 2] = zb; uv[k * 2] = (zb - D.wz0) / 2; uv[k * 2 + 1] = y / H;
    }
    for (iy = 0; iy < ny; iy++) for (ix = 0; ix < nx; ix++) { var a = iy * (nx + 1) + ix, b = a + 1, cc = a + nx + 1, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    var m = new T.Mesh(geo, dm); m.frustumCulled = false; scene.add(m);
    return { mesh: m, geo: geo, nx: nx, ny: ny, z0: z0, z1: z1 };
  }
  strip(D.wz0, D.zA); strip(D.zB, D.wz1);
  var dr = strip(D.zA, D.zB), lastS = -1;
  /* the sweep: the cloth is drawn toward the north end (z = zA); pleats compress and deepen as it gathers */
  W.props.drape = { mesh: dr.mesh, set: function (s) {
    if (s === lastS) return; lastS = s; var pos = dr.geo.attributes.position, ix, iy, k = 0, len = D.zB - D.zA;
    for (iy = 0; iy <= dr.ny; iy++) for (ix = 0; ix <= dr.nx; ix++, k++) {
      var u = ix / dr.nx, zb = D.zA + len * u, y = H * (1 - iy / dr.ny), su = Math.max(0, Math.min(1, s * 1.35 - (1 - u) * .35)), e = su * su * (3 - 2 * su);
      var zn = D.zA + len * u * (1 - .88 * e), gather = e * .88, sw = Math.sin(Math.PI * su) * (.4 + .6 * u);
      pos.setXYZ(k, D.x + fold(zb, y, gather, sw) - .18 * gather * u, y + (iy === dr.ny ? 0 : 0), zn);
    }
    pos.needsUpdate = true; dr.geo.computeVertexNormals();
  } };
  /* rail, valance and fringe run unbroken across the whole wall, so the exit slice is not marked in any way */
  var rail = new T.Mesh(new T.CylinderGeometry(.045, .045, D.wz1 - D.wz0 + .1, 10), mats.brass); rail.rotation.x = Math.PI / 2; rail.position.set(D.x - .16, H - .1, (D.wz0 + D.wz1) / 2); scene.add(rail);
  var val = new T.Mesh(new T.BoxGeometry(.2, .55, D.wz1 - D.wz0), mats.velvetDark); val.position.set(D.x - .22, H - .42, (D.wz0 + D.wz1) / 2); scene.add(val);
  var trim = new T.Mesh(new T.BoxGeometry(.06, .06, D.wz1 - D.wz0), mats.brass); trim.position.set(D.x - .33, H - .72, (D.wz0 + D.wz1) / 2); scene.add(trim);
  var fr = new T.Mesh(new T.BoxGeometry(.05, .07, D.wz1 - D.wz0), mats.brass); fr.position.set(D.x - .1, .06, (D.wz0 + D.wz1) / 2); scene.add(fr);
  [D.wz0 - .02, D.wz1 + .02].forEach(function (zz) { var f = new T.Mesh(new T.SphereGeometry(.09, 10, 8), mats.brass); f.position.set(D.x - .16, H - .1, zz); scene.add(f); });
  [64.4, 69.4, 72.9].forEach(function (zz) { sconce(scene, D.x - .42, 2.7, zz, -1, 0); });
  /* the masking curtain: plain midnight velvet, a gold cord, hung just in front of the glass */
  var mm = std(MH.tex(P.velvet(0x2c4a86, 14, .5), 2, 1), { r: .95, env: .1, side: T.DoubleSide });
  var mw = M.x1 - M.x0, mc = curtain(mw, 3.7, 14, mm); mc.position.set((M.x0 + M.x1) / 2, 2.0, M.z); scene.add(mc); W.props.maskCurtain = mc;
  var cord = new T.Mesh(new T.BoxGeometry(mw + .04, .07, .06), mats.brass); cord.position.set((M.x0 + M.x1) / 2, 1.55, M.z + .14); scene.add(cord);
  /* closed: a solid collider fills the opening and its side edges (removed by the game once the drape has swept aside) */
  W.colliders.push({ x0: D.x - .23, z0: D.zA - .3, x1: 30, z1: D.zB + .3, dyn: 'drape' });
};
function makeShutter(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  var slats = new T.Group(); g.add(slats);
  for (var i = 0; i < 17; i++) { var s = new T.Mesh(new T.BoxGeometry(2.0, .19, .08), i % 2 ? mats.brass : mats.brassDim); s.position.y = .12 + i * .205; slats.add(s); }
  [-1, 1].forEach(function (sx) { var p = new T.Mesh(new T.BoxGeometry(.2, 3.9, .3), mats.brass); p.position.set(sx * 1.1, 1.95, 0); g.add(p); });
  var lint = new T.Mesh(new T.BoxGeometry(2.6, .4, .34), mats.brass); lint.position.y = 3.8; g.add(lint);
  var lampM = new T.MeshStandardMaterial({ color: 0x441111, emissive: 0xff2a1a, emissiveIntensity: .8 }); var lamp = new T.Mesh(new T.SphereGeometry(.1, 10, 8), lampM); lamp.position.set(0, 3.55, .2); g.add(lamp);
  var col = { x0: x - 1.0, z0: z - .25, x1: x + 1.0, z1: z + .25, dyn: 'shutter' }; W.colliders.push(col);
  return { group: g, slats: slats, lamp: lampM, col: col, x: x, z: z, open: 0 };
}
/* the gilded mirror on wheels: body turns about its pivot (rotation.y = -theta); its glass is a planar mirror */
W.makeWheeled = function (scene) {
  var g = new T.Group(); scene.add(g); var body = new T.Group(); g.add(body);
  var pl = new MH.Planar({ id: 'WM', w: 2.2, h: 3.0, layers: [0, 1, 2], size: 640, tint: 0xb4c8ff, cool: .55, seed: 25 }); pl.priority = 4;
  pl.mesh.position.set(0, 2.2, .03); body.add(pl.mesh);
  var bv = bevelStrips(2.2, 3.0); bv.position.set(0, 2.2, .03); body.add(bv);
  var fr = frame3D(2.2, 3.0, { t: .22, crest: true }); fr.position.set(0, 2.2, .05); body.add(fr);
  var back = new T.Mesh(new T.BoxGeometry(2.8, 3.6, .1), mats.woodDark); back.position.set(0, 2.2, -.14); body.add(back);
  [-1, 1].forEach(function (sx) { var up = new T.Mesh(new T.CylinderGeometry(.06, .07, 4.0, 10), mats.brass); up.position.set(sx * 1.5, 2.1, -.05); body.add(up); var fin = new T.Mesh(new T.SphereGeometry(.12, 10, 8), mats.brass); fin.position.set(sx * 1.5, 4.18, -.05); body.add(fin); });
  var base = new T.Mesh(new T.BoxGeometry(3.3, .26, 1.1), mats.woodDark); base.position.set(0, .4, -.02); body.add(base); var bt = new T.Mesh(new T.BoxGeometry(3.4, .06, 1.2), mats.brass); bt.position.set(0, .55, -.02); body.add(bt);
  var wheels = [];
  [[-1.4, .42], [1.4, .42], [-1.4, -.42], [1.4, -.42]].forEach(function (p) { var w = new T.Group(); w.position.set(p[0], .25, p[1]); var rim = new T.Mesh(new T.CylinderGeometry(.25, .25, .1, 16), mats.black); rim.rotation.z = Math.PI / 2; w.add(rim); var hb = new T.Mesh(new T.CylinderGeometry(.12, .12, .13, 10), mats.brass); hb.rotation.z = Math.PI / 2; w.add(hb); for (var s = 0; s < 4; s++) { var sp = new T.Mesh(new T.BoxGeometry(.12, .04, .46), mats.brass); sp.rotation.x = s * Math.PI / 4; w.add(sp); } body.add(w); wheels.push(w); });
  [-1, 1].forEach(function (sx) { var h = new T.Mesh(new T.TorusGeometry(.26, .035, 8, 18, Math.PI), mats.brass); h.rotation.set(0, Math.PI / 2, Math.PI / 2); h.position.set(sx * 1.55, 1.3, .1); body.add(h); var kn = new T.Mesh(new T.SphereGeometry(.07, 10, 8), mats.brass); kn.position.set(sx * 1.62, 1.3, .36); body.add(kn); });
  var gripM = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  var grip = new T.Mesh(new T.SphereGeometry(.26, 12, 8), gripM); grip.position.set(0, 1.3, .55); body.add(grip);
  var hit = new T.Mesh(new T.BoxGeometry(3.3, 4.2, 1.4), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, 2.1, 0); hit.userData.hold = 'mirror'; body.add(hit);
  W.planars.push(pl); pl.group = g;
  return { group: g, body: body, planar: pl, wheels: wheels, hit: hit, grip: gripM };
};
/* the golden half-bridge that exists only in the glass (layer 1), drawn from the mirror pivot toward the player's side */
W.makeSource = function (scene, len) {
  var g = new T.Group(); scene.add(g); var n = Math.floor((len - 1.2) / .42), i;
  var pm = new T.MeshStandardMaterial({ map: MH.tex(P.planks(31), 1, 1), roughness: .4, metalness: .5, emissive: 0x6a4210, emissiveIntensity: .8 });
  for (i = 0; i < n; i++) { var p = new T.Mesh(new T.BoxGeometry(1.9, .09, .38), pm); p.position.set(0, .06, 1.2 + i * .42); g.add(p); }
  var rm = new T.MeshStandardMaterial({ color: 0xf0cc6a, metalness: 1, roughness: .25, emissive: 0x8a5a10, emissiveIntensity: .6 });
  [-1, 1].forEach(function (sx) { var rl = new T.Mesh(new T.BoxGeometry(.06, .06, n * .42), rm); rl.position.set(sx * .95, .95, 1.2 + n * .21); g.add(rl); for (var k = 0; k < n; k += 3) { var ps = new T.Mesh(new T.CylinderGeometry(.03, .03, .9, 6), rm); ps.position.set(sx * .95, .5, 1.2 + k * .42); g.add(ps); var bl = new T.Mesh(new T.SphereGeometry(.07, 8, 6), mats.globe); bl.position.set(sx * .95, .98, 1.2 + k * .42); g.add(bl); } });
  var pts = []; for (i = 0; i < n; i += 2) pts.push(0, .3, 1.2 + i * .42); var gl = addGlow(g, pts, 1.2, 0xffcc70, .5); gl.position.set(0, 0, 0);
  g.traverse(function (o) { o.layers.set(1); }); return g;
};
/* the real bridge: planks that exist (layer 0) once the span has joined the landing */
W.makeBridge = function (scene) {
  var g = new T.Group(); scene.add(g); g.visible = false; var planks = [], i;
  var pm = new T.MeshStandardMaterial({ map: MH.tex(P.planks(33), 1, 1), roughness: .4, metalness: .45, envMapIntensity: 1, emissive: 0x4a2c08, emissiveIntensity: .6 });
  for (i = 0; i < 26; i++) { var p = new T.Mesh(new T.BoxGeometry(1.9, .12, .4), pm); g.add(p); planks.push(p); }
  var rm = new T.MeshStandardMaterial({ color: 0xf0cc6a, metalness: 1, roughness: .25, emissive: 0x8a5a10, emissiveIntensity: .5 });
  var rails = [-1, 1].map(function () { var r = new T.Mesh(new T.BoxGeometry(.07, .07, 1), rm); g.add(r); return r; });
  var posts = []; for (i = 0; i < 24; i++) { var ps = new T.Mesh(new T.CylinderGeometry(.03, .03, .85, 6), rm); g.add(ps); posts.push(ps); }
  var lampsB = []; for (i = 0; i < 8; i++) { var bl = new T.Mesh(new T.SphereGeometry(.08, 8, 6), mats.globe); g.add(bl); lampsB.push(bl); }
  var glowL = new T.PointLight(0xffc870, 0, 12, 1.6); g.add(glowL);
  return { group: g, planks: planks, rails: rails, posts: posts, lampsB: lampsB, light: glowL, mat: pm };
};

})();
