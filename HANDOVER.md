# HANDOVER – Jupiter Incident (2026-12-19, avslutande)

Skriven av sessionen `kingensdator-jazzy-pancake` efter tornets uppdrag «köp- och felmätningen» (start-1797642329939.txt).
Fönstret stängs av kontrolltornet. Inga bakgrundsskal, vakter, loopar eller testservrar körs från sessionen.

## Läget nu (kollat 12-19)

| Vad | Status |
|---|---|
| **Full 1.4 (bygge 9)** | **READY_FOR_SALE**. `groundshift` APPROVED, `fullfile` DEVELOPER_REMOVED_FROM_SALE med flit (fullversionen är betalapp, köpet visas aldrig) |
| **Lite 1.6 (bygge 7)** | **READY_FOR_SALE**. `lite.fullfile` + `lite.groundshift`, eventet «The Night Shift» PUBLISHED |
| **Webben + OTA** | **0.8.2** (b4eb309): stats8 format 2 (köp- och felmätningen), GROUND_SHIFT-rösterna, Saturn först i Fler spel, notisen groundshift.json |
| App Privacy (båda bundle-id) | Device ID, Product Interaction, Other Diagnostic Data, Purchase History. Alla Analytics, inte kopplade, ingen spårning, publicerat |
| Animefilmerna | Sats 1/6 klar men **ocommittad** i `film/del/*.mp4` + `tider.json` (hölls utanför 0.8.2 med stash, nu tillbaka i arbetskatalogen). job-000130 (sats 2, `natt io`) **PAUSED** sedan 12-16 (ingen process) |

## Klart i den här omgången

- Köpmätningen. Butiksplatserna är `seg` (spärren vid låst segment), `installningar`, `gs_seg` och `gs_installningar`. Varje köp mäts med kopStart, sedan kop (pris och valuta) eller kopAvbrutet/kopVantar/kopFel. aterstall räknas bara vid tryck.
- Lite: `full_visad`/`full_tryck` med plats, och `?pt=129555837&ct=jil-full&mt=8` på «GET THE FULL VERSION».
- flerSpel- och betyg-händelserna (visad, knapp). Detaljer finns i `BESLUT.md`, avsnittet «Köp- och felmätningen».
- Provet `tools/kop-test.mjs lite|full` ger alla ✓. Med `SERVER=1` skickar det till `prov-jupiter` och raderar bara det. `tools/play-test.mjs mirror` ger alla ✓.
- Svarat till App Store-läget och «Flytt av iPhone-appar», och klart.mjs är skickat till tornet.

## Väntar

- **Inget hos Apple.** Ingen version eller inget köp ligger i granskning.
- **Grafikkortet:** animefilmerna sats 2–6 är inte köade som körande (job-000130 är PAUSED).

## Nästa steg (när sessionen väcks)

1. **Animefilmerna sats 2:** starta fristående:
   `powershell -NoProfile -Command "Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='cmd.exe /c D:\GamesProjects\jupiter-incident\tools\out\anime-sats-start.cmd job-000130 2'}"`.
   Kolla sedan med `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs visa job-000130` att den står QUEUED/RUNNING med en process.
   Satserna 3 (`logg samtal maya sluss`), 4 (`stang teori paket`), 5 (`sista europa`) och 6 (`tyler kestrel dorrar`) körs en i taget med
   `jobb.mjs ny --ko gpu --session jupiter-incident --projekt jupiter-incident --typ video --jobb "… sats N/6 …" --tid "~3 h"`
   och därefter `anime-sats-start.cmd <id> N`.
2. **När alla sex satser är klara:** committa `film/del` + `tider.json` och släpp en OTA (`node tools/slapp.mjs 0.8.3 "…"`, i bakgrunden,
   push med 8bitcat-kontot enligt nedan). `slapp` gör `git add -A`, så kontrollera först att inget halvfärdigt följer med.
3. **Nästa App Store-bygge (full 1.5 / Lite 1.7), när det blir av:** kanalbryggan `Stats8Brygga` (stats-server README steg 4, byt
   `customClass` i Main.storyboard) och URL-schemat `jupiterincident://` (CFBundleURLTypes), så att eventets deepLink kan gå in i appen.

**Push med 8bitcat-kontot:** `git -c credential.helper= -c credential.helper='!f() { echo username=8bitcat; echo "password=$(gh auth token -u 8bitcat)"; }; f' push`,
och för slapp/paket `GH_TOKEN="$(gh auth token -u 8bitcat)"`.

## Öppna frågor

- Inga till Carl.

## Bevis och loggar

- Apple-läget: `node app/tools/asc-app.mjs koll [--variant lite]`, `node app/tools/asc-iap.mjs lista [--variant lite]`.
- App Privacy: `ruby D:\GamesProjects\stats-server\tools\privacy-statistik.rb <bundle-id> visa`.
- Statistiken: `https://stats.8bitcat.io/r?nyckel=…&app=jupiter-incident-lite` (`kop_tratt`, `kop_per_plats`, `fel`).
- Beslut: `BESLUT.md`. Jobbhistorik: `jobb.mjs visa job-000130`.
- Projektminnet: `C:\Users\palss\.claude\projects\C--Users-palss\memory\project_jupiter-incident.md`.
