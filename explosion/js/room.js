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
  [[690, 74, '#a8451c', 0.0042], [765, 80, '#642614', 0.0065], [850, 66, '#2b110c', 0.009], [925, 50, '#0d0605', 0.014]].forEach(([y, a, col, f], n) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 1024; x += 4) g.lineTo(x, y - Math.abs(Math.sin(x * f + n * 2.1)) * a - Math.sin(x * f * 3.1 + n) * a * 0.22 - Math.sin(x * f * 9) * a * 0.06); g.lineTo(1024, 1024); g.fill(); });
  return tex(c);
}

export function buildRoom() {
  const room = new THREE.Group(); const still = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); room.add(o); return o; };
  const wood = mat({ ...woodTex(), roughness: 1, metalness: 0 }, [0.3, 0.25, 0.003, 0.12]);
  const D = new Part('desk'); D.add(wood, rbox(26, 0.3, 19, 0.05), { p: [1, -0.15, 6] }); const desk = D.build(); { const g = desk.children[0].geometry; const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / 13, p.getZ(i) / 6.5); } still(desk);
  // rough mud-plaster wall with a window opening
  const wall = mat({ color: 0x6b4630, roughness: 0.95, metalness: 0 }, [0.16, 0.2, 0.045, 0.3]); const W = new Part('wall'); const z = -3.4; const wx = -4.1; const wy = 5.0; const ww = 3.8; const wh = 4.6;
  const l = wx - ww / 2; const rr = wx + ww / 2; W.add(wall, box(10, 16, 0.5), { p: [l - 5, 4, z] }); W.add(wall, box(22, 16, 0.5), { p: [rr + 11, 4, z] }); W.add(wall, box(ww, 5, 0.5), { p: [wx, wy + wh / 2 + 2.5, z] }); W.add(wall, box(ww, 6, 0.5), { p: [wx, wy - wh / 2 - 3, z] });
  const fr = 0x2a170d; const F = (w, h, x, y, d = 0.34) => W.add(M.paint, rbox(w, h, d, 0.02), { p: [x, y, z + 0.16], c: fr });
  F(0.2, wh + 0.2, l, wy); F(0.2, wh + 0.2, rr, wy); F(ww + 0.5, 0.2, wx, wy + wh / 2); F(ww + 0.8, 0.22, wx, wy - wh / 2, 0.8); F(0.13, wh, wx, wy, 0.2); F(ww, 0.1, wx, wy + 0.6, 0.18);
  for (let i = 0; i < 7; i++) W.add(M.steel, cyl(0.035, 0.035, wh, 10), { p: [l + 0.32 + i * 0.53, wy, z - 0.06] });
  still(W.build());
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: skyTex(), color: new THREE.Color(2.1, 2.1, 2.1), fog: false })); sky.position.set(-4.6, 6.0, -8); room.add(sky);

  // ---- CRT ----
  const crt = new THREE.Group(); const C = new Part('crt'); const beige = 0x9c8d6c;
  const rr2 = (w, h, r, S = new THREE.Shape()) => { S.moveTo(-w + r, -h); S.lineTo(w - r, -h); S.quadraticCurveTo(w, -h, w, -h + r); S.lineTo(w, h - r); S.quadraticCurveTo(w, h, w - r, h); S.lineTo(-w + r, h); S.quadraticCurveTo(-w, h, -w, h - r); S.lineTo(-w, -h + r); S.quadraticCurveTo(-w, -h, -w + r, -h); return S; };
  const bez = rr2(1.75, 1.5, 0.12); bez.holes.push(new THREE.Path(rr2(1.4, 1.06, 0.16).getPoints(12).reverse().map((p) => new THREE.Vector2(p.x, p.y + 0.12)))); C.add(M.paint, extrude(bez, 0.4, 0.05, 10, 4), { c: beige });
  { const g = rbox(3.3, 2.8, 2.3, 0.2, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (0.9 - p.getZ(i)) / 2)); const s = 1 - 0.42 * k * k; p.setX(i, p.getX(i) * s); p.setY(i, p.getY(i) * s); } g.computeVertexNormals(); C.add(M.paint, g, { p: [0, 0, -1.32], c: beige }); }
  C.add(M.paint, lathe([[0.95, 0], [1.0, 0.05], [0.9, 0.12], [0.4, 0.2], [0.35, 0.42], [0, 0.42]], 48), { p: [0, -1.9, -0.8], c: beige });
  for (let i = 0; i < 4; i++) C.add(M.plastic, rbox(0.13, 0.055, 0.04, 0.012), { p: [0.5 + i * 0.2, -1.24, 0.21], c: 0x6d6148 }); C.add(M.plastic, cyl(0.075, 0.075, 0.05, 24), { p: [1.36, -1.24, 0.21], r: [PI / 2, 0, 0], c: 0x7d7055 });
  crt.add(C.build());
  const [sc, sg] = canvas(1024, 768); sg.fillStyle = '#080300'; sg.fillRect(0, 0, 1024, 768); sg.fillStyle = '#ffa436'; sg.font = '600 37px "JetBrains Mono", Consolas, monospace';
  ['Memory test ........... OK', 'Keyboard .............. OK', 'Primary disk .......... FAILED', '', 'SYSTEM HALTED', '', 'Please take this computer', 'to your nearest repair shop.', '', '_'].forEach((t, i) => sg.fillText(t, 92, 132 + i * 58));
  const sm = new THREE.ShaderMaterial({ uniforms: { map: { value: tex(sc) }, uOn: { value: 1 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D map; uniform float uOn, uT; varying vec2 vUv; varying vec3 vN, vV;
      void main(){ vec2 u = vUv; float sq = mix(.004, 1., smoothstep(0., 1., uOn)); u.y = (u.y - .5) / sq + .5; vec3 c = vec3(0.);
        if (u.y > 0. && u.y < 1.) { c = texture2D(map, u).rgb; c += .35 * texture2D(map, u, 4.).rgb; c = c * (.72 + .28 * sin(u.y * 1500.)) + vec3(.05,.021,.004); c *= .94 + .06 * sin(uT * 47.); c *= mix(5., 1., uOn) * step(.001, uOn); }
        float f = pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 3.); float v = (1. - smoothstep(.35, .78, length(vUv - .5)));
        gl_FragColor = vec4(c * 2.1 * v + vec3(.012,.009,.008) + f * vec3(.3,.12,.03), 1.); }` });
  const scr = new THREE.Mesh(sheet({ w: 2.84, h: 2.16, nx: 24, ny: 18, single: true, deform: (p) => [p[0], p[1], p[2] - (p[0] * p[0] + p[1] * p[1]) * 0.06] }), sm); scr.position.set(0, 0.12, 0.14); crt.add(scr);
  crt.position.set(5.35, 1.92, -0.55); crt.rotation.y = -0.42; still(crt);
  const crtLight = new THREE.PointLight(0xff9436, 5, 9, 1.8); crtLight.position.set(4.5, 2.1, 1.5);

  // ---- keyboard ----
  const K = new Part('kb'); K.add(M.paint, rbox(4.1, 0.16, 1.45, 0.05, 3), { p: [0, 0.1, 0], c: beige }); K.add(M.plastic, rbox(3.9, 0.02, 1.2, 0.01), { p: [0, 0.185, 0.02], c: 0x3a3428 });
  const key = rbox(0.2, 0.13, 0.2, 0.024, 2); { const p = key.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 0.065) / 0.13; p.setX(i, p.getX(i) * (1 - 0.24 * k)); p.setZ(i, p.getZ(i) * (1 - 0.24 * k)); } key.computeVertexNormals(); }
  const kr = rng(5); for (let j = 0; j < 5; j++) for (let i = 0; i < 17; i++) { if (j === 4 && i > 3 && i < 10) { if (i === 4) K.add(M.plastic, key, { p: [-1.8 + 6.5 * 0.226, 0.25, 0.5], s: [6.3, 1, 1], c: 0xb5a888 }); continue; } K.add(M.plastic, key, { p: [-1.8 + i * 0.226, 0.25 + kr() * 0.004, -0.42 + j * 0.23], c: (i === 0 || i > 12 || j === 4) ? 0x8d8165 : 0xb5a888 }); }
  const kb = K.build(); kb.position.set(4.6, 0, 2.6); kb.rotation.y = -0.22; still(kb);

  // ---- the tower, whole and blown ----
  const frame = (blown) => {
    const g = new THREE.Group(); const P = new Part('frame'); const ST = blown ? M.steel : M.steelOld; const e = 0.9; const c0 = 0xd8cfbd;
    const dn = (a, b, x) => Math.exp(-((a - x[0]) ** 2 + (b - x[1]) ** 2) * 1.1);
    const S = (w, h, o) => sheet({ w, h, nx: Math.round(w / 0.07), ny: Math.round(h / 0.07), t: 0.03, ...o });
    P.add(ST, S(4.25, 4.15, { deform: (p) => (blown ? [p[0], p[1], p[2] - dn(p[0], p[1], [-1.2, 1.5]) * 0.5 + Math.sin(p[0] * 4) * 0.03] : p), hole: (u, v, i, j) => i % 11 === 5 && j % 9 === 4 }), { p: [0, 2.12, -0.98] });
    P.add(ST, S(4.25, 1.96, {}), { p: [0, 0.05, 0], r: [-PI / 2, 0, 0] });
    P.add(ST, S(4.25, 1.96, blown ? { jag: 0.06, hole: (u, v) => { const x = (u - 0.32) * 4.25; const y = (v - 0.5) * 1.96; const a = Math.atan2(y, x); return Math.hypot(x, y * 1.1) < 0.62 + 0.24 * Math.sin(a * 5) + 0.1 * Math.sin(a * 11); }, deform: (p) => { const d = Math.hypot(p[0] + 0.76, p[1]); return [p[0], p[1], p[2] + Math.exp(-Math.pow(Math.max(0, d - 0.55), 2) * 3) * 0.75]; } } : {}), { p: [0, 4.24, 0], r: [-PI / 2, 0, 0] });
    P.add(ST, S(1.96, 4.15, { hole: (u, v, i, j) => (v < 0.62 && v > 0.2 && u > 0.25 && u < 0.85 && j % 4 !== 0 && blown && j % 8 < 4) || (v > 0.8 && blown && Math.hypot(u - 0.5, (v - 0.92) * 2) < 0.3), jag: blown ? 0.05 : 0, deform: (p) => (blown ? [p[0], p[1], p[2] + dn(p[0], p[1], [0, 1.6]) * 0.7] : p) }), { p: [-2.12, 2.12, 0], r: [0, -PI / 2, 0] });
    for (const y of [2.05, 2.95, 3.55]) P.add(ST, rbox(1.35, 0.03, 1.7, 0.008), { p: [1.38, y, -0.1] }); P.add(ST, S(1.7, 2.2, { hole: (u, v, i, j) => i % 5 === 2 && j % 6 > 2 }), { p: [0.7, 3.1, -0.1], r: [0, PI / 2, 0] });
    for (const [a, b, w, h] of [[0, 0.09, 4.3, 0.12], [0, 4.2, 4.3, 0.1]]) if (!(blown && b > 1)) P.add(ST, rbox(w, h, 0.04, 0.01), { p: [a, b, 0.96] }); P.add(ST, rbox(0.12, 4.1, 0.04, 0.01), { p: [2.08, 2.12, 0.96] }); if (!blown) P.add(ST, rbox(0.1, 4.1, 0.04, 0.01), { p: [-2.09, 2.12, 0.96] });
    // plastic front with bays and a power button
    P.add(M.paint, rbox(0.3, 4.36, 2.08, 0.09, 4), { p: [2.3, 2.16, 0], c: beige }); for (const y of [3.9, 3.4]) P.add(M.paint, rbox(0.06, 0.42, 1.62, 0.03), { p: [2.45, y, 0], c: 0x8a7c5e }); for (let i = 0; i < 9; i++) P.add(M.ferrite, rbox(0.03, 0.05, 1.3, 0.01), { p: [2.452, 0.5 + i * 0.1, 0] }); for (const [x, zz] of [[-1.7, 0.7], [-1.7, -0.7], [1.8, 0.7], [1.8, -0.7]]) P.add(M.rubber, cyl(0.16, 0.18, 0.06, 20), { p: [x, 0.0, zz], c: 0x101010 });
    P.add(M.gloss, rbox(1.25, 0.42, 1.5, 0.03), { p: [1.36, 3.26, -0.1], c: 0x2a2927 }); // optical drive left in its bay
    g.add(P.build()); return g;
  };
  const whole = new THREE.Group(); const blown = new THREE.Group(); whole.add(frame(false)); blown.add(frame(true)); blown.visible = false;
  // whole power supply, fan grille towards the visitor
  const U = new Part('psu'); const pw = 1.5; const ph = 0.88; U.add(M.steelOld, sheet({ w: pw, h: ph, nx: 60, ny: 36, t: 0.02, hole: (u, v, i, j) => { const x = (u - 0.5) * pw + 0.34; const y = (v - 0.5) * ph; return Math.hypot(x, y) < 0.345; } }), { p: [0, 0, 0.72] });
  U.add(M.steelOld, box(pw, 0.02, 1.44), { p: [0, ph / 2, 0] }); U.add(M.steelOld, box(pw, 0.02, 1.44), { p: [0, -ph / 2, 0] }); for (const s of [-1, 1]) U.add(M.steelOld, box(0.02, ph, 1.44), { p: [s * pw / 2, 0, 0] });
  for (const [x, y] of [[-0.69, 0.38], [0.69, 0.38], [-0.69, -0.38], [0.69, -0.38]]) U.add(M.steelClean, lathe([[0, 0.03], [0.03, 0.026], [0.045, 0]], 18), { p: [x, y, 0.73], r: [PI / 2, 0, 0] });
  const ub = U.build(); const wf = fan({ s: 0.76, grill: true }).build(); wf.position.set(-0.34, 0, 0.62); ub.add(wf);
  ub.add(decal(0.52, 0.46, 900, (g, w, h) => { g.fillStyle = '#d8a313'; g.fillRect(0, 0, w, h); g.fillStyle = '#16130c'; g.fillRect(0, 0, w, h * 0.24); g.fillStyle = '#d8a313'; g.font = `800 ${h * 0.135}px Archivo, Arial`; g.fillText('WARNING', w * 0.27, h * 0.17); g.beginPath(); g.moveTo(w * 0.15, h * 0.03); g.lineTo(w * 0.235, h * 0.2); g.lineTo(w * 0.065, h * 0.2); g.fill();
    g.fillStyle = '#16130c'; g.font = `700 ${h * 0.085}px Archivo, Arial`; ['HAZARDOUS VOLTAGE.', 'NO USER', 'SERVICEABLE PARTS.', 'DO NOT OPEN.'].forEach((t, i) => g.fillText(t, w * 0.06, h * (0.4 + i * 0.155))); }, { p: [0.42, 0, 0.7315] }));
  ub.position.set(-1.34, 3.72, 0.1); whole.add(ub); still(whole); still(blown);
  return { room, whole, blown, screen: sm, crtLight, fanBlades: wf, psuPos: new THREE.Vector3(-1.68, 3.72, 0.95) };
}
