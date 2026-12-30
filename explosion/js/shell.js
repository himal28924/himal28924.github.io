// Runs the walkable worlds: one canvas, one loop, the walking, the camera, the captions,
// and the flight through a portal. Only the world you are in is loaded. See js/worlds/README.md.
import * as THREE from 'three';
import * as kit from './wkit.js';
import { himal } from './hero.js';
import * as snd from './audio.js';
import { Anime } from './anime.js';
import { Flight } from './flight.js';
import { Orbit } from './orbit.js';
import { openGuide, guideSeen } from './guide.js';

const BASE = new URL('../', import.meta.url); // …/explosion/
const SIMPLE = new URL('../?cv', BASE).href; // the simple portfolio. Without ?cv the root sends desktop visitors back here
export const WORLDS = {
  nepal: { path: '', name: 'Nepal', years: 'Before 2021', title: 'The Frozen Explosion · Himal Sharma', tint: [0xff7a2e, 0x3a1206] },
  via: { path: 'via/', name: 'VIA University', years: '2021–2024', title: 'VIA University · Himal Sharma', tint: [0x7cc8ff, 0x2c5a86] },
  beumer: { path: 'beumer/', name: 'Beumer', years: '2023', title: 'Beumer internship · Himal Sharma', tint: [0xffb43c, 0x2b3440] },
  magventure: { path: 'magventure/', name: 'MagVenture', years: '2024–now', title: 'MagVenture · Himal Sharma', tint: [0x2ee6cf, 0x0a2b2c] },
};
const ORDER = Object.keys(WORLDS);
const params = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('calm');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (dt, k) => 1 - Math.exp(-dt * k);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

let nepal = null; // set by the Nepal page: { pause(), resume(), veil } so it can sleep while another world runs
let ui; let renderer; let camera; let anime; let still = 0; let flight; let canvas;
let id = null; // which world is on
let W = null; // the running world, see README
let scene = null; let player = null; let stations = []; let portals = [];
let now = 0; let busy = false; let paused = false; let started = false;
const loading = new Map();

// ---------- page furniture ----------
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

/** the row of worlds at the top, also used on the Nepal page */
export function makeMap(current) {
  const nav = el('nav', 'map'); nav.setAttribute('aria-label', 'Worlds'); const ol = el('ol'); nav.append(ol);
  for (const w of ORDER) {
    const li = el('li'); const a = el('a', '', `<b>${WORLDS[w].name}</b><small>${WORLDS[w].years}</small>`); a.href = new URL(WORLDS[w].path, BASE).href;
    a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(w); });
    a.addEventListener('pointerenter', () => preload(w)); a.dataset.w = w; li.append(a); ol.append(li);
  }
  nav.mark = (w) => nav.querySelectorAll('a').forEach((a) => { if (a.dataset.w === w) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  nav.mark(current); return nav;
}

function buildUi() {
  const root = el('div', 'shell'); root.id = 'shell';
  canvas = el('canvas'); canvas.id = 'world'; canvas.setAttribute('role', 'img'); root.append(canvas);
  const bar = el('header', 'wbar'); const skip = el('a', 'simple', 'Simple portfolio'); skip.href = SIMPLE;
  const map = makeMap(null); const mute = el('button', '', 'Sound on'); mute.type = 'button'; mute.setAttribute('aria-pressed', 'false');
  mute.addEventListener('click', () => { const m = mute.getAttribute('aria-pressed') !== 'true'; mute.setAttribute('aria-pressed', String(m)); mute.textContent = m ? 'Sound off' : 'Sound on'; snd.start(); snd.setMuted(m); });
  const how = el('button', '', 'How it works'); how.type = 'button'; how.addEventListener('click', guide); const right = el('div', 'wright'); right.append(how, mute); bar.append(skip, map, right); root.append(bar);
  const say = el('section', 'say'); say.setAttribute('aria-live', 'polite'); root.append(say);
  const foot = el('div', 'wfoot'); const next = el('button', 'act ghost', 'Next stop'); next.type = 'button'; next.addEventListener('click', () => { snd.start(); next.blur(); walkNext(); });
  const dots = el('div', 'dots'); foot.append(dots, next); root.append(foot);
  const hint = el('p', 'whint'); root.append(hint);
  document.body.append(root); ui = { root, bar, map, say, next, dots, hint, shown: null };
}

// talk: the stop whose caption is up. speaker: the stop being updated right now, so one stop never writes in another one's caption
let talk = null; let speaker = null; let saidNow = false; let held = null;
/** how to get around. Opens by itself in the first world a visitor sees, then from the button at the top */
function guide() {
  keys.clear(); openGuide({ name: 'worlds', title: 'How to look around', simple: SIMPLE, start: 'Start walking', items: [['Arrow keys or WASD', 'Walk around. You can also click the floor.'], ['Drag the background', 'Look at everything from all sides. The right mouse button or the Z and X keys do it too.'], ['Click things', 'Try everything. It works from wherever you stand, and up close you can drag things too.'], ['Next stop', 'Walks to the next thing to see. The arrow on the floor points there too.'], ['Portals', 'Lead to the next place in the story.'], ['Menu at the top', 'Jumps between the places.']] });
}
/** what the loading screen shows: k from 0 to 1, or null to hide it */
function progress(k, name) {
  let e = document.getElementById('wload'); if (!e) { if (k === null) return; e = el('div', 'wload', '<div><p></p><span class="wline"><i></i></span><a>Simple portfolio</a></div>'); e.id = 'wload'; e.querySelector('a').href = SIMPLE; document.body.append(e); }
  if (k === null) { e.classList.remove('on'); return; } if (name) { e.querySelector('p').textContent = `Opening ${name}…`; e.classList.add('on'); } e.style.setProperty('--k', k);
}
/** fills the caption. s: { place, title, text, how, status, more: { label, html }, actions: [{ label, run, ghost }], links: [[label, href]] } */
function say(s, key) {
  if (ui.shown === key) return; ui.shown = key; ui.late = null; clearTimeout(ui.wait); const c = ui.say; ui.filling = !!s; c.classList.remove('on'); if (!s) return;
  const fill = () => {
    if (ui.shown !== key) return; ui.filling = false; c.replaceChildren();
    if (s.place) c.append(el('p', 'place', s.place)); if (s.title) c.append(el('h2', '', s.title)); if (s.text) c.append(el('p', '', s.text)); if (s.how) c.append(el('p', 'how', s.how));
    const st = el('p', 'status', ui.late ?? (s.status || '')); st.setAttribute('role', 'status'); c.append(st);
    if (s.actions && s.actions.length) { const row = el('div', 'row'); s.actions.forEach((a) => { const b = a.href ? el('a', 'act' + (a.ghost ? ' ghost' : ''), a.label) : el('button', 'act' + (a.ghost ? ' ghost' : ''), a.label); if (a.stop) b.classList.add('stop'); if (a.href) b.href = a.href; else { b.type = 'button'; b.addEventListener('click', () => { snd.start(); a.run(); b.blur(); }); } row.append(b); }); c.append(row); }
    if (s.links) { const p = el('p', 'links'); for (const [t, h] of s.links) { const a = el('a', '', t); a.href = h; p.append(a); } c.append(p); }
    if (s.more) { const d = el('details'); d.append(el('summary', '', s.more.label || 'How I did it'), el('div', '', s.more.html)); c.append(d); }
    c.classList.add('on');
  };
  ui.wait = setTimeout(fill, 160);
}
/** the line under the caption that changes while you play */
function status(t) { if (speaker && speaker !== talk) return; if (held !== null) { held = t; return; } if (ui.filling) { ui.late = t; return; } const s = ui.say.querySelector('.status'); if (s && s.textContent !== t) s.textContent = t; }

// ---------- input ----------
const keys = new Set(); const ray = new THREE.Raycaster(); const ground = new THREE.Plane(v3(0, 1, 0), 0);
const input = { x: 0, y: 0, ndc: new THREE.Vector2(), ray: ray.ray, held: false, over: false, keys, vx: 0, vy: 0, pressed: new Set() };
let orbit = null; const pivot = v3(); let grab = null; let downAt = null; let downOn = null; const walkTo = { on: false, p: v3(), clip: false, then: null };
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const on = () => id && id !== 'nepal' && W && !busy;

function aim(e) { const x = (e.clientX / innerWidth) * 2 - 1; const y = 1 - (e.clientY / innerHeight) * 2; input.vx = x - input.ndc.x; input.vy = y - input.ndc.y; input.ndc.set(x, y); input.x = e.clientX; input.y = e.clientY; input.over = true; ray.setFromCamera(input.ndc, camera); }
function listen() {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2 && on() && !grab) { aim(e); downAt = downOn = null; orbit.start(e.clientX, e.clientY); canvas.setPointerCapture(e.pointerId); return; } // the right button always turns the view, also on top of things
    if (e.button || !on()) return; snd.start(); aim(e); input.held = true; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    downOn = null; if (active && active.down && active.down(input)) { if (talk !== active) { talk = active; say(active.say, active.id); } grab = active; canvas.classList.add('grabbing'); canvas.setPointerCapture(e.pointerId); return; } downOn = pick(); downAt = [e.clientX, e.clientY]; orbit.start(e.clientX, e.clientY); canvas.setPointerCapture(e.pointerId);
  });
  addEventListener('pointermove', (e) => { if (!on()) return; aim(e); if (grab) { if (grab.move) grab.move(input); } else if (orbit.drag(e.clientX, e.clientY)) canvas.classList.add('grabbing'); });
  addEventListener('pointerup', (e) => {
    const turned = orbit.end(); if (turned) downAt = downOn = null; if (!on()) return; input.held = false; canvas.classList.remove('grabbing'); if (grab) { const g = grab; grab = null; if (g.up) g.up(input); return; }
    const click = downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 8; if (click && downOn) { aim(e); if (downOn.far) runFar(downOn.far); else walkUp(downOn.to); } else if (click && !active) { aim(e); const hit = v3(); if (ray.ray.intersectPlane(ground, hit) && hit.distanceTo(player.pos) < 40) { walkTo.on = true; walkTo.clip = true; walkTo.then = null; walkTo.p.copy(hit); mark.position.set(hit.x, 0.03, hit.z); markT = 1; } } downAt = downOn = null;
  });
  addEventListener('keydown', (e) => {
    if (!on() || e.metaKey || e.ctrlKey || e.altKey) return; const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName); if (typing) return;
    if (MOVE[e.code] || e.code === 'Space') { if (e.code === 'Space' && document.activeElement && document.activeElement !== document.body) return; e.preventDefault(); snd.start(); }
    if (!e.repeat) input.pressed.add(e.code); keys.add(e.code); if (MOVE[e.code] && !(active && active.capture)) { walkTo.on = false; walkTo.then = null; }
    if (e.code === 'KeyN' && !e.repeat) walkNext(); if (e.code === 'KeyE' && !e.repeat && talk && talk.say && talk.say.actions && talk.say.actions[0].run) talk.say.actions[0].run();
  });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); orbit.end(); canvas.classList.remove('grabbing'); input.held = false; if (grab) { const g = grab; grab = null; if (g.up) g.up(input); } });
  addEventListener('popstate', () => { const w = whichWorld(); if (w !== id) go(w, { push: false }); });
}
function whichWorld() { const p = location.pathname; return ORDER.find((w) => WORLDS[w].path && p.includes('/' + WORLDS[w].path)) || 'nepal'; }

// ---------- clicking from anywhere ----------
const seen3d = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** what is under the pointer away from the stop he stands at: a stop's name (walk there), its things (use them from here), or a portal (walk in) */
function pick() {
  const near = (list) => list.sort((p, q) => p.d - q.d)[0]; const from = camera.position; const others = stations.filter((s) => s !== active); const hits = [];
  for (const s of others) { const l = s.sign.group.children[1]; if (!seen3d(l) || l.material.opacity < 0.3) continue; const h = ray.intersectObject(l, false)[0]; if (h) hits.push({ to: s, d: h.distance }); } if (hits.length) return near(hits);
  for (const s of others) if (s.far && s.far.hit(input)) hits.push({ far: s, d: Math.hypot(s.pos[0] - from.x, s.pos[1] - from.z) }); if (hits.length) return near(hits);
  for (const p of portals) { if (p.shut || !seen3d(p.obj.group)) continue; const h = ray.intersectObject(p.obj.group.children[0], false)[0]; if (h) hits.push({ to: p, d: h.distance }); } return hits.length ? near(hits) : null;
}
/** uses a stop's things while he stands somewhere else, and shows that stop's caption */
function runFar(s) { const up = talk === s && !!ui.say.childElementCount; talk = s; saidNow = false; held = ''; try { s.far.run(input); } finally { const t = held; held = null; if (!saidNow && !up) say(s.say, s.id); if (t) status(t); } farAt.copy(player.pos); if (!active) player.face = Math.atan2(s.pos[0] - player.pos.x, s.pos[1] - player.pos.z); }
const farAt = v3();
function walkUp(s) { if (active) leave(); walkTo.on = true; walkTo.clip = false; walkTo.p.set(s.pos[0], 0, s.pos[1]); walkTo.then = s; walkTo.via = s.around && player.pos.z < s.around[1] ? s : null; if (walkTo.via) walkTo.p.set(s.around[0], 0, s.around[1]); /* round the furniture, not through it */ }

// ---------- walking and the camera ----------
let active = null; const mark = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); let markT = 0;
const cam = { p: v3(), l: v3(), fov: 45, sx: 0, init: false }; const goal = { p: v3(), l: v3(), fov: 45, sx: 0 }; const eye = v3(); const a = v3(); const move = v3();

/** where the story goes on from here: the stop after this one, else the first one not seen yet, else the portal */
/** the way out, once every stop is seen. A way out that is still shut counts from the last stop: walking on opens it */
function wayOut() { const p = portals.find((q) => q.next); return p && stations.every((s) => s.seen) && (!p.shut || active === stations[stations.length - 1]) ? p : null; }
function upNext() { const out = wayOut(); if (out) return out; if (active) return stations[(stations.indexOf(active) + 1) % stations.length]; return stations.find((s) => !s.seen) || stations[stations.length - 1]; }
function walkNext() { if (on()) walkUp(upNext()); }
const way = kit.wayfinder(0xffffff); way.group.traverse((o) => { if (o.isMesh) o.geometry.userData.shared = o.material.userData.shared = true; });
let shutWas = false;
function showWay(dt) { if (shutWas === portals.some((p) => p.next && !p.shut)) drawDots(); // the way out has just opened or closed
  const s = active || busy ? null : upNext(); let to = null; if (s) { const p = s.obj; to = { x: s.pos[0], z: s.pos[1], y: p ? 4.45 * p.group.scale.y + (s.y || 0) : 3.5 }; } way.update(dt, now, player.pos, to, !!to && !walkTo.then && Math.hypot(to.x - player.pos.x, to.z - player.pos.z) > 3 && !(player.airborne && now < 1.1), reduce); }
function enter(s) { orbit.reset(); active = talk = s; s.seen = true; walkTo.on = false; keys.clear(); if (s.enter) s.enter(); say(s.say, s.id); drawDots(); if (s.ry !== undefined) player.face = s.ry; player.stopWave(); player.feel('happy', 1.1); if (!reduce) { player.squash(3.2); anime.mark('!'); anime.puff([player.pos.x, 0.08, player.pos.z], 5, 0.8); } }
function leave() { if (!active) return; const s = active; active = null; s.left = true; if (grab) { grab = null; } if (s.leave) s.leave(); talk = null; say(null, ''); drawDots(); }
function drawDots() {
  ui.dots.replaceChildren(...stations.map((s) => { const b = el('button', s === active ? 'on' : s.seen ? 'seen' : ''); b.type = 'button'; b.title = s.name; b.setAttribute('aria-label', s.name); b.addEventListener('click', () => { b.blur(); if (s === active) return; walkUp(s); }); return b; }));
  const out = wayOut(); shutWas = !portals.some((p) => p.next && !p.shut); ui.next.textContent = out ? out.label : active || stations.some((s) => s.seen) ? 'Next stop' : 'Start here'; ui.next.classList.toggle('ghost', !!active);
}
function collide(p) {
  const R = 0.38; const b = W.bounds; if (b) { p.x = clamp(p.x, b[0] + R, b[2] - R); p.z = clamp(p.z, b[1] + R, b[3] - R); }
  for (const c of W.colliders || []) {
    if (c.length === 3) { const dx = p.x - c[0]; const dz = p.z - c[1]; const d = Math.hypot(dx, dz); if (d < c[2] + R && d > 1e-4) { p.x = c[0] + (dx / d) * (c[2] + R); p.z = c[1] + (dz / d) * (c[2] + R); } } else {
      const nx = clamp(p.x, c[0], c[2]); const nz = clamp(p.z, c[1], c[3]); const dx = p.x - nx; const dz = p.z - nz; const d = Math.hypot(dx, dz);
      if (d < 1e-5) { const o = [p.x - c[0], c[2] - p.x, p.z - c[1], c[3] - p.z]; const i = o.indexOf(Math.min(...o)); if (i === 0) p.x = c[0] - R; else if (i === 1) p.x = c[2] + R; else if (i === 2) p.z = c[1] - R; else p.z = c[3] + R; } else if (d < R) { p.x = nx + (dx / d) * R; p.z = nz + (dz / d) * R; } }
  }
}
function walk(dt) {
  move.set(0, 0, 0); const locked = active && active.capture; if (!locked) for (const k of keys) if (MOVE[k]) { move.x += MOVE[k][0]; move.z += MOVE[k][1]; }
  let speed = 5.2; if (move.lengthSq() > 0) { move.normalize(); move.applyAxisAngle(kit.UP, ((W.camera && W.camera.yaw) || 0) + orbit.yaw); /* up is always away from you */ } else if (walkTo.on && !locked) { move.copy(walkTo.p).sub(player.pos).setY(0); if (walkTo.via && (walkTo.via !== walkTo.then || move.length() < 0.4)) { if (walkTo.via === walkTo.then) walkTo.p.set(walkTo.then.pos[0], 0, walkTo.then.pos[1]); walkTo.via = null; move.copy(walkTo.p).sub(player.pos).setY(0); } const d = move.length(); speed = walkTo.then ? clamp(d * 1.6, 5.2, 11) : 5.6; if (d < 0.12 || (walkTo.stuck || 0) > 0.5) { walkTo.on = false; walkTo.stuck = 0; move.set(0, 0, 0); } else { speed = Math.min(speed, d / Math.max(dt, 1e-3)); move.divideScalar(d); } }
  if (player.airborne && now < 1.1) move.set(0, 0, 0); // still landing
  const moving = move.lengthSq() > 0; const old = a.copy(player.pos); if (moving) { player.face = Math.atan2(move.x, move.z); player.pos.addScaledVector(move, speed * dt); }
  if (!(walkTo.on && !walkTo.clip)) { const ox = old.x; const oz = old.z; collide(player.pos); if (walkTo.on) walkTo.stuck = Math.hypot(player.pos.x - ox, player.pos.z - oz) < speed * dt * 0.25 ? (walkTo.stuck || 0) + dt : 0; }
  player.update(dt, moving ? speed : 0);
  // left alone for a while: he turns to you and waves
  if (moving || active || walkTo.on) { if (still > 3.2) player.stopWave(); still = 0; } else { const b = still; still += dt; if (b < 3.2 && still >= 3.2) player.face = Math.atan2(camera.position.x - player.pos.x, camera.position.z - player.pos.z); if (Math.floor((b - 3.7) / 9) !== Math.floor((still - 3.7) / 9) && still > 3.7) { player.wave(); if (!reduce) anime.mark('*'); } }
  // arriving at, and leaving, a stop
  const dist = (s) => Math.hypot(player.pos.x - s.pos[0], player.pos.z - s.pos[1]);
  if (!active && ui.shown === 'intro' && W.spawn && Math.hypot(player.pos.x - W.spawn.pos[0], player.pos.z - W.spawn.pos[1]) > 6) say(null, 'walk');
  if (talk && !active && player.pos.distanceTo(farAt) > 3.5) { talk = null; say(null, 'walk'); }
  if (active) { if (dist(active) > (active.r || 1.6) + 0.35) leave(); } else for (const s of stations) { const d = dist(s); if (d > (s.r || 1.6) + 0.3) s.left = false; if (walkTo.on && walkTo.then && walkTo.then !== s) continue; if (d < (walkTo.then === s ? 0.3 : s.r || 1.6) && !s.left) { walkTo.then = null; enter(s); break; } if (s.left && walkTo.then === s && d < 0.3) { s.left = false; } }
  for (const p of portals) { const d = dist(p); p.obj.near = clamp((4.5 - d) / 3); if (d < 5) preload(p.to); if (d < 1.0 && !p.shut && !(walkTo.then && walkTo.then !== p)) { go(p.to, { portal: p }); return; } }
}
/** turned round, trees and signs can stand right in front of the camera: leave out what is nearer than this, but never the floor */
function clearView() { const k = orbit.amount; if (k < 1e-3) return 0.1; const p = camera.position; const d = p.distanceTo(eye); const half = THREE.MathUtils.degToRad(cam.fov / 2); const down = Math.asin(clamp((p.y - eye.y) / d, -1, 1)) + half; const floor = down > 0.02 ? (p.y / Math.sin(Math.min(down, 1.57))) * Math.cos(half) : 99; return 0.1 + (Math.max(0.1, Math.min(d * 0.5, floor * 0.85)) - 0.1) * k; }
function look(dt) {
  const c = W.camera || {}; const off = c.offset || [0, 6.2, 9.5]; const wide = innerWidth > 760;
  if (active && active.view) { goal.p.set(...active.view.p); goal.l.set(...active.view.l); goal.fov = active.view.fov || 42; goal.sx = wide ? active.view.shift ?? 0.3 : 0; if (!wide || innerWidth / innerHeight < 1.2) a.copy(goal.p).sub(goal.l).multiplyScalar(clamp(1.45 / (innerWidth / innerHeight), 1, 2)), goal.p.copy(goal.l).add(a); } else {
    goal.p.set(...off); if (c.yaw) goal.p.applyAxisAngle(kit.UP, c.yaw); goal.p.add(player.pos); goal.l.copy(player.pos).add(a.set(...(c.look || [0, 1.2, -1.5]))); goal.fov = c.fov || 45; goal.sx = 0; if (c.limit) { goal.p.x = clamp(goal.p.x, c.limit[0], c.limit[2]); goal.p.z = clamp(goal.p.z, c.limit[1], c.limit[3]); } }
  const k = cam.init ? ease(dt, reduce ? 30 : 3.4) : 1; if (cam.init) pivot.lerp(active && active.view ? goal.l : player.pos, k); else { pivot.copy(player.pos); orbit.snap(); } cam.init = true; cam.p.lerp(goal.p, k); cam.l.lerp(goal.l, k); cam.fov += (goal.fov - cam.fov) * k; cam.sx += (goal.sx - cam.sx) * k;
  if (!busy && !(active && active.capture)) orbit.keys(dt, keys.has('KeyZ'), keys.has('KeyX')); orbit.update(dt); eye.copy(cam.l); camera.position.copy(cam.p); orbit.apply(camera.position, eye, pivot, c.room);
  for (const [o, axis, side, at] of W.walls || []) o.visible = side * camera.position[axis] < side * at; // seen from behind, a wall steps aside like the front of a doll's house
  if (!reduce && !flight.on) { a.set(input.ndc.x * 0.16, input.ndc.y * 0.1, 0); camera.lookAt(eye); camera.position.add(a.applyQuaternion(camera.quaternion)); } camera.lookAt(eye); if (anime.shake > 0.01) { const q = anime.shake * 0.11; camera.position.y += Math.sin(now * 71) * q; camera.position.x += Math.sin(now * 53 + 1) * q; }
  camera.fov = cam.fov + flight.kick + (reduce ? 0 : player.dash * 5); camera.aspect = innerWidth / innerHeight; camera.near = clearView(); camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] += -cam.sx; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
}

// ---------- loop ----------
let level = 0; let slow = 0; const LEVELS = [1, 0.85, 0.7, 0.58]; const stats = { ms: 0, frames: 0 }; let prev = 0; let sunN = 0; let tick = 0;
function resize() { const w = innerWidth; const h = innerHeight; let r = Math.min(devicePixelRatio || 1, 2); r = Math.min(r, Math.sqrt(1.5e6 / (w * h))) * LEVELS[level]; renderer.setPixelRatio(r); renderer.setSize(w, h, false); }
function update(dt) {
  if (anime.stop > 0) { anime.stop -= dt; flight.update(dt); return; } // an impact holds the picture for a moment
  now += dt; if (W) { if (!busy) walk(dt); else player.update(dt, 0); if (!W) return;
    const hold = !busy && !!active && !!active.hover && input.over && !!active.hover(input); canvas.classList.toggle('can-grab', hold); if (hold || busy || !input.over) canvas.classList.remove('can-click'); else if (tick++ % 5 === 0) canvas.classList.toggle('can-click', !!pick());
    for (const s of stations) if (s.update) { speaker = s; try { s.update(dt, now, s === active, input); } finally { speaker = null; } } if (W.update) W.update(dt, now, input); for (const p of portals) p.obj.update(dt, now); for (const s of stations) if (s.sign) s.sign.update(dt, now, s === active, s.seen); showWay(dt); for (const s of stations) if (s.sign) { const l = s.sign.group.children[1]; if (l.getWorldPosition(a).distanceTo(camera.position) < 2.6) { l.visible = false; l.userData.close = true; } else if (l.userData.close) { l.userData.close = false; l.visible = true; } } // a name right in front of the camera would cover everything
    markT = Math.max(0, markT - dt * 1.6); mark.visible = markT > 0; mark.material.opacity = markT; mark.scale.setScalar(1.4 - markT * 0.4); anime.update(dt); look(dt); if (W.sun) { const s = W.sun; const f = active && active.focus ? a.set(...active.focus) : player.pos; s.target.position.lerp(f, 0.2); s.position.copy(s.target.position).add(s.userData.off); s.target.updateMatrixWorld(); } }
  input.pressed.clear(); input.vx = input.vy = 0; flight.update(dt);
}
function draw() {
  renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.clear();
  if (W && !flight.covers) { if (W.sun) { W.sun.shadow.autoUpdate = false; W.sun.shadow.needsUpdate = sunN++ % 2 === 0; } renderer.render(scene, camera); if (W.after) W.after(renderer, camera); if (!flight.on) { renderer.clearDepth(); anime.render(renderer); } }
  if (flight.on) { renderer.clearDepth(); flight.render(renderer); }
}
function frame(t) {
  requestAnimationFrame(frame); if (!started || document.hidden || paused) { prev = t; return; } const raw = t - prev; if (raw < 14.5) return; prev = t; // never faster than about 60 a second
  let d = clamp(raw / 1000, 0.001, 0.12); while (d > 0) { const h = Math.min(d, 0.034); update(h); d -= h; if (d < 0.003) break; } draw();
  stats.ms += (raw - stats.ms) * 0.05; if (!busy && ++stats.frames > 60) { slow = raw > 23 ? slow + 1 : Math.max(0, slow - 0.6); if (slow > 60 && level < 3) { level++; slow = 0; resize(); } }
}

// ---------- going from world to world ----------
export function preload(w) { if (w === 'nepal' || !WORLDS[w]) return null; if (!loading.has(w)) { const p = import(`./worlds/${w}.js`); p.catch(() => loading.delete(w)); loading.set(w, p); } return loading.get(w); }

const pause = (ms) => new Promise((done) => setTimeout(done, ms)); const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(done, 60); }); // lets the page draw once
async function build(w, from) {
  const mod = await preload(w); if (window.fontsReady) await Promise.race([window.fontsReady, pause(500)]); /* signs are drawn with it */ progress(0.72); await breathe(); const sc = new THREE.Scene(); const me = himal(mod.look); const ctx = { THREE, kit, snd, scene: sc, renderer, camera, anime, player: me, input, reduce, status, say: (s, k) => { if (speaker && speaker !== talk) return; saidNow = true; say(s, k); }, go, quality: level, from };
  const world = await mod.create(ctx); sc.add(me.group, mark, way.group); const st = world.stations || []; const po = world.portals || [];
  for (const s of st) { s.sign = kit.sign(s.name, WORLDS[w].tint[0], s.tag && s.group ? [s.group.position.x + s.tag[0] - s.pos[0], s.tag[1], s.group.position.z + s.tag[2] - s.pos[1]] : undefined); s.sign.group.position.set(s.pos[0], 0, s.pos[1]); sc.add(s.sign.group); }
  for (const p of po) { p.obj = kit.portal(p.kind || p.to, WORLDS[p.to].tint, p.label, p.next); p.obj.group.position.set(p.pos[0], p.y || 0, p.pos[1]); p.obj.group.rotation.y = p.ry || 0; sc.add(p.obj.group); }
  const sp = world.spawn || { pos: [0, 0], ry: Math.PI }; me.pos.set(sp.pos[0], 0, sp.pos[1]); me.face = me.turn = sp.ry ?? Math.PI; me.update(0, 0);
  progress(0.86); await breathe(); return { world, sc, me, st, po };
}
function free(sc) { sc.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.userData.shared) continue; for (const k in m) if (m[k] && m[k].isTexture && !m[k].userData.shared) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }

/** flies to another world. opts: portal (the one being walked into), at ([x, y] on the screen where the opening starts), push (add to the browser history) */
export async function go(w, opts = {}) {
  if (busy || w === id || !WORLDS[w] || (flight && flight.on)) return; busy = true; snd.start(); boot(); const old = id; const url = new URL(WORLDS[w].path, BASE); if (params.has('debug')) url.search = location.search;
  if (w === 'nepal' && !nepal) { ui.root.classList.add('on'); await cover(old, w, opts); location.href = url.href; return; }
  ui.root.classList.add('on'); document.documentElement.classList.add('flying'); say(null, ''); const ready = w === 'nepal' ? Promise.resolve(null) : build(w, old);
  let made = null; ready.catch(() => 0); started = true;
  try {
    await cover(old, w, opts); // the opening has grown over the whole screen
    if (opts.push !== false) history.pushState({ w }, '', url); document.title = WORLDS[w].title;
    if (old === 'nepal' && nepal) nepal.pause(); active = talk = null; grab = null; if (W) { const o = W; const os = scene; W = null; if (o.dispose) o.dispose(); free(os); }
    const slow = setTimeout(() => progress(0.5, WORLDS[w].name), 450); try { made = await ready; } finally { clearTimeout(slow); }
  } catch (e) { console.error(e); location.href = url.href; return; }
  id = w; document.body.classList.remove(...ORDER); if (w !== 'nepal') document.body.classList.add(w); // the accent colour
  if (w === 'nepal') { document.documentElement.classList.remove('world-on'); nepal.resume(); } else { document.documentElement.classList.add('world-on'); await stage(made); }
  ui.map.mark(w); document.querySelectorAll('.map').forEach((m) => m.mark && m.mark(w));
  document.documentElement.classList.remove('flying'); if (w !== 'nepal') { arrive(); return; } await flight.open(); busy = false; ui.root.classList.remove('on'); started = false;
}
/** the picture opens and he can walk at once */
function arrive() {
  progress(null); land(); flight.open(); busy = false; say(W.intro, 'intro'); const here = W; if (!guideSeen('worlds') && (!params.has('debug') || params.has('guide'))) setTimeout(() => { if (W === here && !guideSeen('worlds')) guide(); }, 1300);
  const nx = portals.find((p) => p.next); if (nx) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => preload(nx.to)), 3500); // the next world comes in while he is busy here
}
async function stage({ world, sc, me, st, po }) {
  W = world; scene = sc; player = me; stations = st; portals = po; walkTo.on = false; walkTo.then = null; cam.init = false; now = 0; still = 0; anime.attach(sc, me); if (W.sun) { W.sun.userData.off = W.sun.position.clone().sub(W.sun.target.position); scene.add(W.sun.target); }
  way.tint(WORLDS[id].tint[0]); drawDots(); ui.hint.textContent = ''; look(0.016); renderer.toneMappingExposure = W.exposure || 1; progress(0.92); try { await renderer.compileAsync(scene, camera); } catch (e) { /* the first frame compiles instead */ }
}
/** he drops out of the portal and lands facing the visitor */
function land() { player.face = player.turn = Math.atan2(cam.p.x - player.pos.x, cam.p.z - player.pos.z); if (!reduce) setTimeout(() => { if (W && player) player.drop(); }, 180); }
function cover(from, to, o) { const q = v3(); let at = o.at || [0.5, 0.5]; if (o.portal) { o.portal.obj.group.getWorldPosition(q); q.y += 1.5; q.project(camera); at = [q.x / 2 + 0.5, q.y / 2 + 0.5]; } snd.portal ? snd.portal(to) : snd.fly(); return flight.start({ from: WORLDS[from || 'nepal'].tint, to: WORLDS[to].tint, kind: to, at }); }

let booted = false;
function boot() {
  if (booted) return; booted = true; buildUi(); renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.debug.checkShaderErrors = params.has('debug'); /* asking for errors stalls every new shader */ renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 160); flight = new Flight(reduce); anime = new Anime(reduce); orbit = new Orbit(reduce); mark.geometry.userData.shared = mark.material.userData.shared = true; addEventListener('resize', resize); resize(); listen(); requestAnimationFrame(frame);
  if (params.has('debug')) window.__w = { get id() { return id; }, get W() { return W; }, get active() { return active && active.id; }, get busy() { return busy; }, get player() { return player; }, stations: () => stations, portals: () => portals, camera, renderer, input, stats, flight, anime, cam, orbit, get scene() { return scene; }, go, walkNext, get level() { return level; }, set paused(v) { paused = v; }, step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); draw(); }, visit(sid) { const s = stations.find((q) => q.id === sid); if (active && active !== s) leave(); player.pos.set(s.pos[0], 0, s.pos[1]); if (active !== s) enter(s); }, act(i = 0) { active.say.actions[i].run(); } };
}
/** gets the canvas and the next world ready early, so the flight starts at once */
export function warmUp(w) { if (!loading.has(w)) { preload(w); boot(); } }
/** called by the Nepal page, which has its own scene and can sleep */
export function hostNepal(api) { nepal = api; id = 'nepal'; }
/** called by a world's own page */
export async function start(w) {
  progress(0.6); boot(); busy = true; ui.root.classList.add('on'); document.documentElement.classList.add('world-on'); started = true; id = w; flight.fill(WORLDS[w].tint, w);
  try { const made = await build(w, null); await stage(made); ui.map.mark(w); document.body.classList.remove('loading'); arrive(); } catch (e) { console.error(e); progress(null); if (window.loadFailed) window.loadFailed(); else throw e; }
}
