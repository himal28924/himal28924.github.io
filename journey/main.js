import * as THREE from 'three';

// ---------- setup ----------
const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  $('fallback').hidden = false;
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a2350');
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
const camBase = new THREE.Vector3();
const camTarget = new THREE.Vector3(0.05, 1.35, 0);

// level dots (12 levels; this prototype is level 3)
const dots = $('levelDots');
for (let i = 1; i <= 12; i++) {
  const li = document.createElement('li');
  li.className = i === 3 ? 'on' : i < 3 ? 'done' : '';
  li.title = i === 3 ? 'Level 3: KABOOM' : `Level ${i} (coming soon)`;
  dots.appendChild(li);
}

// ---------- toon look ----------
const grad = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
const ink = new THREE.MeshBasicMaterial({ color: '#1b1f3b', side: THREE.BackSide });

// Mesh with an "inverted hull" outline of constant thickness.
function mk(geo, mat, pos, { parent = scene, rot, outline = 0.012 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (outline) {
    geo.computeBoundingBox();
    const s = new THREE.Vector3();
    geo.boundingBox.getSize(s);
    const o = new THREE.Mesh(geo, ink);
    o.scale.set((s.x + 2 * outline) / Math.max(s.x, 1e-3), (s.y + 2 * outline) / Math.max(s.y, 1e-3), (s.z + 2 * outline) / Math.max(s.z, 1e-3));
    o.raycast = () => {};
    m.add(o);
  }
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#fff1dc', '#6b4a7a', 1.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe2b8', 1.8);
sun.position.set(3, 5, 4);
scene.add(sun);
const flash = new THREE.PointLight('#ff9a3d', 0, 6, 1.5);
scene.add(flash);

// ---------- room ----------
mk(new THREE.PlaneGeometry(14, 14), toon('#b9784f'), [0, 0, 0], { rot: [-Math.PI / 2, 0, 0], outline: 0 });
mk(new THREE.PlaneGeometry(14, 7), toon('#f6dcb4'), [0, 3.5, -1.2], { outline: 0 });

// window with a Gulmi-ish sunset view (drawn in code)
function windowTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#ff9a6b'); sky.addColorStop(0.55, '#ffc78f'); sky.addColorStop(1, '#ffe6c2');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(380, 120, 34, 0, Math.PI * 2); g.fill();
  const ridge = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 320); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(512, 320); g.fill(); };
  ridge([[0, 190], [70, 110], [130, 170], [210, 80], [290, 180], [350, 140], [430, 200], [512, 150]], '#8e7cc3');
  ridge([[0, 250], [90, 200], [180, 240], [260, 210], [360, 250], [440, 215], [512, 240]], '#5d9c6a');
  g.strokeStyle = '#9fd8f0'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(150, 260, 300, 320, 512, 280); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const windowGroup = new THREE.Group();
windowGroup.position.set(-0.35, 2.55, -1.18);
scene.add(windowGroup);
mk(box(1.9, 1.2, 0.05), toon('#7a4e33'), [0, 0, 0], { parent: windowGroup });
mk(new THREE.PlaneGeometry(1.75, 1.05), new THREE.MeshBasicMaterial({ map: windowTexture() }), [0, 0, 0.03], { parent: windowGroup, outline: 0 });
mk(box(0.04, 1.05, 0.02), toon('#7a4e33'), [0, 0, 0.04], { parent: windowGroup, outline: 0 });

// desk
mk(box(3.4, 0.08, 1.4), toon('#8c5a3c'), [0, 0.78, 0]);
for (const [x, z] of [[-1.6, -0.6], [1.6, -0.6], [-1.6, 0.6], [1.6, 0.6]]) mk(box(0.08, 0.78, 0.08), toon('#6e4430'), [x, 0.39, z]);

// breaker box ("main switch") on the wall
const breaker = new THREE.Group();
breaker.position.set(1.95, 2.35, -1.14);
scene.add(breaker);
mk(box(0.36, 0.46, 0.08), toon('#c9ccd8'), [0, 0, 0], { parent: breaker });
mk(box(0.24, 0.1, 0.02), toon('#ff4d2e'), [0, 0.15, 0.05], { parent: breaker, outline: 0.006 });
const lever = new THREE.Group();
lever.position.set(0, -0.04, 0.05);
breaker.add(lever);
mk(box(0.07, 0.17, 0.07), toon('#1b1f3b'), [0, 0.07, 0.02], { parent: lever, outline: 0.006 });

// ---------- the PC tower (open side faces the camera) ----------
const tower = new THREE.Group();
tower.position.set(-0.85, 0.82 + 0.6, -0.05);
scene.add(tower);
const caseMat = toon('#3b3f5c');
mk(box(1.0, 1.2, 0.03), caseMat, [0, 0, -0.26], { parent: tower });
mk(box(1.0, 0.03, 0.55), caseMat, [0, 0.6, 0], { parent: tower });
mk(box(1.0, 0.03, 0.55), caseMat, [0, -0.6, 0], { parent: tower });
mk(box(0.03, 1.2, 0.55), caseMat, [-0.5, 0, 0], { parent: tower });
mk(box(0.03, 1.2, 0.55), caseMat, [0.5, 0, 0], { parent: tower });
mk(box(0.86, 1.06, 0.015), toon('#2f8f5b'), [0, 0.02, -0.24], { parent: tower, outline: 0.006 });
// CPU cooler, RAM
mk(box(0.22, 0.22, 0.12), toon('#c9ccd8'), [-0.05, 0.24, -0.17], { parent: tower });
const ram1 = mk(box(0.04, 0.36, 0.06), toon('#ffd23f'), [0.17, 0.22, -0.2], { parent: tower, outline: 0.006 });
mk(box(0.04, 0.36, 0.06), toon('#ffd23f'), [0.25, 0.22, -0.2], { parent: tower, outline: 0.006 });
// GPU
mk(box(0.7, 0.08, 0.16), toon('#5a5f86'), [0, -0.12, -0.14], { parent: tower });
// fan (spins)
const fan = new THREE.Group();
fan.position.set(-0.3, 0.34, -0.2);
tower.add(fan);
mk(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), toon('#1b1f3b'), [0, 0, 0], { parent: fan, rot: [Math.PI / 2, 0, 0], outline: 0 });
const blades = new THREE.Group();
fan.add(blades);
for (let i = 0; i < 4; i++) {
  const b = mk(box(0.24, 0.05, 0.01), toon('#7fd3ff'), [0, 0, 0.025], { parent: blades, outline: 0 });
  b.rotation.z = (i * Math.PI) / 4;
}
// power supply: the thing that goes KABOOM
const psu = mk(box(0.4, 0.26, 0.42), toon('#9aa0b5'), [-0.24, -0.42, 0], { parent: tower });
const sticker = mk(new THREE.PlaneGeometry(0.14, 0.14), toon('#ffcc33', { emissive: '#ff9a00', emissiveIntensity: 0.3 }), [0.08, 0, 0.212], { parent: psu, outline: 0 });
mk(new THREE.PlaneGeometry(0.03, 0.09), new THREE.MeshBasicMaterial({ color: '#1b1f3b' }), [0, 0, 0.001], { parent: sticker, rot: [0, 0, 0.35], outline: 0 });
// cables
const cableColors = ['#ff4d2e', '#ffd23f', '#3fa7ff', '#ff7ad9'];
cableColors.forEach((col, i) => {
  const pts = [
    new THREE.Vector3(-0.3 + i * 0.05, -0.29, 0.05),
    new THREE.Vector3(-0.15 + i * 0.06, -0.05, 0.12),
    new THREE.Vector3(0.0 + i * 0.05, 0.05 + i * 0.04, 0.05),
    new THREE.Vector3(0.1 + i * 0.04, 0.1 + i * 0.05, -0.2),
  ];
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.013, 6), toon(col), [0, 0, 0], { parent: tower, outline: 0 });
});

// ---------- monitor ----------
const monitor = new THREE.Group();
monitor.position.set(0.7, 0.82, -0.3);
scene.add(monitor);
mk(box(0.4, 0.03, 0.25), toon('#3b3f5c'), [0, 0.015, 0], { parent: monitor });
mk(box(0.06, 0.36, 0.05), toon('#3b3f5c'), [0, 0.2, 0], { parent: monitor });
mk(box(1.15, 0.7, 0.06), toon('#3b3f5c'), [0, 0.68, 0], { parent: monitor });
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 512; screenCanvas.height = 300;
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
function drawScreen(lines, bg = '#10224a') {
  const g = screenCanvas.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 300);
  g.fillStyle = '#7dffb0'; g.font = 'bold 28px monospace';
  lines.forEach((l, i) => g.fillText(l, 24, 56 + i * 42));
  screenTex.needsUpdate = true;
}
drawScreen(['C:\\> pc_status', 'ERROR: broken again', 'Repair shop: 1 day away', 'C:\\> fix_it_myself.exe_']);
const screen = mk(new THREE.PlaneGeometry(1.05, 0.6), new THREE.MeshBasicMaterial({ map: screenTex }), [0, 0.68, 0.031], { parent: monitor, outline: 0 });
// keyboard
mk(box(0.8, 0.04, 0.26), toon('#e8e2d6'), [0.65, 0.84, 0.2]);

// ---------- screwdriver ----------
const SD_TIP = 0.4;             // tip distance in front of the group origin (along -z)
const DRAG_Z = 0.72;            // drag plane in front of the open case
const screwdriver = new THREE.Group();
scene.add(screwdriver);
mk(new THREE.CylinderGeometry(0.05, 0.045, 0.24, 16), toon('#ff7a3d'), [0, 0, 0.06], { parent: screwdriver, rot: [Math.PI / 2, 0, 0] });
mk(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 10), toon('#d7dbe8'), [0, 0, -0.21], { parent: screwdriver, rot: [Math.PI / 2, 0, 0], outline: 0.006 });
mk(box(0.03, 0.006, 0.04), toon('#d7dbe8'), [0, 0, -0.37], { parent: screwdriver, outline: 0.004 });
const hit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
hit.position.z = -0.1;
screwdriver.add(hit);

const REST_POS = new THREE.Vector3(1.05, 0.87, 0.45);
const REST_ROT = new THREE.Euler(0, Math.PI / 2.4, Math.PI / 2);
const HOLD_ROT = new THREE.Euler(-0.55, 0.6, 0.0);
const TIP_LOCAL = new THREE.Vector3(0, 0, -SD_TIP);
const sdTarget = new THREE.Vector3().copy(REST_POS);
screwdriver.position.copy(REST_POS);
screwdriver.rotation.copy(REST_ROT);

// ---------- particles: sparks + smoke ----------
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const dotTex = dotTexture();
const SPARKS = 260;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARKS * 3);
const sparkVel = new Float32Array(SPARKS * 3);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ map: dotTex, color: '#ffcf4a', size: 0.07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
sparks.visible = false;
scene.add(sparks);
const SMOKE = 40;
const smokeGeo = new THREE.BufferGeometry();
const smokePos = new Float32Array(SMOKE * 3);
const smokeVel = new Float32Array(SMOKE * 3);
smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ map: dotTex, color: '#8d8aa0', size: 0.3, transparent: true, opacity: 0.6, depthWrite: false }));
smoke.visible = false;
scene.add(smoke);

// ---------- sound (synthesised, no files) ----------
let actx = null;
let muted = false;
function audio() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); return actx; }
function noise(dur, from, to, vol) {
  if (muted) return;
  const a = audio(); const t = a.currentTime;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gn = a.createGain(); gn.gain.value = vol;
  src.connect(f).connect(gn).connect(a.destination); src.start();
}
function tone(type, from, to, dur, vol) {
  if (muted) return;
  const a = audio(); const t = a.currentTime;
  const o = a.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gn = a.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(gn).connect(a.destination); o.start(); o.stop(t + dur);
}
const sfxSound = {
  zap: () => tone('sawtooth', 900, 60, 0.3, 0.25),
  boom: () => { noise(1.4, 2600, 80, 0.9); tone('sine', 120, 30, 0.8, 0.6); },
  clank: () => tone('triangle', 1500, 900, 0.15, 0.25),
  click: () => noise(0.05, 4000, 2000, 0.4),
  pick: () => tone('sine', 500, 800, 0.08, 0.12),
};
$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').textContent = muted ? 'Sound off' : 'Sound on';
  $('mute').setAttribute('aria-pressed', String(muted));
});

// ---------- overlays ----------
const sfxEl = $('sfx');
function showSfx(text, small = false) {
  sfxEl.textContent = text;
  sfxEl.className = 'sfx' + (small ? ' small' : '');
  void sfxEl.offsetWidth; // restart the animation
  sfxEl.classList.add('show');
}
const setHint = (html) => { $('hintText').innerHTML = html; };

// ---------- state ----------
let state = 'rest';      // rest | held | aim | poke | boom | done
let dragging = false;
let stateT = 0;
let shake = 0;
let fanSpeed = 9;
let fanStopUntil = 0;
let lastClank = 0;
let pokeFrom = new THREE.Vector3();
const pokeDir = new THREE.Vector3();
let autoPoke = false;

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DRAG_Z);
const tmp = new THREE.Vector3();

function worldOf(obj) { return obj.getWorldPosition(new THREE.Vector3()); }
const PSU_W = () => worldOf(psu);
const FAN_W = () => worldOf(fan);
const RAM_W = () => worldOf(ram1);
function tipWorld() { screwdriver.updateMatrixWorld(); return screwdriver.localToWorld(TIP_LOCAL.clone()); }
// Where the tip *looks* like it points: cast a ray from the camera through the tip onto a plane at depth z.
function aimAt(z) {
  const t = tipWorld().project(camera);
  raycaster.setFromCamera(new THREE.Vector2(t.x, t.y), camera);
  const p = new THREE.Vector3();
  raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), p);
  return p;
}
// Origin position on the drag plane that makes the held tip point at world point w.
function originAimingAt(w) {
  const d = TIP_LOCAL.clone().applyEuler(HOLD_ROT);
  const c = camera.position;
  const s = (DRAG_Z + d.z - c.z) / (w.z - c.z);
  const tip = c.clone().add(w.clone().sub(c).multiplyScalar(s));
  return tip.sub(d);
}

function setNdc(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}
function pickUp() {
  if (state !== 'rest' && state !== 'aim') return;
  if (state === 'rest') sfxSound.pick();
  state = 'held';
  setHint('Nice. Now move it into the PC. What could <b>possibly</b> go wrong?');
}

canvas.addEventListener('pointerdown', (e) => {
  if (state === 'poke' || state === 'boom' || state === 'done') return;
  setNdc(e);
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.intersectObject(screwdriver, true).length) {
    pickUp();
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('grabbing');
    moveToPointer();
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  setNdc(e);
  moveToPointer();
});
const endDrag = () => { if (dragging) { dragging = false; canvas.classList.remove('grabbing'); if (state === 'held') state = 'aim'; } };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

function moveToPointer() {
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(dragPlane, p)) {
    // hold the screwdriver a little above the finger so it stays visible on touch screens
    sdTarget.set(THREE.MathUtils.clamp(p.x, -1.6, 1.4), THREE.MathUtils.clamp(p.y + 0.05, 0.95, 2.2), DRAG_Z);
  }
}

// keyboard: arrows move, Enter/Space pokes
window.addEventListener('keydown', (e) => {
  if (state === 'poke' || state === 'boom' || state === 'done') return;
  const step = 0.08;
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
    e.preventDefault();
    if (state === 'rest') { pickUp(); sdTarget.set(0.4, 1.4, DRAG_Z); }
    state = 'aim';
    if (k === 'ArrowLeft') sdTarget.x -= step;
    if (k === 'ArrowRight') sdTarget.x += step;
    if (k === 'ArrowUp') sdTarget.y += step;
    if (k === 'ArrowDown') sdTarget.y -= step;
    sdTarget.x = THREE.MathUtils.clamp(sdTarget.x, -1.6, 1.4);
    sdTarget.y = THREE.MathUtils.clamp(sdTarget.y, 0.95, 2.2);
  }
});

$('pokeBtn').addEventListener('click', () => {
  if (state === 'poke' || state === 'boom' || state === 'done') return;
  autoPoke = true;
  pickUp();
  state = 'aim';
  sdTarget.copy(originAimingAt(PSU_W().add(new THREE.Vector3(0, 0, 0.21))));
});

$('again').addEventListener('click', reset);

function startPoke() {
  state = 'poke';
  stateT = 0;
  dragging = false;
  canvas.classList.remove('grabbing');
  pokeFrom.copy(screwdriver.position);
  pokeDir.copy(tipWorld()).sub(screwdriver.position).normalize();
  sfxSound.zap();
}

function startBoom() {
  state = 'boom';
  stateT = 0;
  sfxSound.boom();
  showSfx('KABOOM!');
  shake = reduceMotion ? 0 : 1;
  flash.position.copy(PSU_W()).add(new THREE.Vector3(0, 0, 0.4));
  flash.intensity = 40;
  fanSpeed = 0;
  drawScreen([], '#050505');
  $('hint').hidden = true;
  const o = PSU_W();
  for (let i = 0; i < SPARKS; i++) {
    sparkPos.set([o.x, o.y, o.z + 0.2], i * 3);
    const a = Math.random() * Math.PI * 2, up = Math.random();
    const sp = 1.2 + Math.random() * 2.6;
    sparkVel.set([Math.cos(a) * sp * 0.8, up * sp + 0.6, Math.abs(Math.sin(a)) * sp * 0.7 + 0.3], i * 3);
  }
  for (let i = 0; i < SMOKE; i++) {
    smokePos.set([o.x + (Math.random() - 0.5) * 0.2, o.y, o.z + 0.15], i * 3);
    smokeVel.set([(Math.random() - 0.5) * 0.15, 0.25 + Math.random() * 0.35, 0.05 + Math.random() * 0.1], i * 3);
  }
  sparkGeo.attributes.position.needsUpdate = true;
  smokeGeo.attributes.position.needsUpdate = true;
  sparks.visible = smoke.visible = true;
  sparks.material.opacity = 1;
  smoke.material.opacity = 0.6;
}

function reset() {
  state = 'rest';
  stateT = 0;
  autoPoke = false;
  sdTarget.copy(REST_POS);
  screwdriver.position.copy(REST_POS);
  screwdriver.rotation.copy(REST_ROT);
  hemi.intensity = 1.5; sun.intensity = 1.8; flash.intensity = 0;
  scene.background.set('#2a2350');
  lever.rotation.x = 0;
  fanSpeed = 9;
  sparks.visible = smoke.visible = false;
  drawScreen(['C:\\> pc_status', 'ERROR: broken again', 'Repair shop: 1 day away', 'C:\\> fix_it_myself.exe_']);
  $('card').hidden = true;
  $('hint').hidden = false;
  setHint('Grab the screwdriver and poke around inside the PC. Find what goes <b>KABOOM</b>.');
  $('pokeBtn').focus();
}

// ---------- layout ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // pull the camera back on narrow (phone) screens so the whole desk fits
  const dist = 4.3 * Math.max(1, 1.1 / camera.aspect);
  camBase.set(0.05, 1.95, dist);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = clock.elapsedTime;
  stateT += dt;

  // fan
  if (now > fanStopUntil) blades.rotation.z += fanSpeed * dt;

  // screwdriver follows its target
  if (state === 'held' || state === 'aim') {
    screwdriver.position.lerp(sdTarget, 1 - Math.pow(0.0005, dt));
    screwdriver.rotation.x += (HOLD_ROT.x - screwdriver.rotation.x) * 0.2;
    screwdriver.rotation.y += (HOLD_ROT.y - screwdriver.rotation.y) * 0.2;
    screwdriver.rotation.z += (HOLD_ROT.z - screwdriver.rotation.z) * 0.2;

    const p = PSU_W(), f = FAN_W(), r = RAM_W();
    const aP = aimAt(p.z + 0.21), aF = aimAt(f.z), aR = aimAt(r.z);
    const settled = screwdriver.position.distanceTo(sdTarget) < 0.15;
    if (autoPoke && screwdriver.position.distanceTo(sdTarget) < 0.04) {
      autoPoke = false;
      startPoke();
    } else if (settled && Math.abs(aP.x - p.x) < 0.23 && aP.y - p.y > -0.15 && aP.y - p.y < 0.24) {
      startPoke();
    } else if (now - lastClank > 1.2 && Math.hypot(aF.x - f.x, aF.y - f.y) < 0.16) {
      lastClank = now; fanStopUntil = now + 0.8; sfxSound.clank(); showSfx('CLANK!', true);
      setHint('That\'s the fan. It did not enjoy that. Try <b>lower</b>.');
    } else if (now - lastClank > 1.2 && Math.abs(aR.x - r.x - 0.04) < 0.09 && Math.abs(aR.y - r.y) < 0.19) {
      lastClank = now; sfxSound.clank(); showSfx('TINK', true);
      setHint('RAM. Safe… for now. The big grey box looks <b>interesting</b>.');
    }
  } else if (state === 'rest') {
    screwdriver.position.y = REST_POS.y + (reduceMotion ? 0 : Math.sin(now * 3) * 0.01);
  }

  // poke: push the tip into the power supply
  if (state === 'poke') {
    const k = Math.min(stateT / 0.35, 1);
    screwdriver.position.copy(pokeFrom).addScaledVector(pokeDir, 0.3 * k * k);
    if (!reduceMotion) screwdriver.rotation.z = HOLD_ROT.z + Math.sin(stateT * 60) * 0.05;
    if (k >= 1) startBoom();
  }

  // the boom sequence
  if (state === 'boom' || state === 'done') {
    const t = stateT;
    flash.intensity = Math.max(0, 40 * (1 - t / 0.5));
    // particles
    if (sparks.visible) {
      for (let i = 0; i < SPARKS; i++) {
        sparkVel[i * 3 + 1] -= 4.5 * dt;
        sparkPos[i * 3] += sparkVel[i * 3] * dt;
        sparkPos[i * 3 + 1] = Math.max(0.83, sparkPos[i * 3 + 1] + sparkVel[i * 3 + 1] * dt);
        sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparks.material.opacity = Math.max(0, 1 - t / 1.6);
      if (t > 1.6) sparks.visible = false;
    }
    if (smoke.visible) {
      for (let i = 0; i < SMOKE; i++) for (let j = 0; j < 3; j++) smokePos[i * 3 + j] += smokeVel[i * 3 + j] * dt;
      smokeGeo.attributes.position.needsUpdate = true;
      smoke.material.opacity = Math.max(0, 0.6 * (1 - t / 4));
    }
    // lights go out
    if (t > 0.3) {
      const k = Math.min((t - 0.3) / 0.5, 1);
      hemi.intensity = 1.5 - 1.15 * k;
      sun.intensity = 1.8 - 1.6 * k;
      scene.background.lerpColors(new THREE.Color('#2a2350'), new THREE.Color('#0d0b1c'), k);
    }
    // main switch trips
    if (t > 1.1 && lever.rotation.x === 0) {
      lever.rotation.x = Math.PI * 0.8;
      sfxSound.click();
      showSfx('*click*', true);
    }
    // screwdriver drops back a bit
    screwdriver.position.z += (DRAG_Z + 0.15 - screwdriver.position.z) * 0.08;
    if (state === 'boom' && t > 2.0) {
      state = 'done';
      $('card').hidden = false;
      $('again').focus({ preventScroll: true });
    }
  }

  // sticker glow hint
  sticker.material.emissiveIntensity = state === 'boom' || state === 'done' ? 0 : 0.25 + (reduceMotion ? 0 : Math.sin(now * 4) * 0.2);

  // camera with shake
  camera.position.copy(camBase);
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * 0.18 * shake;
    camera.position.y += (Math.random() - 0.5) * 0.18 * shake;
    shake = Math.max(0, shake - dt * 1.6);
  }
  camera.lookAt(camTarget);
  renderer.render(scene, camera);
});
