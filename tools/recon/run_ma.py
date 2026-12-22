# Run MapAnything (Apache-2.0 weights) on CPU over a folder of views and save results
import sys, os, time, json, resource, glob, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mapatch  # noqa
import numpy as np, torch
from mapanything.models import MapAnything
from mapanything.utils.image import load_images
views_dir, out_npz = sys.argv[1], sys.argv[2]
mode = sys.argv[3] if len(sys.argv) > 3 else ""
with_K = "K" in mode
with_P = "P" in mode
CAM_H = 2.0  # assumed panorama height above ground (m)
torch.set_num_threads(4)
rss = lambda: resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6
T = {}
t = time.time()
model = MapAnything.from_pretrained("facebook/map-anything-apache").eval()
T["load_s"] = time.time() - t; T["rss_after_load_gb"] = rss()
files = sorted(glob.glob(os.path.join(views_dir, "v*.jpg")))
views = load_images(files)
att = {v["file"]: v for v in json.load(open(os.path.join(views_dir, "attribution.json")))["views"]}
if with_K:
    from PIL import Image
    for f, v in zip(files, views):
        a = att[os.path.basename(f)]
        W0, H0 = Image.open(f).size
        H, W = v["img"].shape[-2:]
        f0 = (W0 / 2) / math.tan(math.radians(a["crop_fov"] / 2))
        # load_images resizes then centre-crops; assume uniform scale by width/height ratio
        s = max(W / W0, H / H0)
        K = torch.tensor([[f0 * s, 0, W / 2], [0, f0 * s, H / 2], [0, 0, 1]], dtype=torch.float32)[None]
        v["intrinsics"] = K
if with_P:
    # world frame: x east, y down, z north (right-handed, OpenCV-like); ground at y = 0
    for f, v in zip(files, views):
        a = att[os.path.basename(f)]
        psi = math.radians(a["pano_compass"] + a["crop_yaw"]); th = math.radians(a["crop_pitch"])
        fwd = np.array([math.sin(psi) * math.cos(th), -math.sin(th), math.cos(psi) * math.cos(th)])
        right = np.array([math.cos(psi), 0.0, -math.sin(psi)])
        down = np.cross(fwd, right)
        M4 = np.eye(4, dtype=np.float32)
        M4[:3, 0], M4[:3, 1], M4[:3, 2] = right, down, fwd
        M4[:3, 3] = [a["game_x"], -CAM_H, -a["game_z"]]
        v["camera_poses"] = torch.from_numpy(M4)[None]
        v["is_metric_scale"] = torch.tensor([True])
print("views", len(views), tuple(views[0]["img"].shape), flush=True)
t = time.time()
with torch.no_grad():
    pred = model.infer(views, memory_efficient_inference=True, use_amp=True, amp_dtype="bf16",
                       apply_mask=True, mask_edges=True, apply_confidence_mask=False)
T["infer_s"] = time.time() - t; T["rss_peak_gb"] = rss()
out = {}
for k in ["pts3d", "conf", "mask", "img_no_norm", "camera_poses", "intrinsics", "metric_scaling_factor", "depth_z"]:
    out[k] = np.stack([p[k][0].float().cpu().numpy() for p in pred])
out["files"] = np.array([os.path.basename(f) for f in files])
np.savez_compressed(out_npz, **out)
T["n"] = len(files); T["mode"] = mode
json.dump(T, open(out_npz + ".time.json", "w"), indent=1)
print(T)
