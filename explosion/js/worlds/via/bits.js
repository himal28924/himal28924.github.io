// Small shared helpers for the VIA world.
import * as THREE from 'three';
import { v3, cyl } from '../../wkit.js';

/** a dark outline that also works on instanced meshes */
export const ink = (w = 0.018, color = 0x1b2230) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new THREE.Color(color) } },
  vertexShader: 'uniform float w; void main(){ vec4 p = vec4(position + normalize(normal) * w, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; }',
  fragmentShader: 'uniform vec3 c;\nvoid main(){\n gl_FragColor = vec4(c, 1.);\n #include <colorspace_fragment>\n}' });

/** something with weight: follows `to` and overshoots a little */
export function spring(x = 0, k = 170, c = 15) { return { x, v: 0, to: x, step(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; return this.x; } }; }

/** a round bar between two points, for a Batch */
export function bar(b, p, q, r, c, seg = 6) { const a = v3(...p); const d = v3(...q).sub(a); const n = d.length(); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())); a.addScaledVector(d, 0.5); b.add(cyl(r, r, n, seg), { p: a.toArray(), r: [e.x, e.y, e.z], c }); return b; }

/** flat shapes lying on the ground, from [x, z] points */
export function flat(pts, curved) { const l = pts.map(([x, z]) => new THREE.Vector2(x, -z)); const s = new THREE.Shape(curved ? new THREE.SplineCurve([...l, l[0]]).getPoints(l.length * 4) : l); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }
export function blob(r, x, z, rx, rz, n = 9, rough = 0.22) { return flat(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const k = 1 - rough + r() * rough * 2; return [x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k]; }), true); }
/** a path of even width through [x, z] points */
export function ribbon(pts, w, n = 40) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => v3(x, 0, z))); const L = []; const R = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); const t = c.getTangent(i / n); L.push([p.x + t.z * w / 2, p.z - t.x * w / 2]); R.push([p.x - t.z * w / 2, p.z + t.x * w / 2]); } return flat([...L, ...R.reverse()]); }
/** a gable roof: a triangle pulled along z */
export function prism(w, h, d) { return new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }

/** one mesh drawn many times. list: [x, y, z, scale, turn, colour?] */
export function many(geo, mat, list, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, list.length); const o = new THREE.Object3D(); const c = new THREE.Color(); list.forEach(([x, y, z, s, a, col], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, a || 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (col !== undefined) m.setColorAt(i, c.set(col)); }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); return m; }

/** the pointer ray as seen from a group that is only moved, not turned */
const _r = new THREE.Ray(); export const local = (ray, at) => { _r.copy(ray); _r.origin.x -= at[0]; _r.origin.y -= at[1] || 0; _r.origin.z -= at[2]; return _r; };
const _p = new THREE.Plane(); const _h = v3(); const Z = v3(0, 0, 1);
/** where the ray meets the upright plane z = k */
export function onZ(ray, k) { return ray.intersectPlane(_p.set(Z, -k), _h); }
const _s = new THREE.Sphere(); export const hits = (ray, x, y, z, r) => { _s.center.set(x, y, z); _s.radius = r; return ray.intersectsSphere(_s); };
const _b = new THREE.Box3(); export const hitsBox = (ray, a, b) => { _b.min.set(...a); _b.max.set(...b); return ray.intersectsBox(_b); };
