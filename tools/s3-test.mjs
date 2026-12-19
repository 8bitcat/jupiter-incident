// Provar s3 (svara i tråden): tre svar efter senaste segmentet, spelarens inlägg och forumets svar, och hollow_hour som
// citerar svaret tre segment senare.
//   node tools/s3-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/s3-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const spar = { v: 1, guide: { av: true }, handle: 'prov', decoded: { 1: true, 2: true, 3: true }, played: { 1: true, 2: true, 3: true }, read: {}, scares: { notis: true, klocka0: true }, seen: 99, sparrVisad: true };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('s6')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s6', '1'); } }, spar);
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
const U = `http://localhost:${process.env.PORT || 8961}/?voices=0&skram=0&lang=${process.argv[2] || 'en'}`;
await p.goto(U);
await p.waitForSelector('#go', { timeout: 20000 }); await p.click('#go');
await p.waitForSelector('#segs', { timeout: 20000 });
await p.click('[data-tab="thread"]');
await p.waitForSelector('.svar .svar-val', { timeout: 30000 });
const val = await p.$$eval('.svar .svar-val', (bs) => bs.map((b) => b.textContent.trim()));
ok(val.length === 3, 'tre svar: ' + val.join(' | '));
await p.screenshot({ path: SH('val') });
const fore = await p.$$eval('#posts .post', (x) => x.length);
await p.click('.svar .svar-val >> nth=0');
await p.waitForFunction((n) => document.querySelectorAll('#posts .post').length >= n + 2, fore, { timeout: 20000 });
const sista = await p.$$eval('#posts .post', (x) => x.slice(-2).map((e) => e.querySelector('.u').firstChild.textContent + ': ' + e.querySelector('.b').textContent));
ok(sista[0].startsWith('prov: ') && sista[0].includes(val[0]), 'spelarens inlägg: ' + sista[0]);
ok(!sista[1].startsWith('prov'), 'forumet svarar: ' + sista[1]);
ok(!(await p.isVisible('.svar')), 'svarsrutan försvinner efter valet');
await p.screenshot({ path: SH('svar') });
// tre segment senare (svaret gällde segment 3 → FIL1: 3, 13, 4, 5) citerar hollow_hour svaret
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx2.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = false;' }));
const ids = [1, 2, 3, 13, 4, 5], klar = Object.fromEntries(ids.map((i) => [i, true]));
await ctx2.addInitScript((s) => { if (!sessionStorage.getItem('s3')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s3', '1'); } },
  { ...spar, played: klar, decoded: klar, seen: 999, scares: { notis: true, klocka0: true, andning: true }, svar: { 3: 'tro' } });
const q = await ctx2.newPage(); q.on('pageerror', (e) => errs.push(e.message));
await q.goto(U.replace('lang=', 'x=') + '&lang=en'); await q.click('#go'); await q.waitForSelector('#segs'); await q.click('[data-tab="thread"]');
await q.waitForSelector('#posts .post', { timeout: 20000 }); await q.waitForTimeout(800);
const forvantat = 'I believe them. All of it.';
const citat = await q.$$eval('#posts .post', (x) => x.map((e) => e.textContent).filter((s) => s.startsWith('hollow_hour') && s.includes('you said that')));
ok(citat.length === 1 && citat[0].includes(forvantat) && citat[0].includes('prov'), 'hollow_hour citerar: ' + (citat[0] || '–'));
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
