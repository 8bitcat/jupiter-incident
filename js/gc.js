// Game Center (E5, «Expandera allt» 2026-12-14): prestationer och topplistan för GROUND_SHIFT.bin.
// iPhone-appen: egen plugin app/plugins/game-center (Plugins.GameCenter, GameKit) – finns pluginen inte (webben,
// en äldre appversion) händer ingenting. Id:n här måste finnas i App Store Connect (app/tools/asc-gc.mjs skapar dem);
// Lite har egna id:n med «lite.» först, eftersom prestationer hör till en app.
import { LITE } from './variant.js';

const PRE = LITE ? 'io.eightbitcat.jupiterincident.lite.' : 'io.eightbitcat.jupiterincident.';
// namnen i spelet → id i Game Center
export const PRESTATIONER = {
  fil1: 'file1', fil2: 'file2', reel15: 'reel15',
  slut_purge: 'ending.silence', slut_mirror: 'ending.chorus', slut_seal: 'ending.one', slut_answer: 'ending.onshift',
  fynd_1: 'evidence.first', fynd_6: 'evidence.all',
  forsta: 'decode.first', dok3: 'docs.first', klocka: 'clock.0314',   // s6: tre i gratisdelen (segment 1–3)
};
export const TOPPLISTOR = { groundshift_tid: 'groundshift.time' };

const plugg = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.GameCenter || null : null; } catch { return null; } };
let inloggad = null;
function logga() {
  const P = plugg(); if (!P) return Promise.resolve(false);
  return inloggad || (inloggad = P.signIn().then(() => true, () => false));
}
export function startaGC() { logga(); }
export async function prestation(namn) {
  const id = PRESTATIONER[namn]; if (!id || !await logga()) return;
  try { await plugg().unlockAchievement({ achievementID: PRE + id }); } catch { /* ok */ }
}
// sekunder: lägst vinner (topplistan sorteras stigande i App Store Connect)
export async function topplista(namn, varde) {
  const id = TOPPLISTOR[namn]; if (!id || !await logga()) return;
  try { await plugg().submitScore({ leaderboardID: PRE + id, totalScoreAmount: Math.round(varde) }); } catch { /* ok */ }
}
export async function visaTopplista() {
  if (!await logga()) return false;
  try { await plugg().showLeaderboard({ leaderboardID: PRE + TOPPLISTOR.groundshift_tid }); return true; } catch { return false; }
}
export const harGC = () => !!plugg();
