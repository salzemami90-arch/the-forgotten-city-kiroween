/* citymusic.js · The Forgotten City soundtrack (KIOSK-LIVE-NIGHT-04). All music is synthesized live with Web Audio in
 * this one page: no files, no network. One AudioContext, one scheduler, one track at a time with a short crossfade, so
 * tracks can never double. Scenes: 'title' (calm, slightly eerie music box), 'arcade' (quicker tense pulse), 'mirror'
 * (spacious and calm), 'desk' (low clock tick and a quiet hum, leaving room for the bell). The Haunted House plays its
 * own lantern waltz inside its frame, so the city stays silent there. Starts only after a gesture (the Start button);
 * the shared Sound toggle (button or U) also reaches the embedded houses and the Night Desk; hiding the page pauses it. */
(function () {
'use strict';
var AC = window.AudioContext || window.webkitAudioContext;
var CM = window.CityMusic = { on: true, scene: null, track: null, started: false, ctx: null, steps: 0, frames: [] };
try { if (localStorage.getItem('fc-sound') === 'off') CM.on = false; } catch (e) {}
function n(name) { var m = /^([A-G])(#|b)?(\d)$/.exec(name), b = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (b + (+m[3] + 1) * 12 - 69) / 12); }
var ctx, master, bus, verbIn, timer = null, nextT = 0, idx = 0, cur = null, curGain = null;
function build() {
  ctx = CM.ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
  /* a long, soft echo for the spacious tracks */
  verbIn = ctx.createGain(); var d1 = ctx.createDelay(2), d2 = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wet = ctx.createGain();
  d1.delayTime.value = .43; d2.delayTime.value = .71; fb.gain.value = .45; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = .5;
  verbIn.connect(d1); verbIn.connect(d2); d1.connect(lp); d2.connect(lp); lp.connect(fb); fb.connect(d1); lp.connect(wet); wet.connect(master);
}
function voice(t, f, dur, type, vol, out, att) {
  var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (att || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out || curGain); o.start(t); o.stop(t + dur + .05);
  return g;
}
function noise(t, dur, vol, hp) { var len = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 4000; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(curGain); s.start(t); }
/* ───────── the tracks: each is a step function called on a fixed grid ───────── */
var TRACKS = {
  /* title: a slow D-minor music box over a low drone, 66 bpm in 3/4 (eighths) */
  title: { grid: 60 / 66 / 2, len: 48, step: function (t, i) {
    var MEL = ['D5', 0, 'F5', 'E5', 'D5', 0, 'A4', 0, 0, 0, 0, 0, 'Bb4', 0, 'D5', 'C#5', 'D5', 0, 'E5', 0, 0, 0, 0, 0, 'F5', 0, 'E5', 'D5', 'C#5', 0, 'D5', 0, 'A4', 0, 'F4', 0, 'G4', 0, 'A4', 0, 'C#5', 0, 'D5', 0, 0, 0, 0, 0];
    var m = MEL[i % 48]; if (m) { voice(t, n(m), 1.6, 'sine', .09); voice(t, n(m) * 2.005, .7, 'sine', .02); voice(t, n(m), 1.6, 'sine', .03, verbIn); }
    if (i % 12 === 0) { voice(t, n(i % 24 ? 'A2' : 'D2'), 3.2, 'triangle', .07, null, .4); voice(t, n(i % 24 ? 'E3' : 'A2'), 3.2, 'sine', .03, null, .6); }
  } },
  /* arcade: a quicker tense pulse in A minor, 132 bpm (sixteenths) */
  arcade: { grid: 60 / 132 / 4, len: 64, step: function (t, i) {
    var bar = Math.floor(i / 16) % 4, root = ['A1', 'A1', 'F1', 'E1'][bar];
    if (i % 2 === 0) voice(t, n(root), .16, 'square', .045);
    if (i % 4 === 2) noise(t, .05, .05, 6000);
    var arp = [['A3', 'C4', 'E4', 'C4'], ['A3', 'C4', 'E4', 'G#4'], ['F3', 'A3', 'C4', 'A3'], ['E3', 'G#3', 'B3', 'D4']][bar];
    if (i % 2 === 1) voice(t, n(arp[(i >> 1) % 4]) * 2, .12, 'triangle', .03);
    if (i % 16 === 0) voice(t, n(root) * 4, .5, 'sawtooth', .012);
  } },
  /* mirror: spacious, calm glass chords and sparse bells, 56 bpm (quarters) */
  mirror: { grid: 60 / 56, len: 16, step: function (t, i) {
    var CH = [['F3', 'A3', 'C4', 'E4'], ['A3', 'C4', 'E4', 'B4'], ['D3', 'F3', 'A3', 'C4'], ['E3', 'G3', 'B3', 'D4']][Math.floor(i / 4) % 4];
    if (i % 4 === 0) CH.forEach(function (c) { var g = voice(t, n(c), 4.6, 'sine', .028, verbIn, 1.2); voice(t, n(c), 4.6, 'sine', .022, null, 1.2); });
    var BELL = [0, 'E5', 0, 0, 0, 'C6', 0, 'B5', 0, 0, 'A5', 0, 0, 'E5', 0, 0]; var bn = BELL[i % 16]; if (bn) { voice(t, n(bn), 2.4, 'sine', .035, verbIn); voice(t, n(bn) * 2.76, .6, 'sine', .01); }
  } },
  /* desk: a low clock tick on every beat, a quiet hum, one dark note every four bars (60 bpm) */
  desk: { grid: .5, len: 32, step: function (t, i) {
    if (i % 2 === 0) noise(t, .018, i % 4 === 0 ? .06 : .04, 2500);
    if (i % 32 === 0) { voice(t, 55, 16.5, 'sine', .05, null, 2); voice(t, 110.4, 16.5, 'sine', .012, null, 2); }
    if (i % 32 === 16) voice(t, n('D3'), 3, 'triangle', .03, verbIn, .3);
  } }
};
function pump() { if (!cur) return; while (nextT < ctx.currentTime + .25) { cur.step(nextT, idx); idx++; nextT += cur.grid; } CM.steps = idx; }
function setTrack(name) {
  if (!ctx) return; var tr = name ? TRACKS[name] : null;
  if (curGain) { var og = curGain, t = ctx.currentTime; og.gain.cancelScheduledValues(t); og.gain.setValueAtTime(og.gain.value, t); og.gain.linearRampToValueAtTime(0, t + .6); setTimeout(function () { try { og.disconnect(); } catch (e) {} }, 900); }
  cur = tr; CM.track = name; curGain = null;
  if (!tr) { if (timer) { clearInterval(timer); timer = null; } return; }
  curGain = ctx.createGain(); curGain.gain.value = 0; curGain.connect(bus); curGain.gain.linearRampToValueAtTime(1, ctx.currentTime + .8);
  idx = 0; nextT = ctx.currentTime + .1; if (!timer) timer = setInterval(pump, 60); pump();
}
function fadeMaster(to) { if (!ctx) return; var t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(to, t + .4); }
/* called from a user gesture (the Start button, the Sound button) */
CM.unlock = function () {
  if (!AC) return false; if (!ctx) build(); if (ctx.state === 'suspended') ctx.resume();
  CM.started = true; fadeMaster(CM.on ? .55 : 0); if (CM.on && CM.scene !== CM.track) setTrack(CM.scene); return true;
};
CM.setScene = function (name) {
  if (name === CM.scene) return; CM.scene = name;
  if (ctx && CM.on && !document.hidden) setTrack(name);
};
CM.setOn = function (on, from) {
  CM.on = !!on; try { localStorage.setItem('fc-sound', CM.on ? 'on' : 'off'); } catch (e) {}
  if (CM.on) { CM.unlock(); if (CM.track !== CM.scene) setTrack(CM.scene); } else { fadeMaster(0); setTimeout(function () { if (!CM.on) setTrack(null); }, 450); }
  CM.broadcast(from); if (CM.onchange) CM.onchange(CM.on);
};
/* tell every embedded frame (houses, desk) the shared sound setting */
CM.broadcast = function (except) { CM.frames.forEach(function (f) { if (!f || f === except) return; try { f.contentWindow.postMessage({ type: 'fc-sound', on: CM.on }, '*'); } catch (e) {} }); };
/* a short city sound effect (the arcade's machine 2 tune), routed through the same mute */
CM.sfx = function (kind) {
  if (!ctx || !CM.on || ctx.state !== 'running') return; var t = ctx.currentTime + .02, out = ctx.createGain(); out.gain.value = 1; out.connect(master);
  if (kind === 'win') [784, 988, 1175, 1568, 1175, 1568].forEach(function (f, i) { voice(t + i * .12, f, .28, 'square', .05, out); });
};
CM.state = function () { return { on: CM.on, started: CM.started, scene: CM.scene, track: CM.track, context: ctx ? ctx.state : 'none', steps: CM.steps }; };
document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) { fadeMaster(0); setTimeout(function () { if (document.hidden && ctx.state === 'running') ctx.suspend(); }, 450); } else if (CM.on && CM.started) { ctx.resume(); fadeMaster(.55); setTrack(CM.scene); } });
addEventListener('pagehide', function () { try { if (ctx) ctx.close(); } catch (e) {} });
})();
