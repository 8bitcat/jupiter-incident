// Språken. Engelska är grunden: den engelska texten är nyckeln, och t('…') slår upp den i js/i18n/<id>.js
// (export default { "English": "Översättning" }). Saknas en text visas engelskan. {0}, {1} = värden, {handle} och
// {today} lämnas orörda (main.js byter dem). Språket väljs före allt annat (top-level await), byte laddar om sidan.
//   ?lang=sv   tvingar ett språk (tester, skärmbilder)
export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['es', 'Español'], ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['nb', 'Norsk'], ['da', 'Dansk'], ['pl', 'Polski'], ['tr', 'Türkçe'],
  ['id', 'Bahasa Indonesia'], ['vi', 'Tiếng Việt'], ['ar', 'العربية'],
];
const KEY = 'jupiter2011:lang';
const IDS = LANGS.map((l) => l[0]);
function pick() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && IDS.includes(q)) return q;
    const s = localStorage.getItem(KEY);
    if (s && IDS.includes(s)) return s;
  } catch { /* ingen lagring */ }
  for (const l of (typeof navigator !== 'undefined' && navigator.languages) || []) {
    const b = String(l).toLowerCase().split('-')[0];
    const id = b === 'no' || b === 'nn' ? 'nb' : b === 'in' ? 'id' : b;
    if (IDS.includes(id)) return id;
  }
  return 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : pick();
let D = {};
if (LANG !== 'en') { try { D = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', LANG, e?.message); } }
export function t(s, ...a) {
  let r = D[s] ?? s;
  a.forEach((v, i) => { r = r.replaceAll('{' + i + '}', v); });
  return r;
}
export const hasLang = (s) => LANG === 'en' || s in D;
export function setLang(id) { try { localStorage.setItem(KEY, id); } catch { /* ok */ } location.reload(); }
if (typeof document !== 'undefined') { document.documentElement.lang = LANG; if (LANG === 'ar') document.documentElement.dir = 'rtl'; }
