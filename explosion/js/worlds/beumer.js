// placeholder, replaced by the real world
export const look = {};
export async function create({ kit, scene, THREE }) {
  scene.background = new THREE.Color(0x39424e); const { sun } = kit.lights(scene); const b = new kit.Batch(); b.add(kit.box(40, 0.2, 40), { p: [0, -0.1, 0], c: 0x59636f }).add(kit.rbox(1.6, 1.4, 1, 0.1), { p: [-4, 0.7, -5.4], c: 0xd06a3a }); scene.add(b.build());
  return { sun, bounds: [-14, -14, 14, 14], colliders: [[-4.8, -5.9, -3.2, -4.9]], spawn: { pos: [0, 4], ry: Math.PI }, intro: { title: 'beumer', text: 'Placeholder.', how: 'Walk with the arrow keys, or click where you want to go.' },
    stations: [{ id: 'one', name: 'First stop', pos: [-4, -3.4], ry: Math.PI, view: { p: [-3, 2.6, 1], l: [-4, 1, -5.4] }, say: { title: 'First stop', text: 'A caption.', actions: [{ label: 'Do it', run() {} }] } }],
    portals: [{ to: 'magventure', pos: [5, -6], label: 'To magventure', next: true }, { to: 'via', pos: [-9, 4], ry: 1.2, label: 'Back' }] };
}
