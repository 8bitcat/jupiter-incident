// Radiorösterna (Carl 2026-12-06: «AI-röster … som låter som de pratar över radio i rymden»): tar de inspelade
// replikerna i audio/v/ och kör dem genom en rymdradio – smalt band, komprimerat, lätt överstyrt, sus under –
// till audio/vr/. Originalen i audio/v/ ligger kvar orörda. HALCYON och övervakningskameran behåller sitt ljud.
//   node tools/rost/radio.mjs            bara det som saknas      --om   gör om allt
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : null; };   // --in/--ut: andra mappar (röstproven)
const IN = arg('--in') || path.join(ROT, 'audio/v'), UT = arg('--ut') || path.join(ROT, 'audio/vr'); fs.mkdirSync(UT, { recursive: true });
const fraser = JSON.parse(fs.readFileSync(path.join(ROT, 'tools/out/rost-fraser.json'), 'utf8'));
const typ = Object.fromEntries(fraser.map((f) => [f.fil, f.who === 'HALCYON' || f.kind === 'cctv' ? 'orord' : f.kind]));
const RADIO = '[0:a]highpass=f=330,highpass=f=330,lowpass=f=2900,lowpass=f=2900,' +
  'acompressor=threshold=0.06:ratio=8:attack=2:release=70:makeup=2,volume=1.6,asoftclip=type=atan,acrusher=bits=11:mix=0.2,' +
  'equalizer=f=1700:t=q:w=1.2:g=5,volume=1.5[v];' +
  'anoisesrc=color=pink:amplitude=0.035:r=24000,highpass=f=600,lowpass=f=3800[n];' +
  '[v][n]amix=inputs=2:duration=first:normalize=0,apad=pad_dur=0.12';
const om = process.argv.includes('--om'); let n = 0;
for (const f of fs.readdirSync(IN).filter((x) => x.endsWith('.mp3'))) {
  const ut = path.join(UT, f); if (fs.existsSync(ut) && !om) continue;
  const id = f.replace(/\.mp3$/, ''), k = typ[id] ?? typ[id.replace(/-\d$/, '')] ?? 'stream';
  if (k === 'orord') fs.copyFileSync(path.join(IN, f), ut);
  else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(IN, f), '-filter_complex', RADIO, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '56k', ut]);
  n++;
}
console.log(n, 'filer i audio/vr/');
