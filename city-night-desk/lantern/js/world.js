/* world.js · HELLO HAUNTED: the house as a small grid (2 m cells) and every visible thing in it.
 * x east, z south, y up. The porch is at the south (z ~ 24), the keeper's room in the north middle. */
(function () {
'use strict';
var T = THREE, MH = window.MH, P = MH.paint, HH = window.HH = window.HH || {};
var C = 2, WALL_H = 3.2;
/* # wall · . floor · K keeper's room floor · W/w glass window · d e s open service doorways · E entry door · X exit door · , porch */
var MAP = [
  '#################',
  '#.............###',
  '#.###########.###',
  '#.#KKKKKKKKK#.###',
  '#.dKKKKKKKKKw.###',
  '#.#KKKKKKKKK#...#',
  '#.#####WW####.###',
  '#.e.........s.###',
  '###.........#####',
  '###.........#####',
  '####X####E#######',
  '##,,,,,,,,,,,,###',
  '##,,,,,,,,,,,,###',
  '#################'
];
var ROWS = MAP.length, COLS = MAP[0].length;
var W = HH.world = { C: C, MAP: MAP, ROWS: ROWS, COLS: COLS, WALL_H: WALL_H, lights: [], marks: [], props: {} };
W.ch = function (c, r) { return (r < 0 || c < 0 || r >= ROWS || c >= COLS) ? '#' : MAP[r][c]; };
W.cellOf = function (x, z) { return { c: Math.floor(x / C), r: Math.floor(z / C) }; };
W.at = function (x, z) { return W.ch(Math.floor(x / C), Math.floor(z / C)); };
W.cx = function (c) { return c * C + C / 2; };
var FLOOR = { '.': 1, K: 1, d: 1, e: 1, s: 1, ',': 1 };
W.isFloorCh = function (ch) { return !!FLOOR[ch]; };
/* doors are solid until the game opens them (W.doorOpen is set by game.js) */
W.doorOpen = { E: false, X: false };
W.solidCell = function (c, r) { var ch = W.ch(c, r); if (FLOOR[ch]) return false; if (ch === 'E' || ch === 'X') return !W.doorOpen[ch]; return true; };
/* places (world metres) */
var K = W.K = {
  start: { x: 19, z: 24.2 }, entry: { c: 9, r: 10 }, exit: { c: 4, r: 10 },
  bell: { x: 21.0, z: 22.0 }, crt: { x: 16.4, z: 22.75 }, cord: { x: 20.2, z: 18.3 },
  reader: { x: 21, z: 9 }, keyDoor: { c: 2, r: 4 }, foyer: { x: 13, z: 17 },
  winFoyer: { x: 16, z: 13 }, winNear: { x: 25, z: 9 }, organ: { x: 27, z: 2.6 }
};
W.region = function (x, z) {
  var ch = W.at(x, z), r = Math.floor(z / C), c = Math.floor(x / C);
  if (ch === ',' || r >= 11) return 'porch';
  if (ch === 'K') return 'keyroom';
  if (r >= 7 && r <= 10 && c >= 3 && c <= 11) return 'foyer';
  if (c === 14 || c === 15) return 'branch';
  if (c === 1 || ch === 'd') return 'west';
  if (c === 13 || ch === 's') return 'east';
  if (r === 1) return 'north';
  return 'hall';
};
/* ───────── materials ───────── */
var mats = W.mats = {};
function std(map, o) { o = o || {}; return new T.MeshStandardMaterial({ map: map || null, color: o.color == null ? 0xffffff : o.color, roughness: o.r == null ? .85 : o.r, metalness: o.m || 0, emissive: o.e || 0, emissiveIntensity: o.ei || 0, transparent: !!o.t, opacity: o.op == null ? 1 : o.op, side: o.side || T.FrontSide, depthWrite: o.dw == null ? true : o.dw }); }
W.std = std;
/* round prop colliders (x, z, radius) */
W.circles = [{ x: 26.7, z: 2.25, r: .55 }, { x: 21, z: 9, r: .62 }, { x: 30.6, z: 11.5, r: .7 }, { x: 9.2, z: 19.7, r: .3 }, { x: 10.8, z: 19.7, r: .3 }, { x: 16.4, z: 22.75, r: .5 }];
function initMats() {
  mats.paper = std(MH.tex(P.damask(0x3a0c1a, 0xc79a4a, 14, true), 1, 1));
  mats.paperK = std(MH.tex(P.damask(0x16283a, 0x9ab6c8, 21, true), 1, 1));
  mats.wain = std(MH.tex(P.panel(0x3a2010, 4), 1, 1), { r: .7 });
  mats.ext = std(MH.tex(P.wood(0x2a2026, 9, 10, true), 1, 1), { r: .9 });
  mats.floor = std(MH.tex(P.wood(0x4a2c18, 61, 8, false), 6, 6), { r: .6 });
  mats.floorK = std(MH.tex(P.checker(0x1a1a22, 0xbab49a, 7), 5, 2), { r: .4 });
  mats.porch = std(MH.tex(P.stone(7), 5, 2), { r: .9 });
  mats.ceil = std(MH.tex(P.wood(0x1e1410, 71, 6, false), 8, 8), { r: .95 });
  mats.brass = new T.MeshStandardMaterial({ map: MH.tex(P.brass(11), 1, 1), metalness: 1, roughness: .32, color: 0xffe0a0 });
  mats.wood = std(MH.tex(P.wood(0x3a2214, 72, 6, false), 1, 1), { r: .6 });
  mats.velvet = std(MH.tex(P.velvet(0x7a1026, 9, .7), 2, 1), { r: .95, side: T.DoubleSide });
  mats.glass = new T.MeshStandardMaterial({ color: 0x9ab8c8, roughness: .05, metalness: .2, transparent: true, opacity: .16, depthWrite: false });
  mats.black = std(null, { color: 0x080608, r: .6 });
  mats.crt = new T.MeshBasicMaterial({ color: 0xffffff });
}
/* ───────── geometry helpers ───────── */
function box(par, w, h, d, mat, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); par.add(m); return m; }
W.box = box;
function label(text, o) {
  o = o || {}; var c = MH.cnv(o.w || 256, o.h || 64), g = c.getContext('2d');
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); }
  g.fillStyle = o.color || '#ffe9a8'; g.font = o.font || '700 34px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 2);
  return c;
}
W.label = label;
/* ───────── build ───────── */
W.build = function (scene) {
  initMats();
  var paper = new MH.Acc(), paperK = new MH.Acc(), wain = new MH.Acc(), ext = new MH.Acc(), r, c;
  function face(acc, x0, z0, x1, z1, y0, y1, u) { acc.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [0, 0, u, 0, u, (y1 - y0) / 2, 0, (y1 - y0) / 2]); }
  for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
    var ch = W.ch(c, r); if (FLOOR[ch]) continue;
    var x0 = c * C, z0 = r * C, x1 = x0 + C, z1 = z0 + C;
    [[0, -1, x1, z0, x0, z0], [0, 1, x0, z1, x1, z1], [-1, 0, x0, z0, x0, z1], [1, 0, x1, z1, x1, z0]].forEach(function (f) {
      var nch = W.ch(c + f[0], r + f[1]), opening = ch === '#' && (nch === 'W' || nch === 'w' || nch === 'E' || nch === 'X');
      if (!FLOOR[nch] && !opening) return;
      if (nch === ',' && r !== 10) return;                         // the porch edges are open night, not walls
      if (opening) { face(paper, f[2], f[3], f[4], f[5], 0, r === 10 ? 2.5 : WALL_H, 1); return; }   // door and window jambs
      if (ch === 'W' || ch === 'w' || ch === 'E' || ch === 'X') { // openings: only the wall above them, wainscot below windows
        var top = ch === 'E' || ch === 'X' ? 2.5 : 2.6, bot = ch === 'W' || ch === 'w' ? .9 : 0;
        face(nch === ',' ? ext : (nch === 'K' ? paperK : paper), f[2], f[3], f[4], f[5], top, nch === ',' ? 4.6 : WALL_H, 1);
        if (bot > 0) face(wain, f[2], f[3], f[4], f[5], 0, bot, 1);
        return;
      }
      if (nch === ',') { face(ext, f[2], f[3], f[4], f[5], 0, 4.6, 1); return; }
      face(wain, f[2], f[3], f[4], f[5], 0, 1, 1); face(nch === 'K' ? paperK : paper, f[2], f[3], f[4], f[5], 1, WALL_H, 1);
    });
  }
  [[paper, mats.paper], [paperK, mats.paperK], [wain, mats.wain], [ext, mats.ext]].forEach(function (p) { scene.add(new T.Mesh(p[0].geometry(), p[1])); });
  /* floors and ceiling */
  function plane(mat, x0, z0, x1, z1, y, down) { var m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m); return m; }
  plane(mats.floor, 0, 0, COLS * C, 21, 0); plane(mats.floorK, 6, 6, 24, 12, .005); plane(mats.porch, 0, 21, COLS * C, ROWS * C, 0);
  plane(mats.ceil, 0, 0, COLS * C, 20, WALL_H, true);
  var porchRoof = box(scene, 26, .2, 3.4, mats.wood, 16, 4.0, 22.6);
  [6.6, 25.6].forEach(function (px) { box(scene, .22, 4, .22, mats.wood, px, 2, 24.1); });
  /* the moon, fog trees, fence */
  var moon = new T.Mesh(new T.SphereGeometry(3, 20, 14), new T.MeshBasicMaterial({ color: 0xd8e8ff, fog: false })); moon.position.set(44, 30, -30); scene.add(moon);
  for (var i = 0; i < 14; i++) { var post = box(scene, .1, 1.1, .1, mats.black, 4 + i * 1.8, .55, 26.6); }
  box(scene, 25, .06, .06, mats.black, 16, 1.0, 26.6); box(scene, 25, .06, .06, mats.black, 16, .5, 26.6);
  /* entry door, exit door */
  W.props.entry = makeDoor(scene, W.cx(9), 21, 0x2a1410, false);
  W.props.exit = makeDoor(scene, W.cx(4), 21, 0x1e1416, true);
  /* windows: glass + brass frame */
  [[16, 13, 4, 'z'], [25, 9, 2, 'x']].forEach(function (wv) { makeWindow(scene, wv[0], wv[1], wv[2], wv[3]); });
  /* bell, screen, cord */
  W.props.bell = makeBell(scene, K.bell.x, K.bell.z);
  W.props.crt = makeCrt(scene, K.crt.x, K.crt.z);
  W.props.cord = makeCord(scene, K.cord.x, K.cord.z);
  W.props.reader = makeReader(scene, K.reader.x, K.reader.z);
  W.props.chand = makeChandelier(scene, 14, 16.5);
  /* landmark: a carousel horse and an organ in the north-east corner; a cobwebbed sign in the dead-end branch */
  W.props.organ = makeOrgan(scene, K.organ.x, K.organ.z);
  var sign = new T.Mesh(new T.PlaneGeometry(1.4, .45), new T.MeshStandardMaterial({ map: MH.tex(label('NO WAY OUT', { bg: '#1a0a0c', color: '#c9a0a0', font: '700 30px Georgia,serif' }), 1, 1), roughness: .8 })); sign.position.set(31.95, 1.7, 11); sign.rotation.y = -Math.PI / 2; scene.add(sign);
  box(scene, 1.2, 1.0, .7, mats.wood, 30.6, .5, 11.5);
  /* portraits on the keeper's north wall */
  for (i = 0; i < 4; i++) { var pf = box(scene, 1.1, 1.4, .08, mats.brass, 9 + i * 3.2, 1.9, 6.06); box(scene, .9, 1.2, .1, std(null, { color: [0x1a2436, 0x2a1a20, 0x1a281e, 0x2a2416][i], r: .9 }), 9 + i * 3.2, 1.9, 6.07); }
  /* velvet curtains in the foyer, a rope bench */
  [7.2, 20.8].forEach(function (cx) { var cu = new T.Mesh(new T.PlaneGeometry(1.6, 3), mats.velvet); cu.position.set(cx, 1.6, 14.1); scene.add(cu); });
  box(scene, 2.4, .45, .5, mats.velvet, 10, .45, 19.7); box(scene, 2.5, .1, .6, mats.wood, 10, .7, 19.7);   // the bench sits against the wall, out of the walking lane
  /* the navigation marks: luminous chalk, only shown where the lantern shines (placed every other corridor cell) */
  var arrowTex = MH.tex(chalkArrow(), 1, 1), ringTex = MH.tex(chalkRing(), 1, 1);
  for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
    var cc = W.ch(c, r); if (!(cc === '.' || cc === 'K' || cc === 'd' || cc === 'e' || cc === 's')) continue;
    if (((c + r) & 1) && cc !== 'd' && cc !== 'e' && cc !== 's') continue;
    var m = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0, depthWrite: false, color: 0xbfffe0 }));
    m.rotation.x = -Math.PI / 2; m.position.set(W.cx(c), .02, W.cx(r)); scene.add(m); W.marks.push({ c: c, r: r, mesh: m, ring: ringTex, arrow: arrowTex });
  }
  /* lights: a dim moonlit porch, faint gas lamps in the halls (the chandelier is added by the cord) */
  scene.add(new T.HemisphereLight(0x5a6a98, 0x1a1018, .62));
  var moonL = new T.DirectionalLight(0x9ab0ff, 1.2); moonL.position.set(-10, 20, 40); scene.add(moonL);
  var porchL = new T.PointLight(0x7aff9a, 5, 9, 2); porchL.position.set(K.crt.x, 1.6, K.crt.z + .6); scene.add(porchL); W.props.crtLight = porchL;
  var porchLamp = new T.PointLight(0xffc27a, 9, 11, 1.8); porchLamp.position.set(19.6, 3.5, 23.2); scene.add(porchLamp); lampGlobe(scene, 19.6, 23.2); W.props.porchLamp = porchLamp;
  [[3, 3], [27, 3], [3, 15], [27, 15], [17, 3]].forEach(function (p) { var l = new T.PointLight(0x7fdfaa, 4, 9, 1.8); l.position.set(p[0], 2.7, p[1]); scene.add(l); lampGlobe(scene, p[0], p[1]); });
  var kl = new T.PointLight(0xffc870, 3, 5, 2); kl.position.set(K.reader.x, 2.2, K.reader.z); scene.add(kl); W.props.keyLight = kl;
  var cl = new T.PointLight(0xffd8a0, 0, 18, 1.6); cl.position.set(14, 2.8, 16.5); scene.add(cl); W.props.chandLight = cl;
};
function lampGlobe(scene, x, z) { var g = new T.Mesh(new T.SphereGeometry(.13, 12, 8), new T.MeshBasicMaterial({ color: 0x9fffc8 })); g.position.set(x, 2.75, z); scene.add(g); }
function chalkArrow() { var c = MH.cnv(128, 128), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 108); g.lineTo(64, 26); g.moveTo(34, 54); g.lineTo(64, 24); g.lineTo(94, 54); g.stroke(); return c; }
function chalkRing() { var c = MH.cnv(128, 128), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 40, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(64, 64, 10, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); return c; }
function makeDoor(scene, x, z, col, exit) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  var frame = new T.Group(); g.add(frame);
  box(frame, .16, 2.6, .3, mats.brass, -1.02, 1.3, 0); box(frame, .16, 2.6, .3, mats.brass, 1.02, 1.3, 0); box(frame, 2.2, .16, .3, mats.brass, 0, 2.55, 0);
  var hinge = new T.Group(); hinge.position.set(-.94, 0, 0); g.add(hinge);
  var leaf = box(hinge, 1.88, 2.46, .08, std(MH.tex(P.panel(col, exit ? 8 : 6), 1, 1), { r: .6 }), .94, 1.23, 0);
  var knob = new T.Mesh(new T.SphereGeometry(.06, 10, 8), mats.brass); knob.position.set(1.65, 1.1, .08); hinge.add(knob);
  var knob2 = knob.clone(); knob2.position.z = -.08; hinge.add(knob2);
  var lampM = new T.MeshStandardMaterial({ color: 0x441111, emissive: exit ? 0xff2a1a : 0x000000, emissiveIntensity: 1.2 });
  var lamp = new T.Mesh(new T.SphereGeometry(.09, 10, 8), lampM); lamp.position.set(0, 2.78, -.18); g.add(lamp);
  var lock = null;
  if (exit) {
    lock = box(hinge, .26, .36, .06, mats.brass, 1.6, 1.25, -.08);
    var hole = new T.Mesh(new T.CircleGeometry(.04, 12), mats.black); hole.position.set(1.6, 1.28, -.112); hole.rotation.y = Math.PI; hinge.add(hole);
    var sg = new T.Mesh(new T.PlaneGeometry(1.2, .34), new T.MeshBasicMaterial({ map: MH.tex(label('EXIT', { bg: '#200608', color: '#ff6a5a', font: '700 40px Georgia,serif' }), 1, 1) })); sg.position.set(0, 2.98, -.17); sg.rotation.y = Math.PI; g.add(sg);
  }
  return { group: g, hinge: hinge, leaf: leaf, lamp: lampM, lock: lock, open: 0 };
}
function makeWindow(scene, x, z, w, axis) {
  var g = new T.Group(); g.position.set(x, 0, z); if (axis === 'x') g.rotation.y = Math.PI / 2; scene.add(g);
  var gl = new T.Mesh(new T.PlaneGeometry(w, 1.7), mats.glass); gl.position.y = 1.75; g.add(gl);
  box(g, w + .2, .12, .3, mats.brass, 0, .9, 0); box(g, w + .2, .12, .3, mats.brass, 0, 2.6, 0); box(g, .1, 1.7, .3, mats.brass, -w / 2, 1.75, 0); box(g, .1, 1.7, .3, mats.brass, w / 2, 1.75, 0); box(g, .06, 1.7, .1, mats.brass, 0, 1.75, 0);
}
function makeBell(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, .1, .9, .1, mats.brass, 0, 2.2, 0); box(g, .6, .08, .1, mats.brass, 0, 2.62, .15);
  var sw = new T.Group(); sw.position.set(0, 2.6, .3); g.add(sw);
  var prof = [[0, 0], [.08, -.02], [.12, -.12], [.15, -.28], [.2, -.4], [.24, -.44], [0, -.44]].map(function (p) { return new T.Vector2(p[0], p[1]); });
  var bell = new T.Mesh(new T.LatheGeometry(prof, 28), mats.brass); sw.add(bell);
  var clap = new T.Mesh(new T.SphereGeometry(.05, 10, 8), mats.brass); clap.position.y = -.42; sw.add(clap);
  /* the engraved word on a band around the bell: dark letters cut into the brass */
  var c = MH.cnv(512, 64), q = c.getContext('2d'); q.fillStyle = '#c9a050'; q.fillRect(0, 0, 512, 64); q.fillStyle = '#3a2208'; q.font = '700 40px Georgia,serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillText('HAUNTED', 128, 34); q.fillText('HAUNTED', 384, 34);
  var bandM = new T.MeshStandardMaterial({ map: MH.tex(c, 1, 1), metalness: .9, roughness: .35, emissive: 0xffc060, emissiveIntensity: 0, emissiveMap: null });
  var band = new T.Mesh(new T.CylinderGeometry(.183, .202, .12, 32, 1, true), bandM); band.position.y = -.31; band.rotation.y = -Math.PI / 2; sw.add(band);
  /* a little plate under it: RING · an engraved word, readable from the porch */
  var plate = new T.Mesh(new T.PlaneGeometry(.6, .2), new T.MeshStandardMaterial({ map: MH.tex(label('HAUNTED', { w: 256, h: 80, bg: '#b8924a', color: '#3a2208', font: '700 44px Georgia,serif' }), 1, 1), metalness: .6, roughness: .4, emissive: 0xffc060, emissiveIntensity: 0 }));
  plate.position.set(0, 1.55, .07); g.add(plate);
  var cord = new T.Mesh(new T.CylinderGeometry(.012, .012, .9, 6), mats.velvet); cord.position.set(.12, 1.95, .3); g.add(cord);
  var tassel = new T.Mesh(new T.SphereGeometry(.05, 8, 6), mats.velvet); tassel.position.set(.12, 1.5, .3); g.add(tassel);
  return { group: g, swing: sw, band: bandM, plate: plate.material, t: 0 };
}
function makeCrt(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, .7, 1.0, .5, mats.wood, 0, .5, 0);
  var cab = box(g, .9, .72, .7, std(null, { color: 0x3a342a, r: .6 }), 0, 1.38, 0);
  var cv = MH.cnv(256, 192), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  var scr = new T.Mesh(new T.PlaneGeometry(.68, .5), new T.MeshBasicMaterial({ map: tex })); scr.position.set(0, 1.4, .356); g.add(scr);
  return { group: g, canvas: cv, tex: tex, last: '' };
}
function makeCord(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  var str = new T.Mesh(new T.CylinderGeometry(.01, .01, 1.2, 6), new T.MeshStandardMaterial({ color: 0xd8c8a0 })); str.position.y = 2.6; g.add(str);
  var pull = new T.Mesh(new T.CylinderGeometry(.025, .04, .14, 10), mats.brass); pull.position.y = 1.95; g.add(pull);
  var glow = new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .5 })); glow.position.y = 1.86; g.add(glow);
  return { group: g, str: str, pull: pull, glow: glow, pulled: 0 };
}
function makeReader(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, .9, 1.0, .9, mats.wood, 0, .5, 0); box(g, 1.0, .06, 1.0, mats.brass, 0, 1.02, 0);
  var cushion = box(g, .5, .08, .5, mats.velvet, 0, 1.09, 0);
  var key = new T.Group(); key.position.set(0, 1.2, 0); g.add(key);
  var keyM = new T.MeshStandardMaterial({ color: 0xffd36a, metalness: 1, roughness: .25, emissive: 0x8a5a10, emissiveIntensity: .8 });
  var bow = new T.Mesh(new T.TorusGeometry(.07, .02, 8, 18), keyM); bow.position.x = -.12; key.add(bow);
  var shaft = new T.Mesh(new T.CylinderGeometry(.015, .015, .24, 8), keyM); shaft.rotation.z = Math.PI / 2; shaft.position.x = .05; key.add(shaft);
  box(key, .04, .06, .02, keyM, .14, -.03, 0); box(key, .03, .045, .02, keyM, .09, -.025, 0);
  /* the glass case (lifts when a living palm is read) */
  var dome = new T.Group(); g.add(dome);
  var domeG = new T.Mesh(new T.CylinderGeometry(.32, .32, .55, 24, 1, true), new T.MeshStandardMaterial({ color: 0xbfd8e8, roughness: .05, metalness: .1, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false })); domeG.position.y = 1.36; dome.add(domeG);
  var cap = new T.Mesh(new T.CylinderGeometry(.34, .34, .05, 24), mats.brass); cap.position.y = 1.65; dome.add(cap);
  /* the palm plate faces the room's south side (where you stand), with five finger lamps */
  var plate = new T.Group(); plate.position.set(0, 1.0, .52); plate.rotation.x = -.6; g.add(plate);
  box(plate, .5, .5, .05, mats.brass, 0, .1, 0);
  var hc = MH.cnv(128, 128), hq = hc.getContext('2d'); hq.fillStyle = '#1a1208'; hq.fillRect(0, 0, 128, 128); hq.strokeStyle = '#e8c070'; hq.lineWidth = 4; hq.beginPath(); hq.ellipse(64, 84, 26, 30, 0, 0, Math.PI * 2); hq.stroke();
  var palm = new T.Mesh(new T.PlaneGeometry(.4, .4), new T.MeshStandardMaterial({ map: MH.tex(hc, 1, 1), roughness: .6 })); palm.position.set(0, .08, .03); plate.add(palm);
  var lamps = [];
  for (var i = 0; i < 5; i++) { var lm = new T.MeshStandardMaterial({ color: 0x302010, emissive: 0xff3a20, emissiveIntensity: 0 }); var l = new T.Mesh(new T.SphereGeometry(.03, 10, 8), lm); var a = -.9 + i * .45; l.position.set(Math.sin(a) * .16, .2 + Math.cos(a) * .06, .04); plate.add(l); lamps.push(lm); }
  return { group: g, key: key, dome: dome, lamps: lamps, plate: plate, open: 0 };
}
function makeChandelier(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 2.6, z); scene.add(g);
  var ring = new T.Mesh(new T.TorusGeometry(.5, .03, 8, 24), mats.brass); ring.rotation.x = Math.PI / 2; g.add(ring);
  var bulbs = new T.MeshStandardMaterial({ color: 0x3a3020, emissive: 0xffd08a, emissiveIntensity: 0 });
  for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(.06, 10, 8), bulbs); b.position.set(Math.cos(a) * .5, .08, Math.sin(a) * .5); g.add(b); }
  box(g, .03, .6, .03, mats.brass, 0, .3, 0);
  return { group: g, bulbs: bulbs };
}
function makeOrgan(scene, x, z) {
  var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, 1.1, 1.1, .4, mats.wood, -.3, .55, -.35);
  for (var i = 0; i < 7; i++) { var p = new T.Mesh(new T.CylinderGeometry(.05, .05, 1.0 + i % 3 * .3, 10), mats.brass); p.position.set(-.72 + i * .14, 1.6 + i % 3 * .15, -.45); g.add(p); }
  /* a carousel horse beside it, the landmark of the north-east corner */
  var hm = std(null, { color: 0xe8dcc0, r: .5 }); box(g, .7, .5, .22, hm, .55, 1.1, -.25); box(g, .25, .4, .18, hm, .95, 1.4, -.25);
  var pole = new T.Mesh(new T.CylinderGeometry(.03, .03, 2.6, 8), mats.brass); pole.position.set(.55, 1.3, -.25); g.add(pole);
  var gl = new T.PointLight(0xffb060, 2.5, 5, 2); gl.position.set(0, 2.0, 0); g.add(gl);
  return { group: g };
}
})();
