import * as THREE from 'three';
import { M, quality, canvas, tex, rng, rbox, Part, box, cyl } from './kit.js';
import * as PT from './parts.js';
import { buildRoom } from './room.js';
import { World, Body, Rope, boxColliders } from './physics.js';
import { Flow, Smoke, Sparks, makeDust, makeShaft } from './fx.js';
import { Post } from './post.js';
import { DriveScene, LockScene, CityScene, lockChip, powerPlug } from './scenes.js';
import { buildMachine, clipTo, scanSheet, TEAL } from './machine.js';
import { laptop, LaptopScene, letterbox, PostScene, keypadPhone, PhoneScene } from './memories.js';
import { Hulaki, yard, YardScene, airportDoor, DoorScene, allIn, AllInScene } from './memories2.js';
import { tableTennisBall, shuttlecock, volleyball, landline } from './playthings.js';
import { WindowToCard, PhotoToPackage, PhonesToChip, YardToCity } from './morphs.js';
import { loadFigure } from './figures.js';
import * as snd from './audio.js';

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
renderer.shadowMap.enabled = true; renderer.shadowMap.type = strong ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.setClearColor(0x000000, 1); renderer.autoClear = false; renderer.localClippingEnabled = true;
canvasEl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); });

const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0605, 0.022);
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
const C = v3(-1.5, 3.75, 0.35); // centre of the blast

await Promise.all(['800 40px Archivo', '700 40px Archivo', '600 40px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => 0)));
await new Promise((r) => setTimeout(r, 30));

const figure = await loadFigure().catch(() => null); // the page works without him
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

performance.mark('t_env');
// ---------- room ----------
const R = buildRoom(); scene.add(R.room); nicLight = R.crtLight; const crtHome = nicLight.position.clone(); scene.add(nicLight); const shaft = makeShaft(); scene.add(shaft);

// ---------- camera path ----------
const NQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, -0.46, 0.07)); const NP = v3(2.9, 3.15, 2.5);
const nw = (x, y, z) => v3(x, y, z).applyQuaternion(NQ).add(NP);
const qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)); const frameAt = (P, Q) => (x, y, z) => v3(x, y, z).applyQuaternion(Q).add(P);
const DP = v3(-3.9, 3.6, 2.8); const DT = qe(-0.22, 0.34, -0.05); const DQ = DT.clone().multiply(qe(0, 0, Math.PI / 2)); const dw = frameAt(DP, DT); // the drive lies on its side, plug to the right
const LP = v3(-2.6, 7.1, 3.6); const LQ = qe(-0.1, 0.26, 0.05); const lw = frameAt(LP, LQ);
const HP = v3(5.0, 5.7, 3.0); const HQ = qe(0.4, -0.35, 0.04); const hw = frameAt(HP, HQ); // Dad's laptop
const MP = v3(-0.7, 1.85, 5.0); const MQ = qe(-0.04, 0.12, 0.02); const mw = frameAt(MP, MQ); // the letterbox
const FP = v3(-5.3, 6.0, 3.3); const FQ = qe(-0.05, 0.3, 0.04); const fw = frameAt(FP, FQ); // Dad's phone
const YP = v3(-0.4, 10.2, 3.6); const YQ = qe(0, -0.1, 0).multiply(qe(-Math.PI / 2 + 0.5, 0, 0)); const yw = frameAt(YP, YQ); // the recycling yard
const CP = YP.clone(); const CQ = YQ.clone(); const cw = frameAt(CP, CQ); // the clinic city grows out of the yard, so it stands in the same place
const AP = v3(6.6, 10.2, 3.6); const AQ = qe(-0.02, -0.16, 0.015); const aw = frameAt(AP, AQ); // the airport door
const BP = v3(1.9, 4.9, 6.6); const BQ = qe(0.14, 0.2, -0.03); const bw = frameAt(BP, BQ); // ALL IN
// the stops, by name
const I = { freeze: 0, laptop: 4, nic: 5, photo: 6, drive: 7, phone: 8, lock: 9, yard: 10, city: 11, door: 12, allin: 13, machine: 14, end: 15 };
// pos, look, fov, focus distance (0 = look point), aperture, portrait pull-back, frame shift x/y
const INTRO = { p: v3(1.35, 3.05, 11.2), l: v3(0.95, 2.35, 0), fov: 33, f: 0, a: 1.1, k: 1.12, sx: -0.13, sy: 0.02 };
const PUSH = { p: v3(-0.5, 3.75, 6.4), l: v3(-0.95, 3.35, 0), fov: 33, f: 0, a: 1.5, k: 0.92, sx: -0.1, sy: 0.05 };
const PATH = [
  { p: v3(0.2, 3.6, 13.2), l: v3(-0.1, 3.75, 0), fov: 38, f: 8.2, a: 0.95, k: 0.85, sx: -0.05, sy: 0 },
  { p: v3(-1.5, 3.5, 9.3), l: v3(-1.25, 3.85, 0.5), fov: 38, f: 4.2, a: 0.85, k: 0.85, sx: 0, sy: 0 },
  { p: v3(-2.35, 4.3, 6.2), l: v3(-0.7, 3.95, 1.3), fov: 38, f: 3.0, a: 0.6, k: 0.95, sx: 0, sy: 0 },
  { p: v3(-0.35, 4.75, 5.35), l: v3(1.9, 3.7, 2.0), fov: 37, f: 2.4, a: 0.55, k: 0.95, sx: 0, sy: 0 },
  { p: hw(0.1, 1.1, 4.9), l: hw(0.05, 0.8, 0), fov: 35, f: 4.9, a: 0.55, k: 0.96, sx: -0.17, sy: 0 },
  { p: nw(0.12, 0.2, 3.35), l: nw(-0.02, 0.0, 0), fov: 35, f: 3.25, a: 0.62, k: 0.98, sx: -0.17, sy: 0 },
  { p: mw(0.15, 0.35, 4.3), l: mw(0.1, 0.18, 0), fov: 35, f: 4.0, a: 0.6, k: 1.3, sx: -0.17, sy: 0 },
  { p: dw(0.38, 0.42, 3.75), l: dw(0.4, 0.2, 0), fov: 35, f: 3.6, a: 0.6, k: 1.0, sx: -0.17, sy: 0 },
  { p: fw(0.1, 0.1, 5.3), l: fw(0.05, 0.3, 0), fov: 35, f: 5.2, a: 0.6, k: 0.92, sx: -0.17, sy: 0 },
  { p: lw(0.25, 0.2, 3.9), l: lw(0.02, 0, 0), fov: 35, f: 3.6, a: 0.6, k: 0.86, sx: -0.17, sy: 0 },
  { p: yw(0.1, -2.75, 3.3), l: yw(0.0, 0.02, 0.1), fov: 35, f: 4.0, a: 0.5, k: 0.96, sx: -0.17, sy: 0 },
  { p: cw(0.05, -2.2, 3.7), l: cw(0.0, -0.08, 0), fov: 35, f: 4.15, a: 0.55, k: 0.96, sx: -0.17, sy: 0 },
  { p: aw(0.2, 0.05, 5.6), l: aw(0.0, 0.08, 0), fov: 35, f: 5.0, a: 0.5, k: 0.94, sx: -0.17, sy: 0 },
  { p: bw(0.1, 2.5, 4.0), l: bw(0.0, -0.02, 0), fov: 35, f: 4.2, a: 0.6, k: 0.92, sx: -0.17, sy: 0 },
  { p: v3(0.9, 2.9, 11.8), l: v3(0.0, 2.3, 0), fov: 33, f: 0, a: 1.1, k: 1.1, sx: -0.17, sy: 0 },
  { p: v3(innerWidth < innerHeight ? -1 : -0.5, 1.75, 9.5), l: v3(innerWidth < innerHeight ? -0.75 : -0.2, 1.95, 0), fov: 33, f: 6.6, a: 0.9, k: innerWidth < innerHeight ? 0.7 : 0.92, sx: -0.17, sy: 0 },
];
// what the camera is looking at per stop: place, how much room its view needs, how wide the sharp shadow is
const SUBJ = { [I.laptop]: [HP, 1.7, 2.2], [I.nic]: [NP, 1.35, 1.7], [I.photo]: [MP, 1.5, 1.8], [I.drive]: [DP, 1.5, 1.7], [I.phone]: [FP, 2.0, 2.3], [I.lock]: [LP, 1.4, 1.7], [I.yard]: [YP, 1.9, 2.2], [I.city]: [CP, 1.75, 2.3], [I.door]: [AP, 1.9, 2.4], [I.allin]: [BP, 1.4, 1.7] }; const HANDS = Object.keys(SUBJ).map(Number);
// scroll position in screens → stop on the path. A memory and its project are one screen of travel apart, everything else is shorter
const KEYS = [[0.5, 0], [2.2, 4], [3.1, 4], [4.1, 5], [5.1, 5], [5.65, 6], [6.55, 6], [7.55, 7], [8.95, 7], [9.5, 8], [10.4, 8], [11.4, 9], [12.5, 9], [13.05, 10], [13.95, 10], [14.95, 11], [16.35, 11], [16.95, 12], [17.95, 12], [18.7, 13], [19.4, 13], [20.5, 14], [21.5, 14], [22.0, 15]]; const SCREENS = 22.9; // style.css: main is (SCREENS + 1) * 100vh
const RB = [19.45, 20.9]; // where time runs backwards
const curveP = new THREE.CatmullRomCurve3(PATH.map((k) => k.p), false, 'centripetal'); const curveL = new THREE.CatmullRomCurve3(PATH.map((k) => k.l), false, 'centripetal');
const shot = { p: v3(0, 0, 0), l: v3(0, 0, 0), fov: 35, f: 5, a: 1, k: 1, sx: 0, sy: 0 };
const NUM = ['fov', 'f', 'a', 'k', 'sx', 'sy', 'w']; // w: half the width the picture needs beside the text
for (const q of [INTRO, PUSH, ...PATH]) q.w = 0; { const w = { laptop: 1.42, nic: 1.4, photo: 1.42, drive: 1.36, phone: 1.75, lock: 1.32, yard: 1.62, city: 1.6, door: 1.7, allin: 1.15 }; for (const n in w) PATH[I[n]].w = w[n]; }
const setShot = (out, A, B, k) => { out.p.lerpVectors(A.p, B.p, k); out.l.lerpVectors(A.l, B.l, k); for (const n of NUM) out[n] = mix(A[n] || A.p.distanceTo(A.l), B[n] || (n === 'f' ? B.p.distanceTo(B.l) : 0), k); if (!A.sx || !B.sx) { out.sx = mix(A.sx, B.sx, k); } out.sy = mix(A.sy, B.sy, k); return out; };
const follow = {}; // stop → what the camera watches on the way to the next one
const tmpA = { p: v3(0, 0, 0), l: v3(0, 0, 0) };
function pathShot(u, out) { // eases into every stop
  const n = PATH.length - 1; const x = clamp(u) * n; const i = Math.min(n - 1, Math.floor(x)); const f = x - i; const e = mix(f, smooth(f), 0.55); const t = (i + e) / n;
  setShot(out, PATH[i], PATH[i + 1], e); curveP.getPoint(t, out.p); curveL.getPoint(t, out.l); if (i === I.nic) out.p.z += Math.sin(e * Math.PI) * 0.8; if (i === I.city) out.p.z += Math.sin(e * Math.PI) * 1.6;
  const F = follow[i]; if (F) out.l.lerp(F, 0.75 * Math.pow(Math.sin(e * Math.PI), 0.8)); return out; // keep the thing that is changing in the picture
}

performance.mark('t_room');
// ---------- parts ----------
const world = new World(); const heroes = [];
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
function hero(obj, o) {
  const b = new Body({ cols: boxColliders(obj.userData.box), mass: 1, sound: obj.userData.sound, k: o.k, name: obj.name });
  const s = obj.userData.box.getSize(v3(0, 0, 0)); b.mass = clamp(obj.userData.density * Math.cbrt(s.x * s.y * s.z + 0.004) * 2.6, 0.25, 9); b.inertia = 0.32 * b.mass * b.radius * b.radius;
  b.home.set(...o.at); b.homeQ.copy(o.q || E(...o.r)); const st = o.from; b.start.copy(st ? v3(...st) : C); b.startQ.copy(o.fromQ || (o.fromR ? E(...o.fromR) : st ? E(0, 0, 0) : b.homeQ)); b.spin.set(...(o.spin || [0, 0, 0])); b.size = s.length() * 0.5; b.obj = obj; b.hiddenBefore = !st || !!o.hide; b.delay = o.delay || 0; b.range = o.range; b.still = !!o.still;
  world.add(b); heroes.push(b); scene.add(obj); return b;
}
const bd = [0, 1, 2].map((i) => { const P = PT.motherboard(i); return [P.build(), P.center]; }); const BO = [-0.62, 1.78, -0.88]; const bAt = (i) => [BO[0] + bd[i][1][0], BO[1] + bd[i][1][1], BO[2]];
hero(bd[0][0], { at: [1.15, 5.35, 2.5], r: [-0.45, -0.3, 0.5], from: bAt(0), spin: [1, 0, 0] });
hero(bd[1][0], { at: [1.35, 1.75, 2.9], r: [-0.62, 0.35, -0.3], from: bAt(1), spin: [0, 1, 0] });
hero(bd[2][0], { at: [4.9, 3.6, 0.7], r: [0.25, -0.7, 0.35], from: bAt(2), spin: [0, 0, 1] });
const nicPart = PT.nic(); const nicB = hero(nicPart.build(), { at: NP.toArray(), q: NQ, from: [-0.95, 1.83, -0.06], fromR: [Math.PI / 2, 0, 0], spin: [0, 1, 0], k: 1.8 });
hero(PT.cooler().build(), { at: [3.3, 1.75, 6.2], r: [0.7, 0.6, 0.25], from: [-0.82, 2.7, -0.72], spin: [1, 1, 0] });
hero(PT.fan({ s: 0.82 }).build(), { at: [-0.45, 4.35, 6.3], r: [0.22, 0.55, 0.3], from: [-0.82, 2.7, -0.12], spin: [0, 0, 2] });
hero(PT.ram().build(), { at: [-2.75, 5.35, 3.6], r: [0.35, 0.5, -0.45], from: [0.1, 2.96, -0.66], fromR: [Math.PI / 2, 0, 0], spin: [0, 1, 1] });
hero(PT.ram().build(), { at: [2.55, 4.75, 4.0], r: [-0.5, -0.5, 0.75], from: [0.1, 2.82, -0.66], fromR: [Math.PI / 2, 0, 0], spin: [1, 0, 1] });
const hddPart = PT.hdd(); const hddB = hero(hddPart.build(), { at: DP.toArray(), q: DQ, k: 1.8, from: [1.36, 2.5, -0.1], fromR: [-Math.PI / 2, 0, Math.PI / 2], spin: [0, 1, 0] });
hero(PT.disc().build(), { at: [1.15, 1.2, 6.9], r: [-0.5, -0.45, 0.1], from: [1.36, 3.4, 0], fromR: [Math.PI / 2, 0, 0], spin: [1, 0, 0] });
hero(PT.psuShell().build(), { at: [-1.35, 5.75, 2.6], r: [0.45, Math.PI - 0.25, -0.22], spin: [1, 0, 0] });
hero(PT.psuShell({ bottom: true }).build(), { at: [-0.35, 2.75, 1.35], r: [-0.7, Math.PI + 0.5, 0.35], spin: [0, 1, 0] });
hero(PT.psuGuts().build(), { at: [-1.35, 3.85, 2.55], r: [-0.42, 0.38, 0.16], spin: [0, 1, 0] });
hero(PT.fan({ s: 0.76, grill: true, broken: true }).build(), { at: [-5.6, 3.1, 1.3], r: [-0.1, 0.6, 0.2], spin: [1, 0, 1] });
hero(PT.transformer().build(), { at: [0.35, 4.35, 3.5], r: [0.5, -0.5, 0.4], spin: [1, 1, 0] });
hero(PT.coil().build(), { at: [-0.95, 4.72, 3.95], r: [0.45, 0.35, 0.2], spin: [1, 2, 0] });
hero(PT.coil().build(), { at: [3.3, 2.05, 5.1], r: [0.9, 0.2, 0.5], spin: [2, 0, 0] });
hero(PT.bigCap().build(), { at: [-1.95, 3.45, 4.35], r: [-0.55, 1.05, 0.3], spin: [1, 0, 1] });
hero(PT.bigCap().build(), { at: [5.3, 1.7, 3.4], r: [0.9, -0.6, 0.2], spin: [0, 2, 0] });
hero(PT.sink().build(), { at: [-0.1, 5.35, 4.8], r: [0.8, 0.4, 0.5], spin: [1, 0, 0] });
hero(PT.fuse().build(), { at: [-1.35, 4.05, 5.1], r: [0.3, 0.2, 0.9], spin: [2, 1, 0] });
const lockB = hero(lockChip().build(), { at: LP.toArray(), q: LQ, k: 1.8, spin: [1, 0, 1] });
hero(PT.sidePanel().build(), { at: [6.4, 3.6, -0.6], r: [0.15, -0.65, 0.35], from: [1.5, 2.6, -1.2], hide: true, spin: [0, 0, 0] });
// the memories
const lapP = laptop(); const lapB = hero(lapP.build(), { at: HP.toArray(), q: HQ, k: 1.8, spin: [0, 1, 0], still: true });
const postB = hero(letterbox().build(), { at: MP.toArray(), q: MQ, k: 1.8, spin: [0, 1, 0], still: true });
const phoneB = hero(keypadPhone(true).build(), { at: FP.toArray(), q: FQ, k: 1.8, spin: [1, 0, 0], still: true });
const yardP = yard(); const yardB = hero(yardP.build(), { at: YP.toArray(), q: YQ, k: 2.4, range: [I.lock + 0.2, I.city - 0.02], still: true });
const doorP = airportDoor(); const doorB = hero(doorP.build(), { at: AP.toArray(), q: AQ, k: 2.4, range: [I.yard + 0.75, I.allin - 0.35], still: true });
const allP = allIn(); const allB = hero(allP.build(), { at: BP.toArray(), q: BQ, k: 1.8, range: [I.city + 0.7, 99], still: true });
// things to play with
const llP = landline(); const DESK = v3(1.4, 0, 1.95); const llB = hero(llP.build(), { at: [5.5, 2.75, 2.4], r: [0.75, -0.5, 0.35], from: DESK.toArray(), fromR: [0, -0.3, 0], spin: [1, 1, 0] }); llB.shrink = true;
const tall = innerWidth < innerHeight; const BALLS = [[tableTennisBall(), [1.35, 2.75, 7.3], [0.1, 0, 0], 'Table tennis: good without even trying.'], [shuttlecock(), tall ? [0.55, 5.3, 5.4] : [-0.75, 5.35, 5.7], [0.5, 0.3, 2.5], 'Badminton: I still play.'], [volleyball(), tall ? [-0.85, 4.5, 5.4] : [2.75, 3.2, 6.1], [0.3, 0.5, 0.2], 'Volleyball: let’s not talk about it.']].map(([P, at, r, line], i) => { const b = hero(P.build(), { at, r, spin: [1, 1, 1] }); b.ball = i; b.line = line; b.k = i === 0 ? 1.5 : 1.1; return b; });
const sd = PT.screwdriver().build(); sd.children[0].castShadow = true;
const sdB = hero(sd, { at: [0.9, 6.35, 3.5], r: [0.25, 0.3, 2.15], from: [R.psuPos.x, R.psuPos.y, 0.6], spin: [0, 0, 1] });

performance.mark('t_heroes');
// ---------- small debris, instanced ----------
const rand = rng(1234); const sets = []; const pathPts = Array.from({ length: 180 }, (_, i) => curveP.getPoint(i / 179)); const early = pathPts.slice(0, 48); const VIEWS = HANDS.map((i) => [PATH[i].p, SUBJ[i][0], SUBJ[i][1]]).concat([[I.laptop, HP, NP], [I.photo, MP, DP], [I.phone, FP, LP]].flatMap(([i, A, B]) => [0.35, 0.6].map((f) => [curveP.getPoint((i + f) / (PATH.length - 1)), A.clone().lerp(B, smooth(f)).add(v3(0, 0, 0.9)), 0.8]))).map(([a, b, r]) => { const d = b.clone().sub(a); const a2 = a.clone().addScaledVector(d, -0.35); d.multiplyScalar(1.35); const L = d.length(); return { a: a2, d: d.normalize(), L, r }; });
const heroSpace = heroes.map((h) => ({ p: h.home, r: h.radius * 0.8 })); heroSpace.push({ p: CP, r: 1.8 });
// nothing big may stand between the camera and what it is looking at
for (const h of heroes) { if (h.still || h.range || h.ball !== undefined || h === nicB || h === hddB || h === lockB) continue; for (let t = 0; t < 30; t++) { let moved = false; for (const { a, d, L, r } of VIEWS) { const q = h.home.clone().sub(a); const k = q.dot(d); if (k < -0.6 || k > L + 0.4) continue; const c = a.clone().addScaledVector(d, k); const off = h.home.clone().sub(c); const need = Math.min(r, 0.35 + (r - 0.35) * clamp(k / L)) + h.radius * 0.6; if (off.length() < need) { if (off.length() < 0.05) off.set(1, 0.3, 0); h.home.copy(c).add(off.setLength(need + 0.02)); if (h.home.y < 0.8) h.home.y = 0.8; moved = true; } } if (!moved) break; } }
function place(near, r) {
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
let letters;
for (const kind of PT.smallKinds()) {
  const geos = kind.P.geos(); const box3 = new THREE.Box3(); geos.forEach(([, g]) => { g.computeBoundingBox(); box3.union(g.boundingBox); }); const cols0 = boxColliders(box3); const items = [];
  const count = Math.round(kind.share * (light ? 0.42 : 1));
  for (let i = 0; i < count; i++) {
    const sc = rand.range(0.9, 1.45); const cols = cols0.map((c) => ({ l: c.l.clone().multiplyScalar(sc), r: c.r * sc, w: v3(0, 0, 0) })); const b = new Body({ cols, mass: clamp(kind.P.density * 0.32 * sc, 0.06, 1), sound: kind.P.sound, name: kind.P.name });
    const p = place(kind.near, b.radius); if (!p) continue; b.home.copy(p); b.homeQ.setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28)); b.startQ.copy(b.homeQ); b.start.copy(C).add(v3(rand.range(-0.5, 0.5), rand.range(-0.3, 0.3), rand.range(-0.4, 0.4))); b.spin.set(rand.int(-3, 3), rand.int(-3, 3), rand.int(-2, 2)); b.delay = rand.range(0, 0.12); b.scale = sc; b.size = b.radius; b.hiddenBefore = true; world.add(b); items.push(b);
  }
  const meshes = geos.map(([m, g], i) => { const im = new THREE.InstancedMesh(g, m, items.length); im.frustumCulled = false; im.castShadow = !kind.glass; im.receiveShadow = true; if (kind.glass) im.renderOrder = 3; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.visible = false; scene.add(im); return im; });
  meshes.slice(1).forEach((m) => { m.instanceMatrix = meshes[0].instanceMatrix; }); sets.push({ items, meshes });
  if (kind.key) { // printed letters
    const abc = 'QWERTYUIOPASDFGHJKLZXCVBNM123456'; const [c, g] = canvas(512, 256); g.fillStyle = '#231f18'; g.font = '700 38px Archivo, Arial'; [...abc].forEach((ch, i) => g.fillText(ch, (i % 8) * 64 + 13, Math.floor(i / 8) * 64 + 42));
    const m = new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv * vec2(.125, .25) + aOff;'); };
    const pg = new THREE.PlaneGeometry(0.115, 0.115).translate(0, 0.008, 0.049); const word = 'HIMALKABOOM'; const off = new Float32Array(items.length * 2); items.forEach((_, i) => { const n = Math.max(0, abc.indexOf(word[i % word.length])); off[i * 2] = (n % 8) / 8; off[i * 2 + 1] = 0.75 - Math.floor(n / 8) / 4; }); pg.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2));
    letters = new THREE.InstancedMesh(pg, m, items.length); letters.instanceMatrix = meshes[0].instanceMatrix; letters.frustumCulled = false; letters.visible = false; scene.add(letters); meshes.push(letters);
  }
}
world.settle();

performance.mark('t_small');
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
const jackW = () => _j.set(-1.42, 0.06, 0.2).multiplyScalar(1).applyQuaternion(nicB.q).add(nicB.pos); const _j = v3(0, 0, 0);
const eth = cab({ strands: [0xa89b86], r: 0.05, n: 24, start: [[-2.4, 1.89, -0.2], [-2.6, 1.2, -0.6], [-2.9, 0.3, -0.8], [-3.6, 0.1, -1.4]], home: [nw(-1.42, 0.06, 0.2), nw(-1.8, -0.02, 0.3), nw(-2.1, -0.65, 0.2), nw(-1.4, -1.2, -0.6), nw(-2.4, -1.7, -1.6)], pinA: jackW });
const plugM = powerPlug(); scene.add(plugM); cab({ strands: YR, r: 0.024, n: 22, start: [out, [-0.1, 3.2, 0.5], [0.6, 2.9, 0.4], [1.2, 2.6, 0.2]], home: [dw(0.99, 0, -0.1), dw(1.3, 0.02, -0.12), dw(1.75, -0.28, -0.3), dw(1.9, -0.95, -0.3), dw(1.2, -1.5, -0.6)], pinA: () => driveS.tail(_j) });
const rjMesh = rj45(); nicB.obj.add(rjMesh); rjMesh.position.set(-1.14, 0.06, 0.2); rjMesh.rotation.set(0, 0, -Math.PI / 2);

// ---------- network card: light pulses, jumper, timer ----------
const NIC = PT.NIC; const top = nicPart.top; const nicG = nicB.obj; const nlp = v3(0, 0, 0);
const pulseMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: -1 }, uF: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(1, 0.36, 0.06) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 vUv; uniform float uH, uF, uT; uniform vec3 uC; void main(){ float e = pow(abs(sin(vUv.y * 9.4248)), 3.) + .1; float d = uH - vUv.x; float a = step(0., d) * exp(-d * 7.); float q = fract(vUv.x * 1.5 - uT * 1.5); float b = pow(q, 7.) * 1.1 + .06; float k = mix(a, b, uF) * e; gl_FragColor = vec4(uC * k * 7., 1.); }' });
const strips = {};
for (const [name, pts] of Object.entries(nicPart.paths)) {
  const m = pulseMat(); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const P = []; const U = []; const I = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(pts.length - 1, i + 1)]; const d = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize(); for (const s of [-1, 1]) { P.push(p[0] - d.y * s * 0.036, p[1] + d.x * s * 0.036, 0); U.push(L[i] / L[L.length - 1], s * 0.5 + 0.5); } if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k, k + 1, k - 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.position.z = top + 0.003; nicG.add(mesh); strips[name] = { m, pts, L };
}
const jump = PT.jumper(); nicG.add(jump); const JZ = top + 0.17; const holdX = NIC.pinX - NIC.pitch / 2; const nowX = NIC.pinX + NIC.pitch / 2; const jt = v3(holdX, NIC.pinY, JZ); jump.position.copy(jt);
let nlI = 0; let driveS; const call = { t: 0, fixed: false, drag: false, last: '' };
const along = (s, k) => { const { pts, L } = strips[s]; const d = clamp(k) * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1]); return [mix(pts[i - 1][0], pts[i][0], f), mix(pts[i - 1][1], pts[i][1], f)]; };
function setState(t) { if (call.last !== t) { call.last = t; $('state').textContent = t; } }
function updateCall(dt, active) {
  call.t += dt; const t = call.t; const seg = (a, b) => (t - a) / (b - a);
  for (const s of Object.values(strips)) { s.m.uniforms.uT.value += dt; s.m.uniforms.uF.value += ((call.fixed ? 1 : 0) - s.m.uniforms.uF.value) * Math.min(1, dt * 14); }
  if (call.fixed) { nlI += (1.1 - nlI) * Math.min(1, dt * 6); nicLight.color.setRGB(1, 0.72, 0.42); nlp.set(0.1, 0.1, 0.5); $('ms').textContent = '40'; return; }
  const O = 0.16; const D = 0.32; const A = 0.5; const H = 1.84; const B = 2.0;
  const h = (s, a, b) => { const k = seg(a, b); strips[s].m.uniforms.uH.value = k < 0 ? -1 : k * 1.0 + Math.max(0, k - 1) * 0.6; };
  h('out', 0, O); h('dev', O, D); h('ack', D + 0.02, A); h('back', H, B); let q; let li = 1.4;
  if (t < O) { q = along('out', seg(0, O)); setState('sending'); } else if (t < D) q = along('dev', seg(O, D)); else if (t < A) { q = along('ack', seg(D, A)); } else if (t < H) { q = [holdX, NIC.pinY - 0.08]; li = 0.7 + 1.5 * seg(A, H) + 0.35 * Math.sin(t * 9); setState('reply is here, waiting for the ACK'); } else if (t < B) { q = along('back', seg(H, B)); li = 2; } else { q = [0.8, -0.5]; li = Math.max(0, 1.6 - (t - B) * 3); setState('about 2 seconds'); }
  nicLight.color.setRGB(1, 0.38, 0.08); nlp.set(q[0], q[1], 0.28); nlI = li; if (active && !(t > B)) $('ms').textContent = Math.min(2000, Math.round((t / B) * 2000)).toLocaleString('en-US'); else if (t > B) $('ms').textContent = '2,000';
  if (t > 3.3) { call.t = 0; if (active) snd.tick(true); }
}
function applyFix() {
  if (call.fixed) return; call.fixed = true; call.drag = false; jt.set(nowX, NIC.pinY, JZ); $('cap-nic').classList.add('fixed'); setState('every packet acknowledged at once'); snd.click(); setTimeout(snd.fixed, 90);
  const p = v3(nowX, NIC.pinY, JZ).applyQuaternion(nicB.q).add(nicB.pos); sparks.emit(p, 1.6); $('live').textContent = 'Fixed. The call went from about 2 seconds to 40 milliseconds.';
}

// ---------- atmosphere ----------
const flow = new Flow(renderer); const smoke = new Smoke(light ? 34 : strong ? 90 : 64, C, flow); const sparks = new Sparks(light ? 460 : 1500, C); sparks.mesh.renderOrder = 4; scene.add(sparks.mesh);
const dust = makeDust(light ? 260 : 900, flow); dust.renderOrder = 6; scene.add(dust);
const post = new Post(renderer, light ? { samples: 2, taps: 20, smoke: 0.34, plain: true } : strong ? { samples: 4, taps: 56, smoke: 0.5 } : { samples: 2, taps: 26, smoke: 0.36, plain: true });
world.onHit = (a, b, p, v) => { const small = a.size < b.size ? a : b; const big = small === a ? b : a; snd.hit(small.sound, clamp(v / 5, 0.08, 1), small.size); if (v > 1.4) snd.hit(big.sound, clamp(v / 8, 0.05, 0.8), big.size); const m = ['metal', 'heavy', 'tiny']; if (v > 1.6 && m.includes(a.sound) && m.includes(b.sound)) sparks.emit(p, v * 0.55); };

// ---------- hands-on stops, the rebuild ----------
const fx = (p, k) => sparks.emit(p, k); const capEl = (id) => ({ root: $('cap-' + id), state: $('state-' + id), bars: [...$('cap-' + id).querySelectorAll('.bar4 i')] });
driveS = new DriveScene(hddB.obj, hddPart, plugM, fx, capEl('drive')); const hul = new Hulaki(); { const m = new THREE.Group(); m.add(hul.obj); m.rotation.z = -Math.PI / 2; hul.mount = m; hddB.obj.add(m); hul.obj.scale.setScalar(1.04); }
const lapS = new LaptopScene(lapB.obj, lapP, capEl('laptop')); const postS = new PostScene(postB.obj, fx, capEl('photo'), light); const phoneS = new PhoneScene(phoneB.obj, capEl('phone'), light); const yardS = new YardScene(yardB.obj, yardP, fx, capEl('yard'), light); const doorS = new DoorScene(doorB.obj, doorP, capEl('door'), figure, light); const allS = new AllInScene(allB.obj, allP, fx, () => flyOn());
const MEM = [[I.laptop, lapS, 'laptop'], [I.photo, postS, 'photo'], [I.phone, phoneS, 'phone'], [I.yard, yardS, 'yard'], [I.door, doorS, 'door'], [I.allin, allS, 'allin']];
const lockS = new LockScene(lockB.obj, scene, fx, capEl('lock'), light); const cityS = new CityScene(scene, fx, capEl('city'));
const w2c = new WindowToCard(scene, lapP, nicB); const p2p = new PhotoToPackage(scene, postS, hul); const p2c = new PhonesToChip(scene, phoneS, lockB, phoneB); const y2c = new YardToCity(scene, yardB, yardS, cityS);
/** every memory → project change, set from where the camera is */
function morph(t, live) { const k = (i) => clamp(t - i); w2c.update(k(I.laptop), NP, NQ, fx); if (t > I.photo - 0.6 && t < I.phone + 0.5) p2p.update(k(I.photo), fx); else { p2p.g.visible = false; hul.pack.visible = true; } p2c.update(k(I.phone), FP, FQ, LP, LQ, fx); y2c.update(k(I.yard), YP, YQ, CP, CQ, live); }
follow[I.laptop] = w2c.mesh.position; follow[I.photo] = p2p.g.position; follow[I.phone] = p2c.c; follow[I.door] = BP;
const mach = buildMachine(); scene.add(mach.g); const oldP = new THREE.Plane(v3(0, 1, 0), 1); const newP = new THREE.Plane(v3(0, -1, 0), 0); clipTo(R.blown, oldP); { const m = clipTo(mach.g, newP); mach.led = m.get(mach.led); mach.glass = mach.glassMesh.material; } mach.g.visible = false; const scan = scanSheet(); scene.add(scan); mach.back.uniforms.uI.value = 0; const stand = new THREE.Group(); if (figure) { const f = figure.clone(); f.position.y = 0.075; f.scale.setScalar(1.12); f.rotation.y = 0.12; const P = new Part('stand', 'plastic'); P.add(M.gloss, new THREE.LatheGeometry([[0, 0.075], [0.44, 0.075], [0.47, 0.06], [0.48, 0.03], [0.48, 0]].reverse().map((q) => new THREE.Vector2(...q)), 64), { c: 0x0d1113 }); stand.add(P.build(), f); stand.position.set(-1.5, 0, 3.0); } stand.visible = false; scene.add(stand);
const CITY_IN = { p: v3(-0.52, 3.02, -0.99), q: new THREE.Quaternion() };

// ---------- sizing ----------
let W = 0; let H = 0; let dpr = 1; const LEVELS = [1, 0.84, 0.7, 0.6]; let level = 0;
// the canvas keeps its size; only the picture drawn into it gets coarser, from buffers that already exist
function setLevel(i) { level = i; const t = post.use(i); sparks.u.uRes.value.set(t.w, t.h); dust.material.uniforms.uH.value = t.h; }
function resize() { W = canvasEl.clientWidth; H = canvasEl.clientHeight; dpr = Math.min(devicePixelRatio || 1, light ? 1.5 : 1.75); const cap = Math.sqrt((light ? 0.8e6 : strong ? 3.2e6 : 1.0e6) / (W * H * dpr * dpr)); if (cap < 1) dpr *= cap; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); post.size(renderer.domElement.width, renderer.domElement.height, LEVELS); setLevel(level); }
new ResizeObserver(resize).observe(canvasEl); resize();

// ---------- state ----------
let state = 'idle'; let stT = 0; let s = 0; let boomP = 0; let shake = 0; let flash = 0; let now = 0; let camU = 0; let introK = 0; let atNic = 0; let camInit = false; let camT = 0; let rb = 0; let rbOn = false; let near = {}; let act = null; let tryS = 0; let tt = 0; let rattle = 0; let leverT = 0; let yS = 0; let jumpT = 0; let lastP = 0; let thaw = 0; const wave = { t: 9, p: v3(0, 0, 0), k: 0 };
const camFrom = { p: v3(0, 0, 0), l: v3(0, 0, 0) }; const cur = { p: v3(0, 0, 0), l: v3(0, 0, 0), fov: 33, f: 9, a: 1, k: 1, sx: 0, sy: 0, w: 0 }; NUM.forEach((n) => { camFrom[n] = 0; });
const copyShot = (a, b) => { a.p.copy(b.p); a.l.copy(b.l); NUM.forEach((n) => { a[n] = b[n]; }); };
const mainEl = document.querySelector('main'); const prog = () => scrollY / (mainEl.offsetHeight / SCREENS || 1); // in screens
const goal = (y) => { const a = clamp(boomP + 0.07, 0.36, 0.7); if (y <= a) return 0; for (let i = 1; i < KEYS.length; i++) { const [y1, t1] = KEYS[i]; if (y <= y1) { const y0 = i === 1 ? a : KEYS[i - 1][0]; const t0 = KEYS[i - 1][1]; return t0 + ((y - y0) / (y1 - y0)) * (t1 - t0); } } return I.end; };
const veil = (fn) => { $('veil').classList.add('on'); setTimeout(() => { fn(); setTimeout(() => $('veil').classList.remove('on'), 60); }, 360); };
/** glides on through the rebuild after ALL IN; any touch, wheel or key hands the page back */
let glide = 0; const stopGlide = () => { if (glide) cancelAnimationFrame(glide); glide = 0; };
function flyOn() { const screen = mainEl.offsetHeight / SCREENS; const to = 21.0 * screen; if (reduce) { scrollTo({ top: to, behavior: 'instant' }); return; } stopGlide(); const from = scrollY; const t0 = performance.now() + 450; const step = (t) => { const k = clamp((t - t0) / 6200); scrollTo({ top: mix(from, to, k * k * (3 - 2 * k)), behavior: 'instant' }); glide = k < 1 ? requestAnimationFrame(step) : 0; }; glide = requestAnimationFrame(step); }
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stopGlide, { passive: true, capture: true });
const isOut = () => state === 'boom' || state === 'frozen'; const nearStop = (i) => (isOut() ? smooth((0.56 - Math.abs(camT - i)) / 0.5) : 0); const at = (i) => state === 'frozen' && nearStop(i) > 0.75;

const sdRest = { p: v3(0.35, 2.75, 3.6), d: v3(0.62, -0.1, 0.78).normalize() }; const sdPos = sdRest.p.clone(); const sdDir = sdRest.d.clone(); const sdGoal = sdRest.p.clone(); const UP = v3(0, 1, 0); let sdHeld = false; const pokeDir = v3(0.42, -0.06, 0.9).normalize();
function poke() { if (state !== 'idle') return; snd.start(); state = 'poke'; stT = 0; sdHeld = false; canvasEl.classList.remove('grabbing'); $('cap-intro').classList.remove('on'); }
/** quiet: the visitor jumped ahead, so the blast has already happened when the picture comes back */
function boom(quiet) {
  boomP = prog(); R.whole.visible = false; R.blown.visible = true; R.kWhole.visible = false; R.kBlown.visible = true; R.screen.uniforms.uCr.value = 1; rattle = 1; wave.t = 0; wave.k = 1.2; wave.p.copy(C); camT = 0; R.screen.uniforms.uOn.value = 1; for (const b of world.bodies) if (b.hiddenBefore || b === sdB) if (b.obj) b.obj.visible = true; for (const q of sets) q.meshes.forEach((m) => { m.visible = true; }); sdB.start.copy(sdPos); sdB.startQ.copy(sd.quaternion); copyShot(camFrom, cur); snd.nearBuzz(0); $('live').textContent = 'Kaboom. The parts hang frozen in the air.';
  if (quiet) { rattle = 0; wave.t = 9; state = 'frozen'; settle(); land(); return; }
  if (reduce) { state = 'boom'; stT = 99; s = 1; camU = 0; snd.hit('heavy', 0.6, 0.8); return; } state = 'boom'; stT = 0; flash = 1.5; shake = 1; snd.boom(); driveS.update(0.001, false, aim(), now); lockS.update(0.001, false, aim(), now); setTimeout(() => { if (state === 'boom') snd.freeze(); }, 520); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([90, 40, 160]);
}
const settle = () => { s = 1; camU = 0; for (const b of world.bodies) { b.pos.copy(b.home); b.q.copy(b.homeQ); b.sync(); } };
/** puts the camera where the page is scrolled to, without flying there */
function land() { const p = prog(); yS = p; camT = goal(p); rb = clamp((p - RB[0]) / (RB[1] - RB[0])); jumpT = 0; direct = p > 21.9 && !tryS; $('veil').classList.remove('on'); }
let direct = false; // jumped straight to the contact details: no need to poke first
function reset() { state = 'idle'; s = 0; yS = jumpT = thaw = 0; $('veil').classList.remove('on'); morph(0, true); camT = rb = 0; rbOn = false; tryS = 0; near = {}; oldP.constant = 1; mach.g.visible = scan.visible = cityS.obj.visible = false; R.kWhole.visible = true; R.kBlown.visible = false; R.screen.uniforms.uCr.value = R.screen.uniforms.uNew.value = 0; R.crt.position.y = 1.92; camInit = false; driveS.leave(); driveS.prog = 0; lockS.leave(); cityS.leave(); MEM.forEach(([, m]) => m.leave()); ringT = 0; stand.visible = false; $('state-play').textContent = ''; introK = 0; ropes.forEach((c) => { c.done = false; c.mesh.visible = true; if (c.end) c.end.visible = true; }); heroes.forEach((h) => h.obj.scale.setScalar(1)); R.whole.visible = true; R.blown.visible = false; R.screen.uniforms.uOn.value = 1; hideBefore(); call.fixed = false; call.t = 0; call.last = ''; jt.set(holdX, NIC.pinY, JZ); $('cap-nic').classList.remove('fixed'); sdPos.copy(sdRest.p); sdGoal.copy(sdRest.p); camU = 0; for (const b of world.bodies) { b.awake = false; b.vel.set(0, 0, 0); b.ang.set(0, 0, 0); } }
function hideBefore() { for (const b of heroes) b.obj.visible = !b.hiddenBefore && !b.range; plugM.visible = false; cityS.obj.visible = false; lockS.group.visible = false; for (const q of sets) q.meshes.forEach((m) => { m.visible = false; }); }
hideBefore();

/** the second try: same screwdriver, but this time nothing gives */
function tryPoke() { if (tryS !== 1) return; snd.start(); tryS = 2; tt = 0; sdHeld = false; canvasEl.classList.remove('grabbing'); if (reduce) hitGlass(); }
const tryAt = v3(-0.2, 2.75, 1.18); const sdV = v3(0, 0, 0); const TRY_REST = v3(0.55, 2.2, 4.5);
function hitGlass() {
  tryS = 3; tt = 0; mach.glass.uniforms.uHit.value = 0; mach.glass.uniforms.uAt.value.set(tryAt.x - mach.glassMesh.position.x, tryAt.y - mach.glassMesh.position.y); $('live').textContent = 'A shockwave hits. The new machine does not move.'; sdV.set(3.2, 2.6, 4.6); if (reduce) return;
  snd.shock(); sparks.u.uI.value = 1; sparks.emit(tryAt, 3); wave.t = 0; wave.k = 1; wave.p.copy(tryAt); flash = 0.35; shake = 0.55; rattle = 1; if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([40, 30, 80]);
}
function restart() { stopGlide(); veil(() => { scrollTo({ top: 0, behavior: 'instant' }); reset(); snd.calm(false); }); }

// ---------- the landline and the balls ----------
let ringT = 0; let tune = 0;
function ring() { snd.start(); ringT = snd.ringtone(tune); tune = (tune + 1) % 4; $('live').textContent = `Ringtone ${tune || 4} of 4.`; }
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
function nicRay() { const r = aim(); _q.copy(nicB.q).invert(); _a.copy(r.origin).sub(nicB.pos).applyQuaternion(_q); _b.copy(r.direction).applyQuaternion(_q); const t = (JZ - _a.z) / _b.z; return _a.addScaledVector(_b, t); }
const overJumper = (pad = 0) => { if (atNic < 0.7 || state !== 'frozen' || call.fixed) return false; const p = nicRay(); return Math.abs(p.x - jump.position.x) < 0.21 + pad && Math.abs(p.y - jump.position.y) < 0.13 + pad; };
const overDriver = (pad = 0) => { if (state !== 'idle' && tryS !== 1) return false; const r = aim(); for (let k = 0; k <= 10; k++) if (r.distanceToPoint(_a.copy(sdPos).addScaledVector(sdDir, k * 0.26)) < 0.2 + pad) return true; return false; };
/** what the pointer is over at the current stop: something to drag, or something to tap */
function target(pad) {
  if (state === 'idle' || state === 'frozen') { const r = aim(); if (state === 'idle' || camT < 1.6) { const over = (b, m) => _a.copy(b.pos).sub(r.origin).dot(r.direction) > 0.4 && r.distanceToPoint(b.pos) < b.radius * m + pad; if (over(llB, 0.72)) return { tap: ring }; if (state === 'frozen') for (const b of BALLS) if (over(b, 1)) return { tap: () => hitBall(b, r.closestPointToPoint(b.pos, v3(0, 0, 0))) }; } }
  if (rb > 0) return null; for (const [i, m] of MEM) if (at(i)) { const r = aim(); const h = m.over(r, pad); if (!h) return null; return h.tap ? { tap: () => m.tap() } : { drag: true, down: () => m.down(r), up: () => m.up() }; }
  if (at(I.drive)) { const r = aim(); if (driveS.over(r, pad)) return { drag: true, down: () => driveS.down(r), up: () => driveS.up() }; }
  if (at(I.lock)) { const r = aim(); if (lockS.over(r, pad)) return { drag: true, down: () => lockS.down(r, pad), up: () => lockS.up() }; }
  if (at(I.city)) { const h = cityS.over(aim(), pad * 0.4); if (h !== null) return { tap: () => cityS.tap(h) }; } return null;
}
/** returns true when something was taken hold of */
function press(pad, touch) {
  snd.start(); const tg = target(pad); if (tg && tg.tap) { if (!touch) tg.tap(); return false; } if (tg) { act = tg; tg.down(); canvasEl.classList.add('grabbing'); $('tag').classList.remove('on'); return true; }
  if (overDriver(pad)) { sdHeld = true; } else if (overJumper(pad)) { call.drag = true; snd.tick(false); $('tag').classList.remove('on'); } else if (state === 'frozen' && !rbOn) {
    const h = pick(pad); if (!h) return false; const r = ray.ray; camera.getWorldDirection(fwd); hitP.copy(r.origin).addScaledVector(r.direction, h.t); grabDist = _a.copy(hitP).sub(camera.position).dot(fwd);
    if (h.body) { world.startGrab(h.body, hitP); snd.hit(h.body.sound, 0.35, h.body.size); } else { ropeGrab = h.rope; h.rope.grab = h.i; h.rope.target.copy(h.rope.p[h.i]); snd.hit('cable', 0.6); }
    $('how-freeze').textContent = 'Everything here is loose. Keep scrolling to fly through.';
  } else return false;
  canvasEl.classList.add('grabbing'); return true;
}
function release() {
  canvasEl.classList.remove('grabbing'); if (sdHeld) { sdHeld = false; sdGoal.copy(tryS ? TRY_REST : sdRest.p); } if (act) { const a = act; act = null; a.up(); }
  if (call.drag) { call.drag = false; if (jump.position.x > NIC.pinX - 0.015 && Math.abs(jump.position.y - NIC.pinY) < 0.3) applyFix(); else { jt.set(holdX, NIC.pinY, JZ); snd.click(); } }
  const b = world.endGrab(); if (b && b.vel.length() > 2.5) snd.hit('cable', clamp(b.vel.length() / 16), 0.3); if (ropeGrab) { ropeGrab.grab = -1; ropeGrab = null; }
}
const holding = () => sdHeld || act || call.drag || world.grab || ropeGrab;
canvasEl.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button) return; setPtr(e.clientX, e.clientY); if (press(0.05)) { canvasEl.setPointerCapture(e.pointerId); e.preventDefault(); } });
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.over = true; setPtr(e.clientX, e.clientY); });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') release(); }); canvasEl.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') release(); });
document.addEventListener('pointerleave', () => { ptr.over = false; }); addEventListener('blur', release);
// Touch: a vertical swipe always scrolls. A sideways drag, or a short hold, takes hold of the part.
let tc = null;
canvasEl.addEventListener('touchstart', (e) => { if (e.touches.length > 1) { release(); tc = null; return; } const t = e.touches[0]; setPtr(t.clientX, t.clientY); ptr.over = ptr.touch = true; uvL.set(-9, -9); snd.start(); tc = { x: t.clientX, y: t.clientY, at: performance.now(), mode: '' }; const tg = target(0.1); if (overDriver(0.25) || overJumper(0.12) || (tg && tg.drag)) { press(0.12, true); tc.mode = 'grab'; e.preventDefault(); } }, { passive: false });
canvasEl.addEventListener('touchmove', (e) => { if (!tc) return; const t = e.touches[0]; const dx = Math.abs(t.clientX - tc.x); const dy = Math.abs(t.clientY - tc.y); if (!tc.mode && dx + dy > 5) { const want = dx > dy * 1.1 || performance.now() - tc.at > 170; tc.mode = want && press(0.3, true) ? 'grab' : 'scroll'; } setPtr(t.clientX, t.clientY); if (tc.mode === 'grab') e.preventDefault(); }, { passive: false });
const touchEnd = () => { if (tc && tc.mode === 'grab') release(); else if (tc && !tc.mode) { const tg = target(0.12); if (tg && tg.tap) tg.tap(); } tc = null; ptr.over = false; }; canvasEl.addEventListener('touchend', touchEnd); canvasEl.addEventListener('touchcancel', touchEnd);

$('poke').addEventListener('click', poke); $('fix').addEventListener('click', () => { snd.start(); applyFix(); }); $('again').addEventListener('click', restart);
$('cut').addEventListener('click', () => driveS.cut()); $('fake').addEventListener('click', () => lockS.throwOne(false)); $('change').addEventListener('click', () => { snd.start(); cityS.tryChange(1); }); $('approve').addEventListener('click', () => { snd.start(); cityS.approve(); }); $('repoke').addEventListener('click', tryPoke);
for (const [, m, id] of MEM) $('do-' + id).addEventListener('click', () => { snd.start(); m.act(); }); $('ring').addEventListener('click', ring); $('hit').addEventListener('click', () => hitBall(BALLS[nextBall]));
$('mute').addEventListener('click', () => { const m = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', String(m)); $('mute').textContent = m ? 'Sound off' : 'Sound on'; snd.start(); snd.setMuted(m); });
if (matchMedia('(pointer: coarse)').matches) $('how-freeze').textContent = 'Everything here is loose. Drag a part sideways to throw it. Swipe up to fly on.';

// ---------- loop ----------
const flight = (t) => (t < 0.52 ? 0.84 * (1 - Math.pow(1 - t / 0.52, 2.3)) : 0.84 + 0.16 * (1 - Math.pow(1 - clamp((t - 0.52) / 2.8), 2.4)));
const MORNING = new THREE.Color(0xffe0b8); const _e = new THREE.Euler(); const _s = v3(1, 1, 1);
function pose(b, k) { const q = clamp((k - b.delay * (1 - k)) / 1); b.pos.lerpVectors(b.start, b.home, q); b.q.slerpQuaternions(b.startQ, b.homeQ, smooth(q)); if (q < 1) b.q.multiply(_q.setFromEuler(_e.set(b.spin.x * q * 6.2832, b.spin.y * q * 6.2832, b.spin.z * q * 6.2832))); }
let shown = ''; const show = (id) => { if (shown === id) return; shown = id; for (const c of ['intro', 'freeze', 'laptop', 'nic', 'photo', 'drive', 'phone', 'lock', 'yard', 'city', 'door', 'allin', 'rebuild', 'try', 'end']) $('cap-' + c).classList.toggle('on', c === id); };
/** the page was scrolled far ahead before the blast had its moment */
function leap(mid) { if (mid) { state = 'boom'; } else { snd.start(); state = 'hold'; } jumpT = 0.001; $('veil').classList.add('on'); setTimeout(() => { if (mid ? state === 'boom' : state === 'hold') { if (mid) { state = 'frozen'; settle(); land(); } else boom(true); } }, 340); }
// ---------- the chapters: where you are, and a way to jump ----------
const CHAP = [[-1, 0], [I.laptop - 1, 4.2], [I.photo - 0.5, 7.65], [I.phone - 0.5, 11.45], [I.yard - 0.5, 15.0], [I.door - 0.5, 17.0], [I.allin + 0.5, 22.3]]; // from this stop on · where a click lands, in screens
const rail = $('rail'); const railB = [...rail.querySelectorAll('li button')]; let chapN = -1; const railOpen = (v) => { rail.classList.toggle('open', v); $('chap').setAttribute('aria-expanded', String(v)); };
railB.forEach((b, i) => b.addEventListener('click', () => { stopGlide(); snd.start(); railOpen(false); scrollTo({ top: Math.max(CHAP[i][1], i ? 0 : isOut() ? 0.55 : 0) * mainEl.offsetHeight / SCREENS, behavior: 'instant' }); })); $('chap').addEventListener('click', () => railOpen(!rail.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') railOpen(false); }); addEventListener('scroll', () => { if (rail.classList.contains('open')) railOpen(false); }, { passive: true });
function chapter() { let n = 0; if (state === 'frozen') for (let i = 0; i < CHAP.length; i++) if (camT >= CHAP[i][0]) n = i; if (n !== chapN) { chapN = n; railB.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('past', i < n); }); $('chap').firstElementChild.textContent = railB[n].textContent; } const a = CHAP[n][0]; const b = n + 1 < CHAP.length ? CHAP[n + 1][0] : I.end; const f = Math.round(clamp((n + clamp((camT - Math.max(0, a)) / (b - Math.max(0, a)))) / (CHAP.length - 1)) * 500) / 500; if (rail.f !== f) { rail.f = f; rail.style.setProperty('--f', f); } }
// the light each chapter has: colour grade (tint, amount), key colour and strength, room light, embers
const LOOK = { base: [1, 1, 1, 0, 0xffd9b8, 1, 1, 1, 0, 0, 0], [I.laptop]: [0.72, 0.97, 1.36, 0.72, 0xa9c8ff, 0.8, 0.8, 0.15, 0.01, 0.035, 0.08], [I.nic]: [1.14, 0.97, 0.82, 0.12, 0xffd0a4, 1, 1, 1, 0, 0, 0], [I.photo]: [1.3, 0.88, 0.88, 0.45, 0xffb79a, 1.25, 1.05, 0.5, 0.2, 0.07, 0.065], [I.drive]: [1.16, 0.96, 0.8, 0.14, 0xffd0a4, 1, 1, 1, 0, 0, 0], [I.phone]: [0.58, 0.8, 1.6, 0.66, 0x86a4ff, 0.55, 0.62, 0.08, 0.003, 0.012, 0.055], [I.lock]: [1.16, 0.96, 0.8, 0.12, 0xffc79a, 1, 1, 1, 0, 0, 0], [I.yard]: [1.13, 1.02, 0.8, 0.8, 0xfff0cc, 1.7, 1.5, 0.05, 0.5, 0.4, 0.25], [I.city]: [1.1, 0.98, 0.84, 0.16, 0xffd9b8, 0.95, 0.95, 0.8, 0, 0, 0], [I.door]: [0.68, 0.98, 1.4, 0.88, 0xd3e6ff, 1.35, 1.0, 0, 0.09, 0.16, 0.24], [I.allin]: [1.22, 0.93, 0.76, 0.2, 0xffcfa0, 1.05, 1, 1, 0.01, 0.004, 0] };
const looks = PATH.map((_, i) => { const a = LOOK[i] || LOOK.base; const c = new THREE.Color(a[4]); return [a[0], a[1], a[2], a[3], c.r, c.g, c.b, a[5], a[6], a[7], a[8], a[9], a[10]]; }); const look = looks[0].slice(); const mixLook = (A, B, k) => { for (let i = 0; i < 13; i++) look[i] = mix(A[i], B[i], k); };
// the one small light, per stop
const WARM = [1, 0.42, 0.12]; const LAMP = {
  [I.laptop]: { p: hw(-0.5, 1.0, 1.2), d: 3.2, c: [0.72, 0.86, 1], i: () => 1.5 + lapS.press * 2 }, [I.photo]: { p: mw(-0.1, 0.55, 1.2), d: 3, c: [1, 0.66, 0.36], i: () => 1.6 }, [I.drive]: { p: dw(0.35, 0.95, 1.15), d: 3, c: [1, 0.6, 0.3], i: () => 1.6 + 1.7 * driveS.power }, [I.phone]: { p: fw(0, 0.6, 1.5), d: 4, c: [1, 0.66, 0.36], i: () => 2.6 },
  [I.lock]: { p: lw(0, 0.1, 1.0), d: 2.2, c: WARM, i: () => { let h = 0; for (const q of lockS.hits) h = Math.max(h, Math.exp(-q.z * 4)); return 1 + h * 9 + lockS.run * 5; } }, [I.yard]: { p: yw(-0.2, -0.25, 1.1), d: 3.4, c: [1, 0.66, 0.36], i: () => 0.9 + 2.2 * yardS.run }, [I.city]: { p: cw(0, 0, 0.9), d: 3.4, c: [1, 0.66, 0.36], i: () => 2 }, [I.door]: { p: aw(0.15, 0.35, -0.25), d: 5, c: [0.5, 0.74, 1], i: () => 0.6 + 7 * doorS.open }, [I.allin]: { p: bw(-0.4, 1.3, 1.1), d: 3.4, c: [1, 0.5, 0.25], i: () => 1.4 + allS.press * 8 } };
let reducedStop = -1; const _c = v3(0, 0, 0); const pv = v3(0, 0, 0); let acc = 0; let frameNo = 0;
const AUTO = { [I.laptop]: 2.6, [I.photo]: 6.0, [I.phone]: 9.9, [I.yard]: 13.45, [I.door]: 17.2, [I.allin]: 19.05 };
/** things that happen by themselves when the visitor only scrolls */
function stops(p, dt) {
  for (const [i, m] of MEM) { const y = AUTO[i]; if (at(i) && p > y && !m.used && !m.done) m.act(true); if (Math.abs(camT - i) > 0.75) { if (act && m.held) release(); m.leave(); } }
  if (p > 4.75 && atNic > 0.95) applyFix(); if (p > 8.2 && at(I.drive) && !driveS.used) driveS.cut(true); if (p > 11.8 && at(I.lock) && !lockS.used && !lockS.auto) { lockS.auto = true; lockS.throwOne(false, true); } if (at(I.city)) { if (p > 15.3 && !cityS.tried) cityS.tryChange(1); if (p > 15.75 && !cityS.used) cityS.approve(); }
  if (!at(I.drive) && Math.abs(camT - I.drive) > 0.7) driveS.leave(); if (Math.abs(camT - I.lock) > 0.7) { lockS.leave(); lockS.auto = false; } if (camT < I.city - 0.7 && cityS.used) cityS.leave();
  if (rb > 0 && !rbOn) { rbOn = true; morph(I.end, false); world.endGrab(); if (ropeGrab) { ropeGrab.grab = -1; ropeGrab = null; } for (const b of world.bodies) { b.fromP = (b.fromP || v3(0, 0, 0)).copy(b.pos); b.fromQ = (b.fromQ || new THREE.Quaternion()).copy(b.q); b.late = clamp(b.start.y / 5) * 0.16 + (b.seed % 1) * 0.05; } if (!reduce) snd.rewind(); snd.calm(false); }
  if (rb <= 0 && rbOn) { rbOn = false; for (const b of world.bodies) { b.pos.copy(b.fromP); b.q.copy(b.fromQ); b.vel.set(0, 0, 0); b.ang.set(0, 0, 0); b.sync(); b.awake = true; b.sb = 1; } heroes.forEach((h) => { h.obj.visible = true; h.obj.scale.setScalar(1); }); snd.calm(true); }
  s = rbOn ? 1 - smooth(rb / 0.7) : 1;
  if (rb > 0.985 && !tryS) { tryS = 1; tt = 0; sdPos.copy(TRY_REST); sdGoal.copy(TRY_REST); if (direct) { tryS = 3; tt = 9; sdV.set(0, 0, 0); } direct = false; } if (rb < 0.96 && tryS) { tryS = 0; sdHeld = false; } if (tryS === 1 && p > 21.25 && camT > I.machine - 0.1) tryPoke(); void dt;
}
/** old parts fly back into the case, the light sheet climbs, and below it everything is new */
const rbEase = (k) => 1 - Math.pow(clamp(k), 2.1);
function rebuild(dt) {
  const y = mix(-0.15, mach.top + 0.12, smooth((rb - 0.4) / 0.54)); oldP.constant = -y; newP.constant = y; R.blown.visible = isOut() && rb < 0.95; mach.g.visible = rb > 0.38; scan.visible = rb > 0.385 && rb < 0.95; scan.position.y = y; scan.material.uniforms.uT.value = now; scan.material.uniforms.uI.value = smooth((rb - 0.385) / 0.05) * smooth((0.95 - rb) / 0.03);
  const kc = smooth((rb - 0.08) / 0.5); cityS.obj.position.lerpVectors(CP, CITY_IN.p, kc); cityS.obj.position.z += Math.sin(kc * Math.PI) * 2.4; cityS.obj.quaternion.slerpQuaternions(CQ, CITY_IN.q, kc); cityS.teal = smooth((rb - 0.62) / 0.25);
  const up = clamp((rb - 0.9) / 0.1); const u = mach.glass.uniforms; u.uHit.value += dt; const pulse = tryS === 3 ? Math.exp(-tt * 1.6) * 2.6 : 0; mach.back.uniforms.uI.value = up * 1.2 + pulse * 0.4; mach.led.color.copy(TEAL).multiplyScalar(mix(0.9, 2.3, up) + 0.12 * Math.sin(now * 1.7) + pulse); mach.fans.forEach((f, i) => { f.rotation.z -= dt * (4 + up * 14 + i * 0.6); });
  if (!rbOn) return;
  for (const b of world.bodies) { if (b === sdB) continue; if (b.range && camT < b.range[0]) { b.obj.visible = false; continue; } const k = clamp((rb - 0.02 - b.late) / 0.46); b.sb = rbEase(k); pose(b, b.sb); const q = smooth(k / 0.25); if (q < 1) { b.pos.lerpVectors(b.fromP, b.pos, q); b.q.slerpQuaternions(b.fromQ, b.q.clone(), q); } if (b.obj) { b.obj.visible = !(k >= 1 && (b.hiddenBefore || b.shrink || b.start.y - 0.5 < y)) && rb < 0.95; b.obj.scale.setScalar(b.hiddenBefore || b.shrink ? Math.max(0.001, Math.min(1, b.sb * 6)) : 1); } }
  if (tryS === 0) { const k = smooth(rb / 0.96); sdPos.lerpVectors(sdB.fromP, TRY_REST, k); sdDir.copy(sdRest.d); sdB.pos.copy(sdPos); sdB.q.slerpQuaternions(sdB.fromQ, _q.setFromUnitVectors(UP, sdDir), k); }
}
function driver(dt) { // second try
  tt += dt; if (tryS === 1) { if (sdHeld) { const r = aim(); const over = sdPos.x > -2.5 && sdPos.x < 2.7 && sdPos.y < 5; plane.set(_b.set(0, 0, 1), -(over ? 1.3 : 2.9)); if (r.intersectPlane(plane, _a)) sdGoal.copy(_a); if (over && sdPos.z < 1.62) { tryAt.set(clamp(sdPos.x, -2, 2.1), clamp(sdPos.y, 0.5, 4.5), 1.18); tryPoke(); return; } } else { sdGoal.copy(TRY_REST); if (!reduce) { sdGoal.y += Math.sin(now * 1.1) * 0.06; sdGoal.x += ndc.x * 0.14; } } sdPos.lerp(sdGoal, 1 - Math.exp(-dt * (sdHeld ? 15 : 4))); sdDir.lerp(sdHeld ? pokeDir : sdRest.d, 1 - Math.exp(-dt * 7)).normalize(); }
  else if (tryS === 2) { const k = clamp(tt / 0.36); _a.copy(tryAt); _a.z += 1.1 * (1 - k * k); sdPos.lerp(_a, 1 - Math.exp(-dt * 16)); sdDir.lerp(pokeDir, 1 - Math.exp(-dt * 12)).normalize(); if (tt > 0.36) hitGlass(); }
  else { sdV.y -= dt * 4.5; sdPos.addScaledVector(sdV, dt); sdDir.applyAxisAngle(_b.set(0.5, 0.3, -1).normalize(), dt * 9); sd.visible = tt < 1.7 && !reduce; }
  if (tryS !== 3) sd.visible = true; sdB.pos.copy(sdPos); sdB.q.setFromUnitVectors(UP, sdDir);
}
function update(dt) {
  now += dt; stT += dt; const p = prog();
  // pointer motion in screen space drives smoke, dust and sparks
  uvP.set(ptr.x / W, 1 - ptr.y / H); if (!ptr.over) uvL.set(-9, -9); if (uvL.x < -1) uvV.set(0, 0); else uvV.copy(uvP).sub(uvL).divideScalar(Math.max(dt, 0.004)).multiplyScalar(0.2); if (uvV.length() > 0.7) uvV.setLength(0.7); uvL.copy(ptr.over ? uvP : uvL); ptr.speed = uvV.length(); flow.update(ptr.over ? uvP : uvL, uvV, W / H, Math.min(dt, 0.05));

  if (state === 'idle') {
    introK += ((sdHeld ? 0.75 : clamp(p / 0.3)) - introK) * (1 - Math.exp(-dt * 3.2)); setShot(shot, INTRO, PUSH, smooth(introK)); if (p > 1.6 && !reduce) { leap(); } else if (p > 0.33) { if (reduce) { state = 'poke'; stT = 0.3; } else poke(); }
  } else if (state === 'poke') {
    introK += (1 - introK) * (1 - Math.exp(-dt * 5)); setShot(shot, INTRO, PUSH, smooth(introK)); if (stT > 0.95) { if (reduce) { state = 'hold'; veil(boom); } else boom(); }
  } else if (state === 'boom') {
    s = reduce ? 1 : flight(stT); const k = 1 - Math.pow(1 - clamp(stT / 1.5), 4); setShot(shot, camFrom, PATH[0], k); if (stT > 3.35) { state = 'frozen'; settle(); } else if (stT > 0.9 && p > 2.6 && !jumpT) leap(true);
  } else if (state === 'frozen') {
    const T = goal(p); let rt = clamp((p - RB[0]) / (RB[1] - RB[0]));
    if (reduce) { const st = Math.round(T); if (st !== reducedStop) { const first = reducedStop < 0; reducedStop = st; const go = () => { camT = st; rb = st >= I.machine ? 1 : 0; }; if (first) go(); else veil(go); } rt = rb; } else {
      // far behind the page (a chapter was picked, or a very long flick): cut there instead of flying through everything on the way
      yS += (p - yS) * (1 - Math.exp(-dt * 2.6)); if (!jumpT && Math.abs(p - yS) > 1.8) { jumpT = 0.001; $('veil').classList.add('on'); } if (jumpT) { jumpT += dt; if ((jumpT > 0.32 && Math.abs(p - lastP) / dt < 0.6) || jumpT > 0.9) { land(); reducedStop = -1; } }
      camT += (T - camT) * (1 - Math.exp(-dt * 2.6)); rb += (rt - rb) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(rt - rb) < 0.0006) rb = rt; }
    pathShot(camT / (PATH.length - 1), shot); stops(p, dt);
  } lastP = p;
  camU = camT / 4; near = {}; for (const i of HANDS) near[i] = nearStop(i); atNic = near[I.nic]; let here = ''; for (const id of ['laptop', 'nic', 'photo', 'drive', 'phone', 'lock', 'yard', 'city', 'door', 'allin']) if (Math.abs(camT - I[id]) < 0.3) here = id;
  show(jumpT ? '' : state === 'idle' ? 'intro' : state === 'boom' && stT > 1.7 ? 'freeze' : state !== 'frozen' ? '' : camT < 0.68 ? 'freeze' : rb > 0.985 ? (reduce && p < 20.9 && tryS !== 3 ? 'rebuild' : tryS === 3 && (tt > 1.9 || reduce) ? 'end' : tryS === 1 ? 'try' : '') : rb > 0.1 ? 'rebuild' : rb < 0.03 ? here : ''); chapter();

  // screwdriver
  if (state === 'idle' || state === 'poke') {
    if (state === 'poke') { const k = clamp(stT / 0.42); _a.copy(R.psuPos); _a.z += 0.5 * (1 - k) - 0.5 * smooth((stT - 0.42) / 0.4); sdPos.lerp(_a, 1 - Math.exp(-dt * 14)); sdDir.lerp(pokeDir, 1 - Math.exp(-dt * 9)).normalize(); if (stT > 0.42) { if (Math.random() < dt * 26) { snd.zap(0.5); sparks.u.uI.value = 1; sparks.emit(R.psuPos, 2.2); psuGlow.intensity = 30 + Math.random() * 60; } } } else {
      if (sdHeld) { const r = aim(); const close = Math.hypot(sdPos.x - R.psuPos.x, sdPos.y - R.psuPos.y); plane.set(_b.set(0, 0, 1), -mix(1.35, 2.7, smooth(close / 2.4))); if (r.intersectPlane(plane, _a)) sdGoal.copy(_a); if (close < 0.3 && sdPos.z < 1.75) poke(); } else { sdGoal.copy(sdRest.p); if (!reduce) { sdGoal.y += Math.sin(now * 1.1) * 0.05; sdGoal.x += ndc.x * 0.14; sdGoal.y += ndc.y * 0.1; } }
      sdPos.lerp(sdGoal, 1 - Math.exp(-dt * (sdHeld ? 15 : 4))); sdDir.lerp(sdHeld ? pokeDir : sdRest.d, 1 - Math.exp(-dt * 7)).normalize(); }
    const near = 1 - clamp(sdPos.distanceTo(R.psuPos) / 2.6); snd.nearBuzz(state === 'poke' ? 1 : near * near); psuGlow.intensity += (4 + Math.sin(now * 21) * 0.6 + near * 9 * (0.6 + 0.4 * Math.sin(now * 60)) - psuGlow.intensity) * Math.min(1, dt * 12);
    sdB.pos.copy(sdPos); sdB.q.setFromUnitVectors(UP, sdDir);
    R.fanBlades.rotation.z += dt * 0.0;
  }

  for (const b of heroes) if (b.range) { b.off = !(state === 'frozen' && camT > b.range[0] && camT < b.range[1]); if (!rbOn) b.obj.visible = !b.off; }
  { const far = state === 'frozen' && camT > I.drive + 0.5 && camT < I.door + 0.9; lapB.off = far; if (!rbOn && isOut()) lapB.obj.visible = !far; const pals = state === 'frozen' && Math.abs(camT - I.phone) < 0.92; if (phoneS.palsOn !== pals) { phoneS.palsOn = pals; for (const q of phoneS.pals) q.g.visible = pals; phoneS.waves.visible = pals; } }
  if (state === 'frozen') { rebuild(dt); const r = aim(); const quiet = rb <= 0; const by = (i, d) => Math.abs(camT - i) < d && rb < 0.95; lockS.group.visible = camT > I.phone + 0.74 && camT < I.lock + 0.7 && rb < 0.12; plugM.visible = rb < 0.12; cityS.obj.visible = (camT > I.yard + 0.04 && camT < I.door + 0.5) || rb > 0;
    if (by(I.drive, 1.6)) { driveS.update(dt, at(I.drive) && quiet, r, now); const x = hul.update(dt, driveS.prog, driveS.on, driveS.power, now); hul.mount.position.set(0.52, -x, 0); hul.obj.position.y = 0.098; hul.obj.rotation.y = hul.turn * 1.12; } if (by(I.lock, 1.7) && rb < 0.12) lockS.update(dt, at(I.lock) && quiet, r, now); if (cityS.obj.visible) cityS.update(dt, at(I.city) && rb < 0.03, now);
    if (by(I.laptop, 1.4)) lapS.update(dt, at(I.laptop) && quiet, r, now); if (by(I.photo, 1.4)) postS.update(dt, at(I.photo) && quiet, r, now); if (by(I.phone, 1.4)) phoneS.update(dt, at(I.phone) && quiet, r, now); if (!yardB.off) yardS.update(dt, at(I.yard) && quiet, now); if (!doorB.off) doorS.update(dt, at(I.door) && quiet, now); if (!allB.off) allS.update(dt, at(I.allin) && quiet, now);
    if (!rbOn) morph(camT, true);
    if (figure) { const k = smooth((rb - 0.8) / 0.14); stand.visible = k > 0.01; stand.scale.setScalar(Math.max(0.001, k)); stand.rotation.y = (1 - k) * 2.4; } }
  { ringT = Math.max(0, ringT - dt); llP.led.color.setRGB(ringT > 0 && Math.sin(now * 26) > 0 ? 5 : 0.03, ringT > 0 && Math.sin(now * 26) > 0 ? 0.7 : 0.008, 0.004); llP.hand.position.y = 0.66 + (ringT > 0 && !reduce ? Math.abs(Math.sin(now * 34)) * 0.014 : 0); }

  // debris
  if (state === 'boom') { for (const b of world.bodies) { pose(b, s); } } else if (rbOn) { if (tryS) driver(dt); } else if (state === 'idle' || state === 'poke') { if (!camInit || heroes[0].pos.distanceToSquared(heroes[0].start) > 1e-6) for (const b of world.bodies) if (b !== sdB) { b.pos.copy(b.start); b.q.copy(b.startQ); } } else {
    if (world.grab || ropeGrab) { const r = aim(); camera.getWorldDirection(fwd); const t = grabDist / Math.max(0.2, r.direction.dot(fwd)); _a.copy(r.origin).addScaledVector(r.direction, t); if (world.grab) world.grab.target.copy(_a); else ropeGrab.target.copy(_a); }
    // brushing past light parts nudges them
    if (!holding() && ptr.over && ptr.speed > 0.05) { const r = aim(); _b.set(uvV.x * W / H, uvV.y, 0).applyQuaternion(camera.quaternion); for (const b of world.bodies) { if (b.mass > 1.1) continue; const t = _a.copy(b.pos).sub(r.origin).dot(r.direction); if (t < 0.4 || t > 9) continue; const d = Math.sqrt(r.distanceSqToPoint(b.pos)); const rr = b.radius + 0.16; if (d < rr) { const f = (1 - d / rr) * dt * 16; b.vel.addScaledVector(_b, f); b.ang.addScaledVector(_a.copy(_b).cross(r.direction), -f * 3.4); b.wake(); } } for (const c of ropes) c.rope.p.forEach((q, i) => { const d = r.distanceSqToPoint(q); if (d < 0.05) c.rope.v[i].addScaledVector(_b, dt * 22); }); }
    acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 120) { world.step(1 / 120); acc -= 1 / 120; }
  }
  const alive = reduce || rbOn ? 0 : isOut() ? 1 : 0; let any = 0;
  for (const b of heroes) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.q); if (alive && b !== nicB && b !== hddB && b !== lockB && !b.still) { b.obj.position.y += Math.sin(now * 0.35 + b.seed) * 0.016; } }
  if (rbOn) { const v = rb < 0.72; if (sets[0].meshes[0].visible !== v) sets.forEach((q) => q.meshes.forEach((m) => { m.visible = v; })); } else if (state === 'frozen' && !sets[0].meshes[0].visible) sets.forEach((q) => q.meshes.forEach((m) => { m.visible = true; }));
  if (state !== 'idle' && state !== 'poke' && !(rbOn && rb > 0.72)) for (const q of sets) { const arr = q.meshes[0].instanceMatrix; q.items.forEach((b, i) => { _c.copy(b.pos); if (alive) { _c.y += Math.sin(now * 0.4 + b.seed) * 0.014; _c.x += Math.cos(now * 0.31 + b.seed * 2) * 0.01; } _s.setScalar(b.scale * Math.min(1, 0.02 + (rbOn ? b.sb : s) * 1.6) * (rbOn && b.sb < 0.02 ? 0 : 1)); _m.compose(_c, b.q, _s); _m.toArray(arr.array, i * 16); }); arr.needsUpdate = true; any++; }
  if (nicB.obj.visible) nicB.obj.updateMatrixWorld();
  // cables
  const ns = s; const rv1 = !rbOn || s > 0.03; for (const c of ropes) { const rv = rv1 && (c !== eth || rbOn || nicB.obj.visible); const r = c.rope; if (c.mesh.visible !== rv) { c.mesh.visible = rv; if (c.end) c.end.visible = rv; } if (!rv) continue; if (state === 'frozen' && !rbOn) { const n = 2; for (let i = 0; i < n; i++) r.step(clamp(dt, 0.004, 0.05) / n); } else if (state !== 'idle' || !c.done) { for (let i = 0; i < r.n; i++) { const f = i / r.n; const k = clamp(ns * (1.0 + 0.25 * (1 - f))); r.p[i].lerpVectors(r.starts[i], r.homes[i], k); if (ns > 0 && ns < 1) r.p[i].addScaledVector(_a.set(Math.sin(f * 9 - ns * 22), Math.cos(f * 7 + ns * 18), Math.sin(f * 8 + ns * 15)), (1 - ns) * ns * 1.3 * f); r.v[i].set(0, 0, 0); } if (r.pinA && state !== 'idle' && state !== 'poke') r.p[0].copy(r.pinA()); } if (state !== 'idle' || !c.done) c.draw(); c.done = state === 'idle'; }

  // the hands-on fix
  if (state === 'frozen' || state === 'boom') {
    updateCall(dt, atNic > 0.6); if (call.drag) { const q = nicRay(); jt.set(clamp(q.x, 0.05, 0.75), clamp(q.y, 0.02, 0.56), JZ + 0.2); if (Math.abs(jt.x - nowX) < 0.05 && Math.abs(jt.y - NIC.pinY) < 0.08) { release(); if (!call.fixed) applyFix(); } }
    jump.position.lerp(jt, 1 - Math.exp(-dt * (call.drag ? 26 : 20))); jump.rotation.z += ((call.drag ? (jt.x - jump.position.x) * -1.6 : 0) - jump.rotation.z) * 0.25; jump.userData.mat.emissiveIntensity = call.fixed ? 0.05 : 0.12 + atNic * (0.3 + 0.3 * Math.sin(now * 3.4));
    nicLight.intensity = isOut() && s > 0.5 ? nlI * atNic : 0; if (s > 0.5) { nicLight.position.copy(nlp).applyQuaternion(nicB.q).add(nicB.pos); nicLight.distance = 1.6; }
  }
  if (state === 'frozen') { // one small light serves whichever stop is in view
    const i = clamp(Math.round(camT), 0, I.allin); if (i >= I.laptop && i !== I.nic && rb < 0.3) { const n = nearStop(i) * (1 - clamp(rb * 5)); const l = LAMP[i]; nicLight.position.copy(l.p); nicLight.distance = l.d; nicLight.color.setRGB(...l.c); nicLight.intensity = n * l.i(); }
    else if (rb >= 0.3) { nicLight.position.set(0.1, clamp(scan.position.y, 0.4, 2.9), 1.7); nicLight.color.copy(TEAL); nicLight.distance = 8; nicLight.intensity = smooth((rb - 0.38) / 0.1) * (tryS === 3 ? 6 + Math.exp(-tt * 2) * 30 : 7); }
  }
  const tagOn = atNic > 0.92 && !call.fixed && !call.drag && state === 'frozen'; $('tag').classList.toggle('on', tagOn); if (tagOn || atNic > 0.5) { _a.copy(jump.position); _a.y += 0.36; _a.applyQuaternion(nicB.q).add(nicB.pos).project(camera); $('tag').style.transform = `translate(${((_a.x + 1) / 2) * W}px, ${((1 - _a.y) / 2) * H}px) translate(-50%, -100%)`; }

  // light
  const o = isOut() ? s : 0; let nk = 0; let subj = NP; let subW = 1.7; for (const i of HANDS) if (near[i] > nk) { nk = near[i]; subj = SUBJ[i][0]; subW = SUBJ[i][2]; } { const j = Math.min(looks.length - 2, Math.floor(camT)); mixLook(looks[j], looks[j + 1], smooth(camT - j)); }
  // the frost from the airport stays on the lens until ALL IN is pressed, then it cracks away
  const ice = state === 'frozen' ? smooth((camT - I.door - 0.15) / 0.3) * smooth((I.allin + 0.62 - camT) / 0.4) * (1 - clamp(rb * 6)) : 0; if (!allS.used || camT < I.allin - 0.6) { if (camT < I.allin + 0.5) thaw = 0; } else { if (!thaw) { snd.hit('glass', 1, 0.5); snd.hit('glass', 0.7, 0.2, 0.12); } thaw = Math.min(1, thaw + dt / 1.5); }
  const held = ice * 0.92 * (1 - smooth((thaw - 0.35) / 0.6)); { const n = held; for (let i = 0; i < 13; i++) look[i] = mix(look[i], looks[I.door][i], n * 0.85); const u = clamp(1 - rb * 3) * (isOut() ? s : 0); for (let i = 0; i < 13; i++) look[i] = mix(looks[0][i], look[i], u); post.mFinal.uniforms.gr.value.set(look[0], look[1], look[2], look[3]); post.mFinal.uniforms.hz.value.set(look[10], look[11], look[12]); }
  const cold = Math.max(near[I.door] ? doorS.frost * near[I.door] : 0, held); const dawn = isOut() ? smooth((rb - 0.55) / 0.35) : 0; R.sky.value = dawn; nk *= 1 - clamp(rb * 3); flash *= Math.exp(-dt * 8); shake *= Math.exp(-dt * 2.9); if (state === 'boom' && stT > 0.6) shake *= Math.exp(-dt * 5);
  ember.position.copy(C); ember.color.set(0xff5516); if (dawn > 0) { ember.position.lerp(_a.set(-0.4, 2.9, 5.6), dawn); ember.color.lerp(MORNING, dawn); } // at the end the ember lights his face
  scene.environmentIntensity = mix(0.4 + 0.22 * clamp((rb - 0.5) * 3), 0.46, o) + nk * 0.32 + dawn * 0.16 - cold * 0.3; scene.environmentIntensity *= look[8]; sun.intensity = mix(mix(9, 2.4, o), 4.2, dawn); key.intensity = (mix(1.35, 2.3, o) + nk * 0.9 + dawn * 1.7) * (1 - cold * 0.45) * look[7]; ember.intensity = o * 30 * (1 - cold * 0.8) * (1 - dawn * 0.75) * look[9] + dawn * 9 + flash * 420; if (state === 'boom' && stT < 0.1) psuGlow.intensity = 0; if (state === 'idle') psuGlow.position.set(-1.2, 3.1, 0.5); shaft.material.uniforms.uI.value = mix(1.5, 0.55, o); shaft.material.uniforms.uT.value = now;
  const on = R.screen.uniforms.uOn; on.value = o > 0.02 ? Math.max(0, on.value - dt * 3.4) : Math.min(1, on.value + dt * 2); if (o < 0.5 && !rbOn) { nicLight.position.copy(crtHome); nicLight.distance = 9; nicLight.color.set(0xff9436); nicLight.intensity = 6 * on.value * (0.96 + 0.04 * Math.sin(now * 47)); } R.screen.uniforms.uT.value = now; if (isOut()) { const fixedUp = rb > 0.62; R.screen.uniforms.uNew.value = fixedUp ? 1 : 0; R.screen.uniforms.uCr.value = 1 - smooth((rb - 0.45) / 0.2); if (R.kWhole.visible !== fixedUp) { R.kWhole.visible = fixedUp; R.kBlown.visible = !fixedUp; } }
  { const off = isOut() && rb < 0.8 && !(state === 'boom' && stT < 0.35) ? 1 : 0; const l0 = leverT; leverT += (off - leverT) * (1 - Math.exp(-dt * 16)); if (l0 < 0.5 && leverT >= 0.5) snd.click(); R.lever.rotation.x = leverT * 2.5; }
  rattle *= Math.exp(-dt * 3.2); if (!reduce) { R.crt.position.y = 1.92 + Math.abs(Math.sin(now * 27)) * rattle * 0.09; R.crt.rotation.z = Math.sin(now * 31) * rattle * 0.02; R.kb.position.y = Math.abs(Math.sin(now * 33 + 1)) * rattle * 0.14; R.kb.rotation.x = Math.sin(now * 29) * rattle * 0.03; }
  smoke.u.uA.value = clamp(o * 2.5); smoke.u.uHeat.value = mix(0.8, 0.34, isOut() ? clamp(camU * 2.6) * (1 - clamp(rb * 2)) : 0) + 0.05 * Math.sin(now * 0.7) + flash * 2 + (1 - o) * 1.5; smoke.u.uHeat.value *= mix(0.06, 1, look[9]); smoke.u.uAmb.value = 0.2; if (o > 0) smoke.update(s, now);
  if (state !== 'poke') sparks.u.uI.value = !isOut() ? 0 : rbOn && s > 0.02 ? smooth(s / 0.3) : 1; sparks.update(dt, s, state !== 'frozen' || rbOn, aim(), state === 'frozen' && ptr.over ? ptr.speed * 2.4 : 0); dust.material.uniforms.uT.value = now;

  // camera
  if (!camInit) { copyShot(cur, shot); camInit = true; } copyShot(cur, shot);
  const asp = W / H; const narrow = clamp((1.25 - asp) / 0.75); const wantH = 2 * Math.tan(THREE.MathUtils.degToRad(cur.fov / 2)); let fov = cur.fov; let pull = 1;
  if (asp < 1.5) { const need = (wantH * 1.5 * cur.k * 0.8) / asp; const f2 = THREE.MathUtils.radToDeg(2 * Math.atan(need / 2)); fov = clamp(Math.max(cur.fov, f2), cur.fov, mix(52, 46, nk)); pull = Math.max(1, need / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)))); }
  // beside the text: work out the free space, put the object in the middle of it, and step back until it fits
  const ed = clamp(W * 0.034, 18, 52); const textR = ed + (H <= 520 ? Math.min(400, W * 0.48) : Math.min(430, W - 2 * ed)) + 22; const side = W > 720 ? 58 : 14; const room = Math.max(60, (W - side - textR) / 2); if (cur.w && narrow < 1) { const need = (cur.w * H) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * cur.p.distanceTo(cur.l) * room); pull = Math.max(pull, mix(clamp(need, 1, 2.4), 1, narrow)); }
  camera.fov = fov; camera.aspect = asp; camera.near = 0.05; camera.position.copy(cur.l).addScaledVector(_a.copy(cur.p).sub(cur.l), pull); if (camera.position.z > 15) camera.position.z = 15;
  if (!reduce) { const px = ptr.over && !ptr.touch ? ndc.x : 0; const py = ptr.over && !ptr.touch ? ndc.y : 0; pv.x += (px - pv.x) * Math.min(1, dt * 2.2); pv.y += (py - pv.y) * Math.min(1, dt * 2.2); const amp = mix(0.24, 0.1, nk); _b.set(pv.x * amp + Math.sin(now * 0.23) * 0.05, pv.y * amp * 0.6 + Math.sin(now * 0.31) * 0.035, 0); camera.lookAt(cur.l); camera.position.add(_b.applyQuaternion(camera.quaternion)); camera.position.add(_b.set(Math.sin(now * 71), Math.sin(now * 83 + 1), Math.sin(now * 59 + 2)).multiplyScalar(shake * 0.16)); }
  camera.lookAt(cur.l); if (shake > 0.01) camera.rotateZ(Math.sin(now * 47) * shake * 0.03); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const sx = (cur.sx / 0.17) * ((textR + W - side) / 2 / W - 0.5) * (1 - narrow); const sy = mix(cur.sy, -0.17 - nk * 0.05, narrow); camera.projectionMatrix.elements[8] += sx * 2; camera.projectionMatrix.elements[9] += sy * 2; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  // shadows stay sharp by following the focus point
  // on lighter setups one shadow-casting light plays the sun first, then becomes the key light behind the flash
  const swap = !strong && o < 0.02; const rad = swap ? 8 : mix(5.5, subW, nk); const kc = key.shadow.camera; if (Math.abs(kc.right - rad) > 0.05) { kc.left = kc.bottom = -rad; kc.right = kc.top = rad; kc.updateProjectionMatrix(); }
  const kt = key.target.position; const st = sun.target.position; kt.copy(cur.l).lerp(subj, nk); if (o > 0 && nk < 0.5) kt.z += 2; key.position.copy(kt).add(_a.set(5.2, 8.5, 7.5)); st.set(-0.8, 0.6, 1.6); sun.position.set(-8.6, 10.6, -10.2); key.color.setRGB(look[4], look[5], look[6]); sun.color.set(0xff8a3c).lerp(MORNING, dawn); shaft.material.uniforms.uI.value *= 1 - dawn * 0.45;
  if (swap) { _a.copy(key.position); key.position.copy(sun.position); sun.position.copy(_a); _a.copy(kt); kt.copy(st); st.copy(_a); key.color.set(0xff8a3c); sun.color.set(0xffd9b8); const i = key.intensity; key.intensity = sun.intensity; sun.intensity = i; }
  key.target.updateMatrixWorld(); sun.target.updateMatrixWorld();
  // shadow maps take turns; the frozen scene barely moves
  frameNo++; sun.shadow.autoUpdate = key.shadow.autoUpdate = false; sun.shadow.needsUpdate = strong; key.shadow.needsUpdate = strong || frameNo < 4 || state === 'boom' || (rbOn && rb < 0.99) || frameNo % (state === 'frozen' && !world.bodies.some((b) => b.awake) ? 5 : 2) === 1;
  if (ptr.over && isOut() && rb < 0.3) { const r = aim(); _a.copy(r.origin).addScaledVector(r.direction, clamp(cur.f * pull * 0.8, 1.2, 6)); torch.position.lerp(_a, Math.min(1, dt * 10)); torch.intensity += (mix(1.5, 0.5, nk) - torch.intensity) * dt * 4; } else torch.intensity *= Math.exp(-dt * 3);
  const df = post.mDof.uniforms; df.focus.value = cur.f * pull; df.aper.value = cur.a * mix(1.4, 3.2, clamp(cur.f / 9)) ; const fu = post.mFinal.uniforms; fu.uT.value = now % 10; fu.fr.value = cold; fu.ck.value = reduce ? 0 : held > 0.002 ? thaw : 0; if (fu.ck.value > 0) { _a.copy(BP).project(camera); fu.cc.value.set(_a.x / 2 + 0.5, _a.y / 2 + 0.5); } fu.flash.value = reduce ? 0 : flash * 1.1; wave.t += dt; { const w = fu.sh.value; w.w = reduce ? 0 : wave.k * Math.exp(-wave.t * 2.4); if (w.w > 0.02) { _a.copy(wave.p).project(camera); w.set(_a.x / 2 + 0.5, _a.y / 2 + 0.5, wave.t * 1.5, w.w); } else w.w = 0; } fu.expo.value = mix(1.5, 1.12, o); fu.ca.value = 0.01 + shake * 0.05; fu.bloom.value = 0.085 + flash * 0.1;
  hoverT -= dt; if (hoverT < 0 && !holding()) { hoverT = 0.08; canvasEl.classList.toggle('can-grab', ptr.over && !ptr.touch && (overDriver() || overJumper() || !!target(0) || (state === 'frozen' && !rbOn && !!pick(0.05)))); }
}
let prev = performance.now(); let slow = 0; let quick = 0; let climbs = 0; let frames = 0; const stats = { ms: 0 };
let paused = false;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || paused) { prev = t; return; } const raw = (t - prev) / 1000; prev = t; { let d = clamp(raw, 0.001, 0.4); while (d > 0) { const h = Math.min(d, 0.1); update(h); d = d - h < 0.004 ? 0 : d - h; } } post.render(scene, camera, smoke); stats.ms = mix(stats.ms, raw * 1000, 0.05);
  // drop resolution rather than frames
  if (++frames > 90 && raw < 0.2) { slow = raw > 0.024 ? slow + 1 : Math.max(0, slow - 0.6); if (slow > 70 && level < 3 && state !== 'boom' && state !== 'poke') { setLevel(level + 1); slow = 0; quick = 0; }
    // and climb back after a passing hiccup, a limited number of times
    quick = raw < 0.0145 ? quick + 1 : Math.max(0, quick - 4); if (quick > 400 && level > 0 && climbs < 3 && state === 'frozen') { setLevel(level - 1); quick = 0; climbs++; } }
}
if (params.has('debug')) window.__x = { THREE, scene, camera, world, ropes, post, sparks, smoke, call, renderer, stats, nicB, jump, sd, update, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); post.render(scene, camera, smoke); }, set paused(v) { paused = v; }, get state() { return state; }, get s() { return s; }, get camT() { return camT; }, get rb() { return rb; }, get tryS() { return tryS; }, driveS, lockS, cityS, mach, VIEWS, PATH, R, get scale() { return LEVELS[level]; }, setLevel, I, lapS, postS, phoneS, yardS, doorS, allS, hul, w2c, p2p, p2c, y2c, KEYS, SCREENS, land, get thaw() { return thaw; }, BALLS, llB, heroes, ring, hitBall, lapB, get near() { return near; }, strong, get atNic() { return atNic; }, sdPos };
performance.mark('t_setup');
history.scrollRestoration = 'manual'; scrollTo(0, 0);
try { // compile everything up front so the blast itself never stutters
  const hid = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } }); renderer.setRenderTarget(post.main); const jobs = [renderer.compileAsync(scene, camera), renderer.compileAsync(smoke.scene, camera), renderer.compileAsync(flow.scene, flow.cam), post.warm()]; renderer.setRenderTarget(null); // the driver builds these side by side
  hid.forEach((o) => { o.visible = false; }); snd.prepare(); await Promise.all(jobs); performance.mark('t_shaders');
  // rehearse the frozen moment once with everything switched on: uploads and first draws happen behind the loading screen
  update(0.016); state = 'frozen'; s = 1; for (const b of world.bodies) { b.pos.copy(b.home); b.q.copy(b.homeQ); b.sync(); b.awake = false; } update(0.016);
  { camT = I.nic; update(0.001); const vis = []; scene.children.forEach((o) => { if (o.isLight || o === nicB.obj) return; vis.push([o, o.visible]); o.visible = false; }); nicB.obj.visible = true; nicB.obj.scale.setScalar(1); w2c.snap(renderer, scene, NP, NQ, top); vis.forEach(([o, v]) => { o.visible = v; }); camT = 0; update(0.001); }
  const back = []; scene.traverse((o) => { if (o.isLight) return; back.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); smoke.u.uA.value = 1; sparks.u.uI.value = 1; key.shadow.needsUpdate = sun.shadow.needsUpdate = true; post.render(scene, camera, smoke); for (const [o, v, f] of back) { o.visible = v; o.frustumCulled = f; }
  R.blown.visible = true; for (const h of heroes) h.obj.visible = !h.range; for (const q of sets) q.meshes.forEach((m) => { m.visible = true; }); smoke.u.uA.value = 1;
  const gl = renderer.getContext(); const px = new Uint8Array(4); const sync = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; const time = () => { const t = performance.now(); key.shadow.needsUpdate = true; post.render(scene, camera, smoke); sync(); return performance.now() - t; };
  for (let i = LEVELS.length - 1; i >= 0; i--) { setLevel(i); time(); } const ms = [time(), time(), time()].sort((x, y) => x - y)[1]; if (ms > 16) { const want = Math.sqrt(20 / ms); let i = 0; while (i < 3 && LEVELS[i] > want + 0.04) i++; setLevel(i); time(); } stats.probe = ms; // pick the resolution now, not in the middle of the blast
  boomP = 0; reducedStop = -1; reset(); shown = 'x'; stT = 0; update(0.001);
} catch (e) { console.error(e); }
// paint every caption once, all but invisible, so the browser does not do it in the middle of a camera move
const soon = (ms) => new Promise((r) => setTimeout(r, ms)); document.body.classList.add('warm'); await Promise.race([document.fonts.ready, soon(600)]); for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), soon(120)]); document.body.classList.remove('warm');
performance.mark('t_compiled'); document.body.classList.remove('loading'); prev = performance.now(); requestAnimationFrame(frame);
