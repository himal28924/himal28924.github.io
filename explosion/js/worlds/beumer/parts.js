// Shared pieces for the hall: belts that follow a path, a bendy cable, luggage, and a small local stage for each station.
import * as THREE from 'three';
import { Batch, box, clamp, cyl, picture, rbox, ring, toon, v3 } from '../../wkit.js';

export const C = { dark: 0x1c2733, steel: 0x34485d, mid: 0x4f667e, pale: 0x93a8ba, white: 0xe4eaee, amber: 0xffa928, yellow: 0xf6c12c, black: 0x15191f, cream: 0xcdbb95, rust: 0x9a5a35, green: 0x4fe08a, red: 0xff4b3a, blue: 0x4d9ee8 };
export const bright = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
/** many glowing things in one mesh, coloured per vertex */
export const glowV = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
/** goes a little too far, then settles */
export const back = (x, s = 1.9) => { x = clamp(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };

// ---------- belts ----------
/** a path through [x, y, z] points with rounded corners */
export class Track {
  constructor(points, r = 1.3, closed = false) {
    const P = points.map((p) => v3(...p)); const n = P.length; const out = [];
    P.forEach((p, i) => {
      if (!closed && (i === 0 || i === n - 1)) { out.push(p.clone()); return; }
      const a = P[(i - 1 + n) % n]; const b = P[(i + 1) % n]; const da = a.clone().sub(p); const db = b.clone().sub(p); const d = Math.min(r, da.length() * 0.49, db.length() * 0.49); const s = p.clone().addScaledVector(da.normalize(), d); const e = p.clone().addScaledVector(db.normalize(), d);
      for (let k = 0; k <= 7; k++) { const u = k / 7; out.push(s.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(p, 2 * u * (1 - u)).addScaledVector(e, u * u)); }
    });
    if (closed) out.push(out[0].clone()); this.pts = out; this.closed = closed; this.len = [0]; for (let i = 1; i < out.length; i++) this.len.push(this.len[i - 1] + out[i].distanceTo(out[i - 1])); this.total = this.len[out.length - 1];
    this.side = out.map((p, i) => { const a = out[i > 0 ? i - 1 : closed ? out.length - 2 : 0]; const b = out[i < out.length - 1 ? i + 1 : closed ? 1 : i]; const t = b.clone().sub(a).setY(0).normalize(); return v3(-t.z, 0, t.x); });
  }
  /** writes the point s metres along into o (x, y, z) and returns the heading there */
  at(s, o) { const L = this.len; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const a = this.pts[i - 1]; const b = this.pts[i]; const k = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1)); o.lerpVectors(a, b, k); return Math.atan2(b.x - a.x, b.z - a.z); }
  /** the moving surface, w wide, for beltMat() */
  ribbon(w) {
    const pos = []; const nor = []; const uv = []; const q = (i, s) => this.pts[i].clone().addScaledVector(this.side[i], (s * w) / 2);
    for (let i = 1; i < this.pts.length; i++) { const a = q(i - 1, -1); const b = q(i - 1, 1); const c = q(i, 1); const d = q(i, -1); const u0 = this.len[i - 1]; const u1 = this.len[i]; for (const [p, x, y] of [[a, 0, u0], [c, 1, u1], [b, 1, u0], [a, 0, u0], [d, 0, u1], [c, 1, u1]]) { pos.push(p.x, p.y, p.z); nor.push(0, 1, 0); uv.push(x, y); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  }
  /** a bar with a square cross-section that runs beside the belt */
  bar(off, y0, y1, th) {
    const pos = []; const ring = (i) => [[off - th / 2, y0], [off + th / 2, y0], [off + th / 2, y1], [off - th / 2, y1]].map(([o, y]) => { const p = this.pts[i].clone().addScaledVector(this.side[i], o); p.y += y; return p; });
    for (let i = 1; i < this.pts.length; i++) { const A = ring(i - 1); const B = ring(i); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; for (const p of [A[k], A[n], B[n], A[k], B[n], B[k]]) pos.push(p.x, p.y, p.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  /** frame, side bars and supports. hang: height of the roof it hangs from, otherwise it stands on legs */
  frame(b, w, o = {}) {
    for (const s of [-1, 1]) b.add(this.bar(s * (w / 2 + 0.05), -0.2, 0.07, 0.09), { c: o.rail ?? C.mid }).add(this.bar(s * (w / 2 + 0.055), -0.03, 0.03, 0.1), { c: o.trim ?? C.amber }); b.add(this.bar(0, -0.16, -0.06, w), { c: C.dark });
    const p = v3(); const gap = o.gap || 2.6; for (let s = gap / 2; s < this.total; s += gap) { const h = this.at(s, p); const cx = Math.cos(h) * (w / 2 + 0.05); const cz = -Math.sin(h) * (w / 2 + 0.05); for (const k of [-1, 1]) { if (o.hang) b.add(box(0.045, o.hang - p.y, 0.045), { p: [p.x + cx * k, (o.hang + p.y) / 2, p.z + cz * k], c: C.dark }); else b.add(box(0.09, p.y - 0.1, 0.09), { p: [p.x + cx * k, (p.y - 0.1) / 2, p.z + cz * k], c: C.steel }).add(box(0.2, 0.05, 0.2), { p: [p.x + cx * k, 0.025, p.z + cz * k], c: C.dark }); } if (!o.hang && p.y > 0.8) b.add(box(w, 0.06, 0.06), { p: [p.x, p.y * 0.4, p.z], r: [0, h, 0], c: C.steel }); }
  }
}
/** rubber with ribs. Move mat.map.offset.y to make it run */
export function beltMat() { const t = picture(64, 64, (g, w, h) => { g.fillStyle = '#46525f'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d6b7a'; g.fillRect(0, 0, w, 9); g.fillRect(0, 32, w, 9); g.fillStyle = '#c98f2c'; g.beginPath(); g.moveTo(26, 30); g.lineTo(38, 30); g.lineTo(32, 14); g.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return toon(0xffffff, { map: t }); }

// ---------- luggage ----------
export const BAG = [0xe5533d, 0x2fa89a, 0xf0b13a, 0x5b7fd6, 0x9a68c4, 0xf08fa8, 0xe3e7ea, 0x7fa653, 0xc9783f, 0x5a6878];
const INK = 0x262b33; const TRIM = 0x8f959d; const LIGHT = 0xd8d8d8;
/** the kinds of luggage in metres, standing on y = 0 with the broad side towards z. Colours here are shades, the colour itself comes from the instance. tag: where the baggage tag hangs */
const KINDS = {
  trolley: { h: 0.72, d: 0.3, tag: [0.13, 0.6, 0.17], make(b) { b.add(rbox(0.48, 0.64, 0.28, 0.07, 1), { p: [0, 0.4, 0] }); for (const x of [-0.14, -0.05, 0.05, 0.14]) b.add(box(0.03, 0.5, 0.3), { p: [x, 0.4, 0], c: TRIM }); for (const x of [-1, 1]) { b.add(cyl(0.05, 0.05, 0.05, 8), { p: [x * 0.18, 0.05, 0.08], r: [0, 0, Math.PI / 2], c: INK }).add(cyl(0.05, 0.05, 0.05, 8), { p: [x * 0.18, 0.05, -0.08], r: [0, 0, Math.PI / 2], c: INK }).add(box(0.025, 0.24, 0.025), { p: [x * 0.11, 0.84, -0.09], c: INK }); } b.add(box(0.27, 0.045, 0.05), { p: [0, 0.96, -0.09], c: INK }); } },
  suitcase: { h: 0.5, d: 0.28, tag: [0.16, 0.4, 0.16], make(b) { b.add(rbox(0.78, 0.5, 0.26, 0.05, 1), { p: [0, 0.25, 0] }); for (const x of [-1, 1]) { b.add(box(0.06, 0.515, 0.275), { p: [x * 0.22, 0.25, 0], c: INK }).add(box(0.09, 0.07, 0.02), { p: [x * 0.22, 0.36, 0.14], c: 0xffffff }).add(box(0.035, 0.09, 0.035), { p: [x * 0.1, 0.53, 0], c: INK }); for (const y of [0.05, 0.45]) b.add(rbox(0.12, 0.12, 0.29, 0.03, 1), { p: [x * 0.35, y, 0], c: TRIM }); } b.add(box(0.24, 0.045, 0.05), { p: [0, 0.585, 0], c: INK }); } },
  duffel: { h: 0.42, d: 0.42, tag: [0.05, 0.34, 0.22], make(b) { b.add(cyl(0.21, 0.21, 0.8, 12), { p: [0, 0.21, 0], r: [0, 0, Math.PI / 2] }); for (const x of [-1, 1]) b.add(cyl(0.215, 0.215, 0.05, 12), { p: [x * 0.385, 0.21, 0], r: [0, 0, Math.PI / 2], c: TRIM }).add(cyl(0.22, 0.22, 0.05, 12), { p: [x * 0.17, 0.21, 0], r: [0, 0, Math.PI / 2], c: INK }); b.add(box(0.7, 0.02, 0.05), { p: [0, 0.42, 0], c: INK }).add(new THREE.TorusGeometry(0.17, 0.022, 5, 10, Math.PI), { p: [0, 0.37, 0.07], c: INK }); } },
  backpack: { h: 0.62, d: 0.34, tag: [-0.1, 0.6, 0.15], make(b) { b.add(rbox(0.44, 0.5, 0.24, 0.08, 1), { p: [0, 0.26, 0] }).add(cyl(0.21, 0.21, 0.23, 12), { p: [0, 0.42, 0], r: [Math.PI / 2, 0, 0] }).add(rbox(0.34, 0.25, 0.1, 0.04, 1), { p: [0, 0.18, 0.15], c: LIGHT }).add(box(0.28, 0.02, 0.11), { p: [0, 0.25, 0.152], c: INK }).add(box(0.32, 0.02, 0.02), { p: [0, 0.42, 0.115], c: INK }).add(ring(0.06, 0.018, 5, 10), { p: [0, 0.65, 0], c: INK }); for (const x of [-1, 1]) b.add(box(0.07, 0.42, 0.05), { p: [x * 0.13, 0.32, -0.14], c: INK }); } },
  flat: { h: 0.28, d: 0.52, tag: [0.16, 0.2, 0.28], make(b) { b.add(rbox(0.78, 0.26, 0.5, 0.06, 1), { p: [0, 0.14, 0] }).add(rbox(0.6, 0.05, 0.34, 0.02, 1), { p: [0, 0.28, 0], c: LIGHT }).add(box(0.8, 0.025, 0.52), { p: [0, 0.16, 0], c: INK }).add(box(0.26, 0.05, 0.05), { p: [0, 0.17, 0.3], c: INK }); for (const x of [-1, 1]) b.add(box(0.05, 0.285, 0.52), { p: [x * 0.25, 0.145, 0], c: TRIM }); } },
  tray: { h: 0.1, d: 0.84, make(b) { b.add(box(1.02, 0.05, 0.8), { p: [0, 0.03, 0], c: TRIM }); for (const k of [-1, 1]) b.add(box(1.06, 0.15, 0.05), { p: [0, 0.08, k * 0.4] }).add(box(0.05, 0.15, 0.8), { p: [k * 0.51, 0.08, 0] }); } } };
export const SORTS = ['suitcase', 'trolley', 'flat', 'duffel', 'backpack'];
/** all luggage in the hall, one instanced mesh per kind. take() a piece while building, seal() once, then put() pieces anywhere */
export function luggage(scene) {
  const kinds = {}; const tags = []; const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const P = v3(); const Z = v3(); const c = new THREE.Color(); let tagMesh = null;
  const one = (geo, mat, n, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  return {
    take(kind, color) {
      const K = KINDS[kind]; const list = (kinds[kind] ||= { list: [], mesh: null }); const p = { kind, h: K.h, d: K.d, color, i: list.list.length, t: -1,
        /** x, y, z is where it stands. s: size, sy: height only, for squashing */
        put(x, y, z, ry, s = 1, sy = s, rx = 0) { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), Z.set(s, sy, s)); list.mesh.setMatrixAt(p.i, M); list.mesh.instanceMatrix.needsUpdate = true; if (p.t >= 0) { const e = M.elements; const [a, b, d] = K.tag; for (let k = 0; k < 3; k++) e[12 + k] += e[k] * a + e[4 + k] * b + e[8 + k] * d; tagMesh.setMatrixAt(p.t, M); tagMesh.instanceMatrix.needsUpdate = true; } }, hide() { p.put(0, -9, 0, 0, 0); } };
      if (K.tag) { p.t = tags.length; tags.push(p); } list.list.push(p); return p;
    },
    seal() {
      const tb = new Batch().add(box(0.11, 0.3, 0.012), { p: [0, -0.13, 0], c: 0xffffff }).add(box(0.112, 0.05, 0.014), { p: [0, -0.24, 0], c: 0x2f86d8 }); for (const [y, h] of [[-0.05, 0.02], [-0.085, 0.01], [-0.11, 0.025], [-0.15, 0.012], [-0.18, 0.02]]) tb.add(box(0.075, h, 0.016), { p: [0, y, 0], c: 0x20242a }); const tm = tb.build({ ink: false }); tagMesh = one(tm.geometry, tm.material, tags.length, false);
      for (const [k, q] of Object.entries(kinds)) { const b = new Batch(); KINDS[k].make(b); const m = b.build({ ink: false }); q.mesh = one(m.geometry, m.material, q.list.length, k !== 'tray'); q.list.forEach((p) => q.mesh.setColorAt(p.i, c.set(p.color))); } for (const q of Object.values(kinds)) q.list.forEach((p) => p.hide());
    } };
}
/** any geometry repeated n times, hidden until put() */
export function many(geo, mat, n, cast = false) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.frustumCulled = false; const o = new THREE.Object3D(); m.put = (i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0, sy = s) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(s, sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.put(i, 0, -9, 0, 0); return m; }

// ---------- a cable ----------
/** a round cable between two points that leaves each end in a given direction and hangs in between */
export class Rope {
  constructor(r, color, n = 30, k = 7) {
    this.n = n; this.k = k; this.r = r; const idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j; const b = i * k + ((j + 1) % k); idx.push(a, a + k, b, b, a + k, b + k); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * k * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * k * 3), 3)); this.mesh = new THREE.Mesh(g, toon(color)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.c = [v3(), v3(), v3(), v3()]; this.q = [v3(), v3(), v3(), v3(), v3()];
  }
  at(u, o) { const [a, b, c, d] = this.c; const w = 1 - u; return o.copy(a).multiplyScalar(w * w * w).addScaledVector(b, 3 * w * w * u).addScaledVector(c, 3 * w * u * u).addScaledVector(d, u * u * u); }
  set(p0, d0, p1, d1, sag) {
    const c = this.c; c[0].copy(p0); c[1].copy(p0).add(d0); c[1].y -= sag; c[2].copy(p1).add(d1); c[2].y -= sag; c[3].copy(p1); const [p, a, t, s, u] = this.q; const P = this.mesh.geometry.attributes.position; const N = this.mesh.geometry.attributes.normal;
    for (let i = 0; i <= this.n; i++) { this.at(i / this.n, p); this.at(Math.min(1, i / this.n + 0.01), a); this.at(Math.max(0, i / this.n - 0.01), t); t.sub(a).negate().normalize(); s.set(0.13, 0.2, 1).cross(t).normalize(); u.crossVectors(t, s); for (let j = 0; j < this.k; j++) { const h = (j / this.k) * Math.PI * 2; const x = Math.cos(h); const y = Math.sin(h); const nx = s.x * x + u.x * y; const ny = s.y * x + u.y * y; const nz = s.z * x + u.z * y; const m = i * this.k + j; P.setXYZ(m, p.x + nx * this.r, p.y + ny * this.r, p.z + nz * this.r); N.setXYZ(m, nx, ny, nz); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}

// ---------- a station's own corner ----------
/** a group with its front towards +z (local), and helpers that translate between it and the hall */
export function stage(scene, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true); scene.add(g); const inv = g.matrixWorld.clone().invert(); const ray = new THREE.Ray(); const pl = new THREE.Plane(v3(0, 0, 1), 0); const q = v3(); const lines = []; const spots = [];
  return { g, at: v3(x, 0, z), lines,
    /** hall coordinates of a local point */
    world: (a, b, c) => v3(a, b, c).applyMatrix4(g.matrixWorld).toArray(), flat: (a, c) => { const p = v3(a, 0, c).applyMatrix4(g.matrixWorld); return [p.x, p.z]; },
    ring: (a, c, r) => { const p = v3(a, 0, c).applyMatrix4(g.matrixWorld); return [p.x, p.z, r]; }, spots,
    /** where the pointer is on the local plane z = depth */
    point(input, depth, o = q) { ray.copy(input.ray).applyMatrix4(inv); pl.constant = -depth; return ray.intersectPlane(pl, o); },
    /** how far the pointer passes from a local point */
    miss(input, p) { ray.copy(input.ray).applyMatrix4(inv); return ray.distanceToPoint(p); },
    /** drawn outlines are only worth their cost close by */
    near(player) { const on = Math.hypot(player.pos.x - x, player.pos.z - z) < 13; for (const m of lines) for (const k of m.children) if (k.material && k.material.uniforms) k.visible = on; return on; } };
}
/** signs and floor paint: one picture, one mesh. items: { w, h, px, draw(g, w, h), p, r } */
export function decals(items, o = {}) {
  const S = o.size || 1024; let x = 0; let y = 0; let row = 0; const pos = []; const nor = []; const uv = []; const m = new THREE.Object3D(); const p = v3();
  const tex = picture(S, S, (g) => { for (const it of items) { const w = Math.round(it.w * it.px); const h = Math.round(it.h * it.px); if (x + w > S) { x = 0; y += row + 4; row = 0; } g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); it.draw(g, w, h); g.restore(); it.uv = [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S]; x += w + 4; row = Math.max(row, h); } });
  for (const it of items) { m.position.set(...it.p); m.rotation.set(...(it.r || [0, 0, 0]), 'YXZ'); m.updateMatrix(); const [u0, v0, u1, v1] = it.uv; const n = v3(0, 0, 1).applyQuaternion(m.quaternion); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.set((a - 0.5) * it.w, (b - 0.5) * it.h, 0).applyMatrix4(m.matrix); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(a ? u1 : u0, b ? v1 : v0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tex.anisotropy = 8; const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); q.renderOrder = 1; return q;
}
