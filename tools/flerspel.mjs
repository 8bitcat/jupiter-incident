// «Fler spel från 8bitcat» (Carl 2026-12-12): bygger js/flerspel.js (namnen i App Store per språk) och ikonerna
// css/flerspel/<id>.jpg (artworkUrl512 från itunes.apple.com/lookup, nedskalade till 144 px), så att rutan i
// inställningarna fungerar utan nät. Kör om när en ny app går live (lägg till den i APPAR) och släpp med slapp.mjs.
//   node tools/flerspel.mjs
// Namnen läses (bara GET) ur App Store Connect med den gemensamma klienten i appstore-oversikt/asc.mjs.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { call, alla } = await import(pathToFileURL('D:/GamesProjects/appstore-oversikt/asc.mjs').href);

// Apparna som är ute i App Store (stats-server/TRE-REGLER-BRIEF.md, 2026-12-12). Jupiter själv (full + Lite) visas aldrig.
// bara: appen finns bara på det språket och visas bara då.
const APPAR = [
  ['6845260554'], ['6818844405'], ['6839119728'], ['6840295031'], ['6843512242'], ['6843474604'], ['6844266864'],
  ['6845551031'], ['6845627013'], ['6841989640'], ['6840662887'], ['6821125548', 'sv'], ['6842198520', 'sv'],
];
// spelets språk (js/i18n.js) → App Store-språken i turordning
const SPRAK = {
  en: ['en-US', 'en-GB'], sv: ['sv'], es: ['es-ES', 'es-MX'], de: ['de-DE'], fr: ['fr-FR', 'fr-CA'], it: ['it'],
  pt: ['pt-BR', 'pt-PT'], nl: ['nl-NL'], nb: ['no'], da: ['da'], pl: ['pl'], tr: ['tr'], id: ['id'], vi: ['vi'], ar: ['ar-SA'],
};

const ut = [];
fs.mkdirSync(path.join(ROOT, 'css', 'flerspel'), { recursive: true });
for (const [id, bara] of APPAR) {
  const infos = await alla(`/v1/apps/${id}/appInfos`);
  // den som är ute i butiken (en app under granskning har två appInfos)
  const info = infos.find((i) => /READY_FOR_(SALE|DISTRIBUTION)/.test(i.attributes.appStoreState || i.attributes.state || '')) || infos[0];
  const lok = await alla(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
  const per = Object.fromEntries(lok.map((l) => [l.attributes.locale, l.attributes.name]));
  const app = (await call('GET', `/v1/apps/${id}`)).data.attributes;
  const namn = { '*': per['en-US'] || per['en-GB'] || per[app.primaryLocale] || app.name };
  for (const [sp, lista] of Object.entries(SPRAK)) { const n = lista.map((l) => per[l]).find(Boolean); if (n && n !== namn['*']) namn[sp] = n; }
  // ikonen
  // (en app som bara säljs i Sverige syns bara i den svenska butikens uppslag)
  let art = null;
  for (const land of ['us', 'se']) { const lu = await (await fetch(`https://itunes.apple.com/lookup?id=${id}&country=${land}`)).json(); art = lu.results?.[0]?.artworkUrl512; if (art) break; }
  if (!art) throw new Error(`ingen ikon för ${id} (${namn['*']}) – är appen ute?`);
  const tmp = path.join(ROOT, 'tools', 'out', `ikon-${id}.png`);
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, Buffer.from(await (await fetch(art)).arrayBuffer()));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-vf', 'scale=144:144:flags=lanczos', '-q:v', '3', path.join(ROOT, 'css', 'flerspel', `${id}.jpg`)]);
  ut.push(bara ? { id, namn, bara } : { id, namn });
  console.log(`✓ ${id}  ${namn['*']}${bara ? `  (bara ${bara})` : ''}  ${Object.keys(namn).length - 1} egna språknamn`);
}

const rader = ut.map((a) => '  ' + JSON.stringify(a)).join(',\n');
fs.writeFileSync(path.join(ROOT, 'js', 'flerspel.js'), `// «Fler spel från 8bitcat» – byggd av tools/flerspel.mjs ${new Date().toISOString().slice(0, 10)} (ändra inte för hand).
// namn: App Store-namnet per spelets språk ('*' = engelska/reserv), bara: visas bara på det språket.
// Ikonerna ligger i css/flerspel/<id>.jpg. Jupiter själv (full + Lite) är aldrig med.
export const FLERSPEL = [
${rader},
];
`);
console.log(`✓ js/flerspel.js: ${ut.length} appar`);
