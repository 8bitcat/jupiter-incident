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
// Utbyggnaden GROUND_SHIFT.bin (2026-12-14, «Expandera allt»): segment 20–24 (id) låses upp med ett eget köp i båda
// apparna, $1.99 (samma pris som fullversionens första köp i butiken). Segment 19 är gratis för alla som nått ett slut.
// Fullversionens betald() gäller bara HALCYON_FDR.bin – den nya filen kräver köpet även där.
export const SKU2 = LITE ? 'io.eightbitcat.jupiterincident.lite.groundshift' : 'io.eightbitcat.jupiterincident.groundshift';
export const FREE2 = 19;
const NYCKEL = 'jupiter2011:kop';

const plugg = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const iApp = () => !!plugg();
let agd = false, agd2 = false;
try { const k = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); agd = k.full === true; agd2 = k.ground === true; } catch { /* ok */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify({ full: agd, ground: agd2 })); } catch { /* ok */ } };
// Fullversionen kostar $2.99 i App Store och allt ingår (Carl 2026-12-08: «$2.99, allt ingår», priset ändras samma dag).
// I iPhone-appen (inte Lite) är hela filen därför alltid öppen; köpet finns kvar i butiken men visas aldrig.
// Webben behåller spärren vid segment 4 (länk till App Store). Lite låses upp med sitt eget köp.
export const betald = () => { if (LITE) return false; try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } };
export const ager = () => betald() || agd || window.__jup?.opp === true;
export const last = (segId) => segId > FREE && segId < FREE2 && !ager();
export const ager2 = () => agd2 || window.__jup?.opp === true;
export const last2 = (segId) => segId > FREE2 && !ager2();

const priser = {};
export async function hamtaPris(sku = SKU) {
  const P = plugg(); if (!P) return null;
  if (priser[sku]) return priser[sku];
  try { const r = await P.getProducts({ productIdentifiers: [sku], productType: 'inapp' }); priser[sku] = r?.products?.[0]?.priceString || null; } catch { /* ok */ }
  return priser[sku];
}
function bokfor(tx) {
  const id = tx?.productIdentifier;
  if (id !== SKU && id !== SKU2) return false;
  const fore = id === SKU ? agd : agd2, nu = !tx.revocationDate;
  if (id === SKU) agd = nu; else agd2 = nu;
  spara(); return nu && !fore;
}
// → 'ok' | 'avbrutet' | 'vantar' | 'fel' | 'webb'
export async function kopa(sku = SKU) {
  const P = plugg(); if (!P) return 'webb';
  const har = () => (sku === SKU ? agd : agd2), fore = har();
  try {
    const tx = await P.purchaseProduct({ productIdentifier: sku, productType: 'inapp', quantity: 1, isConsumable: false });
    bokfor(tx);
    if (har() && !fore) { try { window.stats8?.h(sku === SKU ? 'kop' : 'kop2'); } catch { /* ok */ } }   // statistik (stats8.js)
    return har() ? 'ok' : 'fel';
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
    return agd || agd2 ? 'ok' : 'inget';
  } catch { return 'fel'; }
}
export function startKop(onChange) {
  const P = plugg(); if (!P) return;
  try { P.addListener?.('transactionUpdated', (tx) => { if (bokfor(tx)) onChange?.(); }); } catch { /* ok */ }
  setTimeout(() => { aterstall(true).then(() => onChange?.()).catch(() => {}); }, 2500);
  hamtaPris(); hamtaPris(SKU2);
}
export const prisText = (sku = SKU) => priser[sku] || '';   // priset kommer från Apple ($1.99 i USA, Carl 12-06); utan svar visas inget pris
