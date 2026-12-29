// The flight through a portal: one full-screen picture. A jagged hole opens where the portal is, a tunnel
// in the old world's colours turns into the new one's, then the hole opens again onto the new world.
import * as THREE from 'three';

const KIND = { nepal: 0, via: 1, beumer: 2, magventure: 3 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

const FS = `
uniform float uIn, uOut, uT, uMix, uKind, uAsp; uniform vec2 uAt; uniform vec3 a0, a1, b0, b1; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
// how far a hole with shard-like edges has opened at this pixel
float hole(vec2 p, float r, float k){ float an = atan(p.y, p.x); float w = (an + 3.14159265) * 2.8647889; float seg = mod(floor(w), 18.); float j = h(vec2(seg, k)); float f = fract(w); float spike = mix(.72, 1.22, j) * (1. - .3 * abs(f - .5) * 2.); return length(p) / max(r * spike, 1e-4); }
void main(){
  vec2 q = vUv - .5; q.x *= uAsp; vec2 c = vUv - uAt; c.x *= uAsp;
  float inn = hole(c, uIn, 3.); float outt = uOut > 0. ? hole(q, uOut, 7.) : 99.;
  if (inn > 1. || outt < 1.) { gl_FragColor = vec4(0.); // a bright rim on the edge of the hole
    float e = inn > 1. ? inn - 1. : 1. - outt; float g = smoothstep(.09, 0., e) * (inn > 1. ? step(.001, uIn) : 1.); vec3 rc = mix(a0, b0, uMix); gl_FragColor = vec4(rc * 1.4 * g, g * .9); return; }
  float r = length(q) + 1e-3; // drawn in flat bands, with streaks redrawn 7 times a second
  float z = .55 / r + uT * 3.4; float tu = .25 * sin(z * .35); float tw = atan(q.y, q.x) + tu; vec2 d = vec2(cos(tw), sin(tw)); // d instead of the angle: no seam
  vec3 ca = mix(a1, a0, .35); vec3 cb = mix(b1, b0, .35);
  float m = smoothstep(.35, .65, uMix + (n(d * 1.6 + z * vec2(.7, .4)) - .5) * .5); vec3 bg = mix(ca, cb, m); vec3 hi = mix(a0, b0, m);
  // shards rushing past
  vec2 g = vec2((tw + 6.2831853) * 3.8197186, z * .85); vec2 cell = floor(g); cell.x = mod(cell.x, 24.); vec2 f = fract(g) - .5; float s = h(cell); float shard = smoothstep(.46, .4, abs(f.x) * (1.1 + s) + abs(f.y + f.x * (s - .5)) * .9) * step(.52, s);
  vec3 col = bg * (.75 + .5 * n(d * 3. + z * vec2(1.3, .5))); col = mix(col, hi * (.5 + .9 * h(cell + 4.)), shard * .85);
  float k = uKind;
  if (k < .5) { col += vec3(1., .45, .1) * pow(n(d * 5. + z * vec2(.4, .3)), 5.) * 2.2; }                                          // embers
  else if (k < 1.5) { float sn = smoothstep(.93, 1., h(vec2(mod(floor((tw + 6.2831853) * 22.282), 140.), floor(z * 7.)))); col += vec3(sn) * .9; }                   // snow
  else if (k < 2.5) { float st = step(.5, fract(z * .9 + tw * .6366198)); col = mix(col, mix(vec3(.07), vec3(1., .7, .1), st), smoothstep(.3, .75, r) * .55 * m); } // hazard stripes
  else { float ring = pow(.5 + .5 * sin(z * 5. - uT * 9.), 14.); col += hi * ring * 1.1 * m; }                                     // magnetic pulses
  float lum = max(col.r, max(col.g, col.b)) + 1e-3; col *= mix(1., (floor(lum * 5. + .5) / 5. + .04) / lum, .85); float an2 = (atan(q.y, q.x) / 6.2831853 + .5) * 150.; vec2 li = vec2(mod(floor(an2), 150.), floor(uT * 7.)); float lh = h(li); float ln = step(abs(fract(an2) - .5), smoothstep(.1 + .25 * h(li + 5.), .9, r) * .6) * step(.76, lh); col = mix(col, lh > .95 ? ca * .3 : vec3(1.), ln * .62);
  col = mix(col, hi * 1.1 + .1, step(r, .16 + .015 * sin(uT * 30.))); col = mix(col, vec3(1.), step(r, .11 + .012 * sin(uT * 37.))); // the light at the far end
  float rim = smoothstep(.08, 0., 1. - inn) + (uOut > 0. ? smoothstep(.12, 0., outt - 1.) : 0.); col = mix(col, min(hi * 1.25 + .12, vec3(1.)), clamp(rim, 0., 1.));
  gl_FragColor = vec4(col, 1.);
}`;

export class Flight {
  constructor(reduce) {
    const v = (value) => ({ value }); this.reduce = reduce; this.on = false; this.covers = false; this.kick = 0; this.u = { uIn: v(0), uOut: v(0), uT: v(0), uMix: v(0), uKind: v(0), uAsp: v(1), uAt: v(new THREE.Vector2(0.5, 0.5)), a0: v(new THREE.Color()), a1: v(new THREE.Color()), b0: v(new THREE.Color()), b1: v(new THREE.Color()) };
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.scene.add(q); this.st = ''; this.t = 0; this.done = null;
  }
  colours(o) { this.u.a0.value.set(o.from[0]).convertLinearToSRGB(); this.u.a1.value.set(o.from[1]).convertLinearToSRGB(); this.u.b0.value.set(o.to[0]).convertLinearToSRGB(); this.u.b1.value.set(o.to[1]).convertLinearToSRGB(); this.u.uKind.value = KIND[o.kind] || 0; }
  /** opens the hole; resolves when the tunnel fills the screen and has been seen for a moment */
  start(o) { this.colours(o); this.u.uAt.value.set(...o.at); this.u.uIn.value = 0; this.u.uOut.value = 0; this.u.uMix.value = 0; this.on = true; this.covers = false; this.st = 'in'; this.t = 0; return new Promise((r) => { this.done = r; }); }
  fill(tint, kind) { this.colours({ from: tint, to: tint, kind }); this.u.uIn.value = 9; this.u.uOut.value = 0; this.u.uMix.value = 1; this.on = this.covers = true; this.st = 'fly'; this.t = 9; }
  /** opens the far end onto the new world */
  open() { this.st = 'out'; this.t = 0; this.covers = false; return new Promise((r) => { this.done = r; }); }
  end() { const d = this.done; this.done = null; if (d) d(); }
  update(dt) {
    if (!this.on) { this.kick *= Math.exp(-dt * 6); return; } this.t += dt; const u = this.u; u.uT.value += dt * (this.reduce ? 0.15 : 1); const q = this.reduce ? 0.35 : 1;
    if (this.st === 'in') { const k = clamp(this.t / (0.75 * q)); u.uIn.value = 0.12 * smooth(k * 3) + 3.4 * Math.pow(k, 3); this.kick = this.reduce ? 0 : 14 * k * k; if (k >= 1) { this.covers = true; this.st = 'fly'; this.t = 0; } }
    if (this.st === 'fly') { u.uMix.value = Math.max(u.uMix.value, clamp(this.t / (0.75 * q))); if (this.t > 0.85 * q) this.end(); }
    if (this.st === 'out') { const k = clamp(this.t / (0.8 * q)); u.uMix.value = 1; u.uOut.value = 0.05 + 3.4 * Math.pow(k, 2.4); this.kick = this.reduce ? 0 : 12 * (1 - smooth(k)); if (k >= 1) { this.on = false; this.st = ''; this.kick = 0; this.end(); } }
  }
  render(r) { const s = r.domElement; this.u.uAsp.value = s.width / Math.max(1, s.height); r.render(this.scene, this.cam); }
}
