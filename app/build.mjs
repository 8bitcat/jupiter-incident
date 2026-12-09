// Bygger app/www/ – spelet som det ligger i appen (Capacitor, iOS). Spelet har inga byggsteg, så det här
// kopierar bara filerna och kontrollerar att inget hämtas utifrån (allt ligger lokalt).
//   node build.mjs       (körs av "npm run sync" och i codemagic.yaml)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const APP = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(APP, '..'), WWW = path.join(APP, 'www');
fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
for (const f of ['index.html', 'css', 'js', 'audio']) {
  if (!fs.existsSync(path.join(ROOT, f))) throw new Error(`saknas i spelet: ${f}`);
  fs.cpSync(path.join(ROOT, f), path.join(WWW, f), { recursive: true });
}
// animefilmerna till segmenten (tools/film/scen.mjs → brus.mjs --spel): bara film/del, inte de gamla provfilmerna
if (fs.existsSync(path.join(ROOT, 'film', 'del'))) fs.cpSync(path.join(ROOT, 'film', 'del'), path.join(WWW, 'film', 'del'), { recursive: true });
// bakgrundskollen för släppnotiserna (capacitor.config.json → BackgroundRunner.src)
fs.cpSync(path.join(APP, 'runners'), path.join(WWW, 'runners'), { recursive: true });
// Lite-appen (APPVARIANT=lite, codemagic-workflowen ios-lite): samma spel, LITE = true
if (process.env.APPVARIANT === 'lite') fs.writeFileSync(path.join(WWW, 'js', 'variant.js'), 'export const LITE = true;' + String.fromCharCode(10));
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
if (/(src|href)="https?:\/\//.test(html)) throw new Error('index.html hämtar något utifrån');
const antal = (function n(d) { let k = 0; for (const e of fs.readdirSync(d, { withFileTypes: true })) k += e.isDirectory() ? n(path.join(d, e.name)) : 1; return k; })(WWW);
const ver = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8').match(/VERSION = '([^']+)'/)?.[1];
console.log(`✓ app/www byggd: ${antal} filer, spelversion ${ver}`);
