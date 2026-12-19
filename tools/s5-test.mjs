// Provar s5 (bevistavlan): raden under FILES, låsta kort, fel koppling skakar, rätt koppling ger en slutsats, alla fyra öppnar
// board_notes.txt.
//   node tools/s5-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/s5-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const ids = [1, 2, 3, 13, 4, 5, 14, 6, 7], klar = Object.fromEntries(ids.map((i) => [i, true]));
const spar = { v: 1, guide: { av: true }, handle: 'prov', decoded: klar, played: { 1: true, 2: true }, read: {}, scares: { notis: true }, seen: 999, sparrVisad: true };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('s5')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s5', '1'); } }, spar);
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
await p.goto(`http://localhost:${process.env.PORT || 8961}/?voices=0&skram=0&lang=${process.argv[2] || 'en'}`);
await p.waitForSelector('#go', { timeout: 20000 }); await p.click('#go'); await p.waitForSelector('#segs');
ok((await p.textContent('.tavlarad')).includes('0/4'), 'raden under FILES: ' + (await p.textContent('.tavlarad')).trim());
await p.click('.tavlarad'); await p.waitForSelector('.tv-kort');
const last = await p.$$eval('.tv-kort.last', (x) => x.length);
ok(last === 4, `låsta kort efter segment 1–2: ${last}`);
await p.screenshot({ path: SH('tavla') });
await p.click('[data-kort="svar29"]'); await p.click('[data-kort="rost"]');
ok((await p.$$eval('.tv-kort.kopplad', (x) => x.length)) === 0, 'fel koppling ger ingen tråd');
await p.click('[data-kort="svar29"]'); await p.click('[data-kort="ljus27"]');
ok((await p.$$eval('.tv-kort.kopplad', (x) => x.length)) === 2, 'rätt koppling: ' + (await p.textContent('.tv-slutsatser')).trim());
await p.click('[data-kort="rost"]'); await p.click('[data-kort="konto"]');
await p.screenshot({ path: SH('tva') });
// alla fyra: spela fram till segment 7 (id 13 och 7 låser upp resten)
await p.evaluate((k) => { window.__jup.S.played = k; }, klar);
await p.click('.x'); await p.click('.tavlarad'); await p.waitForSelector('.tv-kort');
await p.click('[data-kort="utsida"]'); await p.click('[data-kort="insida"]');
await p.click('[data-kort="koj"]'); await p.click('[data-kort="lucka"]');
ok(await p.isVisible('.tavla .btn.fill'), 'alla fyra kopplade: ' + (await p.textContent('.tavla .btn.fill')).trim());
await p.screenshot({ path: SH('alla') });
await p.click('.tavla .btn.fill'); await p.waitForSelector('.docbody .docline'); await p.click('.docbody'); await p.waitForTimeout(800);
const dok = await p.$$eval('.docbody .docline', (x) => x.map((e) => e.textContent));
ok(dok.length === 7 && dok[1].startsWith('—'), 'board_notes.txt: ' + dok.slice(-2).join(' / '));
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
