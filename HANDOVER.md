# HANDOVER – Jupiter Incident (12-17, avslutande; tillägg 12-19)

> **12-19 (tornet, köpmätningen):** full 1.4 och Lite 1.6 är ute. **0.8.2 är släppt** (b4eb309) med stats8 format 2,
> GROUND_SHIFT-rösterna och notisen groundshift.json. Steg 1 och 2 nedan är därmed **klara**. Animefilmerna (steg 3–4)
> står kvar: film/del sats 1 är ocommittad. Nästa bygge: Stats8Brygga (stats-server README steg 4) och URL-schemat.


Skriven av sessionen `jupiter-incident-c2` efter tornets väckning «Lite 1.6 är ute». Fönstret stängs av kontrolltornet.
Inga bakgrundsskal, vakter eller loopar körs i sessionen. Ingen testserver är igång.

## Läget nu (kollat 12-17 via ASC API)

| Vad | Status |
|---|---|
| **Lite 1.6 (bygge 7)** | **READY_FOR_SALE** (ute). Köpet `lite.groundshift` APPROVED, eventet «The Night Shift» (6847158984) PUBLISHED |
| **Full 1.4 (bygge 9)** | **IN_REVIEW** hos Apple (reviewSubmission 0dd9b3db, AFTER_APPROVAL) |
| Webben + OTA | 0.8.1 |
| job-000064 (Zonos, GROUND_SHIFT, 75 repliker) | **COMPLETED** 12-16 00:57 (exit 0). Filerna `audio/v/s19-*` … `s24-*` och `tools/rost/inspelat.json` ligger **ocommittade** |
| job-000130 (animefilmerna sats 2/6, `natt io`) | **PAUSED** 12-16 06:22 av stoppvakten: ingen process väntade på jobbet, så det hoppades över tre gånger |
| Animefilmerna | Sats 1/6 klar (`film/del/*.mp4` + `tider.json` ändrade, medvetet ocommittade). Satserna 2–6 kvar |

## Nästa steg (när sessionen väcks)

1. **När Apple godkänt full 1.4** (tornet väcker): självuppdatering
   `node tools/slapp.mjs 0.8.2 "…" --notis tools/notiser/groundshift.json` (notisen går till båda apparna, så den
   ska komma först när köpet fungerar i båda). Lite är redan klar.
   - slapp gör `git add -A`. Bestäm först vad som ska med: GROUND_SHIFT-rösterna (steg 2) ja, halvfärdiga
     `film/del` bara om alla satser är klara, annars `git stash`/lägg dem utanför först.
   - Push med 8bitcat-kontot:
     `GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0= GIT_CONFIG_KEY_1=credential.helper GIT_CONFIG_VALUE_1='!f() { echo username=8bitcat; echo "password=$(gh auth token -u 8bitcat)"; }; f' GH_TOKEN="$(gh auth token -u 8bitcat)"`.
     slapp tar mer än 10 minuter, så kör den i bakgrunden.
   - Avslog Apple 1.4 i stället: rätta, bygg hemma (`ios-linux`), skicka in igen med AFTER_APPROVAL.
2. **GROUND_SHIFT-rösterna (job-000064 klar):** provlyssna några repliker i `audio/v/s19-*`…`s24-*` (loggen
   `tools/out/zonos-alla/kor-gs.log`) och committa `audio/v`, `audio/vr` och `tools/rost/inspelat.json`.
3. **Animefilmerna sats 2 (job-000130 PAUSED):** starta den fristående igen:
   `powershell -NoProfile -Command "Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='cmd.exe /c D:\GamesProjects\jupiter-incident\tools\out\anime-sats-start.cmd job-000130 2'}"`
   och kontrollera med `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs visa job-000130` att den står som
   QUEUED/RUNNING med en process. Därefter satserna 3 (`logg samtal maya sluss`, ~3 h), 4 (`stang teori paket`, ~3 h),
   5 (`sista europa`, ~2,5 h) och 6 (`tyler kestrel dorrar`, ~2,5 h), **en i taget**:
   `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs ny --ko gpu --session jupiter-incident --projekt jupiter-incident --typ video --jobb "2011 Jupiter Incident: animefilmerna med nya röster, sats N/6 (…), LTX-2 på 8188" --tid "~3 h"`
   och sedan samma `anime-sats-start.cmd <nytt id> N`.
4. **När alla sex satser är klara:** committa `film/del` + `tider.json` och släpp en OTA (`slapp.mjs 0.8.x`).
   Därefter de realistiska LTX-2.5-filmerna (`kor-real25.sh`).

## Från Saturn-sessionen 12-17 (rapportförslag p4, committat, inte släppt)
- «More games» har 2011 Saturn Incident först (live-listan sorteras, reservlistan byggd om med `tools/flerspel.mjs`),
  och efter ett slut kommer ett inlägg från kat_static om nästa dump (alla 15 språk). Följer med i nästa OTA (0.8.2)
  enligt steg 1 ovan – ingen egen släpp gjordes för att inte störa notisen och 1.4-granskningen.

## Öppna frågor

- Inga till Carl.

## Bevis och loggar

- Apple-läget: `node app/tools/asc-app.mjs koll [--variant lite]`, `node app/tools/asc-iap.mjs lista --variant lite`,
  `node app/tools/asc-handelse.mjs lista --variant lite`.
- Beslut: `BESLUT.md`. Jobbhistorik: `jobb.mjs visa job-000130` / `job-000064`.
- Animefilmerna: `tools/out/prata/anime-nya.log`, klara satser i `tools/out/prata/anime-nya.klar`.
- Projektminnet: `C:\Users\palss\.claude\projects\C--Users-palss\memory\project_jupiter-incident.md`.
