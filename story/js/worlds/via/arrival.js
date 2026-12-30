// Stop 1: out of the airport, into the cold. Put on the coat, or go straight back inside.
import * as THREE from 'three';
import { Batch, box, rbox, cyl, ball, ring, panel, outline, toon, ease, smooth, clamp, v3, FONT } from '../../wkit.js';
import { bar, spring, onZ, hits, hitsBox } from './bits.js';
import { C, winter } from './campus.js';

const X = -5.4; const F = 9; const POS = [X, 11.2]; const PEG = [-3.25, 1.5, 10.3]; const COAT = 0xf2ab27; const FUR = 0xf6ead6;
const coatBody = (b, y = 0) => b.add(rbox(0.64, 0.7, 0.44, 0.15, 3), { p: [0, y, 0], c: COAT }).add(rbox(0.05, 0.6, 0.02, 0.01, 1), { p: [0, y, 0.222], c: 0x7a4a18 }).add(rbox(0.17, 0.14, 0.04, 0.02, 1), { p: [-0.17, y - 0.14, 0.215], c: 0xd88f18 }).add(rbox(0.17, 0.14, 0.04, 0.02, 1), { p: [0.17, y - 0.14, 0.215], c: 0xd88f18 }).add(ring(0.2, 0.085, 8, 18), { p: [0, y + 0.36, 0], r: [Math.PI / 2, 0, 0], c: FUR });

export function arrival(ctx) {
  const { scene, player, snd, status, live, colliders, fx, reduce } = ctx;
  // ---------- the arrivals hall ----------
  const b = new Batch(); const L = -8.5; const R = -3.7; const B = 5.6; const mid = (L + R) / 2; const w = R - L;
  b.add(box(w, 0.08, F - B), { p: [mid, 0.0, (F + B) / 2], c: 0xe9dcc4 }).add(rbox(w + 0.9, 0.3, F - B + 1.5, 0.08, 1), { p: [mid, 3.25, (F + B) / 2 + 0.3], c: C.white }).add(rbox(w + 0.7, 0.22, F - B + 1.2, 0.1, 2), { p: [mid, 3.46, (F + B) / 2 + 0.25], c: C.snow }).add(box(w, 3.1, 0.15), { p: [mid, 1.55, B], c: 0xf2c98c }).add(box(0.15, 3.1, F - B), { p: [L, 1.55, (F + B) / 2], c: 0xe9b777 }).add(box(0.15, 3.1, F - B), { p: [R, 1.55, (F + B) / 2], c: 0xe9b777 });
  for (const x of [L, X - 1, X + 1, R]) b.add(box(0.12, 3.1, 0.14), { p: [x, 1.55, F], c: C.dark }); b.add(box(w, 0.14, 0.16), { p: [mid, 2.45, F], c: C.dark }).add(box(w, 0.1, 0.16), { p: [mid, 3.06, F], c: C.dark });
  // inside: a radiator, a bench, warm lamps
  for (let i = 0; i < 9; i++) b.add(rbox(0.1, 0.75, 0.12, 0.04, 1), { p: [X - 0.5 + i * 0.125, 0.6, B + 0.2], c: 0xe4572e }); b.add(rbox(1.3, 0.1, 0.5, 0.03, 1), { p: [L + 1, 0.5, 7], c: C.wood }).add(box(0.1, 0.5, 0.4), { p: [L + 0.6, 0.25, 7], c: C.dark }).add(box(0.1, 0.5, 0.4), { p: [L + 1.4, 0.25, 7], c: C.dark }); for (let i = 0; i < 3; i++) b.add(ball(0.16, 12, 8), { p: [L + 1 + i * 1.4, 2.75, 7.6], c: 0xfff2bd });
  for (let i = 0; i < 13; i++) b.add(new THREE.ConeGeometry(0.045, 0.2 + (i * 7 % 5) * 0.06, 6), { p: [L - 0.2 + i * 0.42, 3.0 - (i * 7 % 5) * 0.03, F + 0.98], r: [Math.PI, 0, 0], c: 0xd5ecfa });
  for (const s of [-1, 1]) bar(b, [X + s * 1.1, 3.4, F + 0.42], [X + s * 1.1, 3.75, F + 0.42], 0.04, C.dark);
  // coat stand and suitcase
  const [px, , pz] = PEG; bar(b, [px, 0, pz - 0.28], [px, 2.15, pz - 0.28], 0.045, 0x8a5a36, 8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.7; bar(b, [px, 0.22, pz - 0.28], [px + Math.cos(a) * 0.36, 0.02, pz - 0.28 + Math.sin(a) * 0.36], 0.035, 0x8a5a36); } bar(b, [px, 1.98, pz - 0.28], [px, 2.06, pz + 0.02], 0.028, 0x8a5a36); b.add(ball(0.07, 10, 8), { p: [px, 2.2, pz - 0.28], c: 0x8a5a36 });
  const sx = X - 0.95; const sz = 11.0; b.add(rbox(0.56, 0.78, 0.3, 0.07, 2), { p: [sx, 0.5, sz], r: [0, 0.35, 0], c: 0x2f8f8a }).add(rbox(0.5, 0.05, 0.32, 0.02, 1), { p: [sx, 0.62, sz], r: [0, 0.35, 0], c: 0x1f6864 }).add(rbox(0.5, 0.05, 0.32, 0.02, 1), { p: [sx, 0.36, sz], r: [0, 0.35, 0], c: 0x1f6864 }); bar(b, [sx - 0.13, 0.88, sz + 0.05], [sx - 0.13, 1.16, sz + 0.05], 0.016, C.dark); bar(b, [sx + 0.13, 0.88, sz - 0.05], [sx + 0.13, 1.16, sz - 0.05], 0.016, C.dark); bar(b, [sx - 0.15, 1.16, sz + 0.055], [sx + 0.15, 1.16, sz - 0.055], 0.022, C.dark); for (const k of [-0.18, 0.18]) b.add(cyl(0.06, 0.06, 0.06, 10), { p: [sx + k, 0.06, sz], r: [Math.PI / 2, 0, 0], c: C.dark });
  scene.add(b.build()); colliders.push([L - 0.1, B - 0.1, R + 0.1, B + 1.3], [L - 0.1, B, L + 0.15, F], [R - 0.15, B, R + 0.1, F], [L, F - 0.1, X - 0.95, F + 0.1], [X + 0.95, F - 0.1, R, F + 0.1], [px, pz - 0.28, 0.2], [sx, sz, 0.12]);
  const pane = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.26, depthWrite: false }); const g = new Batch(); g.add(box(X - 1 - L, 3, 0.03), { p: [(L + X - 1) / 2, 1.5, F] }).add(box(R - X - 1, 3, 0.03), { p: [(R + X + 1) / 2, 1.5, F] }); scene.add(g.build({ material: pane, cast: false, receive: false }));
  const doors = [-1, 1].map((s) => { const d = new Batch().add(box(0.98, 0.07, 0.07), { p: [0, 2.32, 0], c: C.dark }).add(box(0.98, 0.12, 0.07), { p: [0, 0.1, 0], c: C.dark }).add(box(0.06, 2.3, 0.07), { p: [-0.46, 1.2, 0], c: C.dark }).add(box(0.06, 2.3, 0.07), { p: [0.46, 1.2, 0], c: C.dark }).build(); const q = new THREE.Mesh(box(0.9, 2.2, 0.02), pane); q.position.y = 1.2; d.add(q); d.position.set(X + s * 0.49, 0, F + 0.03); scene.add(d); return { d, s }; });
  const word = panel(2.9, 0.56, 130, (c, W, H) => { c.fillStyle = '#f2b632'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b2230'; c.font = `680 ${H * 0.66}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Arrivals', W / 2, H / 2 + 3); }); word.position.set(X, 3.93, F + 0.5); scene.add(word);
  // ---------- the coat: once on the stand, once on him ----------
  const coat = new THREE.Group(); const cb = coatBody(new Batch(), -0.1); for (const s of [-1, 1]) cb.add(cyl(0.1, 0.085, 0.55, 12), { p: [s * 0.36, -0.12, 0], r: [0, 0, s * 0.16], c: COAT }).add(cyl(0.095, 0.095, 0.08, 12), { p: [s * 0.405, -0.38, 0], r: [0, 0, s * 0.16], c: FUR }); coat.add(outline(cb.build(), 0.022)); scene.add(coat);
  const worn = [new Batch().add(rbox(0.47, 0.62, 0.37, 0.12, 3), { p: [0, 0.14, 0], c: COAT }).add(rbox(0.03, 0.54, 0.02, 0.01, 1), { p: [0, 0.13, 0.186], c: 0x7a4a18 }).add(rbox(0.13, 0.12, 0.04, 0.02, 1), { p: [-0.13, 0, 0.18], c: 0xd88f18 }).add(rbox(0.13, 0.12, 0.04, 0.02, 1), { p: [0.13, 0, 0.18], c: 0xd88f18 }).add(ring(0.145, 0.066, 8, 20), { p: [0, 0.48, 0], r: [Math.PI / 2, 0, 0], c: FUR }).build()]; player.chest.add(outline(worn[0], 0.012)); const sleeve = (g, b) => { const m = outline(b.build(), 0.012); g.add(m); worn.push(m); };
  for (const l of player.limbs) { sleeve(l.arm, new Batch().add(ball(0.092, 12, 8), { c: COAT }).add(cyl(0.09, 0.082, 0.25, 14), { p: [l.s * 0.006, -0.13, 0], c: COAT })); sleeve(l.fore, new Batch().add(ball(0.082, 12, 8), { c: COAT }).add(cyl(0.082, 0.074, 0.19, 14), { p: [0, -0.1, 0], c: COAT }).add(cyl(0.083, 0.083, 0.05, 14), { p: [0, -0.205, 0], c: FUR })); }
  const wear = (v) => worn.forEach((m) => { m.visible = v; }); wear(false); const pop = spring(1, 260, 13); let on = false; let mode = 'hung'; let fly = 0; const from = v3(); const to = v3(); const hang = v3(...PEG); coat.position.copy(hang); let sway = 0; let was = v3();
  const chest = () => to.set(player.pos.x, 1.05, player.pos.z);
  function put(v) { if (v === on && mode !== 'drag') return; from.copy(coat.position); fly = 0; if (v) { mode = 'on'; } else { on = false; wear(false); coat.visible = true; from.copy(chest()); coat.position.copy(from); mode = 'off'; } snd.paper(0.8); }
  function toggle() { if (trip) return; if (mode === 'on' || mode === 'off') return; if (on) { put(false); status('Off again. Still cold, still here.'); } else put(true); }
  // ---------- straight back inside ----------
  let here = false; let trip = 0; let open = 0; let wasOpen = false;
  function inside() { if (trip) return; if (!here) { status('The door is back at Arrivals.'); return; } trip = 0.001; st.r = 7; st.capture = true; status('Nope. Back inside.'); }
  function endTrip() { trip = 0; st.r = 1.5; st.capture = false; }
  // ---------- breath ----------
  const N = 9; const puffs = new THREE.InstancedMesh(ball(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), N); puffs.frustumCulled = false; scene.add(puffs); const P = Array.from({ length: N }, () => ({ p: v3(0, -9, 0), v: v3(), t: 9 })); let next = 0; let pn = 0; const o = new THREE.Object3D(); let wait = 0;
  const breathe = () => { const f = player.turn; for (let i = 0; i < 3; i++) { const q = P[pn++ % N]; q.t = -i * 0.12; q.p.set(player.pos.x + Math.sin(f) * 0.32, 1.52, player.pos.z + Math.cos(f) * 0.32); q.v.set(Math.sin(f) * 0.6 + (i - 1) * 0.22 + 0.25, 0.16 + i * 0.06, Math.cos(f) * 0.55); } };
  const st = {
    id: 'arrival', name: 'Arrival', pos: POS, r: 1.5, ry: 0.12, focus: [X, 1, 10], view: { p: [-4.6, 2.35, 17.6], l: [-4.85, 2.0, 9.6], fov: 41.5, shift: 0.3 },
    say: { place: 'February 2021', title: 'Second try, this time with a coat', text: 'Round one went to the cold: I walked straight back inside. But I hadn’t come all this way to stay in an airport.', how: 'Drag the coat onto me, or walk me back in.', actions: [{ label: 'Coat on or off', run: toggle }, { label: 'Back inside', ghost: true, run: inside }] },
    far: { hit: (i) => mode === 'hung' && hits(i.ray, PEG[0], 1.4, PEG[2], 0.55), run: toggle },
    enter() { here = true; wait = 0.5; if (!on) snd.wind(); setTimeout(() => status(on ? 'Better. Let’s go.' : 'Brrr. Still standing.'), 260); },
    leave() { here = false; if (trip) endTrip(); player.arms = player.elbow = null; if (mode === 'drag') { from.copy(coat.position); fly = 0; mode = 'off'; } },
    hover(i) { return mode === 'hung' ? hits(i.ray, PEG[0], 1.4, PEG[2], 0.55) || door(i) : mode === 'drag' || door(i) || (on && me(i)); },
    down(i) { if (trip) return false; if (mode === 'drag') return true; if (mode === 'hung' && hits(i.ray, PEG[0], 1.4, PEG[2], 0.55)) { mode = 'drag'; moved = 0; to.copy(coat.position); snd.paper(0.5); return true; } if (on && me(i)) { toggle(); return true; } if (door(i)) { inside(); return true; } return false; },
    move(i) { if (mode !== 'drag') return; const h = onZ(i.ray, 11.4); if (h) { to.set(clamp(h.x, -9, -1.5), clamp(h.y, 0.5, 3), 11.4); moved += Math.abs(i.vx) + Math.abs(i.vy); } },
    up() { if (mode !== 'drag') return; if (moved < 0.02 || Math.hypot(coat.position.x - player.pos.x, coat.position.y - 1.1) < 0.95) { mode = 'x'; put(true); } else { from.copy(coat.position); fly = 0; mode = 'off'; } },
    update(dt, t, active) {
      // the coat in the air
      if (mode === 'drag') { was.copy(coat.position); coat.position.lerp(to, ease(dt, 16)); sway += ((coat.position.x - was.x) / dt * 0.12 - sway) * ease(dt, 8); coat.rotation.z = clamp(sway, -0.7, 0.7); } else if (mode === 'on' || mode === 'off') { fly += dt / 0.5; const k = smooth(fly); const e = mode === 'on' ? chest() : hang; coat.position.lerpVectors(from, e, k); coat.position.y += Math.sin(k * Math.PI) * 0.55; coat.rotation.set(0, mode === 'on' ? player.turn * k : 0, Math.sin(k * Math.PI) * 0.4); if (fly >= 1) { if (mode === 'on') { on = true; wear(true); coat.visible = false; pop.x = 0.7; fx.emit([player.pos.x, 1.1, player.pos.z + 0.3], 0xffffff, 16, 2); snd.fixed(); if (live()) { status('Coat on. I’m staying.'); player.feel('happy', 1.6); ctx.anime.mark('*'); } } else sway = 0.5; mode = on ? 'worn' : 'hung'; } } else if (mode === 'hung') { coat.position.copy(hang); coat.rotation.set(0, 0, Math.sin(t * 1.4) * 0.03 + sway * Math.sin(t * 6) * 0.4); sway *= 1 - ease(dt, 2); }
      if (Math.abs(pop.x - 1) > 0.001 || Math.abs(pop.v) > 0.01) { pop.step(dt); worn[0].scale.set(pop.x, 1, pop.x); }
      // cold: shiver and hug yourself
      const cold = active && !on && !trip && mode !== 'on'; if (active && !trip) player.arms = cold ? [-0.62, -0.55] : null; player.elbow = cold ? -1.75 : null; if (cold) player.feel('cold', 0.2); for (const l of player.limbs) l.arm.rotation.z += ((cold ? l.s * -0.62 : 0) - l.arm.rotation.z) * ease(dt, 10); player.body.position.x = cold && !reduce ? Math.sin(t * 52) * 0.012 : 0; if (cold) player.head.rotation.x = 0.16;
      // there and back
      if (trip) { trip += dt; const go = (z, face) => { player.pos.x += (X - player.pos.x) * ease(dt, 6); player.face = face; player.k = 1; player.ph += dt * 10; player.pos.z = z; }; const A = 0.35; if (trip < A) player.face = Math.PI; else if (trip < A + 1.05) go(POS[1] - 4 * smooth((trip - A) / 1.05), Math.PI); else if (trip < A + 2.3) { player.face = 0; if (trip > A + 1.5 && trip - dt <= A + 1.5) { status('Warm in here. But Denmark is out there.'); snd.arrive(); fx.emit([X, 1.9, 7.4], 0xffb457, 10, 1.4); } } else if (trip < A + 3.4) go(POS[1] - 4 * (1 - smooth((trip - A - 2.3) / 1.1)), 0); else { player.pos.set(POS[0], 0, POS[1]); player.face = 0.12; endTrip(); status(on ? 'Out again. The coat helps.' : 'Out again. Still cold, still going.'); } }
      const near = Math.hypot(player.pos.x - X, player.pos.z - F) < 1.9 || (trip > 0 && trip < 1.4); if (near !== wasOpen) { wasOpen = near; snd.slide(near); } open += ((near ? 1 : 0) - open) * ease(dt, 7); for (const { d, s } of doors) d.position.x = X + s * (0.49 + open * 0.92);
      // breath hangs in the cold air
      wait -= dt; if (wait < 0 && winter(player.pos.z) > 0.35 && !(player.pos.z < F && player.pos.x < R)) { wait = cold ? 1.3 : 2.4; breathe(); }
      P.forEach((q, i) => { q.t += dt; const k = q.t < 0 ? 0 : clamp(1 - q.t / 1.5); q.p.addScaledVector(q.v, q.t < 0 ? 0 : dt * k); o.position.copy(q.p); o.scale.setScalar(k <= 0 ? 0 : (0.3 + (1 - k) * 2) * Math.min(1, k * 2.2)); o.updateMatrix(); puffs.setMatrixAt(i, o.matrix); }); puffs.instanceMatrix.needsUpdate = true;
    },
  };
  let moved = 0; const door = (i) => hitsBox(i.ray, [X - 1, 0, F - 0.1], [X + 1, 2.4, F + 0.1]); const me = (i) => hits(i.ray, player.pos.x, 1.1, player.pos.z, 0.6);
  return st;
}
