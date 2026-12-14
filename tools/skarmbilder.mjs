// App Store-skärmbilder: iPhone 6,3" (1206×2622) och iPad 13" (2064×2752) → app/store/skarmbilder/<språk>/
//   node tools/serve.mjs &   node tools/skarmbilder.mjs [en sv de …|alla]     (utan språk: en)
//   node tools/skarmbilder.mjs --lite [språk|alla]   Lite-appen (segment 1–3, bärvågen) → app/store-lite/skarmbilder/<språk>/
//   node tools/skarmbilder.mjs --iap      köpets granskningsbild (spärren som i appen) → app/store/iap/granskning.png
//   node tools/skarmbilder.mjs --iap-gs   GROUND_SHIFT-köpets granskningsbild → app/store/iap-groundshift/granskning.png
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HERE, '../app/store');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const { LANGS } = await import('../js/i18n.js');
// riktiga Chrome: animefilmerna är h264, som Playwrights egen Chromium inte spelar (12-08)
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const SAVE = () => localStorage.setItem('jupiter2011:save', JSON.stringify({ handle: 'signal_ghost', seen: 999 }));

const GSB = process.argv.includes('--iap-gs');
if (GSB || process.argv.includes('--iap')) {
  const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await c.addInitScript(SAVE);
  await c.addInitScript(() => { // låtsas vara appen, så att spärren visar köpknappen med Apples pris
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async () => ({ products: [{ priceString: '19,00 kr' }] }), getPurchases: async () => ({ purchases: [] }),
      restorePurchases: async () => ({}), addListener: () => ({}) } } };
  });
  const p = await c.newPage();
  await p.goto(`http://localhost:${process.env.PORT || 8941}/?voices=0&lang=en&screen=files`); await p.waitForTimeout(3500);
  await p.evaluate((gs) => (gs ? window.__jup.paywall2 : window.__jup.paywall)(() => {}), GSB); await p.waitForTimeout(1200);
  const MAPP = GSB ? 'iap-groundshift' : 'iap';
  fs.mkdirSync(path.join(STORE, MAPP), { recursive: true });
  await p.screenshot({ path: path.join(STORE, MAPP, 'granskning.png') }); console.log(`→ app/store/${MAPP}/granskning.png`);
  await b.close(); process.exit(0);
}

const LITE = process.argv.includes('--lite');
const arg = process.argv.slice(2).filter((a) => a !== '--lite');
const sprak = arg.includes('alla') ? LANGS.map((l) => l[0]) : arg.length ? arg : ['en'];
// 1.1 / Lite 1.2 (Carl 12-08): ögonblick ur animefilmerna (tiden räknas från start; filmen styr takten)
const BILDER = LITE ? [['seg=3', 18000], ['seg=3', 40500], ['seg=1', 6000], ['seg=2', 16000], ['pz=1', 2500], ['screen=thread', 4000]]
  : [['seg=3', 18000], ['seg=4', 53500], ['seg=1', 6000], ['pz=4', 2000]];
// först kamerabilderna ur app/store/marknad (Carl 12-08: «vi hade ju redan screenshots»), sedan spelets bilder
const KAMERA = ['kabin', 'radio', 'korridor', 'koj', 'rum', 'luftsluss'];
// Carl 12-08 kväll: «ta bort anime-bilderna … låt bara de mystiska svarta vara kvar» – bara kamerabilderna, samma på alla språk
BILDER.length = 0;
for (const lang of sprak) {
  const OUT = path.join(LITE ? path.join(STORE, '..', 'store-lite') : STORE, 'skarmbilder', lang); fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/^(iphone|ipad)-\d+\.png$/.test(f)) fs.rmSync(path.join(OUT, f));
  KAMERA.forEach((k, i) => { for (const e of ['iphone', 'ipad']) fs.copyFileSync(path.join(STORE, 'marknad', `${e}-${k}.png`), path.join(OUT, `${e}-${i + 1}.png`)); });
  for (const [enhet, vp, dpr] of [['iphone', { width: 402, height: 874 }, 3], ['ipad', { width: 1032, height: 1376 }, 2]]) {
    for (let i = 0; i < BILDER.length; i++) {
      const [q, wait] = BILDER[i];
      const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: enhet === 'iphone', hasTouch: true });
      await c.addInitScript(SAVE);
      if (LITE) await c.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
      const p = await c.newPage();
      await p.goto(`http://localhost:8941/?voices=0&lang=${lang}${q ? '&' + q : ''}`); await p.waitForTimeout(wait);
      await p.screenshot({ path: path.join(OUT, `${enhet}-${KAMERA.length + i + 1}.png`) }); await c.close();
    }
  }
  console.log(lang, 2 * (KAMERA.length + BILDER.length), 'bilder');
}
await b.close();
