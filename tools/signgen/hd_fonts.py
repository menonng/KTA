"""The letters the shop signs use, cut out of the open fonts they are painted with (see hd_data.mjs).

  python3 -I tools/signgen/hd_fonts.py <letters.json> <node_modules/@fontsource> <out dir> [site-packages]

Writes one file per face (family and weight) with the subset fonts in it, and fonts.json:
[{family, weight, file, parts: [[from, bytes]], chars}]. Needs fonttools and brotli. The names
inside the fonts are taken out: a subset is a changed font and may not carry a reserved name (OFL).
"""
import json, os, re, sys

if len(sys.argv) > 4:
    sys.path.insert(0, sys.argv[4])
from fontTools import subset
from fontTools.ttLib import TTFont

letters, src, out = sys.argv[1:4]
need = json.load(open(letters))
# the weights the generator loads (gen.mjs): others are not asked for by name
have = {}
for spec, n in need.items():
    if not n["emoji"]:
        have.setdefault(n["chain"][0], set()).add(int(n["weight"]))
for w in (400, 500, 700, 900):
    have.setdefault("Noto Sans KR", set()).add(w)
for fam in ("Noto Sans JP", "Noto Serif TC", "Noto Serif SC", "Noto Sans Thai"):
    have.setdefault(fam, set()).update((400, 700))


def nearest(fam, w):
    """The weight a browser takes for `w` (CSS fonts, 5.2)."""
    ws = sorted(have[fam])
    if w in ws:
        return w
    lo, hi = [x for x in ws if x < w][::-1], [x for x in ws if x > w]
    if 400 <= w <= 500:
        mid = [x for x in hi if x <= 500]
        return (mid + lo + hi)[0]
    return (lo + hi if w < 400 else hi + lo)[0]


faces = {}


def face(fam, w):
    """[(file, its letters)] of a face, the whole scripts before the numbered slices."""
    if (fam, w) not in faces:
        slug = fam.lower().replace(" ", "-")
        d = os.path.join(src, slug, "files")
        fs = [f for f in sorted(os.listdir(d)) if re.fullmatch(re.escape(slug) + r"-([a-z-]+)-%d-normal\.woff2" % w, f)]
        faces[fam, w] = [(os.path.join(d, f), set(TTFont(os.path.join(d, f), lazy=True).getBestCmap())) for f in fs]
        if not fs:
            raise SystemExit(f"no files for {fam} {w}")
    return faces[fam, w]


want, missing = {}, set()
for spec, n in need.items():
    chain = ["Noto Emoji"] if n["emoji"] else n["chain"]
    for ch in n["text"] + " ":
        for fam in chain:
            w = 400 if fam == "Noto Emoji" else nearest(fam, int(n["weight"]))
            hit = next((p for p, have_ in face(fam, w) if ord(ch) in have_), None)
            if hit:
                want.setdefault((fam, w), {}).setdefault(hit, set()).add(ord(ch))
                break
        else:
            missing.add(ch)

# (a piece with a space and nothing drawn is refused by browsers)
for files in want.values():
    for path in [p for p, cps in files.items() if cps == {32}]:
        del files[path]
want = {k: v for k, v in want.items() if v}

os.makedirs(out, exist_ok=True)
index, total = [], 0
for i, ((fam, w), files) in enumerate(sorted(want.items())):
    parts, blob, chars = [], b"", ""
    for path, cps in sorted(files.items()):
        o = subset.Options(flavor="woff2", layout_features=["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "palt"], name_IDs=[], notdef_outline=True, hinting=False, desubroutinize=True)
        f = subset.load_font(path, o)
        s = subset.Subsetter(o)
        s.populate(unicodes=cps)
        s.subset(f)
        tmp = os.path.join(out, "part.tmp")
        subset.save_font(f, tmp, o)
        b = open(tmp, "rb").read()
        os.remove(tmp)
        txt = "".join(map(chr, sorted(cps)))
        parts.append([len(blob), len(b), txt])
        blob += b
    name = f"f{i:02d}.bin"
    open(os.path.join(out, name), "wb").write(blob)
    total += len(blob)
    index.append({"family": fam, "weight": w, "file": name, "parts": parts})
json.dump(index, open(os.path.join(out, "fonts.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(index)} faces, {total / 1024:.0f} KB; {len(missing)} letters in no font: {''.join(sorted(missing))!r}")

# The licences ask for their text and the copyright notices to go with the fonts: in one file next
# to the game's other licences (<public>/licenses), from the packages the fonts came in.
lic, notes = {}, []
for fam in sorted({x["family"] for x in index}):
    d = os.path.join(src, fam.lower().replace(" ", "-"))
    t = open(os.path.join(d, "LICENSE"), encoding="utf-8").read().replace("\r", "")
    apache = "Apache License" in t[:3000]
    kind = "Apache License 2.0" if apache else "SIL Open Font License 1.1"
    if apache:
        note = [x.strip() for x in t.split("\n") if re.match(r"\s*Copyright (\(c\) )?\d{4}", x)]
        body = t
    else:
        head = t[: t.index("This Font Software is licensed")]
        note = [x.strip() for x in head.split("\n") if x.strip()]
        body = t[re.search(r"-{5,}\s*\nSIL OPEN FONT LICENSE", t).start() :]
    # (the notice in the font itself, where the package has only the publisher's name)
    if not any("opyright" in x for x in note):
        files = sorted(x for x in os.listdir(os.path.join(d, "files")) if x.endswith(".woff2"))
        for x in files[:1]:
            n = TTFont(os.path.join(d, "files", x))["name"].getDebugName(0)
            note += [n] if n else []
    if not note:
        sys.exit(f"no copyright notice for {fam}")
    lic.setdefault(kind, body)
    notes += [f"{fam} ({kind})"] + ["    " + x for x in note]
text = ["Fonts of the shop signs (data/signhd)", "",
        "Subsets of the open fonts below: cut down to the letters the signs use, and with the names", "inside the fonts taken out. From the @fontsource packages.", ""] + notes
for kind, body in lic.items():
    text += ["", "=" * 72, kind, "=" * 72, "", body.strip()]
d = os.path.join(out, "..", "..", "licenses")
os.makedirs(d, exist_ok=True)
open(os.path.join(d, "signhd-fonts-LICENSE.txt"), "w", encoding="utf-8").write("\n".join(text) + "\n")
