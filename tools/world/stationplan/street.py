"""The street ends of the exits: out of the carriageway, clear of buildings.

The maps and OSM say where an exit is, not to the metre how it stands on the game's pavements. What
examples/exitsites (kta-core) finds for those in the way is kept in street.json, and every plan gets it here:

  python3 -I street.py <stations folder>                  the kept ways put into the plans
  python3 -I street.py <stations folder> --from <sites>   first keeps what exitsites wrote (one JSON line an exit)

street.json: {station and its lines: {exit: {"was": path, "w0": width, "path": path, "w": width, "why": text}}}. An exit whose way in the plan is
no longer `was` is left as it is and named: run exitsites again. plan_trace.py puts them in as it writes a plan."""
import json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__)); TABLE = os.path.join(HERE, "street.json")

# Exits whose place comes from a photograph, to be left where they are.
LEAVE = {("홍대입구", "3")}

def same(a, b, r=.3): return len(a) == len(b) and all(math.dist(p, q) < r for p, q in zip(a, b))

def table():
    return json.load(open(TABLE)) if os.path.exists(TABLE) else {}

def key(plan): return plan["name"] + " " + "·".join(map(str, plan["lines"]))

def put(plan, T=None):
    """The kept ways into a plan (as plan_trace.py builds it); the exits whose way has changed since."""
    old = []
    for e in plan["exits"]:
        k = (T if T is not None else table()).get(key(plan), {}).get(str(e["no"]))
        if not k or same(e["path"], k["path"], .011) and abs(e["w"] - k["w"]) < .06: continue
        if not same(e["path"], k["was"]): old.append(e["no"]); continue
        e["path"], e["w"], e["moved"] = k["path"], k["w"], k["why"]
    return old

def main():
    d = sys.argv[1]; T = table(); files = sorted(f for f in os.listdir(d) if f.endswith(".json") and f != "index.json")
    plans = {f: json.load(open(os.path.join(d, f))) for f in files}
    if "--from" in sys.argv:
        depth = {"을지3가": "을지로3가"}  # (as the core names it)
        for l in open(sys.argv[sys.argv.index("--from") + 1]):
            if l[0] != "{": continue
            s = json.loads(l); t = s["to"]; name = depth.get(s["name"], s["name"])
            if not t: print("nowhere to go:", name, s["no"]); continue
            if (name, s["no"]) in LEAVE: print("left as it is:", name, s["no"]); continue
            # (two plans may have one name, two exits one number)
            at = [(p, e) for p in plans.values() if p["name"] == name for e in p["exits"] if str(e["no"]) == s["no"] and same(e["path"], s["was"])]
            if len(at) != 1: print("which is it:", name, s["no"]); continue
            (p, e), name = at[0], key(at[0][0])
            if t["how"] == "turn" and t["d"] < .01 and t["w"] == s["w"]: continue
            of = T.setdefault(name, {}); k = of.get(s["no"]); again = k and same(e["path"], k["path"])
            why = f"stands {math.dist(t['path'][-1][:2], (k['was'] if again else e['path'])[-1][:2]):.1f} m off its place on the map, " + ("clear of the game's carriageway" if s["road"][0] > 0 else "clear of a building")
            of[s["no"]] = {"was": k["was"] if again else e["path"], "w0": k["w0"] if again else e["w"], "path": t["path"], "w": t["w"], "why": why}
            if again: e["path"], e["w"] = k["was"], k["w0"]
        with open(TABLE, "w") as f:
            f.write("{\n" + ",\n".join(f"{json.dumps(n, ensure_ascii=False)}: {{\n" + ",\n".join(f"  {json.dumps(x)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for x, v in sorted(o.items())) + "\n}" for n, o in sorted(T.items())) + "\n}\n")
    n = 0
    for f, p in plans.items():
        raw = open(os.path.join(d, f)).read(); old = put(p, T)
        if old: print(f"{p['name']}: exits {', '.join(map(str, old))} have changed since: look again (exitsites)")
        new = json.dumps(p, ensure_ascii=False, separators=(",", ":")) + ("\n" if raw.endswith("\n") else "")
        if json.loads(raw) != p: open(os.path.join(d, f), "w").write(new); n += 1
    print(n, "plans changed,", sum(map(len, T.values())), "exits kept")

if __name__ == "__main__": main()
