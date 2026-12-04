/* core.js · MH-LABYRINTH shared helpers: seeded random, procedural canvas textures, quad accumulator, the top-hat avatar.
 * Everything is generated locally. Three.js r158 comes from ./vendor. */
(function () {
'use strict';
var T = THREE, MH = window.MH = window.MH || {};
MH.T = T;
MH.rng = function (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
var TAU = Math.PI * 2;
function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rgb(hex, k) { k = k === undefined ? 1 : k; return 'rgb(' + Math.min(255, ((hex >> 16) & 255) * k | 0) + ',' + Math.min(255, ((hex >> 8) & 255) * k | 0) + ',' + Math.min(255, (hex & 255) * k | 0) + ')'; }
MH.cnv = cnv; MH.rgb = rgb;
var ANI = 4;
MH.setAniso = function (n) { ANI = n; };
MH.tex = function (c, rx, ry, srgb) {
  var t = new T.CanvasTexture(c); if (srgb !== false) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = ANI; return t;
};
var P = MH.paint = {};
P.damask = function (bg, fg, seed, wear) {
  var S = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 9), i;
  g.fillStyle = rgb(bg); g.fillRect(0, 0, S, S);
  for (i = 0; i < S; i += 32) { g.fillStyle = rgb(bg, 1.14); g.fillRect(i, 0, 14, S); }
  g.strokeStyle = rgb(fg); g.globalAlpha = .38; g.lineWidth = 2;
  for (i = -1; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128 + 128, 128); g.lineTo(i * 128, 256); g.moveTo(i * 128 + 128, 0); g.lineTo(i * 128, 128); g.lineTo(i * 128 + 128, 256); g.stroke(); }
  g.globalAlpha = .55; g.fillStyle = rgb(fg);
  [[0, 0], [128, 0], [0, 128], [128, 128], [256, 0], [256, 128], [0, 256], [128, 256], [256, 256]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 9, 14, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(p[0], p[1], 16, 5, 0, 0, TAU); g.fill(); });
  [[64, 64], [192, 64], [64, 192], [192, 192]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 6, 0, TAU); g.fill(); g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 15, 0, TAU); g.stroke(); });
  g.globalAlpha = 1;
  for (i = 0; i < 2600; i++) { g.fillStyle = 'rgba(0,0,0,' + (.03 + r() * .06) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  if (wear) for (i = 0; i < 7; i++) { var cx = r() * S, cy = r() * S, rr = 30 + r() * 60, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, 'rgba(0,0,0,.28)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S); }
  return c;
};
P.wood = function (base, seed, rows, vertical) {
  var S = 512, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 3), n = rows || 8, ph = S / n, p, l, i;
  for (p = 0; p < n; p++) {
    g.fillStyle = rgb(base, .78 + r() * .4); g.fillRect(0, p * ph, S, ph);
    for (l = 0; l < 22; l++) { g.strokeStyle = 'rgba(' + (r() < .5 ? '30,12,4' : '255,210,150') + ',' + (.05 + r() * .08) + ')'; g.lineWidth = .6 + r() * 1.4; var y0 = p * ph + r() * ph; g.beginPath(); g.moveTo(0, y0); for (var x = 0; x <= S; x += 64) g.lineTo(x, y0 + Math.sin(x * .02 + l) * 2.2); g.stroke(); }
    g.fillStyle = 'rgba(15,5,2,.6)'; g.fillRect(0, p * ph, S, 2); g.fillStyle = 'rgba(15,5,2,.45)'; g.fillRect(r() * S, p * ph, 2, ph);
  }
  for (i = 0; i < 1400; i++) { g.fillStyle = 'rgba(0,0,0,' + (.03 + r() * .05) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  if (vertical) { var c2 = cnv(S, S), g2 = c2.getContext('2d'); g2.translate(S / 2, S / 2); g2.rotate(Math.PI / 2); g2.drawImage(c, -S / 2, -S / 2); return c2; }
  return c;
};
P.panel = function (base, seed) {      // wainscot: raised wooden panels
  var S = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 4), i;
  g.fillStyle = rgb(base, .9); g.fillRect(0, 0, S, S);
  for (i = 0; i < 2; i++) { var x = 12 + i * 124; g.fillStyle = rgb(base, 1.12); g.fillRect(x, 16, 108, 224); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.strokeRect(x, 16, 108, 224); g.strokeStyle = 'rgba(255,220,160,.25)'; g.lineWidth = 1.5; g.strokeRect(x + 8, 24, 92, 208); }
  for (i = 0; i < 40; i++) { g.strokeStyle = 'rgba(30,12,4,.12)'; g.lineWidth = 1; var y = r() * S; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + r() * 8, 160, y - r() * 8, S, y); g.stroke(); }
  for (i = 0; i < 1500; i++) { g.fillStyle = 'rgba(0,0,0,' + (r() * .08) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  return c;
};
P.checker = function (c1, c2, seed, inlay) {
  var S = 512, H = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 1), i, j, k;
  for (j = 0; j < 2; j++) for (i = 0; i < 2; i++) {
    var col = (i + j) % 2 ? c1 : c2, x = i * H, y = j * H, gr = g.createLinearGradient(x, y, x + H, y + H); gr.addColorStop(0, rgb(col, 1.08)); gr.addColorStop(1, rgb(col, .9)); g.fillStyle = gr; g.fillRect(x, y, H, H);
    g.save(); g.beginPath(); g.rect(x, y, H, H); g.clip();
    for (k = 0; k < 7; k++) { g.strokeStyle = 'rgba(' + (((i + j) % 2) ? '255,240,220' : '0,0,0') + ',' + (.05 + r() * .06) + ')'; g.lineWidth = 1.2; g.beginPath(); var px = x + r() * H, py = y + r() * H; g.moveTo(px, py); for (var s = 0; s < 5; s++) { px += (r() - .4) * 50; py += (r() - .4) * 50; g.lineTo(px, py); } g.stroke(); }
    for (k = 0; k < 4; k++) { var cx = x + r() * H, cy = y + r() * H, rr = 30 + r() * 60, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, 'rgba(255,235,210,' + (.06 + r() * .06) + ')'); rg.addColorStop(1, 'rgba(255,235,210,0)'); g.fillStyle = rg; g.fillRect(x, y, H, H); }
    g.restore();
    if (inlay) { g.strokeStyle = rgb(inlay); g.globalAlpha = .4; g.lineWidth = 2; g.strokeRect(x + 14, y + 14, H - 28, H - 28); g.globalAlpha = 1; }
  }
  for (k = 0; k < 2600; k++) { g.fillStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,245,230') + ',' + (.03 + r() * .05) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  g.strokeStyle = 'rgba(255,250,235,.1)'; g.lineWidth = 1; for (k = 0; k < 40; k++) { var sx = r() * S, sy = r() * S, a = r() * TAU, l = 10 + r() * 50; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(20,8,8,.7)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S); g.beginPath(); g.moveTo(H, 0); g.lineTo(H, S); g.moveTo(0, H); g.lineTo(S, H); g.stroke();
  return c;
};
P.velvet = function (base, seed, wear) {
  var W = 256, c = cnv(W, W), g = c.getContext('2d'), r = MH.rng(seed || 5), x, i;
  for (x = 0; x < W; x++) { var f = .5 + .5 * Math.sin(x / W * TAU * 6 + Math.sin(x / W * TAU * 2) * 1.4); g.fillStyle = rgb(base, .5 + .75 * f); g.fillRect(x, 0, 1, W); }
  var vg = g.createLinearGradient(0, 0, 0, W); vg.addColorStop(0, 'rgba(0,0,0,.28)'); vg.addColorStop(.4, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = vg; g.fillRect(0, 0, W, W);
  for (i = 0; i < 3500; i++) { g.fillStyle = 'rgba(' + (r() < .5 ? '255,160,150' : '0,0,0') + ',' + (.02 + r() * .05) + ')'; g.fillRect(r() * W, r() * W, 1, 1 + r() * 3); }
  for (i = 0; i < 7; i++) { var cx = r() * W, cy = r() * W, rr = 16 + r() * 34, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, 'rgba(210,150,140,' + (.13 * (wear == null ? .6 : wear)) + ')'); rg.addColorStop(1, 'rgba(210,150,140,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, W); }
  return c;
};
P.brass = function (seed) {
  var S = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 11), i;
  g.fillStyle = '#b8924a'; g.fillRect(0, 0, S, S);
  for (i = 0; i < 40; i++) { var cx = r() * S, cy = r() * S, rr = 12 + r() * 50, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, r() < .6 ? 'rgba(80,45,10,.28)' : 'rgba(255,225,150,.2)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S); }
  for (i = 0; i < 1200; i++) { g.fillStyle = 'rgba(50,25,5,' + (.05 + r() * .12) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  return c;
};
P.marble = function (seed) {
  var S = 512, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 2), i, j;
  for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { var odd = (i + j) % 2, gr = g.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128); gr.addColorStop(0, odd ? '#d8d2c4' : '#c4baa8'); gr.addColorStop(1, odd ? '#bfb7a6' : '#a89c88'); g.fillStyle = gr; g.fillRect(i * 128, j * 128, 128, 128); }
  g.strokeStyle = 'rgba(70,60,60,.28)'; g.lineWidth = 1; for (i = 0; i < 46; i++) { g.beginPath(); var x = r() * S, y = r() * S; g.moveTo(x, y); for (j = 0; j < 7; j++) { x += (r() - .5) * 70; y += (r() - .3) * 50; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(30,20,20,.6)'; g.lineWidth = 3; for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
  return c;
};
P.stone = function (seed) {
  var S = 512, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 6), i, j;
  for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { var s = 74 + r() * 26; g.fillStyle = 'rgb(' + s + ',' + (s - 6) + ',' + (s - 12) + ')'; g.fillRect(i * 128, j * 128, 128, 128); }
  for (i = 0; i < 1800; i++) { g.fillStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,240,220') + ',' + (r() * .07) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 2); }
  g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 3; for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
  for (i = 0; i < 9; i++) { g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.4; g.beginPath(); var x = r() * S, y = r() * S; g.moveTo(x, y); for (j = 0; j < 4; j++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
  return c;
};
P.rock = function (seed) {
  var S = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 8), i;
  var gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#3a2c2a'); gr.addColorStop(.4, '#1a1214'); gr.addColorStop(1, '#030206'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (i = 0; i < 80; i++) { g.fillStyle = 'rgba(0,0,0,' + (.1 + r() * .25) + ')'; g.fillRect(0, r() * S, S, 1 + r() * 4); g.fillStyle = 'rgba(255,220,190,' + (r() * .05) + ')'; g.fillRect(0, r() * S, S, 1); }
  return c;
};
P.planks = function (seed) {                 // warm golden bridge planks
  var S = 256, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 31), i;
  var gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, '#b8782a'); gr.addColorStop(.5, '#f0c860'); gr.addColorStop(1, '#a86a22'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (i = 0; i < 30; i++) { g.strokeStyle = 'rgba(80,40,6,' + (.1 + r() * .15) + ')'; g.lineWidth = 1 + r() * 2; var y = r() * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (r() - .5) * 6); g.stroke(); }
  g.strokeStyle = 'rgba(60,30,4,.7)'; g.lineWidth = 4; g.strokeRect(0, 0, S, S);
  g.fillStyle = 'rgba(255,240,170,.9)'; [[22, 24], [S - 22, 24], [22, S - 24], [S - 22, S - 24]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 5, 0, TAU); g.fill(); });
  return c;
};
P.dust = function (seed) {                   // glass scratches + smudge (alpha)
  var S = 512, c = cnv(S, S), g = c.getContext('2d'), r = MH.rng(seed || 21), i;
  g.lineCap = 'round';
  for (i = 0; i < 34; i++) { var x = r() * S, y = r() * S, a = (r() < .6 ? -.9 : .5) + (r() - .5) * .5, l = 30 + r() * 170; g.strokeStyle = 'rgba(255,255,255,' + (.1 + r() * .18) + ')'; g.lineWidth = .6 + r() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (i = 0; i < 6; i++) { var cx = r() * S, cy = r() * S, rr = 50 + r() * 100, rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, 'rgba(255,255,255,.07)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S); }
  for (i = 0; i < 220; i++) { g.fillStyle = 'rgba(255,255,255,' + (r() * .12) + ')'; g.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5); }
  return c;
};
P.painted = function () {                    // a faded flat painting of a corridor: the 2D layer of the past
  var W = 512, H = 640, c = cnv(W, H), g = c.getContext('2d'), r = MH.rng(77), i;
  var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a1a14'); sky.addColorStop(.55, '#6a4630'); sky.addColorStop(1, '#2a1a14'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  var vx = W * .5, vy = H * .46;
  g.strokeStyle = 'rgba(230,190,110,.55)'; g.lineWidth = 3;
  [[0, 0], [W, 0], [0, H], [W, H]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(vx, vy); g.stroke(); });
  for (i = 1; i < 7; i++) { var k = 1 - i / 7, s = k * k; g.strokeStyle = 'rgba(230,190,110,' + (.5 * k + .1) + ')'; g.strokeRect(vx - W * .5 * s - 1, vy - H * .46 * s, W * s, H * s * .92); }
  var gl = g.createRadialGradient(vx, vy, 0, vx, vy, 120); gl.addColorStop(0, 'rgba(255,220,140,.95)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  for (i = 0; i < 1800; i++) { g.fillStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,230,190') + ',' + (r() * .12) + ')'; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 2); }
  var vg = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return c;
};
P.tornCurtain = function () {                // velvet with a ragged tear: alpha-cut
  var W = 256, H = 384, c = cnv(W, H), g = c.getContext('2d'), r = MH.rng(13), x, i;
  for (x = 0; x < W; x++) { var f = .5 + .5 * Math.sin(x / W * TAU * 5 + Math.sin(x / W * TAU * 2) * 1.1); g.fillStyle = rgb(0x6a1020, .5 + .8 * f); g.fillRect(x, 0, 1, H); }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, W, 16);
  for (i = 0; i < 2200; i++) { g.fillStyle = 'rgba(' + (r() < .5 ? '255,170,150' : '0,0,0') + ',' + (r() * .08) + ')'; g.fillRect(r() * W, r() * H, 1, 1 + r() * 3); }
  g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.moveTo(W * .5, H * .12); var y = H * .12, k = 0;
  while (y < H * .78) { y += 14 + r() * 22; g.lineTo(W * (.5 + (r() - .5) * .16 - k * .01), y); k++; }
  g.lineTo(W * .5 + 20, H * .8); y = H * .8; while (y > H * .12) { y -= 14 + r() * 22; g.lineTo(W * (.5 + .2 + (r() - .5) * .16 + (r() - .5) * .08), y); }
  g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, H * .86); for (x = 0; x <= W; x += 12) g.lineTo(x, H * (.9 + r() * .1)); g.lineTo(W, H); g.lineTo(0, H); g.fill();      // ragged hem
  g.globalCompositeOperation = 'source-over';
  return c;
};
P.exitSign = function (txt) {
  var c = cnv(256, 80), g = c.getContext('2d'); g.fillStyle = '#1a0a10'; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#d6aa4a'; g.lineWidth = 5; g.strokeRect(5, 5, 246, 70);
  g.fillStyle = '#ffe9a8'; g.font = '700 38px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 42); return c;
};
P.glow = function () {
  var c = cnv(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
};
/* ───────── quad accumulator: one merged BufferGeometry per material ───────── */
MH.Acc = function () { this.pos = []; this.nor = []; this.uv = []; this.idx = []; };
MH.Acc.prototype.quad = function (a, b, c, d, uvs) {      // a,b,c,d are [x,y,z] counter-clockwise seen from the front
  var i0 = this.pos.length / 3, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  for (var i = 0; i < 4; i++) this.nor.push(nx, ny, nz);
  uvs = uvs || [0, 0, 1, 0, 1, 1, 0, 1]; this.uv.push.apply(this.uv, uvs);
  this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
};
MH.Acc.prototype.geometry = function () {
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); g.computeBoundingSphere(); return g;
};
/* ───────── the player's look: top hat and burgundy coat (same costume as the earlier rooms) ───────── */
MH.avatar = function (o) {
  o = o || {}; var g = new T.Group(), ghost = !!o.ghost, coatM, trimM, darkM, skinM, bandM, list = [];
  if (ghost) { coatM = trimM = darkM = skinM = bandM = new T.MeshBasicMaterial({ color: o.color || 0xffe2a0, transparent: true, opacity: o.opacity || .62, blending: T.AdditiveBlending, depthWrite: false }); list.push(coatM); }
  else { coatM = new T.MeshStandardMaterial({ color: 0x6a1428, roughness: .78 }); trimM = new T.MeshStandardMaterial({ color: 0xd9a63a, roughness: .35, metalness: 1 }); darkM = new T.MeshStandardMaterial({ color: 0x1a1015, roughness: .6, metalness: .1 }); skinM = new T.MeshStandardMaterial({ color: 0xd6a384, roughness: .7 }); bandM = new T.MeshStandardMaterial({ color: 0x8a1c2c, roughness: .7 }); list.push(coatM, trimM, darkM, skinM, bandM); }
  var rig = new T.Group(); g.add(rig);
  function mk(geo, mat, x, y, z, par) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); (par || rig).add(m); return m; }
  var legs = [], arms = [], i;
  [-1, 1].forEach(function (sx) { var pv = new T.Group(); pv.position.set(sx * .1, .88, 0); rig.add(pv); mk(new T.CylinderGeometry(.075, .064, .74, 10), darkM, 0, -.4, 0, pv); mk(new T.CylinderGeometry(.08, .09, .2, 10), darkM, 0, -.77, 0, pv); mk(new T.BoxGeometry(.14, .07, .25), darkM, 0, -.86, .06, pv); legs.push(pv); });
  var prof = [[0, .5], [.27, .5], [.27, .56], [.245, .82], [.2, 1.08], [.185, 1.27], [.215, 1.38], [.14, 1.46], [0, 1.47]].map(function (p) { return new T.Vector2(p[0], p[1]); });
  var coat = mk(new T.LatheGeometry(prof, 20), coatM, 0, 0, 0); coat.scale.z = .7;
  var hem = mk(new T.TorusGeometry(.272, .014, 6, 24), trimM, 0, .52, 0); hem.rotation.x = Math.PI / 2; hem.scale.y = .7;
  for (i = 0; i < 6; i++) { var y = .68 + i * .1, rr = (.27 - (y - .5) * .09) * .7; mk(new T.SphereGeometry(.014, 6, 5), trimM, -.04, y, rr + .005); mk(new T.SphereGeometry(.014, 6, 5), trimM, .04, y, rr + .005); }
  [-1, 1].forEach(function (sx) { var pv = new T.Group(); pv.position.set(sx * .235, 1.36, 0); rig.add(pv); mk(new T.CylinderGeometry(.052, .045, .56, 8), coatM, 0, -.29, 0, pv); mk(new T.SphereGeometry(.05, 8, 6), skinM, 0, -.62, 0, pv); mk(new T.SphereGeometry(.062, 8, 6), trimM, 0, .02, 0, pv); arms.push(pv); });
  mk(new T.SphereGeometry(.112, 14, 10), skinM, 0, 1.59, 0);
  mk(new T.CylinderGeometry(.205, .205, .018, 18), darkM, 0, 1.69, 0); mk(new T.CylinderGeometry(.122, .135, .25, 16), darkM, 0, 1.82, 0); mk(new T.CylinderGeometry(.139, .139, .05, 16), bandM, 0, 1.72, 0);
  return { group: g, rig: rig, legs: legs, arms: arms, mats: list,
    walk: function (ph, amp) { legs[0].rotation.x = Math.sin(ph) * .75 * amp; legs[1].rotation.x = -Math.sin(ph) * .75 * amp; arms[0].rotation.x = -Math.sin(ph) * .55 * amp; arms[1].rotation.x = Math.sin(ph) * .55 * amp; rig.position.y = Math.abs(Math.sin(ph)) * .03 * amp; },
    setLayer: function (n) { g.traverse(function (c) { c.layers.set(n); }); } };
};
})();
