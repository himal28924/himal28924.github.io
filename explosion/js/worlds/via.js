// VIA University, Horsens: from the cold arrival to the button that opened the internship.
import { bursts, lights } from '../wkit.js';
import { campus } from './via/campus.js';
import { arrival } from './via/arrival.js';
import { traders } from './via/traders.js';
import { greenhouse } from './via/greenhouse.js';
import { badminton } from './via/badminton.js';
import { allIn } from './via/allin.js';

export const look = { top: 0x2f5fa8, trousers: 0x2b2f3a, pack: true };
export async function create(ctx) {
  const { scene, renderer, player } = ctx; const colliders = [];
  const light = lights(scene, { sky: 0xcfe6ff, ground: 0xb7b9b0, fill: 1.75, color: 0xfff2e0, power: 2.5, from: [-8, 13, 9], reach: 14 }); light.sun.shadow.normalBias = 0.07; light.sun.shadow.bias = -0.0012;
  const place = campus(ctx, colliders); const fx = bursts(scene, 200);
  const portals = [{ to: 'beumer', next: true, label: 'To the internship', pos: [3.1, -20.4], ry: -0.22 }, { to: 'nepal', label: 'Back to Nepal', pos: [6.9, 14.4], ry: -0.5 }];
  const c = { ...ctx, fx, colliders, portals };
  const stations = [arrival(c), traders(c), greenhouse(c), badminton(c), allIn(c)];
  return {
    sun: light.sun, exposure: 1.2, colliders, bounds: [-14.4, -24, 14.4, 18.4], spawn: { pos: [0, 17.4], ry: Math.PI }, stations, portals,
    camera: { offset: [0, 4.3, 9.2], look: [0, 2.1, -4], fov: 46 },
    intro: { place: 'Horsens, Denmark · Feb 2021 to Aug 2024', title: 'My university years at VIA', text: 'I studied software here. Walk around and try the things I did.', how: 'Walk with the arrow keys or WASD, or click where you want to go.' },
    update(dt, t) { portals[1].obj.group.scale.setScalar(0.74); // smaller, so the way on stands out
      place.update(dt, t, light, player.pos.x, player.pos.z, renderer.domElement.height * 1.15); fx.update(dt); },
  };
}
