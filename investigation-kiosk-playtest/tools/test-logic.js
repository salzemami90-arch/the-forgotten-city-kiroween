/* tools/test-logic.js · node tools/test-logic.js — the report rules and the shared clock, without a browser.
 * For each case: wrong finding, one angle only, wrong moment, and the accepted report; plus camera time continuity
 * (both cameras read the same frame) and rewind (reading an earlier time gives the earlier poses again). */
'use strict';
global.FCReplay = require('../js/replay-core.js');
var K = require('../js/cases.js'), out = [], ok = true;
function t(name, cond, extra) { out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : '')); if (!cond) ok = false; }
K.CASES.forEach(function (c) {
  var mid = function (w) { return +((w[0] + w[1]) / 2).toFixed(2); };
  var pA = { cam: 'A', t: mid(c.need.A) }, pB = { cam: 'B', t: mid(c.need.B) }, early = { cam: 'B', t: 3 };
  var wrong = c.findings.filter(function (f) { return f.id !== c.correct; })[0].id;
  t(c.id + ': no finding rejected', K.check(c, null, [pA, pB]).code === 'nofinding');
  t(c.id + ': one angle rejected', K.check(c, c.correct, [pA]).code === 'oneangle');
  t(c.id + ': wrong moment rejected', K.check(c, c.correct, [pA, early]).code === 'moment');
  var w = K.check(c, wrong, [pA, pB]); t(c.id + ': wrong finding rejected', w.code === 'finding' && w.msg.indexOf(c.findings.filter(function (f) { return f.id === c.correct; })[0].text) < 0);
  var r = K.check(c, c.correct, [early, pA, pB]); t(c.id + ': correct report accepted', r.ok, r.text && r.text.slice(0, 60) + '…');
  /* continuity: the poses at one clock time are the same whichever camera asks; a rewind returns the same poses */
  var P1 = K.posesAt(c, pA.t), P2 = K.posesAt(c, pA.t), back = K.posesAt(c, 2), again = K.posesAt(c, pA.t);
  t(c.id + ': one frame for both cameras', P1._frame === P2._frame && JSON.stringify(P1) === JSON.stringify(P2), 'frame ' + P1._frame + ' clock ' + K.clock(P1._t));
  t(c.id + ': rewind and return identical', back._frame === 120 && JSON.stringify(again) === JSON.stringify(P1));
  t(c.id + ': observations differ by camera', c.observe('A', P1, pA.t) !== c.observe('B', P1, pA.t), 'A: ' + c.observe('A', P1, pA.t) + ' | B: ' + c.observe('B', P1, pA.t));
});
console.log(out.join('\n')); process.exit(ok ? 0 : 1);
