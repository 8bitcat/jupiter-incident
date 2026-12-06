# 2011 JUPITER INCIDENT

Found-footage horror game for iPhone and web. You decode the corrupted black box of *Halcyon*, the 2011 Jupiter flyby
that was also the first livestream to leave Earth, and watch an anonymous board fall apart while you do it.
Story bible: [STORY.md](STORY.md). A work of fiction.

Play: https://8bitcat.github.io/jupiter-incident/

## Files
- `index.html`, `css/style.css` – the shell (portrait, mobile first)
- `js/story.js` – the whole script: 12 segments, the forum thread, endings
- `js/main.js` – screens: boot, handle, files, thread, player, puzzles, endings, save (localStorage `jupiter2011:save`)
- `js/feed.js` – the low-res dithered "video" (cabin, window, Jupiter, cockpit, CCTV corridor, airlock, face)
- `js/audio.js` – all sound is synthesised in Web Audio (Jovian radio bursts, voices in static, knocks, alarm)
- `js/puzzles.js` – tune (carrier lock), order (packets), spectro (word in a spectrogram), key
- `app/` – Capacitor 8 iOS wrapper; `codemagic.yaml` builds it to TestFlight

## Test
```
node tools/serve.mjs            # http://localhost:8941
node tools/play-test.mjs mirror # plays the whole game in Chromium, both endings: mirror | purge
node tools/shot.mjs             # screenshots + console errors
```
Shortcuts: `?seg=5` plays a segment, `?pz=3` opens a puzzle, `?screen=thread&unlock=all`.
