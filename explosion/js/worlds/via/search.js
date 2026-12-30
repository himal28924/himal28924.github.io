// Stop 5: looking for an internship. He quit the warehouse job to search full-time. Letters go out, some come back
// with a no, he straightens up and sends the next one, and then one says yes. One click plays it all; more clicks are faster.
import * as THREE from 'three';
import { Batch, box, rbox, cyl, ball, panel, picture, outline, toonV, ease, smooth, clamp, v3, FONT } from '../../wkit.js';
import { bar, spring, ink, prism, onZ, hitsBox } from './bits.js';
import { C } from './campus.js';

const DESK = [-0.05, 0, -17.95]; const TOP = 0.86; const BOARD = [0, 2.02, -20]; const BOX = [1.42, 0, -18.25]; const V = [-2.55, 0, -19.4];
const STACK = v3(DESK[0] + 0.36, TOP + 0.1, DESK[2] + 0.05); const SLOT = v3(BOX[0], 1.12, BOX[2] + 0.27);
const ADS = [['Web shop', '#2f8fe0'], ['App studio', '#8a5bd0'], ['Game studio', '#e4572e'], ['Travel site', '#1f9c8f'], ['Robot lab', '#d08a12'], ['Music app', '#c8457c']]; // made up
const spot = (i) => v3(BOARD[0] + (i % 3 - 1) * 0.9, BOARD[1] + (i < 3 ? 0.4 : -0.42), BOARD[2] + 0.1);
const TRIES = 5; // only the length of this little game, not how many he really sent
const OUT = 0.55; const REPLY = 0.95; const BACK = 1.55; // seconds after sending: in the box, on its way back, here

export function search(ctx) {
  const { scene, player, snd, status, live, colliders, fx, portals, reduce } = ctx; const gate = portals[0]; gate.shut = true; const [gx, gz] = gate.pos;
  // ---------- the notice board, the desk with a laptop, the mailbox ----------
  const b = new Batch(); for (const s of [-1, 1]) b.add(box(0.13, 3.05, 0.13), { p: [BOARD[0] + s * 1.5, 1.52, BOARD[2] - 0.02], c: 0x7a5233 }); b.add(rbox(3.1, 1.86, 0.1, 0.03, 1), { p: [BOARD[0], BOARD[1], BOARD[2]], c: 0x94683c }).add(box(2.84, 1.62, 0.03), { p: [BOARD[0], BOARD[1], BOARD[2] + 0.05], c: 0xd9ac74 }).add(prism(0.85, 0.3, 3.5), { p: [BOARD[0], 3.0, BOARD[2]], r: [0, Math.PI / 2, 0], c: 0x2f6f86 });
  b.add(rbox(1.36, 0.07, 0.74, 0.03, 1), { p: [DESK[0], TOP - 0.035, DESK[2]], c: C.wood }).add(rbox(0.4, 0.62, 0.62, 0.03, 1), { p: [DESK[0] + 0.42, 0.5, DESK[2]], c: 0xf3f1ec }); for (const y of [0.34, 0.62]) b.add(rbox(0.14, 0.035, 0.03, 0.01, 1), { p: [DESK[0] + 0.42, y, DESK[2] + 0.32], c: C.dark }); for (const z of [-0.3, 0.3]) b.add(box(0.06, 0.82, 0.06), { p: [DESK[0] - 0.6, 0.41, DESK[2] + z], c: C.dark });
  b.add(rbox(0.52, 0.03, 0.36, 0.01, 1), { p: [DESK[0] - 0.3, TOP + 0.02, DESK[2] + 0.05], r: [0, -0.25, 0], c: 0x9aa6b0 }).add(rbox(0.52, 0.36, 0.025, 0.01, 1), { p: [DESK[0] - 0.255, TOP + 0.2, DESK[2] - 0.16], r: [-0.2, -0.25, 0], c: 0x55636f }).add(cyl(0.05, 0.042, 0.11, 12), { p: [DESK[0] + 0.02, TOP + 0.055, DESK[2] + 0.22], c: 0xe4572e });
  bar(b, [BOX[0], 0, BOX[2]], [BOX[0], 0.8, BOX[2]], 0.06, C.dark, 8); b.add(cyl(0.24, 0.28, 0.07, 16), { p: [BOX[0], 0.035, BOX[2]], c: C.dark });
  // the yes also lights the portal: stone steps, two blocks and a cable
  b.add(cyl(1.75, 1.9, 0.12, 28), { p: [gx, 0.05, gz], c: 0x9aa6b0 }); for (const s of [-1, 1]) b.add(rbox(0.42, 0.7, 0.5, 0.08, 2), { p: [gx + s * 1.62, 0.35, gz + s * 0.36], r: [0, gate.ry, 0], c: 0x4b5a68 }); const wire = [[BOX[0] + 0.22, 0.05, BOX[2]], [2.1, 0.05, -18.3], [2.5, 0.05, -18.75], [gx - 0.5, 0.12, gz + 1.0]]; for (let i = 0; i < 3; i++) bar(b, wire[i], wire[i + 1], 0.045, 0x1b2230);
  // what he left behind: a warehouse trolley with boxes, and a hook for the vest
  b.add(rbox(1.15, 0.08, 0.75, 0.03, 1), { p: [V[0] - 0.95, 0.24, V[2]], c: 0x2f6fb5 }); for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) b.add(cyl(0.09, 0.09, 0.06, 10), { p: [V[0] - 0.95 + x, 0.1, V[2] + z], r: [Math.PI / 2, 0, 0], c: 0x1b2230 }); bar(b, [V[0] - 1.5, 0.25, V[2] - 0.3], [V[0] - 1.6, 1.15, V[2] - 0.3], 0.025, 0x2f6fb5); bar(b, [V[0] - 1.5, 0.25, V[2] + 0.3], [V[0] - 1.6, 1.15, V[2] + 0.3], 0.025, 0x2f6fb5); bar(b, [V[0] - 1.6, 1.15, V[2] - 0.3], [V[0] - 1.6, 1.15, V[2] + 0.3], 0.025, 0x2f6fb5);
  for (const [x, y, z, s, a] of [[-1.15, 0.52, 0, 0.48, 0.1], [-0.65, 0.46, 0.08, 0.36, -0.2], [-1.05, 0.95, 0, 0.38, 0.3]]) b.add(rbox(s, s, s, 0.02, 1), { p: [V[0] + x, y, V[2] + z], r: [0, a, 0], c: 0xc99258 }).add(box(s * 0.2, 0.01, s * 1.01), { p: [V[0] + x, y + s / 2, V[2] + z], r: [0, a, 0], c: 0xe8d3a8 });
  bar(b, [V[0], 0, V[2] - 0.05], [V[0], 1.95, V[2] - 0.05], 0.045, C.dark, 8); bar(b, [V[0], 1.85, V[2] - 0.05], [V[0], 1.92, V[2] + 0.2], 0.028, C.dark); b.add(cyl(0.3, 0.34, 0.08, 16), { p: [V[0], 0.04, V[2] - 0.05], c: C.dark }); scene.add(b.build());
  colliders.push([BOARD[0] - 1.6, BOARD[2] - 0.15, BOARD[0] + 1.6, BOARD[2] + 0.15], [DESK[0] - 0.68, DESK[2] - 0.37, DESK[0] + 0.68, DESK[2] + 0.37], [BOX[0], BOX[2], 0.3], [V[0] - 1.6, V[2] - 0.5, V[0] - 0.3, V[2] + 0.5], [V[0], V[2], 0.3], [gx - 1.62, gz - 0.36, 0.3], [gx + 1.62, gz + 0.36, 0.3]);
  // the hi-vis vest
  const vb = new Batch(); vb.add(rbox(0.56, 0.7, 0.2, 0.07, 2), { p: [0, -0.42, 0], c: 0xffd21f }).add(rbox(0.58, 0.075, 0.215, 0.02, 1), { p: [0, -0.52, 0], c: 0xe9eef0 }); for (const s of [-1, 1]) vb.add(rbox(0.075, 0.36, 0.215, 0.02, 1), { p: [s * 0.16, -0.28, 0], c: 0xe9eef0 }).add(rbox(0.14, 0.16, 0.2, 0.05, 1), { p: [s * 0.18, -0.06, 0], c: 0xffd21f }); vb.add(box(0.02, 0.62, 0.02), { p: [0, -0.42, 0.105], c: 0xb98d00 }); const vest = outline(vb.build(), 0.016); const HOOK = v3(V[0], 1.92, V[2] + 0.14); vest.position.copy(HOOK); scene.add(vest);
  // six ads in one picture
  const ads = panel(2.84, 1.62, 330, (g, w, h) => { const k = w / 2.84; ADS.forEach(([name, col], i) => { const p = spot(i); g.save(); g.translate((p.x - BOARD[0]) * k + w / 2, h / 2 - (p.y - BOARD[1]) * k); g.rotate([-0.03, 0.02, -0.015, 0.025, -0.02, 0.03][i]); const W = 0.76 * k; const H = 0.64 * k; g.fillStyle = 'rgba(70,40,15,.3)'; g.fillRect(-W / 2 + 5, -H / 2 + 7, W, H); g.fillStyle = '#fffdf6'; g.fillRect(-W / 2, -H / 2, W, H); g.fillStyle = col; g.fillRect(-W / 2, -H / 2, W, H * 0.4); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `700 ${H * 0.175}px ${FONT}`; g.fillText(name, 0, -H * 0.21); g.fillStyle = '#1b2230'; g.font = `620 ${H * 0.16}px ${FONT}`; g.fillText('Intern wanted', 0, H * 0.13); g.fillStyle = '#c3cad0'; g.fillRect(-W * 0.34, H * 0.24, W * 0.68, 5); g.fillRect(-W * 0.34, H * 0.34, W * 0.45, 5); g.fillStyle = '#1b2230'; g.beginPath(); g.arc(0, -H * 0.45, 8, 0, 7); g.fill(); g.restore(); }); }, { clear: true }); ads.position.set(BOARD[0], BOARD[1], BOARD[2] + 0.07); scene.add(ads);
  const laptop = panel(0.46, 0.3, 420, (g, w, h) => { g.fillStyle = '#0f2230'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc48f'; g.font = `680 ${h * 0.2}px ${FONT}`; g.fillText('My CV', w * 0.09, h * 0.27); g.fillStyle = '#8fb0c2'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.09, h * (0.4 + i * 0.13), w * [0.8, 0.66, 0.74, 0.4][i], h * 0.05); }); laptop.position.set(DESK[0] - 0.258, TOP + 0.203, DESK[2] - 0.143); laptop.rotation.set(-0.2, -0.25, 0, 'YXZ'); scene.add(laptop);
  // the mailbox: its head gulps when a letter goes in, its flag goes up when one comes back
  const head = new THREE.Group(); head.position.set(BOX[0], 0.78, BOX[2]); const mb = new Batch().add(rbox(0.62, 0.62, 0.46, 0.09, 3), { p: [0, 0.31, 0], c: 0xf2a51f }).add(rbox(0.66, 0.09, 0.5, 0.04, 2), { p: [0, 0.6, 0], c: 0xd9860f }).add(rbox(0.42, 0.07, 0.03, 0.01, 1), { p: [0, 0.4, 0.235], c: 0x1b2230 }).add(box(0.24, 0.15, 0.02), { p: [0, 0.18, 0.232], c: 0xfffdf6 }); head.add(outline(mb.build(), 0.02)); scene.add(head);
  const flag = new Batch().add(box(0.03, 0.34, 0.03), { p: [0, 0.17, 0], c: C.dark }).add(box(0.03, 0.13, 0.2), { p: [0, 0.29, 0.1], c: 0xe4342a }).build(); flag.position.set(0.35, 0.3, 0); head.add(flag); const gulp = spring(1, 300, 11); let up = 0; let mail = 0;
  // ---------- letters going out, the pile they come from, and what comes back ----------
  const NP = 7; const N = TRIES + NP + 1; const lb = new Batch().add(box(0.42, 0.28, 0.018), { c: 0xfffdf6 }).add(box(0.27, 0.012, 0.004), { p: [-0.065, 0.055, 0.011], r: [0, 0, -0.52], c: 0x8a97a3 }).add(box(0.27, 0.012, 0.004), { p: [0.065, 0.055, 0.011], r: [0, 0, 0.52], c: 0x8a97a3 }).add(cyl(0.03, 0.03, 0.006, 10), { p: [0, -0.01, 0.012], r: [Math.PI / 2, 0, 0], c: 0xe4572e });
  const lm = new THREE.InstancedMesh(lb.build({ ink: false }).geometry, toonV, N); lm.castShadow = true; lm.frustumCulled = false; const li = new THREE.InstancedMesh(box(0.42, 0.28, 0.018), ink(0.014), N); li.frustumCulled = false; li.instanceMatrix = lm.instanceMatrix; scene.add(lm, li);
  const card = (word, back, ink2, sub) => { const t = picture(400, 320, (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink2; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = ink2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `780 ${sub ? 108 : 150}px ${FONT}`; g.fillText(word, w / 2, sub ? h * 0.38 : h * 0.53); if (sub) { g.font = `640 58px ${FONT}`; g.fillText(sub, w / 2, h * 0.7); } }); return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }); };
  const noes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.66), card('No,', '#fbe3dc', '#b8321f', 'thank you'), TRIES); noes.frustumCulled = false; const yes = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.66), card('Yes!', '#ffc93a', '#1b2230')); yes.visible = false; yes.renderOrder = 4; scene.add(noes, yes);
  // lamps run along the cable to the portal
  const NL = 10; const lamps = new THREE.InstancedMesh(ball(0.075, 10, 7), new THREE.MeshBasicMaterial({ toneMapped: false }), NL); lamps.frustumCulled = false; const curve = new THREE.CatmullRomCurve3(wire.map((p) => v3(...p))); const o = new THREE.Object3D(); const c0 = new THREE.Color(0x54616c); const c1 = new THREE.Color(0xffb43c); for (let i = 0; i < NL; i++) { o.position.copy(curve.getPoint(i / (NL - 1))); o.position.y += 0.06; o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); lamps.setColorAt(i, c0); } scene.add(lamps);

  // ---------- the search ----------
  let sent = []; let wait = 0; let gap = 0; let low = 0; let hop = 0; let toss = 0; let sag = 0; let here = false; let run = 0; let open = false; let vt = 0; let won = 0; const grow = spring(0.42, 90, 9);
  const NO = ['A no. Back straight, next one.', 'Another no. Keep going.', 'No again. The next one is already written.', 'Still no. One more.'];
  /** letters leave one by one. ad: the one clicked, or the first without an answer. from: where a dragged letter was let go */
  function send(ad = -1, from = STACK) {
    if (won) { if (won < 2.5) return; sent = []; won = 0; yes.visible = false; } // again from the start, the portal stays open
    if (gap > 0) return; if (sent.length >= TRIES) { status('All sent. Now we wait for the post.'); return; }
    const taken = (i) => sent.some((s) => s.ad === i); if (ad < 0 || taken(ad)) ad = ADS.findIndex((_, i) => !taken(i)); const k = sent.length; sent.push({ ad, k, t: 0, from: from.clone(), sq: spring(1, 260, 12) }); gap = 0.32; wait = 0; low = 0; toss = 0.4; vt = vt || 0.001; snd.paper(0.8); if (live()) player.feel('bold', 1); if (!k) status('Sent. Now we wait for an answer.');
  }
  function answer(s) {
    if (s.k < TRIES - 1) { s.sq.v = -5; if (live()) { snd.hit('board', 0.4, 0.5); snd.denied(); } status(NO[s.k]); if (sent.length === s.k + 1) { low = 0.62; wait = 0.85; } } // he straightens up and sends the next one himself
    else { won = 0.001; low = 0; if (live()) { snd.fixed(); snd.powerUp(); fx.emit([yes.position.x, yes.position.y, yes.position.z + 0.2], 0xffc93a, 40, 4); fx.emit([yes.position.x, yes.position.y, yes.position.z + 0.2], 0xffffff, 16, 3); player.feel('happy', 2.6); hop = 1; } if (here) ctx.anime.mark('*'); status('A yes! Going all in paid off.'); if (!open) { open = true; run = 0.001; } }
  }
  /** he walked on without playing it to the end: the way is open all the same */
  const unlock = () => { if (!open) { open = true; run = 0.001; } };
  // asleep, the portal is grey. The yes gives it its colours
  let shade = -1; let paint = null; const grey = new THREE.Color(0x8d99a5);
  function dim(k) { if (k === shade) return; shade = k; if (!paint) { const [disc, shards] = gate.obj.group.children; paint = [disc.material.uniforms.a.value, disc.material.uniforms.b.value, shards.material.color, shards.material.emissive].map((c) => [c, c.clone(), grey.clone().multiplyScalar(c === disc.material.uniforms.b.value ? 0.35 : 1)]); } for (const [c, full, off] of paint) c.lerpColors(off, full, k); }
  let held = null; let moved = 0; const aim = v3(); let hot = 0; const q = v3();
  const at = (r) => { if (hitsBox(r, [DESK[0] - 0.7, 0.6, DESK[2] - 0.4], [DESK[0] + 0.7, 1.3, DESK[2] + 0.4])) return 'pile'; if (hitsBox(r, [BOX[0] - 0.4, 0.4, BOX[2] - 0.35], [BOX[0] + 0.45, 1.55, BOX[2] + 0.35])) return 'box'; for (let i = 0; i < ADS.length; i++) { const p = spot(i); if (hitsBox(r, [p.x - 0.42, p.y - 0.36, p.z - 0.1], [p.x + 0.42, p.y + 0.36, p.z + 0.1])) return i; } return ''; };
  const st = {
    id: 'internship', name: 'Internship search', pos: [-1.35, -17.0], r: 1.5, ry: 1.0, focus: [0.8, 1, -18.6], view: { p: [0.2, 3.2, -10.2], l: [0.5, 1.6, -19], fov: 42, shift: 0.3 },
    say: { place: 'Looking for an internship', title: 'I quit my job to find the right one', text: 'I needed an internship, and fast. So I left the warehouse, lived on savings and made the search my full-time job. All in. It worked.', how: 'Send an application, or drag one to the mailbox. This is a game: the ads and answers are made up.', actions: [{ label: 'Send an application', run: () => send() }] },
    far: { hit: (i) => at(i.ray) !== '', run: (i) => { const h = at(i.ray); send(typeof h === 'number' ? h : -1); } },
    enter() { here = true; if (open && !sent.length) st.say.status = 'The way to Beumer is open.'; }, leave() { here = false; held = null; player.arms = null; if (!sent.length) unlock(); },
    hover(i) { return !!held || at(i.ray) !== ''; },
    down(i) { const h = at(i.ray); if (h === '') return false; if (h === 'pile') { held = { p: STACK.clone() }; aim.copy(STACK).setY(STACK.y + 0.25); moved = 0; snd.tick(true); } else send(h === 'box' ? -1 : h); return true; },
    move(i) { if (!held) return; moved += Math.abs(i.vx) + Math.abs(i.vy); const h = onZ(i.ray, DESK[2] + 0.45); if (h) aim.set(clamp(h.x, -2, 2.6), clamp(h.y, 0.4, 3), DESK[2] + 0.45); },
    up(i) { if (!held) return; const h = held; held = null; if (moved < 0.02) { send(-1, h.p); return; } const a = at(i.ray); if (typeof a === 'number' || Math.hypot(aim.x - BOX[0], aim.y - 1.05) < 0.75) send(typeof a === 'number' ? a : -1, h.p); else { snd.paper(0.4); status('Almost. Drop it at the mailbox.'); } },
    update(dt, t, active) {
      if (!open && Math.hypot(player.pos.x - gx, player.pos.z - gz) < 3.6) unlock();
      gap -= dt; if (wait > 0) { wait -= dt; if (wait <= 0) send(); } if (won) won += dt; if (mail > 0) mail -= dt;
      // letters and answers
      let n = 0; const put = () => { o.updateMatrix(); lm.setMatrixAt(n++, o.matrix); }; const left = Math.max(1, NP - sent.length); o.scale.setScalar(1); for (let i = 0; i < NP; i++) { if (i >= left) { o.position.y = -9; } else o.position.set(STACK.x + Math.sin(i * 5) * 0.02, TOP + 0.012 + i * 0.022, STACK.z); o.rotation.set(-Math.PI / 2, 0, Math.sin(i * 7) * 0.12); put(); }
      if (held) { held.p.lerp(aim, ease(dt, 18)); o.position.copy(held.p); o.rotation.set(-0.2, 0, clamp((held.p.x - aim.x) * 0.6, -0.5, 0.5)); } else o.position.y = -9; put();
      for (let i = 0; i < TRIES; i++) {
        const s = sent[i]; o.scale.setScalar(1); if (!s) { o.position.set(0, -9, 0); put(); noes.setMatrixAt(i, o.matrix); continue; } const was = s.t; s.t += dt; const past = (k) => was < k && s.t >= k;
        if (past(OUT)) { gulp.v = 5; if (live()) snd.thunk(); } if (past(REPLY)) { mail = 0.5; gulp.v = 3; if (live()) snd.paper(1); }
        const k = clamp(s.t / OUT); o.position.lerpVectors(s.from, SLOT, smooth(k)); o.position.y += Math.sin(k * Math.PI) * (reduce ? 0.25 : 0.75); o.rotation.set(-0.3 * k, 0, reduce ? 0 : -smooth(k) * Math.PI * 2); o.scale.setScalar(k < 1 ? 1 - Math.max(0, k - 0.85) * 4 : 0); put();
        const good = i === TRIES - 1; const u = smooth((s.t - REPLY) / (BACK - REPLY)); const to = good ? q.set(0.15, 2.3, -17.2) : q.copy(spot(s.ad)).setZ(BOARD[2] + 0.13 + i * 0.004); s.sq.step(dt); o.position.lerpVectors(SLOT, to, u); o.position.y += Math.sin(u * Math.PI) * 0.5; o.rotation.set(0, 0, (reduce ? 0 : (1 - u) * 3) + [0.09, -0.07, 0.06, -0.1, 0.04][i]); o.scale.setScalar(s.t < REPLY ? 0 : (0.35 + u * 0.65) * (good ? 1.25 : clamp(s.sq.x, 0.7, 1.2)));
        if (good) { yes.visible = s.t >= REPLY; yes.position.copy(o.position); yes.rotation.copy(o.rotation); yes.scale.copy(o.scale); if (won) yes.position.y += reduce ? 0 : Math.sin(t * 3) * 0.04; o.scale.setScalar(0); } o.updateMatrix(); noes.setMatrixAt(i, o.matrix); if (past(BACK)) answer(s);
      }
      lm.instanceMatrix.needsUpdate = noes.instanceMatrix.needsUpdate = true;
      gulp.step(dt); const g = clamp(gulp.x, 0.75, 1.3); head.scale.set(2 - g, g, 2 - g); up += ((mail > 0 ? 1 : 0) - up) * ease(dt, 14); flag.rotation.x = (1 - up) * 1.5;
      hot += ((held ? 1 : 0) - hot) * ease(dt, 10); head.position.y = 0.78 + hot * (reduce ? 0.03 : 0.03 + Math.sin(t * 9) * 0.03);
      // the lamps, then the portal
      if (run) { const was = run; run += dt; const lit = Math.min(NL, Math.floor(run / 0.07)); if (lit !== Math.min(NL, Math.floor(was / 0.07))) { for (let i = 0; i < NL; i++) lamps.setColorAt(i, i < lit ? c1 : c0); lamps.instanceColor.needsUpdate = true; if (live()) snd.key(lit % 8); } if (run > 0.9) { run = 0; grow.to = 1; gate.shut = false; if (live()) { snd.shock(); fx.emit([gx, 1.7, gz + 0.3], 0xffb43c, 44, 4.4); } } }
      if (won > 2.2 && won - dt <= 2.2) status('A yes! The way to Beumer is open.');
      grow.step(dt); if (gate.obj) { const k = Math.max(0.1, grow.x); gate.obj.group.scale.setScalar(k); gate.obj.group.position.y = 0.1 + (1 - k) * 1.1; dim(clamp((grow.x - 0.42) / 0.5)); }
      // the vest comes off with the first letter
      if (vt) { vt = Math.min(1.4, vt + dt); const k = clamp(vt / 0.75); vest.position.set(HOOK.x - k * 0.95, HOOK.y + Math.sin(k * Math.PI) * 0.7 - k * 0.42, HOOK.z + k * 0.1); vest.rotation.set(-k * 1.45, k * 5.9, 0); vest.position.y = Math.max(vest.position.y, 1.34 * k); } else vest.rotation.z = Math.sin(t * 1.5) * 0.04;
      // him: a throw, a slump at a no, up again, and a jump at the yes
      low = Math.max(0, low - dt); toss = Math.max(0, toss - dt); hop = Math.max(0, hop - dt * 1.9); sag += ((low > 0 ? 1 : 0) - sag) * ease(dt, low > 0 ? 9 : 14);
      if (active) { if (low > 0) player.feel('cold', 0.1); else if (sag > 0.4) player.feel('bold', 1); player.head.rotation.x += sag * 0.5; player.chest.rotation.x += sag * 0.22; player.arms = hop > 0 || (won && won < 2) ? [-2.9, -2.9] : toss > 0 ? [-0.2, -1.7] : null; if (hop > 0) player.body.position.y += Math.sin(hop * Math.PI) * 0.4; }
    },
  };
  return st;
}
