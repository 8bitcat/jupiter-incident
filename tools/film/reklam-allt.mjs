// Reklamfilm för hela spelet (Carl 12-09: «gör du en reklamfilm för allting.. precis som innan som vi kan visa … riktiga
// ljudeffekter med knackningarna och det statiska»). Samma upplägg som trailer.mjs (kamerabilderna i ordning med klipp ur
// spelets filmer emellan, 30 s stående 886×1920 enligt Apples krav), nu med kapitel 4 (knackningarna) och ljudet byggt av
// menymusiken (tools/out/reklam/musik.wav) + knackningar på metallskrov, radiobrus och dån (tools/out/reklam/*.wav).
//   node tools/film/reklam-allt.mjs   → app/store/film/reklam-allt.mp4
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
import { KAMEROR } from './kameror.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TMP = path.join(ROOT, 'tools', 'out', 'reklam-allt'), BILD = path.join(ROOT, 'tools', 'out', 'prata'), DEL = path.join(ROOT, 'film', 'del');
const UT = path.join(ROOT, 'app', 'store', 'film', 'reklam-allt.mp4'), LJ = path.join(ROOT, 'tools', 'out', 'reklam');
const W = 886, H = 1920, FPS = 30;
const FONT = 'C\\:/Windows/Fonts/consola.ttf', FETT = 'C\\:/Windows/Fonts/consolab.ttf';
const K = Object.fromEntries(KAMEROR.map((k) => [k.namn, k]));

// [typ, längd s, …]   kam = kamerabild, klipp = spelets film (src-start), intro/titel = textkort
const MANUS = [
  { typ: 'intro', s: 2.0, rader: ['DECEMBER 2011', 'HALCYON · LIVE FROM SPACE'], knack: [[1.4, 0, 1]], brus: [[0, 0.9, 0.6]] },
  { typ: 'kam', s: 2.6, k: 'kabin', brus: [[0, 0.15, 0.5]] },
  { typ: 'klipp', s: 2.3, film: 'radio-3', fran: 0.25, text: 'MAYA: It sounds like breathing.' },
  { typ: 'kam', s: 2.6, k: 'radio', brus: [[0, 0.3, 0.7], [1.6, 0.5, 0.6]] },
  { typ: 'klipp', s: 3.0, film: 'natt-5', fran: 0.2, text: "TYZ: That's not ticking. That's somebody knocking." },
  { typ: 'kam', s: 3.0, k: 'korridor', knack: [[0.3, -0.4, 1], [0.7, -0.4, 1], [1.9, 0.5, 1.2], [2.3, 0.5, 1.2]], brus: [[0, 0.15, 0.5]] },
  { typ: 'klipp', s: 3.6, film: 'natt-10', fran: 0.25, text: "TYZ: It's moving. Jun, it's moving along the hull.", knack: [[0.5, -0.8, 0.5], [1.4, -0.2, 0.6], [2.3, 0.4, 0.7], [3.2, 0.8, 0.8]] },
  { typ: 'kam', s: 2.2, k: 'koj', brus: [[0, 0.2, 0.6]] },
  { typ: 'kam', s: 2.4, k: 'luftsluss', knack: [[0.2, 0, 1.3], [0.55, 0, 1.3], [0.9, 0, 1.3], [1.5, 0, 1.5]] },
  { typ: 'kam', s: 2.3, k: 'rum', brus: [[0, 0.2, 0.5], [1.7, 0.6, 1.0]] },
  { typ: 'titel', s: 3.0 },
];

const bryt = (t, n = 34) => t.split(' ').reduce((r, o) => { const sist = r.at(-1); if (sist && (sist + ' ' + o).length <= n) r[r.length - 1] = sist + ' ' + o; else r.push(o); return r; }, []).join('\n');
const txtfil = (namn, t) => { fs.writeFileSync(path.join(TMP, namn), t); return namn; };
const dt = (fil, x, y, size, col, font = FONT, extra = '') => `drawtext=fontfile='${font}':textfile=${fil}:x=${x}:y=${y}:fontsize=${size}:fontcolor=${col}:shadowcolor=black@0.9:shadowx=3:shadowy=3${extra}`;
const brus = 'noise=alls=24:allf=t+u,gblur=sigma=0.6,drawgrid=w=iw:h=4:t=1:c=black@0.2,vignette=PI/3.6';
const flimmer = "eq=eval=frame:brightness='if(lt(mod(t*5.3\\,1)\\,0.07)\\,-0.14\\,0)'";
const cctv = 'colorchannelmixer=.35:.45:.2:0:.3:.55:.15:0:.3:.45:.25:0,eq=contrast=1.12:brightness=-0.02';

function del(d, i) {
  const ut = path.join(TMP, `d${i}.mp4`), n = Math.round(d.s * FPS);
  let inn, fg;
  if (d.typ === 'intro' || d.typ === 'titel') {
    inn = ['-f', 'lavfi', '-i', `color=c=0x050607:s=${W}x${H}:r=${FPS}:d=${d.s}`];
    const r = d.typ === 'titel'
      ? [dt(txtfil('t-a.txt', '2011'), '(w-tw)/2', 700, 120, 'white', FETT), dt(txtfil('t-b.txt', 'JUPITER'), '(w-tw)/2', 830, 120, 'white', FETT),
        dt(txtfil('t-c.txt', 'INCIDENT'), '(w-tw)/2', 960, 120, 'white', FETT), dt(txtfil('t-d.txt', 'THE FILE IS OPEN.'), '(w-tw)/2', 1180, 46, '0xd8d0b8'),
        dt(txtfil('t-e.txt', '● REC'), 60, H - 200, 44, 'red', FONT, ":enable='lt(mod(t\\,1)\\,0.6)'")]
      : d.rader.map((t, j) => dt(txtfil(`i-${j}.txt`, t), '(w-tw)/2', 860 + j * 90, j ? 40 : 64, j ? '0xd8d0b8' : 'white', j ? FONT : FETT, `:alpha='min(1\\,t/0.6)'`));
    fg = [`noise=alls=${d.typ === 'intro' ? 70 : 30}:allf=t+u`, 'drawgrid=w=iw:h=4:t=1:c=black@0.2', ...r, 'vignette=PI/3.6'].join(',');
  } else if (d.typ === 'kam') {
    const k = K[d.k], [r1, r2] = k.rubrik.split('|');
    inn = ['-loop', '1', '-framerate', String(FPS), '-i', path.join(BILD, `marknad-${k.namn}-iphone.png`)];
    fg = [`scale=${W * 2}:-1:flags=lanczos`, `crop=${W * 2}:${H * 2}`,
      `zoompan=z='1+0.10*on/${n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)+20*on/${n}':d=${n}:s=${W}x${H}:fps=${FPS}`,
      cctv, flimmer, brus,
      `drawbox=x=0:y=0:w=iw:h=440:color=black@0.55:t=fill`,
      dt(txtfil(`k-${i}a.txt`, r1), '(w-tw)/2', 130, 70, 'white', FETT), dt(txtfil(`k-${i}b.txt`, r2), '(w-tw)/2', 225, 70, 'white', FETT),
      dt(txtfil(`k-${i}r.txt`, '● REC'), 40, H - 170, 40, 'red', FONT, ":enable='lt(mod(t\\,1)\\,0.6)'"), dt(txtfil(`k-${i}c.txt`, k.cam), 'w-tw-40', H - 170, 36, 'white@0.92'),
      `drawtext=fontfile='${FONT}':text='%{pts\\:gmtime\\:${k.tid}\\:%Y-%m-%d %T}':x=40:y=${H - 105}:fontsize=34:fontcolor=white@0.85`,
      `drawbox=x=24:y=460:w=iw-48:h=ih-${460 + 40}:color=white@0.35:t=3`,
    ].join(',');
  } else {
    inn = ['-ss', String(d.fran), '-t', String(d.s), '-i', path.join(DEL, d.film + '.mp4')];
    // spelets egen film (16:9) mitt i bild, som i appen, med repliken som text under (förhandsfilmer spelas utan ljud)
    fg = [`scale=${W}:-2`, `pad=${W}:${H}:0:(oh-ih)/2:color=0x050607`, 'noise=alls=10:allf=t+u',
      dt(txtfil(`r-${i}.txt`, bryt(d.text)), '(w-tw)/2', H / 2 + 290, 40, 'white', FONT, ':line_spacing=14'),
      `fps=${FPS}`].join(',');
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-vf', fg, '-frames:v', String(n), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(FPS), ut], { cwd: TMP });
  return ut;
}

fs.mkdirSync(path.dirname(UT), { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const filer = MANUS.map(del);
fs.writeFileSync(path.join(TMP, 'lista.txt'), filer.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-c', 'copy', 'bild.mp4'], { cwd: TMP });
// ljud: menymusiken + dån, knackningar och brus på sina platser, replikerna ur klippen (musiken dras ned under dem)
let t = 0; const klipp = [], KN = [], B = [];
for (const d of MANUS) { if (d.typ === 'klipp') klipp.push({ ...d, t }); for (const [s, p, v] of d.knack || []) KN.push({ t: t + s, p, v }); for (const [s, l, v] of d.brus || []) B.push({ t: t + s, l, v }); t += d.s; }
const inn = ['-i', path.join(LJ, 'musik.wav'), '-i', path.join(LJ, 'dron.wav'), ...klipp.flatMap((d) => ['-ss', String(d.fran), '-t', String(d.s), '-i', path.join(DEL, d.film + '.mp4')])];
const duck = klipp.map((d) => `between(t\,${d.t.toFixed(2)}\,${(d.t + d.s).toFixed(2)})`).join('+');
const fgs = [`[0:a]atrim=0:${t.toFixed(2)},volume=eval=frame:volume='if(${duck}\,0.4\,0.95)'[m]`, `[1:a]atrim=0:${t.toFixed(2)},volume=0.6[dr]`];
const mixa = ['[m]', '[dr]'];
klipp.forEach((d, i) => { fgs.push(`[${i + 2}:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.5,adelay=${Math.round(d.t * 1000)}:all=1[v${i}]`); mixa.push(`[v${i}]`); });
let n = klipp.length + 2;
KN.forEach((k, j) => { inn.push('-i', path.join(LJ, 'knack.wav')); const l = (1 - k.p) / 2, r = (1 + k.p) / 2; fgs.push(`[${n++}:a]pan=stereo|c0=${l.toFixed(2)}*c0|c1=${r.toFixed(2)}*c1,volume=${k.v},adelay=${Math.round(k.t * 1000)}:all=1[k${j}]`); mixa.push(`[k${j}]`); });
B.forEach((x, j) => { inn.push('-i', path.join(LJ, 'brus.wav')); fgs.push(`[${n++}:a]atrim=0:${x.l},afade=t=out:st=${Math.max(0, x.l - 0.08).toFixed(2)}:d=0.08,volume=${x.v},adelay=${Math.round(x.t * 1000)}:all=1[b${j}]`); mixa.push(`[b${j}]`); });
fgs.push(`${mixa.join('')}amix=inputs=${mixa.length}:normalize=0,afade=t=out:st=${(t - 1.2).toFixed(2)}:d=1.2,atrim=0:${t.toFixed(2)},alimiter=limit=0.95[a]`);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-filter_complex', fgs.join(';'), '-map', '[a]', '-ar', '48000', '-ac', '2', 'mix.wav'], { cwd: TMP });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'bild.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-b:v', '9M', '-maxrate', '10M', '-bufsize', '20M', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', UT], { cwd: TMP });
console.log(path.relative(ROOT, UT), t.toFixed(1) + ' s');
