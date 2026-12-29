// The special parcel: it waits on the belt, rides to the end of the hall and bursts open into the portal.
import * as THREE from 'three';
import { Batch, box, clamp, ease, glow, mix, outline, rbox, smooth, v3 } from '../../wkit.js';
import * as snd from '../../audio.js';
import { C, back } from './parts.js';

export function finale(ctx, mods, portal) {
  const { scene, reduce, fx } = ctx; const T = mods.laneL; const g = new THREE.Group(); scene.add(g); const S = 0.78; const [X, Z] = portal.pos; const FLOOR = v3(X, 0, Z + 0.15);
  const body = new Batch().add(rbox(S, S * 0.82, S, 0.04), { p: [0, S * 0.41, 0], c: C.amber }).add(box(S * 0.18, S * 0.83, S * 1.015), { p: [0, S * 0.41, 0], c: 0xfff1d0 }).add(box(S * 0.72, 0.02, S * 0.72), { p: [0, S * 0.82, 0], c: 0x3a2710 }).build(); outline(body, 0.018); g.add(body);
  const seam = new THREE.Mesh(box(S * 1.03, 0.035, S * 1.03), glow(0x43f0da, 1, { toneMapped: false })); seam.position.y = S * 0.76; g.add(seam); const flaps = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set((s * S) / 2, S * 0.82, 0); const m = new Batch().add(box(S / 2, 0.035, S), { p: [(-s * S) / 4, 0.015, 0], c: 0xffc05a }).build(); p.add(m); g.add(p); return { p, s }; });
  let s = 5.1; let mode = 'ride'; let k = 0; let rush = false; let open = 0; let lid = 0; const o = v3(); const a = v3(); let ry = 0;
  return { get open() { return mode === 'open'; }, get mode() { return mode; },
    /** true while the parcel does its trick, so the camera can look at it */
    get showing() { return (mode === 'ride' && !rush && s > T.total - 3.2) || mode === 'hop' || mode === 'shake' || (mode === 'open' && k < 2.2); },
    update(dt, t, player, busyHere) {
      const d = Math.hypot(player.pos.x - X, player.pos.z - Z); if (d < 8.6 && !busyHere && !(mods.first && mods.running && s < T.total - 1)) rush = true; if (d < 5.5) rush = true;
      if (mode === 'ride') { const v = rush ? Math.max(6, (T.total - s) * 7) : mods.first ? mods.run * 1.7 : 0; s = Math.min(T.total - 0.3, s + v * dt); ry = T.at(s, o); g.position.copy(o); g.position.y += 0.02 + (v ? Math.abs(Math.sin(t * 13)) * 0.012 : 0); g.rotation.y = ry; if (s >= T.total - 0.31) { mode = 'hop'; k = 0; a.copy(g.position); snd.hit('board', 0.7, 0.6); } }
      else if (mode === 'hop') { k += dt / (rush ? 0.32 : 0.6); const u = smooth(clamp(k)); g.position.lerpVectors(a, FLOOR, u); g.position.y += Math.sin(u * Math.PI) * 1.1; g.rotation.y = mix(ry, Math.PI * 2, u); if (k >= 1) { mode = 'shake'; k = 0; snd.thunk(); fx.emit([X, 0.2, Z + 0.4], 0xffc766, 12, 2); } }
      else if (mode === 'shake') { k += dt / (rush || reduce ? 0.12 : 0.8); g.rotation.z = reduce ? 0 : Math.sin(t * 46) * 0.07 * k; g.scale.set(1 + 0.12 * k, 1 - 0.16 * k, 1 + 0.12 * k); if (k >= 1) { mode = 'open'; k = 0; g.rotation.z = 0; snd.shock(); for (const c of [0x43f0da, 0xffb13c, 0xffffff]) fx.emit([X, 0.9, Z + 0.4], c, 26, 5.5); } }
      else { k += dt; g.scale.setScalar(mix(0.86, 1, back(k / 0.4, 3))); lid += (1 - lid) * ease(dt, 14); open = back(k / (rush ? 0.38 : 0.75), 1.6); }
      seam.material.color.setHex(0x43f0da).multiplyScalar(0.75 + 0.25 * Math.sin(t * 4)); seam.visible = mode !== 'open'; flaps.forEach((f) => { f.p.rotation.z = -f.s * lid * 2.5; });
      if (portal.obj) { const q = portal.obj.group; q.visible = open > 0.01; q.scale.setScalar(Math.max(0.01, open)); q.position.y = mix(0.4, 0.42, open); }
    } };
}
