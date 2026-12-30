import * as THREE from 'three';
import { M, quality, canvas, tex, rng, rbox, Part, box, cyl } from './kit.js';
import * as PT from './parts.js';
import { buildRoom } from './room.js';
import { World, Body, Rope, boxColliders } from './physics.js';
import { Flow, Smoke, Sparks, makeDust, makeShaft } from './fx.js';
import { Post } from './post.js';
import { laptop, LaptopScene, letterbox, PostScene, keypadPhone, PhoneScene } from './memories.js';
import { yard, YardScene, airportDoor, DoorScene } from './memories2.js';
import { tableTennisBall, shuttlecock, volleyball, landline } from './playthings.js';
import { himal } from './hero.js';
import * as snd from './audio.js';
import { hostNepal, go, makeMap, warmUp } from './shell.js';
import { openGuide, guideSeen } from './guide.js';
import { Orbit } from './orbit.js';

performance.mark('t_main');
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('calm');
const light = params.get('q') === 'low' || (params.get('q') !== 'high' && (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560));

const mid = !light; // shared-graphics laptops get a lighter setup unless the GPU is known to be strong
const canvasEl = $('stage');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance' }); } catch (e) { fail(); throw e; }
function fail() { $('fallback').hidden = false; document.body.classList.remove('loading'); }
const gpu = (() => { const g = renderer.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; })();
const strong = params.get('q') === 'high' || (mid && /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M|Arc/i.test(gpu)); quality.fast = !strong; if (!strong) M.gloss.clearcoat = 0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = strong ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.setClearColor(0x000000, 1); renderer.autoClear = false; renderer.debug.checkShaderErrors = params.get('debug') === 'shaders'; /* asking for the logs makes the browser wait for every shader */
canvasEl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); });

performance.mark('t_gl');
const post = new Post(renderer, light ? { samples: 2, taps: 20, smoke: 0.34, plain: true } : strong ? { samples: 4, taps: 56, smoke: 0.5 } : { samples: 2, taps: 26, smoke: 0.36, plain: true });
const warmed = [post.warm()]; // the graphics driver builds shaders on its own threads, so it gets work while the parts are made here
const compile = (o, to = scene) => { renderer.setRenderTarget(post.probe); const job = renderer.compileAsync(o, camera, to); renderer.setRenderTarget(null); return job; };
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0605, 0.022);
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60); const ROOM = [-11, 0.5, -11, 13, 11, 15]; // the camera stays in here when it is turned
const C = v3(-1.5, 3.75, 0.35); // centre of the blast

const step = window.loadStep || (() => 0); const nap = () => new Promise((r) => setTimeout(r)); // lets the page draw between two pieces of work
await Promise.race([(window.fontsReady || Promise.resolve()).then(() => Promise.all(['800 40px Archivo', '700 40px Archivo', '600 40px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => 0)))), new Promise((r) => setTimeout(r, 900))]); // labels are painted with these, but never wait long
step(0.4); await nap();

performance.mark('t_fonts');
// ---------- light ----------
{ // studio-style reflections: a hot window, a dim ceiling, thin strips that slide over metal edges
  const e = new THREE.Scene(); e.background = new THREE.Color(0x060403); const S = (w, h, col, k, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
  S(5, 6, 0xff7a2a, 9, [-8, 3, -6]); S(9, 5, 0xffe2c4, 1.1, [2, 10, 2]); S(0.9, 9, 0xfff0dc, 7, [8, 2, 5]); S(7, 1, 0xffd2a4, 4.5, [-3, 5, 9]); S(10, 6, 0x7a2a10, 1.2, [0, -7, 2]); S(5, 5, 0x5a6068, 0.8, [9, 4, -7]); S(2, 2, 0xffa050, 12, [-4, -1, 8]);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, 0.02).texture; pm.dispose();
}
const shadow = (l, size, r, far) => { l.castShadow = true; l.shadow.mapSize.set(size, size); const c = l.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.5; c.far = far; l.shadow.bias = -0.0006; l.shadow.normalBias = strong ? 0.014 : 0.028; l.shadow.radius = 4; };
const sun = new THREE.DirectionalLight(0xff8a3c, 7); sun.position.set(-8.6, 10.6, -10.2); sun.target.position.set(-0.8, 0.6, 1.6); if (strong) shadow(sun, 2048, 8, 30); scene.add(sun, sun.target);
const key = new THREE.DirectionalLight(0xffd9b8, 0.5); shadow(key, strong ? 2048 : light ? 1024 : 1280, 8, 30); scene.add(key, key.target);
const ember = new THREE.PointLight(0xff5516, 0, 8.5, 1.5); ember.position.copy(C); scene.add(ember);
const psuGlow = new THREE.PointLight(0xff7a28, 5, 4.5, 1.8); psuGlow.position.set(-1.2, 3.1, 0.5); scene.add(psuGlow);
const torch = psuGlow; // before the blast it glows in the PSU, afterwards it follows the pointer
let nicLight;

performance.mark('t_env'); step(0.45); await nap();
// ---------- room ----------
const R = buildRoom(); scene.add(R.room); nicLight = R.crtLight; const crtHome = nicLight.position.clone(); scene.add(nicLight); const shaft = makeShaft(); scene.add(shaft);

// ---------- camera path ----------
const NQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, -0.46, 0.07)); const NP = v3(2.9, 3.15, 2.5);
const nw = (x, y, z) => v3(x, y, z).applyQuaternion(NQ).add(NP);
const qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)); const frameAt = (P, Q) => (x, y, z) => v3(x, y, z).applyQuaternion(Q).add(P);
const HP = v3(5.0, 5.7, 3.0); const HQ = qe(0.4, -0.35, 0.04); const hw = frameAt(HP, HQ); // Dad's laptop
const MP = v3(-0.7, 1.85, 5.0); const MQ = qe(-0.04, 0.12, 0.02); const mw = frameAt(MP, MQ); // the letterbox
const FP = v3(-5.3, 6.0, 3.3); const FQ = qe(-0.05, 0.3, 0.04); const fw = frameAt(FP, FQ); // Dad's phone
const YP = v3(-0.4, 10.2, 3.6); const YQ = qe(0, -0.1, 0).multiply(qe(-Math.PI / 2 + 0.5, 0, 0)); const yw = frameAt(YP, YQ); // the recycling yard
const AP = v3(6.6, 10.2, 3.6); const AQ = qe(-0.02, -0.16, 0.015); const aw = frameAt(AP, AQ); // the airport door
// the stops, by name
const I = { freeze: 0, laptop: 4, photo: 5, phone: 6, yard: 7, door: 8, end: 9 };
// pos, look, fov, focus distance (0 = look point), aperture, portrait pull-back, frame shift x/y
const INTRO = { p: v3(1.35, 3.05, 11.2), l: v3(0.95, 2.35, 0), fov: 33, f: 0, a: 1.1, k: 1.12, sx: -0.13, sy: 0.02 };
const PUSH = { p: v3(-0.5, 3.75, 6.4), l: v3(-0.95, 3.35, 0), fov: 33, f: 0, a: 1.5, k: 0.92, sx: -0.1, sy: 0.05 };
const PATH = [
  { p: v3(0.2, 3.6, 13.2), l: v3(-0.1, 3.75, 0), fov: 38, f: 8.2, a: 0.95, k: 0.85, sx: -0.05, sy: 0 },
  { p: v3(-1.5, 3.5, 9.3), l: v3(-1.25, 3.85, 0.5), fov: 38, f: 4.2, a: 0.85, k: 0.85, sx: 0, sy: 0 },
  { p: v3(-2.35, 4.3, 6.2), l: v3(-0.7, 3.95, 1.3), fov: 38, f: 3.0, a: 0.6, k: 0.95, sx: 0, sy: 0 },
  { p: v3(-0.35, 4.75, 5.35), l: v3(1.9, 3.7, 2.0), fov: 37, f: 2.4, a: 0.55, k: 0.95, sx: 0, sy: 0 },
  { p: hw(0.1, 1.1, 4.9), l: hw(0.05, 0.8, 0), fov: 35, f: 4.9, a: 0.55, k: 0.96, sx: -0.17, sy: 0 },
  { p: mw(0.15, 0.35, 4.3), l: mw(0.1, 0.18, 0), fov: 35, f: 4.0, a: 0.6, k: 1.3, sx: -0.17, sy: 0 },
  { p: fw(0.1, 0.1, 5.3), l: fw(0.05, 0.3, 0), fov: 35, f: 5.2, a: 0.6, k: 0.92, sx: -0.17, sy: 0 },
  { p: yw(0.1, -2.75, 3.3), l: yw(0.0, 0.02, 0.1), fov: 35, f: 4.0, a: 0.5, k: 0.96, sx: -0.17, sy: 0 },
  { p: aw(0.2, 0.05, 5.6), l: aw(0.0, 0.08, 0), fov: 35, f: 5.0, a: 0.5, k: 0.94, sx: -0.17, sy: 0 },
  { p: aw(0.0, 0.0, 2.3), l: aw(0.0, 0.0, -1.2), fov: 38, f: 2.4, a: 0.4, k: 0.94, sx: 0, sy: 0 },
];
// what the camera is looking at per stop: place, how much room its view needs, how wide the sharp shadow is
const SUBJ = { [I.laptop]: [HP, 1.7, 2.2], [I.photo]: [MP, 1.5, 1.8], [I.phone]: [FP, 2.0, 2.3], [I.yard]: [YP, 1.9, 2.2], [I.door]: [AP, 1.9, 2.4] }; const HANDS = Object.keys(SUBJ).map(Number);
// scroll position in screens → stop on the path
const KEYS = [[0.5, 0], [2.0, 4], [2.9, 4], [3.8, 5], [4.7, 5], [5.6, 6], [6.5, 6], [7.4, 7], [8.3, 7], [9.2, 8], [10.4, 8], [11, 9]]; const SCREENS = 11; // style.css: main is (SCREENS + 1) * 100vh
const curveP = new THREE.CatmullRomCurve3(PATH.map((k) => k.p), false, 'centripetal'); const curveL = new THREE.CatmullRomCurve3(PATH.map((k) => k.l), false, 'centripetal');
const shot = { p: v3(0, 0, 0), l: v3(0, 0, 0), fov: 35, f: 5, a: 1, k: 1, sx: 0, sy: 0 };
const NUM = ['fov', 'f', 'a', 'k', 'sx', 'sy', 'w']; // w: half the width the picture needs beside the text
for (const q of [INTRO, PUSH, ...PATH]) q.w = 0; { const w = { laptop: 1.42, photo: 1.42, phone: 1.75, yard: 1.62, door: 1.7 }; for (const n in w) PATH[I[n]].w = w[n]; }
const setShot = (out, A, B, k) => { out.p.lerpVectors(A.p, B.p, k); out.l.lerpVectors(A.l, B.l, k); for (const n of NUM) out[n] = mix(A[n] || A.p.distanceTo(A.l), B[n] || (n === 'f' ? B.p.distanceTo(B.l) : 0), k); if (!A.sx || !B.sx) { out.sx = mix(A.sx, B.sx, k); } out.sy = mix(A.sy, B.sy, k); return out; };
const tmpA = { p: v3(0, 0, 0), l: v3(0, 0, 0) };
function pathShot(u, out) { // eases into every stop
  const n = PATH.length - 1; const x = clamp(u) * n; const i = Math.min(n - 1, Math.floor(x)); const f = x - i; const e = mix(f, smooth(f), 0.55); const t = (i + e) / n;
  setShot(out, PATH[i], PATH[i + 1], e); curveP.getPoint(t, out.p); curveL.getPoint(t, out.l); if (i >= I.laptop && i < I.door) out.p.z += Math.sin(e * Math.PI) * 1.4; return out;
}

performance.mark('t_room'); warmed.push(compile(scene)); step(0.55);
// ---------- parts ----------
const world = new World(); const heroes = [];
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
function hero(obj, o) {
  const b = new Body({ cols: boxColliders(obj.userData.box), mass: 1, sound: obj.userData.sound, k: o.k, name: obj.name });
  const s = obj.userData.box.getSize(v3(0, 0, 0)); b.mass = clamp(obj.userData.density * Math.cbrt(s.x * s.y * s.z + 0.004) * 2.6, 0.25, 9); b.inertia = 0.32 * b.mass * b.radius * b.radius;
  b.home.set(...o.at); b.homeQ.copy(o.q || E(...o.r)); const st = o.from; b.start.copy(st ? v3(...st) : C); b.startQ.copy(o.fromQ || (o.fromR ? E(...o.fromR) : st ? E(0, 0, 0) : b.homeQ)); b.spin.set(...(o.spin || [0, 0, 0])); b.size = s.length() * 0.5; b.obj = obj; b.hiddenBefore = !st || !!o.hide; b.delay = o.delay || 0; b.range = o.range; b.still = !!o.still;
  obj.visible = !b.hiddenBefore && !b.range; b.pos.copy(b.start); b.q.copy(b.startQ); world.add(b); heroes.push(b); scene.add(obj); return b;
}
const bd = [0, 1, 2].map((i) => { const P = PT.motherboard(i); return [P.build(), P.center]; }); const BO = [-0.62, 1.78, -0.88]; const bAt = (i) => [BO[0] + bd[i][1][0], BO[1] + bd[i][1][1], BO[2]];
hero(bd[0][0], { at: [1.15, 5.35, 2.5], r: [-0.45, -0.3, 0.5], from: bAt(0), spin: [1, 0, 0] });
hero(bd[1][0], { at: [1.35, 1.75, 2.9], r: [-0.62, 0.35, -0.3], from: bAt(1), spin: [0, 1, 0] });
hero(bd[2][0], { at: [4.9, 3.6, 0.7], r: [0.25, -0.7, 0.35], from: bAt(2), spin: [0, 0, 1] });
hero(PT.cooler().build(), { at: [3.3, 1.75, 6.2], r: [0.7, 0.6, 0.25], from: [-0.82, 2.7, -0.72], spin: [1, 1, 0] });
hero(PT.fan({ s: 0.82 }).build(), { at: [-0.45, 4.35, 6.3], r: [0.22, 0.55, 0.3], from: [-0.82, 2.7, -0.12], spin: [0, 0, 2] });
hero(PT.ram().build(), { at: [-2.75, 5.35, 3.6], r: [0.35, 0.5, -0.45], from: [0.1, 2.96, -0.66], fromR: [Math.PI / 2, 0, 0], spin: [0, 1, 1] });
hero(PT.ram().build(), { at: [2.55, 4.75, 4.0], r: [-0.5, -0.5, 0.75], from: [0.1, 2.82, -0.66], fromR: [Math.PI / 2, 0, 0], spin: [1, 0, 1] });
hero(PT.hdd().build(), { at: [-3.9, 3.6, 2.8], r: [-0.22, 0.34, 1.52], from: [1.36, 2.5, -0.1], fromR: [-Math.PI / 2, 0, Math.PI / 2], spin: [0, 1, 0] });
hero(PT.disc().build(), { at: [1.15, 1.2, 6.9], r: [-0.5, -0.45, 0.1], from: [1.36, 3.4, 0], fromR: [Math.PI / 2, 0, 0], spin: [1, 0, 0] });
// things to play with
const llP = landline(); const DESK = v3(1.4, 0, 1.95); const llB = hero(llP.build(), { at: [5.5, 2.75, 2.4], r: [0.75, -0.5, 0.35], from: DESK.toArray(), fromR: [0, -0.3, 0], spin: [1, 1, 0] }); llB.shrink = true;
step(0.6);
const sd = PT.screwdriver().build(); sd.children[0].castShadow = true;
const sdB = hero(sd, { at: [0.9, 6.35, 3.5], r: [0.25, 0.3, 2.15], from: [R.psuPos.x, R.psuPos.y, 0.6], spin: [0, 0, 1] });

performance.mark('t_heroes'); step(0.7);
const rand = rng(1234); const sets = []; const BALLS = []; const tall = innerWidth < innerHeight;
// ---------- cables ----------
const ropes = [];
const curvePts = (pts, n) => new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : v3(...p)))).getSpacedPoints(n - 1);
class Cable {
  /** strands: list of colours twisted round one rope · flat: ribbon width */
  constructor(o) {
    this.o = o; const n = o.n || 26; this.rope = new Rope({ n, home: curvePts(o.home, n), start: curvePts(o.start, n), pinA: o.pinA, r: o.r, stiff: o.stiff }); this.sub = light ? 2 : 3; this.rings = (n - 1) * this.sub + 1; this.rad = o.flat ? 2 : light ? 5 : 7; const S = o.flat ? 1 : o.strands.length; this.S = S;
    const vpr = o.flat ? 4 : this.rad + 1; const nv = this.rings * vpr * S; this.pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage); const uv = new Float32Array(nv * 2); const col = new Float32Array(nv * 3).fill(1); const idx = []; const cc = new THREE.Color();
    for (let s = 0; s < S; s++) { if (!o.flat) cc.set(o.strands[s]); for (let i = 0; i < this.rings; i++) for (let k = 0; k < vpr; k++) { const a = (s * this.rings + i) * vpr + k; if (!o.flat) cc.toArray(col, a * 3); uv[a * 2] = o.flat ? k % 2 : k / this.rad; uv[a * 2 + 1] = i / this.rings; if (i < this.rings - 1) { const b = a + vpr; if (o.flat) { if (k === 0) idx.push(a, b, a + 1, a + 1, b, b + 1); if (k === 2) idx.push(a, a + 1, b, a + 1, b + 1, b); } else if (k < this.rad) idx.push(a, a + 1, b, a + 1, b + 1, b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, o.flat ? ribbonMat() : M.rubber); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; scene.add(this.mesh); this.end = o.end; if (this.end) scene.add(this.end); this.vpr = vpr; this.t = v3(0, 0, 0); ropes.push(this);
  }
  draw() {
    const { rope, rings, sub, S, o, vpr } = this; const p = rope.p; const N = p.length; const P = this.pos.array; const Q = this.nor.array; const T = _t; const U = _u; const W = _w; U.set(0.13, 0.97, 0.21);
    for (let i = 0; i < rings; i++) {
      const x = i / sub; const j = Math.min(N - 2, Math.floor(x)); const f = x - j; const a = p[Math.max(0, j - 1)]; const b = p[j]; const c = p[j + 1]; const d = p[Math.min(N - 1, j + 2)]; const f2 = f * f; const f3 = f2 * f;
      const w0 = -0.5 * f3 + f2 - 0.5 * f; const w1 = 1.5 * f3 - 2.5 * f2 + 1; const w2 = -1.5 * f3 + 2 * f2 + 0.5 * f; const w3 = 0.5 * f3 - 0.5 * f2; const d0 = -1.5 * f2 + 2 * f - 0.5; const d1 = 4.5 * f2 - 5 * f; const d2 = -4.5 * f2 + 4 * f + 0.5; const d3 = 1.5 * f2 - f;
      const cx = a.x * w0 + b.x * w1 + c.x * w2 + d.x * w3; const cy = a.y * w0 + b.y * w1 + c.y * w2 + d.y * w3; const cz = a.z * w0 + b.z * w1 + c.z * w2 + d.z * w3;
      T.set(a.x * d0 + b.x * d1 + c.x * d2 + d.x * d3, a.y * d0 + b.y * d1 + c.y * d2 + d.y * d3, a.z * d0 + b.z * d1 + c.z * d2 + d.z * d3).normalize(); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
      const along = i / (rings - 1); const fray = 1 + Math.pow(along, 9) * (o.fray || 0);
      if (o.flat) { const tw = Math.sin(along * 5 + (o.phase || 0)) * 0.7 + along * (o.twist || 0); const ca = Math.cos(tw); const sa = Math.sin(tw); const h = o.flat / 2; const nx = -U.x * sa + W.x * ca; const ny = -U.y * sa + W.y * ca; const nz = -U.z * sa + W.z * ca; const ux = U.x * ca + W.x * sa; const uy = U.y * ca + W.y * sa; const uz = U.z * ca + W.z * sa;
        for (let k = 0; k < 4; k++) { const s = k % 2 ? h : -h; const e = k < 2 ? 0.008 : -0.008; const q = (i * 4 + k) * 3; P[q] = cx + ux * s + nx * e; P[q + 1] = cy + uy * s + ny * e; P[q + 2] = cz + uz * s + nz * e; const m = k < 2 ? 1 : -1; Q[q] = nx * m; Q[q + 1] = ny * m; Q[q + 2] = nz * m; } } else {
        for (let s = 0; s < S; s++) { const sa = S > 1 ? (s / S) * 6.283 + along * 7 : 0; const so = S > 1 ? o.r * (S > 3 ? 1.55 : 1.18) * fray : 0; const ox = (U.x * Math.cos(sa) + W.x * Math.sin(sa)) * so; const oy = (U.y * Math.cos(sa) + W.y * Math.sin(sa)) * so; const oz = (U.z * Math.cos(sa) + W.z * Math.sin(sa)) * so;
          for (let k = 0; k < vpr; k++) { const an = (k / this.rad) * 6.2832; const c1 = Math.cos(an); const s1 = Math.sin(an); const q = ((s * rings + i) * vpr + k) * 3; const nx = U.x * c1 + W.x * s1; const ny = U.y * c1 + W.y * s1; const nz = U.z * c1 + W.z * s1; P[q] = cx + ox + nx * o.r; P[q + 1] = cy + oy + ny * o.r; P[q + 2] = cz + oz + nz * o.r; Q[q] = nx; Q[q + 1] = ny; Q[q + 2] = nz; } } }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true; if (this.end) { this.end.position.copy(p[N - 1]); _m.makeBasis(U, T, W.negate()); this.end.quaternion.setFromRotationMatrix(_m); }
  }
}
const _t = v3(0, 0, 0); const _u = v3(0, 0, 0); const _w = v3(0, 0, 0); const _m = new THREE.Matrix4();
let rib; function ribbonMat() {
  if (rib) return rib; const [c, g] = canvas(640, 8); for (let i = 0; i < 40; i++) { const k = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); const a = i === 0 ? ['#3a0b06', '#b32c18', '#3a0b06'] : ['#4b4740', '#a39c8e', '#4b4740']; a.forEach((q, n) => k.addColorStop(n / 2, q)); g.fillStyle = k; g.fillRect(i * 16, 0, 16, 8); } rib = M.plastic.clone(); rib.map = tex(c); rib.vertexColors = false; rib.roughness = 0.42; rib.userData = { g: { value: new THREE.Vector4(0.9, 0.25, 0.001, 0.2) } }; rib.onBeforeCompile = M.plastic.onBeforeCompile; rib.customProgramCacheKey = M.plastic.customProgramCacheKey; return rib;
}
function molex() { const P = new Part('molex', 'plastic'); P.add(M.plastic, rbox(0.42, 0.2, 0.13, 0.02), { p: [0, 0.08, 0], c: 0xd9cfb8 }); P.add(M.plastic, box(0.38, 0.04, 0.1), { p: [0, 0.172, 0], c: 0x2a2620 }); for (let i = 0; i < 4; i++) P.add(M.gold, cyl(0.022, 0.022, 0.06, 12), { p: [-0.144 + i * 0.096, 0.18, 0] }); return P.build(); }
function plug() { const P = new Part('plug', 'plastic'); P.add(M.plastic, rbox(0.62, 0.17, 0.12, 0.016), { p: [0, 0.05, 0], c: 0x151515 }); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) P.add(M.gold, box(0.014, 0.012, 0.014), { p: [-0.255 + i * 0.034, 0.134, s * 0.02] }); return P.build(); }
function rj45() { const P = new Part('rj', 'plastic'); const cl = new THREE.MeshPhysicalMaterial({ color: 0xd8cbb8, roughness: 0.12, transparent: true, opacity: 0.55, vertexColors: true, clearcoat: 1 }); P.add(cl, rbox(0.23, 0.42, 0.19, 0.012), { p: [0, 0.1, 0] }); for (let i = 0; i < 8; i++) P.add(M.gold, box(0.013, 0.1, 0.012), { p: [-0.07 + i * 0.02, 0.24, 0.092] }); return P.build(); }
const YR = [0xd9a514, 0x111111, 0x111111, 0xb3200f]; const out = [-0.7, 3.55, 0.3];
const cab = (o) => new Cable({ r: 0.027, ...o });
cab({ strands: YR, start: [out, [-0.2, 3.3, 0.6], [0.3, 2.6, 0.5], [0.9, 2.45, 0.3]], home: [[-1.0, 3.9, 1.9], [-0.2, 4.9, 2.6], [0.6, 4.0, 3.0], [1.6, 4.35, 3.4], [1.95, 5.25, 4.4]], end: molex() });
cab({ strands: YR, start: [out, [0, 3.0, 0.7], [0.5, 1.6, 0.6], [0.2, 0.8, 0.4]], home: [[-1.9, 3.9, 1.4], [-2.3, 2.6, 1.8], [-3.0, 1.5, 2.9], [-3.4, 1.0, 3.6], [-4.0, 1.7, 4.0]], end: molex() });
cab({ strands: [0xc2570c, 0xb3200f, 0x111111, 0xd9a514, 0x8f8a80, 0x111111, 0xb3200f], n: 28, start: [out, [-0.1, 3.0, 0.5], [0.4, 2.6, 0.3], [0.5, 2.5, -0.4]], home: [[-1.4, 4.2, 1.2], [-1.0, 5.3, 1.3], [0.3, 6.1, 1.8], [2.0, 6.0, 2.7], [3.2, 5.0, 2.6]], fray: 2.2, end: plug() });
if (!light) cab({ strands: [0x111111, 0xb3200f], r: 0.022, start: [out, [-0.8, 2.6, 0.8], [-0.4, 1.2, 0.7], [0.3, 0.5, 0.6]], home: [[-1.7, 3.4, 1.6], [-2.6, 2.1, 2.2], [-1.6, 1.3, 3.6], [-0.4, 1.8, 4.6], [0.2, 3.0, 5.2]], fray: 5 });
cab({ flat: 0.56, phase: 0.4, twist: 1.6, start: [[0.35, 0.8, -0.6], [0.7, 1.3, 0.5], [0.8, 2.1, 0.8], [1.0, 2.6, 0.6]], home: [[-0.4, 3.3, 2.2], [0.4, 3.0, 2.8], [0.6, 3.9, 3.2], [0.0, 4.3, 3.6], [-0.6, 3.6, 3.9]], end: plug() });
if (!light) cab({ flat: 0.56, phase: 2.2, twist: -2.1, start: [[0.35, 0.6, -0.6], [0.7, 1.5, 0.7], [0.85, 2.7, 0.9], [1.0, 3.3, 0.7]], home: [[3.9, 2.2, 0.9], [4.6, 3.3, 1.7], [3.6, 4.3, 1.9], [2.9, 4.6, 2.6], [2.3, 5.4, 2.4]], end: plug() });
cab({ strands: [0xa89b86], r: 0.05, n: 24, start: [[-2.4, 1.89, -0.2], [-2.6, 1.2, -0.6], [-2.9, 0.3, -0.8], [-3.6, 0.1, -1.4]], home: [nw(-1.42, 0.06, 0.2), nw(-1.8, -0.02, 0.3), nw(-2.1, -0.65, 0.2), nw(-1.4, -1.2, -0.6), nw(-2.4, -1.7, -1.6)], end: rj45() });

// ---------- atmosphere ----------
const flow = new Flow(renderer); const smoke = new Smoke(light ? 34 : strong ? 90 : 64, C, flow); const sparks = new Sparks(light ? 460 : 1500, C); sparks.mesh.renderOrder = 4; scene.add(sparks.mesh);
const dust = makeDust(light ? 260 : 900, flow); dust.renderOrder = 6; scene.add(dust);
world.onHit = (a, b, p, v) => { const small = a.size < b.size ? a : b; const big = small === a ? b : a; snd.hit(small.sound, clamp(v / 5, 0.08, 1), small.size); if (v > 1.4) snd.hit(big.sound, clamp(v / 8, 0.05, 0.8), big.size); const m = ['metal', 'heavy', 'tiny']; if (v > 1.6 && m.includes(a.sound) && m.includes(b.sound)) sparks.emit(p, v * 0.55); };

// ---------- hands-on stops ----------
const fx = (p, k) => sparks.emit(p, k); const capEl = (id) => ({ root: $('cap-' + id), state: $('state-' + id), bars: [] });
let lapS; let postS; let phoneS; let yardS; let doorS; let yardB; let doorB; const MEM = []; // filled in after the first picture, see build()
let ready = false; let all = false; // ready: the blast can go off · all: every scene is there

// ---------- sizing ----------
let W = 0; let H = 0; let dpr = 1; const LEVELS = strong ? [1, 0.84, 0.7, 0.6] : [1, 0.77, 0.65, 0.54, 0.46]; const LOW = LEVELS.length - 1; let level = strong ? 0 : 1;
// the canvas keeps its size; only the picture drawn into it gets coarser, from buffers that already exist
function setLevel(i) { level = i; const t = post.use(i); sparks.u.uRes.value.set(t.w, t.h); dust.material.uniforms.uH.value = t.h; }
function resize() { W = canvasEl.clientWidth; H = canvasEl.clientHeight; dpr = Math.min(devicePixelRatio || 1, light ? 1.5 : 1.75); const cap = Math.sqrt((light ? 0.8e6 : strong ? 3.2e6 : 1.7e6) / (W * H * dpr * dpr)); if (cap < 1) dpr *= cap; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); post.size(renderer.domElement.width, renderer.domElement.height, LEVELS); setLevel(level); }
new ResizeObserver(resize).observe(canvasEl); resize();

// ---------- state ----------
let state = 'idle'; let stT = 0; let s = 0; let boomP = 0; let shake = 0; let flash = 0; let now = 0; let camU = 0; let introK = 0; let camInit = false; let camT = 0; let near = {}; let act = null; let rattle = 0; let leverT = 0; let yS = 0; let jumpT = 0; let lastP = 0; const wave = { t: 9, p: v3(0, 0, 0), k: 0 };
const camFrom = { p: v3(0, 0, 0), l: v3(0, 0, 0) }; const cur = { p: v3(0, 0, 0), l: v3(0, 0, 0), fov: 33, f: 9, a: 1, k: 1, sx: 0, sy: 0, w: 0 }; NUM.forEach((n) => { camFrom[n] = 0; });
const copyShot = (a, b) => { a.p.copy(b.p); a.l.copy(b.l); NUM.forEach((n) => { a[n] = b[n]; }); };
const mainEl = document.querySelector('main'); const screenH = () => (mainEl.offsetHeight - innerHeight) / SCREENS; // how far to scroll for one step of KEYS
const prog = () => scrollY / (screenH() || 1); // in screens
const goal = (y) => (all ? route(y) : Math.min(route(y), I.phone)); // the camera waits for scenes that are still being made
const route = (y) => { const a = clamp(boomP + 0.07, 0.36, 0.7); if (y <= a) return 0; for (let i = 1; i < KEYS.length; i++) { const [y1, t1] = KEYS[i]; if (y <= y1) { const y0 = i === 1 ? a : KEYS[i - 1][0]; const t0 = KEYS[i - 1][1]; return t0 + ((y - y0) / (y1 - y0)) * (t1 - t0); } } return I.end; };
const veil = (fn) => { $('veil').classList.add('on'); setTimeout(() => { fn(); setTimeout(() => $('veil').classList.remove('on'), 60); }, 360); };
let glide = 0; const stopGlide = () => { if (glide) cancelAnimationFrame(glide); glide = 0; };
/** goes on to a place in the page by itself; any touch, wheel or key hands the page back */
function flyTo(screens, ms = 2600) { const to = screens * screenH(); if (reduce) { scrollTo({ top: to, behavior: 'instant' }); return; } stopGlide(); const from = scrollY; const t0 = performance.now(); const step = (t) => { const k = clamp((t - t0) / ms); scrollTo({ top: mix(from, to, k * k * (3 - 2 * k)), behavior: 'instant' }); glide = k < 1 ? requestAnimationFrame(step) : 0; }; glide = requestAnimationFrame(step); }
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stopGlide, { passive: true, capture: true });
const isOut = () => state === 'boom' || state === 'frozen'; const nearStop = (i) => (isOut() ? smooth((0.56 - Math.abs(camT - i)) / 0.5) : 0); const at = (i) => state === 'frozen' && nearStop(i) > 0.75;

const sdRest = { p: v3(0.35, 2.75, 3.6), d: v3(0.62, -0.1, 0.78).normalize() }; const sdPos = sdRest.p.clone(); const sdDir = sdRest.d.clone(); const sdGoal = sdRest.p.clone(); const UP = v3(0, 1, 0); let sdHeld = false; const pokeDir = v3(0.42, -0.06, 0.9).normalize();
function poke() { if (state !== 'idle') return; snd.start(); state = 'poke'; stT = 0; sdHeld = false; canvasEl.classList.remove('grabbing'); $('cap-intro').classList.remove('on'); }
/** quiet: the visitor jumped ahead, so the blast has already happened when the picture comes back */
function boom(quiet) {
  boomP = prog(); R.whole.visible = false; R.blown.visible = true; R.kWhole.visible = false; R.kBlown.visible = true; R.screen.uniforms.uCr.value = 1; rattle = 1; wave.t = 0; wave.k = 1.2; wave.p.copy(C); camT = 0; R.screen.uniforms.uOn.value = 1; for (const b of world.bodies) if (b.hiddenBefore || b === sdB) if (b.obj) b.obj.visible = true; for (const q of sets) q.meshes.forEach((m) => { m.visible = true; }); sdB.start.copy(sdPos); sdB.startQ.copy(sd.quaternion); copyShot(camFrom, cur); snd.nearBuzz(0); $('live').textContent = 'Kaboom. The parts hang frozen in the air.';
  if (quiet) { rattle = 0; wave.t = 9; state = 'frozen'; settle(); land(); return; }
  if (reduce) { state = 'boom'; stT = 99; s = 1; camU = 0; snd.hit('heavy', 0.6, 0.8); return; } state = 'boom'; stT = 0; flash = 1.5; shake = 1; snd.boom(); setTimeout(() => { if (state === 'boom') snd.freeze(); }, 520); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([90, 40, 160]);
}
const settle = () => { s = 1; camU = 0; for (const b of world.bodies) { b.pos.copy(b.home); b.q.copy(b.homeQ); b.sync(); } };
/** puts the camera where the page is scrolled to, without flying there */
function land() { const p = prog(); yS = p; camT = goal(p); jumpT = 0; $('veil').classList.remove('on'); }
function reset() { state = 'idle'; s = 0; yS = jumpT = 0; $('veil').classList.remove('on'); camT = 0; near = {}; R.kWhole.visible = true; R.kBlown.visible = false; R.screen.uniforms.uCr.value = R.screen.uniforms.uNew.value = 0; R.crt.position.y = 1.92; camInit = false; MEM.forEach(([, m]) => m.leave()); ringT = 0; $('state-play').textContent = ''; introK = 0; ropes.forEach((c) => { c.done = false; c.mesh.visible = true; if (c.end) c.end.visible = true; }); heroes.forEach((h) => h.obj.scale.setScalar(1)); R.whole.visible = true; R.blown.visible = false; R.screen.uniforms.uOn.value = 1; hideBefore(); sdPos.copy(sdRest.p); sdGoal.copy(sdRest.p); camU = 0; for (const b of world.bodies) { b.awake = false; b.vel.set(0, 0, 0); b.ang.set(0, 0, 0); } }
function hideBefore() { for (const b of heroes) b.obj.visible = !b.hiddenBefore && !b.range; for (const q of sets) q.meshes.forEach((m) => { m.visible = false; }); }

/** through the airport door: the next world opens where the doorway is on the screen */
let gone = false;
function depart() { if (gone || state !== 'frozen' || !doorS) return; gone = true; snd.start(); if (camT < I.door - 0.4) land(); doorS.hold = true; if (!doorS.used) doorS.act(); _a.copy(AP).project(camera); const at = [clamp(_a.x / 2 + 0.5, 0.1, 0.9), clamp(_a.y / 2 + 0.5, 0.1, 0.9)]; setTimeout(() => go('via', { at }), reduce ? 0 : 650); }

// ---------- the landline and the balls ----------
let ringT = 0; let tune = 0;
function ring() { snd.start(); ringT = snd.ringtone(tune); tune = (tune + 1) % 4; $('live').textContent = `Ringtone ${tune || 4} of 4. Our first landline, and this was my job.`; }
let nextBall = 0;
/** hits a ball away from the visitor. The volleyball goes anywhere but there. */
function hitBall(b, at) {
  snd.start(); const v = v3(0, 0, 0); camera.getWorldDirection(fwd); if (at) v.copy(b.pos).sub(at).normalize(); v.multiplyScalar(0.6).addScaledVector(fwd, 0.9); v.y += 0.35; let p = 1;
  if (b.ball === 0) p = 9; else if (b.ball === 1) p = 8; else { const s = hitBall.s = -(hitBall.s || 1); _b.set(1, 0, 0).applyQuaternion(camera.quaternion); v.copy(_b).multiplyScalar(s * 1.1).addScaledVector(fwd, -0.55); v.y -= 0.35; p = 5.5; }
  b.vel.copy(v.normalize().multiplyScalar(p)); b.ang.set(Math.random() * 10 - 5, Math.random() * 10 - 5, b.ball === 1 ? 9 : Math.random() * 10 - 5); b.wake(); snd.bat(b.ball); $('state-play').textContent = b.line; $('how-freeze').hidden = true; nextBall = (b.ball + 1) % 3; sparks.emit(b.pos, 0.35);
}

// ---------- pointer ----------
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(0, 0); const ptr = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, over: false, touch: false }; const plane = new THREE.Plane(); const hitP = v3(0, 0, 0); const fwd = v3(0, 0, 0); let grabDist = 0; let ropeGrab = null; let hoverT = 0; const uvP = new THREE.Vector2(-9, -9); const uvL = new THREE.Vector2(-9, -9); const uvV = new THREE.Vector2(); const sp = new THREE.Sphere();
const setPtr = (x, y) => { ptr.x = x; ptr.y = y; ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); };
const aim = () => { ray.setFromCamera(ndc, camera); return ray.ray; };
function pick(pad) {
  const r = aim(); let best = null; let bd2 = 1e9;
  for (const b of world.bodies) { if (b.off) continue; sp.center.copy(b.pos); sp.radius = b.radius + pad * 3; if (!r.intersectsSphere(sp)) continue; for (const c of b.cols) { const t = _a.copy(c.w).sub(r.origin).dot(r.direction); if (t < 0.35 || t > 12) continue; const d = r.distanceSqToPoint(c.w); const R0 = c.r + pad * t * 0.1; if (d < R0 * R0) { const e = t - c.r * 0.5 + (d / (R0 * R0)) * 0.1; if (e < bd2) { bd2 = e; best = { body: b, t: t - Math.sqrt(Math.max(0, c.r * c.r - d)) * 0.6 }; } } } }
  for (const c of ropes) c.rope.p.forEach((p, i) => { const t = _a.copy(p).sub(r.origin).dot(r.direction); if (t > 0.35 && t < 12 && r.distanceSqToPoint(p) < (0.085 + pad * t * 0.08) ** 2 && t < bd2) { bd2 = t; best = { rope: c.rope, i, t }; } });
  return best;
}
const _a = v3(0, 0, 0); const _b = v3(0, 0, 0); const _q = new THREE.Quaternion();
const overDriver = (pad = 0) => { if (state !== 'idle') return false; const r = aim(); for (let k = 0; k <= 10; k++) if (r.distanceToPoint(_a.copy(sdPos).addScaledVector(sdDir, k * 0.26)) < 0.2 + pad) return true; return false; };
/** what the pointer is over at the current stop: something to drag, or something to tap */
function target(pad) {
  if (state === 'idle' || state === 'frozen') { const r = aim(); if (state === 'idle' || camT < 1.6) { const over = (b, m) => _a.copy(b.pos).sub(r.origin).dot(r.direction) > 0.4 && r.distanceToPoint(b.pos) < b.radius * m + pad; if (over(llB, 0.72)) return { tap: ring }; if (state === 'frozen') for (const b of BALLS) if (over(b, 1)) return { tap: () => hitBall(b, r.closestPointToPoint(b.pos, v3(0, 0, 0))) }; } }
  for (const [i, m] of MEM) if (at(i)) { const r = aim(); const h = m.over(r, pad); if (!h) return null; return h.tap ? { tap: () => m.tap() } : { drag: true, down: () => m.down(r), up: () => m.up() }; }
  return null;
}
/** returns true when something was taken hold of */
function press(pad, touch) {
  snd.start(); const tg = target(pad); if (tg && tg.tap) { if (!touch) tg.tap(); return false; } if (tg) { act = tg; tg.down(); canvasEl.classList.add('grabbing'); return true; }
  if (overDriver(pad)) { sdHeld = true; } else if (state === 'frozen') {
    const h = pick(pad); if (!h) return false; const r = ray.ray; camera.getWorldDirection(fwd); hitP.copy(r.origin).addScaledVector(r.direction, h.t); grabDist = _a.copy(hitP).sub(camera.position).dot(fwd);
    if (h.body) { world.startGrab(h.body, hitP); snd.hit(h.body.sound, 0.35, h.body.size); } else { ropeGrab = h.rope; h.rope.grab = h.i; h.rope.target.copy(h.rope.p[h.i]); snd.hit('cable', 0.6); }
    $('how-freeze').textContent = 'Go on, throw it. Then keep scrolling to fly through.';
  } else return false;
  canvasEl.classList.add('grabbing'); return true;
}
function release() {
  canvasEl.classList.remove('grabbing'); if (sdHeld) { sdHeld = false; sdGoal.copy(sdRest.p); } if (act) { const a = act; act = null; a.up(); }
  const b = world.endGrab(); if (b && b.vel.length() > 2.5) snd.hit('cable', clamp(b.vel.length() / 16), 0.3); if (ropeGrab) { ropeGrab.grab = -1; ropeGrab = null; }
}
const holding = () => sdHeld || act || world.grab || ropeGrab;
// dragging past the things turns the view all the way round; scrolling on brings it back to the front
const orbit = new Orbit(reduce); const turnKeys = new Set(); let turnAt = 0; let turned = null; const Z = v3(0, 0, 1); /* the yard is a model lying on its back: its up is z */ const mayTurn = () => state === 'idle' || state === 'frozen'; const startTurn = (e) => { if (!mayTurn()) return; orbit.start(e.clientX, e.clientY); canvasEl.setPointerCapture(e.pointerId); };
canvasEl.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if ((e.code === 'KeyZ' || e.code === 'KeyX') && !e.ctrlKey && !e.metaKey && !e.altKey) turnKeys.add(e.code); }); addEventListener('keyup', (e) => turnKeys.delete(e.code)); addEventListener('blur', () => { turnKeys.clear(); orbit.end(); });
canvasEl.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; if (e.button === 2 && !holding()) { setPtr(e.clientX, e.clientY); startTurn(e); return; } if (e.button) return; setPtr(e.clientX, e.clientY); if (press(0.05)) { canvasEl.setPointerCapture(e.pointerId); e.preventDefault(); } else startTurn(e); });
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.over = true; setPtr(e.clientX, e.clientY); if (orbit.drag(e.clientX, e.clientY)) canvasEl.classList.add('grabbing'); });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') { orbit.end(); release(); } }); canvasEl.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') release(); });
document.addEventListener('pointerleave', () => { ptr.over = false; }); addEventListener('blur', release);
// Touch: a vertical swipe always scrolls. A sideways drag, or a short hold, takes hold of the part.
let tc = null;
canvasEl.addEventListener('touchstart', (e) => { if (e.touches.length > 1) { release(); tc = null; return; } const t = e.touches[0]; setPtr(t.clientX, t.clientY); ptr.over = ptr.touch = true; uvL.set(-9, -9); snd.start(); tc = { x: t.clientX, y: t.clientY, at: performance.now(), mode: '' }; const tg = target(0.1); if (overDriver(0.25) || (tg && tg.drag)) { press(0.12, true); tc.mode = 'grab'; e.preventDefault(); } }, { passive: false });
canvasEl.addEventListener('touchmove', (e) => { if (!tc) return; const t = e.touches[0]; const dx = Math.abs(t.clientX - tc.x); const dy = Math.abs(t.clientY - tc.y); if (!tc.mode && dx + dy > 5) { const want = dx > dy * 1.1 || performance.now() - tc.at > 170; tc.mode = want && press(0.3, true) ? 'grab' : 'scroll'; } setPtr(t.clientX, t.clientY); if (tc.mode === 'grab') e.preventDefault(); }, { passive: false });
const touchEnd = () => { if (tc && tc.mode === 'grab') release(); else if (tc && !tc.mode) { const tg = target(0.12); if (tg && tg.tap) tg.tap(); } tc = null; ptr.over = false; }; canvasEl.addEventListener('touchend', touchEnd); canvasEl.addEventListener('touchcancel', touchEnd);

$('poke').addEventListener('click', poke); $('leave').addEventListener('click', depart); $('goon').addEventListener('click', () => flyTo(2.45));
for (const id of ['laptop', 'photo', 'phone', 'yard', 'door']) $('do-' + id).addEventListener('click', () => { snd.start(); const m = MEM.find((q) => q[2] === id); if (m) m[1].act(); }); $('ring').addEventListener('click', ring); $('hit').addEventListener('click', () => hitBall(BALLS[nextBall]));
$('mute').addEventListener('click', () => { const m = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', String(m)); $('mute').textContent = m ? 'Sound off' : 'Sound on'; snd.start(); snd.setMuted(m); });
if (matchMedia('(pointer: coarse)').matches) $('how-freeze').textContent = 'Everything here is loose. Drag a part sideways to throw it. Swipe up to fly on.';

// ---------- loop ----------
const flight = (t) => (t < 0.52 ? 0.84 * (1 - Math.pow(1 - t / 0.52, 2.3)) : 0.84 + 0.16 * (1 - Math.pow(1 - clamp((t - 0.52) / 2.8), 2.4)));
const _e = new THREE.Euler(); const _s = v3(1, 1, 1);
function pose(b, k) { const q = clamp((k - b.delay * (1 - k)) / 1); b.pos.lerpVectors(b.start, b.home, q); b.q.slerpQuaternions(b.startQ, b.homeQ, smooth(q)); if (q < 1) b.q.multiply(_q.setFromEuler(_e.set(b.spin.x * q * 6.2832, b.spin.y * q * 6.2832, b.spin.z * q * 6.2832))); }
let shown = ''; const show = (id) => { if (shown === id) return; shown = id; for (const c of ['intro', 'freeze', 'laptop', 'photo', 'phone', 'yard', 'door']) $('cap-' + c).classList.toggle('on', c === id); };
/** the page was scrolled far ahead before the blast had its moment */
function leap(mid) { if (mid) { state = 'boom'; } else { snd.start(); state = 'hold'; } jumpT = 0.001; $('veil').classList.add('on'); setTimeout(() => when(() => ready, () => { if (mid ? state === 'boom' : state === 'hold') { if (mid) { state = 'frozen'; settle(); land(); } else boom(true); } }), 340); }
const when = (ok, fn) => { if (ok()) fn(); else setTimeout(when, 60, ok, fn); };
// ---------- the chapters: where you are, and a way to jump ----------
const CHAP = [[-1, 0], [I.laptop - 1, 2.15], [I.photo - 0.5, 3.95], [I.phone - 0.5, 5.75], [I.yard - 0.5, 7.55], [I.door - 0.5, 9.35]]; // from this stop on · where a click lands, in screens
const rail = $('rail'); const railB = [...rail.querySelectorAll('li button')]; let chapN = -1; const railOpen = (v) => { rail.classList.toggle('open', v); $('chap').setAttribute('aria-expanded', String(v)); };
railB.forEach((b, i) => b.addEventListener('click', () => { stopGlide(); snd.start(); railOpen(false); scrollTo({ top: Math.max(CHAP[i][1], i ? 0 : isOut() ? 0.55 : 0) * screenH(), behavior: 'instant' }); })); $('chap').addEventListener('click', () => railOpen(!rail.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') railOpen(false); }); addEventListener('scroll', () => { if (rail.classList.contains('open')) railOpen(false); }, { passive: true });
function chapter() { let n = 0; if (state === 'frozen') for (let i = 0; i < CHAP.length; i++) if (camT >= CHAP[i][0]) n = i; if (n !== chapN) { chapN = n; railB.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('past', i < n); }); $('chap').firstElementChild.textContent = railB[n].textContent; } const a = CHAP[n][0]; const b = n + 1 < CHAP.length ? CHAP[n + 1][0] : I.end; const f = Math.round(clamp((n + clamp((camT - Math.max(0, a)) / (b - Math.max(0, a)))) / (CHAP.length - 1)) * 500) / 500; if (rail.f !== f) { rail.f = f; rail.style.setProperty('--f', f); } }
// the light each chapter has: colour grade (tint, amount), key colour and strength, room light, embers
const LOOK = { base: [1, 1, 1, 0, 0xffd9b8, 1, 1, 1, 0, 0, 0], [I.laptop]: [0.8, 0.97, 1.3, 0.6, 0xc4d8ff, 1.3, 1.25, 0.25, 0.015, 0.045, 0.1], [I.photo]: [1.3, 0.88, 0.88, 0.45, 0xffb79a, 1.25, 1.05, 0.5, 0.2, 0.07, 0.065], [I.phone]: [0.82, 0.93, 1.28, 0.5, 0xc2d0ff, 1.6, 1.5, 0.3, 0.02, 0.035, 0.075], [I.yard]: [1.13, 1.02, 0.8, 0.8, 0xfff0cc, 1.7, 1.5, 0.05, 0.5, 0.4, 0.25], [I.door]: [0.68, 0.98, 1.4, 0.88, 0xd3e6ff, 1.35, 1.0, 0, 0.09, 0.16, 0.24], [I.end]: [0.68, 0.98, 1.4, 0.88, 0xd3e6ff, 1.35, 1.0, 0, 0.09, 0.16, 0.24],  };
const looks = PATH.map((_, i) => { const a = LOOK[i] || LOOK.base; const c = new THREE.Color(a[4]); return [a[0], a[1], a[2], a[3], c.r, c.g, c.b, a[5], a[6], a[7], a[8], a[9], a[10]]; }); const look = looks[0].slice(); const mixLook = (A, B, k) => { for (let i = 0; i < 13; i++) look[i] = mix(A[i], B[i], k); };
// the one small light, per stop
const LAMP = {
  [I.laptop]: { p: hw(-0.5, 1.0, 1.2), d: 3.2, c: [0.72, 0.86, 1], i: () => 1.5 + lapS.press * 2 }, [I.photo]: { p: mw(-0.1, 0.55, 1.2), d: 3, c: [1, 0.66, 0.36], i: () => 1.6 }, [I.phone]: { p: fw(0, 0.6, 1.5), d: 4, c: [1, 0.66, 0.36], i: () => 2.6 },
  [I.yard]: { p: yw(-0.2, -0.25, 1.1), d: 3.4, c: [1, 0.66, 0.36], i: () => 0.9 + 2.2 * yardS.run }, [I.door]: { p: aw(0.15, 0.35, -0.25), d: 5, c: [0.5, 0.74, 1], i: () => 0.6 + 7 * doorS.open } };
const pinA = $('pin-driver'); const pinB = $('pin-psu');
/** keeps a label on its place in the picture */
function pin(el, p, on) { if (el.shown !== on) { el.shown = on; el.classList.toggle('on', on); } if (!on) return; p.project(camera); el.style.transform = `translate(${((p.x / 2 + 0.5) * W).toFixed(1)}px, ${((0.5 - p.y / 2) * H).toFixed(1)}px)`; }
let reducedStop = -1; const _c = v3(0, 0, 0); const pv = v3(0, 0, 0); let acc = 0; let frameNo = 0; let shadowDue = false;
const AUTO = { [I.laptop]: 2.5, [I.photo]: 4.3, [I.phone]: 6.15, [I.yard]: 7.95, [I.door]: 9.75 };
/** things that happen by themselves when the visitor only scrolls */
function stops(p, dt) {
  for (const [i, m] of MEM) { const y = AUTO[i]; if (at(i) && p > y && !m.used && !m.done) m.act(true); if (Math.abs(camT - i) > 0.75) { if (act && m.held) release(); m.leave(); } }
  if (camT > I.yard - 0.2) warmUp('via'); if (p > 10.85 && camT > I.door + 0.35) depart(); void dt;
}
function update(dt) {
  now += dt; stT += dt; const p = prog();
  // pointer motion in screen space drives smoke, dust and sparks
  uvP.set(ptr.x / W, 1 - ptr.y / H); if (!ptr.over) uvL.set(-9, -9); if (uvL.x < -1) uvV.set(0, 0); else uvV.copy(uvP).sub(uvL).divideScalar(Math.max(dt, 0.004)).multiplyScalar(0.2); if (uvV.length() > 0.7) uvV.setLength(0.7); uvL.copy(ptr.over ? uvP : uvL); ptr.speed = uvV.length(); flow.update(ptr.over ? uvP : uvL, uvV, W / H, Math.min(dt, 0.05));

  if (state === 'idle') {
    introK += ((sdHeld ? 0.75 : clamp(p / 0.3)) - introK) * (1 - Math.exp(-dt * 3.2)); setShot(shot, INTRO, PUSH, smooth(introK)); if (p > 1.6 && !reduce) { leap(); } else if (p > 0.33) { if (reduce) { state = 'poke'; stT = 0.3; } else poke(); }
  } else if (state === 'poke') {
    introK += (1 - introK) * (1 - Math.exp(-dt * 5)); setShot(shot, INTRO, PUSH, smooth(introK)); if (stT > 0.95 && ready) { if (reduce) { state = 'hold'; veil(boom); } else boom(); }
  } else if (state === 'boom') {
    s = reduce ? 1 : flight(stT); const k = 1 - Math.pow(1 - clamp(stT / 1.5), 4); setShot(shot, camFrom, PATH[0], k); if (stT > 3.35) { state = 'frozen'; settle(); } else if (stT > 0.9 && p > 2.6 && !jumpT) leap(true);
  } else if (state === 'frozen') {
    const T = goal(p);
    if (reduce) { const st = Math.round(T); if (st !== reducedStop) { const first = reducedStop < 0; reducedStop = st; const cutTo = () => { camT = st; }; if (first) cutTo(); else veil(cutTo); } } else {
      // far behind the page (a chapter was picked, or a very long flick): cut there instead of flying through everything on the way
      yS += (p - yS) * (1 - Math.exp(-dt * 2.6)); if (!jumpT && Math.abs(p - yS) > 1.8) { jumpT = 0.001; $('veil').classList.add('on'); } if (jumpT) { jumpT += dt; if ((jumpT > 0.32 && Math.abs(p - lastP) / dt < 0.6) || jumpT > 0.9) { land(); reducedStop = -1; } }
      camT += (T - camT) * (1 - Math.exp(-dt * 2.6)); }
    pathShot(camT / (PATH.length - 1), shot); stops(p, dt);
  } lastP = p;
  camU = camT / 4; near = {}; for (const i of HANDS) near[i] = nearStop(i); let here = ''; for (const id of ['laptop', 'photo', 'phone', 'yard', 'door']) if (Math.abs(camT - I[id]) < 0.3) here = id;
  show(jumpT || gone ? '' : state === 'idle' ? 'intro' : state === 'boom' && stT > 1.7 ? 'freeze' : state !== 'frozen' ? '' : camT < 0.68 ? 'freeze' : here); chapter();

  // screwdriver
  if (state === 'idle' || state === 'poke') {
    if (state === 'poke') { const k = clamp(stT / 0.42); _a.copy(R.psuPos); _a.z += 0.5 * (1 - k) - 0.5 * smooth((stT - 0.42) / 0.4); sdPos.lerp(_a, 1 - Math.exp(-dt * 14)); sdDir.lerp(pokeDir, 1 - Math.exp(-dt * 9)).normalize(); if (stT > 0.42) { if (Math.random() < dt * 26) { snd.zap(0.5); sparks.u.uI.value = 1; sparks.emit(R.psuPos, 2.2); psuGlow.intensity = 30 + Math.random() * 60; } } } else {
      if (sdHeld) { const r = aim(); const close = Math.hypot(sdPos.x - R.psuPos.x, sdPos.y - R.psuPos.y); plane.set(_b.set(0, 0, 1), -mix(1.35, 2.7, smooth(close / 2.4))); if (r.intersectPlane(plane, _a)) sdGoal.copy(_a); if (close < 0.3 && sdPos.z < 1.75) poke(); } else { sdGoal.copy(sdRest.p); if (!reduce) { sdGoal.y += Math.sin(now * 1.1) * 0.05; sdGoal.x += ndc.x * 0.14; sdGoal.y += ndc.y * 0.1; } }
      sdPos.lerp(sdGoal, 1 - Math.exp(-dt * (sdHeld ? 15 : 4))); sdDir.lerp(sdHeld ? pokeDir : sdRest.d, 1 - Math.exp(-dt * 7)).normalize(); }
    const near = 1 - clamp(sdPos.distanceTo(R.psuPos) / 2.6); snd.nearBuzz(state === 'poke' ? 1 : near * near); psuGlow.intensity += (4 + Math.sin(now * 21) * 0.6 + near * 9 * (0.6 + 0.4 * Math.sin(now * 60)) - psuGlow.intensity) * Math.min(1, dt * 12);
    sdB.pos.copy(sdPos); sdB.q.setFromUnitVectors(UP, sdDir);
    R.fanBlades.rotation.z += dt * 0.0;
  }

  for (const b of heroes) if (b.range) { b.off = !(all && state === 'frozen' && camT > b.range[0] && camT < b.range[1]); b.obj.visible = !b.off; }
  { const pals = state === 'frozen' && Math.abs(camT - I.phone) < 0.92; if (phoneS && phoneS.palsOn !== pals) { phoneS.palsOn = pals; for (const q of phoneS.pals) q.g.visible = pals; phoneS.waves.visible = pals; } }
  if (state === 'frozen') { const r = aim(); const by = (i, d) => Math.abs(camT - i) < d;
    if (by(I.laptop, 1.4)) lapS.update(dt, at(I.laptop), r, now); if (by(I.photo, 1.4)) postS.update(dt, at(I.photo), r, now); if (by(I.phone, 1.4)) phoneS.update(dt, at(I.phone), r, now); if (yardB && !yardB.off) yardS.update(dt, at(I.yard), now); if (doorB && !doorB.off) doorS.update(dt, at(I.door), now); }
  { ringT = Math.max(0, ringT - dt); llP.led.color.setRGB(ringT > 0 && Math.sin(now * 26) > 0 ? 5 : 0.03, ringT > 0 && Math.sin(now * 26) > 0 ? 0.7 : 0.008, 0.004); llP.hand.position.y = 0.66 + (ringT > 0 && !reduce ? Math.abs(Math.sin(now * 34)) * 0.014 : 0); }

  // debris
  if (state === 'boom') { for (const b of world.bodies) { pose(b, s); } } else if (state === 'idle' || state === 'poke') { if (!camInit || heroes[0].pos.distanceToSquared(heroes[0].start) > 1e-6) for (const b of world.bodies) if (b !== sdB) { b.pos.copy(b.start); b.q.copy(b.startQ); } } else {
    if (world.grab || ropeGrab) { const r = aim(); camera.getWorldDirection(fwd); const t = grabDist / Math.max(0.2, r.direction.dot(fwd)); _a.copy(r.origin).addScaledVector(r.direction, t); if (world.grab) world.grab.target.copy(_a); else ropeGrab.target.copy(_a); }
    // brushing past light parts nudges them
    if (!holding() && ptr.over && ptr.speed > 0.05) { const r = aim(); _b.set(uvV.x * W / H, uvV.y, 0).applyQuaternion(camera.quaternion); for (const b of world.bodies) { if (b.mass > 1.1) continue; const t = _a.copy(b.pos).sub(r.origin).dot(r.direction); if (t < 0.4 || t > 9) continue; const d = Math.sqrt(r.distanceSqToPoint(b.pos)); const rr = b.radius + 0.16; if (d < rr) { const f = (1 - d / rr) * dt * 16; b.vel.addScaledVector(_b, f); b.ang.addScaledVector(_a.copy(_b).cross(r.direction), -f * 3.4); b.wake(); } } for (const c of ropes) c.rope.p.forEach((q, i) => { const d = r.distanceSqToPoint(q); if (d < 0.05) c.rope.v[i].addScaledVector(_b, dt * 22); }); }
    acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 120) { world.step(1 / 120); acc -= 1 / 120; }
  }
  const alive = !reduce && isOut(); let any = 0;
  for (const b of heroes) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.q); if (alive && !b.still) { b.obj.position.y += Math.sin(now * 0.35 + b.seed) * 0.016; } }
  if (state === 'frozen' && !sets[0].meshes[0].visible) sets.forEach((q) => q.meshes.forEach((m) => { m.visible = true; }));
  if (state !== 'idle' && state !== 'poke') for (const q of sets) { const arr = q.meshes[0].instanceMatrix; q.items.forEach((b, i) => { _c.copy(b.pos); if (alive) { _c.y += Math.sin(now * 0.4 + b.seed) * 0.014; _c.x += Math.cos(now * 0.31 + b.seed * 2) * 0.01; } _s.setScalar(b.scale * Math.min(1, 0.02 + s * 1.6)); _m.compose(_c, b.q, _s); _m.toArray(arr.array, i * 16); }); arr.needsUpdate = true; any++; }
  // cables
  const ns = s; for (const c of ropes) { const r = c.rope; if (state === 'frozen') { const n = 2; for (let i = 0; i < n; i++) r.step(clamp(dt, 0.004, 0.05) / n); } else if (state !== 'idle' || !c.done) { for (let i = 0; i < r.n; i++) { const f = i / r.n; const k = clamp(ns * (1.0 + 0.25 * (1 - f))); r.p[i].lerpVectors(r.starts[i], r.homes[i], k); if (ns > 0 && ns < 1) r.p[i].addScaledVector(_a.set(Math.sin(f * 9 - ns * 22), Math.cos(f * 7 + ns * 18), Math.sin(f * 8 + ns * 15)), (1 - ns) * ns * 1.3 * f); r.v[i].set(0, 0, 0); } if (r.pinA && state !== 'idle' && state !== 'poke') r.p[0].copy(r.pinA()); } if (state !== 'idle' || !c.done) c.draw(); c.done = state === 'idle'; }

  if (state === 'frozen') { // one small light serves whichever stop is in view
    const i = clamp(Math.round(camT), 0, I.door); if (i >= I.laptop) { const n = i === I.door && camT > i ? 1 : nearStop(i); const l = LAMP[i]; nicLight.position.copy(l.p); nicLight.distance = l.d; nicLight.color.setRGB(...l.c); nicLight.intensity = n * l.i(); }
    else nicLight.intensity *= Math.exp(-dt * 4);
  }

  // light
  const o = isOut() ? s : 0; let nk = 0; let subj = HP; let subW = 1.7; for (const i of HANDS) if (near[i] > nk) { nk = near[i]; subj = SUBJ[i][0]; subW = SUBJ[i][2]; } { const j = Math.min(looks.length - 2, Math.floor(camT)); mixLook(looks[j], looks[j + 1], smooth(camT - j)); }
  { const u = isOut() ? s : 0; for (let i = 0; i < 13; i++) look[i] = mix(looks[0][i], look[i], u); post.mFinal.uniforms.gr.value.set(look[0], look[1], look[2], look[3]); post.mFinal.uniforms.hz.value.set(look[10], look[11], look[12]); }
  const cold = near[I.door] ? doorS.frost * near[I.door] : 0; flash *= Math.exp(-dt * 8); shake *= Math.exp(-dt * 2.9); if (state === 'boom' && stT > 0.6) shake *= Math.exp(-dt * 5);
  ember.position.copy(C); ember.color.set(0xff5516);
  scene.environmentIntensity = mix(0.4, 0.46, o) + nk * 0.32 - cold * 0.3; scene.environmentIntensity *= look[8]; sun.intensity = mix(9, 2.4, o); key.intensity = (mix(1.35, 2.3, o) + nk * 0.9) * (1 - cold * 0.45) * look[7]; ember.intensity = o * 30 * (1 - cold * 0.8) * look[9] + flash * 420; if (state === 'boom' && stT < 0.1) psuGlow.intensity = 0; if (state === 'idle') psuGlow.position.set(-1.2, 3.1, 0.5); shaft.material.uniforms.uI.value = mix(1.5, 0.55, o); shaft.material.uniforms.uT.value = now;
  const on = R.screen.uniforms.uOn; on.value = o > 0.02 ? Math.max(0, on.value - dt * 3.4) : Math.min(1, on.value + dt * 2); if (o < 0.5) { nicLight.position.copy(crtHome); nicLight.distance = 9; nicLight.color.set(0xff9436); nicLight.intensity = 6 * on.value * (0.96 + 0.04 * Math.sin(now * 47)); } R.screen.uniforms.uT.value = now;
  { const off = isOut() && !(state === 'boom' && stT < 0.35) ? 1 : 0; const l0 = leverT; leverT += (off - leverT) * (1 - Math.exp(-dt * 16)); if (l0 < 0.5 && leverT >= 0.5) snd.click(); R.lever.rotation.x = leverT * 2.5; }
  rattle *= Math.exp(-dt * 3.2); if (!reduce) { R.crt.position.y = 1.92 + Math.abs(Math.sin(now * 27)) * rattle * 0.09; R.crt.rotation.z = Math.sin(now * 31) * rattle * 0.02; R.kb.position.y = Math.abs(Math.sin(now * 33 + 1)) * rattle * 0.14; R.kb.rotation.x = Math.sin(now * 29) * rattle * 0.03; }
  smoke.u.uA.value = clamp(o * 2.5); smoke.u.uHeat.value = mix(0.8, 0.34, isOut() ? clamp(camU * 2.6) : 0) + 0.05 * Math.sin(now * 0.7) + flash * 2 + (1 - o) * 1.5; smoke.u.uHeat.value *= mix(0.06, 1, look[9]); smoke.u.uAmb.value = 0.2; if (o > 0) smoke.update(s, now);
  if (state !== 'poke') sparks.u.uI.value = isOut() ? 1 - 0.45 * Math.max(near[I.laptop], near[I.photo], near[I.phone], near[I.yard], near[I.door]) : 0; sparks.update(dt, s, state !== 'frozen', aim(), state === 'frozen' && ptr.over ? ptr.speed * 2.4 : 0); dust.material.uniforms.uT.value = now;

  // camera
  if (!camInit) { copyShot(cur, shot); camInit = true; } copyShot(cur, shot);
  const asp = W / H; const narrow = clamp((1.25 - asp) / 0.75); const wantH = 2 * Math.tan(THREE.MathUtils.degToRad(cur.fov / 2)); let fov = cur.fov; let pull = 1;
  if (asp < 1.5) { const need = (wantH * 1.5 * cur.k * 0.8) / asp; const f2 = THREE.MathUtils.radToDeg(2 * Math.atan(need / 2)); fov = clamp(Math.max(cur.fov, f2), cur.fov, mix(52, 46, nk)); pull = Math.max(1, need / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)))); }
  // beside the text: work out the free space, put the object in the middle of it, and step back until it fits
  const ed = clamp(W * 0.034, 18, 52); const textR = ed + (H <= 520 ? Math.min(400, W * 0.48) : Math.min(430, W - 2 * ed)) + 22; const side = W > 720 ? 58 : 14; const room = Math.max(60, (W - side - textR) / 2); if (cur.w && narrow < 1) { const need = (cur.w * H) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * cur.p.distanceTo(cur.l) * room); pull = Math.max(pull, mix(clamp(need, 1, 2.4), 1, narrow)); }
  camera.fov = fov; camera.aspect = asp; camera.near = 0.05; camera.position.copy(cur.l).addScaledVector(_a.copy(cur.p).sub(cur.l), pull); if (camera.position.z > 15) camera.position.z = 15;
  { if (Math.abs(camT - turnAt) > 0.04 || !mayTurn()) { orbit.reset(); turnAt = camT; } if (mayTurn()) orbit.keys(dt, turnKeys.has('KeyZ'), turnKeys.has('KeyX')); orbit.update(dt);
    // the memories hang among the debris, so there the thing itself turns; everywhere else the camera goes round
    const near4 = state === 'frozen' ? MEM.find(([i]) => Math.abs(camT - i) < 0.5) : null; if (turned && (!near4 || turned !== near4[1].obj)) { turned.quaternion.copy(turned.userData.q0); turned = null; }
    if (near4) { const o = near4[1].obj; if (!turned) { if (orbit.amount > 0.001) { turned = o; o.userData.q0 = o.quaternion.clone(); } } if (turned) { o.quaternion.setFromAxisAngle(_b.set(1, 0, 0), orbit.pitch).multiply(o.userData.q0).multiply(_q.setFromAxisAngle(near4[0] === I.yard ? Z : UP, -orbit.yaw)); if (orbit.amount < 0.001) { o.quaternion.copy(o.userData.q0); turned = null; } } } else { _a.copy(cur.l); orbit.apply(camera.position, _a, _a, ROOM, 0.42 * Math.sin(orbit.yaw) ** 2); /* from the side, look over the monitor */ }
    const behind = camera.position.z < -3; for (const o of R.back) o.visible = !behind; }
  if (!reduce) { const px = ptr.over && !ptr.touch ? ndc.x : 0; const py = ptr.over && !ptr.touch ? ndc.y : 0; pv.x += (px - pv.x) * Math.min(1, dt * 2.2); pv.y += (py - pv.y) * Math.min(1, dt * 2.2); const amp = mix(0.24, 0.1, nk); _b.set(pv.x * amp + Math.sin(now * 0.23) * 0.05, pv.y * amp * 0.6 + Math.sin(now * 0.31) * 0.035, 0); camera.lookAt(cur.l); camera.position.add(_b.applyQuaternion(camera.quaternion)); camera.position.add(_b.set(Math.sin(now * 71), Math.sin(now * 83 + 1), Math.sin(now * 59 + 2)).multiplyScalar(shake * 0.16)); }
  camera.lookAt(cur.l); if (shake > 0.01) camera.rotateZ(Math.sin(now * 47) * shake * 0.03); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const sx = (cur.sx / 0.17) * ((textR + W - side) / 2 / W - 0.5) * (1 - narrow); const sy = mix(cur.sy, -0.17 - nk * 0.05, narrow); camera.projectionMatrix.elements[8] += sx * 2; camera.projectionMatrix.elements[9] += sy * 2; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  pin(pinA, _a.copy(sdPos).addScaledVector(sdDir, 1.7), state === 'idle' && !sdHeld && introK < 0.25); pin(pinB, _a.copy(R.psuPos), state === 'idle' && (sdHeld || introK < 0.25));
  // shadows stay sharp by following the focus point
  // on lighter setups one shadow-casting light plays the sun first, then becomes the key light behind the flash
  const swap = !strong && o < 0.02; const rad = swap ? 8 : mix(5.5, subW, nk); const kc = key.shadow.camera; if (Math.abs(kc.right - rad) > 0.05) { kc.left = kc.bottom = -rad; kc.right = kc.top = rad; kc.updateProjectionMatrix(); }
  const kt = key.target.position; const st = sun.target.position; kt.copy(cur.l).lerp(subj, nk); if (o > 0 && nk < 0.5) kt.z += 2; key.position.copy(kt).add(_a.set(5.2, 8.5, 7.5)); st.set(-0.8, 0.6, 1.6); sun.position.set(-8.6, 10.6, -10.2); key.color.setRGB(look[4], look[5], look[6]); sun.color.set(0xff8a3c);
  if (swap) { _a.copy(key.position); key.position.copy(sun.position); sun.position.copy(_a); _a.copy(kt); kt.copy(st); st.copy(_a); key.color.set(0xff8a3c); sun.color.set(0xffd9b8); const i = key.intensity; key.intensity = sun.intensity; sun.intensity = i; }
  key.target.updateMatrixWorld(); sun.target.updateMatrixWorld();
  // shadow maps take turns; the frozen scene barely moves
  frameNo++; if (shadowDue) { shadowDue = false; frameNo = 1; } sun.shadow.autoUpdate = key.shadow.autoUpdate = false; sun.shadow.needsUpdate = strong; key.shadow.needsUpdate = strong || frameNo < 4 || state === 'boom' || frameNo % (state === 'frozen' && !world.bodies.some((b) => b.awake) ? 5 : 2) === 1;
  if (ptr.over && isOut()) { const r = aim(); _a.copy(r.origin).addScaledVector(r.direction, clamp(cur.f * pull * 0.8, 1.2, 6)); torch.position.lerp(_a, Math.min(1, dt * 10)); torch.intensity += (mix(1.5, 0.5, nk) - torch.intensity) * dt * 4; } else torch.intensity *= Math.exp(-dt * 3);
  const df = post.mDof.uniforms; df.focus.value = cur.f * pull; df.aper.value = cur.a * mix(1.4, 3.2, clamp(cur.f / 9)) ; const fu = post.mFinal.uniforms; fu.uT.value = now % 10; fu.fr.value = cold;  fu.flash.value = reduce ? 0 : flash * 1.1; wave.t += dt; { const w = fu.sh.value; w.w = reduce ? 0 : wave.k * Math.exp(-wave.t * 2.4); if (w.w > 0.02) { _a.copy(wave.p).project(camera); w.set(_a.x / 2 + 0.5, _a.y / 2 + 0.5, wave.t * 1.5, w.w); } else w.w = 0; } fu.expo.value = mix(1.5, 1.12, o); fu.ca.value = 0.01 + shake * 0.05; fu.bloom.value = 0.085 + flash * 0.1;
  hoverT -= dt; if (hoverT < 0 && !holding()) { hoverT = 0.08; canvasEl.classList.toggle('can-grab', ptr.over && !ptr.touch && (overDriver() || !!target(0) || (state === 'frozen' && !!pick(0.05)))); }
}
let prev = performance.now(); let slow = 0; let quick = 0; let climbs = 0; let frames = 0; const stats = { ms: 0 };
let paused = false;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || paused) { prev = t; return; } const raw = (t - prev) / 1000; if (raw < 0.0145) return; prev = t; // never faster than about 60 a second
  { let d = clamp(raw, 0.001, 0.4); while (d > 0) { const h = Math.min(d, 0.1); update(h); d = d - h < 0.004 ? 0 : d - h; } } post.render(scene, camera, smoke); stats.ms = mix(stats.ms, raw * 1000, 0.05);
  // drop resolution rather than frames
  if (all && ++frames > 90 && raw < 0.2) { slow = raw > 0.024 ? slow + 1 : Math.max(0, slow - 0.6); if (slow > 70 && level < LOW && state !== 'boom' && state !== 'poke') { setLevel(level + 1); slow = 0; quick = 0; }
    // and climb back after a passing hiccup, a limited number of times
    quick = raw < 0.0185 ? quick + 1 : Math.max(0, quick - 4); if (quick > 400 && level > 0 && climbs < 4 && state === 'frozen') { setLevel(level - 1); quick = 0; climbs++; } }
}
if (params.has('debug')) window.__x = { orbit, get camT() { return camT; }, get state() { return state; }, screenH, THREE, scene, camera, world, ropes, post, sparks, smoke, renderer, stats, sd, update, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); post.render(scene, camera, smoke); }, set paused(v) { paused = v; }, get state() { return state; }, get camT() { return camT; }, R, get scale() { return LEVELS[level]; }, setLevel, I, get doorS() { return doorS; }, get yardS() { return yardS; }, get phoneS() { return phoneS; }, get ready() { return ready; }, get all() { return all; }, KEYS, SCREENS, land, BALLS, heroes, hitBall, strong, depart, sets };
performance.mark('t_setup'); step(0.8);
history.scrollRestoration = 'manual'; scrollTo(0, 0); post.use(level);

// ---------- after the first picture: everything the blast throws out, then the scenes behind it, in small pieces between two frames ----------
const pathPts = Array.from({ length: 180 }, (_, i) => curveP.getPoint(i / 179)); const early = pathPts.slice(0, 48); const VIEWS = HANDS.map((i) => [PATH[i].p, SUBJ[i][0], SUBJ[i][1]]).map(([a, b, r]) => { const d = b.clone().sub(a); const a2 = a.clone().addScaledVector(d, -0.35); d.multiplyScalar(1.35); const L = d.length(); return { a: a2, d: d.normalize(), L, r }; });
const near0 = [[YP, 2], [AP, 2]]; // room for the two scenes that come last

function place(near, r, heroSpace) {
  for (let t = 0; t < 60; t++) {
    const p = near && rand() < 0.4 ? rand.pick(early).clone().add(v3(rand.range(-1.3, 1.3), rand.range(-1, 1), rand.range(-1.3, 0.4))) : C.clone().add(v3(rand.range(-1, 1), rand.range(-0.62, 0.95), rand.range(-0.45, 1.25)).normalize().multiplyScalar(0.9 + Math.pow(rand(), 0.8) * 7.6));
    if (p.y < 0.35 || p.y > 8 || p.z < -2.6 || p.z > 12 || Math.abs(p.x) > 7) continue;
    if (p.z > 6.4 && r > 0.15) continue; if (pathPts.some((q) => q.distanceTo(p) < 0.5 + r)) continue;
    // keep the view of every hands-on stop open
    if (VIEWS.some(({ a, d, L, r: R0 }) => { const k = p.clone().sub(a).dot(d); return k > -0.3 && k < L + 0.2 && p.distanceTo(a.clone().addScaledVector(d, k)) < R0; })) continue;
    if (heroSpace.some((h) => h.p.distanceTo(p) < h.r + r)) continue;
    return p;
  }
  return null;
}
let spent = performance.now(); const breathe = async () => { if (performance.now() - spent < 6) return; await Promise.race([new Promise(requestAnimationFrame), new Promise((r) => setTimeout(r, 100))]); await nap(); spent = performance.now(); };
/** gets something new onto the graphics card without showing it: compiles, then draws it once on a picture of 8 by 8 */
async function bring(...list) { await Promise.all(list.map((o) => compile(o))); for (const o of list) { await breathe(); upload(o); } }
function upload(o) {
  const back = []; for (const c of scene.children) if (!c.isLight && c !== o && c.visible) { back.push([c, true, c.frustumCulled]); c.visible = false; } o.traverse((c) => { if (c.isLight) return; back.push([c, c.visible, c.frustumCulled]); c.visible = true; c.frustumCulled = false; });
  key.shadow.needsUpdate = true; renderer.setRenderTarget(post.probe); renderer.render(scene, camera); renderer.setRenderTarget(null); shadowDue = true; for (const [c, v, f] of back) { c.visible = v; c.frustumCulled = f; }
}
async function build() {
  const add = async (make, o) => { const b = hero(make(), o); await breathe(); return b; };
  for (const f of R.blow) { f(); await breathe(); } const first = heroes.length;
  await add(() => PT.psuShell().build(), { at: [-1.35, 5.75, 2.6], r: [0.45, Math.PI - 0.25, -0.22], spin: [1, 0, 0] });
  await add(() => PT.psuShell({ bottom: true }).build(), { at: [-0.35, 2.75, 1.35], r: [-0.7, Math.PI + 0.5, 0.35], spin: [0, 1, 0] });
  await add(() => PT.psuGuts().build(), { at: [-1.35, 3.85, 2.55], r: [-0.42, 0.38, 0.16], spin: [0, 1, 0] });
  await add(() => PT.fan({ s: 0.76, grill: true, broken: true }).build(), { at: [-5.6, 3.1, 1.3], r: [-0.1, 0.6, 0.2], spin: [1, 0, 1] });
  await add(() => PT.transformer().build(), { at: [0.35, 4.35, 3.5], r: [0.5, -0.5, 0.4], spin: [1, 1, 0] });
  await add(() => PT.coil().build(), { at: [-0.95, 4.72, 3.95], r: [0.45, 0.35, 0.2], spin: [1, 2, 0] });
  await add(() => PT.coil().build(), { at: [3.3, 2.05, 5.1], r: [0.9, 0.2, 0.5], spin: [2, 0, 0] });
  await add(() => PT.bigCap().build(), { at: [-1.95, 3.45, 4.35], r: [-0.55, 1.05, 0.3], spin: [1, 0, 1] });
  await add(() => PT.bigCap().build(), { at: [5.3, 1.7, 3.4], r: [0.9, -0.6, 0.2], spin: [0, 2, 0] });
  await add(() => PT.sink().build(), { at: [-0.1, 5.35, 4.8], r: [0.8, 0.4, 0.5], spin: [1, 0, 0] });
  await add(() => PT.fuse().build(), { at: [-1.35, 4.05, 5.1], r: [0.3, 0.2, 0.9], spin: [2, 1, 0] });
  await add(() => PT.sidePanel().build(), { at: [6.4, 3.6, -0.6], r: [0.15, -0.65, 0.35], from: [1.5, 2.6, -1.2], hide: true, spin: [0, 0, 0] });
  await bring(R.room, ...heroes.slice(first).map((h) => h.obj));
  // the memories that fly out of the PC
  const lapP = laptop(); await breathe(); const lapB = await add(() => lapP.build(), { at: HP.toArray(), q: HQ, k: 1.8, spin: [0, 1, 0], still: true }); lapS = new LaptopScene(lapB.obj, lapP, capEl('laptop')); MEM.push([I.laptop, lapS, 'laptop']); await bring(lapB.obj);
  const postB = hero(letterbox().build(), { at: MP.toArray(), q: MQ, k: 1.8, spin: [0, 1, 0], still: true }); await breathe(); postS = new PostScene(postB.obj, fx, capEl('photo'), light); await bring(postB.obj); MEM.push([I.photo, postS, 'photo']);
  const phoneB = hero(keypadPhone(true).build(), { at: FP.toArray(), q: FQ, k: 1.8, spin: [1, 0, 0], still: true }); await breathe(); phoneS = new PhoneScene(phoneB.obj, capEl('phone'), light); await bring(phoneB.obj); MEM.push([I.phone, phoneS, 'phone']);
  const balls = [[tableTennisBall(), [1.35, 2.75, 7.3], [0.1, 0, 0], 'Table tennis: bring your best serve.'], [shuttlecock(), tall ? [0.55, 5.3, 5.4] : [-0.75, 5.35, 5.7], [0.5, 0.3, 2.5], 'Badminton: I still play. There’s a court in the next world.'], [volleyball(), tall ? [-0.85, 4.5, 5.4] : [2.75, 3.2, 6.1], [0.3, 0.5, 0.2], 'Volleyball: I was bad at it. I played anyway.']];
  for (const [i, [P, at, r, line]] of balls.entries()) { const b = await add(() => P.build(), { at, r, spin: [1, 1, 1] }); b.ball = i; b.line = line; b.k = i === 0 ? 1.5 : 1.1; BALLS.push(b); } await bring(...BALLS.map((b) => b.obj));
  // nothing big may stand between the camera and what it is looking at
  for (const h of heroes) { if (h.still || h.range || h.ball !== undefined) continue; for (let t = 0; t < 30; t++) { let moved = false; for (const { a, d, L, r } of VIEWS) { const q = h.home.clone().sub(a); const k = q.dot(d); if (k < -0.6 || k > L + 0.4) continue; const c = a.clone().addScaledVector(d, k); const off = h.home.clone().sub(c); const need = Math.min(r, 0.35 + (r - 0.35) * clamp(k / L)) + h.radius * 0.6; if (off.length() < need) { if (off.length() < 0.05) off.set(1, 0.3, 0); h.home.copy(c).add(off.setLength(need + 0.02)); if (h.home.y < 0.8) h.home.y = 0.8; moved = true; } } if (!moved) break; } }
  // small debris, instanced
  const heroSpace = [...heroes.map((h) => ({ p: h.home, r: h.radius * 0.8 })), ...near0.map(([p, r]) => ({ p, r }))];
  for (const kind of PT.smallKinds()) {
    const geos = kind.P.geos(); const box3 = new THREE.Box3(); geos.forEach(([, g]) => { g.computeBoundingBox(); box3.union(g.boundingBox); }); const cols0 = boxColliders(box3); const items = [];
    const count = Math.round(kind.share * (light ? 0.42 : 1));
    for (let i = 0; i < count; i++) {
      const sc = rand.range(0.9, 1.45); const cols = cols0.map((c) => ({ l: c.l.clone().multiplyScalar(sc), r: c.r * sc, w: v3(0, 0, 0) })); const b = new Body({ cols, mass: clamp(kind.P.density * 0.32 * sc, 0.06, 1), sound: kind.P.sound, name: kind.P.name });
      const p = place(kind.near, b.radius, heroSpace); if (!p) continue; b.home.copy(p); b.homeQ.setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28)); b.startQ.copy(b.homeQ); b.start.copy(C).add(v3(rand.range(-0.5, 0.5), rand.range(-0.3, 0.3), rand.range(-0.4, 0.4))); b.spin.set(rand.int(-3, 3), rand.int(-3, 3), rand.int(-2, 2)); b.delay = rand.range(0, 0.12); b.scale = sc; b.size = b.radius; b.hiddenBefore = true; b.pos.copy(b.start); b.q.copy(b.startQ); world.add(b); items.push(b);
    }
    const meshes = geos.map(([m, g], i) => { const im = new THREE.InstancedMesh(g, m, items.length); im.frustumCulled = false; im.castShadow = !kind.glass; im.receiveShadow = true; if (kind.glass) im.renderOrder = 3; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.visible = false; scene.add(im); return im; });
    meshes.slice(1).forEach((m) => { m.instanceMatrix = meshes[0].instanceMatrix; }); sets.push({ items, meshes });
    if (kind.key) { // printed letters
      const abc = 'QWERTYUIOPASDFGHJKLZXCVBNM123456'; const [c, g] = canvas(512, 256); g.fillStyle = '#231f18'; g.font = '700 38px Archivo, Arial'; [...abc].forEach((ch, i) => g.fillText(ch, (i % 8) * 64 + 13, Math.floor(i / 8) * 64 + 42));
      const m = new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
      m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv * vec2(.125, .25) + aOff;'); };
      const pg = new THREE.PlaneGeometry(0.115, 0.115).translate(0, 0.008, 0.049); const word = 'HIMALKABOOM'; const off = new Float32Array(items.length * 2); items.forEach((_, i) => { const n = Math.max(0, abc.indexOf(word[i % word.length])); off[i * 2] = (n % 8) / 8; off[i * 2 + 1] = 0.75 - Math.floor(n / 8) / 4; }); pg.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2));
      const letters = new THREE.InstancedMesh(pg, m, items.length); letters.instanceMatrix = meshes[0].instanceMatrix; letters.frustumCulled = false; letters.visible = false; scene.add(letters); meshes.push(letters);
    }
    await breathe();
  }
  await bring(...sets.flatMap((q) => q.meshes));
  { const at = sdB.pos.clone(); const q = sdB.q.clone(); world.settle(); for (const b of world.bodies) { b.pos.copy(b.start); b.q.copy(b.startQ); } sdB.pos.copy(at); sdB.q.copy(q); } await breathe();
  await compile(smoke.scene, smoke.scene); for (let i = 0; i < LEVELS.length; i++) { post.alloc(i); await breathe(); }
  snd.prepare(); await breathe(); if (state === 'idle') rehearse(); ready = true; performance.mark('t_ready'); await breathe();
  // every caption once, all but invisible, so the browser does not do it in the middle of a camera move
  document.body.classList.add('warm'); for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), new Promise((r) => setTimeout(r, 120))]); document.body.classList.remove('warm');
  // the two scenes the camera reaches last
  const late = (b) => { world.join(b); b.awake = false; b.off = true; }; const o = { k: 2.4, still: true };
  const yardP = yard(); await breathe(); yardB = hero(yardP.build(), { ...o, at: YP.toArray(), q: YQ, range: [I.photo + 0.5, 99] }); late(yardB); await breathe(); yardS = new YardScene(yardB.obj, yardP, fx, capEl('yard'), light); await bring(yardB.obj); MEM.push([I.yard, yardS, 'yard']);
  const doorP = airportDoor(); await breathe(); const figure = himal({ top: 0x2f5fa8, trousers: 0x2b2f3a, pack: true, lit: true, skin: 0xd29a70 }); await breathe(); doorB = hero(doorP.build(), { ...o, at: AP.toArray(), q: AQ, range: [I.phone + 0.5, 99] }); late(doorB); doorS = new DoorScene(doorB.obj, doorP, capEl('door'), figure, light); await bring(doorB.obj); MEM.push([I.door, doorS, 'door']);
  all = true; performance.mark('t_all');
}
/** draws the frozen moment without showing it, and picks the resolution now instead of in the middle of the blast */
function rehearse() {
  const back = []; const show = (o, v) => { back.push([o, o.visible]); o.visible = v; }; show(R.whole, false); show(R.blown, true); for (const h of heroes) { show(h.obj, true); back.push([h.obj, h.obj.visible, h.obj.position.clone(), h.obj.quaternion.clone()]); h.obj.position.copy(h.home); h.obj.quaternion.copy(h.homeQ); }
  for (const q of sets) { const m = q.meshes[0].instanceMatrix; q.items.forEach((b, i) => { _m.compose(b.home, b.homeQ, _s.setScalar(b.scale)); _m.toArray(m.array, i * 16); }); m.needsUpdate = true; q.meshes.forEach((k) => show(k, true)); }
  smoke.update(1, 0); smoke.u.uA.value = 1; const cam = camera.clone(); cam.position.copy(PATH[0].p); cam.lookAt(PATH[0].l); cam.updateMatrixWorld();
  const gl = renderer.getContext(); const px = new Uint8Array(4); const time = () => { const t = performance.now(); key.shadow.needsUpdate = true; post.render(scene, cam, smoke); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  time(); const ms = Math.min(time(), time()); stats.probe = ms; const px0 = LEVELS[level] ** 2; const full = ms / (0.35 + 0.65 * px0); let i = 0; const want = Math.sqrt(20 / full); while (i < LOW && LEVELS[i] > want + 0.04) i++; setLevel(i);
  smoke.u.uA.value = 0; for (const [o, v, p, q] of back.reverse()) { if (p) { o.position.copy(p); o.quaternion.copy(q); } else o.visible = v; } shadowDue = true; update(0.001); post.render(scene, camera, smoke);
}

// ---------- the first picture ----------
await Promise.all([...warmed, compile(scene), compile(flow.scene, flow.scene)]); performance.mark('t_shaders'); step(0.92); await nap();
reset(); shown = 'x'; stT = 0; update(0.001); post.render(scene, camera, smoke); step(1);
// ---------- the other worlds ----------
document.querySelector('.bar').insertBefore(makeMap('nepal'), rail);
// ---------- how it works ----------
const touchy = matchMedia('(pointer: coarse)').matches;
const guide = () => openGuide({
  title: 'This is my story, and you can play with it', lead: 'Four places, from a village in Nepal to a device lab in Denmark. You start with a broken PC and a screwdriver.', simple: '../?cv', start: 'Start in Nepal', onStart: () => snd.start(),
  items: [[touchy ? 'Drag' : 'Click and drag', 'Move the screwdriver, the photo and anything else that looks loose.'], ...(touchy ? [] : [['Drag the background', 'Look at everything from all sides. The right mouse button or the Z and X keys do it too.']]), ['Orange button', 'Does the same thing for you at every stop.'], [touchy ? 'Swipe up' : 'Scroll down', 'Flies on to the next memory.'], ['Menu at the top', 'Jumps to another place.']],
});
$('how').addEventListener('click', guide);
for (const e of ['wheel', 'touchmove']) addEventListener(e, (ev) => { if (document.documentElement.classList.contains('guide-on') && !ev.target.closest('.guide-in')) ev.preventDefault(); }, { passive: false }); // the page stays put behind the guide
hostNepal({ // asleep while another world runs, awake again when the visitor comes back
  pause() { paused = true; release(); stopGlide(); snd.nearBuzz(0); },
  resume() { gone = false; if (doorS) { doorS.hold = false; doorS.leave(); } if (state === 'frozen') { scrollTo({ top: 9.35 * screenH(), behavior: 'instant' }); land(); } paused = false; prev = performance.now(); },
});
performance.mark('t_compiled'); document.body.classList.remove('loading'); prev = performance.now(); requestAnimationFrame(frame); if (!guideSeen() && (!params.has('debug') || params.has('guide'))) guide();
build().catch((e) => { console.error(e); fail(); });
