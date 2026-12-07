# Rösterna med inlevelse (Carl 2026-12-07: «de pratar neutralt men jag känner ingen rädsla i rösterna … eller confidence»,
# «låter som en robot», «gör om rösterna så att orolig är mer orolig»).
# Chatterbox (Resemble AI, MIT, lokalt på grafikkortet) läser varje replik med rollfigurens röst och den känsla som står i
# tools/rost/kansla.json { fil: [känsla, styrka 1–3] }. Referensen är känsloreferensen tools/out/ref/<VEM>-<familj>.wav
# (kanslaref.py: samma röst, men redan rädd/orolig/glad …) – Chatterbox härmar tonfallet i referensen, så en platt referens
# gav platta repliker. Varje mening prövas mot Whisper (babblar den eller tappar ord tas en ny tagning, högst 4) och den mest
# uttrycksfulla begripliga tagningen vinner. Mellan meningarna en paus som hör till känslan, i rädsla med ett andetag.
# Efteråt samma filter som gor.py (ström/logg/kamera) → audio/v/<fil>.mp3; sedan `node tools/rost/radio.mjs --om` → audio/vr.
# Varje inspelning skrivs i tools/rost/inspelat.json (manus-artefakten visar «röst: Chatterbox»). HALCYON behåller Kokoro.
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\kansla.py                  allt
#   … kansla.py --bara s14                 bara filer som börjar så
#   … kansla.py --prov s01-06,s13-07 …     prov: skriver tools/out/prov/v/<fil>.mp3 i stället för audio/v
import json, os, re, subprocess, sys, zlib, datetime
import torch, torchaudio as ta
import torchaudio.functional as AF
from chatterbox.tts import ChatterboxTTS
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matt import hors, ordfel, uttryck

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
FILTER = {
    "stream": "highpass=f=140,lowpass=f=7000,acompressor=threshold=0.12:ratio=3:attack=5:release=80,volume=1.4",
    "log": "highpass=f=320,lowpass=f=3300,acrusher=bits=9:mix=0.18,acompressor=threshold=0.1:ratio=4,volume=1.6",
    "cctv": "highpass=f=260,lowpass=f=3000,aecho=0.8:0.55:60|130:0.3|0.18,volume=1.5",
}
FAMILJ = {"radd": "radd", "panik": "radd", "orolig": "orolig", "glad": "glad", "saker": "saker", "sorg": "sorg", "viskar": "viskar"}
# känsla → (exaggeration, cfg_weight, temperatur, efterfilter). Referensen bär redan känslan; exaggeration förstärker den.
# Lägre cfg = mer dramatisk takt. Rädsla: lite högre tonläge (stressad röst) och darr; panik också fortare.
UPP = lambda k: f"asetrate={round(24000 * k)},aresample=24000,atempo={1 / k:.4f},"   # Chatterbox ger 24 kHz
KANSLA = {
    "glad": (1.0, 0.35, 0.85, ""), "lugn": (0.45, 0.5, 0.7, ""), "saker": (0.7, 0.5, 0.75, ""),
    "orolig": (1.15, 0.3, 0.88, UPP(1.03) + "tremolo=f=5.5:d=0.12,"),
    "radd": (1.35, 0.25, 0.9, UPP(1.05) + "vibrato=f=6.5:d=0.15,tremolo=f=6:d=0.2,"),
    "panik": (1.4, 0.28, 0.92, UPP(1.07) + "atempo=1.06,vibrato=f=7.5:d=0.22,tremolo=f=7:d=0.25,"),
    "viskar": (0.9, 0.3, 0.8, "volume=0.8,"), "sorg": (1.0, 0.3, 0.85, "atempo=0.95,"), "kall": (0.3, 0.7, 0.6, "atempo=0.97,"),
}
# paus efter varje mening (sekunder) per känsla
PAUS = {"glad": 0.3, "lugn": 0.45, "saker": 0.4, "orolig": 0.65, "radd": 0.55, "panik": 0.25, "viskar": 0.7, "sorg": 0.85, "kall": 0.65}
ANDAS = {"orolig": 0.5, "radd": 0.8, "panik": 1.0, "viskar": 0.4}   # sannolikhet för ett hörbart andetag i pausen
def trimma(v, tröskel=0.012):   # tystnaden före och efter en mening
    a = v.abs().squeeze(0); i = (a > tröskel).nonzero()
    if len(i) == 0: return v
    return v[:, max(0, int(i[0]) - 480): min(v.shape[-1], int(i[-1]) + 2400)]
def andetag(sr, lang, styrka, fro):   # ett snabbt inandat andetag: filtrerat brus med svällande kurva
    g = torch.Generator().manual_seed(fro); n = int(lang * sr)
    b = torch.randn(1, n, generator=g)
    b = AF.bandpass_biquad(b, sr, 1400, 0.7); b = AF.highpass_biquad(b, sr, 500)
    t = torch.linspace(0, 1, n); kurva = (t ** 1.5) * (1 - t) ** 0.6; kurva = kurva / kurva.max()
    b = b * kurva; return b / b.abs().max() * styrka
fraser = json.load(open(os.path.join(ROT, "tools", "out", "rost-fraser.json"), encoding="utf-8"))
kansla = json.load(open(os.path.join(HAR, "kansla.json"), encoding="utf-8"))
bara = sys.argv[sys.argv.index("--bara") + 1] if "--bara" in sys.argv else ""
prov = sys.argv[sys.argv.index("--prov") + 1].split(",") if "--prov" in sys.argv else None
# --om a,b: spela in just de filerna igen (till audio/v); --salt N ger andra tagningar än förra gången
om = sys.argv[sys.argv.index("--om") + 1].split(",") if "--om" in sys.argv else None
salt = int(sys.argv[sys.argv.index("--salt") + 1]) if "--salt" in sys.argv else 0
ut = os.path.join(ROT, "tools", "out", "prov", "v") if prov else os.path.join(ROT, "audio", "v")
tmp = os.path.join(ROT, "tools", "out", "kansla-tmp"); os.makedirs(tmp, exist_ok=True); os.makedirs(ut, exist_ok=True)
INSP = os.path.join(HAR, "inspelat.json")
inspelat = json.load(open(INSP, encoding="utf-8")) if os.path.exists(INSP) else {}
model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
n = 0
for f in fraser:
    if f["who"] == "HALCYON": continue
    if prov and f["fil"] not in prov: continue
    if om and f["fil"] not in om: continue
    if bara and not f["fil"].startswith(bara): continue
    tag, styrka = kansla.get(f["fil"], ["lugn", 2])
    ex, cfg, temp, extra = KANSLA.get(tag, KANSLA["lugn"])
    ex = max(0.25, min(2.0, ex + 0.15 * (styrka - 2)))
    text = f["text"] if f["text"][-1:] in ".?!…" else f["text"] + "."
    # en mening i taget, med en paus efter som hör till känslan (Carl: «pausen på punkten är för kort, det låter som en
    # robot») – längre för orolig/sorg/viskar, kort i panik; «...» ger en extra lång paus
    bitar, delar, matt = [m.group(0).strip() for m in re.finditer(r"[^.?!…]+(?:\.\.\.|[.?!…]+)?", text) if m.group(0).strip(" .")], [], []
    ref = os.path.join(ROT, "tools", "out", "ref", f"{f['who']}-{FAMILJ.get(tag, '')}.wav")
    bas = os.path.join(ROT, "tools", "out", "ref", f["who"] + ".wav")
    if not os.path.exists(ref): ref = bas
    for i, mening in enumerate(bitar):
        if not re.search(r"[A-Za-z]", mening): continue
        tagningar = []
        for forsok in range(5):
            torch.manual_seed((zlib.crc32(f["fil"].encode()) + 7919 * i + 104729 * forsok + 15485863 * salt) % 1000000)
            e = ex if forsok < 2 else max(0.4, ex - 0.25 * (forsok - 1))   # babblar den: lite mindre överdrift
            # sista utvägen: den lugna grundreferensen, nästan ingen överdrift – hellre begriplig än känslosam
            r, c = (bas, 0.5) if forsok == 4 else (ref, cfg)
            v = trimma(model.generate(mening, audio_prompt_path=r, exaggeration=0.6 if forsok == 4 else e, cfg_weight=c, temperature=temp))
            w = v[0].numpy(); fel = ordfel(mening, hors(w, model.sr)); u = uttryck(w, model.sr)
            # ett ord för mycket/för lite i en kort mening är ofta bara Whisper; men babbel (för lång) syns i längden
            lang_ok = v.shape[-1] / model.sr < 1.2 + 0.55 * len(mening.split())
            ok = fel <= (0.34 if len(mening.split()) <= 3 else 0.25) and lang_ok
            tagningar.append((ok, u["ton"] + 0.35 * u["dyn"] if tag in ANDAS or tag in ("glad", "sorg") else -fel, v, fel, u))
            if ok and forsok >= 1: break
            if ok and tag in ("lugn", "kall", "saker"): break
        tagningar.sort(key=lambda x: (x[0], x[1]), reverse=True)
        ok, _, v, fel, u = tagningar[0]
        matt.append({"ok": ok, "fel": round(fel, 2), "ton": u["ton"], "tagningar": len(tagningar)})
        delar.append(v)
        if i < len(bitar) - 1:
            h = zlib.crc32((f["fil"] + str(i)).encode()) % 100
            paus = PAUS.get(tag, 0.4) * (1.8 if mening.endswith("...") or mening.endswith("…") else 1.0) * (0.8 + 0.4 * h / 100)
            if tag in ANDAS and h / 100 < ANDAS[tag]:
                la = 0.32 if tag == "panik" else 0.42
                pre = torch.zeros(1, int(max(0.05, paus - la) * 0.5 * model.sr)); post = torch.zeros(1, int(max(0.05, paus - la) * 0.5 * model.sr))
                delar += [pre, andetag(model.sr, la, 0.10 if tag != "viskar" else 0.07, h), post]
            else: delar.append(torch.zeros(1, int(paus * model.sr)))
    wav = torch.cat(delar, dim=-1)
    w = os.path.join(tmp, "a.wav"); ta.save(w, wav, model.sr)
    af = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.1," + extra + FILTER.get(f["kind"], FILTER["stream"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-af", af, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "56k", os.path.join(ut, f["fil"] + ".mp3")], check=True)
    if not prov:
        inspelat[f["fil"]] = {"motor": "chatterbox", "kansla": [tag, styrka], "ref": os.path.basename(ref), "datum": datetime.date.today().isoformat(),
                              "ok": all(m["ok"] for m in matt), "fel": max(m["fel"] for m in matt) if matt else 0, "ton": max(m["ton"] for m in matt) if matt else 0}
        json.dump(inspelat, open(INSP, "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    n += 1; print(f["fil"], f["who"], tag, styrka, round(wav.shape[-1] / model.sr, 1), "s", "ok" if all(m["ok"] for m in matt) else "KOLLA", [m["fel"] for m in matt], flush=True)
print(n, "repliker inspelade i", os.path.relpath(ut, ROT))
