// ⭐ BETYGSFRÅGAN (Carl 2026-12-12: «alla spel ska vid positiva tillfällen fråga spelaren om ett betyg»).
// Apples egen ruta (SKStoreReviewController via @capacitor-community/in-app-review) visas bara i ett glatt ögonblick:
// när ett segment är spelat färdigt första gången (filen avkodad, «END OF SEGMENT», spelet står still) eller när ett
// slut är nått. Aldrig för en helt ny spelare (minst tre glada ögonblick), högst var 120:e dag, aldrig från en knapp,
// och Apple visar själv rutan högst tre gånger om året. På webben och i äldre appbyggen (utan tillägget) händer
// ingenting. Samma mönster som Mobilfabriken och Pixelcity (js/core/betyg.js).
const NYCKEL = 'jupiter2011:betyg';   // { senast: ms, n: antal frågor, glada: antal glada ögonblick, orsak }
export const DAGAR = 120;
const las = () => { try { const v = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const spara = (v) => { try { localStorage.setItem(NYCKEL, JSON.stringify(v)); } catch { /* ok */ } };
const plugin = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.InAppReview || null : null; } catch { return null; } };
export const betygLage = () => las();   // (testerna)

// Ett glatt ögonblick: räknas alltid och frågar Apple om rutan när villkoren är uppfyllda. Svarar true om frågan ställdes.
//   ny: true när spelaren är helt ny – då frågas inte förrän tre glada ögonblick har räknats
export function betygOgonblick(orsak, { ny = false, fordrojning = 2200 } = {}) {
  if (typeof window === 'undefined') return false;
  const s = las();
  s.glada = (s.glada | 0) + 1;
  spara(s);
  const P = plugin() || window.__betygTest || null;   // (__betygTest: testerna)
  if (!P?.requestReview) return false;
  if (ny && s.glada < 3) return false;                                       // inte för en helt ny spelare
  if (s.senast && Date.now() - s.senast < DAGAR * 864e5) return false;       // högst var 120:e dag
  s.senast = Date.now(); s.n = (s.n | 0) + 1; s.orsak = String(orsak || '').slice(0, 12);
  spara(s);
  try { window.stats8?.betyg('visad'); } catch { /* ok */ }   // 📊 statistiken (js/stats8.js): betyg_fragad
  setTimeout(() => { try { P.requestReview()?.catch?.(() => {}); } catch { /* ok */ } }, fordrojning);
  return true;
}
