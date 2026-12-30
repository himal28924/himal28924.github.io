// The Beumer internship, 2023: an invented airport baggage hall. Three stops, then a suitcase that opens into the next world.
import { bursts, lights } from '../wkit.js';
import { luggage } from './beumer/parts.js';
import { hall } from './beumer/hall.js';
import { serial } from './beumer/serial.js';
import { logs } from './beumer/logs.js';
import { modules } from './beumer/modules.js';
import { finale } from './beumer/finale.js';

export const look = { top: 0xf08a24, trousers: 0x26313f, shoes: 0xe9ecef };

export async function create(ctx) {
  const { scene, THREE, player } = ctx; scene.background = new THREE.Color(0x6d88a3); scene.fog = new THREE.Fog(0x7e97ae, 20, 82);
  const { sun } = lights(scene, { sky: 0xb9d2ee, ground: 0x4a4f5c, fill: 1.8, color: 0xffd9a3, power: 2.5, from: [-8, 13, 7], reach: 12 }); sun.shadow.normalBias = 0.09; sun.shadow.bias = -0.002;
  const fx = bursts(scene, 200); const bags = luggage(scene); const c = { ...ctx, fx, bags }; const H = hall(c); const A = serial(c, 6.3, -11, -1.2); const B = logs(c, -6.3, -20.5, 1.2); const M = modules(c, 6.4, -30, -1.2); bags.seal();

  const eye = (T, view) => ({ p: T.S.world(...view.p), l: T.S.world(...view.l), fov: view.fov, shift: view.shift }); let turn = 0;
  const stop = (id, name, T, p, view, say) => { const pos = T.S.flat(...p); const f = T.S.flat(p[2] ?? 0, 0); return { id, name, pos, r: 1.5, ry: Math.atan2(f[0] - pos[0], f[1] - pos[1]), focus: T.S.world(0.3, 1, 0), view: eye(T, view), say, enter() { this.say.status = T.enter(); }, leave: T.leave, hover: T.hover, down: T.down, move: T.move, up: T.up, far: T.far, update: (dt, t) => T.update(dt, t, player) }; };
  /** new buttons and hints for a stop whose job has moved on */
  const recap = (s, part) => { s.say = { ...s.say, status: '', ...part }; ctx.say(s.say, s.id + ++turn); };
  const collect = { how: 'Click the drawers, or drag the sheets out.', actions: [{ label: 'Collect the logs', run: () => B.collect() }] }; const move = { how: 'Drag each block from the old machine into the new one.', actions: [{ label: 'Move the next block', run: () => M.next() }] };
  const stations = [
    stop('serial', 'Serial link', A, [2.95, 1.5], { p: [0.1, 2.75, 8.2], l: [0.1, 1.5, 0], fov: 42, shift: 0.15 }, {
      title: 'Old devices speak their own language', text: 'They weren’t going to learn mine, so I learned theirs. I built a Windows service that talks to external devices over an old serial protocol.', how: 'Drag the amber plug into the port. Pull it out again if you like.', actions: [{ label: 'Plug in or pull out', run: () => A.toggle() }],
      more: { label: 'How I built it', html: '<ul><li>It runs in the background and talks to other companies’ devices, such as monitors.</li><li>It was built for a production automation environment.</li></ul><p>Pulling the cable and stamping the bags are toys I added for this page.</p>' } }),
    stop('logs', 'Log search', B, [2.36, 0.72, 4.3], { p: [0.75, 2.9, 10.7], l: [0.75, 1.85, 0], fov: 45, shift: 0.17 }, {
      title: 'Find the one line that matters', text: 'When something fails, the answer is in a log, in some folder, somewhere. I built a WPF tool that collects the logs, packs them small and finds the error by text or by date.', ...collect,
      more: { label: 'How I built it', html: '<ul><li>It is a Windows desktop program made with WPF.</li><li>Some of the folders were on network drives, so it fetches those too. That’s the far drawer.</li><li>The press stands for the compression.</li></ul><p>The log lines are examples I made up. The screen here is not the real program.</p>' } }),
    stop('modules', 'Old code, new service', M, [3.2, 1.5], { p: [-0.1, 3.3, 8.4], l: [0, 1.5, 0], fov: 44, shift: 0.18 }, {
      title: 'Old code still has work to do', text: 'It would be easy to call it old and walk away. I dug into the legacy Java instead, and turned it into a new service for what customers needed.', ...move,
      more: { label: 'How I built it', html: '<ul><li>I worked on Java enterprise modules in an Agile team. To reuse old code you first have to understand it, so that is where I started.</li><li>The three blocks stand for the code that moved over.</li><li>The suitcases are only there to show that it runs.</li></ul><p>After this I went back to VIA, graduated in August 2024 and joined MagVenture in October 2024.</p>' } })];
  const [, search, last] = stations;
  B.changed = () => recap(search, [collect, { how: 'Click the press, or pull it down.', actions: [{ label: 'Compress them', run: () => B.press() }] }, { how: 'Search by a word or by date, here or on the screen.', actions: [{ label: 'Find “error”', run: () => B.search(0) }, { label: 'Find “timeout”', run: () => B.search(1) }, { label: 'Find 14 March', run: () => B.search(2) }, { label: 'Start over', ghost: true, run: () => B.reset() }] }][B.phase]);
  M.swap = (on) => recap(last, on ? { how: 'The amber suitcase opens the next portal.', actions: [{ label: 'Send a suitcase', run: () => M.next() }, { label: 'Start over', ghost: true, run: () => M.reset() }] } : move);

  const portals = [{ to: 'magventure', next: true, pos: [0, -38.6], ry: 0, label: 'To MagVenture' }, { to: 'via', pos: [-3.9, -3], ry: 0.6, label: 'Back to VIA' }]; const F = finale(c, M, portals[0]);
  const wide = search.view; const close = eye(B, { p: [4.3, 2.05, 9], l: [4.3, 1.72, -0.2], fov: 24, shift: 0.4 }); const home = last.view; const reveal = { p: [0.4, 3, -26.6], l: [0, 1.1, -38.6], fov: 44, shift: 0.3 };
  return {
    sun, exposure: 1.08, walls: H.walls, bounds: [-6.6, -40.6, 7.4, 6.2], stations, portals,
    colliders: [[4.4, -5.5, 13, 14], [-13, 3.6, -7.2, 5.2], [-13, -4.6, -5.2, -1.9], [-6.3, 4.4, -4.4, 14], A.S.ring(1.2, 0, 1.0), A.S.ring(2.0, 0, 0.7), A.S.ring(-1.2, 0, 0.8), A.S.ring(-2.3, 0, 0.8), B.S.ring(0.95, 0, 0.9), B.S.ring(-1, 0, 0.8), B.S.ring(-2.2, 0, 0.8), B.S.ring(3.4, -0.1, 0.65), B.S.ring(4.3, 0, 0.8), B.S.ring(5.2, -0.1, 0.7), M.S.ring(-2.1, 0, 0.8), M.S.ring(-1.1, 0, 0.8), M.S.ring(1, 0, 0.8), M.S.ring(2.1, 0, 0.8), [2.4, -39.2, 7.4, -37.9], [-5.6, -38.7, -2, -37.4], [-6.9, -15, -5.1, -13.4], [-6.6, -28, -4.9, -26.4], [4.7, -25.2, 7.4, -15.6]],
    spawn: { pos: [0.5, 2.6], ry: Math.PI }, camera: { offset: [0, 4.4, 9.6], look: [0, 2.35, -3], fov: 47, limit: [-1.8, -40, 1.8, 12.4] },
    intro: { place: 'Beumer Group, Aarhus · February to June 2023', title: 'Behind the airport, where the bags go', text: 'All in got me here: an internship in the Software Airport team. Real systems, old protocols, legacy code, and I got to work on all of it.', how: 'Walk with the arrow keys or WASD, or click where you want to go. Drag to look around. Space sounds the horn.', more: { label: 'About this hall', html: '<p>I imagined this baggage hall and its flights. It does not show Beumer’s real products or sites, and I did not build the luggage system itself.</p>' } },
    update(dt, t, input) { if (input.pressed.has('Space')) H.honk(); H.update(dt, t, player); F.update(dt, t, player, M.on); search.view = B.reading ? close : wide; last.view = M.on && F.showing ? reveal : home; fx.update(dt); },
    debug: { H, A, B, M, F },
  };
}
