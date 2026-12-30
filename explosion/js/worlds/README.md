# Walkable worlds

One file per world: `js/worlds/<id>.js`. `shell.js` owns the canvas, loop, walking, camera, captions, menu and portals. A world only builds its place and its stops.

```js
export const look = { top: 0x2f5fa8, coat: false, pack: true }; // how Himal is dressed, see js/hero.js
export async function create(ctx) { … return world }
```

`ctx`: `THREE, kit` (wkit.js), `snd` (audio.js), `scene, renderer, camera, player, input, reduce` (person asked for less motion), `anime` (js/anime.js: `impact(0..1, camera, point)`, `mark('!' or '*')`, `puff(p, n)`), `status(text)` (live line in the caption), `say(caption, key)`, `go(worldId)`, `from`.

`world`:
- `sun`: from `kit.lights(scene, …)`. Needed for shadows. `exposure`: number.
- `bounds: [x0, z0, x1, z1]`; `colliders`: circles `[x, z, r]` and boxes `[x0, z0, x1, z1]`. y is up, 1 unit = 1 m, the figure is about 2 m tall.
- `spawn: { pos: [x, z], ry }`, `camera: { offset, look, fov, yaw, limit }`. The camera looks towards −z by default.
- `walls: [[object, axis, side, at]]` (optional): the visitor can turn the view all the way round (`js/orbit.js`: drag the background, right button, Z and X). A wall is hidden while the camera is past `at` on its `side` (1 or -1) of `axis`, so build each side of a room as its own mesh and give everything a proper back. Turned views also leave out what stands right in front of the camera.
- `intro`: caption shown on arrival. `update(dt, t, input)`, `dispose()`, `after(renderer, camera)`: optional.
- `stations`: in the order "Next stop" visits them.
- `portals: [{ to, pos: [x, z], ry, label, next: true }]`. `next` marks the one the story continues through.

Station: `{ id, name, pos: [x, z], r, ry (way he faces), view: { p, l, fov, shift }, focus: [x, y, z], say, enter(), leave(), update(dt, t, active, input), hover(input) → bool, down(input) → bool (true = took hold), move(input), up(input), capture: true }`
- `view` is the camera when the visitor stands there. The caption covers the lower left 440 px, so the subject is shifted to the right (`shift`, default 0.3).
- `far: { hit(input) → bool, run(input) }` (optional) makes the stop's things work from anywhere. While he is not at that stop, `hit` (raycast with `input.ray`, no side effects, called often) decides the hand cursor and whether a click counts. A click then calls `run` at once, where he stands, and the shell shows that stop's caption. It works with no stop active and while another one is. `enter()` has not been called, `update` gets `active = false`, so `run` must not depend on either. `status()` inside `run`, and later from that stop's `update`, lands in its caption. If `run` calls `say()` itself, that caption is used.
- A click on a stop's floating name walks him there, and a click on a portal walks him in. The shell does both.
- A stop never writes in another stop's caption: `status()` and `say()` called from its `update` are ignored while another stop's caption is up.
- `capture: true` keeps the arrow keys for the station's own game. Set it only while playing.
- Every station must work with its buttons alone (`say.actions`), and dragging or clicking the objects should do the same thing.
- `input.ray` is a THREE.Ray in world space; `input.pressed` has key codes pressed this frame.

Caption: `{ place, title, text, how, actions: [{ label, run, ghost, href, stop (red, only for a button that stops something) }], links: [[label, href]], more: { label, html } }`.

Speed budget: 45+ fps on Intel UHD graphics. At most 120 draw calls and 250k triangles in view, one shadow light, no more than one point light, no transmission, no post-processing. Merge with `kit.Batch`, use `InstancedMesh` for repeats. Building the world in `create` should take under 700 ms.

Testing: `python -m http.server 8765` in the repo root, open `/explosion/<id>/?debug`, then `__w.visit('stationId')`, `__w.act(0)`, `__w.step(60)`. `node tools/shot.mjs <url> <out-dir> <steps.mjs>` does it in a hidden browser and saves pictures.

The caption is filled 160 ms after `enter()`, so set `say.status` there. `status()` called after `enter()` returns is kept until the caption is up.

The guide panel (`js/guide.js`, styles in `worlds.css`): `openGuide({ title, items: [[control, meaning]], simple, onStart })`, `guideSeen()`. `onStart` runs once when it closes, also on Esc. Optional: `lead`, `start` (button text), `name` (which guide is remembered; default `home`, the worlds use `worlds`). With `?debug` the worlds do not open it by themselves; add `&guide` to see it.
