/* kiosk.js · the operator console: case shelf, cameras, time lever, play/pause, evidence pins, finding, stamp.
 * The clock is the single source of time: every frame reads FCReplay.frameAt(clock) → echoRead for every track
 * (KioskCases.posesAt), and both cameras draw from those same poses, so switching cameras never moves time. */
(function () {
'use strict';
var K = window.KioskCases, Dr = window.KioskDraw, $ = function (id) { return document.getElementById(id); };
var cv = $('screen'), g = cv.getContext('2d');
/* separate progress per case, kept while browsing */
var ST = {}; K.CASES.forEach(function (c) { ST[c.id] = { t: 0, cam: 'A', playing: false, pins: [], finding: null, closed: false, tries: 0, verdict: null, text: '' }; });
var cur = null, seq = 0;
function C() { return cur; } function st() { return ST[cur.id]; }
/* ───────── case shelf ───────── */
function shelf() {
  cur = null; $('home').hidden = false; $('desk').hidden = true; $('homeBtn').hidden = true; $('caseHead').hidden = true; $('steps').hidden = true; $('brand').hidden = false;
  var h = ''; K.CASES.forEach(function (c) {
    var s = ST[c.id], chip = s.closed ? '<span class="chip closed">Closed</span>' : (s.pins.length || s.finding || s.t > 0 ? '<span class="chip prog">In progress · ' + s.pins.length + ' pin' + (s.pins.length === 1 ? '' : 's') + '</span>' : '<span class="chip">New tape</span>');
    h += '<button class="card" type="button" data-case="' + c.id + '"><small>' + c.place.toUpperCase() + '</small><b>' + c.title + '</b><p>' + c.brief + '</p>' + chip + '</button>';
  });
  $('cards').innerHTML = h;
  Array.prototype.forEach.call(document.querySelectorAll('.card'), function (b) { b.addEventListener('click', function () { openCase(b.getAttribute('data-case')); }); });
}
function openCase(id) {
  cur = K.CASES.filter(function (c) { return c.id === id; })[0]; var s = st();
  $('home').hidden = true; $('desk').hidden = false; $('homeBtn').hidden = false; $('caseHead').hidden = false; $('steps').hidden = false; $('brand').hidden = true;
  $('caseTitle').textContent = cur.title; $('casePlace').textContent = cur.place.toUpperCase();
  $('camRow').innerHTML = cur.cams.map(function (c, i) { return '<button class="cam" type="button" data-cam="' + c.id + '" aria-pressed="false">' + (i + 1) + ' · ' + c.label + '<small>' + c.note + '</small></button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.cam'), function (b) { b.addEventListener('click', function () { setCam(b.getAttribute('data-cam')); }); });
  $('findings').innerHTML = cur.findings.map(function (f) { return '<label class="find"><input type="radio" name="finding" value="' + f.id + '"' + (s.finding === f.id ? ' checked' : '') + '><span>' + f.text + '</span></label>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('#findings input'), function (r) { r.addEventListener('change', function () { st().finding = r.value; setVerdict(null); guide(); }); });
  /* lever ticks every 5 s (labels only, no event marks) */
  var tk = ''; for (var x = 0; x <= cur.duration; x += 5) tk += '<i style="left:' + (x / cur.duration * 100) + '%"><b>' + x + 's</b></i>'; $('ticks').innerHTML = tk;
  $('lever').setAttribute('aria-valuemax', cur.duration);
  renderPins(); setVerdict(s.verdict); setCam(s.cam); guide(); $('lever').focus();
}
/* ───────── time ───────── */
function setTime(t) { var s = st(); s.t = Math.max(0, Math.min(cur.duration, +t)); if (s.t >= cur.duration) setPlay(false); }
function setPlay(on) { var s = st(); if (on && s.t >= cur.duration) s.t = 0; s.playing = !!on; $('playBtn').textContent = s.playing ? '❚❚ Pause' : '▶ Play'; }
function setCam(id) { st().cam = id; Array.prototype.forEach.call(document.querySelectorAll('.cam'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cam') === id ? 'true' : 'false'); }); }
var lever = $('lever'), drag = false;
function leverT(e) { var r = $('slot').getBoundingClientRect(); return (e.clientX - r.left) / r.width * cur.duration; }
lever.addEventListener('pointerdown', function (e) { if (!cur) return; drag = true; setPlay(false); try { lever.setPointerCapture(e.pointerId); } catch (_) {} setTime(leverT(e)); });
lever.addEventListener('pointermove', function (e) { if (drag) setTime(leverT(e)); });
['pointerup', 'pointercancel'].forEach(function (n) { lever.addEventListener(n, function () { drag = false; }); });
$('playBtn').addEventListener('click', function () { setPlay(!st().playing); });
$('pinBtn').addEventListener('click', pin);
$('homeBtn').addEventListener('click', function () { if (cur) setPlay(false); shelf(); });
addEventListener('keydown', function (e) {
  if (!cur || !$('sheet').hidden) { if (e.code === 'Escape' && !$('sheet').hidden) closeSheet(); return; }
  var inField = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON');
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (e.target && e.target.type === 'radio') return; e.preventDefault(); setPlay(false); setTime(st().t + (e.code === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : .1)); }
  else if (e.code === 'Home') { e.preventDefault(); setTime(0); } else if (e.code === 'End') { e.preventDefault(); setTime(cur.duration); }
  else if (e.code === 'Space' && !inField) { e.preventDefault(); setPlay(!st().playing); }
  else if (e.code === 'Digit1' || e.code === 'Digit2') setCam(cur.cams[e.code === 'Digit1' ? 0 : 1].id);
  else if (e.code === 'KeyP') pin();
  else if (e.code === 'Escape') { setPlay(false); shelf(); }
});
/* ───────── evidence ───────── */
function pin() {
  var s = st(); if (s.closed) return; var P = K.posesAt(cur, s.t), t = P._t;
  if (s.pins.some(function (p) { return p.cam === s.cam && Math.abs(p.t - t) < .005; })) { setVerdict({ ok: false, msg: 'That moment is already pinned.', code: 'dup' }); return; }
  s.pins.push({ id: ++seq, cam: s.cam, t: t, frame: P._frame, note: cur.observe(s.cam, P, t) }); s.pins.sort(function (a, b) { return a.t - b.t || (a.cam < b.cam ? -1 : 1); }); renderPins(); setVerdict(null);
}
function renderPins() {
  var s = st(), L = $('pins');
  L.innerHTML = s.pins.map(function (p) { return '<li data-id="' + p.id + '"><span><b>' + K.clock(p.t) + ' · CAM ' + p.cam + '</b>' + p.note + '</span><button type="button" data-act="look">Inspect</button>' + (s.closed ? '' : '<button type="button" data-act="del" aria-label="Remove this pin">✕</button>') + '</li>'; }).join('');
  $('noPins').hidden = s.pins.length > 0; guide();
  Array.prototype.forEach.call(L.querySelectorAll('button'), function (b) { b.addEventListener('click', function () {
    var id = +b.parentNode.getAttribute('data-id'), p = s.pins.filter(function (q) { return q.id === id; })[0]; if (!p) return;
    if (b.getAttribute('data-act') === 'look') { setPlay(false); s.t = p.t; setCam(p.cam); Array.prototype.forEach.call(L.children, function (li) { li.classList.toggle('active', +li.getAttribute('data-id') === id); }); }
    else { s.pins = s.pins.filter(function (q) { return q.id !== id; }); renderPins(); setVerdict(null); }
  }); });
}
/* ───────── stamp ───────── */
/* KIOSK-ENGLISH-HINT-03: one short next-step line from the cameras already pinned (never from evidence windows or the answer) */
function guide() {
  if (!cur) return; var s = st(), el = $('guide'), hasA = s.pins.some(function (p) { return p.cam === 'A'; }), hasB = s.pins.some(function (p) { return p.cam === 'B'; }), t;
  if (s.closed) t = 'Case closed. Your report is stamped; you can still review the tape.';
  else if (!hasA && !hasB) t = 'Pin one moment from CAM A and one from CAM B.';
  else if (!hasA || !hasB) t = 'Now switch to CAM ' + (hasA ? 'B' : 'A') + ' and press Pin.';
  else t = s.finding ? 'Both camera views pinned. Press Stamp to submit your report.' : 'Choose a finding, then stamp your report once.';
  if (el.textContent !== t) el.textContent = t; el.className = 'guide' + (s.closed ? ' done' : '');
}
function setVerdict(v) { var s = st(); s.verdict = v; var el = $('verdict'); el.textContent = v ? v.msg : '';  el.className = v ? (v.ok ? 'yes' : 'no') : ''; $('stampBtn').disabled = s.closed; if (s.closed) el.textContent = 'This case is closed. You can still review the tape.'; guide(); }
$('stampBtn').addEventListener('click', function () {
  var s = st(), b = $('stampBtn'); if (s.closed) { openSheet(); return; }
  b.classList.add('thump'); setTimeout(function () { b.classList.remove('thump'); }, 160);
  s.tries++; var r = K.check(cur, s.finding, s.pins);
  if (r.ok) { s.closed = true; s.text = r.text; setVerdict(r); renderPins(); openSheet(); }
  else setVerdict({ ok: false, msg: 'Report returned. ' + r.msg, code: r.code });
});
function openSheet() { var s = st(); $('sheetTitle').textContent = cur.title; $('sheetPlace').textContent = cur.place; $('sheetText').textContent = s.text; $('sheetPins').innerHTML = s.pins.map(function (p) { return '<li>' + K.clock(p.t) + ' CAM ' + p.cam + ' · ' + p.note + '</li>'; }).join(''); $('sheet').hidden = false; $('sheetClose').focus(); }
function closeSheet() { $('sheet').hidden = true; $('stampBtn').focus(); }
$('sheetClose').addEventListener('click', closeSheet);
/* ───────── the loop: clock → frame → poses → the selected camera ───────── */
var last = null, lastObs = '';
function frame(ts) {
  var dt = last === null ? 0 : Math.min(.1, (ts - last) / 1000); last = ts;
  if (cur) {
    var s = st(); if (s.playing) setTime(s.t + dt);
    var P = K.posesAt(cur, s.t), cam = cur.cams.filter(function (c) { return c.id === s.cam; })[0], clk = K.clock(P._t);
    Dr[cur.id][s.cam](g, P); Dr.overlay(g, cam.label, clk, ts / 1000);
    $('clock').textContent = clk; $('handle').style.left = 'calc(24px + (100% - 48px) * ' + (s.t / cur.duration).toFixed(5) + ')'; lever.setAttribute('aria-valuenow', s.t.toFixed(2)); lever.setAttribute('aria-valuetext', clk);
    var o = cur.observe(s.cam, P, P._t); if (o !== lastObs) { lastObs = o; $('obs').textContent = o; }
  }
  requestAnimationFrame(frame);
}
shelf(); requestAnimationFrame(frame);
/* read-only state for the private QA notes (QA.md); it never changes the game */
window.__kiosk = { snapshot: function () { var o = { open: cur ? cur.id : null, sheet: !$('sheet').hidden, cases: {} }; K.CASES.forEach(function (c) { var s = ST[c.id]; o.cases[c.id] = { t: +s.t.toFixed(3), clock: K.clock(K.posesAt(c, s.t)._t), frame: K.posesAt(c, s.t)._frame, cam: s.cam, playing: s.playing, pins: s.pins.map(function (p) { return { cam: p.cam, t: p.t, note: p.note }; }), finding: s.finding, closed: s.closed, tries: s.tries, verdict: s.verdict ? s.verdict.code || 'ok' : null }; }); return o; } };
})();
