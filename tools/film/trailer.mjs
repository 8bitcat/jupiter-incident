// Läskig reklamfilm till App Store (Carl 12-08: «gör marknadsföringsfilmen … läskig musik liknande den vi hade förra
// gången», «bygg storyn utifrån det du visar på bilderna»). 30 s stående (886×1920, App Store-förhandsfilm för iPhone):
// historien går genom kamerabilderna i ordning – de sänder live, radion svarar, skuggan på Deck B, kojerna, det knackar
// på luftslussen, ditt eget rum – med korta repliker ur spelets egna filmer emellan. Ljudet är spelets menymusik med
// knackningar på tiderna nedan (tools/out/trailer-ljud.mjs), replikerna läggs ovanpå.
//   node tools/film/trailer.mjs     → app/store/film/trailer.mp4  (kräver tools/out/trailer/ljud.wav)
// Apples krav på förhandsfilm: H.264 High 4.0, 30 bilder/s, högst ~10–12 Mbit/s, 15–30 s, AAC 256k.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
import { KAMEROR } from './kameror.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TMP = path.join(ROOT, 'tools', 'out', 'trailer'), BILD = path.join(ROOT, 'tools', 'out', 'prata'), DEL = path.join(ROOT, 'film', 'del');
const UT = path.join(ROOT, 'app', 'store', 'film', 'trailer.mp4');
const W = 886, H = 1920, FPS = 30;
const FONT = 'C\\:/Windows/Fonts/consola.ttf', FETT = 'C\\:/Windows/Fonts/consolab.ttf';
const K = Object.fromEntries(KAMEROR.map((k) => [k.namn, k]));

// [typ, längd s, …]   kam = kamerabild, klipp = spelets film (src-start), intro/titel = textkort
const MANUS = [
  { typ: 'intro', s: 2.0, rader: ['DECEMBER 2011', 'HALCYON · LIVE FROM SPACE'] },
  { typ: 'kam', s: 3.0, k: 'kabin' },
  { typ: 'klipp', s: 2.3, film: 'radio-3', fran: 0.25, text: 'MAYA: It sounds like breathing.' },
  { typ: 'kam', s: 3.6, k: 'radio' },
  { typ: 'klipp', s: 3.7, film: 'kryss-7', fran: 5.6, text: "JUN: I'm holding both my hands up, Tyler. Look at me." },
  { typ: 'kam', s: 4.0, k: 'korridor' },
  { typ: 'klipp', s: 1.3, film: 'gral-radio-4', fran: 4.1, text: 'THEO: It is off.' },
  { typ: 'kam', s: 2.5, k: 'koj' },
  { typ: 'kam', s: 2.2, k: 'luftsluss' },
  { typ: 'kam', s: 2.4, k: 'rum' },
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

fs.mkdirSync(path.dirname(UT), { recursive: true });
const filer = MANUS.map(del);
fs.writeFileSync(path.join(TMP, 'lista.txt'), filer.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt', '-c', 'copy', 'bild.mp4'], { cwd: TMP });
// ljud: musiken + replikerna ur klippen på sina platser (musiken dras ned under dem)
let t = 0; const klipp = [];
for (const d of MANUS) { if (d.typ === 'klipp') klipp.push({ ...d, t }); t += d.s; }
const inn = ['-i', 'ljud.wav', ...klipp.flatMap((d) => ['-ss', String(d.fran), '-t', String(d.s), '-i', path.join(DEL, d.film + '.mp4')])];
const duck = klipp.map((d) => `between(t\\,${d.t.toFixed(2)}\\,${(d.t + d.s).toFixed(2)})`).join('+');
const fg = `[0:a]volume=eval=frame:volume='if(${duck}\\,0.35\\,1)'[m];`
  + klipp.map((d, i) => `[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.5,adelay=${Math.round(d.t * 1000)}:all=1[v${i}]`).join(';')
  + ';[m]' + klipp.map((_, i) => `[v${i}]`).join('') + `amix=inputs=${klipp.length + 1}:normalize=0,afade=t=out:st=${(t - 1.2).toFixed(2)}:d=1.2,atrim=0:${t.toFixed(2)}[a]`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-filter_complex', fg, '-map', '[a]', '-ar', '48000', '-ac', '2', 'mix.wav'], { cwd: TMP });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'bild.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-b:v', '9M', '-maxrate', '10M', '-bufsize', '20M', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', UT], { cwd: TMP });
console.log(path.relative(ROOT, UT), t.toFixed(1) + ' s');
