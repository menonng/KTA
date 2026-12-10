#!/usr/bin/env python3
"""Glass sounds for the breakable glass (web/src/play/glass.ts), synthesised here: no recordings.

    python3 tools/sfx/glass.py web/public/audio

Writes <out>/glass/<name>.mp3 (mono, 96 kb/s). Loaded by web/src/audio/glass.ts the first time
glass is hit (not with the other effects at start).

Model: a pane that breaks is many small pieces, each ringing briefly at its own high frequency
(a few decaying sinusoids between 2 and 11 kHz) as it cracks free and again when it lands; the
crack itself is a sharp broadband click. Ordinary glass is a crash and, about half a second later,
fewer larger pieces landing; tempered glass is one burst and a long hiss of thousands of cubes;
laminated glass crackles (micro-clicks) with a dull thump and no falling pieces. The shop alarm is
an electric bell: a striker at 22 Hz on a bell with inharmonic partials, looped seamlessly.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(20261209)


def silence(sec):
    return np.zeros(int(sec * SR))


def grain(x, t0, f, tau, amp):
    """A piece ringing: two or three decaying partials starting at t0 (s)."""
    i0 = int(t0 * SR)
    n = int(tau * 7 * SR)
    if i0 >= len(x):
        return
    n = min(n, len(x) - i0)
    t = np.arange(n) / SR
    env = np.exp(-t / tau) * (1 - np.exp(-t / 0.0004))
    s = np.zeros(n)
    for k, r in enumerate([1.0, 1.0 + rng.uniform(0.35, 0.9), 2.0 + rng.uniform(0.2, 1.4)][: rng.integers(2, 4)]):
        s += np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6.28)) * (0.6 ** k)
    x[i0:i0 + n] += amp * env * s


def click(x, t0, amp, dur=0.003, hp=True):
    i0 = int(t0 * SR)
    n = int(dur * SR)
    n = min(n, len(x) - i0)
    if n <= 1:
        return
    c = rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 4))
    if hp:
        c = np.diff(np.concatenate([[0.0], c]))
    x[i0:i0 + n] += amp * c


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def thump(x, t0, f, tau, amp):
    i0 = int(t0 * SR)
    n = min(int(tau * 6 * SR), len(x) - i0)
    t = np.arange(n) / SR
    x[i0:i0 + n] += amp * np.sin(2 * np.pi * f * t * (1 - 0.15 * t / (tau * 6))) * np.exp(-t / tau)


def hiss(x, t0, dur, amp, decay):
    i0 = int(t0 * SR)
    n = min(int(dur * SR), len(x) - i0)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 3500)  # keep the top: tiny pieces
    flutter = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * rng.uniform(17, 31) * t))
    x[i0:i0 + n] += amp * noise * np.exp(-t / decay) * flutter * (1 - np.exp(-t / 0.004))


def cascade(x, t0, t1, n, fmin, fmax, tau, amp, fall=1.5):
    """n pieces between t0 and t1, denser at the start, quieter towards the end."""
    for _ in range(n):
        u = rng.random() ** fall
        t = t0 + (t1 - t0) * u
        f = np.exp(rng.uniform(np.log(fmin), np.log(fmax)))
        grain(x, t, f, tau * rng.uniform(0.5, 1.6), amp * rng.uniform(0.3, 1.0) * (1 - 0.7 * u))


def finish(x, fade=0.05):
    x = x - np.mean(x)
    p = np.max(np.abs(x)) or 1
    x = x / p * 0.89
    n = int(fade * SR)
    if n:
        x[-n:] *= np.linspace(1, 0, n)
    x[:32] *= np.linspace(0, 1, 32)
    return x


def write(out, name, x):
    p = out / 'glass' / f'{name}.mp3'
    p.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', str(p)],
                   input=x.astype(np.float32).tobytes(), check=True)
    print(name, f'{len(x) / SR:.2f}s', p.stat().st_size, 'B')


def make(out):
    # Ordinary window: the crack, the burst of pieces, then the larger ones landing below.
    x = silence(1.9)
    click(x, 0.0, 1.0, 0.004)
    thump(x, 0.0, 95, 0.05, 0.5)
    cascade(x, 0.002, 0.25, 260, 1800, 10500, 0.022, 0.32)
    cascade(x, 0.45, 1.4, 150, 1500, 8500, 0.03, 0.28, fall=1.2)
    for t in rng.uniform(0.45, 1.2, 9):
        click(x, t, 0.35, 0.002)
    write(out, 'glass_break', finish(x))
    # A small pane: shorter and brighter.
    x = silence(1.2)
    click(x, 0.0, 0.9, 0.003)
    cascade(x, 0.002, 0.15, 120, 2500, 11000, 0.018, 0.3)
    cascade(x, 0.32, 0.9, 60, 2200, 10000, 0.025, 0.22, fall=1.2)
    write(out, 'glass_break_small', finish(x))
    # Tempered: one sharp burst, the frame empties at once, a long hiss of cubes pouring down.
    x = silence(1.6)
    click(x, 0.0, 1.0, 0.002)
    thump(x, 0.0, 140, 0.03, 0.35)
    hiss(x, 0.0, 1.5, 0.55, 0.32)
    cascade(x, 0.0, 0.5, 520, 3500, 12000, 0.008, 0.22, fall=1.8)
    cascade(x, 0.25, 1.4, 260, 3000, 11000, 0.01, 0.12, fall=1.0)
    write(out, 'glass_tempered', finish(x))
    # Laminated / wired: a crunching crackle and a dull thump; nothing falls.
    x = silence(0.6)
    thump(x, 0.0, 120, 0.06, 0.6)
    for k in range(45):
        click(x, 0.12 * rng.random() ** 2, 0.5 * rng.uniform(0.3, 1), 0.0015)
    cascade(x, 0.0, 0.15, 30, 2500, 8000, 0.012, 0.15)
    write(out, 'glass_crack', finish(x, 0.08))
    # A round through glass: a hard tick, a short crackle, a few chips.
    x = silence(0.45)
    click(x, 0.0, 1.0, 0.0015)
    for k in range(18):
        click(x, 0.06 * rng.random(), 0.4, 0.001)
    cascade(x, 0.003, 0.12, 25, 3000, 11000, 0.01, 0.2)
    write(out, 'glass_bullet', finish(x, 0.06))
    # A blow that the glass shrugs off: a dull thud and the pane's ring.
    x = silence(0.5)
    thump(x, 0.0, 190, 0.045, 0.9)
    thump(x, 0.0, 430, 0.03, 0.4)
    grain(x, 0.0, 2350, 0.11, 0.18)
    grain(x, 0.0, 3900, 0.06, 0.08)
    click(x, 0.0, 0.25, 0.004, hp=False)
    write(out, 'glass_knock', finish(x, 0.08))
    # A round off thick glass: a crack and a high ring.
    x = silence(0.5)
    click(x, 0.0, 1.0, 0.0012)
    grain(x, 0.0, 4700, 0.08, 0.5)
    grain(x, 0.0, 6300, 0.05, 0.3)
    thump(x, 0.0, 260, 0.02, 0.3)
    write(out, 'glass_ping', finish(x, 0.08))
    # Pieces settling on the pavement.
    x = silence(0.7)
    cascade(x, 0.0, 0.55, 14, 2000, 9000, 0.02, 0.5, fall=1.0)
    write(out, 'glass_tinkle', finish(x, 0.1))
    # Shop alarm bell, a seamless 2 s loop.
    L = 2.0
    n = int(L * SR)
    x = np.zeros(n)
    f0 = 1080.0
    parts = [(1.0, 1.0, 0.22), (2.76, 0.55, 0.12), (5.40, 0.3, 0.06), (8.93, 0.16, 0.035)]
    strikes = int(22 * L)
    tail = int(1.2 * SR)
    t = np.arange(tail) / SR
    ring = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / d) for r, a, d in parts)
    ring *= 1 - np.exp(-t / 0.0005)
    for k in range(strikes):
        i0 = int(k * n / strikes)
        amp = 0.85 + 0.15 * rng.random()
        seg = ring * amp
        end = i0 + tail
        if end <= n:
            x[i0:end] += seg
        else:
            x[i0:] += seg[: n - i0]
            x[: end - n] += seg[n - i0:]
    x = x - np.mean(x)
    x = x / np.max(np.abs(x)) * 0.7
    write(out, 'alarm_bell', x)


if __name__ == '__main__':
    make(Path(sys.argv[1] if len(sys.argv) > 1 else 'web/public/audio'))
