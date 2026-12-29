// Shared pieces for the hall: belts that follow a path, a bendy cable, parcels, and a small local stage for each station.
import * as THREE from 'three';
import { Batch, box, clamp, picture, toon, v3 } from '../../wkit.js';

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

// ---------- parcels ----------
export const CARD = [0xd99c5f, 0xc7854a, 0xe6b878, 0xd08f55, 0xe0a868, 0x6f9fce, 0xf0b13a];
/** a unit parcel. The colour comes from the instance */
export function parcels(n) {
  const b = new Batch(); b.add(box(1, 1, 1), { c: 0xf0f0f0 }).add(box(0.18, 1.012, 1.012), { c: 0xb9ab98 }).add(box(0.3, 0.26, 1.016), { p: [0.26, 0.12, 0], c: 0xffffff }).add(box(0.2, 0.03, 1.02), { p: [0.26, 0.16, 0], c: 0x39404a }).add(box(0.2, 0.03, 1.02), { p: [0.26, 0.09, 0], c: 0x39404a });
  const one = b.build(); const m = new THREE.InstancedMesh(one.geometry, one.material, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const o = new THREE.Object3D(); const c = new THREE.Color(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < n; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(CARD[i % CARD.length])); }
  m.put = (i, x, y, z, ry, sx, sy = sx, sz = sx, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }; m.tint = (i, k) => { m.setColorAt(i, c.set(k)); m.instanceColor.needsUpdate = true; }; return m;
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
