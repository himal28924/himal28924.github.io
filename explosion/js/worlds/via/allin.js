// Stop 5: the button. He quit the warehouse job to look for an internship, and it worked.
import * as THREE from 'three';
import { Batch, box, rbox, cyl, ring, panel, outline, toon, ease, smooth, clamp, v3, FONT } from '../../wkit.js';
import { bar, spring, hits, hitsBox } from './bits.js';
import { C } from './campus.js';

const P = [0.1, 0, -18.4]; const TILT = 0.62; const V = [-2.55, 0, -19.4];
export function allIn(ctx) {
  const { scene, player, snd, status, colliders, fx, portals, reduce } = ctx; const gate = portals[0]; gate.shut = true; const [gx, gz] = gate.pos;
  const b = new Batch(); b.add(cyl(0.92, 1.02, 0.18, 28), { p: [P[0], 0.09, P[2]], c: 0x4b5a68 }).add(cyl(0.44, 0.58, 0.82, 24), { p: [P[0], 0.56, P[2]], c: 0xe9e4da }); const hd = new Batch().add(cyl(0.74, 0.64, 0.2, 28), { c: 0x2c3a48 }); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; hd.add(box(0.13, 0.2, 0.05), { p: [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7], r: [0, a, 0], c: i % 2 ? 0xffc93a : 0x1b2230 }); } const head = new THREE.Group(); head.position.set(P[0], 1.05, P[2]); head.rotation.x = TILT; head.add(hd.build()); scene.add(head);
  // steps and a stone arch for the portal, and a cable from the button to it
  b.add(cyl(1.75, 1.9, 0.12, 28), { p: [gx, 0.05, gz], c: 0x9aa6b0 }); for (const s of [-1, 1]) b.add(rbox(0.42, 0.7, 0.5, 0.08, 2), { p: [gx + s * 1.62, 0.35, gz + s * 0.36], r: [0, gate.ry, 0], c: 0x4b5a68 }); const wire = [[P[0] + 0.7, 0.05, P[2] + 0.1], [1.2, 0.05, -18.2], [1.9, 0.05, -19.1], [gx - 1.2, 0.1, gz + 0.4]]; for (let i = 0; i < 3; i++) bar(b, wire[i], wire[i + 1], 0.045, 0x1b2230);
  // what he left behind: a warehouse trolley with boxes, and a hook for the vest
  b.add(rbox(1.15, 0.08, 0.75, 0.03, 1), { p: [V[0] - 0.95, 0.24, V[2]], c: 0x2f6fb5 }); for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) b.add(cyl(0.09, 0.09, 0.06, 10), { p: [V[0] - 0.95 + x, 0.1, V[2] + z], r: [Math.PI / 2, 0, 0], c: 0x1b2230 }); bar(b, [V[0] - 1.5, 0.25, V[2] - 0.3], [V[0] - 1.6, 1.15, V[2] - 0.3], 0.025, 0x2f6fb5); bar(b, [V[0] - 1.5, 0.25, V[2] + 0.3], [V[0] - 1.6, 1.15, V[2] + 0.3], 0.025, 0x2f6fb5); bar(b, [V[0] - 1.6, 1.15, V[2] - 0.3], [V[0] - 1.6, 1.15, V[2] + 0.3], 0.025, 0x2f6fb5);
  for (const [x, y, z, s, a] of [[-1.15, 0.52, 0, 0.48, 0.1], [-0.65, 0.46, 0.08, 0.36, -0.2], [-1.05, 0.95, 0, 0.38, 0.3]]) b.add(rbox(s, s, s, 0.02, 1), { p: [V[0] + x, y, V[2] + z], r: [0, a, 0], c: 0xc99258 }).add(box(s * 0.2, 0.01, s * 1.01), { p: [V[0] + x, y + s / 2, V[2] + z], r: [0, a, 0], c: 0xe8d3a8 });
  bar(b, [V[0], 0, V[2] - 0.05], [V[0], 1.95, V[2] - 0.05], 0.045, C.dark, 8); bar(b, [V[0], 1.85, V[2] - 0.05], [V[0], 1.92, V[2] + 0.2], 0.028, C.dark); b.add(cyl(0.3, 0.34, 0.08, 16), { p: [V[0], 0.04, V[2] - 0.05], c: C.dark }); scene.add(b.build());
  colliders.push([P[0], P[2], 1], [V[0] - 1.6, V[2] - 0.5, V[0] - 0.3, V[2] + 0.5], [V[0], V[2], 0.3], [gx - 1.62, gz - 0.36, 0.3], [gx + 1.62, gz + 0.36, 0.3]);
  // the hi-vis vest
  const vb = new Batch(); vb.add(rbox(0.56, 0.7, 0.2, 0.07, 2), { p: [0, -0.42, 0], c: 0xffd21f }).add(rbox(0.58, 0.075, 0.215, 0.02, 1), { p: [0, -0.52, 0], c: 0xe9eef0 }); for (const s of [-1, 1]) vb.add(rbox(0.075, 0.36, 0.215, 0.02, 1), { p: [s * 0.16, -0.28, 0], c: 0xe9eef0 }).add(rbox(0.14, 0.16, 0.2, 0.05, 1), { p: [s * 0.18, -0.06, 0], c: 0xffd21f }); vb.add(box(0.02, 0.62, 0.02), { p: [0, -0.42, 0.105], c: 0xb98d00 }); const vest = outline(vb.build(), 0.016); const HOOK = v3(V[0], 1.92, V[2] + 0.14); vest.position.copy(HOOK); scene.add(vest);
  // the button
  const cap = new THREE.Group(); const dome = new Batch().add(cyl(0.47, 0.5, 0.2, 32), { p: [0, 0, 0], c: 0xe02a22 }).add(new THREE.SphereGeometry(0.47, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 0.1, 0], s: [1, 0.36, 1], c: 0xf23a2e }).add(new THREE.SphereGeometry(0.1, 10, 6), { p: [-0.24, 0.205, -0.22], s: [1.3, 0.3, 0.7], r: [-0.3, 0.7, 0.3], c: 0xff9d90 }).build(); cap.add(outline(dome, 0.025)); const face = panel(0.84, 0.32, 300, (g, w, h) => { g.fillStyle = '#fff'; g.font = `800 ${h * 0.74}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALL IN', w / 2, h / 2 + 4); }, { clear: true }); face.rotation.x = -Math.PI / 2; face.position.set(0, 0.285, 0.03); face.renderOrder = 4; cap.add(face); cap.scale.setScalar(1.22); cap.position.y = 0.2; head.add(cap);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.92, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, depthWrite: false, toneMapped: false })); halo.position.y = 0.12; head.add(halo);
  // lamps run along the cable to the portal
  const NL = 12; const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 7), new THREE.MeshBasicMaterial({ toneMapped: false }), NL); lamps.frustumCulled = false; const curve = new THREE.CatmullRomCurve3(wire.map((p) => v3(...p))); const o = new THREE.Object3D(); const c0 = new THREE.Color(0x54616c); const c1 = new THREE.Color(0xffb43c); const cc = new THREE.Color(); for (let i = 0; i < NL; i++) { o.position.copy(curve.getPoint(i / (NL - 1))); o.position.y += 0.06; o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); lamps.setColorAt(i, c0); } scene.add(lamps);
  const push = spring(0, 420, 17); const grow = spring(0.42, 90, 9); let run = 0; let open = false; let down = false; let hop = 0; let vt = 0; let count = 0;
  function press(quiet) { push.v = 12; if (!quiet) { snd.thunk(); fx.emit([P[0], 1.5, P[2]], 0xff5a4a, 26, 3.4); fx.emit([P[0], 1.5, P[2]], 0xffc93a, 18, 3); hop = 1; count++; ctx.anime.impact(open ? 0.6 : 1, ctx.camera, v3(P[0], 1.4, P[2])); player.feel(open ? 'happy' : 'bold', 1.4); } if (!open) { open = true; run = 0.001; vt = 0.001; if (!quiet) { snd.powerUp(); status('All in. Vest off, search on.'); } } else if (!quiet) status(['Already all in.', 'Still all in.', 'Very much all in.'][count % 3]); }
  const st = {
    id: 'internship', name: 'Internship', pos: [-1.35, -17.0], r: 1.5, ry: 2.4, focus: [P[0] + 0.8, 1, P[2]], view: { p: [0.2, 3.2, -10.2], l: [0.5, 1.6, -19], fov: 42, shift: 0.3 },
    say: { place: 'Looking for an internship', title: 'I quit my warehouse job', text: 'I wanted an internship, so I went all in on looking for one. It worked.', how: 'Press the red button.', actions: [{ label: 'Go all in', run: () => press(false) }] },
    enter() { if (open) setTimeout(() => status('The way to Beumer is open.'), 260); }, leave() { down = false; player.arms = null; if (!open) press(true); },
    hover(i) { return down || over(i); }, down(i) { if (!over(i)) return false; down = true; push.to = 0.7; snd.tick(true); return true; }, up() { down = false; push.to = 0; press(false); },
    update(dt, t, active) {
      if (!open && Math.hypot(player.pos.x - gx, player.pos.z - gz) < 3.6) press(true);
      push.step(dt); cap.position.y = 0.2 - clamp(push.x, -0.25, 1) * 0.15; halo.scale.setScalar(1.12 + (reduce ? 0 : (t * 0.6 % 1) * 0.5)); halo.material.opacity = open ? 0 : reduce ? 0.7 : 1 - (t * 0.6 % 1);
      if (run) { const was = run; run += dt; const lit = Math.floor(run / 0.07); if (lit !== Math.floor(was / 0.07) && lit <= NL) { for (let i = 0; i < NL; i++) lamps.setColorAt(i, cc.copy(i < lit ? c1 : c0)); lamps.instanceColor.needsUpdate = true; if (active) snd.key(lit % 8); } if (run > 0.95 && was <= 0.95) { grow.to = 1; gate.shut = false; if (active) { snd.shock(); fx.emit([gx, 1.7, gz + 0.3], 0xffb43c, 44, 4.4); } } if (run > 2 && was <= 2 && active) status('It worked. Walk through to Beumer.'); if (run > 2.1) run = 0; }
      grow.step(dt); if (gate.obj) { const k = Math.max(0.1, grow.x); gate.obj.group.scale.setScalar(k); gate.obj.group.position.y = 0.1 + (1 - k) * 1.1; }
      if (vt) { vt = Math.min(1.4, vt + dt); const q = clamp(vt / 0.75); vest.position.set(HOOK.x - q * 0.95, HOOK.y + Math.sin(q * Math.PI) * 0.7 - q * 0.42, HOOK.z + q * 0.1); vest.rotation.set(-q * 1.45, q * 5.9, 0); vest.position.y = Math.max(vest.position.y, 1.34 * q); } else vest.rotation.z = Math.sin(t * 1.5) * 0.04;
      hop = Math.max(0, hop - dt * 1.9); if (active) { if (hop > 0) { player.arms = [-2.9, -2.9]; player.body.position.y += Math.sin(hop * Math.PI) * 0.4; } else player.arms = null; }
    },
  };
  const over = (i) => hitsBox(i.ray, [P[0] - 0.75, 0.9, P[2] - 0.7], [P[0] + 0.75, 1.75, P[2] + 0.75]) || hits(i.ray, P[0], 1.3, P[2], 0.6);
  return st;
}
