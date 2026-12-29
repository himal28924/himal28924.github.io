// Each memory turns into its project while the camera glides across. Everything is driven by k, 0 at the memory and
// 1 at the project, so scrolling back plays it backwards.
import * as THREE from 'three';
import { Part, M, rbox, lathe, decal } from './kit.js';
import * as snd from './audio.js';

const PI = Math.PI; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const Q = () => new THREE.Quaternion();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const mix = (a, b, k) => a + (b - a) * k; const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }; const seg = (k, a, b) => smooth((k - a) / (b - a));
const t1 = V(); const t2 = V(); const t3 = V(); const q1 = Q(); const q2 = Q(); const eu = new THREE.Euler();
/** calls fn once each time k passes a mark on the way up */
class Cue { constructor() { this.p = 0; } on(k, at, fn) { if (this.p < at && k >= at && k - this.p < 0.4) fn(); } end(k) { this.p = k; } }

// ---------- the snapped window folds into the network card ----------
export class WindowToCard {
  constructor(scene, lap, nic) {
    this.lap = lap; this.nic = nic; this.cue = new Cue(); const g = new THREE.PlaneGeometry(1, 1, 24, 1);
    this.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tA: { value: lap.screen.uniforms.tB.value }, tB: { value: null }, uS: { value: new THREE.Vector2(1, 1) }, uF: { value: 0 }, uM: { value: 0 }, uG: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vP; uniform vec2 uS; uniform float uF; void main(){ vUv = uv; float t = uv.x * 6.; float w = uS.x / 6.; float z = 1. - abs(mod(t, 2.) - 1.); vec3 p = vec3((t - 3.) * w * cos(uF), position.y * uS.y, (z - .5) * w * sin(uF)); vec4 v = modelViewMatrix * vec4(p, 1.); vP = v.xyz; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform sampler2D tA, tB; uniform float uM, uG, uF; varying vec2 vUv; varying vec3 vP;
        void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float li = mix(1., .35 + .8 * max(0., dot(n, normalize(vec3(-.45, .5, .75)))) + .25 * max(0., dot(n, vec3(.9, .1, .3))), min(1., uF * 2.));
          float d = uM * 1.3 - .15 - (vUv.x * .8 + vUv.y * .2); float m = smoothstep(-.02, .02, d); vec4 b = texture2D(tB, vUv); vec3 a = texture2D(tA, vUv).rgb * 1.15; if (m > .5 && b.a < .3) discard;
          vec2 q = abs(fract(vUv * vec2(33., 18.)) - .5); float grid = smoothstep(.44, .5, max(q.x, q.y)); vec3 c = mix(a, b.rgb, m) * li; float e = exp(-abs(d) * 26.); c += (vec3(.35, .75, 1.3) * e * (.6 + grid * 3.) + vec3(.2, .5, 1.) * exp(-abs(d) * 160.) * 5.) * uG; gl_FragColor = vec4(c, 1.); }` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  /** a straight-on picture of the real card, so the paper can become it without a jump */
  snap(renderer, scene, P, q, top) {
    const rt = new THREE.WebGLRenderTarget(1024, 560, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const cam = new THREE.OrthographicCamera(-1.1, 1.1, 0.6, -0.6, 0.2, 1.16); cam.position.set(0, 0, 1.1).applyQuaternion(q).add(P); cam.quaternion.copy(q); cam.updateMatrixWorld(); this.top = top;
    const f = scene.fog; scene.fog = null; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.setClearColor(0, 1); scene.fog = f; this.m.uniforms.tB.value = rt.texture;
  }
  update(k, P, q, fx) {
    const u = this.m.uniforms; const on = k > 0.03 && k < 0.8; this.mesh.visible = on; if (k > 0.03) this.lap.screen.uniforms.uR.value.x = -3; // the window has left the screen
    const s = this.lap.scr; s.updateWorldMatrix(true, false); t1.set(-0.585, 0.044, 0.03); s.localToWorld(t1); q1.setFromRotationMatrix(s.matrixWorld);
    const e = seg(k, 0.03, 0.78); t2.set(0, 0, this.top || 0.03).applyQuaternion(q).add(P); this.mesh.position.lerpVectors(t1, t2, e); this.mesh.position.z += Math.sin(e * PI) * 1.0; q2.setFromEuler(eu.set(0, Math.sin(e * PI) * 0.55, Math.sin(e * PI) * -0.22)); this.mesh.quaternion.slerpQuaternions(q1, q, e).multiply(q2);
    u.uS.value.set(mix(1.17, 2.2, seg(k, 0.35, 0.72)), mix(1.37, 1.2, seg(k, 0.2, 0.6))); u.uF.value = 1.22 * seg(k, 0.1, 0.36) * (1 - seg(k, 0.44, 0.76)); u.uM.value = clamp((k - 0.26) / 0.44); u.uG.value = seg(k, 0.2, 0.3) * (1 - seg(k, 0.66, 0.78));
    const n = this.nic; n.obj.visible = k <= 0.03 || k > 0.785; n.off = !n.obj.visible; n.obj.scale.set(1, 1, k <= 0.03 ? 1 : Math.max(0.03, seg(k, 0.785, 0.97))); // chips and pins rise out of the flat board
    this.cue.on(k, 0.12, () => snd.paper(0.6)); this.cue.on(k, 0.34, () => snd.paper(0.9)); this.cue.on(k, 0.8, () => { snd.click(); snd.hit('board', 0.4, 0.4); fx(t2, 1.4); }); this.cue.end(k);
  }
}

// ---------- the posted photo is wrapped, signed, and carried by Hulaki ----------
export class PhotoToPackage {
  constructor(scene, post, hul) {
    this.post = post; this.hul = hul; this.cue = new Cue(); const w = 0.78; const h = 0.57; const d = 0.56; this.d = d; const g = this.g = new THREE.Group(); const box = this.box = new THREE.Group(); g.add(box); scene.add(g); g.visible = false;
    const kraft = M.paint.clone(); kraft.userData = M.paint.userData; kraft.onBeforeCompile = M.paint.onBeforeCompile; kraft.customProgramCacheKey = M.paint.customProgramCacheKey; kraft.transparent = false; const col = 0xb98548;
    const flap = (W, H, px, py) => { const q = new Part('f'); q.add(kraft, rbox(W, H, 0.014, 0.005, 1), { p: [px, py, 0], c: col }); const m = q.build(); m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };
    // front with the photo on it, four sides on hinges, the back hinged to the top
    box.add(flap(w, h, 0, 0)); const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), post.fm.clone()); face.position.z = 0.0085; box.add(face); this.face = face; face.material.transparent = true;
    this.fl = [[d, h, -d / 2, 0, -w / 2, 0, 'y', -1], [d, h, d / 2, 0, w / 2, 0, 'y', 1], [w, d, 0, -d / 2, 0, -h / 2, 'x', 1], [w, d, 0, d / 2, 0, h / 2, 'x', -1]].map(([W, H, px, py, hx, hy, ax, s]) => { const p = new THREE.Group(); p.position.set(hx, hy, 0); p.add(flap(W, H, px, py)); box.add(p); return { p, ax, s }; });
    this.back = new THREE.Group(); this.back.position.y = d; this.back.add(flap(w, h, 0, h / 2)); this.fl[3].p.add(this.back);
    // string and the red wax seal
    const S = new Part('s'); S.add(M.rubber, rbox(w + 0.03, 0.026, d + 0.03, 0.008), { p: [0, 0, -d / 2], c: 0xe6d9bc }); S.add(M.rubber, rbox(0.026, h + 0.03, d + 0.03, 0.008), { p: [0, 0, -d / 2], c: 0xe6d9bc }); this.str = S.build(); box.add(this.str);
    const W = new Part('w'); W.add(M.gloss, lathe([[0, 0.05], [0.07, 0.05], [0.082, 0.062], [0.1, 0.055], [0.122, 0.03], [0.128, 0]], 40, false), { r: [PI / 2, 0, 0], c: 0xb0180c }); this.seal = W.build(); this.seal.add(decal(0.13, 0.13, 900, (c, a) => { c.strokeStyle = '#5c0a05'; c.lineWidth = a * 0.11; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a * 0.24, a * 0.54); c.lineTo(a * 0.43, a * 0.72); c.lineTo(a * 0.77, a * 0.3); c.stroke(); }, { p: [0, 0, 0.0505] })); this.seal.position.z = 0.016; box.add(this.seal);
    this.tag = decal(0.3, 0.1, 700, (c, a, b) => { c.fillStyle = '#2b1a0c'; c.font = `800 ${b * 0.62}px Archivo, Arial`; c.fillText('SIGNED', 0, b * 0.75); }, { p: [0.23, -0.2, 0.0095] }); box.add(this.tag);
  }
  update(k, fx) {
    const on = k > 0.04 && k < 0.985; this.g.visible = on; this.hul.pack.visible = k >= 0.985; const pk = this.post.photo; if (k > 0.04) pk.visible = false; this.post.trail.visible = this.post.trail.visible && k < 0.1; if (on) {
      const o = this.post.obj; t1.set(0, 0.28, 0.42).applyQuaternion(o.quaternion).add(o.position); const p = this.hul.pack; p.updateWorldMatrix(true, false); t2.setFromMatrixPosition(p.matrixWorld); q1.setFromRotationMatrix(p.matrixWorld);
      const e = seg(k, 0.12, 0.96); this.g.position.lerpVectors(t1, t2, e); const b = Math.sin(seg(k, 0.05, 0.98) * PI); this.g.position.z += b * 1.15; this.g.position.y += b * 0.25; q2.setFromEuler(eu.set(b * 0.38, b * -0.62, 0)); this.g.quaternion.slerpQuaternions(o.quaternion, q1, seg(k, 0.7, 0.96)).multiply(q2);
      const land = seg(k, 0.72, 0.965); const sc = mix(mix(0.74, 1.05, seg(k, 0.05, 0.25)), 0.167, land); this.g.scale.set(sc, sc * mix(0.06, 1, seg(k, 0.04, 0.14)), sc);
      const out = seg(k, 0.16, 0.32); const f = seg(k, 0.32, 0.54); for (const q of this.fl) { q.p.visible = out > 0.01; q.p.scale.setScalar(Math.max(0.01, out)); q.p.rotation[q.ax] = q.s * f * PI / 2; } this.back.rotation.x = -seg(k, 0.42, 0.58) * PI / 2; this.box.position.z = this.d / 2 * f;
      this.face.material.opacity = 1 - seg(k, 0.5, 0.6); this.face.visible = k < 0.6; const st = seg(k, 0.56, 0.63); this.str.visible = st > 0.01; this.str.scale.set(st, st, 1); const sl = seg(k, 0.64, 0.7); this.seal.visible = sl > 0.01; this.seal.scale.setScalar(Math.max(0.01, sl * (1 + 1.6 * (1 - sl)))); this.tag.visible = k > 0.69;
      this.cue.on(k, 0.08, () => snd.paper(0.6)); this.cue.on(k, 0.36, () => snd.hit('board', 0.35, 0.4)); this.cue.on(k, 0.48, () => snd.hit('board', 0.45, 0.3)); this.cue.on(k, 0.7, () => { snd.thunk(); fx(this.g.position, 1.6); }); }
    this.cue.on(k, 0.985, () => snd.hit('plastic', 0.4, 0.15)); this.cue.end(k);
  }
}

// ---------- the shared phones line up and lock into the chip ----------
const CELL = [[-1, 1], [-1, 0], [-1, -1], [1, 1], [1, 0], [1, -1], [0, 1], [0, -1]];
export class PhonesToChip {
  constructor(scene, ph, lock, body) {
    this.body = body; this.ph = ph; this.lock = lock; this.cue = new Cue(); this.base = ph.pals.map((p) => ({ q: p.g.quaternion.clone(), x: p.g.position.x, z: p.g.position.z })); this.moved = false;
    const g = this.extra = ph.pals[4].g.clone(); g.visible = false; scene.add(g); this.c = V(); this.cq = Q();
  }
  update(k, A, qa, B, qb, fx) {
    const go = k > 0.02 && k < 0.86; const inv = q2.copy(this.ph.obj.quaternion).invert(); const e = seg(k, 0.05, 0.72); this.c.lerpVectors(A, B, e); this.c.z += Math.sin(e * PI) * 0.7; this.cq.slerpQuaternions(qa, qb, e);
    if (!go && this.moved) { this.moved = false; this.ph.pals.forEach((p, i) => { const b = this.base[i]; p.g.position.set(b.x, p.y, b.z); p.g.quaternion.copy(b.q); p.g.scale.setScalar(0.4); p.g.visible = k < 0.5; }); this.extra.visible = false; }
    { const b = this.body; const d = seg(k, 0.06, 0.5); if (d > 0) { b.pos.copy(b.home); b.pos.x -= d * 1.6; b.pos.y -= d * d * 4; b.vel.set(0, 0, 0); b.ang.set(0, 0, 0); b.q.copy(b.homeQ); b.sync(); b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.q); this.away = true; } else if (this.away) { this.away = false; b.pos.copy(b.home); b.sync(); } } // Dad's phone drops out of the way
    if (go) { this.moved = true; const close = seg(k, 0.4, 0.6); const sink = seg(k, 0.6, 0.84); const r = mix(1.0, 0.5, close); const turn = (1 - seg(k, 0.1, 0.58)) * 1.5;
      for (let i = 0; i < 8; i++) { const p = i < 7 ? this.ph.pals[i] : null; const o = p ? p.g : this.extra; const b = p ? this.base[i] : null; o.visible = true; const f = seg(k, 0.03 + i * 0.018, 0.4 + i * 0.012); const [x, y] = CELL[i]; const ca = Math.cos(turn * f); const sa = Math.sin(turn * f);
        t1.set((x * ca - y * sa) * r, (x * sa + y * ca) * r, mix(0.35, -0.12, sink)).multiplyScalar(1).applyQuaternion(this.cq).add(this.c); t3.set(b ? b.x : 0, b ? p.y : 0.2, b ? b.z : -0.5).applyQuaternion(this.ph.obj.quaternion).add(this.ph.obj.position); t1.lerpVectors(t3, t1, f); t1.z += Math.sin(f * PI) * 0.3;
        const s = mix(0.4, mix(0.3, 0.215, close), f) * mix(1, 0.35, sink) * (b ? 1 : f + 0.001); q1.copy(qa); if (b) q1.multiply(b.q); q1.slerp(this.cq, f);
        if (p) { o.position.copy(t1).sub(this.ph.obj.position).applyQuaternion(inv); o.quaternion.copy(inv).multiply(q1); const L = 0.35 + 0.9 * f + 2 * Math.exp(-Math.pow((k - 0.6) * 22, 2)); p.m.color.setScalar(Math.max(p.on, L)); } else { o.position.copy(t1); o.quaternion.copy(q1); } o.scale.setScalar(s); } }
    const l = this.lock; const sh = k > 0.56; l.obj.visible = sh; l.off = !sh; if (k < 0.995) { const s = seg(k, 0.56, 0.84); l.pos.copy(this.c); l.vel.set(0, 0, 0); l.ang.set(0, 0, 0); l.q.copy(this.cq).multiply(q1.setFromEuler(eu.set(0, 0, (1 - s) * -1.57))); l.obj.scale.setScalar(Math.max(0.05, s)); l.obj.position.copy(l.pos); l.obj.quaternion.copy(l.q); l.sync(); this.free = false; } else if (!this.free) { this.free = true; l.pos.copy(l.home); l.q.copy(l.homeQ); l.vel.set(0, 0, 0); l.sync(); } else l.obj.scale.setScalar(1);
    this.cue.on(k, 0.06, () => snd.key(2)); this.cue.on(k, 0.3, () => snd.key(4)); this.cue.on(k, 0.58, () => { snd.click(); snd.hit('metal', 0.7, 0.5); fx(this.c, 2.4); }); this.cue.on(k, 0.82, () => snd.hit('metal', 0.6, 0.3)); this.cue.end(k);
  }
}

// ---------- the yard's road spreads into the streets of the clinic city ----------
const FAR = 50;
/** cuts a group along planes; materials the scene animates (own) are cut in place, shared ones are copied first */
function cut(group, planes, both, own) {
  const map = new Map(); group.traverse((o) => { if (!o.isMesh || o.material.isShaderMaterial) return; const m = o.material; if (!map.has(m)) { let c = m; if (!own.has(m)) { c = m.clone(); if (m.userData.g) c.userData = { g: m.userData.g }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } c.clippingPlanes = planes; c.clipIntersection = both; map.set(m, c); } o.material = map.get(m); });
}
export class YardToCity {
  constructor(scene, yardB, yardS, city) {
    this.yard = yardB; this.city = city; this.cue = new Cue(); const pl = () => new THREE.Plane(V(0, 1, 0), FAR); this.out = [pl(), pl()]; this.in = [pl(), pl()];
    cut(yardB.obj, this.out, true, new Set([yardS.lm, yardS.gm, yardS.km])); cut(city.obj, this.in, false, new Set([city.btn.material, ...city.sites.flatMap((s) => [s.wm, s.cm, s.gm])]));
    const m = this.lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uI: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uI; void main(){ float d = abs(vUv.y - .5) * 2.; float e = smoothstep(0., .03, vUv.x) * smoothstep(1., .97, vUv.x); gl_FragColor = vec4(vec3(1., .72, .32) * (exp(-d * 34.) * 5. + exp(-d * 5.) * .5 * (1. - d)) * e * uI, 1.); }' });
    this.ln = [0, 1].map(() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 0.42), m); q.visible = false; scene.add(q); return q; });
  }
  update(k, YP, YQ, CP, CQ, live) {
    const c = this.city; const y0 = -0.75; const d = 2.05 * seg(k, 0.12, 0.72); const n = t1.set(0, 1, 0).applyQuaternion(YQ); const c0 = n.dot(YP);
    this.yard.obj.scale.z = Math.max(0.05, 1 - 0.95 * seg(k, 0.02, 0.42)); if (k <= 0) { this.out[0].constant = this.out[1].constant = FAR; } else { this.out[0].normal.copy(n); this.out[0].constant = -(c0 + y0 + d); this.out[1].normal.copy(n).negate(); this.out[1].constant = c0 + y0 - d; }
    if (k >= 1) { this.in[0].constant = this.in[1].constant = FAR; } else { this.in[0].normal.copy(n); this.in[0].constant = -(c0 + y0 - d); this.in[1].normal.copy(n).negate(); this.in[1].constant = c0 + y0 + d; }
    if (live) { c.obj.position.copy(CP); c.obj.quaternion.copy(CQ); c.obj.scale.z = Math.max(0.03, seg(k, 0.42, 0.94)); } else c.obj.scale.z = 1; c.rm.uniforms.uI.value = seg(k, 0.6, 0.95);
    const on = k > 0.11 && k < 0.73; this.ln.forEach((q, i) => { const y = y0 + (i ? -d : d); q.visible = on && y < 1.28 && y > -1.2; q.position.set(0, y, 0.085).applyQuaternion(YQ).add(YP); q.quaternion.copy(YQ); }); this.lm.uniforms.uI.value = seg(k, 0.1, 0.2) * (1 - seg(k, 0.6, 0.73));
    this.cue.on(k, 0.12, () => snd.powerUp()); this.cue.on(k, 0.5, () => snd.hit('heavy', 0.4, 0.6)); this.cue.on(k, 0.92, () => snd.hit('board', 0.5, 0.6)); this.cue.end(k);
  }
}
