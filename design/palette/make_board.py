"""Draws board.html: Today's question card and the accents, now and in three fixes, by day and at night."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = '../../assets/fonts/'
DAY = dict(bg='#F7F1E6', surface='#FFFBF4', surface2='#EFE5D5', ink='#1F1712', ink2='#5B4C40', ink3='#6E6052')
NIGHT = dict(bg='#150D0B', surface='#21150F', surface2='#2C1D16', ink='#F6EBDD', ink2='#D2C0AC', ink3='#A8957F')
GOLD, CREAM, LABEL = '#C9A45C', '#FBF1E2', '#E9D3A4'

def mix(a, b, t):
    a, b = a.lstrip('#'), b.lstrip('#')
    return '#' + ''.join('%02X' % round(int(a[i:i+2], 16) * (1 - t) + int(b[i:i+2], 16) * t) for i in (0, 2, 4))

# Each option: silks by part, how things sit on silk, the four accents (name, day press, night press).
OPTIONS = [
    dict(key='Now', note='As shipped: cool, saturated silks; an amber button on silk at night; candy pastel accents at night.',
         silk=dict(aram='#1F4D3A', porul='#24305E', inbam='#6B2232'), nightSilk=None, onSilk='now',
         accents=[('Dawn', '#1F1712', '#F0A04B'), ('Indigo', '#3A4E86', '#9DB0E6'), ('Green', '#2F6B53', '#7FC3A5'), ('Rose', '#A8475C', '#E79AAD')]),
    dict(key='1 · Quiet on silk', note='Same silks. On silk everything is cream and gold: a cream button and hairline chips, day and night. Accents keep their hues, softened and warmed at night.',
         silk=dict(aram='#1F4D3A', porul='#24305E', inbam='#6B2232'), nightSilk=None, onSilk='cream',
         accents=[('Dawn', '#1F1712', '#F0A04B'), ('Indigo', '#3A4E86', '#A9AED6'), ('Green', '#2F6B53', '#A3C2A4'), ('Rose', '#A8475C', '#E2A3A6')]),
    dict(key='2 · Natural dyes', note='Silks as vegetable dyes that share the warm ground: moss, indigo on cotton, madder. Cream and gold on silk. Accents from the same dye pot, lamp-lit at night.',
         silk=dict(aram='#2F4A35', porul='#2E3150', inbam='#6B2C25'), nightSilk=0.3, onSilk='cream',
         accents=[('Dawn', '#1F1712', '#F0A04B'), ('Indigo', '#3E4470', '#B3AACB'), ('Moss', '#3F5A35', '#B5BF8A'), ('Madder', '#8E3A2C', '#E39A7C')]),
    dict(key='3 · Silk border at night', note='Natural dyes by day. At night the block steps back to the lamp-black card and the silk becomes its border, like a sari edge, so nothing cool fills the screen.',
         silk=dict(aram='#2F4A35', porul='#2E3150', inbam='#6B2C25'), nightSilk='border', onSilk='cream',
         accents=[('Dawn', '#1F1712', '#F0A04B'), ('Indigo', '#3E4470', '#B3AACB'), ('Moss', '#3F5A35', '#B5BF8A'), ('Madder', '#8E3A2C', '#E39A7C')]),
]

def card(o, night, part='porul'):
    g = NIGHT if night else DAY
    s = o['silk'][part]
    border = ''
    if night and o['nightSilk'] == 'border':
        fill, edge = g['surface2'], s
        border = f'border:5px solid {mix(s, "#FFFFFF", 0.12)};'
        label, text, chipOn, chipOnInk = LABEL, g['ink'], CREAM, g['bg']
    else:
        fill = mix(s, g['bg'], o['nightSilk']) if night and isinstance(o['nightSilk'], float) else s
        label, text, chipOn, chipOnInk = LABEL, CREAM, CREAM, (g['bg'] if night else DAY['ink'])
    if o['onSilk'] == 'now':
        chipOff = f'background:{CREAM}1F;border:1px solid transparent;color:{LABEL}'
        btn = (f'background:#F0A04B;color:#2A1208' if night else f'background:{CREAM};color:{DAY["ink"]}')
    else:
        chipOff = f'background:transparent;border:1px solid {GOLD}99;color:{LABEL}'
        btn = f'background:{CREAM};color:{fill if not border else DAY["ink"]}'
    return f'''<div class="silk" style="background:{fill};{border}"><div class="hair"></div>
<div class="lab" style="color:{label}">Today’s question</div>
<div class="chips"><span style="{chipOff}">Mind</span><span style="{chipOff}">Speech</span><span style="background:{chipOn};color:{chipOnInk};border:1px solid {chipOn}">Action</span></div>
<div class="q" style="color:{text}">What could you do this week that you’d be proud of even in private?</div>
<div class="btn" style="{btn}">✎&nbsp; Write about this</div></div>'''

def strip(o, night):
    g = NIGHT if night else DAY
    out = []
    for p in ('aram', 'porul', 'inbam'):
        s = o['silk'][p]
        if night and o['nightSilk'] == 'border':
            out.append(f'<div class="sw" style="background:{g["surface2"]};border:4px solid {mix(s, "#FFFFFF", 0.12)}"></div>')
        else:
            f = mix(s, g['bg'], o['nightSilk']) if night and isinstance(o['nightSilk'], float) else s
            out.append(f'<div class="sw" style="background:{f}"></div>')
    return '<div class="strip">' + ''.join(out) + '</div>'

def accents(o, night):
    g = NIGHT if night else DAY
    rows = []
    for name, d, n in o['accents']:
        press = n if night else d
        word = n if night else (d if name != 'Dawn' else '#9A4614')
        on = '#2A1208' if night else '#FBF4E8'
        rows.append(f'<div class="acc"><span class="dot" style="background:{d if name != "Dawn" else "#D9782E"}"></span>'
                    f'<span class="an" style="color:{word}">{name}</span><span class="ab" style="background:{press};color:{on}">Save</span></div>')
    return '<div class="accs">' + ''.join(rows) + '</div>'

cols = []
for o in OPTIONS:
    cell = lambda night: (f'<div class="ph" style="background:{(NIGHT if night else DAY)["bg"]}">'
                          f'<div class="daily" style="background:{(NIGHT if night else DAY)["surface2"]};color:{(NIGHT if night else DAY)["ink"]}">'
                          f'<div style="color:{(NIGHT if night else DAY)["ink3"]}">For daily life</div>People who won’t trade their honour for anything are admired everywhere.</div>'
                          + card(o, night) + strip(o, night) + accents(o, night) + '</div>')
    cols.append(f'<div class="col"><h2>{o["key"]}</h2><p>{o["note"]}</p>{cell(True)}{cell(False)}</div>')

html = f'''<!doctype html><meta charset="utf-8"><title>Kural Heart: silk and accent fixes</title><style>
@font-face{{font-family:AnekR;src:url({FONTS}AnekTamil-Regular.ttf)}}
@font-face{{font-family:AnekM;src:url({FONTS}AnekTamil-Medium.ttf)}}
@font-face{{font-family:LitR;src:url({FONTS}Literata-Regular.ttf)}}
@font-face{{font-family:LitI;src:url({FONTS}Literata-Italic.ttf)}}
@font-face{{font-family:LitD;src:url({FONTS}Literata-Display.ttf)}}
body{{margin:0;background:#8A7F74;font-family:AnekR;padding:28px}}
h1{{font-family:LitD;font-weight:400;color:#1F1712;margin:0 0 18px;font-size:34px}}
.row{{display:flex;gap:22px}} .col{{width:400px}}
h2{{font-family:LitD;font-weight:400;font-size:24px;margin:0 0 6px;color:#1F1712}}
.col>p{{font-size:15px;line-height:1.35;color:#2B2119;height:84px;margin:0 0 10px}}
.ph{{padding:18px;border-radius:18px;margin-bottom:18px}}
.daily{{font-family:LitR;font-size:17px;line-height:1.4;padding:16px;border-radius:14px;margin-bottom:16px}}
.daily div{{font-family:AnekR;font-size:14px;margin-bottom:6px}}
.silk{{position:relative;border-radius:18px;padding:20px}}
.hair{{position:absolute;inset:5px;border-radius:14px;border:1px solid {GOLD}8C;pointer-events:none}}
.lab{{font-family:AnekM;font-size:15px}}
.chips{{display:flex;gap:8px;margin-top:12px}} .chips span{{font-family:AnekM;font-size:15px;padding:8px 16px;border-radius:10px}}
.q{{font-family:LitI;font-size:23px;line-height:1.3;margin-top:16px}}
.btn{{font-family:AnekM;font-size:17px;text-align:center;border-radius:26px;padding:14px;margin-top:18px}}
.strip{{display:flex;gap:8px;margin-top:14px}} .sw{{flex:1;height:34px;border-radius:10px;box-sizing:border-box}}
.accs{{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;margin-top:14px}}
.acc{{display:flex;align-items:center;gap:8px}} .dot{{width:18px;height:18px;border-radius:9px}}
.an{{font-family:AnekM;font-size:15px;flex:1}} .ab{{font-family:AnekM;font-size:13px;padding:5px 12px;border-radius:14px}}
</style><h1>The question on silk and the accents: now, and three fixes</h1><div class="row">{"".join(cols)}</div>'''
open(os.path.join(HERE, 'board.html'), 'w', encoding='utf-8').write(html)
print('ok')
