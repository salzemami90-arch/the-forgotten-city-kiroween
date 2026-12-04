/* replay-core.js · KIOSK-THREE-CASES
 * The Forgotten City's echo recorder/replayer, extracted (copied, city-final is untouched) from
 *   city-final/mirror/js/game.js   (md5 293d5a70f8accef17679140853458d5b at extraction)
 *     line 210  function sampleAt(rec, i) …                              → sampleAt, byte-identical
 *     line 238  var sample = [+S.t.toFixed(3), +p.x.toFixed(3), …]       → recordSample, statement byte-identical
 *     lines 248–249  var rec = S.saved[S.echo.slot], sm = sampleAt(…)…    → echoRead, statements byte-identical
 *     line 254  S.echo.i++  (one sample per 1/60 s tick)                   → DT and frameAt
 * A recording is the city's own shape: { s: [[t, x, z, yaw, hold, ct, cs], …] }, one sample per fixed 1/60 s tick.
 * tools/verify-replay.js checks the copied statements against the city file and replays the same poses through both.
 * Used by the kiosk (js/kiosk.js, js/cases.js) and by the isolated consumer tools/city-replay-consumer.html. */
(function (root) {
'use strict';
var DT = 1 / 60;                                        // city-final/mirror/js/game.js line 11: DT = 1 / 60
/* ── city line 210, verbatim ── */
function sampleAt(rec, i) { return rec.s[Math.min(i, rec.s.length - 1)]; }
/* ── city line 238, verbatim inside a wrapper that supplies the city's own names (S, p, tgt) ── */
function recordSample(S, p, tgt) {
  var sample = [+S.t.toFixed(3), +p.x.toFixed(3), +p.z.toFixed(3), +p.yaw.toFixed(3), S.hold && tgt ? 1 : 0, +S.ct.toFixed(3), +S.cs.toFixed(3)];
  return sample;
}
/* ── city lines 248–249, verbatim inside a wrapper that supplies S.saved / S.echo exactly as the city's tick has them ── */
function echoRead(recording, frame) {
  var S = { saved: { K: recording }, echo: { slot: 'K', i: frame } };
  var rec = S.saved[S.echo.slot], sm = sampleAt(rec, S.echo.i); S.echo.x = sm[1]; S.echo.z = sm[2]; S.echo.yaw = sm[3]; S.echo.hold = sm[4];
  var prev = sampleAt(rec, Math.max(0, S.echo.i - 1)); S.echo.moving = Math.hypot(sm[1] - prev[1], sm[2] - prev[2]) > .001;
  S.echo.t = sm[0]; S.echo.ct = sm[5]; S.echo.cs = sm[6];   // the rest of the same sample (the city reads [5],[6] a few lines later)
  return S.echo;
}
/* ── the city advances one sample per tick (line 254: S.echo.i++); a kiosk clock in seconds maps to that frame ── */
function frameAt(seconds) { return Math.max(0, Math.round(seconds / DT)); }
/* build a recording the way the city's recorder does: call recordSample once per 1/60 s tick with the state of that tick */
function record(durationSec, stateAt) {
  var rec = { s: [] }, n = Math.round(durationSec / DT) + 1;
  for (var i = 0; i < n; i++) { var st = stateAt(i * DT); rec.s.push(recordSample({ t: i * DT, hold: !!st.hold, ct: st.ct || 0, cs: st.cs || 0 }, { x: st.x || 0, z: st.z || 0, yaw: st.yaw || 0 }, st.hold ? 'hand' : null)); }
  return rec;
}
var API = { DT: DT, sampleAt: sampleAt, recordSample: recordSample, echoRead: echoRead, frameAt: frameAt, record: record,
  source: { file: 'city-final/mirror/js/game.js', md5: '293d5a70f8accef17679140853458d5b', lines: { sampleAt: 210, recordSample: 238, echoRead: [248, 249], step: 254 } } };
root.FCReplay = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
