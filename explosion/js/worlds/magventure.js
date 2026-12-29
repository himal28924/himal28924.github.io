// The MagVenture world: an imagined research lab at dawn, six stops in a loop. Everything here is a generic design.
import { room } from './magventure/room.js';
import { device } from './magventure/device.js';
import { signal } from './magventure/signal.js';
import { update as updater } from './magventure/update.js';
import { access } from './magventure/access.js';
import { clinics } from './magventure/clinics.js';
import { contact } from './magventure/contact.js';

export const look = { top: 0x1f8f8a, trousers: 0x2b3440, shoes: 0xf4f6f5 };

// where each stop stands in the lab: its centre, then the visitor's spot, camera and target relative to that centre
const PLACES = [
  [device, [-5.5, -5], [-2.5, 2.9], { p: [0.1, 2.5, 5.9], l: [1.0, 1.85, -0.3], fov: 42 }],
  [signal, [4.6, -5.4], [-4.3, 1.2], { p: [0.2, 2.7, 7.9], l: [0.1, 1.95, 0], fov: 42 }],
  [updater, [12.4, -4.8], [-2.45, 2.2], { p: [-0.4, 2.75, 6.3], l: [0.35, 1.5, 0], fov: 42 }],
  [access, [10.6, 4.3], [-2.6, -2.2], { p: [-0.6, 2.8, 6.6], l: [0.7, 1.4, 0], fov: 42 }],
  [clinics, [2, 4.7], [-2.7, -2.2], { p: [0.2, 4.2, 5], l: [0, 0.85, 0], fov: 42 }],
  [contact, [-7, 4.6], [2.5, -1.9], { p: [-0.3, 2.5, 5], l: [0, 1.5, 0], fov: 42 }],
];

const LIGHT = 1.02;

export async function create(ctx) {
  const { THREE, kit, scene, player, reduce } = ctx; scene.background = new THREE.Color(0xcfe9ea); scene.fog = new THREE.Fog(0xd8efee, 26, 70);
  const { sun } = kit.lights(scene, { sky: 0xffffff, ground: 0x9fc6c4, fill: 1.5, color: 0xffecd0, power: 1.9, from: [-6, 12, 8], reach: 12 }); const place = room(scene); const fx = kit.bursts(scene, 200);
  const at = (g, p) => [g[0] + p[0], p[1], g[1] + p[2]]; const colliders = [...place.colliders];
  const stations = PLACES.map(([make, g, stand, view]) => {
    const G = new THREE.Group(); G.position.set(g[0], 0, g[1]); scene.add(G); const s = make(ctx, G, fx); s.group = G; s.pos = [g[0] + stand[0], g[1] + stand[1]]; s.view = { ...view, ...s.view, p: at(g, (s.view || view).p || view.p), l: at(g, (s.view || view).l || view.l) }; s.focus = [g[0], 0, g[1]]; for (const c of s.colliders || []) colliders.push(c.length === 3 ? [c[0] + g[0], c[1] + g[1], c[2]] : [c[0] + g[0], c[1] + g[1], c[2] + g[0], c[3] + g[1]]); return s;
  });
  const start = [-9, -0.3]; const hero = { offset: [-0.6, 2.7, 5.3], look: [2.1, 1.75, -3.8], fov: 42 }; const walk = { offset: [0, 4.7, 8.8], look: [0, 1.5, -2.6], fov: 45 }; const camera = { ...hero }; let moved = false; let was = 0; const fog = scene.fog.color.clone(); const sky = scene.background.clone();
  return {
    sun, exposure: LIGHT, camera, bounds: [-17.2, -11.6, 17.2, 9.5], colliders, spawn: { pos: start, ry: 2.39 }, stations,
    intro: { place: 'MagVenture, Farum, Denmark. October 2024 to now', title: 'Software for magnetic stimulation devices', text: 'I build backend, device and cloud software for clinics and research, and I own testing and QA for my team’s work.', how: 'Walk with the arrow keys or WASD, or click where you want to go.', more: { label: 'About this lab', html: '<ul><li>The lab and the device are imagined, because the real code and products are closed.</li><li>The head is a phantom. This is a playful demo, not a treatment simulation.</li><li>The work follows IEC 62304 and cybersecurity risk requirements.</li></ul>' } },
    portals: [{ to: 'nepal', next: true, pos: [-15.1, -4.4], ry: 0.8, label: 'Blow it up again' }, { to: 'beumer', pos: [-15.8, 3.6], ry: 1.15, label: 'Back to Beumer' }],
    update(dt, t) {
      place.update(dt, reduce ? 0 : t); fx.update(dt); if (!moved && Math.hypot(player.pos.x - start[0], player.pos.z - start[1]) > 0.7) moved = true; const c = moved ? walk : hero; camera.offset = c.offset; camera.look = c.look; camera.fov = c.fov;
      stations[0].show = !moved; const dim = stations[0].dim; if (dim !== was) { was = dim; const e = 1 - dim * 0.66; ctx.renderer.toneMappingExposure = LIGHT * e; place.dim(dim); scene.fog.color.copy(fog).multiplyScalar(1 - dim * 0.7); scene.background.copy(sky).multiplyScalar(1 - dim * 0.7); }
      const cx = ctx.camera.position.x; const here = stations.some((s) => Math.hypot(player.pos.x - s.pos[0], player.pos.z - s.pos[1]) < s.r && !s.left); for (const s of stations) { s.group.visible = Math.abs(cx - s.group.position.x) < 17; s.sign.group.children[1].visible = !here; }
    },
  };
}
