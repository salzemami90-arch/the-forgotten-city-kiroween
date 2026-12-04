/* tools/fixtures.js · TEST ONLY (node). Deterministic run facts in exactly the shape js/night.js stores, so the live case
 * builders can be checked without playing. Never loaded by the Night Desk page. */
'use strict';
var R = require('../../js/replay-core.js');
function bellFacts() {
  var v = []; for (var t = 100; t <= 125; t += .1) { var x = t < 108 ? 19.6 : t < 112 ? 21.0 : t < 120 ? 16.6 : 19, z = t < 104 ? 26 - (t - 100) * .9 : t < 121 ? 22.9 : 22.9 - (t - 121) * 1.6; v.push([+t.toFixed(2), x, z, 0]); }
  return { ring1: 110.0, crtOpen: 112.5, crtSolved: 118.0, typed: 'HELLO HAUNTED', doorOpen: 119.0, entered: 123.0, doorShut: 123.2, ring2: 171.4, visitor: v, inside: { x: 19.6, z: 18.9, region: 'foyer' } };
}
function cabinetFacts() { var m = []; for (var t = 40; t < 95; t += .35) m.push(+t.toFixed(2)); return { open: 40, end: 96, shadow: [71.2, 77.5], win: [72.4, 76.4], moves: m, fragments: [52, 70.1, 88] }; }
function doorFacts() {
  var G = { mirrorX: 29.98, mirrorZ: 12, mirrorW: 5.6, falseDoor: { x: 26.4, z: 12 }, lane: { x: 23, zEnter: 6 } };
  var keys = [[0, 19.5, 13.5], [2.8, 25.6, 12.4], [3.8, 25.6, 12.4], [6.3, 23.2, 7.5], [8.2, 23, 3.4]];
  function pose(t) { for (var i = 1; i < keys.length; i++) if (t <= keys[i][0]) { var a = keys[i - 1], b = keys[i], u = (t - a[0]) / (b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, yaw: Math.atan2(-(b[1] - a[1]), -(b[2] - a[2])), hold: t > 2.8 && t < 3.8, cs: 1 }; } var l = keys[keys.length - 1]; return { x: l[1], z: l[2], yaw: 0, cs: t < 8.6 ? 1 : 0 }; }
  return { start: 300, performer: R.record(9, pose), player: R.record(9, function (t) { return { x: 20, z: 19 - t * 1.2, yaw: 0, cs: 1 }; }), geom: G };
}
module.exports = { run: function () { return { runId: 'fixture-1', cases: { bell: bellFacts(), cabinet: cabinetFacts(), door: doorFacts() } }; } };
