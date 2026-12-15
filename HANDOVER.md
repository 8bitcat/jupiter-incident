# HANDOVER – Jupiter Incident (12-15 08:20)

Skriven av sessionen `jupiter-incident` när kontrolltornet stängde fönstret. Den tog 12-15 över GPU-jobben
från `jupiter-incident-c4`, som inte längre finns.

## Läget nu

| Jobb | Vad | Status |
|---|---|---|
| job-000048 (gpu:32) | Animefilmerna med nya röster, **sats 1/6** (`start kryss-a glad-strumpa kryss-b radio gral-radio`), LTX-2 på ComfyUI 8188 | **RUNNING sedan 08:09**, fristående under `jobb.mjs kor` |
| job-000064 (gpu:37) | GROUND_SHIFT.bin: 75 nya repliker med Zonos (segment 19–24), 3 rundor + Whisper-val, kodas till audio/v + audio/vr | QUEUED, väntar fristående under `jobb.mjs kor` |
| sats 2–6 | Resten av animefilmerna | **Inte i kön än**, läggs in en i taget (se nedan) |

Båda jobben överlever att fönstret stängs. Kontrolltornets stoppvakt bevakar dem (ingen egen vakt körs).

## Vad som hände 12-15

- c4:s gamla nohup-kedjor (`tools/out/kor-anime-nya.sh`, `tools/out/kor-zonos-nya.sh`) lever på sin egen
  KO.md/heavy.lock-logik. De hoppade in vid sidan av kön, och animekedjan körde LTX-2 samtidigt som Frostline
  (10,7/12 GB VRAM). Båda stoppades 07:27–07:28. **Starta dem aldrig igen.**
- Ersättare, som körs under jobbsystemet (kor tar heavy.lock, väntar på turen och skickar puls). De ligger i
  `tools/out/`, som git ignorerar, så de finns bara på disken:
  - `tools/out/anime-sats-start.cmd <job-id> <satsnr 1–6>` startar `tools/out/kor-anime-sats.sh`, en sats per jobb.
    Den startar och stänger bara sin egen ComfyUI 8188. Klara satser hamnar i `tools/out/prata/anime-nya.klar`.
  - `tools/out/zonos-gs-start.cmd <job-id>` startar `tools/out/kor-zonos-gs.sh`.
  - Så startas en fil dolt:
    `powershell -NoProfile -Command "Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='cmd.exe /c D:\GamesProjects\jupiter-incident\tools\out\anime-sats-start.cmd job-XXXXXX 2'}"`

## Nästa steg (när sessionen väcks)

1. **När job-000048 är COMPLETED:** skicka en rad till sessionen `appstore-oversikt-4e` (den bad om det). Den ska
   säga att sats 1 är klar, kod/ok-rad ur loggen.
2. Lägg in **sats 2** sist i kön, så att Hollowmere och de andra ljudjobben kör emellan:
   `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs ny --ko gpu --session jupiter-incident --projekt jupiter-incident --typ video --jobb "2011 Jupiter Incident: animefilmerna med nya röster, sats 2/6 (natt io), LTX-2 på 8188" --tid "~3,5 h"`
   Starta den sedan med `anime-sats-start.cmd <nytt id> 2`, dolt som ovan.
3. Samma för sats 3 (`logg samtal maya sluss`, ~3 h), 4 (`stang teori paket`, ~3 h), 5 (`sista europa`, ~2,5 h)
   och 6 (`tyler kestrel dorrar`, ~2,5 h), **en i taget**, när den förra är klar.
4. När **job-000064** är klar: provlyssna GROUND_SHIFT-replikerna och committa `audio/v`, `audio/vr` och `inspelat.json`.
5. När **alla sex satser** är klara: committa `film/del` + `tider.json`, sedan OTA med `node tools/slapp.mjs`.
   Se upp, för slapp.mjs gör `git add -A`. Därefter de realistiska LTX-2.5-filmerna (`kor-real25.sh`).
6. Kvar sedan tidigare (Apple): efter godkännandet av full 1.4 och Lite 1.6, kör
   `slapp.mjs 0.8.1 … --notis tools/notiser/groundshift.json`.

## Öppna frågor

- Inga till Carl. `film/del/*.mp4` står som ändrade i git (nya tagningar från sats 1). Det är medvetet, så committa
  inte förrän alla satser är klara (steg 5).

## Bevis och loggar

- Animefilmerna: `tools/out/prata/anime-nya.log` (stoppet 07:27, start 07:27:41, «sats 1 kör» 08:09), `tools/out/comfy-anime.log`.
- Zonos GROUND_SHIFT: `tools/out/zonos-alla/kor-gs.log`, `tools/out/zonos-alla/logg.txt`.
- Jobbhistorik: `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs visa job-000048` (och job-000064).
- Projektminnet: `C:\Users\palss\.claude\projects\C--Users-palss\memory\project_jupiter-incident.md`.
