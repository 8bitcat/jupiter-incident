// Köpet i App Store Connect via API (anpassad från D:\StrengthStretching\tools\asc-iap.mjs).
// Carl 2026-12-06: «gör så att den kostar 19 kr … att öppna längre än tre». En NON_CONSUMABLE som låser upp segment 4–12.
// USA är basland (Carl 12-06: «kör usa som base country») med $1.99 (Carl 12-06, = 29 kr i Sverige); Apple räknar om övriga länder. Alla länder utom Kina. Appens sida: js/kop.js.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar aldrig in något.
//   node app/tools/asc-iap.mjs lista          vad som finns
//   node app/tools/asc-iap.mjs allt           skapa det som saknas: produkt, språk, pris, länder, bild, Review Notes
//   node app/tools/asc-iap.mjs bild <fil>     byt granskningsbild
//   node app/tools/asc-iap.mjs bort           ta köpet ur försäljning i alla länder (Carl 12-08: appen kostar $2.99 och allt ingår,
//                                              «Köp i appar» ska bort ur butiken). Köpet finns kvar, Återställ fungerar.
//   node app/tools/asc-iap.mjs pris           sätt om priset (USA bas, $1.99) – ersätter det gamla schemat
//   … --variant lite                          Lite-appens eget köp (Carl 2026-12-10: «lägga in alla i lite och låta det kosta 2.99
//                                              att köpa resten av kapitlen»): io.eightbitcat.jupiterincident.lite.fullfile, $2.99, segment 4–18
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const LITEV = process.argv.includes('--variant') && process.argv[process.argv.indexOf('--variant') + 1] === 'lite';
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = LITEV ? '6843678986' : '6843643256';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, process.argv.includes('groundshift') ? 'iap-groundshift' : 'iap', 'granskning.png');   // node tools/skarmbilder.mjs --iap tar den
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (p) => p.catch((e) => { if (e.status === 404) return null; throw e; });

const REVIEW0 = LITEV ? 'Segments 1–3 of the recording are free. Tap segment 04 on the FILES tab (it shows "UNLOCK") to open the unlock screen with "UNLOCK THE FULL FILE" (StoreKit price) and "RESTORE PURCHASE". The purchase is a one-time non-consumable that unlocks segments 4–18 and both endings. Restore is also under Settings (gear icon, top right). The key for the last segment is MAYA.' : 'Segments 1–3 of the recording are free. Tap segment 04 on the FILES tab (it shows "UNLOCK") to open the unlock screen with "UNLOCK THE FULL FILE" (StoreKit price) and "RESTORE PURCHASE". The purchase is a one-time non-consumable that unlocks segments 4–12 and both endings. Restore is also under Settings (gear icon, top right). The key for the last segment is MAYA.';
// --produkt groundshift: utbyggnaden GROUND_SHIFT.bin (2026-12-14, «Expandera allt»), $1.99 i båda apparna, egna texter i
// app/store/iap-groundshift/<locale>.json
const GS = process.argv.includes('--produkt') && process.argv[process.argv.indexOf('--produkt') + 1] === 'groundshift';
const REVIEW_GS = 'New content: GROUND_SHIFT.bin. Open Settings (gear icon, top right) and tap UNLOCK next to "GROUND_SHIFT.bin" to see the purchase screen (StoreKit price) with RESTORE PURCHASE. In the game the file appears on the FILES tab below the first file once an ending is reached; its first segment is free, the purchase unlocks segments 2–6, two endings and the evidence collection. One-time non-consumable.';
const REVIEW = GS ? REVIEW_GS : REVIEW0;
const P = GS
  ? { namn: LITEV ? 'Ground Shift File (Lite)' : 'Ground Shift File', sku: LITEV ? 'io.eightbitcat.jupiterincident.lite.groundshift' : 'io.eightbitcat.jupiterincident.groundshift', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Ground Shift File', 'The night shift: 5 segments, 2 new endings.'] } }
  : LITEV
  ? { namn: 'Full File (Lite)', sku: 'io.eightbitcat.jupiterincident.lite.fullfile', typ: 'NON_CONSUMABLE', usd: 2.99, loc: { 'en-US': ['Full File', 'Unlock segments 4–18 and both endings.'] } }
  : { namn: 'Full File', sku: 'io.eightbitcat.jupiterincident.fullfile', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Full File', 'Unlock segments 4–12 and both endings.'] } };
// övriga språk: app/store/iap/<locale>.json = { name, description } (översättarna skriver dem)
const IAPMAPP = path.join(STORE, GS ? 'iap-groundshift' : 'iap');
if (fs.existsSync(IAPMAPP)) {
  for (const f of fs.readdirSync(IAPMAPP).filter((x) => x.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(IAPMAPP, f), 'utf8')); P.loc[f.slice(0, -5)] = [j.name, LITEV && !GS ? j.description.replace('4–12', '4–18') : j.description];
  }
}
for (const [l, [n, d]] of Object.entries(P.loc)) { if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`); }

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.length + ' st: ' + loc.map((l) => l.attributes.locale).sort().join(' '), pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

async function sattPris(id) {
  const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
  const pt = pts.map((p) => ({ id: p.id, pris: +p.attributes.customerPrice })).sort((a, b) => Math.abs(a.pris - P.usd) - Math.abs(b.pris - P.usd))[0];
  if (!pt) throw new Error('inga prispunkter i USD');
  await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
  console.log(`  + pris $${pt.pris} (USA bas)`);
}

const cmd = process.argv.slice(2).find((a, i, l) => !a.startsWith('--') && l[i - 1] !== '--variant') || 'lista';
if (cmd === 'pris') { for (const iap of (await befintliga()).filter((x) => x.attributes.productId === P.sku)) { await sattPris(iap.id); console.log(await status(iap)); } }
if (cmd === 'bort') { for (const iap of (await befintliga()).filter((x) => x.attributes.productId === P.sku)) {
  await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: false }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: iap.id } }, availableTerritories: { data: [] } } } });
  console.log('✓ ur försäljning:', P.sku); console.log(await status(iap)); } }
if (cmd === 'lista') { const l = await befintliga(); for (const iap of l) console.log(await status(iap)); if (!l.length) console.log('(inget köp än)'); }
if (cmd === 'bild') {
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId === P.sku)) {
    const b = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (b?.data) await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${b.data.id}`);
    console.log(await laddaUppBild(iap.id, process.argv[3] || BILD));
  }
}
if (cmd === 'allt') {
  let iap = (await befintliga()).find((x) => x.attributes.productId === P.sku);
  if (!iap) {
    iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, reviewNote: REVIEW, familySharable: false }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
    console.log(`+ skapad: ${P.sku} (${iap.id})`);
  } else if (iap.attributes.reviewNote !== REVIEW) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: REVIEW } } }); console.log('~ Review Notes');
  }
  const id = iap.id;
  const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  for (const [locale, [name, description]] of Object.entries(P.loc)) {
    const fin = har.find((x) => x.attributes.locale === locale);
    if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name}`); }
    else if (fin.attributes.name !== name || fin.attributes.description !== description) { await call('PATCH', `/v1/inAppPurchaseLocalizations/${fin.id}`, { data: { type: 'inAppPurchaseLocalizations', id: fin.id, attributes: { name, description } } }); console.log(`  ~ ${locale}: ${name}`); }
  }
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  if (!sched?.data) await sattPris(id);
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  if (!avail?.data) {
    const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');
    await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: false }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } });
    console.log(`  + ${terr.length} länder (utan Kina)`);
  }
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  if (!bild?.data && fs.existsSync(BILD)) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
  else if (!bild?.data) console.log('  (granskningsbild saknas: kör node tools/skarmbilder.mjs --iap)');
  console.log('--- läget nu:', await status(iap));
}
