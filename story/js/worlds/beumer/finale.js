// The special suitcase: it waits on the belt, rides to the end of the hall and bursts open into the portal.
import * as THREE from 'three';
import { Batch, box, clamp, ease, glow, mix, outline, rbox, smooth, v3 } from '../../wkit.js';
import * as snd from '../../audio.js';
import { C, back } from './parts.js';

export function finale(ctx, mods, portal) {
  const { scene, reduce, fx } = ctx; const T = mods.laneL; const g = new THREE.Group(); scene.add(g); const [X, Z] = portal.pos; const FLOOR = v3(X, 0, Z + 0.15);
  const half = (up) => { const b = new Batch().add(rbox(1.08, 0.22, 0.76, 0.06), { p: [0, 0.11, 0], c: C.amber }).add(box(0.96, 0.02, 0.64), { p: [0, up ? 0 : 0.22, 0], c: 0xfff1d0 }); for (const x of [-1, 1]) { b.add(box(0.09, 0.225, 0.775), { p: [x * 0.3, 0.112, 0], c: 0x6b3d1c }); for (const z of [-1, 1]) b.add(rbox(0.16, 0.235, 0.16, 0.03), { p: [x * 0.47, 0.112, z * 0.31], c: 0x6b3d1c }); } if (!up) { b.add(rbox(0.34, 0.06, 0.06, 0.02), { p: [0, 0.16, 0.46], c: C.black }); for (const x of [-1, 1]) b.add(box(0.05, 0.05, 0.1), { p: [x * 0.14, 0.16, 0.41], c: C.black }).add(box(0.12, 0.08, 0.03), { p: [x * 0.3, 0.19, 0.39], c: C.white }); } return outline(b.build(), 0.016); };
  const lidG = new THREE.Group(); lidG.position.set(0, 0.24, -0.38); const top = half(true); top.position.z = 0.38; lidG.add(top); g.add(half(false), lidG); const seam = new THREE.Mesh(box(1.1, 0.035, 0.78), glow(0x43f0da, 1, { toneMapped: false })); seam.position.y = 0.23; g.add(seam);
  let s = 5.1; let mode = 'ride'; let k = 0; let rush = false; let open = 0; let lid = 0; const o = v3(); const a = v3(); let ry = 0;
  return { get open() { return mode === 'open'; }, get mode() { return mode; },
    /** true while the suitcase does its trick, so the camera can look at it */
    get showing() { return (mode === 'ride' && !rush && s > T.total - 3.2) || mode === 'hop' || mode === 'shake' || (mode === 'open' && k < 2.2); },
    update(dt, t, player, busyHere) {
      const d = Math.hypot(player.pos.x - X, player.pos.z - Z); g.visible = d < 32; if (d < 8.6 && !busyHere && !(mods.first && mods.running && s < T.total - 1)) rush = true; if (d < 5.5) rush = true;
      if (mode === 'ride') { const v = rush ? Math.max(6, (T.total - s) * 7) : mods.first ? mods.run * 1.7 : 0; s = Math.min(T.total - 0.3, s + v * dt); ry = T.at(s, o); g.position.copy(o); g.position.y += 0.02 + (v ? Math.abs(Math.sin(t * 13)) * 0.012 : 0); g.rotation.y = ry; if (s >= T.total - 0.31) { mode = 'hop'; k = 0; a.copy(g.position); snd.hit('board', 0.7, 0.6); } }
      else if (mode === 'hop') { k += dt / (rush ? 0.32 : 0.6); const u = smooth(clamp(k)); g.position.lerpVectors(a, FLOOR, u); g.position.y += Math.sin(u * Math.PI) * 1.1; g.rotation.y = mix(ry, Math.PI * 2, u); if (k >= 1) { mode = 'shake'; k = 0; snd.thunk(); fx.emit([X, 0.2, Z + 0.4], 0xffc766, 12, 2); } }
      else if (mode === 'shake') { k += dt / (rush || reduce ? 0.12 : 0.8); g.rotation.z = reduce ? 0 : Math.sin(t * 46) * 0.07 * k; g.scale.set(1 + 0.12 * k, 1 - 0.16 * k, 1 + 0.12 * k); if (k >= 1) { mode = 'open'; k = 0; g.rotation.z = 0; snd.shock(); for (const c of [0x43f0da, 0xffb13c, 0xffffff]) fx.emit([X, 0.9, Z + 0.4], c, 26, 5.5); } }
      else { k += dt; g.scale.setScalar(mix(0.86, 1, back(k / 0.4, 3))); lid += (1 - lid) * ease(dt, 14); open = back(k / (rush ? 0.38 : 0.75), 1.6); }
      seam.material.color.setHex(0x43f0da).multiplyScalar(0.75 + 0.25 * Math.sin(t * 4)); seam.visible = mode !== 'open'; lidG.rotation.x = -lid * 1.75;
      if (portal.obj) { const q = portal.obj.group; q.visible = open > 0.01; q.scale.setScalar(Math.max(0.01, open)); q.position.y = mix(0.4, 0.42, open); }
    } };
}
