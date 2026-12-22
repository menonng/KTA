# Draw reconstructed height-above-ground contours (game frame) over each view
import sys, os, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.ndimage import median_filter
pix, outdir = sys.argv[1], sys.argv[2]
names = sys.argv[3].split(",") if len(sys.argv) > 3 else None
D = np.load(pix)
os.makedirs(outdir, exist_ok=True)
for i, f in enumerate(D["files"]):
    f = str(f)
    if names and not any(n in f for n in names): continue
    img = D["img"][i]; y = D["xyz"][i, ..., 1].copy(); m = D["mask"][i]
    y = median_filter(y, 5); y[~m] = np.nan
    fig, ax = plt.subplots(figsize=(10.36, 7.84), dpi=100)
    ax.imshow(np.clip(img, 0, 1)); ax.axis("off")
    cs1 = ax.contour(y, levels=np.arange(1, 40, 1), colors="#f2f2f2", linewidths=0.4, alpha=0.7)
    cs3 = ax.contour(y, levels=np.arange(3, 40, 3), colors="#0b0b0b", linewidths=1.2)
    ax.clabel(cs3, fmt="%dm", fontsize=8, inline=True)
    ax.set_title(f + "  (contours: reconstructed height above ground, game frame)", fontsize=8)
    fig.savefig(os.path.join(outdir, "h_" + f.replace(".jpg", ".png")), bbox_inches="tight"); plt.close(fig)
    print(f)
