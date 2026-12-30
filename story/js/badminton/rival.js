// The rival. For now he is the same kind of figure as in the other worlds. To swap in a realistic model later, keep this shape: { group, update(dt, match), hit(kind, at), point(won) }.
import * as THREE from 'three';
import { himal } from '../hero.js';
import { racket } from './gear.js';
import { clamp, smooth } from '../wkit.js';

const quat = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)); const DOWN = new THREE.Vector3(0, -1, 0); const REACH = 1.0; const SHOULDER = [-0.195, 1.335];
const POSE = { ready: [quat(-0.6, 0, -0.22), -1.35], high: [quat(-2.35, 0, -0.35), -1.75], low: [quat(0.45, 0, -0.75), -0.35], down: [quat(-0.55, 0, 0.55), -0.45], up: [quat(-2.3, 0, 0.35), -0.55] };
export function rival() {
  const me = himal({ top: 0xb3262e, trousers: 0x1c2230, shoes: 0xf2f2ee, skin: 0xe0ad86, hair: 0x5b3a22 }); me.face = me.turn = 0; me.held = true; const L = me.limbs[0]; const R = me.limbs[1]; const r = racket(0xd9a321); r.rotation.x = Math.PI; r.position.set(0, -0.27, 0.012); L.fore.add(r); const lift = new THREE.Vector3(); const want = new THREE.Vector3(); const dir = new THREE.Vector3(); const touch = new THREE.Quaternion(); let since = 9; let above = true; let hop = 0; let lean = 0; let foot = 0;
  const aim = (at) => { dir.set(at.x - me.group.position.x - SHOULDER[0], at.y - SHOULDER[1], at.z - me.group.position.z); const d = dir.length(); dir.normalize(); want.copy(dir).multiplyScalar(clamp(d - REACH, -0.3, 0.55)); want.y = Math.max(0, want.y); touch.setFromUnitVectors(DOWN, dir); };
  return { group: me.group, onStep: null,
    hit(kind, at) { aim(at); lift.copy(want); since = 0; above = at.y > 1.3; L.arm.quaternion.copy(touch); L.fore.rotation.x = -0.04; if (kind === 'smash') me.feel('bold', 0.8); }, point(won) { me.feel(won ? 'happy' : 'cold', 1.6); if (won) hop = 1; },
    update(dt, m) {
      const f = m.foe; me.group.position.x = f.x; me.group.position.z = f.z; me.update(dt, 0); since += dt; const sp = Math.hypot(f.vx, f.vz); const k = clamp(sp / 3); me.ph += dt * sp * 3.6; me.stride(Math.max(0.16, k * 0.85) * (f.vz < 0 ? 0.85 : 1)); for (const l of me.limbs) l.leg.rotation.z = l.s * 0.13 + Math.sin(me.ph + (l.s > 0 ? 0 : Math.PI)) * clamp(f.vx / 5, -0.4, 0.4); { const s = Math.floor(me.ph / Math.PI); if (s !== foot && k > 0.3) this.onStep && this.onStep(k); foot = s; }
      const left = f.plan && m.last === 'me' ? f.plan.t - m.since : 9; let q = POSE.ready; let rate = 9; if (left < 0.34) { above = f.plan.y > 1.3; if (left > 0.05) { q = above ? POSE.high : POSE.low; rate = 16; } else { aim(m.p); q = [touch, -0.05]; rate = 45; } lift.lerp(want.multiplyScalar(left < 0.12 ? 1 : 0), 1 - Math.exp(-dt * 20)); } else if (since < 0.06) { q = null; } else if (since < 0.3) { q = above ? POSE.down : POSE.up; rate = 17; }
      if (q) { const e = 1 - Math.exp(-dt * rate); L.arm.quaternion.slerp(q[0], e); L.fore.rotation.x += (q[1] - L.fore.rotation.x) * e; } if (left >= 0.34) lift.multiplyScalar(Math.exp(-dt * 7)); const e = 1 - Math.exp(-dt * 10); const up = left < 0.34 && above; R.arm.rotation.x += ((up ? -2.2 : -0.75) - R.arm.rotation.x) * e; R.arm.rotation.z += (0.35 - R.arm.rotation.z) * e; R.fore.rotation.x += ((up ? -0.3 : -0.9) - R.fore.rotation.x) * e;
      const low = (left < 0.3 && !above) || (since < 0.25 && !above) ? 1 : 0; lean += (low - lean) * (1 - Math.exp(-dt * 11)); me.body.position.set(lift.x, me.body.position.y + lift.y - lean * 0.17 - 0.02, lift.z); if (lean > 0.02) { const a = me.limbs[0]; const b = me.limbs[1]; a.leg.rotation.x += (-1.05 - a.leg.rotation.x) * lean; a.shin.rotation.x += (0.85 - a.shin.rotation.x) * lean; b.leg.rotation.x += (0.5 - b.leg.rotation.x) * lean; b.shin.rotation.x += (0.5 - b.shin.rotation.x) * lean; }
      me.body.rotation.x = 0.1 + lean * 0.24; me.body.rotation.z = clamp(-f.vx * 0.025, -0.12, 0.12); me.chest.rotation.y = since < 0.3 ? Math.sin(since / 0.3 * Math.PI) * 0.45 : left < 0.34 ? -0.5 * smooth((0.34 - left) / 0.2) : 0; me.head.rotation.x = clamp(-(m.p.y - 1.6) * 0.16, -0.5, 0.2); hop = Math.max(0, hop - dt * 1.9); me.body.position.y += Math.abs(Math.sin(hop * Math.PI * 2)) * 0.22;
    } };
}
