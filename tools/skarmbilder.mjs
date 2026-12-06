// App Store-skärmbilder: iPhone 6,3" (1206×2622) och iPad 13" (2064×2752) → app/store/skarmbilder/<språk>/
//   node tools/serve.mjs &   node tools/skarmbilder.mjs [en sv de …|alla]     (utan språk: en)
//   node tools/skarmbilder.mjs --lite [språk|alla]   Lite-appen (segment 1–3, bärvågen) → app/store-lite/skarmbilder/<språk>/
//   node tools/skarmbilder.mjs --iap      köpets granskningsbild (spärren som i appen) → app/store/iap/granskning.png
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HERE, '../app/store');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const { LANGS } = await import('../js/i18n.js');
const b = await chromium.launch();
const SAVE = () => localStorage.setItem('jupiter2011:save', JSON.stringify({ handle: 'signal_ghost', seen: 999 }));

if (process.argv.includes('--iap')) {
  const c = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await c.addInitScript(SAVE);
  await c.addInitScript(() => { // låtsas vara appen, så att spärren visar köpknappen med Apples pris
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async () => ({ products: [{ priceString: '19,00 kr' }] }), getPurchases: async () => ({ purchases: [] }),
      restorePurchases: async () => ({}), addListener: () => ({}) } } };
  });
  const p = await c.newPage();
  await p.goto('http://localhost:8941/?voices=0&lang=en&screen=files'); await p.waitForTimeout(3500);
  await p.evaluate(() => window.__jup.paywall(() => {})); await p.waitForTimeout(1200);
  fs.mkdirSync(path.join(STORE, 'iap'), { recursive: true });
  await p.screenshot({ path: path.join(STORE, 'iap', 'granskning.png') }); console.log('→ app/store/iap/granskning.png');
  await b.close(); process.exit(0);
}

const LITE = process.argv.includes('--lite');
const arg = process.argv.slice(2).filter((a) => a !== '--lite');
const sprak = arg.includes('alla') ? LANGS.map((l) => l[0]) : arg.length ? arg : ['en'];
const BILDER = LITE ? [['', 2600], ['seg=1', 15000], ['seg=2', 14000], ['seg=3', 16000], ['pz=1', 2500], ['screen=thread', 4000]]
  : [['', 2600], ['seg=4', 27500], ['seg=7', 15500], ['seg=11', 29500], ['pz=4', 2000], ['screen=thread&unlock=all', 3000]];
for (const lang of sprak) {
  const OUT = path.join(LITE ? path.join(STORE, '..', 'store-lite') : STORE, 'skarmbilder', lang); fs.mkdirSync(OUT, { recursive: true });
  for (const [enhet, vp, dpr] of [['iphone', { width: 402, height: 874 }, 3], ['ipad', { width: 1032, height: 1376 }, 2]]) {
    for (let i = 0; i < BILDER.length; i++) {
      const [q, wait] = BILDER[i];
      const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: enhet === 'iphone', hasTouch: true });
      await c.addInitScript(SAVE);
      if (LITE) await c.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
      const p = await c.newPage();
      await p.goto(`http://localhost:8941/?voices=0&lang=${lang}${q ? '&' + q : ''}`); await p.waitForTimeout(wait);
      await p.screenshot({ path: path.join(OUT, `${enhet}-${i + 1}.png`) }); await c.close();
    }
  }
  console.log(lang, '12 bilder');
}
await b.close();
