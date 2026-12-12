"""Still SVGs of Valluvar from the generated art (src/valluvar/art.ts), for the design boards only.

python -I design/fresh/valluvar_svg.py  ->  design/fresh/v-<state>.svg
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ART = open(os.path.join(HERE, '..', '..', 'src', 'valluvar', 'art.ts'), encoding='utf-8').read()
body = ART.split('`')[1]
STATES = {'reading': ('e-n', 'm-smile'), 'greeting': ('e-n', 'm-joy'), 'writing': ('e-n', 'm-smile'),
          'walking': ('e-happy', 'm-smile'), 'resting': ('e-happy', 'm-smile'), 'contemplating': ('e-u', 'm-smile')}

def svg(state, eyes, mouth):
    out, stack = [], []
    for raw in body.split('\n'):
        line = raw.strip()
        if not line: continue
        f = line.split('|')
        if f[0] == 'G':
            cls = f[1].split()
            hide = any(c.startswith('s-') and c != 's-' + state for c in cls) or \
                   any(c.startswith('e-') and c != eyes for c in cls) or \
                   any(c.startswith('m-') and c != mouth for c in cls) or \
                   any(c in ('tv-confetti', 'tv-burst', 'tv-dot1', 'tv-dot2', 'tv-dot3', 'tv-cloud') for c in cls)
            hidden = bool(hide or (stack and stack[-1]))
            stack.append(hidden)
            if not hidden:
                t = '' if f[2] == '-' else ' transform="matrix(%s)"' % f[2]
                out.append('<g%s opacity="%s">' % (t, f[3]))
        elif f[0] == 'E':
            h = stack.pop()
            if not h: out.append('</g>')
        elif stack and stack[-1]:
            continue
        elif f[0] == 'P':
            a = ['d="%s"' % f[1], 'fill="%s"' % ('none' if f[2] == '-' else f[2])]
            if f[3] != '-':
                a += ['stroke="%s"' % f[3], 'stroke-width="%s"' % f[4], 'stroke-linecap="%s"' % f[5], 'stroke-linejoin="%s"' % f[6]]
                if f[8] != '-': a.append('stroke-dasharray="%s"' % f[8])
            a.append('opacity="%s"' % f[7])
            out.append('<path %s/>' % ' '.join(a))
        elif f[0] == 'T':
            out.append('<text x="%s" y="%s" font-size="%s" font-weight="%s" fill="%s">%s</text>' % (f[1], f[2], f[3], f[4], f[5], f[6]))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220">%s</svg>' % ''.join(out)

for s, (e, m) in STATES.items():
    open(os.path.join(HERE, 'v-%s.svg' % s), 'w', encoding='utf-8').write(svg(s, e, m))
print('ok')
