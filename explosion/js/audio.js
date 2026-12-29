// All sound is synthesised. Struck parts ring with a few inharmonic partials, like real metal and glass.
// the room echo and the noise are drawn up while the page loads, so the first sound never stalls a frame
const NOISE = Float32Array.from({ length: 48000 * 4 }, () => Math.random() * 2 - 1); let nb;
const IR = [0, 1].map((c) => { const len = 48000 * 2.6 | 0; const d = new Float32Array(len); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (NOISE[(i + c * 60000) % NOISE.length] - lp) * (0.55 - 0.45 * t); const q = 1 - t; d[i] = lp * q * q * q; } return d; });
let ctx, master, verb, dry, hum, buzz, muted = false;
const last = {};
export function start() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; master.connect(comp).connect(ctx.destination);
  dry = ctx.createGain(); dry.connect(master);
  const len = IR[0].length; const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) ir.copyToChannel(IR[c], c);
  verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; verb.connect(wet).connect(master);
  // the frozen moment: a low, slowly beating hum
  hum = ctx.createGain(); hum.gain.value = 0; hum.connect(master);
  for (const [f, g] of [[41.2, 0.5], [41.7, 0.5], [61.8, 0.18], [82.9, 0.12]]) { const o = ctx.createOscillator(); o.frequency.value = f; const gn = ctx.createGain(); gn.gain.value = g; o.connect(gn).connect(hum); o.start(); }
  const air = noiseSrc(4, true); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.6; const ag = ctx.createGain(); ag.gain.value = 0.05; air.connect(f).connect(ag).connect(hum); air.start();
  // mains buzz near the power supply
  buzz = ctx.createGain(); buzz.gain.value = 0; const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 900; bf.connect(buzz).connect(dry);
  for (const fr of [50, 100.3, 150]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; const g = ctx.createGain(); g.gain.value = 0.3; o.connect(g).connect(bf); o.start(); }
}
function noiseSrc(dur, loop) { if (!nb) { nb = ctx.createBuffer(1, NOISE.length, ctx.sampleRate); nb.copyToChannel(NOISE, 0); } const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; if (!loop) { s.loopStart = Math.random() * 2; s.loopEnd = nb.duration; } return s; }
function env(node, v, a, d, to = [dry, verb], t0 = 0) { const g = ctx.createGain(); const t = ctx.currentTime + t0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); node.connect(g); to.forEach((n) => g.connect(n)); node.start(t); node.stop(t + a + d + 0.05); return t; }
function burst(v, d, type, f0, f1, q = 0.7, t0 = 0) { const s = noiseSrc(d + 0.1); const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; const t = ctx.currentTime + t0; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g); g.connect(dry); g.connect(verb); s.start(t); s.stop(t + d + 0.05); }
function modes(base, set, v, t0 = 0) { for (const [r, g, d] of set) { const o = ctx.createOscillator(); o.frequency.value = base * r * (1 + (Math.random() - 0.5) * 0.012); env(o, v * g, 0.001, d, [dry, verb], t0); } }
const METAL = [[1, 0.5, 0.55], [2.76, 0.34, 0.4], [5.4, 0.2, 0.26], [8.93, 0.1, 0.14]];
const GLASS = [[1, 0.5, 1.5], [2.32, 0.3, 1.1], [4.25, 0.16, 0.7], [6.63, 0.07, 0.4]];
const live = () => ctx && !muted && ctx.state === 'running';
/** kind: metal, heavy, tiny, glass, board, plastic, cable · v 0..1 · size bigger = lower */
export function hit(kind, v = 0.5, size = 0.3, t0 = 0) {
  if (!live()) return; const now = ctx.currentTime; if (!t0 && now - (last[kind] || 0) < 0.045) return; last[kind] = now;
  v = Math.min(1, v); const p = 0.35 / Math.max(0.06, size); const j = 0.85 + Math.random() * 0.35;
  if (kind === 'metal') { modes(520 * Math.pow(p, 0.7) * j, METAL, v * 0.26, t0); burst(v * 0.12, 0.03, 'highpass', 3000, 2000, 0.7, t0); }
  else if (kind === 'heavy') { modes(190 * Math.pow(p, 0.6) * j, [[1, 0.8, 0.3], [2.2, 0.4, 0.22], [4.1, 0.25, 0.16], [7.3, 0.12, 0.1]], v * 0.36, t0); burst(v * 0.25, 0.05, 'lowpass', 900, 200, 0.7, t0); }
  else if (kind === 'tiny') modes(2300 * j, [[1, 0.4, 0.22], [1.9, 0.3, 0.16], [3.1, 0.15, 0.09]], v * 0.17, t0);
  else if (kind === 'glass') modes(1500 * Math.pow(p, 0.5) * j, GLASS, v * 0.2, t0);
  else if (kind === 'cable') burst(v * 0.22, 0.18, 'bandpass', 500, 1400, 1.4, t0);
  else { modes((kind === 'board' ? 640 : 420) * Math.pow(p, 0.5) * j, [[1, 0.6, 0.07], [2.4, 0.3, 0.045], [4.7, 0.14, 0.03]], v * 0.4, t0); burst(v * 0.14, 0.025, 'bandpass', 2200, 1500, 1, t0); }
}
export function boom() {
  if (!ctx) return;
  const o = ctx.createOscillator(); const t = env(o, 1.1, 0.004, 1.5, [dry]); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(26, t + 0.9);
  burst(1.3, 0.09, 'highpass', 5000, 900); burst(1.2, 1.5, 'lowpass', 6500, 90, 0.4); burst(0.5, 0.5, 'bandpass', 1800, 300, 0.6);
  for (let i = 0; i < 16; i++) hit(['metal', 'glass', 'tiny', 'metal', 'heavy'][i % 5], 0.5, 0.15 + Math.random() * 0.7, 0.04 + Math.random() * 0.5);
}
/** time stops: everything is sucked down into the hum */
export function freeze() { if (!ctx) return; const o = ctx.createOscillator(); const t = env(o, 0.5, 0.02, 1.6, [dry, verb]); o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(34, t + 1.3); ramp(hum, 0.34, 1.4); }
export function rewind() { if (!ctx) return; burst(0.5, 1.7, 'bandpass', 200, 4200, 1.2); ramp(hum, 0, 1.2); }
const ramp = (n, v, d) => { if (!n) return; const t = ctx.currentTime; n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(v, t + d); };
export function nearBuzz(v) { if (buzz) buzz.gain.setTargetAtTime(v * 0.16, ctx.currentTime, 0.05); }
export function zap(v = 0.4) { if (live()) for (let i = 0; i < 4; i++) burst(v * Math.random(), 0.03 + Math.random() * 0.05, 'highpass', 6000, 2500, 0.7, i * 0.05 * Math.random() * 2); }
export function click() { if (live()) { burst(0.5, 0.02, 'bandpass', 3200, 2400, 2); modes(900, [[1, 0.5, 0.05], [2.7, 0.3, 0.04]], 0.5); burst(0.3, 0.02, 'bandpass', 1800, 1200, 2, 0.045); } }
export function tick(up) { if (live()) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = up ? 1180 : 520; env(o, 0.07, 0.002, 0.08); } }
export function fixed() { if (live()) [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; env(o, 0.1, 0.004, 0.9, [dry, verb], 0.06 + i * 0.045); }); }
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.03); }
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
/** a guarded "no": two short low notes */
export function denied() { if (live()) [196, 147].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; env(o, 0.2, 0.004, 0.16, [dry, verb], i * 0.09); }); }
const sweep = (a, b, d, v) => { if (!live()) return; const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const t = ctx.currentTime; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.1); o.connect(f).connect(g); g.connect(dry); g.connect(verb); o.start(t); o.stop(t + d + 0.15); };
export function powerDown() { sweep(170, 28, 1.3, 0.13); } export function powerUp() { sweep(34, 170, 1.2, 0.1); }
/** the second try: a deep thump and a clean ring, nothing breaks */
export function shock() { if (!ctx || muted) return; const o = ctx.createOscillator(); const t = env(o, 0.9, 0.004, 1.2, [dry]); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.7); burst(0.6, 0.9, 'lowpass', 3000, 90, 0.4); [261.6, 392, 523.3, 784].forEach((f, i) => { const q = ctx.createOscillator(); q.frequency.value = f; env(q, 0.13, 0.01, 2.6, [dry, verb], 0.03 * i); }); }
export function calm(v) { ramp(hum, v ? 0.34 : 0, 0.8); }
