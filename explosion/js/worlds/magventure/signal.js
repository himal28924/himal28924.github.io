// Stop 2. Two wires, the same call on each. Before, the acknowledgement was held back. In my version it goes out at once.
import * as THREE from 'three';
import * as kit from '../../wkit.js';
import { C, V, PI, glowV, add, Spring, local, hitBall, inst, button, round, text } from './util.js';
const { Batch, box, rbox, cyl, ring, clamp, mix } = kit;

const XA = -2.35; const XB = 2.35; const Y = [2.95, 1.62]; const GATE = 0;
const TOTAL = [2, 0.4]; const LEG = [0.32, 0.2]; // seconds on screen, and for one way along the wire. 40 ms is slowed down so it can be seen
const MS = [2000, 40]; const COL = ['#ffb03a', '#2ee6cf'];

export function signal({ snd, status, reduce }, G, fx) {
  const b = new Batch(); const gl = new Batch();
  // the frame that carries both wires
  b.add(rbox(6.9, 0.22, 0.7, 0.06, 1), { p: [0, 0.12, -0.2], c: C.slate }).add(rbox(6.7, 3.9, 0.12, 0.08, 1), { p: [0, 2.15, -0.62], c: 0x1d3f49 }); for (const x of [-3.3, 3.3]) b.add(rbox(0.2, 4, 0.34, 0.06, 1), { p: [x, 2.15, -0.5], c: C.white }); b.add(rbox(6.9, 0.16, 0.4, 0.06, 1), { p: [0, 4.18, -0.5], c: C.white });
  for (const y of Y) { // the app on the left, the device on the right, the wire between them
    b.add(rbox(0.72, 0.62, 0.5, 0.06, 2), { p: [XA - 0.42, y + 0.04, -0.2], c: C.white }).add(rbox(0.56, 0.4, 0.04, 0.03, 1), { p: [XA - 0.42, y + 0.09, 0.06], c: C.ink }).add(rbox(0.72, 0.62, 0.5, 0.12, 2), { p: [XB + 0.42, y + 0.04, -0.2], c: C.white }).add(cyl(0.17, 0.17, 0.05, 24), { p: [XB + 0.42, y + 0.06, 0.06], r: [PI / 2, 0, 0], c: C.ink }).add(cyl(0.03, 0.03, XB - XA, 8), { p: [0, y, -0.2], r: [0, 0, PI / 2], c: 0x7fb6b1 }); for (const x of [XA + 0.04, XB - 0.04, -1.2, 1.2]) b.add(ring(0.2, 0.035, 8, 24), { p: [x, y, 0], r: [0, PI / 2, 0], c: C.white }).add(box(0.06, 0.06, 0.55), { p: [x, y - 0.2, -0.3], c: C.white });
    gl.add(box(0.36, 0.03, 0.01), { p: [XA - 0.46, y + 0.18, 0.086], c: C.teal }).add(box(0.24, 0.03, 0.01), { p: [XA - 0.52, y + 0.09, 0.086], c: 0x4fb3a8 }).add(box(0.3, 0.03, 0.01), { p: [XA - 0.49, y, 0.086], c: 0x4fb3a8 }).add(new THREE.TorusGeometry(0.1, 0.012, 6, 24), { p: [XB + 0.42, y + 0.06, 0.09], c: C.teal }); }
  b.add(rbox(0.32, 0.6, 0.5, 0.06, 1), { p: [GATE, Y[0], -0.24], c: 0x34606b }); // only the old way has a gate
  // the desk with one big button
  const P = V(1.95, 0, 1.75); b.add(rbox(1.2, 0.14, 0.8, 0.06, 2), { p: [P.x, 0.86, P.z], c: C.white }).add(rbox(0.7, 0.8, 0.46, 0.08, 1), { p: [P.x, 0.42, P.z], c: C.slate }).add(rbox(0.8, 0.04, 0.62, 0.02, 1), { p: [P.x, 0.94, P.z], c: C.ink }); G.add(b.build()); G.add(gl.build({ material: glowV, cast: false, receive: false }));
  const plate = kit.panel(1.12, 0.24, 260, (g, w, h) => { round(g, 0, 0, w, h, 14, '#15323a'); text(g, 'Send a call', w / 2, h / 2 + 2, 38, '#dff7f4', { w: 700, a: 'center' }); }, { clear: true }); plate.position.set(P.x, 0.77, P.z + 0.406); G.add(plate);
  const send = button(0x18b5a3, 0.2); send.g.position.set(P.x, 0.95, P.z); G.add(send.g);
  // glass tubes, the gate, light capsules
  const tb = new Batch(); for (const y of Y) tb.add(new THREE.CylinderGeometry(0.17, 0.17, XB - XA, 20, 1, true), { p: [0, y, 0], r: [0, 0, PI / 2], c: 0xbff5ee }); const tubes = tb.build({ material: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), cast: false, receive: false }); tubes.renderOrder = 4; G.add(tubes);
  const gate = new THREE.Group(); gate.position.set(GATE, Y[0], 0); { const m = new Batch().add(rbox(0.09, 0.5, 0.5, 0.03, 1), { c: C.amber }).add(box(0.1, 0.07, 0.52), { p: [0, 0.1, 0], c: C.ink }).add(box(0.1, 0.07, 0.52), { p: [0, -0.1, 0], c: C.ink }).build(); kit.outline(m, 0.012); gate.add(m); } G.add(gate); const slide = new Spring(0, 170, 13); let shake = 0;
  const caps = inst(new THREE.CapsuleGeometry(0.075, 0.17, 4, 12).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 18); G.add(caps); const spark = inst(new THREE.PlaneGeometry(1, 0.24), add(), 2); spark.renderOrder = 5; G.add(spark);
  // big numbers, higher than his head, so he never stands in front of them
  const num = Y.map((y, i) => { const o = { ms: MS[i] }; const p = kit.panel(4.6, 0.8, 200, (g, w, h) => { text(g, i ? 'My version' : 'Before', 12, 46, 42, '#a9d6d1', { w: 600 }); text(g, i ? 'ACK at once' : 'ACK held back', 12, 100, 32, COL[i], { w: 560 }); text(g, `${Math.round(o.ms).toLocaleString('en-US')} ms`, w - 12, h / 2 + 4, 146, COL[i], { w: 720, a: 'right' }); }, { clear: true }); p.position.set(0, y + 0.65, -0.545); G.add(p); o.show = (ms) => { if (ms !== o.ms) { o.ms = ms; p.redraw(); } }; return o; });
  // ---------- behaviour ----------
  let hot = false; let tick = 0; const a = V(); const BTN = V(P.x, 1.07, P.z); const lines = [0, 1].map(() => ({ t: 0, u: 0, st: 'idle' }));
  /** where the capsule is, u: 0 app, 1 device and 2 back at the app */
  const xAt = (u) => (u < 1 ? mix(XA, XB, u) : mix(XB, XA, u - 1)); const STOP = 1 + (XB - GATE - 0.2) / (XB - XA); const FREE = TOTAL[0] - (2 - STOP) * LEG[0]; // where the answer waits, and when it is let go
  const runs = (l) => l.st !== 'idle' && l.st !== 'done'; const start = (i) => { lines[i].t = lines[i].u = 0; lines[i].st = 'out'; num[i].show(0); };
  /** every press sends: my line takes the next call straight away, the old one only when it is free */
  function call() { send.press(); snd.click(); snd.key(2); start(1); if (runs(lines[0])) return status('My version is ready for the next one. The old way is still waiting.'); start(0); status('And they’re off.'); }
  function step(l, i, dt) {
    if (!runs(l)) return; l.t += dt; if (l.t >= TOTAL[i]) return finish(l, i);
    if (l.st === 'out' && l.t >= LEG[i]) { l.st = 'back'; snd.tick(false); }
    if (l.st === 'held') { if (l.t >= FREE) { l.st = 'free'; snd.tick(true); } } else if (l.st !== 'free') { l.u = Math.min(2, l.t / LEG[i]); if (i === 0 && l.u >= STOP) { l.u = STOP; l.st = 'held'; shake = 1; snd.hit('plastic', 0.5, 0.4); } }
    if (l.st === 'free') l.u = Math.min(2, STOP + (l.t - FREE) / LEG[i]);
  }
  function finish(l, i) { l.st = 'done'; num[i].show(MS[i]); fx.emit(a.set(XA - 0.1, Y[i], 0.1).add(G.position), i ? C.teal : C.amber, i ? 22 : 8, i ? 3 : 1.5); if (i) { snd.arrive(); if (runs(lines[0])) status('Mine is back already, and I slowed it down so you can see it. The old way is still waiting.'); } else { snd.tick(false); status('About 2,000 ms before. About 40 ms now.'); } }
  const api = {
    id: 'signal', name: 'Slow signal', r: 1.5, ry: 2.3, say: { title: 'Two seconds? Not on my watch.', text: 'A diagnostic call to a research device took about 2 seconds. I followed it out of my own code and into the network until I found who was waiting for whom. Now it takes about 40 ms.', how: 'Send a call and watch both versions race.', actions: [{ label: 'Send a call', run: call }], more: { label: 'How I did it', html: '<ul><li>I didn’t guess, I measured, on Windows and on Linux. The delay was in the network: Windows held back its TCP acknowledgements (delayed ACK).</li><li>I wrote a custom socket setup in .NET that acknowledges every packet at once.</li><li>The call went from about 2 s to about 40 ms.</li><li><a href="https://github.com/himal28924/Windows_delayed_ack_workaround">The workaround is public on GitHub</a>, so you can use it too.</li></ul>' } },
    leave() { hot = false; },
    colliders: [[-3.5, -0.9, 3.5, 0.2], [1.3, 1.3, 2.6, 2.2]], far: { hit: (input) => api.pick(local(input, G)), run: call },
    pick(ray) { return !!hitBall(ray, BTN, 0.32); },
    hover(input) { hot = api.pick(local(input, G)); return hot; },
    down(input) { if (!api.pick(local(input, G))) return false; call(); return true; },
    update(dt, t, active, input) {
      if (active && input.pressed.has('Space')) call(); send.hot = hot; send.update(dt);
      tick++; lines.forEach((l, i) => { step(l, i, dt); if (runs(l) && tick % 3 === 0) num[i].show(Math.round((l.t / TOTAL[i]) * MS[i])); });
      slide.to = lines[0].st === 'free' ? 1 : 0; shake = Math.max(0, shake - dt * 2.5); gate.position.y = Y[0] - slide.step(dt) * 0.44; gate.position.x = GATE + (reduce ? 0 : Math.sin(shake * 30) * 0.03 * shake); // it drops, so it never covers the number
      lines.forEach((l, i) => { const run = runs(l); if (!i) spark.visible = lines.some(runs); const held = l.st === 'held'; for (let k = 0; k < 5; k++) { const u = l.u - k * (held ? 0.055 : 0.045); const vis = run && u > 0.01 && !(l.u >= 1 && u < 1); const jig = held && !reduce ? Math.sin(t * 38 + k) * 0.008 : 0; caps.put(i * 5 + k, a.set(xAt(clamp(u, 0, 2)) + jig, Y[i], 0), vis ? 1 - k * 0.1 : 0); caps.tint(i * 5 + k, l.u < 1 ? 0xbffcf4 : i ? 0x4dffe6 : C.amber, k ? 0.9 : 1.15); }
        spark.put(i, a.set(xAt(l.u) + (l.u < 1 ? -0.35 : 0.35), Y[i], 0.02), run && !held ? [0.8, 1, 1] : 0); spark.tint(i, i || l.u < 1 ? C.teal : C.amber, 0.5);
        // between calls: answers queue at the gate on the old wire and run straight through on mine
        for (let k = 0; k < 4; k++) { const n = 10 + i * 4 + k; const x = i ? mix(XB, XA, ((reduce ? 0 : t * 0.3) + k / 4 + 0.125) % 1) : GATE + 0.24 + k * 0.24; caps.put(n, a.set(x, Y[i], 0), run ? 0 : 0.7); caps.tint(n, i ? C.teal : C.amber, 0.9); } });
    } };
  return api;
}
