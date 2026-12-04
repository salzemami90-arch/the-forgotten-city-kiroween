/* tools/verify-replay.js · node tools/verify-replay.js
 * 1) The statements in js/replay-core.js are byte-identical to the city's (city-final/mirror/js/game.js, read-only).
 * 2) The same recorded city poses replay identically through the city's own text (compiled straight from the city file)
 *    and through the kiosk module, frame by frame. The poses are a representative echo recording at plinth A
 *    (city coordinates around K.plinthA = 30.4, 44.8): a walk to the crank, a hold, and back. */
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var cityPath = path.resolve(__dirname, '../../mirror/js/game.js'), modPath = path.resolve(__dirname, '../../js/replay-core.js');
var city = fs.readFileSync(cityPath, 'utf8'), mod = fs.readFileSync(modPath, 'utf8'), lines = city.split('\n');
var R = require(modPath), out = { cityFile: cityPath, cityMd5: crypto.createHash('md5').update(city).digest('hex'), checks: [] };
function check(name, ok, extra) { out.checks.push(Object.assign({ name: name, ok: !!ok }, extra || {})); }
function findLine(re) { for (var i = 0; i < lines.length; i++) if (re.test(lines[i])) return { n: i + 1, text: lines[i].trim() }; return null; }
var L210 = findLine(/^function sampleAt\(rec, i\)/), L238 = findLine(/var sample = \[\+S\.t\.toFixed\(3\)/), L248 = findLine(/var rec = S\.saved\[S\.echo\.slot\], sm = sampleAt/), L249 = findLine(/var prev = sampleAt\(rec, Math\.max\(0, S\.echo\.i - 1\)\)/);
var sampleAtCity = L210.text.replace(/\s*\/\/.*$/, '');
check('sampleAt identical (city line ' + L210.n + ')', mod.indexOf(sampleAtCity) >= 0 && R.sampleAt.toString() === sampleAtCity);
check('recordSample statement identical (city line ' + L238.n + ')', mod.indexOf(L238.text) >= 0);
check('echoRead statements identical (city lines ' + L248.n + '–' + L249.n + ')', mod.indexOf(L248.text) >= 0 && mod.indexOf(L249.text) >= 0);
check('city file read (md5 noted; the integrated mirror adds a performer, the echo lines are unchanged)', !!out.cityMd5, { md5: out.cityMd5, extractedFrom: R.source.md5 });
/* compile the city's own text */
var citySampleAt = new Function('return ' + sampleAtCity)();
var cityRecord = new Function('S', 'p', 'tgt', L238.text + ' return sample;');
var cityEcho = new Function('S', 'sampleAt', L248.text + '\n' + L249.text + '\nreturn { x: S.echo.x, z: S.echo.z, yaw: S.echo.yaw, hold: S.echo.hold, moving: S.echo.moving };');
/* representative poses: a walk from plinth A to the crank, a 2 s hold at the crank, a walk back (60 Hz, like the city tick) */
function pose(t) {
  var a = { x: 30.4, z: 44.8 }, c = { x: 41.1, z: 41.0 }, u;
  if (t < 4) { u = t / 4; return { x: a.x + (c.x - a.x) * u, z: a.z + (c.z - a.z) * u, yaw: -1.23, hold: false }; }
  if (t < 6) return { x: c.x - .2, z: c.z, yaw: -1.57, hold: true, ct: 0, cs: 0 };
  u = Math.min(1, (t - 6) / 4); return { x: c.x + (a.x - c.x) * u, z: c.z + (a.z - c.z) * u, yaw: 1.91, hold: false };
}
var recCity = { s: [] }, recMod = { s: [] }, n = 10 * 60 + 1, i;
for (i = 0; i < n; i++) { var t = i / 60, q = pose(t), S = { t: t, hold: q.hold, ct: q.ct || 0, cs: q.cs || 0 }, p = { x: q.x, z: q.z, yaw: q.yaw }, tgt = q.hold ? 'crank' : null; recCity.s.push(cityRecord(S, p, tgt)); recMod.s.push(R.recordSample(S, p, tgt)); }
check('recordings identical (' + n + ' samples)', JSON.stringify(recCity) === JSON.stringify(recMod));
var diffs = 0, holds = 0, moving = 0;
for (i = 0; i < n + 30; i++) {                                   // run past the end too: the city clamps to the last sample
  var Sc = { saved: { A: recCity }, echo: { slot: 'A', i: i } }, a = cityEcho(Sc, citySampleAt), b = R.echoRead(recMod, i);
  if (a.x !== b.x || a.z !== b.z || a.yaw !== b.yaw || a.hold !== b.hold || a.moving !== b.moving) diffs++;
  if (b.hold) holds++; if (b.moving) moving++;
}
check('replay identical frame by frame (' + (n + 30) + ' frames)', diffs === 0, { holdFrames: holds, movingFrames: moving });
check('frameAt(seconds) is the city tick count', R.frameAt(4) === 240 && R.echoRead(recMod, R.frameAt(4)).t === recCity.s[240][0]);
out.ok = out.checks.every(function (c) { return c.ok; });
console.log(JSON.stringify(out, null, 1));
process.exit(out.ok ? 0 : 1);
