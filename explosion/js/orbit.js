// Turns the camera all the way round: drag anywhere that is not a thing to grab, or hold Z and X. Shared by the Nepal page and the walkable worlds.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0); const PI2 = Math.PI * 2; const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const d = new THREE.Vector3(); const right = new THREE.Vector3();
export class Orbit {
  constructor(reduce) { this.reduce = reduce; this.yaw = this.pitch = this.toYaw = this.toPitch = 0; this.on = false; this.moved = false; this.x = this.y = 0; }
  start(x, y) { this.on = true; this.moved = false; this.x = x; this.y = y; }
  /** true once the pointer has gone far enough to be a drag and not a click */
  drag(x, y) { if (!this.on) return false; if (!this.moved && Math.hypot(x - this.x, y - this.y) < 8) return false; if (this.moved) this.turn(-(x - this.x) * 0.0055, (y - this.y) * 0.004); this.moved = true; this.x = x; this.y = y; return true; }
  /** returns true when this was a drag, so it must not count as a click */
  end() { const m = this.on && this.moved; this.on = this.moved = false; return m; }
  turn(yaw, pitch = 0) { this.toYaw += yaw; this.toPitch = clamp(this.toPitch + pitch, -0.45, 0.65); }
  /** back to the front, the short way round */
  reset() { const w = Math.round(this.yaw / PI2) * PI2; this.yaw -= w; this.toYaw = this.toPitch = 0; }
  snap() { this.yaw = this.pitch = this.toYaw = this.toPitch = 0; this.on = this.moved = false; }
  keys(dt, left, rightKey) { const k = (left ? 1 : 0) - (rightKey ? 1 : 0); if (k) this.turn(k * dt * 1.9); }
  update(dt) { const k = 1 - Math.exp(-dt * (this.reduce ? 40 : this.on ? 18 : 6)); this.yaw += (this.toYaw - this.yaw) * k; this.pitch += (this.toPitch - this.pitch) * k; }
  /** 0 seen from the front, 1 as soon as it is clearly turned */
  get amount() { return clamp((Math.abs(this.yaw) + Math.abs(this.pitch)) / 0.35, 0, 1); }
  /** turns camera place p and look point l around pivot q. room: [x0, y0, z0, x1, y1, z1] the camera has to stay inside; it moves closer instead of going through a wall. lift: extra height, in radians */
  apply(p, l, q, room, lift = 0) {
    if (this.amount < 1e-4) return; const keep = this.amount;
    for (const v of [p, l]) v.sub(q).applyAxisAngle(UP, this.yaw).add(q);
    d.copy(p).sub(l); const el = Math.asin(clamp(d.y / d.length(), -1, 1)); const to = clamp(el + this.pitch + lift, Math.min(el, 0.03), Math.max(el, 1.3)); right.crossVectors(UP, d).normalize(); if (right.lengthSq() > 0.5) { d.applyAxisAngle(right, el - to); p.copy(l).add(d); }
    if (!room) return; let t = 1; const a = ['x', 'y', 'z']; for (let i = 0; i < 3; i++) { const c = a[i]; const g = p[c] - l[c]; if (p[c] < room[i] && g < 0) t = Math.min(t, (room[i] - l[c]) / g); if (p[c] > room[i + 3] && g > 0) t = Math.min(t, (room[i + 3] - l[c]) / g); }
    if (t < 1) p.sub(l).multiplyScalar(1 + (clamp(t, 0.12, 1) - 1) * keep).add(l);
  }
}
