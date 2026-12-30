// The small "How it works" panel, shared by the Nepal page and the walkable worlds. Needs worlds.css. Does not import three.
const key = (name) => `himal-guide-${name}`;
/** true when the visitor has already closed the guide with this name. The Nepal page uses the default name, the walkable worlds use 'worlds' */
export function guideSeen(name = 'home') { try { return localStorage.getItem(key(name)) === '1'; } catch { return false; } }
function remember(name) { try { localStorage.setItem(key(name), '1'); } catch { /* private window: it simply shows again next time */ } }

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let open = null;
/**
 * Opens the panel. items: [[control, meaning], ...] · simple: address of the simple portfolio · onStart: runs once when the panel closes, however it was closed.
 * Optional: lead (a line under the title), start (button text), name (which guide to remember, see guideSeen).
 * Returns { close }.
 */
export function openGuide({ title, items = [], simple, onStart, lead, start = 'Start', name = 'home' }) {
  if (open) return open; const back = document.activeElement; const d = el('dialog', 'guide'); d.setAttribute('aria-labelledby', 'guide-title');
  const box = el('div', 'guide-in'); const h = el('h2', '', title); h.id = 'guide-title'; box.append(h); if (lead) box.append(el('p', 'guide-lead', lead));
  const dl = el('dl'); for (const [control, meaning] of items) { const row = el('div'); row.append(el('dt', '', control), el('dd', '', meaning)); dl.append(row); } box.append(dl);
  const foot = el('div', 'guide-foot'); const go = el('button', 'act', start); go.type = 'button'; go.autofocus = true; foot.append(go); if (simple) { const a = el('a', '', 'Simple portfolio'); a.href = simple; foot.append(a); } box.append(foot); d.append(box);
  // keys pressed in the panel must not also move things behind it
  const guard = (e) => { if (d.contains(e.target)) return; e.stopImmediatePropagation(); if (e.key !== 'Tab' && e.key !== 'Escape') go.focus(); }; const inside = (e) => e.stopPropagation(); addEventListener('keydown', guard, true); d.addEventListener('keydown', inside);
  let done = false; const finish = () => { if (done) return; done = true; open = null; removeEventListener('keydown', guard, true); remember(name); d.remove(); document.documentElement.classList.remove('guide-on'); if (back && back !== document.body && back.isConnected) back.focus({ preventScroll: true }); if (onStart) onStart(); };
  const close = () => { if (d.open) d.close(); finish(); }; go.addEventListener('click', close); d.addEventListener('close', finish); d.addEventListener('pointerdown', (e) => { if (e.target === d) close(); });
  document.body.append(d); document.documentElement.classList.add('guide-on'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); go.focus({ preventScroll: true });
  open = { close }; return open;
}
