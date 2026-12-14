// In-App Event «The Night Shift» i App Store Connect (utbyggnaden 2026-12-14, E5), båda apparna.
// Julafton är berättelsens natt (GROUND_SHIFT.bin, 2011-12-24): synlig i butiken från 17 dec, pågår 24 dec – 6 jan.
// Texterna: app/store/handelse/<locale>.json, bilderna: app/store/handelse/kort.png + detalj.png (tools/handelse-bilder.mjs).
// Skickas in med appversionen: asc-app.mjs skickar versionen, och `skicka <reviewSubmissionId>` här lägger till eventet.
//   node app/tools/asc-handelse.mjs lista|allt [--variant lite]
//   node app/tools/asc-handelse.mjs skicka <reviewSubmissionId> [--variant lite]
//   node app/tools/asc-handelse.mjs skicka-ensam [--variant lite]       eget inskick med bara eventet
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DIR = path.join(HERE, '..', 'store', 'handelse');
const LITEV = process.argv.includes('--variant') && process.argv[process.argv.indexOf('--variant') + 1] === 'lite';
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = LITEV ? '6843678986' : '6843643256';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });

const REF = 'The Night Shift (Christmas 2026)';
// Apple kräver deepLink vid inskick (409 ENTITY_ERROR.ATTRIBUTE.REQUIRED 12-14). Appen har inget URL-schema än, så länken
// går till spelets webbversion (Pages, samma spel, får GROUND_SHIFT.bin med självuppdateringen). Byt till
// jupiterincident://… när ett bygge med CFBundleURLTypes är ute.
const DJUP = 'https://8bitcat.github.io/jupiter-incident/?screen=files';
const TEXT = Object.fromEntries(fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))]));

async function laddaUpp(locId, fil, typ) {
  const buf = fs.readFileSync(fil);
  const r = await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(fil), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: rel('appEventLocalizations', locId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appEventScreenshots/${r.data.id}`, { data: { type: 'appEventScreenshots', id: r.data.id, attributes: { uploaded: true } } });
}

async function eventet(skapa) {
  let ev = (await alla(`/v1/apps/${APP}/appEvents?limit=50`)).find((e) => e.attributes.referenceName === REF);
  if (!ev && skapa) {
    const lander = (await alla('/v1/territories?limit=200')).map((t) => t.id).filter((t) => t !== 'CHN');
    ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: {
      referenceName: REF, deepLink: DJUP, badge: 'MAJOR_UPDATE', primaryLocale: 'en-US', priority: 'HIGH', purpose: 'APPROPRIATE_FOR_ALL_USERS',
      purchaseRequirement: 'IN_APP_PURCHASE',   // första segmentet gratis, resten med köpet groundshift
      territorySchedules: [{ territories: lander, publishStart: '2026-12-17T00:00:00Z', eventStart: '2026-12-24T00:00:00Z', eventEnd: '2027-01-06T23:00:00Z' }],
    }, relationships: { app: rel('apps', APP) } } })).data;
    console.log(`+ event ${ev.id} (${lander.length} länder)`);
  }
  return ev;
}

async function allt(skapa) {
  const ev = await eventet(skapa);
  if (!ev) { console.log('inget event'); return; }
  console.log(`event ${ev.id} ${ev.attributes.eventState}`);
  if (skapa && ev.attributes.deepLink !== DJUP) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: { deepLink: DJUP } } }); console.log('  + deepLink'); }
  const locs = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  const har = Object.fromEntries(locs.map((l) => [l.attributes.locale, l]));
  for (const [loc, t] of Object.entries(TEXT)) {
    let l = har[loc];
    if (!skapa) { console.log(`  ${loc}: ${l ? 'finns' : 'saknas'}`); continue; }
    if (!l) l = (await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale: loc, ...t }, relationships: { appEvent: rel('appEvents', ev.id) } } })).data;
    else await call('PATCH', `/v1/appEventLocalizations/${l.id}`, { data: { type: 'appEventLocalizations', id: l.id, attributes: t } });
    const bilder = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots`);
    const typer = new Set(bilder.map((b) => b.attributes.appEventAssetType));
    if (!typer.has('EVENT_CARD')) await laddaUpp(l.id, path.join(DIR, 'kort.png'), 'EVENT_CARD');
    if (!typer.has('EVENT_DETAILS_PAGE')) await laddaUpp(l.id, path.join(DIR, 'detalj.png'), 'EVENT_DETAILS_PAGE');
    console.log(`  ${loc}: ${t.name} ✓`);
  }
}

const [cmd, arg] = process.argv.slice(2).filter((a, i, l) => a !== '--variant' && l[i - 1] !== '--variant');
console.log(`${LITEV ? 'Lite' : 'Fulla appen'} (${APP})`);
if (cmd === 'lista' || cmd === 'allt') await allt(cmd === 'allt');
else if (cmd === 'skicka' && arg) {
  const ev = await eventet(false); if (!ev) throw new Error('inget event');
  await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', arg), appEvent: rel('appEvents', ev.id) } } });
  console.log(`+ event ${ev.id} i inskicket ${arg}`);
} else if (cmd === 'skicka-ensam') {
  // eget inskick med bara eventet (när appversionen redan granskas eller är ute)
  const ev = await eventet(false); if (!ev) throw new Error('inget event');
  const rs = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appEvent: rel('appEvents', ev.id) } } });
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ event ${ev.id} inskickat för granskning (inskick ${rs.id})`);
} else { console.log('kommandon: lista | allt | skicka <reviewSubmissionId> | skicka-ensam  [--variant lite]'); process.exit(1); }
