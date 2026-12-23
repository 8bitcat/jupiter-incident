// 2011 JUPITER INCIDENT – spelets skal: start, forumnamn, filerna, tråden, spelaren, pusslen, köpet och sluten.
// All text går genom t() (js/i18n.js); rösterna är inspelade på engelska (audio/v/), texten visas på spelarens språk.
import { VERSION, SAVE_KEY } from './config.js';
import { t, LANG, LANGS, setLang } from './i18n.js';
import { SEGMENTS, INTRO_POSTS, ENDINGS, CREW, FANS, DOCS, FIL1, FIL2, PERSONNEL, FYND, REEL15 } from './story.js';
import * as GC from './gc.js';
import { Feed, fmt } from './feed.js';
import { mountPuzzle } from './puzzles.js';
import * as A from './audio.js';
import * as K from './kop.js';
import { voiceParts, ROSTER } from './rost.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appuppdatering.js';
import { startaNotiser, fragaOmNotiser } from './notiser.js';
import { LITE } from './variant.js';
import { betygOgonblick } from './betyg.js';
import { FLERSPEL } from './flerspel.js';
import * as G from './guide.js';
import * as SIG from './signal.js';
import * as SV from './svar.js';
import * as IG from './igen.js';
import * as TV from './tavla.js';
// appens id i App Store: «Betygsätt», delningen (alltid App Store-länken, Carl 2026-12-15) och «Fler spel».
// Webbversionen delar fullversionens länk.
const APP_ID = LITE ? '6843678986' : '6843643256';
const BUNDLE = LITE ? 'io.eightbitcat.jupiterincident.lite' : 'io.eightbitcat.jupiterincident';
// Lite-appen: segment 1–3 och bara det första minispelet (bärvågen) – segment 2 och 3 får bärvågspussel
if (LITE) A.nuSpelasApp('2011 Jupiter Incident Lite', 'css/ikon-lite-512.png');
// (Lite hade bärvågen i segment 1–3; sedan rapporten 19 dec, m3, får Lite fotot och rörelsen som fullversionen, så gratisdelen visar spelet)

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view'), ov = $('#overlay'), tabs = $('#tabs');
const Q = new URLSearchParams(location.search);
const pad = (n) => String(n).padStart(2, '0');
// numret som visas = platsen i spelordningen (id:n ändras aldrig, se story.js)
// fil 2 (GROUND_SHIFT.bin) numreras för sig: 01–06
const pos = (s) => (s.fil === 2 ? FIL2 : FIL1).indexOf(s) + 1;
const NSEG = FIL1.length;
const FILNAMN = (s) => (s.fil === 2 ? 'GROUND_SHIFT.bin' : 'HALCYON_FDR.bin');

// ---------- sparfil ----------
const fresh = () => ({ v: 1, guide: {}, handle: '', decoded: {}, played: {}, read: {}, scares: {}, seen: 0, ending: null, endings: {}, sound: true, voices: true, fast: false, runs: 0, found: {}, ending2: null, sett2: false, tid2: {} });
let S;
try { const raa = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); S = { ...fresh(), ...raa }; if (raa?.handle && !raa.guide) S.guide = { av: true }; } catch { S = fresh(); }   // spelare från före guiden (0.9.0) får den inte
// anonym statistik (js/stats8.js, stats.8bitcat.io): Lite räknas som en egen app; befintlig = sparfil fanns redan
try { window.stats8?.start(LITE ? 'jupiter-incident-lite' : 'jupiter-incident', { version: VERSION, befintlig: !!localStorage.getItem(SAVE_KEY) }); } catch { /* ok */ }
const stat = (namn, falt) => { try { window.stats8?.h(namn, falt); } catch { /* ok */ } };
const save =() => { S.sedd = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch {} };
const forraBesoket = S.sedd || 0;
G.init(S, () => save(), (n, f) => stat(n, f));   // «medan du var borta» på startskärmen
document.addEventListener('visibilitychange', () => { if (document.hidden && S.handle) save(); });
A.setMuted(!S.sound);

const today = () => new Date().toISOString().slice(0, 10);
const sub = (s) => String(s).replaceAll('{handle}', S.handle || 'anon').replaceAll('{today}', today());
const tt = (s) => sub(t(s));   // översatt + namn/datum insatta
const fil2Oppen = () => !!(S.endings.purge || S.endings.mirror) || window.__jup?.opp === true;
// samlingen (E3): alla sex föremål hittade och alla dokument i fil 2 lästa
const dok3 = () => DOCS.filter((d) => d.after <= 3).every((d) => S.read[d.id]);
const fil2Docs = () => DOCS.filter((d) => FIL2.some((x) => x.id === d.after));
const samlingKlar = () => Object.keys(FYND).every((k) => S.found[k]) && fil2Docs().every((d) => S.read[d.id]);

// statiska texter i index.html
$('#tabs [data-tab=files]').firstChild.textContent = t('FILES');
$('#tabs [data-tab=thread]').firstChild.textContent = t('THREAD') + ' ';

// ---------- klocka ----------
let klockSpok = 0;   // skrämseln «03:14» låser klockan en stund
setInterval(() => { if (Date.now() > klockSpok) { $('#clock').textContent = new Date().toTimeString().slice(0, 5); $('#clock').classList.remove('spok'); } }, 1000);
$('#clock').textContent = new Date().toTimeString().slice(0, 5);
// s6: den som trycker på klockan medan den står på 03:14 har sett det
$('#clock').onclick = () => {
  if (Date.now() > klockSpok) return;
  if (!S.klocka) { S.klocka = true; save(); stat('klocka_0314'); }
  GC.prestation('klocka'); A.glitchSnd(0.3); notis('03:14', t('You saw it too. Most people never look up.'));
};

// ---------- trådens inlägg ----------
const SATURN_POST = ['kat_static', 'New dump on the board. Same anonymous uploader as HALCYON_FDR.bin: twelve tape reels from a 2011 reality show on its way to Saturn. Kestrel flew that one too. Look for 2011 Saturn Incident in the App Store.'];
function allPosts() {
  const out = INTRO_POSTS.map((p) => ({ p, seg: 0 }));
  // rapporten 19 dec (s4): andra genomspelningen – tråden minns förra slutet
  if (S.runs > 0) IG.poster(S.forraSlut || (S.endings.mirror ? 'mirror' : S.endings.purge ? 'purge' : null)).forEach((p) => out.push({ p, seg: 0 }));
  const citat = citatPlats();
  for (const s of SEGMENTS) if (S.played[s.id]) {
    s.posts.forEach((p) => out.push({ p, seg: s.id }));
    // rapporten 19 dec (s3): spelarens svar och forumets svar, och hollow_hour som citerar det tre segment senare
    const h = S.svar?.[s.id];
    if (h) out.push({ p: ['{handle}', SV.svarText(s.id, h)], seg: s.id }, { p: SV.forumSvar(s.id, h), seg: s.id });
    if (citat && citat.seg === s.id) out.push({ p: ['hollow_hour', t(SV.CITAT, t(citat.text))], seg: s.id });
  }
  if (S.ending) ENDINGS[S.ending].posts.forEach((p) => out.push({ p, seg: 99 }));
  if (S.ending2) ENDINGS[S.ending2].posts.forEach((p) => out.push({ p, seg: 98 }));
  // Saturn-rapporten 17 dec (p4): efter ett slut kommer nästa dump från samma uppladdare – 2011 Saturn Incident
  if (S.ending || S.ending2) out.push({ p: SATURN_POST, seg: 97 });
  return out;
}
// första svaret spelaren gav, och segmentet tre steg senare i samma fil där hollow_hour citerar det (s3)
function citatPlats() {
  for (const lista of [FIL1, FIL2]) for (let k = 0; k < lista.length; k++) {
    const h = S.svar?.[lista[k].id];
    if (h) { const mal = lista[k + 3]; return mal ? { seg: mal.id, text: SV.svarText(lista[k].id, h) } : null; }
  }
  return null;
}
function svarRuta(seg) {
  const d = el('div', 'svar', `<div class="svar-h">${esc(t('REPLY AS {0}', S.handle || 'anon'))}</div>`);
  for (const h of SV.HALLNING) {
    const b = el('button', 'btn wide svar-val', esc(t(SV.svarText(seg, h))));
    b.onclick = (e) => {
      e.stopPropagation(); S.svar = { ...(S.svar || {}), [seg]: h }; save();
      stat('svar', { seg: pos(SEGMENTS.find((x) => x.id === seg)), val: h }); A.blip(1600, 0.04, 0.04); renderThread();
    };
    d.append(b);
  }
  return d;
}
function updateBadge() {
  const n = allPosts().length - S.seen; const b = $('#badge'); b.hidden = n <= 0; b.textContent = n;
  $('#tabs [data-tab=files]').classList.toggle('nyfil', fil2Oppen() && !S.sett2);   // E6: «NEW» tills man sett fil 2
}

// ---------- flikar ----------
let tab = 'files';
tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; A.initAudio(); A.blip(800, 0.03, 0.04); show(b.dataset.tab); });
function show(name) {
  tab = name; tabs.hidden = false; A.setMusic(1); view.onclick = null;
  tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  view.scrollTop = 0;
  ({ files: renderFiles, thread: renderThread, settings: renderSettings })[name]();
  updateBadge();
  skramsel(name);
}

// ---------- start ----------
function boot() {
  tabs.hidden = true; A.initAudio(); A.setMusic(1);  // i appen får ljudet starta direkt; på webben vid första trycket
  view.innerHTML = `<div class="boot">
    <div class="feedwrap bootfeed"><canvas id="bootcv"></canvas></div>
    <h1><small>${esc(t('A FOUND-FOOTAGE HORROR GAME'))}</small>2011 JUPITER<br>INCIDENT</h1>
    <p class="warn">${esc(t('A work of fiction. Any resemblance to real missions or people is coincidental. Contains themes of death and psychological horror. Best with headphones.'))}</p>
    <div class="log" id="bootlog"></div>
    <button class="btn primary wide" id="go">${esc(t('TAP TO CONNECT'))}</button>
    <button class="btn wide langbtn" id="lang">🌐 ${esc(LANGS.find((l) => l[0] === LANG)[1])}</button>
    <div class="sysver" id="sysver"></div>
  </div>`;
  visaVersion();
  feed?.stop(); feed = new Feed($('#bootcv')); feed.kind = 'none'; feed.staticBase = 0.12; feed.setScene({ s: 'jupiter', ship: 1 }); feed.resize(); feed.start();
  $('#lang').onclick = pickLang;
  $('#go').onclick = async () => {
    A.initAudio(); feed.fx('glitch', 1.5); A.setDrone(0.5); A.setStatic(0.15);
    $('#go').hidden = true; $('#lang').hidden = true;
    const lines = ['> connecting to /deepsig/ ...', '> tor circuit ok', '> mirror 41 of 2,417 ... ok', '> HALCYON_FDR.bin  4.1 GB  sha1 mismatch', '> ' + t('{0} of {1} segments CORRUPTED', FIL1.filter((x, i) => i > 0 && !S.played[x.id]).length, NSEG)];
    // 0.5.0: har man varit borta en stund har något knackat under tiden
    const borta = (Date.now() - forraBesoket) / 60000;
    if (fil2Oppen() && !S.sett2) lines.push('> ' + t('NEW FILE: {0}', 'GROUND_SHIFT.bin  3.9 GB'), '> ' + t('uploaded by: {0}', S.handle || 'anon'));
    if (S.played[3] && forraBesoket && borta > 20 && Q.get('skram') !== '0') lines.push('> ' + t('while you were away: {0} knocks logged', String(4 + Math.floor(borta) % 9 * 4)), '> ' + t('last knock 03:14 · door: OPEN'));
    for (const l of lines) { $('#bootlog').textContent += l + '\n'; A.blip(1400, 0.02, 0.03); await sleep(380); }
    if (lines.length > 5) { A.knock([3, 1]); await sleep(3200); }   // låt «medan du var borta» stå kvar en stund
    await sleep(500); A.setStatic(0.04);
    feed.stop();
    if (!S.handle) askHandle(); else show('files');
  };
  G.visa('connect');
}

// Versionsraden: «SYS game 0.3.0 · app 1.0 · ota 0.3.0» – så man ser att appen kör rätt paket.
async function visaVersion() {
  const box = $('#sysver'); if (!box) return;
  const i = await appinfo();
  if (!box.isConnected) return;
  const delar = [`game <b>${esc(i.spel)}</b>`];
  if (i.app) delar.push(`app <b>${esc(i.app)}</b>`, `ota <b>${esc(i.paket === 'builtin' ? 'builtin' : i.paket || '?')}</b>`);
  else delar.push('<b>web</b>');
  if (LITE) delar.push('<b>lite</b>');
  box.innerHTML = `<div><i></i>SYS ${delar.join(' <u>·</u> ')}</div>`
    + (i.vantar ? `<div class="upd">&gt; ${esc(i.vantar)} downloaded · restart app to apply_</div>` : '');
}
vidAppinfo(visaVersion);

function pickLang() {
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>🌐 ${esc(t('LANGUAGE'))}</span><button class="x">✕</button></div><div class="pz langs"></div>`;
  const box = $('.langs', ov);
  for (const [id, name] of LANGS) { const b = el('button', 'btn wide' + (id === LANG ? ' primary' : ''), esc(name)); b.onclick = () => setLang(id); box.append(b); }
  box.append(el('p', 'credits', esc(t('The voices in the recording are in English. Subtitles follow your language.'))));
  $('.x', ov).onclick = () => { ov.hidden = true; ov.innerHTML = ''; };
}

function askHandle() {
  const def = 'anon_' + String(Math.floor(1000 + Math.random() * 9000));
  view.innerHTML = `<div class="boot">
    <p>${esc(t('/deepsig/ is an anonymous board for people who chase strange signals. Choose a handle for the thread.'))}</p>
    <input class="handle-in" id="h" maxlength="16" value="${def}" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p style="font-size:11px">${esc(t('Letters, numbers and _ . Others on the board will see it.'))}</p>
    <button class="btn primary wide" id="ok">${esc(t('JOIN THE THREAD'))}</button>
  </div>`;
  const ok = () => {
    const v = $('#h').value.trim().replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if (v.length < 2) { $('#h').classList.add('shake'); setTimeout(() => $('#h').classList.remove('shake'), 300); return; }
    S.handle = v; save(); stat('intro_klar'); A.blip(990, 0.06, 0.06); show('thread');
  };
  $('#ok').onclick = ok; $('#h').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  G.visa('handle');
}

// ---------- filerna ----------
function segState(s) {
  if (S.played[s.id]) return 'done';
  if (S.decoded[s.id]) return 'ready';
  const lista = s.fil === 2 ? FIL2 : FIL1, prev = lista[lista.indexOf(s) - 1];
  if (s.fil === 2 && !fil2Oppen()) return 'locked';
  if (!prev || S.played[prev.id]) return 'next';
  return 'locked';
}
// rapporten 19 dec (u4): de skadade raderna fälls ihop, dokumenten ligger direkt under segmenten och GROUND_SHIFT.bin är
// en rad tills den öppnas. (a7): segmentet som just blev avkodningsbart rullar från CORRUPTED till DECODE.
let visaSkadade = false, nyss = null;
const SKRAP = '▒░▓#%&@$*';
function avkodaText(e, slut) {
  let n = 0; A.blip(1800, 0.02, 0.03);
  const iv = setInterval(() => {
    if (!e.isConnected || ++n > 10) { clearInterval(iv); e.textContent = slut; if (e.isConnected) A.blip(1200, 0.05, 0.05); return; }
    e.textContent = [...slut].map((c, i) => (i < n * slut.length / 10 ? c : SKRAP[Math.floor(Math.random() * SKRAP.length)])).join('');
  }, 70);
}
function renderFiles() {
  const nDone = FIL1.filter((s) => S.played[s.id]).length;
  view.innerHTML = `<div class="sec-h">HALCYON_FDR.bin · ${esc(t('{0}/{1} RECOVERED', nDone, NSEG))}</div>
    <div class="fileinfo">${esc(t('Flight data recorder'))} · <b>Halcyon</b> · Kestrel Aerospace / Livewire<br>${esc(t('Jovian flyby, 2011 · crew of 5 · status:'))} <b>${esc(t('LOST'))}</b></div>
    <div id="segs"></div>`;
  if (S.played[1]) view.prepend(signalKort());   // rapporten 19 dec (s1): nattens signal överst på startskärmen
  const box = $('#segs');
  const knapp = (s, box, skadade) => {
    const st = segState(s), hide = s.id === 12 && !S.decoded[12];
    const paid = (s.fil === 2 ? K.last2(s.id) : K.last(s.id)) && st !== 'done';
    if (st === 'locked' && !visaSkadade && skadade) { skadade.n++; return; }
    const label = paid && st !== 'locked' ? '🔒 ' + t('UNLOCK') : { done: '▶ ' + t('REPLAY'), ready: '▶ ' + t('PLAY'), next: s.puzzle.type === 'key' ? t('ENCRYPTED') : t('DECODE'), locked: t('CORRUPTED') }[st];
    const b = el('button', 'seg ' + st + (paid && st !== 'locked' ? ' paid' : ''), `<div class="n">${pad(pos(s))}</div>
      <div class="t"><div>${hide ? '▒▒▒▒▒▒▒▒' : esc(t(s.title))}</div><small>${hide ? '▒▒▒ ▒▒▒▒' : esc(sub(s.met) + ' · ' + sub(s.date))}</small></div>
      <div class="s">${esc(label)}</div>`);
    if (s.id === nyss && (st === 'next' || st === 'ready')) { nyss = null; b.classList.add('avkodas'); avkodaText($('.s', b), label); }
    b.onclick = () => {
      A.initAudio();
      if (st === 'locked') { A.glitchSnd(0.4); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 300); return; }
      if (paid) { (s.fil === 2 ? paywall2 : paywall)(() => renderFiles()); return; }
      if (st === 'next') openPuzzle(s); else play(s);
    };
    box.append(b);
  };
  const samla = (lista, box) => {
    const sk = { n: 0 }; lista.forEach((s) => knapp(s, box, sk));
    if (!sk.n) return;
    const b = el('button', 'seg skadade', `<div class="t"><div>+ ${esc(t('{0} CORRUPTED SEGMENTS', sk.n))} ▾</div></div>`);
    b.onclick = () => { A.blip(700, 0.03, 0.04); visaSkadade = true; const y = view.scrollTop; renderFiles(); view.scrollTop = y; };
    box.append(b);
  };
  samla(FIL1, box);
  if (S.played[15]) rumfil(box);
  if (S.played[18]) spokfil(box);
  renderDocs();
  renderFil2();
  G.visa('decode');
  if (S.ending) { const b = el('button', 'btn wide', esc(t('START OVER (new run)'))); b.onclick = restart; view.append(b); }

  // ---------- fil 2: GROUND_SHIFT.bin (E1), samlingen (E3) och personalen (E2) ----------
  function renderFil2() {
    const oppen = fil2Oppen(), n2 = FIL2.filter((s) => S.played[s.id]).length;
    const ny = oppen && !S.sett2;
    view.append(el('div', 'sec-h fil2-h', `GROUND_SHIFT.bin · ${oppen ? esc(t('{0}/{1} RECOVERED', n2, FIL2.length)) : '🔒'}${ny ? ` <b class="nytt">${esc(t('NEW'))}</b>` : ''}`));
    view.append(el('div', 'fileinfo', oppen
      ? `${esc(t('Kestrel Ground Station 4 · night shift'))} · <b>2011-12-24</b><br>${esc(t('Staff on shift: 6 · staff who remember it: 0'))}`
      : esc(t('A second file. It opens when you reach an ending of HALCYON_FDR.bin.'))));
    if (ny) { S.sett2 = true; save(); stat('fil2_oppen'); }
    if (!oppen) return;
    const b2 = el('div', 'segs2'); view.append(b2);
    samla(FIL2, b2);
    // samlingen
    const hittat = Object.keys(FYND).filter((k) => S.found[k]);
    view.append(el('div', 'sec-h', `${esc(t('EVIDENCE'))} · ${hittat.length}/${Object.keys(FYND).length}${samlingKlar() ? ' · ✓' : ''}`));
    const ev = el('div', 'docs'); view.append(ev);
    if (!hittat.length) ev.append(el('div', 'fileinfo', esc(t('Things flicker in the ground station footage. Tap them before they are gone.'))));
    for (const k of hittat) {
      const f = FYND[k], b = el('button', 'doc', `<span class="ik">◆</span><span class="nm">${esc(f.namn)}</span>`);
      b.onclick = () => { A.initAudio(); openDoc({ id: 'fynd-' + k, name: f.namn, lines: [f.text] }); };
      ev.append(b);
    }
    if (samlingKlar()) {
      const b = el('button', 'doc ny', `<span class="ik">●</span><span class="nm">${esc(REEL15.name)}</span>`);
      b.onclick = () => { A.initAudio(); if (!S.endings.reel15) { S.endings.reel15 = true; save(); GC.prestation('reel15'); stat('samling_klar'); } openDoc(REEL15); };
      ev.append(b);
    }
    // personalen
    view.append(el('div', 'sec-h', esc(t('PERSONNEL'))));
    const pl = el('div', 'personal'); view.append(pl);
    for (const p of PERSONNEL) {
      const las = p.efter === 'alla' ? !samlingKlar() : !S.played[p.efter];
      const c = CREW[p.id] || { full: '▒▒▒▒▒▒▒', col: '#e8e2d0' };
      pl.append(el('div', 'kort' + (las ? ' last' : ''), las
        ? `<b>▒▒▒▒▒▒▒</b><small>${esc(t('CLASSIFIED'))}</small>`
        : `<b style="color:${c.col}">${esc(p.id === 'SEVENTH' ? '▒▒▒▒▒▒▒' : c.full)}</b><small>${esc(t(p.roll))}</small><p>${esc(t(p.bio))}</p><i>${esc(t('STATUS'))}: ${esc(t(p.status))}</i>`));
    }
  }
}

// ---------- dokumenten (filer som hittats runt inspelningen) ----------
function renderDocs() {
  const docs = DOCS.filter((d) => S.played[d.after]);
  if (!docs.length) return;
  const nya = docs.filter((d) => !S.read[d.id]).length;
  view.append(el('div', 'sec-h docs-h', `${esc(t('RECOVERED DOCUMENTS'))} · ${docs.length}/${DOCS.length}${nya ? ` · <b>${esc(t('{0} NEW', nya))}</b>` : ''}`));
  const box = el('div', 'docs'); view.append(box);
  for (const d of docs) {
    const b = el('button', 'doc' + (S.read[d.id] ? '' : ' ny'), `<span class="ik">${S.read[d.id] ? '▤' : '●'}</span><span class="nm">${esc(sub(d.name))}</span>`);
    b.onclick = () => { A.initAudio(); A.blip(700, 0.03, 0.04); openDoc(d); };
    box.append(b);
  }
  // rapporten 19 dec (s5): bevistavlan, och det dolda dokumentet när alla kopplingar är gjorda
  const funna = TV.PAR.filter((p) => S.tavla?.[p.id]).length;
  const tb = el('button', 'doc tavlarad', `<span class="ik">◇</span><span class="nm">${esc(t('EVIDENCE BOARD'))} · ${funna}/${TV.PAR.length}</span>`);
  tb.onclick = () => { A.initAudio(); A.blip(700, 0.03, 0.04); openTavla(); };
  box.append(tb);
  if (funna === TV.PAR.length) {
    const d = doltDok(), b = el('button', 'doc' + (S.read[d.id] ? '' : ' ny'), `<span class="ik">${S.read[d.id] ? '▤' : '●'}</span><span class="nm">${esc(d.name)}</span>`);
    b.onclick = () => { A.initAudio(); openDoc(d); }; box.append(b);
  }
}
const doltDok = () => ({ ...TV.DOLT, raw: true, lines: TV.DOLT.lines.map((l) => (l.startsWith('— ') ? '— ' + t(l.slice(2)) : t(l))) });
function openTavla() {
  stat('tavla_oppnad'); runId++; A.setMusic(0.35);
  ov.hidden = false; ov.innerHTML = `<div class="ov-top"><span>◇ ${esc(t('EVIDENCE BOARD'))}</span><button class="x">✕</button></div><div class="tavla"></div>`;
  $('.x', ov).onclick = () => { ov.hidden = true; ov.innerHTML = ''; show('files'); };
  const box = $('.tavla', ov); let vald = null;
  const rita = () => {
    const funna = TV.PAR.filter((p) => S.tavla?.[p.id]);
    box.innerHTML = `<div class="tv-info">${esc(t('Tap two facts that belong together.'))}<b>${esc(t('{0} OF {1} CONNECTED', funna.length, TV.PAR.length))}</b></div>`;
    if (funna.length) box.append(el('div', 'tv-slutsatser', funna.map((p) => `<div>— ${esc(t(p.slutsats))}</div>`).join('')));
    const grid = el('div', 'tv-grid'); box.append(grid);
    for (const k of TV.KORT) {
      const seg = SEGMENTS.find((x) => x.id === k.efter), oppen = !!S.played[k.efter], par = funna.find((p) => p.kort.includes(k.id));
      const b = el('button', 'tv-kort' + (oppen ? '' : ' last') + (par ? ' kopplad' : '') + (vald === k.id ? ' vald' : ''), oppen
        ? `<small>${esc(k.kalla)}</small>${esc(t(k.text))}${par ? `<i>${TV.PAR.indexOf(par) + 1}</i>` : ''}`
        : `<small>${esc(t('LOCKED'))} · SEG ${pad(pos(seg))}</small>▒▒▒▒▒▒▒▒`);
      b.dataset.kort = k.id;
      if (oppen && !par) b.onclick = () => {
        if (!vald || vald === k.id) { vald = vald === k.id ? null : k.id; A.blip(900, 0.03, 0.04); rita(); return; }
        const p = TV.parFor(vald, k.id); vald = null;
        if (p) { S.tavla = { ...(S.tavla || {}), [p.id]: true }; save(); stat('tavla_koppling', { par: p.id, antal: Object.keys(S.tavla).length }); A.glitchSnd(0.3); if (TV.PAR.every((x) => S.tavla[x.id])) stat('tavla_klar'); }
        else { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); A.glitchSnd(1); }
        rita();
      };
      grid.append(b);
    }
    if (TV.PAR.every((x) => S.tavla?.[x.id])) { const o = el('button', 'btn primary wide fill', esc(t('OPEN {0}', 'board_notes.txt'))); o.onclick = () => openDoc(doltDok()); box.append(o); }
  };
  rita();
}

async function openDoc(d) {
  const my = ++runId; A.setMusic(0.35);
  const igen = S.read[d.id] && S.played[3] && !S.scares.omlast && Q.get('skram') !== '0';   // läser man om ett dokument skriver någon en rad till
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>${esc(sub(d.name))}</span><button class="x">✕</button></div><div class="docbody"></div>`;
  const body = $('.docbody', ov);
  const stang = () => { runId++; ov.hidden = true; ov.innerHTML = ''; show('files'); };
  $('.x', ov).onclick = stang;
  let snabb = false; body.onclick = () => { snabb = true; };
  for (const rad of d.lines) {
    if (my !== runId) return;
    const txt = d.raw ? sub(rad) : tt(rad);
    const r = el('div', 'docline'); body.append(r);
    for (let i = 0; i < txt.length; i += 3) { if (my !== runId) return; r.textContent = txt.slice(0, i + 3); if (!snabb) await sleep0(14); }
    if (!snabb) { A.blip(2400, 0.01, 0.01); await sleep0(220); }
  }
  if (my !== runId) return;
  if (!S.read[d.id]) stat('doc_las', { doc: String(d.id).slice(0, 40) });
  S.read[d.id] = true; save();
  if (dok3()) GC.prestation('dok3');   // s6: alla dokument från segment 1–3
  if (d.scare === 'knock') { await sleep0(900); if (my !== runId) return; A.knock([3, 1]); ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 400); }
  if (d.scare === 'name') { await sleep0(900); if (my !== runId) return; document.body.classList.add('flimmer'); await A.sayName(S.handle || 'anon'); document.body.classList.remove('flimmer'); }
  if (igen) {
    await sleep0(1400); if (my !== runId) return;
    S.scares.omlast = true; save(); A.glitchSnd(0.5);
    const txt = sub(t('you already read this, {handle}. we watched you read it.')), r = el('div', 'docline spoklinje'); body.append(r);
    for (let i = 0; i <= txt.length; i++) { if (my !== runId) return; r.textContent = txt.slice(0, i); A.blip(300 + Math.random() * 80, 0.02, 0.02); await sleep0(70); }
    await sleep0(500); if (my !== runId) return; A.knock([1]);
  }
  // rapporten 19 dec (u6): nästa olästa dokument direkt, utan att leta i listan
  const nasta = DOCS.find((x) => S.played[x.after] && !S.read[x.id]);
  if (nasta) { const n = el('button', 'btn primary wide', `${esc(t('NEXT DOCUMENT'))} ▸ ${esc(sub(nasta.name))}`); n.onclick = () => { runId++; openDoc(nasta); }; body.append(n); }
  const b = el('button', 'btn wide', esc(t('BACK TO FILES'))); b.onclick = stang; body.append(b);
}

// filen med spelarens namn som dyker upp efter KESTREL GROUND
function spokfil(box) {
  const b = el('button', 'seg spok', `<div class="n">▒▒</div><div class="t"><div>${esc(S.handle || 'anon')}.bin</div><small>${esc(t('0 KB · LISTENING'))}</small></div><div class="s">●</div>`);
  b.onclick = async () => { A.initAudio(); A.knock([3, 1]); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); await sleep0(1600); A.sayName(S.handle || 'anon'); };
  box.prepend(b);
}

// 0.5.0: filen «CAM_0» – en övervakningskamera i spelarens eget rum, efter HULL CAM 2
function rumfil(box) {
  const b = el('button', 'seg spok', `<div class="n">00</div><div class="t"><div>CAM_0 · ${esc(S.handle || 'anon')}_room</div><small>${esc(t('0 KB · LIVE'))}</small></div><div class="s">●</div>`);
  b.onclick = () => { A.initAudio(); openRum(); };
  box.prepend(b);
}
async function openRum() {
  const my = ++runId; A.setMusic(0);
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>CAM_0 · ${esc(S.handle || 'anon')}_room</span><button class="x">✕</button></div><div class="feedwrap"><canvas id="rumcv"></canvas></div><div class="rumtxt" id="rumtxt"></div>`;
  const f = new Feed($('#rumcv')); f.kind = 'cctv'; f.met = '03:14:00'; f.staticBase = 0.14; f.setScene({ s: 'rum' }); f.resize(); f.start();
  const tid = setInterval(() => { const s = Math.floor(f.t); f.met = `03:14:${pad(s % 60)}`; }, 500);
  const stang = () => { runId++; clearInterval(tid); f.stop(); closeOv(); };
  $('.x', ov).onclick = stang;
  A.setStatic(0.06);
  const vanta = async (ms) => { await sleep0(ms); return my === runId; };
  if (!await vanta(3000)) return;
  A.knock([3, 1]); f.fx('glitch', 0.4);
  if (!await vanta(3600)) return;
  f.scene.openAt = f.t; A.creak(6);
  if (!await vanta(6500)) return;
  f.scene.hand = 1; A.breathe(5, 0.7);
  if (!await vanta(3500)) return;
  f.scene.face = 1;
  if (!await vanta(2200)) return;
  f.fx('glitch', 2); A.glitchSnd(1.2); f.setScene({ s: 'black', cam: 'rum' }); A.setStatic(0.3);
  $('#rumtxt').textContent = t('SIGNAL LOST');
  S.scares.rum = true; save();
  if (!await vanta(2500)) return;
  A.setStatic(0);
}

// ---------- skrämsel mellan segmenten: händer en gång, när man kommer till en flik efter ett visst segment ----------
// (ordningen i listan = vilken som kommer först om flera väntar; högst en per 45 s)
const SKRAMSEL = [
  { id: 'notis', after: 2, tab: 'thread', kind: 'notis' },     // finns i Lite också
  { id: 'klocka0', after: 3, tab: 'files', kind: 'clock' },   // s6: klockan 03:14 redan i gratisdelen (tryck på den = prestationen)
  { id: 'andning', after: 4, tab: 'files', kind: 'breath' },
  { id: 'knack', after: 13, tab: 'thread', kind: 'knock' },
  { id: 'klocka', after: 7, tab: 'files', kind: 'clock' },
  { id: 'samtal', after: 14, tab: 'files', kind: 'call' },
  { id: 'namn', after: 16, tab: 'thread', kind: 'whisper' },
  { id: 'mamma', after: 10, tab: 'files', kind: 'notis2' },
  { id: 'knack2', after: 11, tab: 'files', kind: 'knock' },
  { id: 'morker', after: 17, tab: 'thread', kind: 'blackout' },
];
let skramTimer = 0, sistaSkram = 0;
function skramsel(tabb) {
  clearTimeout(skramTimer);
  const x = SKRAMSEL.find((k) => S.played[k.after] && !S.scares[k.id] && k.tab === tabb);
  if (!x || S.ending || Q.get('skram') === '0' || Date.now() - sistaSkram < 45000) return;
  skramTimer = setTimeout(async () => {
    if (tab !== tabb || !ov.hidden) return;
    S.scares[x.id] = true; save(); A.initAudio(); sistaSkram = Date.now();
    if (x.kind === 'notis') { notis('TYZ', sub(t('are you still up, {handle}? someone is knocking on your door too.'))); await sleep0(2600); A.knock([3, 1]); return; }
    if (x.kind === 'notis2') { notis(t('Mom'), t('are you awake? someone is at the door. they say you invited them.')); return; }
    if (x.kind === 'breath') { document.body.classList.add('dimma'); A.breathe(7); await sleep0(7300); A.knock([1]); document.body.classList.remove('dimma'); return; }
    if (x.kind === 'blackout') { morker(); return; }
    if (x.kind === 'knock') {
      document.body.classList.add('dimma'); A.knock([3, 1]);
      const box = $('#posts') || $('#segs');
      const ty = box && el('div', 'typing hollow', `${esc(t('{0} is typing', '▒▒▒▒▒'))}<span class="blink">…</span>`);
      if (ty) { box.append(ty); view.scrollTop = view.scrollHeight; }
      await sleep0(3200); document.body.classList.remove('dimma'); await sleep0(1500); ty?.remove();
    } else if (x.kind === 'clock') {
      klockSpok = Date.now() + 9000; $('#clock').textContent = '03:14'; $('#clock').classList.add('spok'); A.glitchSnd(0.6);
    } else if (x.kind === 'whisper') {
      document.body.classList.add('flimmer'); A.glitchSnd(0.4); await A.sayName(S.handle || 'anon'); await sleep0(300); document.body.classList.remove('flimmer');
    } else if (x.kind === 'call') samtal();
  }, 2600 + Math.random() * 2500);
}

// en notis som glider ner överst, som från telefonen själv
function notis(fran, text, nere = false) {
  const n = el('div', 'notis' + (nere ? ' nere' : ''), `<div class="n-top"><b>${esc(fran)}</b><span>${esc(t('now'))}</span></div><div class="n-txt">${esc(text)}</div>`);
  ($('#app') || document.body).append(n); A.ding();
  requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('in')));
  const bort = () => { n.classList.remove('in'); setTimeout(() => n.remove(), 500); };
  n.onclick = () => { A.glitchSnd(0.3); bort(); };
  setTimeout(bort, nere ? 3500 : 7000);
}
// signalen går: svart, SIGNAL LOST, och ett ansikte i en bråkdel av en sekund
async function morker() {
  ov.hidden = false;
  ov.innerHTML = `<div class="morker"><div class="feedwrap"><canvas id="mcv"></canvas></div><div class="m-txt">${esc(t('SIGNAL LOST'))}</div></div>`;
  A.setMusic(0); A.setStatic(0.45); A.glitchSnd(1);
  await sleep0(2400);
  const f = new Feed($('#mcv')); f.kind = 'none'; f.staticBase = 0.25; f.setScene({ s: 'ansikte' }); f.resize(); f.start(); f.fx('glitch', 1);
  $('.m-txt', ov).hidden = true; A.stinger();
  await sleep0(240); f.stop(); $('#mcv').getContext('2d').clearRect(0, 0, 9999, 9999); $('.m-txt', ov).hidden = false; A.setStatic(0.2);
  await sleep0(1400); A.setStatic(0); ov.hidden = true; ov.innerHTML = ''; show(tab);
}

// «911» ringer upp spelaren
function samtal() {
  ov.hidden = false;
  ov.innerHTML = `<div class="call"><div class="c-top">${esc(t('INCOMING CALL'))}</div><div class="c-nr">911</div><div class="c-sub">${esc(t('Halcyon · delay 0 s'))}</div>
    <div class="c-knapp"><button class="btn danger" id="nej">${esc(t('DECLINE'))}</button><button class="btn primary" id="ja">${esc(t('ANSWER'))}</button></div></div>`;
  let ringer = true;
  const ring = async () => { while (ringer) { A.blip(950, 0.4, 0.05); await sleep0(60); A.blip(1200, 0.4, 0.04); await sleep0(1500); } };
  ring();
  const stang = (ms) => setTimeout(() => { ov.hidden = true; ov.innerHTML = ''; show(tab); }, ms);
  const missat = () => { ringer = false; $('.call', ov).innerHTML = `<div class="c-top">${esc(t('MISSED CALL'))}</div><div class="c-nr">911</div><div class="c-sub">${esc(t('They will call again.'))}</div>`; stang(2400); };
  const auto = setTimeout(missat, 14000);
  $('#nej').onclick = () => { clearTimeout(auto); missat(); };
  $('#ja').onclick = async () => {
    clearTimeout(auto); ringer = false; A.setStatic(0.18);
    $('.call', ov).innerHTML = `<div class="c-top">911 · 00:00</div><div class="c-nr">…</div><div class="c-sub" id="csub"></div>`;
    await A.quindar(); await sleep0(900);
    await A.sayName(S.handle || 'anon');
    $('#csub').textContent = sub(t('Officers are on the way, {handle}. They are right outside.'));
    await sleep0(1800); A.knock([3, 1]); await sleep0(2600);
    A.setStatic(0); A.quindar(true); stang(600);
  };
}

// ---------- köpet ----------
// 📊 Köpmätningen (stats8 format 2, 19 dec): plats = varifrån spärren öppnades (seg = låst segment, installningar).
// Med köpknapp: stats8.butik(plats) → kopStart/kop… i kop.js. Utan köpknapp (webben, Lite före godkännandet):
// länken till fullversionen/appen mäts som full_visad/full_tryck, och länken har kampanjkod.
const s8 = (f) => { try { f(window.stats8); } catch { /* ok */ } };
const FULL_URL = `${K.APPSTORE}?pt=129555837&ct=${LITE ? 'jil-full' : 'jupiter-incident-webb'}&mt=8`;
const matFull = (plats) => {
  s8((s) => s.h('full_visad', { plats }));
  const a = $('#get'); if (a) a.addEventListener('click', () => s8((s) => s.h('full_tryck', { plats })));
};
// rapporten 19 dec (u5, a5, p6): spärren säger vad som ingår och att sparfilen följer med, köpknappen är fylld, rutan
// glitchar fram, och ett köpsvar efter att rutan stängts skriver inte längre till en ruta som inte finns (main.js:439).
const ingar = () => `<ul class="ingar">${[t('{0} more segments, about an hour', NSEG - K.FREE), t('The animated series with voices'), t('A new minigame in every segment'), t('Both endings'), t('Your progress and handle stay')].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const glitchIn = () => { const p = $('.paywall', ov); if (p) { p.classList.add('glitchin'); A.glitchSnd(0.25); } };
const kopSvar = (r, close, after) => {
  if (r === 'ok') { A.blip(990, 0.12, 0.08); close(); after?.(); return; }
  const m = $('#msg', ov); if (!m) return;
  m.textContent = { vantar: t('The purchase is waiting for approval. It unlocks when it is done.'), inget: t('No purchase to restore on this Apple ID.'), fel: t('The purchase did not go through. Try again in a moment.'), avbrutet: '' }[r] || '';
};
async function paywall(after, plats = 'seg', vidStang) {
  // Lite: köpknappen bara när App Store har produkten (före godkännandet finns den inte) – annars länken till fullversionen
  const app = K.iApp() && (!LITE || !!(await K.hamtaPris()));
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>HALCYON_FDR.bin</span><button class="x">✕</button></div>
    <div class="end paywall">
      <div class="counter">🔒</div>
      <h2>${esc(t('THE REST OF THE FILE IS LOCKED'))}</h2>
      ${ingar()}
      <p class="nasta">${esc(t('NEXT: SEG {0} · {1}', pad(K.FREE + 1), t(FIL1[K.FREE].title)))} — ${esc(t('Something is knocking on the hull.'))}</p>
      ${app ? `<button class="btn primary wide fill" id="buy">${esc(t('UNLOCK THE FULL FILE'))}<span id="pris">${K.prisText() ? ' · ' + esc(K.prisText()) : ''}</span></button>`
      : `<p>${esc(LITE ? t('The full file is in the full version of the game.') : t('The full file is in the iPhone app.'))}</p><a class="btn primary wide fill" id="get" href="${FULL_URL}" target="_blank" rel="noopener">${esc(LITE ? t('GET THE FULL VERSION') : t('GET THE APP'))}</a>`}
      <p class="pz-msg" id="msg"></p>
      <button class="btn wide" id="later">${esc(t('NOT NOW'))}</button>
      ${app ? `<button class="aterst" id="rest">${esc(t('RESTORE PURCHASE'))}</button>` : ''}
    </div>`;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; };
  const nej = () => { close(); vidStang?.(); };
  $('.x', ov).onclick = nej; $('#later').onclick = nej;
  glitchIn();
  if (!app) { matFull(plats); return; }
  s8((s) => s.butik(plats));
  K.hamtaPris().then((p) => { if (p && $('#pris')) $('#pris').textContent = ' · ' + p; });
  const res = (r) => kopSvar(r, close, after);
  $('#buy').onclick = async () => { $('#buy').disabled = true; res(await K.kopa()); if ($('#buy')) $('#buy').disabled = false; };
  $('#rest').onclick = async () => res(await K.aterstall());
}

// köpet för GROUND_SHIFT.bin (E4): segment 02–06 i fil 2. Utan produkt i App Store (före godkännandet) står det «snart».
async function paywall2(after, plats = 'gs_seg', vidStang) {
  const iapp = K.iApp(), pris = iapp ? await K.hamtaPris(K.SKU2) : null, app = iapp && !!pris;
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>GROUND_SHIFT.bin</span><button class="x">✕</button></div>
    <div class="end paywall">
      <div class="counter">🔒</div>
      <h2>${esc(t('THE NIGHT SHIFT IS LOCKED'))}</h2>
      <p>${esc(t('Segments 2–6 of GROUND_SHIFT.bin: the dish, the seventh person, the knocking at the door, the last recording, Christmas morning. Six pieces of evidence, two new endings and REEL 15.'))}</p>
      ${app ? `<button class="btn primary wide fill" id="buy">${esc(t('UNLOCK GROUND_SHIFT.bin'))} · ${esc(pris)}</button>`
      : iapp ? `<p>${esc(t('The night shift opens very soon. Check back in a day or two.'))}</p>`
      : `<p>${esc(t('The full file is in the iPhone app.'))}</p><a class="btn primary wide" id="get" href="${FULL_URL}" target="_blank" rel="noopener">${esc(t('GET THE APP'))}</a>`}
      <p class="pz-msg" id="msg"></p>
      <button class="btn wide" id="later">${esc(t('NOT NOW'))}</button>
      ${app ? `<button class="aterst" id="rest">${esc(t('RESTORE PURCHASE'))}</button>` : ''}
    </div>`;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; };
  const nej = () => { close(); vidStang?.(); };
  $('.x', ov).onclick = nej; $('#later').onclick = nej;
  glitchIn();
  if (!app) { if (!iapp) matFull(plats); return; }
  s8((s) => s.butik(plats));
  const res = (r) => kopSvar(r, close, after);
  $('#buy').onclick = async () => { $('#buy').disabled = true; res(await K.kopa(K.SKU2)); if ($('#buy')) $('#buy').disabled = false; };
  $('#rest').onclick = async () => res(await K.aterstall());
}

// ---------- tråden ----------
let threadAnim = 0;
async function renderThread() {
  const my = ++threadAnim;
  view.innerHTML = `<div class="th-h"><b>/deepsig/</b> › HALCYON_FDR.bin – ${esc(t('decoding thread'))}<br>${esc(t('posting as'))} <b style="color:var(--amber)">${esc(S.handle)}</b></div><div id="posts"></div>`;
  const box = $('#posts'), posts = allPosts();
  // rapporten 19 dec (a6): ett tryck i tråden visar alla nya inlägg direkt
  let fort = false, hoppa = null;
  view.onclick = () => { fort = true; hoppa?.(); };
  const vanta = (ms) => (fort ? Promise.resolve() : new Promise((r) => { const tm = setTimeout(r, ms); hoppa = () => { clearTimeout(tm); r(); }; }));
  const addPost = ({ p: [u0, b] }, i) => {
    const u = sub(u0), creepy = u0 === '{handle}' || u.startsWith('▒') || /hi chat :\)/.test(b) || b === 'three, then one' || b === "it's smiling";
    const ago = Math.max(1, (posts.length - i) * 7 + (u.length % 5));
    const d = el('div', 'post' + (creepy ? ' creepy' : ''), `<div class="u" style="color:${userCol(u)}">${esc(u)}<small>${esc(ago < 60 ? t('{0}m ago', ago) : t('{0}h ago', Math.floor(ago / 60)))}</small></div><div class="b">${esc(tt(b))}</div>`);
    box.append(d);
  };
  S.seen = Math.max(S.seen, posts.length - 4); save(); updateBadge();
  posts.slice(0, S.seen).forEach(addPost);
  for (let i = S.seen; i < posts.length; i++) {
    if (my !== threadAnim || tab !== 'thread') return;
    const ty = el('div', 'typing', `${esc(t('{0} is typing', sub(posts[i].p[0])))}<span class="blink">…</span><span class="taphint">${esc(t('TAP TO SKIP'))} ›</span>`); box.append(ty);
    view.scrollTop = view.scrollHeight;
    await vanta(Math.min(2200, 600 + posts[i].p[1].length * 14) * (S.fast ? 0.4 : 1));
    if (my !== threadAnim) return;
    ty.remove(); addPost(posts[i], i); if (!fort || i === posts.length - 1) A.blip(posts[i].p[0].startsWith('▒') ? 200 : 1600, 0.04, 0.04);
    S.seen = i + 1; save(); updateBadge(); view.scrollTop = view.scrollHeight;
  }
  if (my !== threadAnim) return;
  const next = SEGMENTS.find((s) => segState(s) === 'next' || segState(s) === 'ready');
  view.onclick = null;
  const sista = posts.filter((x) => x.seg > 0 && x.seg < 97).at(-1);
  if (sista && !S.svar?.[sista.seg] && sista.seg !== 12 && sista.seg !== 24) box.append(svarRuta(sista.seg));   // s3: svara på senaste segmentet
  if (S.played[1]) box.append(signalRuta());   // rapporten 19 dec (s1): nattinläggen och kortet sist, där tråden stannar
  if (next && !S.ending) { const b = el('button', 'btn primary wide', esc(next.id === 1 ? t('OPEN THE FILE') : t('CONTINUE: SEG {0}', pad(pos(next))))); b.onclick = () => show('files'); box.append(b); }
  view.scrollTop = view.scrollHeight;
  G.visa('thread');
}

function userCol(u) {
  if (u === S.handle) return 'var(--amber)';
  if (u.startsWith('▒') || u === 'hollow_hour') return '#e8e2d0';
  let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h},65%,68%)`;
}

// ---------- inställningar ----------
function renderSettings() {
  const app = K.iApp();
  view.innerHTML = `<div class="sec-h">${esc(t('SETTINGS'))}</div>
    <div class="set-row">${esc(t('Language'))} <button class="btn" id="lng">🌐 ${esc(LANGS.find((l) => l[0] === LANG)[1])}</button></div>
    <div class="set-row">${esc(t('Sound'))} <button class="btn" id="snd">${esc(S.sound ? t('ON') : t('OFF'))}</button></div>
    <div class="set-row">${esc(t('Voices'))} <button class="btn" id="vo">${esc(S.voices ? t('ON') : t('OFF'))}</button></div>
    <div class="set-row">${esc(t('Text speed'))} <button class="btn" id="spd">${esc(S.fast ? t('FAST') : t('NORMAL'))}</button></div>
    <div class="set-row">${esc(t('Board handle'))} <span style="color:var(--amber)">${esc(S.handle)}</span></div>
    <div class="set-row">${esc(t('Full file'))} ${K.ager() ? `<span style="color:var(--green)">${esc(t('UNLOCKED'))}</span>` : `<button class="btn primary" id="unl">🔒 ${esc(t('UNLOCK'))}</button>`}</div>
    <div class="set-row">${esc(t('How to play'))} <button class="btn" id="guide">▶ ${esc(t('START'))}</button></div>
    ${LITE && !K.ager() ? '' : `<div class="set-row">GROUND_SHIFT.bin ${K.ager2() ? `<span style="color:var(--green)">${esc(t('UNLOCKED'))}</span>` : `<button class="btn primary" id="unl2">🔒 ${esc(t('UNLOCK'))}</button>`}</div>`}
    ${app && GC.harGC() ? `<div class="set-row">${esc(t('Night shift leaderboard'))} <button class="btn" id="gc">🏆 ${esc(t('SHOW'))}</button></div>` : ''}
    ${app && (!K.betald() || !K.ager2()) ? `<div class="set-row">${esc(t('Restore purchase'))} <button class="btn" id="rst">${esc(t('RESTORE'))}</button></div>` : ''}
    ${app ? `<div class="set-row">${esc(t('Rate the game'))} <a class="btn" id="rate" href="https://apps.apple.com/app/id${APP_ID}?action=write-review" target="_blank" rel="noopener">★ ${esc(t('RATE'))}</a></div>` : ''}
    <div class="set-row">${esc(t('More games from 8bitcat'))} <button class="btn" id="more">📡 ${esc(t('SHOW'))}</button></div>
    <div class="set-row">${esc(t('Erase all progress'))} <button class="btn danger" id="wipe">${esc(t('ERASE'))}</button></div>
    <div class="credits">2011 JUPITER INCIDENT${LITE ? ' LITE' : ''} ${VERSION}${app ? ' (app)' : ''}<br>${esc(t('A game by 8bitcat.'))}<br>${esc(t('A work of fiction. Halcyon, Kestrel Aerospace, Livewire and every person in the recording are invented.'))}<br>${esc(t('Endings found: {0} / {1}', antalSlut(), 4))}</div>`;
  if ($('#unl2')) $('#unl2').onclick = () => paywall2(renderSettings, 'gs_installningar');
  if ($('#gc')) $('#gc').onclick = () => GC.visaTopplista();
  $('#lng').onclick = pickLang;
  $('#guide').onclick = () => { A.blip(900, 0.03, 0.04); stat('guide_igen'); G.omstart(); boot(); };
  $('#snd').onclick = () => { S.sound = !S.sound; A.setMuted(!S.sound); save(); renderSettings(); };
  $('#vo').onclick = () => { S.voices = !S.voices; save(); renderSettings(); };
  $('#spd').onclick = () => { S.fast = !S.fast; save(); renderSettings(); };
  if ($('#unl')) $('#unl').onclick = () => paywall(renderSettings, 'installningar');
  $('#more').onclick = () => { A.blip(900, 0.03, 0.04); flerSpel(); };
  if ($('#rate')) $('#rate').addEventListener('click', () => s8((s) => s.betyg('knapp')));   // öppnar Apples skrivsida direkt
  if ($('#rst')) $('#rst').onclick = async () => { $('#rst').textContent = '…'; const r = await K.aterstall(); $('#rst').textContent = r === 'ok' ? t('UNLOCKED') : r === 'inget' ? t('NOTHING TO RESTORE') : t('TRY AGAIN'); };
  $('#wipe').onclick = () => { if (!confirm(t('Erase all progress and your handle?'))) return; const keep = { sound: S.sound, voices: S.voices }; S = { ...fresh(), ...keep }; save(); boot(); };
}

// ---------- fler spel från 8bitcat (Carl 2026-12-12, levande lista 2026-12-15) ----------
// Andra «signaler» från studion som rader i filernas stil, med Apples ikon och App Store-namn på spelarens land.
// Listan kommer från appar.8bitcat.io/flerspel via js/flerspel8.js (bara våra spel som är ute, uppdateras själv).
// Utan nät: den inbyggda listan (js/flerspel.js, css/flerspel/ – tools/flerspel.mjs) som reserv.
// Jupiter själv (full + Lite) är aldrig med. Nås från inställningarna, avbryter aldrig spelet.
const ARRAN = (a) => !String(a.bundle || '').startsWith('io.eightbitcat.jupiterincident') && a.id !== '6843643256' && a.id !== '6843678986';
const flerReserv = () => {
  const ct = LITE ? 'jupiter-incident-lite-flerspel' : 'jupiter-incident-flerspel';
  return FLERSPEL.filter((a) => !a.bara || a.bara === LANG).map((a) => ({
    id: a.id, bundle: '', namn: a.namn[LANG] || a.namn['*'], ikon: `css/flerspel/${a.id}.jpg`,
    url: `https://apps.apple.com/app/id${a.id}?pt=129555837&ct=${ct}&mt=8`,
  }));
};
async function flerSpel() {
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>📡 ${esc(t('MORE GAMES FROM 8BITCAT'))}</span><button class="x">✕</button></div>
    <div class="pz flerspel"><p class="fs-intro">${esc(t('Other signals from the same studio. Tap one to open it in the App Store.'))}</p><div id="fs"><div class="seg fs"><div class="t"><small>…</small></div></div></div></div>`;
  $('.x', ov).onclick = () => { ov.hidden = true; ov.innerHTML = ''; };
  const box = $('#fs', ov);
  let lista;
  try { lista = await window.flerspel8.hamta({ app: LITE ? 'jupiter-incident-lite' : 'jupiter-incident', bundle: BUNDLE, reserv: flerReserv() }); }
  catch { lista = flerReserv(); }
  if (!box.isConnected) return;   // stängd medan listan hämtades
  box.innerHTML = '';
  const reserv = new Map(FLERSPEL.map((a) => [a.id, `css/flerspel/${a.id}.jpg`]));
  // Saturn-rapporten 17 dec (p4): syskonspelet 2011 Saturn Incident står alltid först
  const SATURN = '6845260554';
  lista.filter(ARRAN).sort((a, b) => (b.id === SATURN) - (a.id === SATURN)).forEach((a, i) => {
    const r = el('a', 'seg fs', `<div class="fs-ik"><img src="${esc(a.ikon || reserv.get(a.id) || '')}" alt=""></div>
      <div class="t"><div>${esc(a.namn)}</div><small>SIG ${pad(i + 1)} · 8bitcat</small></div><div class="s">APP STORE ↗</div>`);
    const img = $('img', r);   // utan nät laddas inte Apples ikon: byt till den inbyggda eller dölj
    img.onerror = () => { const egen = reserv.get(a.id); if (egen && !img.src.endsWith(egen)) img.src = egen; else img.style.visibility = 'hidden'; };
    r.href = a.url || `https://apps.apple.com/app/id${a.id}`; r.target = '_blank'; r.rel = 'noopener';
    r.onclick = () => { A.blip(1200, 0.03, 0.04); s8((s) => s.flerSpel(String(a.bundle || '').split('.').pop() || a.id)); };
    box.append(r);
  });
}

// ---------- pussel ----------
let curPz = null, pzStart = 0;
// ---------- nattens signal (rapporten 19 dec, s1): ett pussel per dygn som ger ett nattinlägg, js/signal.js ----------
const sigDatum = (k) => new Date(k + 'T12:00:00').toLocaleDateString(LANG, { month: 'short', day: 'numeric' }).toUpperCase();
function signalKort() {
  const d = SIG.dag(), klar = S.signal?.[d];
  const b = el('button', 'signalkort' + (klar ? ' klar' : ''), klar
    ? `✓ ${esc(t('SIGNAL DECODED'))}<small>${esc(t('next at 03:14'))}</small>`
    : `<i></i>${esc(t("TONIGHT'S SIGNAL · {0}", sigDatum(d)))}<b>${esc(t('DECODE'))} ›</b>`);
  if (!klar) b.onclick = (e) => { e.stopPropagation(); openSignal(d); };
  return b;
}
function signalRuta() {
  const box = el('div', 'signal');
  for (const k of Object.keys(S.signal || {}).sort().slice(-3)) {
    const [u0, text] = SIG.post(k), u = sub(u0);
    box.append(el('div', 'post signalpost' + (u0 === 'hollow_hour' ? ' creepy' : ''), `<div class="u" style="color:${userCol(u)}">${esc(u)}<small>◉ ${esc(t('SIGNAL'))} · ${esc(sigDatum(k))}</small></div><div class="b">${esc(tt(text))}</div>`));
  }
  box.append(signalKort());
  return box;
}
function openSignal(d) {
  const def = SIG.pussel(d), start = Date.now();
  stat('signal_oppnad', { typ: def.type });
  A.setMusic(0); ov.hidden = false; ov.innerHTML = `<div class="ov-top"><span>◉ ${esc(t('SIGNAL'))} · ${esc(sigDatum(d))}</span><button class="x">✕</button></div><div class="pz"></div>`;
  A.setDrone(0.3);
  const pz = curPz = mountPuzzle($('.pz', ov), def, {
    segId: 0,
    onSolve: (hjalp) => {
      S.signal = { ...(S.signal || {}), [d]: true }; save();
      stat('signal_klar', { typ: def.type, sek: Math.round((Date.now() - start) / 1000), hjalp: hjalp || 'ingen', antal: Object.keys(S.signal).length });
      ov.append(el('div', 'dekodad', esc(t('DECODED')))); A.glitchSnd(0.35);
      setTimeout(() => { if (!ov.hidden) { closeOv(); if (tab !== 'thread') show('thread'); } }, 1300);   // inlägget syns sist i tråden
    },
    onFail: () => { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); },
  });
  $('.x', ov).onclick = () => { pz.stop(); closeOv(); };
}

function openPuzzle(s) {
  A.setMusic(0); ov.hidden = false; ov.innerHTML = `<div class="ov-top"><span>SEG ${pad(pos(s))} · ${s.id === 12 ? '▒▒▒▒▒▒▒▒' : esc(t(s.title))}</span><button class="x">✕</button></div><div class="pz"></div>`;
  A.setDrone(0.3); pzStart = Date.now();
  const pz = curPz = mountPuzzle($('.pz', ov), s.puzzle, {
    segId: pos(s),
    onSolve: (hjalp) => {
      stat('pussel_klar', { seg: pos(s), fil: s.fil || 1, typ: s.puzzle.type, sek: Math.round((Date.now() - pzStart) / 1000), hjalp: hjalp || 'ingen' });
      S.decoded[s.id] = true; GC.prestation('forsta');   // s6: första avkodningen
      if (s.fil === 2 && !S.tid2[s.id]) {   // avkodningstiden i fil 2 → topplistan när alla sex är klara
        S.tid2[s.id] = Math.max(1, Math.round((Date.now() - pzStart) / 1000));
        if (FIL2.every((x) => S.tid2[x.id])) GC.topplista('groundshift_tid', FIL2.reduce((a, x) => a + S.tid2[x.id], 0));
      }
      save();
      // rapporten 19 dec (a3): stämpeln DECODED och spelets glitch in i segmentet
      ov.append(el('div', 'dekodad', esc(t('DECODED')))); A.glitchSnd(0.35);
      setTimeout(() => play(s, true), 1000);
    },
    onFail: () => { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); },
  });
  $('.x', ov).onclick = () => { pz.stop(); closeOv(); };
  G.visa('puzzle', s.puzzle.type);
}
function closeOv() { A.nuSpelas(); A.stopVoice(); ov.hidden = true; ov.innerHTML = ''; A.setStatic(0); A.setTone(false); A.setDrone(0.25); show(tab); }

// ---------- spelaren ----------
let feed = null, runId = 0, skipNow = null;
function sleep(ms) { return new Promise((r) => { const tm = setTimeout(r, ms); skipNow = () => { clearTimeout(tm); r(); }; }); }
// väntar på rösten (eller tiden) – ett tryck på bilden hoppar över båda
function waitFor(promise, ms) {
  return new Promise((r) => {
    let done = false; const fin = () => { if (!done) { done = true; clearTimeout(tm); r(); } };
    const tm = setTimeout(fin, ms);
    skipNow = () => { A.stopVoice(); fin(); };
    promise.then(fin);
  });
}
// → true om någon röstfil spelades (annars väntar spelaren lästiden)
async function speak(s, idx, e) {
  const parts = voiceParts(s.id, idx, e.text);
  let any = false;
  const radio = s.kind !== 'cctv' && e.who !== 'HALCYON';  // sändningar från skeppet: Quindar-pip före och efter
  if (radio) await A.quindar();
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) { await A.sayName(S.handle || 'anon'); any = true; }
    if (parts[i] && await A.playVoice(parts[i])) any = true;
  }
  if (radio && any) A.quindar(true);
  return any;
}

// Animefilmerna (Carl 12-08: «de tre första delarna till våra iOS-appar»): film/del/tider.json säger för varje replik
// vilken tagning den ligger i och när den hörs. Finns tagningen spelas den ovanpå bilden med rösterna i, annars som förut.
let tider = null;
const hamtaTider = () => tider || (tider = fetch('film/del/tider.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
function startaFilm(v, namn) {
  return new Promise((r) => {
    let klar = false; const fin = (ok) => { if (!klar) { klar = true; clearTimeout(tm); v.oncanplay = v.onerror = null; r(ok); } };
    const tm = setTimeout(() => fin(false), 5000);
    v.oncanplay = () => fin(true); v.onerror = () => fin(false);
    v.src = `film/del/${namn}.mp4`; v.load();
  }).then((ok) => (ok ? v.play().then(() => true, () => false) : false));
}
// väntar tills filmen nått tiden t (eller tagit slut); ett tryck hoppar fram till t
function filmTill(v, t, my) {
  return new Promise((r) => {
    const fin = () => { clearInterval(iv); r(); };
    const iv = setInterval(() => { if (my !== runId || v.ended || v.paused || v.currentTime >= t) fin(); }, 60);
    skipNow = () => { try { v.currentTime = Math.min(t, v.duration || t); } catch { /* */ } fin(); };
  });
}

async function play(s, franPussel = false) {
  const my = ++runId; A.setMusic(0);
  if (!S.played[s.id]) stat('seg_start', { seg: pos(s), fil: s.fil || 1 });
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>SEG ${pad(pos(s))} · ${esc(t(s.title))}</span><button class="x">✕</button></div>
    <div class="feedwrap"><canvas></canvas><video class="film" playsinline webkit-playsinline preload="auto" hidden></video><div class="caption"></div></div>
    <div class="chat-h">${esc(s.kind === 'stream' ? t('LIVE CHAT · REPLAY') : s.kind === 'cctv' ? t('CHAT · (CAMERA HAS NO CHAT)') : t('CHANNEL'))}<span class="skiphint">${esc(t('TAP VIDEO TO SKIP'))} ›</span></div><div class="chat"></div>`;
  const cv = $('canvas', ov), cap = $('.caption', ov), chat = $('.chat', ov), film = $('video.film', ov);
  const tid = await hamtaTider(); let filmNu = '';  // tagningen som spelas just nu
  const filmAv = () => { film.pause(); film.hidden = true; film.removeAttribute('src'); filmNu = ''; };
  // medan en tagning spelas får chatten mellan replikerna inte hålla emot: väntan kortas så nästa replik hinner fram i tid
  const vila = (ms) => {
    const nm = filmNu && tid[`s${pad(s.id)}-${pad(sayIdx)}`];
    return nm && nm.film === filmNu ? Math.max(0, Math.min(ms, (nm.fran - film.currentTime) * 1000 - 150)) : ms;
  };
  feed?.stop(); feed = new Feed(cv); feed.kind = s.kind; feed.met = sub(s.met); feed.views = s.views;
  feed.label = s.kind === 'stream' ? 'livewire.tv/halcyon' : '';
  feed.setScene(s.scene); feed.resize(); feed.start(); A.nuSpelas(`SEG ${pad(pos(s))} · ${t(s.title)}`);
  if (franPussel) feed.fx('glitch', 0.7);
  // rapporten 19 dec (m1): första gången står en skylt i bildens hörn: man kan trycka på bilden för att hoppa fram
  if (!S.skipTips) {
    S.skipTips = true; save();
    const skylt = el('div', 'skylt', `${esc(t('Tap the video to skip a line.'))} ›`); $('.feedwrap', ov).append(skylt);
    setTimeout(() => skylt.classList.add('bort'), 6000); setTimeout(() => skylt.remove(), 6800);
  }
  const onR = () => feed && feed.resize(); window.addEventListener('resize', onR);
  $('.feedwrap', ov).onclick = () => { A.initAudio(); skipNow && skipNow(); };
  $('.x', ov).onclick = () => { runId++; A.stopVoice(); filmAv(); feed.stop(); window.removeEventListener('resize', onR); closeOv(); };
  A.setDrone(s.kind === 'cctv' ? 0.15 : 0.45); A.setStatic(s.kind === 'cctv' ? 0.02 : 0.05);

  const line = (cls, html, col) => { const d = el('div', 'l ' + cls, html); if (col) d.style.color = col; chat.append(d); while (chat.children.length > 120) chat.firstChild.remove(); chat.scrollTop = chat.scrollHeight; };
  const sp = S.fast ? 0.55 : 1;
  const ev = [...s.ev];
  if (s.id === 1 && S.endings.mirror) ev.splice(ev.length - 2, 0, { k: 'chat', user: '{handle}', text: 'hello chat' });
  // rapporten 19 dec (s4): andra genomspelningen – hollow_hour vet spelarens namn från början
  if (S.runs > 0 && !s.fil) ev.splice(Math.floor(ev.length * 0.6), 0, { k: 'chat', user: 'hollow_hour', text: IG.chatt(s.id) });
  // förladda segmentets röster medan bilden startar
  let sayIdx = 0;
  if (S.voices) s.ev.forEach((e) => { if (e.k === 'say') voiceParts(s.id, sayIdx++, e.text).forEach((u) => u && A.loadVoice(u)); });
  s.ev.forEach((e) => { if (e.k === 'fx' && e.name === 'voice') A.loadVoice(A.voiceFx(e.arg)); });
  sayIdx = 0;

  await sleep(700);
  for (const e of ev) {
    if (my !== runId) return;
    if (e.k === 'say') {
      const who = CREW[e.who] || { name: e.who, col: '#fff' }, idx = sayIdx++;
      // repliker på ett annat språk (e.sub): på svenska behövs ingen undertext, annars visas översättningen
      const swedish = !!e.sub, txt = swedish && LANG !== 'sv' ? sub(e.text) : tt(e.text), under = swedish && LANG !== 'sv' ? tt(e.sub) : '';
      const m = tid[`s${pad(s.id)}-${pad(idx)}`];
      if (filmNu && film.paused && !film.ended) filmAv();  // filmen stannade (avbrott) – resten som förut
      if (m && filmNu === m.film) { await filmTill(film, m.fran - 0.1, my); if (my !== runId) return; }
      cap.innerHTML = `<b style="color:${who.col}">${esc(who.name)}</b>${esc(txt)}${under ? `<i>${esc(under)}</i>` : ''}`;
      line('crew', `<span class="u">${esc(who.name)}</span>${esc(txt)}${under ? `<br><i style="color:var(--dim)">${esc(under)}</i>` : ''}`, who.col);
      if (e.who === 'HALCYON') feed.fx('glitch', 0.4);
      const readMs = (1300 + (txt.length + under.length * 0.5) * 48) * sp;
      if (m && m.forst && !filmNu) {
        film.muted = !(S.voices && S.sound);
        if (await startaFilm(film, m.film)) { filmNu = m.film; film.hidden = false; A.setStatic(0); }
      }
      if (m && filmNu === m.film) {
        // repliken finns i filmen: texten när den hörs, vänta tills den är sagd (sista repliken: tills tagningen är slut)
        await filmTill(film, m.till, my);
        if (m.sist) { await filmTill(film, m.slut, my); filmAv(); A.setStatic(s.kind === 'cctv' ? 0.02 : 0.05); }
        continue;
      }
      if (S.voices && S.sound) await waitFor(speak(s, idx, e).then((ok) => sleep0(ok ? 350 : readMs)), readMs + 20000);
      else { if (e.who === 'HALCYON') A.voice('aoe'); await sleep(readMs); }
    } else if (e.k === 'chat') {
      chatLine(line, sub(e.user), tt(e.text)); A.chatTick();
      await sleep(vila((550 + Math.random() * 450) * sp));
    } else if (e.k === 'note') {
      cap.innerHTML = `<span class="note">${esc(tt(e.text))}</span>`; line('note', esc(tt(e.text)));
      await sleep(vila(1400 * sp));
    } else if (e.k === 'flood') {
      for (let i = 0; i < e.n; i++) {
        if (my !== runId) return;
        const u = e.users === 'hollow' ? 'hollow_hour' : e.users === 'random' ? 'user' + Math.floor(1000 + Math.random() * 90000) : FANS[Math.floor(Math.random() * FANS.length)];
        chatLine(line, u, tt(e.texts[i % e.texts.length])); A.chatTick();
        await sleep(vila((140 + Math.random() * 160) * sp));
      }
    } else if (e.k === 'views') { feed.views = e.n; }
    else if (e.k === 'scene') { feed.setScene(e.o); }
    else if (e.k === 'wait') { await sleep(vila(e.ms * sp)); }
    else if (e.k === 'fx') doFx(e.name, e.arg);
    else if (e.k === 'find' && !S.found[e.id]) visaFynd(e.id, my);
  }
  if (my !== runId) return;
  const forsta = !S.played[s.id];
  S.played[s.id] = true; save(); updateBadge();
  if (forsta) {
    const n = SEGMENTS.filter((x) => S.played[x.id]).length;
    if (n === 1) stat('forsta_vinst'); else if (n === 3) stat('fil3_klar');
    // glatt ögonblick: filen avkodad och spelad färdigt, spelet står still. Inte förrän tre filer (inte för en ny
    // spelare), inte före det sista segmentets val (där kommer slutet direkt) – betyg.js håller 120 dagar mellan.
    if (s.id !== 12 && s.id !== 24) betygOgonblick('fil' + n, { ny: n < 3 });
    if (s.fil === 2) { stat('fil2_seg' + pos(s)); if (FIL2.every((x) => S.played[x.id])) GC.prestation('fil2'); }
    else if (FIL1.every((x) => S.played[x.id])) GC.prestation('fil1');
  }
  fragaOmNotiser();   // en gång, efter första spelade filen
  cap.innerHTML = `<span class="note">[ ${esc(t('END OF SEGMENT'))} ]</span>`;
  $('.skiphint', ov).hidden = true;
  // rapporten 19 dec (a4): ett andetag med brus innan knapparna glider upp
  A.setStatic(0.12); feed.fx('glitch', 0.3);
  await sleep0(1200); if (my !== runId) return;
  A.setStatic(s.kind === 'cctv' ? 0.02 : 0.05);
  const foot = el('div', 'ov-foot glid'); ov.append(foot);
  const stopFeed = () => { feed.stop(); window.removeEventListener('resize', onR); };
  if (s.id === 12) { const b = el('button', 'btn primary wide', esc(t('CONTINUE'))); b.onclick = () => { stopFeed(); choice(); }; foot.append(b); return; }
  if (s.id === 24) { const b = el('button', 'btn primary wide', esc(t('CONTINUE'))); b.onclick = () => { stopFeed(); choice2(); }; foot.append(b); return; }
  // rapporten 19 dec (u3): nästa segment direkt med en fylld knapp; tråden finns kvar under
  const lista = s.fil === 2 ? FIL2 : FIL1, nasta = lista[lista.indexOf(s) + 1];
  if (nasta && forsta) nyss = nasta.id;
  const nNew = allPosts().length - S.seen;
  const tillTrad = () => { stopFeed(); ov.hidden = true; ov.innerHTML = ''; show('thread'); };
  if (nasta) {
    const st = segState(nasta), last = (nasta.fil === 2 ? K.last2(nasta.id) : K.last(nasta.id)) && st !== 'done';
    const oppna = () => { A.stopVoice(); nyss = null; if (segState(nasta) === 'next') openPuzzle(nasta); else play(nasta); };
    const bn = el('button', 'btn primary wide fill', esc(last ? t('NEXT: SEG {0}', pad(pos(nasta))) + ' · 🔒 ' + t('UNLOCK') : st === 'next' ? t('NEXT: DECODE SEG {0}', pad(pos(nasta))) : t('NEXT: SEG {0}', pad(pos(nasta)))));
    bn.onclick = () => { stopFeed(); if (last) (nasta.fil === 2 ? paywall2 : paywall)(oppna, nasta.fil === 2 ? 'gs_slut' + pos(s) : 'slut' + pos(s), () => show(tab)); else oppna(); };
    foot.append(bn);
    // rapporten 19 dec (p2): i Lite visas spärren av sig själv en gång när segment 3 är slut – där knackningarna börjar
    if (last && LITE && nasta.fil !== 2 && forsta && !S.sparrVisad) {
      S.sparrVisad = true; save();
      setTimeout(() => { if (my !== runId || !foot.isConnected) return; stopFeed(); paywall(oppna, 'slut' + pos(s), () => show('thread')); }, 1600);
    }
  }
  const bt = el('button', 'btn primary wide', esc(nNew > 0 ? t('OPEN THREAD ({0} new)', nNew) : t('OPEN THREAD'))); bt.onclick = tillTrad;
  const bf = el('button', 'btn wide', esc(t('BACK TO FILES'))); bf.onclick = () => { stopFeed(); closeOv(); };
  foot.append(bt, bf);
  // rapporten 19 dec (s2): dela ett ögonblick utan avslöjanden efter segment 1 och efter knackningarna, med App Store-länken
  if (DELA[s.id]) {
    const bd = el('button', 'btn wide dela', '↗ ' + esc(t('SHARE THIS MOMENT')));
    bd.onclick = async () => {
      stat('dela', { seg: pos(s) });
      const r = await window.flerspel8?.dela({ id: APP_ID, titel: '2011 Jupiter Incident', text: t(DELA[s.id]) + ' #2011JupiterIncident' });
      if (r === 'kopierad') bd.textContent = t('LINK COPIED');
    };
    foot.append(bd);
  }
}
const tx = (x) => x;   // markerar texter för i18n-nycklar.mjs som översätts först när de visas
const DELA = {
  1: tx('Who is hollow_hour? Someone leaked the black box of a lost 2011 spaceflight.'),
  13: tx('Day 210 on the Halcyon livestream. Something is knocking on the hull.'),
};
const sleep0 = (ms) => new Promise((r) => setTimeout(r, ms));

// E3: ett föremål flimrar till i bilden i sex sekunder; trycker man på det hamnar det i EVIDENCE
function visaFynd(id, my) {
  const wrap = $('.feedwrap', ov); if (!wrap) return;
  // rapporten 19 dec (a2): mitt i bilden med en ring, inte under kameraetiketten; (m7) första gången med en lapp
  const plats = [[34, 44], [64, 40], [30, 62], [68, 60], [50, 36], [56, 66]][Object.keys(FYND).indexOf(id) % 6];
  const b = el('button', 'fynd', '◆'); b.style.left = plats[0] + '%'; b.style.top = plats[1] + '%';
  const forstaFynd = !S.fyndTips;
  if (forstaFynd) { S.fyndTips = true; save(); b.append(el('span', 'fynd-lapp', esc(t('Something flickers. Tap it.')))); feed?.fx('glitch', 0.3); }
  b.setAttribute('aria-label', t('Evidence'));
  b.onclick = (ev) => {
    ev.stopPropagation(); if (my !== runId) return;
    S.found[id] = true; save(); b.remove(); A.blip(1320, 0.06, 0.06); setTimeout(() => A.blip(1760, 0.08, 0.05), 80);
    const n = Object.keys(FYND).filter((k) => S.found[k]).length;
    notis(t('EVIDENCE'), `${FYND[id].namn} · ${n}/${Object.keys(FYND).length}`, true);
    GC.prestation('fynd_' + n);
  };
  wrap.append(b); A.glitchSnd(0.15);
  setTimeout(() => b.remove(), forstaFynd ? 10000 : 6000);
}

function chatLine(line, u, text) {
  if (!u) return line('', `<span class="blank"></span>${esc(text)}`);
  const you = u === S.handle;
  line(you ? 'you' : u === 'hollow_hour' || u.startsWith('▒') ? 'hollow' : '', `<span class="u" style="${you ? '' : 'color:' + userCol(u)}">${esc(u)}</span>${esc(text)}`);
}

function doFx(name, arg) {
  if (name === 'burst') { A.burst(arg); feed.fx('burst', arg); }
  else if (name === 'sburst') A.sburst(arg);
  else if (name === 'voice') { A.voice(arg); feed.fx('glitch', 0.6); }
  else if (name === 'knock') A.knock(arg);
  else if (name === 'alarm') A.alarm(3);
  else if (name === 'glitch') { feed.fx('glitch', arg); A.glitchSnd(Math.min(2, arg)); }
  else if (name === 'dark') { feed.fx('dark'); A.setStatic(0.3); setTimeout(() => A.setStatic(0.03), 1200); }
  else if (name === 'light') feed.fx('light');
  else if (name === 'hatch') A.hatch();
  else if (name === 'burn') { A.burn(); feed.fx('burst', 2); }
  else if (name === 'static') A.setStatic(arg);
}

// ---------- slutet ----------
function choice() {
  A.setMusic(0); ov.hidden = false;
  ov.innerHTML = `<div class="end">
    <h2>HALCYON_FDR.bin</h2>
    <p>${esc(t('All {0} segments recovered.', NSEG))}<br>${esc(t('2,417,330 people are waiting for your mirror.'))}</p>
    <p class="big">${esc(t('What do you do with the file?'))}</p>
    <button class="btn danger wide" id="purge">${esc(t('PURGE FILE'))}</button>
    <button class="btn primary wide" id="mirror">${esc(t('MIRROR FILE'))}</button>
  </div>`;
  A.setDrone(0.6); A.setStatic(0.1);
  $('#purge').onclick = () => ending('purge');
  $('#mirror').onclick = () => ending('mirror');
}

async function ending(kind) {
  const E = ENDINGS[kind];
  ov.innerHTML = `<div class="end"><h2>${esc(kind === 'purge' ? t('PURGING') : t('MIRRORING'))}</h2><div class="bar"><div></div></div><p id="st"></p><div class="counter" id="cnt" ${kind === 'purge' ? 'hidden' : ''}></div></div>`;
  const bar = $('.bar div', ov), st = $('#st'), cnt = $('#cnt');
  for (let i = 1; i <= NSEG; i++) {
    bar.style.width = (i / NSEG * 100) + '%';
    st.textContent = (kind === 'purge' ? t('shredding') : t('uploading')) + ` SEG ${pad(i)}`;
    if (kind === 'mirror') { const v = Math.floor(Math.pow(i * 12 / NSEG, 4.2) * 3); cnt.textContent = fmt(v); A.chatTick(); $('#top').classList.add('mirror'); $('#topfile').textContent = '● LIVE · ' + fmt(v); }
    else A.setStatic(0.1 * (NSEG - i) / NSEG);
    A.blip(kind === 'purge' ? 300 - i * 10 : 600 + i * 40, 0.05, 0.04);
    await sleep(260);
  }
  S.ending = kind; S.endings[kind] = true; save(); GC.prestation('slut_' + kind);
  if (kind === 'purge') {
    A.setDrone(0); A.setStatic(0);
    ov.innerHTML = `<div class="end" style="background:#000"></div>`;
    await sleep(2600);
    $('.end', ov).innerHTML = `<p style="color:#6fd3ff">TYZ: ${esc(t('Thanks.'))}</p>`;
    if (S.voices) A.playVoice(`${ROSTER}/end-tack.mp3`);
    await sleep(3200);
  } else {
    A.burst(1.6); A.setDrone(0.8);
    ov.innerHTML = `<div class="end"><div class="counter">${fmt(7000000001)}</div><div class="chat" style="max-height:40vh;text-align:left"></div></div>`;
    const ch = $('.chat', ov), hc = esc(t('hello chat'));
    for (let i = 0; i < 22; i++) { const d = el('div', 'l', `<span class="u" style="color:${userCol('u' + i)}">user${Math.floor(1000 + Math.random() * 90000)}</span>${hc}`); ch.append(d); ch.scrollTop = ch.scrollHeight; A.chatTick(); await sleep(110); }
    ch.append(el('div', 'l you', `<span class="u">${esc(S.handle)}</span>${hc}`));
    await sleep(1800);
  }
  // rapporten 19 dec (m6, p5): slutets rubrik utan «2 / 2» (det finns fyra slut), och nästa fil presenteras här
  const fil2Ny = !S.played[FIL2[0].id];
  ov.innerHTML = `<div class="end">
    <h2>${esc(slutRubrik(E))}</h2>
    <p class="big">${esc(t(E.last))}</p>
    <p>${esc(t('Endings found: {0} / {1}', antalSlut(), 4))}</p>
    ${fil2Ny ? `<p class="fil2-pitch">${esc(t('A second file has surfaced: GROUND_SHIFT.bin. Christmas Eve 2011, the ground station that listened to Halcyon.'))}</p>
    <button class="btn primary wide fill" id="fil2">▶ ${esc(t('OPEN GROUND_SHIFT.bin'))}</button>` : ''}
    ${kind === 'mirror' ? `<button class="btn primary wide" id="share">${esc(t('SHARE THE FILE'))}</button>` : ''}
    <button class="btn wide" id="thr">${esc(t('OPEN THREAD'))}</button>
    <button class="btn wide" id="again">${esc(t('START OVER'))}</button>
  </div>`;
  if ($('#share')) $('#share').onclick = share;
  if ($('#fil2')) $('#fil2').onclick = () => { stat('fil2_fran_slut'); ov.hidden = true; ov.innerHTML = ''; show('files'); if (segState(FIL2[0]) === 'next') openPuzzle(FIL2[0]); else play(FIL2[0]); };
  $('#thr').onclick = () => { ov.hidden = true; ov.innerHTML = ''; show('thread'); };
  $('#again').onclick = restart;
  betygOgonblick('slut_' + kind);   // glatt ögonblick: hela filen avkodad och ett slut nått
}

const slutRubrik = (E) => t(E.title).replace(/\s*\d+\s*\/\s*\d+\s*[—–-]\s*/, ' · ');
const antalSlut = () => ['purge', 'mirror', 'seal', 'answer'].filter((k) => S.endings[k]).length;

// ---------- slutet på GROUND_SHIFT.bin (E1): förslut rullen eller öppna dörren ----------
function choice2() {
  A.setMusic(0); ov.hidden = false;
  ov.innerHTML = `<div class="end">
    <h2>GROUND_SHIFT.bin</h2>
    <p>${esc(t('All {0} segments recovered.', FIL2.length))}<br>${esc(t('Someone is knocking. Three, then one.'))}</p>
    <p class="big">${esc(t('What do you do?'))}</p>
    <button class="btn danger wide" id="seal">${esc(t('SEAL THE REEL'))}</button>
    <button class="btn primary wide" id="answer">${esc(t('ANSWER THE DOOR'))}</button>
  </div>`;
  A.setDrone(0.6); A.setStatic(0.1); A.knock([3, 1]);
  $('#seal').onclick = () => ending2('seal');
  $('#answer').onclick = () => ending2('answer');
}
async function ending2(kind) {
  const E = ENDINGS[kind];
  ov.innerHTML = `<div class="end"><h2>${esc(kind === 'seal' ? t('SEALING') : t('OPENING'))}</h2><div class="bar"><div></div></div><p id="st"></p></div>`;
  const bar = $('.bar div', ov), st = $('#st');
  for (let i = 1; i <= 7; i++) {
    bar.style.width = (i / 7 * 100) + '%';
    st.textContent = kind === 'seal' ? t('counting: {0}', '1') : t('headcount: {0}', String(i));
    if (kind === 'seal') A.knock([1]); else A.knock([3, 1]);
    await sleep(kind === 'seal' ? 700 : 420);
  }
  S.ending2 = kind; S.endings[kind] = true; save(); GC.prestation('slut_' + kind); stat('slut_' + kind);
  if (kind === 'seal') { A.setDrone(0); A.setStatic(0); ov.innerHTML = `<div class="end" style="background:#000"></div>`; await sleep(2200); $('.end', ov).innerHTML = `<p style="color:#ff9f7a">PRIYA: ${esc(t('One.'))}</p>`; await sleep(2600); }
  else { A.burst(1.2); A.setDrone(0.8); ov.innerHTML = `<div class="end"><p class="big" style="color:#ff9f7a">${esc(tt('Headcount. {handle}?'))}</p></div>`; await sleep(2400); }
  ov.innerHTML = `<div class="end">
    <h2>${esc(slutRubrik(E))}</h2>
    <p class="big">${esc(t(E.last))}</p>
    <p>${esc(t('Endings found: {0} / {1}', antalSlut(), 4))}</p>
    <button class="btn wide" id="thr">${esc(t('OPEN THREAD'))}</button>
    <button class="btn wide" id="files">${esc(t('BACK TO FILES'))}</button>
  </div>`;
  $('#thr').onclick = () => { ov.hidden = true; ov.innerHTML = ''; show('thread'); };
  $('#files').onclick = () => { ov.hidden = true; ov.innerHTML = ''; show('files'); };
  betygOgonblick('slut_' + kind);
}

// delar appens riktiga App Store-länk (apps.apple.com/app/id…), aldrig webbsidan (Carl 2026-12-15) – js/flerspel8.js
async function share() {
  const r = await window.flerspel8.dela({ id: APP_ID, titel: '2011 Jupiter Incident', text: t("I decoded the Halcyon black box. Don't listen to the last segment.") + ' #2011JupiterIncident' });
  if (r === 'kopierad' && $('#share')) $('#share').textContent = t('LINK COPIED');
}

function restart() {
  for (const x of FIL1) { delete S.decoded[x.id]; delete S.played[x.id]; }   // fil 2 och samlingen ligger kvar
  if (S.svar) for (const x of FIL1) delete S.svar[x.id];   // s3: nya svar i nästa genomspelning
  S.forraSlut = S.ending || S.forraSlut;   // s4: tråden och chatten minns förra slutet
  S.scares = {}; S.seen = 0; S.ending = null; S.runs++; save();
  $('#top').classList.remove('mirror'); $('#topfile').textContent = 'HALCYON_FDR.bin';
  ov.hidden = true; ov.innerHTML = ''; show('thread');
}

// ---------- test/genvägar: ?seg=5 spelar ett segment, ?pz=3 öppnar ett pussel, ?unlock=all, ?lang=sv ----------
window.__jup = { get S() { return S; }, solve: () => curPz && curPz.solve(), SEGMENTS, play: (id) => play(SEGMENTS[id - 1]), puzzle: (id) => openPuzzle(SEGMENTS[id - 1]), ending, choice, paywall, show, choice2, ending2, paywall2, fynd: (id) => visaFynd(id, runId), niva: () => A.niva(), opp: false };
if (Q.get('unlock') === 'all') { window.__jup.opp = true; SEGMENTS.forEach((s) => { S.decoded[s.id] = true; S.played[s.id] = true; }); S.handle ||= 'tester'; }
if (Q.get('paid') === '1') window.__jup.opp = true;
if (Q.get('voices') === '0') S.voices = false;
if (Q.get('guide') === '0') S.guide = { av: true };   // proven som inte testar guiden
if (Q.get('seg')) { window.__jup.opp = true; S.handle ||= 'tester'; show('files'); play(SEGMENTS[+Q.get('seg') - 1]); }
else if (Q.get('pz')) { window.__jup.opp = true; S.handle ||= 'tester'; show('files'); openPuzzle(SEGMENTS[+Q.get('pz') - 1]); }
else if (Q.get('screen')) { S.handle ||= 'tester'; show(Q.get('screen')); }
else boot();
// rita om bara den vy som faktiskt visas (annars hoppade appen över start och namnval när köpkontrollen svarade)
K.startKop(() => { if (!ov.hidden) return; if (tab === 'files' && $('#segs')) show('files'); else if (tab === 'settings' && $('#wipe')) show('settings'); });
startaAppuppdatering();
GC.startaGC();
// spelare från före Game Center (1.4): ge det de redan klarat (Game Center ignorerar en prestation som redan finns)
if (GC.harGC()) {
  if (FIL1.every((x) => S.played[x.id])) GC.prestation('fil1');
  if (FIL2.every((x) => S.played[x.id])) GC.prestation('fil2');
  for (const k of ['purge', 'mirror', 'seal', 'answer']) if (S.endings[k]) GC.prestation('slut_' + k);
  if (S.endings.reel15) GC.prestation('reel15');
  const nf = Object.keys(FYND).filter((k) => S.found[k]).length;
  if (nf >= 1) GC.prestation('fynd_1');
  if (nf >= Object.keys(FYND).length) GC.prestation('fynd_6');
  if (Object.keys(S.decoded || {}).length) GC.prestation('forsta');
  if (dok3()) GC.prestation('dok3');
  if (S.klocka) GC.prestation('klocka');
}
startaNotiser(() => ({ spelade: SEGMENTS.filter((s) => S.played[s.id]).length, totalt: NSEG, slut: !!S.ending }));
