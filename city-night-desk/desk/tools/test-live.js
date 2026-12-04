/* tools/test-live.js · node desk/tools/test-live.js — the Night Desk's live case builders against deterministic fixture
 * facts (tools/fixtures.js). Checks: each case builds; pins are judged by the frame they show, including the first and
 * last frames of each event and frames where the plunger is at rest; both angles and a finding are needed; wrong
 * findings and wrong moments are returned gently; sounds sit at the plunger's contact; the clock is one for both cameras;
 * rewinding returns identical poses; an empty run yields no cases. */
'use strict';
global.FCReplay = require('../../js/replay-core.js');
var K = require('../js/cases.js'), FX = require('./fixtures.js'), R = global.FCReplay, out = [], ok = true;
function t(name, cond, extra) { out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : '')); if (!cond) ok = false; }
var cases = K.fromRun(FX.run());
t('three cases from a full run', cases.length === 3, cases.map(function (c) { return c.id; }).join(','));
t('no cases from an empty run', K.fromRun({ runId: 'x', cases: {} }).length === 0);
t('a run with only the arcade gives one case', K.fromRun({ runId: 'y', cases: { cabinet: FX.run().cases.cabinet } }).length === 1);
cases.forEach(function (c) {
  var n = R.frameAt(c.duration), framesA = [], framesB = [];
  for (var f = 0; f <= n; f++) { var P = K.posesAt(c, f * R.DT); if (c.proves('A', P)) framesA.push(f); if (c.proves('B', P)) framesB.push(f); }
  t(c.id + ': CAM A has proving frames', framesA.length > 20, framesA.length + ' frames, ' + K.clock(c.origin + framesA[0] * R.DT) + '–' + K.clock(c.origin + framesA[framesA.length - 1] * R.DT));
  t(c.id + ': CAM B has proving frames', framesB.length > 20, framesB.length + ' frames, ' + K.clock(c.origin + framesB[0] * R.DT) + '–' + K.clock(c.origin + framesB[framesB.length - 1] * R.DT));
  /* endpoints: the frame just before the first proving frame and just after the last one must not prove */
  var a0 = framesA[0], a1 = framesA[framesA.length - 1], b0 = framesB[0], b1 = framesB[framesB.length - 1];
  t(c.id + ': edges judged by frame', !c.proves('A', K.posesAt(c, (a0 - 1) * R.DT)) && !c.proves('A', K.posesAt(c, (a1 + 1) * R.DT)) && !c.proves('B', K.posesAt(c, (b0 - 1) * R.DT)) && !c.proves('B', K.posesAt(c, (b1 + 1) * R.DT)));
  /* every proving frame's observation names the event (no "at rest" text on an accepted frame) */
  var bad = framesB.filter(function (f) { return /at rest|untouched|lane empty|no one/.test(c.observe('B', K.posesAt(c, f * R.DT))); }).length + framesA.filter(function (f) { return /at rest|idle|no one/.test(c.observe('A', K.posesAt(c, f * R.DT))); }).length;
  t(c.id + ': accepted frames describe the event', bad === 0, bad + ' mismatches');
  function pin(cam, f) { var P = K.posesAt(c, f * R.DT); return { cam: cam, t: P._t, frame: f, proves: c.proves(cam, P), note: c.observe(cam, P, P._t) }; }
  var A = pin('A', a0), B = pin('B', b1), early = pin('B', 5), wrong = c.findings.filter(function (x) { return x.id !== c.correct; })[0].id;
  t(c.id + ': no finding', K.check(c, null, [A, B]).code === 'nofinding');
  t(c.id + ': one angle', K.check(c, c.correct, [A]).code === 'oneangle');
  t(c.id + ': wrong moment', K.check(c, c.correct, [A, early]).code === 'moment');
  t(c.id + ': wrong finding', K.check(c, wrong, [A, B]).code === 'finding');
  var r = K.check(c, c.correct, [early, A, B]); t(c.id + ': accepted with first A frame and last B frame', r.ok, r.text && r.text.slice(0, 70) + '…');
  var P1 = K.posesAt(c, A.frame * R.DT), back = K.posesAt(c, 1), again = K.posesAt(c, A.frame * R.DT);
  t(c.id + ': one clock for both cameras, rewind identical', JSON.stringify(P1) === JSON.stringify(again) && back._frame === 60);
});
var bell = cases.filter(function (c) { return c.id === 'bell'; })[0];
var hits = bell.sounds.map(function (s) { return K.posesAt(bell, s.t).plunger.ct; });
t('bell: two dings, each at full plunger contact', bell.sounds.length === 2 && hits.every(function (d) { return d >= .99; }), hits.join(','));
var restFrames = 0, accRest = 0; for (var f = 0; f <= R.frameAt(bell.duration); f++) { var P = K.posesAt(bell, f * R.DT); if (P.plunger.ct === 0) { restFrames++; if (bell.proves('A', P) || bell.proves('B', P)) accRest++; } }
t('bell: no plunger-at-rest frame is accepted', accRest === 0, restFrames + ' rest frames checked');
var pressFrames = 0; for (f = 0; f <= R.frameAt(bell.duration); f++) if (K.posesAt(bell, f * R.DT).plunger.ct > 0) pressFrames++;
t('bell: each press is visible for over a second', pressFrames / 2 * R.DT > 1.1, (pressFrames / 2 * R.DT).toFixed(2) + ' s per press');
console.log(out.join('\n')); process.exit(ok ? 0 : 1);
