/* music.js · a quiet, slightly warped carnival waltz for the Haunted House, synthesized live with Web Audio (no files, no network).
 * A-minor waltz at 84 bpm: a music-box melody with a slow wow-and-flutter, an oom-pah-pah of soft bass and chord, and a far
 * low organ drone. One scheduler, one AudioContext: start() is idempotent, so loops can never overlap.
 * It only starts on a deliberate gesture (a key or click in the game), pauses when the page is hidden, stops on pagehide.
 * KIOSK-CHASE-FINAL-05: a chase layer on the same scheduler and context: a heartbeat, a low semitone ostinato and
 * dissonant stabs that rise and fall with the game's real risk (M.setRisk, fed every tick from the ghosts' actual
 * suspicion and detections in game.js). As risk rises the waltz ducks; the porch bell bypasses the music and ducks it. */
(function () {
'use strict';
var HH = window.HH = window.HH || {};
var AC = window.AudioContext || window.webkitAudioContext;
var KEY = 'hello-haunted-music';
var M = HH.music = { enabled: true, playing: false, started: false, ctx: null, supported: !!AC, step: 0 };
try { var saved = localStorage.getItem(KEY); if (saved === 'off') M.enabled = false; } catch (e) {}
/* the tune: 16 bars of 3 beats; each beat is [melody note or null, ...] in eighths (two per beat) */
var BPM = 84, BEAT = 60 / BPM, EIGHTH = BEAT / 2;
function n(name) { var m = /^([A-G])(#|b)?(\d)$/.exec(name), base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (base + (+m[3] + 1) * 12 - 69) / 12); }
var MEL = ('E5 - C5 A4 E5 - | D#5 - C5 A4 D#5 - | E5 F5 E5 D5 C5 B4 | A4 - - - - - | ' +
           'C5 - A4 E4 C5 - | B4 - G#4 E4 B4 - | C5 D5 C5 B4 A4 G#4 | A4 - - - E4 - | ' +
           'F5 - D5 A4 F5 - | E5 - C5 A4 E5 - | D5 E5 D5 C5 B4 A4 | G#4 - - - B4 - | ' +
           'A4 C5 E5 A5 G#5 E5 | F5 - D5 - B4 - | C5 B4 A4 G#4 B4 - | A4 - - - - -').split('|').map(function (bar) { return bar.trim().split(/\s+/); });
var BASS = ['A2', 'A2', 'A2', 'A2', 'A2', 'E2', 'E2', 'A2', 'D2', 'A2', 'D2', 'E2', 'A2', 'D2', 'E2', 'A2'];
var CHORD = [['C4', 'E4'], ['C4', 'D#4'], ['C4', 'E4'], ['C4', 'E4'], ['C4', 'E4'], ['B3', 'E4'], ['B3', 'D4'], ['C4', 'E4'], ['D4', 'F4'], ['C4', 'E4'], ['D4', 'F4'], ['B3', 'D4'], ['C4', 'E4'], ['D4', 'F4'], ['B3', 'D4'], ['C4', 'E4']];
var master, wow, wowGain, chase, timer = null, nextT = 0, idx = 0;
M.risk = 0; M.level = 0; M.duckUntil = 0;
function build() {
  var ctx = M.ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(master); M.bus = lp;
  /* a little hall echo */
  var dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = .31; fb.gain.value = .32; wet.gain.value = .28;
  lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
  /* wow and flutter: a slow LFO that bends every melody voice a few cents */
  wow = ctx.createOscillator(); wow.frequency.value = .37; wowGain = ctx.createGain(); wowGain.gain.value = 9; wow.connect(wowGain); wow.start();
  /* the chase layer has its own bus straight to the master (no lowpass, so the heartbeat stays punchy) */
  chase = ctx.createGain(); chase.gain.value = 1; chase.connect(master);
  /* the far drone */
  [n('A1'), n('E2') * 1.003].forEach(function (f) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = .025; o.connect(g); g.connect(lp); o.start(); });
}
function voice(t, freq, dur, type, vol, bend) {
  var ctx = M.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (bend) wowGain.connect(o.detune);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(vol * .35, t + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(M.bus); o.start(t); o.stop(t + dur + .05);
  o.onended = function () { try { if (bend) wowGain.disconnect(o.detune); } catch (e) {} };
}
function musicBox(t, freq, dur, k) { k = k == null ? 1 : k; voice(t, freq, dur, 'sine', .11 * k, true); voice(t, freq * 2.005, dur * .55, 'sine', .028 * k, true); voice(t, freq * 3.01, dur * .3, 'triangle', .012 * k, true); }
/* ── the chase layer ── */
function thump(t, f, vol) { var ctx = M.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .62, t + .13); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(chase); o.start(t); o.stop(t + .26); }
function heart(t, vol) { thump(t, 62, vol); thump(t + .15, 54, vol * .7); }
function growl(t, f, dur, vol) { var ctx = M.ctx, o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 260 + M.level * 520; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(lp); lp.connect(g); g.connect(chase); o.start(t); o.stop(t + dur + .05); }
function chaseEighth(t, i) {
  var L = M.level, bar = Math.floor(i / 6), e = i % 6;
  /* a heartbeat that is always faintly there in the halls, quickens with risk: once a bar, then every beat, then every eighth */
  if (L > .02 && e === 0) heart(t, .1 + .3 * L);
  if (L >= .35 && (e === 2 || e === 4)) heart(t, .12 + .28 * L);
  if (L >= .7 && (e === 1 || e === 3 || e === 5)) thump(t, 66, .1 + .2 * L);
  /* an urgent low semitone ostinato (A1 / Bb1) */
  if (L >= .3) growl(t, n(bar % 2 ? 'Bb1' : 'A1'), EIGHTH * .9, .03 + .07 * (L - .3));
  /* a dissonant stab at the start of each bar when you are close to being caught */
  if (L >= .7 && e === 0) [n('A2'), n('D#3'), n('A3') * 1.01].forEach(function (f) { var ctx = M.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 * L, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(chase); o.start(t); o.stop(t + .55); });
}
function scheduleEighth(t, i) {
  var bar = Math.floor(i / 6) % 16, e = i % 6, note = MEL[bar][e];
  var duck = 1 - .6 * M.level;                                  // the waltz steps back as the chase rises
  if (note && note !== '-') { var len = 1, j = e + 1; while (j < 6 && MEL[bar][j] === '-') { len++; j++; } musicBox(t, n(note), Math.max(.5, len * EIGHTH * 1.6), duck); }
  chaseEighth(t, i);
  if (e === 0) voice(t, n(BASS[bar]), BEAT * .9, 'triangle', .09, false);                       // oom
  if (e === 2 || e === 4) CHORD[bar].forEach(function (c) { voice(t, n(c), BEAT * .5, 'square', .011, false); });   // pah pah
}
function pump() {
  var ctx = M.ctx; if (!ctx) return;
  /* risk eases in fast and out slowly, so a near miss lingers for a few heartbeats */
  M.level += (M.risk - M.level) * (M.risk > M.level ? .25 : .06); if (M.level < .001) M.level = 0;
  while (nextT < ctx.currentTime + .25) { scheduleEighth(nextT, idx); idx++; nextT += EIGHTH; }
  M.step = idx;
}
function fade(to, sec) { var ctx = M.ctx, g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); }
M.start = function () {                                    // call only from a user gesture
  if (!M.supported || !M.enabled || document.hidden) return false;
  if (!M.ctx) build();
  if (M.ctx.state === 'suspended') M.ctx.resume();
  if (!timer) { nextT = Math.max(nextT, M.ctx.currentTime + .08); timer = setInterval(pump, 60); pump(); }
  fade(.9, 1.2); M.playing = true; M.started = true; M.emit();
  return true;
};
M.pause = function () {
  if (!M.ctx || !M.playing) return;
  fade(0, .25); M.playing = false;
  if (timer) { clearInterval(timer); timer = null; }
  setTimeout(function () { if (!M.playing && M.ctx && M.ctx.state === 'running') M.ctx.suspend(); }, 300);
  M.emit();
};
M.stop = function () { M.pause(); try { if (M.ctx) M.ctx.close(); } catch (e) {} M.ctx = null; timer = null; idx = 0; nextT = 0; M.playing = false; };
M.toggle = function () {
  M.enabled = !M.enabled; try { localStorage.setItem(KEY, M.enabled ? 'on' : 'off'); } catch (e) {}
  if (M.enabled) M.start(); else M.pause();
  M.emit(); return M.enabled;
};
/* a brass ding (the porch bell), through the same sound setting */
M.sfx = function (kind) {
  if (!M.supported || !M.enabled) return; if (!M.ctx) build(); var ctx = M.ctx; if (ctx.state === 'suspended') ctx.resume(); var t = ctx.currentTime + .02;
  if (M.playing) { var mg = master.gain; mg.cancelScheduledValues(t); mg.setValueAtTime(mg.value, t); mg.linearRampToValueAtTime(.25, t + .05); mg.setValueAtTime(.25, t + 1.3); mg.linearRampToValueAtTime(.9, t + 2.2); M.duckUntil = t + 2.2; }   // the bell stays clear
  [[1318, .2, 1.8], [1318 * 2.76, .05, .6], [1318 * 5.4, .02, .25]].forEach(function (p) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p[1], t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + p[2]); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + p[2] + .05); });
};
/* inside the city the shared Sound setting rules (message 'fc-sound'); this house's own toggle asks the city to change it */
var IN_CITY = /[?&]embed=1/.test(location.search) && window.parent !== window;
addEventListener('message', function (e) { var d = e.data || {}; if (e.source !== window.parent || d.type !== 'fc-sound') return; M.enabled = !!d.on; if (!M.enabled) M.pause(); M.emit(); });
M.press = function () {
  if (M.enabled && !M.playing) return M.start();
  if (IN_CITY) { try { window.parent.postMessage({ type: 'fc-sound-pref', on: !M.enabled }, '*'); } catch (e) {} M.enabled = !M.enabled; if (M.enabled) M.start(); else M.pause(); M.emit(); return M.enabled; } if (M.enabled && !M.playing) return M.start(); return M.toggle(); };   // the M key and the button
M.onchange = null; M.emit = function () { if (M.onchange) try { M.onchange(M); } catch (e) {} };
/* fed every game tick with the real risk (0 calm … 1 caught); the score follows it */
M.setRisk = function (r) { M.risk = Math.max(0, Math.min(1, +r || 0)); };
M.state = function () { return { risk: +M.risk.toFixed(2), level: +M.level.toFixed(2), layer: M.level >= .7 ? 'chase' : M.level >= .3 ? 'uneasy' : M.level > .02 ? 'heartbeat' : 'waltz', supported: M.supported, enabled: M.enabled, playing: M.playing, started: M.started, context: M.ctx ? M.ctx.state : 'none', bar: Math.floor(M.step / 6) % 16 }; };
/* a deliberate gesture starts (or resumes) it; hiding the page pauses it; leaving stops it */
function gesture() { if (M.enabled && !M.playing) M.start(); }
addEventListener('keydown', function (e) { if (e.code !== 'KeyM') gesture(); }, true);
addEventListener('pointerdown', function (e) { if (!e.target || e.target.id !== 'musicBtn') gesture(); }, true);
document.addEventListener('visibilitychange', function () { if (document.hidden) M.pause(); });
addEventListener('pagehide', function () { M.stop(); });
addEventListener('message', function (e) { var d = e.data || {}; if (e.source === window.parent && d.type === 'lantern-music' && d.cmd === 'stop') M.stop(); });
})();
