# Align a MapAnything reconstruction to game coordinates using Mapillary GPS + known crop pitch,
# then write aligned points, plots and per-building measurements.
import sys, json, math, os
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.path import Path

npz, views_dir, area_json, outdir = sys.argv[1:5]
tag = os.path.basename(npz).replace(".npz", "")
D = np.load(npz)
att = {v["file"]: v for v in json.load(open(os.path.join(views_dir, "attribution.json")))["views"]}
files = list(D["files"])
P = D["camera_poses"]            # (N,4,4) cam2world, OpenCV axes
N = len(files)
C = P[:, :3, 3]
res = {"tag": tag, "n_views": N}

# 1) gravity in the reconstruction frame from known crop pitch (pano assumed level, roll 0)
downs = []
for i, f in enumerate(files):
    th = math.radians(att[f]["crop_pitch"])
    d_cam = np.array([0.0, math.cos(th), -math.sin(th)])
    downs.append(P[i, :3, :3] @ d_cam)
downs = np.array(downs)
g = downs.mean(0); g /= np.linalg.norm(g)
res["gravity_spread_deg"] = float(np.degrees(np.arccos(np.clip(downs @ g, -1, 1))).max())

# rotation taking recon frame to an up-aligned frame (y up)
def rot_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(a @ b)
    if np.linalg.norm(v) < 1e-9: return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))
Rg = rot_to(-g, np.array([0.0, 1.0, 0.0]))   # recon "up" -> +y

# 2) horizontal similarity (2D Umeyama) from camera centres to game x,z (one point per panorama)
Cu = C @ Rg.T
pano = {}
for i, f in enumerate(files):
    pano.setdefault(att[f]["image_id"], []).append(i)
src, dst, ids = [], [], []
spread = []
for pid, ix in pano.items():
    cc = Cu[ix]
    spread.append(float(np.linalg.norm(cc - cc.mean(0), axis=1).max()))
    src.append(cc.mean(0)[[0, 2]]); a = att[files[ix[0]]]; dst.append([a["game_x"], a["game_z"]]); ids.append(pid)
src = np.array(src); dst = np.array(dst)
res["same_pano_centre_spread_m_max"] = max(spread)
def umeyama2(s, d, with_scale=True):
    ms, md = s.mean(0), d.mean(0); s0, d0 = s - ms, d - md
    H = d0.T @ s0 / len(s)
    U, S, Vt = np.linalg.svd(H)
    E = np.diag([1, np.sign(np.linalg.det(U @ Vt))])
    R = U @ E @ Vt
    sc = (S * np.diag(E)).sum() / (s0 ** 2).sum() * len(s) if with_scale else 1.0
    t = md - sc * R @ ms
    return sc, R, t
sc, R2, t2 = umeyama2(src, dst)
resid = np.linalg.norm((sc * (R2 @ src.T)).T + t2 - dst, axis=1)
res["gps_scale"] = float(sc); res["gps_resid_rms_m"] = float(np.sqrt((resid ** 2).mean())); res["gps_resid_max_m"] = float(resid.max())
sc1, R1, t1 = umeyama2(src, dst, with_scale=False)
resid1 = np.linalg.norm((R1 @ src.T).T + t1 - dst, axis=1)
res["metric_only_resid_rms_m"] = float(np.sqrt((resid1 ** 2).mean()))
# path length comparison (recon metric vs GPS), panos in capture order
order = np.argsort([att[files[pano[p][0]]]["captured_at"] for p in ids])
pl = lambda a: float(np.linalg.norm(np.diff(a[order], axis=0), axis=1).sum())
res["path_len_recon_m"] = pl(src); res["path_len_gps_m"] = pl(dst)

use_scale = os.environ.get("USE_GPS_SCALE", "1") == "1"
S = sc if use_scale else 1.0
R2u, t2u = (R2, t2) if use_scale else (R1, t1)
res["applied_scale"] = float(S)
def to_game(X):
    U = X @ Rg.T
    xz = (S * (R2u @ U[:, [0, 2]].T)).T + t2u
    return np.c_[xz[:, 0], S * U[:, 1], xz[:, 1]]   # x, up, z
# heading check: crop heading in game vs pano compass + crop yaw
hd = []
for i, f in enumerate(files):
    fwd = to_game(np.array([C[i], C[i] + P[i, :3, 2]]))
    v = fwd[1] - fwd[0]
    head = math.degrees(math.atan2(v[0], -v[2])) % 360          # compass: 0 north, 90 east
    a = att[f]
    exp = (a["pano_compass"] + a["crop_yaw"]) % 360 if a["pano_compass"] is not None else float("nan")
    hd.append(((head - exp + 180) % 360) - 180)
res["heading_vs_compass_deg"] = [round(h, 1) for h in hd]

# 3) aligned point cloud (masked, decent confidence)
pts = D["pts3d"].reshape(-1, 3); col = D["img_no_norm"].reshape(-1, 3)
m = D["mask"].reshape(-1) > 0.5
conf = D["conf"].reshape(-1)
m &= conf > np.percentile(conf[m], 20)
G = to_game(pts[m]); col = np.clip(col[m], 0, 1)
cam = to_game(C)
# ground: camera height above ground from the lowest dense layer under the cameras
near = np.linalg.norm(G[:, [0, 2]][:, None] - cam[None, :, [0, 2]], axis=2).min(1) < 6
gy = np.percentile(G[near, 1], 3)
hist, edges = np.histogram(G[near, 1], bins=np.arange(gy - 1, gy + 3, 0.05))
ground = float(edges[hist.argmax()] + 0.025)
if os.environ.get("CAM_H"):   # ground fixed by an assumed camera height instead
    ground = float(np.median(cam[:, 1]) - float(os.environ["CAM_H"]) * S)
G[:, 1] -= ground; cam[:, 1] -= ground
res["camera_height_above_ground_m"] = float(np.median(cam[:, 1]))
np.save(os.path.join(outdir, tag + "_game_pts.npy"), np.c_[G, col].astype(np.float32))
np.save(os.path.join(outdir, tag + "_game_cams.npy"), cam.astype(np.float32))
# per-pixel game coordinates for every view (for height overlays and hand measurements)
Nv, Hh, Ww = D["pts3d"].shape[:3]
pix = to_game(D["pts3d"].reshape(-1, 3)).reshape(Nv, Hh, Ww, 3)
pix[..., 1] -= ground
np.savez_compressed(os.path.join(outdir, tag + "_pixgame.npz"), xyz=pix.astype(np.float32),
                    mask=D["mask"][..., 0] > 0.5, conf=D["conf"], img=D["img_no_norm"], files=D["files"])

# 4) per-building visible height from points inside each game footprint (grown 1.5 m outward)
A = json.load(open(area_json))
rows = []
for bi, b in enumerate(A["buildings"]):
    poly = np.array(b["p"])
    cen = poly.mean(0)
    if np.linalg.norm(cam[:, [0, 2]] - cen, axis=1).min() > 45: continue
    grown = cen + (poly - cen) * (1 + 1.5 / max(1e-3, np.linalg.norm(poly - cen, axis=1).mean()))
    inside = Path(grown).contains_points(G[:, [0, 2]])
    n = int(inside.sum())
    if n < 200: continue
    ys = G[inside, 1]
    rows.append(dict(idx=bi, game_h=b["h"], kind=b["k"], cx=round(float(cen[0]), 1), cz=round(float(cen[1]), 1), n=n,
                     p95=round(float(np.percentile(ys, 95)), 1), p99=round(float(np.percentile(ys, 99)), 1),
                     max=round(float(ys.max()), 1)))
res["buildings"] = rows
json.dump(res, open(os.path.join(outdir, tag + "_align.json"), "w"), indent=1, ensure_ascii=False)

# 5) plots: top view with game footprints, side view along the street
sub = np.random.default_rng(0).choice(len(G), min(len(G), 250000), replace=False)
Gs, cs = G[sub], col[sub]
fig, ax = plt.subplots(figsize=(11, 11))
for b in A["buildings"]:
    p = np.array(b["p"] + [b["p"][0]])
    ax.plot(p[:, 0], p[:, 1], color="#4a4a4a", lw=0.8)
    c = p[:-1].mean(0)
    if np.linalg.norm(cam[:, [0, 2]] - c, axis=1).min() < 50:
        ax.text(c[0], c[1], "%.1f" % b["h"], fontsize=7, color="#6b2d00", ha="center")
for r in A["roads"]:
    p = np.array(r["p"]); ax.plot(p[:, 0], p[:, 1], color="#2f6d8c", lw=0.6, ls="--")
o = np.argsort(Gs[:, 1])
ax.scatter(Gs[o, 0], Gs[o, 2], c=cs[o], s=0.3, lw=0)
ax.plot(dst[:, 0], dst[:, 1], "x", color="#b0003a", ms=7, label="Mapillary GPS (computed)")
ax.plot(cam[:, 0], cam[:, 2], "o", mfc="none", color="#111", ms=6, label="recon camera (aligned)")
lo = cam[:, [0, 2]].min(0) - 30; hi = cam[:, [0, 2]].max(0) + 30
ax.set_xlim(lo[0], hi[0]); ax.set_ylim(hi[1], lo[1]); ax.set_aspect("equal"); ax.grid(alpha=0.3)
ax.set_xlabel("game x (m, east)"); ax.set_ylabel("game z (m, south)"); ax.legend(loc="lower left")
ax.set_title("%s: top view (points coloured by photo, game footprints with heights)" % tag)
fig.savefig(os.path.join(outdir, tag + "_top.png"), dpi=120, bbox_inches="tight"); plt.close(fig)

# side view: project onto the street direction (first pano to last), looking from the road side
d = dst[order[-1]] - dst[order[0]]; d /= np.linalg.norm(d)
nrm = np.array([-d[1], d[0]])
u = (Gs[:, [0, 2]] - dst[order[0]]) @ d; w = (Gs[:, [0, 2]] - dst[order[0]]) @ nrm
fig, axs = plt.subplots(2, 1, figsize=(14, 10))
for ax, sel, ttl in [(axs[0], w < 0, "one side of street"), (axs[1], w >= 0, "other side of street")]:
    oo = np.argsort(-np.abs(w[sel]))
    ax.scatter(u[sel][oo], Gs[sel, 1][oo], c=cs[sel][oo], s=0.4, lw=0)
    for b in A["buildings"]:
        p = np.array(b["p"]); c = p.mean(0)
        if np.linalg.norm(cam[:, [0, 2]] - c, axis=1).min() > 30: continue
        side = ((p - dst[order[0]]) @ nrm).mean()
        if (side < 0) != (ttl == "one side of street"): continue
        uu = (p - dst[order[0]]) @ d
        ax.plot([uu.min(), uu.min(), uu.max(), uu.max()], [0, b["h"], b["h"], 0], color="#6b2d00", lw=1)
        ax.text(uu.mean(), b["h"] + 0.5, "game %.1f" % b["h"], fontsize=7, ha="center", color="#6b2d00")
    ax.set_ylim(-2, 35); ax.set_aspect("equal"); ax.grid(alpha=0.3)
    ax.set_xlabel("along street (m)"); ax.set_ylabel("height above ground (m)"); ax.set_title(ttl + " (brown boxes = game building extents/heights)")
fig.savefig(os.path.join(outdir, tag + "_side.png"), dpi=120, bbox_inches="tight"); plt.close(fig)
print(json.dumps({k: v for k, v in res.items() if k != "buildings"}, indent=1))
for r in rows: print(r)
