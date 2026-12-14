# Alla repliker för Maya, Tyler, Jun, Theo och Ruth med Zonos (Carl 12-10: «ingen låter rädd», Ruths rädda röst «en robot»;
# val i BESLUT.md 12-13: rädsla på panik-nivå, Ruth = bf_emma). Känslan per replik ur tools/rost/kansla.json.
# Tre steg, i två venv:er (Zonos-venv:en har ingen Whisper):
#   py  tools\rost\zonos_alla.py jobb [--runda N]   → tools/out/zonos-alla/jobb-N.json (tre tagningar per replik, runda 1;
#                                                     runda 2+ bara repliker som saknar godkänd tagning, nya frön)
#   C:\AI\zonos\.venv\Scripts\python.exe tools\rost\zonos_rost.py tools\out\zonos-alla\jobb-N.json tools\out\zonos-alla\wav
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\zonos_alla.py valj   → bästa tagningen per replik, val.json
#   … zonos_alla.py koda   → audio/v/<fil>.mp3 (samma filter som förut) + inspelat.json; sedan node tools/rost/radio.mjs --om
# Inga darr-/vibratofilter i efterhand: det var dem som gjorde Chatterbox-rädslan robotisk. Zonos bär rädslan själv.
import json, os, re, subprocess, sys, datetime

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
MAPP = os.path.join(ROT, "tools", "out", "zonos-alla"); WAV = os.path.join(MAPP, "wav"); os.makedirs(WAV, exist_ok=True)
REF = os.path.join(ROT, "tools", "out", "rostprov", "ref")
ROST = {"MAYA": "leah", "TYZ": "zac", "JUN": "dan", "THEO": "leo", "RUTH": "bf_emma"}
# GROUND_SHIFT.bin (2026-12-14): markstationen. Referenserna är Kokoro-röster ur tools/rost/ref.py (tools/out/ref);
# MC och KESTREL får Zonos bara i de nya segmenten (19–), de gamla replikerna behåller sina röster.
NYA = {"DANA": "DANA", "MARCUS": "MARCUS", "PRIYA": "PRIYA", "MC": "MC", "KESTREL": "KESTREL"}
def refvag(who): return os.path.join(REF, ROST[who] + ".wav") if who in ROST else os.path.join(ROT, "tools", "out", "ref", NYA[who] + ".wav")
# känsla → Zonos (emotion, pitch_std, speaking_rate). Rädslan ett steg upp mot röstprovet (BESLUT.md: panik-nivå).
NIVA = {
    "glad":   ({"happiness": .65, "neutral": .3, "surprise": .1}, 45, 15),
    "lugn":   ({"neutral": .6, "anger": .15}, 25, 14),
    "saker":  ({"neutral": .5, "happiness": .2, "anger": .2}, 30, 15),
    "kall":   ({"neutral": .8, "anger": .25}, 15, 14),
    "sorg":   ({"sadness": .8, "neutral": .2}, 30, 13),
    "viskar": ({"fear": .35, "neutral": .4, "sadness": .2}, 20, 13),
    "orolig": ({"fear": .6, "surprise": .15, "sadness": .1}, 50, 16),
    "radd":   ({"fear": .9, "surprise": .3}, 70, 18),
    "panik":  ({"fear": 1.0, "surprise": .35}, 85, 19),
}
RADSLA = {"orolig", "radd", "panik"}
FILTER = {   # samma som kansla.py
    "stream": "highpass=f=140,lowpass=f=7000,acompressor=threshold=0.12:ratio=3:attack=5:release=80,volume=1.4",
    "log": "highpass=f=320,lowpass=f=3300,acrusher=bits=9:mix=0.18,acompressor=threshold=0.1:ratio=4,volume=1.6",
    "cctv": "highpass=f=260,lowpass=f=3000,aecho=0.8:0.55:60|130:0.3|0.18,volume=1.5",
}
FRAN = int(sys.argv[sys.argv.index("--fran") + 1]) if "--fran" in sys.argv else 0   # bara segment med id ≥ FRAN
segid = lambda f: int(f["fil"][1:3]) if re.match(r"s\d\d-", f["fil"]) else 0
fraser = [f for f in json.load(open(os.path.join(ROT, "tools", "out", "rost-fraser.json"), encoding="utf-8"))
          if (f["who"] in ROST or (f["who"] in NYA and segid(f) >= 19)) and segid(f) >= FRAN]
kansla = json.load(open(os.path.join(HAR, "kansla.json"), encoding="utf-8"))
VAL = os.path.join(MAPP, "val.json"); val = json.load(open(VAL, encoding="utf-8")) if os.path.exists(VAL) else {}
def tagg(f): return (kansla.get(f["fil"]) or kansla.get(re.sub(r"-\d$", "", f["fil"])) or ["lugn", 1])[0]
def ren(t): return t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("{handle}", "").strip()
steg = sys.argv[1] if len(sys.argv) > 1 else ""

if steg == "jobb":
    runda = int(sys.argv[sys.argv.index("--runda") + 1]) if "--runda" in sys.argv else 1
    jobb = []
    for f in fraser:
        if runda > 1 and val.get(f["fil"], {}).get("ok"): continue
        emo, ton, fart = NIVA.get(tagg(f), NIVA["lugn"])
        for t in range(3):
            frö = (runda - 1) * 3 + t + 1
            jobb.append({"id": f"{f['fil']}-t{frö}", "ref": refvag(f["who"]), "text": ren(f["text"]),
                         "kansla": emo, "pitch_std": ton, "rate": fart, "seed": 1000 + frö})
    p = os.path.join(MAPP, f"jobb-{runda}.json"); json.dump(jobb, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(jobb), "tagningar →", p)

elif steg == "valj":
    import torch
    d = os.path.join(os.path.dirname(torch.__file__), "lib"); os.add_dll_directory(d); os.environ["PATH"] = d + os.pathsep + os.environ["PATH"]
    sys.path.insert(0, HAR); import soundfile as sf, matt
    for f in fraser:
        ref = ren(f["text"]); r0 = matt._ord(ref)[:1]; radd = tagg(f) in RADSLA; bast = val.get(f["fil"])
        for w in sorted(os.listdir(WAV)):
            m = re.fullmatch(re.escape(f["fil"]) + r"-t(\d+)\.wav", w)
            if not m or (bast and w in bast.get("provade", [])): continue
            a, sr = sf.read(os.path.join(WAV, w)); hort = matt.hors(a, sr); fel = matt.ordfel(ref, hort); u = matt.uttryck(a, sr)
            forst = not r0 or r0[0] in matt._ord(hort)[:2]   # Zonos tappar ibland första ordet
            ok = fel <= 0.3 and forst
            poang = (u["ton"] + 0.5 * u["fart"] + 0.1 * u["dyn"] if radd else 0.2 * u["ton"]) - 30 * fel - (0 if ok else 100)
            print(f"  {w}: fel {fel:.2f} först {'ja' if forst else 'NEJ'} ton {u['ton']} → {poang:.1f}", flush=True)
            prov = (bast or {}).get("provade", []) + [w]
            if not bast or poang > bast["poang"]:
                bast = {"wav": w, "poang": round(poang, 2), "ok": ok, "fel": round(fel, 2), "ton": u["ton"], "hort": hort}
            bast["provade"] = prov
        if bast: val[f["fil"]] = bast; print(f["fil"], f["who"], tagg(f), "←", bast["wav"], "ok" if bast["ok"] else "KOLLA", flush=True)
        json.dump(val, open(VAL, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    dåliga = [k for k in (f["fil"] for f in fraser) if not val.get(k, {}).get("ok")]
    print(len(fraser) - len(dåliga), "godkända,", len(dåliga), "kvar:", ",".join(dåliga))

elif steg == "koda":
    ut = os.path.join(ROT, "audio", "v"); INSP = os.path.join(HAR, "inspelat.json")
    insp = json.load(open(INSP, encoding="utf-8")) if os.path.exists(INSP) else {}; n = 0
    for f in fraser:
        v = val.get(f["fil"])
        if not v: print("SAKNAS", f["fil"]); continue
        extra = "volume=0.8," if tagg(f) == "viskar" else ""
        af = ("silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,"
              "areverse,apad=pad_dur=0.1," + extra + FILTER.get(f["kind"], FILTER["stream"]))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(WAV, v["wav"]), "-af", af, "-ac", "1", "-ar", "24000",
                        "-c:a", "libmp3lame", "-b:a", "56k", os.path.join(ut, f["fil"] + ".mp3")], check=True)
        insp[f["fil"]] = {"motor": "zonos", "kansla": [tagg(f), 0], "ref": os.path.basename(refvag(f["who"])),
                          "datum": datetime.date.today().isoformat(), "ok": v["ok"], "fel": v["fel"], "ton": v["ton"]}; n += 1
    json.dump(insp, open(INSP, "w", encoding="utf-8"), ensure_ascii=False, indent=0); print(n, "filer i audio/v/")
else:
    print(__doc__ or open(__file__, encoding="utf-8").read().split("import")[0])
