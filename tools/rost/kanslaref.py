# Känslo-referenser per rollfigur (Carl 2026-12-07: «låter inte alls rädd», «gör om rösterna så att orolig är mer orolig»).
# Chatterbox härmar inte bara rösten utan också tonfallet i referensen – med en platt Kokoro-referens blir allt platt.
# Därför: för varje figur och känslofamilj spelas en känsloladdad text in flera gånger med hög exaggeration ur Kokoro-
# referensen, och den tagning som är mest uttrycksfull (tonhöjd + dynamik), fortfarande begriplig (Whisper) och fortfarande
# låter som samma person (röstavtryck) sparas som tools/out/ref/<VEM>-<familj>.wav. kansla.py läser repliken med den.
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\kanslaref.py [--bara TYZ] [--om]
import json, os, sys, zlib
import numpy as np, torch, torchaudio as ta, librosa
from chatterbox.tts import ChatterboxTTS
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matt import hors, ordfel, uttryck

HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
REF = os.path.join(ROT, "tools", "out", "ref")
FAMILJ = {"radd": "radd", "panik": "radd", "orolig": "orolig", "glad": "glad", "saker": "saker", "sorg": "sorg", "viskar": "viskar"}
TEXT = {
    "radd": "Oh god. Oh god, no... did you hear that? Something is out there. It's on the hull. Please... please, I don't want to die out here.",
    "orolig": "Okay... okay, that's not right. The numbers keep changing, and I don't know why. Should we be worried? I think... I think we should be worried.",
    "glad": "Oh my gosh, hi! Welcome, welcome! This is amazing, you guys are actually here! Look at that, Jupiter, right outside the window!",
    "saker": "Listen to me. We follow the procedure, step by step. I have done this a hundred times. We are going to be fine.",
    "sorg": "I keep thinking about home... about my mom's kitchen. I'm sorry. I'm so sorry. I should have said goodbye.",
    "viskar": "Shh... keep your voice down. It can hear us. Don't move. Just... don't move.",
}
# (exaggeration, cfg, temperatur) per tagning; flera försök, bästa vinner
FORSOK = {"radd": [(1.6, 0.25, 0.9), (1.9, 0.2, 0.95), (1.4, 0.3, 0.85)],
          "orolig": [(1.3, 0.28, 0.88), (1.5, 0.24, 0.9), (1.15, 0.32, 0.85)],
          "glad": [(1.4, 0.32, 0.88), (1.6, 0.28, 0.9), (1.2, 0.38, 0.85)],
          "saker": [(0.9, 0.5, 0.8), (1.05, 0.45, 0.8)],
          "sorg": [(1.15, 0.28, 0.85), (1.3, 0.25, 0.85)],
          "viskar": [(1.0, 0.28, 0.8), (1.15, 0.25, 0.85)]}
kansla = json.load(open(os.path.join(HAR, "kansla.json"), encoding="utf-8"))
fraser = json.load(open(os.path.join(ROT, "tools", "out", "rost-fraser.json"), encoding="utf-8"))
behov = {}
for f in fraser:
    t = kansla.get(f["fil"], ["lugn", 2])[0]
    if f["who"] != "HALCYON" and t in FAMILJ: behov.setdefault(f["who"], set()).add(FAMILJ[t])
bara = sys.argv[sys.argv.index("--bara") + 1] if "--bara" in sys.argv else ""
model = ChatterboxTTS.from_pretrained(device="cuda")
def avtryck(wav, sr):
    a = librosa.resample(np.asarray(wav, dtype=np.float32).reshape(-1), orig_sr=sr, target_sr=16000)
    e = model.ve.embeds_from_wavs([a], sample_rate=16000); e = e / np.linalg.norm(e); return e.reshape(-1)
rapport = {}
for vem, fams in sorted(behov.items()):
    if bara and vem != bara: continue
    bas = os.path.join(REF, vem + ".wav"); b, bsr = ta.load(bas); bav = avtryck(b[0].numpy(), bsr)
    for fam in sorted(fams):
        ut = os.path.join(REF, f"{vem}-{fam}.wav")
        if os.path.exists(ut) and "--om" not in sys.argv: continue
        tagningar = []
        for i, (ex, cfg, temp) in enumerate(FORSOK[fam]):
            torch.manual_seed(zlib.crc32(f"{vem}{fam}{i}".encode()) % 100000)
            v = model.generate(TEXT[fam], audio_prompt_path=bas, exaggeration=ex, cfg_weight=cfg, temperature=temp)
            w = v[0].numpy(); fel = ordfel(TEXT[fam], hors(w, model.sr)); u = uttryck(w, model.sr)
            lik = float(np.dot(avtryck(w, model.sr), bav)); s = u["ton"] + 0.35 * u["dyn"]
            ok = fel <= 0.2 and lik >= 0.7
            tagningar.append((ok, s, i, v, fel, lik, u)); print(vem, fam, i, "ok" if ok else "--", "fel", round(fel, 2), "lik", round(lik, 3), u, flush=True)
        tagningar.sort(key=lambda x: (x[0], x[1]), reverse=True)
        ok, s, i, v, fel, lik, u = tagningar[0]
        ta.save(ut, v, model.sr); rapport[f"{vem}-{fam}"] = {"tagning": i, "ok": ok, "fel": round(fel, 2), "lik": round(lik, 3), **u}
        print("  →", ut, "tagning", i, flush=True)
json.dump(rapport, open(os.path.join(REF, "rapport.json"), "a" if bara else "w", encoding="utf-8"), indent=1)
print("klart", len(rapport))
