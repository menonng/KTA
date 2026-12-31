"""The outlines of the letters the hand-built signs are cut from (web/src/render/heroes/names.json),
taken from open fonts, as polygons: glyphs.json for render/heroes/letters.ts.

  python3 -I tools/letters/glyphs.py <node_modules with the fonts below> [site-packages | -] [district]

With a district, its own lists: render/heroes/districts/<district>/names.json and glyphs.json.

Every sign's letters are solid (a face, its sides, the gap to the wall), so they need outlines and not
pictures. Curves are cut into chords no further than TOL of the letter's height from them. All the fonts
are under the SIL Open Font License 1.1 (docs/licenses.md); only the shapes of the letters used are kept.
"""
import json, os, sys

mods = sys.argv[1]
if len(sys.argv) > 2 and sys.argv[2] != "-":
    sys.path.insert(0, sys.argv[2])
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
import pathops

HERE = os.path.dirname(os.path.abspath(__file__))
HEROES = os.path.join(HERE, "../../web/src/render/heroes")
if len(sys.argv) > 3:
    HEROES = os.path.join(HEROES, "districts", sys.argv[3])
P = "pretendard/dist/public/static/Pretendard-%s.otf"
F = "@fontsource/%s/files/%s-%s-%s-%s.woff2"
FONTS = {
    "black": [P % "Black"],
    "extra": [P % "ExtraBold"],
    "semi": [P % "SemiBold"],
    "jost": [F % ("jost", "jost", "latin", "700", "normal")],
    "cond": [F % ("barlow-condensed", "barlow-condensed", "latin", "800", "italic")],
    "condn": [F % ("barlow-condensed", "barlow-condensed", "latin", "700", "normal")],
    "slab": [F % ("graduate", "graduate", "latin", "400", "normal")],
    "serif": sorted(
        "@fontsource/noto-serif-tc/files/" + f
        for f in os.listdir(os.path.join(mods, "@fontsource/noto-serif-tc/files"))
        if f.endswith("-900-normal.woff2")
    ),
}
TOL = 0.0028


def flat(pts, a, b, c, d=None):
    """Chords of a quadratic (a b c) or cubic (a b c d)."""
    q = [a, b, c] if d is None else [a, b, c, d]
    bend = max(abs(q[i][k] - 2 * q[i + 1][k] + q[i + 2][k]) for i in range(len(q) - 2) for k in (0, 1))
    n = max(1, min(10, int((bend * (0.25 if d is None else 0.75) / TOL) ** 0.5 + 0.999)))
    for i in range(1, n + 1):
        t = i / n
        r = q
        while len(r) > 1:
            r = [((1 - t) * r[j][0] + t * r[j + 1][0], (1 - t) * r[j][1] + t * r[j + 1][1]) for j in range(len(r) - 1)]
        pts.append(r[0])


def outline(font, ch):
    gs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
    # (strokes that lie over one another become one outline)
    path = pathops.Path()
    gs[name].draw(path.getPen(glyphSet=gs))
    path.simplify(fix_winding=True, keep_starting_points=False)
    pen = DecomposingRecordingPen(gs)
    path.draw(pen)
    em = font["head"].unitsPerEm
    s = lambda p: (p[0] / em, p[1] / em)
    rings, cur = [], []
    for op, a in pen.value:
        if op == "moveTo":
            cur = [s(a[0])]
        elif op == "lineTo":
            cur.append(s(a[0]))
        elif op == "curveTo":
            flat(cur, cur[-1], *map(s, a))
        elif op == "qCurveTo":
            a = [s(p) for p in a]
            for i in range(len(a) - 1):
                end = a[i + 1] if i == len(a) - 2 else ((a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2)
                flat(cur, cur[-1], a[i], end)
        elif op in ("closePath", "endPath"):
            out = []
            for p in cur:
                p = (round(p[0] * 1000), round(p[1] * 1000))
                if not out or p != out[-1]:
                    out.append(p)
            if len(out) > 1 and out[0] == out[-1]:
                out.pop()
            # points that lie on the line of their neighbours
            n = len(out)
            keep = [p for i, p in enumerate(out) if abs((p[0] - out[i - 1][0]) * (out[(i + 1) % n][1] - out[i - 1][1]) - (p[1] - out[i - 1][1]) * (out[(i + 1) % n][0] - out[i - 1][0])) > 0.5]
            if len(keep) > 2:
                rings.append([v for p in keep for v in p])
    return [round(font["hmtx"][name][0] / em * 1000), rings]


names = json.load(open(os.path.join(HEROES, "names.json")))
need = {}
for v in names.values():
    need.setdefault(v["f"], set()).update(v["t"].replace(" ", ""))
out, n = {}, 0
for fam, chars in sorted(need.items()):
    fonts = [TTFont(os.path.join(mods, f)) for f in FONTS[fam]]
    o = out[fam] = {"_": [round(1000 * fonts[0]["hmtx"][fonts[0].getBestCmap()[32]][0] / fonts[0]["head"].unitsPerEm) if 32 in fonts[0].getBestCmap() else 250, []]}
    for ch in sorted(chars):
        font = next((f for f in fonts if ord(ch) in f.getBestCmap()), None)
        if font is None:
            raise SystemExit(f"{fam} has no {ch}")
        o[ch] = outline(font, ch)
        n += sum(len(r) for r in o[ch][1]) // 2
json.dump(out, open(os.path.join(HEROES, "glyphs.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) - 1 for k, v in out.items()}, n, "points")
