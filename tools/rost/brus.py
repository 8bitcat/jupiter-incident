# Rösterna i bruset (FX('voice', 'ruth') i story.js): förr bara filtrerat brus som lät som ett sus (Carl 2026-12-07:
# «tydligare så man hör att det sägs, nu hörs bara ett swoosh»). Nu säger tre Kokoro-röster ordet på riktigt, lite
# förskjutna, nedtonade och i radiobrus med eko. Skriver audio/vr/fx-<ord>.mp3; js/audio.js voice() spelar filen
# ovanpå det gamla brusljudet.
#   D:\StrengthStretching\tools\rost\.venv\Scripts\python.exe tools\rost\brus.py
import os, re, subprocess
import soundfile as sf
from kokoro_onnx import Kokoro

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
MOD = r"D:\StrengthStretching\tools\rost"
k = Kokoro(os.path.join(MOD, "kokoro-v1.0.onnx"), os.path.join(MOD, "voices-v1.0.bin"))
tmp = os.path.join(ROT, "tools", "out", "rost-tmp"); os.makedirs(tmp, exist_ok=True)
ord_ = sorted(set(re.findall(r"FX\('voice', '([a-z]+)'\)", open(os.path.join(ROT, "js", "story.js"), encoding="utf-8").read())))
# huvudrösten tydligast, två till bakom (fördröjda, nedstämda) – som många som säger samma sak
LAGER = [("af_nicole", 0.82, 0, 1.0), ("am_onyx", 0.78, 140, 0.55), ("bf_emma", 0.8, 290, 0.45)]
# Carl 12-07: «det behöver vara väldigt static men man ska höra det» – smalt radioband, bitkross och fladder på rösten,
# kraftigt brus + sprak som hackar under, men rösten komprimerad och höjd så att ordet ligger över bruset.
FILT = ("[0:a]asetrate=24000*0.93,aresample=24000[a];[1:a]asetrate=24000*0.86,aresample=24000,adelay=140|140,volume=0.5[b];"
        "[2:a]asetrate=24000*0.9,aresample=24000,adelay=290|290,volume=0.4[c];"
        "[a][b][c]amix=inputs=3:duration=longest:normalize=0,highpass=f=450,lowpass=f=2900,"
        "acompressor=threshold=0.05:ratio=10:attack=2:release=80:makeup=3,acrusher=bits=8:mix=0.35,tremolo=f=7:d=0.25,"
        "aecho=0.8:0.55:220|430:0.3|0.18,volume=1.6,apad=pad_dur=0.7[v];"
        "anoisesrc=color=pink:amplitude=0.16:r=24000:d=8,highpass=f=400,lowpass=f=5000[n];"
        "anoisesrc=color=white:amplitude=0.09:r=24000:d=8:seed=7,highpass=f=2500,tremolo=f=23:d=0.9,tremolo=f=3.1:d=0.6[k];"
        "[v][n][k]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95,asetpts=N/SR/TB")
for w in ord_:
    wav = []
    for i, (rost, fart, _, _) in enumerate(LAGER):
        a, hz = k.create(w.capitalize() + "...", voice=rost, speed=fart, lang="en-us")
        p = os.path.join(tmp, f"brus{i}.wav"); sf.write(p, a, hz); wav.append(p)
    ut = os.path.join(ROT, "audio", "vr", f"fx-{w}.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *sum([["-i", p] for p in wav], []), "-filter_complex", FILT,
                    "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", ut], check=True)
    print(w, "->", os.path.relpath(ut, ROT))
