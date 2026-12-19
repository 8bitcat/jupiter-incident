// Provar s4 (andra genomspelningen): tråden minns förra slutet och hollow_hour säger spelarens namn i segment 1.
//   node tools/s4-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/s4-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const spar = { v: 1, guide: { av: true }, handle: 'prov', decoded: { 1: true }, played: {}, read: {}, scares: {}, seen: 0, runs: 1, forraSlut: 'mirror', endings: { mirror: true }, sparrVisad: true };
await ctx.addInitScript((s) => { if (!sessionStorage.getItem('s4')) { localStorage.setItem('jupiter2011:save', JSON.stringify(s)); sessionStorage.setItem('s4', '1'); } }, spar);
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
await p.goto(`http://localhost:${process.env.PORT || 8961}/?voices=0&skram=0&lang=${process.argv[2] || 'en'}`);
await p.waitForSelector('#go', { timeout: 20000 }); await p.click('#go');
await p.waitForSelector('#segs', { timeout: 20000 }); await p.click('[data-tab="thread"]');
await p.click('#view').catch(() => {}); await p.waitForTimeout(1500); await p.click('#view').catch(() => {});
await p.waitForFunction(() => [...document.querySelectorAll('#posts .post')].some((e) => e.textContent.includes('welcome back')), null, { timeout: 30000 });
const tr = await p.$$eval('#posts .post', (x) => x.map((e) => e.textContent).filter((s) => /welcome back|mirrored it last time|look different/.test(s)));
ok(tr.length === 3 && tr[0].includes('prov'), 'tråden minns: ' + tr.map((s) => s.slice(0, 60)).join(' | '));
await p.screenshot({ path: SH('trad') });
await p.click('[data-tab="files"]'); await p.waitForSelector('#segs .seg');
await p.click('#segs .seg >> nth=0'); await p.waitForSelector('.feedwrap', { timeout: 10000 });
for (let k = 0; k < 1500 && !(await p.isVisible('.ov-foot')); k++) { await p.click('.feedwrap', { position: { x: 5, y: 5 } }).catch(() => {}); await p.waitForTimeout(50); }
const chatt = await p.$$eval('.chat .l, #chat .l', (x) => x.map((e) => e.textContent).filter((s) => s.includes('hollow_hour') && s.includes('prov')));
ok(chatt.length >= 1, 'hollow_hour i segment 1: ' + (chatt[0] || '–'));
await p.screenshot({ path: SH('chatt') });
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
