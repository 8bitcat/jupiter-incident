// Film MED ljud av hur spelet låter: startskärmen med musiken → filerna → ett helt segment med radiorösterna.
// Playwright spelar inte in ljud, så spelets huvudvolym spelas in i sidan (MediaRecorder) och läggs på bilden.
//   node tools/serve.mjs &   node tools/ljudfilm.mjs <ut.mp4> [segment=1]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), TMP = path.join(HERE, 'out', 'ljudfilm');
const UT = process.argv[2] || path.join(TMP, 'ljudfilm.mp4'), SEG = +(process.argv[3] || 1);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, recordVideo: { dir: TMP, size: { width: 393, height: 852 } } });
const t0 = Date.now();
await c.addInitScript((seg) => {
  const dec = {}; for (let i = 1; i <= seg; i++) dec[i] = true;
  localStorage.setItem('jupiter2011:save', JSON.stringify({ handle: 'signal_ghost', seen: 999, decoded: dec, played: {} }));
  const orig = AudioContext.prototype.createGain; let forst = true;
  AudioContext.prototype.createGain = function () { const g = orig.call(this);
    if (forst) { forst = false; const dst = this.createMediaStreamDestination(); g.connect(dst);
      const rec = new MediaRecorder(dst.stream, { mimeType: 'audio/webm' }), bit = []; rec.ondataavailable = (e) => bit.push(e.data); rec.start(); window.__recStart = Date.now();
      window.__stopp = () => new Promise((r) => { rec.onstop = async () => { const buf = await new Blob(bit).arrayBuffer(); let s = ''; new Uint8Array(buf).forEach((x) => (s += String.fromCharCode(x))); r(btoa(s)); }; rec.stop(); }); }
    return g; };
}, SEG);
const p = await c.newPage(); const w = (ms) => p.waitForTimeout(ms);
await p.goto(`http://localhost:8941/?lang=en`); await w(9000);
await p.click('#go'); await w(7000);
await p.click(`#segs .seg:nth-child(${SEG})`);
await p.waitForSelector('.ov-foot', { timeout: 240000 }); await w(2500);
const recStart = await p.evaluate(() => window.__recStart);
fs.writeFileSync(path.join(TMP, 'ljud.webm'), Buffer.from(await p.evaluate(() => window.__stopp()), 'base64'));
await c.close(); await b.close();
const webm = fs.readdirSync(TMP).find((f) => f.endsWith('.webm') && f !== 'ljud.webm');
const off = ((recStart - t0) / 1000).toFixed(2);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(TMP, webm), '-itsoffset', off, '-i', path.join(TMP, 'ljud.webm'), '-map', '0:v', '-map', '1:a',
  '-vf', 'scale=786:1704:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', UT]);
console.log('→', UT, (fs.statSync(UT).size / 1e6).toFixed(1), 'MB, ljudet förskjutet', off, 's');
