// How a feather shuttle flies: gravity plus air drag that grows with the square of the speed. No three.js here, so it can be tested in node.
// Court: x across, y up, z along. The net is at z = 0, the visitor plays on +z, the rival on -z. Metres, seconds.
export const COURT = { half: 6.7, single: 2.59, double: 3.05, short: 1.98, long: 0.76, netMid: 1.524, netPost: 1.55 };
export const G = 9.81;
export const VT = 6.8; // a feather shuttle falls no faster than about 6.8 m/s
const K = G / (VT * VT);
export const netTop = (x) => COURT.netMid + (COURT.netPost - COURT.netMid) * Math.min(1, (x / COURT.double) ** 2);

/** moves p by dt under gravity and drag, in small steps */
export function fly(p, v, dt) {
  const n = Math.max(1, Math.ceil(dt * 240)); const h = dt / n;
  for (let i = 0; i < n; i++) {
    const s = Math.hypot(v.x, v.y, v.z); const d = 1 / (1 + K * s * h); // implicit in the drag, so a 300 km/h smash stays stable
    v.x *= d; v.y = (v.y - G * h) * d; v.z *= d; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
  }
}

/** the way ahead: [{ t, x, y, z }] every 1/60 s until it is on the floor. It stops at the net if it does not clear it */
export function predict(p0, v0) {
  const p = { ...p0 }; const v = { ...v0 }; const out = [{ t: 0, ...p }];
  for (let i = 1; i < 360; i++) {
    const z = p.z; fly(p, v, 1 / 60); out.push({ t: i / 60, ...p });
    if (z * p.z < 0 && p.y < netTop(p.x)) { out.net = true; break; } if (p.y <= 0.03) break;
  } return out;
}

/** flies in the vertical plane: how far it gets, and how high it is after `at` metres */
function arc(y0, speed, angle, at) {
  const p = { x: 0, y: y0, z: 0 }; const v = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed, z: 0 }; let h = at <= 0 ? y0 : -1;
  for (let i = 0; i < 1000; i++) { const x = p.x; const y = p.y; fly(p, v, 1 / 120); if (h < 0 && p.x >= at) h = y + (p.y - y) * (at - x) / (p.x - x || 1); if (p.y <= 0.03) return { x: x + (p.x - x) * Math.min(1, (y - 0.03) / (y - p.y || 1)), h }; } return { x: p.x, h };
}
const search = (lo, hi, low) => { for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (low(m)) lo = m; else hi = m; } return (lo + hi) / 2; };
const DEG = Math.PI / 180;

/** the stroke that sends the shuttle from `a` to the floor at `to` (x, z).
 *  { angle } (degrees): finds the speed. { speed }: finds the flattest angle, as for a smash. `clear`: how far over the tape it should pass */
export function stroke(a, to, { angle, speed, clear = 0.15 }) {
  let dx = to.x - a.x; let dz = to.z - a.z; let D = Math.hypot(dx, dz); const ux = dx / D; const uz = dz / D; const toNet = Math.abs(a.z / uz); const need = netTop(a.x + ux * toNet) + clear; let s = speed; let th;
  if (speed) { // land it as short as the net allows
    for (let i = 0; i < 30; i++) { th = search(-50 * DEG, 25 * DEG, (q) => arc(a.y, s, q, toNet).x < D); if (arc(a.y, s, th, toNet).h >= need) break; D += 0.25; }
  } else { for (let q = angle; q < 84; q += 2) { th = q * DEG; s = search(2, 125, (k) => arc(a.y, k, th, toNet).x < D); if (arc(a.y, s, th, toNet).h >= need) break; } }
  const c = Math.cos(th) * s; return { x: ux * c, y: Math.sin(th) * s, z: uz * c, speed: s, angle: th / DEG };
}
