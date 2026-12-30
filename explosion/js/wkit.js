// Light building blocks for the walkable worlds: flat-shaded colours, merged meshes, signs, portals.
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
const boxes = new Map(); // the same box is asked for again and again: a copy is much cheaper than a new one
export const rbox = (w, h, d, r = 0.04, seg = 2) => { const k = `${w},${h},${d},${r},${seg}`; let g = boxes.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); boxes.set(k, g); } return new THREE.BufferGeometry().copy(g); };
export const cyl = (r1, r2, h, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
export const ring = (R, r, a = 10, b = 32) => new THREE.TorusGeometry(R, r, a, b);
export const tube = (pts, r = 0.03, seg = 32, rad = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad);

const _m = new THREE.Matrix4(); const _q = new THREE.Quaternion(); const _e = new THREE.Euler(); const _p = v3(); const _s = v3(); const _c = new THREE.Color();
// pen lines along the hard edges of what a Batch makes, in a darker shade of the surface. They sit a centimetre in front of the surface, fade with distance, and floors and snow get none
const pen = share(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec3 color; varying vec3 c; varying float d; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z; gl_Position = projectionMatrix * p; vec4 q = projectionMatrix * vec4(p.xy, p.z + .006 + .0012 * d, 1.); gl_Position.z = q.z / q.w * gl_Position.w; }', fragmentShader: 'varying vec3 c; varying float d; void main(){ float a = .85 * smoothstep(34., 8., d); if (a < .02) discard; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}' }));
export function inkEdges(mesh, angle = 34) {
  const g = mesh.geometry; const P = g.attributes.position.array; const C = g.attributes.color.array; const n = P.length / 9; const lim = Math.cos(angle * Math.PI / 180); const ids = new Map(); const id = new Int32Array(n * 3); const N = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const k = (Math.round(P[i * 3] * 2e3) + 5e5) * 1048576 + Math.round(P[i * 3 + 1] * 2e3) + 2e5 + (Math.round(P[i * 3 + 2] * 2e3) + 5e5) / 1048576; let q = ids.get(k); if (q === undefined) { q = ids.size; ids.set(k, q); } id[i] = q; }
  const seen = new Map(); const out = []; const col = []; const M = ids.size; const line = (a, b) => { const r = C[a * 3]; const gr = C[a * 3 + 1]; const bl = C[a * 3 + 2]; if (Math.min(r, gr, bl) > 0.62) return; if (P[a * 3 + 1] < 0.16 && P[b * 3 + 1] < 0.16) return; for (const v of [a, b]) { out.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); col.push(r * 0.13 + 0.004, gr * 0.11 + 0.003, bl * 0.14 + 0.008); } };
  for (let f = 0; f < n; f++) {
    const o = f * 9; const ax = P[o + 3] - P[o]; const ay = P[o + 4] - P[o + 1]; const az = P[o + 5] - P[o + 2]; const bx = P[o + 6] - P[o]; const by = P[o + 7] - P[o + 1]; const bz = P[o + 8] - P[o + 2]; const x = ay * bz - az * by; const y = az * bx - ax * bz; const z = ax * by - ay * bx; const l = Math.hypot(x, y, z); if (l < 1e-9) continue; N[f * 3] = x / l; N[f * 3 + 1] = y / l; N[f * 3 + 2] = z / l;
    for (let e = 0; e < 3; e++) { const a = f * 3 + e; const b = f * 3 + (e + 1) % 3; if (id[a] === id[b]) continue; const k = id[a] < id[b] ? id[a] * M + id[b] : id[b] * M + id[a]; const h = seen.get(k); if (h === undefined) seen.set(k, a); else { seen.delete(k); const q = Math.floor(h / 3); if (N[f * 3] * N[q * 3] + N[f * 3 + 1] * N[q * 3 + 1] + N[f * 3 + 2] * N[q * 3 + 2] < lim) line(h, h % 3 === 2 ? h - 2 : h + 1); } }
  }
  if (!out.length) return mesh; const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.LineSegments(lg, pen); m.raycast = () => {}; mesh.add(m); return mesh;
}
/** collects shapes and turns them into one mesh, so a whole building costs one draw call */
export class Batch {
  constructor() { this.list = []; }
  /** o: p position, r rotation, s scale (number or [x, y, z]), c colour, or a function (x, y, z) → THREE.Color */
  add(geo, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count; const col = new Float32Array(n * 3); const paint = typeof o.c === 'function' ? o.c : null; const P = g.attributes.position; if (!paint) _c.set(o.c === undefined ? 0xffffff : o.c); for (let i = 0; i < n; i++) { if (paint) _c.copy(paint(P.getX(i), P.getY(i), P.getZ(i))); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.morphAttributes = {}; g.clearGroups();
    _p.set(...(o.p || [0, 0, 0])); _q.setFromEuler(_e.set(...(o.r || [0, 0, 0]))); if (typeof o.s === 'number') _s.setScalar(o.s); else _s.set(...(o.s || [1, 1, 1])); g.applyMatrix4(_m.compose(_p, _q, _s)); this.list.push(g); return this;
  }
  build(o = {}) { const m = new THREE.Mesh(mergeGeometries(this.list, false), o.material || toonV); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; this.list = []; if (o.ink !== false) inkEdges(m); return m; }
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
export function sign(name, color, at = [0, 2.75, 0]) { // at: where the name floats, from the ring
  const group = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }); const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48).rotateX(-Math.PI / 2), m); r.position.y = 0.03; const l = label(name); l.position.set(...at); group.add(r, l); let k = 1;
  return { group, update(dt, t, active, seen) { k += ((active ? 0 : 1) - k) * ease(dt, 6); r.scale.setScalar(1 + 0.07 * Math.sin(t * 2.4)); m.opacity = k * (seen ? 0.35 : 0.95); l.material.opacity = k; l.position.y = at[1] + 0.06 * Math.sin(t * 1.7); group.visible = k > 0.02; } };
}

/** shows the way on: an arrow on the floor in front of him, and a marker bobbing over the place it leads to */
export function wayfinder(color) {
  const flat = (k) => { const s = new THREE.Shape(); [[0, 0.52], [0.44, 0.02], [0.17, 0.02], [0.17, -0.42], [-0.17, -0.42], [-0.17, 0.02], [-0.44, 0.02]].forEach(([x, y], i) => (i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k))); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI); };
  const mat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false }); const ink = mat(0x10141b); const fill = mat(color); const floor = new THREE.Group(); const under = new THREE.Mesh(flat(1.24), ink); const top = new THREE.Mesh(flat(1), fill); top.position.y = 0.012; top.renderOrder = 2; under.renderOrder = 1; floor.add(under, top);
  const over = new THREE.Group(); const solid = new THREE.MeshBasicMaterial({ color, toneMapped: false }); const dark = new THREE.MeshBasicMaterial({ color: 0x10141b, side: THREE.BackSide, toneMapped: false }); const cone = new THREE.ConeGeometry(0.2, 0.36, 4).rotateX(Math.PI); over.add(new THREE.Mesh(cone, solid)); const o = new THREE.Mesh(cone, dark); o.scale.setScalar(1.28); over.add(o);
  const group = new THREE.Group(); group.add(floor, over); let k = 0; let ang = 0; let first = true;
  /** to: { x, z, y } or null when there is nothing to show. arrow: false hides only the one on the floor */
  return { group, tint(c) { fill.color.set(c); solid.color.set(c); }, update(dt, t, from, to, arrow, calm) {
    over.visible = !!to; if (to) { over.position.set(to.x, to.y + (calm ? 0 : 0.12 * Math.sin(t * 3.4)), to.z); over.rotation.y = calm ? 0.6 : t * 1.3; const a = Math.atan2(to.x - from.x, to.z - from.z); if (first) ang = a; first = false; ang += Math.atan2(Math.sin(a - ang), Math.cos(a - ang)) * ease(dt, 7); }
    k += ((to && arrow ? 1 : 0) - k) * ease(dt, 6); floor.visible = k > 0.02; ink.opacity = 0.75 * k; fill.opacity = k; const d = 1.35 + (calm ? 0 : 0.1 * Math.sin(t * 3.4)); floor.position.set(from.x + Math.sin(ang) * d, 0.05, from.z + Math.cos(ang) * d); floor.rotation.y = ang; } };
}

// ---------- portals ----------
const PFS = `uniform vec3 a, b; uniform float t, n; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){ vec2 q = (vUv - .5) * 2.; float r = length(q); if (r > 1.) discard; float z = .5 / (r + .12) + t * .9; float an = atan(q.y, q.x) + sin(z) * .5; float w = vn(vec2(cos(an), sin(an)) * 1.8 + z * vec2(2., .7)); float st = floor(w * 4.5 + .4) / 4.; vec3 c = mix(b, a, clamp(st, 0., 1.)); float arm = fract(an * .95493 + z * .55); c = mix(c, vec3(1.), step(.9 - .12 * n, arm) * step(.28, r) * step(r, .9) * .75); c = mix(c, a * 1.25 + .1, step(.86, r)); c = mix(c, vec3(1.), step(.95, r) * .9); c = mix(c, a * .35 + .65, step(r, .3 + .04 * sin(t * 5.))); c = mix(c, vec3(1.), step(r, .2 + .05 * n)); gl_FragColor = vec4(c, 1.); #X }`.replace('#X', '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n');
/** a standing ring of shards with a moving picture inside. near: 0..1, how close the visitor is. next: the way the story goes on, with a larger, bright label */
export function portal(kind, tint, text, next) {
  const group = new THREE.Group(); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { a: { value: new THREE.Color(tint[0]) }, b: { value: new THREE.Color(tint[1]) }, t: { value: 0 }, n: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: PFS });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.28, 48), m); disc.scale.y = 1.12; disc.position.y = 1.55; group.add(disc); const r = rng(kind.length * 77 + 5); const N = 26; const g = new THREE.OctahedronGeometry(0.2, 0).scale(0.55, 1.25, 0.4); const sh = new THREE.InstancedMesh(g, toon(tint[0], { emissive: tint[0], emissiveIntensity: 0.35 }), N); sh.castShadow = true; sh.frustumCulled = false; group.add(sh);
  const bits = Array.from({ length: N }, (_, i) => ({ a: (i / N) * Math.PI * 2, k: r.range(0.6, 1.35), o: r.range(1.3, 1.52), z: r.range(-0.14, 0.14), p: r() * 6, tw: r.range(-0.5, 0.5) })); const l = label((text || '') + (next ? '  ›' : ''), next ? { size: 0.62, back: '#ffb457', color: '#1a0f04' } : { size: 0.5 }); l.position.y = next ? 3.68 : 3.6; if (text) group.add(l); const o = new THREE.Object3D(); let near = 0;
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
