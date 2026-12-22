# West-side street elevation along Donggyo-ro: reconstructed facade points vs game building boxes
import sys, json, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
pts_npy, area_json, out_png = sys.argv[1:4]
G = np.load(pts_npy); A = json.load(open(area_json))
a, b = np.array([-216.4, -78.4]), np.array([-186.5, -121.4])
d = (b - a) / np.linalg.norm(b - a); n = np.array([-d[1], d[0]])
u = (G[:, [0, 2]] - a) @ d; w = (G[:, [0, 2]] - a) @ n
sel = (w > -17) & (w < -9.5) & (u > -20) & (u < 75)
o = np.argsort(-w[sel])           # draw nearer-to-road points last
fig, ax = plt.subplots(figsize=(15, 6.5))
ax.scatter(u[sel][o], G[sel, 1][o], c=np.clip(G[sel][o, 3:6], 0, 1), s=0.5, lw=0)
for bi, bd in enumerate(A["buildings"]):
    p = np.array(bd["p"]); uu = (p - a) @ d; ww = (p - a) @ n
    if ww.max() < -17 or ww.max() > -9 or uu.max() < -20 or uu.min() > 75: continue
    ax.plot([uu.min(), uu.min(), uu.max(), uu.max()], [0, bd["h"], bd["h"], 0], color="#7a3b1d", lw=1.2)
    ax.text(uu.mean(), bd["h"] + 0.6, "#%d game %.1f m" % (bi, bd["h"]), fontsize=8, ha="center", color="#7a3b1d")
ax.set_xlim(-20, 75); ax.set_ylim(-1, 34); ax.set_aspect("equal"); ax.grid(alpha=0.3)
ax.set_xlabel("along Donggyo-ro, west side (m from game road vertex at -216.4,-78.4)")
ax.set_ylabel("height above ground (m)")
ax.set_title("West-side elevation: reconstructed facade points (%s) vs game building heights (brown)" % pts_npy.split("/")[-1])
fig.savefig(out_png, dpi=120, bbox_inches="tight")
