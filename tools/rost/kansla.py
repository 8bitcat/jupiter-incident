# Rösterna med inlevelse (Carl 2026-12-07: «de pratar neutralt men jag känner ingen rädsla i rösterna … eller confidence»).
# Chatterbox (Resemble AI, MIT, lokalt på grafikkortet) härmar varje rollfigurs Kokoro-röst (tools/out/ref/<VEM>.wav,
# tools/rost/ref.py) och läser repliken med den känsla som står i tools/rost/kansla.json { fil: [känsla, styrka 1–3] }.
# Efteråt samma filter som gor.py (ström/logg/kamera) → audio/v/<fil>.mp3; sedan `node tools/rost/radio.mjs --om` → audio/vr.
# HALCYON (väsendet) behåller Kokoro-lagret från gor.py.
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\kansla.py                  allt
#   … kansla.py --bara s14                 bara filer som börjar så
#   … kansla.py --prov s01-06,s13-07 …     prov: skriver tools/out/prov/v/<fil>.mp3 i stället för audio/v
import json, os, re, subprocess, sys, zlib
import torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
FILTER = {
    "stream": "highpass=f=140,lowpass=f=7000,acompressor=threshold=0.12:ratio=3:attack=5:release=80,volume=1.4",
    "log": "highpass=f=320,lowpass=f=3300,acrusher=bits=9:mix=0.18,acompressor=threshold=0.1:ratio=4,volume=1.6",
    "cctv": "highpass=f=260,lowpass=f=3000,aecho=0.8:0.55:60|130:0.3|0.18,volume=1.5",
}
# känsla → (exaggeration, cfg_weight, temperatur, extra filter). Högre exaggeration = mer känsla; lägre cfg = långsammare, mer dramatisk takt.
KANSLA = {
    "glad": (0.7, 0.5, 0.8, ""), "lugn": (0.4, 0.5, 0.7, ""), "saker": (0.5, 0.6, 0.7, ""),
    "orolig": (0.8, 0.4, 0.85, ""), "radd": (1.05, 0.33, 0.9, "vibrato=f=6.5:d=0.12,"), "panik": (1.4, 0.28, 0.95, "vibrato=f=7.5:d=0.2,"),
    "viskar": (0.75, 0.3, 0.8, "volume=0.8,"), "sorg": (0.9, 0.3, 0.85, "atempo=0.96,"), "kall": (0.3, 0.7, 0.6, "atempo=0.97,"),
}
# paus efter varje mening (sekunder) per känsla
PAUS = {"glad": 0.3, "lugn": 0.45, "saker": 0.4, "orolig": 0.6, "radd": 0.5, "panik": 0.22, "viskar": 0.7, "sorg": 0.8, "kall": 0.65}
def trimma(v, tröskel=0.012):   # tystnaden före och efter en mening
    a = v.abs().squeeze(0); i = (a > tröskel).nonzero()
    if len(i) == 0: return v
    return v[:, max(0, int(i[0]) - 480): min(v.shape[-1], int(i[-1]) + 2400)]
fraser = json.load(open(os.path.join(ROT, "tools", "out", "rost-fraser.json"), encoding="utf-8"))
kansla = json.load(open(os.path.join(HAR, "kansla.json"), encoding="utf-8"))
bara = sys.argv[sys.argv.index("--bara") + 1] if "--bara" in sys.argv else ""
prov = sys.argv[sys.argv.index("--prov") + 1].split(",") if "--prov" in sys.argv else None
ut = os.path.join(ROT, "tools", "out", "prov", "v") if prov else os.path.join(ROT, "audio", "v")
tmp = os.path.join(ROT, "tools", "out", "kansla-tmp"); os.makedirs(tmp, exist_ok=True); os.makedirs(ut, exist_ok=True)
model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
n = 0
for f in fraser:
    if f["who"] == "HALCYON": continue
    if prov and f["fil"] not in prov: continue
    if bara and not f["fil"].startswith(bara): continue
    tag, styrka = kansla.get(f["fil"], ["lugn", 2])
    ex, cfg, temp, extra = KANSLA.get(tag, KANSLA["lugn"])
    ex = max(0.25, min(2.0, ex + 0.15 * (styrka - 2)))
    text = f["text"] if f["text"][-1:] in ".?!…" else f["text"] + "."
    torch.manual_seed(zlib.crc32(f["fil"].encode()) % 100000)
    # en mening i taget, med en paus efter som hör till känslan (Carl: «pausen på punkten är för kort, det låter som en
    # robot») – längre för orolig/sorg/viskar, kort i panik; «...» ger en extra lång paus
    bitar, delar = [m.group(0).strip() for m in re.finditer(r"[^.?!…]+(?:\.\.\.|[.?!…]+)?", text) if m.group(0).strip(" .")], []
    ref = os.path.join(ROT, "tools", "out", "ref", f["who"] + ".wav")
    for i, mening in enumerate(bitar):
        if not re.search(r"[A-Za-z]", mening): continue
        v = model.generate(mening, audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg, temperature=temp)
        v = trimma(v)
        delar.append(v)
        if i < len(bitar) - 1:
            paus = PAUS.get(tag, 0.4) * (1.8 if mening.endswith("...") or mening.endswith("…") else 1.0) * (0.8 + 0.4 * ((zlib.crc32((f["fil"] + str(i)).encode()) % 100) / 100))
            delar.append(torch.zeros(1, int(paus * model.sr)))
    wav = torch.cat(delar, dim=-1)
    w = os.path.join(tmp, "a.wav"); ta.save(w, wav, model.sr)
    af = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.1," + extra + FILTER.get(f["kind"], FILTER["stream"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-af", af, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "56k", os.path.join(ut, f["fil"] + ".mp3")], check=True)
    n += 1; print(f["fil"], f["who"], tag, styrka, round(wav.shape[-1] / model.sr, 1), "s", flush=True)
print(n, "repliker inspelade i", os.path.relpath(ut, ROT))
