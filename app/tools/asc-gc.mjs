// Game Center i App Store Connect via API (utbyggnaden 2026-12-14, E5): prestationer + topplista, båda apparna.
// Id:n och poäng måste stämma med js/gc.js. Texterna: app/store/gc/<locale>.json, bilderna: app/store/gc/bilder/<id>.png
// (python tools/gc-bilder.py). API v2: varje prestation/topplista har versioner; språk och bilder hör till versionen.
// Första gången skickas de i samma reviewSubmission som appversionen (kommandot `skicka`).
// Nyckelfilen läses bara för att signera anropen – den skrivs aldrig ut.
//   node app/tools/asc-gc.mjs lista [--variant lite]              vad som finns (versioner, språk, bilder)
//   node app/tools/asc-gc.mjs allt  [--variant lite]              skapa det som saknas
//   node app/tools/asc-gc.mjs koppla <appversion> [--variant lite]  slå på Game Center för appversionen (t.ex. 1.4)
//   node app/tools/asc-gc.mjs skicka <reviewSubmissionId> [--variant lite]  lägg alla versioner som väntar i inskicket
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), GC = path.join(HERE, '..', 'store', 'gc');
const LITEV = process.argv.includes('--variant') && process.argv[process.argv.indexOf('--variant') + 1] === 'lite';
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = LITEV ? '6843678986' : '6843643256';
const PRE = LITEV ? 'io.eightbitcat.jupiterincident.lite.' : 'io.eightbitcat.jupiterincident.';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  // 429 (Apple: för många anrop – 9 prestationer × 15 språk × bild blir många): vänta och försök igen
  if (r.status === 429 && forsok < 8) { await new Promise((res) => setTimeout(res, 30000 * (forsok + 1))); return call(method, p, body, forsok + 1); }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (p) => p.catch((e) => { if (e.status === 404) return null; throw e; });
const rel = (type, id) => ({ data: { type, id } });

// id (efter PRE) → poäng, syns före (gömda slut visas inte)
const PRESTATIONER = {
  'file1': [50, true], 'file2': [100, true], 'reel15': [100, true],
  'ending.silence': [50, false], 'ending.chorus': [50, false], 'ending.one': [100, false], 'ending.onshift': [100, false],
  'evidence.first': [25, true], 'evidence.all': [100, true],
  'decode.first': [10, true], 'docs.first': [25, true], 'clock.0314': [25, false],   // s6, gratisdelen
};
const TOPPLISTOR = { 'groundshift.time': { defaultFormatter: 'ELAPSED_TIME_SECOND', submissionType: 'BEST_SCORE', scoreSortType: 'ASC', scoreRangeStart: '1', scoreRangeEnd: '86400', visibility: 'SHOW_FOR_ALL' } };
const TEXT = Object.fromEntries(fs.readdirSync(GC).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(GC, f), 'utf8'))]));
const NAMN = (id) => `${LITEV ? 'Lite ' : ''}${TEXT['en-US'].achievements[id]?.name || TEXT['en-US'].leaderboards[id]?.name}`;

async function detalj(skapa) {
  const d = await tyst404(call('GET', `/v1/apps/${APP}/gameCenterDetail`));
  if (d?.data) return d.data.id;
  if (!skapa) return null;
  const n = await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } });
  console.log('+ Game Center påslaget för appen'); return n.data.id;
}
const senaste = (vs) => vs.sort((a, b) => (b.attributes.version || 0) - (a.attributes.version || 0))[0];

async function laddaUppBild(locId, fil) {
  const buf = fs.readFileSync(fil);
  const r = await call('POST', '/v2/gameCenterAchievementImages', { data: { type: 'gameCenterAchievementImages', attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships: { localization: rel('gameCenterAchievementLocalizations', locId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v2/gameCenterAchievementImages/${r.data.id}`, { data: { type: 'gameCenterAchievementImages', id: r.data.id, attributes: { uploaded: true } } });
  return r.data.id;
}

async function prestationer(did, skapa) {
  const finns = await alla(`/v1/gameCenterDetails/${did}/gameCenterAchievementsV2?limit=200`);
  const per = Object.fromEntries(finns.map((a) => [a.attributes.vendorIdentifier, a]));
  for (const [id, [points, syns]] of Object.entries(PRESTATIONER)) {
    const vid = PRE + id;
    let a = per[vid];
    if (!a && skapa) {
      a = (await call('POST', '/v2/gameCenterAchievements', {
        data: { type: 'gameCenterAchievements', attributes: { referenceName: NAMN(id), vendorIdentifier: vid, points, showBeforeEarned: syns, repeatable: false },
          relationships: { gameCenterDetail: rel('gameCenterDetails', did), versions: { data: [{ type: 'gameCenterAchievementVersions', id: '${v1}' }] } } },
        included: [{ type: 'gameCenterAchievementVersions', id: '${v1}' }],
      })).data;
      console.log(`+ prestation ${vid} (${points} p)`);
    }
    if (!a) { console.log(`  saknas: ${vid}`); continue; }
    const v = senaste(await alla(`/v2/gameCenterAchievements/${a.id}/versions?limit=50`));
    const locs = await alla(`/v2/gameCenterAchievementVersions/${v.id}/localizations?limit=50`);
    const harLoc = Object.fromEntries(locs.map((l) => [l.attributes.locale, l]));
    let nyaBilder = 0;
    for (const [loc, t] of Object.entries(TEXT)) {
      const x = t.achievements[id]; if (!x) continue;
      let l = harLoc[loc];
      if (!l && skapa && v.attributes.state === 'PREPARE_FOR_SUBMISSION') {
        l = (await call('POST', '/v2/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations',
          attributes: { locale: loc, name: x.name, beforeEarnedDescription: x.before, afterEarnedDescription: x.after },
          relationships: { version: rel('gameCenterAchievementVersions', v.id) } } })).data;
      }
      if (!l) continue;
      const bild = await tyst404(call('GET', `/v2/gameCenterAchievementLocalizations/${l.id}/image`));
      if (!bild?.data && skapa) { await laddaUppBild(l.id, path.join(GC, 'bilder', id + '.png')); nyaBilder++; }
    }
    const efter = skapa ? (await alla(`/v2/gameCenterAchievementVersions/${v.id}/localizations?limit=50`)).length : locs.length;
    console.log(`  ${vid}: version ${v.attributes.version} ${v.attributes.state}, ${efter} språk${nyaBilder ? `, +${nyaBilder} bilder` : ''}`);
  }
}

async function topplistor(did, skapa) {
  const finns = await alla(`/v1/gameCenterDetails/${did}/gameCenterLeaderboardsV2?limit=200`);
  const per = Object.fromEntries(finns.map((a) => [a.attributes.vendorIdentifier, a]));
  for (const [id, attr] of Object.entries(TOPPLISTOR)) {
    const vid = PRE + id;
    let b = per[vid];
    if (!b && skapa) {
      b = (await call('POST', '/v2/gameCenterLeaderboards', {
        data: { type: 'gameCenterLeaderboards', attributes: { referenceName: NAMN(id), vendorIdentifier: vid, ...attr },
          relationships: { gameCenterDetail: rel('gameCenterDetails', did), versions: { data: [{ type: 'gameCenterLeaderboardVersions', id: '${v1}' }] } } },
        included: [{ type: 'gameCenterLeaderboardVersions', id: '${v1}' }],
      })).data;
      console.log(`+ topplista ${vid}`);
    }
    if (!b) { console.log(`  saknas: ${vid}`); continue; }
    const v = senaste(await alla(`/v2/gameCenterLeaderboards/${b.id}/versions?limit=50`));
    const locs = await alla(`/v2/gameCenterLeaderboardVersions/${v.id}/localizations?limit=50`);
    const har = new Set(locs.map((l) => l.attributes.locale));
    for (const [loc, t] of Object.entries(TEXT)) {
      const x = t.leaderboards[id]; if (!x || har.has(loc) || !skapa || v.attributes.state !== 'PREPARE_FOR_SUBMISSION') continue;
      await call('POST', '/v2/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale: loc, name: x.name },
        relationships: { version: rel('gameCenterLeaderboardVersions', v.id) } } });
      har.add(loc);
    }
    console.log(`  ${vid}: version ${v.attributes.version} ${v.attributes.state}, ${har.size} språk`);
  }
}

async function koppla(ver) {
  const v = (await call('GET', `/v1/apps/${APP}/appStoreVersions?filter[versionString]=${ver}&filter[platform]=IOS`)).data[0];
  if (!v) throw new Error(`ingen appversion ${ver}`);
  const g = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/gameCenterAppVersion`));
  if (g?.data) { console.log(`Game Center redan på för ${ver} (${g.data.id})`); return; }
  const n = await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } });
  console.log(`+ Game Center på för appversion ${ver} (${n.data.id})`);
}

async function skicka(subId) {
  const did = await detalj(false); if (!did) throw new Error('inget Game Center för appen');
  const lagg = async (typ, relNamn, id) => {
    try {
      await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', subId), [relNamn]: rel(typ, id) } } });
      console.log(`+ ${typ} ${id} i inskicket`);
    } catch (e) { console.log(`  ${typ} ${id}: ${e.message.slice(0, 200)}`); }
  };
  for (const a of await alla(`/v1/gameCenterDetails/${did}/gameCenterAchievementsV2?limit=200`)) {
    const v = senaste(await alla(`/v2/gameCenterAchievements/${a.id}/versions?limit=50`));
    if (['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED', 'REJECTED'].includes(v.attributes.state)) await lagg('gameCenterAchievementVersions', 'gameCenterAchievementVersion', v.id);
  }
  for (const b of await alla(`/v1/gameCenterDetails/${did}/gameCenterLeaderboardsV2?limit=200`)) {
    const v = senaste(await alla(`/v2/gameCenterLeaderboards/${b.id}/versions?limit=50`));
    if (['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED', 'REJECTED'].includes(v.attributes.state)) await lagg('gameCenterLeaderboardVersions', 'gameCenterLeaderboardVersion', v.id);
  }
}

const [cmd, arg] = process.argv.slice(2).filter((a, i, l) => a !== '--variant' && l[i - 1] !== '--variant');
console.log(`${LITEV ? 'Lite' : 'Fulla appen'} (${APP})`);
if (cmd === 'lista' || cmd === 'allt') {
  const skapa = cmd === 'allt', did = await detalj(skapa);
  if (!did) { console.log('Game Center är inte påslaget för appen (kör allt)'); process.exit(0); }
  console.log('gameCenterDetail', did);
  await prestationer(did, skapa); await topplistor(did, skapa);
} else if (cmd === 'koppla' && arg) await koppla(arg);
else if (cmd === 'skicka' && arg) await skicka(arg);
else { console.log('kommandon: lista | allt | koppla <appversion> | skicka <reviewSubmissionId>  [--variant lite]'); process.exit(1); }
