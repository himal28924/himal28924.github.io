// The room at sunset: desk, wall, window over the hills, CRT, and the PC while it is still whole.
import * as THREE from 'three';
import { Part, M, mat, rbox, box, cyl, lathe, extrude, poly, circleHole, wire, sheet, decal, canvas, tex, rng } from './kit.js';
import { fan } from './parts.js';
const PI = Math.PI;

function woodTex() {
  const [c, g] = canvas(2048, 1024); const [b, k] = canvas(2048, 1024); const r = rng(21);
  k.fillStyle = 'rgb(0,150,0)'; k.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 5; i++) {
    const y = i * 205; const l = r.range(15, 23);
    g.fillStyle = `hsl(${r.range(20, 26)},42%,${l}%)`; g.fillRect(0, y, 2048, 205); const kx = r() * 2048; const ky = y + r.range(60, 150);
    for (let n = 0; n < 150; n++) { // grain bends around a knot
      const yy = y + (n / 150) * 205; const d = r.range(-9, 7); g.strokeStyle = `hsla(${r.range(16, 28)},45%,${Math.max(3, l + d)}%,${r.range(0.2, 0.7)})`; g.lineWidth = r.range(0.6, 2.4); g.beginPath();
      for (let x = 0; x <= 2048; x += 32) { const dd = (x - kx) / 90; const push = (Math.exp(-dd * dd) * 26 * Math.sign(yy - ky)) / (1 + Math.abs(yy - ky) / 26); const w = yy + push + Math.sin(x * 0.004 + n * 0.05 + i) * 4; if (x) g.lineTo(x, w); else g.moveTo(x, w); } g.stroke();
    }
    g.fillStyle = 'rgba(12,6,3,.85)'; g.beginPath(); g.ellipse(kx, ky, 13, 8, 0, 0, 7); g.fill(); g.fillStyle = '#050302'; g.fillRect(0, y, 2048, 4); k.fillStyle = 'rgb(0,255,0)'; k.fillRect(0, y, 2048, 5);
  }
  for (let i = 0; i < 260; i++) { const v = r.int(90, 235); k.fillStyle = `rgba(0,${v},0,.35)`; k.beginPath(); k.ellipse(r() * 2048, r() * 1024, r.range(10, 160), r.range(3, 22), r.range(-0.2, 0.2), 0, 7); k.fill(); }
  k.strokeStyle = 'rgba(0,70,0,.8)'; for (const [x, y, R] of [[1500, 700, 62], [420, 380, 58]]) { k.lineWidth = 7; k.beginPath(); k.arc(x, y, R, 0.4, 5.6); k.stroke(); }
  return { map: tex(c), roughnessMap: tex(b, false) };
}
function skyTex() {
  const [c, g] = canvas(1024, 1024); const s = g.createLinearGradient(0, 0, 0, 1024);
  [[0, '#120c1c'], [0.28, '#3b1a26'], [0.48, '#8d3115'], [0.62, '#e0691a'], [0.72, '#ffb04a'], [1, '#ffcf7a']].forEach(([a, b]) => s.addColorStop(a, b)); g.fillStyle = s; g.fillRect(0, 0, 1024, 1024);
  const sun = g.createRadialGradient(610, 700, 6, 610, 700, 300); sun.addColorStop(0, 'rgba(255,240,200,1)'); sun.addColorStop(0.1, 'rgba(255,214,130,.95)'); sun.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = sun; g.fillRect(0, 0, 1024, 1024);
  const r = rng(3); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r.int(150, 255)},${r.int(60, 110)},40,.16)`; g.beginPath(); g.ellipse(r() * 1024, r.range(280, 600), r.range(80, 300), r.range(3, 13), -0.03, 0, 7); g.fill(); }
  // Gulmi's hills: ridge behind ridge, haze between them, terraces and a few lit houses on the near slope
  const ridge = (y, a, f, n) => (x) => y - Math.abs(Math.sin(x * f + n * 2.1 + 0.7)) * a - Math.sin(x * f * 3.1 + n) * a * 0.2 - Math.sin(x * f * 9) * a * 0.05; const R = [[560, 92, '#c2602a', 0.0052], [612, 84, '#93401f', 0.0072], [668, 74, '#5e2716', 0.0088], [722, 62, '#331610', 0.0108]].map(([y, a, col, f], n) => { const q = ridge(y, a, f, n); const k = g.createLinearGradient(0, y - a, 0, y + 90); k.addColorStop(0, col); k.addColorStop(1, n < 2 ? '#d8793a' : '#3a1a10'); g.fillStyle = k; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 1024; x += 3) g.lineTo(x, q(x)); g.lineTo(1024, 1024); g.fill(); return q; });
  for (let n = 2; n < 4; n++) for (let i = 1; i < 15; i++) { g.strokeStyle = `rgba(255,${n === 2 ? 170 : 140},80,${(n === 2 ? 0.26 : 0.2) * (1 - i / 17)})`; g.lineWidth = n === 2 ? 1.6 : 2.2; g.beginPath(); for (let x = 0; x <= 1024; x += 6) { const y = R[n](x) + i * (n === 2 ? 5.5 : 8.5) + Math.sin(x * 0.03 + i) * 2.4; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let i = 0; i < 17; i++) { const n = i % 3 ? 3 : 2; const x = r.range(130, 700); const y = R[n](x) + r.range(14, 62); const z = n === 3 ? 1.15 : 0.7; g.fillStyle = '#20100c'; g.fillRect(x - 7 * z, y - 8 * z, 14 * z, 8 * z); g.beginPath(); g.moveTo(x - 10 * z, y - 8 * z); g.lineTo(x, y - 15 * z); g.lineTo(x + 10 * z, y - 8 * z); g.fill(); if (r() < 0.65) { g.fillStyle = '#ffd68a'; g.fillRect(x - 2 * z, y - 6 * z, 3.4 * z, 3.6 * z); } }
  return tex(c);
}
/** Copenhagen on a clear morning, seen across the harbour */


/** old mud plaster: stains, hairline cracks and two places where it has fallen off the bricks. x -10..16, y -3..12 */
function wallTex() {
  const w = 2048; const h = 1182; const [c, g] = canvas(w, h); const [b, k] = canvas(w, h); const r = rng(43); const X = (x) => ((x + 10) / 26) * w; const Y = (y) => h - ((y + 3) / 15) * h; const U = w / 26;
  g.fillStyle = '#6d4a35'; g.fillRect(0, 0, w, h); k.fillStyle = '#b4b4b4'; k.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const x = r() * w; const y = r() * h; const R = r.range(20, 210); const q = g.createRadialGradient(x, y, 0, x, y, R); const col = r.pick(['148,104,72', '52,30,20', '96,74,58', '120,70,40', '40,26,20']); q.addColorStop(0, `rgba(${col},${r.range(0.05, 0.2)})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let i = 0; i < 46; i++) { const x = r() * w; const y = Y(r.range(3, 11)); const l = r.range(60, 420); const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(30,18,12,${r.range(0.08, 0.3)})`); q.addColorStop(1, 'rgba(30,18,12,0)'); g.fillStyle = q; g.fillRect(x, y, r.range(3, 26), l); } // rain stains
  for (let i = 0; i < 900; i++) { const v = r.int(120, 215); k.fillStyle = `rgba(${v},${v},${v},.2)`; k.beginPath(); k.ellipse(r() * w, r() * h, r.range(6, 70), r.range(3, 20), r.range(-0.5, 0.5), 0, 7); k.fill(); } // trowel marks
  const damp = g.createLinearGradient(0, Y(2.6), 0, Y(-0.4)); damp.addColorStop(0, 'rgba(18,11,8,0)'); damp.addColorStop(1, 'rgba(18,11,8,.7)'); g.fillStyle = damp; g.fillRect(0, Y(2.6), w, h);
  const patch = (cx, cy, rx, ry, sd) => { const q = rng(sd); const pts = []; for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283; const d = 0.72 + 0.2 * Math.sin(a * 3 + sd) + q.range(-0.12, 0.14); pts.push([X(cx + Math.cos(a) * rx * d), Y(cy + Math.sin(a) * ry * d)]); } const path = (z, o) => { z.beginPath(); pts.forEach(([x, y], i) => (i ? z.lineTo(x + o, y + o) : z.moveTo(x + o, y + o))); z.closePath(); };
    for (const [z, brick] of [[g, true], [k, false]]) { z.save(); path(z, 0); z.fillStyle = brick ? '#2b1a12' : '#3c3c3c'; z.fill(); z.clip(); const bh = 0.27 * U; const bw = 0.62 * U; let row = 0; const q2 = rng(sd + 1); for (let y = Y(cy + ry); y < Y(cy - ry); y += bh, row++) for (let x = X(cx - rx) - (row % 2) * bw * 0.5; x < X(cx + rx); x += bw) { const t = q2(); z.fillStyle = brick ? `hsl(${14 + t * 9},${42 + t * 16}%,${24 + q2() * 15}%)` : `rgb(${88 + t * 40},${88 + t * 40},${88 + t * 40})`; z.beginPath(); z.roundRect(x + 2, y + 2, bw - 5 - t * 3, bh - 5 - q2() * 2, 4); z.fill(); } z.restore(); }
    g.lineWidth = 5; g.strokeStyle = 'rgba(14,8,5,.5)'; path(g, 1.5); g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(150,108,78,.35)'; path(g, -3); g.stroke(); k.lineWidth = 4; k.strokeStyle = '#e8e8e8'; path(k, -2); k.stroke(); };
  patch(6.9, 5.5, 2.3, 1.25, 5); patch(1.6, 7.3, 1.7, 0.8, 11); patch(-7.6, 3.2, 1.1, 1.5, 8);
  const crack = (x, y, a, n) => { let px = X(x); let py = Y(y); for (let i = 0; i < n; i++) { a += r.range(-0.6, 0.6); const nx = px + Math.cos(a) * 26; const ny = py + Math.sin(a) * 26; for (const [z, col] of [[g, 'rgba(12,7,5,.85)'], [k, '#101010']]) { z.strokeStyle = col; z.lineWidth = 2.6 * (1 - i / n) + 0.7; z.beginPath(); z.moveTo(px, py); z.lineTo(nx, ny); z.stroke(); } px = nx; py = ny; if (r() < 0.16) crack((px / w) * 26 - 10, ((h - py) / h) * 15 - 3, a + r.pick([-1, 1]), n * 0.4 | 0); } };
  crack(-2.1, 7.4, -0.5, 26); crack(-2.0, 2.8, 0.7, 14); crack(5.0, 5.9, 2.6, 20); crack(8.3, 4.6, 1.2, 16); crack(-6.1, 2.6, 2.2, 14);
  const map = tex(c); const bumpMap = tex(b, false); map.wrapT = bumpMap.wrapT = THREE.MirroredRepeatWrapping; return { map, bumpMap, bumpScale: 3.2 };
}
/** what the blast does to the monitor glass: R = crack lines, G = facet brightness */
function crackTex() {
  const [c, g] = canvas(512, 384); const r = rng(88); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 384); const cx = 168; const cy = 150; const rays = Array.from({ length: 17 }, (_, i) => (i / 17) * 6.283 + r.range(-0.13, 0.13)); const rings = [0, 22, 50, 92, 150, 230, 420]; const P = rays.map((a) => rings.map((q, n) => { const b = a + r.range(-0.07, 0.07); const d = q * r.range(0.84, 1.16) * (n ? 1 : 0); return [cx + Math.cos(b) * d, cy + Math.sin(b) * d]; }));
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 17; i++) for (let n = 1; n < rings.length; n++) { const a = P[i]; const b = P[(i + 1) % 17]; g.fillStyle = `rgb(0,${r.int(20, 225)},0)`; g.beginPath(); g.moveTo(...a[n - 1]); g.lineTo(...a[n]); g.lineTo(...b[n]); g.lineTo(...b[n - 1]); g.fill(); g.strokeStyle = '#f00'; g.lineWidth = 2.6 - n * 0.28; g.beginPath(); g.moveTo(...a[n - 1]); g.lineTo(...a[n]); if (r() < 0.62 && n < 6) g.lineTo(...b[n]); g.stroke(); }
  return tex(c, false);
}

export function buildRoom() {
  const room = new THREE.Group(); const still = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); room.add(o); return o; };
  const wood = mat({ ...woodTex(), roughness: 1, metalness: 0 }, [0.3, 0.25, 0.003, 0.12]);
  const D = new Part('desk'); D.add(wood, rbox(26, 0.3, 19, 0.05), { p: [1, -0.15, 6] }); const desk = D.build(); { const g = desk.children[0].geometry; const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / 13, p.getZ(i) / 6.5); } still(desk);
  // rough mud-plaster wall with a window opening
  const wall = mat({ ...wallTex(), roughness: 0.95, metalness: 0 }, [0.2, 0.2, 0.02, 0.12]); const W = new Part('wall'); const z = -3.4; const wx = -4.1; const wy = 5.0; const ww = 3.8; const wh = 4.6;
  const l = wx - ww / 2; const rr = wx + ww / 2; W.add(wall, box(24, 26, 0.5), { p: [l - 12, 9, z] }); W.add(wall, box(22, 26, 0.5), { p: [rr + 11, 9, z] }); W.add(wall, box(ww, 15, 0.5), { p: [wx, wy + wh / 2 + 7.5, z] }); W.add(wall, box(ww, 6, 0.5), { p: [wx, wy - wh / 2 - 3, z] });
  const fr = 0x2a170d; const F = (w, h, x, y, d = 0.34) => W.add(M.paint, rbox(w, h, d, 0.02), { p: [x, y, z + 0.16], c: fr });
  F(0.2, wh + 0.2, l, wy); F(0.2, wh + 0.2, rr, wy); F(ww + 0.5, 0.2, wx, wy + wh / 2); F(ww + 0.8, 0.22, wx, wy - wh / 2, 0.8); F(0.13, wh, wx, wy, 0.2); F(ww, 0.1, wx, wy + 0.6, 0.18);
  for (let i = 0; i < 7; i++) W.add(M.steel, cyl(0.035, 0.035, wh, 10), { p: [l + 0.32 + i * 0.53, wy, z - 0.06] });
  const wm = W.build(); for (const m of wm.children) if (m.material === wall) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) m.geometry.attributes.uv.setXY(i, (p.getX(i) + 10) / 26, (p.getY(i) + 3) / 15); } still(wm);
  // the other three sides of the room, for when the view is turned round
  { const S = new Part('sides'); S.add(wall, box(0.5, 26, 20), { p: [-12.2, 9, 6.2] }); S.add(wall, box(0.5, 26, 20), { p: [14.2, 9, 6.2] }); S.add(wall, box(27, 26, 0.5), { p: [1, 9, 15.8] }); const g = S.build(); for (const m of g.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) m.geometry.attributes.uv.setXY(i, (p.getX(i) + p.getZ(i) + 10) / 26, (p.getY(i) + 3) / 15); m.receiveShadow = true; m.castShadow = false; } room.add(g); }
  // the main switch: iron box, conduit, a lever that drops when the PC blows
  const sw = new THREE.Group(); { const B = new Part('switch'); const grey = 0x4c4a44; B.add(M.paint, rbox(0.72, 1.0, 0.3, 0.05, 3), { c: grey }); B.add(M.paint, rbox(0.62, 0.88, 0.05, 0.03, 2), { p: [0, 0, 0.16], c: 0x5a574f }); for (const [x, y] of [[-0.26, 0.38], [0.26, 0.38], [-0.26, -0.38], [0.26, -0.38]]) B.add(M.steelClean, lathe([[0, 0.02], [0.03, 0.016], [0.036, 0]], 14), { p: [x, y, 0.185], r: [PI / 2, 0, 0] });
    B.add(M.steel, cyl(0.055, 0.055, 7, 12), { p: [-0.14, 4, -0.04] }); B.add(M.steel, cyl(0.055, 0.055, 6, 12), { p: [0.12, -3.4, -0.04] }); for (const y of [0.56, -0.56]) B.add(M.steelOld, cyl(0.085, 0.085, 0.12, 6), { p: [y > 0 ? -0.14 : 0.12, y, -0.04] }); for (const y of [1.6, 2.9]) B.add(M.steelOld, rbox(0.3, 0.08, 0.1, 0.02), { p: [-0.14, y, -0.05] }); B.add(M.ferrite, rbox(0.12, 0.5, 0.03, 0.01), { p: [0.19, 0, 0.18] }); sw.add(B.build());
    sw.add(decal(0.34, 0.6, 500, (g, w, h) => { g.fillStyle = '#d8cdb4'; g.font = `800 ${h * 0.11}px Archivo, Arial`; g.fillText('ON', w * 0.62, h * 0.12); g.fillText('OFF', w * 0.56, h * 0.98); g.save(); g.translate(w * 0.2, h * 0.86); g.rotate(-PI / 2); g.font = `800 ${h * 0.105}px Archivo, Arial`; g.fillText('MAIN SWITCH', 0, 0); g.restore(); }, { p: [-0.06, 0, 0.187] })); }
  const lever = new THREE.Group(); { const L = new Part('lever'); L.add(M.steelClean, rbox(0.06, 0.36, 0.05, 0.015), { p: [0, 0.16, 0.05] }); L.add(M.gloss, new THREE.SphereGeometry(0.085, 20, 14), { p: [0, 0.35, 0.07], c: 0xb3260f }); lever.add(L.build()); } lever.position.set(0.19, 0, 0.18); sw.add(lever); sw.position.set(3.55, 5.0, z + 0.38); still(sw);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.ShaderMaterial({ uniforms: { a: { value: skyTex() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D a; void main(){ gl_FragColor = vec4(texture2D(a, vUv).rgb * 2.1, 1.); }' })); sky.position.set(-4.6, 6.0, -8); room.add(sky);

  // ---- CRT ----
  const crt = new THREE.Group(); const C = new Part('crt'); const beige = 0x9c8d6c;
  const rr2 = (w, h, r, S = new THREE.Shape()) => { S.moveTo(-w + r, -h); S.lineTo(w - r, -h); S.quadraticCurveTo(w, -h, w, -h + r); S.lineTo(w, h - r); S.quadraticCurveTo(w, h, w - r, h); S.lineTo(-w + r, h); S.quadraticCurveTo(-w, h, -w, h - r); S.lineTo(-w, -h + r); S.quadraticCurveTo(-w, -h, -w + r, -h); return S; };
  const bez = rr2(1.75, 1.5, 0.12); bez.holes.push(new THREE.Path(rr2(1.4, 1.06, 0.16).getPoints(12).reverse().map((p) => new THREE.Vector2(p.x, p.y + 0.12)))); C.add(M.paint, extrude(bez, 0.4, 0.05, 10, 4), { c: beige });
  { const g = rbox(3.3, 2.8, 2.3, 0.2, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (0.9 - p.getZ(i)) / 2)); const s = 1 - 0.42 * k * k; p.setX(i, p.getX(i) * s); p.setY(i, p.getY(i) * s); } g.computeVertexNormals(); C.add(M.paint, g, { p: [0, 0, -1.32], c: beige }); }
  C.add(M.paint, lathe([[0.95, 0], [1.0, 0.05], [0.9, 0.12], [0.4, 0.2], [0.35, 0.42], [0, 0.42]], 48), { p: [0, -1.9, -0.8], c: beige });
  for (let i = 0; i < 4; i++) C.add(M.plastic, rbox(0.13, 0.055, 0.04, 0.012), { p: [0.5 + i * 0.2, -1.24, 0.21], c: 0x6d6148 }); C.add(M.plastic, cyl(0.075, 0.075, 0.05, 24), { p: [1.36, -1.24, 0.21], r: [PI / 2, 0, 0], c: 0x7d7055 });
  for (let i = 0; i < 16; i++) C.add(M.ferrite, rbox(0.07, 0.02, 0.95, 0.008, 1), { p: [-0.98 + i * 0.13, 1.385 - Math.abs(i - 7.5) * 0.0015, -0.85] }); // vents on the lid
  C.add(M.ferrite, rbox(3.42, 0.012, 0.02, 0.004, 1), { p: [0, 1.46, -0.21] }); C.add(M.ferrite, rbox(0.02, 2.9, 0.02, 0.004, 1), { p: [-1.752, 0, -0.17] }); C.add(M.paint, extrude((() => { const f = rr2(1.46, 1.12, 0.2); f.holes.push(new THREE.Path(rr2(1.39, 1.05, 0.17).getPoints(12).reverse().map((q) => new THREE.Vector2(q.x, q.y)))); return f; })(), 0.05, 0.02, 10, 3), { p: [0, 0.12, 0.2], c: 0x857758 }); // stepped lip round the glass
  C.add(M.gloss, cyl(0.028, 0.028, 0.03, 16), { p: [1.16, -1.24, 0.21], r: [PI / 2, 0, 0], c: 0xff9a2a }); C.add(M.steelClean, rbox(0.42, 0.1, 0.012, 0.012), { p: [-1.32, -1.24, 0.205] }); C.add(M.paint, rbox(2.9, 0.035, 0.03, 0.012), { p: [0, -1.06, 0.2], c: 0x857758 });
  crt.add(C.build()); crt.add(decal(0.38, 0.075, 800, (g, w, h) => { g.fillStyle = '#201c14'; g.font = `800 ${h * 0.82}px Archivo, Arial`; g.fillText('COLOR 15"', w * 0.03, h * 0.8); }, { p: [-1.32, -1.24, 0.2125] })); for (const [i, t] of ['–', '+', '◐', '☼'].entries()) crt.add(decal(0.07, 0.07, 500, (g, w, h) => { g.fillStyle = '#2a2418'; g.textAlign = 'center'; g.font = `800 ${h}px Arial`; g.fillText(t, w / 2, h * 0.85); }, { p: [0.5 + i * 0.2, -1.32, 0.205] }));
  const [sc, sg] = canvas(1024, 768); sg.fillStyle = '#080300'; sg.fillRect(0, 0, 1024, 768); sg.fillStyle = '#ffa436'; sg.font = '600 37px "JetBrains Mono", Consolas, monospace';
  ['Memory test ........... OK', 'Keyboard .............. OK', 'Primary disk .......... FAILED', '', 'SYSTEM HALTED', '', 'Please take this computer', 'to your nearest repair shop.', '', '_'].forEach((t, i) => sg.fillText(t, 92, 132 + i * 58));
  const [sc2, sg2] = canvas(1024, 768); sg2.fillStyle = '#000403'; sg2.fillRect(0, 0, 1024, 768); sg2.fillStyle = '#4ff2dc'; sg2.font = '600 37px "JetBrains Mono", Consolas, monospace'; ['Memory test ........... OK', 'Keyboard .............. OK', 'Primary disk .......... OK', '', 'SYSTEM READY', '', 'Go on. Try again.', '_'].forEach((t, i) => sg2.fillText(t, 92, 132 + i * 58));
  const sm = new THREE.ShaderMaterial({ uniforms: { map: { value: tex(sc) }, map2: { value: tex(sc2) }, tCr: { value: crackTex() }, uCr: { value: 0 }, uNew: { value: 0 }, uOn: { value: 1 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D map, map2, tCr; uniform float uOn, uT, uCr, uNew; varying vec2 vUv; varying vec3 vN, vV;
      void main(){ vec2 u = vUv; float sq = mix(.004, 1., smoothstep(0., 1., uOn)); u.y = (u.y - .5) / sq + .5; vec3 c = vec3(0.);
        if (u.y > 0. && u.y < 1.) { c = mix(texture2D(map, u).rgb, texture2D(map2, u).rgb, uNew); c += .35 * mix(texture2D(map, u, 4.).rgb, texture2D(map2, u, 4.).rgb, uNew); c = c * (.72 + .28 * sin(u.y * 1500.)) + mix(vec3(.05,.021,.004), vec3(.003,.03,.026), uNew); c *= .94 + .06 * sin(uT * 47.); c *= mix(5., 1., uOn) * step(.001, uOn); }
        float f = pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 3.); float v = (1. - smoothstep(.35, .78, length(vUv - .5)));
        vec3 cr = texture2D(tCr, vUv).rgb * uCr; vec3 gl = vec3(.012,.009,.008) + f * vec3(.3,.12,.03) + cr.g * (vec3(.06,.024,.01) + .16 * f * vec3(1.,.5,.2)) + cr.r * vec3(.62,.36,.2);
        gl_FragColor = vec4(c * 2.1 * v * (1. - cr.r) + gl, 1.); }` });
  const scr = new THREE.Mesh(sheet({ w: 2.84, h: 2.16, nx: 24, ny: 18, single: true, deform: (p) => [p[0], p[1], p[2] - (p[0] * p[0] + p[1] * p[1]) * 0.06] }), sm); scr.position.set(0, 0.12, 0.14); crt.add(scr);
  crt.position.set(5.35, 1.92, -0.55); crt.rotation.y = -0.42; still(crt);
  const crtLight = new THREE.PointLight(0xff9436, 5, 9, 1.8); crtLight.position.set(4.5, 2.1, 1.5);

  // ---- keyboard ----
  const K = new Part('kb'); K.add(M.paint, rbox(4.1, 0.16, 1.45, 0.05, 3), { p: [0, 0.1, 0], c: beige }); K.add(M.plastic, rbox(3.9, 0.02, 1.2, 0.01), { p: [0, 0.185, 0.02], c: 0x3a3428 });
  const key = rbox(0.2, 0.13, 0.2, 0.024, 2); { const p = key.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 0.065) / 0.13; p.setX(i, p.getX(i) * (1 - 0.24 * k)); p.setZ(i, p.getZ(i) * (1 - 0.24 * k)); } key.computeVertexNormals(); }
  K.add(M.paint, rbox(4.1, 0.05, 0.12, 0.02), { p: [0, 0.2, -0.64], c: 0x857758 }); for (let i = 0; i < 3; i++) K.add(M.gloss, cyl(0.02, 0.02, 0.02, 10), { p: [1.5 + i * 0.14, 0.235, -0.64], c: 0x9fd36a }); K.add(M.rubber, wire([[-0.6, 0.12, -0.7], [-0.7, 0.1, -1.1], [-0.2, 0.06, -1.7], [0.5, 0.05, -2.2], [0.8, 0.05, -2.9]], 0.045, 40, 8), { c: beige });
  const rows = ['`1234567890-=', '\tQWERTYUIOP[]', '^ASDFGHJKL;\'#', '\\ZXCVBNM,./']; const board = new THREE.Group(); board.add(K.build()); const gone = new Set(['0,3', '0,9', '1,2', '1,8', '1,14', '2,5', '2,6', '2,11', '3,1', '3,8', '3,13', '0,15']); const face = 0.3165;
  const keys = (blown) => { const Q = new Part('keys'); const kr = rng(5); const lab = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 17; i++) { const x = -1.8 + i * 0.226; const zz = -0.42 + j * 0.23; if (j === 4 && i > 3 && i < 10) { if (i === 4) Q.add(M.plastic, key, { p: [-1.8 + 6.5 * 0.226, 0.25, 0.5], s: [6.3, 1, 1], c: 0xb5a888 }); continue; } if (blown && gone.has(j + ',' + i)) { Q.add(M.plastic, box(0.07, 0.05, 0.07), { p: [x, 0.21, zz], c: 0x1c1913 }); continue; } const tip = blown && kr() < 0.12 ? 0.25 : 0; Q.add(M.plastic, key, { p: [x, 0.25 + tip * 0.12 + kr() * 0.003, zz], r: [tip, 0, tip * 0.7], c: (i === 0 || i > 12 || j === 4) ? 0x8d8165 : 0xb5a888 }); const ch = rows[j] && rows[j][i]; if (ch && !tip && ch !== '\t') lab.push([ch, x, zz]); }
    const g = new THREE.Group(); g.add(Q.build()); const d = decal(4, 1.2, 420, (c2, w, h) => { c2.fillStyle = 'rgba(30,25,16,.85)'; c2.font = `700 ${h * 0.075}px Archivo, Arial`; for (const [ch, x, zz] of lab) c2.fillText(ch, ((x - 0.045) / 4 + 0.5) * w, ((zz + 0.0) / 1.2 + 0.5) * h); }, { p: [0, face, 0], r: [-PI / 2, 0, 0] }); g.add(d); return g; };
  const kWhole = keys(false); const kBlown = new THREE.Group(); kBlown.visible = false; board.add(kWhole, kBlown); const kb = board; kb.position.set(4.6, 0, 2.6); kb.rotation.y = -0.22; still(kb);

  // ---- the tower, whole and blown ----
  const frame = (blown) => {
    const g = new THREE.Group(); const P = new Part('frame'); const ST = blown ? M.steel : M.steelOld; const e = 0.9; const c0 = 0xd8cfbd;
    const dn = (a, b, x) => Math.exp(-((a - x[0]) ** 2 + (b - x[1]) ** 2) * 1.1);
    const S = (w, h, o) => sheet({ w, h, nx: Math.round(w / 0.07), ny: Math.round(h / 0.07), t: 0.03, ...o });
    P.add(ST, S(4.25, 4.15, { deform: (p) => (blown ? [p[0], p[1], p[2] - dn(p[0], p[1], [-1.2, 1.5]) * 0.5 + Math.sin(p[0] * 4) * 0.03] : p), hole: (u, v, i, j) => i % 11 === 5 && j % 9 === 4 }), { p: [0, 2.12, -0.98] });
    P.add(ST, S(4.25, 1.96, {}), { p: [0, 0.05, 0], r: [-PI / 2, 0, 0] });
    P.add(ST, S(4.25, 1.96, blown ? { jag: 0.06, hole: (u, v) => { const x = (u - 0.32) * 4.25; const y = (v - 0.5) * 1.96; const a = Math.atan2(y, x); return Math.hypot(x, y * 1.1) < 0.62 + 0.24 * Math.sin(a * 5) + 0.1 * Math.sin(a * 11); }, deform: (p) => { const d = Math.hypot(p[0] + 0.76, p[1]); return [p[0], p[1], p[2] + Math.exp(-Math.pow(Math.max(0, d - 0.55), 2) * 3) * 0.75]; } } : {}), { p: [0, 4.24, 0], r: [-PI / 2, 0, 0] });
    P.add(ST, S(1.96, 4.15, { hole: (u, v, i, j) => (v < 0.62 && v > 0.2 && u > 0.25 && u < 0.85 && j % 4 !== 0 && blown && j % 8 < 4) || (v > 0.8 && blown && Math.hypot(u - 0.5, (v - 0.92) * 2) < 0.3), jag: blown ? 0.05 : 0, deform: (p) => (blown ? [p[0], p[1], p[2] + dn(p[0], p[1], [0, 1.6]) * 0.7] : p) }), { p: [-2.12, 2.12, 0], r: [0, -PI / 2, 0] });
    for (const y of [2.05, 2.95, 3.55]) { // folded shelves with slots, lips and rails
      P.add(ST, S(1.35, 1.7, { hole: (u, v, i, j) => i % 5 === 2 && j % 8 > 2 && v > 0.12 && v < 0.88, jag: blown ? 0.02 : 0, deform: (p) => { const w = blown ? Math.sin(p[0] * 3 + y) * 0.05 + p[1] * 0.03 : 0; return [p[0], p[1], p[2] + w - (p[1] < -0.8 ? 0.07 : 0)]; } }), { p: [1.38, y, -0.1], r: [-PI / 2, 0, 0] });
      P.add(ST, rbox(1.35, 0.1, 0.02, 0.006), { p: [1.38, y - 0.045, 0.75], r: [blown ? 0.18 : 0, 0, blown ? 0.02 : 0] }); for (const x of [0.86, 1.38, 1.9]) P.add(M.steelClean, lathe([[0, 0.022], [0.026, 0.018], [0.034, 0]], 14), { p: [x, y - 0.045, 0.762], r: [PI / 2, 0, 0] }); for (const x of [0.75, 2.02]) P.add(M.steelOld, rbox(0.035, 0.05, 1.5, 0.01), { p: [x, y + 0.13, -0.1] }); }
    P.add(ST, S(1.7, 2.2, { hole: (u, v, i, j) => { const q = Math.hypot(((i % 6) - 2.5) / 2.6, ((j % 8) - 3.5) / 3.2); return q < 0.62 && u > 0.1 && u < 0.9; } }), { p: [2.06, 3.1, -0.1], r: [0, PI / 2, 0] }); P.add(ST, S(1.7, 2.2, { hole: (u, v, i, j) => i % 5 === 2 && j % 6 > 2 }), { p: [0.7, 3.1, -0.1], r: [0, PI / 2, 0] });
    for (const [a, b, w, h] of [[0, 0.09, 4.3, 0.12], [0, 4.2, 4.3, 0.1]]) if (!(blown && b > 1)) P.add(ST, rbox(w, h, 0.04, 0.01), { p: [a, b, 0.96] }); P.add(ST, rbox(0.12, 4.1, 0.04, 0.01), { p: [2.08, 2.12, 0.96] }); if (!blown) P.add(ST, rbox(0.1, 4.1, 0.04, 0.01), { p: [-2.09, 2.12, 0.96] });
    // plastic front with bays and a power button
    P.add(M.paint, rbox(0.3, 4.36, 2.08, 0.09, 4), { p: [2.3, 2.16, 0], c: beige }); for (const y of [3.9, 3.4]) P.add(M.paint, rbox(0.06, 0.42, 1.62, 0.03), { p: [2.45, y, 0], c: 0x8a7c5e }); for (let i = 0; i < 9; i++) P.add(M.ferrite, rbox(0.03, 0.05, 1.3, 0.01), { p: [2.452, 0.5 + i * 0.1, 0] }); for (const [x, zz] of [[-1.7, 0.7], [-1.7, -0.7], [1.8, 0.7], [1.8, -0.7]]) P.add(M.rubber, cyl(0.16, 0.18, 0.06, 20), { p: [x, 0.0, zz], c: 0x101010 });
    // optical drive left in its bay: pressed steel lid, screws, label
    P.add(M.steelOld, sheet({ w: 1.24, h: 0.42, nx: 50, ny: 16, t: 0.014, deform: (p) => { const e = Math.max(Math.abs(p[0]) / 0.5, Math.abs(p[1]) / 0.13); return [p[0], p[1], p[2] + (e < 1 ? 0.018 : e < 1.12 ? 0.009 : 0)]; } }), { p: [1.36, 3.27, 0.66] }); P.add(M.steelOld, rbox(1.24, 0.41, 1.4, 0.02), { p: [1.36, 3.27, -0.06] }); for (const [x, q] of [[0.82, 3.12], [1.9, 3.12], [0.82, 3.42], [1.9, 3.42]]) P.add(M.steelClean, lathe([[0, 0.02], [0.024, 0.017], [0.03, 0]], 14), { p: [x, q, 0.672], r: [PI / 2, 0, 0] });
    g.add(P.build()); g.add(decal(0.5, 0.2, 600, (q, w, h) => { q.fillStyle = '#cfc6ae'; q.fillRect(0, 0, w, h); q.fillStyle = '#1d1912'; q.font = `800 ${h * 0.24}px Archivo, Arial`; q.fillText('CD-ROM', w * 0.06, h * 0.32); for (let i = 0; i < 46; i++) q.fillRect(w * (0.06 + i * 0.019), h * 0.45, w * 0.019 * (i * 5 % 3 ? 0.45 : 0.75), h * 0.4); }, { p: [1.42, 3.27, 0.689] })); return g;
  };
  const whole = new THREE.Group(); const blown = new THREE.Group(); whole.add(frame(false)); blown.visible = false;
  // whole power supply, fan grille towards the visitor
  const U = new Part('psu'); const pw = 1.5; const ph = 0.88; U.add(M.steelOld, sheet({ w: pw, h: ph, nx: 60, ny: 36, t: 0.02, hole: (u, v, i, j) => { const x = (u - 0.5) * pw + 0.34; const y = (v - 0.5) * ph; return Math.hypot(x, y) < 0.345; } }), { p: [0, 0, 0.72] });
  U.add(M.steelOld, box(pw, 0.02, 1.44), { p: [0, ph / 2, 0] }); U.add(M.steelOld, box(pw, 0.02, 1.44), { p: [0, -ph / 2, 0] }); for (const s of [-1, 1]) U.add(M.steelOld, box(0.02, ph, 1.44), { p: [s * pw / 2, 0, 0] });
  for (const [x, y] of [[-0.69, 0.38], [0.69, 0.38], [-0.69, -0.38], [0.69, -0.38]]) U.add(M.steelClean, lathe([[0, 0.03], [0.03, 0.026], [0.045, 0]], 18), { p: [x, y, 0.73], r: [PI / 2, 0, 0] });
  const ub = U.build(); const wf = fan({ s: 0.76, grill: true }).build(); wf.position.set(-0.34, 0, 0.62); ub.add(wf);
  ub.add(decal(0.52, 0.46, 900, (g, w, h) => { g.fillStyle = '#d8a313'; g.fillRect(0, 0, w, h); g.fillStyle = '#16130c'; g.fillRect(0, 0, w, h * 0.24); g.fillStyle = '#d8a313'; g.font = `800 ${h * 0.135}px Archivo, Arial`; g.fillText('WARNING', w * 0.27, h * 0.17); g.beginPath(); g.moveTo(w * 0.15, h * 0.03); g.lineTo(w * 0.235, h * 0.2); g.lineTo(w * 0.065, h * 0.2); g.fill();
    g.fillStyle = '#16130c'; g.font = `700 ${h * 0.085}px Archivo, Arial`; ['HAZARDOUS VOLTAGE.', 'NO USER', 'SERVICEABLE PARTS.', 'DO NOT OPEN.'].forEach((t, i) => g.fillText(t, w * 0.06, h * (0.4 + i * 0.155))); }, { p: [0.42, 0, 0.7315] }));
  ub.position.set(-1.34, 3.72, 0.1); whole.add(ub); still(whole);
  /** the blown case and keyboard, made after the first picture */
  const blow = [() => { blown.add(frame(true)); still(blown); }, () => { const k = keys(true); k.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); kBlown.add(k); }];
  return { room, back: [wm, sw, sky], blow, whole, blown, crt, kb, kWhole, kBlown, lever, screen: sm, crtLight, fanBlades: wf, psuPos: new THREE.Vector3(-1.68, 3.72, 0.95) };
}
