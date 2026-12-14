# Väljer den räddaste av flera Orpheus-tagningar (<namn>-t1.wav, -t2 …) → <namn>.wav. Bland tagningarna där Whisper hör
# rätt ord (ordfel ≤ 0,3) vinner den med störst tonhöjdsspridning + tempo + dynamik (mått ur matt.py).
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\velj.py <jobb.json> <wavmapp>
import json, os, re, shutil, sys, torch
d = os.path.join(os.path.dirname(torch.__file__), "lib"); os.add_dll_directory(d); os.environ["PATH"] = d + os.pathsep + os.environ["PATH"]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import soundfile as sf, matt
jobb, mapp = json.load(open(sys.argv[1], encoding="utf-8")), sys.argv[2]
grupper = {}
for j in jobb: grupper.setdefault(re.sub(r"-t\d+$", "", j["id"]), []).append(j)
for namn, js in grupper.items():
    ref = re.sub(r"<[^>]+>", "", js[0]["text"]); bast = None
    for j in js:
        f = os.path.join(mapp, j["id"] + ".wav")
        if not os.path.exists(f): continue
        a, sr = sf.read(f); fel = matt.ordfel(ref, matt.hors(a, sr)); u = matt.uttryck(a, sr)
        poang = u["ton"] + 0.5 * u["fart"] + 0.1 * u["dyn"] - 30 * fel - (100 if fel > 0.3 else 0)
        print(f"  {j['id']}: fel {fel:.2f} ton {u['ton']} fart {u['fart']} dyn {u['dyn']} → {poang:.1f}", flush=True)
        if bast is None or poang > bast[0]: bast = (poang, f)
    if bast: shutil.copyfile(bast[1], os.path.join(mapp, namn + ".wav")); print(f"{namn} ← {os.path.basename(bast[1])}", flush=True)
