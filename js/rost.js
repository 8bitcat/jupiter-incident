// Röstfilerna: en mp3 per replik i audio/v/, namngiven efter segment och replikens nummer bland segmentets repliker
// (s03-05.mp3). En replik med spelarens namn delas vid {handle}: s11-08-0.mp3, namnet (telefonens röst), s11-08-2.mp3 …
// Delar utan bokstäver ("...", "?") spelas inte in. tools/rost-fraser.mjs skriver samma lista åt tools/rost/gor.py.
// audio/vr = radioversionerna (tools/rost/radio.mjs, Carl 12-06); originalen ligger kvar i audio/v
export const ROSTER = 'audio/vr';
const pad = (n) => String(n).padStart(2, '0');
const harOrd = (s) => /[A-Za-zÅÄÖåäö]/.test(s);
export function voiceParts(segId, idx, text) {
  const bitar = String(text).split('{handle}'), bas = `${ROSTER}/s${pad(segId)}-${pad(idx)}`;
  if (bitar.length === 1) return [`${bas}.mp3`];
  return bitar.map((b, i) => (harOrd(b) ? `${bas}-${i}.mp3` : null));
}
