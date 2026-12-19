// Andra genomspelningen (rapporten 19 dec, s4): efter START OVER vet hollow_hour spelarens namn från början, och tråden
// minns förra slutet. main.js lägger in raderna i segmentens chatt och överst i tråden när S.runs > 0.
const tx = (s) => s;   // markerar texter för tools/i18n-nycklar.mjs; översätts med t() när de visas

const CHATT = [tx('hi {handle}. again.'), tx('{handle} came back. they always come back.'), tx('you already know what happens next, {handle}.'),
  tx('this part was your favourite last time.'), tx("don't skip this one, {handle}."), tx('we kept your seat warm, {handle}.')];
export const chatt = (segId) => CHATT[(segId * 5) % CHATT.length];

const MINNE = {
  mirror: ['hollow_hour', tx('you mirrored it last time. thank you. there are so many of us now.')],
  purge: ['hollow_hour', tx('you purged it last time. it came back anyway. it always comes back.')],
};
// inläggen överst i tråden vid andra (och senare) genomspelningen; slut = förra slutet (mirror|purge) eller null
export function poster(slut) {
  return [['hollow_hour', tx('welcome back, {handle}. you know how this ends.')], ...(MINNE[slut] ? [MINNE[slut]] : []),
    ['orbitalgrief', tx('Wait. Why does the file look different this time? The timestamps moved.')]];
}
