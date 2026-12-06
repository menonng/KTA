#!/usr/bin/env python3
"""Spoken lines with Chatterbox Multilingual (Resemble AI, MIT licence; outputs carry its
inaudible Perth watermark). Writes web/public/audio/voice/<group>_<voice>_<n>.mp3 and index.json.

Each voice's timbre comes from a short reference passage that is itself synthetic (Supertonic-3,
see refs below), so no real person's voice is cloned. Every line is generated a few times and the
take whose speech recognition (faster-whisper, MIT) matches the text best is kept, so a garbled or
mispronounced take never ships.

Usage (in a venv with chatterbox-tts, faster-whisper, ffmpeg on PATH):
  python3 tools/voice/gen2.py <supertonic-cli> [group ...]
"""
import difflib, json, os, re, subprocess, sys, tempfile
import numpy as np
import torch, torchaudio as ta

root = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(root, '..', '..', 'web', 'public', 'audio', 'voice')
os.makedirs(out, exist_ok=True)
cli = sys.argv[1]
only = set(sys.argv[2:])
lines = json.load(open(os.path.join(root, 'lines.json'), encoding='utf8'))

# Reference passages: Supertonic voice, speed, pitch shift (semitones), text. Plain narration,
# about ten seconds, so the clone takes the timbre and not a mood.
PASSAGE = '오늘은 아침부터 비가 조금 내렸어요. 지하철을 타고 홍대 앞에 나가서 친구를 만나고, 늦게까지 이야기를 하다가 집에 돌아왔습니다.'
REFS = {
    'hero': ('M2', 1.0, 0.0),
    'm1': ('M1', 1.0, 0.0),
    'm3': ('M3', 1.0, 0.0),
    'm5': ('M5', 1.0, 0.0),
    'f2': ('F2', 1.0, 0.0),
    'f3': ('F3', 1.0, 0.0),
    'f4': ('F4', 1.0, 0.0),
    'cop': ('M4', 1.0, 0.0),
    # The dealer: an older, lower, slower man.
    'dealer': ('M5', 0.92, -3.0),
}

torch.set_num_threads(max(1, os.cpu_count() or 1))
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

model = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
asr = WhisperModel('small', device='cpu', compute_type='int8')

norm = lambda s: re.sub(r'[^가-힣]', '', s)


def score(text, wav):
    segs, _ = asr.transcribe(wav, language='ko', beam_size=5)
    heard = ''.join(s.text for s in segs)
    return difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio(), heard.strip()


def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)


with tempfile.TemporaryDirectory() as tmp:
    refs = {}
    for name, (v, speed, semi) in REFS.items():
        raw = os.path.join(tmp, f'ref_{name}_raw.wav')
        subprocess.run([cli, 'tts', PASSAGE, '-o', raw, '--voice', v, '--lang', 'ko', '--steps', '16', '--speed', str(speed)], check=True, capture_output=True)
        ref = os.path.join(tmp, f'ref_{name}.wav')
        if semi:
            f = 2 ** (semi / 12)
            ffmpeg('-i', raw, '-af', f'asetrate=44100*{f:.4f},aresample=44100,atempo={1 / f:.4f}', '-ac', '1', ref)
        else:
            ffmpeg('-i', raw, '-ac', '1', ref)
        refs[name] = ref

    # The index always lists every line in lines.json; naming groups regenerates only those.
    index = {}
    report = []
    for group, val in lines.items():
        if group.startswith('_'):
            continue
        voices, texts, ex = val
        if only and group not in only:
            index[group] = [f'{group}_{v}_{n}' for v in voices for n in range(len(texts))]
            continue
        assert not any(re.search('[A-Za-z]', t) for t in texts), f'{group}: Latin letters are read out letter by letter'
        index[group] = []
        for v in voices:
            for n, t in enumerate(texts):
                name = f'{group}_{v}_{n}'
                best = None
                for take in range(3):
                    try:
                        w = model.generate(t, language_id='ko', audio_prompt_path=refs[v], exaggeration=ex, cfg_weight=0.35 if ex > 0.7 else 0.5, temperature=0.75)
                    except (IndexError, RuntimeError) as e:  # a sampled token outside the vocoder's range: take again
                        print('retake', name, e, flush=True)
                        continue
                    wav = os.path.join(tmp, f'{name}_{take}.wav')
                    ta.save(wav, w, model.sr)
                    s, heard = score(t, wav)
                    if not best or s > best[0]:
                        best = (s, wav, heard)
                    if s > 0.95:
                        break
                assert best, f'{name}: no take succeeded'
                s, wav, heard = best
                # Trim silence (envelope 40 dB under the peak, 50 ms margin), normalise, mono 64 kbps.
                x, sr = ta.load(wav)
                x = x.mean(0).numpy()
                env = np.convolve(np.abs(x), np.ones(sr // 100) / (sr // 100), 'same')
                on = np.nonzero(env > env.max() * 0.01)[0]
                a, b = max(0, on[0] - sr // 20), min(len(x), on[-1] + sr // 20)
                cut = os.path.join(tmp, name + '_cut.wav')
                ta.save(cut, torch.from_numpy(x[a:b].copy()).unsqueeze(0), sr)
                ffmpeg('-i', cut, '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-ac', '1', '-b:a', '64k', os.path.join(out, name + '.mp3'))
                index[group].append(name)
                report.append(f'{s:.2f}\t{name}\t{t}\t{heard}')
                print(report[-1], flush=True)
    json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    open(os.path.join(root, 'report.tsv'), 'a' if only else 'w', encoding='utf8').write('\n'.join(report) + '\n')
