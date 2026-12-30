// The hall itself: an invented place with belts at several heights, windows, lamps, racks, and airport luggage that never stops.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, FONT, ball, box, clamp, cyl, rbox, ring, rng, v3 } from '../../wkit.js';
import * as snd from '../../audio.js';
import { BAG, C, SORTS, Track, beltMat, bright, decals, glowV } from './parts.js';

const L0 = 14; const L1 = -47; const W = 13; const ROOF = 10.4; const SPEED = 1.5;

export function hall(ctx) {
  const { scene, reduce, bags } = ctx; const R = rng(23); const shell = new Batch(); const props = new Batch(); const lit = new Batch(); const mid = (L0 + L1) / 2; const long = L0 - L1;

  // floor, walls, roof
  shell.add(box(W * 2, 0.2, long), { p: [0, -0.1, mid], c: 0x42546a }).add(box(8.4, 0.02, long), { p: [0, 0.002, mid], c: 0x5a6f88 });
  for (let z = L0 - 2; z > L1; z -= 4) shell.add(box(W * 2, 0.012, 0.035), { p: [0, 0.012, z], c: 0x374759 });
  for (const s of [-1, 1]) {
    shell.add(box(0.14, 0.02, long), { p: [s * 4.1, 0.014, mid], c: C.yellow }).add(box(0.3, ROOF, long), { p: [s * (W + 0.15), ROOF / 2, mid], c: 0x2f4562 }).add(box(0.16, 1.3, long), { p: [s * W, 0.65, mid], c: 0x26364a }).add(box(0.2, 0.12, long), { p: [s * W, 1.34, mid], c: C.amber });
    for (let z = L0 - 3; z > L1; z -= 7.5) { // columns, side windows, bracing
      shell.add(box(0.46, ROOF, 0.16), { p: [s * 12.5, ROOF / 2, z - 0.2], c: C.steel }).add(box(0.46, ROOF, 0.16), { p: [s * 12.5, ROOF / 2, z + 0.2], c: C.steel }).add(box(0.12, ROOF, 0.42), { p: [s * 12.5, ROOF / 2, z], c: C.mid }).add(box(0.6, 1.1, 0.7), { p: [s * 12.5, 0.55, z], c: C.yellow }).add(box(0.62, 0.2, 0.72), { p: [s * 12.5, 0.45, z], c: C.black }).add(box(0.62, 0.2, 0.72), { p: [s * 12.5, 0.85, z], c: C.black });
      lit.add(box(0.1, 4.4, 4.6), { p: [s * (W - 0.02), 6.6, z - 3.75], c: s < 0 ? 0xffd79a : 0x9cc4ea }); for (const k of [-1.2, 0, 1.2]) shell.add(box(0.2, 4.5, 0.09), { p: [s * (W - 0.05), 6.6, z - 3.75 + k], c: C.dark }); for (const y of [5.4, 6.9]) shell.add(box(0.2, 0.09, 4.7), { p: [s * (W - 0.05), y, z - 3.75], c: C.dark });
    }
  }
  for (let z = L0 - 3; z > L1; z -= 7.5) { // roof trusses with lamps under them
    shell.add(box(W * 2, 0.24, 0.2), { p: [0, ROOF - 0.9, z], c: C.mid }).add(box(W * 2, 0.2, 0.2), { p: [0, ROOF + 0.3, z], c: C.mid }); for (let i = -6; i <= 6; i++) shell.add(box(0.09, 1.65, 0.09), { p: [i * 2, ROOF - 0.3, z], r: [0, 0, i % 2 ? 0.95 : -0.95], c: C.steel });
    for (const x of [-3.3, 3.3]) { shell.add(box(0.03, 2.1, 0.03), { p: [x, ROOF - 1.9, z - 3], c: C.black }).add(cyl(0.1, 0.52, 0.42, 16), { p: [x, 7.4, z - 3], c: C.dark }); lit.add(cyl(0.46, 0.46, 0.05, 16), { p: [x, 7.19, z - 3], c: 0xffe2ad }); }
  }
  shell.add(box(W * 2, 0.2, long), { p: [0, ROOF + 0.6, mid], c: 0x223040 });
  // the far wall: tall windows with the light coming in
  shell.add(box(W * 2, ROOF + 1, 0.4), { p: [0, (ROOF + 1) / 2, L1 - 0.3], c: 0x2f4562 }); for (let i = -2; i <= 2; i++) { const x = i * 4.7; lit.add(box(3.5, 7, 0.1), { p: [x, 5.7, L1], c: bright(i % 2 ? 0xffc06a : 0xffd596, 1) }); for (const k of [-0.9, 0, 0.9]) shell.add(box(0.1, 7.1, 0.16), { p: [x + k, 5.7, L1 + 0.05], c: C.dark }); for (const y of [3.7, 5.4, 7.1]) shell.add(box(3.6, 0.1, 0.16), { p: [x, y, L1 + 0.05], c: C.dark }); shell.add(box(3.9, 0.2, 0.4), { p: [x, 2.1, L1 + 0.1], c: C.mid }); }

  // belts. y goes up over the aisle so nobody bumps their head. turn: the way round that shows the baggage tags to the aisle
  const lines = [
    { t: new Track([[-9.4, 5, -3], [-9.4, 5, -39], [-8.4, 6.7, -43], [8.4, 6.7, -43], [9.4, 5, -39], [9.4, 5, -3], [8.4, 6.7, 1.5], [-8.4, 6.7, 1.5]], 1.9, true), w: 1, hang: ROOF - 0.8, n: 34, tray: true },
    { t: new Track([[13, 1, -4.6], [5.9, 1, -4.6], [5.9, 1, 14]], 1.5), w: 0.95, n: 11 },
    { t: new Track([[-13, 1.05, 4.4], [-8.1, 1.05, 4.4], [-8.1, 1.05, -3.4], [-11.2, 1.05, -8], [-11.2, 1.05, -44], [-13, 1.05, -44]], 1.5), w: 0.95, n: 24 },
    { t: new Track([[13, 3.1, -9], [11.2, 3.1, -9], [11.2, 3.1, -22], [11.2, 1.4, -34], [11.2, 1.4, -44], [13, 1.4, -44]], 1.2), w: 0.95, n: 18, turn: true },
    { t: new Track([[-13, 2.6, -45.2], [13, 2.6, -45.2]]), w: 1, n: 12 }];
  const mat = beltMat(); const belt = new THREE.Mesh(mergeGeometries(lines.map((l) => l.t.ribbon(l.w))), mat); belt.receiveShadow = true; scene.add(belt);
  for (const l of lines) l.t.frame(l.hang ? shell : props, l.w, { hang: l.hang, gap: l.hang ? 3.4 : 2.6, rail: l.hang ? C.steel : C.mid });
  for (const [x, y, z] of [[12.9, 1, -4.6], [-12.9, 1.05, 4.4], [-12.9, 1.05, -44], [12.9, 3.1, -9], [12.9, 1.4, -44], [-12.9, 2.6, -45.2], [12.9, 2.6, -45.2]]) { props.add(box(0.5, 1.7, 1.7), { p: [x, y + 0.45, z], c: C.yellow }).add(box(0.54, 1.3, 1.25), { p: [x, y + 0.5, z], c: C.black }); for (let i = -2; i <= 2; i++) props.add(box(0.05, 1.1, 0.2), { p: [x - Math.sign(x) * 0.28, y + 0.6, z + i * 0.24], c: 0x5b6b7b }); }

  // scanner arches over the belts
  const arch = (x, y, z, turn) => { const p = (a, b, c) => (turn ? [x + c, b, z + a] : [x + a, b, z + c]); const s = (a, b, c) => (turn ? box(c, b, a) : box(a, b, c)); for (const k of [-0.82, 0.82]) props.add(s(0.24, y + 1.55, 0.5), { p: p(k, (y + 1.55) / 2, 0), c: C.white }).add(s(0.26, 0.2, 0.52), { p: p(k, y + 0.05, 0), c: C.amber }); props.add(s(1.9, 0.36, 0.6), { p: p(0, y + 1.6, 0), c: C.white }).add(s(1.92, 0.07, 0.62), { p: p(0, y + 1.45, 0), c: C.amber }); lit.add(s(1.2, 0.06, 0.1), { p: p(0, y + 1.39, 0), c: 0xff5038 }).add(s(0.14, 0.14, 0.1), { p: p(0.6, y + 1.88, 0.2), c: C.green }); beams.push([p(0, y + 0.72, 0), turn]); };
  const beams = []; arch(5.9, 1, 0.6); arch(-8.1, 1.05, 0.8); arch(-11.2, 1.05, -15); arch(-11.2, 1.05, -33); arch(11.2, 1.4, -38);
  const red = mergeGeometries(beams.map(([p, turn]) => { const g = new THREE.PlaneGeometry(1.3, 1.34); if (turn) g.rotateY(Math.PI / 2); return g.translate(...p); })); const beam = new THREE.Mesh(red, new THREE.MeshBasicMaterial({ color: 0xff4a30, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(beam);

  // a walkway with rails on the left, with stairs
  const walk = (x, y, z0, z1) => { const l = z0 - z1; const m = (z0 + z1) / 2; props.add(box(1.3, 0.12, l), { p: [x, y, m], c: C.mid }).add(box(1.34, 0.16, 0.08), { p: [x, y, z0], c: C.yellow }); for (const s of [-1, 1]) { for (const h of [0.55, 1.05]) props.add(box(0.05, 0.05, l), { p: [x + s * 0.62, y + h, m], c: C.yellow }); for (let z = z0; z >= z1; z -= 2) props.add(box(0.05, 1.1, 0.05), { p: [x + s * 0.62, y + 0.55, z], c: C.yellow }); } for (let z = z0 - 0.5; z > z1; z -= 5) props.add(box(0.14, y, 0.14), { p: [x, y / 2, z], c: C.steel }); };
  walk(11.6, 3.5, 11, -5.5); walk(-7.2, 3.3, -30, -41); for (let i = 0; i < 11; i++) props.add(box(1.2, 0.06, 0.32), { p: [-7.2, 0.3 * (i + 1), -26.9 - i * 0.29], c: i % 2 ? C.mid : C.pale }); for (const s of [-1, 1]) props.add(box(0.07, 4.65, 0.16), { p: [-7.2 + s * 0.6, 1.75, -28.4], r: [-0.76, 0, 0], c: C.yellow });

  // control cabinets, racks, baggage carts, barrels, cones
  const cabinet = (x, z, ry, c = C.pale) => { const f = Math.cos(ry); const g = Math.sin(ry); props.add(rbox(1.1, 2.1, 0.6, 0.04, 1), { p: [x, 1.05, z], r: [0, ry, 0], c }).add(box(0.9, 0.5, 0.04), { p: [x + g * 0.31, 1.62, z + f * 0.31], r: [0, ry, 0], c: C.dark }).add(box(0.05, 0.9, 0.05), { p: [x + g * 0.32 + f * 0.42, 0.9, z + f * 0.32 - g * 0.42], r: [0, ry, 0], c: C.black }); for (let i = 0; i < 4; i++) lit.add(box(0.1, 0.1, 0.03), { p: [x + g * 0.345 + f * (-0.3 + i * 0.2), 1.7, z + f * 0.345 - g * (-0.3 + i * 0.2)], r: [0, ry, 0], c: bright([C.green, C.amber, C.green, C.blue][i], 1.1) }); };
  cabinet(-6.1, -2.9, 0.5); cabinet(-7.3, -3.6, 0.5, C.mid); cabinet(9, -6.4, -0.3); cabinet(7.8, -6.4, -0.3, C.yellow); cabinet(-6, -10.8, 1.2); cabinet(6.6, -20.4, -1.2, C.pale); cabinet(6.9, -21.7, -1.2, C.mid); cabinet(6.8, -40, -0.6);
  const still = []; const bag = (sort) => bags.take(sort || R.pick(SORTS), R.pick(BAG)); const rest = (sort, x, y, z, ry, s) => still.push([bag(sort), x, y, z, ry, s]);
  const cart = (x, z, top) => { props.add(box(1.75, 0.1, 1.15), { p: [x, 0.36, z], c: C.mid }).add(box(1.77, 0.05, 1.17), { p: [x, 0.33, z], c: C.amber }); for (const a of [-1, 1]) { for (const b of [-1, 1]) props.add(cyl(0.15, 0.15, 0.1, 12), { p: [x + a * 0.6, 0.15, z + b * 0.5], r: [Math.PI / 2, 0, 0], c: C.black }).add(box(0.06, 0.95, 0.06), { p: [x + a * 0.84, 0.85, z + b * 0.52], c: C.steel }); for (const y of [0.85, 1.3]) props.add(box(0.05, 0.05, 1.04), { p: [x + a * 0.84, y, z], c: C.steel }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) if (b > 0 || top > 1) rest(R.pick(['suitcase', 'suitcase', 'duffel']), x + a * 0.4, 0.41, z + b * 0.26, R.range(-0.08, 0.08), 0.95); if (top) rest('flat', x + R.range(-0.2, 0.2), 0.98, z + 0.18, R.range(-0.2, 0.2), 1); if (top > 1) rest('backpack', x + 0.35, 0.95, z - 0.26, R.range(-0.4, 0.4), 0.95); };
  cart(-6.4, -8.7, 1); cart(5.7, -16.8, 2); cart(-6, -14.2, 2); cart(5.6, -24.4, 1); cart(-5.3, 7.4, 2); cart(-5.5, -41.6, 1); cart(5.3, -41.9, 2); cart(8.4, 2.4, 1);
  for (const z of [-13.5, -31.9]) { for (const y of [1.5, 3]) props.add(box(1, 0.1, 4.6), { p: [8.6, y, z - 4], c: C.amber }); for (const a of [-2.2, 0, 2.2]) for (const b of [-0.45, 0.45]) props.add(box(0.1, 4.1, 0.1), { p: [8.6 + b, 2.05, z - 4 + a], c: C.blue }); for (let k = 0; k < 12; k++) rest(SORTS[(k * 2 + (z > -20 ? 0 : 1)) % 5], 8.5, [0, 1.55, 3.05][k % 3], z - 5.75 + Math.floor(k / 3) * 1.16 + R.range(-0.06, 0.06), -Math.PI / 2 + R.range(-0.12, 0.12), 1.15); }
  for (const [x, z] of [[4.75, -7.4], [-4.7, -5.2], [4.6, -20], [-4.7, -12.6], [4.7, -35], [-4.7, -30.6]]) props.add(cyl(0.05, 0.19, 0.6, 12), { p: [x, 0.33, z], c: 0xff7a2a }).add(cyl(0.105, 0.135, 0.13, 12), { p: [x, 0.36, z], c: C.white }).add(box(0.44, 0.05, 0.44), { p: [x, 0.03, z], c: 0xff7a2a });
  for (const [x, z, c] of [[-6.6, -31.8, C.blue], [-5.9, -32.4, C.yellow]]) props.add(cyl(0.36, 0.36, 1, 18), { p: [x, 0.5, z], c }).add(ring(0.37, 0.03, 6, 18), { p: [x, 0.33, z], r: [Math.PI / 2, 0, 0], c: C.dark }).add(ring(0.37, 0.03, 6, 18), { p: [x, 0.68, z], r: [Math.PI / 2, 0, 0], c: C.dark });
  // crash rails by the aisle
  for (const [x, z0, z1] of [[-4.7, 13, 4.6], [4.7, 13, -3.2], [-4.8, -13.4, -16.2], [4.9, -16, -19]]) { props.add(box(0.12, 0.16, z0 - z1), { p: [x, 0.62, (z0 + z1) / 2], c: C.yellow }).add(box(0.12, 0.16, z0 - z1), { p: [x, 0.32, (z0 + z1) / 2], c: C.yellow }); for (let z = z0; z >= z1; z -= 1.4) props.add(box(0.16, 0.8, 0.16), { p: [x, 0.4, z], c: C.black }); }
  // pipes and a duct along the roof
  for (const [x, y, r, c] of [[-10.9, 8.6, 0.42, C.pale], [-12, 7.9, 0.1, C.amber], [-12.2, 7.6, 0.1, C.blue], [10.9, 8.6, 0.42, C.pale]]) shell.add(cyl(r, r, long, 12), { p: [x, y, mid], r: [Math.PI / 2, 0, 0], c }); 

  // frames of the hanging signs
  for (const [w, h, y, z] of [[5.2, 0.92, 6.62, -4.5], [3.7, 1.57, 5.98, -12.5], [4.6, 0.82, 5.6, -23.6]]) { shell.add(box(w + 0.14, h + 0.14, 0.16), { p: [0, y, z], c: C.black }); for (const k of [-1, 1]) shell.add(box(0.05, ROOF - 0.9 - y, 0.05), { p: [k * w * 0.42, (ROOF - 0.9 + y) / 2, z], c: C.black }); } shell.add(rbox(1.3, 0.5, 0.1, 0.03, 1), { p: [-8.1, 2.66, 1.17], c: C.black });

  const walls = shell.build({ cast: false }); const things = props.build(); const lamps = lit.build({ material: glowV(), cast: false, receive: false }); scene.add(walls, things, lamps);

  // warm light: pools on the floor and shafts from the windows
  const soft = []; const paint = (g, f) => { const q = g.index ? g.toNonIndexed() : g; const p = q.attributes.position; const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [r, gg, b] = f(p.getX(i), p.getY(i), p.getZ(i), i); c.set([r, gg, b], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.deleteAttribute('uv'); q.deleteAttribute('normal'); return q; };
  for (let z = L0 - 6; z > L1; z -= 7.5) for (const x of [-3.3, 3.3]) soft.push(paint(new THREE.CircleGeometry(2.9, 28).rotateX(-Math.PI / 2), (a, b, c) => { const k = Math.hypot(a, c) < 0.1 ? 0.34 : 0; return [k, k * 0.62, k * 0.24]; }).translate(x, 0.03, z));
  for (let z = L0 - 6.75; z > L1; z -= 7.5) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-12.9, 8.8, z - 2.2, -4.5, 0, z - 3.4, -4.5, 0, z + 0.4, -12.9, 8.8, z - 2.2, -4.5, 0, z + 0.4, -12.9, 8.8, z + 2.2], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(12, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(18, 3)); soft.push(paint(g, (a, y) => { const k = y > 1 ? 0.17 : 0; return [k, k * 0.72, k * 0.36]; })); }
  const air = new THREE.Mesh(mergeGeometries(soft), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); air.renderOrder = 2; scene.add(air);

  // words on the floor and walls
  const num = (n) => (g, w, h) => { g.fillStyle = '#f6c12c'; g.font = `800 ${h * 1.12}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, h * 0.56); };
  const board = (rows, size, o = {}) => (g, w, h) => { g.fillStyle = o.back || '#15202c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffa928'; g.fillRect(0, 0, w, h * 0.035); g.fillStyle = '#f3f1ec'; g.textBaseline = 'alphabetic'; rows.forEach((r, i) => { g.font = `${i || !o.lead ? 500 : 700} ${size}px ${FONT}`; g.fillText(r, size * 0.75, size * (1.6 + i * 1.28)); }); };
  const arrow = (g, w, h) => { g.fillStyle = 'rgba(246,193,44,.8)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h * 0.45); g.lineTo(w * 0.68, h * 0.45); g.lineTo(w * 0.68, h); g.lineTo(w * 0.32, h); g.lineTo(w * 0.32, h * 0.45); g.lineTo(0, h * 0.45); g.fill(); };
  const hazard = (g, w, h) => { g.fillStyle = '#f6c12c'; g.fillRect(0, 0, w, h); g.fillStyle = '#15191f'; for (let x = -h; x < w + h; x += h * 1.5) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h * 1.75, 0); g.lineTo(x + h * 0.75, h); g.fill(); } }; const F = [-Math.PI / 2, 0, 0];
  const signs = decals([{ w: 1.5, h: 1.9, px: 100, draw: num('1'), p: [2.9, 0.03, -8.4], r: F }, { w: 1.5, h: 1.9, px: 100, draw: num('2'), p: [-2.9, 0.03, -17], r: F }, { w: 1.5, h: 1.9, px: 100, draw: num('3'), p: [2.9, 0.03, -26], r: F }, ...[-3, -14, -23.5, -33].map((z) => ({ w: 0.9, h: 1.6, px: 60, draw: arrow, p: [0, 0.03, z], r: F })),
    { w: 7.9, h: 0.5, px: 110, draw: hazard, p: [0, 0.028, -35.6], r: F }, { w: 3.6, h: 2.12, px: 130, draw: board(['After this', 'I went back to VIA and', 'graduated in August 2024.', 'In October 2024 I joined', 'MagVenture.'], 33, { lead: true }), p: [-3.75, 1.95, -37.93], r: [0, 0.32, 0] },
    { w: 1.84, h: 0.25, px: 260, draw: (g, w, h) => { g.fillStyle = '#15202c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `600 ${h * 0.62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('This hall is imagined', w / 2, h * 0.54); }, p: [5.9, 2.68, 0.92] }]);
  scene.add(signs); const post = new Batch().add(rbox(3.8, 2.3, 0.1, 0.03, 1), { p: [0, 1.95, 0], c: C.steel }); for (const s of [-1.5, 1.5]) post.add(box(0.1, 2.1, 0.1), { p: [s, 0.6, -0.08], c: C.dark }); const pm = post.build(); pm.position.set(-3.77, 0, -38); pm.rotation.y = 0.32; scene.add(pm);

  // airport signs that hang over the aisle, a board with made-up flights, and an aircraft outside the far windows
  const caseIcon = (g, x, y, s) => { g.lineWidth = s * 0.1; g.strokeStyle = g.fillStyle; g.beginPath(); g.roundRect(x, y - s * 0.3, s, s * 0.72, s * 0.1); g.fill(); g.strokeRect(x + s * 0.32, y - s * 0.48, s * 0.36, s * 0.2); g.save(); g.fillStyle = '#ffc629'; g.fillRect(x + s * 0.18, y - s * 0.3, s * 0.07, s * 0.72); g.fillRect(x + s * 0.75, y - s * 0.3, s * 0.07, s * 0.72); g.restore(); };
  const way = (text) => (g, w, h) => { g.fillStyle = '#ffc629'; g.fillRect(0, 0, w, h); g.fillStyle = '#14181d'; caseIcon(g, h * 0.3, h * 0.5, h * 0.72); g.font = `700 ${h * 0.58}px ${FONT}`; g.textBaseline = 'middle'; g.fillText(text, h * 1.4, h * 0.54, w - h * 1.7); };
  const flights = (g, w, h) => { g.fillStyle = '#0c131b'; g.fillRect(0, 0, w, h); const X = [0.05, 0.41, 0.64].map((k) => k * w); const row = (c, y, font, col) => { g.font = font; c.forEach((t, i) => { g.fillStyle = col[i]; g.fillText(t, X[i], y); }); }; g.textBaseline = 'middle'; row(['Flight', 'Belt', 'Bags'], h * 0.13, `600 ${h * 0.12}px ${FONT}`, ['#ffc629', '#ffc629', '#ffc629']); [['Demo 101', '1', 'On the belt', '#4fe08a'], ['Demo 214', '2', 'On the belt', '#4fe08a'], ['Demo 330', '3', 'Last bags', '#ffc629'], ['Demo 408', '1', 'Soon', '#a9bccd']].forEach((r, i) => { g.fillStyle = i % 2 ? '#0c131b' : '#17222e'; g.fillRect(0, h * (0.24 + i * 0.19), w, h * 0.19); row(r, h * (0.34 + i * 0.19), `600 ${h * 0.125}px ${FONT}`, ['#fff', '#fff', r[3]]); }); };
  const plane = (x0) => (g, w, h) => { const k = h / 7; g.setTransform(k, 0, 0, -k, g.getTransform().e - x0 * k, g.getTransform().f + h + 2.2 * k); g.fillStyle = 'rgba(58,56,84,.9)'; g.beginPath(); g.moveTo(-10.2, 4.3); g.quadraticCurveTo(-9.6, 5.5, -7.6, 5.6); g.lineTo(5.6, 5.6); g.lineTo(8, 8.9); g.lineTo(9.6, 8.9); g.lineTo(9, 5.3); g.lineTo(10.4, 5.1); g.lineTo(5.5, 3.5); g.lineTo(-8.6, 3.5); g.quadraticCurveTo(-10, 3.6, -10.2, 4.3); g.fill(); g.beginPath(); g.roundRect(-2.6, 2.7, 2.3, 0.95, 0.4); g.fill(); g.fillRect(-7.6, 2.2, 0.25, 1.4); g.fillRect(1.6, 2.2, 0.3, 1.4); g.fillStyle = 'rgba(34,33,54,.95)'; g.beginPath(); g.moveTo(-1.6, 4.1); g.lineTo(1.8, 4.1); g.lineTo(5.2, 2.9); g.lineTo(3.9, 2.8); g.fill(); g.fillStyle = '#ffd596'; for (let i = 0; i < 24; i++) g.fillRect(-6.9 + i * 0.52, 4.65, 0.24, 0.34); g.beginPath(); g.moveTo(-9.3, 4.75); g.lineTo(-8.2, 4.75); g.lineTo(-8.3, 5.2); g.lineTo(-8.8, 5.15); g.fill(); };
  scene.add(decals([{ w: 5.2, h: 0.92, px: 130, draw: way('Baggage hall'), p: [0, 6.62, -4.4] }, { w: 1.2, h: 0.4, px: 190, draw: way('Belt 2'), p: [-8.1, 2.66, 1.23] }, { w: 3.7, h: 1.57, px: 190, draw: flights, p: [0, 5.98, -12.4] }, { w: 4.6, h: 0.82, px: 130, draw: way('Transfer bags'), p: [0, 5.6, -23.5] }, ...[-2, -1, 0, 1, 2].map((i) => ({ w: 3.5, h: 7, px: 46, draw: plane(i * 4.7 - 1.75), p: [i * 4.7, 5.7, L1 + 0.07] }))]));

  // a crane that travels over the far end, and beacons for the horn
  const crane = new THREE.Group(); crane.add(new Batch().add(box(W * 2 - 1.4, 0.5, 0.6), { p: [0, 8.6, 0], c: C.yellow }).add(box(W * 2 - 1.4, 0.12, 0.62), { p: [0, 8.6, 0], c: C.black }).build({ cast: false })); const trolley = new Batch().add(box(1.2, 0.5, 1), { p: [0, 8.2, 0], c: C.steel }).add(box(0.05, 1.6, 0.05), { p: [-0.3, 7.3, 0], c: C.black }).add(box(0.05, 1.6, 0.05), { p: [0.3, 7.3, 0], c: C.black }).add(new THREE.ExtrudeGeometry(new THREE.Shape([[-1, 0.55], [-0.45, 0], [1, 0], [1, 1.4], [-1, 1.4]].map((q) => new THREE.Vector2(...q))), { depth: 1.3, bevelEnabled: false }), { p: [0, 5.3, -0.65], c: C.white }).add(box(1.2, 1.1, 0.04), { p: [0.3, 6, 0.66], c: C.pale }).add(box(2.02, 0.1, 1.33), { p: [0, 6.62, 0], c: C.blue }).build({ cast: false }); crane.add(trolley); scene.add(crane);
  const bm = new THREE.MeshBasicMaterial({ color: 0xffa928, toneMapped: false }); const bg = mergeGeometries([[-4.7, 4.6], [4.7, -3.2], [-4.8, -16.2], [4.9, -19]].map(([x, z]) => ball(0.13, 12, 8).translate(x, 0.95, z))); scene.add(new THREE.Mesh(bg, bm));

  // luggage: the pieces on the belts, then a few loose ones in the aisle you can push
  const loose = [['suitcase', 1.7, -0.6], ['duffel', -1.9, -4.4], ['trolley', -2.6, -9.6], ['backpack', 1.2, -15.6], ['suitcase', 2.6, -21.7], ['flat', -1.7, -28.6]].map(([sort, x, z], i) => ({ b: bags.take(sort, BAG[[0, 1, 5, 2, 3, 4][i]]), x, z, vx: 0, vz: 0, ry: i * 0.7 - 0.3, w: 0 })); const list = [];
  lines.forEach((l) => { for (let i = 0; i < l.n; i++) list.push({ l, b: bag(), tray: l.tray ? bags.take('tray', 0x9fb4c6) : null, s: ((i + R() * 0.3) / l.n) * l.t.total, k: R.range(1.05, 1.25), ry: (l.turn ? 0.5 : -0.5) * Math.PI + R.range(-0.14, 0.14) }); });
  const o = v3(); let run = 0; let horn = -9; let clock = 0;
  return { walls,
    honk() { if (clock - horn < 0.9) return; horn = clock; snd.hit('heavy', 0.9, 1.4); snd.powerUp(); },
    update(dt, t, player) {
      clock = t; run += dt * SPEED; mat.map.offset.y = -run % 1; const since = t - horn; const px = player.pos.x; const pz = player.pos.z;
      const hop = (x, z) => { const k = since - Math.hypot(x - px, z - pz) / 26; return k > 0 && k < 0.62 && !reduce ? Math.sin((k / 0.62) * Math.PI) * 0.75 : 0; };
      list.forEach((p) => { const T = p.l.t; const s = (p.s + run) % T.total; const h = T.at(s, o); const k = T.closed ? 1 : clamp(Math.min(s, T.total - s) * 2.5); const j = since < 4 ? hop(o.x, o.z) : 0; p.b.put(o.x, o.y + (p.tray ? 0.07 : 0.01) + j, o.z, h + p.ry + j, p.k * k, p.k * k, j * 0.4); if (p.tray) p.tray.put(o.x, o.y + 0.01, o.z, h + Math.PI / 2, k); });
      if (still.length) { for (const [b, ...at] of still) b.put(...at); still.length = 0; }
      loose.forEach((p) => { const dx = p.x - px; const dz = p.z - pz; const d = Math.hypot(dx, dz) || 1; const R0 = 0.72; if (d < R0) { const f = 3.4 + (R0 - d) * 9; if (Math.hypot(p.vx, p.vz) < 0.6) snd.hit('board', 0.35, 0.6); p.vx = (dx / d) * f; p.vz = (dz / d) * f; p.w = (dx * dz > 0 ? 1 : -1) * 2; } for (const q of loose) if (q !== p) { const ex = p.x - q.x; const ez = p.z - q.z; const e = Math.hypot(ex, ez); if (e < 0.75 && e > 0.01) { p.vx += (ex / e) * 0.6; p.vz += (ez / e) * 0.6; } } const f = Math.exp(-dt * 4.2); p.vx *= f; p.vz *= f; p.w *= f; p.x = clamp(p.x + p.vx * dt, -3.7, 3.7); p.z = clamp(p.z + p.vz * dt, -34.6, 6); p.ry += p.w * dt; const j = since < 4 ? hop(p.x, p.z) : 0; p.b.put(p.x, 0.02 + j, p.z, p.ry + j, 1.15, 1.15, j * 0.5); });
      bm.color.setHex(0xffa928).multiplyScalar(since < 2.4 ? 0.6 + 1.4 * (Math.sin(since * 16) > 0 ? 1 : 0) : 0.75); beam.material.opacity = 0.2 + (reduce ? 0 : 0.09 * Math.sin(t * 21) * Math.sin(t * 7.3)); crane.position.z = -38 + Math.sin(t * 0.13) * 2.5; trolley.position.x = Math.sin(t * 0.21 + 1) * 6.5;
    } };
}
