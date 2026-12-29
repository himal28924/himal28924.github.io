// Stop 2. Two wires, one call each. The gate holds the acknowledgement back until you throw the switch.
import * as THREE from 'three';
import * as kit from '../../wkit.js';
import { C, V, PI, glowV, add, Spring, local, hitBall, onPlane, inst, button, round, text } from './util.js';
const { Batch, box, rbox, cyl, ball, ring, clamp, mix, ease, smooth } = kit;

const XA = -2.35; const XB = 2.35; const Y = [2.7, 1.3]; const OUT = 0.32; const GATE = 0;

export function signal({ snd, status, reduce }, G, fx) {
  const b = new Batch(); const gl = new Batch();
  // the frame that carries both wires
  b.add(rbox(6.9, 0.22, 0.7, 0.06, 1), { p: [0, 0.12, -0.2], c: C.slate }).add(rbox(6.7, 3.5, 0.12, 0.08, 1), { p: [0, 1.95, -0.62], c: 0x1d3f49 }); for (const x of [-3.3, 3.3]) b.add(rbox(0.2, 3.6, 0.34, 0.06, 1), { p: [x, 1.95, -0.5], c: C.white }); b.add(rbox(6.9, 0.16, 0.4, 0.06, 1), { p: [0, 3.78, -0.5], c: C.white });
  for (const y of Y) { // the app on the left, the device on the right, the wire between them
    b.add(rbox(0.72, 0.62, 0.5, 0.06, 2), { p: [XA - 0.42, y + 0.04, -0.2], c: C.white }).add(rbox(0.56, 0.4, 0.04, 0.03, 1), { p: [XA - 0.42, y + 0.09, 0.06], c: C.ink }).add(rbox(0.72, 0.62, 0.5, 0.12, 2), { p: [XB + 0.42, y + 0.04, -0.2], c: C.white }).add(cyl(0.17, 0.17, 0.05, 24), { p: [XB + 0.42, y + 0.06, 0.06], r: [PI / 2, 0, 0], c: C.ink }).add(cyl(0.03, 0.03, XB - XA, 8), { p: [0, y, -0.2], r: [0, 0, PI / 2], c: 0x7fb6b1 }); for (const x of [XA + 0.04, XB - 0.04, -1.2, 1.2]) b.add(ring(0.2, 0.035, 8, 24), { p: [x, y, 0], r: [0, PI / 2, 0], c: C.white }).add(box(0.06, 0.06, 0.55), { p: [x, y - 0.2, -0.3], c: C.white });
    gl.add(box(0.36, 0.03, 0.01), { p: [XA - 0.46, y + 0.18, 0.086], c: C.teal }).add(box(0.24, 0.03, 0.01), { p: [XA - 0.52, y + 0.09, 0.086], c: 0x4fb3a8 }).add(box(0.3, 0.03, 0.01), { p: [XA - 0.49, y, 0.086], c: 0x4fb3a8 }).add(new THREE.TorusGeometry(0.1, 0.012, 6, 24), { p: [XB + 0.42, y + 0.06, 0.09], c: C.teal });
    b.add(rbox(0.32, 0.72, 0.5, 0.06, 1), { p: [GATE, y, -0.24], c: 0x34606b }); }
  // the pedestal with the switch
  const P = V(1.75, 0, 1.75); b.add(rbox(1.7, 0.14, 0.86, 0.06, 2), { p: [P.x, 0.86, P.z], c: C.white }).add(rbox(0.9, 0.8, 0.5, 0.08, 1), { p: [P.x, 0.42, P.z], c: C.slate }).add(rbox(0.86, 0.05, 0.36, 0.02, 1), { p: [P.x - 0.24, 0.945, P.z], c: C.ink }).add(rbox(0.66, 0.05, 0.08, 0.02, 1), { p: [P.x - 0.24, 0.965, P.z], c: 0x2b5560 }); G.add(b.build()); G.add(gl.build({ material: glowV, cast: false, receive: false }));
  const plates = kit.panel(1.5, 0.26, 260, (g, w, h) => { round(g, 0, 0, w, h, 14, '#15323a'); text(g, 'HOLD', w * 0.12, h / 2 + 2, 40, '#ffb03a', { w: 750 }); text(g, 'NOW', w * 0.72, h / 2 + 2, 40, '#2ee6cf', { w: 750, a: 'right' }); }, { clear: true }); plates.position.set(P.x + 0.02, 0.76, P.z + 0.436); G.add(plates);
  const lever = new THREE.Group(); lever.position.set(P.x - 0.24, 0.95, P.z); const lb = new Batch().add(cyl(0.035, 0.045, 0.48, 12), { p: [0, 0.24, 0], c: C.white }).add(ball(0.11, 18, 12), { p: [0, 0.52, 0], c: 0xff5a3c }).add(cyl(0.09, 0.09, 0.12, 16), { r: [PI / 2, 0, 0], c: C.slate }).build(); kit.outline(lb, 0.012); lever.add(lb); G.add(lever); const tilt = new Spring(0.62, 150, 12);
  const send = button(0x18b5a3, 0.15); send.g.position.set(P.x + 0.55, 0.93, P.z); G.add(send.g);
  // glass tubes, gates, light capsules
  const tb = new Batch(); for (const y of Y) tb.add(new THREE.CylinderGeometry(0.17, 0.17, XB - XA, 20, 1, true), { p: [0, y, 0], r: [0, 0, PI / 2], c: 0xbff5ee }); const tubes = tb.build({ material: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), cast: false, receive: false }); tubes.renderOrder = 4; G.add(tubes);
  const gates = Y.map((y) => { const g = new THREE.Group(); g.position.set(GATE, y, 0); const m = new Batch().add(rbox(0.09, 0.5, 0.5, 0.03, 1), { c: C.amber }).add(box(0.1, 0.07, 0.52), { p: [0, 0.1, 0], c: C.ink }).add(box(0.1, 0.07, 0.52), { p: [0, -0.1, 0], c: C.ink }).build(); kit.outline(m, 0.012); g.add(m); G.add(g); return { g, m, s: new Spring(0, 170, 13), shake: 0 }; });
  const caps = inst(new THREE.CapsuleGeometry(0.075, 0.17, 4, 12).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 40); G.add(caps); const spark = inst(new THREE.PlaneGeometry(1, 0.24), add(), 4); spark.renderOrder = 5; G.add(spark);
  // big numbers
  const num = Y.map((y, i) => { const o = { ms: null, col: '#dff7f4', note: i ? 'My version' : 'Before' }; const p = kit.panel(4.6, 0.8, 200, (g, w, h) => { text(g, o.note, 12, 46, 42, '#a9d6d1', { w: 600 }); text(g, o.sub || '', 12, 100, 32, o.subc || '#ffb03a', { w: 560 }); text(g, o.ms === null ? '0 ms' : `${Math.round(o.ms).toLocaleString('en-US')} ms`, w - 12, h / 2 + 4, 146, o.col, { w: 720, a: 'right' }); }, { clear: true }); p.position.set(0, y + 0.62, -0.545); G.add(p); o.p = p; return o; });
  // ---------- behaviour ----------
  let on = false; let now = false; let t0 = -1; let pull = false; let hot = ''; let lines = [{}, {}]; const a = V(); const LEV = V(P.x - 0.24, 1.35, P.z); const BTN = V(P.x + 0.55, 1.05, P.z);
  const draw = (o) => o.p.redraw(); const tell = (s) => { if (on) status(s); };
  /** where the capsule is, u: 0 app, 1 device and 2 back at the app */
  const xAt = (u) => (u < 1 ? mix(XA, XB, u) : mix(XB, XA, u - 1));
  function reset() { t0 = -1; lines = [0, 1].map((i) => ({ t: 0, u: 0, st: 'idle', hold: i === 0 || !now, ms: 0 })); }
  function call() { if (t0 >= 0) return; reset(); t0 = 0; send.press(); snd.click(); snd.key(2); lines.forEach((l, i) => { l.st = 'out'; num[i].col = '#dff7f4'; num[i].sub = ''; }); tell(now ? 'Both calls are on their way.' : 'Both calls are on their way. Watch the gates.'); }
  function flip(v) { if (v === now) return; now = v; tilt.to = now ? -0.62 : 0.62; snd.click(); snd.hit('metal', 0.45, 0.5); const l = lines[1]; if (now && l.st === 'held') { l.hold = false; l.freed = true; } else if (l.st === 'out') { l.hold = !now; l.slow = l.hold; } tell(now ? (l.freed ? 'You let it through. The answer had been waiting there all along.' : 'Now every packet is acknowledged at once. Send a call.') : 'Windows holds the acknowledgement back again. Send a call.'); num[1].sub = now ? 'ACK at once' : 'ACK held back'; num[1].subc = now ? '#2ee6cf' : '#ffb03a'; draw(num[1]); }
  reset(); num[0].sub = num[1].sub = 'ACK held back'; num.forEach(draw); let tick = 0;
  function step(l, i, dt) {
    if (l.st === 'idle' || l.st === 'done') return; const slow = l.slow = l.slow || l.hold || l.freed; l.t += dt; const g = gates[i];
    if (l.st === 'out') { l.u = clamp(l.t / OUT) * 1.0; if (l.t >= OUT) { l.st = 'back'; l.t2 = 0; snd.tick(false); } } else if (l.st === 'back') { l.t2 += dt; const gateU = 1 + (XB - GATE - 0.2) / (XB - XA); l.u = 1 + clamp(l.t2 / OUT); if (l.hold && l.u >= gateU) { l.u = gateU; l.st = 'held'; g.shake = 1; snd.hit('plastic', 0.5, 0.4); if (i === 0) tell('The answer is ready, but Windows holds back the acknowledgement.'); } else if (l.u >= 2) { finish(l, i); return; } } else if (l.st === 'held') { if (l.freed || l.t >= 2 - OUT / 2) { l.hold = false; l.st = 'back'; l.t2 = (l.u - 1) * OUT; g.s.to = 1; snd.tick(true); } }
    l.ms = slow ? l.t * 1000 : (l.t / (OUT * 2)) * 40;
  }
  function finish(l, i) { l.st = 'done'; const slow = !l.freed && l.slow; l.ms = num[i].ms = slow ? 2000 : l.freed ? l.t * 1000 : 40; num[i].col = slow ? '#ffb03a' : '#2ee6cf'; draw(num[i]); fx.emit(a.set(XA - 0.1, Y[i], 0.1).add(G.position), slow ? C.amber : C.teal, slow ? 8 : 22, slow ? 1.5 : 3); if (slow) snd.tick(false); else snd.arrive(); if (!slow && !l.freed) tell('40 ms, slowed down here so you can see it. The old way is still waiting.'); if (lines.every((q) => q.st === 'done')) { t0 = -1; if (lines[1].freed) tell('The answer had been waiting there all along. Send another call.'); else tell(now ? 'About 2 seconds before, 40 ms after.' : 'About 2 seconds each. Throw the switch to NOW and send again.'); } }
  const api = {
    id: 'signal', name: 'Slow signal', r: 1.5, ry: 2.3, say: { title: 'From 2 seconds to 40 milliseconds', text: 'A diagnostic call to a research device took about 2 seconds. I found out why.', how: 'Send a call, then throw the switch from HOLD to NOW.', actions: [{ label: 'Send a call', run: call }, { label: 'Throw the switch', ghost: true, run: () => flip(!now) }], more: { label: 'How I did it', html: '<ul><li>I traced the delay to the network layer. Windows held back TCP acknowledgements (delayed ACK).</li><li>I wrote a custom socket setup in .NET that acknowledges every packet at once.</li><li>The call went from about 2 s to 40 ms.</li><li><a href="https://github.com/himal28924/Windows_delayed_ack_workaround">The workaround is public on GitHub</a></li></ul>' } },
    enter() { on = true; }, leave() { on = pull = false; hot = ''; if (t0 >= 0) { reset(); num.forEach((n) => { n.ms = 0; n.col = '#dff7f4'; draw(n); }); } },
    pick(ray) { return hitBall(ray, lever.localToWorld(a.set(0, 0.42, 0)).sub(G.position), 0.24) || hitBall(ray, LEV, 0.24) ? 'lever' : hitBall(ray, BTN, 0.24) ? 'send' : ''; },
    hover(input) { hot = api.pick(local(input, G)); return !!hot; },
    down(input) { const k = api.pick(local(input, G)); if (!k) return false; if (k === 'send') call(); else { pull = true; api.from = input.x; api.did = false; } return true; },
    move(input) { if (!pull) return; const d = input.x - api.from; if (Math.abs(d) > 6) api.did = true; if (api.did && onPlane(local(input, G), V(0, 0, 1), LEV, a)) { const an = clamp(-Math.atan2(a.x - lever.position.x, Math.max(0.12, a.y - lever.position.y)), -0.68, 0.68); tilt.x = an; tilt.v = 0; if (an < -0.25) flip(true); else if (an > 0.25) flip(false); } }, up() { if (pull && !api.did) flip(!now); pull = false; },
    update(dt, t, active, input) {
      if (active && input.pressed.has('Space')) call(); lever.rotation.z = pull && api.did ? tilt.x : tilt.step(dt); lb.scale.setScalar(lb.scale.x + ((hot === 'lever' || pull ? 1.12 : 1) - lb.scale.x) * ease(dt, 12)); send.hot = hot === 'send'; send.update(dt);
      if (t0 >= 0) { t0 += dt; lines.forEach((l, i) => step(l, i, dt)); if (tick++ % 3 === 0) lines.forEach((l, i) => { if (num[i].ms !== l.ms) { num[i].ms = l.ms; num[i].sub = l.st === 'held' ? 'ACK held back' : i && now ? 'ACK at once' : 'ACK held back'; num[i].subc = i && now ? '#2ee6cf' : '#ffb03a'; draw(num[i]); } }); }
      gates.forEach((g, i) => { const l = lines[i]; const open = i === 1 && now ? 1 : (l.st === 'back' && !l.hold) || (l.st === 'done' && l.t > 1.5 && t0 >= 0) ? 1 : 0; g.s.to = open; const v = g.s.step(dt); g.shake = Math.max(0, g.shake - dt * 2.5); g.g.position.y = Y[i] + v * 0.44; g.g.rotation.x = 0; g.g.position.x = GATE + Math.sin(g.shake * 30) * 0.03 * g.shake; });
      lines.forEach((l, i) => { const run = l.st !== 'idle' && l.st !== 'done'; for (let k = 0; k < 5; k++) { const lag = l.st === 'held' ? 0.055 : 0.045; const u = l.u - k * lag * (l.u < 1 || l.u > 1.3 ? 1 : 1); const vis = run && u > 0.01 && !(l.u >= 1 && u < 1); const jig = l.st === 'held' && !reduce ? Math.sin(t * 38 + k) * 0.008 : 0; caps.put(i * 5 + k, a.set(xAt(clamp(u, 0, 2)) + jig, Y[i], 0), vis ? 1 - k * 0.1 : 0); caps.tint(i * 5 + k, l.u < 1 ? 0xbffcf4 : l.st === 'held' ? C.amber : i && !l.freed && !l.hold ? 0x4dffe6 : 0x9ff7ea, k ? 0.9 : 1.15); }
        const fast = run && l.st !== 'held'; spark.put(i, a.set(xAt(l.u) + (l.u < 1 ? -0.35 : 0.35), Y[i], 0.02), fast ? [0.8, 1, 1] : 0); spark.tint(i, C.teal, 0.5); });
      // when nobody plays, a few packets drift along the wires
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { const n = 10 + i * 4 + k; const l = lines[i]; const run = l.st !== 'idle' && l.st !== 'done'; caps.put(n, a.set(mix(XA, i || now ? XB : XB, (t * 0.12 + k / 4 + i * 0.1) % 1), Y[i] - 0.11, 0.0), run || reduce ? 0 : [0.42, 0.3, 0.3]); caps.tint(n, 0x4fb3a8); }
    } };
  return api;
}
