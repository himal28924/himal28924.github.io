// Stop 3: three blocks move from a dusty old machine into a clean new one, which then starts and routes suitcases.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, FONT, ball, box, clamp, cyl, ease, glow, mix, outline, panel, rbox, rng, smooth, v3 } from '../../wkit.js';
import * as snd from '../../audio.js';
import { C, SORTS, Track, beltMat, stage } from './parts.js';

const FRONT = 1.05; const SLOTS = [v3(0.82, 1.2, 0.6), v3(1.5, 1.2, 0.6), v3(2.18, 1.2, 0.6)]; const OLD = [v3(-2.2, 1.42, 0.56), v3(-1.42, 0.92, 0.56), v3(-0.92, 1.56, 0.56)]; const TINT = [C.amber, 0x4fc3c8, 0xf0705a];
const RATE = 1.25; const RUN = 1.35; const PER = 9; const LANE = [0x5aa7ea, 0xffb03a];

/** the three shapes: a gear, a hexagon and a cross. grow makes the hole a little larger than the block */
function shape(b, i, grow, depth, c, p = [0, 0, 0]) {
  const r = 0.24 + grow; const X = Math.PI / 2; if (i === 0) { b.add(cyl(r * 0.82, r * 0.82, depth, 22), { p, r: [X, 0, 0], c }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.add(box(r * 0.36, r * 0.42, depth), { p: [p[0] + Math.cos(a) * r * 0.86, p[1] + Math.sin(a) * r * 0.86, p[2]], r: [0, 0, a + X], c }); } } else if (i === 1) b.add(cyl(r * 1.06, r * 1.06, depth, 6), { p, r: [X, 0, 0], c }); else b.add(box(r * 2, r * 0.86, depth), { p, c }).add(box(r * 0.86, r * 2, depth), { p, c }); return b;
}

export function modules(ctx, x, z, ry) {
  const { scene, reduce, fx, bags } = ctx; const S = stage(scene, x, z, ry); const { g, lines } = S; const R = rng(9);
  // the old machine, a little crooked
  const old = new THREE.Group(); old.position.set(-1.55, 0, 0); old.rotation.z = 0.025; const b = new Batch(); const at = (p) => [p.x + 1.55, p.y, p.z];
  b.add(rbox(2.1, 2.0, 1.0, 0.07), { p: [0, 1.08, 0], c: 0x7d6a55 }).add(box(2.2, 0.14, 1.1), { p: [0, 0.07, 0], c: 0x4a3f35 }).add(box(2.14, 0.09, 1.04), { p: [0, 2.02, 0], c: 0xb0a48f }).add(box(1.9, 0.1, 0.03), { p: [0, 0.4, 0.51], c: C.rust }); for (let i = 0; i < 9; i++) b.add(box(R.range(0.15, 0.5), R.range(0.08, 0.26), 0.02), { p: [R.range(-0.8, 0.8), R.range(0.25, 1.9), 0.503], r: [0, 0, R.range(-0.2, 0.2)], c: R.pick([0x6b4a33, 0x8f7c62, C.rust]) });
  OLD.forEach((p, i) => { const [a, y] = at(p); b.add(rbox(0.7, 0.7, 0.06, 0.05), { p: [a, y, 0.51], c: 0x5b4d3f }); shape(b, i, 0.035, 0.03, 0x120f0c, [a, y, 0.55]); }); b.add(cyl(0.12, 0.12, 0.7, 12), { p: [-0.65, 2.4, -0.2], c: 0x5b4d3f }).add(cyl(0.18, 0.18, 0.1, 12), { p: [-0.65, 2.74, -0.2], c: C.rust }).add(cyl(0.17, 0.17, 0.06, 18), { p: [0.55, 0.72, 0.53], r: [Math.PI / 2, 0, 0], c: 0xb0a48f }).add(box(0.02, 0.13, 0.02), { p: [0.58, 0.75, 0.57], r: [0, 0, -0.7], c: C.black }); for (let i = 0; i < 4; i++) b.add(box(0.5, 0.03, 0.03), { p: [-0.62, 0.62 + i * 0.09, 0.52], c: 0x3c332b }); for (let i = 0; i < 7; i++) b.add(ball(0.12, 8, 6), { p: [R.range(-0.95, 0.95), 2.07, R.range(-0.4, 0.45)], s: [1.6, 0.35, 1.1], c: 0xc9bfae });
  const om = b.build(); old.add(om); lines.push(outline(om, 0.012)); g.add(old);

  // the new machine
  const n = new Batch(); n.add(rbox(2.3, 1.78, 1.1, 0.1), { p: [1.5, 1.0, 0], c: C.white }).add(box(2.2, 0.14, 1.0), { p: [1.5, 0.08, 0], c: C.dark }).add(box(2.32, 0.08, 1.12), { p: [1.5, 1.74, 0], c: C.amber }).add(rbox(2.12, 0.82, 0.06, 0.04), { p: [1.5, 1.2, 0.55], c: 0x2a3d50 }).add(rbox(1.0, 0.42, 1.0, 0.05), { p: [1.5, 2.02, -0.25], c: C.steel }).add(box(0.72, 0.36, 0.1), { p: [1.5, 2.04, 0.24], c: C.dark }); SLOTS.forEach((p, i) => shape(n, i, 0.035, 0.03, 0x0b1219, [p.x, p.y, 0.575]));
  const nm = n.build(); g.add(nm); lines.push(outline(nm, 0.014)); const rims = SLOTS.map((p, i) => { const q = shape(new Batch(), i, 0.075, 0.02, 0xffffff, [p.x, p.y, 0.573]).build({ cast: false, receive: false }); q.material = glow(C.amber, 1, { toneMapped: false }); g.add(q); return q; });
  let k3 = 0; const show = panel(2.0, 0.42, 200, (c, w, h) => { c.fillStyle = '#0f1b27'; c.fillRect(0, 0, w, h); c.font = `700 34px ${FONT}`; c.textBaseline = 'middle'; c.fillStyle = k3 === 3 ? '#4fe08a' : '#ffa928'; c.fillText(k3 === 3 ? 'New service is running' : 'New service', 18, h * 0.36); for (let i = 0; i < 3; i++) { c.fillStyle = i < k3 ? '#4fe08a' : '#2f4558'; c.fillRect(18 + i * 124, h * 0.68, 114, 13); } }); show.position.set(1.5, 0.5, 0.565); g.add(show);

  // two lanes that leave from the top of the new machine. The left one goes on to the portal
  const out = S.world(1.5, 2.02, -0.25); const laneL = new Track([out, S.world(0.9, 2.02, -1.35), S.world(-3.4, 2.02, -1.35), [4.4, 0.95, -38.5], [2.2, 0.95, -38.5]], 0.8); const laneR = new Track([out, S.world(2.1, 2.02, -1.35), S.world(4.4, 2.02, -1.35), [10.9, 2.02, -25.6]], 0.8);
  const f = new Batch(); laneL.frame(f, 0.8, { gap: 2.1 }); laneR.frame(f, 0.8, { gap: 2.1 }); f.add(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 24), { p: [S.world(1.5, 0, -1.2)[0], 1.94, S.world(1.5, 0, -1.2)[2]], c: C.dark }); scene.add(f.build()); const bm = beltMat(); const belt = new THREE.Mesh(mergeGeometries([laneL.ribbon(0.8), laneR.ribbon(0.8)]), bm); belt.receiveShadow = true; scene.add(belt);
  const gate = new Batch().add(cyl(0.09, 0.09, 0.5, 12), { c: C.dark }).add(rbox(0.09, 0.26, 1.0, 0.03), { p: [0, 0.06, 0.45], c: C.yellow }).build(); gate.position.set(1.5, 2.25, -1.62); g.add(gate); const spare = LANE.map((c, l) => Array.from({ length: PER }, (_, i) => bags.take(SORTS[(i + l * 2) % 5], c))); const list = []; const lampM = glow(C.red, 1, { toneMapped: false }); const lamp = new THREE.Mesh(mergeGeometries([ball(0.11, 14, 10).translate(0.62, 1.88, 0.2), ball(0.11, 14, 10).translate(2.38, 1.88, 0.2)]), lampM); g.add(lamp);

  // the blocks
  const mods = SLOTS.map((slot, i) => { const q = shape(new Batch(), i, 0, 0.3, TINT[i]); q.add(cyl(0.085, 0.085, 0.34, 14), { r: [Math.PI / 2, 0, 0], c: C.white }).add(cyl(0.045, 0.045, 0.36, 10), { r: [Math.PI / 2, 0, 0], c: C.dark }); const m = q.build(); lines.push(outline(m, 0.018)); g.add(m); return { m, i, slot, home: OLD[i], P: OLD[i].clone(), a: v3(), mode: 'old', k: 0, spin: 0, puff: 0, delay: 0, pop: 0 }; });
  const o = v3(); const aimP = v3(); let held = null; let on = 0; let since = 0; let next = 0; let lane = 0; let gk = 0; let sag = 0; let every = 0; let run = 0; let going = 0;
  const say = ctx.status; const inNew = () => mods.filter((q) => q.mode === 'new').length;
  const dust = (p, c = 14) => fx.emit(S.world(p.x, p.y, 0.8), 0xc9bfae, c, 1.6); const words = () => ['Three good blocks, stuck in an old machine.', 'One moved. Two to go.', 'Two moved. One to go.', 'It runs. Old code, new job, and the suitcases are moving.'][inNew()]; const count = () => say(words());
  const place = (q, to) => { q.a.copy(q.P); q.mode = 'fly'; q.to = to; q.k = 0; if (to === 'new') snd.hit('metal', 0.4, 0.5); };
  const land = (q) => { q.mode = q.to; q.pop = 1; const p = q.to === 'new' ? q.slot : q.home; q.P.copy(p); if (q.to === 'new') { snd.thunk(); fx.emit(S.world(p.x, p.y, 0.8), TINT[q.i], 16, 2.2); k3 = inNew(); show.redraw(); if (k3 === 3 && !on) { on = 1; since = 0; next = 0.9; snd.powerUp(); snd.fixed(); me.first = true; me.swap(true); } count(); } else { snd.hit('heavy', 0.5, 0.6); dust(p); k3 = inNew(); show.redraw(); } };
  const take = (q) => { if (q.mode === 'old') { dust(q.home, 22); sag = 1; snd.hit('board', 0.5, 0.6); } else if (q.mode === 'new' && on) { on = 0; snd.powerDown(); me.swap(false); } };
  const me = {
    S, on: false, first: false, swap() {}, laneL, get running() { return on; }, get run() { return run; },
    next() { if (on) { next = 0; snd.click(); going = 1; return; } const q = mods.find((e) => e.mode === 'old'); if (q) { take(q); place(q, 'new'); } }, reset() { if (held || mods.some((q) => q.mode === 'fly')) return; mods.forEach((q, i) => { take(q); place(q, 'old'); q.k = -i * 0.25; }); say('Back into the old machine. Again?'); },
    far: { hit: (i) => !!me.pick(i) || S.miss(i, o.set(-1.55, 1.1, 0.3)) < 1 || S.miss(i, o.set(1.5, 1.1, 0.3)) < 1, run: () => me.next() },
    enter() { me.on = true; return words(); }, leave() { me.on = false; me.up(); }, pick(i) { let best = null; let d = 0.42; for (const q of mods) if (q.mode !== 'fly') { const e = S.miss(i, q.m.position); if (e < d) { d = e; best = q; } } return best; }, hover: (i) => !!me.pick(i),
    down(i) { const q = me.pick(i); if (!q) return false; take(q); held = q; q.was = q.mode; q.mode = 'held'; k3 = inNew(); show.redraw(); me.move(i); return true; }, move(i) { S.point(i, FRONT, aimP); aimP.x = clamp(aimP.x, -3, 3); aimP.y = clamp(aimP.y, 0.3, 2.7); if (held && held.was === 'old' && Math.hypot(aimP.x - held.slot.x, aimP.y - held.slot.y) < 0.2) { const q = held; held = null; place(q, 'new'); q.k = 0.5; } },
    up() { if (!held) return; const q = held; held = null; place(q, Math.hypot(aimP.x - q.slot.x, aimP.y - q.slot.y) < 0.6 || (q.P.x > 0.2 && q.was === 'old') ? 'new' : 'old'); if (q.to === 'old') say('Not that slot. Match the shape.'); },
    update(dt, t, player) {
      S.near(player); since += dt; const speed = on ? RUN * smooth(since / 0.8) : 0; run += (speed - run) * ease(dt, 6); bm.map.offset.y -= run * dt; sag *= Math.exp(-dt * 5); old.rotation.z = 0.025 + sag * 0.03 * Math.sin(t * 28) + (3 - inNew()) * 0.002; old.scale.y = 1 - sag * 0.03;
      for (const q of mods) {
        q.pop *= Math.exp(-dt * 7); let wob = 0; if (q.mode === 'held') { q.P.lerp(aimP, ease(dt, 20)); wob = clamp((aimP.x - q.P.x) * 1.2, -0.6, 0.6); } else if (q.mode === 'fly') { q.k += dt / (reduce ? 0.35 : 0.72); const to = q.to === 'new' ? q.slot : q.home; const u = clamp(q.k); const a = smooth(clamp(u / 0.72)); o.set(to.x, to.y, FRONT + 0.1); q.P.lerpVectors(q.a, o, a); if (q.k > 0) { q.P.z = mix(q.a.z, FRONT + 0.1, smooth(clamp(u / 0.25))); q.P.y += Math.sin(a * Math.PI) * 0.45; } if (u > 0.78) q.P.z = mix(FRONT + 0.1, to.z, ((u - 0.78) / 0.22) ** 2); wob = Math.sin(a * Math.PI) * -0.7; if (u >= 1) land(q); }
        if (q.mode === 'new' && on) q.spin += dt * (q.i === 1 ? -1.6 : 1.6) * smooth(since); else if (q.mode !== 'new') q.spin *= Math.exp(-dt * 5); q.m.position.copy(q.P); q.m.rotation.z = q.spin + wob; const s = (q.mode === 'held' ? 1.12 : 1) * (1 + q.pop * 0.22 * Math.sin(q.pop * 9)); q.m.scale.set(s, s, 1);
        const free = q.mode !== 'new'; rims[q.i].material.color.set(free ? (q === held || (q.mode === 'fly' && q.to === 'new') ? 0xffffff : TINT[q.i]) : C.green).multiplyScalar(free ? (q === held ? 1 : 0.7 + 0.3 * Math.sin(t * 3 + q.i)) : 1);
      }
      nm.position.y = on && since < 0.7 && !reduce ? Math.abs(Math.sin(since * 26)) * 0.03 * (1 - since / 0.7) : 0; lampM.color.set(on ? C.green : C.red).multiplyScalar(on ? 1 : 0.55 + 0.3 * Math.sin(t * 2));
      if (on) { next -= dt; if (next <= 0 && spare[1 - lane].length) { next = RATE; lane = 1 - lane; list.push({ b: spare[lane].shift(), lane, s: 0, age: 0 }); if (me.on) snd.hit('plastic', 0.35, 0.5); if (going) { going = 0; fx.emit(S.world(1.5, 2.4, -0.3), LANE[lane], 12, 2); } } }
      gk += ((lane ? 1 : -1) - gk) * ease(dt, 9); gate.rotation.y = gk * 0.6; for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.s += run * dt; p.age += dt; const T = p.lane ? laneL : laneR; const h = T.at(p.s, o); const e = clamp(p.s * 1.6) * clamp((T.total - p.s) * 2); p.b.put(o.x, o.y + 0.02 + Math.max(0, 0.25 - p.age) * 1.2, o.z, h + (p.lane ? 0.5 : -0.5) * Math.PI, 1.1 * e); if (p.s >= T.total) { p.b.hide(); spare[p.lane].push(p.b); list.splice(i, 1); } }
    } };
  return me;
}
