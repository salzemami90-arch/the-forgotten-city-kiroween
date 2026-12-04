/* cases.js · KIOSK-THREE-CASES: three fictional, deterministic recordings and the rules for their reports.
 * Every moving thing is a recording in the city's own echo format, built with FCReplay.record → recordSample (city line 238)
 * and read back with FCReplay.echoRead (city lines 248–249) at FCReplay.frameAt(clock). Nothing here comes from a real run.
 * Track fields: x, z = position (metres, case-local) · yaw · hold = pressing / at controls · ct, cs = case values below. */
(function (root) {
'use strict';
var R = root.FCReplay || (typeof require !== 'undefined' ? require('./replay-core.js') : null);
function ramp(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
function win(t, a, b) { return t >= a && t <= b; }
function path(t, keys) { // [[t, x, z], ...] linear
  if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2] };
  for (var i = 1; i < keys.length; i++) if (t <= keys[i][0]) { var a = keys[i - 1], b = keys[i], u = (t - a[0]) / (b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u }; }
  var l = keys[keys.length - 1]; return { x: l[1], z: l[2] };
}
function pose(t, keys, extra) { var p = path(t, keys), q = path(t + .05, keys); var o = { x: p.x, z: p.z, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)) || 0 }; for (var k in extra) o[k] = extra[k]; return o; }
var GREETING = 'HELLO HAUNTED';
/* ───────── Case 1: SECOND BELL (Haunted House porch) ───────── */
function bellCase() {
  var D = 50;
  var visitorKeys = [[0, .6, 8], [2, .6, 7], [9, 1.0, 1.0], [11.2, 1.0, 1.0], [12.6, -1.0, 1.0], [21.3, -1.0, 1.0], [22.2, 0, .9], [24.2, 0, -1.4], [50, 0, -1.4]];
  var tracks = {
    visitor: R.record(D, function (t) { var v = t >= 2 && t < 23.6; return pose(t, visitorKeys, { hold: win(t, 10, 10.8), ct: ramp(t, 13, 19), cs: v ? 1 : 0 }); }),
    door: R.record(D, function (t) { return { x: 0, z: 0, ct: Math.min(ramp(t, 20, 21), 1 - ramp(t, 26, 27)) }; }),
    plunger: R.record(D, function (t) { var p1 = win(t, 10, 10.8), p2 = win(t, 36, 36.9); return { x: 1.2, z: 0, hold: p1 || p2, ct: p1 ? Math.min(ramp(t, 10, 10.15), 1 - ramp(t, 10.65, 10.8)) : p2 ? Math.min(ramp(t, 36, 36.15), 1 - ramp(t, 36.75, 36.9)) : 0, cs: p2 ? 1 : 0 }; }),
    glass: R.record(D, function (t) { return { x: 1.2, z: .1, hold: win(t, 35.8, 37.1), cs: Math.min(ramp(t, 35.8, 36.1), 1 - ramp(t, 36.8, 37.1)) }; })
  };
  return {
    id: 'bell', title: 'Second Bell', place: 'The Haunted House · front porch', duration: D,
    brief: 'The porch bell rang twice tonight. Review both cameras and file a report on the second ring.',
    cams: [{ id: 'A', label: 'CAM A · FRONT DOOR', note: 'Wide view of the porch, bell and door' }, { id: 'B', label: 'CAM B · BELL CLOSE-UP', note: 'Close view of the brass bell plunger' }],
    tracks: tracks, master: 'door',
    findings: [
      { id: 'echo', text: 'An echo: the house replayed the first ring by itself.' },
      { id: 'returned', text: 'The first visitor came back out and rang again.' },
      { id: 'press', text: 'Someone unseen really pressed the bell a second time.' },
      { id: 'fault', text: 'A wiring fault rang the bell without anyone touching it.' }
    ],
    correct: 'press', need: { A: [35.9, 37.0], B: [35.9, 37.0] },
    observe: function (cam, P, t) {
      var v = P.visitor, d = P.door, pl = P.plunger, g = P.glass, out = [];
      if (cam === 'A') {
        if (v.cs) { if (pl.hold) out.push('Visitor rings the bell'); else if (v.ct > 0 && v.ct < 1 && t < 20) out.push('Visitor types at the screen: ' + GREETING.slice(0, Math.round(v.ct * GREETING.length))); else if (t >= 19 && t < 22) out.push('Screen reads ' + GREETING); else if (d.ct > 0) out.push('Door open · visitor steps inside'); else out.push('A visitor on the porch'); }
        else { out.push('Entry empty'); if (pl.hold) out.push('bell ringing'); out.push(d.ct > .05 ? 'door open' : 'door closed'); }
      } else {
        out.push(pl.ct > .3 ? 'Plunger pressed down' : 'Plunger at rest');
        if (v.cs && pl.hold) out.push('a gloved hand on it');
        if (g.cs > .3) out.push('faint fingertips in the glass');
      }
      return out.join(' · ');
    },
    report: function (pins) { var a = pick(pins, 'A', this.need.A), b = pick(pins, 'B', this.need.B);
      return 'At ' + clock(a.t) + ' CAM A shows the porch empty and the door closed while the bell rings. At ' + clock(b.t) + ' CAM B shows the plunger physically pressed down. The second ring was a real press, not an echo. Who pressed it is still unknown: only faint fingertips show in the glass.'; }
  };
}
/* ───────── Case 2: EMPTY CABINET (the Arcade) ───────── */
function cabinetCase() {
  var D = 45;
  var tracks = {
    player: R.record(D, function (t) { return pose(t, [[0, -3.5, 1.2], [3, -1.0, .85], [45, -1.0, .85]], { hold: t >= 4, cs: 1 }); }),
    m1: R.record(D, function (t) { return { x: -1, z: 0, ct: t >= 4 ? 1 : 0, cs: (t * 3) % 1 }; }),
    m2: R.record(D, function (t) { return { x: 1, z: 0, hold: win(t, 30, 34), ct: win(t, 30, 34) ? 1 : 0, cs: win(t, 30, 34) ? (t * 2) % 1 : 0 }; }),
    shadow: R.record(D, function (t) { var on = Math.min(ramp(t, 25.5, 26.5), 1 - ramp(t, 34.5, 35.5)); return { x: 1.0, z: .75, hold: win(t, 26.5, 34.5), ct: Math.sin(t * 9) * on, cs: on }; })
  };
  return {
    id: 'cabinet', title: 'Empty Cabinet', place: 'The Arcade · back row', duration: D,
    brief: 'Machine 2 played its winning tune tonight. Review both cameras and file a report on what made it win.',
    cams: [{ id: 'A', label: 'CAM A · ARCADE FLOOR', note: 'Front view of machines 1 and 2' }, { id: 'B', label: 'CAM B · SERVICE CAMERA', note: 'Above and behind the control panels' }],
    tracks: tracks, master: 'm1',
    findings: [
      { id: 'switched', text: 'The player moved over to machine 2 and won.' },
      { id: 'attract', text: 'Machine 2 was only running its demo tune.' },
      { id: 'shadow', text: 'A shadow played machine 2 while the player stayed at machine 1.' },
      { id: 'glitch', text: 'Camera A glitched; nothing happened at machine 2.' }
    ],
    correct: 'shadow', need: { A: [30.0, 34.0], B: [30.0, 34.0] },
    observe: function (cam, P) {
      var p = P.player, m2 = P.m2, sh = P.shadow, out = [];
      var at1 = Math.abs(p.x + 1) < .3;
      if (cam === 'A') { out.push(at1 ? 'Player at machine 1' : 'Player walking in'); out.push(m2.ct ? 'machine 2 shows WINNER and plays its tune' : 'machine 2 idle'); out.push('nobody in front of machine 2'); }
      else { out.push(at1 ? 'Player\u2019s hands on machine 1' : 'Machine 1 controls free'); out.push(sh.cs > .5 ? 'a dark shape at machine 2\u2019s controls' : 'machine 2 controls untouched'); if (m2.ct) out.push('machine 2 screen flashing'); }
      return out.join(' · ');
    },
    report: function (pins) { var a = pick(pins, 'A', this.need.A), b = pick(pins, 'B', this.need.B);
      return 'At ' + clock(a.t) + ' CAM A shows machine 2 sounding a win with nobody in front of it while the player stays at machine 1. At ' + clock(b.t) + ' the service camera shows a dark shape working machine 2\u2019s controls at the same time. Machine 2 was played by a shadow, not by the player.'; }
  };
}
/* ───────── Case 3: WRONG DOOR (the Mirror House) ───────── */
function doorCase() {
  var D = 40;
  var keys = [[0, 0, 6], [3, 0, 5.5], [11, 0, 2.5], [17, 0, 2.5], [22.6, -2.2, .4], [23.6, -2.2, -.6], [40, -2.2, -.6]];
  var tracks = {
    performer: R.record(D, function (t) { var q = pose(t, keys, { hold: win(t, 12, 17), cs: t < 23.6 ? 1 : 0 }); return q; }),
    corridor: R.record(D, function (t) { var u = ramp(t, 23.6, 30); return { x: -u * 6, z: 0, cs: t >= 23.6 && t < 30 ? 1 : 0, ct: u }; })
  };
  return {
    id: 'door', title: 'Wrong Door', place: 'The Mirror House · mirror hall', duration: D,
    brief: 'The striped-hat performer left the mirror hall tonight. Review both cameras and report which way they really went.',
    cams: [{ id: 'A', label: 'CAM A · MIRROR HALL', note: 'Faces the big mirror on the far wall' }, { id: 'B', label: 'CAM B · WEST CORRIDOR', note: 'Corridor behind the hall\u2019s left-hand door' }],
    tracks: tracks, master: 'performer',
    findings: [
      { id: 'right', text: 'Out through the right-hand door, as the mirror shows.' },
      { id: 'left', text: 'Out through the left-hand door; the mirror flipped it.' },
      { id: 'stayed', text: 'The performer never left the hall.' },
      { id: 'two', text: 'Two performers left, one through each door.' }
    ],
    correct: 'left', need: { A: [19.0, 23.6], B: [23.6, 29.5] },
    observe: function (cam, P) {
      var p = P.performer, c = P.corridor, out = [];
      if (cam === 'A') { out.push('Mirror shows a door sign reading TIXE'); if (p.cs) { if (p.hold) out.push('performer bows in the mirror'); else if (p.x < -.3) out.push('in the mirror the performer heads right'); else out.push('performer seen in the mirror'); } else out.push('hall empty in the mirror'); }
      else { out.push('Sign by the hall door reads EXIT'); out.push(c.cs ? 'the striped hat steps out of the hall\u2019s left-hand door' : 'corridor empty'); }
      return out.join(' · ');
    },
    report: function (pins) { var a = pick(pins, 'A', this.need.A), b = pick(pins, 'B', this.need.B);
      return 'At ' + clock(a.t) + ' CAM A sees only the mirror: the performer seems to leave to the right under a reversed sign, TIXE. At ' + clock(b.t) + ' CAM B, behind the left-hand door, shows the striped hat stepping into the west corridor. The mirror flipped the scene: the performer really left through the left door.'; }
  };
}
function clock(t) { var m = Math.floor(t / 60), s = t - m * 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }
function pick(pins, cam, w) { for (var i = 0; i < pins.length; i++) if (pins[i].cam === cam && pins[i].t >= w[0] && pins[i].t <= w[1]) return pins[i]; return null; }
/* poses of every track at one clock time: the same echoRead call the city makes each replay tick */
function posesAt(c, t) { var f = R.frameAt(t), P = {}; for (var k in c.tracks) P[k] = R.echoRead(c.tracks[k], f); P._frame = f; P._t = R.echoRead(c.tracks[c.master], f).t; return P; }
/* the report check: a finding plus both camera angles at the moment that matters. Gentle, never names the answer. */
function check(c, finding, pins) {
  var a = pins.filter(function (p) { return p.cam === 'A'; }), b = pins.filter(function (p) { return p.cam === 'B'; });
  if (!finding) return { ok: false, code: 'nofinding', msg: 'Choose a finding before you stamp.' };
  if (!a.length || !b.length) return { ok: false, code: 'oneangle', msg: 'A report needs pinned evidence from both cameras. You have ' + (a.length ? 'CAM A' : b.length ? 'CAM B' : 'no camera') + ' so far.' };
  var okA = !!pick(pins, 'A', c.need.A), okB = !!pick(pins, 'B', c.need.B);
  if (!okA || !okB) return { ok: false, code: 'moment', msg: 'Your ' + (!okA && !okB ? 'pins' : !okA ? 'CAM A pins' : 'CAM B pins') + ' don\u2019t show the moment this report is about yet. Scrub the footage again.' };
  if (finding !== c.correct) return { ok: false, code: 'finding', msg: 'Your evidence doesn\u2019t back that finding. Look at what both cameras show, then choose again.' };
  return { ok: true, code: 'ok', msg: 'Report accepted.', text: c.report(pins) };
}
var CASES = [bellCase(), cabinetCase(), doorCase()];
var API = { CASES: CASES, posesAt: posesAt, check: check, clock: clock };
root.KioskCases = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
