// The Beumer internship, 2023: an invented automation hall. Three stops, then a parcel that opens into the next world.
import { bursts, lights } from '../wkit.js';
import { hall } from './beumer/hall.js';
import { serial } from './beumer/serial.js';
import { logs } from './beumer/logs.js';
import { modules } from './beumer/modules.js';
import { finale } from './beumer/finale.js';

export const look = { top: 0xf08a24, trousers: 0x26313f, shoes: 0xe9ecef };

export async function create(ctx) {
  const { scene, THREE, player, reduce } = ctx; scene.background = new THREE.Color(0x6d88a3); scene.fog = new THREE.Fog(0x7e97ae, 20, 82);
  const { sun } = lights(scene, { sky: 0xb9d2ee, ground: 0x4a4f5c, fill: 1.8, color: 0xffd9a3, power: 2.5, from: [-8, 13, 7], reach: 12 }); sun.shadow.normalBias = 0.09; sun.shadow.bias = -0.002;
  const fx = bursts(scene, 200); const c = { ...ctx, fx, reduce }; const H = hall(c); const A = serial(c, 6.3, -11, -1.2); const B = logs(c, -6.3, -20.5, 1.2); const M = modules(c, 6.4, -30, -1.2);

  const stop = (id, name, T, p, view, say) => { const pos = T.S.flat(...p); const f = T.S.flat(p[2] ?? 0, 0); return { id, name, pos, r: 1.5, ry: Math.atan2(f[0] - pos[0], f[1] - pos[1]), focus: T.S.world(0.3, 1, 0), view: { p: T.S.world(...view.p), l: T.S.world(...view.l), fov: view.fov, shift: view.shift }, say, enter() { say.status = T.enter(); this.say.status = say.status; }, leave: T.leave, hover: T.hover, down: T.down, move: T.move, up: T.up, update: (dt, t) => T.update(dt, t, player) }; };
  const stations = [
    stop('serial', 'Serial link', A, [2.95, 1.5], { p: [0.1, 2.75, 8.2], l: [0.1, 1.5, 0], fov: 42, shift: 0.15 }, {
      title: 'A Windows service for older devices', text: 'I built a Windows service that talks to external devices over an old serial protocol.', how: 'Drag the amber plug into the port. Pull it out again if you like.', actions: [{ label: 'Plug in or pull out', run: () => A.toggle() }],
      more: { label: 'How I built it', html: '<ul><li>It runs in the background as a Windows service.</li><li>It uses the legacy serial protocol the devices already speak.</li><li>It was built for a production automation environment.</li></ul><p>Pulling the cable is a toy I added for this page.</p>' } }),
    stop('logs', 'Log collector', B, [3.45, 1.7], { p: [0.1, 2.9, 8.8], l: [0.1, 1.85, 0], fov: 45, shift: 0.17 }, {
      title: 'A tool that collects and packs logs', text: 'I built a WPF tool that gathers logs from several folders and compresses them.', how: 'Click the drawers or drag the sheets out, then pull the press down.', actions: [{ label: 'Collect the logs', run: () => B.collect() }, { label: 'Press', ghost: true, run: () => B.press() }],
      more: { label: 'How I built it', html: '<ul><li>It is a Windows desktop program made with WPF.</li><li>Some of the folders were on network drives. The far drawer stands for those.</li><li>The press stands for the compression.</li></ul>' } }),
    stop('modules', 'Old code, new service', M, [3.2, 1.5], { p: [-0.1, 3.3, 8.4], l: [0, 1.5, 0], fov: 44, shift: 0.18 }, {
      title: 'A new service from old Java code', text: 'I worked on Java enterprise modules and turned legacy code into a new service for customer needs.', how: 'Drag each block from the old machine into the new one.', actions: [{ label: 'Move the next block', run: () => M.next() }],
      more: { label: 'How I built it', html: '<ul><li>I turned legacy Java code into a new service.</li><li>The three blocks stand for the code that moved over.</li></ul><p>After this I went back to VIA and graduated in August 2024. I joined MagVenture in October 2024.</p>' } })];
  const last = stations[2]; const before = last.say.actions; const after = [{ label: 'Send a parcel', run: () => M.next() }, { label: 'Start over', ghost: true, run: () => M.reset() }]; let turn = 0;
  M.swap = (on) => { last.say = { ...last.say, how: on ? 'The amber parcel opens the next portal.' : 'Drag each block from the old machine into the new one.', status: on ? 'The new service is running and routes the parcels.' : 'The blocks go back to the old machine.', actions: on ? after : before }; if (M.on) ctx.say(last.say, 'modules' + ++turn); };

  const portals = [{ to: 'magventure', next: true, pos: [0, -38.6], ry: 0, label: 'To MagVenture' }, { to: 'via', pos: [-3.9, -3], ry: 0.6, label: 'Back to VIA' }]; const F = finale(c, M, portals[0]);
  const home = last.view; const reveal = { p: [0.4, 3, -26.6], l: [0, 1.1, -38.6], fov: 44, shift: 0.3 };
  return {
    sun, exposure: 1.08, bounds: [-6.6, -40.6, 7.4, 6.2], stations, portals,
    colliders: [[4.4, -5.5, 13, 14], [-13, 3.6, -7.2, 5.2], [-13, -4.6, -5.2, -1.9], [-5.3, 4.4, -4.4, 14], A.S.ring(1.2, 0, 1.0), A.S.ring(2.0, 0, 0.7), A.S.ring(-1.2, 0, 0.8), A.S.ring(-2.3, 0, 0.8), B.S.ring(1.05, 0, 1.0), B.S.ring(-1, 0, 0.8), B.S.ring(-2.2, 0, 0.8), B.S.ring(2.75, -0.35, 0.6), M.S.ring(-2.1, 0, 0.8), M.S.ring(-1.1, 0, 0.8), M.S.ring(1, 0, 0.8), M.S.ring(2.1, 0, 0.8), [2.4, -39.2, 7.4, -37.9], [-5.6, -38.7, -2, -37.4], [-6.6, -15.2, -5, -13.2], [-6.6, -28, -4.9, -26.4], [4.8, -25.2, 7.4, -15.6]],
    spawn: { pos: [0.5, 2.6], ry: Math.PI }, camera: { offset: [0, 4.4, 9.6], look: [0, 2.35, -3], fov: 47, limit: [-1.8, -40, 1.8, 12.4] },
    intro: { place: 'Beumer Group, Aarhus · February to June 2023', title: 'My internship in automation', text: 'I was a software engineering intern in an Agile team, during my studies.', how: 'Walk with the arrow keys or WASD, or click where you want to go. Space sounds the horn.', more: { label: 'About this hall', html: '<p>I imagined this hall. It does not show Beumer’s real products or sites.</p>' } },
    update(dt, t, input) { if (input.pressed.has('Space')) H.honk(); H.update(dt, t, player); F.update(dt, t, player, M.on); last.view = M.on && F.showing ? reveal : home; fx.update(dt); },
    debug: { H, A, B, M, F },
  };
}
