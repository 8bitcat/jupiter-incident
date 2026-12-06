// Allt ljud görs i Web Audio, utan ljudfiler: brus, Jupiters radiostorm (L- och S-bursts), "röster" i bruset,
// knackningar, larm, motorbränning och puzzlets bärvåg. Startas vid första tryck (iOS kräver det).
let ctx = null, master = null, noiseBuf = null, bed = null, tone = null, drone = null;
let muted = false;

export function audioReady() { return !!ctx; }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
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
export function voice(word = 'chat') {
  if (!ctx) return;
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

export function blip(f = 1200, len = 0.04, vol = 0.06) {
  if (!ctx) return;
  const t = now(), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.01);
}
export const chatTick = () => blip(2200 + Math.random() * 300, 0.015, 0.018);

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
