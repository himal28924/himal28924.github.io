// The small collectible figure, loaded from the baked file.
import * as THREE from 'three';
import { mat } from './kit.js';

/** reads figure.bin (see tools/bake-figure.mjs) */
export async function loadFigure() {
  const r = await fetch(new URL('../figure.bin', import.meta.url)); if (!r.ok) throw new Error('figure'); const b = await r.arrayBuffer(); const h = new DataView(b); let o = 52; const g = new THREE.Group();
  const mats = [mat({ color: 0xffffff, roughness: 0.46 }, [3, 0.12, 0.0002, 0]), mat({ color: 0xffffff, roughness: 0.42 }, [3, 0.2, 0.0004, 0]), mat({ color: 0xffffff, roughness: 0.4 }, [2.4, 0.4, 0.0012, 0.02]), mat({ color: 0xffffff, roughness: 0.78 }, [4, 0.2, 0.001, 0]), mat({ color: 0xffffff, roughness: 0.12 }, [3, 0.05, 0.0001, 0]), mat({ color: 0xffffff, metalness: 1, roughness: 0.26 }, [3, 0.2, 0.0002, 0])];
  for (let k = 0; k < 6; k++) {
    const n = h.getUint32(4 + k * 8, true); const c = h.getUint32(8 + k * 8, true); const q = new THREE.BufferGeometry(); const P = new Int16Array(b, o, n * 4); const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = P[i * 4] / 30000; pos[i * 3 + 1] = P[i * 4 + 1] / 30000 + 1; pos[i * 3 + 2] = P[i * 4 + 2] / 30000; }
    const srgb = new Uint8Array(b, o + n * 12, n * 4); const col = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const v = srgb[(i / 3 | 0) * 4 + (i % 3)] / 255; col[i] = v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + n * 8, n * 4), 4, true)); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); q.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + n * 16, c), 1)); q.computeBoundingSphere(); o += n * 16 + (c + (c % 2)) * 2;
    const m = new THREE.Mesh(q, mats[k]); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
