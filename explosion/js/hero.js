// The walking figure: a cel-shaded, inked anime Himal with elbows, knees, a drawn face that changes, and hair that moves.
import * as THREE from 'three';
import { Batch, rbox, cyl, ball, ring, toonV, ease, clamp, mix, rng, v3 } from './wkit.js';

// ---------- look: two flat tones, a light edge, an ink line ----------
const two = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 120, 120, 120, 255, 255, 255, 255, 255, 255, 255, 255, 255]), 4, 1); two.minFilter = two.magFilter = THREE.NearestFilter; two.needsUpdate = true; two.userData.shared = true;
const cel = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: two, side: THREE.DoubleSide }); cel.userData.shared = true;
cel.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rim = 1. - abs(dot(normalize(vViewPosition), normal)); outgoingLight += diffuseColor.rgb * step(.74, rim) * step(0., normal.y + .25) * .38;\n#include <opaque_fragment>'); };
const ink = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); float w = clamp(-p.z * .0019, .004, .02); p.xyz += normalize(normalMatrix * normal) * w; gl_Position = projectionMatrix * p; }', fragmentShader: 'void main(){ gl_FragColor = vec4(.045, .022, .035, 1.); }' }); ink.userData.shared = true;
const inked = (batch) => { const m = batch.build({ material: cel, receive: false, ink: false }); m.add(new THREE.Mesh(m.geometry, ink)); return m; };

/** a smooth body part through rings [y, half width, half depth, x, z] */
function loft(rings, seg = 18) {
  const P = []; const I = []; const n = rings.length; for (const [y, a, b, x = 0, z = 0] of rings) for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2; P.push(x + Math.sin(t) * a, y, z + Math.cos(t) * b); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i; const b = j * seg + (i + 1) % seg; I.push(a, b, b + seg, a, b + seg, a + seg); }
  for (const j of [0, n - 1]) { const c = P.length / 3; const [y, , , x = 0, z = 0] = rings[j]; P.push(x, y, z); for (let i = 0; i < seg; i++) { const a = j * seg + i; const b = j * seg + (i + 1) % seg; if (j) I.push(a, b, c); else I.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------- the head ----------
const RX = 0.2; const RY = 0.232; const RZ = 0.205;
/** pulls a ball into an anime head: round skull, narrow jaw, small chin set forward */
function shape(g, k = 1) {
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i); let y = p.getY(i); let z = p.getZ(i); const t = Math.max(0, -y); x *= 1 - 0.4 * Math.pow(t, 1.7); if (z < 0) z *= 1 - 0.55 * t * t; else z = z * (0.95 - 0.12 * t) + 0.2 * Math.pow(t, 2.4); p.setXYZ(i, x * RX * k, y * RY * k * (y < 0 ? 1.04 : 1), z * RZ * k); } return g; // the ball's own normals stay, so the shade on the face is one clean curve
}
const FW = 0.36; const FT = 0.14; const CELL = 384; const FACES = ['open', 'half', 'shut', 'happy', 'bold', 'wow', 'cold', 'smile'];
/** draws one expression. Pixels: 384 across 0.36 m */
function drawFace(g, kind, night) {
  const S = CELL / 512; g.save(); g.scale(S, S); g.lineCap = 'round'; g.lineJoin = 'round'; const line = '#1c0f12'; const wide = kind === 'wow' ? 1.12 : kind === 'half' ? 0.5 : kind === 'bold' ? 0.84 : 1;
  for (const s of [-1, 1]) {
    g.save(); g.translate(256 + s * 112, 246); g.scale(s, 1); // drawn once, outer corner to the right
    if (kind === 'shut' || kind === 'happy' || kind === 'smile') { g.strokeStyle = line; g.lineWidth = 15; g.beginPath(); if (kind === 'shut') { g.moveTo(-50, 8); g.quadraticCurveTo(0, 34, 54, 6); } else { g.moveTo(-52, 22); g.quadraticCurveTo(0, -44, 56, 22); } g.stroke(); } else if (kind === 'cold') { g.strokeStyle = line; g.lineWidth = 15; g.beginPath(); g.moveTo(46, -30); g.lineTo(-40, 2); g.lineTo(46, 32); g.stroke(); } else {
      const H = 54 * wide; const eye = new Path2D(); eye.moveTo(-52, H * 0.12); eye.quadraticCurveTo(-34, -H * 0.95, 14, -H); eye.quadraticCurveTo(50, -H * 0.86, 60, -H * 0.2); eye.quadraticCurveTo(50, H * 0.86, 6, H * 0.94); eye.quadraticCurveTo(-36, H * 0.86, -52, H * 0.12); g.fillStyle = '#fffaf5'; g.fill(eye); g.save(); g.clip(eye);
      const r = (kind === 'wow' ? 27 : 37) * (night ? 0.8 : 1); const q = g.createLinearGradient(0, -50, 0, 50); const I = night ? ['#6b3315', '#a55a2a', '#f0a868'] : ['#1d0d08', '#5a2c14', '#c0763a']; q.addColorStop(0, I[0]); q.addColorStop(0.5, I[1]); q.addColorStop(1, I[2]); g.fillStyle = q; g.beginPath(); g.ellipse(2, 0, r, r * 1.36, 0, 0, 7); g.fill(); g.strokeStyle = I[0]; g.lineWidth = 7; g.stroke(); g.fillStyle = '#140805'; g.beginPath(); g.ellipse(2, 0, r * 0.42, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = `rgba(60,25,30,${night ? 0 : 0.32})`; g.fillRect(-70, -H - 4, 140, H * 0.5); g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(2 - s * 15, -20 * wide, 13, 15 * wide, 0, 0, 7); g.fill(); g.beginPath(); g.arc(2 + s * 14, 20 * wide, 6.5, 0, 7); g.fill();
      g.fillStyle = line; g.beginPath(); g.moveTo(-58, H * 0.16); g.quadraticCurveTo(-38, -H * 1.1, 14, -H * 1.16); g.quadraticCurveTo(58, -H * 1.0, 76, -H * 0.42); g.lineTo(60, -H * 0.12); g.quadraticCurveTo(44, -H * 0.76, 12, -H * 0.8); g.quadraticCurveTo(-30, -H * 0.72, -58, H * 0.16); g.fill(); g.strokeStyle = line; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, H * 0.98); g.quadraticCurveTo(20, H * 1.04, 46, H * 0.6); g.stroke();
    }
    // brow: thick inside, thin outside
    const [a, b, up] = { bold: [14, -16, 6], wow: [-26, -34, 0], cold: [-14, 10, 0], happy: [-14, -14, 0], smile: [-8, -8, 0] }[kind] || [0, -10, 0]; g.fillStyle = '#20120f'; g.beginPath(); g.moveTo(-58, -84 + a + up); g.quadraticCurveTo(4, -112 + (a + b) / 2, 74, -82 + b); g.quadraticCurveTo(6, -92 + (a + b) / 2, -54, -66 + a + up); g.closePath(); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(150,80,60,.75)'; g.lineWidth = 7; g.beginPath(); g.moveTo(262, 318); g.lineTo(252, 330); g.stroke(); // nose
  if (kind === 'happy' || kind === 'cold') { g.fillStyle = 'rgba(235,110,90,.32)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 132, 316, 34, 16, 0, 0, 7); g.fill(); } }
  g.strokeStyle = '#4a1c1a'; g.lineWidth = 9; g.beginPath();
  if (kind === 'happy' || kind === 'wow') { if (kind === 'happy') { g.moveTo(206, 366); g.quadraticCurveTo(256, 380, 306, 366); g.quadraticCurveTo(296, 428, 256, 428); g.quadraticCurveTo(216, 428, 206, 366); } else g.ellipse(256, 392, 20, 28, 0, 0, 7); g.closePath(); g.fillStyle = '#7e2424'; g.fill(); g.stroke(); if (kind === 'happy') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(216, 373); g.quadraticCurveTo(256, 384, 296, 373); g.lineTo(290, 388); g.quadraticCurveTo(256, 396, 222, 388); g.fill(); } } else if (kind === 'cold') { g.moveTo(210, 392); for (let i = 1; i <= 6; i++) g.lineTo(210 + i * 15, 392 + (i % 2 ? -10 : 8)); g.stroke(); } else if (kind === 'bold') { g.moveTo(220, 392); g.quadraticCurveTo(262, 396, 298, 380); g.stroke(); } else { g.moveTo(222, 386); g.quadraticCurveTo(256, 402, 292, 384); g.stroke(); }
  g.restore();
}
const atlases = {};
/** night: clearer eyes for the dark, inked Nepal page */
function faces(night) { if (atlases[night]) return atlases[night]; const c = document.createElement('canvas'); c.width = CELL * 4; c.height = CELL * 2; const g = c.getContext('2d'); FACES.forEach((k, i) => { g.save(); g.translate((i % 4) * CELL, Math.floor(i / 4) * CELL); g.beginPath(); g.rect(4, 4, CELL - 8, CELL - 8); g.clip(); drawFace(g, k, night); g.restore(); }); const atlas = atlases[night] = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; atlas.userData.shared = true; return atlas; }

const at = (a, e, k) => v3(Math.sin(a) * Math.cos(e) * RX * k, Math.sin(e) * RY * k, Math.cos(a) * Math.cos(e) * RZ * k);
/** one lock of hair: a flat, curved, pointed blade from p0 over p1 to p2 */
function lock(p0, p1, p2, w, th = 0.4) {
  const N = 7; const M = 6; const P = []; const I = []; const c = v3(); const T = v3(); const O = v3(); const S = v3(); const q = v3();
  for (let j = 0; j <= N; j++) { const t = j / N; const u = 1 - t; c.set(0, 0, 0).addScaledVector(p0, u * u).addScaledVector(p1, 2 * u * t).addScaledVector(p2, t * t); T.copy(p1).sub(p0).multiplyScalar(u).addScaledVector(q.copy(p2).sub(p1), t).normalize(); O.copy(c).normalize(); S.crossVectors(T, O).normalize(); O.crossVectors(S, T).normalize(); const r = w * Math.pow(1 - Math.pow(t, 1.9), 0.8) * (0.72 + 0.6 * Math.min(1, t * 2.4)) + 0.0006; for (let i = 0; i < M; i++) { const a = (i / M) * Math.PI * 2; q.copy(c).addScaledVector(S, Math.cos(a) * r).addScaledVector(O, Math.sin(a) * r * th); P.push(q.x, q.y, q.z); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * M + i; const b = j * M + (i + 1) % M; I.push(a, b, b + M, a, b + M, a + M); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function hairParts(c) {
  const dark = new THREE.Color(c.hair); const lit = dark.clone().lerp(new THREE.Color(0xc98a5c), 0.34); const r = rng(11);
  const tone = (x, y, z) => { const a = Math.atan2(x, z); const h = 0.142 + 0.014 * Math.sin(a * 9) + 0.008 * Math.sin(a * 23); return Math.abs(y - h) < 0.017 && z > -0.1 ? lit : dark; }; // the shine: one broken band
  const cap = shape(new THREE.SphereGeometry(1, 36, 26), 1.055).toNonIndexed(); const p = cap.attributes.position; const n = cap.attributes.normal; const P = []; const Q = [];
  for (let i = 0; i < p.count; i += 3) { let y = 0; let z = 0; for (let j = 0; j < 3; j++) { y += p.getY(i + j) / 3; z += p.getZ(i + j) / 3; } if (y < (z > 0.02 ? 0.11 : z > -0.05 ? 0.03 : -0.13)) continue; for (let j = 0; j < 3; j++) { P.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); Q.push(n.getX(i + j), n.getY(i + j), n.getZ(i + j)); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
  const still = new Batch().add(cg, { c: tone }); const loose = new Batch(); const add = (b, a0, e0, a1, e1, lift, tip, w) => b.add(lock(at(a0, e0, 1.02), at((a0 + a1) / 2, (e0 + e1) / 2 + 0.12, lift), at(a1, e1, tip), w), { c: tone });
  // fringe, swept to one side, then the pieces in front of the ears
  for (const [a0, a1, e1, w] of [[-0.95, -1.12, 0.1, 0.05], [-0.62, -0.86, 0.2, 0.052], [-0.36, -0.56, 0.13, 0.056], [-0.12, -0.24, 0.24, 0.054], [0.1, 0.1, 0.12, 0.058], [0.34, 0.44, 0.22, 0.054], [0.6, 0.76, 0.12, 0.054], [0.9, 1.06, 0.14, 0.05]]) add(loose, a0 * 0.8, 1.0, a1, e1, 1.24, 1.13, w);
  for (const s of [-1, 1]) { add(still, s * 1.15, 0.75, s * 1.27, -0.2, 1.15, 1.09, 0.045); add(still, s * 1.45, 0.7, s * 1.5, -0.02, 1.15, 1.1, 0.05); }
  // crown: pointed tufts that stand up and back
  for (const [a0, e0, a1, e1, tip, w] of [[-0.5, 1.15, -0.95, 0.78, 1.3, 0.062], [0.5, 1.15, 0.95, 0.76, 1.32, 0.062], [0.1, 1.25, 0.25, 0.95, 1.33, 0.066], [-1.4, 1.1, -1.65, 0.66, 1.33, 0.064], [1.4, 1.1, 1.65, 0.62, 1.32, 0.064], [-2.2, 1.15, -2.35, 0.8, 1.38, 0.066], [2.2, 1.15, 2.35, 0.78, 1.38, 0.066], [3.1, 1.2, 3.14, 0.92, 1.42, 0.07]]) add(loose, a0, e0, a1, e1, 1.24, tip, w);
  // back: layers down to the neck
  for (const [e0, e1, tip] of [[0.7, 0.12, 1.24], [0.2, -0.32, 1.17], [-0.15, -0.72, 1.1]]) for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.44 + r.range(-0.07, 0.07); add(still, a, e0, a + r.range(-0.12, 0.12), e1 + r.range(-0.08, 0.08), 1.15, tip, 0.056); }
  return { still: inked(still), loose: inked(loose) };
}

/** Himal. look: { top, trousers, shoes, skin, hair, pack (true: a backpack), coat (true: a winter coat) } */
export function himal(look = {}) {
  const c = { skin: 0xecc09a, hair: 0x2b1b16, top: 0x2f5fa8, trousers: 0x2b2f3a, shoes: 0xf2f2ee, trim: 0xf4f1ea, ...look }; const group = new THREE.Group(); const body = new THREE.Group(); group.add(body); const deep = new THREE.Color(c.top).multiplyScalar(0.72);
  const pelvis = inked(new Batch().add(loft([[0.77, 0.1, 0.09], [0.81, 0.148, 0.11], [0.93, 0.142, 0.105]]), { c: c.trousers })); body.add(pelvis); const chest = new THREE.Group(); chest.position.y = 0.9; body.add(chest); const Y = -0.9;
  // hoodie: hem, body, hood lying on the back, laces, pocket
  const b = new Batch(); b.add(loft([[0.87, 0.15, 0.115], [0.885, 0.163, 0.125], [0.925, 0.163, 0.125], [0.94, 0.155, 0.118]]), { p: [0, Y, 0], c: deep }).add(loft([[0.93, 0.158, 0.122], [1.02, 0.166, 0.128], [1.16, 0.172, 0.126], [1.28, 0.186, 0.118], [1.35, 0.17, 0.1], [1.395, 0.105, 0.085], [1.41, 0.07, 0.07]], 22), { p: [0, Y, 0], c: c.top }).add(cyl(0.055, 0.062, 0.14, 12), { p: [0, 1.43 + Y, 0], c: new THREE.Color(c.skin).multiplyScalar(0.86) });
  if (c.coat) b.add(loft([[0.78, 0.2, 0.155], [0.82, 0.215, 0.17], [1.0, 0.21, 0.165], [1.2, 0.215, 0.16], [1.35, 0.185, 0.13], [1.4, 0.1, 0.09]], 22), { p: [0, Y, 0], c: c.top }).add(ring(0.12, 0.055, 8, 20), { p: [0, 1.4 + Y, 0], r: [Math.PI / 2 + 0.12, 0, 0], s: [1, 0.95, 1], c: 0xe8dcc6 }).add(rbox(0.014, 0.5, 0.012, 0.005, 1), { p: [0, 1.06 + Y, 0.168], c: deep });
  else b.add(ring(0.098, 0.036, 8, 22), { p: [0, 1.395 + Y, -0.012], r: [Math.PI / 2 + 0.3, 0, 0], s: [1.1, 1, 1], c: c.top }).add(ball(0.1, 16, 10), { p: [0, 1.345 + Y, -0.115], s: [1.15, 0.95, 0.55], r: [0.25, 0, 0], c: deep }).add(loft([[0.95, 0.105, 0.02], [1.0, 0.11, 0.02], [1.07, 0.075, 0.018]], 12), { p: [0, Y, 0.117], c: deep }).add(cyl(0.007, 0.007, 0.13, 6), { p: [-0.04, 1.29 + Y, 0.126], r: [-0.1, 0, 0.05], c: c.trim }).add(cyl(0.007, 0.007, 0.1, 6), { p: [0.04, 1.3 + Y, 0.125], r: [-0.1, 0, -0.05], c: c.trim });
  chest.add(inked(b)); let pack = null;
  if (c.pack) { const col = c.pack === true ? 0xe0582a : c.pack; const dk = new THREE.Color(col).multiplyScalar(0.7); pack = new THREE.Group(); pack.position.set(0, 1.18 + Y, -0.2); pack.add(inked(new Batch().add(rbox(0.29, 0.37, 0.15, 0.06, 3), { c: col }).add(rbox(0.22, 0.17, 0.07, 0.03, 2), { p: [0, -0.07, -0.085], c: dk }).add(rbox(0.3, 0.025, 0.155, 0.01, 1), { p: [0, 0.075, -0.002], c: dk }))); chest.add(pack); const st = new Batch(); for (const s of [-1, 1]) st.add(ring(0.115, 0.017, 6, 20), { p: [s * 0.11, 1.23 + Y, 0.012], r: [0, Math.PI / 2, 0], s: [1.12, 1.12, 1.5], c: dk }); chest.add(inked(st)); }
  // head
  const head = new THREE.Group(); head.position.y = 1.47 + Y; chest.add(head); const skull = new THREE.Group(); skull.position.set(0, 0.215, 0.012); skull.scale.setScalar(1.1); head.add(skull); const hb = new Batch().add(shape(new THREE.SphereGeometry(1, 36, 28)), { c: c.skin }); for (const s of [-1, 1]) hb.add(ball(0.045, 12, 8), { p: [s * 0.196, -0.035, -0.01], s: [0.45, 1.05, 0.75], r: [0, s * -0.3, s * -0.12], c: c.skin }); const hm = inked(hb); { const g = hm.geometry.clone(); const q = g.attributes.normal; const t = v3(); for (let i = 0; i < q.count; i++) { t.fromBufferAttribute(q, i); if (t.z > -0.1) t.multiplyScalar(0.5).add(v3(0, 0.35, 0.9)).normalize(); q.setXYZ(i, t.x, t.y, t.z); } hm.geometry = g; } skull.add(hm); // the face is lit as one flat piece
  const fg = shape(new THREE.SphereGeometry(1, 30, 26, Math.PI / 2 - 1.1, 2.2, 0.85, 1.85), 1.006); { const p = fg.attributes.position; const uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, clamp(p.getX(i) / FW + 0.5, 0.015, 0.985), clamp(1 - (FT - p.getY(i)) / FW, 0.015, 0.985)); }
  const map = faces(!!c.lit).clone(); map.repeat.set(0.25, 0.5); map.needsUpdate = true; const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); if (c.lit) fm.material.color.setScalar(0.42); skull.add(fm); const hair = hairParts(c); skull.add(hair.still, hair.loose);
  // limbs
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.082, 0.84, 0); leg.add(inked(new Batch().add(loft([[-0.41, 0.058, 0.06], [-0.2, 0.072, 0.076], [-0.03, 0.082, 0.088], [0.03, 0.06, 0.07]], 14), { c: c.trousers }))); const shin = new THREE.Group(); shin.position.y = -0.4; leg.add(shin);
    shin.add(inked(new Batch().add(loft([[-0.355, 0.056, 0.058], [-0.33, 0.06, 0.062], [-0.15, 0.056, 0.06], [0.0, 0.058, 0.06], [0.03, 0.045, 0.045]], 14), { c: c.trousers }).add(rbox(0.105, 0.085, 0.235, 0.04, 3), { p: [0, -0.385, 0.045], c: c.shoes }).add(rbox(0.115, 0.03, 0.255, 0.012, 2), { p: [0, -0.425, 0.047], c: c.sole ?? 0xd9dde2 }).add(rbox(0.108, 0.03, 0.05, 0.01, 1), { p: [0, -0.372, 0.02], c: c.top })));
    const arm = new THREE.Group(); arm.position.set(s * 0.195, 1.335 + Y, 0); arm.add(inked(new Batch().add(loft([[-0.255, 0.05, 0.052], [-0.13, 0.056, 0.058], [-0.02, 0.064, 0.066], [0.045, 0.038, 0.04]], 14), { r: [0, 0, s * 0.06], c: c.top }))); const fore = new THREE.Group(); fore.position.set(s * 0.015, -0.25, 0); arm.add(fore);
    const hand = new Batch().add(loft([[-0.215, 0.044, 0.046], [-0.19, 0.052, 0.054], [-0.1, 0.05, 0.052], [0.0, 0.05, 0.052], [0.03, 0.036, 0.036]], 14), { c: c.top }).add(loft([[-0.24, 0.04, 0.042], [-0.205, 0.045, 0.047]], 14), { c: deep }).add(ball(0.043, 12, 8), { p: [0, -0.272, 0.004], s: [0.72, 1.12, 1], c: c.skin }).add(ball(0.018, 8, 6), { p: [s * -0.012, -0.262, 0.044], s: [0.8, 1.5, 0.8], r: [-0.3, 0, 0], c: c.skin }); fore.add(inked(hand)); body.add(leg); chest.add(arm); limbs.push({ s, leg, shin, arm, fore });
  }
  let shown = ''; let mood = ''; let moodT = 0; let blink = 2; let glance = 0; let glanceT = 3; let sway = 0; let swayV = 0; let sq = 0; let sqV = 0; let was = 0; let air = 0; let airY = 0; let waveT = 0; let step = 0; let dash = 0; let beat = 0;
  const show = (k) => { if (k === shown) return; shown = k; const i = FACES.indexOf(k); map.offset.set((i % 4) / 4, i < 4 ? 0.5 : 0); }; show('open');
  /** one leg cycle: the knee folds while the leg swings forward */
  const stride = (k, d = 0) => { for (const l of limbs) { const p = me.ph + (l.s > 0 ? 0 : Math.PI); l.leg.rotation.x = -(Math.sin(p) * (0.78 + d * 0.3) + 0.16) * k; l.shin.rotation.x = (0.22 + Math.max(0, Math.cos(p - 0.35)) * (1.25 + d * 0.5)) * k + 0.02; } };
  const me = { group, body, chest, head, skull, limbs, pos: group.position, face: Math.PI, turn: Math.PI, ph: 0, k: 0, idle: 0, arms: null, elbow: null, held: false, onStep: null, onLand: null, stride,
    get dash() { return dash; }, get airborne() { return air > 0; },
    /** shows an expression for a while: open, half, shut, happy, bold, wow, cold, smile */
    feel(k, t = 1.2) { mood = k; moodT = t; }, squash(v = 3) { sqV -= v; }, wave(t = 1.8) { waveT = t; mood = 'happy'; moodT = t; },
    /** drops in from above and lands in a crouch */
    drop(h = 3.2) { airY = h; air = 0.0001; mood = 'bold'; moodT = 1.3; }, stopWave() { if (waveT > 0) { waveT = 0; moodT = 0; } },
    /** arms: set me.arms = [leftX, rightX] in radians to pose them, null to let them swing. held: something else moves the arms */
    update(dt, speed) {
      me.k += ((speed > 0 ? 1 : 0) - me.k) * ease(dt, 10); dash += (clamp((speed - 7) / 2) - dash) * ease(dt, 8); me.ph += dt * (speed > 0 ? 4 + speed * 1.45 : 0); me.idle += dt; let d = me.face - me.turn; d = Math.atan2(Math.sin(d), Math.cos(d)); const turnBy = d * ease(dt, 11); me.turn += turnBy; group.rotation.y = me.turn; const k = me.k; const w = Math.sin(me.ph);
      // springs: a squash when he starts, stops and lands; hair that arrives a moment late
      const acc = speed - was; was = speed; if (Math.abs(acc) > 2.5) sqV -= Math.min(3, Math.abs(acc) * 0.45); sqV += (-sq * 260 - sqV * 15) * dt; sq = clamp(sq + sqV * dt, -0.3, 0.2); const pull = -k * (0.1 + dash * 0.12) + Math.sin(me.ph * 2) * 0.035 * k + clamp(-airY * 0.05, -0.2, 0); swayV += ((pull - sway) * 150 - swayV * 9) * dt; sway += swayV * dt; hair.loose.rotation.set(sway, 0, clamp(-turnBy * 2.2, -0.12, 0.12) + Math.sin(me.idle * 1.9) * 0.008);
      let y = Math.abs(Math.cos(me.ph)) * 0.075 * k; let crouch = 0; if (air > 0) { air += dt; const T = 0.42; if (airY > 0) { const h0 = me.h0 ??= airY; const u = air / T; airY = h0 * (1 - u * u); if (u >= 1) { airY = 0; me.h0 = undefined; sqV -= 5; if (me.onLand) me.onLand(); air = 1; } y = Math.max(0, airY); } else { crouch = 1 - clamp((air - 1.28) / 0.38); crouch = crouch * crouch * (3 - 2 * crouch); if (speed > 0) crouch *= 0.3; if (air > 1.7) air = 0; } }
      stride(k, dash); if (crouch > 0.01) { for (const l of limbs) { const f = l.s > 0 ? 1 : 0; l.leg.rotation.x = mix(l.leg.rotation.x, f ? -1.75 : -0.35, crouch); l.shin.rotation.x = mix(l.shin.rotation.x, f ? 1.85 : 1.75, crouch); } y -= crouch * 0.42; } else if (airY > 0) for (const l of limbs) { l.leg.rotation.x = l.s > 0 ? -1.1 : 0.2; l.shin.rotation.x = l.s > 0 ? 1.5 : 0.9; }
      const br = Math.sin(me.idle * 2.1); body.position.y = y + sq * 0.12; body.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5); body.rotation.x = k * (0.1 + dash * 0.34) + crouch * 0.3; chest.rotation.set(crouch * 0.35, w * 0.17 * k * (1 - dash * 0.6), Math.sin(me.ph) * 0.03 * k); chest.scale.set(1, 1 + br * 0.006 * (1 - k), 1 + br * 0.012 * (1 - k)); pelvis.rotation.y = -w * 0.14 * k; if (pack) { pack.position.y = 1.18 - 0.9 + Math.sin(me.ph * 2 - 0.9) * 0.014 * k; pack.rotation.x = Math.sin(me.ph * 2 - 0.6) * 0.05 * k; }
      if (!me.held) for (const l of limbs) { const p = me.ph + (l.s > 0 ? 0 : Math.PI); let a = Math.sin(p) * 0.85 * k; let e = -0.16 - 1.35 * k; a = mix(a, 1.05 + Math.sin(me.idle * 26 + l.s) * 0.04, dash); e = mix(e, -0.12, dash); if (airY > 0) { a = -2.5; e = -0.3; } if (crouch > 0.01) { a = mix(a, l.s > 0 ? -0.7 : 1.1, crouch); e = mix(e, l.s > 0 ? -0.2 : -0.1, crouch); } let f = 22; if (me.arms) { a = me.arms[l.s < 0 ? 0 : 1]; e = me.elbow ?? -0.2; f = 14; } else if (waveT > 0 && l.s < 0) { a = -2.75; e = -0.25; f = 12; } const q = ease(dt, f); l.arm.rotation.x += (a - l.arm.rotation.x) * q; l.fore.rotation.x += (e - l.fore.rotation.x) * q; l.fore.rotation.z += ((waveT > 0 && l.s < 0 ? Math.sin(me.idle * 13) * 0.45 : 0) - l.fore.rotation.z) * ease(dt, 20); }
      // head: steady while the body bobs, looks round when he waits
      glanceT -= dt; if (glanceT < 0) { glance = k > 0.3 || glance ? 0 : (Math.random() - 0.5) * 1.1; glanceT = glance ? 0.9 + Math.random() : 2 + Math.random() * 3; } if (waveT > 0) { waveT -= dt; } head.rotation.y += ((waveT > 0 ? 0 : glance * (1 - k)) + clamp(d, -0.6, 0.6) * 0.6 - w * 0.12 * k - head.rotation.y) * ease(dt, 9); head.rotation.x = -k * (0.06 + dash * 0.26) - crouch * 0.35 + br * 0.012; head.rotation.z = waveT > 0 ? Math.sin(me.idle * 6.5) * 0.07 : 0;
      moodT -= dt; blink -= dt; if (blink < -0.16) blink = 1.6 + Math.random() * 3.4; let f = moodT > 0 ? mood : dash > 0.4 ? 'bold' : 'open'; if (blink < 0 && (f === 'open' || f === 'bold')) f = blink < -0.11 || blink > -0.04 ? 'half' : 'shut'; show(f);
      step = Math.floor(me.ph / Math.PI + 0.5); if (step !== beat) { beat = step; if (k > 0.5 && airY <= 0 && me.onStep) me.onStep(dash); }
    } };
  me.dispose = () => map.dispose(); return me;
}
