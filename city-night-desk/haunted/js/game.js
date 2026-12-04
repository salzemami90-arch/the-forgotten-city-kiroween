/* Haunted Room – backstage playtest. One room, fully local and deterministic.
 * The "assistant" is a scripted command matcher (no network, no AI service). Plain script for file:// in Safari. */
(function () {
"use strict";

var W = 1280, H = 720, DT = 1 / 60, SPEED = 210;
var FL = { x0: 50, x1: 1210, y0: 235, y1: 690 };
var DOOR = { y0: 455, y1: 585 };
var TERM = { x0: 165, x1: 295, y0: 290, y1: 360 };
var STG = { x0: 580, x1: 820, y0: 250, y1: 340 };
var CRATE = { x0: 980, x1: 1060, y0: 300, y1: 380 };
var BLOCKS = [TERM, STG, CRATE];
// stage close-up
var MARKS = [{ x: 420, y: 500 }, { x: 640, y: 500 }, { x: 860, y: 500 }];
var PCOL = ['#d9534f', '#e8c04a', '#4aa3e8'];
var PUP_START = { x: 830, y: 450 };            // puppet 2 begins off its mark
var SNAP = 30;
var SB = { x0: 250, x1: 1030, y0: 430, y1: 585 };   // where the puppet may stand

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function rdist(px, py, r) { return Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1)); }
function $(id) { return document.getElementById(id); }

var cv = $('c'), ctx = cv.getContext('2d');
var dark = document.createElement('canvas'); dark.width = W; dark.height = H; var dctx = dark.getContext('2d');
var elHud = $('hud'), elStat = $('stat'), elPrompt = $('prompt'), btnA = $('btnA');
var elTerm = $('term'), elLog = $('log'), elCmd = $('cmd');
var elStart = $('start'), elEnd = $('end'), elEndStats = $('endStats');

var EMBED = /[?&]embed=1/.test(window.location.search || '');
var S;
function reset() {
  S = {
    mode: 'title', time: 0, p: { x: 120, y: 600, face: 1 }, keys: {},
    msg: '', msgT: 0, msgKind: '',
    termUsed: false, askedDoor: false, stopTried: false, puppetOK: false, stopped: false,
    pup: { x: PUP_START.x, y: PUP_START.y }, drag: false, flash: 0,
    log: [], history: [], hIdx: 0, cmds: 0, curDelay: -1, curT: 0, curHold: 0, t0: 0
  };
}
reset();

function say(text, kind, secs) { S.msg = text; S.msgKind = kind || ''; S.msgT = Math.round((secs || 4) * 60); }

// ---- flow ---------------------------------------------------------------
function start() {
  reset();
  S.mode = 'room'; S.t0 = clock;
  elStart.className = 'overlay hide'; elEnd.className = 'overlay hide'; elTerm.className = 'hide'; elLog.textContent = ''; elCmd.value = '';
}
var clock = 0; function nowSec() { return clock; }

function target() {            // what the soft light points at
  if (S.stopped) return { x: 1185, y: 520, name: 'door' };
  if (S.puppetOK) return { x: 230, y: 340, name: 'terminal' };
  if (S.askedDoor || S.stopTried) return { x: 700, y: 320, name: 'stage' };
  return { x: 230, y: 340, name: 'terminal' };
}

function nearest() {
  var p = S.p, d = [
    { n: 'terminal', d: rdist(p.x, p.y, TERM) },
    { n: 'stage', d: rdist(p.x, p.y, STG) },
    { n: 'door', d: Math.max(0, 1210 - p.x) + (p.y < DOOR.y0 ? DOOR.y0 - p.y : p.y > DOOR.y1 ? p.y - DOOR.y1 : 0) }
  ];
  d.sort(function (a, b) { return a.d - b.d; });
  return d[0].d < 70 ? d[0].n : null;
}

function interact() {
  if (S.mode !== 'room') return;
  var n = nearest();
  if (n === 'terminal') openTerminal();
  else if (n === 'stage') { S.mode = 'stage'; S.drag = false; S.keys = {}; }
  else if (n === 'door') {
    if (S.stopped) say('The exit is open. Walk through.', 'good', 3);
    else say('Locked. The sign above says SHOW IN PROGRESS.', 'bad', 4);
  }
}

function openTerminal() {
  S.mode = 'terminal'; S.keys = {};
  if (!S.termUsed) {
    S.termUsed = true;
    logLines(['STAGE-OS 0.9   [SIMULATED IN-GAME ASSISTANT: SCRIPTED REPLIES, NO REAL AI]', 'THEATER CONTROL ONLINE.', 'TYPE HELP FOR COMMANDS.', '']);
  }
  elTerm.className = ''; renderLog();
  if (elCmd.focus) elCmd.focus();
}
function closeTerminal() { elTerm.className = 'hide'; if (S.mode === 'terminal') S.mode = 'room'; if (elCmd.blur) elCmd.blur(); }
function closeStage() { if (S.mode === 'stage') { S.mode = 'room'; S.drag = false; S.keys = {}; } }

function logLines(a) { for (var i = 0; i < a.length; i++) S.log.push(a[i]); if (S.log.length > 200) S.log = S.log.slice(-200); }
function renderLog() { elLog.textContent = S.log.join('\n'); elLog.scrollTop = elLog.scrollHeight; }

// ---- terminal (scripted) ---------------------------------------------------
function norm(t) { return String(t).toLowerCase().replace(/[^a-z0-9? ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) {
  var m = [], i, j;
  for (i = 0; i <= a.length; i++) { m[i] = [i]; }
  for (j = 1; j <= b.length; j++) m[0][j] = j;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
function has(words, list) { for (var i = 0; i < list.length; i++) if (words.indexOf(list[i]) >= 0) return true; return false; }

function parse(text) {
  var n = norm(text), w = n ? n.split(' ') : [];
  if (!n) return 'empty';
  if (/^(help|\?|h|commands|how)$/.test(n) || n === 'help me') return 'help';
  if (/^(status|stat|state|info|report)$/.test(n)) return 'status';
  if (/^(clear|cls)$/.test(n)) return 'clear';
  if (/^(exit|quit|leave|logoff|log off|bye)$/.test(n)) return 'leave';
  if (has(w, ['open', 'unlock', 'release', 'unseal']) && has(w, ['door', 'doors', 'exit', 'gate'])) return 'open';
  if ((has(w, ['stop', 'end', 'halt', 'cancel', 'finish', 'lower', 'drop', 'close']) && has(w, ['show', 'play', 'performance', 'act', 'curtain', 'curtains'])) ||
      n === 'stop' || n === 'curtain down' || n === 'curtains down' || n === 'end') return 'stop';
  return 'unknown:' + n;
}

function submit(text) {
  if (S.mode !== 'terminal' || S.curDelay >= 0) return;
  var cmd = parse(text), out = [];
  if (cmd === 'empty') { logLines(['C:\\THEATER>']); renderLog(); return; }
  S.cmds++; S.history.push(text); S.hIdx = S.history.length;
  logLines(['C:\\THEATER> ' + text]);
  if (cmd === 'help') {
    out = ['HOW TO USE THIS TERMINAL:', '  Type a command and press ENTER.', '  HELP     this list', '  STATUS   what the system reports', '  CLEAR    wipe the screen', '  EXIT     leave (or press ESC)',
           'THE THEATER ANSWERS PLAIN REQUESTS. TRY ASKING FOR WHAT YOU WANT.'];
  } else if (cmd === 'status') {
    out = ['SHOW:    ' + (S.stopped ? 'STOPPED' : 'RUNNING'), 'CURTAIN: ' + (S.stopped ? 'DOWN' : 'UP'), 'STAGE:   ' + (S.puppetOK ? 'ACT 1 SET' : 'ACT 1 NOT SET'), 'EXIT:    ' + (S.stopped ? 'UNLOCKED' : 'LOCKED')];
  } else if (cmd === 'clear') {
    S.log = []; renderLog(); return;
  } else if (cmd === 'leave') {
    logLines(['LOGGING OFF.']); renderLog(); closeTerminal(); return;
  } else if (cmd === 'open') {
    S.askedDoor = true;
    out = S.stopped ? ['EXIT ALREADY RELEASED. GO THROUGH THE DOOR.'] : ['ACCESS DENIED.', 'THE SHOW IS STILL RUNNING.', 'THE EXIT ONLY RELEASES WHEN THE SHOW STOPS.'];
  } else if (cmd === 'stop') {
    if (S.stopped) out = ['SHOW ALREADY STOPPED.'];
    else if (!S.puppetOK) { S.stopTried = true; out = ['CANNOT STOP SHOW: ACT 1 IS NOT SET.', 'PUPPET 2 IS OFF ITS MARK.', 'CHECK THE STAGE, THEN TRY AGAIN.']; }
    else { S.stopped = true; S.curDelay = 78; out = ['ACT 1 SET. STOPPING SHOW...', 'CURTAIN DOWN.', 'EXIT UNLOCKED.']; }
  } else {
    var n = cmd.slice(8), best = null, bd = 99, cands = ['open door', 'stop show', 'help', 'status', 'clear', 'exit'];
    for (var i = 0; i < cands.length; i++) { var d = lev(n, cands[i]); if (d < bd) { bd = d; best = cands[i]; } }
    out = (bd <= 3 && n.length >= 3) ? ['UNKNOWN COMMAND.', 'DID YOU MEAN: ' + best.toUpperCase() + ' ?  TYPE IT AGAIN.'] : ['UNKNOWN COMMAND: ' + n.toUpperCase(), 'TYPE HELP FOR COMMANDS.'];
  }
  logLines(out.concat([''])); renderLog();
}

// ---- movement / update -------------------------------------------------------
function canStand(x, y) {
  var xmax = FL.x1;
  if (S.stopped && y >= DOOR.y0 + 10 && y <= DOOR.y1 - 10) xmax = 1272;
  if (x < FL.x0 || x > xmax || y < FL.y0 || y > FL.y1) return false;
  for (var i = 0; i < BLOCKS.length; i++) { var b = BLOCKS[i]; if (x > b.x0 - 12 && x < b.x1 + 12 && y > b.y0 - 8 && y < b.y1 + 8) return false; }
  return true;
}

function movePlayer() {
  var k = S.keys, p = S.p;
  var dx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
  var dy = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
  var m = Math.hypot(dx, dy); if (m) { dx /= m; dy /= m; }
  var nx = p.x + dx * SPEED * DT, ny = p.y + dy * SPEED * DT;
  if (!canStand(nx, p.y)) {
    if (!S.stopped && nx > FL.x1 && p.y >= DOOR.y0 && p.y <= DOOR.y1 && S.msgT <= 0) say('Locked. The sign above says SHOW IN PROGRESS.', 'bad', 3);
    nx = p.x;
  }
  if (!canStand(nx, ny)) ny = p.y;
  p.x = nx; p.y = ny; if (dx) p.face = dx > 0 ? 1 : -1;
}

function solvePuppet() {
  S.puppetOK = true; S.pup.x = MARKS[1].x; S.pup.y = MARKS[1].y; S.flash = 1; S.drag = false;
  say('Click! The puppet is on its mark. The stage lights warm up.', 'good', 6);
}
function nudgePuppet(dx, dy) {
  if (S.puppetOK) return;
  S.pup.x = clamp(dx, SB.x0, SB.x1); S.pup.y = clamp(dy, SB.y0, SB.y1);
  if (dist(S.pup, MARKS[1]) < SNAP) solvePuppet();
}

function tick() {
  S.time += DT; clock += DT;
  if (S.flash > 0) S.flash = Math.max(0, S.flash - 0.012);
  if (S.msgT > 0) S.msgT--;
  if (S.mode === 'room') {
    movePlayer();
    if (S.stopped && S.p.x > 1220) finish();
  } else if (S.mode === 'stage' && !S.puppetOK) {
    var k = S.keys, sp = 170 * DT;
    var dx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), dy = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    if (dx || dy) nudgePuppet(S.pup.x + dx * sp, S.pup.y + dy * sp);
  } else if (S.mode === 'terminal' && S.curDelay >= 0) {
    if (--S.curDelay < 0) { closeTerminal(); S.mode = 'curtain'; S.curT = 0; S.curHold = 70; }
  } else if (S.mode === 'curtain') {
    if (S.curT < 1) S.curT = Math.min(1, S.curT + DT / 1.6);
    else if (--S.curHold <= 0) { S.mode = 'room'; say('The curtain is down. The exit is unlocked.', 'good', 7); }
  }
}

function finish() {
  S.mode = 'done';
  if (EMBED) { try { window.parent.postMessage({ type: 'haunted-done', cmds: S.cmds, secs: Math.round(nowSec() - S.t0) }, '*'); } catch (e) {} }
  var secs = Math.round(nowSec() - S.t0);
  elEndStats.textContent = 'Commands typed: ' + S.cmds + ' · Time backstage: ' + Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2);
  elEnd.className = 'overlay';
}

// ---- drawing -----------------------------------------------------------
function drawFigure(x, y, col, alpha) {
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 2, 17, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(-9, -22, 7, 22); ctx.fillRect(2, -22, 7, 22);
  ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-11, -52); ctx.lineTo(11, -52); ctx.lineTo(14, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -64, 11, 0, 7); ctx.fill(); ctx.restore();
}

function roomBase() {
  ctx.fillStyle = '#0a0709'; ctx.fillRect(0, 0, W, H);
  // back wall boards
  for (var x = 0; x < W; x += 64) { ctx.fillStyle = (x / 64) % 2 ? '#1e1517' : '#241a1c'; ctx.fillRect(x, 0, 64, 230); }
  // leaning flats and ropes
  ctx.fillStyle = '#33283a'; ctx.beginPath(); ctx.moveTo(380, 230); ctx.lineTo(430, 40); ctx.lineTo(520, 60); ctx.lineTo(500, 230); ctx.fill();
  ctx.fillStyle = '#2d3a2d'; ctx.beginPath(); ctx.moveTo(880, 230); ctx.lineTo(900, 70); ctx.lineTo(990, 50); ctx.lineTo(990, 230); ctx.fill();
  ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(610, 150); ctx.moveTo(660, 0); ctx.lineTo(650, 120); ctx.stroke();
  // floor planks
  for (var y = 230, r = 0; y < H; y += 42, r++) { ctx.fillStyle = r % 2 ? '#2a1d17' : '#30221a'; ctx.fillRect(0, y, W, 42); ctx.fillStyle = '#150e0b'; ctx.fillRect(0, y, W, 2); }
  // "SHOW IN PROGRESS" sign
  var on = !S.stopped;
  ctx.fillStyle = '#1a1014'; ctx.fillRect(520, 20, 240, 44);
  ctx.save(); if (on) { ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 20 + 6 * Math.sin(S.time * 3); }
  ctx.fillStyle = on ? '#ff5a4a' : '#3a2428'; ctx.font = '700 22px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(on ? 'SHOW IN PROGRESS' : 'SHOW STOPPED', 640, 50); ctx.restore();
  // entry door (jammed) on the left
  ctx.fillStyle = '#17110f'; ctx.fillRect(0, 540, 46, 110); ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 3; ctx.strokeRect(2, 540, 42, 110);
  // crate
  ctx.fillStyle = '#4a3622'; ctx.fillRect(CRATE.x0, CRATE.y0, 80, 80); ctx.strokeStyle = '#2a1d10'; ctx.lineWidth = 3; ctx.strokeRect(CRATE.x0, CRATE.y0, 80, 80);
  ctx.beginPath(); ctx.moveTo(CRATE.x0, CRATE.y0); ctx.lineTo(CRATE.x1, CRATE.y1); ctx.moveTo(CRATE.x1, CRATE.y0); ctx.lineTo(CRATE.x0, CRATE.y1); ctx.stroke();
  // costume rack
  ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1100, 420); ctx.lineTo(1100, 360); ctx.lineTo(1180, 360); ctx.lineTo(1180, 420); ctx.stroke();
  ctx.fillStyle = '#4a2a3a'; ctx.fillRect(1108, 362, 14, 44); ctx.fillStyle = '#3a3a52'; ctx.fillRect(1136, 362, 16, 40);
}

function drawTerminal() {
  var t = TERM, g = S.time;
  ctx.fillStyle = '#3a2b20'; ctx.fillRect(t.x0, t.y0 + 30, 130, 40);          // desk
  ctx.fillStyle = '#16120f'; ctx.fillRect(t.x0 + 28, t.y0 - 22, 74, 58);      // CRT body
  ctx.save(); ctx.shadowColor = '#22ff66'; ctx.shadowBlur = 24; ctx.fillStyle = '#031a0a'; ctx.fillRect(t.x0 + 34, t.y0 - 16, 62, 44); ctx.restore();
  ctx.fillStyle = '#33ff77'; ctx.font = '600 10px "Courier New",monospace'; ctx.textAlign = 'left';
  ctx.fillText('C:\\THEATER>' + (Math.floor(g * 2) % 2 ? '_' : ' '), t.x0 + 38, t.y0 + 6);
  ctx.fillText('SHOW RUNNING', t.x0 + 38, t.y0 + 20);
  ctx.fillStyle = '#d8cdb8'; ctx.font = '600 12px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TERMINAL', (t.x0 + t.x1) / 2, t.y1 + 22);
}

function drawRoomStage() {
  var s = STG, cx = (s.x0 + s.x1) / 2;
  ctx.fillStyle = '#3a2b20'; ctx.fillRect(s.x0, s.y0 + 40, 240, 50);                       // base
  ctx.fillStyle = S.puppetOK ? '#7a5a34' : '#1a1316'; ctx.fillRect(s.x0 + 20, s.y0 - 20, 200, 62);   // opening
  if (S.puppetOK) { ctx.save(); ctx.shadowColor = '#ffcf7a'; ctx.shadowBlur = 26; ctx.fillStyle = '#ffd88a'; ctx.fillRect(s.x0 + 24, s.y0 - 16, 192, 6); ctx.restore(); }
  for (var i = 0; i < 3; i++) { var px = s.x0 + 60 + i * 60; ctx.fillStyle = PCOL[i]; ctx.globalAlpha = S.puppetOK ? 1 : 0.55; ctx.beginPath(); ctx.arc(px, s.y0 + 16, 8, 0, 7); ctx.fill(); ctx.fillRect(px - 7, s.y0 + 24, 14, 14); }
  ctx.globalAlpha = 1;
  if (S.stopped) { ctx.fillStyle = '#8a1c2a'; ctx.fillRect(s.x0 + 20, s.y0 - 20, 200, 62); ctx.strokeStyle = '#5a0f1a'; ctx.lineWidth = 2; for (var k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(s.x0 + 20 + k * 25, s.y0 - 20); ctx.lineTo(s.x0 + 20 + k * 25, s.y0 + 42); ctx.stroke(); } }
  ctx.strokeStyle = '#a97a35'; ctx.lineWidth = 4; ctx.strokeRect(s.x0 + 20, s.y0 - 20, 200, 62);
  ctx.fillStyle = '#d8cdb8'; ctx.font = '600 12px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PUPPET STAGE', cx, s.y1 + 22);
}

function drawExit() {
  var x = FL.x1 + 4, h = DOOR.y1 - DOOR.y0, open = S.stopped;
  ctx.save();
  ctx.fillStyle = open ? '#e8f7c8' : '#4a1a1a'; ctx.globalAlpha = open ? 0.35 + 0.15 * Math.sin(S.time * 4) : 1; ctx.fillRect(x, DOOR.y0, W - x, h); ctx.globalAlpha = 1;
  ctx.strokeStyle = open ? '#8affc0' : '#b04a3a'; ctx.lineWidth = 4; ctx.strokeRect(x, DOOR.y0, W - x - 2, h);
  ctx.shadowColor = open ? '#6aff9a' : '#ff3a2a'; ctx.shadowBlur = 16; ctx.fillStyle = open ? '#6aff9a' : '#ff4a3a'; ctx.beginPath(); ctx.arc(x + 28, DOOR.y0 + 24, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  if (!open) { ctx.fillStyle = '#c9a04a'; ctx.fillRect(x + 14, DOOR.y0 + 58, 28, 24); ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 28, DOOR.y0 + 56, 9, Math.PI, 0); ctx.stroke(); }  // padlock
  ctx.fillStyle = '#ffeab0'; ctx.font = '700 14px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(open ? 'EXIT · OPEN' : 'EXIT · LOCKED', x + 32, DOOR.y0 - 10);
  ctx.restore();
}

function hole(x, y, r, a) {
  var g = dctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, 7); dctx.fill();
}

function lighting() {
  var tg = target(), pulse = 0.85 + 0.15 * Math.sin(S.time * 3);
  dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H);
  dctx.fillStyle = 'rgba(0,0,0,0.55)'; dctx.fillRect(0, 0, W, H);
  dctx.globalCompositeOperation = 'destination-out';
  hole(S.p.x, S.p.y - 30, 200, 0.9); hole(230, 335, 130, 0.75); hole(1230, 520, 120, 0.8);
  if (S.puppetOK) hole(700, 300, 160, 0.8);
  hole(tg.x, tg.y, 210 * pulse, 0.95);
  dctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(dark, 0, 0);
  // warm guide glow and dotted trail toward it
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  var g = ctx.createRadialGradient(tg.x, tg.y, 0, tg.x, tg.y, 150 * pulse); g.addColorStop(0, 'rgba(255,226,150,0.30)'); g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tg.x, tg.y, 150 * pulse, 0, 7); ctx.fill(); ctx.restore();
  if (dist(S.p, tg) > 160 && S.mode === 'room') {
    ctx.save(); ctx.strokeStyle = 'rgba(255,226,150,.35)'; ctx.lineWidth = 3; ctx.setLineDash([3, 14]); ctx.lineCap = 'round';
    var a = Math.atan2(tg.y - S.p.y, tg.x - S.p.x);
    ctx.beginPath(); ctx.moveTo(S.p.x + Math.cos(a) * 40, S.p.y - 20 + Math.sin(a) * 40); ctx.lineTo(S.p.x + Math.cos(a) * 150, S.p.y - 20 + Math.sin(a) * 150); ctx.stroke(); ctx.restore();
  }
}

function drawRoom() {
  roomBase(); drawTerminal(); drawRoomStage(); drawExit();
  drawFigure(S.p.x, S.p.y, '#f4ead2', 1);
  lighting();
}

// stage close-up ------------------------------------------------------
function puppetAt(x, y, col, sway) {
  var t = S.time;
  ctx.save(); ctx.strokeStyle = 'rgba(230,220,200,.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 10, 165); ctx.lineTo(x - 8, y - 95); ctx.moveTo(x + 10, 165); ctx.lineTo(x + 8, y - 95); ctx.moveTo(x, 165); ctx.lineTo(x, y - 55); ctx.stroke();
  ctx.translate(x + (sway ? Math.sin(t * 2) * 1.5 : 0), y);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 2, 24, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(-12, -34, 9, 34); ctx.fillRect(3, -34, 9, 34);
  ctx.beginPath(); ctx.moveTo(-20, -32); ctx.lineTo(-15, -78); ctx.lineTo(15, -78); ctx.lineTo(20, -32); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -94, 16, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(-7, -97, 4, 4); ctx.fillRect(3, -97, 4, 4);
  ctx.restore();
}
function drawStageView() {
  var ok = S.puppetOK, i;
  ctx.fillStyle = '#060407'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#4a3320'; ctx.fillRect(190, 100, 900, 510);                 // proscenium
  var g = ctx.createLinearGradient(0, 120, 0, 600); g.addColorStop(0, ok ? '#6a4a30' : '#2a1d20'); g.addColorStop(1, ok ? '#8a6a44' : '#33262a');
  ctx.fillStyle = g; ctx.fillRect(210, 120, 860, 470);
  ctx.fillStyle = ok ? '#a07a4a' : '#40302a'; ctx.fillRect(210, 430, 860, 160);   // floor boards
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; for (i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(210 + i * 108, 430); ctx.lineTo(210 + i * 108, 590); ctx.stroke(); }
  // marks
  for (i = 0; i < 3; i++) {
    var m = MARKS[i], solved = i !== 1 || ok, pulse = 0.5 + 0.5 * Math.sin(S.time * 4);
    ctx.save(); ctx.strokeStyle = solved ? (ok && i === 1 ? '#7dffa8' : 'rgba(255,255,255,.55)') : 'rgba(255,230,140,' + (0.6 + 0.4 * pulse) + ')'; ctx.lineWidth = solved ? 3 : 5;
    if (!solved) { ctx.shadowColor = '#ffd45a'; ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.moveTo(m.x - 22, m.y - 8); ctx.lineTo(m.x + 22, m.y + 8); ctx.moveTo(m.x + 22, m.y - 8); ctx.lineTo(m.x - 22, m.y + 8); ctx.stroke();
    ctx.setLineDash([5, 5]); ctx.strokeStyle = PCOL[i]; ctx.beginPath(); ctx.ellipse(m.x, m.y, 36, 14, 0, 0, 7); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#f1e3c0'; ctx.font = '600 14px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), m.x, m.y + 34);
  }
  ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(300, 165); ctx.lineTo(980, 165); ctx.stroke();   // control bar
  puppetAt(MARKS[0].x, MARKS[0].y, PCOL[0], true); puppetAt(MARKS[2].x, MARKS[2].y, PCOL[2], true);
  var pu = ok ? MARKS[1] : S.pup; puppetAt(pu.x, pu.y, PCOL[1], true);
  // side drapes
  ctx.fillStyle = '#5a1420'; ctx.fillRect(210, 120, 60, 470); ctx.fillRect(1010, 120, 60, 470);
  if (!ok) { ctx.fillStyle = 'rgba(0,0,0,' + (0.18 + 0.1 * Math.sin(S.time * 17) * Math.sin(S.time * 5)) + ')'; ctx.fillRect(210, 120, 860, 470); }   // flicker
  if (S.flash > 0) {
    ctx.fillStyle = 'rgba(255,230,160,' + S.flash * 0.45 + ')'; ctx.fillRect(210, 120, 860, 470);
    ctx.strokeStyle = 'rgba(160,255,190,' + S.flash + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(MARKS[1].x, MARKS[1].y, 36 + (1 - S.flash) * 140, 14 + (1 - S.flash) * 56, 0, 0, 7); ctx.stroke();
  }
  if (S.mode === 'curtain' || S.stopped && S.mode !== 'terminal') {
    var c = S.mode === 'curtain' ? S.curT : 1, ch = 470 * c;
    ctx.fillStyle = '#8a1c2a'; ctx.fillRect(210, 120, 860, ch);
    ctx.strokeStyle = '#5a0f1a'; ctx.lineWidth = 3; for (i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(210 + i * 48, 120); ctx.lineTo(210 + i * 48, 120 + ch); ctx.stroke(); }
    ctx.fillStyle = '#c9a04a'; ctx.fillRect(210, 120 + ch - 8, 860, 8);
  }
  ctx.strokeStyle = '#a97a35'; ctx.lineWidth = 5; ctx.strokeRect(210, 120, 860, 470);
}

function render() {
  if (S.mode === 'stage' || S.mode === 'curtain') drawStageView();
  else drawRoom();
}

// ---- HUD ---------------------------------------------------------------------
var last = { hud: null, stat: null, prompt: null, kind: null, a: null };
function setText(el, k, v) { if (last[k] !== v) { last[k] = v; el.textContent = v; } }

function promptText() {
  if (S.mode === 'stage') return S.puppetOK ? 'The puppet is on its mark. Esc: step back.' : 'One puppet is off its X. Drag it there, or use the arrow keys. Esc: step back.';
  if (S.mode === 'curtain') return 'The curtain comes down…';
  if (S.msgT > 0) return S.msg;
  if (S.mode === 'terminal') return '';
  var n = nearest();
  if (n === 'terminal') return 'E · Use the terminal';
  if (n === 'stage') return 'E · Look at the puppet stage';
  if (n === 'door') return S.stopped ? 'E · Go through the exit' : 'E · Try the door';
  var t = target().name;
  if (t === 'door') return 'The exit is unlocked. Head for the lit door.';
  if (t === 'stage') return 'Something on the little stage looks wrong. Follow the light.';
  if (S.puppetOK) return 'The stage is set. Back to the terminal.';
  return 'The exit is locked. A light glows by the old terminal.';
}

function updateHud() {
  var playing = S.mode !== 'title' && S.mode !== 'done';
  setText(elHud, 'hud', playing ? 'HAUNTED ROOM · BACKSTAGE' : '');
  setText(elStat, 'stat', playing ? 'EXIT: ' + (S.stopped ? 'UNLOCKED' : 'LOCKED') : '');
  var kind = S.msgT > 0 && S.mode !== 'curtain' ? S.msgKind : '';
  setText(elPrompt, 'prompt', playing ? promptText() : '');
  if (last.kind !== kind) { last.kind = kind; elPrompt.className = kind; }
  var n = S.mode === 'room' ? nearest() : null, label = '';
  if (n) label = n === 'terminal' ? 'Use terminal (E)' : n === 'stage' ? 'Look at stage (E)' : (S.stopped ? 'Exit (E)' : 'Try door (E)');
  else if (S.mode === 'stage') label = 'Back (Esc)';
  if (last.a !== label) { last.a = label; btnA.style.display = label ? 'block' : 'none'; btnA.textContent = label; }
}

// ---- input ---------------------------------------------------------------------
var GAME_KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1 };
function onKey(e, down) {
  var c = e.code;
  if (S.mode === 'terminal') { if (down && c === 'Escape' && S.curDelay < 0) closeTerminal(); return; }
  if (GAME_KEYS[c]) e.preventDefault();
  S.keys[c] = down;
  if (!down || e.repeat) return;
  if (S.mode === 'title' && (c === 'Enter' || c === 'Space')) { start(); return; }
  if (S.mode === 'done' && (c === 'Enter' || c === 'KeyR')) { start(); return; }
  if (S.mode === 'room' && (c === 'KeyE' || c === 'Enter')) interact();
  else if (S.mode === 'stage' && c === 'Escape') closeStage();
}
window.addEventListener('keydown', function (e) { onKey(e, true); });
window.addEventListener('keyup', function (e) { onKey(e, false); });
window.addEventListener('blur', function () { S.keys = {}; });

elCmd.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { var v = elCmd.value; elCmd.value = ''; submit(v); }
  else if (e.key === 'ArrowUp' && S.history.length) { S.hIdx = Math.max(0, S.hIdx - 1); elCmd.value = S.history[S.hIdx]; if (e.preventDefault) e.preventDefault(); }
  else if (e.key === 'ArrowDown' && S.history.length) { S.hIdx = Math.min(S.history.length, S.hIdx + 1); elCmd.value = S.history[S.hIdx] || ''; if (e.preventDefault) e.preventDefault(); }
  else if (e.key === 'Escape' && S.curDelay < 0) closeTerminal();
});
elTerm.addEventListener('mousedown', function (e) { if (e.target && e.target.tagName === 'BUTTON') return; setTimeout(function () { if (S.mode === 'terminal' && elCmd.focus) elCmd.focus(); }, 0); });
$('btnHelp').addEventListener('click', function () { submit('help'); if (elCmd.focus) elCmd.focus(); });
$('btnLeave').addEventListener('click', function () { if (S.curDelay < 0) closeTerminal(); });
[btnA, $('startBtn'), $('againBtn')].forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); });
btnA.addEventListener('click', function () { if (S.mode === 'stage') closeStage(); else interact(); });
$('startBtn').addEventListener('click', function () { start(); });
$('againBtn').addEventListener('click', function () { start(); });

// stage drag (mouse)
function mpos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('mousedown', function (e) {
  if (S.mode !== 'stage' || S.puppetOK) return;
  var m = mpos(e); if (Math.abs(m.x - S.pup.x) < 50 && m.y > S.pup.y - 120 && m.y < S.pup.y + 20) S.drag = true;
});
window.addEventListener('mousemove', function (e) { if (S.mode === 'stage' && S.drag) { var m = mpos(e); nudgePuppet(m.x, m.y + 40); } });
window.addEventListener('mouseup', function () { S.drag = false; });

// ---- loop -------------------------------------------------------------------
var acc = 0, lastT = null;
function frameLoop(ts) {
  if (lastT === null) lastT = ts;
  acc += Math.min(0.1, (ts - lastT) / 1000); lastT = ts;
  while (acc >= DT) { tick(); acc -= DT; }
  render(); updateHud();
  requestAnimationFrame(frameLoop);
}
if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frameLoop);

if (EMBED) { start(); }
window.addEventListener('message', function (e) { var d = e.data || {}; if (d.type === 'haunted-start') { start(); try { window.focus(); } catch (_) {} } });
window.__haunted = {
  get S() { return S; }, tick: tick, render: render, updateHud: updateHud, submit: submit, start: start,
  consts: { MARKS: MARKS, PUP_START: PUP_START, TERM: TERM, STG: STG, DOOR: DOOR, FL: FL }
};
})();
