// Skärmbilder i iPhone-storlek + konsolfel: node tools/shot.mjs   (kräver node tools/serve.mjs igång)
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const require = createRequire('D:/GamesProjects/eldvakt/tools/_npm/');
const { chromium } = require('playwright');
const b = await chromium.launch();
const B = 'http://localhost:8941/';
const errs = [];
const jobs = (process.argv[2] ? process.argv.slice(2) : ['boot:', 'thread:?screen=thread&unlock=all', 'files:?screen=files', 'pz1:?pz=1', 'pz3:?pz=3', 'pz4:?pz=4', 'pz12:?pz=12', 'seg1:?seg=1@9000', 'seg3:?seg=3@12000', 'seg4:?seg=4@26000', 'seg7:?seg=7@14000', 'seg11:?seg=11@30000', 'seg12:?seg=12@8000']);
for (const j of jobs) {
  const [name, rest] = j.split(/:(.*)/s); const [q, wait] = rest.split('@');
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
  await p.goto(B + q); await p.waitForTimeout(+(wait || 1500));
  await p.screenshot({ path: path.join(OUT, name + '.png') }); await p.close();
}
await b.close();
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga konsolfel');
