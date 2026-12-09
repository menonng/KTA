#!/usr/bin/env python3
"""Subway announcement voices: Korean, English, Chinese and Japanese fragments (announce_lines.py)
synthesised with Chatterbox Multilingual (Resemble AI, MIT; outputs carry its inaudible Perth
watermark). Writes web/public/audio/announce/<id>.mp3 and index.json (clip lengths + the table the
game reads).

Each language has its own calm female voice. Its timbre comes from a short reference passage that
is itself synthetic (Supertonic-3; a library notice written for this, not an announcement), so no
real person's voice, and no real announcer's, is cloned. Chinese has no Supertonic voice: its
reference is a Supertonic voice reading Japanese. Every fragment is generated up to four times and
the take whose speech recognition (faster-whisper, MIT) matches the script best is kept.

Usage (venv with chatterbox-tts, faster-whisper, supertonic, pypinyin; ffmpeg on PATH):
  python3 tools/voice/announce_gen.py <supertonic-cli> [--tier N] [--lang ko,en] [--only id,id] [--force]
Fragments already on disk are skipped unless --force. TORCH_THREADS limits CPU threads.
"""
import argparse, difflib, json, os, re, subprocess, sys, tempfile, time
import numpy as np

root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, root)
import announce_lines as AL

ap = argparse.ArgumentParser()
ap.add_argument('cli')
ap.add_argument('--tier', type=int, default=1)
ap.add_argument('--lang', default='ko,en,zh,ja')
ap.add_argument('--only', default='')
ap.add_argument('--force', action='store_true')
ap.add_argument('--takes', type=int, default=4)
ap.add_argument('--repace', action='store_true', help='only slow down clips made before pacing existed, then stop')
args = ap.parse_args()

out = os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce')
os.makedirs(out, exist_ok=True)
idx_path = os.path.join(out, 'index.json')

import torch, torchaudio as ta
threads = int(os.environ.get('TORCH_THREADS', 0)) or max(1, os.cpu_count() or 1)
torch.set_num_threads(threads)
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
import pykakasi
from pypinyin import lazy_pinyin

# Reference passages (synthetic): Supertonic voice and language per announcement language.
PASSAGE = {
    'ko': '오늘도 시립 도서관을 찾아 주셔서 감사합니다. 열람실은 저녁 아홉 시까지 이용하실 수 있으며, 반납하실 책은 안내 데스크 옆 반납함에 넣어 주시기 바랍니다.',
    'en': 'Thank you for visiting the city library today. The reading room is open until nine in the evening, and returned books can be placed in the box next to the information desk.',
    'ja': '本日も市立図書館をご利用いただき、ありがとうございます。閲覧室は午後九時までご利用いただけます。返却の本は、案内カウンター横の返却ボックスへお入れください。',
}
# language: (Supertonic voice, passage language). F4: steady and bright; F1: clear; F2: light.
REFS = {'ko': ('F4', 'ko'), 'en': ('F1', 'en'), 'ja': ('F2', 'ja'), 'zh': ('F3', 'ja')}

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
PACE = {'ko': 4.4, 'en': 3.4, 'zh': 4.2, 'ja': 7.5}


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
LINE2 = {k for k, _, _, _, _, l in AL.STATIONS if 2 in l}
def prio(c):
    cid = c[0]
    generic = not re.search(r'_(arr|xarr|next|no|bound|pbound|arexbound|xfer)_', cid)
    line2 = any(f'_{k}' in cid for k in LINE2)
    return (c[3], 0 if generic else 1 if line2 else 2, 'kezj'.index(c[1][0]))
todo.sort(key=prio)
print(f'{len(todo)} fragments to make', flush=True)

model = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=threads)

report_path = os.path.join(root, 'announce_report.tsv')

with tempfile.TemporaryDirectory() as tmp:
    conds = {}
    for lang in sorted({c[1] for c in todo}):
        v, plang = REFS[lang]
        ref = os.path.join(tmp, f'ref_{lang}.wav')
        raw = ref + '.raw.wav'
        subprocess.run([args.cli, 'tts', PASSAGE[plang], '-o', raw, '--voice', v, '--lang', plang, '--steps', '16', '--speed', '0.95'], check=True, capture_output=True)
        ffmpeg('-i', raw, '-ac', '1', ref)
        model.prepare_conditionals(ref, exaggeration=0.35)
        conds[lang] = model.conds
    for cid, lang, text, tier in todo:
        t0 = time.time()
        say = speakable(lang, text)
        model.conds = conds[lang]
        want = units(lang, text) / RATE[lang]
        best = None
        for take in range(args.takes):
            try:
                w = model.generate(say, language_id=lang, exaggeration=0.35, cfg_weight=0.5, temperature=0.7)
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
            if s >= {'en': 0.9, 'ko': 0.93}.get(lang, 0.95):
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
