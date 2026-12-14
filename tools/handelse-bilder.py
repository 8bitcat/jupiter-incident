# Del 2 av tools/handelse-bilder.mjs: rårutorna → kort (1920×1080) och detaljsida (1080×1920), med pixlarna skarpa.
import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

UT = os.path.join(os.path.dirname(__file__), '..', 'app', 'store', 'handelse')

def tack(im, w, h):
    """Skala så att bilden täcker w×h (närmaste granne, pixelkonst) och beskär mitten."""
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.NEAREST)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def vinjett(im):
    w, h = im.size
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    d.ellipse((-w * 0.15, -h * 0.15, w * 1.15, h * 1.15), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) // 6))
    return Image.composite(im, Image.new('RGB', (w, h), (0, 0, 0)), m)

def linjer(im):
    d = ImageDraw.Draw(im)
    for y in range(0, im.height, 4): d.line((0, y, im.width, y), fill=(0, 0, 0), width=1)
    return im

ljus = lambda im: ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.7)).enhance(1.15)  # kortet syns i ljusa App Store
st = ljus(Image.open(os.path.join(UT, 'radu-station.png')).convert('RGB'))
di = ljus(Image.open(os.path.join(UT, 'radu-dish.png')).convert('RGB'))
kort = linjer(vinjett(tack(st, 1920, 1080)))
kort.save(os.path.join(UT, 'kort.png'))
# detaljsidan: parabolen överst, kontrollrummet under
det = Image.new('RGB', (1080, 1920), (0, 0, 0))
det.paste(tack(di, 1080, 960), (0, 0)); det.paste(tack(st, 1080, 960), (0, 960))
linjer(vinjett(det)).save(os.path.join(UT, 'detalj.png'))
print('kort.png', kort.size, 'detalj.png', det.size)
