// Översättningsflödet för nya texter:
//   node tools/i18n-oversatt.mjs ut sv     → tools/i18n/saknas-sv.json  [{ k, ctx }] (det som saknas i js/i18n/sv.js)
//   node tools/i18n-oversatt.mjs in sv     ← tools/i18n/ny-sv.json      { "engelska": "översättning" } läggs in i js/i18n/sv.js
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, lang] = process.argv.slice(2);
const fil = path.join(ROOT, 'js', 'i18n', lang + '.js');
const D = (await import(pathToFileURL(fil).href)).default;
const alla = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'i18n', 'nycklar.json'), 'utf8'));
if (cmd === 'ut') {
  const miss = alla.filter((x) => !(x.k in D));
  fs.writeFileSync(path.join(ROOT, 'tools', 'i18n', `saknas-${lang}.json`), JSON.stringify(miss, null, 1));
  console.log(lang, miss.length, 'saknas');
} else if (cmd === 'in') {
  const ny = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'i18n', `ny-${lang}.json`), 'utf8'));
  const ph = (s) => (String(s).match(/\{[^}]+\}/g) || []).sort().join();
  let n = 0, fel = 0;
  for (const [k, v] of Object.entries(ny)) {
    if (!alla.some((x) => x.k === k)) { console.log('okänd nyckel:', k.slice(0, 60)); fel++; continue; }
    if (ph(k) !== ph(v)) { console.log('platshållare fel:', k.slice(0, 60), '→', v); fel++; continue; }
    D[k] = v; n++;
  }
  const huvud = fs.readFileSync(fil, 'utf8').split('\n')[0];
  fs.writeFileSync(fil, `${huvud.startsWith('//') ? huvud : '// ' + lang}\nexport default ${JSON.stringify(D, null, 2)};\n`);
  console.log(lang, n, 'inlagda', fel, 'fel');
}
