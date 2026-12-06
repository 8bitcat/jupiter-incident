// Skärmfilm till App Review (Apple vill ha en för nya appar): start → namn → tråden → första pusslet → segment 1 →
// spärren vid segment 4. iPhone-storlek, ~1,5 min → app/store/film/granskning.mp4
//   node tools/serve.mjs &   node tools/film.mjs [--lite]   (--lite: Lite-appen, gratis, slutet på segment 3 → app/store-lite/film/)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const LITE = process.argv.includes('--lite');
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, LITE ? '../app/store-lite/film' : '../app/store/film'), TMP = path.join(HERE, 'out', 'film');
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: TMP, size: { width: 393, height: 852 } } });
await c.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
  getProducts: async () => ({ products: [{ priceString: '$1.99' }] }), getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => ({}), addListener: () => ({}) } } }; });
if (LITE) await c.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const p = await c.newPage(); const w = (ms) => p.waitForTimeout(ms);
await p.goto('http://localhost:8941/?voices=0&lang=en'); await w(2500);
await p.click('#go'); await p.waitForSelector('#h'); await w(1200);
await p.type('#h', 'signal_ghost', { delay: 90 }); await w(600); await p.click('#ok');
await p.waitForSelector('text=OPEN THE FILE', { timeout: 40000 }); await w(1500);
await p.click('text=OPEN THE FILE'); await w(1800);
await p.click('#segs .seg.next'); await w(2500);
const def = await p.evaluate(() => window.__jup.SEGMENTS[0].puzzle);
const ins = await p.$$('.pz-slider input');
for (const [i, mal] of [[0, def.f], [1, def.p]]) {   // dra reglagen sakta mot målet
  const fr = +(await ins[i].inputValue()) / 1000;
  for (let k = 1; k <= 25; k++) { await ins[i].evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, Math.round((fr + (mal - fr) * k / 25) * 1000)); await w(80); }
  await w(500);
}
await p.waitForSelector('.feedwrap', { timeout: 15000 }); await w(14000);
for (let k = 0; k < 300 && !(await p.isVisible('.ov-foot')); k++) { await p.click('.feedwrap').catch(() => {}); await w(120); }
await w(1500); await p.click('text=BACK TO FILES'); await w(1500);
await p.evaluate(() => { const S = window.__jup.S; [2, 3].forEach((i) => { S.decoded[i] = true; S.played[i] = true; }); window.__jup.show('files'); }); await w(2500);
await p.click('#segs .seg.paid'); await w(5000);
await c.close(); await b.close();
const webm = fs.readdirSync(TMP).find((f) => f.endsWith('.webm'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(TMP, webm), '-vf', 'scale=786:1704:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', path.join(OUT, 'granskning.mp4')]);
console.log('→', path.relative(path.join(HERE, '..'), path.join(OUT, 'granskning.mp4')), (fs.statSync(path.join(OUT, 'granskning.mp4')).size / 1e6).toFixed(1), 'MB');
