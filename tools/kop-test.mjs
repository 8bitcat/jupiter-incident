// Köptratten i statistiken (stats8 format 2, 19 dec 2026): spärr → köpförsök → händelserna i sändningen.
// Låtsas vara iPhone-appen (falsk Capacitor + StoreKit) och fångar sändningarna till stats.8bitcat.io.
// Kropparna kontrolleras här. Med SERVER=1 skickas de också till servern som Jupiters egen provapp «prov-jupiter»
// (allt som börjar med prov- är provdata sedan 19 dec), och efteråt raderas bara prov-jupiter. Radera aldrig andras prov.
//   node tools/serve.mjs <port> &  PORT=<port> [SERVER=1] node tools/kop-test.mjs [lite|full]
import { createRequire } from 'node:module';
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const VARIANT = process.argv[2] || 'lite', LITE = VARIANT === 'lite';
const BAS = `http://localhost:${process.env.PORT || 8941}`;
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const kroppar = [], server = [], PROV = 'prov-jupiter';
await ctx.route('https://stats.8bitcat.io/p', async (r) => {
  const k = JSON.parse(r.request().postData() || '{}'); kroppar.push(k);
  if (process.env.SERVER === '1') {
    const res = await fetch('https://stats.8bitcat.io/p', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...k, a: PROV }) });
    server.push(res.status);
  }
  r.fulfill({ status: 200, body: 'ok' });
});
await ctx.route(/apps\.apple\.com/, (r) => r.fulfill({ status: 204, body: '' }));   // länkarna öppnas inte på riktigt
if (LITE) await ctx.route(/\/js\/variant\.js$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export const LITE = true;' }));
await ctx.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  const lage = () => window.__lage || 'ok';
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases: {
    getProducts: async ({ productIdentifiers }) => (window.__ingenProdukt ? { products: [] }
      : { products: productIdentifiers.map((id) => ({ identifier: id, priceString: '29,00 kr', price: 29, currencyCode: 'SEK' })) }),
    purchaseProduct: async ({ productIdentifier }) => {
      const l = lage();
      if (l === 'avbrutet') throw new Error('User cancelled the purchase');
      if (l === 'vantar') throw new Error('Purchase is pending');
      if (l === 'fel') throw new Error('Network error XYZ');
      return { productIdentifier };
    },
    restorePurchases: async () => ({}), getPurchases: async () => ({ purchases: [] }), addListener: () => {},
  } } };
});
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${BAS}/?voices=0&lang=en&skram=0`);
await p.waitForFunction(() => window.__jup && window.stats8);
const vanta = () => p.waitForTimeout(2600);   // stats8 skickar 1,5 s efter senaste händelsen
const alla = () => kroppar.flatMap((k) => k.h || []).map((e) => (typeof e === 'string' ? { n: e } : e));   // utan fält = sträng
const finns = (n, f = {}) => alla().some((e) => e.n === n && Object.entries(f).every(([k, v]) => e[k] === v));

const sku = LITE ? 'io.eightbitcat.jupiterincident.lite.fullfile' : 'io.eightbitcat.jupiterincident.fullfile';
const sku2 = LITE ? 'io.eightbitcat.jupiterincident.lite.groundshift' : 'io.eightbitcat.jupiterincident.groundshift';
const kop = async (fn, lage) => {
  await p.evaluate((l) => { window.__lage = l; }, lage);
  await p.evaluate(fn);
  await p.waitForSelector('#buy'); await p.click('#buy'); await p.waitForTimeout(300);
  await p.evaluate(() => { const o = document.querySelector('.x'); o && o.click(); });
};
if (LITE) {
  for (const l of ['avbrutet', 'vantar', 'fel']) await kop(() => window.__jup.paywall(null), l);
  await kop(() => window.__jup.paywall(null), 'ok');
}
await kop(() => window.__jup.paywall2(null), 'ok');
await vanta();
if (LITE) {
  ok(finns('butik_oppnad', { plats: 'seg' }), 'butik_oppnad plats=seg (spärren i Lite)');
  ok(finns('kop_start', { sku, plats: 'seg' }), 'kop_start med sku och plats');
  ok(finns('kop_avbrutet', { sku, orsak: 'avbrutet' }), 'kop_avbrutet');
  ok(finns('kop_vantar', { sku }), 'kop_vantar');
  ok(alla().some((e) => e.n === 'kop_fel' && e.sku === sku && /Network error/.test(e.fel || '')), 'kop_fel med feltext');
  ok(finns('kop', { sku, pris: 29, valuta: 'SEK', plats: 'seg' }), 'kop med pris 29 SEK och plats');
}
ok(finns('butik_oppnad', { plats: 'gs_seg' }), 'butik_oppnad plats=gs_seg (GROUND_SHIFT)');
ok(finns('kop', { sku: sku2, pris: 29, valuta: 'SEK', plats: 'gs_seg' }), 'kop GROUND_SHIFT med pris och plats');
ok(!kroppar.some((k) => (k.h || []).some((e) => e === 'kop' || e === 'kop2')), 'inga gamla köpnamn (kop/kop2 som sträng)');

// Inställningarna: Återställ köp + betygsknappen
await p.evaluate(() => window.__jup.show('settings'));
await p.waitForTimeout(300);
const harRst = !!(await p.$('#rst'));   // fullversionen: knappen syns inte när allt redan är köpt
if (harRst) await p.click('#rst');
if (await p.$('#rate')) { await p.click('#rate'); }
await vanta();
ok(alla().filter((e) => e.n === 'aterstall').length === (harRst ? 1 : 0), `aterstall bara när spelaren trycker, inte den tysta vid start (knappen ${harRst ? 'fanns' : 'dold, allt köpt'})`);
ok(kroppar.flatMap((k) => k.h || []).some((e) => e === 'betyg_knapp' || e?.n === 'betyg_knapp'), 'betyg_knapp');

if (LITE) {
  // Lite utan produkt (före godkännandet): länken till fullversionen
  const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errs.push(e.message));
  await p2.addInitScript(() => { window.__ingenProdukt = true; });
  await p2.goto(`${BAS}/?voices=0&lang=en&skram=0`);
  await p2.waitForFunction(() => window.__jup && window.stats8);
  await p2.evaluate(() => window.__jup.paywall(null));
  await p2.waitForSelector('#get');
  const href = await p2.getAttribute('#get', 'href');
  ok(/apps\.apple\.com\/app\/id6843643256\?pt=129555837&ct=jil-full&mt=8$/.test(href), 'GET THE FULL VERSION har kampanjkoden: ' + href);
  await p2.evaluate(() => document.querySelector('#get').addEventListener('click', (e) => e.preventDefault(), { capture: false }));
  await p2.click('#get'); await p2.waitForTimeout(2600);
  ok(finns('full_visad', { plats: 'seg' }), 'full_visad plats=seg');
  ok(finns('full_tryck', { plats: 'seg' }), 'full_tryck plats=seg');
}
ok(kroppar.length > 0 && kroppar.every((k) => k.a === (LITE ? 'jupiter-incident-lite' : 'jupiter-incident') && k.p === 'ios' && k.sn >= 1), `kropparna: app, plattform ios och sn (${kroppar.length} st)`);
if (process.env.SERVER === '1') {
  ok(server.length > 0 && server.every((s) => s >= 200 && s < 300), `servern tog emot alla som ${PROV} (${server.join(',')})`);
  const { readFileSync } = await import('node:fs'), { homedir } = await import('node:os');
  const nyckel = readFileSync(`${homedir()}/.secrets/stats-nyckel.txt`, 'utf8').trim();
  await new Promise((r) => setTimeout(r, 1500));
  const rap = await (await fetch(`https://stats.8bitcat.io/r?nyckel=${nyckel}&app=${PROV}&alla=1&dagar=2`)).json();
  const t = (rap[PROV] || rap.appar?.[PROV] || rap).kop_tratt;
  ok(t?.kop_start?.antal > 0 && t?.kop?.antal > 0, `servern räknar köptratten (kop_start ${t?.kop_start?.antal}, kop ${t?.kop?.antal})`);
  const rad = await (await fetch(`https://stats.8bitcat.io/radera?nyckel=${nyckel}&app=${PROV}`, { method: 'POST' })).json();
  ok(rad.ok && rad.app === PROV, `bara ${PROV} raderad (${rad.rader} rader)`);
}
ok(!errs.length, 'inga JS-fel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
