/* game.js · HELLO HAUNTED / The Lantern Maze: state, input, movement, camera, story, lantern + living hand, ghost staff,
 * palm reader, key, exit, hints, HUD, loop and a read-only QA API (window.__hh) that drives the game with real key events.
 * Fixed 60 Hz simulation (tick) separate from rendering (render). No network, no audio. */
(function () {
'use strict';
var T = THREE, MH = window.MH, HH = window.HH, W = HH.world, K = W.K, DT = 1 / 60, TAU = Math.PI * 2;
function $(id) { return document.getElementById(id); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function wrapPi(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function fwd(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
function yawTo(dx, dz) { return Math.atan2(-dx, -dz); }
/* inside The Forgotten City (city-final/index.html → lantern/index.html?embed=1): report to the city by postMessage */
var EMBED = /[?&]embed=1/.test(location.search || '') && window.parent !== window;
function toCity(msg) { if (!EMBED) return; try { window.parent.postMessage(msg, '*'); } catch (_) {} }
var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ───────── renderer, scene ───────── */
var canvas = $('c'), renderer;
try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { $('fatal').style.display = 'flex'; throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45;
var scene = new T.Scene(); scene.background = new T.Color(0x05040a); scene.fog = new T.FogExp2(0x0c0c16, .04);
var camera = new T.PerspectiveCamera(62, 1, .05, 160);
function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 74 : 62; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);
W.build(scene);
var sk = HH.makeSkeleton(); scene.add(sk.group);
/* KIOSK-WALK-LIGHT-06: until the cord lights the bulb you are the city's human visitor (Kit.avatar, the cart rider's model,
 * faces +z so it is turned to match); at the instant the bulb first lights the human hides and the bones show, same spot
 * and pose. The old cloak is no longer used. */
var hu = Kit.avatar({}, null); hu.group.visible = true; scene.add(hu.group);
sk.cloak.visible = false; sk.cloakSleeve.visible = false;
function boneShown() { return S.lit > 0; }
var lan = sk.lantern;
/* the staff: two greeters in the foyer, the Usher on the corridor loop, the Keeper in the key room */
var GH = [
  { id: 'concierge', name: 'The Concierge', m: HH.makeGhost({ cap: 0x1a3a7a }), watch: false },
  { id: 'maid', name: 'The Maid', m: HH.makeGhost({ color: 0xfff0f4, cap: 0x2a2a2a }), watch: false },
  { id: 'usher', name: 'The Usher', m: HH.makeGhost({ range: 7, half: .62 }), watch: true, range: 7, half: .62, speed: 1.3 },
  { id: 'keeper', name: 'The Keeper', m: HH.makeGhost({ color: 0xd8ffe8, cap: 0x5a1a6a, range: 7.5, half: .66 }), watch: true, range: 7.5, half: .66, speed: 1.6 }
];
GH.forEach(function (g) { scene.add(g.m.group); });
var GBY = {}; GH.forEach(function (g) { GBY[g.id] = g; });
var USHER_ROUTE = [[11, 7], [12, 7], [13, 7], [13, 1], [1, 1], [1, 7], [2, 7], [3, 7]].map(function (c) { return { x: W.cx(c[0]), z: W.cx(c[1]) }; });
var KEEPER = { inspect: { x: 19, z: 9.1, yaw: -Math.PI / 2 }, away: { x: 9, z: 7.3, yaw: 0 }, tInspect: 7, tAway: 10 };
/* ───────── state ───────── */
var S, EVLOG = [];
function ev(type, data) { var e = { t: S ? +S.t.toFixed(2) : 0, type: type, data: data || null }; EVLOG.push(e); if (EVLOG.length > 200) EVLOG.shift(); toCity({ type: 'lantern-event', e: e }); if (window.__bellHook) window.__bellHook(e); }
function newGame() {
  EVLOG.length = 0;
  S = {
    t: 0, step: 'bell', p: { x: K.start.x, z: K.start.z, yaw: 0, ph: 0, amp: 0, moving: false }, keys: {}, virt: null, nav: null,
    cam: { yawOff: 0, pitch: .18, dragT: 0, x: K.start.x, y: 2.4, z: K.start.z + 4, init: false },
    bell: { rung: false, t: 9 }, crt: { on: false, open: false, tries: 0, solved: false, log: '' },
    entry: { open: 0, target: 0, shut: false }, exit: { unlock: 0, open: 0, unlocking: false },
    lit: 0, cine: null, dialog: null, staffDone: false,
    lantern: { has: false, open: false, frac: 0 }, h: 0, stage: 0,
    reader: { open: 0, unlocked: false, tries: 0, touchT: 0, buzz: 0, lamps: 0 }, key: false,
    ghosts: {}, caught: null, caughts: 0, detections: 0, reprieveT: 0, checkpoint: null, cpName: '',
    tut: { on: false, done: false, seenT: 0 }, hint: { key: '', level: 0, t: 0, text: '' }, cap: { text: '', t: 0 }, done: false, palm: 0, title: 4.5
  };
  GH.forEach(function (g) { S.ghosts[g.id] = { x: 0, z: 0, yaw: 0, susp: 0, sees: false, mode: 'idle', wp: 0, t: 0, alpha: 0 }; });
  var c = S.ghosts.concierge, m = S.ghosts.maid; c.x = 11.6; c.z = 15.6; m.x = 16.4; m.z = 15.4; c.yaw = m.yaw = Math.PI;
  var u = S.ghosts.usher; u.x = USHER_ROUTE[3].x; u.z = USHER_ROUTE[3].z; u.wp = 4; u.mode = 'patrol'; u.alpha = 1;
  var kp = S.ghosts.keeper; kp.x = KEEPER.inspect.x; kp.z = KEEPER.inspect.z; kp.yaw = KEEPER.inspect.yaw; kp.mode = 'inspect'; kp.t = 0; kp.alpha = 1;
  W.doorOpen.E = false; W.doorOpen.X = false;
  sk.cloak.visible = false; sk.cloakSleeve.visible = false; sk.rig.visible = false; hu.group.visible = true; lan.group.visible = false; sk.setFlesh(0);
  W.props.reader.key.visible = true; $('end').classList.remove('on'); $('crt').classList.remove('on');
  ev('game.start');
}
/* ───────── input: one keyboard path for players and for the QA API ───────── */
var GAME_KEYS = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, KeyE: 1, KeyF: 1, KeyH: 1, Space: 1 };
addEventListener('keydown', function (e) {
  if (S.crt.open) { if (e.code === 'Escape') { e.preventDefault(); closeCrt(); } return; }        // the screen's own input field has the keys
  if (e.target && e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
  if (GAME_KEYS[e.code]) e.preventDefault();
  if (e.repeat) return;
  S.keys[e.code] = true;
  if (e.code === 'KeyM') { musicPress(); return; }
  if (S.done) { if (e.code === 'Enter' || e.code === 'Space') { if (EMBED) stepOutside(); else restart(); } return; }
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { if (S.dialog) advanceDialog(); else if (e.code === 'KeyE') interact(); }
  else if (e.code === 'KeyF') toggleLantern();
  else if (e.code === 'KeyH') showHint();
});
addEventListener('keyup', function (e) { S.keys[e.code] = false; });
addEventListener('blur', function () { S.keys = {}; drag.on = false; });
var drag = { on: false, x: 0, y: 0, id: null };
canvas.addEventListener('pointerdown', function (e) { if (S.dialog) { advanceDialog(); return; } drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.id = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', function (e) { if (!drag.on || e.pointerId !== drag.id) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; S.cam.yawOff = wrapPi(S.cam.yawOff - dx * .006); S.cam.pitch = clamp(S.cam.pitch + dy * .004, -.15, .7); S.cam.dragT = 1.6; });
function endDrag(e) { if (e.pointerId === drag.id) { drag.on = false; drag.id = null; } }
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
$('dialog').addEventListener('click', function () { advanceDialog(); });
['hintBtn', 'lampBtn', 'restartBtn', 'musicBtn'].forEach(function (id) { $(id).addEventListener('mousedown', function (e) { e.preventDefault(); }); });
$('hintBtn').addEventListener('click', function () { showHint(); });
$('lampBtn').addEventListener('click', function () { toggleLantern(); });
$('restartBtn').addEventListener('click', function () { restart(); });
$('again').addEventListener('click', function () { if (EMBED) stepOutside(); else restart(); });
/* music: an accessible toggle (button or M); it starts only on a deliberate gesture */
var MUS = HH.music;
function musicPress() { if (!MUS || !MUS.supported) return; MUS.press(); ev('music', MUS.state()); }
function musicUi() { var b = $('musicBtn'); if (!MUS || !MUS.supported) { b.style.display = 'none'; return; } var on = MUS.enabled; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? (MUS.playing ? '♪ Music on · M' : '♪ Music (press any key) · M') : '♪ Music off · M'; }
$('musicBtn').addEventListener('click', function () { musicPress(); musicUi(); });
if (MUS) MUS.onchange = musicUi;
/* in the city: the end card steps outside; the city waits for this message before it puts you back on the lane */
function stepOutside() { toCity({ type: 'haunted-done', house: 'lantern', secs: Math.round(S.t), caught: S.caughts, readerTries: S.reader.tries }); }
/* ───────── collision ───────── */
var R = .28;
function canStand(x, z) {
  var c0 = Math.floor(x / W.C), r0 = Math.floor(z / W.C), dr, dc, i;
  for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) {
    if (!W.solidCell(c0 + dc, r0 + dr)) continue;
    var x0 = (c0 + dc) * W.C, z0 = (r0 + dr) * W.C, qx = clamp(x, x0, x0 + W.C), qz = clamp(z, z0, z0 + W.C);
    if ((x - qx) * (x - qx) + (z - qz) * (z - qz) < R * R) return false;
  }
  for (i = 0; i < W.circles.length; i++) { var cc = W.circles[i]; if (Math.hypot(x - cc.x, z - cc.z) < cc.r + R) return false; }
  return true;
}
/* line of sight on the grid (walls, windows and closed doors block it) */
function los(ax, az, bx, bz) { var d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .25); for (var i = 1; i < n; i++) { var t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (W.solidCell(Math.floor(x / W.C), Math.floor(z / W.C))) return false; } return true; }
/* ───────── QA navigation: BFS over floor cells, steered with the same turn/walk speeds (never a teleport) ───────── */
function propCell(c, r) { var x = W.cx(c), z = W.cx(r); for (var i = 0; i < W.circles.length; i++) if (Math.hypot(W.circles[i].x - x, W.circles[i].z - z) < W.circles[i].r + .1) return true; return false; }   // QA autopilot walks round pedestals
function navPath(sx, sz, gx, gz) {
  var c0 = Math.floor(sx / W.C), r0 = Math.floor(sz / W.C), c1 = Math.floor(gx / W.C), r1 = Math.floor(gz / W.C), k = function (c, r) { return r * W.COLS + c; };
  var prev = {}, q = [[c0, r0]]; prev[k(c0, r0)] = -1;
  for (var i = 0; i < q.length; i++) { var c = q[i][0], r = q[i][1]; if (c === c1 && r === r1) break; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nc = c + d[0], nr = r + d[1]; if (W.solidCell(nc, nr) || prev[k(nc, nr)] !== undefined || propCell(nc, nr)) return; prev[k(nc, nr)] = k(c, r); q.push([nc, nr]); }); }
  if (prev[k(c1, r1)] === undefined) return null;
  var path = [], cur = k(c1, r1); while (cur !== -1) { path.unshift({ x: W.cx(cur % W.COLS), z: W.cx(Math.floor(cur / W.COLS)) }); cur = prev[cur]; }
  path.shift(); return path;
}
function navStep() {
  var n = S.nav, p = S.p; n.age += DT; if (n.age > n.limit) { S.nav = null; return null; }
  if (n.faceOnly) { var df = wrapPi(n.yaw - p.yaw); if (Math.abs(df) < .03) { S.nav = null; return null; } return { f: 0, t: clamp(df / (2.2 * DT), -1, 1) }; }
  var last = n.i >= n.path.length - 1, wp = last ? { x: n.gx, z: n.gz } : n.path[n.i], dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz);
  if (d < (last ? n.tol : .45)) { n.i++; if (n.i >= n.path.length) { S.nav = null; return null; } return { f: 0, t: 0 }; }
  var diff = wrapPi(yawTo(dx, dz) - p.yaw);
  return { f: Math.abs(diff) < .45 ? 1 : 0, t: clamp(diff / (2.2 * DT), -1, 1) };
}
/* ───────── one simulation step ───────── */
function busyCine() { return !!(S.cine || S.dialog || S.caught || S.crt.open || S.done || S.palm > 0); }
function tick() {
  S.t += DT; var p = S.p, k = S.keys;
  if (S.title > 0) S.title -= DT;
  /* movement */
  var f = 0, t = 0;
  if (!busyCine()) {
    f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); t = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
    if (S.nav && !f && !t) { var v = navStep(); if (v) { f = v.f; t = v.t; } }
  } else S.nav = null;
  p.yaw = wrapPi(p.yaw + t * 2.2 * DT);
  var sp = f > 0 ? 2.2 : 1.3, fv = fwd(p.yaw), mx = fv.x * f * sp * DT, mz = fv.z * f * sp * DT;
  p.moving = false;
  if (f) { if (canStand(p.x + mx, p.z)) { p.x += mx; p.moving = true; } if (canStand(p.x, p.z + mz)) { p.z += mz; p.moving = true; } }
  p.amp += ((p.moving ? 1 : 0) - p.amp) * .18; if (p.moving) p.ph += DT * 7.4 * (f > 0 ? 1 : .7);
  if (S.cam.dragT > 0) S.cam.dragT -= DT; else if (p.moving) S.cam.yawOff *= .96;
  storyTick(); lanternTick(); ghostTick(); readerTick(); hintTick(); tutTick(); bellIncTick();
  if (S.cap.t > 0) S.cap.t -= DT;
}
/* ───────── the camera: behind the shoulder, pulled in by walls, scripted during the story moments ───────── */
var camT = new T.Vector3(), camP = new T.Vector3(), tmpV = new T.Vector3(), lookS = new T.Vector3();
function camFollow(dt) {
  var p = S.p, c = S.cam, yaw = p.yaw + c.yawOff, f = fwd(yaw), dist = 3.3, h = 1.55 + Math.sin(c.pitch) * 3.3;
  var tx = p.x, ty = 1.45, tz = p.z, want = dist, n = 24;
  for (var i = 1; i <= n; i++) { var d = dist * i / n, x = tx - f.x * d, z = tz - f.z * d, cr = Math.floor(z / W.C); if (cr < 11 && W.solidCell(Math.floor(x / W.C), cr)) { want = Math.max(.5, d - .35); break; } }   // the porch edges do not stop the camera
  var y = clamp(ty + (h - ty) * (want / dist), 1.0, W.WALL_H - .25);
  camP.set(tx - f.x * want, y, tz - f.z * want); camT.set(tx + f.x * .6, 1.25, tz + f.z * .6);
  return true;
}
/* keep a scripted camera out of the walls: walk from what it looks at toward where it wants to be, stop before a wall */
function safeCam(look, pos) {
  var dx = pos.x - look.x, dz = pos.z - look.z, d = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(d / .1)), ok = 0;
  for (var i = 1; i <= n; i++) { var x = look.x + dx * i / n, z = look.z + dz * i / n, cc = Math.floor(x / W.C), cr = Math.floor(z / W.C), ch = W.ch(cc, cr); if (ch !== 'W' && ch !== 'w' && W.solidCell(cc, cr)) break; ok = i; }   // glass is see-through
  var k = Math.max(0, (ok / n) * d - .3) / (d || 1); pos.x = look.x + dx * k; pos.z = look.z + dz * k; pos.y = clamp(pos.y, .4, W.WALL_H - .2); return pos;
}
function applyCam(pos, look, k) {
  if (!S.cam.init || k >= 1) { camera.position.copy(pos); lookS.copy(look); S.cam.init = true; }
  else { camera.position.lerp(pos, k); lookS.lerp(look, k); }
  camera.lookAt(lookS);
}
/* ───────── story ───────── */
function caption(text, secs) { S.cap.text = text; S.cap.t = secs || 4; }
function near(x, z, r) { return Math.hypot(S.p.x - x, S.p.z - z) < r; }
function facing(x, z, lim) { return Math.abs(wrapPi(yawTo(x - S.p.x, z - S.p.z) - S.p.yaw)) < (lim || 1.2); }
var BELL_SPOT = { x: K.bell.x, z: K.bell.z + .9 }, CRT_SPOT = { x: K.crt.x, z: K.crt.z + .8 }, EXIT_SPOT = { x: W.cx(K.exit.c), z: 19.2 }, READER_SPOT = { x: K.reader.x, z: K.reader.z + 1.15 };
/* what E would do here, right now (the same function drives the on-screen prompt) */
function action() {
  if (busyCine()) return null;
  var st = S.step;
  if (near(BELL_SPOT.x, BELL_SPOT.z, 1.5) && S.p.z > 22) return { id: 'bell', label: st === 'bell' ? 'E · ring the bell' : 'E · ring the bell again' };
  if (S.bell.rung && !S.crt.solved && near(CRT_SPOT.x, CRT_SPOT.z, 1.5)) return { id: 'crt', label: 'E · answer the screen' };
  if (st === 'cord' && near(K.cord.x, K.cord.z, 1.4)) return { id: 'cord', label: 'E · pull the cord' };
  if (W.region(S.p.x, S.p.z) === 'keyroom' && near(READER_SPOT.x, READER_SPOT.z, 1.25)) {
    if (S.reader.unlocked && !S.key) return S.reader.open > .95 ? { id: 'key', label: 'E · take the brass key' } : null;
    if (!S.reader.unlocked) return { id: 'reader', label: 'E · press your palm to the reader' };
  }
  if (S.staffDone && near(EXIT_SPOT.x, EXIT_SPOT.z, 1.4) && !S.exit.unlocking && S.exit.open < .05) return { id: 'exit', label: S.key ? 'E · unlock the exit' : 'E · try the exit door' };
  return null;
}
function interact() {
  var a = action(); if (!a) return;
  ev('interact', { id: a.id });
  if (a.id === 'bell') { S.bell.t = 0; if (!S.bell.rung) { S.bell.rung = true; S.crt.on = true; S.step = 'crt'; ev('bell.rung'); caption('DING… The little screen by the door flickers awake.', 4); } else caption('DING.', 1.5); }
  else if (a.id === 'crt') openCrt();
  else if (a.id === 'cord') { S.cine = { name: 'cord', t: 0 }; ev('cord.pulled'); }
  else if (a.id === 'reader') touchReader();
  else if (a.id === 'key') { S.key = true; S.step = 'gotKey'; W.props.reader.key.visible = false; ev('key.taken'); caption('The brass key is yours. Hood the lantern before the staff see a living face.', 5); setCheckpoint(); }
  else if (a.id === 'exit') {
    if (!S.key) { ev('exit.locked'); caption('Locked tight. A brass keyhole glints under the handle.', 3.5); }
    else { S.exit.unlocking = true; ev('exit.unlock'); caption('The key turns…', 2); }
  }
}
function storyTick() {
  var p = S.p, b = S.bell;
  if (b.t < 9) b.t += DT;
  if (S.dialog) S.dialog.t += DT;
  if (S.crt.closeT > 0) { S.crt.closeT -= DT; if (S.crt.closeT <= 0 && S.crt.open) closeCrt(); }                       // a line must be up for a moment before E / click moves on
  /* the entry door: opens when the screen is answered; slams shut once you are inside */
  S.entry.open += (S.entry.target - S.entry.open) * Math.min(1, DT * 2.2); W.doorOpen.E = S.entry.open > .7;
  if (S.step === 'enter' && p.z < 19.3 && W.region(p.x, p.z) === 'foyer') { S.entry.target = 0; S.entry.shut = true; S.step = 'cord'; ev('entered'); caption('The door swings shut behind you. It is very dark in here.', 4.5); }
  if (S.entry.shut && S.entry.open < .7) W.doorOpen.E = false;
  /* the cord: reach, pull, the light comes on, the fingers, the sleeve, then the cloak falls */
  var c = S.cine;
  if (c && c.name === 'cord') {
    c.t += DT;
    if (c.t >= 1.05 && !c.pulled) { c.pulled = true; S.lit = .01; ev('light.on'); caption('Click.', 1.2); }
    if (c.pulled) S.lit = Math.min(1, S.lit + DT * 1.6);
    if (c.t >= 1.6 && !c.c1) { c.c1 = true; caption('Bony fingers…', 2.2); ev('reveal.fingers'); }
    if (c.t >= 3.0 && !c.c2) { c.c2 = true; caption('…a velvet sleeve…', 2); ev('reveal.sleeve'); }
    if (c.t >= 4.3 && !c.c3) { c.c3 = true; caption('…and nothing but bones.', 2.6); ev('reveal.skeleton'); }
    if (c.t >= 7.2) { S.cine = null; S.step = 'staff'; startStaff(); }
  }
  /* the exit: unlock, swing, step out */
  var x = S.exit;
  if (x.unlocking) { x.unlock = Math.min(1, x.unlock + DT / 1.1); if (x.unlock >= 1) { x.open = Math.min(1, x.open + DT / 1.3); if (x.open > .6 && !W.doorOpen.X) { W.doorOpen.X = true; ev('exit.open'); caption('Night air. The porch is right there.', 3); } } }
  if (W.doorOpen.X && p.z > 22.3 && !S.done) { S.done = true; S.step = 'done'; ev('done', { seconds: +S.t.toFixed(1), caught: S.caughts, readerTries: S.reader.tries }); showEnd(); stepOutside(); }
}
/* ───────── the door screen ───────── */
var crtEl = $('crt'), crtLog = $('crtLog'), crtIn = $('crtIn');
var CRT_HEAD = 'HOUSE OF HAUNTS  BIOS 1889\nC:\\FRONTDOOR> GREET.EXE\n\n';
function openCrt() { S.crt.open = true; S.keys = {}; crtEl.classList.add('on'); if (!S.crt.log) S.crt.log = CRT_HEAD + 'HELLO ____'; crtLog.textContent = S.crt.log; crtIn.value = ''; setTimeout(function () { crtIn.focus(); }, 30); ev('crt.open'); }
function closeCrt() { S.crt.open = false; crtEl.classList.remove('on'); crtIn.blur(); canvas.focus && canvas.focus(); ev('crt.close'); }
function submitCrt(raw) {
  if (S.crt.solved) return;
  var v = String(raw || '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v) return;
  if (v === 'HAUNTED' || v === 'HELLO HAUNTED') {
    S.crt.solved = true; S.crt.log = CRT_HEAD + 'HELLO HAUNTED.\n\nWELCOME HOME. THE DOOR IS OPEN.'; crtLog.textContent = S.crt.log; ev('crt.solved', { typed: v });
    S.crt.closeT = 1.3;                                  // the screen closes itself in game time
    S.entry.target = 1; S.step = 'enter'; caption('The front door unlatches and swings open.', 4);
  } else {
    S.crt.tries++; var w = v.replace(/^HELLO /, '');
    S.crt.log = CRT_HEAD + 'HELLO ' + w + '?\nNO. THIS HOUSE HAS A NAME.\n\nHELLO ____'; crtLog.textContent = S.crt.log; ev('crt.wrong', { typed: v, tries: S.crt.tries });
  }
  crtIn.value = '';
}
crtIn.addEventListener('keydown', function (e) { if (e.code === 'Enter' || e.key === 'Enter') { e.preventDefault(); submitCrt(crtIn.value); } else if (e.code === 'Escape') { e.preventDefault(); closeCrt(); } e.stopPropagation(); });
$('crtOk').addEventListener('click', function () { submitCrt(crtIn.value); });
$('crtBack').addEventListener('click', function () { closeCrt(); });
Array.prototype.forEach.call(document.querySelectorAll('#crtWords button'), function (b) { b.addEventListener('click', function () { submitCrt(b.getAttribute('data-w')); }); });
/* ───────── the staff greet you ───────── */
var STAFF_LINES = [
  { who: 'concierge', text: 'Oh! Bones! We took you for one of the living. Welcome home, friend.', cam: 'staff' },
  { who: 'maid', text: 'One of our own, at last. You will want the way out, I expect. It is right there, and it is locked.', cam: 'exit' },
  { who: 'concierge', text: 'The brass key sleeps behind that glass, in the Keeper\u2019s room. Only a living palm opens its case.', cam: 'key' },
  { who: 'maid', text: 'So it stays shut forever, doesn\u2019t it? Here, dear: a lantern for the service halls.', cam: 'staff', give: true },
  { who: 'concierge', text: 'Keep it hooded near the staff. Lantern light makes the living show. The halls loop round, so you cannot stay lost for long.', cam: 'staff' }
];
function startStaff() { S.dialog = { i: 0, t: 0 }; S.ghosts.concierge.mode = 'greet'; S.ghosts.maid.mode = 'greet'; ev('staff.greet'); }
function advanceDialog() {
  var d = S.dialog; if (!d || d.t < .35) return;
  var line = STAFF_LINES[d.i]; if (line.give && !S.lantern.has) giveLantern();
  d.i++; d.t = 0;
  if (d.i >= STAFF_LINES.length) { S.dialog = null; S.staffDone = true; S.step = 'find'; setCheckpoint('foyer'); ev('staff.done'); caption('Press F to open your lantern and reveal the chalk arrows on the floor.', 6); S.ghosts.concierge.mode = 'idle'; S.ghosts.maid.mode = 'idle'; }
}
function giveLantern() { S.lantern.has = true; lan.group.visible = true; S.tut.on = true; ev('lantern.given'); ev('tutorial.chalk.shown'); }
/* FIRST-CHALK-TUTORIAL: the pinned instruction stays until the lantern is open AND a lit chalk mark has really been on
 * screen (in front of the camera, inside the view, not behind a wall) for TUT_SEE seconds in a row. No timeout. */
var TUT_SEE = .6, tutV = new T.Vector3();
function markLitOnScreen() {
  if (S.lantern.frac <= .5 || S.cine || S.caught) return false;
  var cx = camera.position.x, cz = camera.position.z;
  for (var i = 0; i < W.marks.length; i++) {
    var m = W.marks[i]; if (m.dead) continue;
    var mx = W.cx(m.c), mz = W.cx(m.r), d = Math.hypot(mx - S.p.x, mz - S.p.z), op = S.lantern.frac * clamp(1 - (d - 2.5) / 4.5, 0, 1) * .8;
    if (op < .3) continue;
    tutV.set(mx, .02, mz).project(camera); if (tutV.z > 1 || Math.abs(tutV.x) > .92 || Math.abs(tutV.y) > .92) continue;
    if (!los(cx, cz, mx, mz)) continue;
    return true;
  }
  return false;
}
function tutTick() {
  var u = S.tut; if (!u.on || u.done) return;
  if (markLitOnScreen()) { u.seenT += DT; if (u.seenT >= TUT_SEE) { u.done = true; ev('tutorial.chalk.done', { t: +S.t.toFixed(2) }); } } else u.seenT = 0;
}
/* ───────── lantern and the living hand ───────── */
var STAGES = ['BONE', 'SINEW', 'FLESH', 'SKIN', 'HUMAN'];
function toggleLantern() {
  if (!S.lantern.has) { caption('You have nothing to light yet.', 2); return; }
  if (busyCine() && !S.palm) return;
  S.lantern.open = !S.lantern.open; ev(S.lantern.open ? 'lantern.open' : 'lantern.hood');
  if (S.lantern.open && !S.lanternTold) { S.lanternTold = true; caption('Warm light… and your fingers begin to change.', 4); }
}
function lanternTick() {
  var L = S.lantern; L.frac += ((L.open ? 1 : 0) - L.frac) * Math.min(1, DT * 5); if (Math.abs(L.frac - (L.open ? 1 : 0)) < .002) L.frac = L.open ? 1 : 0;
  var lit = L.frac > .5;
  S.h = clamp(S.h + (lit ? DT / 4.5 : -DT / 3), 0, 1);
  var st = S.h >= 1 ? 4 : S.h >= .7 ? 3 : S.h >= .45 ? 2 : S.h >= .2 ? 1 : 0;
  if (st !== S.stage) { ev('hand.stage', { stage: st, name: STAGES[st] }); S.stage = st; }
}
/* ───────── the ghost staff ───────── */
function setCheckpoint(name) {
  var p = S.p, reg = W.region(p.x, p.z), cp;
  name = name || reg;
  if (name === 'foyer') cp = { x: 13, z: 17.4, yaw: 0 };
  else if (name === 'west') cp = { x: 3, z: 9.6, yaw: -Math.PI / 2 };
  else if (name === 'keyroom') cp = { x: 7.3, z: 9, yaw: -Math.PI / 2 };
  else if (name === 'east') cp = { x: 27, z: 11, yaw: Math.PI / 2 };
  else return;
  if (S.cpName !== name) { S.cpName = name; S.checkpoint = cp; ev('checkpoint', { name: name, key: S.key }); }
}
function ghostTick() {
  var p = S.p, i;
  if (S.reprieveT > 0) S.reprieveT -= DT;
  if (S.staffDone && !S.caught) { var reg = W.region(p.x, p.z); if (reg === 'west' && p.z < 12) setCheckpoint('west'); else if (reg === 'keyroom') setCheckpoint('keyroom'); else if (reg === 'east' && p.z < 12) setCheckpoint('east'); }
  for (i = 0; i < GH.length; i++) {
    var g = GH[i], s = S.ghosts[g.id];
    if (g.id === 'concierge' || g.id === 'maid') {
      var show = S.step === 'staff' || S.staffDone; s.alpha = Math.min(1, s.alpha + (show ? DT : 0));
      if (s.mode === 'greet') { var tx = g.id === 'concierge' ? 15.2 : 17.4, tz = g.id === 'concierge' ? 16.8 : 17.6; s.x += (tx - s.x) * DT; s.z += (tz - s.z) * DT; s.yaw = yawTo(p.x - s.x, p.z - s.z); }
      else if (S.staffDone) { var hx = g.id === 'concierge' ? 11.4 : 17.0, hz = 15.0; s.x += (hx - s.x) * DT * .5; s.z += (hz - s.z) * DT * .5; s.yaw = wrapPi(s.yaw + wrapPi(Math.PI - s.yaw) * DT); }
      continue;
    }
    if (!S.staffDone || S.caught) continue;
    /* who sees a living face? only an open lantern shows it, and only once the hand has started to change */
    var dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), ang = Math.abs(wrapPi(yawTo(dx, dz) - s.yaw));
    s.sees = S.lantern.frac > .5 && S.stage >= 1 && d < g.range && ang < g.half && los(s.x, s.z, p.x, p.z);
    if (s.rearm) { s.rearmT = s.sees ? 0 : s.rearmT + DT; if (s.rearmT >= REARM_T) { s.rearm = false; ev('ghost.rearmed', { ghost: g.id }); } }   // the same encounter never counts twice
    if (s.sees && (s.rearm || S.reprieveT > 0)) { /* no new suspicion during the reprieve */ }
    else if (s.sees) s.susp = Math.min(1, s.susp + DT * (.18 + .27 * S.h) * (1.15 - .5 * d / g.range));
    else s.susp = Math.max(0, s.susp - DT * .35);
    if (s.susp > .3 && !s.warned) { s.warned = true; ev('ghost.suspicious', { ghost: g.id }); caption(g.name + ' squints at your light… Hood it, quickly!', 3.5); }
    if (s.susp < .05) s.warned = false;
    if (s.susp >= 1) { startCaught(g); return; }
    if (s.susp > .3) { s.yaw = wrapPi(s.yaw + wrapPi(yawTo(dx, dz) - s.yaw) * Math.min(1, DT * 3)); continue; }   // it stops and stares
    if (g.id === 'usher') moveRoute(g, s);
    else keeperTick(g, s);
  }
  if (S.caught) caughtTick();
  musicRisk();
}
/* KIOSK-CHASE-FINAL-05: the score's risk comes only from real state: the watchers' suspicion, a detection reprieve or a
 * catch, plus a faint floor once you carry the lantern into the halls */
function musicRisk() {
  if (!HH.music || !HH.music.setRisk) return; var r = S.lantern.has && !S.done ? .12 : 0;
  GH.forEach(function (g) { if (g.watch) r = Math.max(r, S.ghosts[g.id].susp); });
  if (S.reprieveT > 0) r = Math.max(r, .6 + .4 * Math.min(1, S.reprieveT / 3)); if (S.caught) r = 1;
  HH.music.setRisk(r);
}
function moveTo(s, x, z, speed) { var dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < .05) return true; var st = Math.min(d, speed * DT); s.x += dx / d * st; s.z += dz / d * st; s.yaw = wrapPi(s.yaw + wrapPi(yawTo(dx, dz) - s.yaw) * Math.min(1, DT * 6)); return d < .06; }
function moveRoute(g, s) { var wp = USHER_ROUTE[s.wp]; if (moveTo(s, wp.x, wp.z, g.speed)) s.wp = (s.wp + 1) % USHER_ROUTE.length; }
/* the Keeper: inspects the case (facing it), walks west, dusts the portraits (facing the north wall), walks back */
function keeperTick(g, s) {
  s.t += DT;
  if (s.mode === 'inspect') { s.yaw = wrapPi(s.yaw + wrapPi(KEEPER.inspect.yaw - s.yaw) * Math.min(1, DT * 3)); if (s.t > KEEPER.tInspect) { s.mode = 'toAway'; s.t = 0; ev('keeper.turnsAway'); } }
  else if (s.mode === 'toAway') { if (moveTo(s, KEEPER.away.x, KEEPER.away.z, g.speed)) { s.mode = 'away'; s.t = 0; } }
  else if (s.mode === 'away') { s.yaw = wrapPi(s.yaw + wrapPi(KEEPER.away.yaw - s.yaw) * Math.min(1, DT * 3)); if (s.t > KEEPER.tAway) { s.mode = 'toInspect'; s.t = 0; ev('keeper.returns'); } }
  else if (s.mode === 'toInspect') { if (moveTo(s, KEEPER.inspect.x, KEEPER.inspect.z, g.speed)) { s.mode = 'inspect'; s.t = 0; } }
}
/* TWO-CHANCES-LANTERN: a warning (suspicion you hood away) never counts. The first full detection in a cycle is a reprieve:
 * you stay where you are with everything you carry, every ghost forgets you, the lantern snaps shut, and no ghost can count
 * you again until it has genuinely lost sight of you for REARM_T seconds. The second full detection sends you back to the
 * lantern hand-off in the foyer: bones, hooded, key back in its locked case, exit locked. */
var REPRIEVE_GRACE = 3, REARM_T = 1;
function startCaught(g) {
  S.detections++; S.caughts++; S.nav = null;
  GH.forEach(function (h) { var o = S.ghosts[h.id]; o.susp = 0; o.warned = false; o.rearm = true; o.rearmT = 0; });
  if (S.detections === 1) {
    S.lantern.open = false; S.reprieveT = REPRIEVE_GRACE;
    ev('detected', { ghost: g.id, n: 1, outcome: 'reprieve', key: S.key });
    caption(g.name + ' saw a living face! Your lantern snaps shut. That was your one second chance.', 5);
    return;
  }
  S.caught = { t: 0, by: g.id, moved: false }; S.keys = {};
  ev('detected', { ghost: g.id, n: 2, outcome: 'foyer', key: S.key }); caption(g.name + ': A living face, again! Back to the foyer with you.', 3);
}
function caughtTick() {
  var c = S.caught; c.t += DT;
  if (c.t >= 1.2 && !c.moved) { c.moved = true; resetToHandoff(c.by); }
  if (c.t >= 2.2) S.caught = null;
}
function resetToHandoff(by) {
  var hadKey = S.key || S.reader.unlocked;
  /* you: by the cord, bones, no lantern until the Maid hands it over again */
  S.p.x = 19.6; S.p.z = 18.9; S.p.yaw = yawTo(15.2 - 19.6, 16.8 - 18.9); S.p.amp = 0; S.cam.yawOff = 0; S.cam.init = false;
  S.lantern.open = false; S.lantern.frac = 0; S.lantern.has = false; lan.group.visible = false; S.h = 0; S.stage = 0; S.lanternTold = false;
  /* the key goes back into its locked case; the five lamps go dark; the exit locks again */
  S.key = false; S.reader.unlocked = false; S.reader.open = 0; S.reader.lamps = 0; S.reader.buzz = 0; W.props.reader.key.visible = true;
  S.exit.unlock = 0; S.exit.open = 0; S.exit.unlocking = false; W.doorOpen.X = false;
  /* the staff: patrols back to their posts, greeters back at your side; the two-chance cycle and the lantern lesson start over */
  GH.forEach(function (g) { var o = S.ghosts[g.id]; o.susp = 0; o.warned = false; o.sees = false; o.rearm = false; o.rearmT = 0; });
  var kp = S.ghosts.keeper; kp.x = KEEPER.inspect.x; kp.z = KEEPER.inspect.z; kp.yaw = KEEPER.inspect.yaw; kp.mode = 'inspect'; kp.t = 0;
  var u = S.ghosts.usher; u.x = USHER_ROUTE[3].x; u.z = USHER_ROUTE[3].z; u.wp = 4;
  S.detections = 0; S.reprieveT = 0; S.tut = { on: false, done: false, seenT: 0 }; S.cpName = ''; S.checkpoint = null; S.hint = { key: '', level: 0, t: 0, text: '' };
  S.staffDone = false; S.step = 'staff'; S.dialog = { i: 3, t: 0 }; S.ghosts.concierge.mode = 'greet'; S.ghosts.maid.mode = 'greet';
  ev('returnedToHandoff', { by: by, keyReturned: hadKey });
  caption(hadKey ? 'Back in the foyer, all bones. The brass key is locked in its case again.' : 'Back in the foyer, all bones. Take the lantern and try again.', 5);
}
/* ───────── the palm reader ───────── */
function touchReader() {
  S.palm = .7; var lamps = S.h >= 1 ? 5 : Math.floor(S.h * 5);
  if (lamps >= 5) { S.reader.unlocked = true; ev('reader.open', { tries: S.reader.tries }); caption('Five warm lamps. The glass case lifts.', 4); }
  else {
    S.reader.tries++; S.reader.buzz = .6; ev('reader.fail', { lamps: lamps, stage: STAGES[S.stage], tries: S.reader.tries });
    caption(lamps === 0 ? 'Bone on brass. The reader stays cold and dark.' : lamps + ' of 5 finger lamps wake… then fade. Not alive enough yet.', 4);
  }
}
function readerTick() {
  var r = S.reader; if (S.palm > 0) S.palm -= DT; if (r.buzz > 0) r.buzz -= DT;
  if (r.unlocked) r.open = Math.min(1, r.open + DT / 1.4);
  var nearR = W.region(S.p.x, S.p.z) === 'keyroom' && near(K.reader.x, K.reader.z, 2.6);
  r.lamps = r.unlocked ? 5 : (nearR ? (S.h >= 1 ? 5 : Math.floor(S.h * 5)) : 0);
}
/* ───────── hints: optional, progressive inside the current step, reset when the step changes ───────── */
var HINTS = {
  bell: ['Something by the front door wants to be rung.', 'Walk up to the brass bell on the right of the door.', 'Stand under the bell and press E.'],
  crt: ['The screen greets the house, but it is missing a name.', 'Look closely at the bell. Something is engraved on it.', 'The bell is engraved HAUNTED. Type it at the screen, or tap it.'],
  enter: ['The front door is open now.', 'Walk straight in through the door.'],
  cord: ['It is very dark. Surely there is a light?', 'Feel around just inside the door, to the right.', 'A cord hangs right of the door. Stand by it and press E.'],
  find: ['The staff said the key sleeps in the Keeper\u2019s room.', 'Open your lantern (F). Its light shows chalk marks the dark hides.', 'Follow the chalk arrows round the service halls to the Keeper\u2019s door.'],
  reader: ['The case wants a living palm. What makes you look alive here?', 'Open the lantern and watch your hand. Each stage wakes one more finger lamp.', 'Wait until the Keeper turns to the portraits, keep the lantern open until your hand is fully HUMAN, then press E at the reader.'],
  take: ['The glass is up.', 'Press E at the reader to take the brass key.'],
  back: ['Living faces are noticed. Hood your light on the way back.', 'Hood the lantern (F) and walk back to the locked exit in the hall.', 'With the lantern open, the chalk arrows point to the exit. Hood it near the staff.'],
  exit: ['The exit has a brass lock.', 'Press E at the exit door to unlock it, then walk out.']
};
function hintKey() {
  var st = S.step;
  if (st === 'bell' || st === 'crt' || st === 'enter' || st === 'cord') return st;
  if (st === 'find') { if (S.reader.unlocked) return 'take'; return W.region(S.p.x, S.p.z) === 'keyroom' ? 'reader' : 'find'; }
  if (st === 'gotKey') return near(EXIT_SPOT.x, EXIT_SPOT.z, 4) ? 'exit' : 'back';
  return '';
}
function showHint() {
  var k = hintKey(); if (!k) return; var hs = S.hint, list = HINTS[k];
  if (hs.key !== k) { hs.key = k; hs.level = 0; }
  hs.level = Math.min(list.length, hs.level + 1); hs.text = list[hs.level - 1]; hs.t = 14; ev('hint', { key: k, level: hs.level });
}
function hintTick() { var hs = S.hint, k = hintKey(); if (hs.key && k !== hs.key) { hs.key = ''; hs.level = 0; hs.t = 0; hs.text = ''; } if (hs.t > 0) hs.t -= DT; }
/* ───────── visuals ───────── */
var markTarget = '', markDist = null;
function bfsFrom(c, r) { var d = new Array(W.ROWS * W.COLS).fill(-1), q = [[c, r]]; d[r * W.COLS + c] = 0; for (var i = 0; i < q.length; i++) { var x = q[i][0], y = q[i][1]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var nx = x + o[0], ny = y + o[1]; if (W.solidCell(nx, ny) || d[ny * W.COLS + nx] >= 0) return; d[ny * W.COLS + nx] = d[y * W.COLS + x] + 1; q.push([nx, ny]); }); } return d; }
function updateMarks() {
  var tgt = S.key ? 'exit' : 'key';
  if (tgt !== markTarget) {
    markTarget = tgt; var tc = tgt === 'exit' ? [K.exit.c, 9] : [10, 5]; markDist = bfsFrom(tc[0], tc[1]);
    W.marks.forEach(function (m) {
      var here = markDist[m.r * W.COLS + m.c], best = null;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var nc = m.c + o[0], nr = m.r + o[1]; if (W.solidCell(nc, nr)) return; var dd = markDist[nr * W.COLS + nc]; if (dd >= 0 && dd < here && !best) best = o; });
      m.dead = here < 0; m.home = here === 0;
      m.mesh.material.map = m.home ? m.ring : m.arrow; m.mesh.material.needsUpdate = true;
      if (best) m.mesh.rotation.z = yawTo(best[0], best[1]);
    });
  }
  var lf = S.lantern.frac;
  W.marks.forEach(function (m) { var d = Math.hypot(W.cx(m.c) - S.p.x, W.cx(m.r) - S.p.z); m.mesh.material.opacity = m.dead ? 0 : lf * clamp(1 - (d - 2.5) / 4.5, 0, 1) * .8; m.mesh.visible = m.mesh.material.opacity > .01; });
}
function syncScene(dt) {
  var p = S.p, t = S.t, i;
  /* the player */
  sk.group.position.set(p.x, 0, p.z); sk.group.rotation.y = p.yaw;
  var c = S.cine, reach = 0;
  if (c && c.name === 'cord') reach = c.t < 1.0 ? sm(c.t / 1.0) : c.t < 3.6 ? 1 : 1 - sm((c.t - 3.6) / .8);
  sk.pose(p.ph, p.amp, { reach: reach, grip: c && c.t > .8 && c.t < 1.4, lantern: S.lantern.has, palm: S.palm > 0 });
  /* human until the light: same position, heading, walk cycle and the same reach for the cord */
  var bone = boneShown(); sk.rig.visible = bone; hu.group.visible = !bone;
  if (!bone) {
    hu.group.position.set(p.x, 0, p.z); hu.group.rotation.y = p.yaw + Math.PI; hu.walk(p.ph, p.amp);
    if (reach > 0) { hu.arms[0].rotation.x = -2.75 * reach; hu.arms[0].rotation.z = 0; }
  }
  sk.setFlesh(S.stage);
  /* the lantern: hood slides up as it opens, warm light */
  var lf = S.lantern.frac; lan.hood.position.y = -.16 + .14 * lf; lan.glass.emissiveIntensity = .2 + 2.2 * lf; lan.light.intensity = lf * (7 + Math.sin(t * 13) * .4 + Math.sin(t * 7.3) * .3); lan.flame.visible = lf > .05;
  /* bell swing, engraving glow when the hint points at it */
  var b = W.props.bell; b.swing.rotation.x = Math.sin(S.bell.t * 9) * .5 * Math.exp(-S.bell.t * 1.6);
  var glowE = S.step === 'crt' && S.hint.key === 'crt' && S.hint.level >= 2 ? .5 + .5 * Math.sin(t * 4) : 0; b.band.emissiveIntensity = glowE * .9; b.plate.emissiveIntensity = glowE * .5;
  drawCrt();
  /* doors */
  W.props.entry.hinge.rotation.y = -1.7 * sm(S.entry.open);
  var x = S.exit; if (W.props.exit.lock) W.props.exit.lock.rotation.z = x.unlock * Math.PI / 2; W.props.exit.hinge.rotation.y = 1.6 * sm(x.open); W.props.exit.lamp.emissive.setHex(x.unlock >= 1 ? 0x30ff70 : 0xff2a1a);
  /* the light from the cord */
  W.props.chandLight.intensity = S.lit * 26 * (S.lit < 1 ? (.6 + .4 * Math.sin(t * 50)) : 1); W.props.chand.bulbs.emissiveIntensity = S.lit * 2.2;
  var cd = W.props.cord; cd.pull.position.y = 1.95 - (c && c.name === 'cord' && c.t > .8 && c.t < 1.4 ? .12 : 0); cd.glow.material.opacity = S.step === 'cord' ? .35 + .3 * Math.sin(t * 3) : 0;
  W.props.crtLight.intensity = S.crt.on ? 4 + Math.sin(t * 31) * .3 : .8;
  /* reader */
  var r = W.props.reader, rs = S.reader; r.dome.position.y = .7 * sm(rs.open); r.key.rotation.y = t * .8; r.key.position.y = 1.2 + Math.sin(t * 2) * .02;
  r.lamps.forEach(function (lm, j) { var on = j < rs.lamps; lm.emissive.setHex(rs.lamps >= 5 ? 0x40ff80 : 0xffa030); lm.emissiveIntensity = on ? 1.6 : (rs.buzz > 0 ? .9 * (Math.sin(t * 40) > 0 ? 1 : 0) : 0); if (rs.buzz > 0 && !on) lm.emissive.setHex(0xff2a1a); });
  r.plate.position.x = rs.buzz > 0 ? Math.sin(t * 70) * .01 : 0;
  /* ghosts */
  GH.forEach(function (g) {
    var s = S.ghosts[g.id], m = g.m; m.group.position.set(s.x, .15 + Math.sin(t * 1.7 + s.x) * .08, s.z); m.group.rotation.y = s.yaw;
    var vis = g.watch ? S.staffDone || S.step === 'staff' : s.alpha > 0.01; m.group.visible = vis;
    m.sheet.opacity = (g.watch ? .78 : .78 * s.alpha); m.hem.forEach(function (h, j) { h.rotation.z = Math.sin(t * 3 + j) * .2; });
    if (m.cone) { m.cone.visible = S.staffDone; m.cone.material.opacity = .05 + (S.lantern.frac > .5 ? .07 : 0) + s.susp * .25; m.cone.material.color.setHex(s.susp > .3 ? 0xff5a4a : 0x9fffd0); m.cone.position.y = -.12; }
    var mk = Math.round(s.susp * 20) / 20; if (mk !== m.lastMark) { m.lastMark = mk; m.drawMark(mk); } m.mark.visible = mk > .02;
  });
  updateMarks();
  /* camera */
  var pos = tmpV, look = new T.Vector3(), k = Math.min(1, (dt || DT) * 5);
  if (c && c.name === 'cord') {
    var hw = new T.Vector3(); if (boneShown()) sk.R.wr.getWorldPosition(hw); else { hu.group.updateMatrixWorld(true); hu.arms[0].localToWorld(hw.set(0, -.62, 0)); }   // the hand you can actually see
    var f = fwd(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    if (c.t < 3.8) { pos.set(hw.x + f.x * .75 + rx * .45, hw.y - .05, hw.z + f.z * .75 + rz * .45); look.copy(hw); k = Math.min(1, (dt || DT) * 3.5); }
    else { var a = (sm((c.t - 3.8) / 2.6) - .5) * 1.0, fa = fwd(p.yaw + a); pos.set(p.x + fa.x * 2.7, 1.4, p.z + fa.z * 2.7); look.set(p.x, 1.0, p.z); k = Math.min(1, (dt || DT) * 2.2); }   // in front of you, a slow half-turn
  } else if (S.dialog) {
    var ln = STAFF_LINES[Math.min(S.dialog.i, STAFF_LINES.length - 1)];
    if (ln.cam === 'exit') { pos.set(12.6, 1.8, 17.2); look.set(W.cx(K.exit.c), 1.3, 20.3); }
    else if (ln.cam === 'key') { pos.set(13.4, 1.7, 17.2); look.set(K.reader.x, 1.2, K.reader.z); }
    else { var sp = S.ghosts[ln.who], gx = p.x - sp.x, gz = p.z - sp.z, gl = Math.hypot(gx, gz) || 1; pos.set(p.x + gx / gl * 1.5 + gz / gl * .7, 1.8, p.z + gz / gl * 1.5 - gx / gl * .7); look.set(sp.x, 1.55, sp.z); }   // over your shoulder at the speaker
    k = Math.min(1, (dt || DT) * 2.5);
    safeCam(look, pos);
  } else { camFollow(); pos.copy(camP); look.copy(camT); }
  if (c && c.name === 'cord') safeCam(look, pos);
  applyCam(pos, look, k);
}
var lastCrt = '';
function drawCrt() {
  var cr = W.props.crt, blink = Math.floor(S.t * 2) % 2, txt = !S.crt.on ? '' : S.crt.solved ? 'HELLO HAUNTED.|DOOR OPEN' : 'C:\\> GREET|HELLO ____' + (blink ? '_' : ' ');
  if (txt === lastCrt) return; lastCrt = txt; var g = cr.canvas.getContext('2d');
  g.fillStyle = S.crt.on ? '#03140a' : '#050806'; g.fillRect(0, 0, 256, 192);
  if (S.crt.on) { g.fillStyle = '#5dff9a'; g.shadowColor = '#5dff9a'; g.shadowBlur = 8; g.font = '700 26px "Courier New",monospace'; txt.split('|').forEach(function (l, i) { g.fillText(l, 16, 60 + i * 44); }); g.shadowBlur = 0; for (var y = 0; y < 192; y += 3) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, 256, 1); } }
  cr.tex.needsUpdate = true;
}
/* ───────── HUD ───────── */
var lastH = {};
function setT(id, v) { if (lastH[id] !== v) { lastH[id] = v; $(id).textContent = v; } }
function setO(id, v) { var k = id + ':o'; if (lastH[k] !== v) { lastH[k] = v; $(id).style.opacity = v; } }
var GOALS = { bell: 'Ring the bell by the door', crt: 'Answer the little screen', enter: 'Go inside', cord: 'Find a light', staff: 'Meet the staff', find: 'Find the brass key', gotKey: 'Return to the locked exit', done: 'You stepped out' };
function hud() {
  setT('goalTxt', S.reader.unlocked && !S.key ? 'Take the brass key' : (GOALS[S.step] || ''));
  var a = action(); setT('prompt', a ? a.label : ''); setO('prompt', a ? 1 : 0);
  setT('caption', S.cap.text); setO('caption', S.cap.t > 0 ? 1 : 0);
  var hs = S.hint; setT('hintTxt', hs.text); setT('hintLvl', 'HINT ' + hs.level + ' / ' + (hs.key ? HINTS[hs.key].length : 0)); setO('hintCard', hs.t > 0 ? 1 : 0);
  $('hintBtn').style.display = hintKey() ? 'flex' : 'none';
  var m = $('meter'); m.style.display = S.lantern.has && !S.done ? 'block' : 'none';
  var pips = $('pips').children, cols = ['#d8d0b8', '#b03030', '#e08070', '#f0c098', '#ffd9a8'];
  for (var i = 0; i < 5; i++) { var on = i <= S.stage, key = 'pip' + i + (on ? 1 : 0) + S.stage; if (lastH['pip' + i] !== key) { lastH['pip' + i] = key; pips[i].className = on ? 'on' : ''; pips[i].style.background = on ? cols[i] : ''; pips[i].style.outline = i === S.stage ? '2px solid #fff3c4' : 'none'; } }
  setT('lampTxt', S.lantern.open ? 'Lantern open · ' + ['BONE', 'SINEW', 'FLESH', 'SKIN', 'HUMAN'][S.stage] : 'Lantern hooded');
  setT('lampBtn', S.lantern.open ? 'Hood lantern · F' : 'Open lantern · F'); $('lampBtn').className = S.lantern.open ? '' : 'shut';
  $('keyIcon').style.display = S.key ? 'inline' : 'none';
  $('ctlLamp').className = S.lantern.has ? '' : 'off';
  var d = S.dialog, dl = $('dialog');
  if (d) { var ln = STAFF_LINES[d.i]; dl.style.display = 'block'; setT('dlgWho', GBY[ln.who].name); setT('dlgLine', ln.text); } else dl.style.display = 'none';
  var sus = 0; GH.forEach(function (g) { sus = Math.max(sus, S.ghosts[g.id].susp); }); setO('vig', +(sus > .25 ? Math.min(1, (sus - .25) / .6) : 0).toFixed(2));
  setO('fade', S.caught ? +(S.caught.t < 1.2 ? S.caught.t / 1.2 : Math.max(0, 1 - (S.caught.t - 1.2))).toFixed(2) : 0);
  setO('title', S.title > 0 ? Math.min(1, S.title / 1.2) : 0);
  var tutOn = S.tut.on && !S.tut.done && !S.done && !S.crt.open; if (lastH.tut !== tutOn) { lastH.tut = tutOn; $('tut').style.display = tutOn ? 'block' : 'none'; }
}
(function () { var dl = $('dialog'); dl.querySelector('.who').id = 'dlgWho'; dl.querySelector('.line').id = 'dlgLine'; })();
function showEnd() { $('endTxt').textContent = 'The brass key, the night air, and a warm living hand. Time ' + Math.round(S.t) + ' s · caught ' + S.caughts + ' time' + (S.caughts === 1 ? '' : 's') + ' · palm tries ' + S.reader.tries + '.'; $('end').classList.add('on'); }
/* ───────── loop ───────── */
function restart() { newGame(); lastH = {}; markTarget = ''; lastCrt = ''; S.cam.init = false; ev('restart'); }
/* ───────── KIOSK-LIVE-NIGHT-04 · SECOND BELL ─────────
 * The first ring is yours (the bell, then HELLO HAUNTED at the screen, then the door). Four seconds after the staff
 * have greeted you inside, the porch bell is pressed again with the door shut and nobody on the porch: you hear it
 * and see the porch for three seconds in a small inset. What happened, when, and where you were go to the city
 * (message 'lantern-incident', times on this house's clock with its 'now' so the city converts them to run time). */
var BI = { f: { visitor: [] }, sampleT: 0, ring2At: null, sent: false, inset: 0 };
window.__bellHook = function (e) {
  var f = BI.f;
  if (e.type === 'bell.rung' && f.ring1 == null) f.ring1 = e.t;
  else if (e.type === 'crt.open' && f.crtOpen == null) f.crtOpen = e.t;
  else if (e.type === 'crt.solved' && f.crtSolved == null) { f.crtSolved = e.t; f.typed = e.data && e.data.typed; f.doorOpen = e.t; }
  else if (e.type === 'entered' && f.entered == null) { f.entered = e.t; f.doorShut = e.t; }
  else if (e.type === 'staff.done' && BI.ring2At == null && f.ring1 != null) BI.ring2At = e.t + 4;
};
function bellIncTick() {
  var f = BI.f;
  if (f.entered == null || S.t < f.entered + 2) { BI.sampleT += DT; if (BI.sampleT >= .1) { BI.sampleT = 0; f.visitor.push([+S.t.toFixed(2), +S.p.x.toFixed(2), +S.p.z.toFixed(2), +S.p.yaw.toFixed(2)]); } }
  if (BI.ring2At != null && f.ring2 == null && S.t >= BI.ring2At && !S.caught && W.region(S.p.x, S.p.z) !== 'porch' && !W.doorOpen.E) {
    f.ring2 = +S.t.toFixed(2); f.inside = { x: +S.p.x.toFixed(2), z: +S.p.z.toFixed(2), region: W.region(S.p.x, S.p.z) };
    S.bell.t = 0; BI.inset = 3; ev('bell.second', { inside: f.inside });
    caption('DING. Behind you, out on the porch, the bell rings again.', 4.5);
    if (HH.music && HH.music.sfx) HH.music.sfx('bell');
    toCity({ type: 'lantern-incident', now: S.t, facts: JSON.parse(JSON.stringify(f)) }); BI.sent = true;
  }
  if (BI.inset > 0) BI.inset -= DT;
}
var porchCam = new T.PerspectiveCamera(50, 280 / 160, .05, 60); porchCam.position.set(19.4, 2.5, 26.4); porchCam.lookAt(20.2, 1.7, 21.8);
function render(dt) {
  syncScene(dt); renderer.render(scene, camera);
  var ins = $('porchInset');
  if (BI.inset > 0) {
    var w = Math.round(Math.min(300, innerWidth * .3)), h = Math.round(w * .57), y = innerHeight - 64 - h;
    renderer.setScissorTest(true); renderer.setScissor(14, y, w, h); renderer.setViewport(14, y, w, h); porchCam.aspect = w / h; porchCam.updateProjectionMatrix();
    renderer.render(scene, porchCam); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
    ins.style.display = 'block'; ins.style.width = w + 'px'; ins.style.height = h + 'px';
  } else ins.style.display = 'none';
  hud();
}
var acc = 0, last = null;
function frame(ts) { if (last === null) last = ts; var dt = Math.min(.1, (ts - last) / 1000); last = ts; acc += dt; var n = 0; while (acc >= DT && n < 6) { tick(); acc -= DT; n++; } if (n >= 6) acc = 0; if (!document.hidden) render(dt); requestAnimationFrame(frame); }
resize(); newGame(); requestAnimationFrame(frame); musicUi();
if (EMBED) { $('again').textContent = 'Step outside (Enter)'; toCity({ type: 'lantern-ready' }); }
/* ───────── QA: readable snapshot, deterministic stepping, and input through the real key path ───────── */
function key(code, down) { var e = new KeyboardEvent(down ? 'keydown' : 'keyup', { code: code, key: code, bubbles: true, cancelable: true }); window.dispatchEvent(e); }
window.__hh = {
  snapshot: function () {
    var p = S.p, gs = {};
    GH.forEach(function (g) { var s = S.ghosts[g.id]; gs[g.id] = { x: +s.x.toFixed(2), z: +s.z.toFixed(2), yawDeg: Math.round(s.yaw * 180 / Math.PI), mode: s.mode, susp: +s.susp.toFixed(2), sees: !!s.sees }; });
    return { t: +S.t.toFixed(2), step: S.step, player: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), yawDeg: Math.round(p.yaw * 180 / Math.PI), region: W.region(p.x, p.z), moving: p.moving },
      prompt: (action() || {}).label || '', goal: lastH.goalTxt || '', caption: S.cap.t > 0 ? S.cap.text : '', dialog: S.dialog ? STAFF_LINES[S.dialog.i].text : null, cine: S.cine ? S.cine.name : null,
      crt: { on: S.crt.on, open: S.crt.open, solved: S.crt.solved, tries: S.crt.tries }, doors: { entry: +S.entry.open.toFixed(2), entryPassable: W.doorOpen.E, exitUnlock: +S.exit.unlock.toFixed(2), exitPassable: W.doorOpen.X },
      light: +S.lit.toFixed(2), cloak: sk.cloak.visible, visual: { human: hu.group.visible, bone: sk.rig.visible, lamp: S.lit > 0 ? 'on' : 'off', lit: +S.lit.toFixed(2), beat: S.lit > 0 ? 'after-light' : (S.cine && S.cine.name === 'cord' ? 'pulling-cord' : (W.region(S.p.x, S.p.z) === 'porch' ? 'porch' : 'inside-before-light')) }, lantern: { has: S.lantern.has, open: S.lantern.open, frac: +S.lantern.frac.toFixed(2) }, hand: { h: +S.h.toFixed(2), stage: S.stage, name: STAGES[S.stage] },
      reader: { lamps: S.reader.lamps, unlocked: S.reader.unlocked, open: +S.reader.open.toFixed(2), tries: S.reader.tries }, key: S.key, ghosts: gs, caught: !!S.caught, caughtCount: S.caughts, detections: S.detections, reprieve: +S.reprieveT.toFixed(2), checkpoint: S.cpName,
      music: MUS ? MUS.state() : null, embed: EMBED, bell2: { ring1: BI.f.ring1, ring2: BI.f.ring2, scheduled: BI.ring2At, sent: BI.sent, inset: BI.inset > 0, visitorSamples: BI.f.visitor.length }, tutorial: { shown: S.tut.on && !S.tut.done, done: S.tut.done, seenT: +S.tut.seenT.toFixed(2) }, hint: { key: S.hint.key, level: S.hint.level, text: S.hint.t > 0 ? S.hint.text : '' }, done: S.done, events: EVLOG.slice(-12) };
  },
  step: function (n) { n = n || 1; for (var i = 0; i < n; i++) tick(); return window.__hh.snapshot(); },
  wait: function (sec) { return window.__hh.step(Math.round(sec * 60)); },
  press: function (code) { key(code, true); key(code, false); return window.__hh.snapshot(); },
  hold: function (code, sec) { key(code, true); window.__hh.step(Math.round((sec || .5) * 60)); key(code, false); return window.__hh.snapshot(); },
  walkTo: function (x, z, tol, maxSec) { var path = navPath(S.p.x, S.p.z, x, z); if (!path) return { error: 'no path' }; S.nav = { path: path, i: 0, gx: x, gz: z, tol: tol || .35, age: 0, limit: maxSec || 60 }; var n = 0; while (S.nav && n < 60 * (maxSec || 60)) { tick(); n++; } return window.__hh.snapshot(); },
  face: function (x, z) { S.nav = { faceOnly: true, yaw: yawTo(x - S.p.x, z - S.p.z), age: 0, limit: 5 }; var n = 0; while (S.nav && n < 400) { tick(); n++; } return window.__hh.snapshot(); },
  type: function (text) { crtIn.value = text; crtIn.dispatchEvent(new Event('input', { bubbles: true })); crtIn.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true })); return window.__hh.snapshot(); },
  click: function (id) { $(id).click(); return window.__hh.snapshot(); },
  clickWord: function (w) { var b = document.querySelector('#crtWords button[data-w="' + w + '"]'); if (b) b.click(); return window.__hh.snapshot(); },
  render: function () { render(DT); },
  restart: function () { restart(); return window.__hh.snapshot(); },
  events: function () { return EVLOG.slice(); },
  places: { start: K.start, bell: BELL_SPOT, crt: CRT_SPOT, cord: { x: K.cord.x - .2, z: K.cord.z + .7 }, foyer: K.foyer, exit: EXIT_SPOT, reader: READER_SPOT, keyDoorOut: { x: 3, z: 9 }, keyDoorIn: { x: 7, z: 9 }, winNear: { x: 27, z: 9 }, organ: { x: 26.6, z: 3.4 }, branch: { x: 29.5, z: 11 }, keeperAway: KEEPER.away, keeperInspect: KEEPER.inspect }
};
})();
