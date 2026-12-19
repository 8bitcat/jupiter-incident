// Provar rapportens ändringar (19 dec) som en ny Lite-spelare i iPhone-storlek, med skärmbilder i shots/r-*.png:
// guiden (5 steg på riktiga tryck), hjälpen och SKIP i pusslet, DECODED, NEXT i slutet av segmentet, fillistan med de
// skadade raderna ihopfällda, spärren efter segment 3 (en gång) och ⚙ utan GROUND_SHIFT.bin.
//   node tools/rapport-test.mjs        (kräver node tools/serve.mjs; PORT=8961)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SH = (n) => path.join(HERE, '../shots/r-' + n + '.png');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.route('**/js/variant.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const LITE = true;' }));
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
await p.goto(`http://localhost:${process.env.PORT || 8961}/?voices=0&lang=${process.argv[2] || 'en'}&skram=0&hjalp=snabb`);
const steg = async (n) => { await p.waitForSelector('.guide .g-bubbla', { timeout: 30000 }); const tx = await p.textContent('.g-bubbla b'); ok(tx.includes(`${n} / 5`), `guiden steg ${n}: ${tx.trim()}`); };
const blockerar = async (x, y) => p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className || '', [x, y]);
await steg(1); await p.screenshot({ path: SH('guide1') });
ok((await blockerar(195, 60)) === 'g-dim', 'guiden tonar ner och spärrar resten av skärmen');
await p.click('#go'); await p.waitForSelector('#h', { timeout: 10000 });
await steg(2); await p.screenshot({ path: SH('guide2') });
ok((await blockerar(195, await p.evaluate(() => { const r = document.querySelector('#h').getBoundingClientRect(); return r.y + r.height / 2; }))) === 'handle-in', 'guiden steg 2: namnfältet går att skriva i');
await p.fill('#h', 'carl_test'); await p.click('#ok');
await p.waitForTimeout(800); await p.mouse.click(195, 300);   // a6: tryck i tråden visar allt
await p.waitForSelector('#posts > .btn.primary', { timeout: 3000 }); ok(true, 'tråden: ett tryck visar alla inlägg direkt');
await steg(3); await p.screenshot({ path: SH('guide3') });
await p.click('#posts > .btn.primary');
await steg(4); await p.screenshot({ path: SH('guide4') });
ok(await p.isVisible('.seg.skadade'), 'fillistan: de skadade segmenten är ihopfällda');
ok(!(await p.isVisible('.segs2')), 'fillistan: GROUND_SHIFT.bin är en rad tills den öppnas');
await p.click('#segs .seg.next');
await steg(5); await p.screenshot({ path: SH('guide5') });
await p.dispatchEvent('.pz-slider input >> nth=0', 'pointerdown');
await p.waitForTimeout(300); ok(!(await p.isVisible('.guide')), 'guiden klar efter fem steg');
await p.waitForSelector('.pz-hint', { timeout: 5000 }); ok(await p.isVisible('.pz-mal'), 'ledtråden visar målet på reglaget');
await p.waitForSelector('.pz-skip', { timeout: 5000 }); await p.screenshot({ path: SH('hjalp') });
ok(true, 'SKIP kommer efter ledtråden');
// lös på riktigt så DECODED syns
const def = await p.evaluate(() => window.__jup.SEGMENTS[0].puzzle);
await p.$$eval('.pz-slider input', (els, d) => { els[0].value = Math.round(d.f * 1000); els[1].value = Math.round(d.p * 1000); }, def);
await p.waitForSelector('.dekodad', { timeout: 8000 }); await p.screenshot({ path: SH('decoded') }); ok(true, 'DECODED-stämpeln');
await p.waitForSelector('.skylt', { timeout: 8000 }); await p.screenshot({ path: SH('skylt') }); ok(true, 'skylten «Tap the video to skip a line»');
const spela = async () => { for (let k = 0; k < 1500 && !(await p.isVisible('.ov-foot')); k++) { await p.click('.feedwrap', { position: { x: 5, y: 5 } }).catch(() => {}); await p.waitForTimeout(50); } };
await spela(); await p.waitForTimeout(600); await p.screenshot({ path: SH('slut1') });
ok((await p.textContent('.ov-foot .btn.fill')).includes('NEXT: DECODE SEG 02'), 'slutet av segment 1: NEXT: DECODE SEG 02');
await p.click('.ov-foot .btn.fill');
await p.waitForSelector('.pz-photo', { timeout: 5000 }); ok(true, 'Lite segment 2 = fotot (m3)');
await p.evaluate(() => window.__jup.solve()); await p.waitForSelector('.feedwrap', { timeout: 8000 }); await spela();
await p.click('.ov-foot .btn.fill');
await p.waitForSelector('.pz-canvas', { timeout: 5000 }); ok((await p.evaluate(() => window.__jup.SEGMENTS[2].puzzle.type)) === 'motion', 'Lite segment 3 = rörelsen (m3)');
await p.evaluate(() => window.__jup.solve()); await p.waitForSelector('.feedwrap', { timeout: 8000 }); await spela();
ok((await p.textContent('.ov-foot .btn.fill')).includes('SEG 04'), 'slutet av segment 3: NEXT: SEG 04 · 🔒');
await p.waitForSelector('.paywall', { timeout: 5000 }); await p.waitForTimeout(600); await p.screenshot({ path: SH('sparr') });
ok(true, 'spärren kommer av sig själv efter segment 3 (p2)');
ok((await p.textContent('.paywall')).includes('Your progress and handle stay'), 'spärren säger vad som ingår (u5)');
ok(await p.isVisible('.paywall .fill'), 'köpknappen är fylld');
await p.click('#later'); await p.waitForTimeout(400);
ok(await p.isVisible('#posts'), 'NOT NOW går till tråden');
await p.evaluate(() => window.__jup.show('files')); await p.waitForTimeout(1200); await p.screenshot({ path: SH('filer') });
ok(await p.isVisible('#segs .seg.paid'), 'segment 04 visar 🔒 UNLOCK');
await p.evaluate(() => window.__jup.show('settings')); await p.screenshot({ path: SH('installningar') });
ok(!(await p.isVisible('#unl2')), '⚙ i Lite säljer inte GROUND_SHIFT.bin före hela filen (p5)');
ok(await p.isVisible('#guide'), '⚙ har How to play');
const S = await p.evaluate(() => window.__jup.S);
ok(S.sparrVisad === true, 'spärren efter segment 3 visas bara en gång');
await p.click('#guide'); await steg(1); ok(true, 'How to play startar guiden igen');
console.log(errs.length ? '✗ konsolfel:\n' + errs.join('\n') : '✓ inga konsolfel'); if (errs.length) process.exitCode = 1;
await b.close();
