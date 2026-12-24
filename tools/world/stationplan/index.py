"""Writes index.json (key, name, lines, bbox, ready, shops) for the plans in a folder.

  python -I index.py <web/public/data/stations> [--ready key ...] [--not-ready key ...]

`shops`: how many shops its map shows (where none, the old halls of that station get none either).
`ready`: the station was looked at in the game and may be used there; the game leaves the others out
(?allplans: takes them all). Kept from the index as it stands; false for a plan new to it.
"""
import glob, json, os, sys
D = sys.argv[1]; F = os.path.join(D, "index.json"); S = {}; to = None
for a in sys.argv[2:]:
    if a in ("--ready", "--not-ready"): to = a == "--ready"
    elif to is None: sys.exit(f"what is {a}?")
    else: S[a] = to
was = {e["key"]: e.get("ready", False) for e in json.load(open(F))} if os.path.exists(F) else {}
R = []
for p in sorted(glob.glob(os.path.join(D, "*.json"))):
    k = os.path.basename(p)[:-5]
    if k == "index": continue
    d = json.load(open(p)); q = [v for f in d["floors"] for v in f["outline"]] + [e["path"][-1][:2] for e in d["exits"]]
    R.append({"key": k, "name": d["name"], "lines": d["lines"], "bbox": [min(v[0] for v in q), min(v[1] for v in q), max(v[0] for v in q), max(v[1] for v in q)], "ready": S.pop(k, was.get(k, False)), "shops": sum(r["kind"] == "shop" for r in d["rooms"])})
if S: sys.exit(f"no such plan: {', '.join(S)}")
json.dump(R, open(F, "w"), ensure_ascii=False, separators=(",", ":")); print(len(R), "plans,", sum(r["ready"] for r in R), "ready:", " ".join(r["key"] for r in R if r["ready"]))
