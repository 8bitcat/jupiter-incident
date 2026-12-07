# Mått på en inspelad replik, så att rösterna kan prövas utan att någon lyssnar (Carl 2026-12-07: «låter som en robot»,
# «låter inte alls rädd»). Används av kanslaref.py och kansla.py.
#   hors(wav, sr)            → text som Whisper hör (fångar Chatterbox när den babblar eller tappar ord)
#   ordfel(ref, hyp)         → andel fel ord (0 = exakt)
#   uttryck(wav, sr)         → {"ton": tonhöjdens spridning i halvtoner, "fart": stavelser/s ungefär, "dyn": ljudstyrkans spridning}
import re
import numpy as np, librosa

_wh = None
def hors(wav, sr):
    global _wh
    a = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr != 16000: a = librosa.resample(a, orig_sr=sr, target_sr=16000)
    from faster_whisper import WhisperModel
    if _wh is None:
        try:   # CTranslate2 behöver cuBLAS – torch cu124 har den i torch/lib
            import os, torch; os.add_dll_directory(os.path.join(os.path.dirname(torch.__file__), "lib"))
            _wh = WhisperModel("small.en", device="cuda", compute_type="float16"); list(_wh.transcribe(np.zeros(16000, np.float32))[0])
        except Exception: _wh = WhisperModel("small.en", device="cpu", compute_type="int8")
    seg, _ = _wh.transcribe(a, language="en", beam_size=1, vad_filter=False)
    return " ".join(s.text for s in seg).strip()

_EN = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TI = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def _tal(n):   # 27 → "twenty seven" (Whisper skriver siffror, manuset ord)
    if n < 20: return _EN[n]
    if n < 100: return _TI[n // 10] + ("" if n % 10 == 0 else " " + _EN[n % 10])
    if n < 1000: return _EN[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + _tal(n % 100))
    if n < 10000: return _tal(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + _tal(n % 1000))
    return str(n)
def _ord(s):
    s = re.sub(r"(\d),(\d)", r"\1\2", s.lower())
    s = re.sub(r"\d+", lambda m: " " + _tal(int(m.group(0))) + " ", s)
    return re.sub(r"[^a-z' ]", " ", s.replace("-", " ")).split()
def ordfel(ref, hyp):
    r, h = _ord(ref), _ord(hyp)
    if not r: return 0.0
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (r[i - 1] != h[j - 1]))
    return d[len(h)] / len(r)

def uttryck(wav, sr):
    a = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr != 16000: a = librosa.resample(a, orig_sr=sr, target_sr=16000); sr = 16000
    # yin (snabb) i stället för pyin (≈10× långsammare); tonlösa rutor bort med ljudstyrkan
    f0 = librosa.yin(a, fmin=60, fmax=500, sr=sr, frame_length=1024, hop_length=256)
    e = librosa.feature.rms(y=a, frame_length=1024, hop_length=256)[0][: len(f0)]
    f = f0[: len(e)][(e > e.max() * 0.1) & (f0[: len(e)] > 65) & (f0[: len(e)] < 480)]
    ton = float(np.std(12 * np.log2(f / np.median(f)))) if len(f) > 10 else 0.0
    rms = librosa.feature.rms(y=a, frame_length=1024, hop_length=256)[0]; rd = 20 * np.log10(rms[rms > rms.max() * 0.05] + 1e-6)
    on = librosa.onset.onset_detect(y=a, sr=sr, units="time")
    return {"ton": round(ton, 2), "fart": round(len(on) / max(0.5, len(a) / sr), 2), "dyn": round(float(np.std(rd)), 2)}
