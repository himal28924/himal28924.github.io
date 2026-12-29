// The three hands-on scenes after the network card: cracked drive, lock chip, city of clinics.
import * as THREE from 'three';
import { Part, M, mat, rbox, box, cyl, lathe, extrude, poly, circleHole, wire, decal, canvas, tex, rng } from './kit.js';
import { boards, boardGeo, pcbTexture, addCap, addQFP, addSMD, dipGeos } from './parts.js';
import * as snd from './audio.js';

const PI = Math.PI; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const t1 = V(); const t2 = V(); const t3 = V(); const q1 = new THREE.Quaternion();
const say = (el, t) => { if (el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } };
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const VS = 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
/** where the pointer ray meets a plane z = const in an object's own space */
export function localHit(obj, ray, z, out) { q1.copy(obj.quaternion).invert(); t1.copy(ray.origin).sub(obj.position).applyQuaternion(q1); t2.copy(ray.direction).applyQuaternion(q1); return out.copy(t1).addScaledVector(t2, (z - t1.z) / t2.z); }

// ---------- 1. the drive: an update that survives a power cut ----------
const STEPS = ['Find the USB package', 'Verify the signature', 'Prepare each component', 'Apply each component'];
export class DriveScene {
  constructor(obj, part, plug, fx, el) {
    this.obj = obj; this.part = part; this.plug = plug; this.fx = fx; this.el = el; this.prog = 0; this.power = 1; this.on = true; this.off = 0; this.goal = 0; this.wait = 0; this.held = false; this.spin = 9; this.cutAt = 0; this.used = false; this.done = 0; this.note = 0; this.rest = V(-0.1, -0.86, -0.1);
    this.m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uP: { value: 0 }, uOn: { value: 1 }, uT: { value: 0 }, uFlash: { value: 0 } }, vertexShader: VS, fragmentShader: `varying vec3 vP; uniform float uP, uOn, uT, uFlash;
      void main(){ float r = length(vP.xy); float a = fract(.25 - atan(vP.y, vP.x) / 6.28318); vec3 c = vec3(0.);
        for (int i = 0; i < 4; i++) { float R = .385 - float(i) * .062; float d = abs(r - R); float line = smoothstep(.017, .009, d); float halo = exp(-d * d * 1700.); float p = clamp(uP - float(i), 0., 1.); float fill = step(a, p); float full = step(1., p); float head = p > 0. && p < 1. ? exp(-abs(a - p) * 60.) * step(a, p + .002) : 0.;
          vec3 col = mix(vec3(1., .34, .05), vec3(1., .74, .36), full); float tick = .75 + .25 * step(.18, fract(a * 48.));
          c += col * (line * fill * tick * mix(full * .5, 1.5, uOn) + halo * fill * .18 * uOn + line * .13 * uOn + (line * 9. + halo * 2.) * head * uOn) * (1. + uFlash * 2.); }
        gl_FragColor = vec4(c * 1.6, 1.); }` });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.115, 0.42, 96, 1), this.m); this.ring.position.set(0, 0.24, 0.0885); obj.add(this.ring);
    const led = new THREE.MeshBasicMaterial({ color: 0xff7a2e }); this.led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), led); this.led.position.set(0.42, -0.62, 0.14); obj.add(this.led);
    this.label = decal(0.34, 0.09, 900, (g, w, h) => { g.fillStyle = '#e8dcc6'; g.font = `800 ${h * 0.8}px Archivo, Arial`; g.fillText('UPDATE', 0, h * 0.8); }, { p: [-0.26, -0.3, 0.135], r: [0, 0, PI / 2] });
  }
  tail(out) { return out.set(this.rest.x, this.rest.y - this.off - 0.13, this.rest.z).applyQuaternion(this.obj.quaternion).add(this.obj.position); }
  cut(auto) { if (!this.on) return; this.used = true; this.wait = 1.7; this.goal = 0.62; if (!auto) snd.start(); }
  over(ray, pad) { const p = localHit(this.obj, ray, this.rest.z + 0.05, t3); return Math.abs(p.x - this.rest.x) < 0.3 + pad && p.y < -0.7 + pad * 0.5 && p.y > this.rest.y - this.off - 0.42 - pad; }
  down(ray) { this.held = true; this.from = localHit(this.obj, ray, this.rest.z, t3).y + this.off; snd.tick(false); }
  up() { this.held = false; this.goal = 0; this.wait = Math.max(this.wait, this.on ? 0 : 0.9); if (this.wait > 0) this.goal = this.off; }
  update(dt, active, ray, now) {
    if (this.held) this.goal = clamp(this.from - localHit(this.obj, ray, this.rest.z, t3).y, 0, 1.0); else if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.goal = 0; }
    this.off += (this.goal - this.off) * (1 - Math.exp(-dt * (this.held ? 24 : 9)));
    if (this.on && this.off > 0.17) { // power gone, mid-step
      this.on = false; this.used = true; this.cutAt = Math.min(3, Math.floor(this.prog)); if (this.done) { this.done = 0; this.cutAt = 3; } this.prog = this.cutAt; this.note = 0; if (active) { snd.powerDown(); snd.zap(0.4); } this.fx(this.tail(t3), 1.8);
    } else if (!this.on && this.off < 0.03 && !this.held) { this.on = true; this.note = 1.7; this.m.uniforms.uFlash.value = 1; if (active) { snd.click(); snd.powerUp(); } this.fx(this.tail(t3), 1.1); }
    this.power += ((this.on ? 1 : 0) - this.power) * (1 - Math.exp(-dt * (this.on ? 3 : 7))); this.note -= dt;
    if (this.on && this.note <= 0 && active) { const a = Math.floor(this.prog); if (this.prog < 4) { this.prog = Math.min(4, this.prog + dt * [0.95, 0.75, 0.42, 0.42][Math.min(3, a)]); if (Math.floor(this.prog) > a) snd.tick(true); if (this.prog >= 4) { this.done = 4.5; snd.fixed(); } } else { this.done -= dt; if (this.done <= 0) this.prog = 0; } }
    this.spin += ((this.on ? 13 : 0) - this.spin) * (1 - Math.exp(-dt * (this.on ? 1.6 : 1.1))); this.part.platter.rotation.z -= this.spin * dt * 0.5;
    // the head sits over the ring being written
    const i = Math.min(3, Math.floor(this.prog)); const R = this.on ? 0.385 - i * 0.062 + Math.sin(now * 17) * 0.004 * this.power : 0.2; let best = 0.42; let bd = 9; for (let a = -0.12; a < 0.5; a += 0.02) { const d = Math.abs(Math.hypot(0.3 - Math.sin(a) * 0.52, -0.66 + Math.cos(a) * 0.52) - R); if (d < bd) { bd = d; best = a; } } this.part.arm.rotation.z += (best - this.part.arm.rotation.z) * (1 - Math.exp(-dt * 9));
    const u = this.m.uniforms; u.uP.value = this.prog; u.uOn.value = this.power * (this.on ? 0.94 + 0.06 * Math.sin(now * 31) : Math.random() < 0.5 ? 1 : 0.3); u.uT.value = now; u.uFlash.value *= Math.exp(-dt * 3); this.led.material.color.setRGB(1, 0.4, 0.1).multiplyScalar(0.1 + this.power * 3 * (0.6 + 0.4 * Math.sign(Math.sin(now * 23))));
    this.plug.position.set(this.rest.x, this.rest.y - this.off, this.rest.z).applyQuaternion(this.obj.quaternion).add(this.obj.position); this.plug.quaternion.copy(this.obj.quaternion);
    if (active) { const n = i + 1; say(this.el.state, !this.on ? `Power is off. Hulaki waits. Step ${this.cutAt + 1} of 4 is saved.` : this.note > 0 ? `Power is back. He carries on at step ${n} of 4.` : this.prog >= 4 ? 'Package delivered. Every step is done.' : `Step ${n} of 4: ${STEPS[i]}`); this.el.bars.forEach((b, k) => { b.style.setProperty('--p', clamp(this.prog - k)); }); this.el.root.classList.toggle('dead', !this.on); }
  }
  leave() { this.used = false; this.held = false; if (this.on) this.goal = 0; }
}
export function powerPlug() {
  const P = new Part('power', 'plastic'); P.add(M.plastic, rbox(0.42, 0.2, 0.15, 0.022), { p: [0, 0.02, 0], c: 0xe4dac4 }); P.add(M.plastic, rbox(0.36, 0.06, 0.11, 0.01), { p: [0, 0.12, 0], c: 0xb9ac90 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.add(M.plastic, rbox(0.02, 0.022, 0.12, 0.006), { p: [s * 0.21, -0.03 + i * 0.045, 0], c: 0xa89a7c });
  [0xd9a514, 0x111111, 0x111111, 0xb3200f].forEach((c, i) => P.add(M.rubber, cyl(0.03, 0.026, 0.09, 12), { p: [-0.144 + i * 0.096, -0.11, 0], c })); return P.build();
}

// ---------- 2. the lock chip: checked on the server, every time ----------
export function lockChip() {
  const P = new Part('lock', 'heavy', 1.5); const S = 1.5;
  P.add(boards().small, boardGeo([[-S / 2 + 0.1, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2], [-S / 2, -S / 2 + 0.1]], 0.055, S, S));
  for (let i = 0; i < 30; i++) for (let j = 0; j < 4; j++) { const t = (i - 14.5) * 0.047; for (const [x, y] of [[t, -0.69 + j * 0.034], [t, 0.69 - j * 0.034], [-0.69 + j * 0.034, t], [0.69 - j * 0.034, t]]) if (j < 2) P.add(M.gold, box(0.026, 0.022, 0.006), { p: [x, y, 0.029] }); }
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) if ((i < 8 || i > 17 || j < 8 || j > 17) && (i + j) % 2) P.add(M.gold, cyl(0.013, 0.01, 0.07, 6), { p: [(i - 12.5) * 0.053, (j - 12.5) * 0.053, -0.06], r: [PI / 2, 0, 0] });
  const pl = (a, r) => { const s = new THREE.Shape(); s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return s; };
  P.add(M.steelClean, extrude(pl(0.56, 0.09), 0.05, 0.014, 8, 3), { p: [0, 0, 0.052] }); P.add(M.steelClean, extrude(pl(0.5, 0.07), 0.07, 0.02, 8, 3), { p: [0, 0, 0.09] });
  const r = rng(71); for (let i = 0; i < 12; i++) addSMD(P, (i % 2 ? 1 : -1) * 0.6, -0.52 + Math.floor(i / 2) * 0.2, 0.028, true, r() < 0.5 ? 1 : 0);
  // a real padlock standing on the lid
  P.add(M.gold, extrude((() => { const s = pl(0.21, 0.05); s.holes.push(circleHole(0, 0.03, 0.045)); return s; })(), 0.13, 0.022, 14, 4), { p: [0, -0.1, 0.2] }); P.add(M.ferrite, extrude(poly([[-0.018, 0.0], [0.018, 0.0], [0.03, -0.09], [-0.03, -0.09]]), 0.02, 0.002, 1), { p: [0, -0.08, 0.258] }); P.add(M.ferrite, cyl(0.045, 0.045, 0.09, 24), { p: [0, -0.07, 0.2], r: [PI / 2, 0, 0] });
  P.add(M.chrome, wire([[-0.135, 0.06, 0.2], [-0.135, 0.2, 0.2], [-0.11, 0.3, 0.2], [0, 0.355, 0.2], [0.11, 0.3, 0.2], [0.135, 0.2, 0.2], [0.135, 0.06, 0.2]], 0.034, 48, 16));
  P.mesh(decal(0.92, 0.1, 700, (g, w, h) => { g.fillStyle = 'rgba(20,16,12,.86)'; g.textAlign = 'center'; g.font = `800 ${h * 0.7}px Archivo, Arial`; g.fillText('CHECKED ON THE SERVER', w / 2, h * 0.75); }, { p: [0, -0.405, 0.127] }));
  return P;
}
function token(ok) {
  const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: ok ? 0x6e4a16 : 0x5a0f08, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, emissive: ok ? 0xff9a2a : 0xff2408, emissiveIntensity: 0.16 }); const b = new THREE.Mesh(rbox(0.5, 0.3, 0.05, 0.022, 3), m); b.castShadow = true;
  const e = new THREE.Mesh(extrude((() => { const s = poly([[-0.24, -0.14], [0.24, -0.14], [0.24, 0.14], [-0.24, 0.14]]); s.holes.push(new THREE.Path([[-0.228, -0.128], [-0.228, 0.128], [0.228, 0.128], [0.228, -0.128]].map((q) => new THREE.Vector2(...q)))); return s; })(), 0.056, 0, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(ok ? 0xffa53a : 0xff3a14).multiplyScalar(1.7) }));
  const l = decal(0.46, 0.26, 700, (c, w, h) => { c.fillStyle = '#fff1df'; c.font = `800 ${h * 0.27}px Archivo, Arial`; c.fillText(ok ? 'REQUEST' : 'FAKE', w * 0.08, h * 0.4); c.font = `600 ${h * 0.19}px "JetBrains Mono", monospace`; c.fillStyle = ok ? '#ffd9a0' : '#ffb39c'; c.fillText(ok ? 'signed in' : 'no permission', w * 0.08, h * 0.74); }, { p: [0, 0, 0.0265] }); l.material.emissive = new THREE.Color(0xffffff); l.material.emissiveMap = l.material.map; l.material.emissiveIntensity = 0.7; g.add(b, e, l); g.userData.m = m; return g;
}
export class LockScene {
  constructor(obj, scene, fx, el, light) {
    this.obj = obj; this.fx = fx; this.el = el; this.used = false; this.ambient = 5; this.msg = 'Waiting for a request'; this.msgT = 0; this.run = 0; this.group = new THREE.Group(); scene.add(this.group); this.hits = [V(0, 0, 9), V(0, 0, 9), V(0, 0, 9)]; this.hi = 0;
    this.m = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uH: { value: this.hits }, uRun: { value: 0 } }, vertexShader: VS, fragmentShader: `varying vec3 vP; uniform vec3 uH[3]; uniform float uRun;
      float hex(vec2 p){ p *= 9.; const vec2 s = vec2(1., 1.7320508); vec4 h = vec4(floor(p / s) + .5, floor((p - vec2(.5, 1.)) / s) + .5); h = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5; vec4 q = vec4(p - h.xy * s, p - (h.zw + .5) * s); vec2 v = dot(q.xy, q.xy) < dot(q.zw, q.zw) ? q.xy : q.zw; v = abs(v); return max(dot(v, s * .5), v.x); }
      void main(){ float e = smoothstep(.5, .43, hex(vP.xy)); float line = 1. - e; vec3 c = vec3(0.); for (int i = 0; i < 3; i++) { float d = length(vP.xy - uH[i].xy); float t = uH[i].z; float w = exp(-pow((d - t * 2.3) * 7., 2.)) * exp(-t * 2.6); float core = exp(-d * d * 26.) * exp(-t * 7.); c += vec3(1., .3, .06) * (w * (.35 + line * 3.) + core * 4.); }
        c += vec3(1., .7, .3) * uRun * line * .5 * exp(-dot(vP.xy, vP.xy) * 1.5); gl_FragColor = vec4(c * smoothstep(1.25, .8, length(vP.xy)), 1.); }` });
    this.shield = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), this.m); this.shield.position.z = 0.42; obj.add(this.shield);
    const homes = [[-0.9, 0.62, 0.75], [0.86, -0.6, 0.75], [0.86, 0.62, 0.7], [-0.86, -0.62, 0.75]]; this.tokens = homes.map((h, i) => { if (light) h[0] *= 0.86; const ok = i === 3; const g = token(ok); this.group.add(g); return { g, ok, home: V(...h), p: V(...h), v: V(), st: 'rest', t: 0, s: 1, seed: i * 2.1, spin: V() }; });
    // shards of broken requests
    const N = this.N = light ? 40 : 84; const gm = extrude(poly([[-0.05, -0.035], [0.045, -0.02], [0.012, 0.05]]), 0.02, 0.003, 1); this.sh = new THREE.InstancedMesh(gm, new THREE.MeshPhysicalMaterial({ color: 0x7a1408, roughness: 0.12, clearcoat: 1, emissive: 0xff2a08, emissiveIntensity: 0.55 }), N); this.sh.frustumCulled = false; this.group.add(this.sh); this.si = Array.from({ length: N }, () => ({ p: V(), v: V(), e: new THREE.Euler(), w: V(), l: 0, k: 1 })); this.next = 0; this.dirty = true;
  }
  toWorld(p, out) { return out.copy(p).applyQuaternion(this.obj.quaternion).add(this.obj.position); }
  throwOne(ok, auto) { const t = this.tokens.find((k) => k.st === 'rest' && k.ok === !!ok); if (!t) return false; if (!auto) { snd.start(); this.used = true; } t.st = 'fly'; t.v.set(-t.home.x * 0.6, -t.home.y * 0.4, 1.4); snd.hit('cable', 0.6); return true; }
  over(ray, pad) { for (const t of this.tokens) { if (t.st !== 'rest') continue; const p = localHit(this.obj, ray, t.p.z, t3); if (Math.abs(p.x - t.p.x) < 0.27 + pad && Math.abs(p.y - t.p.y) < 0.17 + pad) return t; } return null; }
  down(ray, pad) { const t = this.over(ray, pad); if (!t) return; this.grab = t; t.st = 'held'; t.t = 0; t.pv = t.p.clone(); t.moved = 0; snd.hit('plastic', 0.4, 0.3); }
  up() { const t = this.grab; this.grab = null; if (!t) return; this.used = true; t.st = 'fly'; if (t.v.length() > 6) t.v.setLength(6); snd.hit('cable', 0.6); }
  shatter(t) {
    const c = t.p; for (let k = 0; k < (this.N > 60 ? 22 : 12); k++) { const s = this.si[this.next]; this.next = (this.next + 1) % this.N; s.p.set(c.x + (Math.random() - 0.5) * 0.44, c.y + (Math.random() - 0.5) * 0.26, 0.46); s.v.set((s.p.x - c.x) * 7 + (Math.random() - 0.5) * 1.6, (s.p.y - c.y) * 8 + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 2.6); s.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); s.l = 1.5 + Math.random() * 0.9; s.k = 0.6 + Math.random() * 1.3; }
    this.hits[this.hi].set(c.x, c.y, 0); this.hi = (this.hi + 1) % 3; this.fx(this.toWorld(c, t3), 2.4); snd.hit('glass', 0.9, 0.35); snd.denied(); this.msg = 'Denied: 403. Nothing runs.'; this.msgT = 2.6;
  }
  update(dt, active, ray, now) {
    if (active && !this.used) { this.ambient -= dt; if (this.ambient < 0) { this.ambient = 3.6; this.n = (this.n || 0) + 1; this.throwOne(this.n % 3 === 0, true); } }
    for (const t of this.tokens) {
      if (t.st === 'rest') { t2.copy(t.home); t2.y += Math.sin(now * 0.9 + t.seed) * 0.03; t.v.addScaledVector(t2.sub(t.p), dt * 20).multiplyScalar(Math.exp(-dt * 5)); t.p.addScaledVector(t.v, dt); t.s += (1 - t.s) * (1 - Math.exp(-dt * 6)); t.g.rotation.set(0, 0, 0); t.spin.multiplyScalar(Math.exp(-dt * 6)); }
      else if (t.st === 'held') { const p = localHit(this.obj, ray, 1.05, t3); p.x = clamp(p.x, -1.6, 1.6); p.y = clamp(p.y, -1.2, 1.2); p.z = 1.05; const o = t2.copy(t.p); t.p.lerp(p, 1 - Math.exp(-dt * 26)); t.v.copy(t.p).sub(o).divideScalar(Math.max(dt, 0.004)); if (Math.abs(t.p.x) < 0.45 && Math.abs(t.p.y) < 0.45 && t.t > 0.15) this.up(); t.t += dt; }
      else if (t.st === 'fly') { t.t += dt; t2.set(clamp(t.p.x, -0.4, 0.4) * 0.4, clamp(t.p.y, -0.4, 0.4) * 0.4, t.ok ? 0 : 0.2).sub(t.p); t.v.addScaledVector(t2.normalize(), dt * 34).multiplyScalar(Math.exp(-dt * 2.2)); t.p.addScaledVector(t.v, dt); t.spin.z += dt * 4;
        if (!t.ok && t.p.z < 0.47) { this.shatter(t); t.st = 'gone'; t.t = 0; t.s = 0; } if (t.ok && t.p.z < 0.42) { t.s = Math.max(0, t.s - dt * 7); if (t.p.z < 0.12 || t.s <= 0) { t.st = 'gone'; t.t = 0; t.s = 0; this.run = 1; this.msg = 'Allowed. The operation runs.'; this.msgT = 2.6; snd.fixed(); } } }
      else { t.t += dt; if (t.t > 1.1) { t.st = 'rest'; t.p.copy(t.home); t.p.z += 0.5; t.v.set(0, 0, 0); t.s = 0; } }
      t.g.visible = t.s > 0.02; this.toWorld(t.p, t.g.position); t.g.quaternion.copy(this.obj.quaternion).multiply(q1.setFromEuler(new THREE.Euler(-t.v.y * 0.09, t.v.x * 0.09, t.st === 'fly' ? 0 : 0))); t.g.scale.setScalar(Math.max(0.001, t.s)); t.g.userData.m.emissiveIntensity = t === this.grab ? 0.6 : 0.16;
    }
    for (const h of this.hits) h.z += dt; this.run *= Math.exp(-dt * 1.3); this.m.uniforms.uRun.value = this.run; this.msgT -= dt; if (this.msgT < 0) this.msg = 'Waiting for a request'; if (active) say(this.el.state, this.msg);
    let any = false; this.si.forEach((s, i) => { if (s.l > 0) { any = true; s.l -= dt; s.v.multiplyScalar(Math.exp(-dt * 1.7)); s.p.addScaledVector(s.v, dt); s.e.x += s.w.x * dt; s.e.y += s.w.y * dt; s.e.z += s.w.z * dt; } this.toWorld(s.p, t3); q1.setFromEuler(s.e); mm.compose(t3, q1, t2.setScalar(s.l > 0 ? s.k * Math.min(1, s.l * 1.6) : 0)); this.sh.setMatrixAt(i, mm); }); if (any || this.dirty) this.sh.instanceMatrix.needsUpdate = true; this.dirty = any; this.sh.visible = any;
  }
  leave() { this.used = false; this.ambient = 1.2; if (this.grab) this.up(); }
}
const mm = new THREE.Matrix4();

// ---------- 3. the city: every chip is a clinic ----------
const SITES = [['A', -0.94, 0.6, 1], ['B', 0, 0.6, 1], ['C', 0.94, 0.6, 0], ['D', -0.94, -0.34, 1], ['E', 0, -0.34, 1], ['F', 0.94, -0.34, 2]]; // 1 live, 0 new, 2 failed deploy
const winTex = (() => { let t; return () => { if (t) return t; const [c, g] = canvas(256, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); const r = rng(9); for (let y = 0; y < 5; y++) for (let x = 0; x < 14; x++) { const v = r() < 0.22 ? 0.12 : r.range(0.55, 1); g.fillStyle = `rgb(${255 * v},${255 * v},${255 * v})`; g.fillRect(8 + x * 17.4, 10 + y * 23, 11, 14); } t = tex(c); return t; }; })();
export class CityScene {
  constructor(scene, fx, el) {
    this.fx = fx; this.el = el; this.used = false; this.tried = false; this.wave = -1; this.msg = ''; this.msgT = 0; this.teal = 0; this.edit = 0; const g = this.obj = new THREE.Group(); scene.add(g); const W = 2.9; const H = 2.5; const T = 0.05; const z = T / 2; const P = new Part('city', 'board'); const r = rng(140);
    const roads = [[[-1.4, 0.13], [1.4, 0.13]], [[-1.4, -0.82], [1.4, -0.82]], [[-0.47, 1.16], [-0.47, -1.16]], [[0.47, 1.16], [0.47, -1.16]], [[-1.4, 1.1], [1.4, 1.1]]];
    const map = pcbTexture(2048, 1766, 91, { traces: 16, pads: 30, draw: (c, w, h, p) => { const U = w / W; const X = (x) => (x / W + 0.5) * w; const Y = (y) => (0.5 - y / H) * h; c.lineCap = 'round';
      for (const [col, lw] of [[p.trace, 0.17], [p.mask, 0.145]]) for (const rd of roads) { c.strokeStyle = col; c.lineWidth = lw * U; c.beginPath(); rd.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); }
      for (const rd of roads) { c.setLineDash([0.05 * U, 0.05 * U]); c.strokeStyle = p.silk; c.lineWidth = 0.008 * U; c.beginPath(); rd.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); c.setLineDash([]); }
      for (const [n, x, y] of SITES) { c.fillStyle = p.mask; c.fillRect(X(x - 0.35), Y(y + 0.34), 0.7 * U, 0.76 * U); c.strokeStyle = p.silk; c.lineWidth = 0.009 * U; c.strokeRect(X(x - 0.33), Y(y + 0.31), 0.66 * U, 0.7 * U); c.fillStyle = p.silk; c.font = `800 ${0.082 * U}px Archivo, Arial`; c.fillText('SITE ' + n, X(x - 0.29), Y(y - 0.36)); }
      c.fillStyle = p.mask; c.fillRect(X(-0.3), Y(-0.91), 1.45 * U, 0.33 * U); c.fillStyle = p.silk; c.font = `800 ${0.07 * U}px Archivo, Arial`; c.fillText('BULK REDEPLOY', X(0.2), Y(-1.03)); c.font = `600 ${0.05 * U}px "JetBrains Mono", monospace`; c.fillText('needs approval', X(0.2), Y(-1.1)); } });
    P.add(mat({ ...map, roughness: 1, metalness: 1 }, [0.6, 0.28, 0.0009, 0.08]), boardGeo([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], T, W, H, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => circleHole(a * 1.36, b * 1.16, 0.04))));
    // small town around the clinics: resistors, capacitors and long halls
    const used = SITES.map(([, x, y]) => [x, y, 0.38, 0.36]); used.push([0.4, -1.03, 0.8, 0.18]); const road = (x, y, m) => Math.abs(Math.abs(x) - 0.47) < 0.09 + m || Math.abs(y - 0.13) < 0.09 + m || Math.abs(y + 0.82) < 0.09 + m || Math.abs(y - 1.1) < 0.08 + m; const free = (x, y, m) => !road(x, y, m) && used.every((u) => Math.abs(u[0] - x) > u[2] + m || Math.abs(u[1] - y) > u[3] + m);
    for (let t = 0, n = 0; t < 900 && n < 54; t++) { const x = r.range(-1.4, 1.4); const y = r.range(-1.2, 1.2); if (!free(x, y, 0.045)) continue; const k = r(); if (k < 0.6) addSMD(P, x, y, z, r() < 0.5, r() < 0.5 ? 1 : 0); else addCap(P, x, y, z, { r: r.range(0.03, 0.042), h: r.range(0.08, 0.2), c: r.pick([0x20304a, 0x15161b, 0x3a2a20]), seg: 16 }); used.push([x, y, 0.05, 0.05]); n++; }
    this.sites = SITES.map(([name, x, y, kind], i) => { // a chip with a second storey, legs, lit windows and a cross on the roof
      const h1 = 0.13; const h2 = [0.2, 0.3, 0.16, 0.24, 0.18, 0.26][i]; const wx = i % 2 ? 0.1 : -0.1; const zb = z + 0.03; const cer = 0xcfc8ba; const trim = 0x8d8a84;
      // ceramic body, floor slabs, corner posts and mullions in front of the lit glass
      P.add(M.plastic, rbox(0.5, 0.44, 0.02, 0.006, 1), { p: [x, y, z + 0.022], c: 0x77716a }); for (const [bw, bh, bx, h, zz] of [[0.46, 0.4, 0, h1, zb], [0.26, 0.4, wx, h2, zb + h1]]) { P.add(M.gloss, rbox(bw - 0.008, bh - 0.008, h, 0.008, 2), { p: [x + bx, y, zz + h / 2], c: 0x2a2a2c }); const n = Math.max(1, Math.round(h / 0.075)); for (let k = 0; k <= n; k++) P.add(M.paint, rbox(bw + 0.014, bh + 0.014, k === n ? 0.022 : 0.016, 0.005, 1), { p: [x + bx, y, zz + (k / n) * h], c: cer }); const m = Math.round(bw / 0.052); for (let k = 0; k <= m; k++) { const e = k === 0 || k === m; for (const s of [-1, 1]) P.add(M.paint, rbox(e ? 0.02 : 0.008, 0.012, h, 0.003, 1), { p: [x + bx + (k / m - 0.5) * (bw - 0.006), y + s * bh / 2, zz + h / 2], c: e ? cer : trim }); } for (let k = 1; k < 8; k++) for (const s of [-1, 1]) P.add(M.paint, rbox(0.012, 0.008, h, 0.003, 1), { p: [x + bx + s * bw / 2, y + (k / 8 - 0.5) * bh, zz + h / 2], c: trim }); }
      // roof edge, plant, entrance with canopy and steps, trees, gold pins like a ceramic chip
      { const t = zb + h1 + h2; for (const s of [-1, 1]) { P.add(M.paint, rbox(0.272, 0.01, 0.024, 0.003, 1), { p: [x + wx, y + s * 0.2, t + 0.016], c: cer }); P.add(M.paint, rbox(0.01, 0.4, 0.024, 0.003, 1), { p: [x + wx + s * 0.131, y, t + 0.016], c: cer }); } P.add(M.steelOld, rbox(0.07, 0.05, 0.035, 0.006), { p: [x + wx - 0.06, y - 0.14, t + 0.026] }); P.add(M.steelOld, cyl(0.018, 0.018, 0.012, 14), { p: [x + wx - 0.06, y - 0.14, t + 0.048], r: [PI / 2, 0, 0] }); P.add(M.steelClean, cyl(0.0035, 0.0035, 0.13, 6), { p: [x + wx + 0.09, y + 0.16, t + 0.06], r: [PI / 2, 0, 0] }); const ex = x - wx * 1.2; P.add(M.paint, rbox(0.15, 0.09, 0.012, 0.004, 1), { p: [ex, y - 0.24, zb + 0.088], c: 0xc8441a }); for (const s of [-1, 1]) P.add(M.steelClean, cyl(0.004, 0.004, 0.085, 6), { p: [ex + s * 0.065, y - 0.275, zb + 0.043], r: [PI / 2, 0, 0] }); P.add(M.paint, rbox(0.12, 0.05, 0.012, 0.003, 1), { p: [ex, y - 0.245, zb + 0.004], c: cer });
        for (const [tx, ty, q] of [[0.27, -0.24, 1], [-0.27, -0.25, 0.85], [0.29, 0.06, 0.75]]) { P.add(M.paint, cyl(0.005, 0.007, 0.05, 6), { p: [x + tx, y + ty, z + 0.025], r: [PI / 2, 0, 0], c: 0x4a2f1c }); for (const [ax, ay, az, w] of [[0, 0, 0.065, 0.03], [0.014, 0.008, 0.05, 0.022], [-0.013, -0.006, 0.054, 0.021]]) P.add(M.paint, new THREE.IcosahedronGeometry(w * q, 1), { p: [x + tx + ax, y + ty + ay, z + az], c: 0x4a6b34 }); } }
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) if (s > 0 || Math.abs(k - 3) > 0) { P.add(M.gold, box(0.02, 0.05, 0.008), { p: [x - 0.18 + k * 0.06, y + s * 0.232, z + 0.018] }); }
      const ux = i % 2 ? 0.1 : -0.1; const top = z + 0.03 + h1 + h2; P.add(M.steelOld, rbox(0.09, 0.07, 0.04, 0.008), { p: [x - ux * 1.5, y + 0.1, z + 0.19] }); P.add(M.steelOld, cyl(0.03, 0.03, 0.03, 14), { p: [x - ux * 1.5, y - 0.08, z + 0.185], r: [PI / 2, 0, 0] });
      const wm = new THREE.MeshBasicMaterial({ map: winTex(), color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const add = (w, hh, px, py, pz, rz, u) => { const q = new THREE.PlaneGeometry(w, hh); const a = q.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, a.getX(k) * u + i * 0.13, a.getY(k)); q.rotateX(PI / 2); q.rotateZ(rz); q.translate(px, py, pz); return q; };
      const f = [add(0.26, h2, x + ux, y - 0.202, z + 0.03 + h1 + h2 / 2, 0, 0.5), add(0.4, h2, x + ux + 0.132, y, z + 0.03 + h1 + h2 / 2, PI / 2, 0.8), add(0.4, h2, x + ux - 0.132, y, z + 0.03 + h1 + h2 / 2, -PI / 2, 0.8), add(0.46, h1 * 0.8, x, y - 0.2065, z + 0.095, 0, 0.9)]; f.forEach((q) => { const m = new THREE.Mesh(q, wm); g.add(m); });
      const cm = new THREE.MeshBasicMaterial({ color: 0 }); const cr = new THREE.Mesh(extrude(poly([[-1, -3], [1, -3], [1, -1], [3, -1], [3, 1], [1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1]].map((q) => q.map((c) => c * 0.027))), 0.012, 0.002, 1), cm); cr.position.set(x + ux, y - 0.04, top + 0.006); g.add(cr);
      const gm = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.0), gm); gl.position.set(x, y, z + 0.004); g.add(gl);
      let lock = null; if (kind !== 0) { lock = new THREE.Group(); const L = new Part('l'); L.add(M.gold, rbox(0.13, 0.105, 0.05, 0.014, 3), { p: [0, 0, 0] }); L.add(M.ferrite, cyl(0.014, 0.014, 0.004, 12), { p: [0, 0.004, 0.026], r: [PI / 2, 0, 0] }); L.add(M.chrome, wire([[-0.04, 0.04, 0], [-0.04, 0.09, 0], [0, 0.128, 0], [0.04, 0.09, 0], [0.04, 0.04, 0]], 0.0115, 24, 10)); lock.add(L.build()); lock.position.set(x + ux, y + 0.14, top + 0.1); lock.rotation.x = 0.95; g.add(lock); }
      return { name, x, y, kind, lit: kind === 1 ? 1 : 0, goal: 1, wm, cm, gm, lock, shake: 0, top, failed: kind === 2 }; });
    // the approval button: guarded, so nobody leans on it by accident
    P.add(M.paint, rbox(0.34, 0.28, 0.07, 0.02), { p: [0, -1.04, z + 0.035], c: 0x33302b }); P.add(M.chrome, new THREE.TorusGeometry(0.112, 0.012, 10, 40), { p: [0, -1.04, z + 0.085] }); for (let k = 0; k < 4; k++) P.add(M.steelClean, lathe([[0, 0.012], [0.014, 0.01], [0.018, 0]], 12), { p: [(k % 2 ? 1 : -1) * 0.14, -1.04 + (k < 2 ? 1 : -1) * 0.11, z + 0.07], r: [PI / 2, 0, 0] });
    this.btn = new THREE.Mesh(lathe([[0, 0.075], [0.07, 0.07], [0.09, 0.05], [0.09, 0]], 36, false), new THREE.MeshPhysicalMaterial({ color: 0xd4480e, roughness: 0.3, clearcoat: 0.8, emissive: 0xff5a10, emissiveIntensity: 0.6 })); this.btn.rotation.x = PI / 2; this.btn.position.set(0, -1.04, z + 0.075); this.btn.castShadow = true; this.bz = z + 0.075; this.press = 0;
    g.add(P.build(), this.btn);
    // traffic on the traces
    this.rm = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(1, 0.55, 0.2) }, uI: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform float uT, uI; uniform vec3 uC; void main(){ float lane = smoothstep(.1, .02, abs(vUv.y - .28)); float lane2 = smoothstep(.1, .02, abs(vUv.y - .72)); float a = pow(fract(vUv.x * 3. - uT * .22), 26.), b = pow(fract(-vUv.x * 4. - uT * .19 + .3), 26.); gl_FragColor = vec4((uC * a * lane + vec3(1., .16, .05) * b * lane2) * 3.2 * uI, 1.); }' });
    roads.forEach(([a, b], i) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const q = new THREE.PlaneGeometry(L, 0.13); const u = q.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * L / 2.6 + i * 0.37); const m = new THREE.Mesh(q, this.rm); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.006); g.add(m); });
    g.traverse((m) => { if (m.isMesh && !m.material.transparent) m.receiveShadow = true; });
  }
  tryChange(i = 1) { const s = this.sites[i]; this.tried = true; if (s.kind === 0) { this.edit = (this.edit + 1) % 3; this.msg = 'Site C is not live yet, so it can still be edited.'; snd.tick(true); } else { s.shake = 1; this.msg = `Locked. Site ${s.name} is live, so its settings can’t change.`; snd.denied(); snd.hit('metal', 0.5, 0.2); } this.msgT = 3.4; }
  approve() { if (this.wave >= 0) return; this.used = true; this.wave = 0; this.press = 1; this.msg = 'Approved. Redeploying one site at a time.'; this.msgT = 99; snd.click(); }
  over(ray, pad) { const p = localHit(this.obj, ray, this.bz + 0.03, t3); if (Math.hypot(p.x, p.y + 1.04) < 0.16 + pad) return 'btn'; let hit = null; let bd = 9; this.sites.forEach((s, i) => { const q = localHit(this.obj, ray, 0.24, t3); const d = Math.max(Math.abs(q.x - s.x) / (0.27 + pad), Math.abs(q.y - s.y) / (0.26 + pad)); if (d < 1 && d < bd) { bd = d; hit = i; } }); return hit; }
  tap(h) { snd.start(); if (h === 'btn') this.approve(); else this.tryChange(h); }
  update(dt, active, now) {
    if (this.wave >= 0) { const a = this.wave; this.wave += dt; this.sites.forEach((s, i) => { const t = 0.35 + i * 0.42; if (a < t && this.wave >= t) { s.lit = 0; s.flash = 1; this.fx(t3.set(s.x, s.y, s.top + 0.05).applyQuaternion(this.obj.quaternion).add(this.obj.position), 0.9); s.failed = false; snd.tick(true); } }); if (a < 3.1 && this.wave >= 3.1) { this.msg = 'All sites are up again.'; this.msgT = 99; snd.fixed(); } }
    this.press *= Math.exp(-dt * 4); this.btn.position.z = this.bz - 0.03 * smooth(this.press * 2); const waiting = this.wave < 0; this.btn.material.emissiveIntensity = (waiting ? 0.5 + 0.5 * Math.sin(now * 3.4) : 0.05) * (1 - this.teal);
    for (const s of this.sites) { const goal = s.failed ? 0 : s.kind === 0 ? 0.5 : 1; s.lit += (goal - s.lit) * (1 - Math.exp(-dt * 3.2)); s.shake *= Math.exp(-dt * 3.4); s.flash = (s.flash || 0) * Math.exp(-dt * 3); const T = this.teal; const bl = s.failed ? 0.35 + 0.65 * Math.max(0, Math.sin(now * 5)) : 0;
      const e = s.kind === 0 && T < 0.5 ? [[0.55, 0.62, 0.75], [1, 0.45, 0.7], [0.7, 0.9, 0.4]][this.edit] : [1, 0.63, 0.3]; const cr = e[0] * (1 - T) + 0.08 * T; const cg = e[1] * (1 - T) + 0.95 * T; const cb = e[2] * (1 - T) + 0.82 * T; const k = s.lit * (1 + s.flash * 2); s.wm.color.setRGB(cr * k * 1.7, cg * k * 1.3, cb * k * 1.0); s.cm.color.setRGB(s.failed ? 2.2 * bl : cr * k * 1.15, s.failed ? 0.12 * bl : cg * k * 0.95, s.failed ? 0.03 * bl : cb * k * 0.8); s.gm.color.setRGB(s.failed ? 0.9 * bl : cr * k * 0.62, s.failed ? 0.06 * bl : cg * k * 0.46, s.failed ? 0.02 * bl : cb * k * 0.4);
      if (s.shake > 0.8) s.gm.color.setRGB(1.6, 0.25, 0.05); if (s.lock) { s.lock.rotation.z = Math.sin(now * 38) * s.shake * 0.34; s.lock.scale.setScalar(1 + s.shake * 0.5); } }
    this.rm.uniforms.uT.value = now; this.rm.uniforms.uC.value.setRGB(1 - this.teal * 0.9, 0.55 + this.teal * 0.4, 0.2 + this.teal * 0.65); this.msgT -= dt; if (active) say(this.el.state, this.msgT > 0 ? this.msg : this.wave >= 3.1 ? 'All sites are up again.' : 'Site F failed to deploy. Nothing retries by itself.');
  }
  leave() { this.used = this.tried = false; this.wave = -1; this.msgT = 0; const f = this.sites[5]; f.failed = true; }
}
let gt; export function glowTex() { if (gt) return gt; const [c, g] = canvas(128, 128); const k = g.createRadialGradient(64, 64, 10, 64, 64, 64); k.addColorStop(0, '#fff'); k.addColorStop(0.45, '#777'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); gt = tex(c); return gt; }
