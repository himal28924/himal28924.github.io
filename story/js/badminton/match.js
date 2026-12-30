// The match: rules, both players, the shuttle. Nothing is drawn here, view code listens to `on(event, data)`.
import { COURT, fly, predict, stroke, netTop } from './flight.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
export const LEVELS = { // speed m/s, react s, err: how wide the shots scatter, slip: how often he simply gets one wrong, smash: how often and how hard, pace: how fast time runs
  easy: { speed: 2.6, react: 0.42, err: 0.5, slip: 0.13, smash: 0.08, power: 32, away: 0.3, pace: 0.8 },
  medium: { speed: 3.35, react: 0.3, err: 0.4, slip: 0.08, smash: 0.22, power: 42, away: 0.5, pace: 0.9 },
  hard: { speed: 4.5, react: 0.18, err: 0.28, slip: 0.045, smash: 0.42, power: 60, away: 0.75, pace: 1 },
};
const LENGTH = { 5: { win: 5, cap: 5 }, 11: { win: 11, cap: 15 }, 21: { win: 21, cap: 30 } }; // 11 and 21: two points clear, up to the cap
const REACH = 1.3; const TOP = 2.75; const RUN = 4.9;

export class Match {
  constructor({ level = 'medium', length = 11, help = true, on = () => {} } = {}) {
    this.L = LEVELS[level]; this.len = LENGTH[length] || LENGTH[11]; this.help = help; this.on = on; this.score = { me: 0, foe: 0 }; this.server = 'me'; this.move = { x: 0, z: 0 }; this.aim = 0; this.rally = 0; this.best = 0; this.fastest = 0;
    this.me = { x: 0.7, z: 2.7, vx: 0, vz: 0 }; this.foe = { x: -0.7, z: -3.6, vx: 0, vz: 0, plan: null, swing: null }; this.p = { x: 0, y: 1, z: 2 }; this.v = { x: 0, y: 0, z: 0 }; this.t = 0; this.press = null; this.cool = 0; this.hands = 0; this.ready();
  }
  get pace() { return this.L.pace; }
  // ---------- serving ----------
  /** both walk to their service courts: right side when the server's score is even */
  ready() { this.down = false; const s = this.score[this.server] % 2 ? -1 : 1; this.box = s; this.state = 'serve'; this.wait = this.server === 'foe' ? 1.7 : 0.5; this.last = null; this.path = null; this.press = null; this.rally = 0; this.spots = this.server === 'me' ? { me: { x: s * 0.65, z: 2.65 }, foe: { x: -s * 0.95, z: -3.7 } } : { foe: { x: -s * 0.65, z: -2.65 }, me: { x: s * 0.95, z: 3.7 } }; this.on('ready', { server: this.server }); }
  holdShuttle() { const mine = this.server === 'me'; const q = mine ? this.me : this.foe; const d = mine ? -1 : 1; Object.assign(this.p, { x: q.x + (mine ? -0.1 : 0.1), y: mine ? 1.14 : 1.02, z: q.z + d * (mine ? 0.8 : 0.5) }); Object.assign(this.v, { x: 0, y: -0.4, z: d * 0.4 }); }
  serve(who, kind) {
    const s = who === 'me' ? -1 : 1; const deep = kind === 'deep'; const side = who === 'me' ? -this.box : this.box; const err = who === 'me' ? 0.14 : this.L.err * 0.3; const ax = who === 'me' ? clamp(this.aim * side, 0.25, 2.2) : 0.4 + Math.random() * 1.5;
    this.launch(who, deep ? 'high serve' : 'low serve', { x: side * ax + gauss() * err, z: s * (deep ? 6.1 : 2.42) + s * gauss() * err }, deep ? { angle: 58 } : { angle: 16, clear: 0.12 }, 0); this.state = 'rally';
  }
  // ---------- a stroke ----------
  launch(who, kind, to, how, wobble) {
    const v = stroke(this.p, to, how); const k = 1 + gauss() * wobble * 0.05; const up = gauss() * wobble * 0.02 * v.speed; this.v.x = v.x * k; this.v.y = v.y * k + up; this.v.z = v.z * k; const speed = Math.hypot(this.v.x, this.v.y, this.v.z); this.last = who; this.rally++; this.path = predict(this.p, this.v); this.since = 0; this.press = null; this.clipped = false; if (who === 'me') { this.fastest = Math.max(this.fastest, speed * 3.6); this.planFoe(); } else this.foe.plan = null;
    this.on('hit', { who, kind, kmh: speed * 3.6, at: { ...this.p } });
  }
  /** the end of the path, and whether that is in the court of whoever has to play it */
  lands() { const e = this.path[this.path.length - 1]; const side = this.last === 'me' ? -1 : 1; return { x: e.x, z: e.z, net: !!this.path.net, good: !this.path.net && this.inside(e, side) }; }
  inside(e, side) { const m = 0.025; const z = e.z * side; if (z < -0.01 || z > COURT.half + m || Math.abs(e.x) > COURT.single + m) return false; if (this.rally === 1) return z > COURT.short - m && e.x * (side > 0 ? this.box : -this.box) > -m; return true; }
  /** the first point on the way where a player at `q` can be in time */
  meet(q, side, speed, react, top) { let best = null; for (const c of this.path) { if (c.t < this.since || c.z * side < 0.3) continue; if (c.y > top || c.y < 0.22) continue; const spot = { x: c.x + side * -0.3, z: c.z + side * 0.6 }; const d = Math.hypot(spot.x - q.x, spot.z - q.z); best = { ...c, spot, ok: Math.max(0, d - 0.45) / speed + react <= c.t - this.since }; if (best.ok) return best; } return best; }
  planFoe() { const L = this.L; const e = this.lands(); const f = this.foe; const slip = Math.max(Math.abs(e.x) - COURT.single, -e.z - COURT.half); f.plan = null; f.react = L.react * (0.8 + Math.random() * 0.4); if (e.net) return; if (!e.good && Math.random() < clamp(0.35 + slip * 2.2, 0, 0.97)) { f.leave = true; return; } f.leave = false; f.plan = this.meet(f, -1, L.speed, f.react, 2.45); }
  foeHits() {
    const L = this.L; const f = this.foe; const y = this.p.y; const deep = -this.p.z > 3.4; const far = Math.hypot(f.x - f.plan.spot.x, f.z - f.plan.spot.z); f.plan = null; const r = Math.random(); let kind = y > 2.05 ? (r < L.smash ? 'smash' : r < 0.62 + L.smash * 0.2 ? 'clear' : 'drop') : y > 1.35 ? (r < 0.35 ? 'drive' : r < 0.7 ? 'lift' : 'drop') : r < 0.62 || deep ? 'lift' : 'net shot';
    const open = Math.random() < L.away ? -Math.sign(this.me.x || 1) : Math.sign(Math.random() - 0.5); const x = open * (0.4 + Math.random() * (1.2 + L.away)) + gauss() * L.err; this.play('foe', kind, x, L.err + far * 0.35, Math.random() < L.slip + far * 0.06);
  }
  play(who, kind, x, err, wrong) {
    if (wrong) { if (Math.random() < 0.5) { this.launch(who, kind, { x: Math.sign(x || 1) * (3 + Math.random() * 0.6), z: (who === 'me' ? -1 : 1) * 4.6 }, { angle: 24 }, 0); return; } this.launch(who, kind, { x, z: (who === 'me' ? -1 : 1) * 2.6 }, { angle: this.p.y > 2 ? -8 : 14, clear: -0.5 - Math.random() * 0.3 }, 0); return; } // wide, or into the net
    const s = who === 'me' ? -1 : 1; const z = (d) => s * (d + gauss() * err); const y = this.p.y; const power = who === 'me' ? 58 : this.L.power * (0.9 + Math.random() * 0.2); const w = err * 1.1;
    if (kind === 'smash') this.launch(who, kind, { x, z: z(4.6) }, { speed: power, clear: 0.1 }, w * 0.5); else if (kind === 'clear') this.launch(who, kind, { x, z: z(5.95) }, { angle: 38 }, w); else if (kind === 'lift') this.launch(who, kind, { x, z: z(5.9) }, { angle: 56 }, w); else if (kind === 'drive') this.launch(who, kind, { x, z: z(4.9) }, { angle: y < 1.6 ? 6 : 0, clear: 0.14 }, w); else if (kind === 'drop') this.launch(who, kind, { x, z: z(1.7) }, { angle: y > 2 ? -2 : 14, clear: 0.14 }, w * 0.6); else this.launch(who, kind, { x, z: z(0.95) }, { angle: 42, clear: 0.1 }, w * 0.5);
  }
  // ---------- the visitor ----------
  /** want: 'deep' (clear or lift), 'soft' (drop or net shot) or 'smash' */
  swing(want) {
    if (this.state === 'serve') { if (this.server === 'me' && this.wait <= 0 && !this.press) { this.on('swing', {}); this.serve('me', want); this.cool = 0.4; } return; }
    if (this.state !== 'rally' || this.cool > 0 || this.press) return; this.press = { want, age: 0, d: 9 }; this.on('swing', {});
  }
  tryHit(dt) {
    const q = this.press; if (!q) return; q.age += dt; const late = this.help ? 0.42 : 0.24; if (this.last === 'foe' && this.p.z > 0.02 && q.age > 0.06) {
      const d = Math.hypot(this.p.x - this.me.x - 0.3, this.p.z - this.me.z + 0.6); const can = d < REACH && this.p.y < TOP && this.p.y > 0.12; if (can && (d < 0.4 || d > q.d || q.age > late - 0.03)) { this.meHits(q.want, d, q.age); return; } q.d = d; }
    if (q.age > late) { this.press = null; this.cool = 0.32; this.on('miss', {}); }
  }
  meHits(want, d, age) {
    const y = this.p.y; const kind = want === 'smash' ? (y > 1.95 ? 'smash' : 'drive') : want === 'deep' ? (y > 1.75 ? 'clear' : 'lift') : y > 1.5 || this.p.z > 3 ? 'drop' : 'net shot'; const early = Math.max(0, age - 0.2); const err = (this.help ? 0.14 : 0.2) + Math.max(0, d - 0.45) * 0.45 + early * 0.6; this.cool = 0.3; this.on('touch', { clean: err < 0.24, late: d > 0.8 }); this.play('me', kind, clamp(this.aim, -2.35, 2.35) + gauss() * err, err);
  }
  /** when and where the visitor should meet it; null when it is not coming, or going out */
  hint() { if (this.state !== 'rally' || this.last !== 'foe' || !this.path) return null; const e = this.lands(); if (e.net) return null; const m = this.meet(this.me, 1, RUN, 0, 2.5); return m && { ...m, in: m.t - this.since, out: !e.good }; }
  // ---------- time ----------
  walk(q, tx, tz, top, dt, acc = 16) { const dx = tx - q.x; const dz = tz - q.z; const d = Math.hypot(dx, dz); const s = Math.min(top, d * 7); const wx = d > 0.01 ? dx / d * s : 0; const wz = d > 0.01 ? dz / d * s : 0; this.push(q, wx, wz, dt, acc); }
  push(q, wx, wz, dt, acc) { const k = Math.min(1, acc * dt); q.vx += (wx - q.vx) * k; q.vz += (wz - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; }
  update(real) {
    const dt = real * this.pace; this.t += dt; this.cool -= dt; const { me, foe, L } = this;
    if (this.state === 'serve') { this.wait -= dt; this.walk(me, this.spots.me.x, this.spots.me.z, 4, dt); this.walk(foe, this.spots.foe.x, this.spots.foe.z, 3.4, dt); this.holdShuttle(); if (this.server === 'foe' && this.wait <= 0) this.serve('foe', Math.random() < 0.6 ? 'soft' : 'deep'); return; }
    // the visitor: the keys decide. With help on he runs by himself while no key is held
    const live = this.state === 'rally'; const { x, z } = this.move; if (x || z) { const n = Math.hypot(x, z); this.push(me, x / n * RUN, z / n * RUN, dt, 13); this.hands = 0.35; } else { this.hands -= dt; let to = null; if (live && this.help && this.hands <= 0) { const h = this.hint(); to = h ? (h.out ? null : h.spot) : this.last === 'me' ? { x: 0, z: 3.7 } : null; } if (to) this.walk(me, to.x, to.z, RUN, dt); else this.push(me, 0, 0, dt, 14); }
    me.x = clamp(me.x, -3.6, 3.6); me.z = clamp(me.z, 0.75, 7.6);
    // the rival
    if (live) { this.since += dt; const pl = foe.plan; if (this.last === 'me' && pl && this.since > foe.react) this.walk(foe, pl.spot.x, pl.spot.z, L.speed, dt); else if (this.last === 'me') this.push(foe, 0, 0, dt, 12); else this.walk(foe, 0, -3.7, L.speed * 0.8, dt); } else this.push(foe, 0, 0, dt, 8); foe.z = Math.min(foe.z, -0.75);
    if (this.state === 'point') { this.wait -= dt; if (this.wait <= 0) { if (this.done) { this.state = 'over'; this.on('over', { won: this.score.me > this.score.foe }); } else { this.ready(); return; } } }
    if (this.state === 'over' || this.down) { return; }
    // the shuttle, with the net in the way
    const z0 = this.p.z; const y0 = this.p.y; const vz = this.v.z; fly(this.p, this.v, dt); if (z0 * this.p.z < 0 && !this.clipped && Math.abs(this.p.x) < COURT.double) { const y = y0 + (this.p.y - y0) * z0 / (z0 - this.p.z); const top = netTop(this.p.x); if (y < top - 0.03) { this.p.z = Math.sign(z0) * 0.04; this.p.y = y; this.v.x *= 0.1; this.v.z = -vz * 0.03; this.v.y = Math.min(0, this.v.y * 0.2); this.clipped = true; this.on('net', { x: this.p.x, y, hard: Math.abs(vz) }); } else if (y < top + 0.025) { this.v.x *= 0.5; this.v.z *= 0.35; this.v.y = Math.abs(this.v.y) * 0.2 + 0.5; this.clipped = true; this.path = predict(this.p, this.v); this.since = 0; if (this.last === 'me') this.planFoe(); this.on('net', { x: this.p.x, y, hard: 4, cord: true }); } }
    if (live) { const pl = this.foe.plan; if (this.last === 'me' && pl && this.since >= pl.t) { const d = Math.hypot(foe.x - pl.spot.x, foe.z - pl.spot.z); if (d < 0.75) { this.foeHits(); return; } foe.plan = null; this.on('foeMiss', {}); } this.tryHit(dt); }
    if (this.p.y <= 0.03) { this.p.y = 0.03; this.land(); }
  }
  land() {
    this.on('floor', { ...this.p }); this.down = true; if (this.state !== 'rally') return; const side = this.last === 'me' ? -1 : 1; const good = this.inside(this.p, side); const other = this.last === 'me' ? 'foe' : 'me'; const won = good ? this.last : other; const why = good ? 'in' : this.p.z * side < 0 ? 'net' : this.rally === 1 ? 'fault' : 'out';
    this.score[won]++; this.server = won; this.best = Math.max(this.best, this.rally); const { me, foe } = this.score; const hi = Math.max(me, foe); this.done = hi >= this.len.cap || (hi >= this.len.win && (Math.abs(me - foe) >= 2 || this.len.cap === this.len.win)); this.state = 'point'; this.wait = 1.9; this.press = null; this.on('point', { won, why, last: this.last, rally: this.rally, done: this.done, at: { ...this.p } });
  }
}
