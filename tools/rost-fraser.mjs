// Skriver listan över allt som ska spelas in åt tools/rost/gor.py: tools/out/rost-fraser.json
// [{ fil, text, who, kind, lang }]. Filnamnen räknas exakt som js/rost.js (voiceParts) och main.js gör.
//   node tools/rost-fraser.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SEGMENTS } = await import(pathToFileURL(path.join(ROOT, 'js', 'story.js')).href);
const { voiceParts } = await import(pathToFileURL(path.join(ROOT, 'js', 'rost.js')).href);
// uttal: det som står i texten men inte ska läsas som det står
const UTTAL = [[/NILZFAN_2011/g, 'Nils fan twenty eleven'], [/kat_static/g, 'Kat Static'], [/NILZ/g, 'Nils'], [/_/g, ' '], [/—|–/g, ', ']];
const say = (s) => UTTAL.reduce((a, [r, b]) => a.replace(r, b), s).replace(/[,\s]+$/, '').trim();
const out = [];
for (const s of SEGMENTS) {
  let idx = 0;
  for (const e of s.ev) {
    if (e.k !== 'say') continue;
    const bitar = String(e.text).split('{handle}'), filer = voiceParts(s.id, idx, e.text);
    filer.forEach((u, i) => { if (u) out.push({ fil: path.basename(u, '.mp3'), text: say(bitar[i].replace(/^[.,\s]+/, '')), who: e.who, kind: s.kind, lang: e.sub ? 'sv' : 'en' }); });
    idx++;
  }
}
out.push({ fil: 'end-tack', text: 'Tack.', who: 'NILZ', kind: 'stream', lang: 'sv' });
fs.mkdirSync(path.join(ROOT, 'tools', 'out'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tools', 'out', 'rost-fraser.json'), JSON.stringify(out, null, 1));
console.log(out.length, 'repliker →', 'tools/out/rost-fraser.json');
