/* tools/city-run.js · TEST ONLY, runs in the CITY page (city-final/index.html?qa=1#hauntedroom, after Start), e.g. pasted
 * into the Safari console. It plays the embedded Lantern Maze through the ?qa=1 bridge with ordinary inputs only and writes
 * progress to window.__lanternRun. Stages: bell, wrong + right screen answer, cord, staff, chalk tutorial, negative palm (bone hand fails),
 * palm success while the Keeper looks away, key, exit. The city must then report phase 'done'. */
(function () {
  var Q = window.__hauntedQA, R = window.__lanternRun = { stage: 'start', log: [], ok: null };
  function send(c, a) { return Q.send(c, a); }
  function note(stage, v) { R.stage = stage; R.log.push({ stage: stage, step: v && v.step, hand: v && v.hand && v.hand.name, key: v && v.key, det: v && v.detections, tut: v && v.tutorial, caption: v && v.caption }); return v; }
  var P;
  send('places').then(function (p) { P = p; return send('walkTo', { x: P.bell.x, z: P.bell.z, tol: .3 }); })
    .then(function () { return send('face', { x: 21, z: 21 }); }).then(function () { return send('press', { code: 'KeyE' }); }).then(function (v) { note('bell', v); return send('walkTo', { x: P.crt.x, z: P.crt.z, tol: .3 }); })
    .then(function () { return send('face', { x: 16.4, z: 22 }); }).then(function () { return send('press', { code: 'KeyE' }); })
    .then(function () { return send('type', { text: 'world' }); }).then(function (v) { note('crt-wrong', v); return send('type', { text: 'hello haunted' }); })
    .then(function (v) { note('crt-right', v); return send('wait', { sec: 2 }); })
    .then(function () { return send('walkTo', { x: 19, z: 18.6, tol: .3 }); }).then(function () { return send('walkTo', { x: P.cord.x, z: P.cord.z, tol: .25 }); })
    .then(function () { return send('face', { x: 20.2, z: 18.3 }); }).then(function () { return send('press', { code: 'KeyE' }); }).then(function () { return send('wait', { sec: 7.6 }); })
    .then(function (v) { note('reveal', v); var ch = Promise.resolve(); for (var i = 0; i < 5; i++) ch = ch.then(function () { return send('wait', { sec: .5 }); }).then(function () { return send('press', { code: 'KeyE' }); }); return ch; })
    .then(function (v) { note('staff-done', v); return send('face', { x: 13, z: 14.5 }); })
    .then(function () { return send('press', { code: 'KeyF' }); }).then(function () { return send('render'); }).then(function () { return send('wait', { sec: .3 }); }).then(function () { return send('render'); }).then(function () { return send('wait', { sec: .5 }); })
    .then(function (v) { note('chalk', v); return send('press', { code: 'KeyF' }); })
    .then(function () { return send('walkTo', { x: P.keyDoorIn.x, z: P.keyDoorIn.z, tol: .4 }); })
    .then(function () { return send('snapshot'); }).then(function (v) { note('keyroom', v); return send('walkTo', { x: P.reader.x, z: P.reader.z, tol: .3 }); })
    .then(function () { return send('face', { x: 21, z: 9 }); }).then(function () { return send('press', { code: 'KeyE' }); }).then(function () { return send('wait', { sec: 1 }); })
    .then(function (v) { note('palm-bone-fails', v); return send('snapshot'); })
    .then(function () { return waitKeeper('away'); })
    .then(function () { return send('press', { code: 'KeyF' }); }).then(function () { return send('wait', { sec: 4.8 }); })
    .then(function (v) { note('human', v); return send('press', { code: 'KeyE' }); }).then(function () { return send('wait', { sec: 2 }); })
    .then(function (v) { note('reader-open', v); return send('press', { code: 'KeyE' }); })
    .then(function (v) { note('key', v); return send('press', { code: 'KeyF' }); }).then(function () { return send('wait', { sec: 3.2 }); })
    .then(function () { return send('walkTo', { x: P.exit.x, z: P.exit.z, tol: .3, maxSec: 120 }); })
    .then(function () { return send('face', { x: 9, z: 21 }); }).then(function () { return send('press', { code: 'KeyE' }); }).then(function () { return send('wait', { sec: 3 }); })
    .then(function (v) { note('exit-open', v); return send('walkTo', { x: 9, z: 23.4, tol: .4 }); })
    .then(function (v) { note('outside', v); setTimeout(function () { R.city = { phase: window.__cg.phase, cur: window.__cg.cur && window.__cg.cur.name }; R.ok = R.city.phase === 'done' && !R.city.cur; R.stage = 'finished'; }, 3200); })
    .catch(function (e) { R.error = String(e); });
  function waitKeeper(mode) { return send('snapshot').then(function (v) { if (v.ghosts.keeper.mode === mode) return v; return send('wait', { sec: .5 }).then(function () { return waitKeeper(mode); }); }); }
})();
