// Small helpers shared by the MagVenture stations.
import * as THREE from 'three';
import * as kit from '../../wkit.js';

export const V = kit.v3; export const PI = Math.PI;
export const C = { teal: 0x2ee6cf, deep: 0x0f6f6b, ink: 0x15323a, slate: 0x35505a, white: 0xf6fbfa, pale: 0xcfe7e4, mist: 0xa9cdca, wood: 0xd9b48a, amber: 0xffb03a, red: 0xff4d3d, leaf: 0x3f9a6b };
/** glowing shapes coloured per vertex, so all lamps of a place cost one draw */
export const glowV = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); glowV.userData.shared = true;
export const add = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, ...o });

/** a value with weight: overshoots a little and settles */
export class Spring { constructor(x = 0, k = 120, c = 13) { this.x = x; this.v = 0; this.to = x; this.k = k; this.c = c; } step(dt) { dt = Math.min(dt, 0.034); this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; } }

const _r = new THREE.Ray(); const _s = new THREE.Sphere(); const _p = new THREE.Plane(); const _n = V(); const _h = V();
/** the pointer's ray in a station's own space (stations are moved, never turned) */
export const local = (input, group) => { _r.copy(input.ray); _r.origin.sub(group.position); return _r; };
export const hitBall = (ray, p, r) => { _s.center.copy(p); _s.radius = r; return ray.intersectSphere(_s, _h) ? _h.distanceTo(ray.origin) : 0; };
/** where the ray meets a plane through p with normal n */
export const onPlane = (ray, n, p, out) => { _p.setFromNormalAndCoplanarPoint(_n.copy(n).normalize(), p); return ray.intersectPlane(_p, out); };
export const nearest = (ray, list) => { let best = null; let d = 1e9; for (const q of list) { const h = hitBall(ray, q.p, q.r); if (h && h < d) { d = h; best = q; } } return best; };

const _o = new THREE.Object3D(); const _c = new THREE.Color();
export function inst(geo, mat, n, o = {}) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.receive;
  m.put = (i, p, s = 1, r) => { _o.position.set(p.x, p.y, p.z); if (typeof s === 'number') _o.scale.setScalar(s); else _o.scale.set(s[0], s[1], s[2]); if (r && r.isQuaternion) _o.quaternion.copy(r); else if (r) _o.rotation.set(r[0], r[1], r[2]); else _o.rotation.set(0, 0, 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); m.instanceMatrix.needsUpdate = true; };
  m.tint = (i, c, k = 1) => { _c.set(c).multiplyScalar(k); m.setColorAt(i, _c); m.instanceColor.needsUpdate = true; };
  for (let i = 0; i < n; i++) { m.put(i, V(0, -40, 0), 0); m.tint(i, 0xffffff); } return m;
}
/** a hanging cable whose ends can move */
export class Cable {
  constructor(color, r = 0.03, seg = 22) { this.r = r; this.seg = seg; this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), kit.toon(color)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.last = [V(9e9), V(9e9)]; }
  set(a, b, sag = 0.5, da = V(0, 0, 0), db = V(0, 0, 0)) { if (a.distanceToSquared(this.last[0]) + b.distanceToSquared(this.last[1]) < 1e-6) return; this.last[0].copy(a); this.last[1].copy(b); const m1 = a.clone().lerp(b, 0.33).add(da); m1.y -= sag; const m2 = a.clone().lerp(b, 0.67).add(db); m2.y -= sag; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a.clone(), m1, m2, b.clone()]), this.seg, this.r, 6); this.mesh.geometry.dispose(); this.mesh.geometry = g; }
}
/** a big word that pops up in the scene and fades */
export function pops(parent, texts, size = 0.4) {
  const m = {}; for (const [k, t, color] of texts) { const l = kit.label(t, { size, back: 'rgba(9,14,18,.9)', color }); l.material.depthTest = false; l.renderOrder = 20; l.userData.s = l.scale.clone(); l.visible = false; l.userData.t = 9; parent.add(l); m[k] = l; }
  return { show(k, p, hold = 1.1) { const l = m[k]; l.position.copy(p); l.userData.y = p.y; l.userData.t = 0; l.userData.hold = hold; }, hide() { for (const k in m) { m[k].userData.t = 9; m[k].visible = false; } }, update(dt) { for (const k in m) { const l = m[k]; const u = l.userData; u.t += dt; l.visible = u.t < (u.hold || 1) + 0.35; if (!l.visible) continue; const q = kit.clamp(u.t / 0.22); const s = q < 1 ? 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2 : 1; l.scale.copy(u.s).multiplyScalar(Math.max(0.01, s)); l.position.y = u.y + u.t * 0.12; l.material.opacity = 1 - kit.clamp((u.t - u.hold) / 0.35); } } };
}
/** a round push button. press() makes it dip */
export function button(color, r = 0.17) {
  const g = new THREE.Group(); const base = new kit.Batch().add(kit.cyl(r * 1.35, r * 1.5, 0.07, 28), { p: [0, 0.035, 0], c: C.ink }).add(kit.cyl(r * 1.18, r * 1.18, 0.03, 28), { p: [0, 0.08, 0], c: 0xdfeceb }).build(); const cap = new kit.Batch().add(kit.cyl(r * 0.92, r, 0.13, 28), { c: color }).add(kit.ball(r * 0.92, 20, 10), { p: [0, 0.06, 0], s: [1, 0.25, 1], c: color }).build(); kit.outline(cap, 0.012); g.add(base, cap); const s = new Spring(0.13, 260, 15);
  return { g, cap, r, p: V(), press() { s.v = -2.6; }, hot: false, update(dt) { s.to = this.hot ? 0.155 : 0.13; cap.position.y = Math.max(0.05, s.step(dt)); } };
}
export const round = (g, x, y, w, h, r, fill, stroke, lw = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export const text = (g, s, x, y, size, color, o = {}) => { g.font = `${o.w || 600} ${size}px ${o.mono ? kit.MONO : kit.FONT}`; g.fillStyle = color; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
