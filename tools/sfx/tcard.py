#!/usr/bin/env python3
"""Transit card and fare gate sounds (web/src/play/tcard.ts, play/gates.ts), synthesised here: no
recordings, no announcer voice.

    python3 tools/sfx/tcard.py web/public/audio

Writes <out>/tcard/<name>.mp3 (mono, 64 kb/s, a few kB each). Loaded by play/tcard.ts the first
time the player comes near a gate or taps a card (not with the other effects at start).

Model: a card reader's acknowledgement is a short piezo beep (a high square-ish tone with a few odd
harmonics, a 3 ms attack, a quick release); the real Seoul gates give one beep for an ordinary
adult card (two for concession passes). A transfer, which a bus reader announces in words, is two
rising beeps here. A refused card is a lower triple buzz. Fare evasion sets off the gate's alarm, a
two-tone warble. The flaps are a small geared motor (a hum with its gear whine and a soft stop).
A top-up is a note feeder pulling a bill in, then a two-note chime.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(20261210)


def silence(sec):
    return np.zeros(int(sec * SR))


def env(n, a=0.003, r=0.02):
    """Flat envelope with a linear attack a (s) and an exponential release r (s) at the end."""
    t = np.arange(n) / SR
    e = np.minimum(1.0, t / max(a, 1e-4))
    tail = np.clip((t[-1] - t) / max(r, 1e-4), 0.0, 1.0) if n else e
    return e * tail


def beep(x, t0, f, dur, amp, odd=(1.0, 0.28, 0.12), glide=0.0):
    """A piezo beep: odd harmonics of f (a softened square), optional pitch glide (ratio over dur)."""
    i0 = int(t0 * SR)
    n = min(int(dur * SR), len(x) - i0)
    if n <= 0:
        return
    t = np.arange(n) / SR
    fi = f * (1 + glide * t / dur)
    ph = 2 * np.pi * np.cumsum(fi) / SR
    s = sum(a * np.sin((2 * k + 1) * ph) for k, a in enumerate(odd))
    x[i0:i0 + n] += amp * env(n, 0.003, 0.025) * s


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = a * acc + (1 - a) * v
        y[i] = acc
    return y


def finish(x, peak=0.7):
    m = np.max(np.abs(x)) or 1.0
    x = x / m * peak
    x[-64:] *= np.linspace(1, 0, 64)
    x[:16] *= np.linspace(0, 1, 16)
    return x


def write(out, name, x):
    p = out / 'tcard' / f'{name}.mp3'
    p.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', str(p)],
                   input=x.astype(np.float32).tobytes(), check=True)
    print(name, f'{len(x) / SR:.2f}s', p.stat().st_size, 'B')


def make(out):
    # One beep: the ordinary card.
    x = silence(0.3)
    beep(x, 0.0, 2350, 0.16, 1.0)
    write(out, 'tcard_ok', finish(x, 0.6))
    # Transfer: two beeps, the second a fourth higher.
    x = silence(0.42)
    beep(x, 0.0, 2100, 0.11, 1.0)
    beep(x, 0.16, 2800, 0.14, 1.0)
    write(out, 'tcard_transfer', finish(x, 0.6))
    # Refused: three short low buzzes.
    x = silence(0.62)
    for k in range(3):
        beep(x, k * 0.18, 740, 0.12, 1.0, odd=(1.0, 0.45, 0.3, 0.18))
    write(out, 'tcard_error', finish(x, 0.6))
    # Fare evasion alarm: a two-tone warble, 1.6 s.
    x = silence(1.7)
    for k in range(8):
        beep(x, k * 0.2, 1500 if k % 2 == 0 else 1050, 0.19, 1.0, odd=(1.0, 0.35, 0.2))
    write(out, 'tcard_alarm', finish(x, 0.65))
    # Flaps: a geared motor run of 0.3 s and a soft stop.
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    run = (t < 0.3).astype(float) * np.minimum(1, t / 0.03)
    hum = np.sin(2 * np.pi * 118 * t) * 0.5 + np.sin(2 * np.pi * 236 * t) * 0.25
    whine = np.sin(2 * np.pi * (900 + 300 * np.minimum(1, t / 0.15)) * t) * 0.12
    noise = lowpass(rng.standard_normal(n), 2500) * 0.6
    x = (hum + whine + noise) * run
    i0 = int(0.3 * SR)
    m = n - i0
    thud = np.sin(2 * np.pi * 70 * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.03 * SR))
    x[i0:] += thud * 0.9
    write(out, 'gate_flap', finish(x, 0.5))
    # Top-up: the bill pulled in (a rough feed of 0.45 s), then a chime of two notes.
    x = silence(1.0)
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    feed = lowpass(rng.standard_normal(n), 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) * env(n, 0.02, 0.05)
    x[:n] += feed * 0.8
    beep(x, 0.5, 1568, 0.18, 0.7, odd=(1.0, 0.1))
    beep(x, 0.68, 2093, 0.28, 0.7, odd=(1.0, 0.1))
    write(out, 'tcard_topup', finish(x, 0.55))


if __name__ == '__main__':
    make(Path(sys.argv[1] if len(sys.argv) > 1 else 'web/public/audio'))
