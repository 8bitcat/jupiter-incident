// Manuset som data till artefakten «Jupiter-manuset» (Carl 2026-12-07: «manuset för spelet så man kan se hur allt
// ändras … allt eftersom»). Läser js/story.js och samma fil vid varje släpptagg (git show v<X>:js/story.js), och märker
// varje rad med versionen där texten först dök upp (och den gamla texten om den bara bytt namn, t.ex. Nils → Tyler).
// Känslan per replik från tools/rost/kansla.json, rösten från tools/rost/inspelat.json (Chatterbox) annars Kokoro.
//   node tools/manus.mjs <utmapp>        → <utmapp>/manus.json
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.resolve(process.argv[2] || path.join(ROOT, 'tools', 'out', 'manus'));
fs.mkdirSync(UT, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const { voiceParts } = await import(pathToFileURL(path.join(ROOT, 'js', 'rost.js')).href);

// släppen, äldst först: [{ v, datum, titel }]
const slapp = git('log', '--tags', '--simplify-by-decoration', '--pretty=%ad|%s', '--date=format:%Y-%m-%d %H:%M')
  .split('\n').map((l) => /^(.+?)\|chore\(release\): (\d+\.\d+\.\d+)(?: – (.*))?$/.exec(l)).filter(Boolean)
  .map((m) => ({ v: m[2], datum: m[1], titel: m[3] || '' })).reverse();
const tmp = path.join(ROOT, 'tools', 'out', 'manus-tmp'); fs.mkdirSync(tmp, { recursive: true });
const texter = (st) => {   // alla rader i en version av manuset
  const ut = new Set();
  for (const s of st.SEGMENTS || []) { for (const e of s.ev) if (e.text) ut.add(e.text); for (const p of s.posts || []) ut.add(p[1]); ut.add('T:' + s.title); }
  for (const d of st.DOCS || []) for (const l of d.lines) ut.add(l);
  return ut;
};
const versioner = [];
for (const s of slapp) {
  let src; try { src = git('show', `v${s.v}:js/story.js`); } catch { continue; }
  const f = path.join(tmp, `story-${s.v}.mjs`); fs.writeFileSync(f, src);
  try { versioner.push({ ...s, texter: texter(await import(pathToFileURL(f).href)) }); } catch (e) { console.warn('kunde inte läsa', s.v, e.message); }
}
const nu = await import(pathToFileURL(path.join(ROOT, 'js', 'story.js')).href + '?t=' + Date.now());
const NAMN = [[/Nils Berg/g, 'Tyler Mercer'], [/NILZ/g, 'TYZ'], [/nilz/g, 'tyz'], [/Nils's/g, "Tyler's"], [/\bnils\b/g, 'tyler'], [/Nils/g, 'Tyler'], [/\bmum\b/g, 'mom'], [/\bMum\b/g, 'Mom']];
const byt = (s) => NAMN.reduce((a, [r, b]) => a.replace(r, b), s);
function ursprung(text) {   // { ny: version där texten kom, forr: gammal text om den bara bytte namn, andrad: version }
  const fi = versioner.findIndex((v) => v.texter.has(text)), slut = fi < 0 ? versioner.length : fi;
  // fanns en äldre text som bara bytt namn (Nils → Tyler)? då är raden «ändrad» i versionen där den nya texten kom
  for (let i = slut - 1; i >= 0; i--) for (const t of versioner[i].texter) if (t !== text && byt(t) === text) return { ny: versioner.find((v) => v.texter.has(t)).v, forr: t, andrad: fi < 0 ? 'nästa' : versioner[fi].v };
  return { ny: fi < 0 ? 'nästa' : versioner[fi].v };
}
const rd = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch { return {}; } };
const kansla = rd('tools/rost/kansla.json'), inspelat = rd('tools/rost/inspelat.json');
// röstprov med känsla (tools/rost/kansla.py --prov) som ännu inte ersatt de vanliga rösterna
const PROV = path.join(ROOT, 'tools', 'out', 'prov', 'vr'), prov = new Set(fs.existsSync(PROV) ? fs.readdirSync(PROV).map((f) => f.replace(/\.mp3$/, '')) : []);
const segment = nu.SEGMENTS.map((s, i) => {
  let idx = 0;
  const ev = s.ev.map((e) => {
    const o = { k: e.k };
    if (e.k === 'say') {
      const fil = voiceParts(s.id, idx++, e.text).map((u) => u && path.basename(u, '.mp3'));
      const id = fil.find(Boolean) && fil.find(Boolean).replace(/-\d$/, '');
      Object.assign(o, { who: e.who, text: e.text, fil, kansla: kansla[id] || kansla[fil.find(Boolean)] || null, motor: inspelat[fil.find(Boolean)]?.motor || (e.who === 'HALCYON' ? 'kokoro-lager' : 'kokoro'), prov: fil.every((x) => !x || prov.has(x)) && fil.some(Boolean), ...ursprung(e.text) });
    } else if (e.k === 'chat') Object.assign(o, { user: e.user, text: e.text, ...ursprung(e.text) });
    else if (e.k === 'note') Object.assign(o, { text: e.text, ...ursprung(e.text) });
    else if (e.k === 'flood') Object.assign(o, { n: e.n, texts: e.texts });
    else if (e.k === 'fx') Object.assign(o, { name: e.name, arg: e.arg ?? null });
    else if (e.k === 'scene') o.o = e.o;
    else if (e.k === 'views') o.n = e.n;
    else if (e.k === 'wait') o.ms = e.ms;
    return o;
  });
  return { nr: i + 1, id: s.id, title: s.title, kind: s.kind, met: s.met, date: s.date, puzzle: s.puzzle.type, ny: ursprung('T:' + s.title).ny, ev,
    posts: (s.posts || []).map(([u, t]) => ({ u, t, ...ursprung(t) })) };
});
const docs = nu.DOCS.map((d) => ({ id: d.id, name: d.name, after: d.after, scare: d.scare || null, lines: d.lines.map((l) => ({ t: l, ...ursprung(l) })) }));
const crew = Object.fromEntries(Object.entries(nu.CREW).map(([k, c]) => [k, { name: c.name, full: c.full || c.name, col: c.col }]));
const VERSION = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const data = { byggd: new Date().toISOString(), version: VERSION, slapp: versioner.map(({ v, datum, titel }) => ({ v, datum, titel })), crew, segment, docs,
  intro: nu.INTRO_POSTS.map(([u, t]) => ({ u, t, ...ursprung(t) })), endings: nu.ENDINGS };
fs.writeFileSync(path.join(UT, 'manus.json'), JSON.stringify(data));
const n = segment.reduce((a, s) => a + s.ev.filter((e) => e.k === 'say').length, 0);
console.log(`manus.json: ${segment.length} segment, ${n} repliker, ${docs.length} dokument, ${versioner.length} versioner → ${path.relative(ROOT, UT)}`);
