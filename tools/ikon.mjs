// Appikonen (1024², utan alfa) och startbilden (2732²) ur spelets egen Jupiter-ritning, med dither och sveplinjer.
//   node tools/serve.mjs &   node tools/ikon.mjs   → app/bilder/AppIcon.png, app/bilder/splash.png
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
async function bild(size, fil, text) {
  const p = await (await b.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })).newPage();
  await p.goto('http://localhost:8941/index.html?screen=settings');
  await p.evaluate(async ({ size, text }) => {
    const { jupiterDisc } = await import('/js/feed.js');
    document.body.innerHTML = ''; document.body.style.margin = 0;
    const N = 128, lo = document.createElement('canvas'); lo.width = N; lo.height = N; const g = lo.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * N, r() * N, 1, 1); }
    if (text) jupiterDisc(g, 64, 58, 30, 3, 1.3); else jupiterDisc(g, 70, 70, 54, 3, 1.45);
    // dither
    const img = g.getImageData(0, 0, N, N), d = img.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, t = ((B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) / 5; for (let c = 0; c < 3; c++) d[i + c] = Math.round(Math.min(1, Math.max(0, d[i + c] / 255 + t)) * 4) / 4 * 255; d[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    if (!text) { g.fillStyle = '#ff2b2b'; g.beginPath(); g.arc(19, 19, 7, 0, 7); g.fill(); }
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size; document.body.append(cv);
    const o = cv.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(lo, 0, 0, size, size);
    o.fillStyle = 'rgba(0,0,0,0.25)'; const st = size / N; for (let y = 0; y < size; y += st * 2) o.fillRect(0, y, size, st * 0.7);
    if (text) { o.fillStyle = '#d8dde3'; o.font = `bold ${size * 0.045}px Consolas, monospace`; o.textAlign = 'center'; o.fillText('2011 JUPITER INCIDENT', size / 2, size * 0.78); o.fillStyle = '#f0a04b'; o.font = `${size * 0.02}px Consolas, monospace`; o.fillText('HALCYON_FDR.bin', size / 2, size * 0.83); }
  }, { size, text });
  await p.locator('canvas').screenshot({ path: path.join(HERE, '../app/bilder', fil) });
  await p.close();
}
await bild(1024, 'AppIcon.png', false);
await bild(2732, 'splash.png', true);
await b.close();
console.log('klart');
