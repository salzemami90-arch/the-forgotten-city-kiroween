/* mirror.js · planar mirrors with real geometry-driven reflections.
 * Each Planar renders the scene again from the camera reflected across its plane (oblique near-plane clipping), into a render target,
 * then shows that texture on the glass. The mirror-world pass sees extra layers that the player's own camera never sees:
 *   layer 1  "the past"  : an old doorway, torn curtain, a flat painting, the source half-bridge ...
 *   layer 2  the player's own body (first person has none, the glass does)
 *   layer 3  the delayed copy of the player used by the lagging mirror
 * Parallax and occlusion are therefore true 3D: they change with every step and every turn of the head. */
(function () {
'use strict';
var T = THREE, MH = window.MH;
var VS = [
  'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vUv2;',
  'void main(){ vUv = textureMatrix * vec4(position,1.0); vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
].join('\n');
var FS = [
  'uniform sampler2D tDiffuse; uniform sampler2D tDust; uniform vec3 tint; uniform float uTime; uniform float uPulse; uniform vec2 uHit; uniform float uAspect; uniform float uCool; uniform float uDim;',
  'varying vec4 vUv; varying vec2 vUv2;',
  'void main(){',
  '  vec2 uv = vUv.xy / vUv.w;',
  '  vec2 d = (vUv2 - uHit) * vec2(uAspect, 1.0); float r = length(d);',
  '  float rip = uPulse * sin(r * 34.0 - uTime * 13.0) * exp(-r * 2.6) * 0.014;',
  '  uv += normalize(d + 1e-4) * rip;',
  '  vec3 c = texture2D(tDiffuse, uv).rgb;',
  '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
  '  vec3 cool = mix(vec3(l), c, 0.7) * tint;',
  '  c = mix(c, cool, uCool);',
  '  vec2 q = (vUv2 - 0.5) * vec2(1.0, 1.0);',
  '  float vg = 1.0 - smoothstep(0.30, 0.78, length(q * vec2(0.9, 1.0)));',
  '  c *= mix(0.62, 1.0, vg) * uDim;',
  '  vec4 ds = texture2D(tDust, vUv2 * vec2(uAspect * 0.5, 1.0));',
  '  c += ds.rgb * ds.a * 0.42;',
  '  c += vec3(0.05, 0.07, 0.09) * (1.0 - vg);',
  '  gl_FragColor = vec4(c, 1.0);',
  '  #include <tonemapping_fragment>',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var _rp = new T.Vector3(), _cp = new T.Vector3(), _normal = new T.Vector3(), _view = new T.Vector3(), _look = new T.Vector3(), _target = new T.Vector3();
var _rot = new T.Matrix4(), _plane = new T.Plane(), _clip = new T.Vector4(), _q = new T.Vector4();

MH.Planar = function (o) {
  this.id = o.id; this.w = o.w; this.h = o.h; this.layers = o.layers || [0, 1, 2]; this.priority = o.priority || 1;
  this.size = o.size || 512; this.age = 1e9; this.visibleNow = false; this.pulse = 0; this.hit = new T.Vector2(.5, .5);
  var type = (MH.rtType !== undefined) ? MH.rtType : T.UnsignedByteType;
  this.rt = new T.WebGLRenderTarget(Math.round(this.size * 1.6), this.size, { type: type, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
  this.rt.texture.colorSpace = T.NoColorSpace;
  this.dust = MH.tex(MH.paint.dust(o.seed || 21), 1, 1, false);
  this.mat = new T.ShaderMaterial({
    uniforms: { tDiffuse: { value: this.rt.texture }, tDust: { value: this.dust }, tint: { value: new T.Color(o.tint || 0xa9c8ff) }, textureMatrix: { value: new T.Matrix4() }, uTime: { value: 0 }, uPulse: { value: 0 }, uHit: { value: this.hit }, uAspect: { value: this.w / this.h }, uCool: { value: o.cool == null ? .62 : o.cool }, uDim: { value: 1 } },
    vertexShader: VS, fragmentShader: FS
  });
  this.fallback = new T.MeshStandardMaterial({ color: 0x1b2430, metalness: .9, roughness: .12 });
  this.mesh = new T.Mesh(new T.PlaneGeometry(this.w, this.h), this.mat);
  this.mesh.userData.planar = this; this.mesh.frustumCulled = true;
  this.vc = new T.PerspectiveCamera(); this.vc.layers.mask = 0; this.layers.forEach(function (l) { this.vc.layers.enable(l); }, this);
};
MH.Planar.prototype.bump = function (u, v) { this.hit.set(u, v); this.pulse = 1; };
MH.Planar.prototype.tick = function (dt, time) { this.mat.uniforms.uTime.value = time; this.pulse = Math.max(0, this.pulse - dt * 1.3); this.mat.uniforms.uPulse.value = this.pulse; };
/* returns false if the camera is behind the glass */
MH.Planar.prototype.update = function (renderer, scene, camera) {
  var mesh = this.mesh, vc = this.vc, tm = this.mat.uniforms.textureMatrix.value;
  mesh.updateMatrixWorld();
  _rp.setFromMatrixPosition(mesh.matrixWorld); _cp.setFromMatrixPosition(camera.matrixWorld);
  _rot.extractRotation(mesh.matrixWorld); _normal.set(0, 0, 1).applyMatrix4(_rot);
  _view.subVectors(_rp, _cp);
  if (_view.dot(_normal) > 0) return false;
  _view.reflect(_normal).negate(); _view.add(_rp);
  _rot.extractRotation(camera.matrixWorld);
  _look.set(0, 0, -1).applyMatrix4(_rot).add(_cp);
  _target.subVectors(_rp, _look); _target.reflect(_normal).negate(); _target.add(_rp);
  vc.position.copy(_view); vc.up.set(0, 1, 0).applyMatrix4(_rot).reflect(_normal); vc.lookAt(_target);
  vc.far = camera.far; vc.near = camera.near; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
  tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  tm.multiply(vc.projectionMatrix); tm.multiply(vc.matrixWorldInverse); tm.multiply(mesh.matrixWorld);
  _plane.setFromNormalAndCoplanarPoint(_normal, _rp); _plane.applyMatrix4(vc.matrixWorldInverse);
  _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
  var pm = vc.projectionMatrix;
  _q.x = (Math.sign(_clip.x) + pm.elements[8]) / pm.elements[0]; _q.y = (Math.sign(_clip.y) + pm.elements[9]) / pm.elements[5]; _q.z = -1; _q.w = (1 + pm.elements[10]) / pm.elements[14];
  _clip.multiplyScalar(2 / _clip.dot(_q));
  pm.elements[2] = _clip.x; pm.elements[6] = _clip.y; pm.elements[10] = _clip.z + 1 - .003; pm.elements[14] = _clip.w;
  var cur = renderer.getRenderTarget();
  mesh.visible = false;
  renderer.setRenderTarget(this.rt); renderer.state.buffers.depth.setMask(true);
  renderer.render(scene, vc);
  renderer.setRenderTarget(cur); mesh.visible = true; this.age = 0;
  return true;
};
})();
