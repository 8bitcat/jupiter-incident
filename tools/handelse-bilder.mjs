// In-App Event-bilderna (utbyggnaden 2026-12-14, E5): spelets egna scener ur GROUND_SHIFT.bin, utan text.
//   node tools/serve.mjs 8947 &   PORT=8947 node tools/handelse-bilder.mjs
//   → app/store/handelse/kort.png (1920×1080, EVENT_CARD) och detalj.png (1080×1920, EVENT_DETAILS_PAGE)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), UT = path.join(HERE, '../app/store/handelse');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
fs.mkdirSync(UT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await c.addInitScript(() => localStorage.setItem('jupiter2011:save', JSON.stringify({ handle: 'signal_ghost', seen: 999 })));
const p = await c.newPage();
async function scen(id, vanta, fil) {
  await p.goto(`http://localhost:${process.env.PORT || 8941}/?voices=0&lang=en&screen=files`); await p.waitForTimeout(3000);
  await p.evaluate((id) => { window.__jup.opp = true; const S = window.__jup.SEGMENTS; window.__jup.play(S.findIndex((s) => s.id === id) + 1); }, id);
  await p.waitForTimeout(vanta);
  const url = await p.evaluate(() => document.querySelector('.feedwrap canvas').toDataURL('image/png'));
  fs.writeFileSync(path.join(UT, fil), Buffer.from(url.split(',')[1], 'base64'));
}
await scen(21, 9000, 'radu-station.png');   // SEVEN OF SIX: kontrollrummet, julgranen, sju på skiftet
await scen(20, 9000, 'radu-dish.png');      // THE DISH: fältet och parabolen
await b.close();
execFileSync('python', [path.join(HERE, 'handelse-bilder.py')], { stdio: 'inherit' });
