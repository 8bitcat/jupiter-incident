// Nattens signal (rapporten 19 dec, s1): ett litet avkodningspussel per dygn, med samma pusseltyper som filen och nya
// värden efter datumet. Löser man det kommer ett nattinlägg från forumet. Dygnet byts kl. 03:14 (spelets klockslag), och
// då kommer också notisen (js/notiser.js). Ett skäl att öppna appen dag 2 och 3, även för den som har spelat klart.
// Ingen server: pusslet och inlägget räknas fram ur datumet, och samma dag ger samma signal för alla.
const SKIFTE = (3 * 60 + 14) * 60000;   // dygnet börjar 03:14 lokal tid
const pad = (n) => String(n).padStart(2, '0');
const tx = (s) => s;   // markerar texter för tools/i18n-nycklar.mjs; översätts med t() när de visas

// dygnets nyckel, «2026-12-20»: före 03:14 räknas det fortfarande som gårdagen
export function dag(nu = Date.now()) {
  const d = new Date(nu - SKIFTE);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// nästa 03:14 (för notisen)
export function nasta(nu = Date.now()) {
  const d = new Date(nu); d.setHours(3, 14, 0, 0);
  if (d.getTime() <= nu) d.setDate(d.getDate() + 1);
  return d.getTime();
}
const nummer = (dagen) => Math.round((Date.parse(dagen + 'T12:00:00Z') - Date.parse('2026-12-01T12:00:00Z')) / 86400000);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

const ORD = [
  ['COLD', ['COLD', 'CORD', 'COLT', 'COLA']], ['AWAKE', ['AWAKE', 'AWARE', 'AWOKE', 'AWAY']], ['STAY', ['STAY', 'STAR', 'SWAY', 'STEP']],
  ['OPEN', ['OPEN', 'OVEN', 'OMEN', 'OPAL']], ['LATE', ['LATE', 'LAKE', 'LANE', 'LACE']], ['NIGHT', ['NIGHT', 'NINTH', 'MIGHT', 'EIGHT']],
  ['WAIT', ['WAIT', 'WAIF', 'WHAT', 'WRIT']],
];
// en pusseltyp per dygn i tur och ordning (nyckeln i segment 18 är inte med), värdena efter datumet
const TYPER = ['tune', 'knock', 'photo', 'spectro', 'motion', 'order', 'stamps', 'hatch', 'breakers', 'burn'];
export function pussel(dagen = dag()) {
  const n = nummer(dagen), r = rng(n * 7919 + 13), seed = 100 + (n % 997);
  const typ = TYPER[((n % TYPER.length) + TYPER.length) % TYPER.length];
  switch (typ) {
    case 'tune': return { type: 'tune', f: 0.2 + r() * 0.6, p: 0.1 + r() * 0.8, tol: 0.07 };
    case 'knock': { const g = () => 1 + Math.floor(r() * 3); return { type: 'knock', rounds: [[g(), g()], [g(), g(), g()]] }; }
    case 'photo': return { type: 'photo', n: 3, seed };
    case 'spectro': { const [word, options] = ORD[n % ORD.length]; return { type: 'spectro', word, options }; }
    case 'motion': return { type: 'motion', need: 3, dur: 1.1, seed };
    case 'order': return { type: 'order', n: 5, seed };
    case 'stamps': return { type: 'stamps', from: 1 + (n % 3), k: 3, seed };
    case 'hatch': return { type: 'hatch', band: 0.15, hold: 5, seed };
    case 'breakers': return { type: 'breakers', n: 3, presses: 4, seed };
    default: return { type: 'burn', need: 3, seed };
  }
}

// inläggen som signalen ger, ett per dygn i tur och ordning ({handle} = spelarens namn)
const POSTER = [
  ['nullsector', tx('Caught something on 20.1 MHz at 03:14. Same carrier as the FDR. Nobody else on the board heard it.')],
  ['deadbeef', tx("Ran tonight's fragment through the decoder. It's a timestamp: MET 211d 03:14. That's after the stream went dark.")],
  ['gg_no_re', tx('is anyone else getting these at night or just me')],
  ['hollow_hour', tx('you came back. good. keep listening.')],
  ['sk8rgrl2011', tx("Tonight's packet had chat in it. Usernames I don't recognise. All typing the same word.")],
  ['astro_bex', tx('Kestrel says the Halcyon antenna was switched off after day 211. Then who is transmitting?')],
  ['speedrun_steve', tx("decoded tonight's in 40 seconds. the waveform had my handle in it")],
  ['hollow_hour', tx('{handle}. same time tomorrow.')],
  ['deadbeef', tx("Signal strength goes UP every night. It's not drifting away. It's getting closer.")],
  ['nullsector', tx("Counted the knocks in tonight's audio. Four. Then one. Then nothing until 03:14.")],
];
export const post = (dagen = dag()) => POSTER[((nummer(dagen) % POSTER.length) + POSTER.length) % POSTER.length];
