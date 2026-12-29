// Smoke, sparks, dust and the pointer flow field that pushes them around.
import * as THREE from 'three';
import { grunge, rng } from './kit.js';

/** a small texture that remembers where the pointer has been pushing */
export class Flow {
  constructor(renderer, size = 96) {
    const mk = () => new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = mk(); this.b = mk(); this.r = renderer; this.tex = { value: null };
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uP: { value: new THREE.Vector2(-9, -9) }, uV: { value: new THREE.Vector2() }, uA: { value: 1 }, uK: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D t; uniform vec2 uP, uV; uniform float uA, uK; varying vec2 vUv;
        void main(){ vec2 f = texture2D(t, vUv).xy; f = texture2D(t, vUv - f * .012).xy * uK; vec2 d = (vUv - uP) * vec2(uA, 1.); float r = length(d);
          float g = exp(-r * r * 90.); vec2 sw = vec2(-d.y, d.x) * 9. * (uV.x * d.y - uV.y * d.x) * -40.; f += (uV + sw) * g; float l = length(f); if (l > 1.6) f *= 1.6 / l; gl_FragColor = vec4(f, 0., 1.); }` });
    this.scene = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.scene.add(q); this.cam = new THREE.Camera();
  }
  update(p, v, aspect, dt) { const u = this.m.uniforms; u.t.value = this.a.texture; u.uP.value.copy(p); u.uV.value.copy(v); u.uA.value = aspect; u.uK.value = Math.exp(-0.75 * dt); this.r.setRenderTarget(this.b); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); [this.a, this.b] = [this.b, this.a]; this.tex.value = this.a.texture; }
}

export class Smoke {
  constructor(count, center, flow) {
    this.scene = new THREE.Scene(); this.n = count; const r = rng(77); this.items = [];
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); this.d = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); this.c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', this.c); g.setAttribute('aD', this.d);
    for (let i = 0; i < count; i++) {
      const core = i < count * 0.5; const dir = new THREE.Vector3(r.range(-1, 1), r.range(-0.5, 1), r.range(-0.8, 1)).normalize(); const dist = core ? r.range(0.05, 1.5) : r.range(1.6, 5);
      const home = center.clone().addScaledVector(dir, dist); home.y = Math.max(0.7, home.y); this.items.push({ home, s: core ? r.range(0.8, 1.7) : r.range(1.5, 3.1), core });
      this.d.setXYZW(i, r() * 10, r() * 6.28, core ? Math.max(0, 1.5 - dist * 0.75) : 0, core ? 0.85 : r.range(0.16, 0.42));
    }
    this.items.sort((a, b) => a.home.z - b.home.z);
    this.u = { tN: { value: grunge }, tDepth: { value: null }, tFlow: flow.tex, uRes: { value: new THREE.Vector2(1, 1) }, uNF: { value: new THREE.Vector2(0.05, 60) }, uC: { value: center.clone() }, uT: { value: 0 }, uHeat: { value: 0 }, uA: { value: 0 }, uAmb: { value: 0.2 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aC, aD; varying vec2 vP; varying vec4 vD; varying float vZ, vDist; varying vec2 vL; uniform vec3 uC;
        void main(){ vP = position.xy; vD = aD; vec4 v = viewMatrix * vec4(aC.xyz, 1.); vec4 c = viewMatrix * vec4(uC, 1.); vL = normalize(c.xy - v.xy + 1e-4); vDist = distance(aC.xyz, uC); v.xy += position.xy * aC.w; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform sampler2D tN, tDepth, tFlow; uniform vec2 uRes, uNF; uniform float uT, uHeat, uA, uAmb; varying vec2 vP, vL; varying vec4 vD; varying float vZ, vDist;
        float nz(vec2 p){ return texture2D(tN, p).a * .65 + texture2D(tN, p * 2.3 + .37).r * .35; }
        void main(){ vec2 sc = gl_FragCoord.xy / uRes; vec2 fl = texture2D(tFlow, sc).xy; float r0 = length(vP); if (r0 > 1.) discard;
          float a = vD.y + length(fl) * 1.3 * (1. - r0); mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 p = R * (vP - fl * .42); float r = length(p);
          vec2 q = p * .17 + vD.x * vec2(.37, .71) + uT * .0016; vec2 w = vec2(nz(q * 1.7 + 3.), nz(q * 1.7 + 7.)) - .5; q += w * .11; float n = nz(q);
          float d = (1. - r) * 1.35 + (n - .52) * 2.3 - .2; float al = smoothstep(0., .85, d) * vD.w * (1. - smoothstep(.75, 1., r0));
          float z = texture2D(tDepth, sc).x; float vz = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); al *= smoothstep(0., .7, vz - vZ) * smoothstep(.5, 2.4, vZ) * uA;
          if (al < .003) discard; vec2 L = R * vL; float lit = clamp(.42 + (n - nz(q + L * .022)) * 5., 0., 1.6);
          vec3 em = vec3(1., .3, .055) * lit * 2.1 * exp(-vDist * .75) * (.25 + uHeat); float up = clamp(.45 + (n - nz(q + R * vec2(-.018, .02))) * 5., 0., 1.4);
          vec3 col = vec3(.035, .029, .027) * uAmb * 5. * up + em * .8 + vec3(.32, .13, .055) * up * uAmb * .8;
          float f = pow(smoothstep(.36, .86, n * .75 + (1. - r) * .42), 2.4) * vD.z * uHeat; col += mix(vec3(1.7, .24, .02), vec3(2.9, 1.05, .2), f) * f * 3.4;
          gl_FragColor = vec4(col * al, al); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.scene.add(mesh); this.center = center; this.s = 0; this._v = new THREE.Vector3();
  }
  update(s, t) { this.u.uT.value = t; for (let i = 0; i < this.n; i++) { const it = this.items[i]; this._v.copy(this.center).lerp(it.home, s); this.c.setXYZW(i, this._v.x, this._v.y + Math.sin(t * 0.13 + i) * 0.03, this._v.z, it.s * (0.15 + 0.85 * s)); } this.c.needsUpdate = true; }
}

/** glowing streaks frozen mid-flight; they scatter from the pointer and drift home */
export class Sparks {
  constructor(count, center) {
    this.n = count; this.center = center; const r = rng(99); this.home = new Float32Array(count * 3); this.pos = new Float32Array(count * 3); this.vel = new Float32Array(count * 3); this.dir = new Float32Array(count * 3); this.life = new Float32Array(count); this.burst = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
    this.aP = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); this.aT = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); this.aK = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    for (const a of [this.aP, this.aT, this.aK]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.aP); g.setAttribute('aT', this.aT); g.setAttribute('aK', this.aK);
    this.free = Math.floor(count * 0.12); // kept back for collision sparks
    for (let i = 0; i < count; i++) {
      const d = new THREE.Vector3(r.range(-1, 1), r.range(-0.55, 1), r.range(-0.7, 1.15)).normalize(); const l = 0.5 + Math.pow(r(), 0.7) * 8.5; const h = center.clone().addScaledVector(d, l); h.y = Math.max(0.05, h.y - l * l * 0.012); h.z = Math.max(-2.9, h.z);
      this.home.set([h.x, h.y, h.z], i * 3); this.pos.set([center.x, center.y, center.z], i * 3); this.dir.set([d.x, d.y - l * 0.03, d.z], i * 3); const hot = Math.pow(r(), 1.6); this.aK.setXY(i, r.range(0.0035, 0.011), i < this.free ? 0 : 0.25 + hot * 1.2); this.aT.setXYZ(i, 0, 0, 0); this.life[i] = i < this.free ? 0 : 1;
    }
    this.len = Float32Array.from({ length: count }, () => r.range(0.02, r() < 0.25 ? 0.3 : 0.1)); this.u = { uRes: { value: new THREE.Vector2(1, 1) }, uI: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: true,
      vertexShader: `attribute vec3 aP, aT; attribute vec2 aK; uniform vec2 uRes; varying vec2 vP; varying float vH, vA;
        void main(){ vec4 a = viewMatrix * vec4(aP - aT, 1.), b = viewMatrix * vec4(aP + aT, 1.); vP = position.xy; vH = aK.y; vec4 c = position.x < 0. ? a : b; vec4 A = projectionMatrix * a, B = projectionMatrix * b; vec2 d = (B.xy / max(B.w, .01) - A.xy / max(A.w, .01)) * uRes; float L = length(d); d = L > .5 ? d / L : vec2(1., 0.); vec2 nr = vec2(-d.y, d.x);
          vec4 C = projectionMatrix * c; float px = aK.x * projectionMatrix[1][1] * uRes.y * .5 / max(C.w, .05); vA = min(1., px / 1.1) * smoothstep(1.1, 2.9, -c.z); px = max(px, 1.1); C.xy += (nr * position.y + d * position.x) * px * 2. / uRes * C.w; if (min(a.z, b.z) > -.0 || max(-a.z, -b.z) < .25) C = vec4(2., 2., 2., 1.); gl_Position = C; }`,
      fragmentShader: `varying vec2 vP; varying float vH, vA; uniform float uI; void main(){ float e = 1. - abs(vP.y); float al = e * smoothstep(-1., .7, vP.x) * (1. - smoothstep(.8, 1., vP.x)); if (al * vH < .02) discard; vec3 c = mix(vec3(1., .17, .015), vec3(1., .62, .22), smoothstep(.3, 1.4, vH)); gl_FragColor = vec4(c * al * vH * vH * 9. * uI * vA, 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.next = 0;
  }
  emit(p, power) { const c = Math.min(26, 4 + power * 7 | 0); for (let k = 0; k < c; k++) { const i = this.next; this.next = (this.next + 1) % this.free; this.pos.set([p.x, p.y, p.z], i * 3); const v = 0.8 + Math.random() * power * 0.9; const th = Math.random() * 6.28; const z = Math.random() * 2 - 1; const q = Math.sqrt(1 - z * z); this.vel.set([Math.cos(th) * q * v, z * v, Math.sin(th) * q * v], i * 3); this.life[i] = 0.7 + Math.random() * 0.6; } }
  /** s: flight 0..1 · ray: pointer ray · push: pointer speed */
  update(dt, s, flying, ray, push) {
    const { pos, vel, home, dir, len, life } = this; const o = ray.origin; const d = ray.direction; const c = this.center; const damp = Math.exp(-1.5 * dt); const T = this.aT.array; const P = this.aP.array; const R2 = 0.42 * 0.42;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3;
      if (i < this.free) { if (life[i] <= 0) { this.aK.array[i * 2 + 1] = 0; continue; } life[i] -= dt * 0.75; const f = Math.exp(-1.7 * dt); for (let k = 0; k < 3; k++) { vel[j + k] *= f; pos[j + k] += vel[j + k] * dt; T[j + k] = vel[j + k] * 0.024; P[j + k] = pos[j + k]; } this.aK.array[i * 2 + 1] = Math.max(0, life[i]) * 1.35; continue; }
      if (flying && s < 0.02) { P[j + 1] = -99; T[j] = T[j + 1] = T[j + 2] = 0; continue; } if (flying) { const l = len[i] * (1 + (1 - s) * 7); pos[j] = c.x + (home[j] - c.x) * s; pos[j + 1] = c.y + (home[j + 1] - c.y) * s; pos[j + 2] = c.z + (home[j + 2] - c.z) * s; T[j] = dir[j] * l; T[j + 1] = dir[j + 1] * l; T[j + 2] = dir[j + 2] * l; }
      else {
        const ox = pos[j] - o.x; const oy = pos[j + 1] - o.y; const oz = pos[j + 2] - o.z; const t = ox * d.x + oy * d.y + oz * d.z; const px = ox - d.x * t; const py = oy - d.y * t; const pz = oz - d.z * t; const q = px * px + py * py + pz * pz;
        if (t > 0 && q < R2 && push > 0.002) { const f = ((1 - q / R2) * Math.min(push, 1) * 62 * dt) / (Math.sqrt(q) + 0.05); vel[j] += px * f; vel[j + 1] += py * f; vel[j + 2] += pz * f; }
        for (let k = 0; k < 3; k++) { vel[j + k] = (vel[j + k] + (home[j + k] - pos[j + k]) * 1.1 * dt) * damp; pos[j + k] += vel[j + k] * dt; T[j + k] += (dir[j + k] * len[i] + vel[j + k] * 0.03 - T[j + k]) * Math.min(1, dt * 9); }
      }
      P[j] = pos[j]; P[j + 1] = pos[j + 1]; P[j + 2] = pos[j + 2];
    }
    this.aP.needsUpdate = this.aT.needsUpdate = this.aK.needsUpdate = true;
  }
}

export function makeDust(count, flow) {
  const r = rng(5); const p = new Float32Array(count * 3); const k = new Float32Array(count); for (let i = 0; i < count; i++) { p.set([r.range(-6, 7), r.range(0.1, 7.5), r.range(-2.8, 11)], i * 3); k[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
  const u = { uT: { value: 0 }, tFlow: flow.tex, uH: { value: 800 }, uI: { value: 0.4 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float aK; uniform float uT, uH; uniform sampler2D tFlow; varying float vA; void main(){ vec3 p = position + vec3(sin(uT * .11 + aK * 40.), sin(uT * .07 + aK * 90.), cos(uT * .09 + aK * 70.)) * .16; vec4 v = viewMatrix * vec4(p, 1.); vec4 c = projectionMatrix * v; vec2 f = texture2D(tFlow, c.xy / c.w * .5 + .5).xy; c.xy += f * .09 * c.w * (.4 + aK); gl_Position = c; float s = (.004 + aK * aK * .008) * projectionMatrix[1][1] * uH * .5 / max(-v.z, .1); gl_PointSize = max(s, 1.); vA = min(s, 1.) * smoothstep(.2, 1., -v.z) * (.4 + .6 * aK); }`,
    fragmentShader: 'varying float vA; uniform float uI; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .66, .4) * (1. - smoothstep(.2, 1., d)) * vA * uI, 1.); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}

/** sunlight falling through the window */
export function makeShaft() {
  const g = new THREE.BufferGeometry(); const w = 3.4; const a = [-5.8, 7.2, -3.1]; const dx = 4.6; const dy = -7.4; const dz = 6.6; const P = []; const U = []; const I = [];
  for (let i = 0; i < 9; i++) { const o = (i / 8) * w; const k = P.length / 3; P.push(a[0] + o, a[1], a[2], a[0] + o, a[1] - 4.2, a[2], a[0] + o + dx, a[1] + dy, a[2] + dz, a[0] + o + dx, a[1] - 4.2 + dy, a[2] + dz); U.push(0, 0, 1, 0, 0, 1, 1, 1); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { tN: { value: grunge }, uT: { value: 0 }, uI: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; varying vec3 vW; varying float vZ; void main(){ vUv = uv; vW = position; vec4 p = viewMatrix * vec4(position, 1.); vZ = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D tN; uniform float uT, uI; varying vec2 vUv; varying vec3 vW; varying float vZ; void main(){ float e = smoothstep(0., .16, vUv.x) * (1. - smoothstep(.84, 1., vUv.x)) * (1. - smoothstep(.45, .5, vUv.x) * (1. - smoothstep(.5, .55, vUv.x))); float n = texture2D(tN, vW.xy * .09 + uT * .004).a; gl_FragColor = vec4(vec3(1., .42, .13) * e * pow(1. - vUv.y, 1.6) * (.35 + n) * .035 * uI * smoothstep(-.1, .5, vW.y) * smoothstep(.4, 3., vZ), 1.); }' });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 5; return s;
}
