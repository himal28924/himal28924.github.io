// VIA University, Horsens: from the cold arrival to the search that led to the internship.
import { bursts, lights } from '../wkit.js';
import { campus } from './via/campus.js';
import { arrival } from './via/arrival.js';
import { traders } from './via/traders.js';
import { greenhouse } from './via/greenhouse.js';
import { badminton } from './via/badminton.js';
import { search } from './via/search.js';

export const look = { top: 0x2f5fa8, trousers: 0x2b2f3a, pack: true };
export async function create(ctx) {
  const { scene, renderer, player } = ctx; const colliders = [];
  const light = lights(scene, { sky: 0xcfe6ff, ground: 0xb7b9b0, fill: 1.75, color: 0xfff2e0, power: 2.5, from: [-8, 13, 9], reach: 14 }); light.sun.shadow.normalBias = 0.07; light.sun.shadow.bias = -0.0012;
  const place = campus(ctx, colliders); const fx = bursts(scene, 200);
  const portals = [{ to: 'beumer', next: true, label: 'To the internship', pos: [3.1, -20.4], ry: -0.22 }, { to: 'nepal', label: 'Back to Nepal', pos: [6.9, 14.4], ry: -0.5 }];
  const c = { ...ctx, fx, colliders, portals };
  /** live(): someone is playing with this stop, standing there or from afar, so it may make a sound */
  const stop = (make) => {
    let here = false; let left = 0; const st = make({ ...c, live: () => here || left > 0 }); const { enter, leave, update } = st; const wake = (o) => { const run = o.run; o.run = (i) => { left = 15; run(i); }; };
    st.enter = () => { here = true; enter(); }; st.leave = () => { here = false; left = 0; leave(); }; st.update = (dt, ...rest) => { left -= dt; update(dt, ...rest); }; st.say.actions.forEach(wake); if (st.far) wake(st.far); return st;
  };
  const stations = [arrival, traders, greenhouse, badminton, search].map(stop);
  return {
    sun: light.sun, exposure: 1.2, walls: place.walls, colliders, bounds: [-14.4, -24, 14.4, 18.4], spawn: { pos: [0, 17.4], ry: Math.PI }, stations, portals,
    camera: { offset: [0, 4.3, 9.2], look: [0, 2.1, -4], fov: 46 },
    intro: { place: 'Horsens, Denmark · Feb 2021 to Aug 2024', title: 'I came here to build things', text: 'I chose VIA because you learn by making things work. Warehouse shifts and a scholarship paid for it. Come and try what came out of it.', how: 'Walk with the arrow keys or WASD, or click where you want to go. Drag to look around.' },
    update(dt, t) { portals[1].obj.group.scale.setScalar(0.74); // smaller, so the way on stands out
      place.update(dt, t, light, player.pos.x, player.pos.z, renderer.domElement.height * 1.15); fx.update(dt); },
  };
}
