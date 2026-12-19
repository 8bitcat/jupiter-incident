// Notiser i iPhone-appen (Carl 2026-12-09: «notiser i appen så vi kan släppa nya kapitel och kalla tillbaka användarna»).
// Ingen server och inga konton: allt schemaläggs på telefonen.
//   1. Släppnotis: BackgroundRunner (app/runners/kolla.js) väcks av iOS några gånger om dygnet, läser version.json
//      och visar `notis` när en nyare version än den spelaren har ligger ute. Det här modulen talar om för den vilken
//      version och vilket språk som gäller (händelsen «satt»).
//   2. Aviserat släpp: version.json `nasta: { tid, notis }` schemaläggs som en lokal notis till den tiden.
//   3. Kom tillbaka: lämnar spelaren mitt i berättelsen kommer en (1) påminnelse efter tre dygn. Den tas bort när
//      appen öppnas igen.
// Tillstånd frågas först när spelaren har spelat klart första filen, aldrig vid start. På webben gör modulen ingenting.
import { VERSION } from './config.js';
import { LANG, t } from './i18n.js';
import { LITE } from './variant.js';
import { nasta as nastaSignal } from './signal.js';

const P = (() => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || null : null; } catch { return null; } })();
const LN = P?.LocalNotifications || null, BR = P?.BackgroundRunner || null;
const WEBB = 'https://8bitcat.github.io/jupiter-incident/version.json';
const RUNNER = 'io.eightbitcat.jupiter.kolla';
const ID_TILLBAKA = 2011, ID_NASTA = 2012, ID_SIGNAL = 2013;
const FRAGAT = 'jupiter2011:notisfraga', NASTA = 'jupiter2011:nasta';
const DYGN = 86400000;

let pa = false;   // spelaren har sagt ja i iOS
const text = (n) => (n && (n[LANG] || n.en)) || null;

async function tillstand() {
  if (!LN) return false;
  try { pa = (await LN.checkPermissions())?.display === 'granted'; } catch { pa = false; }
  return pa;
}

// talar om för bakgrundskollen vilken version som körs och på vilket språk (den kan inte läsa localStorage)
async function berattaForRunner() {
  if (!BR) return;
  try { await BR.dispatchEvent({ label: RUNNER, event: 'satt', details: { version: VERSION, lang: LANG, pa, lite: LITE } }); } catch (e) { console.warn('notiser runner:', e?.message || e); }
}

async function schemalagg(id, at, title, body) {
  if (!LN || !pa || !(at > Date.now())) return;
  try {
    await LN.cancel({ notifications: [{ id }] }).catch(() => {});
    await LN.schedule({ notifications: [{ id, title, body, schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch (e) { console.warn('notiser schemalägg:', e?.message || e); }
}

async function aviserat() {
  try {
    const r = await fetch(WEBB + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const n = (await r.json()).nasta;
    const at = Date.parse(n?.tid || ''), x = text(n?.notis);
    if (!x || !(at > Date.now())) return;
    const nyckel = n.tid + '|' + LANG;
    if (localStorage.getItem(NASTA) === nyckel) return;
    await schemalagg(ID_NASTA, at, x.title, x.body);
    localStorage.setItem(NASTA, nyckel);
  } catch { /* offline */ }
}

// spel = () => ({ spelade, totalt, slut }) från main.js
export function startaNotiser(spel) {
  if (!LN) return;
  // statistik: appen öppnad genom ett tryck på en notis (pluginet håller kvar händelsen tills lyssnaren finns)
  try { LN.addListener('localNotificationActionPerformed', () => { try { window.stats8?.h('notis_oppnad'); } catch { /* ok */ } }); } catch { /* ok */ }
  (async () => { await tillstand(); await berattaForRunner(); if (pa) aviserat(); })();
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden) { try { await LN.cancel({ notifications: [{ id: ID_TILLBAKA }] }); } catch { /* ok */ } tillstand().then(berattaForRunner); return; }
    const s = spel();
    // rapporten 19 dec (s1): nattens signal kl. 03:14, en gång per gång appen lämnas (öppnar man inte appen kommer ingen fler)
    if (pa && s.spelade >= 1) schemalagg(ID_SIGNAL, nastaSignal(), '2011 Jupiter Incident', t('Something new on the Halcyon frequency.'));
    if (!pa || s.slut || s.spelade < 1 || s.spelade >= s.totalt) return;
    schemalagg(ID_TILLBAKA, Date.now() + 3 * DYGN, '2011 Jupiter Incident', t('There are still files left on HALCYON_FDR.bin. You were the first to listen.'));
  });
}

// efter första spelade filen: fråga en gång om notiser (iOS visar sin egen ruta)
export async function fragaOmNotiser() {
  if (!LN) return;
  try { if (localStorage.getItem(FRAGAT)) return; localStorage.setItem(FRAGAT, '1'); } catch { return; }
  try {
    if ((await LN.checkPermissions())?.display === 'prompt') {
      const svar = (await LN.requestPermissions())?.display;
      try { window.stats8?.h(svar === 'granted' ? 'notis_ja' : 'notis_nej'); } catch { /* ok */ }
    }
  } catch { /* ok */ }
  await tillstand(); await berattaForRunner(); if (pa) aviserat();
}
