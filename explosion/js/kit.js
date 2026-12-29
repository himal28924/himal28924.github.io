// Shared building blocks: seeded random, procedural wear textures, PBR materials,
// a part builder that merges geometry per material, and bendable sheet metal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

// ---------- tileable noise ----------
function tileNoise(size, cells, rand) {
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells; const y0 = Math.floor(fy); let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
    const ya = (y0 % cells) * cells; const yb = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells; const x0 = Math.floor(fx); let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
      const xa = x0 % cells; const xb = (x0 + 1) % cells;
      const top = g[ya + xa] + (g[ya + xb] - g[ya + xa]) * tx;
      const bot = g[yb + xa] + (g[yb + xb] - g[yb + xa]) * tx;
      out[y * size + x] = top + (bot - top) * ty;
    }
  }
  return out;
}
function fbm(size, start, octaves, rand) {
  const out = new Float32Array(size * size);
  let amp = 0.5; let total = 0; let cells = start;
  for (let o = 0; o < octaves; o++) {
    const n = tileNoise(size, cells, rand);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    total += amp; amp *= 0.5; cells *= 2;
  }
  let lo = 1; let hi = 0;
  for (let i = 0; i < out.length; i++) { out[i] /= total; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
export function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

/** R: cloudy grime, G: scratches, B: fine grain, A: big billows (smoke) */
function makeGrunge(size) {
  const r = rng(7);
  const clouds = fbm(size, 4, 6, r);
  const billow = fbm(size, 3, 5, r);
  const [c, g] = canvas(size, size);
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const x = r() * size; const y = r() * size; const a = r() * 6.28; const l = r.range(6, r() < 0.12 ? 190 : 46);
    g.strokeStyle = `rgba(255,255,255,${r.range(0.08, 0.7)})`; g.lineWidth = r.range(0.4, 1.3);
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + r.range(-3, 3), y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    }
  }
  const sc = g.getImageData(0, 0, size, size).data;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = clouds[i] * 255;
    data[i * 4 + 1] = sc[i * 4];
    data[i * 4 + 2] = r() * 255;
    data[i * 4 + 3] = billow[i] * 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export const grunge = makeGrunge(512);

// ---------- materials ----------
export const quality = { fast: false };
/** 0 = filmed, 1 = drawn: no grime, and the light falls in flat steps */
export const drawn = { value: 0 };
const CEL = `
  if (uDraw > .003) { vec3 W = vec3(.3, .55, .15); vec3 lit = max(outgoingLight - totalEmissiveRadiance, 0.); vec3 base = diffuseColor.rgb; float L = dot(lit, W) / (dot(base, W) + .03); float a = max(fwidth(L), .004);
    float st = .09 + .27 * smoothstep(.1 - a, .1 + a, L) + .52 * smoothstep(.42 - a, .42 + a, L) + .75 * smoothstep(1.9 - a, 1.9 + a, L); vec3 hue = lit / (base + .06); hue /= dot(hue, W) + .02; vec3 tint = mix(vec3(1.), clamp(hue, .3, 2.2), .45);
    tint = mix(tint * vec3(.82, .86, 1.3), tint, smoothstep(.1, .8, st)); outgoingLight = mix(outgoingLight, base * tint * st + totalEmissiveRadiance, uDraw); }
  #include <opaque_fragment>`;
/** gives a lit material without grime the same drawn light */
export function cel(m) { if (m.userData.cel || m === glassMat) return; m.userData.cel = true; const old = m.onBeforeCompile; const key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { old.call(m, s, r); if (s.fragmentShader.includes('uDraw')) return; s.uniforms.uDraw = drawn; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDraw;').replace('#include <opaque_fragment>', CEL); }; m.customProgramCacheKey = () => 'cel' + key; }
// Every material gets object-space grime, scratches, grain and soot, so nothing is a flat colour.
function patch(shader) {
  const m = this;
  shader.uniforms.tGrunge = { value: grunge };
  shader.uniforms.uDraw = drawn; shader.uniforms.uG = m.userData.g; if (quality.fast) shader.fragmentShader = '#define FAST_GRIME\n' + shader.fragmentShader;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vOP = position; vON = normal;
      #ifdef USE_INSTANCING
        vOP += vec3(float(gl_InstanceID) * .371, float(gl_InstanceID) * .173, float(gl_InstanceID) * .619);
      #endif`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform sampler2D tGrunge; uniform float uDraw; uniform vec4 uG; varying vec3 vOP; varying vec3 vON;
      vec4 triG(float s){
        #ifdef FAST_GRIME
          vec3 a = abs(vON), g = vOP * s; vec2 u = a.x > a.y && a.x > a.z ? g.zy : a.y > a.z ? g.xz : g.xy;
          vec3 dx = dFdx(g), dy = dFdy(g); vec2 ux = a.x > a.y && a.x > a.z ? dx.zy : a.y > a.z ? dx.xz : dx.xy, uy = a.x > a.y && a.x > a.z ? dy.zy : a.y > a.z ? dy.xz : dy.xy;
          return textureGrad(tGrunge, u, ux, uy);
        #endif
        vec3 w = pow(abs(normalize(vON)), vec3(6.)); w /= (w.x + w.y + w.z);
        vec3 p = vOP * s;
        return texture2D(tGrunge, p.zy) * w.x + texture2D(tGrunge, p.xz) * w.y + texture2D(tGrunge, p.xy) * w.z;
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 gr = triG(uG.x); vec4 grBig = triG(uG.x * .23); gr = mix(gr, vec4(.6, 0., .5, .5), uDraw);
      float soot = smoothstep(1.02 - uG.w, 1.3 - uG.w, grBig.r * .75 + gr.r * .45) * (1. - uDraw);
      diffuseColor.rgb *= (.8 + .34 * gr.r) * mix(1., .1, soot);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (gr.r - .5) * uG.y + gr.g * uG.y * .7 + soot * .45, .05, 1.);`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor *= 1. - soot * .75;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float hgt = (gr.b * .35 - gr.g * .8 + gr.r * .9) * uG.z * (1. - uDraw);
        vec3 sp = -vViewPosition;
        vec3 sx = dFdx(sp), sy = dFdy(sp);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        vec3 grad = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2);
        normal = normalize(abs(det) * normal - grad);
      }`)
    .replace('#include <opaque_fragment>', CEL);
}
/** g = [texture scale, roughness variation, bump height, soot 0..1] */
export function mat(opts, g = [0.6, 0.3, 0.002, 0]) {
  const { physical, ...rest } = opts;
  const m = physical ? new THREE.MeshPhysicalMaterial(rest) : new THREE.MeshStandardMaterial(rest);
  m.vertexColors = true;
  m.userData.cel = true; m.userData.g = { value: new THREE.Vector4(...g) };
  m.onBeforeCompile = patch;
  m.customProgramCacheKey = () => 'grunge' + quality.fast;
  return m;
}

export const M = {
  steel: mat({ color: 0xb9b6b0, metalness: 1, roughness: 0.34 }, [0.55, 0.5, 0.0022, 0.42]),
  steelOld: mat({ color: 0xb9b6b0, metalness: 1, roughness: 0.4 }, [0.55, 0.5, 0.0018, 0.1]),
  steelClean: mat({ color: 0xcfccc6, metalness: 1, roughness: 0.2 }, [0.9, 0.4, 0.001, 0.05]),
  alu: mat({ color: 0xd9d8d4, metalness: 1, roughness: 0.38 }, [0.8, 0.45, 0.0016, 0.22]),
  copper: mat({ color: 0xd9793f, metalness: 1, roughness: 0.24 }, [1.2, 0.35, 0.0008, 0.12]),
  gold: mat({ color: 0xe9b04f, metalness: 1, roughness: 0.24 }, [1.2, 0.35, 0.0006, 0.05]),
  chrome: mat({ color: 0xe8e8ea, metalness: 1, roughness: 0.06 }, [0.7, 0.16, 0.0002, 0.02]),
  plastic: mat({ color: 0xffffff, metalness: 0, roughness: 0.5 }, [1.1, 0.35, 0.0016, 0.18]),
  gloss: mat({ color: 0xffffff, metalness: 0, roughness: 0.24, physical: true, clearcoat: 0.6, clearcoatRoughness: 0.25 }, [1.2, 0.3, 0.0008, 0.12]),
  paint: mat({ color: 0xffffff, metalness: 0.05, roughness: 0.52 }, [0.42, 0.4, 0.003, 0.46]),
  rubber: mat({ color: 0xffffff, metalness: 0, roughness: 0.62 }, [1.3, 0.3, 0.001, 0.1]),
  ferrite: mat({ color: 0x24211f, metalness: 0.25, roughness: 0.7 }, [1.4, 0.4, 0.004, 0.1]),
};
export const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x9fb0a6, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.2,
  specularIntensity: 1, ior: 1.7, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 3.4,
});
// clear in the middle, bright where it turns away or catches a light: that is what reads as glass
glassMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
  { float nv = abs(dot(normalize(normal), normalize(vViewPosition))); float fr = pow(1. - nv, 2.2);
    outgoingLight = min(outgoingLight * .8, vec3(1.6)) + vec3(.2, .3, .26) * fr * .5 + vec3(1., .42, .12) * pow(fr, 3.) * .7;
    diffuseColor.a = clamp(.035 + fr * .5 + min(.3, dot(outgoingLight, vec3(.16))), 0., .85); }
  #include <opaque_fragment>`); };

// ---------- part builder ----------
const _m = new THREE.Matrix4(); const _q = new THREE.Quaternion(); const _e = new THREE.Euler();
const _p = new THREE.Vector3(); const _s = new THREE.Vector3(); const _c = new THREE.Color();
export const flatGeo = (g, copy) => (g.index ? g.toNonIndexed() : copy ? g.clone() : g);
function prep(geo, color) {
  let g = flatGeo(geo, true);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.color || color !== undefined) {
    _c.set(color === undefined ? 0xffffff : color);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  g.morphAttributes = {}; g.clearGroups();
  return g;
}
/** joins identical vertices so the GPU shades each one once */
export function weld(g) {
  if (g.index) return g; const names = ['position', 'normal', 'uv', 'color']; const at = names.map((n) => g.attributes[n]); const n = at[0].count; const sizes = at.map((a) => a.itemSize); const mul = [20000, 500, 8000, 250]; const st = 11;
  const q = new Int32Array(n * st); for (let i = 0; i < n; i++) { let o = i * st; for (let a = 0; a < 4; a++) { const arr = at[a].array; for (let k = 0; k < sizes[a]; k++) q[o++] = Math.round(arr[i * sizes[a] + k] * mul[a]); } }
  let cap = 1; while (cap < n * 2) cap *= 2; const table = new Int32Array(cap).fill(-1); const idx = new Uint32Array(n); const keep = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { let h = 17; const o = i * st; for (let k = 0; k < st; k++) h = Math.imul(h ^ q[o + k], 0x5bd1e995) ^ (h >>> 13); h = (h ^ (h >>> 15)) & (cap - 1);
    for (;;) { const e = table[h]; if (e < 0) { table[h] = m; keep[m] = i; idx[i] = m++; break; } const p = keep[e] * st; let same = true; for (let k = 0; k < st; k++) if (q[p + k] !== q[o + k]) { same = false; break; } if (same) { idx[i] = e; break; } h = (h + 1) & (cap - 1); } }
  const out = new THREE.BufferGeometry(); names.forEach((nm, a) => { const s = sizes[a]; const arr = new Float32Array(m * s); for (let i = 0; i < m; i++) for (let k = 0; k < s; k++) arr[i * s + k] = at[a].array[keep[i] * s + k]; out.setAttribute(nm, new THREE.BufferAttribute(arr, s)); });
  out.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(idx) : idx, 1)); return out;
}
export class Part {
  constructor(name, sound = 'metal', density = 1) {
    this.name = name; this.sound = sound; this.density = density; this.lists = new Map(); this.extras = [];
  }
  /** o: p position, r rotation (euler), s scale, c vertex colour */
  add(material, geo, o = {}) {
    const g = prep(geo, o.c);
    _p.set(...(o.p || [0, 0, 0])); _q.setFromEuler(_e.set(...(o.r || [0, 0, 0])));
    if (typeof o.s === 'number') _s.setScalar(o.s); else _s.set(...(o.s || [1, 1, 1]));
    g.applyMatrix4(_m.compose(_p, _q, _s));
    if (!this.lists.has(material)) this.lists.set(material, []);
    this.lists.get(material).push(g);
    return this;
  }
  mesh(obj) { this.extras.push(obj); return this; }
  geos() {
    const out = [];
    for (const [material, list] of this.lists) out.push([material, weld(mergeGeometries(list, false))]);
    return out;
  }
  build() {
    const grp = new THREE.Group(); grp.name = this.name;
    const box = new THREE.Box3();
    for (const [material, g] of this.geos()) {
      const mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true;
      g.computeBoundingBox(); box.union(g.boundingBox); grp.add(mesh);
    }
    for (const e of this.extras) { grp.add(e); box.expandByObject(e); }
    grp.userData = { sound: this.sound, density: this.density, box };
    return grp;
  }
}

// ---------- geometry helpers ----------
export const rbox = (w, h, d, r = 0.02, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r1, r2, h, seg = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open);
/** lathe from [r, y] pairs, creases kept sharp by doubling points */
export function lathe(pts, seg = 28, sharp = true, keep = false) {
  // faces point outwards only when the profile runs upwards, so turn it round when needed
  let up = 0; let mr = 0; let my = 0;
  pts.forEach(([r, y], i) => { mr = Math.max(mr, r); my = Math.max(my, Math.abs(y)); if (i) up += ((r + pts[i - 1][0]) / 2) * (y - pts[i - 1][1]); });
  if (!keep && up < -0.02 * mr * my) pts = pts.slice().reverse();
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);
  if (!sharp) return g;
  const n = flatGeo(g); n.deleteAttribute('normal');
  // smooth around the axis, hard along the profile
  const pos = n.attributes.position; const nor = new Float32Array(pos.count * 3);
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const mid = Math.atan2((a.z + b.z + c.z) / 3, (a.x + b.x + c.x) / 3);
    const nr = f.x * Math.cos(mid) + f.z * Math.sin(mid);
    [a, b, c].forEach((v, k) => {
      const an = Math.hypot(v.x, v.z) < 0.001 ? mid : Math.atan2(v.z, v.x);
      nor[(i + k) * 3] = Math.cos(an) * nr; nor[(i + k) * 3 + 1] = f.y; nor[(i + k) * 3 + 2] = Math.sin(an) * nr;
    });
  }
  n.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return n;
}
export function extrude(shape, depth, bevel = 0.008, curve = 10, bseg = 2) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - bevel * 2, 0.0005), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: bseg, curveSegments: curve,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}
export function poly(pts) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
export function circleHole(x, y, r) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; }
export function wire(points, r = 0.012, seg = 24, rad = 6) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, rad);
}

// ---------- bendable, tearable sheet metal ----------
/** folds the +x side of a flat sheet at x0 by `ang` with bend radius r */
export function fold(p, x0, ang, r) {
  const s = p[0] - x0; if (s <= 0) return p;
  const len = r * ang; const a = Math.min(s, len) / r; const rest = Math.max(0, s - len); const z = p[2];
  // centre of the bend sits at (x0, r)
  const x = x0 + Math.sin(a) * (r - z) + Math.cos(ang) * rest;
  const zz = r - Math.cos(a) * (r - z) + Math.sin(ang) * rest;
  return [x, p[1], zz];
}
export function foldNeg(p, x0, ang, r) { const q = fold([-p[0], p[1], p[2]], -x0, ang, r); return [-q[0], q[1], q[2]]; }

/**
 * o: w,h size · nx,ny cells · t thickness · hole(u,v,i,j) → true to cut a cell
 * deform([x,y,z]) → [x,y,z] · jag edge jitter · tint(u,v) → [r,g,b]
 */
export function sheet(o) {
  const { w, h, nx, ny, t = 0.02 } = o; const rand = rng(o.seed || 1);
  const solid = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && !(o.hole && o.hole((i + 0.5) / nx, (j + 0.5) / ny, i, j));
  const nv = (nx + 1) * (ny + 1);
  const flat = new Float32Array(nv * 2);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i;
    const around = [solid(i, j), solid(i - 1, j), solid(i, j - 1), solid(i - 1, j - 1)].filter(Boolean).length;
    const jag = o.jag && around < 4 && (!o.jagWhere || o.jagWhere(i / nx, j / ny)) ? o.jag : 0;
    flat[k * 2] = (i / nx - 0.5) * w + (rand() - 0.5) * jag; flat[k * 2 + 1] = (j / ny - 0.5) * h + (rand() - 0.5) * jag;
  }
  const def = o.deform || ((p) => p);
  const face = (z, flip) => {
    const pos = new Float32Array(nv * 3); const uv = new Float32Array(nv * 2); const col = new Float32Array(nv * 3); const idx = [];
    for (let k = 0; k < nv; k++) {
      const p = def([flat[k * 2], flat[k * 2 + 1], z]); pos.set(p, k * 3);
      uv[k * 2] = flat[k * 2] / w + 0.5; uv[k * 2 + 1] = flat[k * 2 + 1] / h + 0.5;
      col.set(o.tint ? o.tint(uv[k * 2], uv[k * 2 + 1], z) : [1, 1, 1], k * 3);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (solid(i, j)) {
      const a = j * (nx + 1) + i; const b = a + 1; const c = a + nx + 1; const d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const front = face(t / 2, false); const back = face(-t / 2, true);
  if (o.single) return flatGeo(front);
  const F = front.attributes.position.array; const B = back.attributes.position.array; const C = front.attributes.color.array;
  const wp = []; const wc = [];
  const wall = (a, b) => {
    const push = (arr, k) => { wp.push(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]); wc.push(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]); };
    push(F, a); push(B, a); push(B, b); push(F, a); push(B, b); push(F, b);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (solid(i, j)) {
    const a = j * (nx + 1) + i; const b = a + 1; const c = a + nx + 1; const d = c + 1;
    if (!solid(i, j - 1)) wall(a, b);
    if (!solid(i + 1, j)) wall(b, d);
    if (!solid(i, j + 1)) wall(d, c);
    if (!solid(i - 1, j)) wall(c, a);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((wp.length / 3) * 2), 2));
  wg.computeVertexNormals();
  return mergeGeometries([flatGeo(front), flatGeo(back), wg], false);
}
/** heat colours on steel near a burnt edge: straw, purple, blue, then soot */
export function heatTint(d) {
  const stops = [[0, [0.09, 0.08, 0.08]], [0.18, [0.2, 0.2, 0.27]], [0.32, [0.32, 0.34, 0.5]], [0.45, [0.6, 0.38, 0.4]], [0.6, [0.86, 0.62, 0.34]], [0.8, [1, 0.92, 0.8]], [1, [1, 1, 1]]];
  const x = Math.min(1, Math.max(0, d));
  for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) {
    const [a, ca] = stops[i - 1]; const [b, cb] = stops[i]; const k = (x - a) / (b - a);
    return ca.map((v, n) => v + (cb[n] - v) * k);
  }
  return [1, 1, 1];
}

export function tex(c, srgb = true, repeat = false) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** a printed label / silkscreen drawn on a canvas, floating a hair above the surface */
export function decal(w, h, px, draw, o = {}) {
  const [c, g] = canvas(Math.round(w * px), Math.round(h * px)); draw(g, c.width, c.height);
  const m = new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  const mesh = new THREE.Mesh(o.geo || new THREE.PlaneGeometry(w, h), m);
  mesh.receiveShadow = true;
  if (o.p) mesh.position.set(...o.p); if (o.r) mesh.rotation.set(...o.r);
  return mesh;
}

const ha = new THREE.Vector3(); const hb = new THREE.Vector3(); const hq = new THREE.Quaternion();
/** where the pointer ray meets a plane z = const in an object's own space */
export function localHit(obj, ray, z, out) { hq.copy(obj.quaternion).invert(); ha.copy(ray.origin).sub(obj.position).applyQuaternion(hq); hb.copy(ray.direction).applyQuaternion(hq); return out.copy(ha).addScaledVector(hb, (z - ha.z) / hb.z); }
/** a soft round glow */
let gt; export function glowTex() { if (gt) return gt; const [c, g] = canvas(128, 128); const k = g.createRadialGradient(64, 64, 10, 64, 64, 64); k.addColorStop(0, '#fff'); k.addColorStop(0.45, '#777'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); gt = tex(c); return gt; }
