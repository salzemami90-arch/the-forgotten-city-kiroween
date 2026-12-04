/* game.js · MH-LABYRINTH: the rules, the player, the echoes, and the loop.
 *
 *  Four spatial discoveries on one route:
 *   1  the curtain echo in the F1 gallery: your reflection hides behind a masking curtain, walks two steps on its own and pushes the glass-side drape; then the real east drape sweeps aside
 *   2  the lagging mirror shows a delayed copy of your real movement; a plinth records it; the echo holds the crank, the shutter lifts
 *   3  the gilded mirror on wheels: turn it and slide it so the reflected span lands on the real landing (not the decoy)
 *   4  record the turning and holding; the echo keeps the mirror held while you walk the span and find the real exit
 *  Input is in-game only (keys, pointer). No camera or microphone. Fixed 60 Hz simulation; render is separate. */
(function () {
'use strict';
var T = THREE, MH = window.MH, W = MH.world, K = W.K, DT = 1 / 60, DEG = Math.PI / 180;
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function wrapPi(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function $(id) { return document.getElementById(id); }
var SHUT_PASS = .86;      // the shutter is passable (collider off) above this opening
var EMBED = /[?&]embed=1/.test(location.search || ''), QA = EMBED && /[?&]qa=1/.test(location.search || '');   // inside The Forgotten City (city-final/index.html)
function toCity(msg) { if (!EMBED) return; try { window.parent.postMessage(msg, '*'); } catch (_) {} }
function distSeg(px, pz, ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0; return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); }

/* ───────── renderer, scene, camera ───────── */
var canvas = $('c'), renderer;
try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('fatal').style.display = 'flex'; throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
MH.rtType = (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')) ? T.HalfFloatType : T.UnsignedByteType;
var scene = new T.Scene(); scene.background = new T.Color(0x070306); scene.fog = new T.FogExp2(0x0a0508, .026);
var camera = new T.PerspectiveCamera(72, 1, .08, 190); camera.rotation.order = 'YXZ'; camera.layers.set(0);
function resize() { var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.3 ? 84 : 72; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize);

/* environment for brass and glass: a warm room with bright bulbs, cooler fill */
(function () {
  var es = new T.Scene(), c = MH.cnv(4, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#2a1018'); gr.addColorStop(.5, '#7a4a3a'); gr.addColorStop(.72, '#d89a5a'); gr.addColorStop(1, '#241018'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; es.add(new T.Mesh(new T.SphereGeometry(30, 24, 12), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
  for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283, m = new T.Mesh(new T.BoxGeometry(1.6, .8, 1.6), new T.MeshBasicMaterial({ color: new T.Color().setRGB(5, 3.3, 1.5) })); m.position.set(Math.cos(a) * 16, 14, Math.sin(a) * 16); es.add(m); }
  var cool = new T.Mesh(new T.BoxGeometry(9, 4.5, 9), new T.MeshBasicMaterial({ color: new T.Color().setRGB(.7, 1.2, 2.2) })); cool.position.set(-22, 6, -6); es.add(cool);
  var pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .025).texture; pm.dispose();
})();
W.initMaterials(renderer);
W.buildAll(scene);
var wheeled = W.makeWheeled(scene), source = W.makeSource(scene, K.srcLen), bridge = W.makeBridge(scene);
var plinths = { A: W.props.plinthA, B: W.props.plinthB }, crank = W.props.crank, shutter = W.props.shutter;

/* lights: a small pool that follows the nearest lamps (cheap, no popping) */
scene.add(new T.HemisphereLight(0x9a86a8, 0x2a1a22, .5));
var pool = []; for (var li = 0; li < 5; li++) { var pl = new T.PointLight(0xffb468, 34, 15, 2); scene.add(pl); pool.push(pl); }
/* avatars: the player's body exists only in glass (layer 2); a delayed copy for the lagging mirror (layer 3); ghosts are real (layer 0) */
var bodyAv = MH.avatar(); bodyAv.setLayer(2); scene.add(bodyAv.group);
var lagAv = MH.avatar(); lagAv.setLayer(3); scene.add(lagAv.group); lagAv.group.visible = false;
var echoAv = MH.avatar({ ghost: true, color: 0xffe2a0, opacity: .7 }); echoAv.setLayer(0); scene.add(echoAv.group); echoAv.group.visible = false;
var curAv = MH.avatar(); curAv.setLayer(2); scene.add(curAv.group); curAv.group.visible = false;      // the reflection that keeps walking (glass only)
/* KIOSK-LIVE-NIGHT-04 · WRONG DOOR: a striped-hat performer (real, layer 0, so the glass shows it too) */
var perfAv = MH.avatar(); perfAv.setLayer(0); scene.add(perfAv.group); perfAv.group.visible = false;
(function () { var c = MH.cnv(64, 64), q = c.getContext('2d'); for (var i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#f4ece0' : '#c4202c'; q.fillRect(0, i * 8, 64, 8); }
  var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; var hat = new T.Mesh(new T.CylinderGeometry(.14, .145, .34, 18), new T.MeshStandardMaterial({ map: tx, roughness: .6 })); hat.position.y = 1.86;
  var brim = new T.Mesh(new T.CylinderGeometry(.24, .24, .025, 20), new T.MeshStandardMaterial({ color: 0xc4202c, roughness: .6 })); brim.position.y = 1.7; perfAv.group.add(hat); perfAv.group.add(brim); })();
var stepAv = MH.avatar({ ghost: true, color: 0xcfe8ff, opacity: .75 }); stepAv.setLayer(0); scene.add(stepAv.group); stepAv.group.visible = false;
var ringGeo = new T.RingGeometry(.35, .5, 28), ringMat = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
var stepRing = new T.Mesh(ringGeo, ringMat); stepRing.rotation.x = -Math.PI / 2; scene.add(stepRing);
var trailGeo = new T.BufferGeometry(); trailGeo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(300 * 3), 3));
var trail = new T.Points(trailGeo, new T.PointsMaterial({ color: 0xffe2a0, size: .12, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, map: W.mats.sparkTex })); trail.frustumCulled = false; scene.add(trail);

/* ───────── shared event state (small, JSON-safe, reusable later) ───────── */
var S, EV = MH.events = { log: [], counts: {}, listeners: [], emit: function (type, data) { var e = { t: S ? +S.t.toFixed(2) : 0, type: type, data: data || null }; this.log.push(e); if (this.log.length > 160) this.log.shift(); this.counts[type] = (this.counts[type] || 0) + 1; for (var i = 0; i < this.listeners.length; i++) try { this.listeners[i](e); } catch (_) {} }, on: function (f) { this.listeners.push(f); } };
function freshState() {
  return {
    discoveries: { falseBranch: { sidestepped: false, bumps: 0, trueBranchEntered: false, nookVisited: false }, echoMirrorNoticed: false, shutterOpened: false, curtainEcho: { armed: false, vanished: false, steps: 0, contact: false, sweeping: false, open: false }, bridgeAligned: { real: false, decoy: false }, bridgeCrossed: false, decoyCrossed: false, exitReached: false },
    recorder: { A: { status: 'empty', duration: 0, path: 0, holdSeconds: 0, replays: 0 }, B: { status: 'empty', duration: 0, path: 0, holdSeconds: 0, replays: 0 } },
    shutter: { open: 0, heldBy: null }, crank: { heldBy: null },
    mirror: { x: K.track.rest, theta: 28, holder: null, landing: null, alignSeconds: 0 },
    bridge: { active: false, solid: false, landing: null, heldBy: null, firstStepShown: false },
    progress: { t1: 'open', t2: 'open', t3: 'open', t4: 'open' },        // per trick: open | solved | skipped | practice
    done: false
  };
}
MH.state = freshState();

/* ───────── game state ───────── */
var RING = 900;
/* ?practice=2|3|4 starts at that trick with the earlier ones already behind you (marked 'practice', never 'solved') */
var PRACTICE = (function () { var m = /[?&]practice=(\d)/.exec(location.search || ''), n = m ? +m[1] : 0; return n >= 2 && n <= 4 ? n : 0; })();
var PRACTICE_AT = { 2: { x: 32.6, z: 51.4, yaw: 0 }, 3: { x: 24.5, z: 33.0, yaw: 1.11 }, 4: { x: 24.5, z: 33.0, yaw: 1.11 } };
var ALIGN = { x: 18.61, th: 5 * DEG };      // a resting pose whose span meets the real landing; used only after a skip (or practice=4)
function applyPassed(n, instant) {          // the effect of a trick being behind you, without marking it solved
  if (n === 1) { S.ce.skipped = true; S.ce.sweeping = true; if (instant) { S.ce.s = 1; S.ce.open = true; } }
  if (n === 2) { S.shutter.skip = true; if (instant) S.shutter.open = 1; }
  if (n === 3 || n === 4) { S.mirror.rest = ALIGN.x; S.mirror.th0 = ALIGN.th; if (instant) { S.mirror.x = ALIGN.x; S.mirror.th = ALIGN.th; } setLatch(false, 'skip'); }
  if (n === 4) S.spanLock = true;
}
function newGame() {
  S = {
    t: 0, tick: 0, p: { x: K.start.x, z: K.start.z, yaw: Math.PI, pitch: .02, ph: 0, amp: 0, moving: false },
    keys: {}, ptr: { hold: false, target: null, look: false, dragX: 0, id: null }, hold: false, grip: null, ct: 0, cs: 0,
    ring: [], intro: { t: 0, active: true }, nav: null, toast: { text: '', t: 0 }, hintFx: 0,
    rec: null, saved: { A: null, B: null }, echo: null, mirror: { x: K.track.rest, rest: K.track.rest, th: 28 * DEG, th0: 28 * DEG, holder: null, lastHold: 0, align: 0 },
    shutter: { open: 0, grace: 0 }, bridgeT: 0, bridge: { active: false, landing: null, B: { x: 0, z: 0 }, T: { x: 0, z: 0 }, dir: { x: 0, z: -1 }, len: 8, lastHolder: 0 }, step: null,
    latch: false, modal: false, spanLock: false,
    tp: { t1: { inside: false, tries: 0 }, t2: { side: 0, crankHeld: false, echoCrank: false, wasCrank: false, tries: 0 }, t3: { wasGrip: false, sess: null, turned: false, slid: false, near: false, lastLand: null, tries: 0 }, t4: { heldReal: 0, echoMirror: false, tries: 0, fell: false } },
    ce: { seen: 0, hideT: 0, ghost: null, s: 0, sweeping: false, open: false }, strafe: 0, falseSeen: 0, fade: 0, fadeTarget: 0, respawn: null, done: false, bumpCool: 0, nook: false, trueBranch: false, lagNoticed: 0, lagMoved: 0
  };
  MH.state = freshState(); EV.log.length = 0; EV.counts = {};
  var st0 = PRACTICE ? PRACTICE_AT[PRACTICE] : { x: K.start.x, z: K.start.z, yaw: Math.PI };
  S.start = { x: st0.x, z: st0.z }; S.p.x = st0.x; S.p.z = st0.z; S.p.yaw = st0.yaw;
  if (PRACTICE) { S.intro.active = false; for (var pn = 1; pn < PRACTICE; pn++) { MH.state.progress['t' + pn] = 'practice'; applyPassed(pn, true); } EV.emit('practice.start', { trick: PRACTICE }); }
  $('end').className = ''; $('recBox').className = ''; wheeledPose(); bridge.group.visible = false; curAv.group.visible = false; bodyAv.group.visible = true; if (W.props.drape) W.props.drape.set(0); echoAv.group.visible = false; stepAv.group.visible = false; lagAv.group.visible = false;
}
function toast(text, secs) { S.toast.text = text; S.toast.t = secs || 2.4; }

/* ───────── input ───────── */
var GAME_KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyE: 1, KeyR: 1 };
window.addEventListener('keydown', function (e) {
  if (e.code === 'Escape') { if (S.modal) closeSkip(); else if (GD.panel) closeShow(); return; }
  if (e.target && e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;  // focused buttons keep Space and Enter for themselves
  if (S.modal) { if (GAME_KEYS[e.code]) e.preventDefault(); return; }                                      // the skip question is open: the world waits
  if (GAME_KEYS[e.code]) e.preventDefault();
  if (e.repeat) return; S.keys[e.code] = true;
  if (S.done) { if (e.code === 'Enter' || e.code === 'Space') { if (EMBED) $('again').click(); else restart(); } return; }
  if (e.code === 'KeyR') toggleRecord();
  else if (e.code === 'Space') startReplay();
  else if (e.code === 'KeyE') pressE();            // auto-repeat is ignored above
});
window.addEventListener('keyup', function (e) { S.keys[e.code] = false; });
window.addEventListener('blur', function () { S.keys = {}; S.ptr.hold = false; S.ptr.look = false; setLatch(false, 'blur'); });
var ray = new T.Raycaster(), v2 = new T.Vector2();
function holdMeshes() { return [crank.hit, wheeled.hit]; }
canvas.addEventListener('pointerdown', function (e) {
  if (S.done || S.modal) return; try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  S.ptr.id = e.pointerId; S.ptr.x = e.clientX; S.ptr.y = e.clientY;
  v2.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); camera.updateMatrixWorld(); ray.setFromCamera(v2, camera);
  var hit = ray.intersectObjects(holdMeshes(), false)[0];
  if (hit && reach(hit.object.userData.hold)) { S.ptr.hold = true; S.ptr.target = hit.object.userData.hold; S.intro.active = false; }
  else { S.ptr.look = true; S.intro.active = false; }
});
canvas.addEventListener('pointermove', function (e) {
  if (S.ptr.id !== e.pointerId) return; var dx = e.clientX - S.ptr.x, dy = e.clientY - S.ptr.y; S.ptr.x = e.clientX; S.ptr.y = e.clientY;
  if (S.ptr.look) { S.p.yaw -= dx * .0042; S.p.pitch = clamp(S.p.pitch - dy * .0042, -1.2, 1.2); }
  else if (S.ptr.hold) S.ptr.dragX += dx;
});
function endPtr(e) { if (S.ptr.id === e.pointerId) { S.ptr.hold = false; S.ptr.look = false; S.ptr.target = null; S.ptr.id = null; } }
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
$('restartBtn').addEventListener('click', restart); $('again').addEventListener('click', function () { if (EMBED) toCity({ type: 'mirror-done', progress: JSON.parse(JSON.stringify(MH.state.progress)), seconds: +S.t.toFixed(1) }); else restart(); });
$('btnRec').addEventListener('mousedown', function (e) { e.preventDefault(); }); $('btnRec').addEventListener('click', function () { if (S.rec) toggleRecord(); else if (nearPlinth() && S.saved[nearPlinth()] && !S.echo) startReplay(); else toggleRecord(); });
$('btnRec2').addEventListener('mousedown', function (e) { e.preventDefault(); }); $('btnRec2').addEventListener('click', function () { toggleRecord(); });

/* ───────── collision ───────── */
function bridgeWalk(x, z) { return S.bridge.active && MH.state.bridge.solid && distSeg(x, z, S.bridge.B.x, S.bridge.B.z, S.bridge.T.x, S.bridge.T.z) <= .9; }
function mirrorObb(x, z) {              // distance from a point to the wheeled mirror's footprint (<= 0 means inside)
  var m = S.mirror, c = Math.cos(m.th), s = Math.sin(m.th), dx = x - m.x, dz = z - K.track.z, u = dx * c + dz * s, v = -dx * s + dz * c, hu = 1.7, hv = .55;
  var qu = clamp(u, -hu, hu), qv = clamp(v, -hv, hv), d = Math.hypot(u - qu, v - qv);
  return { d: d, qx: m.x + qu * c - qv * s, qz: K.track.z + qu * s + qv * c };
}
function canStand(x, z) {
  var R = .3, cx = Math.floor(x / W.C), cz = Math.floor(z / W.C), dr, dc, i;
  for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) {
    var t = W.cellType(cx + dc, cz + dr); if (t === 1) continue;
    if (t === 2 && bridgeWalk(x, z)) continue;
    var x0 = (cx + dc) * W.C, z0 = (cz + dr) * W.C, qx = clamp(x, x0, x0 + W.C), qz = clamp(z, z0, z0 + W.C);
    if ((x - qx) * (x - qx) + (z - qz) * (z - qz) < R * R) return false;
  }
  for (i = 0; i < W.colliders.length; i++) {
    var b = W.colliders[i]; if (b.dyn === 'shutter' && S.shutter.open > SHUT_PASS) continue; if (b.dyn === 'drape' && S.ce.open) continue;
    var qx2 = clamp(x, b.x0, b.x1), qz2 = clamp(z, b.z0, b.z1); if ((x - qx2) * (x - qx2) + (z - qz2) * (z - qz2) < R * R) return false;
  }
  if (mirrorObb(x, z).d < R) return false;
  return true;
}

/* ───────── helpers: what is in reach ───────── */
function reach(kind) {
  var p = S.p;
  if (kind === 'crank') return Math.hypot(p.x - crank.x, p.z - crank.z) < 1.9;
  if (kind === 'mirror') return mirrorObb(p.x, p.z).d < 1.5;
  return false;
}
function nearPlinth() { var p = S.p; for (var k in plinths) if (Math.hypot(p.x - plinths[k].x, p.z - plinths[k].z) < 2.5) return k; return null; }
function gripTargetNow() {
  if (S.ptr.hold && S.ptr.target && reach(S.ptr.target)) return S.ptr.target;
  if (S.latch && reach('mirror')) return 'mirror';                 // the frame: tap E to take it, tap E again to let go
  if (S.keys.KeyE && reach('crank')) return 'crank';               // the crank: hold E
  return null;
}
function setLatch(on, why) { if (!S || S.latch === on) return; S.latch = on; EV.emit(on ? 'mirror.latch' : 'mirror.unlatch', { why: why }); }
function pressE() {
  if (S.done || S.modal) return; S.intro.active = false;
  if (S.latch) { setLatch(false, 'key'); return; }
  var dm = reach('mirror') ? mirrorObb(S.p.x, S.p.z).d : 99, dc = reach('crank') ? Math.hypot(S.p.x - crank.x, S.p.z - crank.z) : 99;
  if (dm < 99 && dm <= dc) setLatch(true, 'key');
}

/* ───────── recorder and echo ───────── */
function toggleRecord() {
  if (S.rec) { stopRecord(); return; }
  if (S.echo) { toast('Wait for the echo to finish.', 2); return; }
  var k = nearPlinth(); if (!k) return;
  S.rec = { slot: k, s: [], t0: S.t, path: 0, hold: 0, hc: 0, hm: 0, hr: 0, lx: S.p.x, lz: S.p.z };
  MH.state.recorder[k].status = 'recording'; EV.emit('recording.start', { slot: k });
}
function stopRecord() {
  var r = S.rec; if (!r) return; S.rec = null;
  var dur = r.s.length * DT;
  if (dur < 2 || r.path < 3.5) { MH.state.recorder[r.slot].status = S.saved[r.slot] ? 'saved' : 'empty'; toast('The echo only stood still. Walk somewhere first.', 3); EV.emit('recording.rejected', { slot: r.slot, duration: +dur.toFixed(2), path: +r.path.toFixed(2) }); return; }
  var hc = r.hc * DT, hm = r.hm * DT, hr = r.hr * DT;
  var kind = r.slot === 'A' ? (hc >= .5 ? 'crank' : 'walk') : (hm < .5 ? 'walk' : (hr >= .4 ? 'span' : 'grip'));   // walk = footsteps only
  S.saved[r.slot] = { slot: r.slot, s: r.s, dur: dur, path: r.path, hold: r.hold * DT, holdCrank: hc, holdMirror: hm, holdReal: hr, kind: kind };
  var st = MH.state.recorder[r.slot]; st.status = 'saved'; st.duration = +dur.toFixed(2); st.path = +r.path.toFixed(2); st.holdSeconds = +(r.hold * DT).toFixed(2);
  st.kind = kind; toast(kind === 'walk' ? 'Echo saved. It only walks.' : 'Echo saved.', 2); EV.emit('recording.saved', { slot: r.slot, duration: st.duration, path: st.path, holdSeconds: st.holdSeconds, holdCrank: +hc.toFixed(2), holdMirror: +hm.toFixed(2), holdReal: +hr.toFixed(2), kind: kind, samples: r.s.length });
}
function startReplay() {
  if (S.rec || S.echo) return; var k = nearPlinth(); if (!k || !S.saved[k]) return;
  S.echo = { slot: k, i: 0, touched: { crank: false, mirror: false }, on: true }; MH.state.recorder[k].status = 'replaying'; MH.state.recorder[k].replays++;
  EV.emit('replay.start', { slot: k });
}
function sampleAt(rec, i) { return rec.s[Math.min(i, rec.s.length - 1)]; }       // [t, x, z, yaw, hold, ct, cs]

/* ───────── the simulation tick ───────── */
function tick() {
  var p = S.p, k = S.keys, i;
  S.t += DT; S.tick++;
  perfTick();
  if (S.done) return;
  var rawMove = !!(k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight || S.ptr.look || S.ptr.hold);
  var virt = null;
  if (S.nav && !rawMove) virt = navStep();
  /* intro: the first seconds look out at the rail and the cart, then the view turns inward by itself */
  if (S.intro.active) { S.intro.t += DT; if (rawMove || k.KeyE) S.intro.active = false; else if (S.intro.t > 1.9) { p.yaw += wrapPi(0 - p.yaw) * Math.min(1, DT * 2.2); if (Math.abs(wrapPi(p.yaw)) < .03) S.intro.active = false; } }
  /* grip: a hand on the crank or on the mirror frame; the body stays put */
  if (S.latch && !reach('mirror')) setLatch(false, 'reach');
  var tgt = gripTargetNow(); S.hold = !!(k.KeyE || S.ptr.hold || S.latch); S.grip = tgt;
  S.ct = 0; S.cs = 0;
  if (tgt === 'mirror') {
    S.ct = clamp((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0) + clamp(S.ptr.dragX * .06, -1, 1), -1, 1); S.cs = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0); S.ptr.dragX = 0;   // ← / → turn, A / D slide
  } else S.ptr.dragX = 0;
  var forward = 0, strafe = 0, turn = 0;
  if (!tgt) { forward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0); turn = (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0); if (virt) { forward = virt.f; turn = virt.t; } }
  p.yaw += turn * 2.1 * DT;
  var sp = 2.3, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), mx = fx * forward + rx * strafe, mz = fz * forward + rz * strafe, ml = Math.hypot(mx, mz);
  p.moving = false;
  if (ml > 0) { mx = mx / ml * sp * DT; mz = mz / ml * sp * DT; var nx = p.x + mx, nz = p.z + mz; if (canStand(nx, p.z)) { p.x = nx; p.moving = true; } if (canStand(p.x, nz)) { p.z = nz; p.moving = true; } else if (S.bumpCool <= 0) {} }
  p.amp += ((p.moving ? 1 : 0) - p.amp) * .2; if (p.moving) p.ph += DT * 8.6;
  if (S.bumpCool > 0) S.bumpCool -= DT;
  /* a ring of the player's real samples (position, view, hold) feeds the lagging mirror and the recorder */
  var sample = [+S.t.toFixed(3), +p.x.toFixed(3), +p.z.toFixed(3), +p.yaw.toFixed(3), S.hold && tgt ? 1 : 0, +S.ct.toFixed(3), +S.cs.toFixed(3)];
  S.ring.push(sample); if (S.ring.length > RING) S.ring.shift();
  if (S.rec) {
    S.rec.s.push(sample); var d = Math.hypot(p.x - S.rec.lx, p.z - S.rec.lz); S.rec.path += d; S.rec.lx = p.x; S.rec.lz = p.z; if (sample[4]) S.rec.hold++;
    if (tgt === 'crank') S.rec.hc++; if (tgt === 'mirror') { S.rec.hm++; if (MH.state.mirror.landing === 'real') S.rec.hr++; }      // what the hands did, for the hints
    if (S.rec.s.length >= 60 * 40) stopRecord();
  }
  /* the echo: replays the recorded samples, hold and controls included */
  var echoHolds = { crank: false, mirror: false }, echoCt = 0, echoCs = 0;
  if (S.echo) {
    var rec = S.saved[S.echo.slot], sm = sampleAt(rec, S.echo.i); S.echo.x = sm[1]; S.echo.z = sm[2]; S.echo.yaw = sm[3]; S.echo.hold = sm[4];
    var prev = sampleAt(rec, Math.max(0, S.echo.i - 1)); S.echo.moving = Math.hypot(sm[1] - prev[1], sm[2] - prev[2]) > .001;
    if (sm[4]) {
      if (Math.hypot(sm[1] - crank.x, sm[2] - crank.z) < 1.9) { echoHolds.crank = true; S.echo.touched.crank = true; }
      var om = mirrorObb(sm[1], sm[2]); if (om.d < 1.5) { echoHolds.mirror = true; echoCt = sm[5]; echoCs = sm[6]; S.echo.touched.mirror = true; }
    }
    S.echo.i++;
    if (S.echo.i >= rec.s.length) { var tc = S.echo.touched; MH.state.recorder[S.echo.slot].status = 'saved'; EV.emit('replay.end', { slot: S.echo.slot, touchedCrank: tc.crank, touchedMirror: tc.mirror }); guideReplayEnd(S.echo.slot, tc); if (!tc.crank && !tc.mirror) toast('Nothing answered the echo.', 3); S.echo = null; }
  }
  /* crank and shutter */
  var crankBy = tgt === 'crank' ? 'player' : (echoHolds.crank ? 'echo' : null);
  MH.state.crank.heldBy = crankBy; if (crankBy) { crank.wheel.rotation.x += DT * 3.2; S.shutter.grace = 2.0; } else S.shutter.grace = Math.max(0, S.shutter.grace - DT);
  var inGate = Math.abs(p.x - shutter.x) < 1.5 && Math.abs(p.z - shutter.z) < 1.4;
  /* only a real crank hold (player or echo, then its grace) or an explicit Skip/practice opens the shutter. Standing in the doorway
   * merely holds an already passable shutter open (same threshold as its collider); a closed or barely ajar one never starts from proximity. */
  var holdInGate = inGate && S.shutter.open > SHUT_PASS;
  var wantOpen = S.shutter.grace > 0 || holdInGate || !!S.shutter.skip;
  S.shutter.open += ((wantOpen ? 1 : 0) - S.shutter.open) * Math.min(1, DT * 1.9); if (Math.abs((wantOpen ? 1 : 0) - S.shutter.open) < .002) S.shutter.open = wantOpen ? 1 : 0;
  MH.state.shutter.open = +S.shutter.open.toFixed(3); MH.state.shutter.heldBy = crankBy;
  if (S.shutter.open > .5 && !MH.state.discoveries.shutterOpened) { MH.state.discoveries.shutterOpened = true; EV.emit('shutter.opened', { heldBy: crankBy }); }
  /* the wheeled mirror: governor pulls it back to rest unless somebody holds it */
  var M = S.mirror, holderP = tgt === 'mirror', holderE = echoHolds.mirror;
  M.holder = holderP ? 'player' : (holderE ? 'echo' : null);
  if (M.holder) {
    var ct = clamp((holderP ? S.ct : 0) + (holderE ? echoCt : 0), -1, 1), cs = clamp((holderP ? S.cs : 0) + (holderE ? echoCs : 0), -1, 1);
    var mx0 = M.x; M.th = clamp(M.th + ct * .72 * DT, -40 * DEG, 40 * DEG); M.x = clamp(M.x + cs * 1.7 * DT, K.track.x0, K.track.x1); M.lastHold = S.t;
    if (holderP && M.x !== mx0 && canStand(p.x + (M.x - mx0), p.z)) p.x += M.x - mx0;      // your hands stay on the rolling frame
  } else {
    var dth = M.th0 - M.th; M.th += Math.sign(dth) * Math.min(Math.abs(dth), .9 * DT); var dx = M.rest - M.x; M.x += Math.sign(dx) * Math.min(Math.abs(dx), 1.5 * DT);
  }
  /* an echo or the mirror's turning must never trap the player inside the frame */
  var om2 = mirrorObb(p.x, p.z); if (om2.d < .3) { var ux = p.x - om2.qx, uz = p.z - om2.qz, ul = Math.hypot(ux, uz) || 1; var px = om2.qx + ux / ul * .32, pz = om2.qz + uz / ul * .32; if (canStandNoMirror(px, pz)) { p.x = px; p.z = pz; } }
  /* where does the reflected span end? */
  var s2 = Math.sin(2 * M.th), c2 = Math.cos(2 * M.th), tipx = M.x + K.srcLen * s2, tipz = K.track.z - K.srcLen * c2, land = null;
  if (tipz <= K.landing.zMax && tipz >= K.landing.zMin) { if (tipx >= K.landing.real.x0 && tipx <= K.landing.real.x1) land = 'real'; else if (tipx >= K.landing.decoy.x0 && tipx <= K.landing.decoy.x1) land = 'decoy'; }
  if (land && (M.holder || S.spanLock)) M.align += DT; else M.align = Math.max(0, M.align - 2 * DT);
  var b = S.bridge;
  if (!b.active && M.align >= .45 && land) {
    b.active = true; b.landing = land; b.lastHolder = S.t; S.bridgeT = 0; S.step = { t: 0 }; MH.state.discoveries.bridgeAligned[land] = true;
    S.tp.t3.lastLand = land; if (land === 'real') solve(3);
    EV.emit('bridge.aligned', { landing: land, mirrorX: +M.x.toFixed(2), thetaDeg: +(M.th / DEG).toFixed(1), heldBy: M.holder });
  }
  if (b.active) {
    if (M.holder) b.lastHolder = S.t;
    var still = land === b.landing && (S.spanLock || (S.t - b.lastHolder) < .6);
    if (!still) {
      var wasOn = onBridgeWalk(p.x, p.z), lnd = b.landing;
      b.active = false; S.step = null; EV.emit('bridge.released', { landing: lnd }); guideRelease(lnd);
      if (wasOn) {                                           // nobody is hurt: the glass lets go and you are set down on solid floor
        var rng2 = lnd === 'real' ? K.landing.real : K.landing.decoy, nearSide = Math.abs(p.z - 26) < Math.abs(p.z - 20);
        S.respawn = nearSide ? { x: clamp(p.x, 7, 25), z: 29.4 } : { x: clamp(p.x, rng2.x0, rng2.x1), z: 18.9 }; S.fadeTarget = 1; toast('The glass let go. Back on solid floor.', 3); EV.emit('bridge.returned', { side: nearSide ? 'near' : 'far' });
      }
    } else {
      b.B.x = M.x; b.B.z = K.track.z; b.dir.x = s2; b.dir.z = -c2; b.len = (K.track.z - K.landing.zLand) / Math.max(.6, c2); b.T.x = M.x + s2 * b.len; b.T.z = K.landing.zLand;
      S.bridgeT = Math.min(1, S.bridgeT + DT / 1.7);
    }
  } else S.bridgeT = Math.max(0, S.bridgeT - DT * 3);
  MH.state.bridge.active = b.active; MH.state.bridge.solid = b.active && S.bridgeT >= .88; MH.state.bridge.landing = b.active ? b.landing : null; MH.state.bridge.heldBy = b.active ? M.holder : null;
  MH.state.mirror.x = +M.x.toFixed(2); MH.state.mirror.theta = +(M.th / DEG).toFixed(1); MH.state.mirror.holder = M.holder; MH.state.mirror.landing = land; MH.state.mirror.alignSeconds = +M.align.toFixed(2);
  if (b.active && MH.state.bridge.solid && onBridgeWalk(p.x, p.z) && !MH.state.discoveries.bridgeCrossed && b.landing === 'real' && p.z < 22) { MH.state.discoveries.bridgeCrossed = true; EV.emit('bridge.crossed', { landing: 'real' }); solve(4); }
  if (b.active && MH.state.bridge.solid && b.landing === 'decoy' && p.z < 20 && p.x < 11 && !MH.state.discoveries.decoyCrossed) { MH.state.discoveries.decoyCrossed = true; EV.emit('bridge.decoyCrossed', {}); }
  /* a fade to black that returns the player gently when a span lets go */
  if (S.fadeTarget === 1) { S.fade = Math.min(1, S.fade + DT * 4); if (S.fade >= 1) { if (S.respawn) { p.x = S.respawn.x; p.z = S.respawn.z; S.respawn = null; } S.fadeTarget = 0; } } else S.fade = Math.max(0, S.fade - DT * 2.5);
  /* bumps: glass is harmless; the false doorway is only paint of the past */
  if (!p.moving && forward > 0 && S.bumpCool <= 0) {
    var fm = K.f1Mirror;
    if (p.z < fm.z + .75 && p.x > fm.x - fm.w / 2 && p.x < fm.x + fm.w / 2 && p.z > fm.z) {
      var pl1 = plByid('F1'); pl1.bump((p.x - (fm.x - fm.w / 2)) / fm.w, .5); toast('Only glass.', 2); S.bumpCool = 1.2; MH.state.discoveries.falseBranch.bumps++; EV.emit('falseBranch.bump', { x: +p.x.toFixed(2) });
    }
  }
  /* discoveries by movement: sidestepping before the false doorway, the true branch, the nook, the lagging mirror */
  var inF1 = W.areaAt(p.x, p.z) === 'f1', lateral = strafe * DT * sp;
  if (inF1 && Math.abs(wrapPi(p.yaw - 0)) < .7 && p.z < 70) { S.strafe += Math.abs(lateral); if (S.strafe > 1.4 && !MH.state.discoveries.falseBranch.sidestepped) { MH.state.discoveries.falseBranch.sidestepped = true; EV.emit('falseBranch.sidestepped', {}); } }
  if (p.x > 28 && p.z > 64 && p.z < 68 && !MH.state.discoveries.falseBranch.trueBranchEntered) { MH.state.discoveries.falseBranch.trueBranchEntered = true; EV.emit('trueBranch.entered', {}); }
  if (p.x < 11 && p.z > 66 && p.z < 74 && !MH.state.discoveries.falseBranch.nookVisited) { MH.state.discoveries.falseBranch.nookVisited = true; EV.emit('nook.visited', {}); }
  if (W.areaAt(p.x, p.z) === 'e1' && p.x < 34 && p.z > 38 && p.z < 50) { if (p.moving) S.lagMoved += DT; if (S.lagMoved > 2.5 && !MH.state.discoveries.echoMirrorNoticed) { MH.state.discoveries.echoMirrorNoticed = true; EV.emit('echoMirror.noticed', {}); } }
  /* the only way out is on foot */
  if (p.z < W.exitZ && Math.abs(p.x - K.exit.x) < 1.3 && !S.done) { S.done = true; MH.state.done = true; MH.state.discoveries.exitReached = true; EV.emit('exit.reached', { seconds: +S.t.toFixed(1) }); toCity({ type: 'mirror-done', progress: JSON.parse(JSON.stringify(MH.state.progress)), seconds: +S.t.toFixed(1) }); $('end').className = 'on'; }
  if (S.toast.t > 0) S.toast.t -= DT;
  if (S.step) S.step.t += DT;
  curtainTick();
  guideTick(tgt);
  hintTick();
}
/* ───────── CURTAIN-ECHO-F1 ─────────
 * 1 arm      you have watched your own reflection while moving along the F1 glass (>= .9 s, facing it, outside the masking curtain's shadow)
 * 2 vanish   you stand where the masking curtain hides your reflection (Z box, >= .3 s)
 * 3 echo     the reflection (glass only) walks two steps on its own toward the glass-side drape, the arms come up and touch it
 * 4 contact  only now the real east drape sweeps aside (1.8 s); once swept (s >= .85) the exit collider is removed. Stays open until Restart. */
var CE = { Z: { x0: 23.85, x1: 24.95, z0: 64.6, z1: 70.4 }, DUR: 2.2, SWEEP: 1.8, TARGET: { x: 27.43, z: 67.0 } };
function curtainTick() {
  var p = S.p, ce = S.ce, D = MH.state.discoveries.curtainEcho, mk = K.mask;
  var facing = Math.abs(wrapPi(p.yaw)) < 1.25, area = W.areaAt(p.x, p.z);
  var shadow = p.x > mk.x0 + .1 && p.x < mk.x1 - .1;
  if (!D.armed && area === 'f1' && facing && p.moving && !shadow && p.z > 63.2 && p.z < 73.6 && p.x > 15.2 && p.x < 26.9) { ce.seen += DT; if (ce.seen >= .9) { D.armed = true; EV.emit('curtainEcho.armed', { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }); } }
  var inZ = p.x >= CE.Z.x0 && p.x <= CE.Z.x1 && p.z >= CE.Z.z0 && p.z <= CE.Z.z1 && facing;
  if (D.armed && !ce.ghost && !D.open && !ce.skipped) {
    if (inZ) { ce.hideT += DT; if (ce.hideT >= .3) {
      ce.ghost = { t: 0, x0: p.x, z0: p.z, x: p.x, z: p.z, yaw: Math.atan2(-(CE.TARGET.x - p.x), -(CE.TARGET.z - p.z)), ph: 0, reach: 0, steps: 0, contact: false, gone: false };
      D.vanished = true; EV.emit('curtainEcho.vanished', { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }); } }
    else ce.hideT = 0;
  }
  var g = ce.ghost;
  if (g && !g.gone) {
    g.t += DT; var f = Math.min(1, g.t / CE.DUR), e = f * f * (3 - 2 * f) * .35 + f * .65;
    g.x = g.x0 + (CE.TARGET.x - g.x0) * e; g.z = g.z0 + (CE.TARGET.z - g.z0) * e; g.ph = f * Math.PI * 2; g.reach = Math.max(0, Math.min(1, (f - .78) / .22));
    var st = f >= 1 ? 2 : f >= .5 ? 1 : 0; while (g.steps < st) { g.steps++; D.steps = g.steps; EV.emit('curtainEcho.step', { n: g.steps, x: +g.x.toFixed(2), z: +g.z.toFixed(2) }); }
    if (f >= 1 && !g.contact) { g.contact = true; D.contact = true; D.sweeping = true; ce.sweeping = true; EV.emit('curtainEcho.contact', { x: +g.x.toFixed(2), z: +g.z.toFixed(2) }); }
    if (g.t > CE.DUR + 1.1) g.gone = true;
  }
  if (ce.sweeping && ce.s < 1) {
    ce.s = Math.min(1, ce.s + DT / CE.SWEEP);
    if (!ce.open && ce.s >= .85) { ce.open = true; if (ce.skipped) EV.emit('curtainEcho.openedBySkip', {}); else { D.open = true; D.sweeping = false; EV.emit('curtainEcho.open', {}); solve(1); } }
  }
}
function canStandNoMirror(x, z) { var R = .3, cx = Math.floor(x / W.C), cz = Math.floor(z / W.C), dr, dc; for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) { var t = W.cellType(cx + dc, cz + dr); if (t === 1) continue; if (t === 2 && bridgeWalk(x, z)) continue; var x0 = (cx + dc) * W.C, z0 = (cz + dr) * W.C, qx = clamp(x, x0, x0 + W.C), qz = clamp(z, z0, z0 + W.C); if ((x - qx) * (x - qx) + (z - qz) * (z - qz) < R * R) return false; } return true; }
function onBridgeWalk(x, z) { var b = S.bridge; if (!b.active) return false; return distSeg(x, z, b.B.x, b.B.z, b.T.x, b.T.z) <= .95 && z < 25.8 && z > 20.2; }
function plByid(id) { for (var i = 0; i < W.planars.length; i++) if (W.planars[i].id === id) return W.planars[i]; }

/* ───────── QA navigation: key presses in disguise, never a teleport. A* over the cell grid, same collision, same speed. ───────── */
function cellOpen(c, r) { var t = W.cellType(c, r); if (t === 1) { if (c === 14 && r === 33 && !S.ce.open) return false; if (c === 16 && r === 17 && S.shutter.open < .9) return false; return !(r === 46); } return false; }
function navPath(sx, sz, gx, gz) {
  var c0 = Math.floor(sx / W.C), r0 = Math.floor(sz / W.C), c1 = Math.floor(gx / W.C), r1 = Math.floor(gz / W.C), key = function (c, r) { return r * W.COLS + c; };
  var open = [{ c: c0, r: r0, g: 0, f: 0 }], came = {}, gsc = {}; gsc[key(c0, r0)] = 0; var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (open.length) {
    open.sort(function (a, b) { return a.f - b.f; }); var cur = open.shift();
    if (cur.c === c1 && cur.r === r1) { var path = [], k = key(cur.c, cur.r); while (k !== undefined) { path.unshift({ x: ((k % W.COLS) + .5) * W.C, z: (Math.floor(k / W.COLS) + .5) * W.C }); k = came[k]; } return path; }
    for (var d = 0; d < 4; d++) { var nc = cur.c + D[d][0], nr = cur.r + D[d][1]; if (!cellOpen(nc, nr)) continue; var ng = cur.g + 1, kk = key(nc, nr); if (gsc[kk] === undefined || ng < gsc[kk]) { gsc[kk] = ng; came[kk] = key(cur.c, cur.r); open.push({ c: nc, r: nr, g: ng, f: ng + Math.abs(nc - c1) + Math.abs(nr - r1) }); } }
  }
  return null;
}
function navStep() {
  var n = S.nav, p = S.p; if (!n) return null; n.age += DT; if (n.age > n.limit) { S.nav = null; return null; }
  var wp = n.path[n.i]; if (!wp) { S.nav = null; return null; }
  var last = n.i === n.path.length - 1, tx = last ? n.gx : wp.x, tz = last ? n.gz : wp.z, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d < (last ? n.tol : .55)) { n.i++; if (n.i >= n.path.length) { S.nav = null; return null; } return { f: 0, t: 0 }; }
  var want = Math.atan2(-dx, -dz), diff = wrapPi(want - p.yaw), turn = clamp(diff / (2.1 * DT), -1, 1);
  return { f: Math.abs(diff) < .5 ? 1 : 0, t: turn };
}

/* ───────── visuals ───────── */
function wheeledPose() {
  if (!S) return; var M = S.mirror; wheeled.group.position.set(M.x, 0, K.track.z); wheeled.body.rotation.y = -M.th; source.position.set(M.x, 0, K.track.z);
  var roll = (M.x - (wheeledPose.lx == null ? M.x : wheeledPose.lx)) / .25; wheeledPose.lx = M.x; wheeled.wheels.forEach(function (w) { w.rotation.x += roll; });
  wheeled.grip.opacity = (S.grip === 'mirror' ? .55 : (reach('mirror') && !S.done ? .22 + .12 * Math.sin(S.t * 4) : 0));
}
var lampsSorted = [];
function updateLights(dt) {
  var cx = camera.position.x, cz = camera.position.z, i; lampsSorted = W.lamps.slice().sort(function (a, b) { return (a.x - cx) * (a.x - cx) + (a.z - cz) * (a.z - cz) - ((b.x - cx) * (b.x - cx) + (b.z - cz) * (b.z - cz)); });
  for (i = 0; i < pool.length; i++) { var l = lampsSorted[i]; if (!l) continue; var k = Math.min(1, dt * 7); pool[i].position.x += (l.x - pool[i].position.x) * k; pool[i].position.y += (l.y - pool[i].position.y) * k; pool[i].position.z += (l.z - pool[i].position.z) * k; pool[i].intensity = 30 + 4 * Math.sin(S.t * 5 + i * 1.7) + 2 * Math.sin(S.t * 13 + i); }
}
function setAvatar(av, x, z, yaw, amp, ph) { av.group.position.set(x, 0, z); av.group.rotation.y = yaw + Math.PI; av.walk(ph, amp); }
function syncScene(dt) {
  perfSync();
  var p = S.p, M = S.mirror, i;
  camera.position.set(p.x, 1.62 + Math.sin(p.ph) * .018 * p.amp, p.z); camera.rotation.set(p.pitch, p.yaw, 0);
  camera.updateMatrixWorld();
  /* the body in the glass, and the delayed copy for the lagging mirror (a real 1.2 s of the player's own samples) */
  setAvatar(bodyAv, p.x, p.z, p.yaw, p.amp, p.ph);
  var cg = S.ce.ghost, cgOn = !!cg && !cg.gone;
  bodyAv.group.visible = !cgOn; curAv.group.visible = cgOn;
  if (cgOn) { setAvatar(curAv, cg.x, cg.z, cg.yaw, cg.t < CE.DUR ? 1 : 0, cg.ph); if (cg.reach > 0) { curAv.arms[0].rotation.x = curAv.arms[1].rotation.x = -1.45 * cg.reach; } }
  if (W.props.drape) W.props.drape.set(Math.round(S.ce.s * 400) / 400);
  var li = S.ring.length - 1 - 72, lagS = S.ring[Math.max(0, li)]; if (lagS) { var lm = Math.hypot(lagS[1] - (S.ring[Math.max(0, li - 3)] || lagS)[1], lagS[2] - (S.ring[Math.max(0, li - 3)] || lagS)[2]) > .004; lagAv.group.visible = true; setAvatar(lagAv, lagS[1], lagS[2], lagS[3], lm ? 1 : 0, lagS[0] * 8.6); }
  wheeledPose();
  /* the echo, a golden ghost that walks the recorded route */
  if (S.echo && S.echo.x !== undefined) { echoAv.group.visible = true; setAvatar(echoAv, S.echo.x, S.echo.z, S.echo.yaw, S.echo.moving ? 1 : 0, S.echo.i * .14); } else echoAv.group.visible = false;
  /* the recorded route is drawn on the floor as a faint trail while it replays or while it is saved near its plinth */
  var posA = trailGeo.attributes.position, shown = 0, rec = S.echo ? S.saved[S.echo.slot] : (S.rec ? { s: S.rec.s } : null);
  if (rec && rec.s.length > 1) { var stepI = Math.max(1, Math.floor(rec.s.length / 280)); for (i = 0; i < rec.s.length && shown < 300; i += stepI) { posA.setXYZ(shown++, rec.s[i][1], .06, rec.s[i][2]); } }
  trailGeo.setDrawRange(0, shown); posA.needsUpdate = true; trail.visible = shown > 0;
  /* plinths: red when empty, amber while recording, green when an echo is saved, white while it replays */
  ['A', 'B'].forEach(function (k) {
    var pr = plinths[k], st = MH.state.recorder[k].status, col = st === 'recording' ? 0xff5a2a : st === 'saved' ? 0x4aff8a : st === 'replaying' ? 0xffffff : 0xff3a2a;
    pr.dome.emissive.setHex(col); pr.dome.emissiveIntensity = .6 + .4 * Math.sin(S.t * (st === 'recording' ? 8 : 3)); pr.ring.color.setHex(col); pr.ring.opacity = .28 + .18 * Math.sin(S.t * 3 + (k === 'B' ? 1 : 0));
  });
  /* crank, shutter */
  crank.lamp.emissive.setHex(MH.state.crank.heldBy ? 0x33ff66 : 0xff4422); crank.lamp.emissiveIntensity = MH.state.crank.heldBy ? 1.6 : .35;
  shutter.slats.position.y = S.shutter.open * 3.7; shutter.lamp.emissive.setHex(S.shutter.open > .5 ? 0x44ff77 : 0xff2a1a);
  /* the past in the glass reacts to you: the torn curtain sways with your motion and nearness, the doorway breathes */
  var tc = W.props.tornCurtain, near = clamp(1 - Math.hypot(p.x - 24.2, p.z - 66) / 12, 0, 1);
  if (tc) { tc.rotation.z = Math.sin(S.t * 1.7) * .02 + Math.sin(S.t * 3.3 + 1) * .03 * near * (.4 + p.amp); tc.position.x = 24.2 + Math.sin(S.t * 1.1) * .05 * near; }
  if (W.props.motes) W.props.motes.forEach(function (m, k) { m.rotation.y = S.t * .02 * (k + 1); m.position.y = Math.sin(S.t * .3 + k) * .15; });
  /* the real bridge: planks grow from the mirror to the landing; the first plank is shown being stepped on by your reflection */
  var b = S.bridge;
  if (b.active || S.bridgeT > 0) {
    bridge.group.visible = true; var n = Math.max(2, Math.min(bridge.planks.length, Math.floor(b.len / .44))), bx = b.B.x, bz = b.B.z, dx = b.dir.x, dz = b.dir.z, yaw = Math.atan2(dx, dz);
    for (i = 0; i < bridge.planks.length; i++) { var pk = bridge.planks[i], pos = 1.25 + i * .44, vis = i < n && (i / n) < S.bridgeT; pk.visible = vis; if (vis) { var pop = clamp((S.bridgeT - i / n) * 5, 0, 1); pk.position.set(bx + dx * pos, -.08 + .08 * pop + Math.sin(pop * 3.14) * .1, bz + dz * pos); pk.rotation.y = yaw; } }
    bridge.rails.forEach(function (r, ri) { var sgn = ri ? 1 : -1, ln = Math.max(.1, (b.len - 1.2) * S.bridgeT); r.visible = S.bridgeT > .05; r.scale.z = ln; r.position.set(bx + dx * (1.2 + ln / 2) + dz * sgn * .95 * -1, .9, bz + dz * (1.2 + ln / 2) + dx * sgn * .95); r.rotation.y = yaw; });
    bridge.posts.forEach(function (ps, pi) { var pos = 1.3 + Math.floor(pi / 2) * 1.35, sgn = (pi % 2) ? 1 : -1, show = pos < 1.2 + (b.len - 1.2) * S.bridgeT && pos < b.len; ps.visible = show; ps.position.set(bx + dx * pos - dz * sgn * .95 * -1 * -1 * -1, .45, bz + dz * pos + dx * sgn * .95); ps.position.x = bx + dx * pos + dz * sgn * -.95; ps.position.z = bz + dz * pos + dx * sgn * .95; });
    bridge.lampsB.forEach(function (lb, li2) { var pos = 1.3 + li2 * 1.0; lb.visible = pos < 1.2 + (b.len - 1.2) * S.bridgeT; lb.position.set(bx + dx * pos + dz * (li2 % 2 ? .95 : -.95), .95, bz + dz * pos + dx * (li2 % 2 ? .95 : -.95) * (li2 % 2 ? 1 : 1)); });
    bridge.light.intensity = 20 * S.bridgeT; bridge.light.position.set(bx + dx * 5, 1.4, bz + dz * 5);
    if (!b.active && S.bridgeT <= 0) bridge.group.visible = false;
  }
  /* your reflection steps out of the glass onto the first plank (the liked prototype's reveal, now in 3D) */
  if (S.step && b.active) {
    var st = S.step.t, f = Math.min(1, Math.max(0, (st - .5) / .9)), al = st < .4 ? st / .4 : (st > 2.6 ? Math.max(0, 1 - (st - 2.6) / .6) : 1);
    var sx = b.B.x + b.dir.x * (.5 + f * 1.1), sz = b.B.z + b.dir.z * (.5 + f * 1.1);
    stepAv.group.visible = al > 0; setAvatar(stepAv, sx, sz, Math.atan2(-b.dir.x, -b.dir.z), f > 0 && f < 1 ? 1 : 0, st * 7);
    stepAv.mats.forEach(function (m) { m.opacity = .75 * al; });
    var pt = clamp((st - 1.4) / 1.2, 0, 1); stepRing.position.set(b.B.x + b.dir.x * 1.6, .08, b.B.z + b.dir.z * 1.6); stepRing.scale.setScalar(1 + pt * 2.4); ringMat.opacity = st > 1.4 ? .9 * (1 - pt) : 0;
    if (st > 1.3 && !MH.state.bridge.firstStepShown) { MH.state.bridge.firstStepShown = true; EV.emit('bridge.firstStep', { landing: b.landing }); }
  } else { stepAv.group.visible = false; ringMat.opacity = 0; }
  updateLights(dt || DT);
  W.planars.forEach(function (pl) { pl.tick(dt || DT, S.t); });
}

/* ───────── reflections: update only the mirrors that matter this frame ───────── */
var frustum = new T.Frustum(), pm4 = new T.Matrix4(), sph = new T.Sphere(), cpos = new T.Vector3();
function updateReflections() {
  camera.updateMatrixWorld(); pm4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm4);
  var cand = [], i;
  for (i = 0; i < W.planars.length; i++) {
    var pl = W.planars[i], m = pl.mesh; m.updateMatrixWorld(); cpos.setFromMatrixPosition(m.matrixWorld); sph.set(cpos, Math.max(pl.w, pl.h) * .55);
    var d = cpos.distanceTo(camera.position); pl.age += 1;
    if (d > 46 || !frustum.intersectsSphere(sph)) { pl.mat.uniforms.uDim.value = 1; continue; }
    cand.push({ pl: pl, score: (pl.priority || 1) * 6 + pl.age * .8 - d * .35 });
  }
  cand.sort(function (a, b) { return b.score - a.score; });
  var budget = W.planars.length > 3 ? 2 : 3, done = 0;
  if (!cand.length) return;
  W.planars.forEach(function (pl) { pl.mesh.material = pl.fallback; });
  for (i = 0; i < cand.length && done < budget; i++) { var c = cand[i].pl; c.mesh.material = c.mat; if (c.update(renderer, scene, camera)) done++; c.mesh.material = c.fallback; }
  W.planars.forEach(function (pl) { pl.mesh.material = pl.mat; });
}

/* ───────── HUD ───────── */
var elHint = $('hint'), elToast = $('toast'), elRec = $('recBox'), elRecT = $('recT'), btnRec = $('btnRec'), btnRec2 = $('btnRec2'), lastH = {};
function setT(el, k, v) { if (lastH[k] !== v) { lastH[k] = v; el.textContent = v; } }
function hintText() {
  var p = S.p;
  if (S.grip === 'mirror') return S.latch ? '' : 'Drag sideways to turn · release to let go';     // the latched legend has its own panel
  if (S.grip === 'crank') return 'Holding the crank';
  if (S.rec) return '';
  var pk = nearPlinth();
  if (pk) { if (S.echo) return 'The echo walks…'; if (S.saved[pk]) return 'Space · replay the echo     R · record again'; return 'R · record your movement'; }
  if (reach('crank') && !S.echo) return 'Hold E · turn the crank';
  if (reach('mirror')) return 'E · take the frame';
  if (W.areaAt(p.x, p.z) === 'f1' && S.t - (S.fstart || (S.fstart = S.t)) > 22 && !MH.state.discoveries.curtainEcho.armed) return 'A / D · slide along the glass';
  return '';
}
function updateHud() {
  var h = hintText(), pk = nearPlinth(); setT(elHint, 'hint', h); elHint.style.opacity = h ? 1 : 0;
  var t = S.toast.t > 0 ? S.toast.text : ''; setT(elToast, 'toast', t); elToast.style.opacity = t ? 1 : 0;
  elRec.className = S.rec ? 'on' : ''; if (S.rec) setT(elRecT, 'rt', 'REC ' + (S.rec.s.length * DT).toFixed(1) + 's');
  var label = '', show = false;
  if (S.rec) { label = '■ Stop'; show = true; } else if (pk && !S.echo) { if (S.saved[pk]) { label = '▶ Replay'; show = true; } else { label = '● Record'; show = true; } }
  setT(btnRec, 'br', label); btnRec.style.display = show ? 'block' : 'none';
  var show2 = !S.rec && pk && !S.echo && S.saved[pk]; btnRec2.style.display = show2 ? 'block' : 'none';
  $('fadeEl').style.opacity = S.fade;
  $('title').style.opacity = S.t < 5 ? 1 - Math.max(0, S.t - 3.5) / 1.5 : 0;
  hintHud();
}


/* ───────── MH-LATE-GUIDANCE: progress per trick, voluntary hints, late "Show me how", and Skip ─────────
 * Ambient: after a few calm seconds in a place, one short observation appears by itself, once per visit.
 * Hint (button): one short nudge for the current substep of the trick you stand in. The text is chosen only from place and
 *   real progress, never from how often you pressed, so repeated presses repeat it.
 * Show me how (button): appears only late in the trick you stand in: after several real unsuccessful attempts (coarse counters,
 *   never time) AND genuine near-finish progress. It shows a short animated control example; it never moves anything.
 * Skip puzzle: always offered inside an active trick; after confirmation only that trick is passed and marked 'skipped'. */
function solve(n) { var P = MH.state.progress, k = 't' + n; if (P[k] === 'open') { P[k] = 'solved'; EV.emit('trick.solved', { trick: n }); } }
function trickAt() {
  var ar = W.areaAt(S.p.x, S.p.z), P = MH.state.progress;
  if (ar === 'f1' || ar === 'nook') return P.t1 === 'open' ? 1 : 0;
  if (ar === 'e1') return P.t2 === 'open' ? 2 : 0;
  if ((ar === 'h' && S.p.z >= 26) || ar === 'chasm') { if (P.t3 === 'open') return 3; if (P.t4 === 'open') return 4; }
  return 0;
}
function landDist(tx, tz) { var L = K.landing, r = L.real; return Math.hypot(Math.max(0, r.x0 - tx, tx - r.x1), Math.max(0, L.zMin - tz, tz - L.zMax)); }
function guideTick(tgt) {
  var p = S.p, tp = S.tp, P = MH.state.progress, D = MH.state.discoveries, M = S.mirror, b = S.bridge, ar = W.areaAt(p.x, p.z);
  /* 1 · the curtain: an attempt is an approach to the masking curtain (after you have seen your reflection) that ends without it vanishing */
  var nearC = ar === 'f1' && p.x > 22.4 && p.x < 26.4 && p.z > 63 && p.z < 71.5;
  if (nearC && !tp.t1.inside) tp.t1.inside = true;
  else if (!nearC && tp.t1.inside) { tp.t1.inside = false; if (P.t1 === 'open' && D.curtainEcho.armed && !D.curtainEcho.vanished) tp.t1.tries++; }
  /* 2 · the parlor: passage through the shutter solves it; a let-go of the crank or an echo replay that ends first counts as an attempt */
  var sdx = p.x - shutter.x, sdz = p.z - shutter.z;
  if (Math.abs(sdx) < 1.5 && Math.abs(sdz) < 3) { var sd = sdz > 0 ? 1 : -1; if (tp.t2.side && sd !== tp.t2.side && sd < 0) solve(2); tp.t2.side = sd; } else tp.t2.side = 0;
  var cr = tgt === 'crank'; if (cr) tp.t2.crankHeld = true; if (tp.t2.wasCrank && !cr && P.t2 === 'open') tp.t2.tries++; tp.t2.wasCrank = cr;
  /* 3 · the wheeled mirror: each grip session that moved the frame without a real span is an attempt; near = the span's end came close */
  var g = tgt === 'mirror';
  if (g && !tp.t3.wasGrip) tp.t3.sess = { th: M.th, x: M.x };
  if (!g && tp.t3.wasGrip && tp.t3.sess) { var mv = Math.abs(M.th - tp.t3.sess.th) + Math.abs(M.x - tp.t3.sess.x) * .1; if (mv > .03 && P.t3 === 'open') tp.t3.tries++; tp.t3.sess = null; }
  tp.t3.wasGrip = g;
  if (g) { if (S.ct) tp.t3.turned = true; if (S.cs) tp.t3.slid = true; }
  if (M.holder && P.t3 === 'open') { var tx = M.x + K.srcLen * Math.sin(2 * M.th), tz = K.track.z - K.srcLen * Math.cos(2 * M.th); if (landDist(tx, tz) < 1.0 || M.align > 0 || D.bridgeAligned.decoy) tp.t3.near = true; }
  /* 4 · the echo holds it: time spent holding a real span yourself is near-finish progress */
  if (b.active && b.landing === 'real' && M.holder === 'player') tp.t4.heldReal += DT;
}
function guideReplayEnd(slot, tc) {
  var P = MH.state.progress, tp = S.tp;
  if (slot === 'A') { if (tc.crank) tp.t2.echoCrank = true; if (P.t2 === 'open') tp.t2.tries++; }
  if (slot === 'B') { if (tc.mirror) tp.t4.echoMirror = true; if (P.t4 === 'open') tp.t4.tries++; }
}
function guideRelease(lnd) { if (lnd === 'real' && MH.state.progress.t4 === 'open') { S.tp.t4.tries++; if (!S.tp.t4.fell) { S.tp.t4.fell = true; EV.emit('bridge.firstFall', {}); } } }
/* late help: eligibility and the sticking point */
var TRIES_NEEDED = 3;
function lateInfo(n) {
  var tp = S.tp, D = MH.state.discoveries, near = false, tries = 0, demo = '';
  if (n === 1) { tries = tp.t1.tries; near = D.curtainEcho.armed; demo = 'hide'; }
  if (n === 2) { tries = tp.t2.tries; near = !!S.saved.A && (tp.t2.crankHeld || tp.t2.echoCrank); demo = tp.t2.echoCrank ? 'run' : 'echoHold'; }
  if (n === 3) { tries = tp.t3.tries; near = tp.t3.near; demo = tp.t3.lastLand === 'decoy' ? 'slide' : 'fine'; }
  if (n === 4) { tries = tp.t4.tries; near = D.bridgeAligned.real && (!!S.saved.B || tp.t4.heldReal >= 1); demo = tp.t4.echoMirror ? 'cross' : 'recordHold'; }
  return { trick: n, tries: tries, near: near, eligible: !!n && near && tries >= TRIES_NEEDED, demo: demo };
}
/* the Hint button: one nudge per substep */
var STEP_TEXT = {
  'f1/look': 'Walk slowly along the big glass and watch your reflection.',
  'f1/armed': 'Near the blue curtain, can the glass still see you?',
  'f1/seen': 'Watch the glass. What does your reflection do on its own?',
  'p/stand': 'Try recording a short walk at the brass stand. What does the glass remember?',
  'p/record': 'Press R to start recording. Walk somewhere, then press R again.',
  'p/rec': 'Recording. Your echo will repeat everything you do now. Press R to stop.',
  'p/replay': 'Stand at the brass stand and press Space. Watch where your echo goes.',
  'p/who': 'The shutter drops when you let go of the crank. Who else could hold it?',
  'p/watch': 'Watch the echo. What does it touch?',
  'p/go': 'The shutter is up. Go through while it holds.',
  'p/again': 'Your echo can hold the crank. Can you be at the shutter at the same time?',
  'p/walkonly': 'That echo only walks. Record again, and hold E at the crank while it records.',
  'm/approach': 'Something golden shimmers in the wheeled mirror. Walk up to its frame.',
  'm/grab': 'Tap E at the frame to take hold of it. Tap E again to let go.',
  'm/turn': 'Use ← / → to turn the glass. Watch the golden shimmer.',
  'm/slide': 'Try A / D to roll the frame along its track.',
  'm/feedback': 'Look across the gap while you turn. Where does the golden span end?',
  'm/decoy': 'That span found a landing. Is it a real one? Compare the two far sides.',
  'm/close': 'Close. Small taps, then hold still a moment when it looks right.',
  'b/stand': 'The span fades when your hands leave the frame. The brass stand nearby can record you.',
  'b/record': 'Press R to record. Your echo repeats what you do, holds included.',
  'b/rec': 'Recording. Your echo will repeat every hold and turn. Press R to stop.',
  'b/two': 'The span lasts only while someone holds the frame. Who could hold it for you?',
  'b/replay': 'Press Space at the stand. Does your echo reach the frame?',
  'b/watch': 'Watch your echo at the frame.',
  'b/again': 'Your echo holds the frame. Can you reach the span while it does?',
  'b/walk': 'The span holds. Walk across.',
  'b/fell': 'Your echo remembers what you hold, too.',
  'b/walkonly': 'That echo only walks. Record again, and take the frame with E while it records.',
  'b/noalign': 'Your echo takes the frame, but its span misses. Record again, and hold the span on the real landing.'
};
function stepKey(n) {
  var D = MH.state.discoveries, tp = S.tp, M = S.mirror, b = S.bridge;
  if (n === 1) return D.curtainEcho.vanished ? 'f1/seen' : (D.curtainEcho.armed ? 'f1/armed' : 'f1/look');
  if (n === 2) {
    if (S.rec && S.rec.slot === 'A') return 'p/rec';
    if (S.shutter.open > .5 && MH.state.crank.heldBy === 'echo') return 'p/go';
    if (S.echo && S.echo.slot === 'A') return 'p/watch';
    if (!S.saved.A) return nearPlinth() === 'A' ? 'p/record' : 'p/stand';
    if (!tp.t2.echoCrank && S.saved.A.kind === 'walk') return 'p/walkonly';
    return tp.t2.echoCrank ? 'p/again' : (tp.t2.crankHeld ? 'p/who' : 'p/replay');
  }
  if (n === 3) {
    if (S.grip === 'mirror') { if (tp.t3.lastLand === 'decoy') return 'm/decoy'; if (!tp.t3.turned) return 'm/turn'; if (!tp.t3.slid) return 'm/slide'; return tp.t3.near ? 'm/close' : 'm/feedback'; }
    return reach('mirror') ? 'm/grab' : 'm/approach';
  }
  if (n === 4) {
    if (S.rec && S.rec.slot === 'B') return 'b/rec';
    if (MH.state.bridge.solid && M.holder === 'echo') return 'b/walk';
    if (S.echo && S.echo.slot === 'B') return 'b/watch';
    if (b.active && M.holder === 'player') return 'b/two';
    if (!S.saved.B) return nearPlinth() === 'B' ? 'b/record' : (tp.t4.fell ? 'b/fell' : 'b/stand');
    if (S.saved.B.kind === 'walk') return 'b/walkonly';
    if (S.saved.B.kind === 'grip' && !tp.t4.echoMirror) return 'b/noalign';
    return tp.t4.echoMirror ? 'b/again' : 'b/replay';
  }
  return '';
}
/* the ambient observations, by place */
var HINT_TEXT = {
  'entrance/start': { obs: 'W or ↑ to walk · drag to look.', hint: 'Walk with W or ↑, and drag to look around.' },
  'entrance/moved': { obs: 'Brass hums softly along the hall.', hint: 'Walk on and watch the glass as you pass.' },
  'f1/open': { obs: 'The drapes hang still. The glass does not.', hint: 'Walk along the glass. Watch your reflection near the blue curtain.' },
  'f1/seen': { obs: '', hint: 'Watch the glass. What does your reflection do on its own?' },
  'f1/done': { obs: '', hint: 'The east drape is open. The way on is behind it.' },
  'parlor/open': { obs: 'The glass in this hall keeps its own time.', hint: 'Try recording a short walk at the brass stand. What does the glass remember?' },
  'parlor/done': { obs: '', hint: 'This hall has answered you. Try the next one.' },
  'hall/t3': { obs: 'Something golden shimmers inside the wheeled mirror.', hint: 'Walk up to the wheeled mirror and take its frame.' },
  'hall/t4': { obs: 'The span fades the moment your hands leave the frame.', hint: 'Try recording a short walk at the brass stand. What does the span do?' },
  'hall/crossed': { obs: '', hint: 'Keep walking, and watch how the glass behaves as you pass.' },
  'balcony/x': { obs: 'This gilded door has no depth.', hint: 'Look across the gap. Do the two far landings match?' },
  'exitHall/x': { obs: 'Some of these doors live only in the glass.', hint: 'Which doors can you touch, and which only appear in the glass?' },
  'path/early': { obs: '', hint: 'Keep walking, and watch how the glass behaves as you pass.' },
  'path/mid': { obs: '', hint: 'The next hall with odd glass lies further on.' },
  'path/late': { obs: '', hint: 'The next hall with odd glass lies further on.' }
};
/* P = progress + { ceVanished } (pure; exposed for QA) */
function hintZoneFor(ar, x, z, P, moved) {
  var open = function (k) { return P[k] === 'open'; };
  if (ar === 'vest' || (ar === 'corr' && z > 73)) return { id: 'entrance', v: moved ? 'moved' : 'start' };
  if (ar === 'f1' || ar === 'nook') return { id: 'f1', v: !open('t1') ? 'done' : (P.ceVanished ? 'seen' : 'open') };
  if (ar === 'e1') return { id: 'parlor', v: open('t2') ? 'open' : 'done' };
  if ((ar === 'h' && z >= 26) || ar === 'chasm') return { id: 'hall', v: open('t3') ? 't3' : (open('t4') ? 't4' : 'crossed') };
  if (ar === 'h') return x < 12 ? { id: 'balcony', v: 'x' } : { id: 'exitHall', v: 'x' };
  if (ar === 'x' || ar === 'lane') return { id: 'exitHall', v: 'x' };
  return { id: 'path', v: open('t1') ? 'early' : (open('t2') ? 'mid' : 'late') };
}
var HS = { seen: {}, pk: '', pkT: 0, stable: '', pulseT: 0, key: '', ckey: '', dwell: 0, shown: false, wT: 0, wText: '', cT: 0, cText: '', moved: false };
var GD = { panel: false, trick: 0, demo: '', dlgTrick: 0 };
function hintReset() { HS.seen = {}; HS.pk = ''; HS.pkT = 0; HS.stable = ''; HS.pulseT = 0; HS.key = ''; HS.ckey = ''; HS.dwell = 0; HS.shown = false; HS.wT = 0; HS.wText = ''; HS.cT = 0; HS.cText = ''; HS.moved = false; GD.panel = true; closeShow(); GD.dlgTrick = 0; $('skipDlg').classList.remove('on'); }
function hintNow() { var P = Object.assign({ ceVanished: MH.state.discoveries.curtainEcho.vanished }, MH.state.progress), z = hintZoneFor(W.areaAt(S.p.x, S.p.z), S.p.x, S.p.z, P, HS.moved); z.key = z.id + '/' + z.v; return z; }
function cardNow() { var n = trickAt(), k = n ? stepKey(n) : ''; if (k && STEP_TEXT[k]) return { key: 's:' + k, text: STEP_TEXT[k] }; var z = hintNow(), tx = HINT_TEXT[z.key]; return { key: 'z:' + z.key, text: tx ? tx.hint : '' }; }
function busy() { return !!(S.rec || S.echo || S.grip || S.toast.t > 0 || S.done || S.fade > .2 || (S.ce.ghost && !S.ce.ghost.gone) || GD.panel || S.modal); }
function hintTick() {
  if (Math.hypot(S.p.x - S.start.x, S.p.z - S.start.z) > 1.2) HS.moved = true;
  var z = hintNow();
  if (z.key !== HS.key) { HS.key = z.key; HS.dwell = 0; HS.shown = false; HS.wT = 0; HS.wText = ''; }       // a new place: no stale observation
  else HS.dwell += DT;
  if (HS.cT > 0 && cardNow().key !== HS.ckey) { HS.cT = 0; HS.cText = ''; }                                 // progress moved on: the old nudge goes
  var tx = HINT_TEXT[z.key] || { obs: '' }, need = z.key === 'entrance/start' ? 6 : 3.2;
  if (!HS.shown && tx.obs && !busy() && HS.dwell >= need && S.t >= (z.key === 'entrance/start' ? 6 : 0) && HS.cT <= 0) { HS.shown = true; HS.wText = tx.obs; HS.wT = 7; }
  if (HS.wT > 0) HS.wT -= DT; if (HS.cT > 0) HS.cT -= DT;
  if (GD.panel && (trickAt() !== GD.trick || S.done)) closeShow();
  if (S.modal && (trickAt() !== GD.dlgTrick || S.done)) closeSkip();
  pulseTick();
}
/* one soft pulse on the Hint button when a fresh actionable step becomes available (by approach or by doing a step).
 * The step must hold for PULSE_SETTLE s (no flicker at a boundary), pulses once per step per run (no revisits), never for
 * passive steps (recording, watching an echo), never for the step whose card is already open. Restart clears it. */
var PULSE_SETTLE = .6, PULSE_LEN = 1.8, NO_PULSE = { 'p/rec': 1, 'b/rec': 1, 'p/watch': 1, 'b/watch': 1 };
function pulseTick() {
  var n = trickAt(), k = n && !S.done ? stepKey(n) : '';
  if (k !== HS.pk) { HS.pk = k; HS.pkT = 0; } else HS.pkT += DT;
  if (k && HS.pkT >= PULSE_SETTLE && k !== HS.stable) {
    HS.stable = k;
    if (!HS.seen[k] && !NO_PULSE[k] && !(HS.cT > 0 && HS.ckey === 's:' + k)) { HS.seen[k] = true; HS.pulseT = PULSE_LEN; EV.emit('hint.pulse', { step: k }); }
    else HS.seen[k] = true;
  }
  if (!k) HS.stable = '';
  if (HS.pulseT > 0) HS.pulseT -= DT;
}
function showHint() {                       // pure UI: reads place and progress only
  var c = cardNow(); if (!c.text) return; closeShow();
  HS.ckey = c.key; HS.cText = c.text; HS.cT = 20; HS.wT = 0; HS.pulseT = 0; if (c.key.indexOf('s:') === 0) HS.seen[c.key.slice(2)] = true; EV.emit('hint.pressed', { key: c.key });
}
/* the illustrated one-step examples (CSS animation only) */
function kc(t, i, n) { return '<span class="k" style="animation-delay:' + (i * 3.6 / n).toFixed(2) + 's">' + t + '</span>'; }
function seq(items) { return '<div class="keys">' + items.map(function (t, i) { return t.charAt(0) === '~' ? '<em>' + t.slice(1) + '</em>' : kc(t, i, items.length); }).join('') + '</div>'; }
var DEMOS = {
  hide: { keys: ['A', 'D'], svg: '<rect x="20" y="8" width="160" height="74" rx="3" class="glass"/><g class="dm-slide"><circle cx="60" cy="34" r="7" class="fig"/><rect x="53" y="42" width="14" height="26" rx="4" class="fig"/></g><rect x="122" y="8" width="30" height="74" class="curt"/>',
    txt: 'Face the glass and slide with A / D until the blue curtain hides you. Then stand still and watch.' },
  echoHold: { keys: ['R', '~walk to the crank', 'E', '~hold', 'R'], txt: 'While recording, hold E at the crank for a while. Your echo repeats holds too.' },
  run: { keys: ['Space', '~then', '↑'], txt: 'Press Space at the stand, then walk straight to the shutter while your echo holds the crank.' },
  fine: { keys: ['←', '→'], svg: '<rect x="0" y="32" width="200" height="22" class="gap"/><rect x="118" y="6" width="46" height="12" class="land"/><g class="dm-rot"><line x1="100" y1="78" x2="100" y2="12" class="ray"/><rect x="82" y="74" width="36" height="7" class="mir"/></g>',
    txt: 'Tap → or ← once, let go, and watch where the golden span ends. One small tap at a time.' },
  slide: { keys: ['A', 'D'], svg: '<rect x="0" y="32" width="200" height="22" class="gap"/><rect x="24" y="6" width="40" height="12" class="land fake"/><rect x="132" y="6" width="40" height="12" class="land"/><g class="dm-roll"><line x1="100" y1="78" x2="88" y2="12" class="ray"/><rect x="82" y="74" width="36" height="7" class="mir"/></g>',
    txt: 'That span found a painted door. Roll the frame with A / D first, then turn again with ← / →.' },
  recordHold: { keys: ['R', '~at the frame', 'E', '←', '→', '~keep holding'], txt: 'While recording, take the frame with E, set the span, and keep holding it for several seconds before you let go.' },
  cross: { keys: ['Space', '~then', '↑'], txt: 'Press Space at the stand, then walk onto the span while your echo still holds the frame.' }
};
function openShow() {
  var n = trickAt(), L = lateInfo(n); if (!L.eligible) return;
  var d = DEMOS[L.demo]; GD.panel = true; GD.trick = n; GD.demo = L.demo; HS.cT = 0; HS.wT = 0;
  $('demo').innerHTML = seq(d.keys) + (d.svg ? '<svg viewBox="0 0 200 90" aria-hidden="true">' + d.svg + '</svg>' : '');
  $('demoTxt').textContent = d.txt; $('showPanel').classList.add('on'); EV.emit('showme.opened', { trick: n, demo: L.demo, tries: L.tries });
}
function closeShow() { if (!GD.panel) return; GD.panel = false; $('showPanel').classList.remove('on'); $('demo').innerHTML = ''; }
function openSkip() {
  var n = trickAt(); if (!n || S.done) return; closeShow(); GD.dlgTrick = n; S.modal = true; S.keys = {}; S.ptr.hold = false; S.ptr.look = false; S.nav = null;
  $('skipDlg').classList.add('on'); $('skipNo').focus(); EV.emit('skip.asked', { trick: n });
}
function closeSkip() { if (!S || !S.modal) return; S.modal = false; $('skipDlg').classList.remove('on'); EV.emit('skip.cancelled', { trick: GD.dlgTrick }); GD.dlgTrick = 0; }
function confirmSkip() {
  var n = GD.dlgTrick; if (!S.modal) return; S.modal = false; $('skipDlg').classList.remove('on'); GD.dlgTrick = 0;
  if (!n || MH.state.progress['t' + n] !== 'open') return;
  MH.state.progress['t' + n] = 'skipped'; applyPassed(n, false); HS.cT = 0; EV.emit('trick.skipped', { trick: n });
  toast(n === 1 ? 'The drape draws aside.' : n === 2 ? 'The shutter stays up.' : n === 3 ? 'The frame rolls into place. It still needs a hand.' : 'The span stays.', 3);
}
var elWhisper = $('whisper'), elCard = $('hintCard'), elCardTxt = $('hintTxt'), btnHint = $('hintBtn'), btnShow = $('showBtn'), btnSkip = $('skipBtn'), elLegend = $('legend'), elPanel = $('showPanel');
[btnHint, btnShow, btnSkip].forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); });   // a mouse click must not take focus or start a drag
btnHint.addEventListener('click', function () { showHint(); hintHud(); });
btnShow.addEventListener('click', function () { if (GD.panel) closeShow(); else openShow(); hintHud(); });
$('showClose').addEventListener('click', function () { closeShow(); });
btnSkip.addEventListener('click', function () { openSkip(); });
$('skipYes').addEventListener('click', function () { confirmSkip(); }); $('skipNo').addEventListener('click', function () { closeSkip(); });
function hintHud() {
  var wOn = HS.wT > 0 && !(HS.cT > 0) && !busy();
  setT(elWhisper, 'wh', wOn ? HS.wText : (lastH.wh || '')); elWhisper.style.opacity = wOn ? 1 : 0;
  var n = trickAt(), late = lateInfo(n).eligible && !S.done, cOn = HS.cT > 0 && !!HS.cText && !S.done && !GD.panel;
  setT(elCardTxt, 'ct', cOn ? HS.cText : (lastH.ct || '')); elCard.style.opacity = cOn ? 1 : 0;
  var up = (late ? 108 : 66) + 'px'; if (elCard.style.bottom !== up) { elCard.style.bottom = up; elPanel.style.bottom = up; }
  btnHint.style.display = S.done ? 'none' : 'flex'; var pOn = HS.pulseT > 0 && !S.done; if (btnHint.classList.contains('pulse') !== pOn) btnHint.classList.toggle('pulse', pOn);
  btnShow.style.display = late ? 'flex' : 'none'; setT(btnShow, 'sb', GD.panel ? '✕ Close example' : '▶ Show me how');
  btnSkip.style.display = n && !S.done ? 'block' : 'none';
  elLegend.style.display = S.grip === 'mirror' && S.latch && !S.done ? 'flex' : 'none';
}

/* ───────── loop, restart, resize ───────── */
/* the performer walks the exit hall once per run of this house: in from the west, to the door that lives only in the
 * glass (it stands there a moment, so the mirror shows it "at" that door), then into the real exit lane. Its poses and
 * yours are recorded with the city's own recorder (FCReplay.recordSample, mirror line 238) and sent to the city. */
var PERF = { keys: [[0, 19.5, 13.5], [2.8, 25.6, 12.4], [3.9, 25.6, 12.4], [6.4, 23.2, 7.5], [8.4, 23, 3.4]], state: 'idle', t: 0, rec: null, me: null, sent: false };
function perfStart(why) {
  if (PERF.state !== 'idle') return; PERF.state = 'walk'; PERF.t = 0; PERF.rec = { s: [] }; PERF.me = { s: [] };
  EV.emit('performer.start', { why: why });
}
function perfPose(t) {
  var K2 = PERF.keys; for (var i = 1; i < K2.length; i++) if (t <= K2[i][0]) { var a = K2[i - 1], b = K2[i], u = (t - a[0]) / (b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, yaw: Math.atan2(-(b[1] - a[1]), -(b[2] - a[2])) || 0, hold: t > K2[1][0] && t < K2[2][0], moving: !(t > K2[1][0] && t < K2[2][0]) }; }
  var l = K2[K2.length - 1]; return { x: l[1], z: l[2], yaw: 0, hold: false, moving: false };
}
function perfTick() {
  if (PERF.state === 'idle') { if ((MH.state.discoveries.bridgeCrossed || W.areaAt(S.p.x, S.p.z) === 'x')) perfStart(MH.state.discoveries.bridgeCrossed ? 'bridge.crossed' : 'entered.hall'); return; }
  if (PERF.state !== 'walk') return;
  PERF.t += DT; var q = perfPose(PERF.t), gone = PERF.t >= 8.6;
  PERF.rec.s.push(FCReplay.recordSample({ t: PERF.t, hold: !!q.hold, ct: 0, cs: gone ? 0 : 1 }, { x: q.x, z: q.z, yaw: q.yaw }, q.hold ? 'bow' : null));
  PERF.me.s.push(FCReplay.recordSample({ t: PERF.t, hold: false, ct: 0, cs: 1 }, { x: S.p.x, z: S.p.z, yaw: S.p.yaw }, null));
  if (PERF.t >= 9) {
    PERF.state = 'done'; EV.emit('performer.end', { samples: PERF.rec.s.length });
    toCity({ type: 'mirror-incident', age: 9, facts: { performer: PERF.rec, player: PERF.me, geom: { mirrorX: 29.98, mirrorZ: 12, mirrorW: 5.6, falseDoor: { x: 26.4, z: 12 }, lane: { x: 23, zEnter: 6 } } } });
  }
}
function perfSync() {
  if (PERF.state !== 'walk' || PERF.t >= 8.6) { perfAv.group.visible = false; return; }
  var q = perfPose(PERF.t); perfAv.group.visible = true; setAvatar(perfAv, q.x, q.z, q.yaw, q.moving ? 1 : 0, PERF.t * 8.6);
}
/* the shared city Sound toggle (this house has no music of its own; the city plays it) */
var soundState = true;
function soundUi() { var b = $('soundBtn'); b.hidden = !EMBED; b.textContent = soundState ? '\u266a Sound on \u00b7 U' : '\u266a Sound off \u00b7 U'; b.setAttribute('aria-pressed', soundState ? 'true' : 'false'); }
function soundToggle() { toCity({ type: 'fc-sound-pref', on: !soundState }); }
$('soundBtn').addEventListener('mousedown', function (e) { e.preventDefault(); }); $('soundBtn').addEventListener('click', soundToggle);
window.addEventListener('message', function (e) { var d = e.data || {}; if (e.source === window.parent && d.type === 'fc-sound') { soundState = !!d.on; soundUi(); } });
window.addEventListener('keydown', function (e) { if (e.code === 'KeyU' && !e.repeat && EMBED) soundToggle(); });
soundUi();
function restart() { newGame(); lastH = {}; hintReset(); }
var acc = 0, last = null;
function render() { syncScene(DT); updateReflections(); renderer.render(scene, camera); updateHud(); }
function frame(ts) {
  if (last === null) last = ts; var dt = Math.min(.1, (ts - last) / 1000); last = ts; acc += dt;
  var n = 0; while (acc >= DT && n < 6) { tick(); acc -= DT; n++; } if (n >= 6) acc = 0;
  if (!document.hidden) render();
  requestAnimationFrame(frame);
}
resize(); newGame();
if (PRACTICE) $('title').innerHTML = '<small>THE MIRROR HOUSE · PRACTICE</small><h1>' + ({ 2: 'The echo parlor', 3: 'The wheeled mirror', 4: 'The echo holds it' })[PRACTICE] + '</h1>';
/* prime every mirror once so nothing opens black */
(function () { syncScene(DT); camera.updateMatrixWorld(); var save = W.planars.slice(); save.forEach(function (pl) { pl.mesh.material = pl.fallback; }); })();
W.planars.forEach(function (pl) { pl.mesh.material = pl.mat; });
requestAnimationFrame(frame);

/* ───────── test API: read-only snapshot, deterministic stepping, and input that goes through the same code as a player's ───────── */
var NAMES = { start: [21, 89.6], f1: [21, 70], f1west: [10, 70], ceLane: [19, 68], ceTrigger: [24.4, 67.4], drape: [27.0, 67], trueBranch: [30, 66.8], parlor: [31, 45], plinthA: [30.4, 47], crank: [40, 41], gate: [33, 38.6], hall: [14, 31], plinthB: [14.4, 31], landingReal: [20, 18.6], exit: [23, 4] };
window.__mh = {
  snapshot: function () {
    var s = JSON.parse(JSON.stringify(MH.state)), p = S.p, M = S.mirror, rec = {};
    ['A', 'B'].forEach(function (k) { rec[k] = { saved: !!S.saved[k], samples: S.saved[k] ? S.saved[k].s.length : 0, duration: S.saved[k] ? +S.saved[k].dur.toFixed(2) : 0 }; });
    return { t: +S.t.toFixed(3), tick: S.tick, player: { x: +p.x.toFixed(3), z: +p.z.toFixed(3), yawDeg: +(p.yaw / DEG).toFixed(1), area: W.areaAt(p.x, p.z), moving: p.moving, grip: S.grip, hold: S.hold }, recording: S.rec ? { slot: S.rec.slot, samples: S.rec.s.length, path: +S.rec.path.toFixed(2) } : null, echo: S.echo ? { slot: S.echo.slot, i: S.echo.i, x: S.echo.x, z: S.echo.z, hold: S.echo.hold } : null, saved: rec, state: s,
      mirror: { x: +M.x.toFixed(3), thetaDeg: +(M.th / DEG).toFixed(2), tip: { x: +(M.x + K.srcLen * Math.sin(2 * M.th)).toFixed(2), z: +(K.track.z - K.srcLen * Math.cos(2 * M.th)).toFixed(2) } },
      bridgeGeom: S.bridge.active ? { B: S.bridge.B, T: S.bridge.T } : null, fade: +S.fade.toFixed(2), done: S.done, intro: S.intro.active, hint: lastH.hint || '', toast: lastH.toast || '', events: EV.log.slice(-14), eventCounts: EV.counts, latch: S.latch, modal: S.modal, progress: JSON.parse(JSON.stringify(MH.state.progress)), guide: (function () { var n = trickAt(), L = lateInfo(n); return { trick: n, step: n ? stepKey(n) : '', tries: L.tries, near: L.near, showMe: L.eligible, demo: L.demo, panel: GD.panel, tp: JSON.parse(JSON.stringify(S.tp)) }; })(), practice: PRACTICE, embed: EMBED, saved: { A: S.saved.A ? S.saved.A.kind : null, B: S.saved.B ? S.saved.B.kind : null }, pulse: { on: HS.pulseT > 0, seen: Object.keys(HS.seen) }, hints: { zone: HS.key, whisper: HS.wT > 0 ? HS.wText : '', card: HS.cT > 0 ? HS.cText : '' } };
  },
  step: function (n) { n = n || 1; for (var i = 0; i < n; i++) tick(); return window.__mh.snapshot(); },
  render: function () { render(); },
  input: { down: function (c) { if (S.done && (c === 'Enter' || c === 'Space')) { if (EMBED) $('again').click(); else restart(); return; } if (!S.keys[c]) { S.keys[c] = true; if (c === 'KeyR') toggleRecord(); else if (c === 'Space') startReplay(); else if (c === 'KeyE') pressE(); } }, up: function (c) { S.keys[c] = false; }, clear: function () { S.keys = {}; },
    look: function (dyaw, dpitch) { S.p.yaw += dyaw; S.p.pitch = clamp(S.p.pitch + (dpitch || 0), -1.2, 1.2); S.intro.active = false; } },
  walkTo: function (x, z, tol) { var path = navPath(S.p.x, S.p.z, x, z); if (!path) return false; S.nav = { path: path, i: 0, gx: x, gz: z, tol: tol || .6, age: 0, limit: 90 }; return true; },
  navActive: function () { return !!S.nav; },
  cancelNav: function () { S.nav = null; },
  places: NAMES,
  screenOf: function (what) { var o = what === 'crank' ? crank.hit : wheeled.hit, v = new T.Vector3(); o.getWorldPosition(v); if (what === 'mirror') v.y = 1.8; v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, inView: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 }; },
  restart: restart,
  ui: { hint: function () { btnHint.click(); }, showMe: function () { btnShow.click(); }, skip: function () { btnSkip.click(); }, confirmSkip: function () { $('skipYes').click(); }, cancelSkip: function () { $('skipNo').click(); } },
  stepTable: JSON.parse(JSON.stringify(STEP_TEXT)), triesNeeded: TRIES_NEEDED,
  canStandAt: function (x, z) { return canStand(x, z); },
  curtain: { mask: K.mask, drape: K.drape, trigger: CE.Z, target: CE.TARGET, state: function () { var g = S.ce.ghost; return { s: +S.ce.s.toFixed(3), open: S.ce.open, seen: +S.ce.seen.toFixed(2), hideT: +S.ce.hideT.toFixed(2), ghost: g ? { t: +g.t.toFixed(2), x: +g.x.toFixed(2), z: +g.z.toFixed(2), steps: g.steps, contact: g.contact, gone: g.gone } : null }; } },
  hintZoneFor: hintZoneFor, hintTable: JSON.parse(JSON.stringify(HINT_TEXT)),
  consts: { track: K.track, landing: K.landing, srcLen: K.srcLen, plinthA: K.plinthA, plinthB: K.plinthB, crank: { x: crank.x, z: crank.z }, shutter: { x: shutter.x, z: shutter.z }, exit: K.exit },
  events: EV
};
/* ───────── inside The Forgotten City: report events and completion to the city; answer QA commands (?qa=1 only) ───────── */
if (EMBED) {
  EV.on(function (e) { toCity({ type: 'mirror-event', e: e }); });
  $('end').querySelector('p').textContent = 'THE MIRROR HOUSE · THE LANE OUTSIDE IS WAITING'; $('again').textContent = 'Step outside (Enter)';
  toCity({ type: 'mirror-ready', practice: PRACTICE });
  var QCMD = {
    snapshot: function (api) { return api.snapshot(); },
    step: function (api, A) { return api.step(A.n || 1); },
    walkTo: function (api, A) { return api.walkTo(A.x, A.z, A.tol); },
    navActive: function (api) { return api.navActive(); },
    down: function (api, A) { api.input.down(A.code); return true; },
    up: function (api, A) { api.input.up(A.code); return true; },
    clear: function (api) { api.input.clear(); return true; },
    look: function (api, A) { api.input.look(A.yaw || 0, A.pitch || 0); return true; },
    restart: function (api) { api.restart(); return true; },
    hint: function (api) { api.ui.hint(); return api.snapshot(); },
    showMe: function (api) { api.ui.showMe(); return api.snapshot(); },
    skip: function (api) { api.ui.skip(); return api.snapshot(); },
    confirmSkip: function (api) { api.ui.confirmSkip(); return api.snapshot(); },
    cancelSkip: function (api) { api.ui.cancelSkip(); return api.snapshot(); },
    places: function (api) { return api.places; }
  };
  window.addEventListener('message', function (e) {
    var d = e.data || {}; if (!QA || e.source !== window.parent || d.type !== 'mh-cmd') return;
    var v, f = QCMD.hasOwnProperty(d.cmd) ? QCMD[d.cmd] : null;
    try { v = f ? f(window.__mh, d.args || {}) : { error: 'unknown command ' + d.cmd }; } catch (err) { v = { error: String(err) }; }
    toCity({ type: 'mirror-reply', id: d.id, cmd: d.cmd, value: v });
  });
}
})();
