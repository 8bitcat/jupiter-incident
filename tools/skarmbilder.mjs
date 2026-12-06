// App Store-skärmbilder: iPhone 6,3" (1206×2622) och iPad 13" (2064×2752) → app/store/skarmbilder/en/
//   node tools/serve.mjs &   node tools/skarmbilder.mjs
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '../app/store/skarmbilder/en'); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const BILDER = [['', 2600], ['?seg=4', 27500], ['?seg=7', 15500], ['?seg=11', 29500], ['?pz=4', 2000], ['?screen=thread&unlock=all', 3000]];
for (const [enhet, vp, dpr] of [['iphone', { width: 402, height: 874 }, 3], ['ipad', { width: 1032, height: 1376 }, 2]]) {
  for (let i = 0; i < BILDER.length; i++) {
    const [q, wait] = BILDER[i];
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: enhet === 'iphone', hasTouch: true });
    await c.addInitScript(() => localStorage.setItem('jupiter2011:save', JSON.stringify({ handle: 'signal_ghost', seen: 999 })));
    const p = await c.newPage();
    await p.goto('http://localhost:8941/' + q); await p.waitForTimeout(wait);
    await p.screenshot({ path: path.join(OUT, `${enhet}-${i + 1}.png`) }); await c.close();
    console.log(enhet, i + 1, q || 'start');
  }
}
await b.close();
