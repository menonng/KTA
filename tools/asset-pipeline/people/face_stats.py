"""East Asian vs White face shape statistics from real photographs (FairFace + MediaPipe).

Input:  FairFace parquet shards (CC BY 4.0, Karkkainen & Joo 2021; https://huggingface.co/datasets/HuggingFaceM4/FairFace)
        MediaPipe face_landmarker.task (Apache 2.0)
Output: face_stats.json: per sex, the mean 478-landmark 3D shape of each group in an eye-centred frame
        scaled by the inter-pupil distance (IPD = 1), their difference, and scalar measurements.
        Only these derived averages are kept; no photograph is stored or committed.

Usage: python face_stats.py OUT.json face_landmarker.task shard.parquet [shard.parquet ...]
"""
import io
import json
import sys

import numpy as np
import pyarrow.parquet as pq
from PIL import Image
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

EAST_ASIAN, WHITE = 0, 3
ADULT = range(3, 8)  # 20-29 .. 60-69
MAX_YAW, MAX_PITCH, MAX_ROLL = 15.0, 15.0, 25.0  # degrees: near-frontal (normalise() removes the rest)
# Neutral expressions only: smiles narrow the eyes and widen the mouth, open jaws lengthen the
# face (MediaPipe blendshape scores, 0..1). No eye-based filter (squint, blink): those scores
# also rise for naturally narrower eyes and would drop exactly the East Asian eye shapes.
MAX_EXPR = {'mouthSmileLeft': 0.3, 'mouthSmileRight': 0.3, 'jawOpen': 0.2, 'browInnerUp': 0.5}

# Named landmarks (MediaPipe face mesh indices; subject's right = image left).
L = dict(
    iris_r=468, iris_l=473,
    exo_r=33, endo_r=133, endo_l=362, exo_l=263,  # canthi
    up_r=159, lo_r=145, up_l=386, lo_l=374,  # mid upper / lower lid margin
    lid_r=27, lid_l=257,  # upper lid crease region (above the margin)
    brow_r=105, brow_l=334,  # mid brow
    nasion=168, bridge=6, pronasale=1, subnasale=2,
    ala_r=129, ala_l=358,
    zyg_r=234, zyg_l=454,  # face sides at cheekbone level
    gon_r=172, gon_l=397,  # jaw angles
    mouth_r=61, mouth_l=291, lip_up=0, lip_lo=17,
    chin=152, glabella=9, forehead=10,
)


def rot(m):
    """Yaw, pitch, roll (degrees) of a 4x4 facial transformation matrix."""
    R = np.asarray(m)[:3, :3]
    R = R / np.linalg.norm(R, axis=0)
    yaw = np.degrees(np.arcsin(-R[2, 0]))
    pitch = np.degrees(np.arctan2(R[2, 1], R[2, 2]))
    roll = np.degrees(np.arctan2(R[1, 0], R[0, 0]))
    return yaw, pitch, roll


def normalise(P):
    """Eye-centred frame: origin between the pupils, x from right to left pupil, IPD = 1,
    y up, z towards the viewer; head rotation removed by a least-squares fit to the frame."""
    P = P.copy()
    P[:, 1] *= -1  # image y down -> up
    P[:, 2] *= -1  # mediapipe z: smaller = closer -> towards viewer positive
    c = (P[L['iris_r']] + P[L['iris_l']]) / 2
    P -= c
    x = P[L['iris_l']] - P[L['iris_r']]
    s = np.linalg.norm(x)
    P /= s
    x = x / s
    # up: from mouth/chin to the brows, orthogonalised
    up = (P[L['glabella']] - P[L['chin']])
    up -= x * up.dot(x)
    up /= np.linalg.norm(up)
    z = np.cross(x, up)
    return P @ np.stack([x, up, z], 1)


def work(args):
    """One worker: rows k, k+n, ... of one shard -> {(sex, race): [shape, ...]}."""
    sh, task, k, n = args
    det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=task),
        output_facial_transformation_matrixes=True, output_face_blendshapes=True, num_faces=1))
    t = pq.read_table(sh)
    race, age, sex = (t.column(c).to_pylist() for c in ('race', 'age', 'gender'))
    img = t.column('image')
    acc, seen = {}, 0
    for i in range(k, t.num_rows, n):
        if race[i] not in (EAST_ASIAN, WHITE) or age[i] not in ADULT:
            continue
        im = Image.open(io.BytesIO(img[i].as_py()['bytes'])).convert('RGB')
        w, h = im.size
        r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im)))
        seen += 1
        if not r.face_landmarks:
            continue
        yaw, pitch, roll = rot(r.facial_transformation_matrixes[0])
        if abs(yaw) > MAX_YAW or abs(pitch) > MAX_PITCH or abs(roll) > MAX_ROLL:
            continue
        bs = {c.category_name: c.score for c in r.face_blendshapes[0]}
        if any(bs.get(c, 0) > v for c, v in MAX_EXPR.items()):
            continue
        P = np.array([[p.x * w, p.y * h, p.z * w] for p in r.face_landmarks[0]])
        acc.setdefault((sex[i], race[i]), []).append(normalise(P))
    return acc, seen


def main():
    import multiprocessing as mpr
    out, task, shards = sys.argv[1], sys.argv[2], sys.argv[3:]
    n = mpr.cpu_count()
    acc, seen = {}, 0
    with mpr.get_context('spawn').Pool(n) as pool:
        for sh in shards:
            for a, s in pool.map(work, [(sh, task, k, n) for k in range(n)]):
                seen += s
                for key, v in a.items():
                    acc.setdefault(key, []).extend(v)
            print(sh, {f'{k}': len(v) for k, v in acc.items()}, 'seen', seen, flush=True)
            write(out, acc)


def write(out, acc):

    res = {'source': 'FairFace (CC BY 4.0) adults 20-69, near-frontal, neutral expression; MediaPipe FaceLandmarker',
           'frame': 'origin between pupils, x subject right->left, y up, z towards viewer, IPD = 1',
           'landmarks': L}
    for s, sname in ((0, 'm'), (1, 'f')):
        ea, wh = np.array(acc[(s, EAST_ASIAN)]), np.array(acc[(s, WHITE)])
        mea, mwh = ea.mean(0), wh.mean(0)
        # standard error of the difference per landmark (for confidence weighting)
        se = np.sqrt(ea.var(0) / len(ea) + wh.var(0) / len(wh))

        def meas(M):
            d = lambda a, b: float(np.linalg.norm(M[L[a]] - M[L[b]]))
            return {
                'fissure_w': (d('exo_r', 'endo_r') + d('exo_l', 'endo_l')) / 2,
                'fissure_h': (d('up_r', 'lo_r') + d('up_l', 'lo_l')) / 2,
                'intercanthal': d('endo_r', 'endo_l'),
                'canthal_tilt_deg': float(np.degrees(np.arctan2(
                    (M[L['exo_l'], 1] - M[L['endo_l'], 1]) + (M[L['exo_r'], 1] - M[L['endo_r'], 1]),
                    (M[L['exo_l'], 0] - M[L['endo_l'], 0]) - (M[L['exo_r'], 0] - M[L['endo_r'], 0])))),
                'brow_to_lid': (d('brow_r', 'up_r') + d('brow_l', 'up_l')) / 2,
                'nose_w': d('ala_r', 'ala_l'),
                'nose_protrusion': float(M[L['pronasale'], 2] - (M[L['ala_r'], 2] + M[L['ala_l'], 2]) / 2),
                'nasion_depth': float(M[L['nasion'], 2] - (M[L['iris_r'], 2] + M[L['iris_l'], 2]) / 2),
                'face_w': d('zyg_r', 'zyg_l'),
                'jaw_w': d('gon_r', 'gon_l'),
                'face_h': d('nasion', 'chin'),
                'mouth_w': d('mouth_r', 'mouth_l'),
                'midface_depth': float(M[L['pronasale'], 2] - (M[L['zyg_r'], 2] + M[L['zyg_l'], 2]) / 2),
            }
        res[sname] = {
            'n': {'east_asian': len(ea), 'white': len(wh)},
            'mean_east_asian': np.round(mea, 5).tolist(),
            'mean_white': np.round(mwh, 5).tolist(),
            'delta': np.round(mea - mwh, 5).tolist(),
            'delta_se': np.round(se, 5).tolist(),
            'pooled_sd': np.round(np.sqrt((ea.var(0) * len(ea) + wh.var(0) * len(wh)) / (len(ea) + len(wh))), 5).tolist(),
            'measures': {'east_asian': meas(mea), 'white': meas(mwh)},
        }
    json.dump(res, open(out, 'w'))
    for sname in 'mf':
        m = res[sname]['measures']
        print(sname, res[sname]['n'])
        for k in m['east_asian']:
            a, b = m['east_asian'][k], m['white'][k]
            print(f'  {k:18s} EA {a:8.4f}  W {b:8.4f}  ratio {a / b if b else 0:6.3f}')


if __name__ == '__main__':
    main()
