// Spelar igenom hela spelet i Chromium (iPhone-storlek): start → namn → tråden → alla pussel + segment → slut.
//   node tools/play-test.mjs [mirror|purge]     (kräver node tools/serve.mjs)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const END = process.argv[2] || 'mirror';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
const LANG = process.argv[3] || 'en';
await p.goto(`http://localhost:${process.env.PORT || 8941}/?voices=${process.env.ROSTER ? 1 : 0}&lang=${LANG}&skram=0&guide=0`);
if (LANG !== 'en') { console.log('(språk ' + LANG + ': bara start + pussel 1–3 + spärren)'); }
await p.click('#go'); await p.waitForSelector('#h', { timeout: 10000 });
await p.fill('#h', 'carl_test'); await p.click('#ok');
await p.evaluate(() => { window.__jup.S.fast = true; });
await p.waitForSelector('text=OPEN THE FILE', { timeout: 30000 }); ok(true, 'tråden: intro-inlägg + OPEN THE FILE');
await p.click('text=OPEN THE FILE');
const N = await p.evaluate(() => window.__jup.SEGMENTS.length);
for (let nr = 1; nr <= N; nr++) {
  const id = await p.evaluate((i) => window.__jup.SEGMENTS[i - 1].id, nr);
  if (nr === 4) { // spärren: segment 4–12 kostar 19 kr
    ok(await p.isVisible('#segs .seg.paid'), 'SEG 4 visar 🔒');
    await p.click('#segs .seg.paid'); await p.waitForSelector('.paywall', { timeout: 5000 });
    await p.screenshot({ path: path.join(HERE, `../shots/play-paywall-${LANG}.png`) });
    ok(true, 'spärren visas vid SEG 4'); await p.click('#later');
    await p.evaluate(() => { window.__jup.opp = true; window.__jup.show('files'); });
  }
  await p.click('#segs .seg.next');
  const def = await p.evaluate((i) => window.__jup.SEGMENTS[i - 1].puzzle, nr);
  if (id === 1) { // riktigt: dra reglagen till målet
    await p.$$eval('.pz-slider input', (els, d) => { els[0].value = Math.round(d.f * 1000); els[1].value = Math.round(d.p * 1000); }, def);
  } else if (def.type === 'spectro') { await p.click(`.pz-opts button:text-is("${def.word}")`); }
  else if (def.type === 'key') { await p.fill('.pz-key input', 'banana'); await p.click('text=DECRYPT'); ok(await p.isVisible('text=KEY REJECTED'), 'fel nyckel avvisas'); await p.fill('.pz-key input', 'Maya'); await p.click('text=DECRYPT'); }
  else await p.evaluate(() => window.__jup.solve());
  await p.waitForSelector('.feedwrap', { timeout: 15000 });
  for (let k = 0; k < 1200 && !(await p.isVisible('.ov-foot')); k++) { await p.click('.feedwrap').catch(() => {}); await p.waitForTimeout(60); }
  ok(await p.isVisible('.ov-foot'), `SEG ${nr} (id ${id}) spelad`);
  if (id === 11) ok((await p.textContent('.chat')).includes('carl_test'), 'SEG 11: spelarens namn i chatten 2011');
  if (id === 12) break;
  await p.click('text=BACK TO FILES');
  if (nr === 1) { // dokumenten: läs det första till slutet
    await p.click('.doc'); await p.waitForSelector('.docbody .btn', { timeout: 20000 }); ok(true, 'dokument läst');
    ok(await p.isVisible('.docbody .btn.primary'), 'NEXT DOCUMENT till nästa olästa');
    await p.click('.docbody .btn:not(.primary)');
  }
}
await p.screenshot({ path: path.join(HERE, '../shots/play-seg12.png') });
await p.click('text=CONTINUE'); await p.waitForSelector('#' + END);
await p.screenshot({ path: path.join(HERE, '../shots/play-choice.png') });
await p.click('#' + END);
await p.waitForSelector('text=START OVER', { timeout: 40000 });
await p.screenshot({ path: path.join(HERE, '../shots/play-end-' + END + '.png') });
ok(true, 'slut: ' + END);
await p.click('#thr'); await p.waitForTimeout(9000);
await p.screenshot({ path: path.join(HERE, '../shots/play-thread-end.png'), fullPage: false });

// ---------- fil 2: GROUND_SHIFT.bin (utbyggnaden 2026-12-14) ----------
// opp=true vid SEG 4 ritade fil 2 i förtid och satte sett2 – nollställ för att testa märket som en ny spelare ser det
await p.evaluate(() => { window.__jup.opp = false; window.__jup.S.sett2 = false; window.__jup.show('files'); });
ok(await p.isVisible('.fil2-h .nytt'), 'fil 2: GROUND_SHIFT.bin öppen med NEW-märke');
await p.evaluate(() => document.querySelector('.fil2-h').scrollIntoView());
await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-lista.png') });
const F2 = await p.evaluate(() => window.__jup.SEGMENTS.filter((s) => s.fil === 2).map((s) => s.id));
for (let k = 0; k < F2.length; k++) {
  if (k === 1) {   // spärren: segment 02–06 i fil 2 kräver köpet
    ok(await p.isVisible('.segs2 .seg.paid'), 'fil 2 SEG 02 visar 🔒');
    await p.click('.segs2 .seg.paid'); await p.waitForSelector('.paywall', { timeout: 5000 });
    await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-paywall.png') });
    ok((await p.textContent('.paywall')).includes('NIGHT SHIFT'), 'fil 2: spärren visas'); await p.click('#later');
    await p.evaluate(() => { window.__jup.opp = true; window.__jup.show('files'); });
  }
  await p.click('.segs2 .seg.next');
  await p.evaluate(() => window.__jup.solve());
  await p.waitForSelector('.feedwrap', { timeout: 15000 });
  let tog = false;
  for (let i = 0; i < 500 && !(await p.isVisible('.ov-foot')); i++) {
    if (!tog && await p.isVisible('.fynd')) { if (k === 0) await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-fynd.png') }); await p.click('.fynd'); tog = true; continue; }
    await p.click('.feedwrap', { position: { x: 5, y: 5 } }).catch(() => {}); await p.waitForTimeout(60);
  }
  ok(await p.isVisible('.ov-foot'), `fil 2 SEG ${k + 1} (id ${F2[k]}) spelad${tog ? ' + föremål taget' : ''}`);
  if (k === 2) await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-seg3.png') });
  if (F2[k] === 24) break;
  await p.click('text=BACK TO FILES');
}
await p.click('text=CONTINUE'); await p.waitForSelector('#seal');
await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-val.png') });
await p.click('#answer'); await p.waitForSelector('#files', { timeout: 40000 });
ok((await p.textContent('.end')).includes('4 / 4') || (await p.textContent('.end')).includes('/ 4'), 'fil 2: slut ON SHIFT, räknas av 4');
await p.click('#files');
const hittade = await p.evaluate(() => Object.keys(window.__jup.S.found).length);
ok(hittade >= 5, `samlingen: ${hittade}/6 föremål tagna`);
await p.evaluate(() => document.querySelector('.personal')?.scrollIntoView());
await p.screenshot({ path: path.join(HERE, '../shots/play-fil2-personal.png') });
ok(await p.isVisible('.personal .kort:not(.last)'), 'personalen: korten upplåsta');
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
