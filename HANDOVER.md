# HANDOVER – 2011 Jupiter Incident (2026-12-22, avslutande – innehållet från 19 dec gäller)

Skriven av sessionen `kingensdator-soft-sonnet` efter tornets uppdrag «apprapport + bygg alla förslag» (start-1797685709291.txt).
Inga bakgrundsskal, vakter, loopar, testservrar eller köjobb körs från sessionen (kollat igen 22 dec när tornet stängde fönstret; inget nytt arbete sedan 19 dec). Apples läge nedan är från 19 dec och har inte kollats om – tornet väcker sessionen när det ändras. Byggmappen C:\GamesProjects\jupiter-bygg är borttagen.

## Läget nu (19 dec 19:20)

| Vad | Status |
|---|---|
| **Full 1.5 (bygge 10)** | **WAITING_FOR_REVIEW**, inskick `ef9f0389-fc8a-4f0b-a5b8-9ba474e0d2f8` (19 dec 19:02), AFTER_APPROVAL. Med: 3 nya Game Center-prestationer (decode.first, docs.first, clock.0314) |
| **Full 1.4 (bygge 9)** | READY_FOR_SALE. Reklamtexten pekar på Lite (ny `asc-app.mjs promo`, 15 språk) |
| **Lite 1.7 (bygge 8)** | **WAITING_FOR_REVIEW**, inskick `28449a11-a0a9-4b97-99e8-e88b072c20d0` (19 dec 17:24). De 3 prestationerna WAITING_FOR_REVIEW. Ett tomt utkast `11c17b04` (READY_FOR_REVIEW, utan innehåll) är kvar och ofarligt |
| **TestFlight** | Båda byggena IN_BETA_TESTING, Carl INSTALLED |
| **Webben + OTA** | **0.9.2** (1a85bae), ute i full och Lite |
| **Rapporten** | https://kingensdator.taildec823.ts.net/rapport/jupiter-incident/ – 32/32 i tornet (p7 hoppad) |
| **Animefilmerna** | Sats 1/6 fortfarande **ocommittad** i `film/del/*.mp4` + `tider.json`. Stashas vid varje `slapp.mjs` och läggs tillbaka |

## Klart i den här omgången

- **Apprapporten** (5 flikar, 32 förslag), commit f4b926f.
- **0.9.0:** guiden (u1), pusselhjälpen (u2), NEXT-knappen, ihopfällda segment, knappstorlekar, spelmoment m1–m7, animationer a1–a7, mätningen (p1), Lite-spärren efter segment 3 (p2), GROUND_SHIFT dold i Lite (p5), köpfelet (p6).
- **p3/p4:** «No in-app purchases» omskrivet på 15 språk (följer med 1.5), reklamtext och What's New nya, granskningsnoter i jag-form.
- **0.9.1:** s6 (3 prestationer), s2 (dela ett ögonblick), s1 (nattens signal, ett pussel per dygn kl. 03:14 + notis).
- **0.9.2:** s3 (svara i tråden), s4 (andra genomspelningen), s5 (bevistavlan, `js/tavla.js`).
- **Byggen:** iOS-byggena kom ur en ren worktree, så att animesatsen inte följde med. Med i dem: kanal-bryggan Stats8Brygga (TestFlight eller App Store) och URL-schemat jupiterincident:// eller jupiterincidentlite://.

## Väntar – och på vad

1. **Apple:** granskning av full 1.5 och Lite 1.7. Båda går ut av sig själva efter godkännande (AFTER_APPROVAL).
2. **Carls val i statistikrapporten** (https://kingensdator.taildec823.ts.net/rapport/statistik/, åtgärd 1): Lite-köpet efter första vinsten och en rad i FILES. Bygg inte förrän valet kommer.

## Nästa steg när jag väcks

- **När 1.5/1.7 är godkända:**
  - kolla i Game Center att de 3 prestationerna är LIVE;
  - byt gärna In-App Eventets deepLink till `jupiterincident://` (valfritt);
  - skriv en rad i BESLUT.md.
- **Om Apple avvisar:** läs avslaget, rätta, kolla mot `D:\GamesProjects\APPLE-FEL.md` och skicka in igen utan att fråga.
- **Om Carl väljer åtgärd 1:** gör ett mjukt erbjudande i Lite efter segment 1.
  - Var: i `play()`-foten i `js/main.js` (~rad 930–942, samma ställe som p2).
  - Flagga och mätning: en egen flagga `S.sparr1Visad`, och `paywall()` (rad 537) får plats `'forsta_vinst'`.
  - En rad «🔒 FULL FILE» överst i `renderFiles` för Lite-spelare som inte har köpt.
  - Texterna på 15 språk, ett test, och ut som självuppdatering. Ungefär ½ dag.

## Öppna frågor

- Prestationen file1 säger fortfarande «twelve segments», fast fil 1 har 18. Att ändra texten kräver en ny prestationsversion. Rörs inte utan anledning.
- Animesats 2–6 (job-000130 PAUSED sedan 12-16) och var sats 1 ska committas är inte mitt uppdrag. Rör inte `film/del`.

## Bevis

- `BESLUT.md`: en rad per del med prov och tider (15:10–19:20, 19 dec).
- **Provskript:** `tools/s1-test.mjs`, `s3-`, `s4-`, `s5-test.mjs [lang]`, `s6-test.mjs`, `rapport-test.mjs` och `play-test.mjs`.
  - De kräver `node tools/serve.mjs <port>` och `PORT=<port>`. play-test har 8941 som standard.
  - Skärmbilderna hamnar i `shots/`.
- **Commits:** 54b2ce7 (0.9.0), 1ce2367 (s6+s2), 5ee367a (s1), 99f5af1 (s3), 627d6c6 (s4), 7814583 (s5), 1a85bae (0.9.2), 88e0d8e (BESLUT).
- Inskicks-id:n ovan, även skickade till sessionen App Store-läget.
