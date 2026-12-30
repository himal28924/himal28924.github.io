// Writes the list of files each world page needs into its <head>, so the browser fetches them all at once instead of finding them one after another.
// Run after adding, removing or renaming a file in js/: node tools/preload.mjs    (pages that have the "modules" comments are updated)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
const PAGES = { 'via/index.html': ['js/shell.js', 'js/worlds/via.js'], 'beumer/index.html': ['js/shell.js', 'js/worlds/beumer.js'], 'magventure/index.html': ['js/shell.js', 'js/worlds/magventure.js'], 'badminton/index.html': ['js/badminton/main.js'], 'index.html': ['js/main.js'] };
for (const [page, entries] of Object.entries(PAGES)) {
  const file = path.join(root, page); const html = fs.readFileSync(file, 'utf8'); const re = /(<!-- modules[^>]*-->\r?\n)[\s\S]*?(<!-- \/modules -->)/; if (!re.test(html)) { console.log(page, 'has no modules comments, left alone'); continue; }
  const seen = new Map(); const visit = (f) => { if (seen.has(f)) return; if (f.startsWith('three')) { seen.set(f, 6); return; } const src = fs.readFileSync(path.join(root, f), 'utf8'); seen.set(f, Math.max(1, Math.round(src.length / 12000))); for (const m of src.matchAll(/^\s*(?:import|export)\b[^'"`;]*?from\s*'([^']+)'/gm)) visit(m[1].startsWith('.') ? path.posix.join(path.posix.dirname(f), m[1]) : m[1]); }; entries.forEach(visit);
  const up = '../'.repeat(page.split('/').length - 1); const list = [...seen].map(([f, k]) => `<link rel="modulepreload" href="${f === 'three' ? CDN + 'build/three.module.min.js' : f.startsWith('three/addons/') ? CDN + 'examples/jsm/' + f.slice(13) : up + f}" data-k="${f.startsWith('three/addons/') ? 1 : k}">`);
  fs.writeFileSync(file, html.replace(re, (_, a, b) => a + list.join('\n') + '\n' + b)); console.log(page, seen.size, 'files');
}
