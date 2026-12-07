// Scener där besättningen pratar MED VARANDRA (Carl 2026-12-07: «vi vill se alla figurerna interagera i samma film så man
// ser dem prata med varandra.. också när de blir osams som i anime.. ett streck taggigt och vågigt som visar osämja, mitt i
// bilden eller om de är oroliga.. fokus på att de interagerar»). Lokalt i ComfyUI (port 8188), som prata.mjs:
//   1. Z-Image ritar tagningens personer tillsammans, var och en med sitt fasta utseende (FIGURER i prata.mjs)
//   2. LTX-2 animerar bilden med replikerna efter varandra som ljud; prompten säger vem som pratar när och att den som
//      lyssnar håller munnen stängd och reagerar
//      Känslorna (skam, rodnad, svett, ilska, skräck) skrivs in i bilden och rörelsen – inga tecken ritas ovanpå (Carl 12-07:
//      «så inga tecken, rita det så anime-filmerna har det i sig, alla känslor»). Vid gräl: delad bild med taggigt streck (delad: true)
//   3. tagningarna klipps ihop till tools/out/prata/<scen>-ra.mp4 → node tools/film/brus.mjs --mapp prata --mjuk <scen>
//   node tools/film/scen.mjs [scen …] [--bara bild|video|klipp] [--tagning <namn>] [--seed N]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
import { FIGURER, STIL, W, H, ritaBild, animera, langd } from './prata.mjs';
import { SEGMENTS } from '../../js/story.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'prata'), INPUT = 'D:/Egen AI/ComfyUi Resources/input';

// replikens text ur manuset (samma numrering som röstfilerna: sNN-MM = MM:te repliken i segment NN)
const TEXT = {};
for (const s of SEGMENTS) { let i = 0; for (const e of s.ev) if (e.k === 'say') TEXT[`s${String(s.id).padStart(2, '0')}-${String(i++).padStart(2, '0')}`] = e.text; }
const NAMN = { TYZ: 'Tyler', JUN: 'Jun', THEO: 'Theo', MAYA: 'Maya', RUTH: 'Ruth' };
const KORT = {
  TYZ: 'Tyler (messy dark-blond hair, freckles, grey hoodie, black gaming headset)',
  JUN: 'Jun (black bowl cut, thin black glasses, navy blue flight jacket)',
  THEO: 'Theo (curly ginger hair and short ginger beard, round wire glasses, mustard yellow sweater)',
  MAYA: 'Maya (long dark wavy ponytail, gold hoop earrings, olive green cardigan)',
  RUTH: 'Commander Ruth (very short grey-black hair, dark blue flight suit)',
};
const SIDA = { left: 'on the left', right: 'on the right', mitt: 'in the middle' };

const RADIO = 'a dim cramped spaceship radio room full of old radio receivers, coiled cables, blinking dials and a glowing green oscilloscope, a round porthole with orange-striped Jupiter outside, filmed by a webcam on the console, livestream';
const KABIN = 'a cramped 2011 spaceship cabin during a storm of interference, red warning lights flicker, small monitors show a viewer counter with a huge glowing number, velcro panels and cables on the walls, filmed by a webcam, livestream';
const KOJ = 'a cozy cramped spaceship sleeping bunk area, a small bunk with a family photo taped to the wall, warm laptop light, there is only one sock in the whole picture, filmed by a webcam, livestream';

export const SCENER = {
  // OSAMS: Ruth tror att Theo kör radion ut i sändningen, Theo säger att den inte är på (segment 3)
  'gral-radio': [
    {
      namn: 'gral-radio-1', plats: RADIO,
      folk: [{ vem: 'RUTH', sida: 'left', pose: 'standing, a headset over her short hair, arms crossed, glaring at Theo' },
        { vem: 'THEO', sida: 'right', pose: 'sitting at the radio receiver with his hand on a dial, turned toward Ruth' }],
      repliker: [{ vem: 'RUTH', fil: 's03-08', satt: 'sternly and annoyed, frowning hard, pointing at the radio' },
        { vem: 'THEO', fil: 's03-09', satt: 'confused and a little hurt, eyebrows raised, lifting both hands' }],
    },
    {
      namn: 'gral-radio-2', plats: 'a dim cramped spaceship communications station, a patch board full of cables and small lights, monitors glow green, filmed by a webcam, livestream',
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'sitting at the patch board, looking up from it toward someone off-screen to the side' }],
      repliker: [{ vem: 'JUN', fil: 's03-10', satt: 'nervously, a drop of sweat on his temple, glancing between the board and the others off-screen' }],
    },
    {
      namn: 'gral-radio-3', plats: RADIO,
      folk: [{ vem: 'RUTH', sida: 'left', pose: 'leaning in close and angry, a headset over her short hair, one hand pressing the headset to her ear' },
        { vem: 'THEO', sida: 'right', pose: 'standing up from the radio receiver, face to face with Ruth, frowning' }],
      repliker: [{ vem: 'RUTH', fil: 's03-11', satt: 'angry, her brows drawn together hard, pressing her headset to her ear' }],
      lyssnar: 'Theo frowns back at her, jaw clenched, offended',
    },
    {
      // anime-gräl: bilden delas på snedden med ett taggigt blixtstreck, Ruth i rött, Theo i blått
      namn: 'gral-radio-4', delad: true,
      folk: [{ vem: 'RUTH', sida: 'left', pose: 'furious, teeth clenched, eyes narrowed, a headset over her short hair' },
        { vem: 'THEO', sida: 'right', pose: 'defiant and scared, sweat on his forehead, glaring back' }],
      repliker: [{ vem: 'RUTH', fil: 's03-12', satt: 'furious, slowly and firmly, one word at a time' },
        { vem: 'THEO', fil: 's03-13', satt: 'stubborn and scared at the same time' }],
      paus: 0.25,
    },
  ],
  // OROLIGA: räknaren visar sju miljarder plus fem – det räknar dem (segment 4)
  'oro-raknare': [
    {
      namn: 'oro-raknare-1', plats: KABIN,
      folk: [{ vem: 'JUN', sida: 'left', pose: 'strapped into a seat, staring at a monitor in his hands' },
        { vem: 'RUTH', sida: 'right', pose: 'strapped into the seat next to him, turning to look at him' }],
      repliker: [{ vem: 'JUN', fil: 's04-11', satt: 'quietly, in shock, his face pale, eyes wide and trembling, reading the number' },
        { vem: 'RUTH', fil: 's04-12', satt: 'very quietly, slowly realising, her face turning grim and frightened' }],
    },
    {
      namn: 'oro-raknare-2', plats: KABIN,
      folk: [{ vem: 'TYZ', sida: 'left', pose: 'strapped into a seat, leaning toward Jun' },
        { vem: 'JUN', sida: 'right', pose: 'strapped into a seat, holding a small monitor, looking at Tyler' }],
      repliker: [{ vem: 'TYZ', fil: 's04-13', satt: 'frightened and confused, sweating, eyes wide, his voice rising' },
        { vem: 'JUN', fil: 's04-14', satt: 'quietly, terrified, his face pale with dark shadows over his eyes, looking Tyler in the eyes' }],
    },
  ],
  // VÄNNER: Maya retas om strumpan, Tyler skäms (segment 2)
  'glad-strumpa': [
    {
      namn: 'glad-strumpa-1', plats: KOJ,
      folk: [{ vem: 'TYZ', sida: 'left', pose: 'holding up one striped sock, blushing red cheeks, embarrassed grin' },
        { vem: 'MAYA', sida: 'right', pose: 'floating next to him, laughing, teasing him' }],
      repliker: [{ vem: 'MAYA', fil: 's02-02', satt: 'teasing and laughing, looking at Tyler and then at the camera' }],
      lyssnar: 'Tyler blushes bright red across his cheeks, embarrassed, scratches the back of his head and laughs awkwardly',
    },
  ],
};

const DELAD = 'dramatic anime confrontation split screen: the frame is cut diagonally in two by a jagged glowing white-yellow lightning line from the top to the bottom';
function stillText(tg) {
  if (tg.delad) { const [a, b] = tg.folk; return `${STIL}. ${DELAD}. Left half: extreme close-up of ${FIGURER[a.vem]}, ${a.pose}, facing right toward the line, intense red and orange glow and sparks behind her. Right half: extreme close-up of ${FIGURER[b.vem]}, ${b.pose}, facing left toward the line, cold blue glow and crackling electricity behind him. Both faces large and clearly visible, mouths closed`; }
  const folk = tg.folk.map((f) => `${SIDA[f.sida]}, ${FIGURER[f.vem]}, ${f.pose}`).join('; ');
  if (tg.folk.length === 1) return `${STIL}. ${FIGURER[tg.folk[0].vem]}, ${tg.folk[0].pose}, in ${tg.plats}. Medium close-up, face clearly visible, mouth closed, eyes open`;
  return `${STIL}. A medium shot of exactly ${tg.folk.length} people in ${tg.plats}: ${folk}. They are turned toward each other in three-quarter view, all faces clearly visible and the same size, mouths closed, eyes open`;
}

function videoText(tg) {
  if (tg.delad) { const [a, b] = tg.folk; const [r1, r2] = tg.repliker;
    return `${STIL}. ${DELAD}, the lightning flickers and crackles. Left half: extreme close-up of ${KORT[a.vem]} in red light. Right half: extreme close-up of ${KORT[b.vem]} in blue light. First ${NAMN[r1.vem]}, on the left, speaks ${r1.satt} and says: "${TEXT[r1.fil]}" Then ${NAMN[r2.vem]}, on the right, answers ${r2.satt}: "${TEXT[r2.fil]}" Only the person who is speaking moves their lips, in sync with every word; the other glares back silently with mouth closed. Their hair and the sparks move in the glow. Static camera.`; }
  const vem = tg.folk.map((f) => `${tg.folk.length > 1 ? SIDA[f.sida].replace(/^on/, 'On') + ' is ' : ''}${KORT[f.vem]}`).join('. ');
  const sida = (v) => tg.folk.length > 1 ? `, ${SIDA[tg.folk.find((f) => f.vem === v).sida]},` : '';
  const rep = tg.repliker.map((r, i) => `${i === 0 ? 'First' : i === tg.repliker.length - 1 ? 'Finally' : 'Then'} ${NAMN[r.vem]}${sida(r.vem)} speaks ${r.satt} and says: "${TEXT[r.fil]}"`).join(' ');
  const lyssn = tg.folk.length > 1 ? ' Only the person who is speaking moves their lips, in sync with every word; whoever is listening keeps their mouth closed and reacts with their eyes and face, and they look at each other.' : ' Lips and jaw move clearly in sync with every word.';
  return `${STIL}. ${tg.plats}. ${vem}. ${rep}${lyssn}${tg.lyssnar ? ' ' + tg.lyssnar + '.' : ''} Natural blinking, small head and body movements. Static camera.`;
}

// ljudet: replikerna efter varandra med kort paus
function tidslinje(tg) {
  let t = 0.3; const p = tg.paus ?? 0.35;
  return tg.repliker.map((r) => { const d = langd(path.join(ROOT, 'audio', 'v', r.fil + '.mp3')); const o = { ...r, fran: t, till: t + d }; t += d + p; return o; });
}
function mix(tl, mapp, ut, slut) {
  const inn = tl.flatMap((r) => ['-i', path.join(ROOT, 'audio', mapp, r.fil + '.mp3')]);
  const fg = tl.map((r, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(r.fran * 1000)}:all=1[a${i}]`).join(';')
    + ';' + tl.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${tl.length}:normalize=0,apad,atrim=0:${slut.toFixed(3)}[ut]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inn, '-filter_complex', fg, '-map', '[ut]', '-ar', '48000', '-ac', '2', ut]);
}

async function tagning(tg, bara, seed) {
  const tl = tidslinje(tg);
  const slut = tl.at(-1).till + 0.6, bilder = Math.round((slut * 24) / 8) * 8 + 1, sek = (bilder - 1) / 24;
  if (!bara || bara === 'bild') await ritaBild(tg.namn, stillText(tg), seed);
  if (!bara || bara === 'video') {
    const wav = 'jupiter-prata-' + tg.namn + '.wav';
    mix(tl, 'v', path.join(INPUT, wav), sek);
    console.log(videoText(tg));
    await animera(tg.namn, videoText(tg), wav, bilder, seed);
  }
  if (!bara || bara === 'video' || bara === 'klipp') {
    const med = path.join(UT, tg.namn + '-bilder');
    const vr = path.join(UT, tg.namn + '-vr.wav'); mix(tl, 'vr', vr, sek);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '24', '-i', path.join(med, '%04d.png'), '-i', vr,
      '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-c:a', 'aac', '-b:a', '128k', path.join(UT, tg.namn + '-ra.mp4')]);
  }
}

function klipp(scen, tagningar) {
  const filer = tagningar.map((tg) => path.join(UT, tg.namn + '-ra.mp4'));
  if (!filer.every((f) => fs.existsSync(f))) return console.log(scen, ': alla tagningar finns inte än');
  const fg = filer.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${filer.length}:v=1:a=1[v][a]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...filer.flatMap((f) => ['-i', f]), '-filter_complex', fg, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-c:a', 'aac', '-b:a', '128k', path.join(UT, scen + '-ra.mp4')]);
  console.log('klippt', scen, langd(path.join(UT, scen + '-ra.mp4')).toFixed(1) + ' s');
}

const arg = process.argv.slice(2), val = (n) => (arg.includes(n) ? arg[arg.indexOf(n) + 1] : '');
const bara = val('--bara'), bara1 = val('--tagning'), seed = +(val('--seed') || 2011);
const valda = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').startsWith('--'));
const scener = valda.length ? valda : Object.keys(SCENER);
const tagningar = scener.flatMap((sc) => SCENER[sc]).filter((tg) => !bara1 || tg.namn === bara1);
// Först alla stillbilder, sedan bildmodellen ur minnet, sedan videon. Annars ligger Z-Image och LTX-2 i RAM samtidigt
// (≈ 40 GB) och datorn börjar swappa (12-07: LTX-2 laddade i 50 min utan att räkna).
const frigor = () => fetch('http://127.0.0.1:8188/free', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) });
for (const steg of bara ? [bara] : ['bild', 'video']) {
  if (steg === 'video') { await frigor(); await new Promise((r) => setTimeout(r, 5000)); }
  for (const tg of tagningar) { const t0 = Date.now(); await tagning(tg, steg, seed); console.log(tg.namn, steg, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
}
if (bara !== 'bild') for (const sc of scener) klipp(sc, SCENER[sc]);
