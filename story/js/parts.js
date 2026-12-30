// Every PC part, modelled in code. Units: 1 = about 10 cm.
import * as THREE from 'three';
import { flatGeo, Part, M, mat, glassMat, rbox, box, cyl, lathe, extrude, poly, circleHole, wire, sheet, fold, foldNeg, heatTint, decal, canvas, tex, rng } from './kit.js';

const PI = Math.PI;
const MONO = '600 {}px "JetBrains Mono", Consolas, monospace';
const mono = (px) => MONO.replace('{}', px);

// ---------- circuit board textures ----------
/** draws the same layout twice: once in colour, once as roughness/metalness */
export function pcbTexture(w, h, seed, o = {}) {
  const pal = o.brown
    ? { mask: '#5b3f22', trace: '#6f4d29', pad: '#c9c3b6', silk: '#e9dcc0', hole: '#120b06' }
    : { mask: '#1d3a22', trace: '#2d5530', pad: '#d9c48c', silk: '#dfe5d8', hole: '#070b07' };
  const surf = { mask: 'rgb(0,96,20)', trace: 'rgb(0,72,60)', pad: 'rgb(0,60,255)', silk: 'rgb(0,170,0)', hole: 'rgb(0,230,0)' };
  const paint = (p) => {
    const [c, g] = canvas(w, h); const r = rng(seed); const u = Math.min(w, h) / 512;
    g.fillStyle = p.mask; g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // copper pours
    for (let i = 0; i < 7; i++) {
      g.fillStyle = p.trace; g.globalAlpha = 0.45;
      g.beginPath(); const x = r() * w; const y = r() * h; const a = r.range(40, 130) * u; const b = r.range(30, 100) * u;
      g.moveTo(x, y); g.lineTo(x + a, y); g.lineTo(x + a + 20 * u, y + 20 * u); g.lineTo(x + a + 20 * u, y + b); g.lineTo(x, y + b); g.fill();
    }
    g.globalAlpha = 1;
    // trace bundles, 45 degree routing
    for (let n = 0; n < (o.traces || 46); n++) {
      const cnt = r.int(2, 9); const gap = r.range(6, 9) * u; let x = r() * w; let y = r() * h; const dirs = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [0, -1], [0.7071, -0.7071]];
      let d = r.int(0, dirs.length - 1); const pts = [[x, y]];
      for (let s = 0; s < r.int(2, 5); s++) { const l = r.range(30, 170) * u; x += dirs[d][0] * l; y += dirs[d][1] * l; pts.push([x, y]); d = (d + r.pick([1, 6])) % dirs.length; }
      const nx = -(pts[1][1] - pts[0][1]); const ny = pts[1][0] - pts[0][0]; const nl = Math.hypot(nx, ny);
      for (let k = 0; k < cnt; k++) {
        const ox = (nx / nl) * k * gap; const oy = (ny / nl) * k * gap;
        g.strokeStyle = p.trace; g.lineWidth = 2.6 * u; g.beginPath();
        pts.forEach(([a, b], i) => (i ? g.lineTo(a + ox, b + oy) : g.moveTo(a + ox, b + oy))); g.stroke();
        for (const e of [pts[0], pts[pts.length - 1]]) {
          g.fillStyle = p.pad; g.beginPath(); g.arc(e[0] + ox, e[1] + oy, 3.6 * u, 0, 7); g.fill();
          g.fillStyle = p.hole; g.beginPath(); g.arc(e[0] + ox, e[1] + oy, 1.7 * u, 0, 7); g.fill();
        }
      }
    }
    // small parts: solder pads with silkscreen outlines and names
    for (let n = 0; n < (o.pads || 70); n++) {
      const x = r() * w; const y = r() * h; const v = r() < 0.5; const a = 8 * u; const s = 13 * u;
      g.fillStyle = p.pad; if (v) { g.fillRect(x, y, a, 10 * u); g.fillRect(x, y + s, a, 10 * u); } else { g.fillRect(x, y, 10 * u, a); g.fillRect(x + s, y, 10 * u, a); }
      g.strokeStyle = p.silk; g.lineWidth = 1.2 * u; g.strokeRect(x - 3 * u, y - 3 * u, (v ? 14 : 29) * u, (v ? 29 : 14) * u);
      if (r() < 0.55) { g.fillStyle = p.silk; g.font = mono(Math.round(9 * u)); g.fillText(r.pick(['R', 'C', 'C', 'L', 'D', 'Q']) + r.int(1, 99), x + 16 * u, y - 5 * u); }
    }
    if (o.draw) o.draw(g, w, h, p);
    return c;
  };
  const surfTex = tex(paint(surf), false);
  return { map: tex(paint(pal)), roughnessMap: surfTex, metalnessMap: surfTex };
}
let boardMats;
export function boards() {
  if (boardMats) return boardMats;
  const mk = (t, g) => mat({ ...t, roughness: 1, metalness: 1 }, g);
  boardMats = {
    main: mk(pcbTexture(2048, 2048, 11, { traces: 120, pads: 200 }), [0.5, 0.3, 0.0012, 0.3]),
    psu: mk(pcbTexture(1024, 768, 23, { brown: true, traces: 24, pads: 46 }), [0.7, 0.35, 0.0016, 0.5]),
    small: mk(pcbTexture(1024, 512, 31, { traces: 34, pads: 60 }), [0.8, 0.3, 0.001, 0.12]),
  };
  return boardMats;
}
/** a board from an outline, with planar uv so the printed layout lands on the big faces */
export function boardGeo(pts, th, W, H, holes = [], bevel = 0.004) {
  const s = poly(pts); s.holes.push(...holes);
  const g = flatGeo(extrude(s, th, bevel, 12, 1)); const p = g.attributes.position; const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  return g;
}

// ---------- small components, added into a part ----------
export function addCap(P, x, y, z, o = {}) {
  const r = o.r || 0.07; const h = o.h || 0.2; const c = o.c ?? 0x15161c; const rot = o.rot || [PI / 2, 0, 0];
  const at = (dy) => { const v = new THREE.Vector3(0, dy, 0).applyEuler(new THREE.Euler(...rot)); return [x + v.x, y + v.y, z + v.z]; };
  P.add(M.gloss, lathe([[0, 0], [r * 0.9, 0], [r, h * 0.02], [r, h * 0.08], [r * 0.93, h * 0.12], [r * 0.93, h * 0.15], [r, h * 0.19], [r, h * 0.97], [r * 0.95, h], [r * 0.82, h]], o.seg || 24), { p: at(0), r: rot, c });
  P.add(M.alu, lathe([[r * 0.84, h * 0.995], [r * 0.8, h * 0.985], [0, h * (o.bulge ? 1.045 : 0.985)]], o.seg || 24), { p: at(0), r: rot });
  // vent score lines on the top, minus stripe on the side
  const e = new THREE.Euler(...rot);
  for (const a of [0.78, -0.78]) {
    const q = new THREE.Quaternion().setFromEuler(e).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a));
    const f = new THREE.Euler().setFromQuaternion(q);
    P.add(M.ferrite, box(r * 1.25, r * 0.05, r * 0.09), { p: at(h * (o.bulge ? 1.03 : 0.99)), r: [f.x, f.y, f.z] });
  }
  P.add(M.gloss, new THREE.CylinderGeometry(r * 1.012, r * 1.012, h * 0.76, 6, 1, true, 0.2, 0.62), { p: at(h * 0.58), r: rot, c: 0xb9b2a4 });
}
export function chipLabel(lines, w, h, o = {}) {
  return decal(w, h, o.px || 420, (g, W, H) => {
    g.fillStyle = 'rgba(205,205,198,.78)'; g.textAlign = 'center';
    lines.forEach((l, i) => { g.font = mono(Math.round(H * (o.size || 0.2))); g.fillText(l, W / 2, H * (0.36 + i * 0.26)); });
    g.beginPath(); g.arc(W * 0.1, H * 0.86, H * 0.05, 0, 7); g.lineWidth = H * 0.018; g.strokeStyle = 'rgba(205,205,198,.4)'; g.stroke();
  }, o);
}
/** quad flat pack with gull-wing legs */
export function addQFP(P, x, y, z, s, lines, legs = 18) {
  P.add(M.plastic, rbox(s, s, 0.075, 0.014, 2), { p: [x, y, z + 0.055], c: 0x131314 });
  const n = legs; const pitch = (s * 0.9) / n; const lw = pitch * 0.45;
  const leg = extrude(poly([[0, 0.05], [0.028, 0.05], [0.05, 0.006], [0.085, 0.006], [0.085, 0], [0.044, 0], [0.024, 0.043], [0, 0.043]]), lw, 0, 1);
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * pitch; const a = (side * PI) / 2;
    const px = Math.cos(a) * s * 0.5 - Math.sin(a) * t; const py = Math.sin(a) * s * 0.5 + Math.cos(a) * t;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI / 2));
    const e = new THREE.Euler().setFromQuaternion(q);
    P.add(M.steelClean, leg, { p: [x + px, y + py, z], r: [e.x, e.y, e.z] });
  }
  if (lines) P.mesh(chipLabel(lines, s * 0.86, s * 0.86, { p: [x, y, z + 0.0945], size: 0.13 }));
}
export function dipGeos(P, x, y, z, w, d, rz = 0) {
  const ca = Math.cos(rz); const sa = Math.sin(rz); const at = (a, b, c) => [x + a * ca - b * sa, y + a * sa + b * ca, z + c];
  P.add(M.plastic, rbox(w, d, 0.09, 0.016, 2), { p: at(0, 0, 0.09), r: [0, 0, rz], c: 0x161616 });
  P.add(M.ferrite, cyl(0.022, 0.022, 0.004, 14), { p: at(-w / 2 + 0.04, 0, 0.1345), r: [PI / 2, 0, 0] });
  const n = Math.max(3, Math.round(w / 0.062));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const lx = (i - (n - 1) / 2) * 0.06;
    P.add(M.steelClean, box(0.032, 0.03, 0.012), { p: at(lx, s * (d / 2 + 0.012), 0.1), r: [0, 0, rz] });
    P.add(M.steelClean, box(0.026, 0.01, 0.13), { p: at(lx, s * (d / 2 + 0.028), 0.045), r: [0, 0, rz] });
  }
}
export function addSMD(P, x, y, z, v, kind = 0) {
  const c = kind ? 0x1a1a1c : 0x9a7a58; const w = 0.05; const l = 0.075;
  P.add(M.plastic, rbox(v ? w : l * 0.6, v ? l * 0.6 : w, 0.032, 0.004, 1), { p: [x, y, z + 0.016], c });
  for (const s of [-1, 1]) P.add(M.steelClean, rbox(v ? w * 1.02 : l * 0.24, v ? l * 0.24 : w * 1.02, 0.034, 0.005, 1), { p: [x + (v ? 0 : s * l * 0.42), y + (v ? s * l * 0.42 : 0), z + 0.017] });
}
export function torusCoil(P, o) {
  const { R = 0.2, r = 0.075, turns = 26, wr = 0.017, p = [0, 0, 0], q = [0, 0, 0], core = 0x3b5a35, cover = 0.9 } = o;
  P.add(M.gloss, new THREE.TorusGeometry(R, r, 14, 48), { p, r: q, c: core });
  const pts = []; const N = turns * 12;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * PI * 2 * cover + 0.3; const b = (i / N) * turns * PI * 2; const rr = r + wr;
    pts.push(new THREE.Vector3(Math.cos(a) * (R + Math.cos(b) * rr), Math.sin(a) * (R + Math.cos(b) * rr), Math.sin(b) * rr));
  }
  const s = pts[0].clone(); const e = pts[N].clone();
  pts.unshift(s.clone().multiplyScalar(1.35).add(new THREE.Vector3(0.02, -0.08, -0.12))); pts.push(e.clone().multiplyScalar(1.3).add(new THREE.Vector3(0, -0.12, -0.16)));
  P.add(M.copper, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 1.4 | 0, wr, 6), { p, r: q });
}
function addTransformer(P, x, y, z, s = 1) {
  const at = (a, b, c) => [x + a * s, y + b * s, z + c * s];
  // core of stacked steel sheets, held by a bent bracket with screwed-down ears
  for (let i = 0; i < 13; i++) { const j = ((i * 7) % 5 - 2) * 0.0022; const ol = poly([[-0.26, -0.21], [0.26, -0.21], [0.26, 0.21], [-0.26, 0.21]]); ol.holes.push(new THREE.Path([[-0.14, -0.14], [-0.14, 0.14], [0.14, 0.14], [0.14, -0.14]].map((q) => new THREE.Vector2(...q)))); P.add(i % 2 ? M.steel : M.steelOld, extrude(ol, 0.0215, 0.003, 1, 1), { p: at(j, -j, 0.05 + i * 0.025), s }); }
  for (const k of [-1, 1]) { P.add(M.steelClean, sheet({ w: 0.9, h: 0.2, nx: 40, ny: 8, t: 0.012, hole: (u, v) => Math.hypot((Math.abs(u - 0.5) - 0.44) * 0.9, (v - 0.5) * 0.2) < 0.022, deform: (q) => foldNeg(fold(q, 0.27, PI / 2, 0.02), -0.27, PI / 2, 0.02).map((c, n) => (n === 2 ? c - 0.012 : c)) }), { p: at(0, k * 0.218, 0.2), r: [k * PI / 2, 0, 0], s: s * 0.98 }); P.add(M.ferrite, cyl(0.02, 0.02, 0.5, 6), { p: at(k * 0.2, 0.175, 0.2), r: [PI / 2, 0, 0], s }); }
  P.add(M.gloss, rbox(0.27 * s, 0.31 * s, 0.4 * s, 0.05 * s, 3), { p: at(0, 0, 0.21), c: 0xe0a51c });
  for (const k of [0.06, 0.2, 0.34]) P.add(M.gloss, rbox(0.279 * s, 0.319 * s, 0.028 * s, 0.012 * s, 1), { p: at(0, 0, k), c: 0xb87d10 });
  for (let i = 0; i < 9; i++) P.add(M.copper, new THREE.TorusGeometry(0.16 * s, 0.012 * s, 6, 20), { p: at(0, 0, 0.405 + (i % 2) * 0.004), s: [0.34 + i * 0.05, 0.42 + i * 0.055, 1] });
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) P.add(M.steelClean, cyl(0.012 * s, 0.012 * s, 0.14 * s, 6), { p: at((i - 2) * 0.06, k * 0.17, -0.02), r: [PI / 2, 0, 0] });
}
export function finBlock(w, h, d, fins, base = 0.06, th = 0.022, slope = 0) {
  const pts = [[-w / 2, 0]]; const pitch = (w - th) / (fins - 1);
  for (let i = 0; i < fins; i++) { const x = -w / 2 + i * pitch; const top = h - slope * Math.abs(i / (fins - 1) - 0.5) * 2; pts.push([x, top], [x + th, top]); if (i < fins - 1) pts.push([x + th, base], [x + pitch, base]); }
  pts.push([w / 2, 0]);
  return extrude(poly(pts), d, 0.004, 1, 1);
}
/** Phillips screw with a real helical thread */
export function screwPart(o = {}) {
  const P = new Part('screw', 'tiny', 2); const m = o.gold ? M.gold : M.steelClean; const L = o.l || 0.17; const r = o.r || 0.034;
  P.add(m, lathe([[0, 0.052], [0.03, 0.05], [0.054, 0.036], [0.064, 0.012], [0.064, 0], [r * 0.8, 0]], 24));
  P.add(m, lathe([[r * 0.8, 0], [r * 0.8, -L], [r * 0.4, -L - 0.02], [0, -L - 0.02]], 14));
  const pts = []; const turns = L / 0.021;
  for (let i = 0; i <= turns * 9; i++) { const a = (i / 9) * PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r * 0.83, -0.014 - (i / (turns * 9)) * (L - 0.012), Math.sin(a) * r * 0.83)); }
  P.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, 0.0085, 4));
  for (const a of [0, PI / 2]) P.add(M.ferrite, box(0.058, 0.012, 0.012), { p: [0, 0.0475, 0], r: [0, a, 0] });
  return P;
}

// ---------- big parts ----------
/** U-shaped half of the power supply shell, blown outwards */
export function psuShell(o = {}) {
  const W = 1.5; const D = 1.4; const H = 0.86; const P = new Part(o.bottom ? 'psuBottom' : 'psuTop', 'metal', 0.6);
  const full = W + H * 2; const f = W / 2; const seed = o.bottom ? 5 : 9; const rr = rng(seed);
  const bx = o.bottom ? 0.25 : -0.12; const by = 0.1;
  const deform = (q) => {
    let p = q.slice();
    const r = Math.hypot(p[0] - bx, p[1] - by); const g = Math.exp(-r * r * 2.6);
    p[2] -= g * (o.bottom ? 0.2 : 0.42); // blown out from the inside
    p[2] += Math.sin(p[0] * 7 + seed) * Math.cos(p[1] * 5.2) * 0.022;
    const tw = p[1] * (o.bottom ? 0.22 : 0.34);
    p = fold(p, f, PI / 2 - (o.bottom ? 0.25 : 0.42) - p[1] * 0.12, 0.045); p = foldNeg(p, -f, PI / 2 - 0.12 + p[1] * 0.2, 0.045);
    const c = Math.cos(tw); const s = Math.sin(tw);
    return [p[0] * c - p[2] * s * 0.35, p[1], p[2] * c + p[0] * s * 0.35];
  };
  const hx = full; const cell = 0.035; const nx = Math.round(full / cell); const ny = Math.round(D / cell);
  const hole = (u, v, i, j) => {
    const x = (u - 0.5) * full; const y = (v - 0.5) * D;
    // side vents: rows of slots
    if (x > f + 0.18 && x < f + 0.68 && Math.abs(y) < 0.5) return i % 2 === 0 && j % 7 !== 0;
    if (x < -f - 0.2 && x > -f - 0.64 && Math.abs(y + 0.1) < 0.4) return i % 2 === 0 && j % 6 !== 0;
    // the tear
    const r = Math.hypot(x - bx, y - by); const a = Math.atan2(y - by, x - bx);
    return r < (o.bottom ? 0.12 : 0.23) * (1 + 0.75 * Math.pow(Math.abs(Math.sin(a * 2.5 + 0.6)), 3) + 0.2 * Math.sin(a * 9));
  };
  const tint = (u, v) => { const r = Math.hypot((u - 0.5) * full - bx, (v - 0.5) * D - by); return heatTint((r - 0.16) / 0.8); };
  P.add(M.steel, sheet({ w: hx, h: D, nx, ny, t: 0.018, hole, deform, jag: 0.02, tint, seed }));
  if (!o.bottom) {
    // the warning label, bent and torn with the metal underneath
    const lab = (lw, lh, ox, oy, draw) => {
      const geo = sheet({ w: lw, h: lh, nx: 22, ny: 14, t: 0, single: true, deform: (q) => deform([q[0] + ox, q[1] + oy, -0.0125]) });
      const g2 = geo; const pos = g2.attributes.position.array; const n = g2.attributes.normal.array; const uv = g2.attributes.uv;
      for (let i = 0; i < n.length; i++) n[i] *= -1;
      for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const a = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = a; const b = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = b; }
      for (let i = 0; i < uv.count; i += 3) { const a = uv.getX(i + 1); const b = uv.getY(i + 1); uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2)); uv.setXY(i + 2, a, b); }
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      g2.deleteAttribute('color');
      P.mesh(decal(lw, lh, 900, draw, { geo: g2, rough: 0.6 }));
    };
    lab(0.62, 0.42, 0.4, -0.42, (g, w, h) => {
      g.fillStyle = '#d8a313'; g.fillRect(0, 0, w, h); g.fillStyle = '#16130c'; g.fillRect(0, 0, w, h * 0.26);
      g.fillStyle = '#d8a313'; g.font = `800 ${h * 0.19}px Archivo, Arial`; g.fillText('WARNING', w * 0.3, h * 0.2);
      g.beginPath(); g.moveTo(w * 0.17, h * 0.03); g.lineTo(w * 0.25, h * 0.22); g.lineTo(w * 0.09, h * 0.22); g.fill();
      g.fillStyle = '#16130c'; g.font = `700 ${h * 0.115}px Archivo, Arial`;
      ['HAZARDOUS VOLTAGE INSIDE.', 'NO USER SERVICEABLE', 'PARTS. DO NOT OPEN.'].forEach((l, i) => g.fillText(l, w * 0.06, h * (0.46 + i * 0.17)));
      g.font = mono(h * 0.09); g.fillText('AC 230V ~ 50Hz', w * 0.06, h * 0.94);
      const r = rr; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(30,20,10,${r() * 0.25})`; g.fillRect(r() * w, r() * h, r() * 9, r() * 2); }
      const k = g.createRadialGradient(0, h, 0, 0, h, w * 0.7); k.addColorStop(0, 'rgba(12,8,5,.95)'); k.addColorStop(0.5, 'rgba(40,22,10,.5)'); k.addColorStop(1, 'rgba(40,22,10,0)'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    });
  }
  return P;
}
export function psuGuts() {
  const P = new Part('psuGuts', 'metal', 1.2); const B = boards(); const r = rng(4); const o = [];
  for (let i = 0; i < 40; i++) { // burnt, bitten outline
    const a = (i / 40) * PI * 2; const c = Math.cos(a); const s = Math.sin(a); const k = 1 / Math.max(Math.abs(c) / 0.66, Math.abs(s) / 0.56);
    const bite = a > 0.2 && a < 1.5 ? r.range(0.55, 0.85) : 1; o.push([c * k * bite, s * k * bite]);
  }
  P.add(B.psu, boardGeo(o, 0.035, 1.4, 1.2));
  const z = 0.018;
  for (const x of [-0.42, 0.02]) {
    P.add(M.alu, finBlock(0.6, 0.2, 0.55, 9, 0.03, 0.014), { p: [x, x < -0.2 ? -0.33 : 0.18, z + 0.3], r: [0, PI / 2 + (x > 0 ? 0.2 : 0), PI / 2], s: [1, 0.7, 1] });
  }
  addCap(P, -0.38, 0.12, z, { r: 0.13, h: 0.42, c: 0x1c2230 }); addCap(P, -0.1, 0.34, z, { r: 0.13, h: 0.42, c: 0x1c2230, bulge: true, rot: [PI / 2 - 0.3, 0.25, 0] });
  addTransformer(P, 0.24, -0.26, z, 0.95);
  torusCoil(P, { R: 0.13, r: 0.05, turns: 20, wr: 0.013, p: [-0.12, -0.36, z + 0.13], q: [0, PI / 2, 0.2], core: 0xb59a2c });
  for (let i = 0; i < 9; i++) addCap(P, r.range(-0.55, 0.5), r.range(-0.48, 0.0), z, { r: r.range(0.035, 0.055), h: r.range(0.12, 0.2), c: r.pick([0x14161c, 0x2a1d3a, 0x1b2a1e]), seg: 14 });
  for (let i = 0; i < 3; i++) { P.add(M.plastic, rbox(0.11, 0.045, 0.16, 0.008), { p: [-0.48 + i * 0.16, -0.24, z + 0.2], c: 0x121212 }); P.add(M.steelClean, box(0.1, 0.012, 0.26), { p: [-0.48 + i * 0.16, -0.265, z + 0.2] }); }
  return P;
}
export function fan(o = {}) {
  const S = o.s || 0.84; const P = new Part('fan', 'plastic', 0.45); const h = S / 2; const col = 0x1a1a1b;
  const sh = new THREE.Shape(); const c = 0.05;
  sh.moveTo(-h + c, -h); sh.lineTo(h - c, -h); sh.quadraticCurveTo(h, -h, h, -h + c); sh.lineTo(h, h - c); sh.quadraticCurveTo(h, h, h - c, h); sh.lineTo(-h + c, h); sh.quadraticCurveTo(-h, h, -h, h - c); sh.lineTo(-h, -h + c); sh.quadraticCurveTo(-h, -h, -h + c, -h);
  sh.holes.push(circleHole(0, 0, h * 0.93)); for (const x of [-1, 1]) for (const y of [-1, 1]) sh.holes.push(circleHole(x * h * 0.88, y * h * 0.88, h * 0.055));
  for (const z of [-0.105, 0.105]) P.add(M.plastic, extrude(sh, 0.035, 0.006, 40), { p: [0, 0, z], c: col });
  P.add(M.plastic, new THREE.CylinderGeometry(h * 0.95, h * 0.95, 0.2, 56, 1, true), { r: [PI / 2, 0, 0], c: col });
  P.add(M.plastic, lathe([[h * 0.92, -0.12], [h * 0.905, 0], [h * 0.92, 0.12]].reverse(), 56, false, true), { r: [PI / 2, 0, 0], c: col });
  const R0 = h * 0.36; const R1 = h * 0.885;
  // seven twisted blades, slightly airfoil shaped
  for (let b = 0; b < 7; b++) {
    if (o.broken && b === 4) continue;
    const g = sheet({ w: 1, h: 1, nx: 10, ny: 10, t: 1, deform: (q) => {
      const u = q[0] + 0.5; const v = q[1] + 0.5; const rad = R0 * 0.9 + (R1 - R0 * 0.9) * v; const twist = 0.72 - 0.34 * v;
      const chord = 0.17 + 0.13 * v; const th = q[2] * 0.017 * (1 - 0.6 * Math.abs(u - 0.35)); const s = (u - 0.5) * chord; const camber = Math.sin(u * PI) * 0.03;
      const along = s * Math.cos(twist) - (camber + th) * Math.sin(twist); const zz = s * Math.sin(twist) + (camber + th) * Math.cos(twist);
      const a = -along / rad + v * 0.42; return [Math.cos(a) * rad, Math.sin(a) * rad, zz * 0.75];
    } });
    P.add(M.gloss, g, { r: [0, 0, (b / 7) * PI * 2 + 0.2], c: 0x232325 });
  }
  P.add(M.gloss, lathe([[0, 0.1], [R0 * 0.88, 0.1], [R0, 0.075], [R0, -0.09], [R0 * 0.9, -0.1]], 40), { r: [PI / 2, 0, 0], c: 0x1f1f21 });
  P.add(M.plastic, cyl(R0 * 0.86, R0 * 0.86, 0.035, 30), { p: [0, 0, -0.105], r: [PI / 2, 0, 0], c: col });
  for (let i = 0; i < 4; i++) P.add(M.plastic, rbox(h * 1.0, 0.045, 0.028, 0.008, 1), { p: [Math.cos(i * PI / 2 + 0.5) * h * 0.55, Math.sin(i * PI / 2 + 0.5) * h * 0.55, -0.108], r: [0, 0, i * PI / 2 + 0.5], c: col });
  P.mesh(decal(R0 * 1.5, R0 * 1.5, 900, (g, w) => {
    const r = w / 2; g.beginPath(); g.arc(r, r, r * 0.98, 0, 7); g.fillStyle = '#b9b3a6'; g.fill(); g.fillStyle = '#23201b'; g.textAlign = 'center';
    g.font = `800 ${w * 0.15}px Archivo, Arial`; g.fillText('DC 12V', r, r * 0.85); g.font = mono(w * 0.09); g.fillText('0.18A BRUSHLESS', r, r * 1.2); g.beginPath(); g.arc(r, r, r * 0.86, 0, 7); g.lineWidth = w * 0.012; g.stroke();
    const k = g.createLinearGradient(0, 0, w, w); k.addColorStop(0.4, 'rgba(30,18,8,0)'); k.addColorStop(1, 'rgba(20,12,6,.85)'); g.beginPath(); g.arc(r, r, r * 0.98, 0, 7); g.fillStyle = k; g.fill();
  }, { p: [0, 0, 0.1015] }));
  if (o.grill) {
    const gz = 0.15; for (let i = 1; i < 6; i++) P.add(M.chrome, new THREE.TorusGeometry(h * (0.12 + i * 0.158), 0.0095, 8, 56), { p: [0, 0, gz], s: i > 3 ? [1, 1 - 0.03 * i, 1] : 1 });
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; P.add(M.chrome, wire([[Math.cos(a) * h * 0.1, Math.sin(a) * h * 0.1, gz], [Math.cos(a) * h * 0.95, Math.sin(a) * h * 0.95, gz], [Math.cos(a) * h * 1.18, Math.sin(a) * h * 1.18, gz - 0.012 + (i === 1 ? 0.13 : 0)]], 0.0105, 14)); }
  }
  return P;
}
/** three pieces of one motherboard: assembled they look whole */
const BW = 2.5; const BH = 2.7;
const splinter = (pts, seed) => { const r = rng(seed); for (let k = 0; k < 2; k++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1]; const [c, d] = pts[i]; const t = r.range(0.3, 0.7); const j = r.range(-0.24, 0.24); o.push([a + (c - a) * t - (d - b) * j, b + (d - b) * t + (c - a) * j], pts[i]); } pts = o; } return pts; };
const crack1 = splinter([[-1.25, 0.32], [-1.0, 0.42], [-0.82, 0.27], [-0.6, 0.46], [-0.42, 0.36], [-0.2, 0.55], [0.02, 0.41], [0.2, 0.52], [0.42, 0.34], [0.6, 0.45], [0.85, 0.3], [1.02, 0.4], [1.25, 0.26]], 5);
const crack2 = splinter([[0.02, 0.41], [0.1, 0.2], [-0.04, 0.02], [0.12, -0.2], [0.0, -0.42], [0.16, -0.66], [0.04, -0.9], [0.15, -1.12], [0.06, -1.35]], 8);
export const boardOutlines = [
  [[-1.25, 1.35], ...crack1, [1.25, 1.35]].reverse(),
  [[-1.25, -1.35], [0.06, -1.35], ...crack2.slice(0, -1).reverse(), ...crack1.slice(0, 24).reverse()],
  [...crack2.slice().reverse().slice(0, 1), [1.25, -1.35], ...crack1.slice(25).reverse(), ...crack2.slice(0, -1)],
];
export function motherboard(i) {
  const P = new Part('board' + i, 'board', 0.9); const B = boards(); const r = rng(50 + i); const T = 0.04; const z = T / 2;
  const pts = boardOutlines[i]; const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length; const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const inside = (x, y) => { let c = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) if ((pts[a][1] > y) !== (pts[b][1] > y) && x < ((pts[b][0] - pts[a][0]) * (y - pts[a][1])) / (pts[b][1] - pts[a][1]) + pts[a][0]) c = !c; return c; };
  const ok = (x, y, m) => [[m, m], [-m, m], [m, -m], [-m, -m]].every(([a, b]) => inside(x + a, y + b));
  P.add(B.main, boardGeo(pts, T, BW, BH));
  const used = []; const free = (x, y, m) => ok(x, y, m) && used.every((u) => Math.abs(u[0] - x) > u[2] + m || Math.abs(u[1] - y) > u[3] + m);
  const slot = (x, y, l, c) => {
    used.push([x, y, l / 2, 0.06]);
    for (const s of [-1, 1]) P.add(M.plastic, rbox(l, 0.034, 0.11, 0.006, 1), { p: [x, y + s * 0.03, z + 0.055], c });
    P.add(M.plastic, box(l - 0.02, 0.03, 0.03), { p: [x, y, z + 0.018], c: 0x0c0c0c }); for (const s of [-1, 1]) P.add(M.plastic, rbox(0.04, 0.094, 0.11, 0.006, 1), { p: [x + s * (l / 2), y, z + 0.055], c });
    const n = Math.round(l / 0.04); for (let k = 0; k < n; k++) for (const s of [-1, 1]) P.add(M.gold, box(0.014, 0.006, 0.07), { p: [x - l / 2 + 0.03 + k * ((l - 0.06) / (n - 1)), y + s * 0.0125, z + 0.06] });
  };
  if (i === 0) { // cpu corner
    used.push([-0.2, 0.92, 0.3, 0.3]); P.add(M.plastic, rbox(0.56, 0.56, 0.07, 0.014), { p: [-0.2, 0.92, z + 0.035], c: 0xc9bfa6 });
    P.add(M.gloss, rbox(0.5, 0.5, 0.03, 0.008), { p: [-0.2, 0.92, z + 0.08], c: 0x4a2f1b }); P.add(M.chrome, rbox(0.3, 0.3, 0.03, 0.02), { p: [-0.2, 0.92, z + 0.1] });
    P.add(M.steelClean, wire([[0.12, 0.62, z + 0.05], [0.12, 1.2, z + 0.05], [0.14, 1.24, z + 0.12]], 0.011, 12));
    slot(0.72, 1.18, 0.86, 0x161514); slot(0.72, 1.04, 0.86, 0x161514);
    for (let k = 0; k < 5; k++) { addCap(P, -0.82 + k * 0.03 * (k % 2), 0.58 + k * 0.16, z, { r: 0.05, h: 0.17, c: 0x20304a, seg: 18, bulge: k === 2 }); used.push([-0.82, 0.58 + k * 0.16, 0.06, 0.06]); }
    torusCoil(P, { R: 0.09, r: 0.035, turns: 14, wr: 0.012, p: [-1.02, 1.1, z + 0.05], core: 0x8a8a3a }); torusCoil(P, { R: 0.09, r: 0.035, turns: 14, wr: 0.012, p: [-1.02, 0.84, z + 0.05], core: 0x8a8a3a }); used.push([-1.02, 0.97, 0.14, 0.28]);
    for (let k = 0; k < 2; k++) P.add(M.steelClean, rbox(0.2, 0.16, 0.16, 0.014), { p: [-1.16, 0.72 - k * 0.2, z + 0.08] });
  } else if (i === 1) { // expansion slots
    slot(-0.56, 0.08, 1.0, 0xcfc8b6); slot(-0.56, -0.24, 1.0, 0xcfc8b6); slot(-0.56, -0.56, 1.0, 0xcfc8b6); slot(-0.5, -0.92, 0.9, 0x1a1817);
  } else { // chipset
    used.push([0.62, 0.02, 0.24, 0.24]); for (let k = 0; k < 4; k++) P.add(M.alu, finBlock(0.44, 0.17, 0.09, 11, 0.04, 0.014), { p: [0.62, -0.155 + k * 0.116, z], r: [PI / 2, 0, 0] }); P.add(M.alu, rbox(0.46, 0.46, 0.04, 0.006), { p: [0.62, 0.02, z + 0.02] }); P.add(M.steelClean, wire([[0.36, -0.24, z + 0.02], [0.42, -0.18, z + 0.11], [0.62, 0.02, z + 0.1], [0.82, 0.22, z + 0.11], [0.88, 0.28, z + 0.02]], 0.01, 24));
    addQFP(P, 0.6, -0.62, z, 0.4, ['CHIPSET', 'I/O HUB'], 20); used.push([0.6, -0.62, 0.3, 0.3]);
    P.add(M.gloss, lathe([[0, 0.05], [0.11, 0.05], [0.115, 0.03], [0.115, 0]], 32), { p: [1.02, -0.5, z], r: [PI / 2, 0, 0], c: 0x111111 }); P.add(M.chrome, lathe([[0, 0.06], [0.09, 0.06], [0.098, 0.05]], 32), { p: [1.02, -0.5, z], r: [PI / 2, 0, 0] }); used.push([1.02, -0.5, 0.13, 0.13]);
    for (let k = 0; k < 2; k++) { const hy = -0.98 - k * 0.18; P.add(M.plastic, rbox(0.86, 0.12, 0.13, 0.01, 1), { p: [0.72, hy, z + 0.065], c: k ? 0x161616 : 0x2b3c6a }); for (let n = 0; n < 20; n++) for (const s of [-1, 1]) P.add(M.gold, box(0.012, 0.012, 0.1), { p: [0.34 + n * 0.04, hy + s * 0.02, z + 0.09] }); used.push([0.72, hy, 0.44, 0.08]); }
  }
  for (let t = 0, n = 0; t < 400 && n < 9; t++) { const x = r.range(-1.2, 1.2); const y = r.range(-1.3, 1.3); if (free(x, y, 0.07)) { addCap(P, x, y, z, { r: r.range(0.03, 0.045), h: r.range(0.09, 0.15), c: r.pick([0x15161b, 0x20304a, 0x1a1a1a]), seg: 14 }); used.push([x, y, 0.05, 0.05]); n++; } }
  for (let t = 0, n = 0; t < 300 && n < 3; t++) { const x = r.range(-1.2, 1.2); const y = r.range(-1.3, 1.3); if (free(x, y, 0.17)) { dipGeos(P, x, y, z, 0.26, 0.13); used.push([x, y, 0.16, 0.1]); n++; } }
  for (let t = 0, n = 0; t < 900 && n < 40; t++) { const x = r.range(-1.2, 1.2); const y = r.range(-1.3, 1.3); if (free(x, y, 0.05)) { addSMD(P, x, y, z, r() < 0.5, r() < 0.5 ? 1 : 0); used.push([x, y, 0.045, 0.045]); n++; } }
  for (const l of P.lists.values()) l.forEach((g) => g.translate(-cx, -cy, 0)); P.extras.forEach((e) => { e.position.x -= cx; e.position.y -= cy; });
  P.center = [cx, cy];
  return P;
}
export function ram() {
  const P = new Part('ram', 'board', 0.7); const B = boards(); const w = 1.3; const h = 0.32;
  P.add(B.small, boardGeo([[-w / 2, -h / 2], [-0.12, -h / 2], [-0.12, -h / 2 + 0.05], [-0.09, -h / 2 + 0.05], [-0.09, -h / 2], [w / 2, -h / 2], [w / 2, -0.05], [w / 2 - 0.03, -0.03], [w / 2 - 0.03, 0.02], [w / 2, 0.04], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, 0.04], [-w / 2 + 0.03, 0.02], [-w / 2 + 0.03, -0.03], [-w / 2, -0.05]], 0.026, 1.4, 0.5));
  for (const f of [1, -1]) {
    for (let i = 0; i < 8; i++) { const x = -0.54 + i * 0.154; P.add(M.plastic, rbox(0.115, 0.2, 0.03, 0.006, 1), { p: [x, 0.035, f * 0.03], c: 0x151515 }); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) P.add(M.steelClean, box(0.02, 0.012, 0.012), { p: [x + s * 0.064, -0.045 + k * 0.026, f * 0.018] }); }
    for (let i = 0; i < 46; i++) { const x = -0.62 + i * 0.0275; if (Math.abs(x + 0.105) > 0.03) P.add(M.gold, box(0.017, 0.05, 0.003), { p: [x, -h / 2 + 0.028, f * 0.0142] }); }
  }
  P.mesh(decal(0.5, 0.15, 900, (g, W, H) => { g.fillStyle = '#d6d2c6'; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.font = `800 ${H * 0.3}px Archivo, Arial`; g.fillText('SDRAM', W * 0.06, H * 0.36); for (let i = 0; i < 60; i++) g.fillRect(W * (0.06 + i * 0.0145), H * 0.5, W * 0.0145 * (i * 7 % 3 ? 0.5 : 0.8), H * 0.34); }, { p: [0.1, 0.04, 0.0462] }));
  return P;
}
const tin = mat({ color: 0xc9c3b6, metalness: 0.82, roughness: 0.46 }, [0.9, 0.3, 0.0012, 0.05]); // tinned shielding: satin, so it never goes black
export function cooler() {
  const P = new Part('cooler', 'metal', 1.1); const r = rng(61);
  P.add(M.copper, rbox(0.8, 0.8, 0.06, 0.012), { p: [0, 0, -0.03] }); P.add(M.copper, rbox(0.44, 0.44, 0.05, 0.01), { p: [0, 0, -0.08] });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) { // rows of thin fins, a few of them knocked out of line
    const bent = r() < 0.14 ? r.range(-0.3, 0.3) : r.range(-0.02, 0.02); const h = 0.4 - Math.abs(i - 8) * 0.008; const g = sheet({ w: 0.17, h, nx: 3, ny: 6, t: 0.011, deform: (q) => { const v = (q[1] + h / 2) / h; return [q[0], q[1], q[2] + bent * v * v * 0.22 + (v > 0.93 ? 0.008 : 0)]; } });
    P.add(M.alu, g, { p: [-0.384 + i * 0.048, -0.31 + j * 0.206, h / 2], r: [PI / 2, PI / 2, 0] }); }
  for (const x of [-0.21, 0.21]) P.add(M.copper, wire([[x, -0.36, 0.0], [x, -0.5, 0.05], [x, -0.51, 0.24], [x, -0.42, 0.29], [x, 0, 0.29], [x, 0.42, 0.29], [x, 0.51, 0.24], [x, 0.5, 0.05], [x, 0.36, 0.0]], 0.032, 60, 12));
  P.add(M.steelClean, sheet({ w: 1.12, h: 0.1, nx: 40, ny: 3, t: 0.014, hole: (u) => u < 0.08 && u > 0.04, deform: (q) => [q[0], q[1], q[2] + 0.1 + Math.abs(q[0]) * 0.16 - (Math.abs(q[0]) > 0.46 ? (Math.abs(q[0]) - 0.46) * 3.2 : 0)] }), { p: [0, 0, 0] });
  P.add(M.steelClean, wire([[0.5, -0.03, 0.12], [0.56, 0.0, 0.2], [0.58, 0.22, 0.24], [0.56, 0.36, 0.22]], 0.013, 18)); P.add(M.plastic, rbox(0.07, 0.16, 0.045, 0.016), { p: [0.565, 0.38, 0.225], c: 0x1b1b1c });
  return P;
}
/** cracked drive: platter and arm are separate so they can run again */
export function hdd() {
  const P = new Part('drive', 'heavy', 1.8); const w = 1.0; const h = 1.45;
  const o = (a, b, c) => { const s = new THREE.Shape(); s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.absarc(a - c, -b + c, c, -PI / 2, 0); s.lineTo(a, b - c); s.absarc(a - c, b - c, c, 0, PI / 2); s.lineTo(-a + c, b); s.absarc(-a + c, b - c, c, PI / 2, PI); s.lineTo(-a, -b + c); s.absarc(-a + c, -b + c, c, PI, PI * 1.5); return s; };
  P.add(M.alu, extrude(o(w / 2, h / 2, 0.05), 0.1, 0.012), { p: [0, 0, -0.07] });
  const rim = o(w / 2, h / 2, 0.05); const hole = o(w / 2 - 0.05, h / 2 - 0.06, 0.09); rim.holes.push(new THREE.Path(hole.getPoints(8).reverse())); P.add(M.alu, extrude(rim, 0.16, 0.01), { p: [0, 0, 0.05] });
  { // top platter with a bite out of it and cracks running to the hub
    const D = new Part('platter'); const pr = rng(19); const o = []; for (let i = 0; i <= 96; i++) { const a = (i / 96) * PI * 2; const d = a - 5.35; const k = Math.abs(d) < 0.36 ? 0.42 - (0.36 - Math.abs(d)) * 0.36 * (0.75 + pr() * 0.5) : 0.42; if (i < 96) o.push([Math.cos(a) * k, Math.sin(a) * k]); }
    const sh = poly(o); sh.holes.push(circleHole(0, 0, 0.1)); P.platterMat = M.chrome.clone(); Object.assign(P.platterMat, { roughness: 0.2, onBeforeCompile: M.chrome.onBeforeCompile, customProgramCacheKey: M.chrome.customProgramCacheKey }); P.platterMat.color.set(0xb9b2a8); P.platterMat.userData = { g: { value: new THREE.Vector4(1.1, 0.35, 0.0002, 0.04) } };
    D.add(P.platterMat, extrude(sh, 0.022, 0.004, 40, 1)); const crack = (a, r0, r1, sd) => { const q = rng(sd); let r1b = r0; let x = Math.cos(a) * r0; let y = Math.sin(a) * r0; while (r1b < r1) { r1b += q.range(0.03, 0.06); a += q.range(-0.17, 0.17); const nx = Math.cos(a) * Math.min(r1b, r1); const ny = Math.sin(a) * Math.min(r1b, r1); const L = Math.hypot(nx - x, ny - y); D.add(M.ferrite, box(L * 1.08, 0.0035 + (r1 - r1b) * 0.006, 0.003), { p: [(x + nx) / 2, (y + ny) / 2, 0.0115], r: [0, 0, Math.atan2(ny - y, nx - x)] }); x = nx; y = ny; } };
    crack(5.35, 0.1, 0.3, 3); crack(5.2, 0.18, 0.4, 4); crack(5.6, 0.2, 0.4, 6); crack(2.2, 0.1, 0.42, 9); crack(3.9, 0.12, 0.33, 12); crack(0.7, 0.24, 0.42, 15);
    P.platter = D.build(); P.platter.position.set(0, 0.24, 0.07); P.mesh(P.platter);
    for (const [x, y, z, k, a] of [[0.36, 0.02, 0.24, 0.06, 0.4], [0.47, 0.12, 0.33, 0.04, 1.9], [0.3, -0.08, 0.36, 0.03, 2.8]]) P.add(P.platterMat, extrude(poly([[-1, -0.5], [0.4, -0.9], [1.1, 0.2], [0.2, 0.8]].map((q) => q.map((c) => c * k))), 0.012, 0.002, 1), { p: [x, y, z], r: [0.5 + a, 0.7, a] });
  }
  P.add(M.chrome, lathe([[0.1, 0.012], [0.415, 0.012], [0.42, 0.006], [0.42, -0.006], [0.1, -0.012]], 72), { p: [0, 0.24, 0.02], r: [PI / 2, 0, 0] });
  P.add(M.steelClean, lathe([[0, 0.045], [0.1, 0.045], [0.11, 0.035], [0.11, 0]], 40), { p: [0, 0.24, 0.07], r: [PI / 2, 0, 0] });
  for (let i = 0; i < 6; i++) P.add(M.ferrite, cyl(0.013, 0.013, 0.01, 10), { p: [Math.cos(i * PI / 3) * 0.07, 0.24 + Math.sin(i * PI / 3) * 0.07, 0.115], r: [PI / 2, 0, 0] });
  const arm = poly([[-0.06, -0.06], [0.06, -0.06], [0.045, 0.1], [0.016, 0.52], [-0.016, 0.52], [-0.045, 0.1]]); arm.holes.push(circleHole(0, 0.13, 0.022), circleHole(0, 0.22, 0.018));
  P.arm = new THREE.Group(); { const A = new Part('arm'); A.add(M.alu, extrude(arm, 0.02, 0.004)); A.add(M.ferrite, box(0.03, 0.045, 0.012), { p: [0, 0.52, -0.011] }); A.add(M.copper, box(0.006, 0.36, 0.003), { p: [0.012, 0.3, 0.0115] }); P.arm.add(A.build()); } P.arm.position.set(0.3, -0.42, 0.105); P.arm.rotation.z = 0.42; P.mesh(P.arm); P.add(M.steelClean, cyl(0.075, 0.075, 0.09, 28), { p: [0.3, -0.42, 0.09], r: [PI / 2, 0, 0] });
  P.add(M.chrome, extrude(poly([[-0.34, -0.2], [-0.05, -0.24], [0.06, -0.06], [-0.08, 0.06], [-0.32, 0.02]]), 0.05, 0.01), { p: [0.28, -0.46, 0.07] });
  P.add(M.copper, new THREE.TorusGeometry(0.075, 0.02, 8, 24), { p: [0.16, -0.5, 0.09], s: [1, 0.7, 1] });
  P.add(M.gloss, wire([[-0.4, -0.55, 0.05], [-0.25, -0.4, 0.13], [-0.05, -0.38, 0.12], [0.2, -0.42, 0.1]], 0.012, 24), { c: 0xa5571a });
  for (const [x, y] of [[-0.46, 0.68], [0.46, 0.68], [-0.46, -0.68], [0.46, -0.68], [-0.46, 0], [0.46, -0.1]]) P.add(M.ferrite, cyl(0.018, 0.018, 0.01, 12), { p: [x, y, 0.13], r: [PI / 2, 0, 0] });
  P.add(boards().small, box(0.92, 1.1, 0.03), { p: [0, -0.1, -0.135] });
  P.add(M.plastic, rbox(0.62, 0.1, 0.09, 0.01), { p: [-0.1, -0.72, -0.1], c: 0x151515 });
  return P;
}
/** compact disc with real diffraction colours in the shader */
export function disc() {
  const P = new Part('disc', 'glass', 0.35);
  const m = new THREE.MeshPhysicalMaterial({ color: 0x3c3f44, metalness: 1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vDisc = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vDisc; uniform mat3 normalMatrix;
      vec3 bump3(vec3 x){ return max(vec3(0.), 1. - x * x); }
      vec3 spec(float w){ float x = clamp((w - 400.) / 300., 0., 1.); if (w < 400. || w > 700.) return vec3(0.);
        return bump3(vec3(3.545, 2.932, 2.415) * (x - vec3(.695, .492, .277))) + .6 * bump3(vec3(3.903, 3.211, 3.963) * (x - vec3(.117, .867, .660))); }`)
      .replace('#include <opaque_fragment>', `
      { vec3 V = normalize(vViewPosition); float vRad = length(vDisc); vec3 T = normalize(normalMatrix * vec3(-vDisc.y, vDisc.x, 0.)); vec3 rb = vec3(0.);
        vec3 Ls[3]; Ls[0] = normalize(vec3(.75,.65,.45)); Ls[1] = normalize(vec3(-.6,.25,.75)); Ls[2] = normalize(vec3(.05,-.85,.5));
        for (int i = 0; i < 3; i++) { float u = abs(dot(Ls[i], T) + dot(V, T)); for (int n = 1; n <= 3; n++) rb += spec(u * 1600. / float(n)) / float(n); }
        float lm = dot(rb, vec3(.33)); rb = max(vec3(0.), mix(vec3(lm), rb, 1.45)) * .6;
        float track = smoothstep(.225, .24, vRad) * (1. - smoothstep(.575, .582, vRad));
        outgoingLight += min(rb, vec3(1.5)) * vec3(.8, .66, .72) * track; outgoingLight *= mix(.55, 1., track); }
      #include <opaque_fragment>`);
  };
  const s = new THREE.Shape(); s.absarc(0, 0, 0.6, 0, PI * 2); s.holes.push(circleHole(0, 0, 0.075));
  const mesh = new THREE.Mesh(extrude(s, 0.013, 0.003, 90, 1), m); mesh.castShadow = true; P.mesh(mesh);
  const cl = new THREE.Mesh(new THREE.RingGeometry(0.076, 0.2, 48), new THREE.MeshPhysicalMaterial({ color: 0x55585c, roughness: 0.1, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); cl.position.z = 0.008; P.mesh(cl);
  return P;
}
export function sidePanel() {
  const W = 4.3; const H = 4.1; const P = new Part('panel', 'metal', 0.5);
  const deform = (q) => { let p = fold(q, W / 2 - 0.1, PI / 2, 0.03); p = foldNeg(p, -W / 2 + 0.1, PI / 2, 0.03); const r = Math.hypot(p[0] + 0.8, p[1] - 0.9);
    p[2] += Math.exp(-r * r * 0.9) * 0.55; p[2] += Math.pow(p[0] * 0.33, 2) * 0.5 + Math.sin(p[0] * 2.1 + p[1] * 1.3) * 0.07 + Math.pow(Math.max(0, p[1] - 1.0), 2) * 0.35; return p; };
  const vent = (u, v) => { const x = (u - 0.5) * W; const y = (v - 0.5) * H; return Math.hypot(x + 0.8, y - 0.9) < 0.2 + 0.09 * Math.sin(Math.atan2(y - 0.9, x + 0.8) * 5); };
  const tint = (u, v) => { const d = Math.hypot((u - 0.5) * W + 0.8, (v - 0.5) * H - 0.9); const k = heatTint((d - 0.15) / 1.7); return [k[0] * 0.66, k[1] * 0.6, k[2] * 0.47]; };
  P.add(M.paint, sheet({ w: W, h: H, nx: 74, ny: 70, t: 0.022, hole: (u, v, i, j) => vent(u, v) || (u > 0.62 && u < 0.85 && v > 0.2 && v < 0.42 && j % 2 === 0 && i % 9 !== 0), deform, jag: 0.03, jagWhere: (u, v) => Math.hypot((u - 0.5) * W + 0.8, (v - 0.5) * H - 0.9) < 0.5, tint, seed: 3 }));
  return P;
}
export function coil() { const P = new Part('coil', 'metal', 1.5); torusCoil(P, { R: 0.24, r: 0.09, turns: 30, wr: 0.02, core: 0x2c4a3a }); return P; }
export function transformer() { const P = new Part('transformer', 'heavy', 1.8); addTransformer(P, 0, 0, -0.2, 1.25); return P; }
export function bigCap() { const P = new Part('bigcap', 'plastic', 1); addCap(P, 0, 0, -0.28, { r: 0.17, h: 0.54, c: 0x1a2233, bulge: true, seg: 40 });
  for (const s of [-1, 1]) P.add(M.steelClean, wire([[s * 0.06, 0, -0.27], [s * 0.06, 0, -0.36], [s * 0.1, 0.02, -0.46]], 0.012, 10));
  P.mesh(decal(0.34, 0.2, 700, (g, w, h) => { g.fillStyle = '#c9c1ae'; g.font = `800 ${h * 0.36}px Archivo, Arial`; g.fillText('470µF', w * 0.08, h * 0.42); g.font = mono(h * 0.24); g.fillText('200V 85°C', w * 0.08, h * 0.76); },
    { geo: (() => { const g = new THREE.CylinderGeometry(0.1715, 0.1715, 0.22, 24, 1, true, 2.2, 1.9); g.rotateX(PI / 2); g.rotateZ(PI / 2); return g; })() }));
  return P; }
export function sink() { const P = new Part('sink', 'metal', 1); const r = rng(8);
  for (let k = 0; k < 5; k++) P.add(M.alu, finBlock(0.7, k === 2 ? 0.2 : 0.28, 0.15, 10, 0.05, 0.016, 0.07), { p: [0, 0, -0.38 + k * 0.19] }); P.add(M.alu, rbox(0.94, 0.045, 0.92, 0.008), { p: [0, 0.022, 0] }); for (const s of [-1, 1]) for (const t of [-1, 1]) P.add(M.steelClean, lathe([[0, 0.032], [0.034, 0.028], [0.044, 0]], 18), { p: [s * 0.415, 0.045, t * 0.34] }); for (let i = 0; i < 2; i++) { P.add(M.plastic, rbox(0.17, 0.05, 0.24, 0.01), { p: [-0.12 + i * 0.26, -0.03, r.range(-0.2, 0.2)], c: 0x121212 }); P.add(M.steelClean, cyl(0.035, 0.035, 0.03, 16), { p: [-0.12 + i * 0.26, -0.065, 0.02] }); }
  return P; }
export function fuse() { const P = new Part('fuse', 'glass', 0.8);
  for (const s of [-1, 1]) P.add(M.chrome, lathe([[0, 0.07], [0.05, 0.07], [0.06, 0.06], [0.06, -0.06], [0.054, -0.07]], 26), { p: [0, s * 0.19, 0], r: [s < 0 ? PI : 0, 0, 0] });
  P.add(M.copper, wire([[0, -0.2, 0], [0.01, -0.1, 0.012], [0.002, -0.04, 0.03]], 0.006, 12)); P.add(M.copper, wire([[0, 0.2, 0], [-0.01, 0.1, -0.012], [0.01, 0.05, -0.02]], 0.006, 12));
  const g = new THREE.Mesh(cyl(0.054, 0.054, 0.36, 26, true), glassMat); P.mesh(g); return P; }

// ---------- the network card ----------
export const NIC = { w: 2.2, h: 1.2, pinX: 0.36, pinY: 0.28, pitch: 0.17 };
export function nic() {
  const P = new Part('nic', 'board', 1.3); const T = 0.045; const z = T / 2;
  const paths = {
    out: [[0.75, -0.62], [0.75, -0.36], [0.5, -0.1], [0.16, -0.1]], // software → chip
    dev: [[-0.24, -0.1], [-0.42, -0.1], [-0.52, 0.0], [-0.72, 0.0]], // chip → socket
    ack: [[-0.72, 0.14], [-0.56, 0.14], [-0.46, 0.04], [-0.24, 0.04]], // socket → chip
    back: [[0.16, 0.04], [0.56, 0.04], [0.89, -0.29], [0.89, -0.62]], // chip → software
  };
  const board = mat({ ...pcbTexture(2048, 1117, 77, { traces: 30, pads: 34, draw: (g, W, H, p) => {
    const X = (x) => (x / 2.2 + 0.5) * W; const Y = (y) => (0.5 - y / 1.2) * H; const U = W / 2.2;
    g.fillStyle = p.mask; g.fillRect(X(0.12), Y(0.5), 0.72 * U, 0.4 * U); g.fillRect(X(-0.6), Y(0.24), 1.6 * U, 0.44 * U); g.fillRect(X(-0.64), Y(0.58), 1.66 * U, 0.13 * U); g.fillRect(X(-0.66), Y(0.33), 0.36 * U, 0.12 * U); g.fillRect(X(0.4), Y(-0.36), 0.68 * U, 0.12 * U);
    for (const k of Object.values(paths)) for (const d of [-0.028, 0, 0.028]) { g.strokeStyle = p.trace; g.lineWidth = 0.013 * U; g.beginPath(); k.forEach(([a, b], i) => (i ? g.lineTo(X(a + d), Y(b + d)) : g.moveTo(X(a + d), Y(b + d)))); g.stroke(); }
    g.fillStyle = p.silk; g.textAlign = 'center'; g.font = `800 ${0.05 * U}px Archivo, Arial`;
    g.fillText('ACK', X(NIC.pinX), Y(NIC.pinY + 0.245)); g.font = `800 ${0.052 * U}px Archivo, Arial`;
    g.fillText('HOLD', X(NIC.pinX - NIC.pitch), Y(NIC.pinY + 0.125)); g.fillText('NOW', X(NIC.pinX + NIC.pitch), Y(NIC.pinY + 0.125));
    g.strokeStyle = p.silk; g.lineWidth = 0.008 * U; g.strokeRect(X(NIC.pinX - 0.275), Y(NIC.pinY + 0.095), 0.55 * U, 0.19 * U); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(NIC.pinX + s * 0.085), Y(NIC.pinY + 0.262)); g.lineTo(X(NIC.pinX + s * NIC.pitch), Y(NIC.pinY + 0.262)); g.lineTo(X(NIC.pinX + s * NIC.pitch), Y(NIC.pinY + 0.2)); g.stroke(); }
    g.textAlign = 'left'; g.font = mono(0.04 * U); g.fillText('SOFTWARE', X(0.46), Y(-0.45)); g.fillText('DEVICE', X(-0.62), Y(0.26));
    g.font = `800 ${0.062 * U}px Archivo, Arial`; g.fillText('10/100 ETHERNET', X(-0.6), Y(0.5));
  } }), roughness: 1, metalness: 1 }, [0.7, 0.28, 0.0009, 0.1]);
  const w = 1.1; const h = 0.6;
  P.add(board, boardGeo([[-w, -h + 0.12], [-0.12, -h + 0.12], [-0.12, -h - 0.06], [0.12, -h - 0.06], [0.12, -h + 0.03], [0.18, -h + 0.03], [0.18, -h - 0.06], [1.0, -h - 0.06], [1.0, -h + 0.12], [w, -h + 0.12], [w, h - 0.04], [w - 0.04, h], [-w + 0.02, h], [-w, h - 0.02]], T, 2.2, 1.2, [circleHole(-1.0, 0.5, 0.03), circleHole(1.0, 0.48, 0.045)]));
  for (let i = 0; i < 38; i++) { const x = -0.1 + i * 0.0288; if (x > 0.1 && x < 0.2) continue; for (const f of [1, -1]) P.add(M.gold, rbox(0.019, 0.13, 0.004, 0.0015, 1), { p: [x, -h + 0.012, f * (z + 0.001)] }); }
  addQFP(P, -0.04, -0.03, z, 0.38, ['ETHERNET', 'CONTROLLER'], 22);
  // socket: shielded RJ45 with springs and link lights
  const jx = -0.93; const jy = 0.06; const jw = 0.4; const jh = 0.42; const jd = 0.34; const jz = z + jd / 2;
  { const lid = sheet({ w: jw, h: jh, nx: 40, ny: 42, t: 0.012, hole: (u, v) => { const x = (u - 0.5) * jw; const y = Math.abs((v - 0.5) * jh); return (Math.abs(y - 0.12) < 0.036 && x > -0.13 && x < 0.07 && !(Math.abs(y - 0.12) < 0.022 && x < 0.052)); }, deform: (q) => { const y = Math.abs(q[1]); const t = Math.abs(y - 0.12) < 0.024 && q[0] > -0.14 && q[0] < 0.055 ? (q[0] + 0.14) * 0.2 : 0; const e = Math.exp(-((q[0] - 0.13) ** 2 + (q[1] * 0.5) ** 2) * 900) * 0.008; return [q[0], q[1], q[2] + t + e]; } }); P.add(tin, lid, { p: [jx, jy, jz + jd / 2] }); }
  for (const s of [-1, 1]) { P.add(tin, rbox(jw, 0.012, jd, 0.005), { p: [jx, jy + (s * jh) / 2, jz] }); P.add(tin, rbox(jw * 0.96, 0.02, 0.03, 0.006), { p: [jx, jy + s * (jh / 2 - 0.004), jz + jd / 2 + 0.003] }); for (const k of [-0.1, 0.06]) P.add(tin, sheet({ w: 0.1, h: 0.16, nx: 6, ny: 10, t: 0.008, deform: (q) => [q[0], q[1], q[2] + 0.02 * Math.cos(q[1] * 19)] }), { p: [jx + k, jy + s * (jh / 2 + 0.008), jz], r: [s * -PI / 2, 0, 0] }); }
  P.add(tin, rbox(0.012, jh, jd, 0.005), { p: [jx + jw / 2, jy, jz] }); P.add(tin, rbox(0.028, 0.05, 0.012, 0.004), { p: [jx + jw / 2 + 0.008, jy - 0.13, z + 0.01] }); P.add(tin, rbox(0.028, 0.05, 0.012, 0.004), { p: [jx + jw / 2 + 0.008, jy + 0.13, z + 0.01] });
  P.add(M.plastic, rbox(0.3, jh - 0.03, jd - 0.05, 0.01), { p: [jx + 0.03, jy, jz - 0.01], c: 0x0d0d0e });
  P.mesh(decal(0.2, 0.1, 900, (g, w, h) => { g.strokeStyle = g.fillStyle = 'rgba(60,54,44,.8)'; g.lineWidth = h * 0.05; const q = (x, y) => g.strokeRect(w * x - h * 0.11, h * y - h * 0.11, h * 0.22, h * 0.22); q(0.5, 0.2); q(0.25, 0.8); q(0.75, 0.8); g.beginPath(); g.moveTo(w * 0.5, h * 0.31); g.lineTo(w * 0.5, h * 0.5); g.moveTo(w * 0.25, h * 0.69); g.lineTo(w * 0.25, h * 0.5); g.lineTo(w * 0.75, h * 0.5); g.lineTo(w * 0.75, h * 0.69); g.stroke(); }, { p: [jx + 0.02, jy, jz + jd / 2 + 0.0085], metal: 0.4 }));
  P.add(M.plastic, rbox(0.02, 0.07, 0.05, 0.006), { p: [jx - 0.19, jy + 0.14, jz + 0.1], c: 0x5d8f3a }); P.add(M.plastic, rbox(0.02, 0.07, 0.05, 0.006), { p: [jx - 0.19, jy - 0.14, jz + 0.1], c: 0xc98a1c });
  // magnetics, crystal, boot rom, capacitors
  P.add(M.plastic, rbox(0.22, 0.34, 0.1, 0.014), { p: [-0.56, -0.2, z + 0.06], c: 0x141414 }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) P.add(M.steelClean, box(0.05, 0.014, 0.012), { p: [-0.56 + s * 0.125, -0.34 + i * 0.04, z + 0.016] });
  P.mesh(chipLabel(['LAN', 'XFMR'], 0.18, 0.18, { p: [-0.56, -0.2, z + 0.1115], size: 0.2 }));
  P.add(M.chrome, extrude((() => { const s = new THREE.Shape(); s.absarc(-0.06, 0, 0.05, PI / 2, PI * 1.5); s.absarc(0.06, 0, 0.05, -PI / 2, PI / 2); return s; })(), 0.12, 0.012, 14), { p: [-0.12, 0.34, z + 0.06] });
  dipGeos(P, 0.83, 0.4, z, 0.3, 0.14); P.mesh(chipLabel(['BOOT', 'ROM'], 0.24, 0.11, { p: [0.835, 0.4, z + 0.136], size: 0.27 }));
  for (const [x, y, r, hh] of [[-0.42, 0.4, 0.055, 0.17], [-0.66, 0.4, 0.045, 0.14], [0.98, 0.16, 0.05, 0.15], [0.35, -0.38, 0.045, 0.14]]) addCap(P, x, y, z, { r, h: hh, c: 0x1b2436, seg: 24 });
  const r = rng(12); for (const [x, y] of [[0.24, -0.26], [0.33, -0.26], [-0.32, -0.36], [-0.22, -0.36], [-0.12, -0.36], [0.02, -0.36], [-0.3, 0.22], [-0.3, 0.3], [0.05, 0.24], [0.05, 0.33], [0.62, 0.2], [0.72, 0.2], [0.82, 0.2], [0.99, -0.1], [0.99, -0.2]]) addSMD(P, x, y, z, r() < 0.5, r() < 0.6 ? 1 : 0);
  // jumper pins on their black base
  P.add(M.plastic, rbox(0.52, 0.16, 0.055, 0.012), { p: [NIC.pinX, NIC.pinY, z + 0.028], c: 0x101011 });
  for (let i = -1; i <= 1; i++) P.add(M.gold, rbox(0.034, 0.034, 0.24, 0.007), { p: [NIC.pinX + i * NIC.pitch, NIC.pinY, z + 0.12] });
  // slot bracket with the socket cut-out and bent foot
  const br = sheet({ w: 0.72, h: 1.95, nx: 26, ny: 70, t: 0.02, hole: (u, v) => { const x = (u - 0.5) * 0.72; const y = (v - 0.5) * 1.95; return (x > -0.2 && x < 0.18 && y > -0.2 && y < 0.24) || (x > -0.06 && x < 0.04 && y > 0.4 && y < 0.62 && ((v * 70) | 0) % 2 === 0); },
    deform: (q) => { let p = [q[1], q[0], q[2]]; p = fold(p, 0.86, PI / 2, 0.03); return [p[1] * (p[0] < -0.8 ? 0.62 : 1), p[0], p[2]]; } });
  P.add(tin, br, { p: [-1.15, 0.02, 0.2], r: [0, -PI / 2, 0], c: 0x8f887c }); for (const s of [-1, 1]) P.add(tin, rbox(0.016, 1.5, 0.02, 0.007), { p: [-1.158, 0.0, 0.2 + s * 0.32] }); for (const y of [-0.42, -0.52]) P.add(M.gloss, rbox(0.02, 0.05, 0.09, 0.008), { p: [-1.165, y, 0.2], c: y < -0.5 ? 0xc98a1c : 0x5d8f3a });
  P.add(tin, rbox(0.2, 0.13, 0.016, 0.005), { p: [-1.05, 0.5, z + 0.01] }); P.add(M.steelClean, lathe([[0, 0.03], [0.04, 0.025], [0.05, 0]], 20), { p: [-1.0, 0.5, z + 0.016], r: [PI / 2, 0, 0] });
  P.paths = paths; P.top = z;
  return P;
}
export function jumper() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xe8641a, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2, emissive: 0xff5a10, emissiveIntensity: 0.12 });
  const a = new THREE.Mesh(rbox(0.32, 0.135, 0.2, 0.02, 3), m); const b = new THREE.Mesh(rbox(0.36, 0.045, 0.045, 0.014, 2), m); b.position.z = 0.1; a.castShadow = b.castShadow = true;
  const c = new THREE.Mesh(rbox(0.1, 0.139, 0.09, 0.01), M.gold); c.material = new THREE.MeshStandardMaterial({ color: 0xe9b04f, metalness: 1, roughness: 0.25 }); c.position.z = 0.01;
  g.add(a, b, c); g.userData.mat = m; return g;
}

// ---------- small, instanced debris ----------
function shardPts(r, n, rad, sx = 1, sy = 1) { const o = []; const off = r() * 6; for (let i = 0; i < n; i++) { const a = off + ((i + r.range(-0.3, 0.3)) / n) * PI * 2; const d = rad * r.range(0.45, 1); o.push([Math.cos(a) * d * sx, Math.sin(a) * d * sy]); } return o; }
export function smallKinds() {
  const B = boards(); const out = [];
  const add = (P, share, o = {}) => out.push({ P, share, ...o });
  add(screwPart(), 26, { near: true }); add(screwPart({ gold: true, l: 0.12 }), 14, { near: true });
  { const P = new Part('standoff', 'tiny', 2); const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; if (i) s.lineTo(Math.cos(a) * 0.05, Math.sin(a) * 0.05); else s.moveTo(0.05, 0); } s.holes.push(circleHole(0, 0, 0.024)); P.add(M.gold, extrude(s, 0.12, 0.006, 14)); add(P, 10, { near: true }); }
  for (const bands of [[0x7a3b12, 0x111111, 0xc2541a, 0xc9a227], [0xc9a227, 0x5a2d82, 0x8a1f1f, 0xc9a227]]) {
    const P = new Part('resistor', 'tiny', 1); const b = [[0, -0.115], [0.026, -0.112], [0.04, -0.095], [0.04, -0.062], [0.031, -0.046], [0.031, 0.046], [0.04, 0.062], [0.04, 0.095], [0.026, 0.112], [0, 0.115]].reverse();
    P.add(M.gloss, lathe(b, 20, false), { c: 0xc4a274 }); bands.forEach((c, i) => P.add(M.gloss, cyl(i === 0 || i === 3 ? 0.0408 : 0.0322, i === 0 || i === 3 ? 0.0408 : 0.0322, 0.014, 20, true), { p: [0, [-0.078, -0.022, 0.018, 0.078][i], 0], c }));
    P.add(M.steelClean, wire([[0, 0.11, 0], [0, 0.2, 0], [0.03, 0.27, 0.01], [0.12, 0.3, 0.03]], 0.0085, 14)); P.add(M.steelClean, wire([[0, -0.11, 0], [0.01, -0.22, 0], [-0.04, -0.33, 0.03]], 0.0085, 12)); add(P, 18);
  }
  { const P = new Part('disccap', 'tiny', 1); P.add(M.gloss, new THREE.SphereGeometry(0.1, 24, 16), { s: [1, 1, 0.34], c: 0xb5651d }); for (const s of [-1, 1]) P.add(M.steelClean, wire([[s * 0.04, -0.07, 0], [s * 0.045, -0.17, 0], [s * 0.05 + 0.02, -0.3, 0.04]], 0.008, 12)); add(P, 16); }
  { const P = new Part('cap', 'plastic', 1); addCap(P, 0, 0, -0.12, { r: 0.075, h: 0.24, c: 0x18202f, bulge: true }); for (const s of [-1, 1]) P.add(M.steelClean, wire([[s * 0.03, 0, -0.12], [s * 0.034, 0, -0.2], [s * 0.05, 0.02, -0.28]], 0.007, 10)); add(P, 18); }
  { const P = new Part('chip', 'plastic', 1); dipGeos(P, 0, 0, -0.09, 0.42, 0.17); add(P, 14); }
  { const P = new Part('smallcoil', 'metal', 1.5); torusCoil(P, { R: 0.1, r: 0.04, turns: 15, wr: 0.013, core: 0x8d8430 }); add(P, 9); }
  { // keycap: tapered, dished top
    const P = new Part('key', 'plastic', 0.6); const g = rbox(0.17, 0.17, 0.1, 0.022, 3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = (p.getZ(i) + 0.05) / 0.1; const s = 1 - k * 0.24; let zz = p.getZ(i); if (k > 0.9) { const d = Math.hypot(p.getX(i), p.getY(i)) / 0.09; zz -= 0.012 * Math.max(0, 1 - d * d); } p.setXYZ(i, p.getX(i) * s, p.getY(i) * s + k * 0.008, zz); } g.computeVertexNormals();
    P.add(M.plastic, g, { c: 0xb7aa8c }); P.add(M.plastic, box(0.045, 0.02, 0.06), { p: [0, 0, -0.06], c: 0x8a7f66 }); add(P, 20, { key: true, near: true }); }
  for (let k = 0; k < 5; k++) { // torn metal
    const P = new Part('scrap', 'metal', 1); const r = rng(200 + k); const w = r.range(0.28, 0.75); const h = r.range(0.14, 0.34); const bend = r.range(1.2, 4.5); const tw = r.range(-2.4, 2.4);
    P.add(M.steel, sheet({ w, h, nx: 16, ny: 8, t: 0.014, seed: 300 + k, jag: 0.05, hole: (u, v) => { const e = 0.5 - Math.abs(v - 0.5); return e < 0.16 + 0.18 * Math.sin(u * 13 + k * 2) || Math.abs(u - 0.5) > 0.44 + 0.05 * Math.sin(v * 20 + k); }, tint: (u) => heatTint(u * 1.2 + 0.12),
      deform: (p) => { const a = p[0] * bend; const c = Math.cos(p[0] * tw); const s = Math.sin(p[0] * tw); const y = p[1] * c - p[2] * s; const z = p[1] * s + p[2] * c; return [Math.sin(a) / bend - z * Math.sin(a), y, (1 - Math.cos(a)) / bend + z * Math.cos(a) + Math.sin(p[1] * 16) * 0.012]; } })); add(P, 13);
  }
  for (let k = 0; k < 3; k++) { const P = new Part('pcbbit', 'board', 0.9); const r = rng(400 + k); const g = boardGeo(shardPts(r, 7, 0.24, 1, 0.75), 0.03, 1.4, 1.2); const uv = g.attributes.uv; const ou = r(); const ov = r(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6 + ou * 0.4, uv.getY(i) * 0.6 + ov * 0.4);
    P.add(k === 1 ? B.psu : B.main, g); addSMD(P, 0.02, 0.02, 0.015, true, 1); addSMD(P, -0.07, -0.03, 0.015, false, 0); if (k === 0) addCap(P, 0.06, -0.06, 0.015, { r: 0.035, h: 0.11, seg: 14 }); add(P, 9); }
  for (let k = 0; k < 3; k++) { const P = new Part('casebit', 'plastic', 0.7); const r = rng(500 + k); const c = [0x5f5440, 0x6e6148, 0x4b4436][k]; const pts = shardPts(r, 13, 0.24, 1.15, 0.72); P.add(M.plastic, extrude(poly(pts), 0.034, 0.009, 1, 3), { c });
    P.add(M.plastic, rbox(0.22, 0.012, 0.055, 0.003, 1), { p: [0, 0.03, -0.035], r: [0, 0, r.range(-0.4, 0.4)], c }); if (k !== 1) { P.add(M.plastic, lathe([[0.034, 0], [0.034, 0.08], [0.017, 0.08], [0.017, 0.02], [0, 0.02]], 18), { p: [0.03, -0.045, -0.01], r: [-PI / 2, 0, 0], c }); }
    if (k === 1) for (let i = 0; i < 4; i++) P.add(M.ferrite, rbox(0.15, 0.014, 0.003, 0.001, 1), { p: [0, -0.05 + i * 0.032, 0.0125] }); add(P, 7); }
  for (let k = 0; k < 4; k++) { const P = new Part('glass', 'glass', 0.9); const r = rng(600 + k); const L = r.range(0.2, 0.42); const w = L * r.range(0.26, 0.5); // long splinters with a ground, uneven edge
    const o = [[-L, r.range(-0.2, 0.2) * w], [-L * 0.45, -w * r.range(0.4, 0.8)], [L * 0.1, -w * r.range(0.7, 1)], [L * 0.62, -w * 0.5], [L * r.range(0.7, 1), r.range(-0.1, 0.4) * w], [L * 0.3, w * r.range(0.4, 0.9)], [-L * 0.4, w * r.range(0.25, 0.6)]];
    P.add(glassMat, (() => { const g = extrude(poly(o), 0.02, 0.008, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) * p.getX(i) * 0.16); g.computeVertexNormals(); return g; })()); add(P, 10, { glass: true }); }
  return out;
}

export function screwdriver() {
  const P = new Part('screwdriver', 'metal', 1); const amber = new THREE.MeshPhysicalMaterial({ color: 0xd8780f, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true, emissive: 0xff6a08, emissiveIntensity: 0.05 });
  // fluted acetate handle, tip at the origin, pointing down -y
  const s = new THREE.Shape(); const n = 72; for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2; const r = 0.135 - 0.02 * Math.pow(Math.max(0, Math.cos(a * 6)), 2); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); }
  P.add(amber, extrude(s, 0.78, 0.03, 1, 4), { p: [0, 2.12, 0], r: [PI / 2, 0, 0] });
  P.add(amber, lathe([[0, 0.17], [0.07, 0.16], [0.115, 0.11], [0.12, 0.03], [0.1, 0]], 40, false), { p: [0, 2.49, 0] });
  P.add(amber, lathe([[0.115, 0.1], [0.075, 0.03], [0.085, -0.05], [0.12, -0.09], [0.11, -0.13], [0, -0.13]], 40, false), { p: [0, 1.66, 0] });
  P.add(M.chrome, cyl(0.036, 0.036, 1.46, 24), { p: [0, 0.83, 0] });
  const tip = sheet({ w: 1, h: 1, nx: 6, ny: 8, t: 1, deform: (q) => { const v = q[1] + 0.5; return [q[0] * (0.088 - 0.022 * v), v * 0.16, q[2] * (0.014 + 0.05 * v * v)]; } }); P.add(M.steelClean, tip);
  return P;
}
