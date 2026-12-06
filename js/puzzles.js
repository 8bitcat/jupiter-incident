// Pusslen som låser upp ett segment. Alla byggs för fingrar (stora reglage, tryck i stället för dra-och-släpp).
//   tune    – ställ FREQ och PHASE tills vågorna ligger på varandra, håll stilla (drift = målet rör sig)
//   order   – byt plats på paketen tills vågen går ihop (tryck på två för att byta)
//   spectro – vrid SKEW tills ordet syns i spektrogrammet, välj ordet
//   key     – skriv nyckeln till sista segmentet
import * as A from './audio.js';
import { t } from './i18n.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

export function mountPuzzle(root, def, { onSolve, onFail, segId }) {
  root.innerHTML = '';
  const head = el('div', 'pz-head', `<div class="pz-title">${t('DECODE · SEG {0}', String(segId).padStart(2, '0'))}</div><div class="pz-sub"></div>`);
  root.append(head);
  const sub = head.querySelector('.pz-sub');
  const api = { stop() {}, solve: () => done() };
  let solved = false;
  const done = () => { if (solved) return; solved = true; api.stop(); A.setTone(false); A.setStatic(0); A.blip(660, 0.08, 0.08); setTimeout(() => A.blip(990, 0.12, 0.08), 90); onSolve(); };
  if (def.type === 'tune') tune(root, def, sub, done, api);
  else if (def.type === 'order') order(root, def, sub, done, api);
  else if (def.type === 'spectro') spectro(root, def, sub, done, api, onFail);
  else if (def.type === 'key') key(root, def, sub, done, api, onFail);
  return api;
}

function canvasBox(root, h = 0.5) {
  const wrap = el('div', 'pz-canvas'); const cv = el('canvas'); wrap.append(cv); root.append(wrap);
  const fit = () => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.width * h * dpr; cv.style.height = r.width * h + 'px'; };
  fit(); return { cv, ctx: cv.getContext('2d'), fit };
}
function slider(root, label, val) {
  const row = el('label', 'pz-slider', `<span>${label}</span>`); const inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 1000; inp.value = Math.round(val * 1000);
  row.append(inp); root.append(row); return { get: () => inp.value / 1000, inp };
}

// ---------- tune ----------
function tune(root, def, sub, done, api) {
  sub.textContent = def.tutorial ? t('Drag FREQ until the waves have the same rhythm. Then PHASE until they overlap. Hold it steady.') : t('Lock the carrier. Hold it steady.') + (def.drift ? ' ' + t('The signal is drifting.') : '');
  const { cv, ctx } = canvasBox(root, 0.48);
  const meter = el('div', 'pz-meter', `<div></div><span>${t('CARRIER LOCK')}</span>`); root.append(meter);
  const r = rng(def.f * 1000);
  const sf = slider(root, 'FREQ', (def.f + 0.4 + r() * 0.2) % 1), sp = slider(root, 'PHASE', (def.p + 0.35 + r() * 0.3) % 1);
  let lock = 0, run = true, tm = 0, last = performance.now();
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
      const tile = el('button', 'pz-tile' + (slot === sel ? ' sel' : '')); const cv = el('canvas'); tile.append(cv, el('span', '', 'PKT ?' + ((p * 37 + 11) % 256).toString(16).toUpperCase()));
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
function key(root, def, sub, done, api, onFail) {
  sub.innerHTML = t('SEG 12 is encrypted.') + '<br><i>' + t('"The key to the last file is the name of the first one we lost." – Cmdr. Okafor') + '</i>';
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
