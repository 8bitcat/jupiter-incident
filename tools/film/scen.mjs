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
import { animera25, frigor25 } from './ltx25.mjs';
import { SEGMENTS } from '../../js/story.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'prata'), INPUT = 'D:/Egen AI/ComfyUi Resources/input';
// --real (Carl 12-08: «prova att göra filmerna helt realistiska … en kort film»): samma personer och rum, fotorealistisk
// stil; filerna heter real-<namn> och går inte till spelet (film/del). Lägg --real sist: flaggan tar inget värde.
const REAL = 'photorealistic live-action footage, real actors, natural skin texture, realistic practical lighting, shot on a cheap 2011 webcam, slight sensor grain, found footage horror, cinematic';
let STILNU = STIL;

// replikens text ur manuset (samma numrering som röstfilerna: sNN-MM = MM:te repliken i segment NN)
const TEXT = {};
for (const s of SEGMENTS) { let i = 0; for (const e of s.ev) if (e.k === 'say') TEXT[`s${String(s.id).padStart(2, '0')}-${String(i++).padStart(2, '0')}`] = e.text; }
const NAMN = { TYZ: 'Tyler', JUN: 'Jun', THEO: 'Theo', MAYA: 'Maya', RUTH: 'Ruth' };
const KORT = {
  TYZ: 'Tyler (messy dark-blond hair, freckles, grey hoodie, black gaming headset)',
  JUN: 'Jun (black bowl cut, thin black glasses, navy blue flight jacket)',
  THEO: 'Theo (curly ginger hair and short ginger beard, round wire glasses, mustard yellow sweater)',
  MAYA: 'Maya (long dark wavy ponytail, gold hoop earrings, olive green cardigan)',
  RUTH: 'Commander Ruth (51 years old, very short silver-grey hair, fine wrinkles, dark blue flight suit)',
};
const SIDA = { left: 'on the left', right: 'on the right', mitt: 'in the middle' };
// kön i replikerna: med bara namn och sida blandar LTX ihop vem som pratar (radio-4: Theo pratade Mayas replik, Carl 12-08)
const KON = { TYZ: 'young man', JUN: 'young man', THEO: 'man', MAYA: 'young woman', RUTH: 'woman' };

const RADIO = 'a dim cramped spaceship radio room full of old radio receivers, coiled cables, blinking dials and a glowing green oscilloscope, a round porthole with orange-striped Jupiter outside, filmed by a webcam on the console, livestream';
const KABIN = 'a cramped 2011 spaceship cabin during a storm of interference, red warning lights flicker, small monitors show a viewer counter with a huge glowing number, velcro panels and cables on the walls, filmed by a webcam, livestream';
const KOJ = 'a cozy cramped spaceship sleeping bunk area, a small bunk with a family photo taped to the wall, warm laptop light, there is only one sock in the whole picture, filmed by a webcam, livestream';

const START = 'a bright cramped 2011 spaceship cabin on launch day, velcro panels, cables, a laptop showing a scrolling livestream chat, the blue Earth visible through a small round window, filmed by a webcam, livestream';
const LUGN = 'a calm cramped 2011 spaceship cabin far from Earth, soft white light, velcro panels and cables, a laptop showing a livestream chat with a delay timer, filmed by a webcam, livestream';
const FONSTER = 'a dim spaceship observation window, huge orange-striped Jupiter fills the window and lights the room orange, an old radio receiver with dials on the ledge, filmed by a webcam, livestream';
const NATT = 'a dark cramped 2011 spaceship cabin during the night shift, lit only by the cold blue glow of a laptop and small red standby lights, velcro panels, cables and a bare riveted metal hull wall, filmed by a webcam, livestream';
const NATT_MORK = 'an almost completely dark cramped 2011 spaceship cabin at night, only a faint cold blue glow on the face, deep black shadows, a bare riveted metal hull wall, filmed by a webcam, livestream';
const IO = 'a cramped 2011 spaceship cabin, crew seats with harness straps, small glowing monitors, amber warning lights, through a small round window the yellow volcanic moon Io glows in front of Jupiter, filmed by a webcam, livestream';
const LOGG = "a dark private commander's cabin on a spaceship late at night, a small desk with an old microphone and one desk lamp, a small round porthole with a tiny distant Jupiter, filmed by a small camera on the desk";
const COCKPIT = 'a dark spaceship cockpit at night, rows of softly glowing switches and dials, a big black windshield full of stars, an old grey emergency telephone handset on a coiled cord, filmed by a webcam, livestream';
// segment 6–12, 16–18 (12-09)
const KOJ_NATT = 'a dark cramped spaceship sleeping bunk area at night, a small bunk with a crumpled blanket, lit only by the cold glow of a laptop and a tiny reading lamp, a closed metal cabin door in the background, filmed by a webcam, livestream';
const LUFTSLUSS = 'a narrow dim spaceship airlock corridor at night, a heavy round inner hatch standing open, spinning red warning lights, an intercom panel on the wall, filmed from high on the wall by a grainy security camera';
const NODLJUS = 'a cramped 2011 spaceship cabin in red emergency lighting, the main lights are off, an open wall panel with pulled cables hanging out, a laptop glowing cold white in the red dark, filmed by a webcam, livestream';
const RADIO_NATT = 'a dark cramped spaceship radio room late at night, old radio receivers with softly glowing dials, coiled cables, a small desk microphone and one dim desk lamp, a round porthole with orange-striped Jupiter outside, filmed by a webcam on the console';
const UPLINK = 'a dark cramped spaceship uplink console at night, a row of small monitors flickering with green light, a breaker panel with its handles pulled down, a desk microphone, filmed by a small camera on the console';
const UPLINK_LARM = 'a dark cramped spaceship uplink console, a flashing red alarm light sweeps across the room, a row of small monitors flickering green, a breaker panel with its handles pulled down, filmed by a small camera on the console';
const SISTA = 'a dim spaceship cockpit, rows of softly glowing switches and dials, a big black windshield full of stars, an old desk microphone on a bendy arm, amber engine warning lights, filmed by a small camera on the console';
const EUROPA = 'a dark spaceship cockpit, through the big windshield the cracked white ice moon Europa fills the view and lights the room pale blue, rows of dim switches, an old desk microphone, filmed by a small camera on the console';
const EUROPA_LJUS = 'a dark spaceship cockpit, through the big windshield the cracked white ice moon Europa fills the view and thousands of tiny warm golden lights glow deep inside the cracks of the ice, an eerie golden glow fills the room, filmed by a small camera on the console';
const TYZ_NATT = 'an almost dark spaceship cockpit late at night, only the cold glow of a laptop lights the face, frost creeping over the black windshield behind, deep shadows, filmed by a webcam very close, livestream';
const HEMKOMST = 'a dead dark spaceship cockpit in orbit, thin white frost on the switches and dials, the big blue Earth fills the windshield and lights the room cold blue, an old radio speaker and a microphone on the console desk, filmed by a small camera on the console';
const TOM = 'an empty abandoned spaceship cabin drifting at Jupiter, a thin layer of white frost on everything, faint dust floating in the air, huge orange-striped Jupiter in the round window, old speakers on the wall, filmed by a forgotten webcam';
const TOM_SLUSS = 'a dark frosted spaceship airlock hatch with a round window, beyond the glass black space and huge orange-striped Jupiter, old speakers on the wall, filmed by a forgotten webcam';
// röster utan kropp i bild: rösten kommer ur högtalaren eller luren, den som syns lyssnar tyst
const ROST = {
  MC: 'a crackling, slightly distorted male voice from Mission Control comes out of the radio speaker on the desk',
  DISPATCH: "a calm woman's voice comes out of the telephone handset",
  KESTREL: 'a flat corporate male voice comes out of the radio speaker',
  HALCYON: 'an eerie whispering voice comes out of the speakers',
};

// Segment 1–3 hela (Carl 2026-12-08: «först och främst få ut de tre första delarna till våra iOS-appar»).
// Tagningarna följer replikerna i ordning, så att spelet kan spela upp dem där repliken kommer.
export const DELAR = {
  1: ['start'], 2: ['kryss-a', 'glad-strumpa', 'kryss-b'], 3: ['radio', 'gral-radio'],
  13: ['natt'], 4: ['io'], 5: ['logg'], 14: ['samtal'],
  6: ['maya'], 7: ['sluss'], 8: ['stang'], 9: ['teori'], 16: ['paket'], 10: ['sista'], 17: ['europa'], 11: ['tyler'],
  18: ['kestrel'], 12: ['dorrar'],
};

// realistisk skräck: rädslan och munnen måste stå uttryckligen, annars ser han «helt vanlig ut» (Carl 12-08)
const SKRAMD = 'His face shows real fear: wide eyes, raised eyebrows, trembling lips, fast shallow breathing, sweat on his skin. His mouth opens and closes clearly on every syllable he says. He never smiles: between words his lips close and tremble, his face stays terrified the whole time';

export const SCENER = {
  // SEGMENT 1 – LAUNCH DAY: glada, första sändningen från rymden
  'start': [
    {
      namn: 'start-1', plats: START,
      folk: [{ vem: 'TYZ', sida: 'left', pose: 'leaning toward the webcam, tapping the laptop, unsure if it works' },
        { vem: 'MAYA', sida: 'right', pose: 'floating next to him, waving at the camera with a big smile' }],
      repliker: [{ vem: 'TYZ', fil: 's01-00', satt: 'excited and a little nervous, tapping the laptop' },
        { vem: 'MAYA', fil: 's01-01', satt: 'happy and proud, waving at the camera, beaming' }],
    },
    {
      namn: 'start-2', plats: START,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'sitting at a console with a small monitor showing a delay timer, a dry little smile' }],
      repliker: [{ vem: 'JUN', fil: 's01-02', satt: 'dry and deadpan, a small smirk, glancing at the monitor and back at the camera' }],
    },
    {
      namn: 'start-3', plats: START,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'holding up an old portable radio receiver with an antenna to the camera, a bit shy and proud' }],
      repliker: [{ vem: 'THEO', fil: 's01-03', satt: 'shy and a little embarrassed, holding up the radio' },
        { vem: 'THEO', fil: 's01-04', satt: 'enthusiastic and nerdy, eyes lighting up, gesturing with one hand' }],
      paus: 0.5,
    },
    {
      namn: 'start-4', plats: START,
      folk: [{ vem: 'RUTH', sida: 'left', pose: 'floating in with arms crossed, pointing at Theo' },
        { vem: 'THEO', sida: 'right', pose: 'hugging his old radio receiver' }],
      repliker: [{ vem: 'RUTH', fil: 's01-05', satt: 'stern but with a tiny smile, pointing at Theo' }],
      lyssnar: 'Theo shrinks a little, grins guiltily and hugs his radio',
    },
    {
      namn: 'start-5', plats: START,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'close to the webcam, grinning, adjusting his headset' }],
      repliker: [{ vem: 'TYZ', fil: 's01-06', satt: 'warm and joking, waving at the camera' },
        { vem: 'TYZ', fil: 's01-07', satt: 'half joking, half serious, pointing at the camera, leaning in' }],
      paus: 0.5,
    },
    {
      namn: 'start-6', plats: START,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'floating in front of the webcam, smiling warmly, her ponytail floating' }],
      repliker: [{ vem: 'MAYA', fil: 's01-08', satt: 'warm and hopeful, smiling into the camera' }],
    },
  ],
  // SEGMENT 2 – CRUISE: Tylers koj, sedan chatten som svarar för fort
  'kryss-a': [
    {
      namn: 'kryss-1', plats: 'a cozy cramped spaceship sleeping bunk area, a small bunk with a family photo taped to the wall, warm laptop light, filmed by a webcam, livestream',
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'lying in his bunk holding the laptop close, looking at the viewer counter, amused' }],
      repliker: [{ vem: 'TYZ', fil: 's02-00', satt: 'tired but amused, raising his eyebrows at the counter' }],
    },
    {
      namn: 'kryss-2', plats: KOJ,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'sitting in his bunk, pointing at the family photo on the wall, holding one striped sock in the other hand' }],
      repliker: [{ vem: 'TYZ', fil: 's02-01', satt: 'playful tour guide, pointing at the bunk, then the photo, then holding up the sock, embarrassed at the end' }],
    },
  ],
  'kryss-b': [
    {
      namn: 'kryss-3', plats: LUGN,
      folk: [{ vem: 'JUN', sida: 'left', pose: 'sitting at the laptop, pointing at a delay timer on the screen' },
        { vem: 'TYZ', sida: 'right', pose: 'leaning over his shoulder, looking at the screen' }],
      repliker: [{ vem: 'JUN', fil: 's02-03', satt: 'matter-of-fact, pointing at the screen' },
        { vem: 'TYZ', fil: 's02-04', satt: 'playfully spooky, wiggling his fingers at the camera' }],
    },
    {
      namn: 'kryss-4', plats: LUGN,
      folk: [{ vem: 'JUN', sida: 'left', pose: 'frowning at the laptop screen, scrolling' },
        { vem: 'TYZ', sida: 'right', pose: 'floating next to him, relaxed, rolling his eyes' }],
      repliker: [{ vem: 'JUN', fil: 's02-05', satt: 'puzzled, frowning at the screen' },
        { vem: 'TYZ', fil: 's02-06', satt: 'relaxed and joking, imitating Ruth' }],
    },
    {
      namn: 'kryss-5', plats: LUGN,
      folk: [{ vem: 'RUTH', sida: 'left', pose: 'floating past in the background with a clipboard, not even looking up' },
        { vem: 'JUN', sida: 'mitt', pose: 'staring at the laptop screen, uneasy' },
        { vem: 'TYZ', sida: 'right', pose: 'grinning at the camera' }],
      repliker: [{ vem: 'RUTH', fil: 's02-07', satt: 'flat and deadpan, without looking up' },
        { vem: 'JUN', fil: 's02-08', satt: 'quietly, uneasy, reading the screen' },
        { vem: 'TYZ', fil: 's02-09', satt: 'cheerful, waving at the camera' }],
      paus: 0.3,
    },
    {
      namn: 'kryss-6', plats: LUGN,
      folk: [{ vem: 'JUN', sida: 'left', pose: 'turning the laptop toward Tyler, serious, a little pale' },
        { vem: 'TYZ', sida: 'right', pose: 'still smiling, looking at the screen' }],
      repliker: [{ vem: 'JUN', fil: 's02-10', satt: 'serious, uneasy, pointing at the time stamp' },
        { vem: 'JUN', fil: 's02-11', satt: 'quiet and firm, looking Tyler in the eyes' }],
      lyssnar: 'Tyler\'s smile slowly fades',
    },
    {
      namn: 'kryss-7', plats: LUGN,
      folk: [{ vem: 'TYZ', sida: 'left', pose: 'laughing nervously, pointing at Jun' },
        { vem: 'JUN', sida: 'right', pose: 'holding up both hands, pale and serious' }],
      repliker: [{ vem: 'TYZ', fil: 's02-12', satt: 'laughing it off but nervous, pointing at Jun' },
        { vem: 'JUN', fil: 's02-13', satt: 'quiet and pale, holding up both his hands, not smiling' }],
    },
  ],
  // SEGMENT 3 – THE RADIO: Jupiter i fönstret, Theos radio, rösten i bruset
  'radio': [
    {
      namn: 'radio-1', plats: FONSTER,
      folk: [{ vem: 'THEO', sida: 'left', pose: 'at the window, pointing out at Jupiter, amazed' },
        { vem: 'MAYA', sida: 'right', pose: 'floating at the window, both hands on the glass, in awe' }],
      repliker: [{ vem: 'THEO', fil: 's03-00', satt: 'breathless and amazed, pointing at Jupiter' },
        { vem: 'MAYA', fil: 's03-01', satt: 'softly, in awe, staring out the window' }],
    },
    {
      namn: 'radio-2', plats: FONSTER,
      folk: [{ vem: 'THEO', sida: 'left', pose: 'turning a dial on the old radio receiver, headphones around his neck' },
        { vem: 'MAYA', sida: 'right', pose: 'leaning in to listen to the radio' }],
      repliker: [{ vem: 'THEO', fil: 's03-02', satt: 'quietly and proudly, turning the dial' },
        { vem: 'THEO', fil: 's03-03', satt: 'nerdy and enthusiastic, explaining with his hands' }],
      lyssnar: 'Maya listens with her head tilted',
    },
    {
      namn: 'radio-3', plats: FONSTER,
      folk: [{ vem: 'MAYA', sida: 'left', pose: 'listening to the radio with her eyes half closed, a little uneasy' },
        { vem: 'THEO', sida: 'right', pose: 'at the radio receiver, explaining, slightly condescending' }],
      repliker: [{ vem: 'MAYA', fil: 's03-04', satt: 'quietly, a little uneasy, eyes half closed' },
        { vem: 'THEO', fil: 's03-05', satt: 'explaining patiently, a bit smug' }],
    },
    {
      // en person per tagning: med två i bild pratade Theo Mayas replik och sedan tittade han ner (Carl 12-08)
      namn: 'radio-4', plats: FONSTER,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'suddenly frozen next to the radio receiver, eyes wide, staring at the radio' }],
      repliker: [{ vem: 'MAYA', fil: 's03-06', satt: 'frightened whisper, her face going pale, eyes wide' }],
    },
    {
      namn: 'radio-5', plats: FONSTER,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'at the radio receiver, facing the camera, shaking his head with a forced smile' }],
      repliker: [{ vem: 'THEO', fil: 's03-07', satt: 'calm and rational, looking into the camera, but a drop of sweat runs down his temple' }],
    },
  ],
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
  // SEGMENT 13 – THE KNOCKING: nattsändning, knackningarna följer Tyler längs skrovet (knackarna ligger mellan tagningarna)
  'natt': [
    {
      namn: 'natt-1', plats: NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'close to the webcam in the dark, whispering, grinning, pointing a thumb over his shoulder' }],
      repliker: [{ vem: 'TYZ', fil: 's13-00', satt: 'quietly, playful, whispering so he does not wake anyone' }],
    },
    {
      namn: 'natt-2', plats: NATT,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'at a console in the blue laptop light, not looking up, deadpan' }],
      repliker: [{ vem: 'JUN', fil: 's13-01', satt: 'flat and dry, barely looking at the camera' }],
    },
    {
      namn: 'natt-3', plats: NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'frozen, slowly turning his head toward the metal hull wall' }],
      repliker: [{ vem: 'TYZ', fil: 's13-02', satt: 'a startled whisper, glancing at the wall' }],
    },
    {
      namn: 'natt-4', plats: NATT,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'at the console, calm, explaining without looking up' }],
      repliker: [{ vem: 'JUN', fil: 's13-03', satt: 'calm and rational, a little bored' }],
    },
    {
      namn: 'natt-5', plats: NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring at the hull wall with wide eyes, pointing at it' }],
      repliker: [{ vem: 'TYZ', fil: 's13-04', satt: 'tense, low voice, eyes fixed on the wall' }],
    },
    {
      namn: 'natt-6', plats: NATT,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'turning toward the camera, irritated, pointing at the wall' }],
      repliker: [{ vem: 'JUN', fil: 's13-05', satt: 'sharp and annoyed, explaining slowly' }],
    },
    {
      namn: 'natt-7', plats: NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'raising his fist next to the bare metal hull wall, nervous grin' }],
      repliker: [{ vem: 'TYZ', fil: 's13-06', satt: 'nervous bravado, half joking' }],
    },
    {
      namn: 'natt-8', plats: NATT,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'half rising from his seat, face pale in the blue light' }],
      repliker: [{ vem: 'JUN', fil: 's13-07', satt: 'quiet and urgent, a warning' }],
    },
    {
      namn: 'natt-9', plats: NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'with his ear and his fist against the metal hull wall, holding his breath' }],
      repliker: [{ vem: 'TYZ', fil: 's13-08', satt: 'a tense whisper' }],
    },
    {
      namn: 'natt-10', plats: NATT_MORK,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'backing slowly along the hull wall, terrified, eyes following something behind the wall' }],
      repliker: [{ vem: 'TYZ', fil: 's13-09', satt: 'panicking, breathless, voice shaking' }],
    },
    {
      namn: 'natt-11', plats: NATT_MORK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'lit from below by a small monitor showing a dark empty view of the hull, sweat on his forehead' }],
      repliker: [{ vem: 'JUN', fil: 's13-10', satt: 'trying to stay calm but his voice trembles' }],
    },
    {
      namn: 'natt-12', plats: NATT_MORK,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'pressed against the wall, staring into the camera, terrified' }],
      repliker: [{ vem: 'TYZ', fil: 's13-11', satt: 'a frightened whisper' }],
    },
    {
      namn: 'natt-13', plats: NATT_MORK,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'in a doorway in a grey t-shirt, sleepy and angry, one hand on the door frame' }],
      repliker: [{ vem: 'RUTH', fil: 's13-12', satt: 'stern, sleepy and irritated' }],
    },
    {
      namn: 'natt-14', plats: NATT_MORK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'turning toward the door, forcing a calm face' }],
      repliker: [{ vem: 'JUN', fil: 's13-13', satt: 'lying calmly, too quickly' }],
    },
    {
      namn: 'natt-15', plats: NATT_MORK,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring at the wall at the end of the cabin, face drained of colour, whispering' }],
      repliker: [{ vem: 'TYZ', fil: 's13-14', satt: 'barely a whisper, horrified' }],
    },
  ],
  // SEGMENT 4 – IO FLUX TUBE: räknaren skenar, sju miljarder plus fem
  'io': [
    {
      namn: 'io-1', plats: IO,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'pulling her harness straps tight, commanding' }],
      repliker: [{ vem: 'RUTH', fil: 's04-00', satt: 'firm and commanding, professional' }],
    },
    {
      namn: 'io-2', plats: IO,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'strapped into his seat, pointing at Io in the window, thrilled' }],
      repliker: [{ vem: 'THEO', fil: 's04-01', satt: 'thrilled and nerdy, grinning' }],
    },
    {
      namn: 'io-3', plats: IO,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'strapped in, frowning at a small monitor in his hands' }],
      repliker: [{ vem: 'JUN', fil: 's04-02', satt: 'puzzled, frowning at the monitor' }],
    },
    {
      namn: 'io-4', plats: IO,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'strapped in, leaning toward Jun off screen' }],
      repliker: [{ vem: 'TYZ', fil: 's04-03', satt: 'curious, a little worried' }],
    },
    {
      namn: 'io-5', plats: IO,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'staring at the small monitor, eyes widening more and more' }],
      repliker: [{ vem: 'JUN', fil: 's04-04', satt: 'reading numbers, surprised' },
        { vem: 'JUN', fil: 's04-05', satt: 'faster, alarmed' },
        { vem: 'JUN', fil: 's04-06', satt: 'stunned' }],
      paus: 0.5,
    },
    {
      namn: 'io-6', plats: IO,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'looking up from the monitor at the camera, confused' }],
      repliker: [{ vem: 'JUN', fil: 's04-07', satt: 'confused and uneasy, reading a message' }],
    },
    {
      namn: 'io-7', plats: KABIN,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'gripping her seat, red warning light on her face' }],
      repliker: [{ vem: 'RUTH', fil: 's04-08', satt: 'sharp and loud, bracing' }],
    },
    {
      namn: 'io-8', plats: KABIN,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'his pale face lit from below by the monitor, frozen' }],
      repliker: [{ vem: 'JUN', fil: 's04-09', satt: 'quietly, in shock' }],
    },
    {
      namn: 'io-9', plats: KABIN,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'sweating in the flickering red light, eyes wide' }],
      repliker: [{ vem: 'TYZ', fil: 's04-10', satt: 'stunned, voice cracking' }],
    },
    {
      namn: 'io-10', plats: KABIN,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'staring at the monitor, trembling' }],
      repliker: [{ vem: 'JUN', fil: 's04-11', satt: 'quietly, in shock, reading the number' }],
    },
    {
      namn: 'io-11', plats: KABIN,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'turning slowly toward the camera, her face turning grim' }],
      repliker: [{ vem: 'RUTH', fil: 's04-12', satt: 'very quietly, slowly realising' }],
    },
    {
      namn: 'io-12', plats: KABIN,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'frightened, sweating, his voice rising' }],
      repliker: [{ vem: 'TYZ', fil: 's04-13', satt: 'frightened and confused' }],
    },
    {
      namn: 'io-13', plats: KABIN,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'looking straight into the camera, terrified, dark shadows over his eyes' }],
      repliker: [{ vem: 'JUN', fil: 's04-14', satt: 'quietly, terrified' }],
    },
  ],
  // SEGMENT 5 – COMMANDER'S LOG: Ruth ensam vid mikrofonen, Mission Control svarar för tidigt
  'logg': [
    {
      namn: 'logg-1', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'leaning toward the desk microphone, tired, dark circles under her eyes' }],
      repliker: [{ vem: 'RUTH', fil: 's05-00', satt: 'quiet and formal' },
        { vem: 'RUTH', fil: 's05-01', satt: 'tired and tense, reporting facts' }],
    },
    {
      namn: 'logg-2', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'rubbing her forehead at the desk' }],
      repliker: [{ vem: 'RUTH', fil: 's05-02', satt: 'quietly, unsettled' }],
    },
    {
      namn: 'logg-3', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'listening to the radio speaker on her desk, her face hardening' }],
      repliker: [{ vem: 'MC', fil: 's05-03', satt: '' },
        { vem: 'RUTH', fil: 's05-04', satt: 'cold and quiet, to herself' }],
      lyssnar: 'Ruth slowly looks at the speaker',
    },
    {
      namn: 'logg-4', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the desk microphone, staring at nothing' }],
      repliker: [{ vem: 'RUTH', fil: 's05-05', satt: 'worried, matter-of-fact' },
        { vem: 'RUTH', fil: 's05-06', satt: 'quietly, sad' }],
    },
    {
      namn: 'logg-5', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the desk microphone, glancing at the dark porthole' }],
      repliker: [{ vem: 'RUTH', fil: 's05-07', satt: 'tense and low, counting on her fingers' }],
    },
    {
      namn: 'logg-6', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the desk microphone, bitter' }],
      repliker: [{ vem: 'RUTH', fil: 's05-08', satt: 'bitter and dry' }],
    },
    {
      namn: 'logg-7', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'leaning close to the microphone, deadly serious' }],
      repliker: [{ vem: 'RUTH', fil: 's05-09', satt: 'slow and serious, for the record' }],
    },
    {
      namn: 'logg-8', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'staring at the screen of her laptop, frozen, the glow on her face' }],
      repliker: [{ vem: 'RUTH', fil: 's05-10', satt: 'startled, suspicious' }],
    },
    {
      namn: 'logg-9', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'pushing back from the desk, horrified, a hand over her mouth' }],
      repliker: [{ vem: 'RUTH', fil: 's05-11', satt: 'a horrified whisper' }],
    },
  ],
  // SEGMENT 14 – THE CALL: Tyler ringer 911 från cockpit, rösten i luren blir hans mamma
  'samtal': [
    {
      namn: 'samtal-1', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'sitting alone in the dark cockpit, close to the webcam, nervous and determined' }],
      repliker: [{ vem: 'TYZ', fil: 's14-00', satt: 'nervous, quick, determined' },
        { vem: 'TYZ', fil: 's14-01', satt: 'explaining, pointing at the telephone handset' }],
    },
    {
      namn: 'samtal-2', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'lifting the telephone handset and dialling' }],
      repliker: [{ vem: 'TYZ', fil: 's14-02', satt: 'bitter laugh, then serious' }],
    },
    {
      namn: 'samtal-3', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'holding the telephone handset to his ear, waiting' }],
      repliker: [{ vem: 'TYZ', fil: 's14-03', satt: 'calm, a little resigned' }],
    },
    {
      namn: 'samtal-4', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'frozen with the telephone handset at his ear, eyes wide' }],
      repliker: [{ vem: 'DISPATCH', fil: 's14-04', satt: '' },
        { vem: 'TYZ', fil: 's14-05', satt: 'shocked, stammering, then explaining quickly' }],
    },
    {
      namn: 'samtal-5', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'with the telephone handset at his ear, confused' }],
      repliker: [{ vem: 'DISPATCH', fil: 's14-06', satt: '' },
        { vem: 'TYZ', fil: 's14-07', satt: 'urgent and scared' }],
    },
    {
      namn: 'samtal-6', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'with the telephone handset at his ear, the colour draining from his face' }],
      repliker: [{ vem: 'DISPATCH', fil: 's14-08', satt: '' },
        { vem: 'TYZ', fil: 's14-09', satt: 'confused, a whisper' },
        { vem: 'DISPATCH', fil: 's14-10', satt: '' }],
    },
    {
      namn: 'samtal-7', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'with the telephone handset at his ear, slowly turning to look at the dark cockpit door' }],
      repliker: [{ vem: 'DISPATCH', fil: 's14-11', satt: '' },
        { vem: 'TYZ', fil: 's14-12', satt: 'scared and angry' }],
    },
    {
      namn: 'samtal-8', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'with the telephone handset at his ear, tears in his eyes, trembling' }],
      repliker: [{ vem: 'DISPATCH', fil: 's14-13', satt: '' },
        { vem: 'TYZ', fil: 's14-14', satt: 'a small broken voice' },
        { vem: 'DISPATCH', fil: 's14-15', satt: '' }],
    },
    {
      namn: 'samtal-9', plats: COCKPIT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'the telephone handset hanging on its cord, shaking, staring into the webcam' }],
      repliker: [{ vem: 'TYZ', fil: 's14-16', satt: 'panicking, breathless, almost crying' }],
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
  // Reklamfilmen som realistisk film (Carl 12-08: «helt realistisk film där karaktärerna rör munnen med läskig musik …
  // tal som faktiskt skrämmer», «samma tema som innan … det blir reklamfilmen»): knackningarna ur kapitel 4, stående,
  // närbild, en person per tagning. Körs med --real; inte i DELAR (går inte till spelet). Klipps av tools/film/reklam-real.mjs.
  'reklam': [
    { namn: 'reklam-1', plats: NATT_MORK, narbild: true, staende: true, fore: 0.8, svans: 1.2,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'frozen in the dark, eyes wide with fear, slowly turning his pale sweaty face toward the riveted metal hull wall beside him' }],
      repliker: [{ vem: 'TYZ', fil: 's13-02', satt: 'in a scared, shaky voice, staring at the wall' }], lyssnar: SKRAMD },
    { namn: 'reklam-2', plats: NATT_MORK, narbild: true, staende: true, svans: 0.8,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'pressed close to the hull wall, pale, sweating, eyes wide with terror, breathing hard' }],
      repliker: [{ vem: 'TYZ', fil: 's13-04', satt: 'in a terrified, trembling voice, staring into the camera' }], lyssnar: SKRAMD },
    { namn: 'reklam-3', plats: NATT, narbild: true, staende: true, svans: 1.0,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'pale and frightened in the cold blue glow of a monitor, eyes wide behind his glasses' }],
      repliker: [{ vem: 'JUN', fil: 's13-07', satt: 'in a sharp, frightened voice' }], lyssnar: SKRAMD },
    { namn: 'reklam-4', plats: NATT_MORK, narbild: true, staende: true, svans: 2.0,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'one trembling fist raised against the metal hull wall, about to knock, a terrified grimace, eyebrows pulled up in fear, eyes wide and wet, pale sweaty skin' }],
      repliker: [{ vem: 'TYZ', fil: 's13-08', satt: 'a tense, breathless whisper, then he knocks on the wall three times' }], lyssnar: SKRAMD },
    { namn: 'reklam-5', plats: NATT_MORK, narbild: true, staende: true, svans: 0.8,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'backing away from the hull wall in panic, eyes following something moving along the wall, tears in his eyes, pale and sweating' }],
      repliker: [{ vem: 'TYZ', fil: 's13-09', satt: 'in panic, his voice cracking with fear' }], lyssnar: SKRAMD },
    { namn: 'reklam-6', plats: NATT_MORK, narbild: true, staende: true, svans: 1.0,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'in the almost dark, terrified, tears on his cheeks, staring past the camera at the wall' }],
      repliker: [{ vem: 'TYZ', fil: 's13-11', satt: 'almost crying, his voice breaking' }], lyssnar: SKRAMD },
    { namn: 'reklam-7', plats: NATT_MORK, narbild: true, staende: true, fore: 1.0, svans: 1.5,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'turning his head toward a dark sleeping bunk behind him, face frozen in horror, mouth falling open, eyes wide and wet, pale sweaty skin' }],
      repliker: [{ vem: 'TYZ', fil: 's13-14', satt: 'in a horrified whisper, slowly realising something' }], lyssnar: SKRAMD },
  ],
  // SEGMENT 6 – MAYA: ensam i kojen på natten, knackningarna är mammans kod (knacken ligger mellan maya-2 och maya-3)
  'maya': [
    {
      namn: 'maya-1', plats: KOJ_NATT,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'sitting in her bunk with her knees pulled up and a blanket around her shoulders, close to the laptop webcam, tired eyes' }],
      repliker: [{ vem: 'MAYA', fil: 's06-00', satt: 'quiet and tired, a small sad smile' },
        { vem: 'MAYA', fil: 's06-01', satt: 'serious and uneasy, glancing away and then back into the camera' }],
    },
    {
      namn: 'maya-2', plats: KOJ_NATT,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'leaning close to the laptop screen, reading, hugging the blanket tighter' }],
      repliker: [{ vem: 'MAYA', fil: 's06-02', satt: 'frustrated and a little hurt, rubbing her arm' },
        { vem: 'MAYA', fil: 's06-03', satt: 'hopeful and vulnerable, leaning toward the screen, almost pleading' }],
    },
    {
      namn: 'maya-3', plats: KOJ_NATT,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'turned toward the closed cabin door, frozen, tears welling in her eyes, a trembling soft smile' }],
      repliker: [{ vem: 'MAYA', fil: 's06-04', satt: 'softly, remembering, her voice catching, eyes on the door' }],
    },
    {
      namn: 'maya-4', plats: KOJ_NATT,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'looking back into the webcam, tears on her cheeks, the laptop light on her face' }],
      repliker: [{ vem: 'MAYA', fil: 's06-05', satt: 'tender and tearful, a little smile through the tears' },
        { vem: 'MAYA', fil: 's06-06', satt: 'a quiet whisper, eyes wide, the smile fading' }],
      paus: 0.5,
    },
    {
      namn: 'maya-5', plats: KOJ_NATT,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'getting up from the bunk, wiping her eyes, glancing toward the dark cabin door' }],
      repliker: [{ vem: 'MAYA', fil: 's06-07', satt: 'shaky, trying to be brave, breathing fast, half to herself' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 7 – CAM 4 AIRLOCK: övervakningskameran, Ruth kommer för sent till slussen
  'sluss': [
    {
      namn: 'sluss-1', plats: LUFTSLUSS + ', a small old golden key lying on the floor right by the open hatch, catching the red light',
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'rushing into the corridor in a grey t-shirt, one hand reaching out toward the open hatch, the other slamming the intercom button, her face pale with fear' }],
      repliker: [{ vem: 'RUTH', fil: 's07-00', satt: 'shouting, desperate and commanding, her voice breaking at the end' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 8 – WE TRIED TO TURN IT OFF: nödljus, sändningen går fast allt är avstängt, Mayas konto skriver
  'stang': [
    {
      namn: 'stang-1', plats: NODLJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring at the laptop in the red light, pale, pulling his headset off one ear' }],
      repliker: [{ vem: 'TYZ', fil: 's08-00', satt: 'confused and scared, his voice rising' }],
    },
    {
      namn: 'stang-2', plats: NODLJUS,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'next to the open wall panel holding a pulled cable in his fist, sweating, glasses askew' }],
      repliker: [{ vem: 'JUN', fil: 's08-01', satt: 'tense and fast, out of breath, shaking the cable' }],
    },
    {
      namn: 'stang-3', plats: NODLJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'slowly looking up from the laptop straight into the webcam, face drained of colour' }],
      repliker: [{ vem: 'TYZ', fil: 's08-02', satt: 'a frightened whisper' }],
    },
    {
      namn: 'stang-4', plats: NODLJUS,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'staring at the laptop, the cold glow reflected in his glasses, frozen' }],
      repliker: [{ vem: 'JUN', fil: 's08-03', satt: 'flat and numb, very quietly' }],
    },
    {
      namn: 'stang-5', plats: NODLJUS,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'floating by the wall hugging himself, haunted eyes with dark circles, red light on his glasses' }],
      repliker: [{ vem: 'THEO', fil: 's08-04', satt: 'slow and haunted, shaking his head, his voice breaking' }],
    },
    {
      namn: 'stang-6', plats: NODLJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'lunging toward the laptop to slam it shut, panicked, eyes wide' }],
      repliker: [{ vem: 'TYZ', fil: 's08-05', satt: 'urgent and panicking, begging' }],
    },
    {
      namn: 'stang-7', plats: NODLJUS,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'staring at the laptop screen, tears in his eyes behind his glasses, a broken little smile' }],
      repliker: [{ vem: 'JUN', fil: 's08-06', satt: 'quiet and heartbroken, a tearful little laugh' }],
    },
    {
      namn: 'stang-8', plats: NODLJUS,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'pointing past the camera at a monitor off-screen, eyes wide, frozen in disbelief' }],
      repliker: [{ vem: 'THEO', fil: 's08-07', satt: 'terrified disbelief, his voice shaking, turning his head to call to someone' }],
    },
    {
      namn: 'stang-9', plats: NODLJUS,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'turning his face away from the screen, eyes squeezed shut, one hand raised to block the view' }],
      repliker: [{ vem: 'JUN', fil: 's08-08', satt: 'panicked, almost crying, eyes squeezed shut' }],
    },
    {
      namn: 'stang-10', plats: NODLJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'floating into the middle of the red-lit cabin, one hand raised, commanding, sweat on her forehead' }],
      repliker: [{ vem: 'RUTH', fil: 's08-09', satt: 'firm and calm on the surface, commanding, pointing two fingers at her own eyes' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 9 – THEO'S THEORY: Theo ensam i radiorummet på natten (bursten, chatten mellan tagningarna)
  'teori': [
    {
      namn: 'teori-1', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'sitting at the radio receivers, haggard and unshaven, dark circles under his eyes, leaning toward the desk microphone' }],
      repliker: [{ vem: 'THEO', fil: 's09-00', satt: 'quiet and serious, for the record' },
        { vem: 'THEO', fil: 's09-01', satt: 'awed and fearful, glancing out of the porthole at Jupiter' }],
    },
    {
      namn: 'teori-2', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'at the radio receivers, a bitter crooked smile, looking into the camera' }],
      repliker: [{ vem: 'THEO', fil: 's09-02', satt: 'bitter and dry, a joyless little laugh' }],
    },
    {
      namn: 'teori-3', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'tapping a pencil on the desk in a slow rhythm, eyes on a glowing dial, slowly realising something' }],
      repliker: [{ vem: 'THEO', fil: 's09-03', satt: 'eager at first, then slowing down, horrified as he understands' }],
    },
    {
      namn: 'teori-4', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'his palm pressed flat against the cold metal wall beside the desk, staring at it' }],
      repliker: [{ vem: 'THEO', fil: 's09-04', satt: 'quiet and tense' },
        { vem: 'THEO', fil: 's09-05', satt: 'a shiver in his voice, almost a whisper' }],
    },
    {
      namn: 'teori-5', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'leaning close to the camera, deadly serious, eyes wide behind his round glasses' }],
      repliker: [{ vem: 'THEO', fil: 's09-06', satt: 'slow and grave' },
        { vem: 'THEO', fil: 's09-07', satt: 'urgent, gesturing at the camera' }],
      paus: 0.5,
    },
    {
      namn: 'teori-6', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'looking down at his hands on the desk, nodding slowly' }],
      repliker: [{ vem: 'THEO', fil: 's09-08', satt: 'resigned, quietly agreeing' }],
    },
    {
      namn: 'teori-7', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'head bowed toward the radio receiver, eyes filling with tears, guilty' }],
      repliker: [{ vem: 'THEO', fil: 's09-09', satt: 'a guilty whisper' },
        { vem: 'THEO', fil: 's09-10', satt: 'tearful and ashamed, his voice cracking' }],
      paus: 0.6,
    },
    {
      namn: 'teori-8', plats: RADIO_NATT,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'slowly putting the big headphones over his ears, eyes glazed, a strange calm on his face' }],
      repliker: [{ vem: 'THEO', fil: 's09-11', satt: 'a dreamy, empty whisper' }],
      svans: 1.2,
    },
  ],
  // SEGMENT 16 – JUN'S PACKETS: Jun loggar vid den döda upplänken (s16-07 har spelarens namn i sig – ingen film)
  'paket': [
    {
      namn: 'paket-1', plats: UPLINK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'sitting at the uplink console, leaning toward the desk microphone, tired, glasses pushed up on his nose' }],
      repliker: [{ vem: 'JUN', fil: 's16-00', satt: 'flat and formal, tired' },
        { vem: 'JUN', fil: 's16-01', satt: 'tense, pointing at the breaker panel' }],
    },
    {
      namn: 'paket-2', plats: UPLINK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'staring at the flickering monitors, green light reflected in his glasses' }],
      repliker: [{ vem: 'JUN', fil: 's16-02', satt: 'stunned, reading off the monitor' },
        { vem: 'JUN', fil: 's16-03', satt: 'uneasy, quietly' }],
    },
    {
      namn: 'paket-3', plats: UPLINK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'typing on a keyboard, frowning, leaning closer and closer to a monitor' }],
      repliker: [{ vem: 'JUN', fil: 's16-04', satt: 'puzzled, frowning' },
        { vem: 'JUN', fil: 's16-05', satt: 'confused, a short disbelieving breath' },
        { vem: 'JUN', fil: 's16-06', satt: 'slow and stunned, almost to himself' }],
    },
    {
      namn: 'paket-4', plats: UPLINK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'looking straight into the camera, pale, deadly serious, gripping the edge of the desk' }],
      repliker: [{ vem: 'JUN', fil: 's16-08', satt: 'urgent and pleading, talking directly to the viewer' }],
    },
    {
      namn: 'paket-5', plats: UPLINK,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'turning his head toward the dark corridor behind him, confused' }],
      repliker: [{ vem: 'JUN', fil: 's16-09', satt: 'confused, then worried' }],
    },
    {
      namn: 'paket-6', plats: UPLINK_LARM,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'standing up from the console in the sweeping red alarm light, looking back at the camera, scared' }],
      repliker: [{ vem: 'JUN', fil: 's16-10', satt: 'hurried and scared, a last urgent warning' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 10 – COMMANDER'S FINAL LOG: Ruth i cockpit, Tyler utanför bild
  'sista': [
    {
      namn: 'sista-1', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the cockpit console, leaning toward the desk microphone, exhausted, red-rimmed eyes, her flight suit open at the collar' }],
      repliker: [{ vem: 'RUTH', fil: 's10-00', satt: 'formal and exhausted, holding herself together' }],
    },
    {
      namn: 'sista-2', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'glancing to the side at someone off-screen, a tired, tender look' }],
      repliker: [{ vem: 'RUTH', fil: 's10-01', satt: 'soft and sad, almost a small smile' }],
    },
    {
      namn: 'sista-3', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'holding a crumpled note in one hand, frowning at it, then looking up' }],
      repliker: [{ vem: 'RUTH', fil: 's10-02', satt: 'puzzled and tired' },
        { vem: 'RUTH', fil: 's10-03', satt: 'quiet and sincere, looking up into the camera, guilty' }],
      paus: 0.6,
    },
    {
      namn: 'sista-4', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'reaching up to flip switches on the console, determined, amber light on her face' }],
      repliker: [{ vem: 'RUTH', fil: 's10-04', satt: 'firm and determined' }],
    },
    {
      namn: 'sista-5', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'leaning close to the camera, grave and still' }],
      repliker: [{ vem: 'RUTH', fil: 's10-05', satt: 'slow and grave, a warning' },
        { vem: 'RUTH', fil: 's10-06', satt: 'quiet and deliberate, like telling a secret' }],
    },
    {
      namn: 'sista-6', plats: SISTA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'sitting up straight, chin raised, tired and proud, one hand on the microphone' }],
      repliker: [{ vem: 'RUTH', fil: 's10-07', satt: 'formal and steady, a final goodbye' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 17 – EUROPA: Ruth och Tyler i cockpit, ljusen i isen (knackningarna mellan europa-11 och europa-12)
  'europa': [
    {
      namn: 'europa-1', plats: EUROPA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the cockpit console with the desk microphone, calm and professional, pale blue light on her face' }],
      repliker: [{ vem: 'RUTH', fil: 's17-00', satt: 'calm and formal' }],
    },
    {
      namn: 'europa-2', plats: EUROPA,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'leaning toward the windshield, pointing out at the ice, his headset on' }],
      repliker: [{ vem: 'TYZ', fil: 's17-01', satt: 'urgent and scared, pointing' }],
    },
    {
      namn: 'europa-3', plats: EUROPA,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'staring out the windshield, her face hardening' }],
      repliker: [{ vem: 'RUTH', fil: 's17-02', satt: 'quiet and grim' }],
      svans: 1.0,
    },
    {
      namn: 'europa-4', plats: EUROPA_LJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring out at the glowing ice, golden light on his face, eyes wide' }],
      repliker: [{ vem: 'TYZ', fil: 's17-03', satt: 'confused and frightened, his voice rising' }],
    },
    {
      namn: 'europa-5', plats: EUROPA_LJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'staring out at the glowing ice, insisting, but her hands tremble on the console' }],
      repliker: [{ vem: 'RUTH', fil: 's17-04', satt: 'firm but unconvincing, trying to calm him' }],
    },
    {
      namn: 'europa-6', plats: EUROPA_LJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'looking over his shoulder toward the dark cabin behind him, listening, terrified' }],
      repliker: [{ vem: 'TYZ', fil: 's17-05', satt: 'frightened and breathless' }],
    },
    {
      namn: 'europa-7', plats: EUROPA_LJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'staring at the thousands of lights in the ice, tears on her cheeks, a horrified calm' }],
      repliker: [{ vem: 'RUTH', fil: 's17-06', satt: 'slow and quiet, a horrified realisation' }],
    },
    {
      namn: 'europa-8', plats: EUROPA_LJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'his face close to the windshield glass, golden lights reflected in his eyes' }],
      repliker: [{ vem: 'TYZ', fil: 's17-07', satt: 'a horrified whisper' }],
    },
    {
      namn: 'europa-9', plats: EUROPA_LJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'turning to someone off-screen beside her, commanding but gentle' }],
      repliker: [{ vem: 'RUTH', fil: 's17-08', satt: 'firm and protective, quick' }],
    },
    {
      namn: 'europa-10', plats: EUROPA_LJUS,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'pulling his gaming headset over his ears, the cable hanging loose and unplugged, scared eyes' }],
      repliker: [{ vem: 'TYZ', fil: 's17-09', satt: 'small and scared' }],
      svans: 0.8,
    },
    {
      namn: 'europa-11', plats: EUROPA_LJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'turning back to the desk microphone, a tired brave half smile' }],
      repliker: [{ vem: 'RUTH', fil: 's17-10', satt: 'quiet and calm, resigned' }],
      svans: 0.8,
    },
    {
      namn: 'europa-12', plats: EUROPA_LJUS,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the desk microphone, flinching at a sound behind her, eyes wet, holding her chin up' }],
      repliker: [{ vem: 'RUTH', fil: 's17-11', satt: 'steady and formal, her voice trembling at the end' }],
      svans: 1.0,
    },
  ],
  // SEGMENT 11 – TYZ: Tyler ensam vid datorn, Ruth sitter orörlig utanför bild (s11-06, s11-09 har spelarens namn – ingen film)
  'tyler': [
    {
      namn: 'tyler-1', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'very close to the webcam, exhausted and pale, his headset on with the unplugged cable dangling, glancing to the side' }],
      repliker: [{ vem: 'TYZ', fil: 's11-00', satt: 'a tired whisper' },
        { vem: 'TYZ', fil: 's11-01', satt: 'whispering, glancing nervously to the side' }],
    },
    {
      namn: 'tyler-2', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'whispering close to the webcam, eyes flicking to something off-screen beside him, sweat on his skin' }],
      repliker: [{ vem: 'TYZ', fil: 's11-02', satt: 'a scared whisper, eyes darting to the side' }],
    },
    {
      namn: 'tyler-3', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'pressing the headset to his ears with both hands, eyes half closed' }],
      repliker: [{ vem: 'TYZ', fil: 's11-03', satt: 'calm and fragile, almost peaceful' }],
    },
    {
      namn: 'tyler-4', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring into the camera with hollow eyes, trembling, dark shadows under his eyes' }],
      repliker: [{ vem: 'TYZ', fil: 's11-04', satt: 'flat and hollow, then fear creeping into his voice' }],
    },
    {
      namn: 'tyler-5', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'tears running down his cheeks, leaning close to the webcam' }],
      repliker: [{ vem: 'TYZ', fil: 's11-05', satt: 'crying softly, begging' }],
    },
    {
      namn: 'tyler-6', plats: TYZ_NATT,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'staring at the laptop screen in shock, so close that the glow turns his face white' }],
      repliker: [{ vem: 'TYZ', fil: 's11-07', satt: 'stunned and confused' },
        { vem: 'TYZ', fil: 's11-08', satt: 'urgent, searching the screen' }],
      svans: 0.8,
    },
  ],
  // SEGMENT 18 – KESTREL GROUND: marken hörs ur högtalaren i Halcyons frostiga cockpit, Ruth (och Theo) svarar lugnt
  'kestrel': [
    {
      namn: 'kestrel-1', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'sitting alone at the frosted console, perfectly still, pale grey skin, frost on her short hair and eyelashes, eyes open and calm' }],
      repliker: [{ vem: 'MC', fil: 's18-00', satt: '' },
        { vem: 'KESTREL', fil: 's18-01', satt: '' }],
      lyssnar: 'Ruth never speaks: her mouth stays closed the whole time, she slowly raises her eyes toward the radio speaker',
    },
    {
      namn: 'kestrel-2', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'leaning toward the microphone on the frosted console, pale grey skin, frost on her short hair, eerily calm' }],
      repliker: [{ vem: 'MC', fil: 's18-02', satt: '' },
        { vem: 'RUTH', fil: 's18-03', satt: 'calm and clear, strangely gentle' }],
    },
    {
      namn: 'kestrel-3', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the microphone on the frosted console, pale grey skin, a faint smile that does not reach her eyes' }],
      repliker: [{ vem: 'MC', fil: 's18-04', satt: '' },
        { vem: 'RUTH', fil: 's18-05', satt: 'warm and calm, an empty smile' }],
    },
    {
      namn: 'kestrel-4', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the microphone on the frosted console, pale grey skin, a serene empty smile, frost glittering on her eyelashes' }],
      repliker: [{ vem: 'MC', fil: 's18-06', satt: '' },
        { vem: 'RUTH', fil: 's18-07', satt: 'peaceful and soft, serene' }],
      paus: 0.8,
    },
    {
      namn: 'kestrel-5', plats: HEMKOMST,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'floating behind the frosted console, pale grey skin, frost in his ginger beard and on his round glasses, a calm empty smile' }],
      repliker: [{ vem: 'THEO', fil: 's18-08', satt: 'soft and dreamy, eerily calm' }],
    },
    {
      namn: 'kestrel-6', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'at the frosted console, pale grey skin, looking straight into the camera with calm empty eyes' }],
      repliker: [{ vem: 'MC', fil: 's18-09', satt: '' },
        { vem: 'RUTH', fil: 's18-10', satt: 'slow and serene, looking straight into the camera' }],
      paus: 0.8, svans: 1.2,
    },
    {
      namn: 'kestrel-7', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'sitting perfectly still at the frosted console, pale grey skin, head tilted toward the radio speaker' }],
      repliker: [{ vem: 'KESTREL', fil: 's18-11', satt: '' },
        { vem: 'MC', fil: 's18-12', satt: '' },
        { vem: 'KESTREL', fil: 's18-13', satt: '' }],
      lyssnar: 'Ruth never speaks: her mouth stays closed the whole time, she slowly smiles at the radio speaker',
    },
    {
      namn: 'kestrel-8', plats: HEMKOMST,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'raising one frosted hand toward the camera with her knuckles forward, pale grey skin, a calm empty smile' }],
      repliker: [{ vem: 'MC', fil: 's18-14', satt: '' }],
      lyssnar: 'Ruth never speaks: her mouth stays closed, she softly knocks her knuckles against the camera lens',
      svans: 1.5,
    },
  ],
  // SEGMENT 12 – UNDATED: tomt skepp vid Jupiter, viskrösten ur högtalarna medan besättningen tittar tyst; sist Ruths dolda inspelning
  // (s12-06 har spelarens namn i sig – ingen film)
  'dorrar': [
    {
      namn: 'dorrar-1', plats: TOM,
      folk: [{ vem: 'TYZ', sida: 'mitt', pose: 'sitting motionless in the empty frosted cabin, pale grey skin, frost on his hoodie and hair, headset on, staring straight into the camera with calm empty eyes' }],
      repliker: [{ vem: 'HALCYON', fil: 's12-00', satt: '' },
        { vem: 'HALCYON', fil: 's12-01', satt: '' }],
      lyssnar: 'Tyler never speaks: his mouth stays closed the whole time, he only blinks slowly',
    },
    {
      namn: 'dorrar-2', plats: TOM_SLUSS + ', a small old golden key frozen to the frosty floor below the hatch',
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'floating outside the round hatch window, seen through the frosted glass, pale grey skin, no spacesuit, her ponytail drifting, a sweet faint smile' }],
      repliker: [{ vem: 'HALCYON', fil: 's12-02', satt: '' },
        { vem: 'HALCYON', fil: 's12-03', satt: '' }],
      lyssnar: 'Maya never speaks: her mouth stays closed the whole time, she tilts her head and waves slowly',
    },
    {
      namn: 'dorrar-3', plats: TOM,
      folk: [{ vem: 'JUN', sida: 'mitt', pose: 'sitting at a dead console in the frosted cabin, pale grey skin, frost on his glasses, perfectly still, eyes open' }],
      repliker: [{ vem: 'HALCYON', fil: 's12-04', satt: '' },
        { vem: 'HALCYON', fil: 's12-05', satt: '' }],
      lyssnar: 'Jun never speaks: his mouth stays closed the whole time, he slowly turns his eyes to the camera',
    },
    {
      namn: 'dorrar-4', plats: TOM,
      folk: [{ vem: 'THEO', sida: 'mitt', pose: 'his palm flat on the frosted metal hull wall, head tilted as if listening, pale grey skin, frost in his ginger beard' }],
      repliker: [{ vem: 'HALCYON', fil: 's12-07', satt: '' }],
      lyssnar: 'Theo never speaks: his mouth stays closed the whole time, he slowly knocks on the wall with his knuckles',
      svans: 1.0,
    },
    {
      namn: 'dorrar-5', plats: LOGG,
      folk: [{ vem: 'RUTH', sida: 'mitt', pose: 'leaning close to the desk microphone, urgent, tired fierce eyes, alive and warm-skinned' }],
      repliker: [{ vem: 'RUTH', fil: 's12-08', satt: 'urgent and low, holding the viewer\'s eyes' },
        { vem: 'RUTH', fil: 's12-09', satt: 'firm and pleading, a warning' }],
    },
    {
      namn: 'dorrar-6', plats: TOM,
      folk: [{ vem: 'MAYA', sida: 'mitt', pose: 'floating close to the webcam in the frosted cabin, pale grey skin, frost on her eyelashes, smiling sweetly into the camera' }],
      repliker: [{ vem: 'HALCYON', fil: 's12-10', satt: '' }],
      lyssnar: 'Maya never speaks: her mouth stays closed the whole time, her smile slowly widens',
      svans: 1.5,
    },
  ],
};

const DELAD = 'dramatic anime confrontation split screen: the frame is cut diagonally in two by a jagged glowing white-yellow lightning line from the top to the bottom';
function stillText(tg) {
  if (tg.delad) { const [a, b] = tg.folk; return `${STILNU}. ${DELAD}. Left half: extreme close-up of ${FIGURER[a.vem]}, ${a.pose}, facing right toward the line, intense red and orange glow and sparks behind her. Right half: extreme close-up of ${FIGURER[b.vem]}, ${b.pose}, facing left toward the line, cold blue glow and crackling electricity behind him. Both faces large and clearly visible, mouths closed`; }
  const folk = tg.folk.map((f) => `${SIDA[f.sida]}, ${FIGURER[f.vem]}, ${f.pose}`).join('; ');
  if (tg.folk.length === 1) return `${STILNU}. ${FIGURER[tg.folk[0].vem]}, ${tg.folk[0].pose}, in ${tg.plats}. ${tg.narbild ? 'Close-up portrait, the face fills most of the tall vertical frame' : 'Medium close-up'}, face clearly visible, mouth closed, eyes open`;
  return `${STILNU}. A medium shot of exactly ${tg.folk.length} people in ${tg.plats}: ${folk}. They are turned toward each other in three-quarter view, all faces clearly visible and the same size, mouths closed, eyes open`;
}

// Repliken står aldrig ordagrant i prompten: då ritar LTX den som text i bilden (pratbubblor i start-2/kryss-6,
// undertexter i kryss-4 även med «no subtitles», Carl 12-08). Ljudet styr läpparna; prompten säger bara hur länge.
const ord = (fil) => { const n = TEXT[fil].split(/\s+/).length; return n <= 4 ? 'a few short words' : n <= 10 ? 'one short sentence' : 'a couple of sentences'; };
function videoText(tg) {
  // --stum: munnen stängd hela tagningen, LatentSync ritar sedan munnen efter rösten (Carl 12-09: «rör sig inte munnen i synk»)
  if (stum && tg.lyssnar !== SKRAMD) { const v = tg.folk[0].vem, stam = tg.repliker.map((x) => x.satt).filter(Boolean).join('; ').replace(/(voice|says?|saying|speaks?|speaking|shoutw*|whisperw*|answers?)/gi, '').replace(/s+,/g, ',').trim();
    return `${STILNU}. ${tg.plats}. ${tg.folk.map((f) => KORT[f.vem]).join('. ')}. ${NAMN[v]} keeps the lips closed and relaxed the whole time, mouth shut, breathing through the nose${stam ? `; the face and eyes show the mood: ${stam}` : ''}.${tg.lyssnar ? ' ' + tg.lyssnar + '.' : ''} Natural blinking, small head and body movements. Static camera.`; }
  if (stum) return `${STILNU}. ${tg.plats}. ${tg.folk.map((f) => KORT[f.vem]).join('. ')}. ${NAMN[tg.folk[0].vem]} stares in silent terror, lips closed and relaxed, mouth shut the whole time, breathing fast through the nose. His face shows real fear: wide wet eyes, raised eyebrows, trembling chin, sweat on his skin. Natural blinking, small trembling head movements. Static camera.`;
  if (tg.delad) { const [a, b] = tg.folk; const [r1, r2] = tg.repliker;
    return `${STILNU}. ${DELAD}, the lightning flickers and crackles. Left half: extreme close-up of ${KORT[a.vem]} in red light. Right half: extreme close-up of ${KORT[b.vem]} in blue light. First ${NAMN[r1.vem]}, on the left, speaks ${r1.satt}. Then ${NAMN[r2.vem]}, on the right, answers ${r2.satt}. Only the person who is speaking moves their lips, in sync with every word; the other glares back silently with mouth closed. Their hair and the sparks move in the glow. Static camera.`; }
  const vem = tg.folk.map((f) => `${tg.folk.length > 1 ? SIDA[f.sida].replace(/^on/, 'On') + ' is ' : ''}${KORT[f.vem]}`).join('. ');
  const fler = tg.folk.length > 1, sida = (v) => SIDA[tg.folk.find((f) => f.vem === v).sida];
  const talare = (v) => fler ? `the ${KON[v]} ${sida(v)}, ${NAMN[v]},` : NAMN[v];
  const tyst = (v) => fler ? ` While ${NAMN[v]} talks, ${tg.folk.filter((f) => f.vem !== v).map((f) => `the ${KON[f.vem]} ${SIDA[f.sida]}`).join(' and ')} keeps the mouth completely shut.` : '';
  const syns = tg.folk.map((f) => NAMN[f.vem]).join(' and ');
  const rep = tg.repliker.map((r, i) => `${i === 0 ? 'First' : i === tg.repliker.length - 1 ? 'Finally' : 'Then'} ` + (ROST[r.vem]
    ? `${ROST[r.vem]}, ${ord(r.fil)}; ${syns} only listens, mouth completely shut.`
    : `${talare(r.vem)} speaks ${r.satt}, ${ord(r.fil)}.${tyst(r.vem)}`)).join(' ');
  const lyssn = fler ? ' Only the person who is speaking moves their lips, in sync with every word; whoever is listening keeps their mouth closed and reacts with their eyes and face, and they look at each other.' : tg.repliker.some((r) => ROST[r.vem]) ? ` ${NAMN[tg.folk[0].vem]} moves the lips only while speaking, in sync with every word, and keeps the mouth shut while the voice speaks.` : ' Lips and jaw move clearly in sync with every word.';
  return `${STILNU}. ${tg.plats}. ${vem}. ${rep}${lyssn}${tg.lyssnar ? ' ' + tg.lyssnar + '.' : ''} Natural blinking, small head and body movements. Static camera.`;
}

// ljudet: replikerna efter varandra med kort paus
function tidslinje(tg) {
  let t = tg.fore ?? 0.3; const p = tg.paus ?? 0.35;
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
  // svans: sekunder efter sista repliken (reaktion); staende: 576×1024 till reklamfilmen (Carl 12-08)
  const slut = tl.at(-1).till + (tg.svans ?? 0.6), bilder = Math.round((slut * 24) / 8) * 8 + 1, sek = (bilder - 1) / 24;
  const [w, h] = tg.staende ? [H, W] : [W, H];
  if (!bara || bara === 'bild') await ritaBild(tg.namn, stillText(tg), seed, w, h);
  if (!bara || bara === 'video') {
    const wav = 'jupiter-prata-' + tg.namn + '.wav';
    mix(tl, 'v', path.join(INPUT, wav), sek);
    // realistiskt: rösten jämnstark och stark, annars rör munnen sig knappt (Carl 12-08: «följer inte det han säger»)
    if (stum) {
      const SL = path.join(UT, 'synk-ljud'), bas = tg.namn.replace(/^real-stum-/, 'real-'); fs.mkdirSync(SL, { recursive: true });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(INPUT, wav), '-af', 'dynaudnorm=f=150:g=5:p=0.95,alimiter=limit=0.95', '-ar', '48000', '-ac', '2', path.join(SL, bas + '-alla.wav')]);
      const egna = tl.filter((x) => x.vem === tg.folk[0].vem && !ROST[x.vem]);
      if (egna.length) { mix(egna, 'v', path.join(SL, 'tmp.wav'), sek); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(SL, 'tmp.wav'), '-af', 'dynaudnorm=f=150:g=5:p=0.95', '-ar', '16000', '-ac', '1', path.join(SL, bas + '.wav')]); fs.rmSync(path.join(SL, 'tmp.wav')); }
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', sek.toFixed(3), path.join(INPUT, wav)]);
    }
    else if (real) { const tmp = path.join(INPUT, 'tmp-' + wav); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(INPUT, wav), '-af', 'dynaudnorm=f=150:g=5:p=0.95,volume=1.5,alimiter=limit=0.95', '-ar', '48000', '-ac', '2', tmp]); fs.renameSync(tmp, path.join(INPUT, wav)); }
    console.log(videoText(tg));
    if (ltx25) await animera25(tg.namn, videoText(tg), path.join(UT, tg.namn + '.png'), path.join(INPUT, wav), bilder, seed, w, h, path.join(UT, tg.namn + '-bilder'));
    else await animera(tg.namn, videoText(tg), wav, bilder, seed, w, h);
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
const bara = val('--bara'), bara1 = val('--tagning'), seed = +(val('--seed') || 2011), om = arg.includes('--om');
const valda = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').startsWith('--'));
const scener = valda.length ? valda : Object.keys(SCENER);
// --ltx25: video med LTX-2.5 (tools/film/ltx25.mjs, ComfyUI på 8189) i stället för LTX-2; filerna heter real25-<namn>
const ltx25 = arg.includes('--ltx25');
const real = arg.includes('--real') || arg.includes('--stum'), stum = arg.includes('--stum'); if (real) STILNU = REAL;
// --stum: samma stillbild som real-<namn>, filerna heter real-stum-<namn>; --ltx25 utan --real: anime, filerna a25-<namn>
const pre = ltx25 ? (real ? 'real25-' : 'a25-') : stum ? 'real-stum-' : real ? 'real-' : '';
const bas = real ? 'real-' : '';
const tagningar = scener.flatMap((sc) => SCENER[sc]).filter((tg) => !bara1 || bara1.split(',').includes(tg.namn))
  .map((tg) => ({ ...tg, namn: pre + tg.namn }));
if (stum || ltx25) for (const tg of tagningar) { const fran = path.join(UT, tg.namn.replace(pre, bas) + '.png'), till = path.join(UT, tg.namn + '.png'); if (!fs.existsSync(till) && fs.existsSync(fran)) fs.copyFileSync(fran, till);
  const inn = path.join(INPUT, 'jupiter-prata-' + tg.namn + '.png'); if (fs.existsSync(till)) fs.copyFileSync(till, inn); }
// Först alla stillbilder, sedan bildmodellen ur minnet, sedan videon. Annars ligger Z-Image och LTX-2 i RAM samtidigt
// (≈ 40 GB) och datorn börjar swappa (12-07: LTX-2 laddade i 50 min utan att räkna).
// --tider: film/del/tider.json åt spelet – för varje replik (sNN-MM) vilken tagning den ligger i och när den hörs
if (arg.includes('--lista')) {
  const ut = scener.flatMap((sc) => SCENER[sc]).filter((tg) => !tg.namn.startsWith('reklam')).map((tg) => ({ namn: tg.namn,
    grupp: tg.delad || tg.folk.length > 1 ? 'flera' : tg.repliker.some((x) => x.vem === tg.folk[0].vem && !ROST[x.vem]) ? 'synk' : 'rost' }));
  console.log(JSON.stringify(ut)); process.exit(0);
}
if (arg.includes('--tider')) {
  const tider = {};
  for (const delar of Object.values(DELAR)) for (const sc of delar) for (const tg of SCENER[sc]) {
    if (!fs.existsSync(path.join(ROOT, 'film', 'del', tg.namn + '.mp4'))) continue;
    const tl = tidslinje(tg), slut = tl.at(-1).till + 0.6;
    tl.forEach((r, i) => { tider[r.fil] = { film: tg.namn, fran: +r.fran.toFixed(2), till: +r.till.toFixed(2), forst: i === 0, sist: i === tl.length - 1, slut: +slut.toFixed(2) }; });
  }
  fs.mkdirSync(path.join(ROOT, 'film', 'del'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'film', 'del', 'tider.json'), JSON.stringify(tider, null, 1));
  console.log('film/del/tider.json:', Object.keys(tider).length, 'repliker'); process.exit(0);
}
// --bara stilla: reserv till spelet – startbilden med långsam inzoomning och replikerna (radioljud) → film/del/<namn>.mp4.
// LTX-filmen skriver över den när tagningen är klar (12-08: segment 1–3 ska ut i dag även om videon inte hinner).
if (bara === 'stilla') {
  const SU = path.join(ROOT, 'tools', 'out', 'stilla'); fs.mkdirSync(SU, { recursive: true });
  for (const tg of tagningar) {
    if (!om && fs.existsSync(path.join(UT, tg.namn + '-ra.mp4'))) { console.log(tg.namn, 'har riktig film'); continue; }
    const tl = tidslinje(tg), slut = tl.at(-1).till + 0.6, n = Math.round(slut * 24);
    const vr = path.join(SU, tg.namn + '-vr.wav'); mix(tl, 'vr', vr, slut);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-i', path.join(UT, tg.namn + '.png'), '-i', vr,
      '-vf', `scale=2048:1152,zoompan=z='1+0.06*on/${n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${n}:s=1024x576:fps=24`,
      '-frames:v', String(n), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-c:a', 'aac', '-b:a', '128k', path.join(SU, tg.namn + '-ra.mp4')]);
    execFileSync('node', [path.join(ROOT, 'tools', 'film', 'brus.mjs'), '--mapp', 'stilla', '--spel', tg.namn], { stdio: 'inherit' });
  }
  process.exit(0);
}
const frigor = () => Promise.all([fetch('http://127.0.0.1:8188/free', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {}), ltx25 ? Promise.resolve() : frigor25()]);
for (const steg of bara ? [bara] : ['bild', 'video']) {
  if (steg === 'video') { await frigor(); await new Promise((r) => setTimeout(r, 5000)); }
  for (const tg of tagningar) {
    // en tagning som redan är klar hoppas över (minnesvakten kan ha stoppat körningen halvvägs); --om gör om den
    if (steg === 'video' && !om && fs.existsSync(path.join(UT, tg.namn + '-ra.mp4'))) { console.log(tg.namn, 'finns redan'); continue; }
    if (steg === 'bild' && !om && fs.existsSync(path.join(UT, tg.namn + '.png'))) { console.log(tg.namn, 'bild finns redan'); continue; }
    const t0 = Date.now(); await tagning(tg, steg, seed); console.log(tg.namn, steg, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    // klar tagning → spelets version med brus direkt (film/del/<namn>.mp4)
    if (steg === 'video' && !real && !ltx25) execFileSync('node', [path.join(ROOT, 'tools', 'film', 'brus.mjs'), '--mapp', 'prata', '--spel', tg.namn], { stdio: 'inherit' });
    // töm ComfyUI mellan tagningarna: förra tagningens bilder och modellerna ligger annars kvar i RAM (12-08: vakten stoppade vid 2 GB)
    if (steg === 'video') { await frigor().catch(() => {}); await new Promise((r) => setTimeout(r, 3000)); }
  }
}
if (bara !== 'bild') for (const sc of scener) klipp(sc, SCENER[sc]);
