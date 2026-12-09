#!/usr/bin/env python3
"""Subway jingles and signal tones, synthesised from scratch (numpy only, no samples).

All tunes here are written for this game. The real ones (the transfer music, the platform
approach melodies) are copyrighted works: nothing is copied or transcribed from them, only the
kind of sound is the same (plucked zither and flute in a pentatonic mode for the transfer
music; bells for one approach direction and brass for the other).

Instruments are modelled, not sampled:
  - gayageum-like zither: additive partials with a pluck-position comb, faster decay for the
    upper partials, and the bend-and-shake (nonghyeon) of a pressed string after the pluck;
  - sogeum-like flute: near-sine with breath noise and late vibrato;
  - haegeum-like fiddle: bowed sawtooth through two nasal formants, slides into the note;
  - janggu-like drum: the low skin (pitch-dropping thump) and the high skin (slap);
  - bells: inharmonic partials with long decays; brass: harmonics that brighten with level;
  - mallets (Line 9), glass and pad (AREX), two-tone chime (Korail); buzzers for the doors.

Writes web/public/audio/announce/m_*.mp3 (mono, 44.1 kHz).
  python3 tools/sfx/announce_music.py [scratch-dir-for-wavs]
"""
import os, subprocess, sys, wave
import numpy as np

SR = 44100
root = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce')
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(20261209)


def hz(note):
    """'A4', 'F#5', 'Bb3' → frequency."""
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    n = names[note[0]]
    rest = note[1:]
    if rest[0] == '#':
        n += 1
        rest = rest[1:]
    elif rest[0] == 'b':
        n -= 1
        rest = rest[1:]
    midi = 12 * (int(rest) + 1) + n
    return 440.0 * 2 ** ((midi - 69) / 12)


def buf(sec):
    return np.zeros(int(sec * SR))


def mix(dst, src, at, gain=1.0):
    i = int(at * SR)
    if i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n] * gain


def phase(freq_t):
    return 2 * np.pi * np.cumsum(freq_t) / SR


def onepole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def biquad(x, kind, f0, q):
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    c = np.cos(w)
    if kind == 'bp':
        b = [al, 0, -al]
        a = [1 + al, -2 * c, 1 - al]
    elif kind == 'hp':
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
        a = [1 + al, -2 * c, 1 - al]
    else:  # lp
        b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
        a = [1 + al, -2 * c, 1 - al]
    b = np.array(b) / a[0]
    a = np.array(a) / a[0]
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2
        x2, x1, y2, y1 = x1, x[i], y1, v
        y[i] = v
    return y


# ------------------------------------------------------------------ instruments

def zither(note, dur=1.6, vel=1.0, bend=0.0, shake=1.0):
    """Gayageum-like pluck. bend: semitones pushed up after the attack (nonghyeon); shake: vibrato amount."""
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    # pitch: a pressed string pushed up after the pluck, then a slow shake that widens and fades
    cents = np.zeros_like(t)
    if bend:
        cents += bend * 100 * np.clip((t - 0.12) / 0.18, 0, 1)
    vib = shake * 22 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) / 0.4, 0, 1) * np.exp(-t * 0.8)
    f = f0 * 2 ** ((cents + vib) / 1200)
    ph = phase(f)
    y = np.zeros_like(t)
    pos = 0.23  # plucked near one end: bright, with a gentle notch
    for n in range(1, 16):
        if f0 * n > 9000:
            break
        amp = abs(np.sin(np.pi * n * pos)) / n ** 0.9
        dec = 1.6 + 0.9 * n ** 1.25
        # silk strings: a slightly stretched partial series
        y += amp * np.sin(ph * n * (1 + 0.0004 * n * n)) * np.exp(-t * dec)
    # pluck noise: a short bright tick
    nz = rng.standard_normal(len(t)) * np.exp(-t * 90)
    y += 0.25 * biquad(nz, 'bp', min(f0 * 4, 6000), 1.2)
    att = np.clip(t / 0.003, 0, 1)
    return y * att * vel * 0.5


def flute(note, dur, vel=1.0, slide_from=None):
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    cents = 12 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.3) / 0.4, 0, 1)
    if slide_from:
        s = 1200 * np.log2(hz(slide_from) / f0)
        cents += s * np.exp(-t / 0.05)
    f = f0 * 2 ** (cents / 1200)
    ph = phase(f)
    y = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    breath = biquad(rng.standard_normal(len(t)), 'bp', f0 * 2, 2.0) * 0.12
    env = np.clip(t / 0.06, 0, 1) * np.clip((dur - t) / 0.12, 0, 1)
    env *= 1 + 0.15 * np.exp(-t / 0.05)  # breathy chiff
    return (y + breath) * env * vel * 0.35


def fiddle(note, dur, vel=1.0, slide_from=None):
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    cents = 28 * np.sin(2 * np.pi * 6.0 * t) * np.clip((t - 0.15) / 0.3, 0, 1)
    if slide_from:
        s = 1200 * np.log2(hz(slide_from) / f0)
        cents += s * np.clip(1 - t / 0.12, 0, 1) ** 2
    f = f0 * 2 ** (cents / 1200)
    ph = phase(f)
    saw = np.zeros_like(t)
    for n in range(1, 30):
        if f0 * n > 10000:
            break
        saw += np.sin(ph * n) / n
    # two nasal resonances, the thin metal-string body of the haegeum
    y = biquad(saw, 'bp', 1100, 3.0) + 0.7 * biquad(saw, 'bp', 2600, 4.0) + 0.25 * saw
    env = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    return y * env * vel * 0.3


def drum_low(vel=1.0):
    t = np.arange(int(0.5 * SR)) / SR
    f = 95 + 60 * np.exp(-t / 0.03)
    y = np.sin(phase(f)) * np.exp(-t * 9)
    y += 0.15 * biquad(rng.standard_normal(len(t)), 'bp', 400, 1.0) * np.exp(-t * 40)
    return y * vel * 0.7


def drum_high(vel=1.0):
    t = np.arange(int(0.25 * SR)) / SR
    y = biquad(rng.standard_normal(len(t)), 'bp', 2400, 1.5) * np.exp(-t * 55)
    y += 0.6 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 35)
    return y * vel * 0.5


BELL_PARTIALS = [(0.5, 0.35, 0.9), (1.0, 1.0, 1.4), (1.19, 0.45, 2.2), (1.51, 0.4, 2.6), (2.0, 0.5, 2.0),
                 (2.52, 0.25, 3.5), (2.67, 0.18, 4.0), (3.01, 0.15, 4.5), (4.17, 0.1, 6.0), (5.43, 0.06, 8.0)]


def bell(note, dur=3.0, vel=1.0):
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    y = np.zeros_like(t)
    for r, a, d in BELL_PARTIALS:
        if f0 * r > 14000:
            continue
        y += a * np.sin(2 * np.pi * f0 * r * t + rng.random() * 6) * np.exp(-t * d * 0.8)
    strike = biquad(rng.standard_normal(len(t)), 'hp', 3000, 0.7) * np.exp(-t * 300) * 0.4
    return (y + strike) * np.clip(t / 0.002, 0, 1) * vel * 0.3


def brass(note, dur, vel=1.0):
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    env = np.clip(t / 0.04, 0, 1) * (0.85 + 0.15 * np.exp(-t / 0.08)) * np.clip((dur - t) / 0.08, 0, 1)
    cents = -40 * np.exp(-t / 0.03) + 10 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.35) / 0.3, 0, 1)
    ph = phase(f0 * 2 ** (cents / 1200))
    y = np.zeros_like(t)
    for n in range(1, 16):
        if f0 * n > 8000:
            break
        # upper harmonics come in with level: dull when soft, brighter when loud
        bright = env ** (0.6 + 0.35 * n) * vel ** (0.2 * n)
        y += np.sin(ph * n) * bright / n ** 1.15
    # the bell of the horn: a gentle top cut
    return biquad(y, 'lp', 4200, 0.6) * vel * 0.22


def mallet(note, dur=1.4, vel=1.0):
    """Soft wooden-bar mallet (Line 9 chime)."""
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    y = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 3.2) + 0.35 * np.sin(2 * np.pi * f0 * 4.0 * t) * np.exp(-t * 12) \
        + 0.12 * np.sin(2 * np.pi * f0 * 9.9 * t) * np.exp(-t * 30)
    return y * np.clip(t / 0.002, 0, 1) * vel * 0.45


def glass(note, dur=2.5, vel=1.0):
    """Airy glass bell (AREX chime)."""
    f0 = hz(note)
    t = np.arange(int(dur * SR)) / SR
    y = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 1.6) + 0.4 * np.sin(2 * np.pi * f0 * 2.76 * t) * np.exp(-t * 3) \
        + 0.2 * np.sin(2 * np.pi * f0 * 5.4 * t) * np.exp(-t * 6)
    return y * np.clip(t / 0.004, 0, 1) * vel * 0.35


def pad(notes, dur, vel=1.0):
    t = np.arange(int(dur * SR)) / SR
    y = np.zeros_like(t)
    for nt in notes:
        f0 = hz(nt)
        for det in (-6, 0, 7):
            f = f0 * 2 ** (det / 1200)
            ph = 2 * np.pi * f * t + rng.random() * 6
            y += (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)) / 3
    env = np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
    return onepole_lp(y, 2500) * env * vel * 0.12


def tone(freq, dur, vel=1.0, shape='sine'):
    t = np.arange(int(dur * SR)) / SR
    if shape == 'square':
        y = np.zeros_like(t)
        for n in range(1, 16, 2):
            if freq * n < 12000:
                y += np.sin(2 * np.pi * freq * n * t) / n
    else:
        y = np.sin(2 * np.pi * freq * t)
    env = np.clip(t / 0.005, 0, 1) * np.clip((dur - t) / 0.01, 0, 1)
    return y * env * vel


# ------------------------------------------------------------------ mixing helpers

def room(y, sec=1.1, wet=0.18, damp=5000):
    """Small synthetic hall: exponentially decaying noise as the impulse response."""
    n = int(sec * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 6.9 / sec)
    ir = onepole_lp(ir, damp)
    ir[: int(0.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    m = len(y) + n
    w = np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[: len(y) + n]
    dry = np.concatenate([y, np.zeros(n)])
    return dry + wet * w


def finish(y, peak=0.89, tail=0.25):
    # no rumble under the speakers' range
    y = biquad(y, 'hp', 75, 0.7)
    # trim trailing silence, short fade-out
    env = np.abs(y)
    idx = np.nonzero(env > env.max() * 0.002)[0]
    end = min(len(y), idx[-1] + int(tail * SR)) if len(idx) else len(y)
    y = y[:end]
    f = int(0.08 * SR)
    y[-f:] *= np.linspace(1, 0, f)
    return y / (np.abs(y).max() + 1e-9) * peak


def lufs(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith('I:')][-1].split()[1])


def write(name, y, scratch=None, kbps=64, level=-20.0):
    """Encode at a set loudness (voices are made at -17 LUFS; music sits under them)."""
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    tmp = os.path.join(scratch or out, f'm_{name}.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    dst = os.path.join(out, f'm_{name}.mp3')
    gain = level - lufs(tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'volume={gain:.2f}dB', '-ac', '1', '-b:a', f'{kbps}k', dst], check=True)
    if not scratch:
        os.remove(tmp)
    print(f'm_{name}.mp3  {len(y) / SR:.2f} s  {os.path.getsize(dst) // 1024} KB')


# ------------------------------------------------------------------ the pieces

def transfer_music():
    """Transfer music, about 5.5 s: a bright 12/8 phrase in a D pentatonic mode (D E F# A B).
    Zither leads, flute answers in the second bar, fiddle holds the long notes, the drum keeps a
    lilting four-beat pattern. Written for the game."""
    beat = 60 / 104  # dotted quarter
    e = beat / 3    # one eighth of 12/8
    y = buf(7.5)
    # (start in eighths, note, length in eighths, bend)
    lead = [(0, 'A4', 2, 0), (2, 'B4', 1, 0), (3, 'D5', 3, 0.0), (6, 'E5', 2, 0), (8, 'D5', 1, 0), (9, 'B4', 3, 1.0),
            (12, 'A4', 1, 0), (13, 'B4', 1, 0), (14, 'D5', 1, 0), (15, 'F#5', 3, 0), (18, 'E5', 2, 0), (20, 'D5', 1, 0),
            (21, 'E5', 3, 1.0), (24, 'D5', 6, 0)]
    for s, n, l, b in lead:
        mix(y, zither(n, max(1.2, l * e + 0.9), 0.95 if s % 3 == 0 else 0.75, bend=b), 0.05 + s * e)
        # the octave below on the main beats, as the left hand would
        if s % 6 == 0:
            low = n[:-1] + str(int(n[-1]) - 1)
            mix(y, zither(low, 1.6, 0.45), 0.05 + s * e)
    # flute: enters on bar 2, a held answer then a turn to the final
    for s, n, l, sf in [(12, 'D6', 3, 'B5'), (15, 'B5', 3, None), (18, 'A5', 3, None), (21, 'B5', 2, 'A5'), (23, 'A5', 1, None), (24, 'D6', 6, 'B5')]:
        mix(y, flute(n, l * e + 0.15, 0.55, slide_from=sf), 0.05 + s * e)
    # fiddle: two long notes under the tune
    mix(y, fiddle('F#4', 6 * e + 0.2, 0.35, slide_from='E4'), 0.05 + 6 * e)
    mix(y, fiddle('A4', 6 * e + 0.6, 0.35, slide_from='F#4'), 0.05 + 18 * e)
    # drum: low on 1, high on the lilt, a roll into the last beat
    for s, k, v in [(0, 'L', 1), (3, 'H', 0.6), (5, 'H', 0.4), (6, 'L', 0.8), (9, 'H', 0.6), (12, 'L', 1), (15, 'H', 0.6),
                    (17, 'H', 0.4), (18, 'L', 0.8), (20, 'H', 0.4), (21, 'H', 0.6), (22, 'H', 0.5), (23, 'H', 0.5), (24, 'L', 1)]:
        mix(y, drum_low(v) if k == 'L' else drum_high(v), 0.05 + s * e, 0.8)
    return finish(room(y, 1.3, 0.22), tail=0.35)[: int(6.0 * SR)]


def approach_bell():
    """Platform approach, one direction (bells, about 7 s): rising broken chords E–A–B over a
    sustained low bell, ending on an open fifth. Written for the game."""
    y = buf(9)
    seq = [('E5', 0), ('G#5', 0.22), ('B5', 0.44), ('E6', 0.66),
           ('C#6', 1.3), ('A5', 1.52), ('E5', 1.74), ('A5', 1.96),
           ('D#6', 2.6), ('B5', 2.82), ('F#5', 3.04), ('B5', 3.26),
           ('E6', 3.95), ('B5', 3.95), ('G#5', 4.4), ('E5', 4.85)]
    for n, at in seq:
        mix(y, bell(n, 3.2, 0.8), 0.05 + at)
    for n, at in [('E4', 0.05), ('A3', 1.35), ('B3', 2.65), ('E4', 4.0)]:
        mix(y, bell(n, 3.5, 0.5), at)
    return finish(room(y, 1.6, 0.25), tail=0.3)[: int(7.2 * SR)]


def approach_brass():
    """Platform approach, the other direction (brass, about 7 s): a call in F answered a third
    higher, closing on a held chord with a rising top note. Written for the game."""
    y = buf(9)
    beat = 0.36
    parts = [  # (beat, note, beats, vel)
        (0, 'C5', 0.5, 0.9), (0.5, 'F5', 0.5, 0.9), (1, 'A5', 1.5, 1.0), (2.5, 'G5', 0.5, 0.8), (3, 'F5', 1, 0.9),
        (4.5, 'D5', 0.5, 0.85), (5, 'G5', 0.5, 0.9), (5.5, 'Bb5', 1.5, 1.0), (7, 'A5', 0.5, 0.8), (7.5, 'G5', 1, 0.9),
        (9, 'A5', 0.5, 0.9), (9.5, 'C6', 0.5, 0.95), (10, 'F6', 4.5, 1.0),
    ]
    for b, n, l, v in parts:
        mix(y, brass(n, l * beat + 0.06, v), 0.05 + b * beat)
    # second trumpet a sixth/third below on the long notes; horns on the final chord
    for b, n, l in [(1, 'F5', 1.5), (5.5, 'D5', 1.5), (10, 'C6', 4.5)]:
        mix(y, brass(n, l * beat + 0.06, 0.7), 0.05 + b * beat, 0.7)
    for n in ('F4', 'A4', 'C5'):
        mix(y, brass(n, 4.5 * beat + 0.3, 0.6), 0.05 + 10 * beat, 0.6)
    for b in (0, 3, 4.5, 7.5, 9, 10):
        mix(y, drum_low(0.5), 0.05 + b * beat, 0.4)
    return finish(room(y, 1.8, 0.28), tail=0.4)


def chime_line9():
    """Line 9 announcement chime: four soft mallet notes, up a sixth and back."""
    y = buf(3)
    for n, at in [('G5', 0), ('C6', 0.2), ('E6', 0.4), ('D6', 0.62)]:
        mix(y, mallet(n, 1.6, 0.9), 0.03 + at)
    mix(y, mallet('G4', 1.8, 0.4), 0.03)
    return finish(room(y, 0.9, 0.15))


def chime_arex():
    """AREX announcement chime: glass bells over a soft pad, open and airy."""
    y = buf(4)
    mix(y, pad(['D4', 'A4', 'E5'], 2.8, 0.9), 0)
    for n, at in [('A5', 0.05), ('E6', 0.3), ('F#6', 0.55), ('A6', 0.85)]:
        mix(y, glass(n, 2.4, 0.8), at)
    return finish(room(y, 1.4, 0.25))


def chime_korail():
    """Korail announcement chime: three-tone electronic gong, down a third, up a fourth."""
    y = buf(3)
    for n, at in [('E5', 0), ('C5', 0.38), ('F5', 0.76)]:
        t = np.arange(int(1.6 * SR)) / SR
        f = hz(n)
        s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 4)) * np.exp(-t * 2.2)
        mix(y, s * np.clip(t / 0.004, 0, 1) * 0.5, 0.03 + at)
    return finish(room(y, 0.8, 0.12))


def chime_in():
    """Short chime before an ordinary in-car announcement (Seoul Metro lines): two soft notes."""
    y = buf(2.4)
    mix(y, glass('A5', 1.6, 0.8), 0.03)
    mix(y, glass('F#5', 1.8, 0.8), 0.36)
    return finish(room(y, 0.8, 0.12))


def door_signal():
    """In-car door-closing signal before the words: a quick rising three-note figure."""
    y = buf(1.4)
    for n, at in [('B5', 0), ('E6', 0.11), ('G#6', 0.22)]:
        mix(y, mallet(n, 0.8, 0.8), 0.02 + at)
    return finish(y, peak=0.8)


def door_warn():
    """Door-closing warning while the doors move: a buzzer pulsing five times (about 2.4 s)."""
    y = buf(2.6)
    for k in range(5):
        mix(y, tone(1180, 0.24, 0.5, 'square'), 0.02 + k * 0.48)
    return finish(onepole_lp(y, 4500), peak=0.7, tail=0.05)


def psd_warn():
    """Screen-door warning: alternating high-low beeps while the screen doors move (about 2.4 s)."""
    y = buf(2.6)
    for k in range(6):
        mix(y, tone(1568 if k % 2 == 0 else 1319, 0.3, 0.45), 0.02 + k * 0.4)
    return finish(y, peak=0.7, tail=0.05)


PIECES = {
    'transfer': transfer_music, 'approach_bell': approach_bell, 'approach_brass': approach_brass,
    'chime_9': chime_line9, 'chime_arex': chime_arex, 'chime_korail': chime_korail, 'chime_in': chime_in,
    'door_signal': door_signal, 'door_warn': door_warn, 'psd_warn': psd_warn,
}

if __name__ == '__main__':
    scratch = sys.argv[1] if len(sys.argv) > 1 else None
    for name, fn in PIECES.items():
        big = name in ('transfer', 'approach_bell', 'approach_brass')
        write(name, fn(), scratch, kbps=80 if big else 56, level=-24.0 if name.endswith('warn') else -20.0)
