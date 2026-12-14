# Zonos (Zyphra, Apache 2.0): klonar en röst ur ett referensklipp och styr känslan med en emotionsvektor.
#   C:\AI\zonos\.venv\Scripts\python.exe tools\rost\zonos_rost.py <jobb.json> <utmapp>
# Jobb: [{id, ref (wav), text, kansla: {fear, sadness, surprise, anger, happiness, neutral, ...}, pitch_std?, rate?, seed?}]
# Befintliga wav hoppas över.
import json, os, sys
E = r"C:\AI\espeak\ut\eSpeak NG"
os.environ.setdefault("PHONEMIZER_ESPEAK_LIBRARY", os.path.join(E, "libespeak-ng.dll"))
os.environ.setdefault("ESPEAK_DATA_PATH", os.path.join(E, "espeak-ng-data"))
import torch, torchaudio
from zonos.model import Zonos
from zonos.conditioning import make_cond_dict

NAMN = ["happiness", "sadness", "disgust", "fear", "surprise", "anger", "other", "neutral"]
jobb = json.load(open(sys.argv[1], encoding="utf-8")); ut = sys.argv[2]; os.makedirs(ut, exist_ok=True)
m = Zonos.from_pretrained("Zyphra/Zonos-v0.1-transformer", device="cuda")
talare = {}
for j in jobb:
    fil = os.path.join(ut, j["id"] + ".wav")
    if os.path.exists(fil): continue
    if j["ref"] not in talare:
        w, hz = torchaudio.load(j["ref"]); talare[j["ref"]] = m.make_speaker_embedding(w, hz)
    k = j.get("kansla", {}); emo = [float(k.get(n, 0.05)) for n in NAMN]
    torch.manual_seed(j.get("seed", 1))
    cond = make_cond_dict(text=j["text"], speaker=talare[j["ref"]], language=j.get("lang", "en-us"), emotion=emo,
                          pitch_std=j.get("pitch_std", 20.0), speaking_rate=j.get("rate", 15.0))
    koder = m.generate(m.prepare_conditioning(cond), max_new_tokens=86 * 20, disable_torch_compile=True)
    a = m.autoencoder.decode(koder).cpu()
    torchaudio.save(fil, a[0], m.autoencoder.sampling_rate); print(j["id"], round(a.shape[-1] / m.autoencoder.sampling_rate, 1), "s", flush=True)
