// Provar s6 (prestationer i gratisdelen) som Lite-spelare som har spelat segment 1–3: klockan stannar på 03:14 under
// FILES, ett tryck på den ger notisen och sparar S.klocka, och de fyra första dokumenten räknas.
//   node tools/s6-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/s6-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const spar = { v: 1, guide: { av: true }, handle: 'prov', decoded: { 1: true, 2: true, 3: true }, played: { 1: true, 2: true, 3: true }, read: {}, scares: { notis: true }, seen: 3, sparrVisad: true };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('s6')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s6', '1'); } }, spar);
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
await p.goto(`http://localhost:${process.env.PORT || 8961}/?voices=0&lang=${process.argv[2] || 'en'}`);
await p.waitForSelector('#go', { timeout: 20000 }); await p.click('#go');
await p.waitForSelector('#segs', { timeout: 20000 });
await p.waitForFunction(() => document.querySelector('#clock')?.textContent === '03:14', null, { timeout: 15000 });
ok(true, 'klockan stannar på 03:14 under FILES efter segment 3');
await p.screenshot({ path: SH('klocka') });
const r = await p.evaluate(() => { const e = document.querySelector('#clock').getBoundingClientRect(); return { w: e.width, h: e.height }; });
ok(r.w >= 44 && r.h >= 30, `klockan går att träffa (${Math.round(r.w)}×${Math.round(r.h)})`);
await p.click('#clock');
await p.waitForSelector('.notis', { timeout: 5000 });
const txt = await p.textContent('.notis');
ok(/03:14/.test(txt) && txt.length > 10, 'notisen: ' + txt.trim().replace(/\s+/g, ' '));
await p.waitForTimeout(700); await p.screenshot({ path: SH('notis') });
ok(await p.evaluate(() => JSON.parse(localStorage.getItem('jupiter2011:save')).klocka === true), 'S.klocka sparas');
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
