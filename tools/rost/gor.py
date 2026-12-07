# Spelar in besättningens repliker med Kokoro-82M (fri röstmodell, Apache 2.0, körs lokalt) – samma modell och
# venv som Strength Stretching. Läser tools/out/rost-fraser.json (node tools/rost-fraser.mjs) och skriver audio/v/<fil>.mp3.
#   D:\StrengthStretching\tools\rost\.venv\Scripts\python.exe tools\rost\gor.py          bara det som saknas
#   … gor.py --om                                                                         gör om allt
#   … gor.py --bara s12                                                                   bara filer som börjar så
# Ljudet bearbetas så att det låter som 2011: strömmen är en komprimerad webbkamera, Ruths loggar är radio,
# övervakningskameran är en korridor, och HALCYON är två röster i lager, sänkta och med eko.
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
MOD = r"D:\StrengthStretching\tools\rost"
ROSTER = {  # röst, tempo
    "RUTH": ("bf_emma", 0.95), "MAYA": ("af_bella", 1.0), "NILZ": ("am_puck", 1.02), "JUN": ("am_michael", 1.0),
    "THEO": ("am_fenrir", 0.97), "MC": ("bm_george", 1.0), "DISPATCH": ("af_jessica", 0.92), "KESTREL": ("am_adam", 0.98),
}
FILTER = {
    "stream": "highpass=f=140,lowpass=f=7000,acompressor=threshold=0.12:ratio=3:attack=5:release=80,volume=1.4",
    "log": "highpass=f=320,lowpass=f=3300,acrusher=bits=9:mix=0.18,acompressor=threshold=0.1:ratio=4,volume=1.6",
    "cctv": "highpass=f=260,lowpass=f=3000,aecho=0.8:0.55:60|130:0.3|0.18,volume=1.5",
}
HALCYON = ("[0:a]asetrate=24000*0.84,aresample=24000[a];[1:a]asetrate=24000*0.70,aresample=24000[b];"
           "[a][b]amix=inputs=2:duration=longest:weights=1 0.8,chorus=0.6:0.9:50|70:0.4|0.3:0.25|0.4:2|1.3,"
           "aecho=0.8:0.7:180|360:0.35|0.2,highpass=f=70,lowpass=f=5000,volume=1.8")

fraser = json.load(open(os.path.join(ROT, "tools", "out", "rost-fraser.json"), encoding="utf-8"))
om = "--om" in sys.argv
bara = sys.argv[sys.argv.index("--bara") + 1] if "--bara" in sys.argv else ""
k = Kokoro(os.path.join(MOD, "kokoro-v1.0.onnx"), os.path.join(MOD, "voices-v1.0.bin"))
ut = os.path.join(ROT, "audio", "v"); os.makedirs(ut, exist_ok=True)
tmp = os.path.join(ROT, "tools", "out", "rost-tmp"); os.makedirs(tmp, exist_ok=True)

def tala(text, rost, fart, lang):
    ljud, hz = k.create(text, voice=rost, speed=fart, lang=lang)
    hog = np.where(np.abs(ljud) > 0.01)[0]  # klipp tystnaden före och efter
    if len(hog): ljud = ljud[max(0, hog[0] - int(0.03 * hz)): min(len(ljud), hog[-1] + int(0.12 * hz))]
    return ljud, hz

def ffmpeg(args): subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)

n = 0
for f in fraser:
    if bara and not f["fil"].startswith(bara): continue
    mal = os.path.join(ut, f["fil"] + ".mp3")
    if os.path.exists(mal) and not om: continue
    text = f["text"] if f["text"][-1:] in ".?!" else f["text"] + "."
    lang = "sv" if f["lang"] == "sv" else ("en-gb" if f["who"] in ("RUTH", "MC") else "en-us")
    mp3 = ["-ac", "1", "-c:a", "libmp3lame", "-b:a", "56k", mal]
    if f["who"] == "HALCYON":
        a, hz = tala(text.lower(), "af_nicole", 0.82, "en-us"); b, _ = tala(text.lower(), "am_onyx", 0.82, "en-us")
        wa, wb = os.path.join(tmp, "a.wav"), os.path.join(tmp, "b.wav"); sf.write(wa, a, hz); sf.write(wb, b, hz)
        ffmpeg(["-i", wa, "-i", wb, "-filter_complex", HALCYON, *mp3])
    else:
        rost, fart = ROSTER[f["who"]]
        a, hz = tala(text, rost, fart, lang)
        w = os.path.join(tmp, "a.wav"); sf.write(w, a, hz)
        ffmpeg(["-i", w, "-af", FILTER.get(f["kind"], FILTER["stream"]), *mp3])
    n += 1; print(f["fil"], f["who"], round(len(a) / hz, 1), "s", flush=True)
print(n, "nya filer i audio/v/")
