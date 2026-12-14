# Referensklipp per röst (ren Kokoro, inget filter) som Chatterbox härmar, så att alla behåller sin röst men får känsla.
#   D:\StrengthStretching\tools\rost\.venv\Scripts\python.exe tools\rost\ref.py   → tools/out/ref/<VEM>.wav
import os, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
HAR = os.path.dirname(os.path.abspath(__file__)); ROT = os.path.abspath(os.path.join(HAR, "..", ".."))
MOD = r"D:\StrengthStretching\tools\rost"
ROSTER = {"RUTH": ("bf_emma", 0.95, "en-gb"), "MAYA": ("af_bella", 1.0, "en-us"), "TYZ": ("am_puck", 1.02, "en-us"), "JUN": ("am_michael", 1.0, "en-us"),
          "THEO": ("am_fenrir", 0.97, "en-us"), "MC": ("bm_george", 1.0, "en-gb"), "DISPATCH": ("af_jessica", 0.92, "en-us"), "KESTREL": ("am_adam", 0.98, "en-us"),
          # GROUND_SHIFT.bin (2026-12-14): markstationens nattskift
          "DANA": ("af_sarah", 0.95, "en-us"), "MARCUS": ("am_liam", 1.02, "en-us"), "PRIYA": ("af_nova", 1.0, "en-us")}
TEXT = ("We left Earth orbit on a Thursday, and nobody slept that night. The ship is small, the coffee is terrible, "
        "and Jupiter gets a little bigger every morning. If you are hearing this, the signal made it home.")
k = Kokoro(os.path.join(MOD, "kokoro-v1.0.onnx"), os.path.join(MOD, "voices-v1.0.bin"))
for vem, (rost, fart, lang) in ROSTER.items():
    if os.path.exists(os.path.join(ROT, "tools", "out", "ref", vem + ".wav")): continue   # bara nya röster
    a, hz = k.create(TEXT, voice=rost, speed=fart, lang=lang)
    sf.write(os.path.join(ROT, "tools", "out", "ref", vem + ".wav"), a, hz); print(vem, round(len(a) / hz, 1), "s")
