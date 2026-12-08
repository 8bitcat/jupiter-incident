// Marknadsmaterial till App Store: övervakningskameror med brus där något läskigt nästan syns – bara skuggor och
// gestalter, aldrig ett monster (Carl 12-08: «läskiga bilder … man kanske bara ska se skuggor och sånt», «bilder från
// security-kameras med brus och där läskiga saker syns», «en läskig film också, typ med knackningarna»).
//   node tools/film/marknad.mjs [kamera …] --bara bild     Z-Image ritar stående bilder (iPhone 704×1536, iPad 1152×1536)
//   node tools/film/marknad.mjs [kamera …] --bara bilder   kamerabrus + REC/kameranamn/tid + rubrik → app/store/marknad/
//   (ComfyUI på port 8188 som för scen.mjs; kör efter videokedjan, en tung GPU-process åt gången)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
import { ritaBild } from './prata.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'prata'), STORE = path.join(ROOT, 'app', 'store', 'marknad');

const CCTV = 'grainy security camera footage still from a ceiling corner camera, high angle, wide angle lens distortion, night vision, very low light, deep black shadows, desaturated grey-green, anime style background art, cel shading';
const LUGNT = 'no monster, no gore, nothing clearly visible, only shadows and silhouettes, unsettling, horror atmosphere';
export const KAMEROR = [
  { namn: 'luftsluss', cam: 'CAM 1  AIRLOCK', tid: 1324696447, rubrik: 'IT KNOCKED.|FROM OUTSIDE.',
    bild: 'a narrow spaceship corridor ending in a heavy round airlock hatch with a small round porthole, red emergency light, through the porthole a dark human-shaped silhouette is pressed against the glass from outside in the blackness of space, a crew member in a grey hoodie backs away from the hatch' },
  { namn: 'korridor', cam: 'CAM 3  DECK B', tid: 1324696051, rubrik: 'NOBODY WAS|ON DECK B.',
    bild: 'an empty narrow spaceship corridor with one flickering ceiling light, a long thin human shadow stretches across the wall and the floor, but there is nobody in the corridor to cast it' },
  { namn: 'koj', cam: 'CAM 4  BUNKS', tid: 1324693200, rubrik: 'THEY WERE|NOT ALONE.',
    bild: 'a dark cramped spaceship sleeping area, a young man asleep in a narrow bunk lit only by a laptop screen, in the darkest corner of the room a very tall thin shadowy figure stands perfectly still, barely visible' },
  { namn: 'kabin', cam: 'CAM 2  CABIN', tid: 1324695600, rubrik: '7,000,000,005|WATCHING.',
    bild: 'four astronauts strapped into seats in a cramped spaceship cabin, their pale frightened faces lit from below by a glowing monitor, on the ceiling above them spreads the shadow of a huge hand with long thin fingers' },
  { namn: 'radio', cam: 'CAM 5  RADIO RM', tid: 1323910000, rubrik: 'SOMETHING|ANSWERED THE CHAT.',
    bild: 'a man with curly ginger hair and big headphones sits at an old radio receiver facing a large dark round porthole with orange striped Jupiter outside, in the reflection on the porthole glass a dark figure stands right behind him, but the room behind him is empty' },
  { namn: 'rum', cam: 'CAM 0  YOUR ROOM', tid: 1765078440, rubrik: 'NOW IT IS|WATCHING YOU.',
    bild: 'a dark modern bedroom at night seen from a high corner camera, a smartphone glowing on the unmade bed, the bedroom door is half open and a tall dark silhouette stands in the doorway' },
];
// storlekar: Z-Image (delbart med 32) → App Store (iPhone 6,3" 1206×2622, iPad 13" 2064×2752)
const FORMAT = { iphone: { w: 704, h: 1536, W: 1206, H: 2622 }, ipad: { w: 1152, h: 1536, W: 2064, H: 2752 } };
const FONT = 'C\\:/Windows/Fonts/consola.ttf', FETT = 'C\\:/Windows/Fonts/consolab.ttf';

const arg = process.argv.slice(2), val = (n) => (arg.includes(n) ? arg[arg.indexOf(n) + 1] : '');
const bara = val('--bara') || 'bild', seed = +(val('--seed') || 13);
const valda = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').startsWith('--'));
const kameror = KAMEROR.filter((k) => !valda.length || valda.includes(k.namn));

if (bara === 'bild') {
  for (const k of kameror) for (const [f, m] of Object.entries(FORMAT)) {
    const t0 = Date.now();
    await ritaBild(`marknad-${k.namn}-${f}`, `${CCTV}. ${k.bild}. ${LUGNT}`, seed, m.w, m.h);
    console.log(k.namn, f, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
}

if (bara === 'bilder') {
  fs.mkdirSync(STORE, { recursive: true });
  for (const k of kameror) for (const [f, m] of Object.entries(FORMAT)) {
    const inn = path.join(UT, `marknad-${k.namn}-${f}.png`); if (!fs.existsSync(inn)) { console.log('saknas', inn); continue; }
    const s = m.W / 1206, px = (n) => Math.round(n * s);  // allt skalas efter iPhone-bredden
    const txt = (t, x, y, size, col, font = FONT, extra = '') => `drawtext=fontfile='${font}':text='${t}':x=${x}:y=${y}:fontsize=${px(size)}:fontcolor=${col}:shadowcolor=black@0.9:shadowx=${px(3)}:shadowy=${px(3)}${extra}`;
    const tid = new Date(k.tid * 1000).toISOString().replace('T', ' ').slice(0, 19).replace(/:/g, '\\:');
    const [r1, r2] = k.rubrik.split('|');
    const fg = [
      `scale=${m.W}:${m.H}:flags=lanczos`,
      'colorchannelmixer=.35:.45:.2:0:.3:.55:.15:0:.3:.45:.25:0', 'eq=contrast=1.12:brightness=-0.02',
      `noise=alls=22:allf=t+u`, 'gblur=sigma=0.6',
      `drawgrid=w=iw:h=${px(4)}:t=1:c=black@0.18`, 'vignette=PI/3.6',
      // överst: mörk ton bakom rubriken
      `drawbox=x=0:y=0:w=iw:h=${px(620)}:color=black@0.55:t=fill`,
      txt(r1, '(w-tw)/2', px(150), 92, 'white', FETT), txt(r2, '(w-tw)/2', px(270), 92, 'white', FETT),
      txt('2011 JUPITER INCIDENT', '(w-tw)/2', px(430), 40, '0xd8d0b8'),
      // kamerans egen text nertill
      txt('● REC', px(48), `h-${px(210)}`, 46, 'red'), txt(k.cam, `w-tw-${px(48)}`, `h-${px(210)}`, 42, 'white@0.92'),
      txt(tid, px(48), `h-${px(130)}`, 40, 'white@0.85'),
      `drawbox=x=${px(28)}:y=${px(640)}:w=iw-${px(56)}:h=ih-${px(640 + 60)}:color=white@0.35:t=${px(3)}`,
    ].join(',');
    const ut = path.join(STORE, `${f}-${k.namn}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', inn, '-vf', fg, '-frames:v', '1', ut]);
    console.log(path.relative(ROOT, ut));
  }
}
