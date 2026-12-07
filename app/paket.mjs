// Spelpaketen till apparna: bygger app/www (build.mjs) två gånger och packar app/out/jupiter-incident-<version>.zip
// (fullversionen) och jupiter-incident-lite-<version>.zip (Lite, LITE = true), och
// lägger upp det på GitHub-releasen v<version>. Appen (js/appuppdatering.js) ser versionen i version.json på webben,
// hämtar paketet i bakgrunden och byter vid nästa start – inget nytt App Store-bygge behövs.
// Körs av tools/slapp.mjs efter att commit och tagg v<version> är pushade.
//   node app/paket.mjs              bygg, packa, ladda upp
//   node app/paket.mjs --bara-zip   bara bygga och packa
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const APP = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(APP, '..');
const REPO = '8bitcat/jupiter-incident';
const V = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const ver = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
if (ver.version !== V) throw new Error(`version.json säger ${ver.version} men js/config.js ${V}`);

// ---------- zip (deflate, utan beroenden): index.html i roten, som uppdateringspluginet vill ha
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const delar = [], katalog = []; let off = 0;
  for (const f of files) {
    const namn = Buffer.from(f.name, 'utf8'), raw = f.data, crc = crc32(raw), packad = zlib.deflateRawSync(raw, { level: 9 });
    const lagra = packad.length >= raw.length, kropp = lagra ? raw : packad, metod = lagra ? 0 : 8;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(metod, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(kropp.length, 18);
    lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(namn.length, 26); lh.writeUInt16LE(0, 28);
    delar.push(lh, namn, kropp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(metod, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(kropp.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(namn.length, 28);
    ch.writeUInt32LE(off, 42);
    katalog.push(ch, namn);
    off += 30 + namn.length + kropp.length;
  }
  const cd = Buffer.concat(katalog), slut = Buffer.alloc(22);
  slut.writeUInt32LE(0x06054b50, 0); slut.writeUInt16LE(files.length, 8); slut.writeUInt16LE(files.length, 10);
  slut.writeUInt32LE(cd.length, 12); slut.writeUInt32LE(off, 16);
  return Buffer.concat([...delar, cd, slut]);
}
const WWW = path.join(APP, 'www'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });
const gh = (args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
// två paket: Lite (LITE = true i js/variant.js) och fullversionen. Fullversionen byggs sist så att app/www är den.
const zippar = [];
for (const [variant, namn] of [['lite', `jupiter-incident-lite-${V}.zip`], ['full', `jupiter-incident-${V}.zip`]]) {
  const env = { ...process.env }; if (variant === 'lite') env.APPVARIANT = 'lite'; else delete env.APPVARIANT;
  execFileSync(process.execPath, [path.join(APP, 'build.mjs')], { stdio: 'inherit', env });
  const alla = [];
  (function gå(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) gå(p); else alla.push(p); } })(WWW);
  alla.sort();
  const files = alla.map((p) => ({ name: path.relative(WWW, p).split(path.sep).join('/'), data: fs.readFileSync(p) }));
  if (!files.some((f) => f.name === 'index.html')) throw new Error('index.html saknas i app/www');
  const lite = files.find((f) => f.name === 'js/variant.js')?.data.toString().includes('export const LITE = true');
  if (!!lite !== (variant === 'lite')) throw new Error(`variant.js stämmer inte för ${variant}`);
  const ZIP = path.join(OUT, namn);
  fs.writeFileSync(ZIP, zip(files)); zippar.push(ZIP);
  console.log(`paket (${variant}): ${path.relative(ROOT, ZIP)} – ${files.length} filer, ${(fs.statSync(ZIP).size / 1e3).toFixed(0)} kB`);
}
if (!process.argv.includes('--bara-zip')) {
  let finns = true;
  try { gh(['release', 'view', `v${V}`, '--repo', REPO, '--json', 'tagName']); } catch { finns = false; }
  if (finns) gh(['release', 'upload', `v${V}`, ...zippar, '--repo', REPO, '--clobber']);
  else gh(['release', 'create', `v${V}`, ...zippar, '--repo', REPO, '--verify-tag', '--title', `v${V} – ${ver.title || '2011 Jupiter Incident'}`, '--notes', 'Spelpaketen till iPhone-apparna (full + lite). Apparna hämtar dem själva – se js/appuppdatering.js.']);
  for (const z of zippar) console.log(`uppladdat: https://github.com/${REPO}/releases/download/v${V}/${path.basename(z)}`);
}
