// Pusslen som låser upp ett segment. Alla byggs för fingrar (stora reglage, tryck i stället för dra-och-släpp).
//   tune    – ställ FREQ och PHASE tills vågorna ligger på varandra, håll stilla (drift = målet rör sig)
//   order   – byt plats på paketen tills vågen går ihop (tryck på två för att byta)
//   spectro – vrid SKEW tills ordet syns i spektrogrammet, välj ordet
//   key     – skriv nyckeln till sista segmentet
// Nya 2026-12-06 (Carl: «det måste vara många fler», byggda på problemen besättningen möter i TikTok-serien):
//   photo    – sista fotot är sönder: vrid bitarna rätt          motion – tryck när något rör sig utanför fönstret
//   knock    – knacka tillbaka samma mönster på skrovet           hatch  – håll SEAL så att trycket ligger i det gröna
//   breakers – stäng av allt; varje brytare slår om grannarna     stamps – peka ut meddelanden som skickades innan någon skrev
//   burn     – tryck BURN när nålen är i fönstret
import * as A from './audio.js';
import { t } from './i18n.js';
import { jupiterDisc } from './feed.js';
import { SEGMENTS } from './story.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// Hjälpen (rapporten 19 dec, u2: «66 % slutar mellan forumnamnet och slutet av segment 1»): efter 20 s eller två fel kommer
// en ledtråd (HINT), efter 45 s eller tre fel en SKIP som avkodar ändå. Ingen ska fastna innan köpet.
const tx = (s) => s;   // märker texten för tools/i18n-nycklar.mjs
const HINTS = {
  tune: tx('The orange marks show where the signal is. Slide to them and let go.'),
  photo: tx('Start with the date stamp in the top left corner, then line up the planet and the crew.'),
  motion: tx('Watch the window, not the planet. Tap the moment a pale shape slides past.'),
  knock: tx('Count the knocks. A short pause starts a new group. The dots show the pattern.'),
  spectro: tx('The orange mark shows where the letters line up. Then pick the word.'),
  order: tx('Green edges join packets that belong together. Grow the green chains.'),
  stamps: tx('Compare the two times on each row. A message cannot be sent before it is typed.'),
  hatch: tx('Let go a moment before the needle reaches the green band. It keeps moving.'),
  breakers: tx('Go row by row from the top. For each system still on, flip the switch right below it.'),
  burn: tx('Press a moment before the needle enters the window. It speeds up after each burn.'),
  key: tx('Who walked to the airlock first? She always signed off with ":)"'),
};
const SNABB = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hjalp') === 'snabb';   // proven
export const HINT_TID = SNABB ? 1500 : 20000, SKIP_TID = SNABB ? 3000 : 45000;
export function mountPuzzle(root, def, { onSolve, onFail, segId }) {
  root.innerHTML = '';
  const head = el('div', 'pz-head', `<div class="pz-title">${t('DECODE · SEG {0}', String(segId).padStart(2, '0'))}</div><div class="pz-sub"></div>`);
  root.append(head);
  const sub = head.querySelector('.pz-sub');
  const api = { stop() {}, solve: () => done(), hint: null };
  let solved = false, hjalp = 'ingen', fel = 0, hintT = 0, skipT = 0;
  const done = () => { if (solved) return; solved = true; clearTimeout(hintT); clearTimeout(skipT); api.stop(); A.setTone(false); A.setStatic(0); A.blip(660, 0.08, 0.08); setTimeout(() => A.blip(990, 0.12, 0.08), 90); onSolve(hjalp); };
  const felet = () => { fel++; if (fel >= 2) visaHint(); if (fel >= 3) visaSkip(); onFail && onFail(); };
  if (def.type === 'tune') tune(root, def, sub, done, api);
  else if (def.type === 'order') order(root, def, sub, done, api);
  else if (def.type === 'spectro') spectro(root, def, sub, done, api, felet);
  else if (def.type === 'key') key(root, def, sub, done, api, felet, segId);
  else if (NYA[def.type]) NYA[def.type](root, def, sub, done, api, felet);
  const hjalpBox = el('div', 'pz-help'); root.append(hjalpBox);
  const visaHint = () => {
    if (solved || hjalpBox.querySelector('.pz-hint')) return;
    if (hjalp === 'ingen') hjalp = 'ledtrad';
    hjalpBox.prepend(el('div', 'pz-hint', `<b>${t('HINT')}</b> ${t(HINTS[def.type] || HINTS.tune)}`));
    api.hint?.(); A.blip(1500, 0.05, 0.04);
  };
  const visaSkip = () => {
    if (solved || hjalpBox.querySelector('.pz-skip')) return;
    const b = el('button', 'btn wide pz-skip', '⏭ ' + t('SKIP · USE A ROUGH DECODE'));
    b.onclick = () => { hjalp = 'hoppat'; done(); };
    hjalpBox.append(b);
  };
  hintT = setTimeout(visaHint, def.tutorial ? HINT_TID * 0.75 : HINT_TID);
  skipT = setTimeout(visaSkip, SKIP_TID);
  const inre = api.stop; api.stop = () => { clearTimeout(hintT); clearTimeout(skipT); inre(); };
  return api;
}

function canvasBox(root, h = 0.5) {
  const wrap = el('div', 'pz-canvas'); const cv = el('canvas'); wrap.append(cv); root.append(wrap);
  const fit = () => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.width * h * dpr; cv.style.height = r.width * h + 'px'; };
  fit(); return { cv, ctx: cv.getContext('2d'), fit };
}
function slider(root, label, val) {
  const row = el('label', 'pz-slider', `<span>${label}</span>`); const inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 1000; inp.value = Math.round(val * 1000);
  const spar = el('div', 'pz-track'), mal = el('i', 'pz-mal'); mal.hidden = true; spar.append(inp, mal);
  row.append(spar); root.append(row);
  // målet på reglaget (ledtråden): tummen är 30 px bred, så målet räknas in i spåret innanför den. insetInlineStart: på
  // arabiska (höger till vänster) speglas reglaget, och målet räknas då från högerkanten
  const mark = (v) => { mal.hidden = false; mal.style.insetInlineStart = `calc(15px + (100% - 30px) * ${Math.max(0, Math.min(1, v))})`; };
  return { get: () => inp.value / 1000, inp, mark };
}

// ---------- tune ----------
function tune(root, def, sub, done, api) {
  sub.textContent = def.tutorial ? t('Drag FREQ until the waves have the same rhythm. Then PHASE until they overlap. Hold it steady.') : t('Lock the carrier. Hold it steady.') + (def.drift ? ' ' + t('The signal is drifting.') : '');
  const { cv, ctx } = canvasBox(root, 0.48);
  const meter = el('div', 'pz-meter', `<div></div><span>${t('CARRIER LOCK')}</span>`); root.append(meter);
  const r = rng(def.f * 1000);
  const sf = slider(root, 'FREQ', (def.f + 0.4 + r() * 0.2) % 1), sp = slider(root, 'PHASE', (def.p + 0.35 + r() * 0.3) % 1);
  let lock = 0, run = true, tm = 0, last = performance.now(), visaMal = false;
  api.hint = () => { visaMal = true; };
  const mtxt = meter.lastChild;
  A.setTone(true, 300, 0);
  const cyc = (v) => 1.2 + v * 6;
  const loop = (now) => {
    if (!run) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; tm += dt;
    const tf = def.drift ? (def.f + Math.sin(tm * 0.7) * def.drift + 1) % 1 : def.f, tp = def.drift ? (def.p + tm * def.drift * 0.6) % 1 : def.p;
    const df = Math.abs(sf.get() - tf), dpRaw = Math.abs(sp.get() - tp), dp = Math.min(dpRaw, 1 - dpRaw);
    const err = Math.min(1, Math.max(df * 2.2, df < def.tol * 1.5 ? dp * 1.6 : 1));
    const inTol = df < def.tol && dp < def.tol * 1.3;
    lock = Math.max(0, Math.min(1, lock + (inTol ? dt / 1.3 : -dt / 0.8)));
    meter.firstChild.style.width = (lock * 100) + '%'; meter.classList.toggle('on', inTol);
    mtxt.textContent = lock > 0.02 ? `${t('HOLD STEADY')} · ${Math.round(lock * 100)} %` : t('CARRIER LOCK');
    if (visaMal) { sf.mark(tf); sp.mark(tp); }
    A.setStatic(0.15 + err * 0.6, 0.1); A.setTone(true, 180 + sf.get() * 520, 1 - err);
    // rita
    const w = cv.width, h = cv.height; ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += w / 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    const wave = (fr, ph, col, noise, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const x = i / 200, y = Math.sin(x * Math.PI * 2 * cyc(fr) + ph * Math.PI * 2) * 0.32 + (Math.random() - 0.5) * noise; ctx[i ? 'lineTo' : 'moveTo'](x * w, h / 2 - y * h); }
      ctx.stroke();
    };
    wave(tf, tp, 'rgba(240,160,75,0.55)', 0.02, 3 * (w / 400));
    wave(sf.get(), sp.get(), inTol ? '#8ff0a4' : '#6fd3ff', 0.04 + err * 0.35, 2 * (w / 400));
    if (lock >= 1) { run = false; done(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setTone(false); A.setStatic(0); };
}

// ---------- order ----------
function order(root, def, sub, done, api) {
  sub.textContent = t('Packets arrived out of order. Tap two packets to swap them until the signal runs unbroken.');
  const n = def.n, r = rng(def.seed);
  const comps = [[1 + r() * 2, r() * 6, 0.5], [3 + r() * 3, r() * 6, 0.25], [7 + r() * 4, r() * 6, 0.12]];
  const sig = (x) => comps.reduce((s, [f, p, a]) => s + Math.sin(x * Math.PI * 2 * f + p) * a, 0) * 0.42;
  let perm = Array.from({ length: n }, (_, i) => i);
  do { for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } } while (perm.every((v, i) => v === i) || perm.some((v, i) => v === i && r() < 0.5));
  const grid = el('div', 'pz-tiles'); grid.style.gridTemplateColumns = `repeat(${n}, 1fr)`; root.append(grid);
  let sel = -1;
  const draw = () => {
    grid.innerHTML = '';
    perm.forEach((p, slot) => {
      // gröna skarvar där två paket hör ihop (Carl 12-06: pusslet gick inte att lösa utan ledtråd)
      const jl = slot > 0 && perm[slot - 1] === p - 1, jr = slot < n - 1 && perm[slot + 1] === p + 1;
      const tile = el('button', 'pz-tile' + (slot === sel ? ' sel' : '') + (jl ? ' jl' : '') + (jr ? ' jr' : '')); const cv = el('canvas'); tile.append(cv, el('span', '', 'PKT ?' + ((p * 37 + 11) % 256).toString(16).toUpperCase()));
      grid.append(tile);
      const dpr = Math.min(2, devicePixelRatio || 1), cw = Math.max(40, tile.clientWidth || 60);
      cv.width = cw * dpr; cv.height = cw * 1.6 * dpr; const c = cv.getContext('2d'), w = cv.width, h = cv.height;
      c.fillStyle = '#05070a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#6fd3ff'; c.lineWidth = 2 * dpr; c.beginPath();
      for (let i = 0; i <= 40; i++) { const x = (p + i / 40) / n; const y = sig(x * 2.3) + (Math.random() - 0.5) * 0.03; c[i ? 'lineTo' : 'moveTo'](i / 40 * w, h / 2 - y * h); }
      c.stroke();
      tile.onclick = () => {
        A.blip(900, 0.03, 0.05);
        if (sel < 0) { sel = slot; draw(); return; }
        if (sel !== slot) { [perm[sel], perm[slot]] = [perm[slot], perm[sel]]; }
        sel = -1; draw();
        if (perm.every((v, i) => v === i)) { grid.classList.add('ok'); setTimeout(done, 700); }
      };
    });
  };
  requestAnimationFrame(draw);
  A.setStatic(0.25);
  api.stop = () => A.setStatic(0);
}

// ---------- spectro ----------
function spectro(root, def, sub, done, api, onFail) {
  sub.textContent = t('There is something written in the noise. Turn SKEW until it lines up, then pick what it says.');
  const { cv, ctx } = canvasBox(root, 0.5);
  const target = 0.15 + ((def.word.charCodeAt(0) * 37) % 70) / 100;
  const sk = slider(root, 'SKEW', (target + 0.5) % 1);
  api.hint = () => sk.mark(target);
  // ordet som bitmapp
  const tw = 120, th = 40, tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
  const tx = tc.getContext('2d'); tx.fillStyle = '#000'; tx.fillRect(0, 0, tw, th); tx.fillStyle = '#fff'; tx.font = 'bold 30px Arial, sans-serif'; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.fillText(def.word, tw / 2, th / 2 + 1);
  const bits = tx.getImageData(0, 0, tw, th).data;
  const opts = el('div', 'pz-opts'); root.append(opts);
  const shuffled = [...def.options].sort((a, b) => (a.charCodeAt(1) * 7 + b.length) % 3 - 1);
  shuffled.forEach((o) => { const b = el('button', 'btn', o); b.onclick = () => { if (o === def.word) { run = false; done(); } else { A.glitchSnd(1); b.classList.add('bad'); onFail && onFail(); } }; opts.append(b); });
  let run = true, tm = 0, last = performance.now();
  const loop = (now) => {
    if (!run) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; tm += dt;
    const err = sk.get() - target, w = cv.width, h = cv.height, cols = 160, rows = 64, cwid = w / cols, rh = h / rows;
    const id = ctx.createImageData(cols, rows), d = id.data;
    for (let y = 0; y < rows; y++) {
      const shift = Math.round(err * (y - rows / 2) * 6);
      for (let x = 0; x < cols; x++) {
        let v = Math.random() * 0.35 * (1 - y / rows * 0.5);
        v += Math.max(0, Math.sin((x + tm * 30) * 0.08 + y * 0.3)) * 0.12;
        const bx = Math.floor((x - 20 + shift) * tw / 120), by = Math.floor((y - 12) * th / 40);
        if (bx >= 0 && bx < tw && by >= 0 && by < th) v += bits[(by * tw + bx) * 4] / 255 * 0.55;
        const i = (y * cols + x) * 4; d[i] = Math.min(255, v * 300); d[i + 1] = Math.min(255, v * v * 260); d[i + 2] = Math.min(255, 60 + v * 120); d[i + 3] = 255;
      }
    }
    const tmp = document.createElement('canvas'); tmp.width = cols; tmp.height = rows; tmp.getContext('2d').putImageData(id, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(tmp, 0, 0, w, h); void cwid; void rh;
    A.setStatic(0.15 + Math.min(1, Math.abs(err) * 3) * 0.4, 0.1);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- key ----------
function key(root, def, sub, done, api, onFail, segId) {
  sub.innerHTML = t('SEG {0} is encrypted.', String(segId).padStart(2, '0')) + '<br><i>' + t('"The key to the last file is the name of the first one we lost." – Cmdr. Okafor') + '</i>';
  const box = el('div', 'pz-key'); const inp = el('input'); inp.type = 'text'; inp.placeholder = t('DECRYPTION KEY'); inp.autocomplete = 'off'; inp.autocapitalize = 'characters'; inp.spellcheck = false;
  const b = el('button', 'btn primary', t('DECRYPT')); const msg = el('div', 'pz-msg'); box.append(inp, b, msg); root.append(box);
  let wrong = 0;
  const go = () => {
    const v = inp.value.trim().toLowerCase().replace(/[^a-z]/g, '');
    if (['maya', 'mayatorres', 'mayamakes'].includes(v)) { done(); return; }
    wrong++; A.glitchSnd(1); msg.textContent = t('KEY REJECTED') + (wrong >= 2 ? ' · ' + t('Who walked to the airlock first? She always signed off with ":)"') : '');
    inp.value = ''; onFail && onFail();
  };
  b.onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  setTimeout(() => inp.focus(), 300);
  api.stop = () => {};
}

// ======================================================================================================
// Nya minispel (2026-12-06). Varje funktion får (root, def, sub, done, api, onFail) och sätter api.stop.
const tid = () => performance.now() / 1000;
function info(root, html) { const d = el('div', 'pz-info', html); root.append(d); return d; }

// ---------- photo: sista fotot ur kabinen, bitarna vridna ----------
function photo(root, def, sub, done, api) {
  sub.textContent = t('The last photo from the cabin is scrambled. Tap a piece to turn it until the picture is whole.');
  const n = def.n || 3, r = rng(def.seed || 2), S = 300;
  const src = document.createElement('canvas'); src.width = src.height = S; const g = src.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, '#1b2430'); bg.addColorStop(1, '#07090c'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.fillStyle = '#000'; g.beginPath(); g.arc(S * 0.5, S * 0.36, S * 0.27, 0, 7); g.fill();
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(S * 0.25 + r() * S * 0.5, S * 0.1 + r() * S * 0.5, 1.5, 1.5); }
  g.save(); g.beginPath(); g.arc(S * 0.5, S * 0.36, S * 0.27, 0, 7); g.clip(); jupiterDisc(g, S * 0.58, S * 0.42, S * 0.2, 3, 1.3); g.restore();
  g.strokeStyle = '#5b6672'; g.lineWidth = 6; g.beginPath(); g.arc(S * 0.5, S * 0.36, S * 0.27, 0, 7); g.stroke();
  [[0.16, 0.86, 1], [0.34, 0.8, 1.15], [0.52, 0.83, 1.05], [0.7, 0.79, 1.12], [0.87, 0.87, 0.95]].forEach(([x, y, k], i) => {
    g.fillStyle = ['#2c3440', '#3a2f2b', '#30363f', '#2f3a33', '#3b3340'][i];
    g.beginPath(); g.ellipse(S * x, S * (y + 0.16), S * 0.1 * k, S * 0.14 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#c9a98c'; g.beginPath(); g.arc(S * x, S * y - S * 0.02 * k, S * 0.05 * k, 0, 7); g.fill();
  });
  g.fillStyle = '#f0a04b'; g.font = 'bold 15px monospace'; g.fillText('2011-08-25  13:02', 10, 22);
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '12px monospace'; g.fillText('HALCYON CREW :)', S - 128, S - 10);
  let rot; do { rot = Array.from({ length: n * n }, () => Math.floor(r() * 4)); } while (rot.filter((x) => x).length < n * n - 2);
  const grid = el('div', 'pz-photo'); grid.style.gridTemplateColumns = `repeat(${n},1fr)`; root.append(grid);
  const tiles = rot.map((_, i) => { const b = el('button', 'pz-ph'); const c = el('canvas'); b.append(c); grid.append(b); return { b, c }; });
  const tegna = (i) => {
    const { c } = tiles[i], dpr = Math.min(2, devicePixelRatio || 1), cw = Math.max(40, tiles[i].b.clientWidth || 80) * dpr;
    c.width = c.height = cw; const x = c.getContext('2d'), sw = S / n;
    x.translate(cw / 2, cw / 2); x.rotate(rot[i] * Math.PI / 2);
    x.drawImage(src, (i % n) * sw, Math.floor(i / n) * sw, sw, sw, -cw / 2, -cw / 2, cw, cw);
  };
  tiles.forEach((tl, i) => { tl.b.onclick = () => {
    if (grid.classList.contains('ok')) return;
    rot[i] = (rot[i] + 1) % 4; A.blip(700 + rot[i] * 120, 0.03, 0.05); tegna(i);
    if (rot.every((x) => x === 0)) { grid.classList.add('ok'); setTimeout(done, 800); }
  }; });
  requestAnimationFrame(() => tiles.forEach((_, i) => tegna(i)));
  A.setStatic(0.15); api.stop = () => A.setStatic(0);
}

// ---------- motion: något rör sig utanför fönstret ----------
function motion(root, def, sub, done, api, onFail) {
  sub.textContent = t('Something is moving outside the window. Tap the image the moment you see it.');
  const need = def.need || 3, dur = def.dur || 1.2, r = rng(def.seed || 3);
  const { cv, ctx } = canvasBox(root, 0.62);
  const meter = el('div', 'pz-meter', `<div></div><span></span>`); root.append(meter);
  const stars = Array.from({ length: 90 }, () => [r(), r(), r()]);
  let hit = 0, run = true, nasta = tid() + 1.6, syns = null, blink = null;
  const visa = () => { meter.firstChild.style.width = (hit / need * 100) + '%'; meter.lastChild.textContent = t('SIGHTINGS {0}/{1}', hit, need); };
  visa();
  cv.onpointerdown = () => {
    if (!run) return;
    if (syns && tid() < syns.t0 + syns.d) {
      hit++; syns = null; blink = { c: 'rgba(143,240,164,0.35)', t: tid() }; A.blip(520, 0.12, 0.08); visa();
      nasta = tid() + 1.4 + r() * 2.2;
      if (hit >= need) { run = false; meter.classList.add('on'); setTimeout(done, 600); }
    } else { blink = { c: 'rgba(255,59,59,0.3)', t: tid() }; A.glitchSnd(0.5); onFail && onFail(); }
  };
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height, now = tid();
    ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, w, h);
    stars.forEach(([x, y, b]) => { ctx.fillStyle = `rgba(255,255,255,${0.25 + b * 0.6})`; ctx.fillRect(x * w, y * h, 1.5, 1.5); });
    jupiterDisc(ctx, w * 0.82, h * 0.25, h * 0.16, now, 0.9);
    if (!syns && now > nasta) syns = { t0: now, d: dur * (0.85 + r() * 0.3), x0: 0.1 + r() * 0.3, y: 0.35 + r() * 0.4, dir: r() < 0.5 ? 1 : -1, s: 0.7 + r() * 0.6 };
    if (syns) {
      const k = (now - syns.t0) / syns.d;
      if (k > 1) { syns = null; nasta = now + 1.2 + r() * 2.5; }
      else {
        const a = Math.sin(k * Math.PI) * 0.75, x = (syns.dir > 0 ? syns.x0 + k * 0.35 : 1 - syns.x0 - k * 0.35) * w, y = syns.y * h, s = syns.s * h * 0.12;
        ctx.fillStyle = `rgba(232,226,208,${a})`;
        ctx.beginPath(); ctx.ellipse(x, y, s * 0.35, s * 0.8, 0.15 * syns.dir, 0, 7); ctx.fill();
        for (let f = 0; f < 4; f++) { ctx.fillRect(x - s * 0.3 + f * s * 0.2, y - s * 1.6, s * 0.08, s * 0.9); }
      }
    }
    // ramen: kabinens fönster
    ctx.strokeStyle = '#2a323c'; ctx.lineWidth = w * 0.04; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    if (blink && now - blink.t < 0.25) { ctx.fillStyle = blink.c; ctx.fillRect(0, 0, w, h); }
    A.setStatic(syns ? 0.35 : 0.12, 0.2);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- knock: knacka tillbaka mönstret ----------
function knock(root, def, sub, done, api, onFail) {
  sub.textContent = t('Something is knocking on the hull. Listen, then knock back the same pattern on the panel.');
  const rounds = def.rounds || [[3, 1], [2, 2], [3, 1, 2]];
  const lbl = info(root, ''), hull = el('button', 'pz-hull', `<span>${t('KNOCK HERE')}</span>`), dots = el('div', 'pz-dots');
  const igen = el('button', 'btn wide', t('LISTEN AGAIN')); root.append(hull, dots, igen);
  let rnd = 0, taps = [], timer = 0, spelar = false, run = true;
  const visaDots = () => {
    const g = []; taps.forEach((x, i) => { if (!i || x - taps[i - 1] > 0.5) g.push(0); g[g.length - 1]++; });
    dots.textContent = g.map((k) => '●'.repeat(k)).join('   ');
  };
  // rapporten 19 dec (a1): mönstret syns medan det spelas – prickarna fylls och panelen skakar – så att det går utan ljud
  const spela = () => {
    const p = rounds[rnd]; spelar = true; taps = []; dots.textContent = ''; dots.classList.add('lyssna'); hull.classList.add('listen');
    lbl.textContent = t('ROUND {0}/{1}', rnd + 1, rounds.length) + ' · ' + t('LISTEN');
    A.knock(p); let at = 50; const g = [];
    p.forEach((k, gi) => { for (let i = 0; i < k; i++) { setTimeout(() => { if (!run) return; if (i === 0) g.push(0); g[g.length - 1]++; dots.textContent = g.map((x) => '●'.repeat(x)).join('   '); hull.classList.remove('hit'); void hull.offsetWidth; hull.classList.add('hit'); setTimeout(() => hull.classList.remove('hit'), 220); }, at); at += 260; } at += gi < p.length - 1 ? 700 : 0; });
    setTimeout(() => { if (!run) return; spelar = false; hull.classList.remove('listen'); lbl.textContent = t('ROUND {0}/{1}', rnd + 1, rounds.length) + ' · ' + t('YOUR TURN'); }, at + 300);
  };
  const bedom = () => {
    const g = []; taps.forEach((x, i) => { if (!i || x - taps[i - 1] > 0.5) g.push(0); g[g.length - 1]++; });
    if (g.join() === rounds[rnd].join()) {
      A.blip(660, 0.08, 0.06); rnd++;
      if (rnd >= rounds.length) { run = false; hull.classList.add('ok'); setTimeout(done, 600); return; }
      setTimeout(spela, 900);
    } else { A.glitchSnd(0.8); onFail && onFail(); lbl.textContent = t('WRONG PATTERN'); setTimeout(spela, 1100); }
  };
  hull.onpointerdown = () => {
    if (spelar || !run) return;
    dots.classList.remove('lyssna'); taps.push(tid()); visaDots(); A.knock([1]); hull.classList.add('hit'); setTimeout(() => hull.classList.remove('hit'), 120);
    clearTimeout(timer); timer = setTimeout(bedom, 1200);
  };
  igen.onclick = () => { if (!spelar) spela(); };
  setTimeout(spela, 700);
  api.stop = () => { run = false; clearTimeout(timer); };
}

// ---------- hatch: håll trycket i det gröna ----------
function hatch(root, def, sub, done, api) {
  sub.textContent = t('The outer hatch is cycling. Hold SEAL to keep the pressure in the green band until the lock engages.');
  const band = def.band || 0.16, behov = def.hold || 5, r = rng(def.seed || 7);
  const { cv, ctx } = canvasBox(root, 0.5);
  const meter = el('div', 'pz-meter', `<div></div><span>${t('LOCK')}</span>`); root.append(meter);
  const knapp = el('button', 'btn primary wide pz-seal', t('HOLD TO SEAL')); root.append(knapp);
  let p = 0.3, v = 0, haller = false, lock = 0, run = true, last = tid(), mitt = 0.62, vind = 0;
  const ner = (e) => { e.preventDefault(); haller = true; knapp.classList.add('down'); }, upp = () => { haller = false; knapp.classList.remove('down'); };
  knapp.addEventListener('pointerdown', ner); ['pointerup', 'pointerleave', 'pointercancel'].forEach((x) => knapp.addEventListener(x, upp));
  const loop = () => {
    if (!run) return; const now = tid(), dt = Math.min(0.1, now - last); last = now;
    if (r() < dt * 0.6) vind = (r() - 0.6) * 0.5;
    vind *= 1 - dt * 1.5;
    v += ((haller ? 0.55 : -0.35) + vind) * dt; v *= 1 - dt * 1.8; p = Math.max(0, Math.min(1, p + v * dt * 2));
    mitt = 0.62 + Math.sin(now * 0.4) * 0.08;
    const inne = Math.abs(p - mitt) < band / 2;
    lock = Math.max(0, Math.min(1, lock + (inne ? dt / behov : -dt / (behov * 1.5))));
    meter.firstChild.style.width = lock * 100 + '%'; meter.classList.toggle('on', inne);
    const w = cv.width, h = cv.height, cx = w / 2, cy = h * 0.92, R = Math.min(w * 0.42, h * 0.8);
    ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, w, h);
    const ang = (x) => Math.PI + x * Math.PI;
    ctx.lineWidth = R * 0.12; ctx.strokeStyle = '#1d242d'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(143,240,164,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(mitt - band / 2), ang(mitt + band / 2)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,59,59,0.5)'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, ang(0.12)); ctx.stroke();
    ctx.strokeStyle = inne ? '#8ff0a4' : '#f0a04b'; ctx.lineWidth = Math.max(2, w / 160); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang(p)) * R * 1.05, cy + Math.sin(ang(p)) * R * 1.05); ctx.stroke();
    ctx.fillStyle = '#7d8794'; ctx.font = `${Math.round(w / 28)}px monospace`; ctx.textAlign = 'center'; ctx.fillText(`${Math.round(p * 101)} kPa`, cx, cy - R * 0.35);
    A.setStatic(0.1 + Math.abs(p - mitt) * 0.9, 0.1);
    if (lock >= 1) { run = false; done(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- breakers: stäng av allt (varje brytare slår om sina grannar) ----------
function breakers(root, def, sub, done, api) {
  sub.textContent = t('Everything is still running. Each switch also flips the ones next to it. Turn every system off.');
  const n = def.n || 3, r = rng(def.seed || 8), NAMN = ['COMMS', 'CAM 4', 'HAB', 'O2', 'NAV', 'LIGHTS', 'RADIO', 'PUMP', 'HEAT', 'STREAM', 'DOCK', 'FUEL', 'AFT', 'GYRO', 'MED', 'LAB'];
  const on = Array(n * n).fill(false);
  const flip = (i) => { const x = i % n, y = Math.floor(i / n); [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a >= 0 && a < n && b >= 0 && b < n) on[b * n + a] = !on[b * n + a]; }); };
  const valda = new Set(); while (valda.size < (def.presses || 4)) valda.add(Math.floor(r() * n * n));
  valda.forEach(flip); if (on.every((x) => !x)) flip(0);
  const grid = el('div', 'pz-sws'); grid.style.gridTemplateColumns = `repeat(${n},1fr)`; root.append(grid);
  const left = info(root, '');
  const rita = () => {
    grid.innerHTML = '';
    on.forEach((v, i) => { const b = el('button', 'pz-sw' + (v ? ' on' : ''), `<i></i><span>${NAMN[i % NAMN.length]}</span>`); b.onclick = () => klick(i); grid.append(b); });
    left.textContent = t('{0} systems still running', on.filter(Boolean).length);
  };
  const klick = (i) => { if (grid.classList.contains('ok')) return; flip(i); A.blip(on[i] ? 880 : 440, 0.04, 0.05); rita(); if (on.every((x) => !x)) { grid.classList.add('ok'); setTimeout(done, 700); } };
  rita(); A.setStatic(0.2); api.stop = () => A.setStatic(0);
}

// ---------- stamps: meddelanden som skickades innan någon skrev dem ----------
function stamps(root, def, sub, done, api, onFail) {
  sub.textContent = t('Some of these messages were sent before anyone started typing them. Tap every one.');
  const r = rng(def.seed || 9), seg = SEGMENTS.find((x) => x.id === (def.from || 9));
  // unika chattrader: först segmentets egna, sedan de närmaste segmentens
  const ordning = [seg, ...SEGMENTS.filter((x) => x !== seg).sort((a, b) => Math.abs(a.id - seg.id) - Math.abs(b.id - seg.id))];
  const sett = new Set(), rader = [];
  for (const x of ordning) for (const e of x.ev) if (rader.length < 8 && e.k === 'chat' && e.user && !e.text.includes('{') && !sett.has(e.text)) { sett.add(e.text); rader.push(e); }
  const k = def.k || 3, fel = new Set(); while (fel.size < k) fel.add(Math.floor(r() * rader.length));
  let klock = 4 * 3600 + 10 * 60 + 2; const fmt = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, '0')).join(':');
  const lista = el('div', 'pz-msgs'); root.append(lista); const kvar = info(root, '');
  let hittade = 0;
  const visa = () => { kvar.textContent = t('Found {0} of {1}', hittade, k); }; visa();
  rader.forEach((e, i) => {
    const typ = klock, skickat = fel.has(i) ? typ - 2 - Math.floor(r() * 4) : typ + 2 + Math.floor(r() * 5); klock = Math.max(skickat, typ) + 3 + Math.floor(r() * 6);
    const b = el('button', 'pz-mrow', `<div><b></b> <span></span></div><small>${t('typing')} ${fmt(typ)} → ${t('sent')} ${fmt(skickat)}</small>`);
    b.querySelector('b').textContent = e.user; b.querySelector('span').textContent = t(e.text);
    b.onclick = () => {
      if (b.classList.contains('hit') || b.classList.contains('bad')) return;
      if (fel.has(i)) { b.classList.add('hit'); hittade++; A.blip(520, 0.1, 0.07); visa(); if (hittade >= k) setTimeout(done, 700); }
      else { b.classList.add('bad'); A.glitchSnd(0.6); onFail && onFail(); setTimeout(() => b.classList.remove('bad'), 900); }
    };
    lista.append(b);
  });
  A.setStatic(0.12); api.stop = () => A.setStatic(0);
}

// ---------- burn: tryck när nålen är i fönstret ----------
function burn(root, def, sub, done, api, onFail) {
  sub.textContent = t('The burn window is open. Press BURN when the needle is inside the window. Three good burns.');
  const need = def.need || 3, r = rng(def.seed || 10);
  const { cv, ctx } = canvasBox(root, 0.34);
  const meter = el('div', 'pz-meter', `<div></div><span></span>`); root.append(meter);
  const knapp = el('button', 'btn primary wide pz-seal', t('BURN')); root.append(knapp);
  let hit = 0, run = true, fas = 0, last = tid(), fart = 1.1, mitt = 0.3 + r() * 0.4, bredd = 0.2, blink = null;
  const visa = () => { meter.firstChild.style.width = hit / need * 100 + '%'; meter.lastChild.textContent = t('BURNS {0}/{1}', hit, need); }; visa();
  const pos = () => 0.5 + Math.sin(fas) * 0.47;
  knapp.onpointerdown = (e) => {
    e.preventDefault(); if (!run) return;
    if (Math.abs(pos() - mitt) < bredd / 2) {
      hit++; visa(); blink = { c: 'rgba(143,240,164,0.3)', t: tid() }; A.burn && A.burn();
      if (hit >= need) { run = false; meter.classList.add('on'); setTimeout(done, 900); return; }
      fart *= 1.25; bredd *= 0.8; mitt = 0.15 + r() * 0.7;
    } else { hit = Math.max(0, hit - 1); visa(); blink = { c: 'rgba(255,59,59,0.3)', t: tid() }; A.glitchSnd(0.7); onFail && onFail(); }
  };
  const loop = () => {
    if (!run) return; const now = tid(), dt = Math.min(0.1, now - last); last = now; fas += dt * fart * 2;
    const w = cv.width, h = cv.height, y = h * 0.5, m = w * 0.06;
    ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d242d'; ctx.fillRect(m, y - h * 0.12, w - 2 * m, h * 0.24);
    ctx.fillStyle = 'rgba(143,240,164,0.45)'; ctx.fillRect(m + (mitt - bredd / 2) * (w - 2 * m), y - h * 0.2, bredd * (w - 2 * m), h * 0.4);
    const x = m + pos() * (w - 2 * m); ctx.fillStyle = '#f0a04b'; ctx.fillRect(x - w * 0.006, y - h * 0.32, w * 0.012, h * 0.64);
    if (blink && now - blink.t < 0.25) { ctx.fillStyle = blink.c; ctx.fillRect(0, 0, w, h); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  A.setStatic(0.15); api.stop = () => { run = false; A.setStatic(0); };
}

const NYA = { photo, motion, knock, hatch, breakers, stamps, burn };
