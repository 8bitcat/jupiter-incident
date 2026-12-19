// Bevistavlan (rapporten 19 dec, s5): under FILES kopplar spelaren ihop fakta ur filen – tider, dokument och personer.
// Två kort som hör ihop drar en röd tråd och ger en slutsats; alla fyra kopplingar öppnar det dolda dokumentet
// board_notes.txt. Korten kommer fram med segmenten (efter = segmentets id), så Lite har två kopplingar att göra.
const tx = (s) => s;   // markerar texter för tools/i18n-nycklar.mjs; översätts med t() när de visas

export const KORT = [
  { id: 'svar29', efter: 2, kalla: 'SEG 02 · kat_static', text: tx('hollow_hour replies 2.9 s after Tyler speaks') },
  { id: 'ljus27', efter: 2, kalla: 'SEG 02 · kat_static', text: tx('Earth to Jupiter: 27 light-minutes, one way') },
  { id: 'rost', efter: 1, kalla: 'crew_vote_results.csv', text: tx('write-in vote "listening" · account created 1970-01-01') },
  { id: 'konto', efter: 2, kalla: 'SEG 02 · kat_static', text: tx('no account called hollow_hour on Livewire, then or now') },
  { id: 'utsida', efter: 13, kalla: 'SEG 04 · kat_static', text: tx('the knocks hit the hull sensors first, from outside') },
  { id: 'insida', efter: 13, kalla: 'hull_strain_sensors.log', text: tx('00:00:00 · pattern 3,1 · source: INBOARD') },
  { id: 'koj', efter: 13, kalla: 'hull_strain_sensors.log', text: tx('23:58 · pattern 3,1 next to crew bunk 2 – TORRES') },
  { id: 'lucka', efter: 7, kalla: 'cam4_frame_index.txt', text: tx('03:14:02 · figures at hatch: 2') },
  { id: 'tittare', efter: 1, kalla: 'SEG 01', text: tx('3,880,112 viewers on launch day') },
  { id: 'vittnen', efter: 1, kalla: 'SEG 01 · TYZ', text: tx('"you are all witnesses"') },
];
// rätt kopplingar och slutsatsen som hamnar i board_notes.txt
export const PAR = [
  { id: 'narmare', kort: ['svar29', 'ljus27'], slutsats: tx('The reply was sent from much closer than Earth.') },
  { id: 'fore', kort: ['rost', 'konto'], slutsats: tx('Something without an account was there before the launch.') },
  { id: 'inne', kort: ['utsida', 'insida'], slutsats: tx('At midnight the knocking stopped coming from outside.') },
  { id: 'torres', kort: ['koj', 'lucka'], slutsats: tx('It went to Torres first. Then Torres went to the hatch.') },
];
export const parFor = (a, b) => PAR.find((p) => p.kort.includes(a) && p.kort.includes(b) && a !== b) || null;
// det dolda dokumentet (rader översätts med t() i openDoc)
export const DOLT = {
  id: 'board_notes', name: 'board_notes.txt',
  lines: [tx('BOARD NOTES · compiled by /deepsig/ · do not repost'), ...PAR.map((p) => '— ' + p.slutsats),
    tx('Five people launched. Something else was counted every time.'), tx('If you are reading this, it already knows your handle.')],
};
