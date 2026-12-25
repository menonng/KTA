#!/usr/bin/env python3
"""The street's recorded sounds, cut from public-domain and CC0 field recordings on archive.org.

    python3 -I tools/sfx/street.py fetch <raw_dir>            # downloads, refusing any other licence
    python3 -I tools/sfx/street.py build <raw_dir> web/public/audio

<raw_dir> gets one folder per archive.org item, with the item's own licence statement beside the
files (_meta.json); it is never committed. `build` writes <out>/street/<name>.mp3 and index.json.
Needs numpy and ffmpeg. Sources, authors and licences: docs/licenses.md.

Loops are written with MARGIN s of their own other end before and after, and played between
`a` and `b` (index.json): whatever delay an MP3 decoder adds, the loop meets itself.
"""
import json
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np

SR = 44100
MARGIN = 0.1
UA = {'User-Agent': 'station-reference-fetch/1.0'}

# short name -> (archive.org item, pattern of the file)
SRC = {
    'kyobo': ('aporee_46835_53181', r'\.mp3$'),
    'beitou': ('aporee_20245_23563', r'\.mp3$'),
    'cafe': ('aporee_46829_53175', r'\.mp3$'),
    'cicada': ('aporee_46802_53148', r'\.mp3$'),
    'aemaemi': ('aporee_46799_53145', r'\.mp3$'),
    'cricket': ('aporee_46847_53193', r'\.mp3$'),
    'sparrow': ('aporee_51783_73333', r'\.wav$'),
    'pavia': ('aporee_15068_17568', r'\.mp3$'),
    'buspull': ('aporee_46580_52896', r'\.wav$'),
    'busidle': ('aporee_19056_22101', r'\.mp3$'),
    'umbrella': ('Designers-Choice-Collection-Rain', r'On Umbrella'),
    'horn': ('Designers-Choice-Collection-Vehicles', r'Honking, Various, Outdoors'),
    'carby': ('Designers-Choice-Collection-Vehicles', r'Toyota Highlander, Pass By'),
    'shopdoor': ('Designers-Choice-Collection-Doors', r'Shop, Open, Close, Bells Jingle'),
    'doorbell': ('Designers-Choice-Collection-Bells', r'Doorbell, Single Ring'),
}

# Loops: layers [(source, start s)], length s, crossfade s, high-pass Hz, low-pass Hz, loudness
# (LUFS, ungated), channels, kbit/s, group.
LOOPS = {
    'bed_day': ([('kyobo', 51.0)], 34.0, 3.0, 45, 0, -23, 1, 64, 'base'),
    'bed_night': ([('beitou', 63.0)], 34.0, 3.0, 45, 0, -23, 2, 80, 'night'),
    # A crowd: four stretches over one another, so that no one's words can be followed.
    'murmur': ([('cafe', 6.0), ('cafe', 38.0), ('cafe', 70.0), ('cafe', 104.0)], 24.0, 3.0, 170, 7000, -23, 2, 80, 'base'),
    'roll': ([('carby', 5.55)], 1.5, 0.45, 260, 0, -23, 1, 64, 'base'),
    'cicada': ([('cicada', 12.0)], 22.0, 3.0, 1500, 0, -23, 1, 80, 'summer'),
    'cricket': ([('cricket', 104.0)], 14.0, 2.0, 2200, 0, -23, 1, 64, 'summer'),
    'awning': ([('umbrella', 1.0)], 15.0, 2.0, 110, 0, -23, 1, 72, 'rain'),
}

# One-shots: source, start s, length s, fade in s, fade out s, high-pass Hz, peak, group.
SHOTS = {
    'horn_tap': ('horn', 8.74, 0.42, 0.004, 0.09, 180, 0.8, 'base'),
    'horn_two': ('horn', 2.00, 0.68, 0.004, 0.12, 180, 0.8, 'base'),
    'horn_long': ('horn', 0.0, 1.36, 0.008, 0.16, 180, 0.8, 'base'),
    'bus_air': ('buspull', 6.0, 1.7, 0.02, 0.4, 500, 0.8, 'base'),
    'bus_door': ('buspull', 16.05, 0.95, 0.01, 0.35, 450, 0.8, 'base'),
    'bus_kneel': ('busidle', 12.0, 0.9, 0.01, 0.4, 900, 0.7, 'base'),
    'shop_bell': ('shopdoor', 0.35, 1.7, 0.03, 0.4, 160, 0.8, 'base'),
    'shop_bell_shut': ('shopdoor', 4.5, 0.82, 0.004, 0.2, 120, 0.8, 'base'),
    'cvs_chime': ('doorbell', 0.24, 1.35, 0.004, 0.5, 300, 0.7, 'base'),
    'aemaemi': ('aemaemi', 6.6, 13.2, 0.4, 0.8, 1500, 0.6, 'summer'),
}
# Tree sparrows, chirp by chirp (each apart from the birds singing round them).
for k, t in enumerate((100.38, 101.9, 104.44, 106.44, 140.9, 142.52, 144.02, 145.3)):
    SHOTS[f'chirp{k}'] = ('sparrow', t, 0.42, 0.03, 0.22, 2300, 0.7, 'base')

# Single footfalls: source, from s, to s, how many, length s, high-pass Hz, peak, group.
STEPS = {'pave': ('pavia', 13.0, 62.0, 10, 0.34, 180, 0.8, 'base')}


def op(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180)


def raw_of(raw, key):
    item, pat = SRC[key]
    man = json.loads((raw / item / '_files.json').read_text())
    names = [n for n in man if re.search(pat, n)]
    if len(names) != 1:
        raise SystemExit(f'{key}: {names}')
    return raw / item / man[names[0]]


def fetch(raw):
    for item in dict.fromkeys(i for i, _ in SRC.values()):
        d = json.load(op('https://archive.org/metadata/' + item))
        m = d['metadata']
        if not re.search(r'creativecommons\.org/publicdomain/(zero|mark)/1\.0', m.get('licenseurl', '')):
            raise SystemExit(f'{item}: licence {m.get("licenseurl")}')
        (raw / item).mkdir(parents=True, exist_ok=True)
        (raw / item / '_meta.json').write_text(json.dumps({k: m.get(k) for k in ('identifier', 'title', 'creator', 'date', 'licenseurl', 'description')}, ensure_ascii=False))
        man = {}
        for f in d['files']:
            if f.get('source') != 'original' or not any(i == item and re.search(p, f['name']) for i, p in SRC.values()):
                continue
            man[f['name']] = name = re.sub(r'[^A-Za-z0-9._-]+', '_', f['name'])
            p = raw / item / name
            if not p.exists() or p.stat().st_size != int(f['size']):
                p.write_bytes(op(f'https://archive.org/download/{item}/' + urllib.parse.quote(f['name'])).read())
                time.sleep(1)
            print(item, name, p.stat().st_size, m['licenseurl'])
        (raw / item / '_files.json').write_text(json.dumps(man, ensure_ascii=False))


def load(p, t0, dur, ch):
    """`dur` s from `t0`, as (samples, channels)."""
    b = subprocess.run(['ffmpeg', '-v', 'quiet', '-ss', str(t0), '-i', str(p), '-t', str(dur), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, ch).astype(np.float64)


def band(x, hp, lp=0):
    """Zero-phase band-pass (fourth-order slopes). The ends are padded, so nothing wraps round."""
    pad = min(len(x) - 1, SR // 4)
    y = np.pad(x, ((pad, pad), (0, 0)), 'reflect')
    f = np.fft.rfftfreq(len(y), 1 / SR)
    g = 1 / np.sqrt(1 + (hp / np.maximum(f, 1e-3)) ** 8) if hp else np.ones_like(f)
    if lp:
        g = g / np.sqrt(1 + (f / lp) ** 8)
    return np.fft.irfft(np.fft.rfft(y, axis=0) * g[:, None], len(y), axis=0)[pad:pad + len(x)]


def lufs(x):
    """ITU-R BS.1770 loudness without the gate (steady sounds)."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    z = np.exp(-2j * np.pi * f / SR)

    def shelf(z):
        g, q, fc = 10 ** (3.999843853973347 / 20), 0.7071752369554196, 1681.974450955533
        k = np.tan(np.pi * fc / SR)
        vb = g ** 0.4996667741545416
        a0 = 1 + k / q + k * k
        return ((g + vb * k / q + k * k) + 2 * (k * k - g) * z + (g - vb * k / q + k * k) * z * z) / (a0 + 2 * (k * k - 1) * z + (1 - k / q + k * k) * z * z)

    def high(z):
        q, fc = 0.5003270373238773, 38.13547087602444
        k = np.tan(np.pi * fc / SR)
        a0 = 1 + k / q + k * k
        return (1 - 2 * z + z * z) / (a0 + 2 * (k * k - 1) * z + (1 - k / q + k * k) * z * z)

    y = np.fft.irfft(np.fft.rfft(x, axis=0) * (shelf(z) * high(z))[:, None], len(x), axis=0)
    return -0.691 + 10 * np.log10((y ** 2).mean(0).sum() + 1e-15)


def save(x, p, kbps):
    p.parent.mkdir(parents=True, exist_ok=True)
    ch = x.shape[1]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-map_metadata', '-1', '-b:a', f'{kbps}k', '-joint_stereo', '1', str(p)], input=x.astype(np.float32).tobytes(), check=True)


def limit(x, top=0.9):
    """Soft knee above 0.6 so a stray click does not decide a bed's loudness."""
    a = np.abs(x)
    k = 0.6
    return np.where(a > k, np.sign(x) * (k + (top - k) * np.tanh((a - k) / (top - k))), x)


def fades(x, a, b):
    na, nb = max(1, int(a * SR)), max(1, int(b * SR))
    x = x.copy()
    x[:na] *= np.linspace(0, 1, na)[:, None]
    x[-nb:] *= (np.linspace(1, 0, nb) ** 2)[:, None]
    return x


def onsets(x, n, length):
    """The n footfalls nearest the usual loudness: sample positions just before each."""
    hop = int(0.005 * SR)
    m = len(x) // hop
    e = 10 * np.log10((x[:m * hop, 0].reshape(m, hop) ** 2).mean(1) + 1e-12)
    floor = np.percentile(e, 30)
    top = np.percentile(e, 98)
    out, i, gap = [], 4, int(length / 0.005)
    while i < m - gap:
        if e[i] > floor + 0.45 * (top - floor) and e[i] - e[i - 4:i].min() > 5:
            out.append((i * hop - int(0.012 * SR), e[i:i + 20].max()))
            i += gap
        else:
            i += 1
    med = np.median([o[1] for o in out])
    out.sort(key=lambda o: abs(o[1] - med))
    return sorted(o[0] for o in out[:n])


def build(raw, out):
    out = out / 'street'
    index = {}
    n0 = int(MARGIN * SR)
    for name, (layers, dur, xf, hp, lp, level, ch, kbps, group) in LOOPS.items():
        y = 0
        for key, t0 in layers:
            x = band(load(raw_of(raw, key), t0, dur + xf, ch), hp, lp)
            if len(x) < int((dur + xf) * SR) - 64:
                raise SystemExit(f'{name}: {key} ends early ({len(x) / SR:.2f} s)')
            y = y + (x[:int((dur + xf) * SR) - 64] * 10 ** (-lufs(x) / 20 - 1) if len(layers) > 1 else x)
        n = int(xf * SR)
        t = np.linspace(0, np.pi / 2, n)[:, None]
        z = y[n:].copy()
        z[-n:] = y[-n:] * np.cos(t) + y[:n] * np.sin(t)
        z = limit(z * 10 ** ((level - lufs(z)) / 20))
        save(np.concatenate([z[-n0:], z, z[:n0]]), out / f'{name}.mp3', kbps)
        index[name] = {'g': group, 'a': MARGIN, 'b': round(MARGIN + len(z) / SR, 5)}
    for name, (key, t0, dur, a, b, hp, peak, group) in SHOTS.items():
        x = band(load(raw_of(raw, key), max(0, t0 - 0.25), dur + 0.5, 1), hp)
        s = int(min(t0, 0.25) * SR)
        x = fades(x[s:s + int(dur * SR)], a, b)
        save(x * peak / np.abs(x).max(), out / f'{name}.mp3', 72)
        index[name] = {'g': group}
    for name, (key, t0, t1, count, dur, hp, peak, group) in STEPS.items():
        x = band(load(raw_of(raw, key), t0, t1 - t0, 1), hp)
        at = onsets(x, count, dur)
        if len(at) != count:
            raise SystemExit(f'{name}: {len(at)} footfalls')
        for k, s in enumerate(at):
            y = fades(x[max(0, s):max(0, s) + int(dur * SR)], 0.003, 0.14)
            save(y * peak / np.abs(y).max(), out / f'{name}{k}.mp3', 72)
            index[f'{name}{k}'] = {'g': group}
    (out / 'index.json').write_text(json.dumps(index, separators=(',', ':')))
    size = {g: 0 for g in dict.fromkeys(v['g'] for v in index.values())}
    for k, v in index.items():
        size[v['g']] += (out / f'{k}.mp3').stat().st_size
    print(len(index), 'clips', size, 'total', sum(size.values()))


if __name__ == '__main__':
    if sys.argv[1] == 'fetch':
        fetch(Path(sys.argv[2]))
    else:
        build(Path(sys.argv[2]), Path(sys.argv[3]))
