// Samlar alla texter som ska översättas: manuset (js/story.js) och alla t('…') i js/*.js.
//   node tools/i18n-nycklar.mjs                 → tools/i18n/nycklar.json  [{ k, ctx }]
//   node tools/i18n-nycklar.mjs --saknas sv     visar nycklar som saknas i js/i18n/sv.js
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SEGMENTS, INTRO_POSTS, ENDINGS, DOCS, PERSONNEL, FYND, REEL15 } = await import(pathToFileURL(path.join(ROOT, 'js', 'story.js')).href);
const out = new Map();
const add = (k, ctx) => { if (!k || !/[A-Za-z]/.test(k)) return; if (!out.has(k)) out.set(k, ctx); };
INTRO_POSTS.forEach(([u, b]) => add(b, `forum post by ${u}, 2026, before segment 1`));
for (const s of SEGMENTS) {
  add(s.title, `title of recording segment ${s.id}`);
  for (const e of s.ev) {
    if (e.k === 'say') { if (e.sub) add(e.sub, `subtitle (translation of a Swedish line spoken by ${e.who}) in segment ${s.id}`); else add(e.text, `spoken line by ${e.who} in segment ${s.id} "${s.title}" (subtitle of a 2011 livestream/log)`); }
    if (e.k === 'chat') add(e.text, `live chat message by ${e.user || '(blank username)'} in segment ${s.id}`);
    if (e.k === 'note') add(e.text, `on-screen stage caption in segment ${s.id}`);
    if (e.k === 'flood') e.texts.forEach((x) => add(x, `spam chat message in segment ${s.id}`));
  }
  s.posts.forEach(([u, b]) => add(b, `forum post by ${u}, 2026, after segment ${s.id}`));
}
for (const E of Object.values(ENDINGS)) { add(E.title, 'ending title card'); add(E.last, 'last line of an ending'); E.posts.forEach(([u, b]) => add(b, `forum post by ${u} after the ending`)); }
add('hello chat', 'chat message');
// GROUND_SHIFT.bin (2026-12-14): personalkorten, föremålen och REEL 15
for (const p of PERSONNEL || []) { add(p.roll, `job title on a personnel card for ${p.id}`); add(p.bio, `short bio on a personnel card for ${p.id}`); add(p.status, 'status stamp on a personnel card (uppercase)'); }
for (const f of Object.values(FYND || {})) add(f.text, `description of a piece of evidence "${f.namn}" found in CCTV footage`);
(REEL15?.lines || []).forEach((l) => add(l, 'line in the secret document reel_15.bin'));
for (const d of DOCS) if (!d.raw) d.lines.forEach((l) => add(l, `line in a recovered document "${d.name}" (keep log/CSV layout, numbers, handles and file names as they are)`));
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  for (const m of src.matchAll(/\b(?:t|tx)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) {
    const k = (m[1] ?? m[2]).replace(/\\(['"\\])/g, '$1');
    add(k, `user interface text in ${f}`);
  }
}
const arr = [...out].map(([k, ctx]) => ({ k, ctx }));
const i = process.argv.indexOf('--saknas');
if (i > 0) {
  const lang = process.argv[i + 1];
  const D = (await import(pathToFileURL(path.join(ROOT, 'js', 'i18n', lang + '.js')).href)).default;
  const miss = arr.filter((x) => !(x.k in D));
  const bad = arr.filter((x) => x.k in D && (x.k.match(/\{[^}]+\}/g) || []).sort().join() !== (D[x.k].match(/\{[^}]+\}/g) || []).sort().join());
  console.log(`${lang}: ${arr.length - miss.length}/${arr.length} översatta, ${miss.length} saknas, ${bad.length} med fel {platshållare}`);
  miss.slice(0, 20).forEach((x) => console.log('  saknas:', x.k));
  bad.forEach((x) => console.log('  platshållare:', x.k, '→', D[x.k]));
  process.exit(miss.length || bad.length ? 1 : 0);
}
fs.writeFileSync(path.join(ROOT, 'tools', 'i18n', 'nycklar.json'), JSON.stringify(arr, null, 1));
console.log(`${arr.length} texter, ${arr.reduce((n, x) => n + x.k.length, 0)} tecken → tools/i18n/nycklar.json`);
