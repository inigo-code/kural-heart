"""Before and after, side by side, for every screen and combination shot by shoot.mjs.

python -I design/fresh/compare.py  ->  design/fresh/shots/compare/<screen>-<combo>.png (before | after), cropped to the
taller of the two screens' content, with the tab bar kept at the foot.
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(HERE, 'shots')
OUT = os.path.join(S, 'compare')
os.makedirs(OUT, exist_ok=True)
font = ImageFont.truetype(os.path.join(HERE, '..', '..', 'assets', 'fonts', 'AnekTamil-Medium.ttf'), 22)


def content_bottom(im):
    """The last row above the tab bar that differs from the background colour, plus a margin."""
    w, h = im.size
    px = im.convert('RGB').load()
    bg = px[w - 2, h - 220]
    # The tab bar: the bottom 90 rows.
    for y in range(h - 100, 0, -4):
        row = [px[x, y] for x in range(0, w, 6)]
        if any(sum(abs(a - b) for a, b in zip(p, bg)) > 24 for p in row):
            return min(h - 100, y + 30)
    return h - 100


for f in sorted(os.listdir(os.path.join(S, 'before'))):
    a = os.path.join(S, 'before', f)
    b = os.path.join(S, 'after', f)
    if not os.path.exists(b):
        continue
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    cut = max(content_bottom(A), content_bottom(B))
    tab = 90
    h = cut + tab + 40
    sheet = Image.new('RGB', (412 * 2 + 30, h), '#7d7a75')
    for i, im in enumerate((A, B)):
        x = i * (412 + 30)
        sheet.paste(im.crop((0, 0, 412, cut)), (x, 40))
        sheet.paste(im.crop((0, im.size[1] - tab, 412, im.size[1])), (x, 40 + cut))
        ImageDraw.Draw(sheet).text((x + 8, 8), ('Before' if i == 0 else 'After') + ' · ' + f[:-4], fill='white', font=font)
    sheet.save(os.path.join(OUT, f))
    print(f, sheet.size)
