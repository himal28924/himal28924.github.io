// Light building blocks for the walkable worlds: flat-shaded colours, merged meshes, the walking figure, signs, portals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const UP = new THREE.Vector3(0, 1, 0);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ease = (dt, k) => 1 - Math.exp(-dt * k);
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** repeatable random numbers */
export function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + f() * (b - a); f.pick = (l) => l[Math.floor(f() * l.length)]; return f; }

// ---------- materials ----------
const steps = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; t.userData.shared = true; return t; })();
const share = (m) => { m.userData.shared = true; return m; };
/** cel-shaded and matt, coloured per vertex: the default for everything a Batch makes */
export const toonV = share(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }));
export const mattV = share(new THREE.MeshLambertMaterial({ vertexColors: true }));
/** a cel-shaded material of one colour */
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...o });
/** ignores light: screens, lamps, glowing things. k > 1 is brighter than white */
export const glow = (color, k = 1, o = {}) => { const m = new THREE.MeshBasicMaterial({ ...o }); m.color.set(color).multiplyScalar(k); return m; };

// ---------- shapes ----------
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.04, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (r1, r2, h, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
export const ring = (R, r, a = 10, b = 32) => new THREE.TorusGeometry(R, r, a, b);
export const tube = (pts, r = 0.03, seg = 32, rad = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad);

const _m = new THREE.Matrix4(); const _q = new THREE.Quaternion(); const _e = new THREE.Euler(); const _p = v3(); const _s = v3(); const _c = new THREE.Color();
/** collects shapes and turns them into one mesh, so a whole building costs one draw call */
export class Batch {
  constructor() { this.list = []; }
  /** o: p position, r rotation, s scale (number or [x, y, z]), c colour */
  add(geo, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count; const col = new Float32Array(n * 3); _c.set(o.c === undefined ? 0xffffff : o.c); for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.morphAttributes = {}; g.clearGroups();
    _p.set(...(o.p || [0, 0, 0])); _q.setFromEuler(_e.set(...(o.r || [0, 0, 0]))); if (typeof o.s === 'number') _s.setScalar(o.s); else _s.set(...(o.s || [1, 1, 1])); g.applyMatrix4(_m.compose(_p, _q, _s)); this.list.push(g); return this;
  }
  build(o = {}) { const m = new THREE.Mesh(mergeGeometries(this.list, false), o.material || toonV); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; this.list = []; return m; }
}
/** a dark outline round a mesh, as in a drawing. Doubles the triangles, so only for things you play with */
export function outline(mesh, w = 0.02, color = 0x16181d) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new THREE.Color(color) } }, vertexShader: 'uniform float w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * w, 1.); }', fragmentShader: 'uniform vec3 c;\nvoid main(){\n gl_FragColor = vec4(c, 1.);\n #include <colorspace_fragment>\n}' });
  const q = new THREE.Mesh(mesh.geometry, m); mesh.add(q); return mesh;
}

// ---------- drawn pictures and words ----------
/** a canvas picture as a texture. draw(g, w, h). Call tex.redraw() after changing what draw reads */
export function picture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; return t; }
export const FONT = "Archivo, 'Segoe UI', sans-serif"; export const MONO = "'JetBrains Mono', Consolas, monospace";
/** a flat panel showing a drawn picture, lit or glowing */
export function panel(w, h, px, draw, o = {}) { const t = picture(Math.round(w * px), Math.round(h * px), draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lit ? new THREE.MeshLambertMaterial({ map: t, transparent: !!o.clear }) : new THREE.MeshBasicMaterial({ map: t, transparent: !!o.clear, toneMapped: false })); m.redraw = t.redraw; return m; }
/** words that always face the camera */
export function label(text, o = {}) {
  const px = 44; const c = document.createElement('canvas'); let g = c.getContext('2d'); g.font = `600 ${px}px ${FONT}`; const w = Math.ceil(g.measureText(text).width) + 44; const h = px + 32; c.width = w; c.height = h; g = c.getContext('2d'); if (o.back !== null) { g.fillStyle = o.back || 'rgba(12,16,22,.86)'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill(); } g.font = `600 ${px}px ${FONT}`; g.fillStyle = o.color || '#fff'; g.textBaseline = 'middle'; g.fillText(text, 22, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); const k = (o.size || 0.42) / h; s.scale.set(w * k, h * k, 1); s.renderOrder = 8; return s;
}
/** the ring on the floor and the floating name that mark a stop */
export function sign(name, color) {
  const group = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }); const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48).rotateX(-Math.PI / 2), m); r.position.y = 0.03; const l = label(name); l.position.y = 2.75; group.add(r, l); let k = 1;
  return { group, update(dt, t, active, seen) { k += ((active ? 0 : 1) - k) * ease(dt, 6); r.scale.setScalar(1 + 0.07 * Math.sin(t * 2.4)); m.opacity = k * (seen ? 0.35 : 0.95); l.material.opacity = k; l.position.y = 2.75 + 0.06 * Math.sin(t * 1.7); group.visible = k > 0.02; } };
}

// ---------- the walking figure ----------
/** a small cel-shaded Himal. look: { top, trousers, shoes, coat (true: a winter coat), pack (true: a backpack), beard (false: none) } */
export function himal(look = {}) {
  const c = { skin: 0xb97a50, hair: 0x2a1f19, top: 0x2f5fa8, trousers: 0x2b2f3a, shoes: 0xf2f2ee, ...look }; const group = new THREE.Group(); const body = new THREE.Group(); group.add(body);
  const b = new Batch(); b.add(rbox(0.5, 0.58, 0.3, 0.12, 3), { p: [0, 1.02, 0], c: c.top }).add(rbox(0.44, 0.16, 0.27, 0.06), { p: [0, 0.74, 0], c: c.trousers }).add(cyl(0.09, 0.1, 0.12, 12), { p: [0, 1.34, 0], c: c.skin });
  if (c.coat) b.add(rbox(0.58, 0.52, 0.38, 0.14, 3), { p: [0, 0.98, 0], c: c.top }).add(ring(0.16, 0.07, 8, 18), { p: [0, 1.33, 0], r: [Math.PI / 2, 0, 0], c: 0xe8dcc6 }); if (c.pack) b.add(rbox(0.38, 0.46, 0.18, 0.07), { p: [0, 1.05, -0.24], c: c.pack === true ? 0xc8502c : c.pack });
  body.add(b.build()); const head = new THREE.Group(); head.position.y = 1.36; body.add(head); const h = new Batch();
  h.add(ball(0.25, 20, 14), { p: [0, 0.25, 0], s: [0.94, 1.08, 0.96], c: c.skin }).add(ball(0.262, 18, 12), { p: [0, 0.36, -0.045], s: [0.99, 0.82, 0.97], c: c.hair }).add(ball(0.2, 16, 10), { p: [-0.02, 0.47, 0.055], s: [1.08, 0.62, 0.95], r: [-0.18, 0, 0.1], c: c.hair }).add(ball(0.12, 12, 8), { p: [-0.09, 0.485, 0.15], s: [1.15, 0.62, 0.8], r: [0, 0, 0.2], c: c.hair }).add(ball(0.1, 12, 8), { p: [0.09, 0.47, 0.16], s: [1.15, 0.6, 0.8], r: [0, 0, -0.1], c: c.hair })
    .add(ball(0.2, 16, 10), { p: [0, 0.105, 0.045], s: [0.98, 0.52, 0.98], c: c.beard === false ? c.skin : 0x2a1e18 }).add(rbox(0.13, 0.028, 0.03, 0.012), { p: [0, 0.128, 0.238], c: 0x9c5a44 }).add(ball(0.035, 10, 8), { p: [0, 0.225, 0.245], c: 0xa96c45 });
  for (const s of [-1, 1]) h.add(ball(0.05, 10, 8), { p: [s * 0.24, 0.23, 0], s: [0.6, 1, 0.8], c: c.skin }).add(ball(0.032, 10, 8), { p: [s * 0.088, 0.285, 0.214], s: [0.8, 1.25, 0.5], c: 0x14100e }).add(rbox(0.095, 0.026, 0.03, 0.01), { p: [s * 0.09, 0.355, 0.218], r: [0, 0, s * -0.08], c: c.hair });
  head.add(h.build()); const limbs = [];
  for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(s * 0.115, 0.7, 0); leg.add(new Batch().add(cyl(0.095, 0.085, 0.6, 12), { p: [0, -0.3, 0], c: c.trousers }).add(rbox(0.17, 0.11, 0.3, 0.05), { p: [0, -0.64, 0.05], c: c.shoes }).build()); const arm = new THREE.Group(); arm.position.set(s * 0.3, 1.24, 0); arm.add(new Batch().add(ball(0.082, 12, 8), { c: c.top }).add(cyl(0.078, 0.062, 0.48, 12), { p: [s * 0.025, -0.23, 0], r: [0, 0, s * 0.09], c: c.top }).add(ball(0.072, 10, 8), { p: [s * 0.05, -0.5, 0], c: c.skin }).build()); body.add(leg, arm); limbs.push({ s, leg, arm }); }
  const me = { group, body, head, limbs, pos: group.position, face: Math.PI, turn: Math.PI, ph: 0, k: 0, idle: 0, arms: null,
    /** arms: set me.arms = [leftX, rightX] in radians to pose them, null to let them swing */
    update(dt, speed) { me.k += ((speed > 0 ? 1 : 0) - me.k) * ease(dt, 10); me.ph += dt * (speed > 0 ? 4 + speed * 1.45 : 0); me.idle += dt; let d = me.face - me.turn; d = Math.atan2(Math.sin(d), Math.cos(d)); me.turn += d * ease(dt, 11); group.rotation.y = me.turn; const w = Math.sin(me.ph); for (const l of limbs) { l.leg.rotation.x = w * l.s * 0.75 * me.k; const p = me.arms ? me.arms[l.s < 0 ? 0 : 1] : -w * l.s * 0.65 * me.k; l.arm.rotation.x += (p - l.arm.rotation.x) * (me.arms ? ease(dt, 14) : 1); } body.position.y = Math.abs(Math.cos(me.ph)) * 0.05 * me.k + Math.sin(me.idle * 2) * 0.006; head.rotation.x = Math.sin(me.idle * 1.3) * 0.02; } };
  return me;
}

// ---------- portals ----------
const PFS = `uniform vec3 a, b; uniform float t, n; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){ vec2 q = (vUv - .5) * 2.; float r = length(q); if (r > 1.) discard; float z = .5 / (r + .12) + t * .9; float an = atan(q.y, q.x) + sin(z) * .5; float w = vn(vec2(cos(an), sin(an)) * 1.8 + z * vec2(2., .7)); vec3 c = mix(b, a, w * .8 + .12); c += a * smoothstep(.72, 1., r) * (.8 + n); c = mix(c, vec3(1.), smoothstep(.4, 0., r) * (.35 + .4 * n)); gl_FragColor = vec4(c, 1.); #X }`.replace('#X', '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n');
/** a standing ring of shards with a moving picture inside. near: 0..1, how close the visitor is */
export function portal(kind, tint, text) {
  const group = new THREE.Group(); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { a: { value: new THREE.Color(tint[0]) }, b: { value: new THREE.Color(tint[1]) }, t: { value: 0 }, n: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: PFS });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.28, 48), m); disc.scale.y = 1.12; disc.position.y = 1.55; group.add(disc); const r = rng(kind.length * 77 + 5); const N = 26; const g = new THREE.OctahedronGeometry(0.2, 0).scale(0.55, 1.25, 0.4); const sh = new THREE.InstancedMesh(g, toon(tint[0], { emissive: tint[0], emissiveIntensity: 0.35 }), N); sh.castShadow = true; sh.frustumCulled = false; group.add(sh);
  const bits = Array.from({ length: N }, (_, i) => ({ a: (i / N) * Math.PI * 2, k: r.range(0.6, 1.35), o: r.range(1.3, 1.52), z: r.range(-0.14, 0.14), p: r() * 6, tw: r.range(-0.5, 0.5) })); const l = label(text || ''); l.position.y = 3.55; if (text) group.add(l); const o = new THREE.Object3D(); let near = 0;
  return { group, near: 0, update(dt, t) { near += (this.near - near) * ease(dt, 5); m.uniforms.t.value += dt * (0.5 + near * 1.6); m.uniforms.n.value = near; bits.forEach((b, i) => { const R = b.o + Math.sin(t * 1.3 + b.p) * 0.05 + near * 0.16; const an = b.a + t * (0.12 + near * 0.35); o.position.set(Math.cos(an) * R, 1.55 + Math.sin(an) * R * 1.12, b.z); o.rotation.set(t * b.tw, 0, an - Math.PI / 2 + b.tw); o.scale.setScalar(b.k); o.updateMatrix(); sh.setMatrixAt(i, o.matrix); }); sh.instanceMatrix.needsUpdate = true; } };
}

// ---------- light ----------
/** sky light plus one sun with a shadow that follows the visitor. Return the sun from create() as `sun` */
export function lights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? 0xffffff, o.ground ?? 0x8a8f99, o.fill ?? 1.5); const sun = new THREE.DirectionalLight(o.color ?? 0xffffff, o.power ?? 2.4); sun.position.set(...(o.from || [7, 13, 8])); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; const R = o.reach || 13; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 45; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; scene.add(hemi, sun); return { hemi, sun };
}
/** a burst of small squares: confetti, sparks, snow kicked up. fx.emit([x, y, z], colour, count, speed) */
export function bursts(scene, N = 160) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N); m.frustumCulled = false; const o = new THREE.Object3D(); const it = Array.from({ length: N }, () => ({ p: v3(0, -50, 0), v: v3(), t: 9, r: Math.random() * 6 })); let n = 0; const c = new THREE.Color(); for (let i = 0; i < N; i++) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); } scene.add(m); let live = 0;
  return { emit(p, color = 0xffffff, count = 14, speed = 3) { c.set(color); live = 1.2; for (let i = 0; i < count; i++) { const q = it[n]; q.p.set(...(p.isVector3 ? p.toArray() : p)); q.v.set(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(speed * 1.6); q.t = 0; m.setColorAt(n, c); n = (n + 1) % N; } m.instanceColor.needsUpdate = true; }, update(dt) { if (live <= 0) return; live -= dt; it.forEach((q, i) => { q.t += dt; q.v.y -= dt * 7; q.p.addScaledVector(q.v, dt); o.position.copy(q.p); o.rotation.set(q.r + q.t * 7, q.t * 5, 0); o.scale.setScalar(live <= 0 ? 0 : clamp(1.1 - q.t)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
