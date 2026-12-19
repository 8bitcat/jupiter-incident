// Guiden (rapporten 19 dec, u1; grundregel 1c): fem steg som pekar på de riktiga knapparna. Ett steg går vidare först när
// spelaren trycker på just den knappen – resten av skärmen är nedtonad och går inte att trycka på. Kan hoppas över, och
// startas igen under ⚙ → How to play. main.js anropar visa('<steg>') varje gång en skärm ritas.
import { t } from './i18n.js';

const tx = (s) => s;   // märker texten för tools/i18n-nycklar.mjs (översätts med t() när den visas)
const PUSSEL = '.pz-slider, .pz-hull, .pz-photo, .pz-tiles, .pz-sws, .pz-msgs, .pz-key, .pz-seal, .pz-canvas';
const STEG = {
  connect: { nr: 1, mal: '#go', rubrik: tx('The signal'), text: tx('Someone leaked the black box of a lost spaceship. Tap TAP TO CONNECT to open the board where it is shared.') },
  handle: { nr: 2, mal: '#ok', extra: '#h', rubrik: tx('Your handle'), text: tx('This is your name on the board. Keep it or type your own, then tap JOIN THE THREAD.') },
  thread: { nr: 3, mal: '#posts > .btn.primary', rubrik: tx('The thread'), text: tx('The board decodes the file together, and the posts tell you what to look for. Now tap OPEN THE FILE.') },
  decode: { nr: 4, mal: '#segs .seg.next, #segs .seg.ready', rubrik: tx('The first segment'), text: tx('Each segment of the black box is locked behind a signal. Tap the segment to decode it.') },
  puzzle: { nr: 5, mal: PUSSEL, rubrik: tx('Decode'), text: tx('Solve the signal to open the segment. The line at the top says how. Stuck? A HINT comes, then SKIP.') },
};
const TUNE = tx('Drag FREQ until the waves have the same rhythm, then PHASE until the blue wave lies on the orange one.');
export const ANTAL = 5;

let S = null, spara = () => {}, stat = () => {};
let aktiv = null;   // { id, el, iv, mal }
export function init(s, sparFn, statFn) { S = s; spara = sparFn; stat = statFn; }
export const pagar = () => !!S && !S.guide?.av;

function stang() {
  if (!aktiv) return;
  clearInterval(aktiv.iv); aktiv.el?.remove();
  if (aktiv.mal) aktiv.mal.removeEventListener('pointerdown', aktiv.tryck, true);
  aktiv = null;
}
export function hoppa() { if (!S) return; stang(); S.guide = { ...S.guide, av: true }; spara(); }
export function omstart() { if (!S) return; stang(); S.guide = {}; spara(); }

// Hittar målet (alla träffar av den första väljaren som finns, ihop till en ruta)
function hitta(sel, rot) {
  for (const del of sel.split(',')) {
    const els = [...rot.querySelectorAll(del.trim())].filter((e) => e.offsetParent !== null);
    if (els.length) return els;
  }
  return null;
}

export function visa(id, typ) {
  if (!S || S.guide?.av || S.guide?.[id]) return;
  stang();
  const steg = STEG[id], app = document.getElementById('app'); if (!steg || !app) return;
  const a = aktiv = { id, el: null, iv: 0, mal: null, tryck: null };
  const start = Date.now();
  const rita = () => {
    if (aktiv !== a) return;
    const els = hitta(steg.mal, document);
    if (!els) {
      if (a.el) { a.el.remove(); a.el = null; }
      if (Date.now() - start > 90000) stang();   // skärmen byttes och målet kom aldrig
      return;
    }
    if (a.mal !== els[0]) {
      if (a.mal) a.mal.removeEventListener('pointerdown', a.tryck, true);
      a.mal = els[0];
      a.tryck = () => {
        // trycket går vidare till knappen (hålet i nedtoningen); guiden bockar av steget
        S.guide = { ...S.guide, [id]: true }; spara(); stat('guide_steg', { steg: steg.nr });
        if (steg.nr === ANTAL) { S.guide.av = true; spara(); stat('guide_klar'); }
        stang();
      };
      // i pusslet räknas ett tryck var som helst i pusselytan
      const yta = id === 'puzzle' ? (a.mal.closest('.pz') || a.mal) : a.mal;
      a.mal = yta; yta.addEventListener('pointerdown', a.tryck, true);
    }
    const ar = app.getBoundingClientRect();
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    const ytor = id === 'puzzle' ? els : [els[0], ...(steg.extra ? document.querySelectorAll(steg.extra) : [])];   // extra: får också tryckas (namnfältet)
    for (const e of ytor) { const r = e.getBoundingClientRect(); x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom); }
    const p = 6; x1 = x1 - ar.left - p; y1 = y1 - ar.top - p; x2 = x2 - ar.left + p; y2 = y2 - ar.top + p;
    if (!a.el) {
      a.el = document.createElement('div'); a.el.className = 'guide';
      const text = id === 'puzzle' && typ === 'tune' ? TUNE : steg.text;
      a.el.innerHTML = `<div class="g-dim"></div><div class="g-ring"></div><div class="g-bubbla" role="dialog" aria-live="polite">
        <b>${t('GUIDE {0} / {1}', steg.nr, ANTAL)} · ${t(steg.rubrik)}</b><p>${t(text)}</p>
        <button class="btn g-hoppa">${t('SKIP GUIDE')}</button></div>`;
      a.el.querySelector('.g-hoppa').onclick = () => { stat('guide_hoppad', { steg: steg.nr }); hoppa(); };
      app.append(a.el);
    }
    const W = ar.width, H = ar.height;
    a.el.querySelector('.g-dim').style.clipPath = `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${H}px, 0 ${H}px, 0 0, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px)`;
    Object.assign(a.el.querySelector('.g-ring').style, { left: x1 + 'px', top: y1 + 'px', width: (x2 - x1) + 'px', height: (y2 - y1) + 'px' });
    const b = a.el.querySelector('.g-bubbla'), bh = b.offsetHeight || 140;
    const under = H - y2 > bh + 24 || y1 < bh + 24;
    b.style.top = (under ? Math.min(H - bh - 10, y2 + 14) : Math.max(10, y1 - bh - 14)) + 'px';
  };
  a.iv = setInterval(rita, 120); rita();
}
