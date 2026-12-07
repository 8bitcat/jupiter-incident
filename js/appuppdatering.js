// Självuppdatering i iPhone-appen (Capacitor + @capgo/capacitor-updater i manuellt läge, samma som Mobilfabriken):
//   1. version.json på webben säger vilken spelversion som gäller.
//   2. Är den nyare än den som körs hämtas paketet jupiter-incident-<V>.zip från GitHub-releasen v<V>
//      (kontrollsumman sha256 läses från releasen – Capgo kräver den) i bakgrunden.
//   3. next({ id }) byter till det vid NÄSTA start. Sparningen (localStorage) ligger kvar. Appen går aldrig bakåt.
// notifyAppReady måste komma inom 15 s, annars rullar Capgo tillbaka till förra paketet.
// Släpp en ny version: node tools/slapp.mjs 0.1.1 "Vad som är nytt". På webben gör modulen ingenting.
import { VERSION } from './config.js';
import { LITE } from './variant.js';

const UPD = (() => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.CapacitorUpdater || null : null; } catch { return null; } })();
const REPO = '8bitcat/jupiter-incident';
const WEBB = 'https://8bitcat.github.io/jupiter-incident/version.json';
// Lite hämtar sitt eget paket (byggt med LITE = true), annars skulle en uppdatering göra den till fullversionen
const ZIPNAMN = (v) => (LITE ? `jupiter-incident-lite-${v}.zip` : `jupiter-incident-${v}.zip`);
const nyare = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

// Versionsraden längst ner på startskärmen: spelversion, appens version och vilket paket som körs.
let vantar = null;
const lyssnare = new Set();
const meddela = () => lyssnare.forEach((f) => { try { f(); } catch { /* ok */ } });
export function vidAppinfo(f) { lyssnare.add(f); return () => lyssnare.delete(f); }
export async function appinfo() {
  const info = { spel: VERSION, app: null, paket: null, vantar };
  if (!UPD) return info;
  try { const c = await UPD.current(); info.app = c?.native || null; info.paket = c?.bundle?.id === 'builtin' ? 'builtin' : c?.bundle?.version || null; } catch { /* ok */ }
  return info;
}

async function kontrollsumma(v) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/v${v}`, { cache: 'no-store' });
  if (!r.ok) return null;
  const a = (await r.json()).assets?.find((x) => x.name === ZIPNAMN(v));
  const m = /^sha256:([0-9a-f]{64})$/.exec(a?.digest || '');
  return m ? m[1] : null;
}

async function leta() {
  try {
    const r = await fetch(WEBB + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.json()).version;
    if (!v || !nyare(v, VERSION)) return;
    const lista = (await UPD.list())?.bundles || [];
    let paket = lista.find((b) => b.version === v && b.status !== 'error');
    if (!paket) {
      const checksum = await kontrollsumma(v);
      if (!checksum) return;
      paket = await UPD.download({ url: `https://github.com/${REPO}/releases/download/v${v}/${ZIPNAMN(v)}`, version: v, checksum });
    }
    if (paket?.id) { await UPD.next({ id: paket.id }); vantar = v; meddela(); }
  } catch (e) { console.warn('appuppdatering:', e?.message || e); }
}

export function startaAppuppdatering() {
  if (!UPD) return;
  try { UPD.notifyAppReady(); } catch { /* ok */ }
  setTimeout(leta, 3000);
  // kolla igen när appen kommer tillbaka från bakgrunden
  document.addEventListener('visibilitychange', () => { if (!document.hidden) leta(); });
}
