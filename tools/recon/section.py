# Street cross-section: histogram of reconstructed points (0.3-3 m high) across the road centreline,
# compared with the game road edges and building footprint edges.
import sys, json, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
pts_npy, area_json, out_png = sys.argv[1:4]
G = np.load(pts_npy)
A = json.load(open(area_json))
a, b = np.array([-216.4, -78.4]), np.array([-186.5, -121.4])     # 동교로 centreline (game), width 14
d = (b - a) / np.linalg.norm(b - a); n = np.array([-d[1], d[0]])
L = np.linalg.norm(b - a)
u = (G[:, [0, 2]] - a) @ d; w = (G[:, [0, 2]] - a) @ n
sel = (u > 5) & (u < L - 5) & (G[:, 1] > 0.3) & (G[:, 1] < 3.0) & (np.abs(w) < 40)
hist, e = np.histogram(w[sel], bins=np.arange(-40, 40.01, 0.25))
# game building edges crossing the same strip: sample polygon edges
edges = []
for bd in A["buildings"]:
    p = np.array(bd["p"]); q = np.r_[p, p[:1]]
    for s0, s1 in zip(q[:-1], q[1:]):
        for t in np.linspace(0, 1, 20):
            x = s0 + (s1 - s0) * t
            uu = (x - a) @ d
            ww = (x - a) @ n
            if 5 < uu < L - 5 and abs(ww) < 40: edges.append(ww)
edges = np.array(edges)
fig, ax = plt.subplots(figsize=(12, 4.5))
ax.bar(e[:-1] + 0.125, hist, width=0.25, color="#5b6f7d")
ax.axvspan(-7, 7, color="#c9b27c", alpha=0.25, label="game carriageway (w 14 m)")
for k, x in enumerate(sorted(set(np.round(edges, 0)))):
    ax.axvline(x, color="#7a3b1d", lw=0.6, alpha=0.5, label="game building edges" if k == 0 else None)
ax.set_xlim(-40, 40); ax.set_xlabel("offset from game Donggyo-ro centreline (m, + = one side)"); ax.set_ylabel("points 0.3-3 m high")
ax.legend(); ax.set_title("cross-section across Donggyo-ro (%s)" % pts_npy.split("/")[-1])
fig.savefig(out_png, dpi=110, bbox_inches="tight")
# print main peaks
sm = np.convolve(hist, np.ones(5) / 5, "same")
pk = [(e[i] + 0.125, int(sm[i])) for i in range(2, len(sm) - 2) if sm[i] == sm[i - 2:i + 3].max() and sm[i] > 0.15 * sm[(e[:-1] < 0) == (e[i] < 0)].max()]
print("peaks (offset m, count):", [(round(x, 1), c) for x, c in pk])
ge = np.sort(edges); print("game edges nearest centre: -side %.1f  +side %.1f" % (ge[ge < 0].max() if (ge < 0).any() else np.nan, ge[ge > 0].min() if (ge > 0).any() else np.nan))
