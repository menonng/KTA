#!/usr/bin/env python3
"""Generate the spoken lines in lines.json with Supertonic-3 (Korean) and write
web/public/audio/voice/<group>_<voice>_<n>.mp3 plus index.json. Usage:
  python3 tools/voice/gen.py <supertonic-cli>
The voices are machine-generated (OpenRAIL-M requires saying so: see CREDITS.md)."""
import json, os, subprocess, sys, tempfile
import numpy as np
root = os.path.dirname(os.path.abspath(__file__))
cli = sys.argv[1]
out = os.path.join(root, '..', '..', 'web', 'public', 'audio', 'voice')
os.makedirs(out, exist_ok=True)
lines = json.load(open(os.path.join(root, 'lines.json'), encoding='utf8'))
index = {}
with tempfile.TemporaryDirectory() as tmp:
    for group, val in lines.items():
        if group.startswith('_'):
            continue
        voices, texts = val
        index[group] = []
        for v in voices:
            for n, t in enumerate(texts):
                name = f'{group}_{v}_{n}'
                wav = os.path.join(tmp, name + '.wav')
                # shouted lines a little faster
                speed = '1.15' if t.endswith('!') else '1.05'
                subprocess.run([cli, 'tts', t, '-o', wav, '--voice', v, '--lang', 'ko', '--steps', '16', '--speed', speed], check=True, capture_output=True)
                # trim leading/trailing silence (envelope 40 dB under the peak, 60 ms margin),
                # then normalise; mono 64 kbps
                raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], check=True, capture_output=True).stdout
                x = np.frombuffer(raw, dtype=np.float32)
                env = np.convolve(np.abs(x), np.ones(441) / 441, 'same')
                on = np.nonzero(env > env.max() * 0.01)[0]
                a, b = max(0, on[0] - 2646), min(len(x), on[-1] + 2646)
                trimmed = os.path.join(tmp, name + '.f32')
                x[a:b].tofile(trimmed)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', trimmed, '-af',
                                'highpass=f=80,loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-b:a', '64k', os.path.join(out, name + '.mp3')], check=True)
                index[group].append(name)
                print(name, t)
json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
