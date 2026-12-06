// Växlar Xcode-projektet mellan fullversionen och Lite-appen (Carl 2026-12-06: «skapa lite appen exakt kopia av den
// första fast den ska vara gratis och ge spelaren det första minipusslet»). Samma mönster som mobilfabriken/variant.mjs.
//   full = 2011 Jupiter Incident        io.eightbitcat.jupiterincident        (repots standard)
//   lite = 2011 Jupiter Incident Lite   io.eightbitcat.jupiterincident.lite   (Apple ID 6843678986)
// Codemagic-workflowen ios-lite kör `node app/tools/variant.mjs lite` före bygget; spelet får LITE = true via
// APPVARIANT=lite i app/build.mjs. I repot ligger alltid full.
//   node app/tools/variant.mjs <full|lite>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const V = process.argv[2];
const X = { full: { bundle: 'io.eightbitcat.jupiterincident', namn: '2011 Jupiter Incident', visas: '2011 Jupiter Incident' },
  lite: { bundle: 'io.eightbitcat.jupiterincident.lite', namn: '2011 Jupiter Incident Lite', visas: 'Jupiter Lite' } }[V];
if (!X) { console.log('använd: node app/tools/variant.mjs <full|lite>'); process.exit(1); }
const rw = (rel, fn) => { const f = path.join(APP, rel); fs.writeFileSync(f, fn(fs.readFileSync(f, 'utf8'))); };
rw('capacitor.config.json', (s) => JSON.stringify({ ...JSON.parse(s), appId: X.bundle, appName: X.namn }, null, 2) + '\n');
rw('ios/App/App.xcodeproj/project.pbxproj', (s) => s.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${X.bundle};`));
rw('ios/App/App/Info.plist', (s) => s.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${X.visas}$2`));
if (V === 'lite') {
  const XC = path.join(APP, 'ios/App/App/Assets.xcassets');
  fs.copyFileSync(path.join(APP, 'variant/lite/AppIcon.png'), path.join(XC, 'AppIcon.appiconset/AppIcon-512@2x.png'));
}
const ok = fs.readFileSync(path.join(APP, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8').includes(`PRODUCT_BUNDLE_IDENTIFIER = ${X.bundle};`);
console.log(ok ? `✓ ${V}: ${X.bundle} «${X.visas}»` : '✗ bundle-id sattes inte'); process.exit(ok ? 0 : 1);
