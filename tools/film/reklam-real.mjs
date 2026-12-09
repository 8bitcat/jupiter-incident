// Realistisk reklamfilm (Carl 12-08: «helt realistisk film där karaktärerna rör munnen med läskig musik och
// ljudeffekter och tal som faktiskt skrämmer», «samma tema som innan … det blir reklamfilmen», «riktiga ljudeffekter med
// knackningarna och det statiska»). Knackningarna ur kapitel 4 som livestream: Tyler och Jun i närbild, stående 9:16.
//   node tools/film/scen.mjs reklam --real          → tools/out/prata/real-reklam-<n>-ra.mp4 (tagningarna)
//   node tools/film/reklam-real.mjs                 → app/store/film/reklam-realistisk.mp4 (1080×1920, ~30 s)
// Ljud: spelets menymusik (tools/out/musik-ljud.mjs → tools/out/reklam/musik.wav), knackningar på metallskrov, radiobrus,
// dovt dån och hjärtslag (syntetiserade i tools/out/reklam/*.wav), och rösterna utan radiofilter med lite rumsklang.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TMP = path.join(ROOT, 'tools', 'out', 'reklam'), PR = path.join(ROOT, 'tools', 'out', 'prata');
const INPUT = 'D:/Egen AI/ComfyUi Resources/input';
const UT = path.join(ROOT, 'app', 'store', 'film', 'reklam-realistisk.mp4');
const W = 1080, H = 1920, FPS = 30;
const FONT = 'C\\:/Windows/Fonts/consola.ttf', FETT = 'C\\:/Windows/Fonts/consolab.ttf';
const langd = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));

// typ: intro | klipp | svart | titel.  knack: [sek i delen, panorering -1…1, styrka]   brus: [sek, längd, styrka]
const MANUS = [
  { typ: 'intro', s: 2.6, rader: ['DECEMBER 2011', 'HALCYON · LIVE FROM JUPITER'], knack: [[1.9, 0.3, 1]], brus: [[0, 1.2, 0.7]] },
  { typ: 'klipp', n: 1, text: 'TYZ: Was that you?', brus: [[0, 0.18, 0.6]] },
  { typ: 'svart', s: 1.0, knack: [[0.15, -0.4, 1], [0.5, -0.4, 1]], brus: [[0, 0.12, 0.5]] },
  { typ: 'klipp', n: 2, text: "TYZ: That's not ticking. That's somebody knocking.", brus: [[0, 0.15, 0.5]] },
  { typ: 'klipp', n: 3, text: 'JUN: Tyler. Stop.', brus: [[0, 0.15, 0.5]] },
  { typ: 'klipp', n: 4, text: 'TYZ: Three.', knack: [[1.3, 0, 0.8], [1.65, 0, 0.8], [2.0, 0, 0.8]], hjarta: true },
  { typ: 'svart', s: 1.7, knack: [[0.2, 0.6, 1.2], [0.6, 0.6, 1.2], [1.0, 0.6, 1.2]], hjarta: true },
  { typ: 'klipp', n: 5, text: "TYZ: It's moving. Jun, it's moving along the hull. It's following me.", knack: [[0.6, -0.8, 0.6], [1.5, -0.3, 0.7], [2.4, 0.2, 0.8], [3.3, 0.7, 0.9]], hjarta: true, brus: [[0, 0.15, 0.5]] },
  { typ: 'klipp', n: 6, text: "TYZ: Then what's knocking, Jun?", hjarta: true, brus: [[0, 0.15, 0.5]] },
  { typ: 'svart', s: 1.6, knack: [[0.1, 0, 1.1], [0.45, 0, 1.1], [0.8, 0, 1.1], [1.35, 0, 1.4]], hjarta: true },
  { typ: 'klipp', n: 7, text: 'TYZ: ...Maya sleeps in that bunk.', hjarta: true },
  { typ: 'titel', s: 3.4, brus: [[0, 0.5, 1]] },
];

const bryt = (t, n = 30) => t.split(' ').reduce((r, o) => { const sist = r.at(-1); if (sist && (sist + ' ' + o).length <= n) r[r.length - 1] = sist + ' ' + o; else r.push(o); return r; }, []).join('\n');
const txtfil = (namn, t) => { fs.writeFileSync(path.join(TMP, namn), t); return namn; };
const dt = (fil, x, y, size, col, font = FONT, extra = '') => `drawtext=fontfile='${font}':textfile=${fil}:x=${x}:y=${y}:fontsize=${size}:fontcolor=${col}:shadowcolor=black@0.9:shadowx=3:shadowy=3${extra}`;
const korn = 'noise=alls=14:allf=t+u,drawgrid=w=iw:h=4:t=1:c=black@0.12,vignette=PI/3.4';
const skarv = "noise=alls=90:allf=t:enable='lt(t\\,0.14)',eq=eval=frame:brightness='if(lt(t\\,0.14)\\,0.12\\,0)'";

// läppsynkad tagning (LatentSync, tools/out/prata/synk/) går före LTX:s egen (Carl 12-09: «rör sig inte munnen i synk»)
const klippfil = (n) => { const s = path.join(PR, 'synk', `real-reklam-${n}.mp4`); return fs.existsSync(s) ? s : path.join(PR, `real-reklam-${n}-ra.mp4`); };
for (const d of MANUS) if (d.typ === 'klipp') { d.fil = klippfil(d.n); d.s = langd(d.fil); console.log('klipp', d.n, path.basename(d.fil)); }

function del(d, i) {
  const ut = path.join(TMP, `r${i}.mp4`), n = Math.round(d.s * FPS);
  let inn, fg;
  if (d.typ === 'klipp') {
    inn = ['-i', d.fil];
    fg = [`fps=${FPS}`, `scale=${W}:${H}:flags=lanczos`, 'eq=saturation=0.8:contrast=1.06:gamma=0.95', 'colorbalance=bs=0.06:bm=0.03', korn, skarv,
      dt(txtfil(`l-${i}a.txt`, '● LIVE'), 48, 70, 38, 'red', FETT, ":enable='lt(mod(t\\,1.2)\\,0.8)'"),
      dt(txtfil(`l-${i}b.txt`, 'livewire.tv/halcyon'), 210, 72, 34, 'white@0.9'),
      dt(txtfil(`l-${i}c.txt`, '10,402,117 watching'), 48, 124, 30, 'white@0.75'),
      `drawtext=fontfile='${FONT}':text='%{pts\\:gmtime\\:1319944440\\:%Y-%m-%d %T}':x=48:y=${H - 110}:fontsize=30:fontcolor=white@0.8`,
      dt(txtfil(`l-${i}t.txt`, bryt(d.text)), '(w-tw)/2', H - 420, 46, 'white', FONT, ':line_spacing=16:box=1:boxcolor=black@0.45:boxborderw=14'),
    ].join(',');
  } else {
    inn = ['-f', 'lavfi', '-i', `color=c=0x040506:s=${W}x${H}:r=${FPS}:d=${d.s}`];
    const r = d.typ === 'titel'
      ? [dt(txtfil('rt-a.txt', '2011'), '(w-tw)/2', 720, 140, 'white', FETT), dt(txtfil('rt-b.txt', 'JUPITER'), '(w-tw)/2', 870, 140, 'white', FETT),
        dt(txtfil('rt-c.txt', 'INCIDENT'), '(w-tw)/2', 1020, 140, 'white', FETT), dt(txtfil('rt-d.txt', 'THE FILE IS OPEN.'), '(w-tw)/2', 1250, 52, '0xd8d0b8'),
        dt(txtfil('rt-e.txt', '● REC'), 60, H - 200, 44, 'red', FONT, ":enable='lt(mod(t\\,1)\\,0.6)'")]
      : d.typ === 'intro' ? d.rader.map((t, j) => dt(txtfil(`ri-${j}.txt`, t), '(w-tw)/2', 880 + j * 100, j ? 44 : 72, j ? '0xd8d0b8' : 'white', j ? FONT : FETT, `:alpha='min(1\\,t/0.7)'`))
      : [];
    fg = [`noise=alls=${d.typ === 'svart' ? 18 : 60}:allf=t+u`, 'drawgrid=w=iw:h=4:t=1:c=black@0.2', ...r, 'vignette=PI/3.4', d.typ === 'titel' ? skarv : 'null'].join(',');
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-vf', fg, '-frames:v', String(n), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-r', String(FPS), ut], { cwd: TMP });
  return ut;
}

fs.mkdirSync(path.dirname(UT), { recursive: true });
const filer = MANUS.map(del);
fs.writeFileSync(path.join(TMP, 'lista.txt'), filer.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-c', 'copy', 'bild.mp4'], { cwd: TMP });

// ---------- ljudet ----------
let t = 0; const H_ = [], R = [], K = [], B = [], tal = [];
for (const d of MANUS) {
  for (const [s, p, v] of d.knack || []) K.push({ t: t + s, p, v });
  for (const [s, l, v] of d.brus || []) B.push({ t: t + s, l, v });
  if (d.hjarta) H_.push([t, t + d.s]);
  if (d.typ === 'klipp') { tal.push({ t, d }); R.push([t, t + d.s]); }
  t += d.s;
}
const total = t;
const inn = ['-i', 'musik.wav', '-i', 'dron.wav', '-i', 'hjarta.wav'];
const fgs = [];
const duck = R.map(([a, b]) => `between(t\\,${a.toFixed(2)}\\,${b.toFixed(2)})`).join('+');
fgs.push(`[0:a]atrim=0:${total.toFixed(2)},volume=eval=frame:volume='if(${duck}\\,0.4\\,0.9)'[mu]`);
fgs.push(`[1:a]atrim=0:${total.toFixed(2)},volume=0.7[dr]`);
// hjärtslagen bara där det är markerat, starkare mot slutet
const hj = H_.map(([a, b]) => `between(t\\,${a.toFixed(2)}\\,${b.toFixed(2)})`).join('+');
fgs.push(`[2:a]aloop=loop=-1:size=${12 * 48000},atrim=0:${total.toFixed(2)},volume=eval=frame:volume='if(${hj}\\,0.5+0.5*t/${total.toFixed(1)}\\,0)'[hj]`);
const mixa = ['[mu]', '[dr]', '[hj]'];
let i = 3;
for (const [j, s] of tal.entries()) {
  inn.push('-i', path.join(INPUT, `jupiter-prata-real-reklam-${s.d.n}.wav`));
  fgs.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,aecho=0.8:0.5:18|34:0.22|0.12,volume=1.25,adelay=${Math.round(s.t * 1000)}:all=1[t${j}]`); mixa.push(`[t${j}]`); i++;
}
for (const [j, k] of K.entries()) {
  inn.push('-i', 'knack.wav');
  const l = (1 - k.p) / 2, r = (1 + k.p) / 2;
  fgs.push(`[${i}:a]pan=stereo|c0=${l.toFixed(2)}*c0|c1=${r.toFixed(2)}*c1,volume=${k.v},adelay=${Math.round(k.t * 1000)}:all=1[k${j}]`); mixa.push(`[k${j}]`); i++;
}
for (const [j, b] of B.entries()) {
  inn.push('-i', 'brus.wav');
  fgs.push(`[${i}:a]atrim=0:${b.l},afade=t=out:st=${Math.max(0, b.l - 0.08).toFixed(2)}:d=0.08,volume=${b.v},adelay=${Math.round(b.t * 1000)}:all=1[b${j}]`); mixa.push(`[b${j}]`); i++;
}
fgs.push(`${mixa.join('')}amix=inputs=${mixa.length}:normalize=0,afade=t=out:st=${(total - 1.0).toFixed(2)}:d=1.0,atrim=0:${total.toFixed(2)},alimiter=limit=0.95[a]`);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-filter_complex', fgs.join(';'), '-map', '[a]', '-ar', '48000', '-ac', '2', 'mix.wav'], { cwd: TMP });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'bild.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '19', '-maxrate', '10M', '-bufsize', '20M', '-preset', 'slow', '-r', String(FPS), '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', UT], { cwd: TMP });
console.log(path.relative(ROOT, UT), total.toFixed(1) + ' s');
