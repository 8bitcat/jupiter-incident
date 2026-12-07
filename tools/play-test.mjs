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
await p.goto(`http://localhost:8941/?voices=${process.env.ROSTER ? 1 : 0}&lang=${LANG}&skram=0`);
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
  for (let k = 0; k < 400 && !(await p.isVisible('.ov-foot')); k++) { await p.click('.feedwrap').catch(() => {}); await p.waitForTimeout(60); }
  ok(await p.isVisible('.ov-foot'), `SEG ${nr} (id ${id}) spelad`);
  if (id === 11) ok((await p.textContent('.chat')).includes('carl_test'), 'SEG 11: spelarens namn i chatten 2011');
  if (id === 12) break;
  await p.click('text=BACK TO FILES');
  if (nr === 1) { // dokumenten: läs det första till slutet
    await p.click('.doc'); await p.waitForSelector('.docbody .btn', { timeout: 20000 }); ok(true, 'dokument läst');
    await p.click('.docbody .btn');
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
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
