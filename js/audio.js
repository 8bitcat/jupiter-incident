// Allt ljud görs i Web Audio, utan ljudfiler: brus, Jupiters radiostorm (L- och S-bursts), "röster" i bruset,
// knackningar, larm, motorbränning och puzzlets bärvåg. Startas vid första tryck (iOS kräver det).
let ctx = null, master = null, noiseBuf = null, bed = null, tone = null, drone = null;
let muted = false, tystEl = null, topp = null, musOnskad = 0;

// iPhone: Web Audio följer annars ljudlöst-knappen, och då hörs ingenting alls (Carl 2026-12-06).
// 'playback' = som en video- eller musikapp. Äldre iOS utan audioSession: ett tyst <audio>-element i loop.
function ljudlage() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* ok */ }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!ios || tystEl) return;
  try {
    const n = 2000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, str) => [...str].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    tystEl = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); tystEl.loop = true; tystEl.setAttribute('playsinline', '');
    tystEl.play().catch(() => { tystEl = null; });
  } catch { tystEl = null; }
}
// webben: ljud får starta först vid ett tryck – det första trycket var som helst räcker
for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, () => initAudio(), true);
// iPhone pausar ljudet när appen läggs undan – starta igen när den kommer tillbaka
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });

export function audioReady() { return !!ctx; }

// Låsskärmen/«spelas nu» på iPhone: utan uppgifter visar iOS sidans adress («localhost») och en tom ruta (Carl 2026-12-07).
// nuSpelas('SEG 03 · THE DELAY') sätter titel, rad två och appikonen; knapparna pausar/startar ljudet.
let nuTitel = '2011 Jupiter Incident', nuBild = 'css/ikon-512.png';
export function nuSpelasApp(titel, bild) { nuTitel = titel; nuBild = bild; }
export function nuSpelas(rad = '') {
  const ms = navigator.mediaSession; if (!ms || typeof MediaMetadata === 'undefined') return;
  try {
    const src = new URL(nuBild, location.href).href;
    ms.metadata = new MediaMetadata({ title: rad || nuTitel, artist: rad ? nuTitel : 'The Halcyon tapes', album: '2011 Jupiter Incident', artwork: [{ src, sizes: '512x512', type: 'image/png' }] });
    ms.setActionHandler('play', () => { initAudio(); ms.playbackState = 'playing'; });
    ms.setActionHandler('pause', () => { ctx?.suspend().catch(() => {}); ms.playbackState = 'paused'; });
    for (const a of ['seekbackward', 'seekforward', 'previoustrack', 'nexttrack']) try { ms.setActionHandler(a, null); } catch { /* ok */ }
    ms.playbackState = 'playing';
  } catch { /* äldre webbläsare */ }
}

export function initAudio() {
  ljudlage();
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!navigator.mediaSession?.metadata) nuSpelas();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
  topp = ctx.createAnalyser(); topp.fftSize = 2048; master.connect(topp);
  setTimeout(() => { if (musOnskad > 0) setMusic(musOnskad); }, 0);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Statisk bädd: brus genom bandpass, nivån styrs av setStatic
  const n = noise(true), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.6;
  const g = ctx.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(g); g.connect(master); n.start();
  bed = { g, bp };
  // Dov ton under allt
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), dg = ctx.createGain();
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 43; o2.frequency.value = 43.6; lp.type = 'lowpass'; lp.frequency.value = 160;
  dg.gain.value = 0; o1.connect(lp); o2.connect(lp); lp.connect(dg); dg.connect(master); o1.start(); o2.start();
  drone = { g: dg, lp };
}

export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05); }
export function isMuted() { return muted; }

function noise(loop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; if (loop) s.loopStart = Math.random(); return s; }
const now = () => ctx.currentTime;

export function setStatic(level, t = 0.2) { if (bed) bed.g.gain.setTargetAtTime(Math.max(0, level) * 0.16, now(), t); }
export function setDrone(level, t = 1) { if (drone) { drone.g.gain.setTargetAtTime(level * 0.22, now(), t); drone.lp.frequency.setTargetAtTime(120 + level * 140, now(), t); } }

// Jupiters L-burst: brus som sveper och andas som bränningar
export function burst(strength = 1) {
  if (!ctx) return;
  const dur = 2.2 + strength * 1.2, t0 = now();
  const n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(500, t0);
  bp.frequency.linearRampToValueAtTime(1300, t0 + dur * 0.4); bp.frequency.linearRampToValueAtTime(420, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  const waves = 3 + Math.round(strength * 2);
  for (let i = 0; i < waves; i++) {
    const a = t0 + (i / waves) * dur, peak = (0.25 + Math.random() * 0.25) * Math.min(1.6, strength);
    g.gain.linearRampToValueAtTime(peak, a + dur / waves * 0.45); g.gain.linearRampToValueAtTime(0.03, a + dur / waves);
  }
  g.gain.linearRampToValueAtTime(0, t0 + dur + 0.1);
  n.connect(bp); bp.connect(g); g.connect(master); n.start(t0); n.stop(t0 + dur + 0.2);
  if (strength > 1.2) sburst(0.6);
}

// S-bursts: snabba knäppar med fallande tonhöjd
export function sburst(strength = 1) {
  if (!ctx) return;
  const t0 = now(), n = Math.round(14 + strength * 14);
  for (let i = 0; i < n; i++) {
    const t = t0 + Math.random() * 1.6, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(2600 + Math.random() * 1800, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.03);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * strength, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.05);
  }
}

// En "röst" i bruset: brus genom formantfilter, ett par stavelser
const VOWELS = { a: [730, 1090], e: [530, 1840], i: [300, 2200], o: [570, 840], u: [440, 1020] };
// 0.5.1 (Carl: «tydligare så man hör att det sägs»): det inspelade ordet (tools/rost/brus.py → audio/vr/fx-<ord>.mp3)
// spelas ovanpå det gamla bruset. Finns ingen fil hörs bara bruset som förut.
export const voiceFx = (word) => `audio/vr/fx-${word}.mp3`;
const FX_ORD = new Set(['chat', 'hello', 'ruth']);   // orden i FX('voice', …) i story.js – samma lista som brus.py spelar in
export function voice(word = 'chat') {
  if (!ctx) return;
  if (FX_ORD.has(word) && !muted) loadVoice(voiceFx(word)).then((buf) => {
    if (!buf || !ctx) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = 2;
    s.connect(g); g.connect(master); s.start(now() + 0.12);
  });
  const t0 = now() + 0.05, sy = word.replace(/[^aeiou]/g, '') || 'a';
  [...sy].forEach((v, i) => {
    const [f1, f2] = VOWELS[v] || VOWELS.a, t = t0 + i * 0.32;
    for (const [f, q, amp] of [[f1, 9, 0.5], [f2, 12, 0.3]]) {
      const n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(f * 0.92, t); bp.frequency.linearRampToValueAtTime(f, t + 0.25); bp.Q.value = q;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.06); g.gain.linearRampToValueAtTime(0, t + 0.3);
      n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.35);
    }
  });
}

// Knackningar, t.ex. [3, 1] = tre, paus, en
export function knock(pattern = [3, 1]) {
  if (!ctx) return;
  let t = now() + 0.05;
  pattern.forEach((k, gi) => {
    for (let i = 0; i < k; i++) { thud(t); t += 0.26; }
    t += gi < pattern.length - 1 ? 0.7 : 0;
  });
}
function thud(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3);
  const n = noise(), lp = ctx.createBiquadFilter(), ng = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900;
  ng.gain.setValueAtTime(0.4, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  n.connect(lp); lp.connect(ng); ng.connect(master); n.start(t); n.stop(t + 0.08);
}

export function alarm(sec = 3) {
  if (!ctx) return;
  const t0 = now(), o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 1800;
  for (let i = 0; i < sec * 2; i++) { o.frequency.setValueAtTime(i % 2 ? 620 : 880, t0 + i * 0.5); }
  g.gain.setValueAtTime(0.07, t0); g.gain.setValueAtTime(0.07, t0 + sec - 0.05); g.gain.linearRampToValueAtTime(0, t0 + sec);
  o.connect(lp); lp.connect(g); g.connect(master); o.start(t0); o.stop(t0 + sec + 0.05);
}

export function hatch() {
  if (!ctx) return;
  const t0 = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  bp.type = 'bandpass'; bp.frequency.setValueAtTime(300, t0); bp.frequency.linearRampToValueAtTime(1800, t0 + 1.3); bp.Q.value = 1.2;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.35, t0 + 0.2); g.gain.linearRampToValueAtTime(0, t0 + 1.5);
  n.connect(bp); bp.connect(g); g.connect(master); n.start(t0); n.stop(t0 + 1.6);
  thud(t0 + 1.4);
}

export function burn() {
  if (!ctx) return;
  const t0 = now(), n = noise(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(120, t0); lp.frequency.linearRampToValueAtTime(420, t0 + 1.5);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.8, t0 + 1); g.gain.setValueAtTime(0.8, t0 + 2.6); g.gain.linearRampToValueAtTime(0, t0 + 3.2);
  n.connect(lp); lp.connect(g); g.connect(master); n.start(t0); n.stop(t0 + 3.3);
}

export function glitchSnd(amount = 1) {
  if (!ctx) return;
  const t0 = now();
  for (let i = 0; i < 6 * amount; i++) {
    const t = t0 + Math.random() * 0.5 * amount, n = noise(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 4000;
    g.gain.setValueAtTime(0.25, t); g.gain.setValueAtTime(0, t + 0.02 + Math.random() * 0.06);
    n.connect(hp); hp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.1);
  }
}

// 0.5.0: notisplinget, andning i ena örat, en dörr som knarrar och skriket när ansiktet syns
export function ding() {
  if (!ctx) return;
  const t0 = now();
  [[1568, 0], [2093, 0.11]].forEach(([f, d]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.09, t0 + d + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.5);
    o.connect(g); g.connect(master); o.start(t0 + d); o.stop(t0 + d + 0.55);
  });
}
// andetag nära örat: brus genom ett bandpassfilter som andas in och ut; pan -1 = vänster öra
export function breathe(sec = 7, pan = -0.85) {
  if (!ctx) return;
  const t0 = now() + 0.05, n = noise(true), bp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  bp.type = 'bandpass'; bp.Q.value = 1.4; g.gain.setValueAtTime(0, t0);
  let t = t0;
  while (t < t0 + sec - 1) {
    const inn = 1.3 + Math.random() * 0.4, ut = 1.7 + Math.random() * 0.5;
    bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1300, t + inn);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + inn * 0.8); g.gain.linearRampToValueAtTime(0.03, t + inn);
    bp.frequency.linearRampToValueAtTime(480, t + inn + ut); g.gain.linearRampToValueAtTime(0.3, t + inn + 0.25); g.gain.linearRampToValueAtTime(0.0001, t + inn + ut);
    t += inn + ut + 0.35;
  }
  n.connect(bp); bp.connect(g);
  if (p) { p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master);
  n.start(t0); n.stop(t + 0.1);
}
// gångjärnet: en låg sågtand som hackar fram och tillbaka genom ett smalt filter
export function creak(sec = 5) {
  if (!ctx) return;
  const t0 = now() + 0.05, o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 6;
  for (let t = 0; t < sec; t += 0.07) o.frequency.setValueAtTime(38 + Math.random() * 26 + Math.sin(t * 1.3) * 18, t0 + t);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.5, t0 + 0.4); g.gain.setValueAtTime(0.5, t0 + sec - 0.6); g.gain.linearRampToValueAtTime(0, t0 + sec);
  o.connect(bp); bp.connect(g); g.connect(master); o.start(t0); o.stop(t0 + sec + 0.05);
}
export function stinger(styrka = 1) {
  if (!ctx) return;
  const t0 = now();
  [233, 247, 262, 370].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? 'square' : 'sawtooth';
    o.frequency.setValueAtTime(f * 1.5, t0); o.frequency.exponentialRampToValueAtTime(f * 0.6, t0 + 1.2);
    g.gain.setValueAtTime(0.13 * styrka, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 1.35);
  });
  const n = noise(), g = ctx.createGain(); g.gain.setValueAtTime(0.5 * styrka, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
  n.connect(g); g.connect(master); n.start(t0); n.stop(t0 + 0.65);
}

export function blip(f = 1200, len = 0.04, vol = 0.06) {
  if (!ctx) return;
  const t = now(), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.01);
}
// ett nytt chattmeddelande: det gamla pipet (Carl 12-06: «ta inte bort det gamla») plus ett mjukt "plopp" som hörs i telefonens högtalare
export function chatTick() {
  if (!ctx) return;
  blip(2200 + Math.random() * 300, 0.015, 0.018);
  const t = now(), o = ctx.createOscillator(), g = ctx.createGain(), f = 1500 + Math.random() * 250;
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.04);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
}

// NASA:s Quindar-toner: pip före (2525 Hz) och efter (2475 Hz) varje radiosändning
export function quindar(slut = false) {
  if (!ctx || muted) return Promise.resolve();
  const t = now() + 0.02, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = slut ? 2475 : 2525;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01); g.gain.setValueAtTime(0.05, t + 0.24); g.gain.linearRampToValueAtTime(0, t + 0.25);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.27);
  return new Promise((r) => setTimeout(r, 320));
}

// högsta nivån just nu (0–1), för testerna
export function niva() { if (!topp) return 0; const d = new Float32Array(topp.fftSize); topp.getFloatTimeDomainData(d); return d.reduce((m, x) => Math.max(m, Math.abs(x)), 0); }

// ---------- musiken i menyerna: långsam, mörk rymdmusik som görs här och nu (ingen ljudfil) ----------
// D-moll med en främmande ton i varje ackord: Dm(add9) – B♭maj7(#11) – Gm(add9) – A7sus4(♭9). Över det
// glesa klockor ur D-moll med eko, och ibland ett radiosus. Spelar i start, filer, tråd och inställningar,
// tystnar när ett segment eller ett pussel öppnas.
const ACKORD = [[38, 50, 53, 57, 64], [34, 46, 53, 57, 64], [31, 50, 55, 58, 69], [33, 52, 55, 58, 62]];
const KLOCKOR = [74, 76, 77, 81, 84, 86, 89];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
let mus = null;
function musikBuss() {
  if (mus) return mus;
  const ut = ctx.createGain(); ut.gain.value = 0; ut.connect(master);
  // efterklang: brus som klingar av under 4 s
  const len = ctx.sampleRate * 4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const rev = ctx.createConvolver(); rev.buffer = ir; const revG = ctx.createGain(); revG.gain.value = 0.55; rev.connect(revG); revG.connect(ut);
  const eko = ctx.createDelay(2); eko.delayTime.value = 0.43; const ekoG = ctx.createGain(); ekoG.gain.value = 0.42;
  eko.connect(ekoG); ekoG.connect(eko); ekoG.connect(rev); ekoG.connect(ut);
  mus = { ut, rev, eko, niva: 0, nasta: 0, ackord: 0, timer: 0, klocka: 0, sus: 0 };
  return mus;
}
function ackord(t0, notes) {
  const LEN = 10, A = 3.5, R = 4.5, lp = ctx.createBiquadFilter(), g = ctx.createGain();
  lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(520, t0); lp.frequency.linearRampToValueAtTime(950, t0 + LEN * 0.55); lp.frequency.linearRampToValueAtTime(600, t0 + LEN + R);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + A); g.gain.setValueAtTime(1, t0 + LEN); g.gain.linearRampToValueAtTime(0, t0 + LEN + R);
  lp.connect(g); g.connect(mus.ut); g.connect(mus.rev);
  const slut = t0 + LEN + R + 0.1;
  notes.forEach((m, i) => {
    if (i === 0) { // basen: ren sinus, en oktav upp så att telefonen kan återge den
      const o = ctx.createOscillator(), bg = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m + 12); bg.gain.value = 0.11;
      o.connect(bg); bg.connect(g); o.start(t0); o.stop(slut); return;
    }
    for (const [typ, cent, amp] of [['sawtooth', -7, 0.022], ['triangle', 6, 0.04]]) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = typ; o.frequency.value = hz(m); o.detune.value = cent; og.gain.value = amp;
      o.connect(og); og.connect(lp); o.start(t0); o.stop(slut);
    }
  });
  return LEN;
}
function klocka(t) {
  const m = KLOCKOR[Math.floor(Math.random() * KLOCKOR.length)], amp = 0.03 + Math.random() * 0.03;
  for (const [mm, a] of [[m, amp], ...(Math.random() < 0.3 ? [[m - 5, amp * 0.6]] : [])]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(mm);
    const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'sine'; o2.frequency.value = hz(mm) * 2.76; g2.gain.value = 0.25; // klockans övertoner
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(mus.eko); g.connect(mus.rev); g.connect(mus.ut);
    o.start(t); o2.start(t); o.stop(t + 3.3); o2.stop(t + 3.3);
  }
}
function radiosus(t) {
  const n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), d = 5 + Math.random() * 3;
  bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(380, t); bp.frequency.exponentialRampToValueAtTime(1500, t + d * 0.6); bp.frequency.exponentialRampToValueAtTime(500, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + d * 0.5); g.gain.linearRampToValueAtTime(0, t + d);
  n.connect(bp); bp.connect(g); g.connect(mus.rev); g.connect(mus.ut); n.start(t); n.stop(t + d + 0.1);
}
function musikVarv() {
  if (!mus || mus.niva <= 0) { if (mus) mus.timer = 0; return; }
  mus.timer = setTimeout(musikVarv, 400);
  if (ctx.state !== 'running') return;
  const t = now();
  if (mus.nasta < t + 1.5) { const s = Math.max(mus.nasta, t + 0.1); mus.nasta = s + ackord(s, ACKORD[mus.ackord++ % ACKORD.length]); }
  if (mus.klocka < t) { klocka(t + 0.05); mus.klocka = t + 2.5 + Math.random() * 5; }
  if (mus.sus < t) { if (mus.sus) radiosus(t + 0.05); mus.sus = t + 14 + Math.random() * 16; }
}
// nivå 0–1; 0 tonar ut på ett par sekunder
export function setMusic(niva = 1) {
  musOnskad = niva;
  if (!ctx) return;
  musikBuss();
  mus.niva = niva;
  mus.ut.gain.setTargetAtTime(niva * 0.9, now(), niva > 0 ? 1.2 : 0.5);
  if (niva > 0 && !mus.timer) { mus.klocka = now() + 2; musikVarv(); }
}

// Puzzlets bärvåg: en ton som blir renare ju närmare spelaren är
export function setTone(on, freq = 440, purity = 0) {
  if (!ctx) return;
  if (on && !tone) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); tone = { o, g };
  }
  if (!tone) return;
  if (!on) { tone.g.gain.setTargetAtTime(0, now(), 0.05); const t = tone; tone = null; setTimeout(() => { try { t.o.stop(); } catch {} }, 400); return; }
  tone.o.frequency.setTargetAtTime(freq, now(), 0.03);
  tone.g.gain.setTargetAtTime(0.03 + purity * 0.08, now(), 0.05);
}

// ---------- inspelade röster (audio/v/*.mp3, gjorda med Kokoro – tools/rost/gor.py) ----------
const buffers = new Map();
let current = null;
export async function loadVoice(url) {
  if (!ctx) return null;
  if (buffers.has(url)) return buffers.get(url);
  const p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? new Promise((res) => ctx.decodeAudioData(b, res, () => res(null))) : null)).catch(() => null);
  buffers.set(url, p);
  return p;
}
// spelar en röstfil; löser när den är klar eller stoppad. Bruset dras ned medan någon pratar.
export async function playVoice(url) {
  const buf = await loadVoice(url);
  if (!buf || !ctx) return false;
  stopVoice();
  return new Promise((res) => {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = 1.05;
    s.connect(g); g.connect(master);
    if (bed) bed.g.gain.setTargetAtTime(bed.g.gain.value * 0.5, now(), 0.05);
    current = { s, res }; s.onended = () => { if (current?.s === s) current = null; res(true); };
    s.start();
  });
}
export function stopVoice() { if (current) { const c = current; current = null; try { c.s.stop(); } catch { /* ok */ } c.res(false); } try { speechSynthesis.cancel(); } catch { /* ok */ } }
// spelarens namn kan inte spelas in i förväg: telefonens egen röst säger det, lågt och långsamt
export function sayName(name) {
  return new Promise((res) => {
    try {
      if (muted || !window.speechSynthesis) return res();
      const u = new SpeechSynthesisUtterance(name.replace(/_/g, ' ')); u.lang = 'en-US'; u.rate = 0.8; u.pitch = 0.55; u.volume = 0.9;
      const done = () => res(); u.onend = done; u.onerror = done; setTimeout(done, 2600);
      speechSynthesis.speak(u);
    } catch { res(); }
  });
}
