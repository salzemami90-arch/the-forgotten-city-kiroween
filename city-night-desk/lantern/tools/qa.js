/* tools/qa.js · TEST ONLY. Loaded by index.html only with ?qa=1. When this house runs inside The Forgotten City
 * (lantern/index.html?embed=1&qa=1), it answers request/response messages from the exact parent window.
 * Every command is a read-only snapshot or the game's ordinary input (real KeyboardEvents, button clicks, the CRT text
 * field, or the walk/turn autopilot that uses the normal movement speeds). Nothing sets progress flags.
 *   parent → frame  { type:'hh-cmd', id, cmd, args }
 *   frame → parent  { type:'lantern-reply', id, cmd, value }      and once at start { type:'lantern-qa-ready' } */
(function () {
'use strict';
if (window.parent === window || !/[?&]qa=1/.test(location.search)) return;
var H = window.__hh;
var CMD = {
  snapshot: function () { return H.snapshot(); },
  events: function () { return H.events(); },
  places: function () { return H.places; },
  step: function (a) { return H.step(a.n || 1); },
  wait: function (a) { return H.wait(a.sec || 1); },
  press: function (a) { return H.press(a.code); },
  hold: function (a) { return H.hold(a.code, a.sec); },
  walkTo: function (a) { return H.walkTo(a.x, a.z, a.tol, a.maxSec); },
  face: function (a) { return H.face(a.x, a.z); },
  type: function (a) { return H.type(a.text); },
  clickWord: function (a) { return H.clickWord(a.word); },
  click: function (a) { var ok = { hintBtn: 1, lampBtn: 1, restartBtn: 1, musicBtn: 1, again: 1, crtOk: 1, crtBack: 1 }; if (!ok[a.id]) return { error: 'not a game button: ' + a.id }; return H.click(a.id); },
  music: function () { return window.HH.music ? window.HH.music.state() : null; },
  render: function () { H.render(); return true; }
};
addEventListener('message', function (e) {
  var d = e.data || {}; if (e.source !== window.parent || d.type !== 'hh-cmd') return;
  var v, f = Object.prototype.hasOwnProperty.call(CMD, d.cmd) ? CMD[d.cmd] : null;
  try { v = f ? f(d.args || {}) : { error: 'unknown command ' + d.cmd }; } catch (err) { v = { error: String(err) }; }
  try { window.parent.postMessage({ type: 'lantern-reply', id: d.id, cmd: d.cmd, value: JSON.parse(JSON.stringify(v)) }, '*'); } catch (err2) {}
});
try { window.parent.postMessage({ type: 'lantern-qa-ready' }, '*'); } catch (e) {}
})();
