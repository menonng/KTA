"""3D East Asian - Caucasian face difference from MakeHuman's ethnic targets (CC0).

Photographs give the frontal proportions (face_stats.py), but MediaPipe's depth for an individual
face is a prior, not a measurement (on the Rocketbox heads its z correlates 0.00 with the true
surface), so the depth part (nasal bridge, brow ridge, midface) comes from MakeHuman 1.x:
base.obj + asian-{sex}-young.target vs base.obj + caucasian-{sex}-young.target. Both are rendered
front-on, MediaPipe landmarks are lifted onto the true surfaces, and the difference is written in
the face_stats.py frame (eye-centred, IPD = 1) as `mh_delta`.

Usage: python face_mh.py MAKEHUMAN_ROOT face_landmarker.task face_stats.json
"""
import json
import os
import sys

import numpy as np
from PIL import Image
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

RES = 640


def load_obj(path):
    V, F, grp = [], [], None
    for line in open(path):
        if line.startswith('v '):
            V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('g '):
            grp = line.split()[1]
        elif line.startswith('f ') and grp in ('body', 'helper-l-eye', 'helper-r-eye'):
            idx = [int(t.split('/')[0]) - 1 for t in line.split()[1:]]
            for k in range(1, len(idx) - 1):
                F.append((idx[0], idx[k], idx[k + 1], grp != 'body'))
    return np.array(V), F


def target(path, n):
    D = np.zeros((n, 3))
    for line in open(path):
        if line[0] in '#\n':
            continue
        i, x, y, z = line.split()
        D[int(i)] = (float(x), float(y), float(z))
    return D


def render(P, F, eyes_c):
    tris = np.array([f[:3] for f in F])
    eye = np.array([f[3] for f in F])
    head = P[:, 1] > P[:, 1].max() - (P[:, 1].max() - P[:, 1].min()) * 0.12
    hp = P[head & (P[:, 2] > np.median(P[head, 2]))]
    x0, x1, y1 = hp[:, 0].min(), hp[:, 0].max(), P[:, 1].max()
    size = (x1 - x0) * 1.5
    cx, cy = (x0 + x1) / 2, y1 - size * 0.56
    s = RES / size
    sx, sy, z = (P[:, 0] - cx) * s + RES / 2, (cy - P[:, 1]) * s + RES / 2, P[:, 2]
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
    out = np.full((RES, RES, 3), 0.55)
    ok = tid >= 0
    T = tris[tid[ok]]
    pa, pb, pc = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    n = np.cross(pb - pa, pc - pa)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    n *= np.sign(n[:, 2:3] + 1e-9)
    light = np.array([0.0, 0.35, 1.0]) / np.linalg.norm([0.0, 0.35, 1.0])
    lam = 0.35 + 0.65 * np.clip(n @ light, 0, 1)
    col = np.tile([0.85, 0.68, 0.58], (len(T), 1))
    # eyes: white sclera, dark iris cap facing forward
    e = eye[tid[ok]]
    pos = (P[T] * bary[ok][..., None]).sum(1)
    for ec in eyes_c:
        near = e & (np.linalg.norm(pos - ec, axis=1) < 0.2)
        dd = np.linalg.norm((pos - ec)[:, :2], axis=1)
        col[near] = [0.92, 0.9, 0.88]
        col[near & (dd < 0.055)] = [0.2, 0.12, 0.08]
        col[near & (dd < 0.025)] = [0.03, 0.03, 0.03]
    out[ok] = np.clip(col * lam[:, None], 0, 1)
    return (out * 255).astype(np.uint8), tid, bary, tris


def fit(det, P, F, eyes_c, name, outdir):
    img, tid, bary, tris = render(P, F, eyes_c)
    Image.fromarray(img).save(os.path.join(outdir, f'mh_{name}.png'))
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=img))
    if not r.face_landmarks:
        raise SystemExit(f'{name}: no face found')
    pts = []
    for p in r.face_landmarks[0]:
        x = min(max(int(round(p.x * RES - 0.5)), 0), RES - 1)
        y = min(max(int(round(p.y * RES - 0.5)), 0), RES - 1)
        if tid[y, x] < 0:
            pts.append(None)
            continue
        pts.append((P[tris[tid[y, x]]] * bary[y, x][:, None]).sum(0))
    return pts


def normalise(P):
    P = np.array(P, float)
    c = (P[468] + P[473]) / 2
    P = P - c
    x = P[473] - P[468]
    s = np.linalg.norm(x)
    P /= s
    x /= s
    up = P[9] - P[152]
    up -= x * up.dot(x)
    up /= np.linalg.norm(up)
    return P @ np.stack([x, up, np.cross(x, up)], 1)


def main():
    root, task, stats = sys.argv[1:4]
    det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=task), num_faces=1))
    V, F = load_obj(os.path.join(root, 'makehuman/data/3dobjs/base.obj'))
    eyes = [f for f in F if f[3]]
    ev = np.unique(np.array([f[:3] for f in eyes]).reshape(-1))
    res = json.load(open(stats))
    tdir = os.path.join(root, 'makehuman/data/targets/macrodetails')
    for sex, word in (('m', 'male'), ('f', 'female')):
        uni = target(os.path.join(tdir, f'universal-{word}-young-averagemuscle-averageweight.target'), len(V))
        shapes = {}
        for race in ('asian', 'caucasian'):
            P = V + uni + target(os.path.join(tdir, f'{race}-{word}-young.target'), len(V))
            E = P[ev]
            cx = E[:, 0].mean()
            eyes_c = [E[E[:, 0] > cx].mean(0), E[E[:, 0] <= cx].mean(0)]
            pts = fit(det, P, F, eyes_c, f'{sex}_{race}', os.path.dirname(stats))
            ok = [p is not None for p in pts]
            if not all(ok[i] for i in (468, 473, 9, 152)):
                raise SystemExit('frame landmarks missing')
            shapes[race] = (pts, ok)
        pa, oka = shapes['asian']
        pc, okc = shapes['caucasian']
        fill = lambda pts: [p if p is not None else [np.nan] * 3 for p in pts]
        d = normalise(fill(pa)) - normalise(fill(pc))
        d = np.where(np.isnan(d), 0, d)
        res[sex]['mh_delta'] = np.round(d, 5).tolist()
        dz = d[:468, 2]
        print(sex, 'mh delta |xy| mean %.4f  z mean %.4f  z range %.4f..%.4f' % (
            np.abs(d[:468, :2]).mean(), dz.mean(), dz.min(), dz.max()))
        # cross-check the frontal (x, y) part against the photographs
        ph = np.array(res[sex]['delta'])[:468, :2].reshape(-1)
        mh = d[:468, :2].reshape(-1)
        k = (ph * mh).sum() / (mh * mh).sum()  # photo ~ k * mh (least squares)
        print(sex, 'xy agreement with photo delta: corr %.2f, photo = %.2f x mh' % (np.corrcoef(ph, mh)[0, 1], k))
        # MakeHuman's ethnic targets are stronger than the photographed average: scale its depth
        # by the factor that matches its frontal part to the photographs.
        res[sex]['mh_scale'] = round(float(k), 4)
    res['mh_source'] = 'MakeHuman 1.x macrodetails asian/caucasian-*-young targets (CC0)'
    json.dump(res, open(stats, 'w'))


if __name__ == '__main__':
    main()
