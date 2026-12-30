// Film look: HDR render, soft-edged smoke pass, lens blur with real bokeh, bloom, grain, vignette.
import * as THREE from 'three';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const v = (x) => ({ value: x });
export class Post {
  constructor(renderer, o) {
    this.r = renderer; this.o = o; this.levels = 5; const h = { type: THREE.HalfFloatType, depthBuffer: false };
    this.sets = []; this.level = 0; this.make = () => { const rt = () => new THREE.WebGLRenderTarget(4, 4, h); const t = { main: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: o.samples }), smoke: rt(), sharp: rt(), blur: rt(), raw: rt(), mips: Array.from({ length: this.levels }, rt), ups: Array.from({ length: this.levels - 1 }, rt) }; t.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); return t; };
    this.nf = new THREE.Vector2(0.05, 60); const res = v(new THREE.Vector2());
    this.mCombine = pass('uniform sampler2D a, b; varying vec2 vUv; void main(){ vec3 c = min(texture2D(a, vUv).rgb, vec3(24.)); vec4 s = texture2D(b, vUv); gl_FragColor = vec4(c * (1. - s.a) + s.rgb, 1.); }', { a: v(null), b: v(null) });
    const coc = 'uniform vec2 nf; uniform float focus, aper, maxB; float vz(float d){ return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); } float coc(float z){ return clamp(abs(1. / focus - 1. / z) * aper, 0., z < focus ? .5 : 1.) * maxB; }';
    this.mDof = pass(`uniform sampler2D c, dep; uniform vec2 res; varying vec2 vUv; ${coc}
      void main(){ float z = vz(texture2D(dep, vUv).x); float cc = coc(z); vec3 col = texture2D(c, vUv).rgb; float tot = 1.; float rad = 0.; float mx = cc; vec2 px = 1. / res;
        for (int i = 0; i < ${o.taps}; i++) { float an = float(i) * 2.39996323; rad = sqrt((float(i) + .6) / float(${o.taps})) * maxB; vec2 uv = vUv + vec2(cos(an), sin(an)) * px * rad; vec3 s = min(texture2D(c, uv).rgb, vec3(9.)); float sz = vz(texture2D(dep, uv).x); float sc = coc(sz); if (sz > z) sc = clamp(sc, 0., cc * 2.); float m = smoothstep(rad - 1., rad + 1., sc); col += mix(col / tot, s, m); mx = max(mx, sc * m); tot += 1.; }
        gl_FragColor = vec4(col / tot, clamp(mx / maxB, 0., 1.)); }`, { c: v(null), dep: v(null), res: v(new THREE.Vector2()), nf: v(this.nf), focus: v(5), aper: v(1), maxB: v(10) });
    this.mSoft = pass('uniform sampler2D a; uniform vec2 px; varying vec2 vUv; void main(){ vec4 c = texture2D(a, vUv); vec2 o = px * (.3 + c.a * 1.5); vec4 s = c * 2.; s += texture2D(a, vUv + o) + texture2D(a, vUv - o) + texture2D(a, vUv + vec2(o.x, -o.y)) + texture2D(a, vUv + vec2(-o.x, o.y)); s += texture2D(a, vUv + vec2(o.x * 1.4, 0.)) + texture2D(a, vUv - vec2(o.x * 1.4, 0.)) + texture2D(a, vUv + vec2(0., o.y * 1.4)) + texture2D(a, vUv - vec2(0., o.y * 1.4)); gl_FragColor = s / 10.; }', { a: v(null), px: v(new THREE.Vector2()) });
    this.mDown = pass('uniform sampler2D a; uniform vec2 px; uniform float k; varying vec2 vUv; void main(){ vec3 s = texture2D(a, vUv).rgb * 4.; s += texture2D(a, vUv + px).rgb + texture2D(a, vUv - px).rgb + texture2D(a, vUv + vec2(px.x, -px.y)).rgb + texture2D(a, vUv + vec2(-px.x, px.y)).rgb; s /= 8.; if (k > 0.) { float l = max(s.r, max(s.g, s.b)); s *= smoothstep(.7, 2.2, l); s = min(s, vec3(14.)); } gl_FragColor = vec4(s, 1.); }', { a: v(null), px: v(new THREE.Vector2()), k: v(0) });
    this.mUp = pass('uniform sampler2D a, b; uniform vec2 px; varying vec2 vUv; void main(){ vec3 s = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { float w = float((2 - abs(x)) * (2 - abs(y))); s += texture2D(a, vUv + vec2(float(x), float(y)) * px).rgb * w; } gl_FragColor = vec4(texture2D(b, vUv).rgb + s / 16. * .95, 1.); }', { a: v(null), b: v(null), px: v(new THREE.Vector2()) });
    this.mFinal = pass(`uniform sampler2D s, d, bl; uniform float uT, expo, bloom, flash, ca, fade, grain, fr; uniform vec4 gr; uniform vec3 hz; uniform vec2 res; uniform vec4 sh; varying vec2 vUv;
      vec3 aces(vec3 c){ c = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * c; vec3 a = c * (c + .0245786) - .000090537; vec3 b = c * (.983729 * c + .4329510) + .238081; c = a / b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * c, 0., 1.); }
      vec3 img(vec2 u){ vec4 b = texture2D(d, u); return mix(texture2D(s, u).rgb, b.rgb, smoothstep(.06, .24, b.a)); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      vec3 tone(vec3 c, float a){ return mix(c, dot(c, vec3(.34, .5, .16)) * gr.rgb, a * gr.a); }
      void main(){ vec2 e = vUv - .5; float r2 = dot(e, e); vec2 o = e * r2 * ca; vec2 U = vUv; float ice = 0.; if (fr > .003) { float rim = max(abs(e.x), abs(e.y) * .95) * 2. * (.72 + .3 * fr); ice = smoothstep(.6, 1.2, rim + (vn(vUv * vec2(res.x / res.y, 1.) * 3.) - .5) * .2) * fr; } float wv = 0.; if (sh.w > .001) { vec2 q = (vUv - sh.xy) * vec2(res.x / res.y, 1.); float l = length(q) + 1e-4; wv = exp(-pow((l - sh.z) * 11., 2.)) * sh.w; U -= (q / l) * vec2(res.y / res.x, 1.) * wv * .07; o += (q / l) * wv * .012; } ${o.plain ? 'vec3 c = img(U); float ab = max(smoothstep(.12, .4, r2), min(1., wv * 2.)); c.r = mix(c.r, texture2D(d, U + o).r, ab); c.b = mix(c.b, texture2D(d, U - o).b, ab);' : 'vec3 c = vec3(img(U + o).r, img(U).g, img(U - o).b);'} float far = smoothstep(.06, .4, texture2D(d, U).a); c = tone(c, mix(.45, 1., far)); c += hz * far * (.25 + .75 * vUv.y); c *= 1. + wv * .5; if (fr > .003) { float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(l * .82, l * .98, l * 1.22), fr * .42); c = mix(c, vec3(.2, .26, .33) * (.9 + .2 * h(floor(vUv * res * .5))), ice * .5); } c += tone(texture2D(bl, vUv).rgb, .8) * bloom; c *= expo * (1. - r2 * 1.05); c += vec3(1., .74, .45) * flash * exp(-r2 * 2.2);
        c = aces(c); c = pow(c, vec3(1. / 2.2)); float g = h(floor(vUv * res) + fract(uT) * 91.7) - .5; c += g * grain * (1.1 - dot(c, vec3(.33))); c = mix(c, vec3(.012, .009, .008), fade); gl_FragColor = vec4(c, 1.); }`, { s: v(null), d: v(null), bl: v(null), uT: v(0), expo: v(1), bloom: v(0.09), flash: v(0), ca: v(0.012), fade: v(0), fr: v(0), gr: v(new THREE.Vector4(1, 1, 1, 0)), hz: v(new THREE.Vector3()), grain: v(0.05), res, sh: v(new THREE.Vector4(0.5, 0.5, 0, 0)) });
    this.probe = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); // stands in for the real buffers when something is compiled or sent to the graphics card ahead of time
    this.scene = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mCombine); this.q.frustumCulled = false; this.scene.add(this.q); this.cam = new THREE.Camera(); this.clear = new THREE.Color(0, 0, 0);
  }
  warm() { // compile every pass for the kind of target it will draw to
    const s = new THREE.Scene(); for (const k of ['mCombine', 'mDof', 'mSoft', 'mDown', 'mUp']) s.add(new THREE.Mesh(this.q.geometry, this[k])); this.r.setRenderTarget(this.probe); const a = this.r.compileAsync(s, this.cam); this.r.setRenderTarget(null);
    const f = new THREE.Scene(); f.add(new THREE.Mesh(this.q.geometry, this.mFinal)); return Promise.all([a, this.r.compileAsync(f, this.cam)]);
  }
  /** one full set of buffers per resolution step, all made ahead of time, so changing step never allocates anything mid-flight */
  size(w, h, steps) {
    this.steps = steps; this.mFinal.uniforms.res.value.set(w, h);
    steps.forEach((k, i) => { const t = this.sets[i] || (this.sets[i] = this.make()); const W = t.w = Math.round(w * k); const H = t.h = Math.round(h * k); t.main.setSize(W, H); t.sharp.setSize(W, H); t.smoke.setSize(W * this.o.smoke | 0, H * this.o.smoke | 0); t.blur.setSize(W / 2 | 0, H / 2 | 0); t.raw.setSize(W / 2 | 0, H / 2 | 0); let a = W / 2 | 0; let b = H / 2 | 0; t.mips.forEach((m, j) => { m.setSize(Math.max(a, 2), Math.max(b, 2)); if (j < this.levels - 1) t.ups[j].setSize(Math.max(a, 2), Math.max(b, 2)); a = a / 2 | 0; b = b / 2 | 0; }); }); this.use(Math.min(this.level, steps.length - 1));
  }
  /** makes the buffers of one step on the graphics card */
  alloc(i) { const t = this.sets[i]; for (const k of [t.main, t.smoke, t.sharp, t.blur, t.raw, ...t.mips, ...t.ups]) this.r.initRenderTarget(k); }
  use(i) { this.level = i; const t = this.sets[i]; Object.assign(this, t); this.mDof.uniforms.res.value.set(t.w / 2, t.h / 2); this.mDof.uniforms.maxB.value = Math.min(t.w, t.h) / 2 * 0.031; return t; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, cam, smoke) {
    const r = this.r; this.nf.set(cam.near, cam.far); r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    smoke.u.tDepth.value = this.main.depthTexture; smoke.u.uRes.value.set(this.smoke.width, this.smoke.height); smoke.u.uNF.value.copy(this.nf); r.setRenderTarget(this.smoke); r.setClearColor(0x000000, 0); r.clear(); if (smoke.u.uA.value > 0.01) r.render(smoke.scene, cam); r.setClearColor(0x000000, 1);
    let u = this.mCombine.uniforms; u.a.value = this.main.texture; u.b.value = this.smoke.texture; this.draw(this.mCombine, this.sharp);
    u = this.mDof.uniforms; u.c.value = this.sharp.texture; u.dep.value = this.main.depthTexture; this.draw(this.mDof, this.raw); u = this.mSoft.uniforms; u.a.value = this.raw.texture; u.px.value.set(1 / this.raw.width, 1 / this.raw.height); this.draw(this.mSoft, this.blur);
    u = this.mDown.uniforms; let src = this.blur; this.mips.forEach((m, i) => { u.a.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.k.value = i ? 0 : 1; this.draw(this.mDown, m); src = m; });
    u = this.mUp.uniforms; for (let i = this.levels - 2; i >= 0; i--) { u.a.value = src.texture; u.b.value = this.mips[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.draw(this.mUp, this.ups[i]); src = this.ups[i]; }
    u = this.mFinal.uniforms; u.s.value = this.sharp.texture; u.d.value = this.blur.texture; u.bl.value = src.texture; this.draw(this.mFinal, null);
  }
}
