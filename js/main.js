// 2011 JUPITER INCIDENT – spelets skal: start, forumnamn, filerna, tråden, spelaren, pusslen och sluten.
import { VERSION, SHARE_URL, SAVE_KEY } from './config.js';
import { SEGMENTS, INTRO_POSTS, ENDINGS, CREW, FANS } from './story.js';
import { Feed, fmt } from './feed.js';
import { mountPuzzle } from './puzzles.js';
import * as A from './audio.js';
import { startaAppuppdatering } from './appuppdatering.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view'), ov = $('#overlay'), tabs = $('#tabs');
const Q = new URLSearchParams(location.search);

// ---------- sparfil ----------
const fresh = () => ({ v: 1, handle: '', decoded: {}, played: {}, seen: 0, ending: null, endings: {}, sound: true, fast: false, runs: 0 });
let S;
try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') }; } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch {} };
A.setMuted(!S.sound);

const today = () => new Date().toISOString().slice(0, 10);
const sub = (s) => String(s).replaceAll('{handle}', S.handle || 'anon').replaceAll('{today}', today());

// ---------- klocka ----------
setInterval(() => { $('#clock').textContent = new Date().toTimeString().slice(0, 5); }, 1000);
$('#clock').textContent = new Date().toTimeString().slice(0, 5);

// ---------- trådens inlägg ----------
function allPosts() {
  const out = INTRO_POSTS.map((p) => ({ p, seg: 0 }));
  for (const s of SEGMENTS) if (S.played[s.id]) s.posts.forEach((p) => out.push({ p, seg: s.id }));
  if (S.ending) ENDINGS[S.ending].posts.forEach((p) => out.push({ p, seg: 99 }));
  return out;
}
function updateBadge() { const n = allPosts().length - S.seen; const b = $('#badge'); b.hidden = n <= 0; b.textContent = n; }

// ---------- flikar ----------
let tab = 'files';
tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; A.initAudio(); A.blip(800, 0.03, 0.04); show(b.dataset.tab); });
function show(t) {
  tab = t; tabs.hidden = false;
  tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  view.scrollTop = 0;
  ({ files: renderFiles, thread: renderThread, settings: renderSettings })[t]();
  updateBadge();
}

// ---------- start ----------
function boot() {
  tabs.hidden = true;
  view.innerHTML = `<div class="boot">
    <div class="feedwrap bootfeed"><canvas id="bootcv"></canvas></div>
    <h1><small>A FOUND-FOOTAGE HORROR GAME</small>2011 JUPITER<br>INCIDENT</h1>
    <p class="warn">A work of fiction. Any resemblance to real missions or people is coincidental. Contains themes of death and psychological horror. Best with headphones.</p>
    <div class="log" id="bootlog"></div>
    <button class="btn primary wide" id="go">TAP TO CONNECT</button>
  </div>`;
  feed?.stop(); feed = new Feed($('#bootcv')); feed.kind = 'none'; feed.staticBase = 0.12; feed.setScene({ s: 'jupiter', ship: 1 }); feed.resize(); feed.start();
  $('#go').onclick = async () => {
    A.initAudio(); feed.fx('glitch', 1.5); A.setDrone(0.5); A.setStatic(0.15);
    $('#go').hidden = true;
    const lines = ['> connecting to /deepsig/ ...', '> tor circuit ok', '> mirror 41 of 2,417 ... ok', '> HALCYON_FDR.bin  4.1 GB  sha1 mismatch', '> 11 of 12 segments CORRUPTED'];
    for (const l of lines) { $('#bootlog').textContent += l + '\n'; A.blip(1400, 0.02, 0.03); await sleep(380); }
    await sleep(500); A.setStatic(0.04);
    feed.stop();
    if (!S.handle) askHandle(); else show('files');
  };
}

function askHandle() {
  const def = 'anon_' + String(Math.floor(1000 + Math.random() * 9000));
  view.innerHTML = `<div class="boot">
    <p>/deepsig/ is an anonymous board for people who chase strange signals. Choose a handle for the thread.</p>
    <input class="handle-in" id="h" maxlength="16" value="${def}" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p style="font-size:11px">Letters, numbers and _ . Others on the board will see it.</p>
    <button class="btn primary wide" id="ok">JOIN THE THREAD</button>
  </div>`;
  const ok = () => {
    const v = $('#h').value.trim().replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if (v.length < 2) { $('#h').classList.add('shake'); setTimeout(() => $('#h').classList.remove('shake'), 300); return; }
    S.handle = v; save(); A.blip(990, 0.06, 0.06); show('thread');
  };
  $('#ok').onclick = ok; $('#h').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
}

// ---------- filerna ----------
function segState(s) {
  if (S.played[s.id]) return 'done';
  if (S.decoded[s.id]) return 'ready';
  const prev = SEGMENTS.find((x) => x.id === s.id - 1);
  if (!prev || S.played[prev.id]) return 'next';
  return 'locked';
}
function renderFiles() {
  const nDone = SEGMENTS.filter((s) => S.played[s.id]).length;
  view.innerHTML = `<div class="sec-h">HALCYON_FDR.bin · ${nDone}/12 RECOVERED</div>
    <div class="fileinfo">Flight data recorder · <b>Halcyon</b> · Kestrel Aerospace / Livewire<br>Jovian flyby, 2011 · crew of 5 · status: <b>LOST</b></div>
    <div id="segs"></div>`;
  const box = $('#segs');
  for (const s of SEGMENTS) {
    const st = segState(s), hide = s.id === 12 && !S.decoded[12];
    const label = { done: '▶ REPLAY', ready: '▶ PLAY', next: s.puzzle.type === 'key' ? 'ENCRYPTED' : 'DECODE', locked: 'CORRUPTED' }[st];
    const b = el('button', 'seg ' + st, `<div class="n">${String(s.id).padStart(2, '0')}</div>
      <div class="t"><div>${hide ? '▒▒▒▒▒▒▒▒' : esc(s.title)}</div><small>${hide ? '▒▒▒ ▒▒▒▒' : esc(sub(s.met) + ' · ' + sub(s.date))}</small></div>
      <div class="s">${label}</div>`);
    b.onclick = () => {
      A.initAudio();
      if (st === 'locked') { A.glitchSnd(0.4); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 300); return; }
      if (st === 'next') openPuzzle(s); else play(s);
    };
    box.append(b);
  }
  if (S.ending) { const b = el('button', 'btn wide', 'START OVER (new run)'); b.onclick = restart; box.append(b); }
}

// ---------- tråden ----------
let threadAnim = 0;
async function renderThread() {
  const my = ++threadAnim;
  view.innerHTML = `<div class="th-h"><b>/deepsig/</b> › HALCYON_FDR.bin – decoding thread<br>posting as <b style="color:var(--amber)">${esc(S.handle)}</b></div><div id="posts"></div>`;
  const box = $('#posts'), posts = allPosts();
  const addPost = ({ p: [u, b] }, i) => {
    const creepy = u.startsWith('▒') || /hi chat :\)/.test(b) || b === 'three, then one' || b === "it's smiling";
    const ago = Math.max(1, (posts.length - i) * 7 + (u.length % 5));
    const d = el('div', 'post' + (creepy ? ' creepy' : ''), `<div class="u" style="color:${userCol(u)}">${esc(u)}<small>${ago < 60 ? ago + 'm' : Math.floor(ago / 60) + 'h'} ago</small></div><div class="b">${esc(sub(b))}</div>`);
    box.append(d);
  };
  S.seen = Math.max(S.seen, posts.length - 4); save(); updateBadge();
  posts.slice(0, S.seen).forEach(addPost);
  for (let i = S.seen; i < posts.length; i++) {
    if (my !== threadAnim || tab !== 'thread') return;
    const ty = el('div', 'typing', `${esc(posts[i].p[0])} is typing<span class="blink">…</span>`); box.append(ty);
    view.scrollTop = view.scrollHeight;
    await sleep(Math.min(2200, 600 + posts[i].p[1].length * 14) * (S.fast ? 0.4 : 1));
    if (my !== threadAnim) return;
    ty.remove(); addPost(posts[i], i); A.blip(posts[i].p[0].startsWith('▒') ? 200 : 1600, 0.04, 0.04);
    S.seen = i + 1; save(); updateBadge(); view.scrollTop = view.scrollHeight;
  }
  if (my !== threadAnim) return;
  const next = SEGMENTS.find((s) => segState(s) === 'next' || segState(s) === 'ready');
  if (next && !S.ending) { const b = el('button', 'btn primary wide', next.id === 1 ? 'OPEN THE FILE' : `CONTINUE: SEG ${String(next.id).padStart(2, '0')}`); b.onclick = () => show('files'); box.append(b); }
  view.scrollTop = view.scrollHeight;
}

function userCol(u) {
  if (u === S.handle) return 'var(--amber)';
  if (u.startsWith('▒') || u === 'hollow_hour') return '#e8e2d0';
  let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h},65%,68%)`;
}

// ---------- inställningar ----------
function renderSettings() {
  view.innerHTML = `<div class="sec-h">SETTINGS</div>
    <div class="set-row">Sound <button class="btn" id="snd">${S.sound ? 'ON' : 'OFF'}</button></div>
    <div class="set-row">Text speed <button class="btn" id="spd">${S.fast ? 'FAST' : 'NORMAL'}</button></div>
    <div class="set-row">Board handle <span style="color:var(--amber)">${esc(S.handle)}</span></div>
    <div class="set-row">Erase all progress <button class="btn danger" id="wipe">ERASE</button></div>
    <div class="credits">2011 JUPITER INCIDENT ${VERSION}${window.Capacitor?.isNativePlatform?.() ? ' (app)' : ''}<br>A game by 8bitcat.<br>A work of fiction. Halcyon, Kestrel Aerospace, Livewire and every person in the recording are invented.<br>Endings found: ${Object.keys(S.endings).length} / 2</div>`;
  $('#snd').onclick = () => { S.sound = !S.sound; A.setMuted(!S.sound); save(); renderSettings(); };
  $('#spd').onclick = () => { S.fast = !S.fast; save(); renderSettings(); };
  $('#wipe').onclick = () => { if (!confirm('Erase all progress and your handle?')) return; S = fresh(); save(); boot(); };
}

// ---------- pussel ----------
let curPz = null;
function openPuzzle(s) {
  ov.hidden = false; ov.innerHTML = `<div class="ov-top"><span>SEG ${String(s.id).padStart(2, '0')} · ${s.id === 12 ? '▒▒▒▒▒▒▒▒' : esc(s.title)}</span><button class="x">✕</button></div><div class="pz"></div>`;
  A.setDrone(0.3);
  const pz = curPz = mountPuzzle($('.pz', ov), s.puzzle, {
    segId: s.id,
    onSolve: () => { S.decoded[s.id] = true; save(); setTimeout(() => play(s), 500); },
    onFail: () => { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); },
  });
  $('.x', ov).onclick = () => { pz.stop(); closeOv(); };
}
function closeOv() { ov.hidden = true; ov.innerHTML = ''; A.setStatic(0); A.setTone(false); A.setDrone(0.25); show(tab); }

// ---------- spelaren ----------
let feed = null, runId = 0, skipNow = null;
function sleep(ms) { return new Promise((r) => { const t = setTimeout(r, ms); skipNow = () => { clearTimeout(t); r(); }; }); }

async function play(s) {
  const my = ++runId;
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-top"><span>SEG ${String(s.id).padStart(2, '0')} · ${esc(s.title)}</span><button class="x">✕</button></div>
    <div class="feedwrap"><canvas></canvas><div class="caption"></div></div>
    <div class="chat-h">${s.kind === 'stream' ? 'LIVE CHAT · REPLAY' : s.kind === 'cctv' ? 'CHAT · (CAMERA HAS NO CHAT)' : 'CHANNEL'}<span class="skiphint">TAP VIDEO TO SKIP ›</span></div><div class="chat"></div>`;
  const cv = $('canvas', ov), cap = $('.caption', ov), chat = $('.chat', ov);
  feed?.stop(); feed = new Feed(cv); feed.kind = s.kind; feed.met = sub(s.met); feed.views = s.views;
  feed.label = s.kind === 'stream' ? 'livewire.tv/halcyon' : '';
  feed.setScene(s.scene); feed.resize(); feed.start();
  const onR = () => feed && feed.resize(); window.addEventListener('resize', onR);
  $('.feedwrap', ov).onclick = () => { A.initAudio(); skipNow && skipNow(); };
  $('.x', ov).onclick = () => { runId++; feed.stop(); window.removeEventListener('resize', onR); closeOv(); };
  A.setDrone(s.kind === 'cctv' ? 0.15 : 0.45); A.setStatic(s.kind === 'cctv' ? 0.02 : 0.05);

  const line = (cls, html, col) => { const d = el('div', 'l ' + cls, html); if (col) d.style.color = col; chat.append(d); while (chat.children.length > 120) chat.firstChild.remove(); chat.scrollTop = chat.scrollHeight; };
  const sp = S.fast ? 0.55 : 1;
  const ev = [...s.ev];
  if (s.id === 1 && S.endings.mirror) ev.splice(ev.length - 2, 0, { k: 'chat', user: '{handle}', text: 'hello chat' });

  await sleep(700);
  for (const e of ev) {
    if (my !== runId) return;
    if (e.k === 'say') {
      const who = CREW[e.who] || { name: e.who, col: '#fff' }, txt = sub(e.text);
      cap.innerHTML = `<b style="color:${who.col}">${esc(who.name)}</b>${esc(txt)}${e.sub ? `<i>${esc(e.sub)}</i>` : ''}`;
      line('crew', `<span class="u">${esc(who.name)}</span>${esc(txt)}${e.sub ? `<br><i style="color:var(--dim)">${esc(e.sub)}</i>` : ''}`, who.col);
      if (e.who === 'HALCYON') { A.voice('aoe'); feed.fx('glitch', 0.4); }
      await sleep((1300 + (txt.length + (e.sub ? e.sub.length * 0.5 : 0)) * 48) * sp);
    } else if (e.k === 'chat') {
      chatLine(line, sub(e.user), sub(e.text)); A.chatTick();
      await sleep((550 + Math.random() * 450) * sp);
    } else if (e.k === 'note') {
      cap.innerHTML = `<span class="note">${esc(sub(e.text))}</span>`; line('note', esc(sub(e.text)));
      await sleep(1400 * sp);
    } else if (e.k === 'flood') {
      for (let i = 0; i < e.n; i++) {
        if (my !== runId) return;
        const u = e.users === 'hollow' ? 'hollow_hour' : e.users === 'random' ? 'user' + Math.floor(1000 + Math.random() * 90000) : FANS[Math.floor(Math.random() * FANS.length)];
        chatLine(line, u, e.texts[i % e.texts.length]); A.chatTick();
        await sleep((140 + Math.random() * 160) * sp);
      }
    } else if (e.k === 'views') { feed.views = e.n; }
    else if (e.k === 'scene') { feed.setScene(e.o); }
    else if (e.k === 'wait') { await sleep(e.ms * sp); }
    else if (e.k === 'fx') doFx(e.name, e.arg);
  }
  if (my !== runId) return;
  const first = !S.played[s.id];
  S.played[s.id] = true; save(); updateBadge();
  cap.innerHTML = '<span class="note">[ END OF SEGMENT ]</span>';
  $('.skiphint', ov).hidden = true;
  const foot = el('div', 'ov-foot'); ov.append(foot);
  if (s.id === 12) { const b = el('button', 'btn primary wide', 'CONTINUE'); b.onclick = () => { feed.stop(); window.removeEventListener('resize', onR); choice(); }; foot.append(b); return; }
  const nNew = allPosts().length - S.seen;
  const bt = el('button', 'btn primary wide', nNew > 0 ? `OPEN THREAD (${nNew} new)` : 'OPEN THREAD'); bt.onclick = () => { feed.stop(); window.removeEventListener('resize', onR); ov.hidden = true; ov.innerHTML = ''; show('thread'); };
  const bf = el('button', 'btn wide', 'BACK TO FILES'); bf.onclick = () => { feed.stop(); window.removeEventListener('resize', onR); closeOv(); };
  foot.append(bt, bf); void first;
}

function chatLine(line, u, t) {
  if (!u) return line('', `<span class="blank"></span>${esc(t)}`);
  const you = u === S.handle;
  line(you ? 'you' : u === 'hollow_hour' || u.startsWith('▒') ? 'hollow' : '', `<span class="u" style="${you ? '' : 'color:' + userCol(u)}">${esc(u)}</span>${esc(t)}`);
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
  ov.hidden = false;
  ov.innerHTML = `<div class="end">
    <h2>HALCYON_FDR.bin</h2>
    <p>All 12 segments recovered.<br>2,417,330 people are waiting for your mirror.</p>
    <p class="big">What do you do with the file?</p>
    <button class="btn danger wide" id="purge">PURGE FILE</button>
    <button class="btn primary wide" id="mirror">MIRROR FILE</button>
  </div>`;
  A.setDrone(0.6); A.setStatic(0.1);
  $('#purge').onclick = () => ending('purge');
  $('#mirror').onclick = () => ending('mirror');
}

async function ending(kind) {
  const E = ENDINGS[kind];
  ov.innerHTML = `<div class="end"><h2>${kind === 'purge' ? 'PURGING' : 'MIRRORING'}</h2><div class="bar"><div></div></div><p id="st"></p><div class="counter" id="cnt" ${kind === 'purge' ? 'hidden' : ''}></div></div>`;
  const bar = $('.bar div', ov), st = $('#st'), cnt = $('#cnt');
  for (let i = 1; i <= 12; i++) {
    bar.style.width = (i / 12 * 100) + '%';
    st.textContent = (kind === 'purge' ? 'shredding' : 'uploading') + ` SEG ${String(i).padStart(2, '0')}`;
    if (kind === 'mirror') { const v = Math.floor(Math.pow(i, 4.2) * 3); cnt.textContent = fmt(v); A.chatTick(); $('#top').classList.add('mirror'); $('#topfile').textContent = '● LIVE · ' + fmt(v); }
    else A.setStatic(0.1 * (12 - i) / 12);
    A.blip(kind === 'purge' ? 300 - i * 10 : 600 + i * 40, 0.05, 0.04);
    await sleep(380);
  }
  S.ending = kind; S.endings[kind] = true; save();
  if (kind === 'purge') {
    A.setDrone(0); A.setStatic(0);
    ov.innerHTML = `<div class="end" style="background:#000"></div>`;
    await sleep(2600);
    $('.end', ov).innerHTML = `<p style="color:#6fd3ff">NILZ: Tack.</p><p style="font-size:12px">(Thanks.)</p>`;
    await sleep(3200);
  } else {
    A.burst(1.6); A.setDrone(0.8);
    ov.innerHTML = `<div class="end"><div class="counter">${fmt(7000000001)}</div><div class="chat" style="max-height:40vh;text-align:left"></div></div>`;
    const ch = $('.chat', ov);
    for (let i = 0; i < 22; i++) { const d = el('div', 'l', `<span class="u" style="color:${userCol('u' + i)}">user${Math.floor(1000 + Math.random() * 90000)}</span>hello chat`); ch.append(d); ch.scrollTop = ch.scrollHeight; A.chatTick(); await sleep(110); }
    ch.append(el('div', 'l you', `<span class="u">${esc(S.handle)}</span>hello chat`));
    await sleep(1800);
  }
  ov.innerHTML = `<div class="end">
    <h2>${E.title}</h2>
    <p class="big">${esc(E.last)}</p>
    <p>Endings found: ${Object.keys(S.endings).length} / 2</p>
    ${kind === 'mirror' ? '<button class="btn primary wide" id="share">SHARE THE FILE</button>' : ''}
    <button class="btn wide" id="thr">OPEN THREAD</button>
    <button class="btn wide" id="again">START OVER</button>
  </div>`;
  if ($('#share')) $('#share').onclick = share;
  $('#thr').onclick = () => { ov.hidden = true; ov.innerHTML = ''; show('thread'); };
  $('#again').onclick = restart;
}

async function share() {
  const data = { title: '2011 Jupiter Incident', text: 'I decoded the Halcyon black box. Don\'t listen to the last segment. #2011JupiterIncident', url: SHARE_URL };
  try { if (navigator.share) { await navigator.share(data); return; } } catch { return; }
  try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); $('#share').textContent = 'LINK COPIED'; } catch { $('#share').textContent = SHARE_URL; }
}

function restart() {
  S.decoded = {}; S.played = {}; S.seen = 0; S.ending = null; S.runs++; save();
  $('#top').classList.remove('mirror'); $('#topfile').textContent = 'HALCYON_FDR.bin';
  ov.hidden = true; ov.innerHTML = ''; show('thread');
}

// ---------- test/genvägar: ?seg=5 spelar ett segment, ?pz=3 öppnar ett pussel, ?unlock=all ----------
window.__jup = { get S() { return S; }, solve: () => curPz && curPz.solve(), SEGMENTS, play: (id) => play(SEGMENTS[id - 1]), puzzle: (id) => openPuzzle(SEGMENTS[id - 1]), ending, choice };
if (Q.get('unlock') === 'all') { SEGMENTS.forEach((s) => { S.decoded[s.id] = true; S.played[s.id] = true; }); S.handle ||= 'tester'; }
if (Q.get('seg')) { S.handle ||= 'tester'; show('files'); play(SEGMENTS[+Q.get('seg') - 1]); }
else if (Q.get('pz')) { S.handle ||= 'tester'; show('files'); openPuzzle(SEGMENTS[+Q.get('pz') - 1]); }
else if (Q.get('screen')) { S.handle ||= 'tester'; show(Q.get('screen')); }
else boot();
startaAppuppdatering();
