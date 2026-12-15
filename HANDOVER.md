# HANDOVER – Jupiter Incident (12-15, avslutande)

Skriven av sessionen `jupiter-incident-e8` efter att Dela + Fler spel (0.8.1) släpptes och sats 1 blev klar.
Fönstret stängs av kontrolltornet. Inga bakgrundsskal eller egna vakter körs i sessionen, och testservern på 8957 är
stängd. Köjobben 64 och 130 väntar fristående under `jobb.mjs kor` (inte i något Claude-skal). Tornet väcker
sessionen när ett jobb är klart eller när Apples läge ändras.

## Läget nu

| Jobb | Vad | Status |
|---|---|---|
| job-000048 (gpu:32) | Animefilmerna med nya röster, **sats 1/6** (`start kryss-a glad-strumpa kryss-b radio gral-radio`) | **COMPLETED 09:41** (ok=1, exit 0, 1 h 32 min) |
| job-000064 (gpu:37) | GROUND_SHIFT.bin: 75 nya repliker med Zonos (segment 19–24) | QUEUED, plats 5, väntar fristående (`jobb.mjs kor`, pid 100272) |
| job-000130 (gpu:48) | Animefilmerna, **sats 2/6** (`natt io`, ~3,5 h) | QUEUED, plats 15, väntar fristående (startad 09:42 med `anime-sats-start.cmd job-000130 2`) |
| sats 3–6 | Resten av animefilmerna | Inte i kön än, läggs in en i taget (se nedan) |

Alla jobb överlever att fönstret stängs. Kontrolltornets stoppvakt bevakar dem (ingen egen vakt körs).

**Apple:** full 1.4 (bygge 9) och Lite 1.6 (bygge 7) ligger fortfarande hos App Review. Ute är 1.3 och 1.5
(iTunes lookup 12-15). Webben och OTA står på **0.8.1**.

## Vad som hände 12-15

- **0.8.1 SLÄPPT** (db06c8e + 26eb79a, webb + OTA full och Lite), från Kontrolltornet «Dela + Fler spel»:
  - Delningen vid MIRROR-slutet ger App Store-länken via `js/flerspel8.js` (kopia av `appar-8bitcat/klient/flerspel8.js`,
    ändra inte). Full ger id6843643256, Lite id6843678986 och webben fullversionens länk. `SHARE_URL` är borttagen.
  - «Fler spel» läser appar.8bitcat.io/flerspel, med `js/flerspel.js` som reserv utan nät.
  - Jupiter filtreras bort i klienten, eftersom servern lämnar fullversionen kvar i Lites lista.
  - Provat med Playwright (full/Lite × med nät/offline och kopiera-reserven), och play-test mirror var grön.
    Använd port 8957 (`node tools/serve.mjs 8957`), för 8941 kör ofta ett annat spel.
- Sats 1 klar 09:41. Sats 2 köad som job-000130 och startad dolt.

## Nästa steg (när sessionen väcks)

1. **När job-000130 (sats 2) är COMPLETED:** lägg in **sats 3** sist i kön och starta den:
   `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs ny --ko gpu --session jupiter-incident --projekt jupiter-incident --typ video --jobb "2011 Jupiter Incident: animefilmerna med nya röster, sats 3/6 (logg samtal maya sluss), LTX-2 på 8188" --tid "~3 h"`
   och sedan, dolt:
   `powershell -NoProfile -Command "Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='cmd.exe /c D:\GamesProjects\jupiter-incident\tools\out\anime-sats-start.cmd <nytt id> 3'}"`
   Gör likadant med sats 4 (`stang teori paket`, ~3 h), 5 (`sista europa`, ~2,5 h) och 6 (`tyler kestrel dorrar`,
   ~2,5 h), **en i taget**. Skicka en rad till `appstore-oversikt-4e` när en sats är klar.
2. **När job-000064 är klar:** provlyssna GROUND_SHIFT-replikerna och committa `audio/v`, `audio/vr` och `inspelat.json`.
3. **När alla sex satser är klara:** committa `film/del` + `tider.json`, sedan OTA med `node tools/slapp.mjs 0.8.x "…"`.
   Se upp, för slapp.mjs gör `git add -A`. Därefter de realistiska LTX-2.5-filmerna (`kor-real25.sh`).
4. **När Apple har godkänt full 1.4 och Lite 1.6:** `node tools/slapp.mjs 0.8.2 "…" --notis tools/notiser/groundshift.json`.
   0.8.1 gick åt till dela/fler spel. Är animefilmerna klara då, slå ihop dem i samma släpp.
   - Push: gh står ofta på carlpalsson. Kör därför slapp med
     `GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0= GIT_CONFIG_KEY_1=credential.helper GIT_CONFIG_VALUE_1='!f() { echo username=8bitcat; echo "password=$(gh auth token -u 8bitcat)"; }; f' GH_TOKEN="$(gh auth token -u 8bitcat)"`.
   - slapp tar mer än 10 minuter, eftersom paketet laddas upp. Kör den i bakgrunden.

## Öppna frågor

- Inga till Carl. `film/del/*.mp4` och `tider.json` står som ändrade i git (nya tagningar från sats 1). Det är medvetet,
  så committa dem inte förrän alla satser är klara (steg 3).

## Bevis och loggar

- Animefilmerna: `tools/out/prata/anime-nya.log`, klara satser i `tools/out/prata/anime-nya.klar`, `tools/out/comfy-anime.log`.
- Zonos GROUND_SHIFT: `tools/out/zonos-alla/kor-gs.log`, `tools/out/zonos-alla/logg.txt`.
- Jobbhistorik: `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs visa job-000130` (och job-000064).
- Projektminnet: `C:\Users\palss\.claude\projects\C--Users-palss\memory\project_jupiter-incident.md`.
