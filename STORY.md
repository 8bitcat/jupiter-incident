# 2011 JUPITER INCIDENT – story bible

Our own story built on the *theme* of the viral "Jupiter Incident of 2011" (a supposed black box recording from a
Jupiter mission whose crew of streamers-turned-astronauts was lost). Everything below – crew, ship, company, entity,
plot – is original to this game. We do **not** use the viral story's alien ("the Keis") or its recording – only
small hints to it (Carl 2026-12-09): the Chorus says "doors need keys / you are the keys" (seg 9), lurker_77 asks
where the TikTok "keis" came from (seg 10 posts), Theo's notebook page "KEIS?" (doc `keis`), and a small golden key
on the floor by the airlock in the films (sluss-1, dorrar-2). Keys fit our own rule: every listener is a door.
The game opens with: *"A work of fiction. Any resemblance to real missions or people is coincidental."*

## Hook

In 2026 a 4.1 GB file, `HALCYON_FDR.bin`, starts circulating online. It claims to be the flight data recorder of
**Halcyon**, the 2011 Jupiter flyby that was also the first livestream to leave Earth orbit. Officially the ship was
lost to a guidance failure. The file is corrupted. You join an anonymous signal-hunting board, pick a handle and start
decoding it, segment by segment – while the people on the board who decode it with you start to change.

**The twist that makes it shareable:** in the last recording from 2011, a chat message appears from *your* handle, and
the dying crew member answers you by name.

## The mission (fiction, alternate 2011)

- **Halcyon** – a five-seat crewed flyby of Jupiter, built by the private company **Kestrel Aerospace** and paid for by
  the streaming platform **Livewire**. Four seats went to streamers chosen by viewer vote; one to a professional pilot.
- Launch: 2011-03-31. Jupiter arrival: day 209. Closest approach and the **Io flux tube crossing: 2011-10-31** – the
  day the UN named the *Day of Seven Billion*.
- The whole flight was streamed live with chat. Light delay grows to ~45 minutes at Jupiter.

## Crew

| | Who | Voice |
|---|---|---|
| **Cmdr. Ruth Okafor** (51) | Ex-air force test pilot, the only professional on board. | Dry, calm, protective. "Clock drift." |
| **Tyler "TYZ" Mercer** (24) | Builder/gaming streamer from Dayton, Ohio. Talks to his mom on stream. | Funny, homesick; talks to his mom when scared. |
| **Maya Torres** – *mayamakes* (27) | DIY vlogger. Lost her mother in 2008. | Warm, the heart of the crew; signs off with ":)". |
| **Jun Park** – *junframes* (22) | Speedrunner, numbers person, runs the uplink. | Precise, the first to notice the impossible. |
| **Theo Walsh** – *deepskytheo* (34) | Amateur radio astronomer. Brought a 20 MHz receiver to listen to Jupiter. | Enthusiastic, then guilty. The first one who listened. |

## The entity: the Chorus

Jupiter really is a radio storm: decametric bursts (L-bursts that sound like surf, S-bursts that pop), switched on when
Io drags through Jupiter's magnetic field (the Io flux tube). In our story something has been singing in that storm for
four billion years, and nothing ever answered – until a spaceship arrived *with a live chat*.

- The Chorus lives in signal, not in matter. It cannot open doors. It needs someone to open them.
- **Every listener is a door.** The more people hear it, the more of it can come through.
- It speaks through what you trust: chat usernames, the voices of people you've lost, knocking you recognise.
- Its first user name is **hollow_hour**. Later it uses the accounts of people it has taken.
- It cannot stay where nobody is listening. Silence is the only weapon.

No gore is ever shown. People walk to the airlock because the chat tells them to.

## The recording – 18 segments (play order; id in brackets – ids never change)

1. **Launch day** [1] – the hype stream. A blank username types "listening", then "all of us".
2. **Cruise, day 147** [2] – 27-minute chat delay; *hollow_hour* answers Tyler three seconds after he speaks.
3. **The radio** [3] – Theo plays Jupiter's radio. The static says "chat", then "ruth". The radio is off.
4. **The knocking** [13] – night shift. Something knocks on the hull from outside, answers Tyler's knocks and follows him. Ends on three, then one at Maya's bunk.
5. **Io flux tube** [4] – the viewer counter reads 7,000,000,005. "five more". Five knocks.
6. **Commander's log** [5] – Mission Control answers early. hollow_hour knows Ruth's past.
7. **The call** [14] – Tyler calls 911 from Jupiter. A dispatcher answers with no delay, then speaks with his mother's voice: open the door.
8. **Maya** [6] – her mother's knock code: three means it's me, one means you're safe. Chat: go look.
9. **Cam 4** [7] – Maya opens the airlock. The blank username is back.
10. **Hull cam 2** [15] – Maya on the hull without a suit, waving. Then fourteen figures. A palm on the lens.
11. **We tried to turn it off** [8] – the stream runs without power. Maya's account: "let me in :)".
12. **Theo's theory** [9] – every listener is a door; the bursts count listeners. "Maybe I should."
13. **Jun's packets** [16] – packets stamped 2026 from the board, including *your handle*. Jun says your name. Theo is in the airlock.
14. **Commander's final log** [10] – Ruth turns the dish to deep space, burns, apologises to the people in 2026.
15. **Europa** [17] – lights in Europa's ice: everything that ever listened. Ruth keeps the log so Tyler can have the quiet.
16. **TYZ** [11] – Tyler whispers in the dark. The chat says *your handle*. He answers you by name.
17. **Kestrel ground** [18] – 24 Dec 2011: Halcyon's beacon in Earth orbit. "Seven billion, and five." Knocking on the ground station door.
18. **Undated / today** [12] – unlocked with **MAYA**. The ship lists the board users who opened. Ruth: delete it.

## Recovered documents and scares

- 18 documents under FILES (`DOCS` in js/story.js), each unlocked by a segment: press release, seat vote, Tyler's email to
  his mom, Theo's notebook, hull sensor log, Livewire mod log, Kestrel memo, 911 call record, Maya's drafts, CAM 4
  frame index, kat's last DMs, power bus log, Theo's receiver tag, packet hex with your handle, board minutes, Europa
  light count (= 2,417,330 waiting for a mirror), Tyler's mom's letter, ground station incident (reel 14 = 4.1 GB).
  Some end with knocking or the phone saying your name.
- Scares between segments (`SKRAMSEL` in js/main.js), once per run: knocking + someone typing in the thread, the
  clock showing 03:14, 911 calling *you*, your name whispered, and `<handle>.bin · LISTENING` in the files.
- 0.5.0 adds (max one scare per 45 s): a phone notification from TYZ (also in Lite), breathing in your left ear,
  a notification from "Mom" (someone at the door says you invited them), the file `CAM_0 · <handle>_room · LIVE`
  (your bedroom at 03:14: knock, the door opens, a hand, a face, SIGNAL LOST), the blackout with a pale face for a
  quarter second, a red line that types itself when you re-read a document, and "while you were away: N knocks
  logged · door: OPEN" on the start screen after 20+ minutes away (the last two also in Lite).
- Inspired by the beats of the viral trend (black box, crew lost one by one, a call to the police, a "survivor",
  memorial posts) – all with our own characters. Never the trend's monsters, names or real streamers.

## File 2: GROUND_SHIFT.bin (expansion, 2026-12-14)

Opens when you reach an ending of HALCYON_FDR.bin: a second file appears on the board, uploaded from *your* handle.
Kestrel Ground Station 4, the night of 24–25 December 2011 – the night Halcyon's beacon came home (seg 17). Six on shift,
the door opened from the inside, nobody remembers the shift (doc `ground`). Reel 14 – the 4.1 GB you have been decoding –
was sealed that night by the signals analyst.

New people: **Dana Whitlock** (station chief, ex-Navy, by the book), **Marcus Bell** (night engineer, Christmas music,
a dead brother who knocked three, then one), **Priya Nair** (signals analyst, hears the carrier first, seals reel 14,
erased from every record). Hart (flight director, = MC) and Voss (director, = KESTREL) are there too; Ray Duarte at the gate.

1. **Night shift** [19] – free. The carrier comes back; something hums Silent Night with Priya.
2. **The dish** [20] – the dish turns by itself, breakers OFF but meters at 100 %; then it points straight down at them.
3. **Seven of six** [21] – headcount: six. Camera 2 shows seven. Ruth is standing behind the tree. "Don't count us."
4. **Three, then one** [22] – knocking at the door; extension 44 rings with Priya's own voice from outside.
5. **From the inside** [23] – Priya alone on a handheld: the others walk out to the dish field. She seals reel 14.
6. **Christmas morning** [24] – nobody remembers Priya. A tape: "It's your shift now, {handle}." Choice: SEAL THE REEL
   (ending 3, *One*) or ANSWER THE DOOR (ending 4, *On shift*).

**Evidence:** six objects flicker into the footage for six seconds (ornament, visitor badge #07, the camera-2 frame,
a small gold key, the reel 14 label, the desk-44 sticky note). All six plus the six new documents unlock `reel_15.bin`
(one knock – "one means you're safe") and the seventh personnel card. **Personnel** cards unlock as you hear people.

## The board (2026)

- **orbitalgrief** – moderator, archivist, steady to the end.
- **kat_static** – audio restoration engineer; gives you the tools; hears her name in her PC fan; disappears after
  segment 7 and comes back as "hi chat :)".
- **TYZFAN_2011** – watched the launch stream at 12; Tyler was their favourite.
- **lurker_77** – "it's an ARG". Brings the news that it's all over TikTok.

## Endings

- **PURGE – "Silence"**: you delete the file. The board goes quiet. Very faintly, Tyler: "Thanks." *Some signals should end with you.*
- **MIRROR – "Chorus"**: you share it. The counter on your own screen starts climbing, and on the next playthrough your
  handle is in the launch-day chat. The game offers the real share sheet – in-fiction the virality *is* the infection.
