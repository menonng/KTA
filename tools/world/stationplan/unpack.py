"""Lists and unpacks the official map archive. Run with python3 -I <zip> <out dir>."""
import sys, zipfile, os, json
z = zipfile.ZipFile(sys.argv[1]); out = sys.argv[2]
if not os.path.isdir(out): os.makedirs(out)
idx = {}
for k, i in enumerate(z.infolist()):
    if i.is_dir(): continue
    n = i.filename
    for a, b in (("cp437", "cp949"), ("cp437", "utf-8")):
        try: n = i.filename.encode(a).decode(b); break
        except Exception: pass
    ext = os.path.splitext(n)[1].lower()
    if ext not in (".jpg", ".png", ".jpeg"): print("skip", n); continue
    f = f"m{k:03d}{ext}"
    open(os.path.join(out, f), "wb").write(z.read(i)); idx[f] = n
json.dump(idx, open(os.path.join(out, "index.json"), "w"), ensure_ascii=False, indent=0)
print(len(idx))
