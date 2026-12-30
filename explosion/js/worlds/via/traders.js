// Stop 2: the bachelor project as a tiny warehouse. The screen follows the crates, and a rule guards the stock.
import * as THREE from 'three';
import { Batch, box, rbox, cyl, ring, panel, outline, toonV, ease, smooth, clamp, v3, FONT } from '../../wkit.js';
import { bar, spring, ink, local, onZ, hits } from './bits.js';
import { C } from './campus.js';

const AT = [8.6, 0, 1.9]; const MAX = 9; const S = 0.56; const ORDER = 3; // one full bike
const slot = (i) => [-2.55 + (i % 3) * 0.78, 0.47 + Math.floor(i / 3) * 0.8, -1.0]; const PALLET = [[-4.3, 0.46, -0.1], [-3.66, 0.46, -0.1], [-3.98, 1.03, -0.1]]; const BED = [[0.72, 0.72, 0], [1.3, 0.72, 0], [1.01, 1.29, 0]]; const HOME = 1.9; const BZ = 0.75;

export function traders(ctx) {
  const { scene, snd, status, colliders, fx, reduce } = ctx; const G = new THREE.Group(); G.position.set(...AT); scene.add(G);
  // ---------- the little depot ----------
  const b = new Batch(); b.add(rbox(9.6, 0.16, 3.7, 0.05, 1), { p: [-0.3, 0.02, 0.05], c: 0xc9c3b8 }).add(box(9.2, 3.5, 0.14), { p: [-0.3, 1.8, -1.7], c: 0x3f5a6b }); for (let i = 0; i < 16; i++) b.add(box(0.05, 3.4, 0.05), { p: [-4.7 + i * 0.58, 1.8, -1.62], c: 0x4b6a7d });
  b.add(rbox(10, 0.2, 2.6, 0.06, 1), { p: [-0.3, 3.75, -0.75], r: [0.06, 0, 0], c: 0xd86a35 }).add(box(10, 0.34, 0.08), { p: [-0.3, 3.62, 0.55], c: 0xf0ece2 }); for (let i = 0; i < 10; i++) b.add(box(0.5, 0.35, 0.09), { p: [-4.75 + i * 0.99, 3.62, 0.555], c: 0xd86a35 }); for (const x of [-5.1, 4.5]) bar(b, [x, 0, 0.45], [x, 3.6, 0.45], 0.06, C.dark, 8);
  // shelf, pallet, counter for the paper
  for (const x of [-3.0, -0.54]) for (const z of [-1.35, -0.68]) b.add(box(0.07, 2.65, 0.07), { p: [x, 1.4, z], c: 0x2f6fb5 }); for (let j = 0; j < 4; j++) b.add(box(2.5, 0.06, 0.74), { p: [-1.77, 0.16 + j * 0.8, -1.02], c: j < 3 ? 0xd9a05f : 0x2f6fb5 }).add(box(2.5, 0.09, 0.04), { p: [-1.77, 0.15 + j * 0.8, -0.65], c: 0xf0a43a });
  for (let i = 0; i < 5; i++) b.add(box(0.2, 0.04, 0.8), { p: [-4.5 + i * 0.26, 0.17, -0.1], c: 0xb98450 }); for (const z of [-0.4, 0.2]) b.add(box(1.3, 0.07, 0.08), { p: [-3.98, 0.12, z], c: 0x94683c });
  b.add(rbox(0.8, 0.9, 0.6, 0.05, 1), { p: [3.75, 0.55, -0.9], c: 0xc98b52 }).add(rbox(0.92, 0.07, 0.7, 0.03, 1), { p: [3.75, 1.03, -0.9], c: 0x8a5a36 }); b.add(box(3.66, 2.12, 0.1), { p: [1.35, 2.05, -1.56], c: 0x171d25 });
  G.add(b.build()); colliders.push([AT[0] - 5.2, AT[2] - 1.8, AT[0] + 4.6, AT[2] + 0.55], [AT[0] + 0.9, AT[2] + 0.4, AT[0] + 3.5, AT[2] + 1.2]);
  // ---------- crates ----------
  const cb = new Batch(); cb.add(rbox(S - 0.06, S - 0.06, S - 0.06, 0.02, 1), { c: 0xd9a565 }); const e = S / 2 - 0.035; for (const u of [-1, 1]) for (const v of [-1, 1]) cb.add(box(S, 0.08, 0.08), { p: [0, u * e, v * e], c: 0xb67b3f }).add(box(0.08, S, 0.08), { p: [u * e, 0, v * e], c: 0xb67b3f }).add(box(0.08, 0.08, S), { p: [u * e, v * e, 0], c: 0xb67b3f }); cb.add(box(0.26, 0.18, 0.02), { p: [0, 0, S / 2 - 0.025], c: 0xf7f2e6 }).add(box(0.16, 0.03, 0.02), { p: [0, 0.03, S / 2 - 0.018], c: 0x33404c }).add(box(0.16, 0.03, 0.02), { p: [0, -0.03, S / 2 - 0.018], c: 0x33404c });
  const geo = cb.build().geometry; const N = 18; const im = new THREE.InstancedMesh(geo, toonV, N); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; const li = new THREE.InstancedMesh(rbox(S, S, S, 0.03, 1), ink(0.02), N); li.frustumCulled = false; li.instanceMatrix = im.instanceMatrix; G.add(im, li);
  const crates = Array.from({ length: N }, () => ({ at: 'off', i: 0, p: v3(), sq: spring(1, 320, 13), rz: 0 })); const free = () => crates.find((c) => c.at === 'off'); const on = (at) => crates.filter((c) => c.at === at);
  const gap = (at, n) => { for (let i = 0; i < n; i++) if (!crates.some((c) => (c.at === at || c.goal === at || (c.at === 'held' && c.home === at)) && c.i === i)) return i; return -1; };
  const place = (at, i, p) => { const c = free(); if (!c) return null; c.at = at; c.i = i; c.goal = null; c.p.set(...p); c.sq.x = 0.3; return c; }; for (let i = 0; i < 5; i++) place('shelf', i, slot(i)); PALLET.forEach((p, i) => place('pallet', i, p));
  // ---------- the cargo bike ----------
  const bk = new THREE.Group(); const k = new Batch(); for (const [x, R] of [[-0.95, 0.38], [1.75, 0.3]]) { k.add(ring(R, 0.045, 7, 24), { p: [x, R + 0.05, 0], c: 0x20242a }).add(ring(R - 0.05, 0.015, 4, 20), { p: [x, R + 0.05, 0], c: 0xd5dade }).add(cyl(0.06, 0.06, 0.14, 10), { p: [x, R + 0.05, 0], r: [Math.PI / 2, 0, 0], c: 0x8d959c }); for (let i = 0; i < 5; i++) k.add(box(R * 1.8, 0.014, 0.014), { p: [x, R + 0.05, 0], r: [0, 0, i * 0.628], c: 0xb9c0c6 }); }
  const T = 0x1f9c8f; bar(k, [-0.95, 0.43, 0], [-0.3, 0.4, 0], 0.035, T); bar(k, [-0.3, 0.4, 0], [-0.55, 1.0, 0], 0.035, T); bar(k, [-0.95, 0.43, 0], [-0.48, 0.86, 0], 0.028, T); bar(k, [-0.3, 0.4, 0], [0.25, 0.42, 0], 0.045, T); bar(k, [-0.5, 0.8, 0], [0.22, 0.95, 0], 0.035, T); bar(k, [0.25, 0.35, 0], [0.18, 1.2, 0], 0.035, T); bar(k, [0.18, 1.2, -0.3], [0.18, 1.2, 0.3], 0.025, 0x2b3036); bar(k, [1.6, 0.4, 0], [1.75, 0.35, 0], 0.04, T); k.add(rbox(0.34, 0.09, 0.22, 0.04, 2), { p: [-0.57, 1.06, 0], c: 0x2b3036 });
  k.add(box(1.3, 0.07, 0.72), { p: [1.01, 0.41, 0], c: 0xa8713d }); for (const z of [-0.36, 0.36]) k.add(rbox(1.36, 0.36, 0.05, 0.02, 1), { p: [1.01, 0.56, z], c: 0xe8dcc3 }); for (const x of [0.36, 1.66]) k.add(rbox(0.05, 0.36, 0.72, 0.02, 1), { p: [x, 0.56, 0], c: 0xe8dcc3 }); bk.add(outline(k.build(), 0.016)); bk.position.set(HOME, 0.1, BZ); G.add(bk); const bob = spring(0, 240, 9); let ride = 0; let rolled = 0;
  // ---------- the order note ----------
  const note = new THREE.Group(); const paper = panel(0.62, 0.78, 230, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c23a2a'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#fff'; g.font = `640 ${h * 0.13}px ${FONT}`; g.textAlign = 'center'; g.fillText('Order', w / 2, h * 0.15); g.fillStyle = '#1b2230'; g.font = `760 ${h * 0.4}px ${FONT}`; g.fillText(String(ORDER), w / 2, h * 0.63); g.font = `540 ${h * 0.12}px ${FONT}`; g.fillText('crates', w / 2, h * 0.84); }); paper.position.z = 0.02; note.add(outline(new THREE.Mesh(box(0.66, 0.82, 0.03), paperMat()), 0.02), paper); const NOTE = v3(3.75, 1.5, -0.78); note.position.copy(NOTE); note.rotation.x = -0.12; G.add(note); let up = 0; let lift = 0; let shake = 0;
  // ---------- stock, the rule, and the screen ----------
  let stock = 5; let line = 'Ready'; let bad = 0; let refill = 0;
  const jobs = []; let gate = 0; const due = () => jobs.reduce((n, j) => n + j.left, 0); // accepted, but still on the shelf
  const screen = panel(3.5, 1.96, 200, (g, w, h) => {
    const red = bad > 0; g.fillStyle = red ? '#4a1518' : '#0f2230'; g.fillRect(0, 0, w, h); g.fillStyle = red ? '#7d2226' : '#17384b'; g.fillRect(0, 0, w, 62); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = `660 32px ${FONT}`; g.fillText('Sharma Traders', 24, 42); g.font = `560 21px ${FONT}`; g.fillStyle = '#ffc48f'; g.fillText('Inventory', w - 256, 40); g.fillRect(w - 256, 52, 92, 4); g.fillStyle = '#8fb0c2'; g.fillText('Employees', w - 128, 40);
    g.fillStyle = '#fff'; g.font = `740 168px ${FONT}`; g.fillText(String(stock), 26, 236); g.font = `540 30px ${FONT}`; g.fillStyle = '#b9d3e0'; g.fillText('crates in stock', 170, 130); for (let i = 0; i < MAX; i++) { g.fillStyle = i < stock ? '#46d39a' : 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(170 + i * 56, 164, 46, 62, 6); g.fill(); }
    g.fillStyle = red ? '#ff6b5e' : 'rgba(255,255,255,.08)'; g.fillRect(0, h - 106, w, 106); g.fillStyle = red ? '#2a0a0a' : '#fff'; g.font = `600 31px ${FONT}`; g.fillText(line, 26, h - 60); g.font = `500 22px ${FONT}`; g.fillStyle = red ? '#2a0a0a' : '#8fb0c2'; g.fillText('Rule: never ship more than we have', 26, h - 24); }); screen.position.set(1.35, 2.05, -1.5); G.add(screen); const flash = spring(0, 200, 10);
  const tell = (s, l) => { line = l || s; screen.redraw(); status(s); };
  function refuse(n, left) { bad = 2.6; flash.v = 3; if (n > 1) shake = 0.6; snd.denied(); tell(due() ? (left ? `Only ${left} free. The rest wait for the bike.` : 'All of them are waiting for the bike.') : left ? `Refused. Only ${left} in stock. Receive more first.` : 'Refused. The shelf is empty. Receive more first.'); }
  const launch = (c, goal, i, end) => { c.at = 'fly'; c.goal = goal; c.i = i; c.from = c.p.clone(); c.end = end; c.t = 0; c.sq.v = -4; snd.tick(true); };
  /** the one door every order goes through */
  function order(n, c) {
    const left = stock - due(); if (n > left) { refuse(n, left); return false; } bad = 0;
    if (n === 1 && !jobs.length && !ride && gap('bike', 3) >= 0 && (c || on('shelf').length)) { send(c || top('shelf')); return true; }
    jobs.push({ n, left: n }); line = `Order for ${n} accepted`; screen.redraw(); if (ride) status(n > 1 ? `Order for ${n} accepted. The bike will be right back.` : 'The bike will be right back.'); else if (n > 1) status(on('bike').length || incoming() ? `Order for ${n} accepted. The bike drops off its load first.` : `Order for ${n} accepted.`); return true;
  }
  const top = (at) => on(at).sort((p, q) => q.i - p.i)[0]; const incoming = () => crates.some((c) => c.at === 'fly' && c.goal === 'bike');
  function send(c, whole = false) { stock--; c.whole = whole; launch(c, 'bike', gap('bike', 3)); line = whole ? `Loading an order of ${ORDER}` : 'Loading 1 crate'; screen.redraw(); }
  /** accepted orders leave the shelf in turn. A full order gets an empty bike, so a half loaded one rides first */
  function load(dt) {
    gate -= dt; const j = jobs[0]; if (!j || ride || gate > 0) return;
    if (j.n > 1 && j.left === j.n && (incoming() || on('bike').length)) { if (!incoming()) ride = 0.001; return; }
    const c = top('shelf'); if (!c || gap('bike', 3) < 0) return; send(c, j.n > 1); gate = 0.16; if (--j.left === 0) jobs.shift();
  }
  function receive(c) { if (gap('shelf', MAX) < 0) { bad = 1.6; snd.denied(); tell('The shelf is full. Ship some first.'); return false; } const q = c || top('pallet'); if (!q) { status('The pallet is empty. More crates are on the way.'); return false; } launch(q, 'shelf', gap('shelf', MAX)); return true; }
  /** the note hops up while the system answers. One full order at a time, so quick clicks cannot pile up */
  function fullOrder() { up = 1.3; snd.paper(1); if (jobs.some((j) => j.n > 1) || crates.some((c) => c.at === 'fly' && c.whole && c.goal === 'bike')) { status('One order at a time. The last one is still waiting or loading.'); return; } order(ORDER); }
  function land(c) { c.at = c.goal; c.goal = null; c.sq.v = -7; snd.hit('board', 0.7, 0.6); if (c.at === 'bike') { bob.v = -1.6; const full = on('bike').length === 3; const n = c.whole ? ORDER : 1; if (bad <= 0 && (!c.whole || full)) tell(stock ? `Shipped ${n}. ${stock} left in stock.` : `Shipped ${n}. The shelf is empty.`, `Shipped ${n} crate${n > 1 ? 's' : ''}`); fx.emit([AT[0] + bk.position.x + 1, 1.3, AT[2] + BZ], 0xffd08a, 8, 1.6); if (full) ride = 0.001; } else { stock++; bad = 0; refill = 0.6; tell(`Received 1. ${stock} in stock.`, 'Received 1 crate'); } }
  // ---------- hands ----------
  let held = null; let moved = 0; const aim = v3(); const pick = (ray) => { let best = null; let d = 1e9; for (const c of crates) if ((c.at === 'shelf' || c.at === 'pallet') && hits(ray, c.p.x, c.p.y, c.p.z, 0.36)) { const q = ray.origin.distanceTo(c.p); if (q < d) { d = q; best = c; } } return best; };
  const onNote = (r) => hits(r, NOTE.x, NOTE.y, NOTE.z, 0.48) || hits(r, note.position.x, note.position.y, note.position.z, 0.5); const o = new THREE.Object3D();
  return {
    id: 'bachelor', name: 'Bachelor project', pos: [3.8, 3.7], r: 1.5, ry: 1.7, focus: [AT[0], 1, AT[2]], view: { p: [7.1, 3.0, 13.4], l: [7.35, 1.72, 1.2], fov: 47, shift: 0.3 },
    say: { place: 'Bachelor project at VIA', title: 'Sharma Traders: graded 12', text: 'I built a system that manages stock and employees, and it earned the top grade in Denmark. The rule here: never ship what you don’t have. Try to break it.', how: 'Drag crates from the shelf to the bike, or from the pallet to the shelf. The bike leaves with three.', actions: [{ label: 'Ship one', run: () => order(1) }, { label: 'Receive one', ghost: true, run: () => receive() }, { label: `Order ${ORDER}`, ghost: true, run: fullOrder }],
      more: { label: 'How I built it', html: '<ul><li>.NET, EF Core and PostgreSQL behind a React front end.</li><li>Domain-driven design keeps the business rules in one place, like the one here: too few crates, no order.</li><li>Integration tests and CI/CD check it all.</li></ul><p>The depot is not the real app.</p>' } },
    enter() { screen.redraw(); }, leave() { if (held) { held.at = held.home; held = null; } },
    far: { hit(i) { const r = local(i.ray, AT); return !!pick(r) || onNote(r); }, run(i) { const c = pick(local(i.ray, AT)); if (!c) fullOrder(); else if (c.at === 'shelf') order(1, c); else receive(c); } },
    hover(i) { const r = local(i.ray, AT); return !!held || !!pick(r) || onNote(r); },
    down(i) { const r = local(i.ray, AT); const c = pick(r); if (c) { held = c; c.home = c.at; c.at = 'held'; moved = 0; aim.copy(c.p); c.sq.v = 3; snd.tick(true); return true; } if (onNote(r)) { fullOrder(); return true; } return false; },
    move(i) { if (!held) return; moved += Math.abs(i.vx) + Math.abs(i.vy); const h = onZ(local(i.ray, AT), 0.75); if (h && moved > 0.02) aim.set(clamp(h.x, -5, 4.6), clamp(h.y, 0.4, 3.2), 0.75); },
    up() { if (!held) return; const c = held; held = null; c.at = c.home; const tap = moved < 0.02; const x = c.p.x; if (c.home === 'shelf' && (tap || x > 0.9)) order(1, c); else if (c.home === 'pallet' && (tap || (x > -3.3 && x < 0.6))) receive(c); else snd.hit('board', 0.3, 0.6); },
    update(dt, t, active) {
      if (bad > 0) { bad -= dt; if (bad <= 0) { line = `${stock} in stock`; screen.redraw(); } } flash.step(dt); screen.position.x = 1.35 + (reduce ? 0 : flash.x * 0.4);
      if (refill > 0) { refill -= dt; if (refill <= 0) { const i = gap('pallet', 3); if (i >= 0) { place('pallet', i, PALLET[i]); if (gap('pallet', 3) >= 0) refill = 0.5; } } }
      // the bike rides off when it is full and comes back empty
      if (ride) { ride += dt; const A = 0.6; let x = HOME; let turn = 0; if (ride > A && ride < A + 1.5) { const q = (ride - A) / 1.5; x = HOME + 9 * q * q; if (ride - dt <= A) { snd.arrive(); } } else if (ride >= A + 1.5 && ride < A + 3.0) { if (ride - dt < A + 1.5) crates.forEach((c) => { if (c.at === 'bike') c.at = 'off'; }); const q = (ride - A - 1.5) / 1.5; x = HOME + 1 + 8 * (1 - q) * (1 - q); turn = Math.PI; } else if (ride >= A + 3.0) { const q = smooth((ride - A - 3) / 0.5); x = HOME + 1 - q; turn = Math.PI * (1 - q); if (q >= 1) { ride = 0; turn = 0; x = HOME; bob.v = -1; } } bk.position.x = x; bk.rotation.y = turn; if (ride < A) bk.position.x = HOME - Math.sin(Math.min(1, ride / A) * Math.PI) * 0.12; }
      load(dt);
      bob.step(dt); bk.position.y = 0.1 + bob.x * 0.25; bk.rotation.z = bob.x * 0.06;
      // the order note hops up, and shakes its head when the answer is no
      up = Math.max(0, up - dt); lift = clamp(lift + (up > 0 ? dt : -dt) / 0.35); shake = Math.max(0, shake - dt); const h = smooth(lift); note.position.set(NOTE.x - h * 0.7, NOTE.y + h * 0.75, NOTE.z + h * 0.7); note.scale.setScalar(1 + h * 0.25); note.rotation.z = shake && !reduce ? Math.sin(shake * 42) * 0.16 * (shake / 0.6) : Math.sin(t * 1.6) * 0.03 * (1 - h);
      crates.forEach((c, i) => {
        let ry = 0; let z = 0; c.sq.step(dt); if (c.at === 'off') { o.position.set(0, -20, 0); o.scale.setScalar(0); } else {
          if (c.at === 'held') { c.p.lerp(aim, ease(dt, 18)); z = clamp((aim.x - c.p.x) * -0.5, -0.4, 0.4); } else if (c.at === 'fly') { c.t += dt / 0.62; const q = clamp((c.t - 0.12) / 0.88); const g = c.goal === 'bike' ? v3(...BED[c.i]).applyEuler(bk.rotation).add(bk.position) : v3(...slot(c.i)); const s = smooth(q); c.p.lerpVectors(c.from, g, s); c.p.y += Math.sin(Math.PI * q) * 0.95; c.p.z += Math.sin(Math.PI * q) * 0.75; z = -Math.sin(Math.PI * q) * 0.35; if (c.t >= 1) land(c); } else if (c.at === 'bike') { c.p.set(...BED[c.i]).applyEuler(bk.rotation).add(bk.position); ry = bk.rotation.y; z = bk.rotation.z; } else c.p.lerp(aim2.set(...(c.at === 'shelf' ? slot(c.i) : PALLET[c.i])), ease(dt, 12));
          o.position.copy(c.p); const s = clamp(c.sq.x, 0.2, 1.4); const w = 1 + (1 - s) * 0.5; o.scale.set(w, s, w); o.position.y -= (1 - s) * S / 2; } o.rotation.set(0, ry, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true;
    },
  };
}
const aim2 = v3(); function paperMat() { return new THREE.MeshBasicMaterial({ color: 0xfffaf0 }); }
