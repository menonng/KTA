#!/usr/bin/env python3
"""Sound effects from recorded CC0 sounds (Freesound, Creative Commons 0 only).

    python3 tools/sfx/build.py <raw_dir> web/public/audio

<raw_dir> holds the Freesound HQ previews, named <sound id>.mp3 (fetch.sh downloads them and
checks each page's licence). Every clip below is cut from one recording, peak-normalised, faded,
and written as a mono MP3 to <out>/sfx/<name>.mp3. Loops get an equal-power crossfade at the seam.
The game never synthesises a tone: everything it plays comes from these files.

Clip spec: (source id, start s, length s, kind) — kind 'one' (one-shot) or 'loop'.
Slices:    (source id, count, slice length s) — single hits cut at detected onsets (footsteps).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100

CLIPS = {
    # Movement / body
    'land': (646663, 0.08, 0.7, 'one'),
    'land2': (464489, 0.15, 0.8, 'one'),
    'fall': (395331, 0.0, 0.83, 'one'),
    'fall_heavy': (504626, 0.0, 1.5, 'one'),
    'cloth': (334219, 0.0, 0.6, 'one'),
    'cloth_roll': (19291, 0.45, 1.1, 'one'),
    'swing': (389590, 0.0, 0.32, 'one'),
    'swing2': (59988, 0.0, 0.28, 'one'),
    'punch': (244513, 0.0, 0.4, 'one'),
    'punch2': (94778, 0.12, 0.5, 'one'),
    'bodyhit': (276600, 0.12, 0.7, 'one'),
    # Vehicles
    'crash_big': (592388, 0.0, 2.5, 'one'),
    'crash_mid': (237375, 0.0, 2.6, 'one'),
    'crash_light': (151624, 0.0, 0.54, 'one'),
    'door_close': (208695, 0.0, 0.57, 'one'),
    'door_open': (50697, 0.0, 0.72, 'one'),
    'horn': (182474, 1.3, 1.6, 'loop'),
    'tyre': (71739, 9.0, 6.0, 'loop'),
    'eng_car': (369053, 1.0, 12.0, 'loop'),
    'eng_small': (386793, 0.5, 8.0, 'loop'),
    'eng_diesel': (128160, 2.0, 14.0, 'loop'),
    'eng_bus': (540398, 2.0, 14.0, 'loop'),
    'eng_scooter': (448131, 4.0, 3.5, 'loop'),
    'eng_moto': (119455, 2.0, 12.0, 'loop'),
    'freewheel': (274481, 0.0, 2.0, 'loop'),
    # Police / crime
    'siren': (159753, 0.8, 16.0, 'loop'),
    'siren_chirp': (536773, 0.0, 0.92, 'one'),
    'cuffs': (666604, 5.0, 1.4, 'one'),
    'heli': (187678, 0.0, 5.8, 'loop'),
    # Weapons
    'gun': (683186, 0.0, 0.9, 'one'),
    'gun_tail': (683175, 0.0, 2.6, 'one'),
    'gun_far': (385812, 0.0, 1.6, 'one'),
    'gun_far2': (541164, 0.0, 3.0, 'one'),
    'dry': (674568, 0.0, 0.29, 'one'),
    'reload': (177863, 0.0, 3.39, 'one'),
    'zap_short': (264779, 0.0, 0.4, 'one'),
    'zap': (265247, 0.15, 0.95, 'one'),
    'taser': (881274, 0.0, 1.5, 'one'),
    'spray': (267709, 0.95, 1.5, 'one'),
    'velcro': (536231, 0.0, 0.9, 'one'),
    'cash': (338260, 0.1, 1.5, 'one'),
    'shotgun': (318973, 0.0, 1.3, 'one'),
    'rifle': (433858, 0.0, 1.2, 'one'),
    'smg': (418431, 0.29, 0.17, 'one'),
    'boom': (165910, 0.82, 6.9, 'one'),
    'boom_near': (336011, 0.0, 1.05, 'one'),
    'knock': (144510, 0.0, 0.95, 'one'),
    # Subway
    'train_in': (250516, 0.0, 24.0, 'one'),
    'train_out': (154850, 14.0, 22.0, 'one'),
    'psd_open': (430992, 8.4, 2.9, 'one'),  # air hiss + door stop (the warning tones before it are left out)
    'psd_close': (275443, 7.24, 1.45, 'one'),  # after the buzzer: the leaves meeting
    # Ambience
    'city': (512142, 2.0, 40.0, 'loop'),
    'vent': (587617, 1.0, 20.0, 'loop'),
    # Voices (non-verbal, recorded)
    'grunt1': (680135, 0.0, 0.45, 'one'),
    'grunt2': (680135, 0.65, 0.6, 'one'),
    'grunt3': (680135, 1.85, 0.45, 'one'),
    'grunt4': (680135, 2.65, 0.6, 'one'),
    'effort': (714591, 0.0, 1.0, 'one'),
    'scream_f1': (219856, 0.3, 0.9, 'one'),
    'scream_f2': (400183, 0.0, 1.5, 'one'),
    'scream_f3': (319258, 1.5, 1.6, 'one'),
    'pain_m1': (547209, 0.0, 0.32, 'one'),
    'pain_m2': (342230, 0.05, 0.8, 'one'),
    'pain_m3': (362335, 0.0, 0.62, 'one'),
    'scream_m1': (221544, 0.25, 1.6, 'one'),
    'scream_m2': (220818, 0.0, 0.86, 'one'),
    'scream_m3': (221546, 0.15, 1.35, 'one'),
}

SLICES = {
    'step': (459964, 8, 0.32),
    'run': (777606, 8, 0.25),
}


def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()


def save(x, p):
    p.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', str(p)], input=x.astype(np.float32).tobytes(), check=True)


def fade(x, a=0.004, b=0.03):
    na, nb = max(1, int(a * SR)), max(1, int(b * SR))
    x[:na] *= np.linspace(0, 1, na)
    x[-nb:] *= np.linspace(1, 0, nb) ** 2
    return x


def norm(x, peak=0.89):
    m = np.abs(x).max()
    return x * (peak / m) if m > 0 else x


def loudnorm(x, rms_db=-18.0):
    """Loops: by RMS (steady sounds), limited so the peak stays below full scale."""
    r = np.sqrt((x ** 2).mean() + 1e-12)
    g = 10 ** (rms_db / 20) / r
    return x * min(g, 0.95 / np.abs(x).max())


def loop(x, xf=0.25):
    """Equal-power crossfade of the tail into the head; the result loops without a click."""
    n = int(xf * SR)
    t = np.linspace(0, np.pi / 2, n)
    head, tail = x[:n], x[-n:]
    y = x[n:].copy()
    y[-n:] = tail * np.cos(t) + head * np.sin(t)
    return y


def onsets(x, n, length):
    hop = int(0.005 * SR)
    m = len(x) // hop
    e = np.sqrt((x[: m * hop].reshape(m, hop) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(e)
    thr = db.max() - 22
    gap = int(length / 0.005)
    out = []
    i = 1
    while i < m:
        if db[i] > thr and db[i] - db[max(0, i - 4)] > 8:
            seg = db[i:i + gap]
            out.append((i * hop - int(0.008 * SR), seg.max()))
            i += gap
        else:
            i += 1
    # Most typical loudness: the n hits closest to the median peak.
    med = np.median([o[1] for o in out])
    out.sort(key=lambda o: abs(o[1] - med))
    return sorted(o[0] for o in out[:n])


def main():
    raw, out = Path(sys.argv[1]), Path(sys.argv[2])
    meta = {}
    used = set()
    for name, (sid, t0, dur, kind) in CLIPS.items():
        x = load(raw / f'{sid}.mp3')
        a = int(t0 * SR)
        y = x[a:a + int(dur * SR)].copy()
        y -= y.mean()
        if kind == 'loop':
            y = loudnorm(loop(y))
        else:
            y = norm(fade(y, 0.002, min(0.08, dur * 0.2)))
        save(y, out / 'sfx' / f'{name}.mp3')
        meta[name] = {'len': round(len(y) / SR, 3), 'loop': kind == 'loop'}
        used.add(sid)
    for name, (sid, n, length) in SLICES.items():
        x = load(raw / f'{sid}.mp3')
        x -= x.mean()
        for k, s in enumerate(onsets(x, n, length)):
            y = norm(fade(x[max(0, s):s + int(length * SR)].copy(), 0.002, 0.08), 0.8)
            save(y, out / 'sfx' / f'{name}{k}.mp3')
            meta[f'{name}{k}'] = {'len': length, 'loop': False}
        used.add(sid)
    (out / 'sfx' / 'index.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(meta)} clips from {len(used)} recordings')


if __name__ == '__main__':
    main()
