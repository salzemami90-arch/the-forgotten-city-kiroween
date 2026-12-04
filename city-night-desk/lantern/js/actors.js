/* actors.js · the player's full skeleton (with a velvet-sleeved coat, a hooded cloak for the porch, a living-flesh overlay
 * on both hands and forearms) and the ghost staff. Built from primitives; the skeleton faces -z. */
(function () {
'use strict';
var T = THREE, MH = window.MH, HH = window.HH;
var SKIN = new T.Color(0xe8b896), SINEW = new T.Color(0xa0282a), FLESH = new T.Color(0xd87a70);
HH.makeSkeleton = function () {
  var bone = new T.MeshStandardMaterial({ color: 0xeee4c8, roughness: .55 }), dark = new T.MeshBasicMaterial({ color: 0x050304 });
  var velvet = new T.MeshStandardMaterial({ map: MH.tex(MH.paint.velvet(0x5a0c22, 31, .6), 1, 1), roughness: .95, side: T.DoubleSide });
  var root = new T.Group(), rig = new T.Group(); root.add(rig);
  function cyl(r0, r1, h, mat, par, x, y, z) { var m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 10), mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
  function sph(r, mat, par, x, y, z, sx, sy, sz) { var m = new T.Mesh(new T.SphereGeometry(r, 14, 10), mat); m.position.set(x || 0, y || 0, z || 0); if (sx) m.scale.set(sx, sy, sz); par.add(m); return m; }
  /* pelvis, spine, ribs */
  var pelvis = new T.Group(); pelvis.position.y = .98; rig.add(pelvis);
  var pel = new T.Mesh(new T.TorusGeometry(.13, .035, 8, 16), bone); pel.rotation.x = Math.PI / 2; pel.scale.set(1.15, .8, 1); pelvis.add(pel);
  var chest = new T.Group(); chest.position.y = .02; pelvis.add(chest);
  for (var i = 0; i < 10; i++) sph(.028, bone, chest, 0, .06 + i * .052, .04, 1, .7, 1);
  for (i = 0; i < 6; i++) { var rib = new T.Mesh(new T.TorusGeometry(.13 - Math.abs(i - 2) * .008, .012, 6, 18, Math.PI * 1.6), bone); rib.rotation.set(Math.PI / 2, 0, Math.PI * .7); rib.position.set(0, .27 + i * .05, -.01); rib.scale.set(1.1, .85, 1); chest.add(rib); }
  cyl(.012, .012, .2, bone, chest, 0, .36, -.11);                                   // sternum
  /* the coat: a velvet waistcoat with a collar (leaves the bones of the arms and legs visible) */
  var coat = new T.Mesh(new T.CylinderGeometry(.17, .19, .36, 14, 1, true, Math.PI * .35, Math.PI * 1.3), velvet); coat.position.set(0, .38, .01); chest.add(coat);
  var collar = new T.Mesh(new T.TorusGeometry(.11, .03, 8, 16), velvet); collar.rotation.x = Math.PI / 2; collar.position.y = .6; chest.add(collar);
  /* head */
  var neck = new T.Group(); neck.position.y = .62; chest.add(neck);
  cyl(.025, .025, .08, bone, neck, 0, .04, 0);
  var head = new T.Group(); head.position.y = .17; neck.add(head);
  sph(.11, bone, head, 0, 0, 0, 1, 1.05, 1.08);
  sph(.03, dark, head, -.042, .01, -.1); sph(.03, dark, head, .042, .01, -.1); sph(.014, dark, head, 0, -.04, -.11);
  var jaw = new T.Mesh(new T.BoxGeometry(.13, .04, .1), bone); jaw.position.set(0, -.1, -.04); head.add(jaw);
  for (i = 0; i < 6; i++) { var tooth = new T.Mesh(new T.BoxGeometry(.012, .018, .01), bone); tooth.position.set(-.035 + i * .014, -.07, -.105); head.add(tooth); }
  /* arms: shoulder → elbow → wrist → palm + five two-joint fingers; a flesh overlay that grows over the bones */
  var fleshM = new T.MeshStandardMaterial({ color: SINEW.clone(), roughness: .6, transparent: true, opacity: 0, depthWrite: true });
  var hands = [];
  function arm(side) {
    var sh = new T.Group(); sh.position.set(side * .2, .55, 0); chest.add(sh);
    sph(.035, bone, sh);
    var sleeve = new T.Mesh(new T.CylinderGeometry(.065, .055, .26, 10, 1, true), velvet); sleeve.position.y = -.12; sh.add(sleeve);
    cyl(.02, .016, .3, bone, sh, 0, -.15, 0);
    var el = new T.Group(); el.position.y = -.3; sh.add(el); sph(.025, bone, el);
    cyl(.012, .01, .27, bone, el, -.012, -.135, 0); cyl(.012, .01, .27, bone, el, .012, -.135, 0);
    var cuff = new T.Mesh(new T.TorusGeometry(.04, .016, 8, 14), velvet); cuff.rotation.x = Math.PI / 2; cuff.position.y = -.02; el.add(cuff);
    var fore = new T.Mesh(new T.CylinderGeometry(.042, .034, .25, 10), fleshM); fore.position.y = -.14; el.add(fore);
    var wr = new T.Group(); wr.position.y = -.27; el.add(wr);
    var palmB = new T.Mesh(new T.BoxGeometry(.07, .08, .02), bone); palmB.position.y = -.04; wr.add(palmB);
    var palmF = new T.Mesh(new T.BoxGeometry(.085, .09, .036), fleshM); palmF.position.y = -.045; wr.add(palmF);
    var fingers = [], fleshF = [];
    for (var f = 0; f < 5; f++) {
      var thumb = f === 0, fx = thumb ? side * -.045 : -.03 + (f - 1) * .02;
      var k1 = new T.Group(); k1.position.set(thumb ? fx : (side > 0 ? fx : -fx), thumb ? -.03 : -.085, 0); if (thumb) k1.rotation.z = side * -.6; wr.add(k1);
      var len = thumb ? .04 : .042 - Math.abs(f - 2.5) * .004;
      cyl(.006, .005, len, bone, k1, 0, -len / 2, 0);
      var ff = cyl(.011, .009, len, fleshM, k1, 0, -len / 2, 0); fleshF.push(ff);
      var k2 = new T.Group(); k2.position.y = -len; k1.add(k2); k2.rotation.x = .25;
      cyl(.005, .004, len * .85, bone, k2, 0, -len * .42, 0); fleshF.push(cyl(.01, .008, len * .85, fleshM, k2, 0, -len * .42, 0));
      fingers.push(k1);
    }
    var h = { sh: sh, el: el, wr: wr, sleeve: sleeve, fingers: fingers, flesh: [fore, palmF].concat(fleshF) };
    hands.push(h); return h;
  }
  var R = arm(1), L = arm(-1);
  /* legs */
  var legs = [];
  [-1, 1].forEach(function (side) {
    var hp = new T.Group(); hp.position.set(side * .1, 0, 0); pelvis.add(hp); sph(.035, bone, hp);
    cyl(.024, .018, .44, bone, hp, 0, -.22, 0);
    var kn = new T.Group(); kn.position.y = -.44; hp.add(kn); sph(.03, bone, kn);
    cyl(.016, .013, .42, bone, kn, -.01, -.21, 0); cyl(.01, .009, .42, bone, kn, .014, -.21, 0);
    var an = new T.Group(); an.position.y = -.43; kn.add(an);
    var foot = new T.Mesh(new T.BoxGeometry(.07, .03, .2), bone); foot.position.set(0, -.04, -.05); an.add(foot);
    legs.push({ hp: hp, kn: kn });
  });
  /* the hooded cloak (porch and dark foyer only): it drops when the light comes on */
  var cloakM = new T.MeshStandardMaterial({ color: 0x14101a, roughness: .95, transparent: true, opacity: 1, side: T.DoubleSide });
  var cloak = new T.Group(); root.add(cloak);
  var body = new T.Mesh(new T.CylinderGeometry(.2, .42, 1.5, 18, 1, true), cloakM); body.position.y = .82; cloak.add(body);
  var hood = new T.Mesh(new T.SphereGeometry(.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62), cloakM); hood.position.y = 1.69; hood.scale.set(1, 1.2, 1.1); cloak.add(hood);
  var face = new T.Mesh(new T.CircleGeometry(.1, 16), new T.MeshBasicMaterial({ color: 0x000000 })); face.position.set(0, 1.64, -.17); face.rotation.y = Math.PI; cloak.add(face);
  var cloakSleeve = new T.Mesh(new T.CylinderGeometry(.06, .1, .45, 12, 1, true), cloakM); cloakSleeve.position.y = -.2; R.el.add(cloakSleeve);   // the right sleeve rolls back at the cord
  /* the hooded lantern hangs from the left hand */
  var lantern = makeLantern(); L.wr.add(lantern.group); lantern.group.position.set(0, -.12, 0); lantern.group.visible = false;
  var api = {
    group: root, rig: rig, pelvis: pelvis, chest: chest, head: head, R: R, L: L, legs: legs, cloak: cloak, cloakM: cloakM, cloakSleeve: cloakSleeve, fleshM: fleshM, lantern: lantern,
    /* walk cycle and the poses the story needs: reach (0..1 right arm up to the cord), lantern (left arm holds it forward) */
    pose: function (ph, amp, o) {
      o = o || {}; var s = Math.sin(ph) * amp;
      legs[0].hp.rotation.x = s * .55; legs[1].hp.rotation.x = -s * .55; legs[0].kn.rotation.x = -Math.max(0, -Math.sin(ph)) * .7 * amp; legs[1].kn.rotation.x = -Math.max(0, Math.sin(ph)) * .7 * amp;
      rig.position.y = Math.abs(Math.cos(ph)) * .025 * amp;
      var rr = o.reach || 0;
      R.sh.rotation.x = -s * .45 * (1 - rr) + rr * 2.75; R.sh.rotation.z = .08 * (1 - rr); R.el.rotation.x = .25 * (1 - rr) + rr * .15;
      R.fingers.forEach(function (k, i) { k.rotation.x = rr > .5 && o.grip ? 1.1 : .15; });
      if (o.lantern) { L.sh.rotation.x = .55; L.sh.rotation.z = -.12; L.el.rotation.x = .55; }
      else { L.sh.rotation.x = s * .45; L.sh.rotation.z = -.08; L.el.rotation.x = .25; }
      if (o.palm) { R.sh.rotation.x = 1.25; R.el.rotation.x = .2; }                    // reaching forward to the palm plate
      head.rotation.y = o.look || 0;
    },
    /* the living hand: 0 bone · 1 sinew · 2 flesh · 3 skin · 4 human. Each stage is a visible step, not a blur. */
    setFlesh: function (stage, t) {
      var col = stage <= 1 ? SINEW : stage === 2 ? FLESH : SKIN, op = [0, .55, .8, .96, 1][stage], sc = [.4, .62, .85, 1, 1][stage];
      fleshM.color.copy(col); fleshM.opacity = op; fleshM.transparent = op < 1; fleshM.visible = stage > 0;
      fleshM.emissive.setHex(stage === 4 ? 0x2a1206 : 0x000000);
      hands.forEach(function (h) { h.flesh.forEach(function (m) { m.scale.set(sc, 1, sc); }); });
    }
  };
  api.setFlesh(0);
  return api;
};
function makeLantern() {
  var g = new T.Group(), brass = HH.world.mats.brass;
  var handle = new T.Mesh(new T.TorusGeometry(.06, .008, 6, 16, Math.PI), brass); handle.position.y = .0; g.add(handle);
  var top = new T.Mesh(new T.ConeGeometry(.08, .08, 12), brass); top.position.y = -.05; g.add(top);
  var glassM = new T.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffa040, emissiveIntensity: 0, transparent: true, opacity: .55, roughness: .1 });
  var glass = new T.Mesh(new T.CylinderGeometry(.06, .06, .14, 12), glassM); glass.position.y = -.16; g.add(glass);
  var flame = new T.Mesh(new T.SphereGeometry(.025, 8, 6), new T.MeshBasicMaterial({ color: 0xffd070 })); flame.position.y = -.16; flame.scale.y = 1.6; g.add(flame);
  var base = new T.Mesh(new T.CylinderGeometry(.075, .07, .03, 12), brass); base.position.y = -.245; g.add(base);
  /* the hood: a brass shell that slides down over the glass */
  var hoodM = new T.MeshStandardMaterial({ color: 0x4a3218, metalness: .8, roughness: .45, side: T.DoubleSide });
  var hood = new T.Mesh(new T.CylinderGeometry(.068, .068, .15, 14, 1, true), hoodM); hood.position.y = -.16; g.add(hood);
  var light = new T.PointLight(0xffb060, 0, 10, 1.7); light.position.y = -.16; g.add(light);
  return { group: g, hood: hood, glass: glassM, flame: flame, light: light };
}
/* the ghost staff: a sheet with a bellhop cap; a floor cone shows where it is looking; a ?/! above the cap shows suspicion */
HH.makeGhost = function (o) {
  o = o || {}; var g = new T.Group(), body = new T.Group(); g.add(body);
  var sheet = new T.MeshStandardMaterial({ color: o.color || 0xdff4ff, emissive: o.color || 0x9fd8ff, emissiveIntensity: .35, transparent: true, opacity: .78, roughness: .8, side: T.DoubleSide, depthWrite: false });
  var prof = []; for (var i = 0; i <= 12; i++) { var t = i / 12, y = 1.9 - t * 1.6; prof.push(new T.Vector2(Math.max(.02, Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) * (.24 + t * .14)), y)); }
  var b = new T.Mesh(new T.LatheGeometry(prof, 22), sheet); body.add(b);
  var hem = []; for (i = 0; i < 9; i++) { var tg = new T.Mesh(new T.ConeGeometry(.08, .22, 6), sheet); var a = i / 9 * Math.PI * 2; tg.position.set(Math.cos(a) * .34, .22, Math.sin(a) * .34); tg.rotation.x = Math.PI; body.add(tg); hem.push(tg); }
  var eyeM = new T.MeshBasicMaterial({ color: 0x06080c });
  [-.08, .08].forEach(function (x) { var e = new T.Mesh(new T.SphereGeometry(.04, 10, 8), eyeM); e.position.set(x, 1.62, -.22); e.scale.set(1, 1.4, .5); body.add(e); });
  var mouth = new T.Mesh(new T.SphereGeometry(.03, 8, 6), eyeM); mouth.position.set(0, 1.47, -.23); mouth.scale.set(1.4, .8, .5); body.add(mouth);
  var capM = new T.MeshStandardMaterial({ color: o.cap || 0x9a1424, roughness: .6 });
  var cap = new T.Mesh(new T.CylinderGeometry(.14, .15, .13, 16), capM); cap.position.y = 1.93; body.add(cap);
  var band = new T.Mesh(new T.CylinderGeometry(.152, .152, .03, 16), HH.world.mats.brass); band.position.y = 1.88; body.add(band);
  [-1, 1].forEach(function (s) { var arm = new T.Mesh(new T.CylinderGeometry(.05, .08, .5, 8), sheet); arm.position.set(s * .3, 1.2, -.05); arm.rotation.z = s * .5; body.add(arm); });
  /* vision cone on the floor */
  var cone = null;
  if (o.range) {
    var cm = new T.MeshBasicMaterial({ color: 0x9fffd0, transparent: true, opacity: .06, depthWrite: false, side: T.DoubleSide });
    cone = new T.Mesh(new T.CircleGeometry(o.range, 24, Math.PI / 2 - o.half, o.half * 2), cm); cone.rotation.x = -Math.PI / 2; cone.position.y = .03; g.add(cone);
  }
  /* suspicion mark */
  var mc = MH.cnv(128, 128), mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace;
  var mark = new T.Sprite(new T.SpriteMaterial({ map: mt, transparent: true, depthTest: false })); mark.position.y = 2.45; mark.scale.set(.6, .6, 1); mark.visible = false; g.add(mark);
  function drawMark(s) {
    var q = mc.getContext('2d'); q.clearRect(0, 0, 128, 128); mt.needsUpdate = true; if (s <= .02) return;
    q.lineWidth = 10; q.strokeStyle = 'rgba(0,0,0,.6)'; q.beginPath(); q.arc(64, 64, 52, 0, Math.PI * 2); q.stroke();
    q.strokeStyle = s < .6 ? '#ffd24a' : '#ff4a3a'; q.beginPath(); q.arc(64, 64, 52, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s); q.stroke();
    q.fillStyle = s < .6 ? '#ffd24a' : '#ff4a3a'; q.font = '700 70px Georgia,serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s < .6 ? '?' : '!', 64, 68); mt.needsUpdate = true;
  }
  return { group: g, body: body, sheet: sheet, hem: hem, cone: cone, mark: mark, drawMark: drawMark, lastMark: -1 };
};
})();
