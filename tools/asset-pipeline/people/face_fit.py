"""Locate MediaPipe face landmarks on each Rocketbox head (3D, avatar space).

Each head is rendered front-on (orthographic, its own colour texture, soft lambert light) with a
small numpy z-buffer rasteriser that also records triangle id + barycentrics per pixel. MediaPipe
FaceLandmarker runs on the render; every landmark pixel is lifted back onto the mesh surface.
Output per avatar: 478 surface points (metres, game axes: y up, z forward) used by
build_people.mjs to apply face_stats.json (East Asian - White mean shape difference).

Usage: python face_fit.py rb_extract.json RB_ROOT face_landmarker.task OUT.json Avatar/Path [...]
"""
import base64
import json
import os
import sys

import numpy as np
from PIL import Image
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

RES = 640


def dec(a):
    dt = {'Float32Array': np.float32, 'Uint16Array': np.uint16, 'Uint32Array': np.uint32}[a['type']]
    return np.frombuffer(base64.b64decode(a['data']), dtype=dt)


def head_mesh(r, rb_root, rel):
    m = r['meshes'][0]
    P = dec(m['position']).reshape(-1, 3).astype(np.float64)
    UV = dec(m['uv']).reshape(-1, 2).astype(np.float64)
    M = np.array(m['matrixWorld']).reshape(4, 4).T
    P = (P @ M[:3, :3].T + M[:3, 3]) * 0.01  # metres, y up
    kind = np.zeros(len(P), np.uint8)
    for g in m['groups']:
        n = m['materials'][g['materialIndex']]['name']
        if n.endswith('head'):
            kind[g['start']:g['start'] + g['count']] = 1
    tri = np.arange(len(P)).reshape(-1, 3)
    head = tri[kind[tri[:, 0]] == 1]
    name = os.path.basename(rel)
    tdir = os.path.join(rb_root, 'Assets/Avatars', rel, 'Textures')
    tex = [f for f in os.listdir(tdir) if 'head_color' in f][0]
    img = np.asarray(Image.open(os.path.join(tdir, tex)).convert('RGB'), np.float64) / 255
    return P, UV, head, img


def render(P, UV, tris, tex):
    hp = P[tris.reshape(-1)]
    # frame: the head's front half (largest z), centred
    x0, x1 = hp[:, 0].min(), hp[:, 0].max()
    y1 = hp[:, 1].max()
    size = (x1 - x0) * 1.3
    cx = (x0 + x1) / 2
    cy = y1 - size * 0.5
    s = RES / size
    sx = (P[:, 0] - cx) * s + RES / 2
    sy = (cy - P[:, 1]) * s + RES / 2
    z = P[:, 2]
    zbuf = np.full((RES, RES), -np.inf)
    tid = np.full((RES, RES), -1, np.int64)
    bary = np.zeros((RES, RES, 3))
    for t, (a, b, c) in enumerate(tris):
        xs, ys = np.array([sx[a], sx[b], sx[c]]), np.array([sy[a], sy[b], sy[c]])
        bx0, bx1 = max(int(np.floor(xs.min())), 0), min(int(np.ceil(xs.max())), RES - 1)
        by0, by1 = max(int(np.floor(ys.min())), 0), min(int(np.ceil(ys.max())), RES - 1)
        if bx0 > bx1 or by0 > by1:
            continue
        den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(den) < 1e-12:
            continue
        X, Y = np.meshgrid(np.arange(bx0, bx1 + 1) + 0.5, np.arange(by0, by1 + 1) + 0.5)
        w0 = ((ys[1] - ys[2]) * (X - xs[2]) + (xs[2] - xs[1]) * (Y - ys[2])) / den
        w1 = ((ys[2] - ys[0]) * (X - xs[2]) + (xs[0] - xs[2]) * (Y - ys[2])) / den
        w2 = 1 - w0 - w1
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not inside.any():
            continue
        zz = w0 * z[a] + w1 * z[b] + w2 * z[c]
        sub = zbuf[by0:by1 + 1, bx0:bx1 + 1]
        upd = inside & (zz > sub)
        sub[upd] = zz[upd]
        tid[by0:by1 + 1, bx0:bx1 + 1][upd] = t
        bary[by0:by1 + 1, bx0:bx1 + 1][upd] = np.stack([w0, w1, w2], -1)[upd]
    # shade
    out = np.full((RES, RES, 3), 0.55)
    ok = tid >= 0
    T = tris[tid[ok]]
    B = bary[ok]
    uv = (UV[T] * B[..., None]).sum(1)
    H, W = tex.shape[:2]
    u = np.clip((uv[:, 0] % 1) * (W - 1), 0, W - 1).astype(int)
    v = np.clip((1 - uv[:, 1] % 1) * (H - 1), 0, H - 1).astype(int)
    col = tex[v, u]
    # face normal for a soft key light from the front-top
    pa, pb, pc = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    n = np.cross(pb - pa, pc - pa)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    n *= np.sign(n[:, 2:3] + 1e-9)
    light = np.array([0.0, 0.35, 1.0]); light /= np.linalg.norm(light)
    lam = 0.45 + 0.55 * np.clip(n @ light, 0, 1)
    out[ok] = np.clip(col * lam[:, None], 0, 1)
    return (out * 255).astype(np.uint8), tid, bary


def main():
    ext, rb_root, task, out = sys.argv[1:5]
    rels = sys.argv[5:]
    d = json.load(open(ext))
    det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=task), num_faces=1))
    res = json.load(open(out)) if os.path.exists(out) else {}
    for rel in rels:
        key = [k for k in d if k.endswith(f'/{rel}/Export/{os.path.basename(rel)}.fbx')][0]
        P, UV, tris, tex = head_mesh(d[key], rb_root, rel)
        img, tid, bary = render(P, UV, tris, tex)
        Image.fromarray(img).save(os.path.join(os.path.dirname(out), os.path.basename(rel) + '_front.png'))
        r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=img))
        if not r.face_landmarks:
            print(rel, 'NO FACE'); continue
        pts, uvs, miss = [], [], 0
        for p in r.face_landmarks[0]:
            x = min(max(int(round(p.x * RES - 0.5)), 0), RES - 1)
            y = min(max(int(round(p.y * RES - 0.5)), 0), RES - 1)
            best = None
            for rr in range(0, 6):  # nearest covered pixel
                ys, xs = np.mgrid[max(y - rr, 0):min(y + rr, RES - 1) + 1, max(x - rr, 0):min(x + rr, RES - 1) + 1]
                cov = tid[ys, xs] >= 0
                if cov.any():
                    i = np.argmax(cov.reshape(-1)); best = (ys.reshape(-1)[i], xs.reshape(-1)[i]); break
            if best is None:
                pts.append(None); uvs.append(None); miss += 1; continue
            t = tid[best]; b = bary[best]
            pts.append((P[tris[t]] * b[:, None]).sum(0).round(5).tolist())
            uvs.append((UV[tris[t]] * b[:, None]).sum(0).round(5).tolist())
        res[rel] = pts
        res.setdefault('_uv', {})[rel] = uvs  # head texture coordinates of the landmarks
        # MediaPipe's own (monocular) estimate on the render, in pixels: compared with the true
        # surface depth above, it calibrates the depth compression of the photo statistics.
        res.setdefault('_mp', {})[rel] = [[round(p.x * RES, 2), round(p.y * RES, 2), round(p.z * RES, 2)] for p in r.face_landmarks[0]]
        print(rel, 'landmarks', len(pts), 'missed', miss)
        # debug overlay
        dbg = img.copy()
        for p in r.face_landmarks[0]:
            x, y = int(p.x * RES), int(p.y * RES)
            dbg[max(y - 1, 0):y + 2, max(x - 1, 0):x + 2] = (40, 230, 90)
        Image.fromarray(dbg).save(os.path.join(os.path.dirname(out), os.path.basename(rel) + '_lm.png'))
    json.dump(res, open(out, 'w'))


if __name__ == '__main__':
    main()
