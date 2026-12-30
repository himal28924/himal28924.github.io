// Weightless rigid bodies: every part is tied to its frozen place by a soft spring,
// can be grabbed at a point (so it swings and spins), and bumps into its neighbours.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), n = V(), rA = V(), rB = V(), vr = V(), tmp = V();
const dq = new THREE.Quaternion(), iq = new THREE.Quaternion();

/** fill a box with a handful of spheres */
export function boxColliders(box) {
  const s = box.getSize(V()); const c = box.getCenter(V());
  const d = [s.x, s.y, s.z]; const sorted = d.slice().sort((a, b) => a - b);
  const r = Math.max(sorted[0] / 2, sorted[1] * 0.2, 0.03);
  const nn = d.map((x) => Math.min(5, Math.max(1, Math.round(x / (r * 1.9))))); const out = [];
  for (let i = 0; i < nn[0]; i++) for (let j = 0; j < nn[1]; j++) for (let k = 0; k < nn[2]; k++) {
    const f = (idx, cnt, size) => (cnt === 1 ? 0 : ((idx + 0.5) / cnt - 0.5) * size);
    out.push({ l: new THREE.Vector3(c.x + f(i, nn[0], d[0]), c.y + f(j, nn[1], d[1]), c.z + f(k, nn[2], d[2])), r, w: V() });
  }
  return out;
}

export class Body {
  constructor(o) {
    this.pos = V(); this.q = new THREE.Quaternion(); this.vel = V(); this.ang = V();
    this.home = V(); this.homeQ = new THREE.Quaternion(); this.start = V(); this.startQ = new THREE.Quaternion();
    this.cols = o.cols; this.radius = 0; for (const c of o.cols) this.radius = Math.max(this.radius, c.l.length() + c.r);
    this.mass = o.mass; this.inertia = 0.35 * o.mass * this.radius * this.radius + 1e-5;
    this.sound = o.sound || 'metal'; this.awake = false; this.seed = Math.random() * 100; this.scale = 1; this.k = o.k || 0.75; this.name = o.name;
    this.spin = V(); this.delay = 0;
  }
  sync() { for (const c of this.cols) c.w.copy(c.l).applyQuaternion(this.q).add(this.pos); }
  wake() { this.awake = true; }
  applyImpulse(j, at) { // at: world point
    this.vel.addScaledVector(j, 1 / this.mass);
    this.ang.addScaledVector(tmp.copy(at).sub(this.pos).cross(j), 1 / this.inertia); this.awake = true;
  }
}

export class World {
  constructor() { this.bodies = []; this.skip = new Set(); this.grab = null; this.onHit = null; }
  add(b) { b.id = this.bodies.length; this.bodies.push(b); return b; }
  /** pairs that already touch in the frozen pose never fight each other */
  settle() {
    for (const b of this.bodies) { b.pos.copy(b.home); b.q.copy(b.homeQ); b.sync(); }
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (this.touch(B[i], B[j], 0.01)) this.skip.add(i * 4096 + j);
  }
  /** the same for one body that is added later */
  join(b) { b.pos.copy(b.home); b.q.copy(b.homeQ); b.sync(); for (const o of this.bodies) if (o !== b && this.touch(o, b, 0.01)) this.skip.add(Math.min(o.id, b.id) * 4096 + Math.max(o.id, b.id)); }
  touch(a, b, pad = 0) {
    if (a.pos.distanceTo(b.pos) > a.radius + b.radius + pad) return null;
    let best = null; let depth = 0;
    for (const x of a.cols) for (const y of b.cols) { const d = x.r + y.r + pad - x.w.distanceTo(y.w); if (d > depth) { depth = d; best = [x, y, d]; } }
    return best;
  }
  startGrab(body, point) {
    this.grab = { body, local: point.clone().sub(body.pos).applyQuaternion(iq.copy(body.q).invert()), target: point.clone() }; body.wake();
  }
  endGrab() {
    const g = this.grab; this.grab = null; if (!g) return null;
    const s = g.body.vel.length(); if (s > 14) g.body.vel.multiplyScalar(14 / s);
    const w = g.body.ang.length(); if (w > 16) g.body.ang.multiplyScalar(16 / w);
    return g.body;
  }
  step(dt) {
    const B = this.bodies;
    if (this.grab) {
      const { body: b, local, target } = this.grab; b.awake = true;
      const p = a1.copy(local).applyQuaternion(b.q); const wp = a2.copy(p).add(b.pos);
      const vp = a3.copy(b.ang).cross(p).add(b.vel);
      // heavy parts lag behind the hand
      const kp = 210 * Math.pow(b.mass, 0.55); const kd = 2 * 0.62 * Math.sqrt(kp * b.mass);
      const f = a4.copy(target).sub(wp).multiplyScalar(kp).addScaledVector(vp, -kd);
      const mx = 260 * Math.sqrt(b.mass); if (f.length() > mx) f.setLength(mx);
      b.vel.addScaledVector(f, dt / b.mass); b.ang.addScaledVector(p.cross(f), (dt / b.inertia) * 0.4);
      b.ang.multiplyScalar(Math.exp(-3.2 * dt));
    }
    for (const b of B) {
      if (!b.awake) continue; const held = this.grab && this.grab.body === b;
      if (!held) {
        a1.copy(b.home).sub(b.pos); b.vel.addScaledVector(a1, b.k * dt); b.vel.multiplyScalar(Math.exp(-0.85 * dt));
        dq.copy(b.homeQ).multiply(iq.copy(b.q).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
        const s = Math.hypot(dq.x, dq.y, dq.z); const w = b.ang.length();
        if (s > 1e-5) b.ang.addScaledVector(a2.set(dq.x, dq.y, dq.z).multiplyScalar((2 * Math.atan2(s, dq.w)) / s), dt * 1.5 * b.k / (1 + w * 0.5));
        b.ang.multiplyScalar(Math.exp(-(0.75 + 0.5 / (1 + w)) * dt));
      }
      const wl = b.ang.length(); if (wl > 24) b.ang.multiplyScalar(24 / wl);
      b.pos.addScaledVector(b.vel, dt);
      if (wl > 1e-5) { dq.setFromAxisAngle(a1.copy(b.ang).normalize(), Math.min(wl, 24) * dt); b.q.premultiply(dq).normalize(); }
      if (b.pos.y < b.radius * 0.5 + 0.02) { b.pos.y = b.radius * 0.5 + 0.02; if (b.vel.y < 0) b.vel.y *= -0.4; }
      b.sync();
      if (!held && b.vel.lengthSq() < 1e-5 && b.ang.lengthSq() < 1e-4 && b.pos.distanceToSquared(b.home) < 4e-5 && dq.copy(b.q).angleTo(b.homeQ) < 0.01) { b.awake = false; b.vel.set(0, 0, 0); b.ang.set(0, 0, 0); }
    }
    for (let i = 0; i < B.length; i++) {
      const a = B[i]; if (!a.awake) continue;
      for (let j = 0; j < B.length; j++) {
        const b = B[j]; if (i === j || (b.awake && j < i) || b.off || a.off) continue;
        const rr = a.radius + b.radius; if (a.pos.distanceToSquared(b.pos) > rr * rr) continue;
        if (this.skip.has(Math.min(i, j) * 4096 + Math.max(i, j))) continue;
        const t = this.touch(a, b); if (t) this.resolve(a, b, t);
      }
    }
  }
  resolve(a, b, [x, y, depth]) {
    n.copy(x.w).sub(y.w); if (n.lengthSq() < 1e-8) n.set(0, 1, 0); n.normalize();
    const pt = a4.copy(y.w).addScaledVector(n, y.r - depth / 2);
    rA.copy(pt).sub(a.pos); rB.copy(pt).sub(b.pos);
    vr.copy(a.ang).cross(rA).add(a.vel).sub(a1.copy(b.ang).cross(rB).add(b.vel));
    const vn = vr.dot(n); const ma = 1 / a.mass; const mb = 1 / b.mass;
    const push = (Math.max(0, depth - 0.004) / (ma + mb)) * 0.35;
    a.pos.addScaledVector(n, push * ma); b.pos.addScaledVector(n, -push * mb); b.awake = true;
    if (vn > 0) return;
    const ia = a1.copy(rA).cross(n).lengthSq() / a.inertia; const ib = a2.copy(rB).cross(n).lengthSq() / b.inertia;
    const j = (-1.42 * vn) / (ma + mb + ia + ib);
    a.applyImpulse(a3.copy(n).multiplyScalar(j), pt); b.applyImpulse(a3.copy(n).multiplyScalar(-j), pt);
    // a little friction makes glancing hits spin
    a3.copy(vr).addScaledVector(n, -vn); const vt = a3.length();
    if (vt > 0.01) { a3.multiplyScalar(-Math.min(0.25 * j, vt / (ma + mb + ia + ib)) / vt); a.applyImpulse(a3, pt); a3.negate(); b.applyImpulse(a3, pt); }
    a.sync(); b.sync();
    if (this.onHit && -vn > 0.25) this.onHit(a, b, pt, -vn);
  }
}

/** a cable: chain of points that remembers its frozen whip shape */
export class Rope {
  constructor(o) {
    this.n = o.n || 18; this.homes = o.home; this.starts = o.start; this.r = o.r || 0.03; this.pinA = o.pinA; this.pinB = o.pinB; this.stiff = o.stiff || 9;
    this.p = o.home.map((v) => v.clone()); this.v = o.home.map(() => V()); this.awake = true;
    this.len = []; for (let i = 1; i < this.n; i++) this.len.push(o.home[i].distanceTo(o.home[i - 1]));
    this.grab = -1; this.target = V(); this.prev = this.p.map((v) => v.clone());
  }
  step(dt) {
    const { p, v, n: N } = this;
    for (let i = 0; i < N; i++) {
      this.prev[i].copy(p[i]);
      v[i].addScaledVector(a1.copy(this.homes[i]).sub(p[i]), this.stiff * dt);
      if (i > 0 && i < N - 1) { a1.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); a2.copy(this.homes[i - 1]).add(this.homes[i + 1]).multiplyScalar(0.5).sub(this.homes[i]); v[i].addScaledVector(a1.sub(a2), 60 * dt); }
      if (i === this.grab) v[i].addScaledVector(a1.copy(this.target).sub(p[i]), 420 * dt).multiplyScalar(Math.exp(-22 * dt));
      v[i].multiplyScalar(Math.exp(-1.5 * dt)); p[i].addScaledVector(v[i], dt);
    }
    if (this.pinA) p[0].copy(this.pinA()); if (this.pinB) p[N - 1].copy(this.pinB());
    for (let it = 0; it < 5; it++) for (let i = 1; i < N; i++) {
      a1.copy(p[i]).sub(p[i - 1]); const d = a1.length() || 1e-4; const wa = i - 1 === this.grab || (i === 1 && this.pinA) ? 0 : 1; const wb = i === this.grab || (i === N - 1 && this.pinB) ? 0 : 1; if (wa + wb === 0) continue;
      a1.multiplyScalar(((d - this.len[i - 1]) / d / (wa + wb)) * 0.9); p[i - 1].addScaledVector(a1, wa); p[i].addScaledVector(a1, -wb);
    }
    for (let i = 0; i < N; i++) { v[i].copy(p[i]).sub(this.prev[i]).multiplyScalar(1 / dt); if (v[i].lengthSq() > 200) v[i].setLength(14); }
  }
}
