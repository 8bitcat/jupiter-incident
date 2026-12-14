import { t, LANG } from './i18n.js';
// Bilden i inspelningen: ritas i låg upplösning (240×135) med enkla former, sedan dither, brus, sveplinjer och
// störningar, och skalas upp utan utjämning. Scener: cabin, window, jupiter, cockpit, hall, airlock, face, black.
//   feed.setScene({ s: 'cabin', crew: 3, light: 0.6, red: 1, who: 'MAYA' })   feed.fx('glitch', 1)
const W = 240, H = 135;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

export class Feed {
  constructor(canvas) {
    this.cv = canvas; this.out = canvas.getContext('2d');
    this.lo = document.createElement('canvas'); this.lo.width = W; this.lo.height = H;
    this.g = this.lo.getContext('2d', { willReadFrequently: true });
    this.scene = { s: 'black' }; this.kind = 'stream'; this.t = 0; this.glitch = 0; this.dark = 0; this.flash = 0;
    this.staticBase = 0.08; this.views = 0; this.met = ''; this.label = ''; this.walk = 0;
    this.stars = Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * H, Math.random()]);
    this.running = false;
  }
  start() { if (this.running) return; this.running = true; let last = performance.now(); const loop = (now) => { if (!this.running) return; this.t += Math.min(0.1, (now - last) / 1000); last = now; this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop() { this.running = false; }
  setScene(o) { this.scene = { ...o }; this.walk = 0; if (o.s !== 'black') this.dark = 0; }
  fx(name, arg = 1) {
    if (name === 'glitch') this.glitch = Math.max(this.glitch, arg);
    if (name === 'dark') this.dark = 1;
    if (name === 'light') this.dark = 0;
    if (name === 'burst') this.flash = Math.max(this.flash, 0.5 * arg);
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
  }

  draw() {
    const g = this.g, s = this.scene, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const fn = SCENES[s.s] || SCENES.black;
    if (s.walk) this.walk += s.walk / 60;
    fn(g, s, t, this);
    if (s.red) { g.fillStyle = `rgba(255,20,10,${0.18 + 0.14 * Math.sin(t * 5)})`; g.globalCompositeOperation = 'overlay'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    this.post();
    // upp i full storlek
    const o = this.out, cw = this.cv.width, ch = this.cv.height;
    o.imageSmoothingEnabled = false; o.fillStyle = '#000'; o.fillRect(0, 0, cw, ch);
    o.drawImage(this.lo, 0, 0, W, H, 0, 0, cw, ch);
    // svep-linjer
    o.fillStyle = 'rgba(0,0,0,0.22)'; const step = Math.max(2, Math.round(ch / H));
    for (let y = 0; y < ch; y += step * 2) o.fillRect(0, y, cw, step * 0.6);
    this.overlay(o, cw, ch);
    this.glitch = Math.max(0, this.glitch - 0.016); this.flash = Math.max(0, this.flash - 0.01);
  }

  post() {
    const g = this.g, img = g.getImageData(0, 0, W, H), d = img.data, t = this.t;
    const mono = this.kind === 'cctv' ? [120, 255, 150] : this.kind === 'log' ? [255, 196, 120] : null;
    const st = this.staticBase + this.glitch * 0.25 + this.flash * 0.3, lv = 5, dk = 1 - this.dark;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, b = BAYER[(y & 3) * 4 + (x & 3)] / lv, nz = (Math.random() - 0.5) * st;
        let r = d[i] / 255, gg = d[i + 1] / 255, bb = d[i + 2] / 255;
        if (mono) { const l = 0.3 * r + 0.59 * gg + 0.11 * bb; r = l * mono[0] / 255; gg = l * mono[1] / 255; bb = l * mono[2] / 255; }
        r = (r + nz) * dk; gg = (gg + nz) * dk; bb = (bb + nz) * dk;
        d[i] = Math.round(Math.min(1, Math.max(0, r + b)) * (lv - 1)) / (lv - 1) * 255;
        d[i + 1] = Math.round(Math.min(1, Math.max(0, gg + b)) * (lv - 1)) / (lv - 1) * 255;
        d[i + 2] = Math.round(Math.min(1, Math.max(0, bb + b)) * (lv - 1)) / (lv - 1) * 255;
      }
    }
    // glitch: band som förskjuts i sidled
    if (this.glitch > 0.05 || Math.random() < 0.004) {
      const bands = 1 + Math.floor(this.glitch * 5);
      for (let k = 0; k < bands; k++) {
        const y0 = Math.floor(Math.random() * H), h = 2 + Math.floor(Math.random() * 10), dx = Math.round((Math.random() - 0.5) * 40 * (this.glitch + 0.3));
        for (let y = y0; y < Math.min(H, y0 + h); y++) {
          const row = d.slice(y * W * 4, (y + 1) * W * 4);
          for (let x = 0; x < W; x++) { const sx = (x - dx + W) % W; for (let c = 0; c < 3; c++) d[(y * W + x) * 4 + c] = row[sx * 4 + c] * (c === 0 ? 1.2 : 1); }
        }
      }
    }
    g.putImageData(img, 0, 0);
    void t;
  }

  overlay(o, cw, ch) {
    const u = ch / 135, f = (px) => `${Math.round(px * u)}px "Courier New", monospace`;
    o.textBaseline = 'top';
    if (this.kind === 'stream') {
      o.fillStyle = 'rgba(0,0,0,0.55)'; o.fillRect(5 * u, 5 * u, 92 * u, 13 * u);
      o.fillStyle = this.views ? '#ff2b2b' : '#777'; o.beginPath(); o.arc(12 * u, 11.5 * u, 3 * u, 0, 7); o.fill();
      o.fillStyle = '#fff'; o.font = 'bold ' + f(8); o.fillText('LIVE', 18 * u, 7.5 * u);
      o.font = f(7.5); o.fillStyle = '#ddd'; o.fillText(fmt(this.views), 42 * u, 8 * u);
    } else if (this.kind === 'cctv') {
      const cam = { hullcam: () => t('CAM 2  HULL EXT.'), rum: () => t('CAM 0  YOUR ROOM'), station: () => t('CAM 2  CONTROL RM.'), dish: () => t('CAM 1  DISH FIELD'), gshall: () => t('CAM 3  CORRIDOR B') }[this.scene.cam || this.scene.s];
      o.font = f(8); o.fillStyle = '#c8ffd0'; o.fillText(cam ? cam() : t('CAM 4  AIRLOCK CORR.'), 6 * u, 6 * u);
      if (Math.floor(this.t * 2) % 2) { o.fillStyle = '#ff3030'; o.beginPath(); o.arc(cw - 30 * u, 10 * u, 3 * u, 0, 7); o.fill(); }
      o.fillStyle = '#c8ffd0'; o.fillText('REC', cw - 25 * u, 6 * u);
    } else if (this.kind === 'none') {
    } else if (this.kind === 'log') {
      o.font = f(8); o.fillStyle = '#ffcf8a'; o.fillText(t('PRIVATE LOG · NOT STREAMED'), 6 * u, 6 * u);
    }
    if (this.met) { o.font = f(7); o.fillStyle = 'rgba(255,255,255,0.7)'; const w = o.measureText(this.met).width; o.fillText(this.met, cw - w - 6 * u, ch - 12 * u); }
    if (this.label) { o.font = f(7); o.fillStyle = 'rgba(255,255,255,0.7)'; o.fillText(this.label, 6 * u, ch - 12 * u); }
  }
}

export function fmt(n) { return (n === 1 ? t('{0} viewer', '1') : t('{0} viewers', (n || 0).toLocaleString(LANG === 'ar' ? 'en-US' : LANG))); }

// ---------- scener ----------
function wall(g, light, hue = [24, 30, 40]) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, rgb(hue, 0.6 * light)); gr.addColorStop(0.6, rgb(hue, 1.1 * light)); gr.addColorStop(1, rgb(hue, 0.4 * light));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;

function panels(g, light, t, y0 = 18) {
  for (let i = 0; i < 6; i++) {
    const x = 8 + i * 39;
    g.fillStyle = rgb([50, 58, 70], light); g.fillRect(x, y0, 32, 40);
    g.strokeStyle = rgb([20, 24, 30], 1); g.strokeRect(x + 0.5, y0 + 0.5, 32, 40);
    for (let k = 0; k < 4; k++) {
      const on = Math.sin(t * (1 + k * 0.7) + i * 3 + k) > 0.2;
      g.fillStyle = on ? ['#4f8', '#f84', '#48f', '#ff4'][k] : '#222'; g.fillRect(x + 4 + k * 7, y0 + 32, 3, 2);
    }
    g.fillStyle = rgb([30, 90, 120], light * (0.8 + 0.2 * Math.sin(t * 2 + i))); g.fillRect(x + 4, y0 + 5, 24, 18);
  }
}

function person(g, x, y, sc, t, col = '#0c0e12', rim = null, headphones = false) {
  const bob = Math.sin(t * 0.8 + x) * 1.5;
  y += bob;
  g.fillStyle = col;
  g.beginPath(); g.ellipse(x, y + 30 * sc, 22 * sc, 18 * sc, 0, Math.PI, 0); g.fill();
  g.fillRect(x - 22 * sc, y + 30 * sc, 44 * sc, 30 * sc);
  g.beginPath(); g.arc(x, y, 10 * sc, 0, 7); g.fill();
  g.fillRect(x - 4 * sc, y + 6 * sc, 8 * sc, 10 * sc);
  if (headphones) { g.strokeStyle = '#1a1d22'; g.lineWidth = 3 * sc; g.beginPath(); g.arc(x, y, 12 * sc, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.fillStyle = '#1a1d22'; g.fillRect(x - 13 * sc, y - 3 * sc, 4 * sc, 8 * sc); g.fillRect(x + 9 * sc, y - 3 * sc, 4 * sc, 8 * sc); }
  if (rim) { g.strokeStyle = rim; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 10 * sc, -Math.PI * 0.9, -Math.PI * 0.2); g.stroke(); }
}

export function jupiterDisc(g, cx, cy, r, t, light = 1) {
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
  const bands = [[210, 180, 140], [170, 120, 80], [225, 205, 170], [150, 100, 70], [230, 215, 185], [180, 130, 90], [205, 170, 130], [140, 95, 70]];
  for (let y = cy - r; y < cy + r; y++) {
    const v = (y - (cy - r)) / (2 * r), bi = Math.floor((v * 9 + Math.sin(v * 30 + t * 0.2) * 0.25) % bands.length);
    const c = bands[Math.abs(bi) % bands.length], sh = 0.75 + 0.25 * Math.sin(v * 40 + t * 0.5);
    g.fillStyle = rgb(c, sh * light); g.fillRect(cx - r, y, 2 * r, 1);
  }
  // stora röda fläcken
  g.fillStyle = rgb([190, 90, 60], light); g.beginPath(); g.ellipse(cx + r * 0.25 + Math.sin(t * 0.05) * 2, cy + r * 0.32, r * 0.17, r * 0.09, 0, 0, 7); g.fill();
  // terminator
  const sh = g.createRadialGradient(cx - r * 0.5, cy - r * 0.3, r * 0.2, cx, cy, r * 1.1);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = sh; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  g.restore();
}

function starfield(g, f, t, k = 1) { for (const [x, y, b] of f.stars) { g.fillStyle = `rgba(255,255,255,${(0.3 + b * 0.7) * k * (0.8 + 0.2 * Math.sin(t * 3 + x))})`; g.fillRect(x, y, 1, 1); } }

const SCENES = {
  black(g) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); },

  // GROUND_SHIFT.bin: markstationens kontrollrum (julgran, konsoler, fönster mot parabolen); crew 7 = en för många
  station(g, s, t, f) {
    const L = s.light ?? 0.8;
    wall(g, L, [30, 32, 34]);
    // fönster mot parabolen i snön
    g.fillStyle = rgb([14, 18, 30], 1); g.fillRect(150, 10, 80, 44);
    starfield(g, { stars: f.stars.filter(([x, y]) => x > 150 && x < 230 && y > 10 && y < 54) }, t, 0.5);
    g.fillStyle = rgb([200, 205, 215], 0.35 + 0.1 * L); g.fillRect(150, 46, 80, 8);
    g.strokeStyle = rgb([170, 175, 185], 0.6); g.lineWidth = 1;
    g.beginPath(); g.ellipse(196, 30, 14, 9, -0.5, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(196, 36); g.lineTo(192, 46); g.stroke();
    g.strokeStyle = rgb([60, 64, 70], L); g.lineWidth = 2; g.strokeRect(150, 10, 80, 44);
    // konsoler
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 34;
      g.fillStyle = rgb([44, 48, 54], L); g.fillRect(x, 26, 30, 26);
      g.fillStyle = rgb([40, 140, 90], L * (0.7 + 0.3 * Math.sin(t * 1.7 + i * 2))); g.fillRect(x + 3, 29, 24, 14);
      if (Math.sin(t * 2.3 + i) > 0.6) { g.fillStyle = '#f84'; g.fillRect(x + 4 + (i * 5) % 20, 46, 2, 2); }
    }
    g.fillStyle = rgb([36, 38, 42], L); g.fillRect(0, 88, W, H - 88);
    // julgranen i hörnet, slingan blinkar
    g.fillStyle = rgb([20, 60, 34], L); g.beginPath(); g.moveTo(232, 40); g.lineTo(212, 96); g.lineTo(252, 96); g.fill();
    for (let i = 0; i < 9; i++) { const on = Math.sin(t * 2 + i * 1.7) > 0; g.fillStyle = on ? ['#f44', '#ff4', '#4af'][i % 3] : '#222'; g.fillRect(218 + (i * 7) % 26, 52 + i * 5, 2, 2); }
    const n = s.crew ?? 0, xs = Array.from({ length: Math.min(n, 6) }, (_, i) => 24 + i * (n > 1 ? 160 / (Math.min(n, 6) - 1) : 0) + (n === 1 ? 86 : 0));
    xs.forEach((x, i) => person(g, x, 64 + (i % 2) * 5, 0.85, t, '#0a0b0d', L > 0.4 ? 'rgba(160,255,190,0.7)' : null, i === 2));
    // den sjunde: bakom granen, står helt still och vänd mot kameran
    if (n >= 7) { g.fillStyle = '#030304'; g.beginPath(); g.arc(224, 56, 7, 0, 7); g.fill(); g.fillRect(216, 62, 16, 34); g.fillStyle = `rgba(230,240,255,${0.5 + 0.4 * Math.sin(t * 9)})`; g.fillRect(221, 55, 1, 1); g.fillRect(226, 55, 1, 1); }
  },

  // parabolen på fältet i snön, natt; walk: figurer går ut och ställer sig i ring under den
  dish(g, s, t, f) {
    const L = s.light ?? 0.5;
    g.fillStyle = rgb([8, 10, 18], 1); g.fillRect(0, 0, W, H); starfield(g, f, t, 0.8);
    g.fillStyle = rgb([190, 196, 210], 0.25 + 0.3 * L); g.fillRect(0, 100, W, H - 100);
    // parabolen vrider sig långsamt mot... nedåt
    const vr = 0.35 + Math.min(1.2, f.walk * 0.6 + Math.sin(t * 0.05) * 0.1);
    g.save(); g.translate(W / 2, 62); g.rotate(vr);
    g.strokeStyle = rgb([160, 166, 178], 0.4 + 0.5 * L); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 40, 14, 0, 0, Math.PI); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -18); g.stroke(); g.restore();
    g.fillStyle = rgb([70, 74, 84], 0.5 + 0.5 * L); g.fillRect(W / 2 - 3, 66, 6, 36);
    const fl = 0.4 + 0.4 * Math.sin(t * 6); g.fillStyle = `rgba(255,40,30,${fl})`; g.fillRect(W / 2 - 1, 22, 2, 2);
    if (s.walk) { const n = Math.min(7, Math.floor(f.walk * 4)); for (let i = 0; i < n; i++) { const a = (i / 7) * Math.PI * 2; person(g, W / 2 + Math.cos(a) * 46, 98 + Math.sin(a) * 6, 0.35, t, '#020203'); } }
  },

  cabin(g, s, t, f) {
    const L = s.light ?? 1;
    wall(g, L); panels(g, L, t);
    // tak och golvlinjer i den runda modulen
    g.strokeStyle = rgb([70, 80, 95], L); g.lineWidth = 1;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(W / 2, -60 + i * 6, 170, 80, 0, 0, Math.PI); g.stroke(); }
    // lampa
    const fl = s.red ? 0.6 : (Math.random() < 0.01 ? 0.3 : 1);
    g.fillStyle = `rgba(255,240,210,${0.5 * L * fl})`; g.fillRect(90, 4, 60, 3);
    const n = s.crew ?? 0, xs = n === 1 ? [W / 2] : Array.from({ length: n }, (_, i) => 40 + i * ((W - 80) / Math.max(1, n - 1)));
    const rims = { MAYA: '#ff8fb4', THEO: '#c3a2ff', TYZ: '#6fd3ff', JUN: '#8ff0a4' };
    xs.forEach((x, i) => person(g, x, 70 + (i % 2) * 6, n === 1 ? 1.2 : 0.9, t, '#0b0d10', s.who ? rims[s.who] : rim(i, L)));
    if (s.red) { g.fillStyle = `rgba(255,0,0,${0.25 + 0.2 * Math.sin(t * 6)})`; g.fillRect(0, 0, W, H); }
    void f;
  },

  window(g, s, t, f) {
    const L = s.light ?? 0.7;
    wall(g, L * 0.7);
    g.fillStyle = '#000'; g.beginPath(); g.arc(W / 2, 52, 46, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(W / 2, 52, 46, 0, 7); g.clip(); starfield(g, f, t, 0.6); jupiterDisc(g, W / 2 + 10, 66, 52, t); g.restore();
    g.strokeStyle = rgb([90, 100, 115], L); g.lineWidth = 4; g.beginPath(); g.arc(W / 2, 52, 47, 0, 7); g.stroke();
    // ljuset från Jupiter på besättningen
    const n = s.crew ?? 2;
    for (let i = 0; i < n; i++) person(g, W / 2 - 50 + i * 100, 92, 1.1, t, '#08090b', 'rgba(230,190,140,0.9)');
  },

  jupiter(g, s, t, f) {
    starfield(g, f, t);
    const cx = 150, cy = 75, r = 95;
    jupiterDisc(g, cx, cy, r, t);
    // Io
    const io = [30 + Math.sin(t * 0.1) * 4, 32];
    g.fillStyle = '#e8d070'; g.beginPath(); g.arc(io[0], io[1], 4, 0, 7); g.fill();
    if (s.flux) {
      const a = 0.35 + 0.3 * Math.sin(t * 4);
      g.strokeStyle = `rgba(120,200,255,${a})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(io[0], io[1]); g.quadraticCurveTo(80, -10, cx - 20, cy - r + 12); g.stroke();
      g.beginPath(); g.moveTo(io[0], io[1]); g.quadraticCurveTo(70, 120, cx - 30, cy + r - 14); g.stroke();
    }
    if (s.ship) { const x = 70 + Math.sin(t * 0.07) * 6; g.fillStyle = '#ccc'; g.fillRect(x, 100, 5, 2); g.fillRect(x + 1, 98, 1, 6); g.fillStyle = `rgba(255,60,40,${Math.floor(t * 1.5) % 2})`; g.fillRect(x + 5, 100, 1, 1); }
  },

  cockpit(g, s, t, f) {
    const L = s.light ?? 0.6;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); starfield(g, f, t, 0.8);
    // fönsterram
    g.fillStyle = rgb([28, 32, 38], L); g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 0); g.lineTo(60, 70); g.lineTo(0, 90); g.fill();
    g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 30, 0); g.lineTo(W - 60, 70); g.lineTo(W, 90); g.fill();
    g.fillStyle = rgb([40, 44, 52], L); g.fillRect(0, 70, W, H - 70);
    for (let i = 0; i < 8; i++) { g.fillStyle = rgb([180, 120, 40], L * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2))); g.fillRect(14 + i * 28, 78, 20, 10); }
    const n = s.crew ?? 1;
    for (let i = 0; i < n; i++) person(g, n === 1 ? W / 2 : W / 2 - 45 + i * 90, 78, 1.1, t, '#070809', 'rgba(255,190,110,0.8)', i === 1);
  },

  hall(g, s, t, f) {
    const vx = W / 2, vy = 60;
    g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
    for (let i = 8; i >= 0; i--) {
      const k = Math.pow(0.72, i), w = 230 * k, h = 130 * k;
      const lit = (i % 2 === 0) && !(i === 4 && Math.sin(t * 13) > 0.6);
      g.fillStyle = rgb([60, 66, 74], (lit ? 1 : 0.55) * (1 - i * 0.08));
      g.fillRect(vx - w / 2, vy - h / 2, w, h);
      g.fillStyle = rgb([20, 22, 26], 1); g.fillRect(vx - w / 2 + 6 * k, vy - h / 2 + 6 * k, w - 12 * k, h - 12 * k);
      if (lit) { g.fillStyle = 'rgba(240,250,240,0.8)'; g.fillRect(vx - 10 * k, vy - h / 2 + 2 * k, 20 * k, 2 * k); }
    }
    // dörren längst in
    g.fillStyle = '#2a2f35'; g.beginPath(); g.arc(vx, vy, 7, 0, 7); g.fill();
    const d = Math.min(0.95, (s.fig || 0) + f.walk);
    if (d > 0 && d < 0.95) { const sc = 1.3 * (1 - d) + 0.12; person(g, vx + Math.sin(t * 3) * 2 * sc, vy - 10 * sc + 40 * (1 - d), sc, t, '#050506'); }
  },

  airlock(g, s, t, f) {
    g.fillStyle = '#16181b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2b2f34'; g.beginPath(); g.arc(W / 2, 64, 52, 0, 7); g.fill();
    g.fillStyle = '#1b1e22'; g.beginPath(); g.arc(W / 2, 64, 42, 0, 7); g.fill();
    g.fillStyle = '#0a0b0c'; g.beginPath(); g.arc(W / 2, 64, 16, 0, 7); g.fill();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * 0.05 * (s.red ? 6 : 0); g.fillStyle = '#3a3f46'; g.fillRect(W / 2 + Math.cos(a) * 34 - 2, 64 + Math.sin(a) * 34 - 2, 4, 4); }
    const on = s.red ? Math.floor(t * 3) % 2 : 0;
    g.fillStyle = on ? '#ff2a1a' : '#4a1210'; g.fillRect(W / 2 - 6, 4, 12, 6);
    if (s.fig) person(g, W / 2, 78, 1.3, t, '#050506');
    void f;
  },

  face(g, s, t) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const gl = g.createRadialGradient(W / 2, H + 20, 10, W / 2, H, 120);
    gl.addColorStop(0, `rgba(80,140,200,${0.55 + 0.1 * Math.sin(t * 7)})`); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    person(g, W / 2, 52, 2.2, t * 0.3, '#020203', 'rgba(110,190,255,0.6)', true);
  },

  // skrovkameran utanför: skrovet snett nerifrån, Jupiter bakom, bleka gestalter utan dräkt på skrovet (figs), close = något framför linsen
  hullcam(g, s, t, f) {
    starfield(g, f, t, 0.7);
    jupiterDisc(g, W - 30, 10, 85, t, 0.75);
    g.fillStyle = '#2a2e33'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 92); g.lineTo(W, 70); g.lineTo(W, H); g.fill();
    g.strokeStyle = '#1a1d21'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const x = i * 30; g.beginPath(); g.moveTo(x, 92 - x * 0.09); g.lineTo(x - 18, H); g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 104 + k * 12); g.lineTo(W, 82 + k * 14); g.stroke(); }
    g.fillStyle = '#3a3f46'; g.beginPath(); g.ellipse(64, 96, 18, 7, -0.09, 0, 7); g.fill();
    g.fillStyle = '#101214'; g.beginPath(); g.ellipse(64, 96, 12, 4.5, -0.09, 0, 7); g.fill();
    const n = s.figs || 0;
    for (let i = 0; i < n; i++) {
      const x = 40 + ((i * 47) % 180), d = 0.22 + ((i * 29) % 10) / 32, y = 88 - x * 0.09 - 24 * d;
      person(g, x + Math.sin(t * 0.4 + i) * 1.5, y, d, t * 0.2 + i, `rgba(205,214,220,${0.55 + 0.25 * Math.sin(t * 2 + i * 1.7)})`);
    }
    if (s.close) { g.fillStyle = 'rgba(215,220,224,0.92)'; g.beginPath(); g.ellipse(W / 2, H / 2 + 8, 95, 80, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(150,156,160,0.5)'; for (let k = 0; k < 4; k++) g.fillRect(W / 2 - 60 + k * 32, 0, 18, H / 2); }
  },

  // Europa: isklotet med sina sprickor; lights > 0 = ljus i sprickorna, fler ju längre man tittar
  europa(g, s, t, f) {
    starfield(g, f, t);
    const cx = W / 2, cy = 72, r = 64;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    const gr = g.createRadialGradient(cx - 20, cy - 20, 8, cx, cy, r); gr.addColorStop(0, '#e9e6df'); gr.addColorStop(1, '#9b958a');
    g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    g.strokeStyle = 'rgba(120,70,45,0.75)'; g.lineWidth = 1.2;
    const sprickor = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39, x0 = cx + Math.cos(a) * r * 1.1, y0 = cy + Math.sin(a) * r * 0.9, x1 = cx - Math.cos(a * 1.3) * r, y1 = cy - Math.sin(a * 0.7) * r;
      const mx = (x0 + x1) / 2 + Math.sin(i) * 20, my = (y0 + y1) / 2 + Math.cos(i * 2) * 16;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); sprickor.push([x0, y0, mx, my, x1, y1]);
    }
    if (s.lights) {
      const antal = Math.min(400, Math.floor(30 + t * 40));
      for (let k = 0; k < antal; k++) {
        const [x0, y0, mx, my, x1, y1] = sprickor[k % sprickor.length], u = ((k * 0.618) % 1);
        const x = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * mx + u * u * x1, y = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * my + u * u * y1;
        g.fillStyle = `rgba(255,250,215,${0.5 + 0.5 * Math.sin(t * 3 + k)})`; g.fillRect(x, y, 1, 1);
      }
    }
    const sh = g.createRadialGradient(cx - r * 0.4, cy - r * 0.3, r * 0.3, cx, cy, r * 1.1); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.8)');
    g.fillStyle = sh; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    g.restore();
  },

  // 0.5.0 «CAM 0 · ditt rum»: övervakningsbild uppifrån i ett hörn av spelarens sovrum, natt. Sängen med någon i,
  // telefonen som lyser, dörren till höger. openAt = när dörren börjar glida upp; hand/face = det som syns i springan.
  rum(g, s, t, f) {
    g.fillStyle = '#15181a'; g.fillRect(0, 0, W, H);
    // golv och väggar i perspektiv
    g.fillStyle = '#1d2124'; g.beginPath(); g.moveTo(0, H); g.lineTo(34, 70); g.lineTo(206, 70); g.lineTo(W, H); g.fill();
    g.fillStyle = '#191c1f'; g.fillRect(34, 8, 172, 62);
    g.strokeStyle = '#0c0e0f'; g.beginPath(); g.moveTo(34, 8); g.lineTo(34, 70); g.lineTo(0, H); g.moveTo(206, 8); g.lineTo(206, 70); g.lineTo(W, H); g.stroke();
    // fönster med månljus och ljusstrimman på golvet
    g.fillStyle = '#3a4248'; g.fillRect(52, 16, 34, 26); g.fillStyle = '#5d6a70'; g.fillRect(54, 18, 14, 22); g.fillRect(70, 18, 14, 22);
    g.fillStyle = 'rgba(120,135,140,0.10)'; g.beginPath(); g.moveTo(54, 42); g.lineTo(84, 42); g.lineTo(110, 120); g.lineTo(46, 120); g.fill();
    // sängen med någon som sover, telefonen lyser på täcket
    g.fillStyle = '#2b3135'; g.fillRect(18, 86, 92, 36); g.fillStyle = '#3a4146'; g.fillRect(18, 82, 22, 12);
    g.fillStyle = '#353c41'; g.beginPath(); g.ellipse(70, 92, 34, 9 + Math.sin(t * 1.1) * 0.6, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#4a5358'; g.beginPath(); g.arc(30, 84, 5, 0, 7); g.fill();
    g.fillStyle = `rgba(150,200,255,${0.55 + 0.15 * Math.sin(t * 9)})`; g.fillRect(56, 90, 6, 3);
    // dörren: karmen, springan som växer och dörrbladet
    const d = s.openAt != null ? Math.min(0.42, Math.max(0, (t - s.openAt) / 14)) : 0, x0 = 166, x1 = 198, y0 = 22, y1 = 76;
    g.fillStyle = '#0e1011'; g.fillRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 3);
    const glipa = (x1 - x0) * d;
    g.fillStyle = '#000'; g.fillRect(x0, y0, glipa, y1 - y0);
    g.fillStyle = '#2c3236'; g.fillRect(x0 + glipa, y0, x1 - x0 - glipa, y1 - y0);
    g.fillStyle = '#596166'; g.fillRect(x0 + glipa + 3, y0 + 28, 2, 2);
    if (s.face && glipa > 6) {
      g.fillStyle = 'rgba(205,212,214,0.9)'; g.beginPath(); g.ellipse(x0 + glipa - 3, y0 + 14, 4, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#000'; g.fillRect(x0 + glipa - 5, y0 + 12, 2, 2);
    }
    if (s.hand && glipa > 3) {
      g.fillStyle = 'rgba(210,216,218,0.95)';
      for (let k = 0; k < 4; k++) g.fillRect(x0 + glipa - 1 + (k % 2), y0 + 24 + k * 3, 3, 2);
    }
    void f;
  },

  // ansiktet som blinkar förbi när signalen går: blekt, stora svarta ögonhålor, öppen mun
  ansikte(g, s, t) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const j = Math.sin(t * 60) * 1.5, cx = W / 2 + j, cy = 70;
    g.fillStyle = '#c9cfd1'; g.beginPath(); g.ellipse(cx, cy, 48, 66, 0, 0, 7); g.fill();
    g.fillStyle = '#9aa1a4'; g.beginPath(); g.ellipse(cx, cy + 20, 40, 40, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx - 18, cy - 12, 11, 14, 0.15, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 18, cy - 12, 11, 14, -0.15, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx, cy + 34, 9, 20 + Math.sin(t * 20) * 2, 0, 0, 7); g.fill();
    void s;
  },
};
function rim(i, L) { return L > 0.4 ? ['#6fd3ff', '#ff8fb4', '#8ff0a4', '#c3a2ff', '#f0a04b'][i % 5] : null; }
