// The place itself: sky, ground, the university building, the street behind it, trees, bikes, snow.
import * as THREE from 'three';
import { Batch, box, rbox, cyl, ball, ring, rng, picture, panel, FONT, toonV, clamp, mix, smooth, v3 } from '../../wkit.js';
import { bar, flat, blob, ribbon, prism, many } from './bits.js';

const C = { snow: 0xf6faff, snowB: 0xdfeaf6, grass: 0x86bd5c, grass2: 0x9ccb68, grass3: 0x74ab50, pave: 0xd2c9ba, joint: 0xb9ae9d, brick: 0xb9573d, brick2: 0xa34a34, dark: 0x2c3a48, glass: 0x7fb9d8, glassD: 0x4f8fb5, lit: 0xffe2a0, white: 0xf3f1ec, wood: 0xc58a55, steel: 0x55636f };
export { C };
const PATH = [[0, 26], [0, 15], [0.7, 6], [-0.5, -3], [0.4, -12], [0, -19]];
/** how wintry it is at this depth: 1 at the airport, 0 at the university */
export const winter = (z) => smooth((z + 7) / 13);

function sky(scene) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { w: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float w; varying vec3 d; void main(){ float h = clamp(d.y, 0., 1.); vec3 lo = mix(vec3(1., .9, .72), vec3(.95, .93, .92), w); vec3 mi = mix(vec3(.55, .84, .98), vec3(.66, .85, .97), w); vec3 hi = mix(vec3(.2, .56, .9), vec3(.27, .55, .84), w);
      vec3 c = mix(lo, mi, smoothstep(.0, .13, h)); c = mix(c, hi, smoothstep(.12, .62, h)); gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);\n#include <colorspace_fragment>\n}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 14), m); dome.frustumCulled = false; dome.renderOrder = -5; scene.add(dome);
  const r = rng(4); const b = new Batch();
  for (const [x, y, z, s] of [[-52, 25, -95, 1.4], [-16, 33, -100, 1], [26, 27, -98, 1.5], [60, 35, -90, 1.2], [4, 22, -105, 0.8], [-44, 27, 96, 1.3], [8, 34, 100, 1.1], [50, 28, 94, 1.4], [-98, 30, 8, 1.2], [98, 32, 0, 1.2]]) for (let i = 0; i < 6; i++) { const k = (4.6 - Math.abs(i - 2.5) * 1.1) * s; b.add(ball(1, 12, 8), { p: [x + (i - 2.5) * 4.4 * s, y + k * 0.35 + r() * s, z + r() * 3], s: [k * 1.25, k * 0.8, k], c: 0xffffff }); }
  const clouds = b.build({ cast: false, receive: false, material: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonV.gradientMap, fog: false, emissive: 0xc4d6ea, emissiveIntensity: 0.6 }) }); scene.add(clouds);
  return { dome, m, clouds };
}

function ground(scene) {
  const r = rng(21); const b = new Batch(); const lay = (g, y, c) => b.add(g, { p: [0, y, 0], c });
  lay(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2).translate(0, 0, -50), -0.06, C.grass);
  for (let i = 0; i < 26; i++) lay(blob(r, r.range(-30, 30), r.range(-24, 4), r.range(1.4, 4), r.range(0.8, 2.2)), -0.045 + i * 0.0004, r.pick([C.grass2, C.grass3]));
  lay(flat([[-60, 40], [60, 40], [60, 4.5], [34, 6], [22, 3.4], [15, 5], [11, 2.8], [6, 4.6], [2, 3], [-2, 4.4], [-6, 2], [-10, 3.8], [-15, 1.4], [-24, 4.6], [-40, 3], [-60, 5]], true), -0.03, C.snow);
  for (let i = 0; i < 34; i++) { const z = 3.5 - Math.pow(r(), 1.5) * 15; const s = mix(0.4, 1.5, r()) * (0.5 + winter(z)); lay(blob(r, r.range(-22, 22), z, s * 1.5, s * 0.8), -0.022 + i * 0.0002, C.snow); }
  for (let i = 0; i < 16; i++) lay(blob(r, r.range(-18, 18), r.range(7, 22), r.range(1, 3), r.range(0.5, 1.2)), -0.015 + i * 0.0002, C.snowB);
  lay(ribbon(PATH, 3.7, 60), 0.0, C.joint); lay(ribbon(PATH, 3.3, 60), 0.006, C.pave);
  for (const p of [[[0, 11.5], [-5.6, 11.2]], [[0.4, 4.6], [5, 4.4], [13, 4.4]], [[-0.2, -2.4], [-4.3, -2.9], [-12, -2.9]], [[0.2, -9], [5, -8.4]], [[0, 14.6], [6.4, 14.6]]]) { const q = p.length < 3 ? [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]] : p; lay(ribbon(q, 2.4, 14), 0.002, C.joint); lay(ribbon(q, 2.1, 14), 0.008, C.pave); }
  lay(flat([[-9, -15.6], [5, -15.6], [6, -16.6], [6, -19], [14, -19], [14, -25], [-14, -25], [-14, -19], [-9.6, -18.6]]), 0.003, C.joint); lay(flat([[-8.8, -15.8], [4.8, -15.8], [5.8, -16.7], [5.8, -19.2], [13.8, -19.2], [13.8, -25], [-13.8, -25], [-13.8, -19.2], [-9.4, -18.8]]), 0.01, 0xdcd4c6);
  const c = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => v3(x, 0, z))); for (let i = 1; i < 44; i++) { const p = c.getPoint(i / 44); if (p.z < -15.6) break; b.add(new THREE.PlaneGeometry(3.3, 0.05).rotateX(-Math.PI / 2), { p: [p.x, 0.013, p.z], c: C.joint }); if (i % 3 === 0) b.add(new THREE.PlaneGeometry(0.8, 0.5).rotateX(-Math.PI / 2), { p: [p.x + r.range(-1, 1), 0.012, p.z + 0.4], c: 0xc6bba9 }); }
  for (let x = -13; x < 14; x += 2) b.add(new THREE.PlaneGeometry(0.04, 6).rotateX(-Math.PI / 2), { p: [x, 0.014, -22.1], c: C.joint });
  // snow cleared to the sides of the path
  for (let i = 0; i < 46; i++) { const t = i / 100 + 0.04; const p = c.getPoint(t); const w = winter(p.z - 1); if (w < 0.25) continue; for (const s of [-1, 1]) { const x = p.x + s * (2.15 + r() * 0.4); if ((x > 0 && Math.abs(p.z - 14.6) < 1.7) || (x > 0 && Math.abs(p.z - 4.5) < 1.6) || (x < 0 && Math.abs(p.z - 11.4) < 1.7)) continue; const k = r.range(0.3, 0.62) * w; b.add(ball(1, 10, 5), { p: [x, -0.05, p.z], s: [k * 1.3, k * 0.75, k * 1.6], c: r() > 0.4 ? C.snow : C.snowB }); } }
  // hills far away, and the low town in front of them
  for (const [x, z, w, h, col] of [[-70, -92, 46, 12, 0xa9c9b4], [-18, -100, 50, 9, 0xb4d0c0], [44, -96, 54, 13, 0xa6c7b3], [90, -80, 40, 11, 0xb0cdbd]]) b.add(ball(1, 24, 8), { p: [x, -2, z], s: [w, h, 12], c: col });
  scene.add(b.build({ cast: false }));
}

function windows(b, x0, x1, y0, rows, z, o = {}) { const r = rng((x0 * 13 + y0 * 7 + 300) | 0); const st = o.step || 1.5; const n = Math.floor((x1 - x0) / st); const pad = (x1 - x0 - n * st) / 2; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const x = x0 + pad + st * (i + 0.5); const y = y0 + j * (o.rise || 2.5); const w = o.w || 0.95; const h = o.h || 1.35; b.add(box(w + 0.18, h + 0.18, 0.1), { p: [x, y, z], c: o.frame || C.white }).add(box(w, h, 0.1), { p: [x, y, z + 0.03], c: r() < (o.lit ?? 0.3) ? C.lit : r() < 0.5 ? C.glass : C.glassD }); if (r() < 0.6) b.add(box(w * 0.42, h * 0.98, 0.02), { p: [x - w * 0.2, y, z + 0.085], c: 0xa9d6ea }); b.add(box(0.05, h, 0.03), { p: [x, y, z + 0.09], c: o.frame || C.white }); } }

function university(scene) {
  const b = new Batch(); const z = -26;
  // left wing: brick, three floors
  b.add(box(13, 8.4, 7), { p: [-11.5, 4.2, z - 3.5], c: C.brick }).add(box(13.3, 0.35, 7.3), { p: [-11.5, 8.5, z - 3.5], c: C.dark }).add(box(13.1, 0.5, 7.1), { p: [-11.5, 0.25, z - 3.5], c: 0x6b6f76 }); windows(b, -17.6, -5.4, 1.75, 3, z + 0.02, { rise: 2.55 });
  for (let j = 1; j < 3; j++) b.add(box(13.06, 0.12, 0.1), { p: [-11.5, 0.5 + j * 2.6, z + 0.02], c: C.brick2 });
  // right wing: lighter, cantilevered
  b.add(box(14, 5.2, 7.6), { p: [12, 6.1, z - 3.2], c: 0xe9e4da }).add(box(14.3, 0.35, 7.9), { p: [12, 8.8, z - 3.2], c: C.dark }).add(box(13, 3.5, 5.6), { p: [12.4, 1.75, z - 3.8], c: C.brick2 }); windows(b, 5.6, 18.6, 4.95, 2, z + 0.62, { rise: 2.35, w: 1.5, step: 2.1, h: 1.3, frame: C.dark }); windows(b, 6.6, 18.4, 1.7, 1, z - 0.98, { w: 1.7, step: 2.3, h: 1.9, lit: 0.6, frame: C.dark }); for (const x of [6.2, 11, 15.8]) b.add(cyl(0.16, 0.16, 3.5, 10), { p: [x, 1.75, z + 0.2], c: C.white });
  // the glass hall in the middle
  b.add(box(10, 10.6, 6), { p: [0, 5.3, z - 3.6], c: 0x5d9cc0 }).add(box(10.4, 0.4, 6.8), { p: [0, 10.75, z - 3.4], c: C.dark }); const r = rng(8);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { if (j === 0 && (i === 3 || i === 4)) continue; b.add(box(1.14, 1.92, 0.06), { p: [-4.38 + i * 1.25, 1.05 + j * 2.1, z - 0.56], c: r() < 0.3 ? C.lit : r.pick([0x8cc9e4, 0x79b8d8, 0x9ad4ea, 0x68a8cb]) }); if (r() < 0.5) b.add(box(0.3, 1.9, 0.02), { p: [-4.6 + i * 1.25, 1.05 + j * 2.1, z - 0.52], r: [0, 0, 0], c: 0xc4e8f5 }); }
  for (let i = 0; i < 9; i++) b.add(box(0.1, 10.6, 0.22), { p: [-5 + i * 1.25, 5.3, z - 0.5], c: C.white }); for (let j = 0; j < 6; j++) b.add(box(10, 0.1, 0.2), { p: [0, 0.02 + j * 2.1, z - 0.5], c: C.white });
  b.add(box(2.4, 1.95, 0.1), { p: [0, 1.05, z - 0.5], c: 0xfff0c4 }).add(box(0.08, 1.95, 0.16), { p: [0, 1.05, z - 0.45], c: C.dark }).add(box(5.4, 0.22, 2.4), { p: [0, 2.95, z + 0.6], c: C.dark }); for (const s of [-1, 1]) b.add(cyl(0.09, 0.09, 2.9, 8), { p: [s * 2.4, 1.45, z + 1.55], c: C.white }).add(cyl(0.34, 0.26, 0.5, 14), { p: [s * 1.9, 0.25, z + 1.2], c: C.dark }).add(ball(0.42, 12, 8), { p: [s * 1.9, 0.75, z + 1.2], c: 0x5d9a48 });
  for (let i = 0; i < 2; i++) b.add(box(6.4 - i * 0.5, 0.12, 2.6 - i * 0.5), { p: [0, 0.06 + i * 0.12, z + 0.9], c: i ? 0xe8e2d6 : 0xcfc7b9 });
  for (const [x, y, zz, w, h] of [[-14, 9.2, z - 4, 2, 1.1], [-9, 9, z - 3, 1.4, 0.8], [10, 9.4, z - 4, 2.6, 1], [15, 9.2, z - 3, 1.2, 0.8]]) b.add(box(w, h, 1.6), { p: [x, y, zz], c: 0x9aa4ad });
  const all = new THREE.Group(); scene.add(all); all.add(b.build());
  const word = panel(9.2, 1, 90, (g, w, h) => { g.fillStyle = '#22303d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `640 ${h * 0.6}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VIA University College', w / 2, h / 2 + 3); }, { lit: true }); word.position.set(0, 9.55, z - 0.36); all.add(word); return all;
}

function street(scene) {
  const far = new Batch(); const rows = [new Batch(), new Batch()]; const south = new Batch(); let b = far; let r = rng(31); const cols = [0xb95a43, 0xe3b04b, 0xe9e2d3, 0xc97b4f, 0x86a7b8, 0xd98f7a, 0xf0ead8, 0xa84f3d];
  const house = (x, z, turn, w, h, d, c, snowy) => { const g = new Batch(); g.add(box(w, h, d), { p: [0, h / 2, 0], c }).add(prism(w + 0.5, w * 0.48, d + 0.4), { p: [0, h, 0], c: r.pick([0x8f3f30, 0x4b5560, 0x7a4336]) }).add(box(0.55, 1.3, 0.55), { p: [w * 0.22, h + w * 0.42, -d * 0.2], c: 0x8a4c3c }); if (snowy) g.add(prism(w + 0.3, w * 0.46, d * 0.86), { p: [0, h + 0.14, 0], c: C.snow });
    const n = Math.max(2, Math.round(w / 1.7)); for (let j = 0; j < Math.floor(h / 2.3); j++) for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * (w / n); const Y = 1.35 + j * 2.3; g.add(box(0.86, 1.2, 0.1), { p: [X, Y, d / 2], c: C.white }).add(box(0.68, 1.02, 0.1), { p: [X, Y, d / 2 + 0.03], c: r() < 0.3 ? C.lit : 0x5f8fae }).add(box(0.05, 1.02, 0.03), { p: [X, Y, d / 2 + 0.09], c: C.white }); }
    g.add(box(0.6, 0.8, 0.1), { p: [0, h + w * 0.17, d / 2 + 0.02], c: C.white }).add(box(0.44, 0.62, 0.1), { p: [0, h + w * 0.17, d / 2 + 0.05], c: 0x5f8fae }); g.list.forEach((q) => { q.rotateY(turn); q.translate(x, 0, z); b.list.push(q); }); };
  // two rows of town houses close the campus in on both sides
  for (let i = 0; i < 8; i++) { const z = 15 - i * 5.4; b = rows[0]; house(-20.5 - r() * 1.4, z, Math.PI / 2, 5, r.range(4.4, 6.4), 6, cols[i % 8], z > 3); b = rows[1]; house(20.5 + r() * 1.4, z - 1.5, -Math.PI / 2, 5, r.range(4.4, 6.4), 6, cols[(i * 3 + 2) % 8], z > 4); }
  b = far; for (let i = 0; i < 15; i++) { const x = -56 + i * 8 + r() * 2; if (Math.abs(x) < 17) continue; house(x, -42 - r() * 8, 0, r.range(5, 7.5), r.range(4, 8), 6, r.pick(cols), false); }
  // the skyline: a church and a few towers, flat and pale
  const f = new Batch(); for (let i = 0; i < 22; i++) f.add(box(r.range(3, 7), r.range(5, 13), 3), { p: [-84 + i * 8 + r() * 3, 4, -78], c: r.pick([0x9fb6c6, 0xa9bfcd, 0x95adbe]) }); f.add(box(5, 20, 4), { p: [-31, 9, -76], c: 0x9cb3c3 }).add(new THREE.ConeGeometry(3.6, 13, 4), { p: [-31, 25, -76], r: [0, Math.PI / 4, 0], c: 0x86a1b3 }).add(box(3, 26, 3), { p: [35, 12, -77], c: 0xa5bccb }); scene.add(f.build({ cast: false, receive: false }));
  // behind the visitor: the snowy end of the street, firs, and white hills
  r = rng(77); b = south; for (let i = 0; i < 9; i++) { const x = -32 + i * 8 + r() * 1.5; house(x, 37 + r() * 4 + Math.abs(x) * 0.05, Math.PI, r.range(5, 7), r.range(4.4, 7), 6, cols[(i * 5 + 1) % 8], true); }
  for (let i = 0; i < 26; i++) { const x = r.range(-34, 34); const z = Math.abs(x) < 5 ? r.range(31, 33) : r.range(28, 33); const k = r.range(0.8, 1.5); south.add(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 6), { p: [x, 0.4 * k, z], s: k, c: 0x7a5b46 }); for (let j = 0; j < 3; j++) south.add(new THREE.ConeGeometry(1.35 - j * 0.34, 1.5, 8), { p: [x, (1.3 + j * 0.95) * k, z], s: k, c: 0x2f7f5f }).add(new THREE.ConeGeometry(0.98 - j * 0.26, 1.02, 8), { p: [x, (1.6 + j * 0.95) * k, z], s: k, c: C.snow }); }
  south.add(box(260, 0.02, 60), { p: [0, -0.03, 66], c: C.snow }); for (const [x, z, w, h] of [[-60, 92, 44, 12], [-8, 98, 50, 10], [48, 94, 46, 13]]) south.add(ball(1, 24, 8), { p: [x, -2, z], s: [w, h, 12], c: 0xdfeaf2 });
  const [m, l, rt, s] = [far, ...rows, south].map((q) => q.build({ cast: false })); scene.add(m, l, rt, s); return [l, rt];
}

function trees(scene, col) {
  const r = rng(77); const bark = 0x7b5a45;
  const birch = new Batch(); birch.add(cyl(0.07, 0.13, 3.4, 7), { p: [0, 1.7, 0], c: 0xe9e6df }); for (let i = 0; i < 5; i++) birch.add(box(0.2, 0.06, 0.2), { p: [0, 0.6 + i * 0.55, 0], r: [0, i, 0], c: 0x4a4a4c }); for (let i = 0; i < 9; i++) { const a = i * 2.4; const y = 1.7 + i * 0.2; const L = 1.25 - i * 0.07; const e = [Math.cos(a) * L, y + L * 0.9, Math.sin(a) * L]; bar(birch, [0, y, 0], e, 0.032, 0x8b8078, 5); bar(birch, [e[0] * 0.55, y + L * 0.5, e[2] * 0.55], [e[0] * 0.5 + 0.35, y + L * 1.1, e[2] * 0.9], 0.02, 0x8b8078, 4); birch.add(ball(0.13, 7, 5), { p: e, s: [1.5, 0.7, 1.5], c: C.snow }); }
  const pine = (snow) => { const p = new Batch(); p.add(cyl(0.13, 0.17, 0.8, 7), { p: [0, 0.4, 0], c: bark }); for (let i = 0; i < 4; i++) { const R = 1.25 - i * 0.27; p.add(new THREE.ConeGeometry(R, 1.25, 9), { p: [0, 1.15 + i * 0.72, 0], r: [0, i * 0.4, 0], c: i % 2 ? 0x3f7f5b : 0x377251 }); if (snow) p.add(new THREE.ConeGeometry(R * 0.72, 0.86, 9), { p: [0, 1.38 + i * 0.72, 0], r: [0, i * 0.4, 0], c: C.snow }); } return p; };
  const leafy = new Batch(); leafy.add(cyl(0.12, 0.2, 2, 8), { p: [0, 1, 0], c: bark }); for (const [x, y, z, s, c] of [[0, 3.1, 0, 1.25, 0x6fb24b], [0.8, 2.6, 0.3, 0.85, 0x62a343], [-0.85, 2.7, 0.2, 0.9, 0x7bbd54], [0.1, 2.5, 0.85, 0.8, 0x8ac95f], [0.25, 3.9, -0.1, 0.8, 0x93d066], [-0.2, 2.6, -0.8, 0.85, 0x5c9b40]]) leafy.add(ball(s, 11, 8), { p: [x, y, z], c });
  const geo = (b) => b.build().geometry;
  const at = (l) => l.map((q) => { if (Math.abs(q[0]) < 14.5 && q[1] > -24) col.push([q[0], q[1], 0.2]); return q; }).map(([x, z, s = 1]) => [x, 0, z, s * r.range(0.92, 1.1), r() * 6]);
  scene.add(many(geo(birch), toonV, at([[-9.7, 9.6], [9.9, 12.4], [-10.5, 13.5, 1.2], [12.6, 7.4, 1.15], [13.6, 13, 1.1], [-13.2, 8, 1.1], [12.9, -1.7, 0.9], [-3.6, 0.9], [-12.6, 1, 1.1], [15.2, 7.4, 1.2]])));
  scene.add(many(geo(pine(true)), toonV, at([[-12, 11, 1.1], [-15, 14, 1.4], [-10, 17, 1.2], [9.6, 17, 1.2], [12, 16, 1.4], [14.8, 8.6, 1.1], [-15.5, 4.6, 1.3], [15.6, 3.6, 1.2], [10.6, 16, 0.9], [-9.7, 4.2, 0.9]])));
  scene.add(many(geo(pine(false)), toonV, at([[-15.2, -1.4, 1.3], [-14.4, -8.5, 1.1], [15.4, -3, 1.2], [14.8, -20.4, 1.2], [-15.4, -14, 1.3], [-14.2, -22.5, 1]])));
  scene.add(many(geo(leafy), toonV, at([[-4.9, -10.6, 0.9], [14.3, -5.6, 1.1], [-12.8, -11, 1.15], [-7.6, -12.6, 1], [14.6, -9, 1.15], [14.4, -14.6, 1.2], [-10.4, -17, 0.95], [4.4, -15.4, 0.75], [-15.4, -18, 1.2], [15.6, -24, 1.1], [-30, -34, 2], [-23, -30, 1.7], [23, -31, 1.8], [31, -36, 2.1], [40, -40, 2.2], [-40, -40, 2.2]])));
  const bush = new Batch(); for (const [x, y, z, s] of [[0, 0.3, 0, 0.5], [0.45, 0.24, 0.1, 0.38], [-0.45, 0.22, 0.05, 0.36]]) bush.add(ball(s, 9, 6), { p: [x, y, z], c: 0xffffff }); const L = []; for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; const z = 16 - i; L.push([s * r.range(16.2, 16.8), 0, z, r.range(1.3, 1.8), r() * 6, winter(z) > 0.5 ? 0xe9f1f8 : r.pick([0x5f9d49, 0x6dae52])]); } for (const [x, z] of [[-2.7, -6], [2.6, -8], [2.7, -1.4], [-5, -15], [-3.2, -13.2], [3.4, -13.4]]) L.push([x, 0, z, 0.9, r() * 6, r.pick([0x5f9d49, 0x7ab85c])]); scene.add(many(geo(bush), toonV, L));
  const tuft = new Batch(); for (let i = 0; i < 4; i++) tuft.add(new THREE.ConeGeometry(0.035, 0.3, 4), { p: [(i - 1.5) * 0.07, 0.13, (i % 2) * 0.06], r: [0, 0, (1.5 - i) * 0.25], c: 0xffffff }); const T = []; for (let i = 0; i < 150; i++) { const x = r.range(-15, 15); const z = r.range(-19, 5); if (Math.abs(x) < 2.4 || (x > 5.8 && x < 11.4 && z < -7.8) || (x > 4 && z > -0.4)) continue; T.push([x, 0, z, r.range(0.7, 1.3), r() * 6, r.pick([0x5e9b3f, 0x79b450, 0xa8d46f])]); } scene.add(many(geo(tuft), toonV, T, false));
}

function furniture(scene, col) {
  const b = new Batch(); const lamp = (x, z, s) => { const S = -Math.sign(x) || 1; bar(b, [x, 0, z], [x, 3.5, z], 0.05, C.dark, 8); bar(b, [x, 3.5, z], [x + S * 0.55, 3.62, z], 0.035, C.dark); b.add(cyl(0.1, 0.24, 0.16, 12), { p: [x + S * 0.6, 3.54, z], c: C.dark }).add(ball(0.13, 10, 6), { p: [x + S * 0.6, 3.45, z], c: 0xffedb0 }); if (s) b.add(ball(0.2, 10, 6), { p: [x + S * 0.6, 3.63, z], s: [1.2, 0.4, 1.2], c: C.snow }); col.push([x, z, 0.12]); };
  lamp(-2.3, 7.4, 1); lamp(3, 5.9, 1); lamp(-2.8, -0.4); lamp(2.3, -6.6); lamp(-2.2, -11.6); lamp(5.3, -16.3);
  const bench = (x, z, a, s) => { const g = new Batch(); for (let i = 0; i < 3; i++) g.add(rbox(1.7, 0.06, 0.13, 0.02, 1), { p: [0, 0.46, -0.16 + i * 0.16], c: C.wood }); for (let i = 0; i < 2; i++) g.add(rbox(1.7, 0.13, 0.05, 0.02, 1), { p: [0, 0.68 + i * 0.18, -0.27], c: C.wood }); for (const k of [-0.7, 0.7]) g.add(box(0.07, 0.46, 0.4), { p: [k, 0.23, 0], c: C.dark }).add(box(0.07, 0.5, 0.05), { p: [k, 0.68, -0.31], c: C.dark }); if (s) g.add(rbox(1.5, 0.12, 0.42, 0.06, 2), { p: [0, 0.53, 0], c: C.snow }); g.list.forEach((q) => { q.rotateY(a); q.translate(x, 0, z); b.list.push(q); }); col.push([x, z, 0.7]); };
  bench(-2.9, 4, Math.PI / 2, 1); bench(-2.7, -7.6, Math.PI / 2); bench(3.1, -11.4, -Math.PI / 2);
  // the bus stop
  const X = 12.4; const Z = 10.6; for (const s of [-1, 1]) for (const d of [-0.6, 0.6]) bar(b, [X + s * 1.4, 0, Z + d], [X + s * 1.4, 2.3, Z + d], 0.045, C.dark); b.add(rbox(3.2, 0.12, 1.6, 0.04, 1), { p: [X, 2.36, Z], c: C.dark }).add(rbox(3, 0.16, 1.4, 0.07, 2), { p: [X, 2.48, Z], c: C.snow }).add(box(2.2, 0.07, 0.4), { p: [X, 0.5, Z - 0.35], c: C.wood }).add(box(2.8, 1.5, 0.04), { p: [X, 1.35, Z - 0.6], c: 0xa8d3e6 }); bar(b, [X - 2.2, 0, Z + 0.4], [X - 2.2, 2.6, Z + 0.4], 0.04, C.steel); b.add(rbox(0.6, 0.6, 0.06, 0.05), { p: [X - 2.2, 2.5, Z + 0.44], c: 0xe9b93a }); col.push([X - 1.6, Z - 0.9, X + 1.6, Z + 0.7], [X - 2.2, Z + 0.4, 0.12]);
  // flagpole and bike racks in front of the entrance
  bar(b, [-5.6, 0, -21.6], [-5.6, 8, -21.6], 0.055, C.white, 8); b.add(ball(0.1, 8, 6), { p: [-5.6, 8.05, -21.6], c: 0xe9b93a }).add(cyl(0.25, 0.3, 0.2, 12), { p: [-5.6, 0.1, -21.6], c: 0x8d959c }); col.push([-5.6, -21.6, 0.3]);
  for (const s of [-1]) { b.add(box(5, 0.06, 0.06), { p: [s * 10, 0.62, -20.6], c: C.steel }); for (let i = 0; i < 6; i++) b.add(ring(0.28, 0.025, 5, 12), { p: [s * 10 - 2.1 + i * 0.84, 0.36, -20.6], r: [0, Math.PI / 2, 0], c: C.steel }); col.push([s * 10 - 2.6, -21.6, s * 10 + 2.6, -20]); }
  col.push([-16.5, -27, -14.5, 20], [14.5, -27, 16.5, 20]);
  scene.add(b.build());
  const k = bike(); const cols = [0xff9d8a, 0xffffff, 0x9fd0ff, 0xffe08a, 0xb8f0b0]; const B = []; for (let i = 0; i < 6; i++) B.push([-12.1 + i * 0.84, 0, -20.55, 1, Math.PI / 2 + 0.08 * ((i * 7) % 3 - 1), cols[i % 5]]); scene.add(many(k, toonV, B));
}
/** a city bike, 1.75 m long, pointing to +x. White parts take the instance colour */
export function bike() {
  const b = new Batch(); for (const x of [-0.55, 0.55]) { b.add(ring(0.33, 0.028, 5, 20), { p: [x, 0.35, 0], c: 0x23262b }).add(ring(0.29, 0.012, 4, 16), { p: [x, 0.35, 0], c: 0xc9ced3 }); for (let i = 0; i < 4; i++) b.add(box(0.6, 0.01, 0.01), { p: [x, 0.35, 0], r: [0, 0, i * 0.785], c: 0xaeb5bb }); }
  const F = 0xffffff; bar(b, [-0.55, 0.35, 0], [-0.05, 0.33, 0], 0.022, F); bar(b, [-0.05, 0.33, 0], [-0.2, 0.86, 0], 0.024, F); bar(b, [-0.55, 0.35, 0], [-0.17, 0.75, 0], 0.018, F); bar(b, [-0.05, 0.33, 0], [0.4, 0.8, 0], 0.026, F); bar(b, [-0.18, 0.62, 0], [0.4, 0.84, 0], 0.022, F); bar(b, [0.55, 0.35, 0], [0.38, 0.98, 0], 0.024, F); bar(b, [0.36, 1.02, -0.26], [0.36, 1.02, 0.26], 0.018, 0x33373c); b.add(rbox(0.28, 0.07, 0.17, 0.03, 1), { p: [-0.22, 0.9, 0], c: 0x33373c }).add(rbox(0.3, 0.22, 0.32, 0.03, 1), { p: [0.66, 0.86, 0], c: 0xb98a58 }).add(cyl(0.09, 0.09, 0.03, 10), { p: [-0.05, 0.33, 0.03], r: [Math.PI / 2, 0, 0], c: 0x8a9096 }); return b.build().geometry;
}

function snowfall(scene, reduce) {
  const N = reduce ? 160 : 620; const r = rng(9); const p = new Float32Array(N * 3); const s = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = r.range(-16, 16); p[i * 3 + 1] = r() * 11; p[i * 3 + 2] = r.range(-5, 23); s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { t: { value: 0 }, h: { value: 900 } }, vertexShader: 'attribute float s; uniform float t, h; varying float a; void main(){ vec3 p = position; p.y = mod(p.y - t * (.55 + s * .6), 11.); p.x += sin(t * .7 + s * 40.) * .5 + sin(t * .25) * .6; p.z += cos(t * .5 + s * 25.) * .35; a = smoothstep(-4., 7., position.z) * smoothstep(0., .6, p.y); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min((.045 + s * .05) * h / -v.z, 22.); }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., 1., 1., smoothstep(.5, .34, d) * a * .95); }' });
  const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 6; scene.add(q); return { m, step: (dt, h) => { m.uniforms.t.value += dt * (reduce ? 0.35 : 1); m.uniforms.h.value = h; } };
}
function flag(scene, reduce) {
  const t = picture(148, 112, (g, w, h) => { g.fillStyle = '#d3203a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(48, 0, 16, h); g.fillRect(0, 48, w, 16); }); const geo = new THREE.PlaneGeometry(2.1, 1.55, 14, 5).translate(1.05, 0, 0); const base = geo.attributes.position.array.slice(); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false })); m.position.set(-5.54, 7.1, -21.6); m.frustumCulled = false; scene.add(m);
  return (time) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; const w = Math.sin(x * 3.4 - time * (reduce ? 1.2 : 4.2)) * 0.16 * x; a.setZ(i, w); a.setY(i, base[i * 3 + 1] - x * 0.05 + w * 0.12); } a.needsUpdate = true; };
}
function birds(scene) {
  const N = 6; const g = new THREE.BufferGeometry(); const p = new Float32Array(N * 12 * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x33485a, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; scene.add(m);
  return (t) => { let n = 0; const v = (x, y, z) => { p[n++] = x; p[n++] = y; p[n++] = z; }; for (let i = 0; i < N; i++) { const u = t * 0.09 + (i % 3) * 0.05 + (i > 2 ? 2.4 : 0); const R = 17 + (i % 3) * 1.6; const x = Math.cos(u) * R; const z = -24 + Math.sin(u) * R * 0.7; const y = 12.5 + (i % 3) * 0.7 + Math.sin(t * 0.5 + i) * 0.5; const f = Math.sin(t * 7 + i * 1.7) * 0.32 * clamp(0.5 + Math.sin(t * 0.8 + i * 2)) + 0.12; const dx = -Math.sin(u); const dz = Math.cos(u) * 0.7; const S = 0.62; for (const s of [-1, 1]) { const wx = -dz * s * S; const wz = dx * s * S; v(x + dx * 0.2, y, z + dz * 0.2); v(x - dx * 0.12, y, z - dz * 0.12); v(x + wx * 0.6, y + f * 0.9, z + wz * 0.6); v(x + dx * 0.12, y, z + dz * 0.12); v(x + wx * 0.6, y + f * 0.9, z + wz * 0.6); v(x + wx * 1.3 - dx * 0.25, y + f * 0.5, z + wz * 1.3 - dz * 0.25); } } g.attributes.position.needsUpdate = true; };
}

export function campus(ctx, colliders) {
  const { scene, reduce } = ctx; const fogW = new THREE.Color(0xdbe9f4); const fogS = new THREE.Color(0xe6efe6); scene.fog = new THREE.Fog(fogW.clone(), 34, 135);
  const s = sky(scene); ground(scene); const uni = university(scene); const rows = street(scene); trees(scene, colliders); furniture(scene, colliders); const fall = snowfall(scene, reduce); const wave = flag(scene, reduce); const fly = birds(scene); let w = 1;
  return { walls: [[uni, 'z', -1, -25.8], [rows[0], 'x', -1, -17], [rows[1], 'x', 1, 17]], update(dt, t, L, x, z, h) { w += (winter(z) - w) * (1 - Math.exp(-dt * 2)); s.m.uniforms.w.value = w; scene.fog.color.copy(fogS).lerp(fogW, w); L.sun.color.setRGB(1, mix(0.9, 0.95, w), mix(0.72, 0.93, w)); L.hemi.color.setRGB(mix(0.95, 0.8, w), mix(0.98, 0.9, w), 1); s.dome.position.set(x, 0, z); s.clouds.position.x = Math.sin(t * 0.012) * 6; fall.step(dt, h); wave(t); fly(reduce ? t * 0.4 : t); } };
}
