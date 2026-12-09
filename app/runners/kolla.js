// Bakgrundskollen (@capacitor/background-runner): iOS väcker den några gånger om dygnet (BGTaskScheduler).
// Den läser version.json och visar släppnotisen (`notis`) en gång per ny version, i spelarens språk.
// Appen skickar «satt» vid varje start: vilken version som körs, språket och om notiser är tillåtna (js/notiser.js).
// Körs i en egen JS-miljö utan DOM och localStorage: bara fetch, CapacitorKV och CapacitorNotifications.
const WEBB = 'https://8bitcat.github.io/jupiter-incident/version.json';
const las = (k) => { try { const r = CapacitorKV.get(k); return r && typeof r === 'object' ? r.value : r; } catch (e) { return null; } };
const nyare = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

addEventListener('satt', (resolve, reject, args) => {
  try {
    if (args && args.version) CapacitorKV.set('version', String(args.version));
    if (args && args.lang) CapacitorKV.set('lang', String(args.lang));
    CapacitorKV.set('pa', args && args.pa ? '1' : '0');
    resolve();
  } catch (e) { reject(e); }
});

addEventListener('kolla', async (resolve, reject) => {
  try {
    if (las('pa') !== '1') return resolve();
    const har = las('version') || '0', lang = las('lang') || 'en';
    const r = await fetch(WEBB + '?t=' + Date.now());
    if (!r.ok) return resolve();
    const j = await r.json();
    // notis.id = versionen som notisen kom med; den ligger kvar i version.json tills nästa notis
    const ns = j.notis;
    if (!ns || !ns.id || !nyare(ns.id, har) || las('notifierad') === ns.id) return resolve();
    const n = ns[lang] || ns.en;
    if (n && n.title && n.body) {
      CapacitorNotifications.schedule([{ id: 2013, title: n.title, body: n.body, scheduleAt: new Date(Date.now() + 2000) }]);
      CapacitorKV.set('notifierad', ns.id);
    }
    resolve();
  } catch (e) { reject(e); }
});
