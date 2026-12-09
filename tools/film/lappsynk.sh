#!/bin/bash
# Läppsynk med LatentSync 1.5 (D:\Egen AI\LatentSync): tagningar med stängd mun (scen.mjs … --stum) får munnen
# ritad efter rösten → tools/out/prata/synk/<namn>.mp4. Carl 12-09: «rör sig inte munnen i synk».
# Munnen ritas efter bara den synliga personens repliker (synk-ljud/<namn>.wav, skrivs av --stum); ljudet i
# den färdiga filmen är hela tagningens (radioröster m.m.) från stum-klippet.
#   bash tools/film/lappsynk.sh real-reklam-1 real-start-2 …
LS="/d/Egen AI/LatentSync"; PR=/d/GamesProjects/jupiter-incident/tools/out/prata; IN="/d/Egen AI/ComfyUi Resources/input"
mkdir -p "$PR/synk"
curl -s -X POST localhost:8188/free -H "Content-Type: application/json" -d '{"unload_models":true,"free_memory":true}' >/dev/null
for n in "$@"; do
  v="$PR/${n/real-/real-stum-}-ra.mp4"; [ -f "$v" ] || v="$PR/$n-ra.mp4"
  if [ -f "$PR/synk-ljud/$n.wav" ]; then cp "$PR/synk-ljud/$n.wav" "$LS/ut/$n.wav"; hela=1
  else ffmpeg -v error -y -i "$IN/jupiter-prata-$n.wav" -ac 1 -ar 16000 "$LS/ut/$n.wav"; hela=0; fi
  ( cd "$LS" && PYTHONUTF8=1 .venv/Scripts/python.exe -m scripts.inference --unet_config_path configs/unet/stage2.yaml \
      --inference_ckpt_path checkpoints/latentsync_unet.pt --inference_steps 20 --guidance_scale 1.5 --enable_deepcache \
      --video_path "$(cygpath -w "$v")" --audio_path "ut/$n.wav" --video_out_path "$(cygpath -w "$PR/synk/$n-ls.mp4")" > "ut/$n.log" 2>&1 ) \
    || { echo "$n FEL"; tail -3 "$LS/ut/$n.log"; continue; }
  if [ $hela = 1 ]; then
    ffmpeg -v error -y -i "$PR/synk/$n-ls.mp4" -i "$v" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest "$PR/synk/$n.mp4" && rm "$PR/synk/$n-ls.mp4"
  else mv "$PR/synk/$n-ls.mp4" "$PR/synk/$n.mp4"; fi
  echo "$n synk klar ($(basename "$v"))"
done
