/* kiosk.js · THE NIGHT DESK, live (KIOSK-LIVE-NIGHT-04). Runs inside the city (desk/index.html?embed=1) and only shows the
 * cases the city sends for the current run (message 'desk-load'). Progress belongs to that run: it is posted back to the
 * city ('desk-state') after every change and comes back on re-entry; a new run (refresh / new play) starts empty.
 * The clock is the single source of time: every frame reads FCReplay.frameAt(clock) → echoRead for every track, and both
 * cameras draw those same poses. Sounds: a ding (or the machine's tune) plays only while PLAYING across its recorded
 * contact; scrubbing, pausing and switching cameras stay silent, and a visual badge shows the sound either way. */
(function () {
'use strict';
var K = window.KioskCases, Dr = window.KioskDraw, R = window.FCReplay, $ = function (id) { return document.getElementById(id); };
var EMBED = /[?&]embed=1/.test(location.search) && window.parent !== window;
var cv = $('screen'), g = cv.getContext('2d');
var RUN = null, CASES = [], ST = {}, cur = null, seq = 0, soundOn = true;
function blank() { return { t: 0, cam: 'A', playing: false, pins: [], finding: null, closed: false, tries: 0, verdict: null, text: '', stampedAt: null }; }
function st() { return ST[cur.id]; }
function post(m) { if (EMBED) try { window.parent.postMessage(m, '*'); } catch (e) {} }
function save() { if (!RUN) return; var o = {}; for (var k in ST) { var s = ST[k]; o[k] = { t: s.t, cam: s.cam, pins: s.pins, finding: s.finding, closed: s.closed, tries: s.tries, text: s.text, stampedAt: s.stampedAt }; } post({ type: 'desk-state', runId: RUN.runId, state: o }); }
/* ───────── the run's cases arrive from the city ───────── */
function load(msg) {
  var fresh = !RUN || RUN.runId !== msg.runId; RUN = { runId: msg.runId, startedAt: msg.startedAt };
  CASES = K.fromRun(msg); ST = {}; CASES.forEach(function (c) { var s = blank(), p = msg.state && msg.state[c.id]; if (p) { for (var k in p) s[k] = p[k]; s.playing = false; } ST[c.id] = s; });
  seq = 0; CASES.forEach(function (c) { ST[c.id].pins.forEach(function (p) { seq = Math.max(seq, p.id); }); });
  if (msg.sound != null) soundOn = !!msg.sound;
  cur = null; $('sheet').hidden = true; shelf(); $('runTag').textContent = 'RUN ' + String(msg.runId).slice(-6).toUpperCase();
}
addEventListener('message', function (e) {
  var d = e.data || {}; if (EMBED && e.source !== window.parent) return;
  if (d.type === 'desk-load') load(d);
  else if (d.type === 'fc-sound') soundOn = !!d.on;
});
/* ───────── case shelf (briefs only, no solutions) ───────── */
function shelf() {
  cur = null; $('home').hidden = false; $('desk').hidden = true; $('homeBtn').hidden = true; $('caseHead').hidden = true; $('steps').hidden = true; $('brand').hidden = false; $('files').hidden = true;
  if (!RUN) { $('cards').innerHTML = '<p class="empty">' + (EMBED ? 'Waiting for tonight\u2019s tapes\u2026' : 'Open the Night Desk from the city after a run: start at city-night-desk/index.html.') + '</p>'; $('fileBtn').hidden = true; return; }
  if (!CASES.length) { $('cards').innerHTML = '<p class="empty">No incidents were caught on camera during this run. Play the route and come back.</p>'; $('fileBtn').hidden = true; return; }
  var h = ''; CASES.forEach(function (c) {
    var s = ST[c.id], chip = s.closed ? '<span class="chip closed">Closed \u00b7 read only</span>' : (s.pins.length || s.finding || s.t > 0 ? '<span class="chip prog">In progress \u00b7 ' + s.pins.length + ' pin' + (s.pins.length === 1 ? '' : 's') + '</span>' : '<span class="chip">New tape</span>');
    h += '<button class="card" type="button" data-case="' + c.id + '"><small>' + c.place.toUpperCase() + ' \u00b7 ' + K.clock(c.origin) + '</small><b>' + c.title + '</b><p>' + c.brief + '</p>' + chip + '</button>';
  });
  $('cards').innerHTML = h; $('fileBtn').hidden = !CASES.some(function (c) { return ST[c.id].closed; });
  Array.prototype.forEach.call(document.querySelectorAll('.card'), function (b) { b.addEventListener('click', function () { openCase(b.getAttribute('data-case')); }); });
}
/* all stamped reports side by side, read only */
function caseFile() {
  $('home').hidden = true; $('files').hidden = false;
  $('fileList').innerHTML = CASES.filter(function (c) { return ST[c.id].closed; }).map(function (c) { var s = ST[c.id]; return '<article class="report"><small>' + c.place.toUpperCase() + '</small><h4>' + c.title + ' <i>CASE CLOSED</i></h4><p>' + s.text + '</p><ul>' + s.pins.map(function (p) { return '<li>' + K.clock(p.t) + ' CAM ' + p.cam + ' \u00b7 ' + p.note + '</li>'; }).join('') + '</ul></article>'; }).join('');
}
$('fileBtn').addEventListener('click', caseFile); $('fileBack').addEventListener('click', shelf);
function openCase(id) {
  cur = CASES.filter(function (c) { return c.id === id; })[0]; var s = st(), ro = s.closed;
  $('home').hidden = true; $('files').hidden = true; $('desk').hidden = false; $('homeBtn').hidden = false; $('caseHead').hidden = false; $('steps').hidden = false; $('brand').hidden = true;
  $('caseTitle').textContent = cur.title; $('casePlace').textContent = cur.place.toUpperCase();
  $('camRow').innerHTML = cur.cams.map(function (c, i) { return '<button class="cam" type="button" data-cam="' + c.id + '" aria-pressed="false">' + (i + 1) + ' \u00b7 ' + c.label + '<small>' + c.note + '</small></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.cam'), function (b) { b.addEventListener('click', function () { setCam(b.getAttribute('data-cam')); }); });
  $('findings').innerHTML = cur.findings.map(function (f) { return '<label class="find"><input type="radio" name="finding" value="' + f.id + '"' + (s.finding === f.id ? ' checked' : '') + (ro ? ' disabled' : '') + '><span>' + f.text + '</span></label>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('#findings input'), function (r) { r.addEventListener('change', function () { if (st().closed) return; st().finding = r.value; setVerdict(null); guide(); save(); }); });
  /* lever ticks scaled to the tape, and sound marks at each recorded sound (visible with sound off) */
  var step = cur.duration > 600 ? 120 : cur.duration > 240 ? 60 : cur.duration > 90 ? 20 : cur.duration > 40 ? 10 : 5, tk = '';
  for (var x = 0; x <= cur.duration; x += step) tk += '<i style="left:' + (x / cur.duration * 100) + '%"><b>' + K.clock(cur.origin + x).replace(/\.\d+$/, '') + '</b></i>';
  cur.sounds.forEach(function (sd) { tk += '<u class="snd" style="left:' + (sd.t / cur.duration * 100) + '%" title="Sound: ' + sd.label + '">\u266a</u>'; });
  $('ticks').innerHTML = tk; $('lever').setAttribute('aria-valuemax', cur.duration.toFixed(2));
  $('pinBtn').disabled = ro; renderPins(); setVerdict(s.verdict); setCam(s.cam); setPlay(false); lastT = s.t; $('lever').focus();
}
/* ───────── time ───────── */
function setTime(t) { var s = st(); s.t = Math.max(0, Math.min(cur.duration, +t)); if (s.t >= cur.duration) setPlay(false); }
function setPlay(on) { var s = st(); if (on && s.t >= cur.duration) s.t = 0; s.playing = !!on; $('playBtn').textContent = s.playing ? '\u275a\u275a Pause' : '\u25b6 Play'; if (on) unlockAudio(); }
function setCam(id) { st().cam = id; Array.prototype.forEach.call(document.querySelectorAll('.cam'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cam') === id ? 'true' : 'false'); }); }
var lever = $('lever'), drag = false;
function leverT(e) { var r = $('slot').getBoundingClientRect(); return (e.clientX - r.left) / r.width * cur.duration; }
lever.addEventListener('pointerdown', function (e) { if (!cur) return; drag = true; setPlay(false); try { lever.setPointerCapture(e.pointerId); } catch (_) {} setTime(leverT(e)); });
lever.addEventListener('pointermove', function (e) { if (drag) setTime(leverT(e)); });
['pointerup', 'pointercancel'].forEach(function (n) { lever.addEventListener(n, function () { if (drag) save(); drag = false; }); });
$('playBtn').addEventListener('click', function () { setPlay(!st().playing); });
$('pinBtn').addEventListener('click', pin);
$('homeBtn').addEventListener('click', function () { if (cur) { setPlay(false); save(); } shelf(); });
addEventListener('keydown', function (e) {
  unlockAudio();
  if (!cur || !$('sheet').hidden) { if (e.code === 'Escape' && !$('sheet').hidden) closeSheet(); return; }
  var inField = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON');
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (e.target && e.target.type === 'radio') return; e.preventDefault(); setPlay(false); setTime(st().t + (e.code === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : .1)); }
  else if (e.code === 'Home') { e.preventDefault(); setTime(0); } else if (e.code === 'End') { e.preventDefault(); setTime(cur.duration); }
  else if (e.code === 'Space' && !inField) { e.preventDefault(); setPlay(!st().playing); }
  else if (e.code === 'Digit1' || e.code === 'Digit2') setCam(cur.cams[e.code === 'Digit1' ? 0 : 1].id);
  else if (e.code === 'KeyP') pin();
  else if (e.code === 'Escape') { setPlay(false); save(); shelf(); }
});
addEventListener('pointerdown', unlockAudio, true);
/* ───────── evidence ───────── */
function pin() {
  var s = st(); if (s.closed) return; var P = K.posesAt(cur, s.t), t = P._t;
  if (s.pins.some(function (p) { return p.cam === s.cam && p.frame === P._frame; })) { setVerdict({ ok: false, msg: 'That moment is already pinned.', code: 'dup' }); return; }
  s.pins.push({ id: ++seq, cam: s.cam, t: t, frame: P._frame, ct: P._ct, proves: cur.proves(s.cam, P), note: cur.observe(s.cam, P, t) }); s.pins.sort(function (a, b) { return a.t - b.t || (a.cam < b.cam ? -1 : 1); }); renderPins(); setVerdict(null); save();
}
function renderPins() {
  var s = st(), L = $('pins');
  L.innerHTML = s.pins.map(function (p) { return '<li data-id="' + p.id + '"><span><b>' + K.clock(p.t) + ' \u00b7 CAM ' + p.cam + '</b>' + p.note + '</span><button type="button" data-act="look">Inspect</button>' + (s.closed ? '' : '<button type="button" data-act="del" aria-label="Remove this pin">\u2715</button>') + '</li>'; }).join('');
  $('noPins').hidden = s.pins.length > 0; guide();
  Array.prototype.forEach.call(L.querySelectorAll('button'), function (b) { b.addEventListener('click', function () {
    var id = +b.parentNode.getAttribute('data-id'), p = s.pins.filter(function (q) { return q.id === id; })[0]; if (!p) return;
    if (b.getAttribute('data-act') === 'look') { setPlay(false); s.t = p.frame * R.DT; lastT = s.t; setCam(p.cam); Array.prototype.forEach.call(L.children, function (li) { li.classList.toggle('active', +li.getAttribute('data-id') === id); }); }
    else if (!s.closed) { s.pins = s.pins.filter(function (q) { return q.id !== id; }); renderPins(); setVerdict(null); save(); }
  }); });
}
/* one short next step, from the cameras already pinned (never from the evidence or the answer) */
function guide() {
  if (!cur) return; var s = st(), el = $('guide'), hasA = s.pins.some(function (p) { return p.cam === 'A'; }), hasB = s.pins.some(function (p) { return p.cam === 'B'; }), t;
  if (s.closed) t = 'Case closed. Your report is stamped; you can still review the tape.';
  else if (!hasA && !hasB) t = 'Pin one moment from CAM A and one from CAM B.';
  else if (!hasA || !hasB) t = 'Now switch to CAM ' + (hasA ? 'B' : 'A') + ' and press Pin.';
  else t = s.finding ? 'Both camera views pinned. Press Stamp to submit your report.' : 'Choose a finding, then stamp your report once.';
  if (el.textContent !== t) el.textContent = t; el.className = 'guide' + (s.closed ? ' done' : '');
}
/* ───────── stamp ───────── */
function setVerdict(v) { var s = st(); s.verdict = v; var el = $('verdict'); el.textContent = v ? v.msg : ''; el.className = v ? (v.ok ? 'yes' : 'no') : ''; $('stampBtn').classList.toggle('ro', s.closed); $('stampLbl').textContent = s.closed ? 'Read the stamped report' : 'Press the stamp to submit'; if (s.closed) el.textContent = 'This case is closed. You can still review the tape.'; guide(); }
$('stampBtn').addEventListener('click', function () {
  var s = st(), b = $('stampBtn'); if (s.closed) { openSheet(); return; }
  b.classList.add('thump'); setTimeout(function () { b.classList.remove('thump'); }, 160);
  s.tries++; var r = K.check(cur, s.finding, s.pins);
  if (r.ok) { s.closed = true; s.text = r.text; s.stampedAt = Date.now(); $('pinBtn').disabled = true; Array.prototype.forEach.call(document.querySelectorAll('#findings input'), function (i) { i.disabled = true; }); setVerdict(r); renderPins(); openSheet(); post({ type: 'desk-stamped', runId: RUN.runId, caseId: cur.id }); }
  else setVerdict({ ok: false, msg: 'Report returned. ' + r.msg, code: r.code });
  save();
});
function openSheet() { var s = st(); $('sheetTitle').textContent = cur.title; $('sheetPlace').textContent = cur.place + ' \u00b7 run ' + String(RUN.runId).slice(-6).toUpperCase(); $('sheetText').textContent = s.text; $('sheetPins').innerHTML = s.pins.map(function (p) { return '<li>' + K.clock(p.t) + ' CAM ' + p.cam + ' \u00b7 ' + p.note + '</li>'; }).join(''); $('sheet').hidden = false; $('sheetClose').focus(); }
function closeSheet() { $('sheet').hidden = true; $('stampBtn').focus(); }
$('sheetClose').addEventListener('click', closeSheet);
/* ───────── sound: a synthesized brass ding and a three-note machine tune, only on deliberate playback ───────── */
var AC = window.AudioContext || window.webkitAudioContext, ac = null, lastSoundAt = -9;
function unlockAudio() { if (!AC || !soundOn) return; if (!ac) try { ac = new AC(); } catch (e) { ac = null; } if (ac && ac.state === 'suspended') ac.resume(); }
function tone(f, t0, dur, vol, type) { var o = ac.createOscillator(), v = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(vol, t0 + .006); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(v); v.connect(ac.destination); o.start(t0); o.stop(t0 + dur + .05); }
function playSound(kind) {
  var now = performance.now() / 1000; if (now - lastSoundAt < .45) return; lastSoundAt = now;
  if (!soundOn || !ac || ac.state !== 'running') return; var t0 = ac.currentTime + .01;
  if (kind === 'ding') { tone(1318, t0, 1.6, .16); tone(1318 * 2.76, t0, .5, .04); tone(1318 * 5.4, t0, .2, .015); }
  else { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, t0 + i * .11, .3, .06, 'square'); }); }
}
/* ───────── the loop: clock → frame → poses → the selected camera ───────── */
var last = null, lastObs = '', lastT = 0, badge = { a: 0, label: '', x: 532, y: 190 };
function frame(ts) {
  var dt = last === null ? 0 : Math.min(.1, (ts - last) / 1000); last = ts;
  if (cur) {
    var s = st(); if (s.playing) setTime(s.t + dt);
    /* a sound fires only when playback (not a scrub) passes its recorded contact */
    cur.sounds.forEach(function (sd) { if (s.playing && lastT < sd.t && s.t >= sd.t && s.t - lastT < .25) { playSound(sd.kind); badge.a = 1; badge.label = sd.label; } });
    /* paused or scrubbed onto a sound: the badge shows silently */
    var nearS = cur.sounds.filter(function (sd) { return s.t >= sd.t && s.t - sd.t < .8; })[0]; if (nearS && !s.playing) { badge.a = Math.max(badge.a, .85); badge.label = nearS.label; }
    lastT = s.t; badge.a = Math.max(0, badge.a - dt * 1.4);
    badge.x = cur.id === 'bell' ? (s.cam === 'A' ? 532 : 400) : cur.id === 'cabinet' ? (s.cam === 'A' ? 550 : 570) : 400; badge.y = cur.id === 'bell' ? (s.cam === 'A' ? 190 : 200) : 150;
    var P = K.posesAt(cur, s.t), cam = cur.cams.filter(function (c) { return c.id === s.cam; })[0], clk = K.clock(P._t);
    Dr[cur.id][s.cam](g, P, cur); Dr.overlay(g, cam.label, clk, ts / 1000, badge.a > 0 ? badge : null);
    $('clock').textContent = clk; $('handle').style.left = 'calc(24px + (100% - 48px) * ' + (s.t / cur.duration).toFixed(5) + ')'; lever.setAttribute('aria-valuenow', s.t.toFixed(2)); lever.setAttribute('aria-valuetext', 'Run time ' + clk);
    var o = cur.observe(s.cam, P, P._t); if (o !== lastObs) { lastObs = o; $('obs').textContent = o; }
  }
  requestAnimationFrame(frame);
}
shelf(); requestAnimationFrame(frame);
post({ type: 'desk-ready' });
/* read-only state for the private QA guide; it never changes the desk */
window.__kiosk = { snapshot: function () { var o = { runId: RUN && RUN.runId, open: cur ? cur.id : null, sheet: !$('sheet').hidden, sound: soundOn, audio: ac ? ac.state : 'none', cases: {} }; CASES.forEach(function (c) { var s = ST[c.id], P = K.posesAt(c, s.t); o.cases[c.id] = { origin: c.origin, duration: +c.duration.toFixed(2), t: +s.t.toFixed(3), clock: K.clock(P._t), frame: P._frame, cam: s.cam, playing: s.playing, proves: { A: c.proves('A', P), B: c.proves('B', P) }, sounds: c.sounds.map(function (x) { return +(c.origin + x.t).toFixed(2); }), pins: s.pins.map(function (p) { return { cam: p.cam, t: p.t, frame: p.frame, proves: p.proves, note: p.note }; }), finding: s.finding, closed: s.closed, tries: s.tries, verdict: s.verdict ? s.verdict.code || 'ok' : null }; }); return o; } };
})();
