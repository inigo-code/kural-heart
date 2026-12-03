"""Draw Valluvar's eleven states from one figure and write them into the design canvas.

The figure keeps the owner's model (AnimatedThiruvalluvar): the bun, the dark hair, the warm round face with dot eyes,
the full beard with the smile cut into it, white veshti and shawl, round hands with no fingers. What this script adds
is one body for every state, so the poses agree with each other:

- a neck: the head turns about it (120, 96), not about the mouth, and rides the breath with the chest;
- shoulders and elbows: each arm is an upper arm and a forearm, so a gesture bends where an arm bends;
- the shawl over his left shoulder covers most of the chest, so the arms read against white instead of
  vanishing into skin of the same colour; a gold border runs along its edge and the veshti's hem;
- no ring behind him and none round his head (they read as a halo).

Output: the <svg class="tv"> in docs/canvas/project/Valluvar.dc.html. Then run gen_valluvar.py for the app.
Motion lives in the `.tv` rules of olai.css and in src/valluvar/motions.ts; the classes here are their hooks.

Run from the project root:  python -I tools/valluvar/draw_valluvar.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CANVAS = ROOT / "docs/canvas/project/Valluvar.dc.html"

SKIN = "#E08250"
SKIN_SH = "#C96A3E"  # the far side, ears, feet: one step darker
CHEST = "#D57546"  # bare chest under the beard, a touch darker than the arms in front of it
HAIR = "#232329"
HAIR_LIT = "#5A5966"  # the hair's sheen
RIM = "#8A817C"  # lamplight round the hair at night, so it doesn't sink into Midnight's dark arch (he looked bald)
WHITE = "#FFFFFF"
CLOTH = "#F4F1EA"
CLOTH_SH = "#E6E0D2"
FOLD = "#DDD5C4"
GOLD = "#C9A24A"
LEAF_RIM = "#B88746"
LEAF = "#DAB06C"
LEAF_INK = "#8C622B"
LEAF_HOLE = "#6E4726"
INK = "#3B3731"
CLAY = "#C86446"
STAR = "#D4AF37"

NECK = (120, 96)
SEATED_SHOULDERS = ((86, 106), (154, 106))
STAND = -14  # standing figures sit higher: the head and chest move up by this much


def f(x):
    s = f"{x:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def P(d, fill=None, stroke=None, w=None, cls=None, op=None, cap="round", join="round"):
    a = [f'd="{d}"']
    if cls:
        a.insert(0, f'class="{cls}"')
    a.append(f'fill="{fill}"' if fill else 'fill="none"')
    if stroke:
        a += [f'stroke="{stroke}"', f'stroke-width="{f(w)}"', f'stroke-linecap="{cap}"', f'stroke-linejoin="{join}"']
    if op is not None:
        a.append(f'opacity="{f(op)}"')
    return f"<path {' '.join(a)}></path>"


def C(cx, cy, r, fill, cls=None, op=None):
    c = f' class="{cls}"' if cls else ""
    o = f' opacity="{f(op)}"' if op is not None else ""
    return f'<circle{c} cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{fill}"{o}></circle>'


def E(cx, cy, rx, ry, fill, cls=None, op=None):
    c = f' class="{cls}"' if cls else ""
    o = f' opacity="{f(op)}"' if op is not None else ""
    return f'<ellipse{c} cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}" fill="{fill}"{o}></ellipse>'


def R(x, y, w, h, rx, fill, op=None):
    o = f' opacity="{f(op)}"' if op is not None else ""
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(rx)}" fill="{fill}"{o}></rect>'


def G(children, cls=None, t=None):
    a = ""
    if cls:
        a += f' class="{cls}"'
    if t:
        a += f' transform="{t}"'
    return f"<g{a}>" + "".join(children) + "</g>"


def star(cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.45
        a = -math.pi / 2 + i * math.pi / 5
        pts.append(f"{f(cx + rr * math.cos(a))} {f(cy + rr * math.sin(a))}")
    return P("M" + " L".join(pts) + "Z", fill)


# --- the head -----------------------------------------------------------------------------------------------------

def head(cls, tilt=0, bun_d="d48"):
    """The head, in seated coordinates. [cls] is its motion; [tilt] a resting angle about the neck."""
    face = [
        # the bun and its knot, swaying a little behind the head's turn. The sheen along the top of the bun and the
        # hair keeps them from vanishing into the dark arch at night (splash, lock), where he otherwise looks bald.
        G([
            # at night only (class nt): a rim of lamplight round the bun, half of it hidden under the fill
            G(['<circle cx="120" cy="24" r="12.5" fill="none" stroke="' + RIM + '" stroke-width="3.4"></circle>'], "nt"),
            C(120, 24, 12.5, HAIR), E(120, 36, 8, 4, HAIR),
            P("M109.5 21.5C110.5 15.5 115 12.8 120.5 12.8 125.5 12.8 129.5 15.5 130.5 20.5", None, HAIR_LIT, 2.6),
        ], f"tv-bun {bun_d}"),
        E(92, 63, 5.5, 8.5, SKIN_SH),
        E(148, 63, 5.5, 8.5, SKIN_SH),
        G([P("M91 60C90 36 103 29 120 29 137 29 150 36 149 60", None, RIM, 3.4)], "nt"),
        P("M91 56C90 36 103 29 120 29 137 29 150 36 149 56L149 64 91 64Z", HAIR),
        P("M94.5 47C95.5 37 105 32 120 32 135 32 144.5 37 145.5 47", None, HAIR_LIT, 2.6),
        R(93, 38, 54, 52, 21, SKIN),
        G([P("M102 50.5Q108 47 114 50.5", None, HAIR, 3), P("M126 50.5Q132 47 138 50.5", None, HAIR, 3)], "tv-brow"),
        G([P("M103 59Q108 53.5 113 59", None, HAIR, 3), P("M127 59Q132 53.5 137 59", None, HAIR, 3)], "e e-happy"),
        G([
            G([C(108, 58.5, 3.1, HAIR), C(132, 58.5, 3.1, HAIR)], "e e-n"),
            G([C(109, 56, 3.1, HAIR), C(133, 56, 3.1, HAIR)], "e e-u"),
        ], "tv-blink"),
        P("M120 55.5Q117.5 62 119 65.5Q122 67 124.5 64.5", None, SKIN_SH, 2.6),
        # beard and moustache, one mass with a soft point
        P("M92 64C97 71 108 72.5 120 72.5 132 72.5 143 71 148 64 150.5 83 146 99 132.5 105.5 127 108.5 123 110 120 110 117 110 113 108.5 107.5 105.5 94 99 89.5 83 92 64Z", HAIR),
        E(120, 78.5, 5.5, 3.5, SKIN, "m m-chant tv-chant"),
        P("M111.5 76Q120 87 128.5 76Z", SKIN, cls="m m-joy"),
        P("M113 77Q120 81.5 127 77", None, SKIN, 2.8, cls="m m-smile"),
    ]
    inner = G(face, t=f"rotate({f(tilt)} {NECK[0]} {NECK[1]})") if tilt else G(face)
    return G([inner], f"tv-head {cls}")


# --- the body -----------------------------------------------------------------------------------------------------

def torso(dy=0):
    """Bare chest, the shawl over his left shoulder (the viewer's right) with its gold edge, and the veshti's waist."""
    t = f"translate(0 {dy})" if dy else None
    return G([
        P("M78 118C78 101 94 92 120 92 146 92 162 101 162 118L158 160 82 160Z", CHEST),
        P("M127 92C145 92 161 99 162 116L158 160 94 160C106 137 116 114 127 92Z", WHITE),
        P("M124.5 98C114 119 105 139 98.5 158", None, GOLD, 2.4),
        P("M145 102C149 121 151 140 151 158", None, FOLD, 2.6),
        P("M133 121C135 134 136.5 146 137 158", None, FOLD, 2.2),
        R(82, 152, 76, 10, 5, CLOTH),
        P("M86 157.5H154", None, GOLD, 1.6, op=0.8),
    ], t=t)


def drape(dy=0):
    """The shawl's fold over his left shoulder, drawn over the upper arm so the arm comes from under the cloth."""
    t = f"translate(0 {dy})" if dy else None
    return G([P("M138 93C152 93 163 100 165 112 166 120 160 123 154 121 147 112 141 102 138 93Z", WHITE),
              P("M146 99C152 104 157 111 159 119", None, FOLD, 2.2)], t=t)


def lap():
    """Seated cross-legged in a white veshti, soles showing, a gold line at the hem."""
    return G([
        P("M54 171C54 153 84 146 120 146 156 146 186 153 186 171 186 185 160 192 120 192 80 192 54 185 54 171Z", CLOTH),
        P("M62 173C80 160 114 160 140 175 116 187 78 187 62 173Z", WHITE),
        P("M178 173C162 161 130 160 104 176 128 187 164 187 178 173Z", CLOTH_SH),
        P("M66 180C90 191 150 191 174 180", None, GOLD, 2, op=0.85),
        E(92, 184, 11, 5, SKIN_SH),
        E(148, 184, 11, 5, SKIN_SH),
    ])


def standing_robe(cls_hem=None):
    """Veshti to the ankles, for the standing states."""
    return G([
        P("M86 141L154 141 157 183C135 189 105 189 83 183Z", CLOTH_SH),
        P("M91 141L149 141 151 185C134 189 106 189 89 185Z", WHITE),
        P("M113 147C115 160 115 172 114 185", None, FOLD, 2.4),
        P("M131 147L132 183", None, FOLD, 1.8),
        P("M88 180C108 186 132 186 152 180", None, GOLD, 2, op=0.85),
    ], cls_hem)


def feet(lcls=None, rcls=None):
    return [G([E(101, 190, 12, 5.5, SKIN_SH)], lcls), G([E(139, 190, 12, 5.5, SKIN_SH)], rcls)]


def arm(s, e, h, color=SKIN, w=15, hand=8.5):
    """Upper arm, forearm and a round hand (no fingers, the owner's rule)."""
    d = f"M{f(s[0])} {f(s[1])}L{f(e[0])} {f(e[1])}L{f(h[0])} {f(h[1])}"
    return [P(d, None, color, w), C(h[0], h[1], hand, color)]


def leaf(x, y, w, h=20, lines=True, holes=True, rot=0, shimmer=False):
    t = f"translate({f(x)} {f(y)})" + (f" rotate({f(rot)})" if rot else "")
    k = [R(0, 0, w, h, 4, LEAF_RIM), R(2, 2, w - 4, h - 4, 3, LEAF)]
    if lines:
        k += [P(f"M12 {f(h * 0.37)}H{f(w - 14)}", None, LEAF_INK, 2), P(f"M12 {f(h * 0.66)}H{f(w * 0.62)}", None, LEAF_INK, 2)]
    if holes:
        k += [C(7, h / 2, 1.8, LEAF_HOLE), C(w - 7, h / 2, 1.8, LEAF_HOLE)]
    if shimmer:
        k.append(f'<rect class="tv-shimmer" x="{f(w / 2 - 9)}" y="2" width="18" height="{f(h - 4)}" fill="#FFFDF9" opacity=".6"></rect>')
    return G(k, t=t)


def shadow():
    return E(120, 195, 70, 8, CLAY, op=0.14)


def confetti(cls):
    return G([
        P("M58 18V32M51 25H65", None, CLAY, 2.5),
        star(170, 26, 6, STAR),
        '<rect x="86" y="18" width="5" height="10" rx="2" transform="rotate(20 86 18)" fill="#4A7BB0"></rect>',
        '<rect x="150" y="44" width="5" height="9" rx="2" transform="rotate(-25 150 44)" fill="#2A6F4E"></rect>',
        C(42, 96, 3.5, STAR),
        C(198, 92, 3.5, CLAY),
    ], cls)


# --- the states ---------------------------------------------------------------------------------------------------

L, Rs = SEATED_SHOULDERS


def seated(state, body, extra_before=(), extra_after=(), breath="b48", wrap=None):
    """[body] is everything that breathes with the chest: torso, head, arms, props."""
    fig = [lap(), G(body, f"tv-breath {breath}")]
    if wrap:
        fig = [G(fig, wrap)]
    return G([shadow(), *extra_before, *fig, *extra_after], f"s s-{state}")


def reading():
    return seated("reading", [
        torso(),
        head("h-read d48", tilt=2),
        leaf(80, 130, 80),
        *arm(L, (78, 134), (88, 140)),
        *arm(Rs, (162, 134), (152, 140)),
        drape(),
    ])


def writing():
    return seated("writing", [
        torso(),
        head("h-write d24", tilt=6, bun_d="d24"),
        leaf(98, 146, 80, rot=-6),
        *arm(Rs, (164, 134), (164, 148)),
        drape(),
        G([
            *arm(L, (78, 136), (106, 146)),
            P("M100 131L113 155", None, INK, 3.6),
            C(106, 146, 8.5, SKIN),
        ], "tv-stylus"),
    ], breath="b48")


def contemplating():
    cloud = G([G([
        C(6, 36, 3, "#9CCFE4"),
        C(15, 28, 4.5, "#9CCFE4"),
        P("M22 14C22 7 29 3 36 5 40 1 50 1 54 6 61 6 66 12 64 19 66 25 60 31 53 30 49 34 39 34 35 30 27 31 20 25 22 18Z", "#BFE3F2"),
        G([C(36, 18, 2.5, "#6B5B95")], "tv-dot1"),
        G([C(44, 18, 2.5, CLAY)], "tv-dot2"),
        G([C(52, 18, 2.5, "#2A6F4E")], "tv-dot3"),
    ], "tv-cloud")], t="translate(150 10)")
    return seated("contemplating", [
        torso(),
        head("h-think d48", tilt=-3),
        *arm(L, (78, 136), (100, 148)),
        drape(),
        G(arm(Rs, (164, 136), (131, 108)), "tv-stroke"),
    ], extra_before=[G([star(74, 22, 6, CLAY), star(104, 10, 5, STAR)], "tv-twinkle"), cloud])


def teaching():
    letters = [
        (40, 72, 19, "#4A7BB0", "இ"), (30, 116, 21, CLAY, "வ"), (72, 32, 19, STAR, "எ"), (150, 30, 19, "#B5485D", "அ"),
        (194, 66, 20, "#2A6F4E", "ஆ"), (208, 150, 18, CLAY, "உ"), (14, 156, 18, "#6B5B95", "க"),
    ]
    txt = "".join(
        f'<text x="{x}" y="{y}" fill="{c}" font-size="{s}" font-weight="800" font-family="\'Noto Serif Tamil\',serif">{ch}</text>'
        for x, y, s, c, ch in letters)
    return seated("teaching", [
        torso(),
        head("h-teach d24", bun_d="d24"),
        *arm(L, (78, 136), (100, 148)),
        G(arm(Rs, (174, 128), (182, 98)), "tv-teach"),
        drape(),
    ], extra_before=[G([txt], "tv-tamil")])


def celebrating():
    return seated("celebrating", [
        torso(),
        head("h-cheer d24", bun_d="d24"),
        G(arm(L, (66, 86), (56, 60)), "tv-armsL"),
        G(arm(Rs, (174, 86), (184, 60)), "tv-armsR"),
        drape(),
    ], extra_before=[confetti("tv-confetti")], breath="b24", wrap="tv-bounce")


def listening():
    arcs = [
        G([P("M80 50Q72 62 80 74", None, CLAY, 2.4)], "tv-hear"),
        G([P("M71 43Q59 62 71 81", None, STAR, 2.2)], "tv-hear h2"),
    ]
    return seated("listening", [
        torso(),
        head("h-listen d48", tilt=-5),
        *arm(L, (78, 136), (112, 150)),
        *arm(Rs, (162, 136), (128, 150), SKIN),
        drape(),
    ], extra_before=arcs)


def greeting():
    return seated("greeting", [
        torso(),
        head("h-greet d24", tilt=2, bun_d="d24"),
        *arm(L, (78, 136), (100, 148)),
        G(arm(Rs, (176, 96), (186, 64)), "tv-wave"),
        drape(),
    ])


def resting():
    return seated("resting", [
        torso(),
        head("h-rest d64", tilt=-2, bun_d="d64"),
        *arm(L, (80, 136), (113, 151)),
        *arm(Rs, (160, 136), (127, 151), SKIN_SH),
        drape(),
    ], breath="b64")


SL, SR = (86, 92), (154, 92)


def standing(state, body, robe_cls=None, foot=(None, None), before=(), after=(), breath="b48", wrap=None):
    up = G([torso(STAND), G([body[0]], t=f"translate(0 {STAND})"), *body[1:]], f"tv-breathS {breath}")
    fig = [*feet(*foot), standing_robe(robe_cls), up]
    if wrap:
        fig = [G(fig, wrap)]
    return G([shadow(), *before, *fig, *after], f"s s-{state}")


def walking():
    staff = G([
        P("M182 38L172 196", None, "#8C5832", 5.5),
        C(182, 38, 5, LEAF),
        *arm(SR, (170, 118), (178, 96)),
    ], "tv-staff")
    # the free arm swings a little against the step
    carry = G(arm(SL, (78, 118), (82, 144)), "tv-carry")
    return standing("walking", [
        head("h-walk d24", bun_d="d24"),
        staff,
        drape(STAND),
        carry,
    ], robe_cls="tv-hem", foot=("tv-footL", "tv-footR"), breath="b24", wrap="tv-walk")


def presenting():
    return standing("presenting", [
        head("h-present d48", tilt=-3),
        leaf(66, 112, 108, 24, shimmer=True),
        *arm(SL, (74, 112), (72, 124)),
        *arm(SR, (166, 112), (168, 124), SKIN_SH),
        drape(STAND),
    ])


def awarding():
    seal = G([
        C(120, 126, 34, "#D3AE62"),
        C(120, 126, 27, "#B4492A"),
        P("M120 137C111 131 106 127 106 121 106 117 109 115 112 115 116 115 118 117 120 120 122 117 124 115 128 115 131 115 134 117 134 121 134 127 129 131 120 137Z", "#FFF4DF"),
    ], "tv-heldseal")
    bursts = [
        G([f'<circle cx="120" cy="126" r="44" fill="none" stroke="{STAR}" stroke-width="2"></circle>'], "tv-burst"),
        G([f'<circle cx="120" cy="126" r="44" fill="none" stroke="{CLAY}" stroke-width="1.5"></circle>'], "tv-burst b2"),
    ]
    return standing("awarding", [
        head("h-award d24", bun_d="d24"),
        *arm(SL, (70, 112), (86, 128)),
        *arm(SR, (170, 112), (154, 128), SKIN_SH),
        drape(STAND),
        seal,
        C(86, 128, 8.5, SKIN),
        C(154, 128, 8.5, SKIN_SH),
    ], before=[*bursts, confetti("tv-confetti c2")], breath="b24")


def svg():
    states = [reading(), writing(), contemplating(), teaching(), walking(), celebrating(), listening(), presenting(),
              awarding(), greeting(), resting()]
    return ('<svg class="tv st-{{state}} ex-{{ex}}{{cls}}" width="{{w}}" height="{{h}}" viewBox="0 0 240 220" fill="none" '
            'aria-hidden="true">' + "".join(states) + "</svg>")


def main():
    html = CANVAS.read_text(encoding="utf-8")
    start = html.index('<svg class="tv')
    end = html.index("</svg>", start) + 6
    out = svg()
    CANVAS.write_text(html[:start] + out + html[end:], encoding="utf-8", newline="\n")
    print(f"{len(out)} characters -> {CANVAS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
