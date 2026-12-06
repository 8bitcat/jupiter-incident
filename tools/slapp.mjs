// Släpp en ny spelversion till webben OCH till iPhone-appen (självuppdatering, inget nytt App Store-bygge):
//   node tools/slapp.mjs 0.1.1 "Vad som är nytt"
// Sätter versionen i js/config.js + version.json, committar, taggar v<version>, pushar (Pages = webben) och
// laddar upp spelpaketet till GitHub-releasen. Appen hämtar det vid nästa start och byter till det starten därpå.
// Kör tools/play-test.mjs först.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [V, title = ''] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(V || '')) { console.log('använd: node tools/slapp.mjs 0.1.1 "Vad som är nytt"'); process.exit(1); }
const cfg = path.join(ROOT, 'js', 'config.js');
fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/VERSION = '[^']+'/, `VERSION = '${V}'`));
fs.writeFileSync(path.join(ROOT, 'version.json'), JSON.stringify({ version: V, title }, null, 2) + '\n');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: 'inherit' });
git('add', '-A');
git('commit', '-q', '-m', `chore(release): ${V}${title ? ' – ' + title : ''}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`);
git('tag', `v${V}`);
git('push', '-q'); git('push', '-q', 'origin', `v${V}`);
execFileSync(process.execPath, [path.join(ROOT, 'app', 'paket.mjs')], { stdio: 'inherit' });
console.log(`✓ ${V} släppt: webben om ~1 min, appen vid nästa start (+ en omstart)`);
