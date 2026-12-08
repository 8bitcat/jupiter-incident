// Found-footage ovanpå animefilmerna (tools/film/anime.mjs): brus, scanlines, färgglidning, flimmer, avbrott,
// REC/kameratext eller strömmens LIVE-rad, sus i ljudet och «SIGNAL LOST» på slutet.
//   node tools/film/brus.mjs [scen …]   → tools/out/anime/<scen>-A.mp4 (anime + brus) och <scen>-B.mp4 (spelets grova pixelbrus)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ARG = process.argv.slice(2), MAPP = ARG.includes('--mapp') ? ARG[ARG.indexOf('--mapp') + 1] : 'anime';
const UT = path.join(ROOT, 'tools', 'out', MAPP);
// --mjuk: inget bildhopp mitt i, lugnare flimmer (Carl 12-07: «filmerna hackar lite»)
const MJUK = ARG.includes('--mjuk') || ARG.includes('--spel');
// --spel: en tagning i taget till spelet (film/del/<namn>.mp4) – bara variant A, inget «SIGNAL LOST»/svart slut/avbrott,
// strömmens LIVE-rad som spelets egen bild (Carl 12-08: de tre första delarna som film i iOS-apparna)
const SPEL = ARG.includes('--spel'), SPELUT = path.join(ROOT, 'film', 'del');
const FONT = 'C\\:/Windows/Fonts/consola.ttf';
const HUD = {
  cabin: { typ: 'live', etikett: 'TYZ_LIVE  ·  1,204 watching', start: 1324598400 + 19 * 3600 + 4 * 60 },
  hullcam: { typ: 'cam', etikett: 'CAM 2  HULL EXT.', start: 1324696447, gron: true },
  hall: { typ: 'cam', etikett: 'CAM 3  DECK B', start: 1324696051 },
  rum: { typ: 'cam', etikett: 'CAM 0  YOUR ROOM', start: 1765078440 },
  // pratklippen (tools/film/prata.mjs)
  'tyz-fan': { typ: 'live', etikett: 'TYZ_LIVE  ·  1,204 watching', start: 1312218000 },
  'jun-skrov': { typ: 'live', etikett: 'JUNFRAMES  ·  LIVE UPLINK', start: 1324696447 },
  'theo-skrov': { typ: 'live', etikett: 'DEEPSKYTHEO  ·  LIVE', start: 1323900000 },
};
const txt = (t, x, y, size, col, extra = '') => `drawtext=fontfile='${FONT}':text='${t}':x=${x}:y=${y}:fontsize=${size}:fontcolor=${col}:shadowcolor=black@0.8:shadowx=2:shadowy=2${extra}`;
const klocka = (start) => `%{pts\\:gmtime\\:${start}\\:%Y-%m-%d %H\\\\\\:%M\\\\\\:%S}`;
const VALDA = ARG.filter((a, i) => !a.startsWith('--') && ARG[i - 1] !== '--mapp');
for (const namn of VALDA.length ? VALDA : Object.keys(HUD)) {
  const ra = path.join(UT, namn + '-ra.mp4'); if (!fs.existsSync(ra)) { console.log('saknas', ra); continue; }
  const harLjud = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', ra], { encoding: 'utf8' }).trim() !== '';
  const h = HUD[namn] || (SPEL && { typ: 'live', etikett: 'livewire.tv/halcyon', start: 1312218000 }), dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ra], { encoding: 'utf8' }));
  // två avbrott: ett kort mitt i, ett långt precis före slutet
  const g1 = (dur * 0.45).toFixed(2), g1s = (dur * 0.45 + 0.12).toFixed(2), g2 = (dur - 0.55).toFixed(2);
  const glitch = SPEL ? '0' : MJUK ? `gte(t,${g2})` : `between(t,${g1},${g1s})+gte(t,${g2})`;
  const hud = h.typ === 'live'
    ? [txt('● LIVE', 24, 22, 26, 'red', `:enable='lt(mod(t,1),0.7)'`), txt(h.etikett, 140, 24, 22, 'white@0.9'), txt(klocka(h.start), 24, 'h-44', 20, 'white@0.75')]
    : [txt('● REC', 24, 22, 26, 'red', `:enable='lt(mod(t,1),0.6)'`), txt(h.etikett, 'w-tw-24', 24, 24, 'white@0.9'), txt(klocka(h.start), 24, 'h-44', 22, 'white@0.85')];
  const slut = SPEL ? 'null' : txt('SIGNAL LOST', '(w-tw)/2', '(h-th)/2', 44, 'white', `:enable='gte(t,${(dur - 0.3).toFixed(2)})'`);
  const gemensamt = [
    `crop=w=iw-48:h=ih-24:x='24+if(${glitch},(random(1)-0.5)*48,0)':y=12`, 'scale=960:540',
    MJUK ? "eq=eval=frame:brightness='0.012*sin(t*3)':contrast=1.06:saturation=0.9" : "eq=eval=frame:brightness='0.025*sin(t*41)+0.015*sin(t*7)':contrast=1.08:saturation=0.85",
    h.gron ? 'colorchannelmixer=rr=0.3:rg=0.4:gg=1.0:bb=0.3:br=0.1' : 'null',
    `rgbashift=rh=3:bh=-3:edge=wrap`,
    `noise=alls=${MJUK ? 10 : 16}:allf=t+u`, `noise=alls=90:allf=t:enable='${glitch}'`,
    `drawbox=x=0:y='mod(t*180,ih)':w=iw:h=6:color=white@0.06:t=fill`,
    'vignette=PI/4.5', 'format=gbrp',
    SPEL ? 'null' : `drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill:enable='gte(t,${(dur - 0.3).toFixed(2)})'`,
  ];
  const scan = `[s]format=gray,geq=lum='if(mod(Y\\,3)\\,255\\,175)',format=gbrp[sl];[v]format=gbrp[vg];[vg][sl]blend=all_mode=multiply`;
  const varianter = {
    A: `[0:v]${gemensamt.join(',')}[v];color=c=gray:s=960x540:r=24,trim=duration=${dur}[s];${scan},${[...hud, slut].join(',')},format=yuv420p[ut]`,
    // B: grovt som spelets canvas-bild – liten upplösning, få färgnivåer, förstorad med skarpa pixlar
    B: `[0:v]${gemensamt.join(',')},scale=320:180:flags=area,format=rgb24,lutrgb=r='floor(val/24)*24':g='floor(val/24)*24':b='floor(val/24)*24',noise=alls=10:allf=t,scale=960:540:flags=neighbor,format=gbrp[v];color=c=gray:s=960x540:r=24,trim=duration=${dur}[s];${scan},${[...hud, slut].join(',')},format=yuv420p[ut]`,
  };
  for (const [v, fg] of Object.entries(varianter)) {
    if (SPEL && v !== 'A') continue;
    if (SPEL) fs.mkdirSync(SPELUT, { recursive: true });
    const ut = SPEL ? path.join(SPELUT, `${namn}.mp4`) : path.join(UT, `${namn}-${v}.mp4`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', ra,
      '-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.05:d=${dur},highpass=f=300,lowpass=f=6000`,
      '-f', 'lavfi', '-i', `anoisesrc=color=white:amplitude=0.5:d=${dur},volume='if(${glitch},1,0)':eval=frame,lowpass=f=4000`,
      '-filter_complex', `${fg};${harLjud ? '[0:a][1:a][2:a]amix=inputs=3' : '[1:a][2:a]amix=inputs=2'}:normalize=0,volume='if(gte(t,${SPEL ? dur + 9 : (dur - 0.3).toFixed(2)}),0.15,1)':eval=frame[a]`,
      '-map', '[ut]', '-map', '[a]', '-c:v', 'libx264', '-crf', SPEL ? '24' : '20', ...(SPEL ? ['-movflags', '+faststart'] : []), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-shortest', ut]);
    console.log(ut, Math.round(fs.statSync(ut).size / 1024) + ' kB');
  }
}
