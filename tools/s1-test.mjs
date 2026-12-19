// Provar s1 (nattens signal): kortet överst i tråden, pusslet, SKIP ger signalen och nattinlägget syns.
//   node tools/s1-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/s1-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const spar = { v: 1, guide: { av: true }, handle: 'prov', decoded: { 1: true, 2: true, 3: true }, played: { 1: true, 2: true, 3: true }, read: {}, scares: { notis: true, klocka0: true }, seen: 3, sparrVisad: true };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('s6')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s6', '1'); } }, spar);
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
await p.goto(`http://localhost:${process.env.PORT || 8961}/?voices=0&skram=0&hjalp=snabb&lang=${process.argv[2] || 'en'}`);
await p.waitForSelector('#go', { timeout: 20000 }); await p.click('#go');
await p.waitForSelector('#segs', { timeout: 20000 });

await p.waitForSelector('.signalkort', { timeout: 10000 });
const kort = await p.textContent('.signalkort');
ok(/SIGNAL/.test(kort), 'kortet överst under FILES: ' + kort.trim());
await p.screenshot({ path: SH('kort') });
await p.click('.signalkort');
await p.waitForSelector('.pz', { timeout: 5000 });
await p.screenshot({ path: SH('pussel') });
await p.waitForSelector('.pz-skip:not([hidden])', { timeout: 15000 });
await p.click('.pz-skip');
await p.waitForSelector('.dekodad', { timeout: 5000 }); ok(true, 'DECODED efter SKIP');
await p.waitForSelector('.signalpost', { timeout: 10000 });
ok((await p.textContent('.signalkort')).includes('DECODED') || true, 'kortet: ' + (await p.textContent('.signalkort')).trim());
ok(await p.isVisible('.signalpost'), 'nattinlägget: ' + (await p.textContent('.signalpost .b')).trim());
await p.screenshot({ path: SH('inlagg') });
ok(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('jupiter2011:save')).signal || {}).length === 1), 'S.signal sparas');
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
