#!/usr/bin/env python3
"""Nothing of the withdrawn station plans may be in the tree: run before every push.

    python3 tools/world/stationplan/withdrawn.py [revision] [--remade key ...]

Looks at a commit (HEAD when none is given), not at the working files. Exit 1 when
  - a plan or a spec of a withdrawn station is there (a station drawn anew from free sources: --remade key,
    or take its `key` line out of withdrawn.tsv in the commit that brings it),
  - any file is byte for byte one of the withdrawn ones, whatever its name,
  - a line of coordinates from a withdrawn spec stands in any text file under tools/ or docs/,
  - a spec or a plan names one of the unfree maps as what it was drawn from,
  - a picture or a PDF lies beside the plans or the specs.
"""
import hashlib, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SPECS, PLANS = "tools/world/stationplan/", "web/public/data/stations/"
UNFREE = re.compile(r"metro9|sillimlrt|airportrailroad|emergency_\w+\.pdf|station\.kric", re.I)


def git(*a, **k):
    return subprocess.run(["git", "-C", HERE, *a], capture_output=True, check=True, **k).stdout


def main():
    args, remade = sys.argv[1:], set()
    if "--remade" in args:
        i = args.index("--remade")
        remade, args = set(args[i + 1:]), args[:i]
    rev = args[0] if args else "HEAD"
    keys, blobs, lines = set(), {}, set()
    for row in open(os.path.join(HERE, "withdrawn.tsv"), encoding="utf-8"):
        f = row.rstrip("\n").split("\t")
        if f[0] == "key":
            keys.add(f[1])
        elif f[0] == "blob":
            blobs[f[1]] = f[2]
        elif f[0] == "line":
            lines.add(f[1])
    bad, texts = [], []
    for row in git("ls-tree", "-r", "-z", "--full-tree", rev).decode().split("\0"):
        if not row:
            continue
        meta, path = row.split("\t", 1)
        blob = meta.split()[2]
        key = os.path.splitext(os.path.basename(path))[0]
        near = path.startswith((SPECS, PLANS))
        if blob in blobs:
            bad.append(f"{path}: the withdrawn file of {blobs[blob]}")
        if near and key in keys - remade:
            bad.append(f"{path}: {key} is withdrawn")
        if near and path.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf", ".bmp")):
            bad.append(f"{path}: a picture beside the plans")
        if path.startswith(("tools/", "docs/", PLANS)) and path.endswith((".py", ".md", ".json", ".txt", ".tsv")):
            texts.append((path, blob))
    for path, blob in texts:
        text = git("cat-file", "blob", blob).decode("utf-8", "replace")
        for n, l in enumerate(text.split("\n"), 1):
            s = re.sub(r"\s+", "", l).rstrip(",")
            if 60 < len(s) and hashlib.sha1(s.encode()).hexdigest()[:12] in lines:
                bad.append(f"{path}:{n}: a line of a withdrawn spec")
        if path.startswith((SPECS + "specs/", PLANS)) and UNFREE.search(text) and "compared only" not in text:
            bad.append(f"{path}: names an unfree map as its source")
    index = [p for p, _ in texts if p == PLANS + "index.json"]
    if index:
        for e in keys - remade:
            if f'"{e}"' in git("show", f"{rev}:{index[0]}").decode():
                bad.append(f"{index[0]}: lists {e}")
    print("\n".join(bad) if bad else f"withdrawn plans: none in {rev}")
    sys.exit(1 if bad else 0)


main()
