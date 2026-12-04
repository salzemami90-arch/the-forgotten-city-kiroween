/* cases.js · THE NIGHT DESK (KIOSK-LIVE-NIGHT-04): builds each case's two camera reconstructions from the facts this
 * run actually recorded (sent by the city: js/night.js). Nothing here is a demo tape: if a fact is missing, there is no case.
 * Every moving thing becomes a recording in the city's own echo format through FCReplay.record → recordSample (city mirror
 * line 238) and is read back with FCReplay.echoRead (lines 248–249) at FCReplay.frameAt(clock). Times are run seconds.
 * Pins are judged frame by frame from what that frame shows (no time windows, so no clock-rounding edge cases). */
(function (root) {
'use strict';
var R = root.FCReplay || (typeof require !== 'undefined' ? require('../../js/replay-core.js') : null);
function ramp(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
function clock(t) { var m = Math.floor(t / 60), s = t - m * 60; if (s >= 59.995) { m++; s = 0; } return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }
/* one press of a brass plunger: in 0.25 s, held 0.55 s, back out 0.4 s. The ding is the moment it bottoms out. */
var PRESS = { inT: .25, hold: .55, outT: .4 };
function pressDepth(t, t0) { if (t < t0 || t > t0 + PRESS.inT + PRESS.hold + PRESS.outT) return 0; if (t < t0 + PRESS.inT) return ramp(t, t0, t0 + PRESS.inT); if (t < t0 + PRESS.inT + PRESS.hold) return 1; return 1 - ramp(t, t0 + PRESS.inT + PRESS.hold, t0 + PRESS.inT + PRESS.hold + PRESS.outT); }
/* linear lookup in a [[t, x, z, yaw], ...] path sampled by the game */
function at(pathArr, t) {
  if (!pathArr || !pathArr.length) return null; if (t <= pathArr[0][0]) return pathArr[0]; var n = pathArr.length; if (t >= pathArr[n - 1][0]) return pathArr[n - 1];
  var lo = 0, hi = n - 1; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (pathArr[mid][0] <= t) lo = mid; else hi = mid; }
  var a = pathArr[lo], b = pathArr[hi], u = (t - a[0]) / ((b[0] - a[0]) || 1); return [t, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3]];
}
var GREETING = 'HELLO HAUNTED';
/* ───────── SECOND BELL: facts from the Haunted House (lantern) ───────── */
function bellCase(F) {
  if (!F || F.ring1 == null || F.ring2 == null) return null;
  var o = Math.max(0, (F.visitor && F.visitor.length ? F.visitor[0][0] : F.ring1 - 8)), end = F.ring2 + 7, D = end - o, typed = (F.typed || GREETING).toUpperCase();
  function L(t) { return o + t; }                                     // case clock → run time
  /* the lantern porch: door x 19 (z 21), bell x 21, screen x 16.4; the kiosk porch drawing uses door 0, screen −1, bell +1 */
  function mapX(x) { return (x - 19) / 2.4; } function mapZ(z) { return (z - 22) * 1.25; }
  var tracks = {
    visitor: R.record(D, function (t) { var p = at(F.visitor, L(t)), on = !!p && p[2] > 21.2 && (F.entered == null || L(t) < F.entered); return { x: p ? mapX(p[1]) : 0, z: p ? mapZ(p[2]) : 8, yaw: p ? p[3] : 0, hold: Math.abs(L(t) - F.ring1 - .5) < .6, ct: F.crtSolved == null ? 0 : ramp(L(t), F.crtOpen == null ? F.crtSolved - 4 : F.crtOpen + .6, F.crtSolved), cs: on ? 1 : 0 }; }),
    door: R.record(D, function (t) { var u = L(t), op = F.doorOpen == null ? 0 : ramp(u, F.doorOpen, F.doorOpen + .8), sh = F.doorShut == null ? 0 : ramp(u, F.doorShut, F.doorShut + .8); return { ct: Math.max(0, op - sh) }; }),
    plunger: R.record(D, function (t) { var u = L(t), d1 = pressDepth(u, F.ring1), d2 = pressDepth(u, F.ring2); return { x: 1, hold: d1 > 0 || d2 > 0, ct: Math.max(d1, d2), cs: d2 > 0 ? 1 : 0 }; }),
    glass: R.record(D, function (t) { var u = L(t), d2 = pressDepth(u, F.ring2); return { hold: d2 > 0, cs: d2 > 0 ? Math.min(1, d2 * 1.6) : 0 }; })
  };
  var hit1 = F.ring1 + PRESS.inT, hit2 = F.ring2 + PRESS.inT;
  return {
    id: 'bell', title: 'Second Bell', place: 'The Haunted House · front porch', origin: o, duration: D, tracks: tracks, master: 'door', typed: typed,
    brief: 'The porch bell rang twice tonight while you were there. Compare both cameras and report on the second ring.',
    cams: [{ id: 'A', label: 'CAM A · FRONT DOOR', note: 'Wide view of the porch, bell and door' }, { id: 'B', label: 'CAM B · BELL CLOSE-UP', note: 'Close view of the brass bell plunger' }],
    sounds: [{ t: hit1 - o, kind: 'ding', label: 'bell' }, { t: hit2 - o, kind: 'ding', label: 'bell' }],
    findings: [
      { id: 'echo', text: 'An echo: the house replayed the first ring by itself.' },
      { id: 'returned', text: 'The first visitor came back out and rang again.' },
      { id: 'press', text: 'Someone unseen really pressed the bell a second time.' },
      { id: 'fault', text: 'A wiring fault rang the bell without anyone touching it.' }
    ],
    correct: 'press',
    /* what each frame substantiates: CAM A an empty porch, door shut, while the bell is pressed; CAM B the plunger itself held down with no visitor's hand */
    proves: function (cam, P) { var pressed = P.plunger.ct >= .5, empty = !P.visitor.cs; return cam === 'A' ? pressed && empty && P.door.ct < .05 : pressed && empty; },
    observe: function (cam, P, t) {
      var v = P.visitor, d = P.door, pl = P.plunger, g = P.glass, out = [];
      if (cam === 'A') {
        if (v.cs) { if (pl.hold) out.push('The visitor rings the bell'); else if (v.ct > 0 && v.ct < 1) out.push('The visitor types at the screen: ' + typed.slice(0, Math.round(v.ct * typed.length))); else if (d.ct > .05) out.push('Door open · the visitor steps inside'); else out.push('A visitor on the porch'); }
        else { out.push('Entry empty'); if (pl.ct >= .5) out.push('bell plunger pressed'); else if (pl.hold) out.push('bell plunger moving'); out.push(d.ct > .05 ? 'door open' : 'door closed'); }
      } else {
        out.push(pl.ct >= .95 ? 'Plunger pressed all the way down' : pl.ct >= .5 ? 'Plunger pressed down' : pl.ct > 0 ? 'Plunger moving' : 'Plunger at rest');
        if (v.cs && pl.hold) out.push('a gloved hand on it');
        if (g.cs > .3) out.push('faint fingertips in the glass');
      }
      return out.join(' · ');
    },
    report: function (a, b) { return 'At ' + clock(a.t) + ' CAM A shows the porch empty and the door closed while the bell plunger is down. At ' + clock(b.t) + ' CAM B shows the plunger physically pressed, with no visitor\u2019s hand on it. The second ring was a real press, not an echo. Who pressed it is still unknown: only faint fingertips show in the glass.'; }
  };
}
/* ───────── EMPTY CABINET: facts from the Arcade maze ───────── */
function cabinetCase(F) {
  if (!F || !F.win || !F.shadow || F.open == null) return null;
  var o = F.open, end = Math.max(F.end || 0, F.win[1] + 5), D = end - o, moves = F.moves || [];
  function L(t) { return o + t; }
  function movedNear(u) { var lo = 0, hi = moves.length - 1, best = 1e9; while (lo <= hi) { var mid = (lo + hi) >> 1; best = Math.min(best, Math.abs(moves[mid] - u)); if (moves[mid] < u) lo = mid + 1; else hi = mid - 1; } return best < .25; }
  var tracks = {
    player: R.record(D, function (t) { return { x: -1, z: .85, hold: true, cs: 1 }; }),
    m1: R.record(D, function (t) { return { x: -1, ct: 1, cs: movedNear(L(t)) ? 1 : 0 }; }),
    m2: R.record(D, function (t) { var u = L(t), w = u >= F.win[0] && u <= F.win[1]; return { x: 1, hold: w, ct: w ? 1 : 0, cs: w ? (u * 2) % 1 : 0 }; }),
    shadow: R.record(D, function (t) { var u = L(t), on = Math.min(ramp(u, F.shadow[0], F.shadow[0] + .8), 1 - ramp(u, F.shadow[1] - .8, F.shadow[1])); return { x: 1, z: .75, hold: u >= F.shadow[0] && u <= F.shadow[1], ct: Math.sin(u * 9) * on, cs: on }; })
  };
  return {
    id: 'cabinet', title: 'Empty Cabinet', place: 'The Arcade · back row', origin: o, duration: D, tracks: tracks, master: 'm1',
    brief: 'While you played the first machine tonight, machine 2 played its winning tune. Compare both cameras and report what made it win.',
    cams: [{ id: 'A', label: 'CAM A · ARCADE FLOOR', note: 'Front view of machines 1 and 2' }, { id: 'B', label: 'CAM B · SERVICE CAMERA', note: 'Above and behind the control panels' }],
    sounds: [{ t: F.win[0] - o, kind: 'tune', label: 'winning tune' }],
    findings: [
      { id: 'switched', text: 'The player moved over to machine 2 and won.' },
      { id: 'attract', text: 'Machine 2 was only running its demo tune.' },
      { id: 'shadow', text: 'A shadow played machine 2 while the player stayed at machine 1.' },
      { id: 'glitch', text: 'Camera A glitched; nothing happened at machine 2.' }
    ],
    correct: 'shadow',
    proves: function (cam, P) { var at1 = Math.abs(P.player.x + 1) < .3; return cam === 'A' ? at1 && P.m2.ct === 1 : at1 && P.shadow.cs >= .5 && P.shadow.hold === 1; },
    observe: function (cam, P) {
      var m2 = P.m2, sh = P.shadow, out = [];
      if (cam === 'A') { out.push('Player at machine 1'); out.push(m2.ct ? 'machine 2 shows WINNER and plays its tune' : 'machine 2 idle'); out.push('nobody in front of machine 2'); }
      else { out.push('Player\u2019s hands on machine 1'); out.push(sh.cs >= .5 ? 'a dark shape at machine 2\u2019s controls' : sh.cs > 0 ? 'something faint near machine 2' : 'machine 2 controls untouched'); if (m2.ct) out.push('machine 2 screen flashing'); }
      return out.join(' · ');
    },
    report: function (a, b) { return 'At ' + clock(a.t) + ' CAM A shows machine 2 sounding a win with nobody in front of it while the player stays at machine 1. At ' + clock(b.t) + ' the service camera shows a dark shape working machine 2\u2019s controls at the same time. Machine 2 was played by a shadow, not by the player.'; }
  };
}
/* ───────── WRONG DOOR: facts from the Mirror House exit hall ───────── */
function doorCase(F) {
  if (!F || !F.performer || !F.performer.s || F.performer.s.length < 30 || F.start == null) return null;
  var G = F.geom, o = F.start, D = (F.performer.s.length - 1) * R.DT + 1, PS = F.performer, PL = F.player && F.player.s && F.player.s.length ? F.player : null;
  var tracks = {
    performer: { s: PS.s.concat(R.record(1, function () { var l = PS.s[PS.s.length - 1]; return { x: l[1], z: l[2], yaw: l[3], hold: false, cs: 0 }; }).s) },
    player: PL ? PL : R.record(D, function () { return { x: 0, z: 0, cs: 0 }; })
  };
  /* CAM A frames only the east mirror (x = G.mirrorX, centred G.mirrorZ, width G.mirrorW); it sees the reflection: x' = 2·mirrorX − x */
  var V = { x: G.mirrorX - 11.5, z: G.mirrorZ };
  function glassView(x, z) {
    var rx = 2 * G.mirrorX - x, depth = rx - V.x; if (depth <= 0) return null;
    var zAt = V.z + (z - V.z) * (G.mirrorX - V.x) / depth;              // where the sight line crosses the glass
    return { depth: depth, u: (z - V.z) / depth, onGlass: Math.abs(zAt - G.mirrorZ) <= G.mirrorW / 2 - .15, rx: rx };
  }
  function inLane(x, z) { return Math.abs(x - G.lane.x) < 1.25 && z < G.lane.zEnter && z > G.lane.zEnter - 5; }
  return {
    id: 'door', title: 'Wrong Door', place: 'The Mirror House · exit hall', origin: o, duration: D, tracks: tracks, master: 'performer', geom: G, glassView: glassView, viewer: V,
    brief: 'A striped-hat performer left the exit hall while you were there. Compare both cameras and report where they really went.',
    cams: [{ id: 'A', label: 'CAM A · EAST MIRROR', note: 'Frames only the big mirror on the east wall' }, { id: 'B', label: 'CAM B · EXIT LANE', note: 'In the real exit lane, looking back into the hall' }],
    sounds: [],
    findings: [
      { id: 'glass', text: 'Out through the EXIT door that shows in the mirror.' },
      { id: 'lane', text: 'Into the real exit lane; the mirror showed a door that is not there.' },
      { id: 'stayed', text: 'The performer never left the hall.' },
      { id: 'two', text: 'Two performers left, one through each door.' }
    ],
    correct: 'lane',
    proves: function (cam, P) { var p = P.performer; if (!p.cs) return false; if (cam === 'A') { var gv = glassView(p.x, p.z); return !!gv && gv.onGlass && Math.hypot(p.x - G.falseDoor.x, p.z - G.falseDoor.z) < 1.6; } return inLane(p.x, p.z); },
    observe: function (cam, P) {
      var p = P.performer, out = [];
      if (cam === 'A') { out.push('The mirror shows a door with a reversed sign, TIXE'); var gv = p.cs ? glassView(p.x, p.z) : null; if (gv && gv.onGlass) out.push(Math.hypot(p.x - G.falseDoor.x, p.z - G.falseDoor.z) < 1.6 ? 'the striped hat stands in that doorway in the glass' : 'the striped hat moves across the glass'); else out.push('no one in the glass'); }
      else { out.push('EXIT sign over the lane reads normally'); out.push(p.cs && inLane(p.x, p.z) ? 'the striped hat walks into the lane' : p.cs ? 'the striped hat is in the hall' : 'lane empty'); }
      return out.join(' · ');
    },
    report: function (a, b) { return 'At ' + clock(a.t) + ' CAM A, which sees only the east mirror, shows the striped hat at a door whose sign reads TIXE. At ' + clock(b.t) + ' CAM B, in the real exit lane, shows the striped hat walking in. That door lives only in the glass: the performer really left through the exit lane.'; }
  };
}
var BUILD = { bell: bellCase, cabinet: cabinetCase, door: doorCase };
/* the cases this run actually captured, in route order; missing facts mean no case */
function fromRun(run) { var out = []; ['cabinet', 'door', 'bell'].forEach(function (id) { var f = run && run.cases && run.cases[id]; if (!f) return; var c = BUILD[id](f); if (c) out.push(c); }); return out; }
/* poses of every track at one case time: the same echoRead call the city makes each replay tick */
function posesAt(c, t) { var f = R.frameAt(t), P = {}; for (var k in c.tracks) P[k] = R.echoRead(c.tracks[k], f); P._frame = f; P._t = c.origin + f * R.DT; P._ct = f * R.DT; return P; }
/* the report check: a finding plus a pin from each camera whose own frame shows the event. Gentle, never names the answer. */
function check(c, finding, pins) {
  var a = pins.filter(function (p) { return p.cam === 'A'; }), b = pins.filter(function (p) { return p.cam === 'B'; });
  if (!finding) return { ok: false, code: 'nofinding', msg: 'Choose a finding before you stamp.' };
  if (!a.length || !b.length) return { ok: false, code: 'oneangle', msg: 'A report needs pinned evidence from both cameras. You have ' + (a.length ? 'CAM A' : b.length ? 'CAM B' : 'no camera') + ' so far.' };
  var pa = a.filter(function (p) { return p.proves; })[0], pb = b.filter(function (p) { return p.proves; })[0];
  if (!pa || !pb) return { ok: false, code: 'moment', msg: 'Your ' + (!pa && !pb ? 'pins' : !pa ? 'CAM A pins' : 'CAM B pins') + ' don\u2019t show the moment this report is about yet. Scrub the footage again.' };
  if (finding !== c.correct) return { ok: false, code: 'finding', msg: 'Your evidence doesn\u2019t back that finding. Look at what both cameras show, then choose again.' };
  return { ok: true, code: 'ok', msg: 'Report accepted.', text: c.report(pa, pb), pins: [pa, pb] };
}
var API = { fromRun: fromRun, build: BUILD, posesAt: posesAt, check: check, clock: clock, PRESS: PRESS };
root.KioskCases = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
