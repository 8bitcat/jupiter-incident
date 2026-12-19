# Game Center-bilder (utbyggnaden 2026-12-14, E5): en 1024×1024 PNG per prestation i spelets CRT-stil.
#   python tools/gc-bilder.py      → app/store/gc/bilder/<id>.png
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

UT = os.path.join(os.path.dirname(__file__), '..', 'app', 'store', 'gc', 'bilder')
os.makedirs(UT, exist_ok=True)
F = 'C:/Windows/Fonts/consolab.ttf'
ORANGE, ROD, BARN, GRON = (255, 159, 58), (255, 59, 59), (255, 211, 111), (111, 255, 154)

# id: (stor text, liten text, färg, ruter)
BILDER = {
    'file1': ('12/12', 'HALCYON', ORANGE, False),
    'file2': ('6/6', 'GS-4 NIGHT', ORANGE, False),
    'reel15': ('15', 'REEL', GRON, False),
    'ending.silence': ('E1', 'SILENCE', ROD, False),
    'ending.chorus': ('E2', 'CHORUS', ROD, False),
    'ending.one': ('E3', 'ONE', ROD, False),
    'ending.onshift': ('E4', 'ON SHIFT', ROD, False),
    'evidence.first': ('1/6', 'EVIDENCE', BARN, True),
    'evidence.all': ('6/6', 'EVIDENCE', BARN, True),
    'decode.first': ('01', 'DECODED', GRON, False),
    'docs.first': ('4/4', 'FILES', ORANGE, False),
    'clock.0314': ('03:14', 'CLOCK', ROD, False),
}

def bild(stor, liten, farg, ruter):
    S = 1024
    im = Image.new('RGB', (S, S), (7, 9, 12))
    d = ImageDraw.Draw(im)
    # ram som en monitor
    d.rounded_rectangle((64, 64, S - 64, S - 64), radius=48, outline=tuple(c // 3 for c in farg), width=10)
    glod = Image.new('RGB', (S, S), (0, 0, 0)); g = ImageDraw.Draw(glod)
    y0 = 400
    if ruter:  # bevisets romb
        g.polygon([(S // 2, 200), (S // 2 + 110, 330), (S // 2, 460), (S // 2 - 110, 330)], fill=farg)
        y0 = 560
    fs = 300 if len(stor) <= 3 else 230
    if ruter: fs = 190
    f1 = ImageFont.truetype(F, fs)
    w = g.textlength(stor, font=f1)
    g.text(((S - w) / 2, y0 - fs * 0.15 if not ruter else y0 - 40), stor, font=f1, fill=farg)
    f2 = ImageFont.truetype(F, 84)
    w2 = g.textlength(liten, font=f2)
    g.text(((S - w2) / 2, 770), liten, font=f2, fill=tuple(int(c * 0.8) for c in farg))
    im = Image.composite(Image.new('RGB', (S, S), (0, 0, 0)), im, Image.new('L', (S, S), 0))
    im.paste(Image.blend(im, glod.filter(ImageFilter.GaussianBlur(18)), 0.6), (0, 0))
    im = Image.fromarray(__import__('numpy').maximum(__import__('numpy').array(im), __import__('numpy').array(glod)))
    d = ImageDraw.Draw(im)
    for y in range(0, S, 6):  # svepande linjer
        d.line((0, y, S, y), fill=(0, 0, 0), width=2)
    # REC-prick
    d.ellipse((118, 118, 150, 150), fill=ROD)
    return im

for k, (a, b, c, r) in BILDER.items():
    p = os.path.join(UT, k + '.png')
    bild(a, b, c, r).save(p)
    print('→', os.path.relpath(p))
