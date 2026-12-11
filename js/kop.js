// Köpet (Carl 2026-12-06: «gör så att den kostar 19 kr … att öppna längre än tre»): segment 1–3 är gratis, resten av
// filen låses upp med ett engångsköp, 19 kr (io.eightbitcat.jupiterincident.fullfile, NON_CONSUMABLE), som följer
// Apple-kontot (Återställ köp). iPhone-appen: @capgo/native-purchases (StoreKit 2), samma som Strength Stretching.
// På webben finns inget köp: där pekar spärren till App Store. ?unlock=all och window.__jup.las styr testerna.
import { t } from './i18n.js';
import { LITE } from './variant.js';

export const FREE = 3;
// Lite har ett eget köp (köp hör till en app): $2.99 för segment 4–18 (Carl 2026-12-10: «lägga in alla i lite och låta det
// kosta 2.99 att köpa resten av kapitlen»; fullversionen fick inga nedladdningar som betald app).
export const SKU = LITE ? 'io.eightbitcat.jupiterincident.lite.fullfile' : 'io.eightbitcat.jupiterincident.fullfile';
export const APPSTORE = 'https://apps.apple.com/app/id6843643256';
const NYCKEL = 'jupiter2011:kop';

const plugg = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const iApp = () => !!plugg();
let agd = false;
try { agd = JSON.parse(localStorage.getItem(NYCKEL) || '{}').full === true; } catch { /* ok */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify({ full: agd })); } catch { /* ok */ } };
// Fullversionen kostar $2.99 i App Store och allt ingår (Carl 2026-12-08: «$2.99, allt ingår», priset ändras samma dag).
// I iPhone-appen (inte Lite) är hela filen därför alltid öppen; köpet finns kvar i butiken men visas aldrig.
// Webben behåller spärren vid segment 4 (länk till App Store). Lite låses upp med sitt eget köp.
export const betald = () => { if (LITE) return false; try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } };
export const ager = () => betald() || agd || window.__jup?.opp === true;
export const last = (segId) => segId > FREE && !ager();

let pris = null;
export async function hamtaPris() {
  const P = plugg(); if (!P) return null;
  if (pris) return pris;
  try { const r = await P.getProducts({ productIdentifiers: [SKU], productType: 'inapp' }); pris = r?.products?.[0]?.priceString || null; } catch { /* ok */ }
  return pris;
}
function bokfor(tx) {
  if (tx?.productIdentifier !== SKU) return false;
  if (tx.revocationDate) { agd = false; spara(); return false; }
  if (agd) return false;
  agd = true; spara(); return true;
}
// → 'ok' | 'avbrutet' | 'vantar' | 'fel' | 'webb'
export async function kopa() {
  const P = plugg(); if (!P) return 'webb';
  const fore = agd;
  try {
    const tx = await P.purchaseProduct({ productIdentifier: SKU, productType: 'inapp', quantity: 1, isConsumable: false });
    bokfor(tx);
    if (agd && !fore) { try { window.stats8?.h('kop'); } catch { /* ok */ } }   // statistik (stats8.js)
    return agd ? 'ok' : 'fel';
  } catch (e) {
    const m = String(e?.message || e || '');
    return /pending/i.test(m) ? 'vantar' : /cancel/i.test(m) ? 'avbrutet' : 'fel';
  }
}
export async function aterstall(tyst = false) {
  const P = plugg(); if (!P) return 'webb';
  try {
    if (!tyst) await P.restorePurchases();
    const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    for (const tx of r?.purchases || []) bokfor(tx);
    return agd ? 'ok' : 'inget';
  } catch { return 'fel'; }
}
export function startKop(onChange) {
  const P = plugg(); if (!P || betald()) return;
  try { P.addListener?.('transactionUpdated', (tx) => { if (bokfor(tx)) onChange?.(); }); } catch { /* ok */ }
  setTimeout(() => { aterstall(true).then(() => onChange?.()).catch(() => {}); }, 2500);
  hamtaPris();
}
export const prisText = () => pris || '';   // priset kommer från Apple ($1.99 i USA, Carl 12-06); utan svar visas inget pris
