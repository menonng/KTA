#!/usr/bin/env python3
"""(Superseded 2026-12-10 by announce_direct.py: MeloTTS reads Korean; kept as the record of the
12-09 clips.) Korean subway announcement fragments spoken directly by Supertonic-3 (Supertone Inc.; a Korean
text-to-speech model, so Korean is read with native rhythm and intonation). The first set went
through Chatterbox Multilingual with a Supertonic reference voice; its English was fine but its
Korean had a foreign cadence. Only the Korean clips are replaced; the sentence list
(announce_lines.py), the trimming, pacing, loudness and index are those of announce_gen.py.

The voice is one of the model's stock synthetic voices: no real person and no real announcer is
cloned. Each fragment is checked with speech recognition (faster-whisper) and retaken at another
step count if it reads wrong.

Usage (venv with supertonic, faster-whisper, numpy, soundfile; ffmpeg on PATH):
  python3 tools/voice/announce_ko_direct.py <supertonic-cli> [--out DIR] [--voice F4] [--speed 0.74] [--only id,id]
"""
import argparse, difflib, importlib.util, json, os, re, subprocess, sys, tempfile, time
import numpy as np
import soundfile as sf

root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, root)
from announce_stamp import stamp
ap = argparse.ArgumentParser()
ap.add_argument('cli')
ap.add_argument('--lines', default=os.path.join(root, 'announce_lines.py'))
ap.add_argument('--out', default=os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce'))
ap.add_argument('--voice', default='F4')
ap.add_argument('--speed', type=float, default=0.74)
ap.add_argument('--only', default='')
ap.add_argument('--tier', type=int, default=3)
args = ap.parse_args()

spec = importlib.util.spec_from_file_location('announce_lines', args.lines)
AL = importlib.util.module_from_spec(spec)
sys.path.insert(0, os.path.dirname(os.path.abspath(args.lines)))
spec.loader.exec_module(AL)

SINO = '영일이삼사오육칠팔구'
PACE = 4.4  # syllables a second: the calm pace of the real announcements


def speakable(text):
    text = text.replace('2터미널', ' 이 터미널')
    text = re.sub(r'\d', lambda m: SINO[int(m.group())], text)
    assert not re.search('[A-Za-z]', text), text
    return text


def norm(s):
    return re.sub(r'[^가-힣]', '', s)


def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)


from faster_whisper import WhisperModel
asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('TORCH_THREADS', 4)))

out = args.out
os.makedirs(out, exist_ok=True)
idx_path = os.path.join(out, 'index.json')
todo = [c for c in AL.clips() if c[1] == 'ko' and c[3] <= args.tier]
if args.only:
    want = set(args.only.split(','))
    todo = [c for c in todo if c[0] in want]
print(f'{len(todo)} Korean fragments', flush=True)
report = open(os.path.join(out, 'ko_direct_report.tsv') if out != os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce') else os.path.join(root, 'announce_report_ko_direct.tsv'), 'w', encoding='utf8')
with tempfile.TemporaryDirectory() as tmp:
    for cid, lang, text, tier in todo:
        t0 = time.time()
        say = speakable(text)
        best = None
        for steps in (20, 14, 28):
            wav = os.path.join(tmp, f'{cid}_{steps}.wav')
            subprocess.run([args.cli, 'tts', say, '-o', wav, '--voice', args.voice, '--lang', 'ko', '--steps', str(steps), '--speed', str(args.speed)], check=True, capture_output=True)
            segs, _ = asr.transcribe(wav, language='ko', beam_size=5)
            heard = ''.join(s.text for s in segs).strip()
            s = difflib.SequenceMatcher(None, norm(say), norm(heard)).ratio()
            if not best or s > best[0]:
                best = (s, wav, heard)
            if s >= 0.93:
                break
        s, wav, heard = best
        x, sr = sf.read(wav, dtype='float32')
        if x.ndim > 1:
            x = x.mean(1)
        k = sr // 100
        env = np.convolve(np.abs(x), np.ones(k) / k, 'same')
        on = np.nonzero(env > env.max() * 0.01)[0]
        a, b = max(0, on[0] - sr // 25), min(len(x), on[-1] + sr // 25)
        cut = os.path.join(tmp, cid + '_cut.wav')
        sf.write(cut, x[a:b], sr)
        dur = (b - a) / sr
        rate = len(norm(say)) / max(0.1, dur)
        f = 1.0 if rate <= PACE * 1.04 else max(0.75, PACE / rate)
        ffmpeg('-i', cut, '-af', f'highpass=f=80,atempo={f:.3f},loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '48k', os.path.join(out, cid + '.mp3'))
        try:
            ix = json.load(open(idx_path, encoding='utf8'))
        except (FileNotFoundError, ValueError):
            ix = {}
        clips, paced = ix.get('clips', {}), set(ix.get('paced', []))
        clips[cid] = round(dur / f, 3)
        paced.add(cid)
        json.dump({'clips': dict(sorted(clips.items())), 'paced': sorted(paced), **AL.meta()}, open(idx_path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        stamp(out)
        line = f'{s:.2f}\t{cid}\t{text}\t{heard}\t{rate:.1f}/s x{f:.2f}\t{time.time() - t0:.0f}s'
        report.write(line + '\n')
        report.flush()
        print(line, flush=True)
