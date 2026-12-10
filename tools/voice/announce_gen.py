#!/usr/bin/env python3
"""(Since 2026-12-10 only English is made here: Korean, Chinese and Japanese are read directly by
native models in announce_direct.py, see announce_voices.json "direct".)
Subway announcement voices: Korean, English, Chinese and Japanese fragments (the sentence list
in announce_lines.py) synthesised with Chatterbox Multilingual (Resemble AI, MIT; outputs carry its
inaudible Perth watermark). Writes web/public/audio/announce/<id>.mp3 and index.json (clip lengths
+ the table the game reads).

Each language has its own calm female voice. Its timbre comes from a short reference passage that
is itself synthetic (Supertonic-3; a library notice written for this, not an announcement), so no
real person's voice, and no real announcer's, is cloned. Chinese has no Supertonic voice: its
reference is a Supertonic voice reading Japanese. Every fragment is generated a few times and the
take whose speech recognition (faster-whisper, MIT) matches the script best is kept; rushed takes
are slowed to the real announcements' pace.

Everything that is a choice lives outside this file, so a run with other sentences, other
reference voices or another (e.g. fine-tuned) model is a matter of arguments:
  --lines   a Python file with clips() -> [(id, lang, text, tier)] and meta() (default announce_lines.py)
  --config  model, device, reference voices, generation values, pace (default announce_voices.json)
  --out     where the mp3s and index.json go (default web/public/audio/announce)
  --device  overrides the config's device: cpu, or cuda (also AMD GPUs under PyTorch ROCm)

Usage (venv with chatterbox-tts, faster-whisper, supertonic, pypinyin; ffmpeg on PATH):
  python3 tools/voice/announce_gen.py <supertonic-cli> [--tier N] [--lang ko,en] [--only id,id] [--force]
Fragments already on disk are skipped unless --force (regenerate all: --force --tier 3).
TORCH_THREADS limits CPU threads. --repace only slows down clips made before pacing existed.
"""
import argparse, difflib, importlib.util, json, os, re, subprocess, sys, tempfile, time
import numpy as np

root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, root)
from announce_stamp import stamp

ap = argparse.ArgumentParser()
ap.add_argument('cli', help='the supertonic command (makes the synthetic reference passages)')
ap.add_argument('--lines', default=os.path.join(root, 'announce_lines.py'))
ap.add_argument('--config', default=os.path.join(root, 'announce_voices.json'))
ap.add_argument('--out', default=os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce'))
ap.add_argument('--device', default=None)
ap.add_argument('--tier', type=int, default=1)
ap.add_argument('--lang', default='ko,en,zh,ja')
ap.add_argument('--only', default='')
ap.add_argument('--force', action='store_true')
ap.add_argument('--takes', type=int, default=None, help='overrides the config')
ap.add_argument('--repace', action='store_true', help='only slow down clips made before pacing existed, then stop')
args = ap.parse_args()

spec = importlib.util.spec_from_file_location('announce_lines', args.lines)
AL = importlib.util.module_from_spec(spec)
sys.path.insert(0, os.path.dirname(os.path.abspath(args.lines)))
spec.loader.exec_module(AL)
CFG = json.load(open(args.config, encoding='utf8'))
GEN = CFG['generate']
TAKES = args.takes or GEN.get('takes', 2)
DEVICE = args.device or CFG['model'].get('device', 'cpu')

out = args.out
os.makedirs(out, exist_ok=True)
idx_path = os.path.join(out, 'index.json')

import torch, torchaudio as ta
threads = int(os.environ.get('TORCH_THREADS', 0)) or max(1, os.cpu_count() or 1)
torch.set_num_threads(threads)
from faster_whisper import WhisperModel
import pykakasi
from pypinyin import lazy_pinyin


def load_model():
    """The TTS model named in the config. Another backend goes here (same generate() interface)."""
    m = CFG['model']
    if m['name'] == 'chatterbox-mtl':
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        return ChatterboxMultilingualTTS.from_local(m['dir'], DEVICE) if m.get('dir') else ChatterboxMultilingualTTS.from_pretrained(device=DEVICE)
    raise SystemExit(f"unknown model {m['name']}")


SINO = '영일이삼사오육칠팔구'


def speakable(lang, text):
    """Digits read out: Korean in Sino-Korean numerals (2호선 → 이호선)."""
    if lang == 'ko':
        text = text.replace('2터미널', ' 이 터미널')
        text = re.sub(r'\d', lambda m: SINO[int(m.group())], text)
        assert not re.search('[A-Za-z]', text), text
    return text


kks = pykakasi.kakasi()
NUMW = {str(i): w for i, w in enumerate(AL.NUM_EN)}


def norm(lang, s):
    if lang == 'ko':
        return re.sub(r'[^가-힣]', '', s)
    if lang == 'en':
        s = re.sub(r'\d', lambda m: ' ' + NUMW[m.group()] + ' ', s.lower())
        return re.sub(r'[^a-z]', '', s)
    if lang == 'zh':
        return ''.join(lazy_pinyin(re.sub(r'[^一-鿿]', '', s)))
    if lang == 'ja':
        return re.sub(r'[^ぁ-ゖー]', '', ''.join(p['hira'] for p in kks.convert(s)))
    return s


# Speaking rate (syllables or characters per second) and how to count them, for the length check.
def units(lang, s):
    if lang == 'ko':
        return len(re.findall('[가-힣]', s))
    if lang == 'en':
        return max(1, len(re.findall(r'[aeiouy]+', s.lower())))
    if lang == 'zh':
        return len(re.findall(r'[一-鿿]', s))
    return len(norm('ja', s))


RATE = {'ko': 4.2, 'en': 3.6, 'zh': 4.0, 'ja': 7.0}
# The pace of the real announcements: calm, about 4.4 syllables a second in Korean. The model
# rushes long sentences (up to 8 a second); those are slowed down (pitch kept), never by more
# than a quarter.
PACE = CFG['pace']


def tempo(lang, say, dur):
    rate = units(lang, say) / max(0.1, dur)
    return 1.0 if rate <= PACE[lang] * 1.04 else max(0.75, PACE[lang] / rate)


def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)


def load_index():
    try:
        return json.load(open(idx_path, encoding='utf8'))
    except (FileNotFoundError, ValueError):
        return {}


def save_index(clips, paced):
    index = {'clips': dict(sorted(clips.items())), 'paced': sorted(paced), **AL.meta()}
    json.dump(index, open(idx_path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    stamp(out)  # content stamps: a regenerated clip gets a new URL in the game


if args.repace:
    ix = load_index()
    clips, paced = ix.get('clips', {}), set(ix.get('paced', []))
    by = {c[0]: c for c in AL.clips()}
    with tempfile.TemporaryDirectory() as tmp:
        for cid, dur in list(clips.items()):
            if cid in paced or cid not in by:
                continue
            lang = by[cid][1]
            f = tempo(lang, speakable(lang, by[cid][2]), dur)
            if f < 1:
                src = os.path.join(out, cid + '.mp3')
                t = os.path.join(tmp, cid + '.wav')
                ffmpeg('-i', src, t)
                ffmpeg('-i', t, '-af', f'atempo={f:.3f},loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '48k', src)
                clips[cid] = round(dur / f, 3)
                print(f'{cid}: x{f:.2f} -> {clips[cid]} s', flush=True)
            paced.add(cid)
    save_index(clips, paced)
    sys.exit(0)

todo = [c for c in AL.clips() if c[3] <= args.tier and c[1] in args.lang.split(',')]
if args.only:
    want = set(args.only.split(','))
    todo = [c for c in AL.clips() if c[0] in want]
if not args.force:
    todo = [c for c in todo if not os.path.exists(os.path.join(out, c[0] + '.mp3'))]
# Most heard first: tier; the sentences every announcement uses; Line 2's stations; then Korean,
# English, Chinese, Japanese.
LINE2 = {k for k, _, _, _, _, l in getattr(AL, 'STATIONS', []) if 2 in l}
def prio(c):
    cid = c[0]
    generic = not re.search(r'_(arr|xarr|next|no|bound|pbound|arexbound|xfer)_', cid)
    line2 = any(f'_{k}' in cid for k in LINE2)
    return (c[3], 0 if generic else 1 if line2 else 2, 'kezj'.index(c[1][0]))
todo.sort(key=prio)
print(f'{len(todo)} fragments to make', flush=True)

model = load_model()
asr = WhisperModel(CFG['asr']['name'], device='cuda' if DEVICE == 'cuda' else 'cpu', compute_type=CFG['asr'].get('compute_type', 'int8'), cpu_threads=threads)

report_path = os.path.join(root, 'announce_report.tsv')

with tempfile.TemporaryDirectory() as tmp:
    conds = {}
    for lang in sorted({c[1] for c in todo}):
        r = CFG['refs'][lang]
        ref = os.path.join(tmp, f'ref_{lang}.wav')
        if r.get('wav'):
            ffmpeg('-i', r['wav'], '-ac', '1', ref)
        else:
            raw = ref + '.raw.wav'
            text = r.get('passage') or CFG['passages'][r['lang']]
            subprocess.run([args.cli, 'tts', text, '-o', raw, '--voice', r['supertonic'], '--lang', r['lang'], '--steps', '16', '--speed', str(r.get('speed', 0.95))], check=True, capture_output=True)
            ffmpeg('-i', raw, '-ac', '1', ref)
        model.prepare_conditionals(ref, exaggeration=GEN['exaggeration'])
        conds[lang] = model.conds
    for cid, lang, text, tier in todo:
        t0 = time.time()
        say = speakable(lang, text)
        model.conds = conds[lang]
        want = units(lang, text) / RATE[lang]
        best = None
        for take in range(TAKES):
            try:
                w = model.generate(say, language_id=lang, exaggeration=GEN['exaggeration'], cfg_weight=GEN['cfg_weight'], temperature=GEN['temperature'])
            except (IndexError, RuntimeError) as e:
                print('retake', cid, e, flush=True)
                continue
            wav = os.path.join(tmp, f'{cid}_{take}.wav')
            ta.save(wav, w, model.sr)
            segs, _ = asr.transcribe(wav, language=lang, beam_size=5)
            heard = ''.join(s.text for s in segs).strip()
            s = difflib.SequenceMatcher(None, norm(lang, say), norm(lang, heard)).ratio()
            dur = w.shape[-1] / model.sr
            # A take much longer than the words need has babble or a long hang in it.
            if dur > want * 2.2 + 0.6:
                s -= 0.3
            if not best or s > best[0]:
                best = (s, wav, heard)
            if s >= CFG['accept'].get(lang, 0.95):
                break
        assert best, f'{cid}: no take'
        s, wav, heard = best
        # Trim silence (envelope 40 dB under the peak, 40 ms margin), loudness-normalise, mono mp3.
        x, sr = ta.load(wav)
        x = x.mean(0).numpy()
        k = sr // 100
        env = np.convolve(np.abs(x), np.ones(k) / k, 'same')
        on = np.nonzero(env > env.max() * 0.01)[0]
        a, b = max(0, on[0] - sr // 25), min(len(x), on[-1] + sr // 25)
        cut = os.path.join(tmp, cid + '_cut.wav')
        ta.save(cut, torch.from_numpy(x[a:b].copy()).unsqueeze(0), sr)
        dst = os.path.join(out, cid + '.mp3')
        f = tempo(lang, say, (b - a) / sr)
        ffmpeg('-i', cut, '-af', f'highpass=f=80,atempo={f:.3f},loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '48k', dst)
        # Re-read the index first: another run (another language) may have added to it.
        ix = load_index()
        clipsIdx, paced = ix.get('clips', {}), set(ix.get('paced', []))
        clipsIdx[cid] = round((b - a) / sr / f, 3)
        paced.add(cid)
        save_index(clipsIdx, paced)
        line = f'{s:.2f}\t{cid}\t{text}\t{heard}\t{time.time() - t0:.0f}s'
        open(report_path, 'a', encoding='utf8').write(line + '\n')
        print(line, flush=True)
