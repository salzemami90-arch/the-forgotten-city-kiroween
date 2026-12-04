/* draw.js · the camera pictures. Each function draws one camera of one case from the poses that echoRead returned for the
 * current frame (P), so both cameras always show the same recorded moment. 800 × 450 canvas, CRT overlay on top. */
(function () {
'use strict';
var D = window.KioskDraw = {};
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(g, s, x, y, font, col, align) { g.font = font; g.fillStyle = col; g.textAlign = align || 'left'; g.fillText(s, x, y); }
/* a cloaked visitor (Second Bell) */
function cloaked(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.fillStyle = '#2a1d34'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-14, -70); g.quadraticCurveTo(0, -96, 14, -70); g.lineTo(22, 0); g.closePath(); g.fill(); g.fillStyle = '#050307'; g.beginPath(); g.ellipse(0, -72, 7, 9, 0, 0, 6.3); g.fill(); g.restore(); }
/* the striped-hat performer (Wrong Door) */
function performer(g, x, y, s, flip, bow) {
  g.save(); g.translate(x, y); g.scale(s * (flip ? -1 : 1), s);
  g.fillStyle = '#3a1020'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(-12, -54); g.lineTo(12, -54); g.lineTo(16, 0); g.fill();
  g.translate(0, bow ? 6 : 0); g.fillStyle = '#e8c8a0'; g.beginPath(); g.arc(0, -64, 9, 0, 6.3); g.fill();
  for (var i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f4ece0' : '#c4202c'; g.fillRect(-9, -98 + i * 5.6, 18, 5.6); }
  g.fillStyle = '#c4202c'; g.fillRect(-15, -71, 30, 4); g.restore();
}
/* a visitor in a cap (Empty Cabinet), seen from behind */
function player(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#2a4a6a'; rr(g, -20, -80, 40, 80, 10); g.fill(); g.fillStyle = '#e0b890'; g.beginPath(); g.arc(0, -92, 13, 0, 6.3); g.fill(); g.fillStyle = '#c03030'; g.beginPath(); g.arc(0, -96, 13, Math.PI, 0); g.fill(); g.restore(); }
/* ───────── SECOND BELL ───────── */
D.bell = {
  A: function (g, P) {
    var v = P.visitor, d = P.door, pl = P.plunger;
    g.fillStyle = '#141a24'; g.fillRect(0, 0, 800, 450);                                   // night sky
    g.fillStyle = '#2a2026'; g.fillRect(90, 40, 620, 300);                                  // the facade
    for (var i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#2e242a' : '#28202a'; g.fillRect(90 + i * 31, 40, 31, 300); }
    g.fillStyle = '#3a3036'; g.fillRect(0, 340, 800, 110);                                  // porch boards
    for (i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 352 + i * 13, 800, 1); }
    /* door */
    g.fillStyle = '#c9a04a'; g.fillRect(346, 160, 108, 182); g.fillStyle = '#070506'; g.fillRect(352, 166, 96, 176);
    var w = 96 * (1 - d.ct * .82); g.fillStyle = '#4a2a1c'; g.fillRect(352, 166, w, 176); g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(352 + w - 10, 258, 4, 0, 6.3); g.fill();
    /* bell on the right, swings when the plunger is down */
    var sw = pl.hold ? Math.sin(P._t * 30) * .35 : 0; g.save(); g.translate(532, 176); g.rotate(sw); g.fillStyle = '#d6aa4a'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.lineTo(20, 26); g.lineTo(-20, 26); g.closePath(); g.fill(); g.restore();
    g.fillStyle = '#b08a3a'; g.fillRect(526, 214, 12, 18); g.fillStyle = pl.ct > .3 ? '#7a5a1a' : '#f0d080'; g.beginPath(); g.arc(532, 223, 4, 0, 6.3); g.fill();
    if (pl.hold) { g.strokeStyle = 'rgba(255,230,160,.6)'; g.lineWidth = 2; for (i = 1; i <= 3; i++) { g.beginPath(); g.arc(532, 190, 18 + i * 10 + (P._t * 40 % 10), -1.1, -.2); g.stroke(); } }
    /* the little screen on the left */
    g.fillStyle = '#3a342a'; g.fillRect(220, 236, 78, 60); g.fillStyle = '#04140a'; g.fillRect(226, 242, 66, 46);
    var typed = 'HELLO HAUNTED'.slice(0, Math.round(v.ct * 13)); text(g, v.ct >= 1 ? 'HELLO' : 'HELLO', 230, 260, '700 11px "Courier New",monospace', '#5dff9a'); text(g, v.ct >= 1 ? 'HAUNTED' : (typed.length > 6 ? typed.slice(6) : '____'), 230, 276, '700 11px "Courier New",monospace', '#5dff9a');
    g.fillStyle = '#4a3a2a'; g.fillRect(244, 296, 30, 46);
    /* visitor */
    if (v.cs) { var sx = 400 + v.x * 120, sy = 342 + Math.max(0, v.z) * 16, s = 1 + Math.max(0, v.z) * .07, a = v.z < 0 ? Math.max(0, 1 + v.z / 1.4) : 1; cloaked(g, sx, sy, s, a); }
    /* porch lamp */
    var lg = g.createRadialGradient(400, 120, 4, 400, 120, 260); lg.addColorStop(0, 'rgba(255,200,120,.32)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = lg; g.fillRect(0, 0, 800, 450);
  },
  B: function (g, P) {
    var v = P.visitor, pl = P.plunger, gl = P.glass;
    var bg = g.createLinearGradient(0, 0, 0, 450); bg.addColorStop(0, '#3a2a1c'); bg.addColorStop(1, '#1a120c'); g.fillStyle = bg; g.fillRect(0, 0, 800, 450);
    /* brass plate */
    g.fillStyle = '#b08a3a'; rr(g, 230, 60, 340, 330, 26); g.fill(); g.strokeStyle = '#6a4a1a'; g.lineWidth = 6; g.stroke();
    text(g, 'RING', 400, 112, '700 30px Georgia,serif', '#4a2e0a', 'center');
    /* glass cover over the lower half: reflections live here */
    g.fillStyle = 'rgba(170,200,220,.16)'; rr(g, 262, 250, 276, 120, 14); g.fill(); g.strokeStyle = 'rgba(220,240,255,.35)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 6; g.beginPath(); g.moveTo(280, 360); g.lineTo(330, 262); g.stroke();
    /* the plunger: its cap travels in when pressed */
    var dep = pl.ct; g.fillStyle = '#6a4a1a'; g.beginPath(); g.ellipse(400, 200, 62, 62, 0, 0, 6.3); g.fill();
    var r = 50 - dep * 12; g.fillStyle = '#f0d080'; g.beginPath(); g.ellipse(400, 200 + dep * 6, r, r, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(0,0,0,' + (.1 + dep * .35) + ')'; g.beginPath(); g.ellipse(400, 200 + dep * 6, r, r, 0, 0, 6.3); g.fill();
    g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(386, 186 + dep * 6, 12 - dep * 4, 8 - dep * 3, -.6, 0, 6.3); g.fill();
    /* a gloved hand at the first ring */
    if (v.cs && pl.hold) { g.fillStyle = '#1a1220'; g.beginPath(); g.ellipse(470, 210 + dep * 4, 64, 34, -.3, 0, 6.3); g.fill(); g.fillRect(470, 196, 160, 40); }
    /* faint skeletal fingertips, only as a reflection in the glass (second ring) */
    if (gl.cs > .01) { g.save(); g.globalAlpha = .38 * gl.cs; g.strokeStyle = '#f4f0e0'; g.lineCap = 'round';
      for (var i = 0; i < 4; i++) { var fx = 352 + i * 24, fy = 262; g.lineWidth = 5; g.beginPath(); g.moveTo(fx, fy + 40); g.lineTo(fx + 2, fy + 18); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(fx + 2, fy + 16); g.lineTo(fx + 3, fy + 4); g.stroke(); g.fillStyle = '#f4f0e0'; g.beginPath(); g.arc(fx + 2, fy + 17, 3, 0, 6.3); g.fill(); }
      g.restore(); }
  }
};
/* ───────── EMPTY CABINET ───────── */
function cabinetFront(g, x, label, screen) {
  g.fillStyle = '#1a1030'; g.beginPath(); g.moveTo(x - 80, 380); g.lineTo(x - 80, 110); g.lineTo(x - 60, 80); g.lineTo(x + 60, 80); g.lineTo(x + 80, 110); g.lineTo(x + 80, 380); g.closePath(); g.fill();
  g.fillStyle = '#e2b24a'; g.fillRect(x - 64, 88, 128, 20); text(g, label, x, 103, '700 13px "Courier New",monospace', '#2a1300', 'center');
  g.fillStyle = '#05080a'; g.fillRect(x - 58, 118, 116, 92); screen(x - 58, 118, 116, 92);
  g.fillStyle = '#2a1a40'; g.fillRect(x - 76, 226, 152, 40); g.fillStyle = '#c03030'; g.beginPath(); g.arc(x - 30, 240, 7, 0, 6.3); g.fill(); g.fillStyle = '#e0e040'; g.beginPath(); g.arc(x + 20, 244, 6, 0, 6.3); g.fill(); g.beginPath(); g.arc(x + 40, 244, 6, 0, 6.3); g.fill();
}
D.cabinet = {
  A: function (g, P) {
    var p = P.player, m1 = P.m1, m2 = P.m2, t = P._t;
    g.fillStyle = '#0c0814'; g.fillRect(0, 0, 800, 450);
    for (var i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1a0e24' : '#160c20'; g.fillRect(i * 90, 0, 90, 360); }
    g.fillStyle = '#20142a'; g.fillRect(0, 360, 800, 90); for (i = 0; i < 16; i++) for (var j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#2a1a36' : '#1c1028'; g.fillRect(i * 50, 360 + j * 30, 50, 30); }
    cabinetFront(g, 250, 'MACHINE 1', function (x, y, w, h) { g.fillStyle = '#0a2a1a'; g.fillRect(x, y, w, h); g.fillStyle = '#5dff9a'; g.fillRect(x + 10 + m1.cs * (w - 30), y + 40, 10, 10); text(g, 'SCORE 0420', x + w / 2, y + 20, '700 10px "Courier New",monospace', '#5dff9a', 'center'); });
    cabinetFront(g, 550, 'MACHINE 2', function (x, y, w, h) {
      if (m2.ct) { g.fillStyle = Math.floor(t * 6) % 2 ? '#ffd24a' : '#ff4a8a'; g.fillRect(x, y, w, h); text(g, 'WINNER!', x + w / 2, y + 52, '900 22px "Courier New",monospace', '#1a0a1a', 'center'); }
      else { g.fillStyle = '#081018'; g.fillRect(x, y, w, h); text(g, 'INSERT COIN', x + w / 2, y + 50, '700 10px "Courier New",monospace', 'rgba(120,180,255,.5)', 'center'); }
    });
    if (m2.ct) { g.strokeStyle = 'rgba(255,220,120,.7)'; g.lineWidth = 3; for (i = 1; i <= 3; i++) { g.beginPath(); g.arc(550, 150, 70 + i * 22 + (t * 50 % 22), -.5, .5); g.stroke(); g.beginPath(); g.arc(550, 150, 70 + i * 22 + (t * 50 % 22), Math.PI - .5, Math.PI + .5); g.stroke(); } text(g, '♪ ♫', 660, 90, '700 26px Georgia,serif', '#ffd77a', 'center'); }
    var sx = 400 + p.x * 150, s = 1.25; player(g, sx, 420, s);
  },
  B: function (g, P) {
    var p = P.player, sh = P.shadow, m1 = P.m1, m2 = P.m2, t = P._t;
    g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, 800, 450);
    /* top-down: two control panels, the screens' glow at the top edge */
    [[230, m1.ct ? '#1a5a3a' : '#101418'], [570, m2.ct ? (Math.floor(t * 6) % 2 ? '#7a6a20' : '#6a2040') : '#101418']].forEach(function (c) { g.fillStyle = c[1]; g.fillRect(c[0] - 120, 20, 240, 60); g.fillStyle = '#2a1a40'; rr(g, c[0] - 140, 120, 280, 150, 14); g.fill(); g.fillStyle = '#c03030'; g.beginPath(); g.arc(c[0] - 50, 190, 14, 0, 6.3); g.fill(); g.fillStyle = '#e0e040'; g.beginPath(); g.arc(c[0] + 40, 180, 11, 0, 6.3); g.fill(); g.beginPath(); g.arc(c[0] + 70, 200, 11, 0, 6.3); g.fill(); });
    text(g, '1', 230, 110, '700 16px "Courier New",monospace', '#e2b24a', 'center'); text(g, '2', 570, 110, '700 16px "Courier New",monospace', '#e2b24a', 'center');
    /* the player's head and hands at machine 1 */
    var px = 400 + p.x * 170; if (Math.abs(p.x + 1) < .3) { g.fillStyle = '#e0b890'; g.beginPath(); g.ellipse(px - 60 + m1.cs * 6, 210, 16, 11, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(px + 50, 196, 14, 10, 0, 0, 6.3); g.fill(); }
    g.fillStyle = '#c03030'; g.beginPath(); g.arc(px, 330, 34, 0, 6.3); g.fill(); g.fillStyle = '#2a4a6a'; g.fillRect(px - 50, 360, 100, 90);
    /* the shadow at machine 2 */
    if (sh.cs > .01) { g.save(); g.globalAlpha = .85 * sh.cs; g.fillStyle = '#000'; g.beginPath(); g.ellipse(570, 340, 46, 40, 0, 0, 6.3); g.fill(); g.fillRect(510, 360, 120, 90);
      g.beginPath(); g.ellipse(520 + sh.ct * 10, 196 + sh.ct * 6, 22, 14, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(612, 190, 18, 12, 0, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,60,60,.8)'; g.fillRect(556, 330, 6, 4); g.fillRect(578, 330, 6, 4); g.restore(); }
  }
};
/* ───────── WRONG DOOR (live): CAM A sees only the east mirror, CAM B looks back from the real exit lane ───────── */
function exitSign(g, x, y, s, mirrored) { g.save(); g.translate(x, y); g.scale(mirrored ? -s : s, s); g.fillStyle = '#200608'; g.fillRect(-36, -16, 72, 24); text(g, 'EXIT', 0, 2, '700 18px Georgia,serif', '#ff6a5a', 'center'); g.restore(); }
D.door = {
  A: function (g, P, c) {
    var G = c.geom, V = c.viewer, f = 1232, p = P.performer;
    function sx(u) { return 400 + u * f; } function sy(y, depth) { return 225 - (y - 1.6) / depth * f; }
    g.fillStyle = '#120c14'; g.fillRect(0, 0, 800, 450);
    var half = G.mirrorW / 2, d0 = G.mirrorX - V.x, gx0 = sx(-half / d0), gx1 = sx(half / d0), gy0 = sy(3.7, d0), gy1 = sy(.3, d0);
    g.fillStyle = '#c9a04a'; g.fillRect(gx0 - 16, gy0 - 16, gx1 - gx0 + 32, gy1 - gy0 + 32);
    g.save(); g.beginPath(); g.rect(gx0, gy0, gx1 - gx0, gy1 - gy0); g.clip();
    /* the reflected hall: its far (reflected west) wall, marble floor */
    g.fillStyle = '#2a2236'; g.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    var wd = 2 * G.mirrorX - 16 - V.x; g.fillStyle = '#3a2e40'; g.fillRect(0, sy(5, wd), 800, sy(0, wd) - sy(5, wd));
    g.fillStyle = '#4a3a32'; g.beginPath(); g.moveTo(0, 450); g.lineTo(0, sy(0, wd)); g.lineTo(800, sy(0, wd)); g.lineTo(800, 450); g.fill();
    /* the door that exists only in the glass, at the reflected position of the false door; its sign is mirrored */
    var fd = 2 * G.mirrorX - G.falseDoor.x - V.x, dw = 1.0 / fd * f;
    g.fillStyle = '#0a0608'; g.fillRect(400 - dw, sy(3.2, fd), dw * 2, sy(0, fd) - sy(3.2, fd)); g.strokeStyle = '#c9a04a'; g.lineWidth = 4; g.strokeRect(400 - dw, sy(3.2, fd), dw * 2, sy(0, fd) - sy(3.2, fd));
    exitSign(g, 400, sy(3.85, fd), f / fd / 60, true);
    /* the reflected performer, only where the sight line meets the glass */
    if (p.cs) { var gv = c.glassView(p.x, p.z); if (gv && gv.onGlass) performer(g, sx(gv.u), sy(0, gv.depth), 1.8 / gv.depth * f / 100, true, !!p.hold); }
    g.fillStyle = 'rgba(200,220,255,.08)'; g.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 10; g.beginPath(); g.moveTo(gx0 + 40, gy1); g.lineTo(gx0 + 160, gy0); g.stroke();
    g.restore();
  },
  B: function (g, P, c) {
    var G = c.geom, f = 520, cam = { x: G.lane.x, z: G.lane.zEnter - 5 }, p = P.performer, me = P.player;
    function sx(x, z) { return 400 - (x - cam.x) / (z - cam.z) * f; } function sy(y, z) { return 225 - (y - 1.6) / (z - cam.z) * f; }
    g.fillStyle = '#100a0c'; g.fillRect(0, 0, 800, 450);
    var zE = G.lane.zEnter, zN = cam.z + .6;
    /* lane walls (x ± 1) from the camera to the hall, then the hall beyond */
    g.fillStyle = '#2a1c22'; g.beginPath(); g.moveTo(sx(G.lane.x + 1, zN), sy(3.6, zN)); g.lineTo(sx(G.lane.x + 1, zE), sy(3.6, zE)); g.lineTo(sx(G.lane.x + 1, zE), sy(0, zE)); g.lineTo(sx(G.lane.x + 1, zN), sy(0, zN)); g.fill();
    g.fillStyle = '#34222a'; g.beginPath(); g.moveTo(sx(G.lane.x - 1, zN), sy(3.6, zN)); g.lineTo(sx(G.lane.x - 1, zE), sy(3.6, zE)); g.lineTo(sx(G.lane.x - 1, zE), sy(0, zE)); g.lineTo(sx(G.lane.x - 1, zN), sy(0, zN)); g.fill();
    g.fillStyle = '#3a2a22'; g.beginPath(); g.moveTo(sx(G.lane.x + 1, zN), sy(0, zN)); g.lineTo(sx(G.lane.x + 1, zE), sy(0, zE)); g.lineTo(sx(G.lane.x - 1, zE), sy(0, zE)); g.lineTo(sx(G.lane.x - 1, zN), sy(0, zN)); g.fill();
    var hx0 = sx(G.lane.x + 1, zE), hx1 = sx(G.lane.x - 1, zE); g.fillStyle = '#2a2236'; g.fillRect(hx0, sy(3.2, zE), hx1 - hx0, sy(0, zE) - sy(3.2, zE));
    g.fillStyle = '#4a3a32'; g.fillRect(hx0, sy(0, 18), hx1 - hx0, sy(0, zE) - sy(0, 18));
    exitSign(g, 400, sy(3.6, zE), .9, false);
    var people = []; if (me && me.cs && me.z > cam.z + .8) people.push({ x: me.x, z: me.z, me: true }); if (p.cs && p.z > cam.z + .8) people.push({ x: p.x, z: p.z });
    people.sort(function (a, b) { return b.z - a.z; }).forEach(function (q) { var s = 1.8 / (q.z - cam.z) * f / 100, x = sx(q.x, q.z); if (x < -60 || x > 860) return; if (q.me) { g.save(); g.globalAlpha = .7; g.fillStyle = '#6a1428'; rr(g, x - 14 * s, sy(1.5, q.z), 28 * s, 150 * s * .6, 6 * s); g.fill(); g.fillStyle = '#1a1015'; g.fillRect(x - 10 * s, sy(1.9, q.z), 20 * s, 28 * s); text(g, 'you', x, sy(2.2, q.z), '600 ' + Math.max(10, 14 * s) + 'px -apple-system,sans-serif', '#ffe9b0', 'center'); g.restore(); } else performer(g, x, sy(0, q.z), s, false, false); });
  }
};
/* the overlay: scanlines, RECONSTRUCTION, camera name, the run clock, and a sound badge that also works with sound off */
D.overlay = function (g, camLabel, clock, t, snd) {
  g.fillStyle = 'rgba(0,0,0,.18)'; for (var y = 0; y < 450; y += 3) g.fillRect(0, y, 800, 1);
  var vg = g.createRadialGradient(400, 225, 200, 400, 225, 520); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = vg; g.fillRect(0, 0, 800, 450);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(14, 14, 300, 30); g.fillRect(560, 406, 226, 32);
  text(g, camLabel, 24, 35, '700 16px "Courier New",monospace', '#c8ffe0');
  g.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a2a' : '#7a1a14'; g.beginPath(); g.arc(578, 422, 6, 0, 6.3); g.fill();
  text(g, 'RUN ' + clock, 592, 429, '700 18px "Courier New",monospace', '#ffd77a');
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(14, 406, 300, 32); text(g, 'RECONSTRUCTION \u00b7 from this run', 24, 428, '700 13px "Courier New",monospace', '#c8d8ff');
  if (snd && snd.a > 0) { var a = snd.a; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffe08a'; g.lineWidth = 4; for (var i = 0; i < 3; i++) { g.beginPath(); g.arc(snd.x, snd.y, 20 + i * 16 + (1 - a) * 30, 0, 6.3); g.stroke(); }
    g.fillStyle = 'rgba(40,20,0,.85)'; g.fillRect(640, 14, 146, 34); text(g, '\u266a ' + snd.label.toUpperCase(), 712, 37, '700 16px "Courier New",monospace', '#ffe08a', 'center'); g.restore(); }
};
})();
