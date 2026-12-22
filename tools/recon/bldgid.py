# Label each reconstructed pixel with the game building footprint it falls into (grown by 1 m),
# draw labels on the view, and report per-building visible top (99th pct of hitting pixels per view)
import sys, os, json, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.path import Path
pix, area_json, outdir = sys.argv[1:4]
D = np.load(pix); A = json.load(open(area_json))
os.makedirs(outdir, exist_ok=True)
cams = None
polys = []
for bi, b in enumerate(A["buildings"]):
    p = np.array(b["p"]); c = p.mean(0)
    if np.linalg.norm(c - np.array([-215, -110])) > 90: continue
    r = np.linalg.norm(p - c, axis=1).mean()
    polys.append((bi, b["h"], Path(c + (p - c) * (1 + 1.0 / r)), c))
rng = np.random.default_rng(1)
cols = {bi: rng.uniform(0.15, 0.95, 3) for bi, _, _, _ in polys}
summary = {}
for i, f in enumerate(D["files"]):
    f = str(f)
    xyz = D["xyz"][i]; m = D["mask"][i]; H, W = m.shape
    lab = np.full((H, W), -1)
    for bi, h, path, c in polys:
        ins = path.contains_points(xyz[..., [0, 2]].reshape(-1, 2)).reshape(H, W) & m
        lab[ins & (lab < 0)] = bi
    img = np.clip(D["img"][i], 0, 1).copy()
    fig, ax = plt.subplots(figsize=(10.36, 7.84), dpi=100)
    ov = img.copy()
    for bi in np.unique(lab[lab >= 0]):
        sel = lab == bi
        ov[sel] = 0.55 * img[sel] + 0.45 * cols[bi]
        ys = xyz[..., 1][sel]
        top = float(np.percentile(ys, 99)) if sel.sum() > 50 else float("nan")
        # is the top edge of this region against sky/unlabelled (i.e. roof line visible)?
        rr, cc = np.nonzero(sel)
        summary.setdefault(int(bi), []).append(dict(view=f, n=int(sel.sum()), top99=round(top, 1),
                                                     top_row=int(np.percentile(rr, 1))))
        gh = [h for b2, h, _, _ in polys if b2 == bi][0]
        ax.text(np.median(cc), np.median(rr), "#%d game %.1f\nrecon top %.1f" % (bi, gh, top), fontsize=8,
                color="white", ha="center", bbox=dict(fc="black", alpha=0.6, lw=0))
    ax.imshow(ov); ax.axis("off"); ax.set_title(f + " (coloured by game footprint hit)", fontsize=8)
    fig.savefig(os.path.join(outdir, "b_" + f.replace(".jpg", ".png")), bbox_inches="tight"); plt.close(fig)
json.dump(summary, open(os.path.join(outdir, "bldg_hits.json"), "w"), indent=1)
for bi, v in sorted(summary.items()):
    gh = A["buildings"][bi]["h"]
    best = sorted([x for x in v if x["n"] > 300], key=lambda x: -x["n"])[:4]
    print(bi, "game", gh, [(x["view"][:13], x["n"], x["top99"], x["top_row"]) for x in best])
