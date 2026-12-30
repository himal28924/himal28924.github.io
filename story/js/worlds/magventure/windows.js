// Stop 4, in the glass meeting room. A whiteboard with a plan for updating Windows on an offline device. It was designed, never shipped, and the board says so.
import * as THREE from 'three';
import * as kit from '../../wkit.js';
import { C, V, PI, Spring, local, onPlane } from './util.js';
const { Batch, box, rbox, cyl } = kit;

const W = 3.9; const H = 2; const PX = 380; const Y = 2.32; const Z = -1.78; // the board: size, drawing detail, middle, how far back
const HAND = "'Segoe Print', 'Bradley Hand', 'Chalkboard SE', 'Comic Sans MS', cursive"; const PEN = '#1d3a52'; const FAINT = '#4f6878';
const BW = 238; const BH = 158; const COL = [30, 314, 598, 882]; const ROW = [112, 336];
// what the box says, where it stands on the board, the line in the caption, and the answer to "what if the power goes now?"
const STEPS = [
  [['Find the', 'package', 'on the USB'], 0, 0, 'First, find the update package on the USB stick.', 'Nothing has changed yet, so look for the package again.'],
  [['Copy it', 'to the device'], 1, 0, 'Copy it to the device, so the stick can come out.', 'Half a copy does not count, so copy it again.'],
  [['Verify', 'the copy'], 2, 0, 'Verify the copy before trusting it.', 'Verifying changes nothing, so do it again.'],
  [['Right version?', 'Approved?'], 3, 0, 'Check that it fits this Windows version and is approved.', 'Nothing is installed yet, so check again.'],
  [['Prepare,', 'don’t install', 'yet'], 3, 1, 'Get everything ready, but install nothing yet.', 'Nothing is installed yet, so prepare it again.'],
  [['Install and', 'restart at a', 'chosen time'], 2, 1, 'Install and restart only when someone chooses to.', 'The hard one. First find out what Windows really installed.'],
  [['Check after', 'the restart'], 1, 1, 'After the restart, check that the update is really there.', 'Run the check again. No proof means no success.'],
];
const LAST = STEPS.length; // the bar at the bottom: an interruption at any step

export function windows({ snd, status, reduce, camera }, G, fx) {
  let at = -1; let cut = false; let hot = false;
  // ---------- the drawing ----------
  const write = (g, s, x, y, size, color, a = 'left', max) => { g.font = `600 ${size}px ${HAND}`; g.fillStyle = color; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  const pen = (g, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; };
  /** a line by hand: it bends a little */
  const line = (g, r, x0, y0, x1, y1) => { const k = 3; g.beginPath(); g.moveTo(x0 + r.range(-k, k), y0 + r.range(-k, k)); g.quadraticCurveTo((x0 + x1) / 2 + r.range(-k, k) * 1.6, (y0 + y1) / 2 + r.range(-k, k) * 1.6, x1 + r.range(-k, k), y1 + r.range(-k, k)); g.stroke(); };
  const frame = (g, r, x, y, w, h) => { line(g, r, x, y, x + w, y); line(g, r, x + w, y, x + w, y + h); line(g, r, x + w, y + h, x, y + h); line(g, r, x, y + h, x, y); };
  const arrow = (g, r, x0, y0, x1, y1) => { line(g, r, x0, y0, x1, y1); const a = Math.atan2(y1 - y0, x1 - x0); for (const s of [-1, 1]) line(g, r, x1, y1, x1 - Math.cos(a + s * 0.6) * 15, y1 - Math.sin(a + s * 0.6) * 15); };
  const note = (g, x, y, w, h, turn, color, lines, size = 25) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(turn); g.fillStyle = 'rgba(20,45,60,.18)'; g.fillRect(-w / 2 + 5, -h / 2 + 7, w, h); g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h); lines.forEach((s, i) => write(g, s, 0, (i - (lines.length - 1) / 2) * size * 1.4, size, '#2b3440', 'center', w - 18)); g.restore(); };
  const board = kit.panel(W, H, PX, (g, w, h) => {
    const r = kit.rng(7); g.fillStyle = '#fbfdfc'; g.fillRect(0, 0, w, h); write(g, 'Windows update, offline device', 30, 52, 42, PEN); write(g, 'how I planned it', w - 30, 52, 32, '#0f7f76', 'right'); pen(g, '#0f7f76', 4); line(g, r, w - 330, 82, w - 36, 80);
    STEPS.forEach(([lines, c, row], i) => {
      const x = COL[c]; const y = ROW[row]; const now = i === at; const done = at > i; if (now || done) { g.fillStyle = now ? '#ffd873' : '#c9f3e8'; g.fillRect(x, y, BW, BH); } const ink = now || done ? PEN : FAINT; pen(g, now ? '#d98a00' : done ? '#0f9f8c' : FAINT, now ? 7 : 4); frame(g, r, x, y, BW, BH);
      lines.forEach((s, k) => write(g, s, x + BW / 2 + 6, y + BH / 2 + 4 + (k - (lines.length - 1) / 2) * 41, 30, ink, 'center', BW - 26)); write(g, String(i + 1), x + 9, y + 20, 25, now ? '#a86400' : ink);
      pen(g, done ? '#0f9f8c' : FAINT, 5); if (row === 0 && c < 3) arrow(g, r, x + BW + 7, y + BH / 2, x + BW + 39, y + BH / 2); else if (row === 0) arrow(g, r, x + BW / 2, y + BH + 9, x + BW / 2, ROW[1] - 10); else arrow(g, r, x - 7, y + BH / 2, x - 39, y + BH / 2);
    });
    const end = at >= LAST; pen(g, end ? '#0f9f8c' : FAINT, 4); g.beginPath(); g.ellipse(COL[0] + BW / 2, ROW[1] + BH / 2, BW / 2 - 4, BH / 2 - 16, 0, 0, 7); if (end) { g.fillStyle = '#c9f3e8'; g.fill(); } g.stroke(); ['Done, only', 'with proof'].forEach((s, k) => write(g, s, COL[0] + BW / 2, ROW[1] + BH / 2 - 18 + k * 40, 29, end ? PEN : FAINT, 'center', BW - 50));
    const on = cut || end; const y = 584; const bw = COL[3] + BW - COL[0]; if (on) { g.fillStyle = '#ffd873'; g.fillRect(COL[0], y, bw, 134); } pen(g, on ? '#d98a00' : FAINT, on ? 7 : 4); g.setLineDash([20, 14]); frame(g, r, COL[0], y, bw, 134); for (const c of COL) arrow(g, r, c + BW / 2 + (c === COL[0] ? 0 : 60), y - 8, c + BW / 2 + (c === COL[0] ? 0 : 60), ROW[1] + BH + 12); g.setLineDash([]);
    write(g, 'Interrupted, at any step?', COL[0] + bw / 2, y + 42, 33, on ? PEN : FAINT, 'center'); write(g, 'Find out what really happened, then carry on from there.', COL[0] + bw / 2, y + 94, 29, on ? PEN : FAINT, 'center', bw - 40);
    note(g, 1176, 128, 270, 158, 0.045, '#ffe27a', ['What if the', 'power goes', 'now?'], 30); note(g, 1184, 322, 262, 150, -0.05, '#a9e8dc', ['Already', 'installed?', 'Then skip it.'], 28); note(g, 1174, 508, 272, 190, 0.03, '#bcd9ff', ['Copied is not', 'installed.', 'Installed is not', 'checked.'], 27);
  }); board.position.set(0, Y, Z); G.add(board);
  const papers = kit.panel(2.7, 0.92, 360, (g, w, h) => { // what lies on the table
    const r = kit.rng(3); const sheet = (x, y, sw, sh, turn, color, draw) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = 'rgba(40,25,10,.22)'; g.fillRect(5, 7, sw, sh); g.fillStyle = color; g.fillRect(0, 0, sw, sh); draw(sw, sh); g.restore(); };
    sheet(40, 34, 270, 262, -0.07, '#ffffff', (sw) => { pen(g, '#c3d5dc', 2); for (let y = 58; y < 250; y += 34) { g.beginPath(); g.moveTo(12, y); g.lineTo(sw - 12, y); g.stroke(); } write(g, 'Test it like this:', 16, 38, 26, PEN); ['stick out halfway', 'plug out halfway', 'wrong version', 'full disk'].forEach((s, i) => { pen(g, PEN, 3); frame(g, r, 18, 66 + i * 45, 20, 20); write(g, s, 52, 78 + i * 45, 24, PEN); }); });
    sheet(372, 26, 330, 250, 0.05, '#fff6d6', (sw, sh) => { pen(g, PEN, 4); frame(g, r, 26, 84, 74, 100); line(g, r, 44, 84, 44, 58); line(g, r, 82, 84, 82, 58); line(g, r, 44, 58, 82, 58); arrow(g, r, 118, 134, 176, 134); frame(g, r, 194, 62, 112, 84); line(g, r, 250, 146, 250, 178); line(g, r, 214, 180, 286, 180); write(g, 'no network', sw / 2, sh - 28, 27, '#0f7f76', 'center'); write(g, 'USB', 63, 134, 22, PEN, 'center'); write(g, '?', 250, 106, 48, '#d98a00', 'center'); });
    sheet(752, 62, 170, 160, -0.12, '#ffe27a', () => { write(g, 'Who picks', 85, 48, 26, PEN, 'center'); write(g, 'the time to', 85, 82, 26, PEN, 'center'); write(g, 'restart?', 85, 116, 26, PEN, 'center'); });
  }, { clear: true }); papers.rotation.x = -PI / 2; papers.position.set(-0.3, 1.006, 0.02); G.add(papers);
  // ---------- what stands there ----------
  const b = new Batch(); b.add(rbox(W + 0.14, H + 0.14, 0.06, 0.03, 1), { p: [0, Y, Z - 0.04], c: C.slate }).add(box(W * 0.6, 0.04, 0.13), { p: [0, Y - H / 2 - 0.07, Z + 0.06], c: C.pale }); for (const s of [-1, 1]) b.add(box(0.07, Y - H / 2, 0.07), { p: [s * 1.6, (Y - H / 2) / 2, Z - 0.05], c: C.slate });
  for (const [x, c] of [[-0.8, C.ink], [-0.55, 0x0f9f8c], [-0.3, C.amber]]) b.add(cyl(0.02, 0.02, 0.18, 8), { p: [x, Y - H / 2 - 0.03, Z + 0.07], r: [0, 0, PI / 2], c }); b.add(rbox(0.2, 0.06, 0.09, 0.02, 1), { p: [0.4, Y - H / 2 - 0.02, Z + 0.07], c: C.deep });
  b.add(cyl(0.014, 0.014, 0.3, 6), { p: [0.02, 1.02, 0.36], r: [0, 0.6, PI / 2], c: C.amber }).add(cyl(0.06, 0.05, 0.13, 14), { p: [1.15, 1.065, -0.25], c: C.white }).add(cyl(0.05, 0.05, 0.01, 14), { p: [1.15, 1.128, -0.25], c: 0x5b3a26 }).add(rbox(0.2, 0.05, 0.09, 0.015, 1), { p: [1.02, 1.03, 0.3], r: [0, 0.5, 0], c: 0x18b5a3 }).add(box(0.08, 0.03, 0.06), { p: [1.15, 1.03, 0.23], r: [0, 0.5, 0], c: 0xc9d6d8 }); G.add(b.build());
  const magnet = new Batch().add(rbox(0.17, 0.14, 0.06, 0.02, 1), { c: 0x18b5a3 }).add(box(0.175, 0.03, 0.065), { c: C.white }).build(); G.add(magnet); // the update package, moved along the plan
  // ---------- behaviour ----------
  const spot = (i) => { const [px, py] = i < 0 ? [560, 88] : i >= LAST ? [COL[0] + 46, 584] : [COL[STEPS[i][1]] + BW - 14, ROW[STEPS[i][2]] + 4]; return [px / PX - W / 2, Y + H / 2 - py / PX]; }; const first = spot(-1); const mx = new Spring(first[0], 110, 13); const my = new Spring(first[1], 110, 13); const a = V(); const face = V(0, 0, 1); const mid = V(0, Y, Z);
  function show(i) { at = i; [mx.to, my.to] = spot(i); board.redraw(); }
  function next() { cut = false; show(at >= LAST ? 0 : at + 1); snd.key(at); if (at < LAST) status(`Step ${at + 1} of ${LAST}. ${STEPS[at][3]}`); else { snd.arrive(); fx.emit(a.set(mx.to, my.to, Z + 0.15).add(G.position), C.teal, 18, 2); status('That’s the plan. If it stops halfway, find out what really happened, then carry on.'); } }
  function power() { if (at < 0 || at >= LAST) at = 0; cut = true; show(at); snd.powerDown(); status(`Power gone in step ${at + 1}. ${STEPS[at][4]}`); }
  function again() { cut = false; show(-1); snd.rewind(); status('From the top.'); }
  const hit = (input) => !!onPlane(local(input, G), face, mid, a) && Math.abs(a.x) < W / 2 && Math.abs(a.y - Y) < H / 2;
  return {
    id: 'windows', name: 'Windows plan', r: 1.2, ry: 2.4, say: { title: 'Windows updates, no network? I drew a plan.', text: 'How do you update Windows on a clinical device that is offline? I dug in and designed a way. It’s a plan, not something we shipped.', how: 'Click the board to walk through it, then try a power cut.', actions: [{ label: 'Next step', run: next }, { label: 'Cut the power', ghost: true, run: power }, { label: 'Start again', ghost: true, run: again }], more: { label: 'How I thought about it', html: '<ul><li>The update service at the stop before this one is built. This Windows part is an investigation and a design.</li><li>A person chooses when the device restarts.</li><li>An update only counts after a check once the device has restarted.</li></ul>' } },
    leave() { hot = false; }, hover(input) { hot = hit(input); return hot; }, down(input) { if (!hit(input)) return false; next(); return true; }, far: { hit, run: next },
    update(dt, t, active, input) { if (active && input.pressed.has('Space')) next(); magnet.position.set(mx.step(dt), my.step(dt), Z + 0.05); magnet.rotation.z = reduce ? 0 : mx.v * -0.05; magnet.scale.setScalar(hot ? 1.2 : 1); papers.visible = camera.position.distanceTo(G.position) < 13; },
  };
}
