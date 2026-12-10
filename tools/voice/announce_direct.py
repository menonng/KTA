#!/usr/bin/env python3
"""Subway announcement fragments read directly by a text-to-speech model that is native to the
language (no voice cloning, no reference clip): replaces the Chatterbox Multilingual output of
announce_gen.py, whose accent and rhythm came from a reference voice that was not native to the
language (Supertonic voices reading a library notice; Chinese even from a Japanese reading).

Engines (chosen per language in announce_voices.json "direct"):
  supertonic  Supertonic-3 (Supertone Inc., model BigScience Open RAIL-M, package MIT), a stock
              synthetic voice: ko, ja, en (no Mandarin in Supertonic-3)
  melo        MeloTTS (MyShell.ai, MIT), the model's single stock voice of that language: KR, JP
  sherpa      a sherpa-onnx packaged model (k2-fsa, Apache-2.0): Kokoro-82M-v1.1-zh (hexgrad,
              Apache-2.0; stock voice by speaker id) or MeloTTS zh_en (MIT)
No real person's voice and no real announcement is used as input.

Pace: the real announcements' pace (announce_voices.json "pace") is reached through the model's
own duration control (a second reading at a corrected speed), not by time-stretching the audio
afterwards; a residual stretch is allowed only within a few percent and recorded.
Takes: each fragment is read `takes` times (the models sample their durations and noise); the take
whose speech recognition (faster-whisper) matches the script best wins (Chinese: pinyin with
tones), ties broken by how surely Whisper hears the intended language.
Trimming, loudness, mp3 format and index.json are those of announce_gen.py; clip stamps are
refreshed (announce_stamp.py) so a regenerated clip gets a new URL in the game.

Usage (venv with faster-whisper, numpy, soundfile, pypinyin, pykakasi and the engine's packages;
ffmpeg on PATH; see the "direct" block of announce_voices.json for the model folders):
  python3 tools/voice/announce_direct.py --lang zh,ja [--tier 2] [--only id,id] [--out DIR]
OMP_NUM_THREADS / --threads limit CPU threads (default 2).
"""
import argparse, difflib, importlib.util, json, os, re, subprocess, sys, tempfile, time
import numpy as np
import soundfile as sf

root = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--lines', default=os.path.join(root, 'announce_lines.py'))
ap.add_argument('--config', default=os.path.join(root, 'announce_voices.json'))
ap.add_argument('--out', default=os.path.join(root, '..', '..', 'web', 'public', 'audio', 'announce'))
ap.add_argument('--lang', default='ko,zh,ja')
ap.add_argument('--tier', type=int, default=1)
ap.add_argument('--only', default='')
ap.add_argument('--takes', type=int, default=None, help='overrides the config (retakes of low-scoring names)')
ap.add_argument('--threads', type=int, default=int(os.environ.get('OMP_NUM_THREADS', 2)))
ap.add_argument('--report', default=None, help='default: tools/voice/announce_report_direct.tsv (appended)')
args = ap.parse_args()
os.environ['OMP_NUM_THREADS'] = str(args.threads)

spec = importlib.util.spec_from_file_location('announce_lines', args.lines)
AL = importlib.util.module_from_spec(spec)
sys.path.insert(0, os.path.dirname(os.path.abspath(args.lines)))
spec.loader.exec_module(AL)
sys.path.insert(0, root)
from announce_stamp import stamp

CFG = json.load(open(args.config, encoding='utf8'))
DIRECT, PACE = CFG['direct'], CFG['pace']

import pykakasi
from pypinyin import lazy_pinyin, Style
from faster_whisper import WhisperModel

kks = pykakasi.kakasi()
SINO = '영일이삼사오육칠팔구'


def speakable(lang, text):
    if lang == 'ko':
        text = text.replace('2터미널', ' 이 터미널')
        text = re.sub(r'\d', lambda m: SINO[int(m.group())], text)
        assert not re.search('[A-Za-z]', text), text
    return text


JA_NUM = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']


def toks(lang, s):
    """Units compared with the script. Whisper writes some names as digits (ヨンサン → 4 3, 6호선):
    digits are read back (Sino-Korean, Japanese) before comparing."""
    if lang == 'ko':
        s = re.sub(r'\d', lambda m: SINO[int(m.group())], s)
        return list(re.sub(r'[^가-힣]', '', s))
    if lang == 'zh':
        return lazy_pinyin(re.sub(r'[^一-鿿]', '', s), style=Style.TONE3, neutral_tone_with_five=True)
    if lang == 'ja':
        s = re.sub(r'\d', lambda m: JA_NUM[int(m.group())], s)
        return list(re.sub(r'[^ぁ-ゖ]', '', ''.join(p['hira'] for p in kks.convert(s))))
    return re.sub(r"[^a-z' ]", ' ', s.lower()).split()


def units(lang, s):
    """Syllables (ko), characters (zh), kana (ja) or vowel groups (en): as in announce_gen.py."""
    if lang == 'ko':
        return len(re.findall('[가-힣]', s))
    if lang == 'zh':
        return len(re.findall(r'[一-鿿]', s))
    if lang == 'ja':
        return len(re.sub(r'[^ぁ-ゖー]', '', ''.join(p['hira'] for p in kks.convert(s))))
    return max(1, len(re.findall(r'[aeiouy]+', s.lower())))


def path(p):
    """Model folders in the config may use $KTA_TTS_MODELS (default ~/.cache/kta-tts) and ~."""
    os.environ.setdefault('KTA_TTS_MODELS', os.path.expanduser('~/.cache/kta-tts'))
    return os.path.expanduser(os.path.expandvars(p))


# ------------------------------------------------------------------ engines: read(text, speed) -> (float32 mono, sr)

def engine(lang, c):
    kind = c['engine']
    if kind == 'supertonic':
        from supertonic import TTS
        tts = TTS(intra_op_num_threads=args.threads, inter_op_num_threads=1)
        style = tts.get_voice_style(voice_name=c['voice'])

        def read(text, speed):
            w, _ = tts.synthesize(text, voice_style=style, lang=c.get('lang', lang), speed=speed, total_steps=c.get('steps', 20))
            return np.asarray(w, np.float32).reshape(-1), tts.sample_rate
        return read
    if kind == 'sherpa':
        import sherpa_onnx
        d = path(c['dir'])
        j = lambda f: os.path.join(d, f)
        if c['model'] == 'kokoro':
            mc = sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=j('model.onnx'), voices=j('voices.bin'), tokens=j('tokens.txt'), data_dir=j('espeak-ng-data'),
                dict_dir=j('dict'), lexicon=j('lexicon-us-en.txt') + ',' + j('lexicon-zh.txt')), num_threads=args.threads)
            fst = 'date-zh.fst,phone-zh.fst,number-zh.fst'
        else:
            mc = sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=j('model.onnx'), lexicon=j('lexicon.txt'), tokens=j('tokens.txt'), dict_dir=j('dict')), num_threads=args.threads)
            fst = 'date.fst,phone.fst,number.fst,new_heteronym.fst'
        tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=mc, rule_fsts=','.join(j(f) for f in fst.split(',')), max_num_sentences=1))

        def read(text, speed):
            a = tts.generate(text, sid=c.get('sid', 0), speed=speed)
            return np.asarray(a.samples, np.float32), a.sample_rate
        return read
    if kind == 'melo':
        import types, torch
        torch.set_num_threads(args.threads)
        sys.path.insert(0, path(c['src']))
        # Only the frontend of this language: the others fetch tokenizers at import.
        for m in ('english', 'french', 'spanish', 'chinese', 'chinese_mix', 'english_bert', 'french_bert', 'spanish_bert', 'chinese_bert'):
            stub = types.ModuleType('melo.text.' + m)
            stub.get_bert_feature = None
            sys.modules['melo.text.' + m] = stub
        import melo.api as api
        ck = path(c['ckpt'])
        api.load_or_download_config = lambda locale: api.utils.get_hparams_from_file(os.path.join(ck, 'config.json'))
        api.load_or_download_model = lambda locale, device: torch.load(os.path.join(ck, 'checkpoint.pth'), map_location=device)
        tts = api.TTS(language=c['language'], device='cpu')
        spk = list(tts.hps.data.spk2id.values())[0]
        g = c.get('sampling', {})

        def read(text, speed):
            with tempfile.NamedTemporaryFile(suffix='.wav') as f:
                tts.tts_to_file(text, spk, f.name, speed=speed, quiet=True, sdp_ratio=g.get('sdp_ratio', 0.2),
                                noise_scale=g.get('noise_scale', 0.6), noise_scale_w=g.get('noise_scale_w', 0.8))
                x, sr = sf.read(f.name, dtype='float32')
            return (x.mean(1) if x.ndim > 1 else x), sr
        return read
    raise SystemExit(f'unknown engine {kind}')


def trim(x, sr):
    """Silence trim of announce_gen.py: envelope 40 dB under the peak, 40 ms margin."""
    k = sr // 100
    env = np.convolve(np.abs(x), np.ones(k) / k, 'same')
    on = np.nonzero(env > env.max() * 0.01)[0]
    return x[max(0, on[0] - sr // 25):min(len(x), on[-1] + sr // 25)]


def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)


def load_index(p):
    try:
        return json.load(open(p, encoding='utf8'))
    except (FileNotFoundError, ValueError):
        return {}


out = args.out
os.makedirs(out, exist_ok=True)
idx_path = os.path.join(out, 'index.json')
langs = args.lang.split(',')
todo = [c for c in AL.clips() if c[1] in langs and c[3] <= args.tier]
if args.only:
    want = set(args.only.split(','))
    todo = [c for c in AL.clips() if c[0] in want]
print(f'{len(todo)} fragments', flush=True)
asr = WhisperModel(CFG['asr']['name'], device='cpu', compute_type=CFG['asr'].get('compute_type', 'int8'), cpu_threads=args.threads)
report = open(args.report or os.path.join(root, 'announce_report_direct.tsv'), 'a', encoding='utf8')
engines = {}

with tempfile.TemporaryDirectory() as tmp:
    for cid, lang, text, tier in todo:
        t0 = time.time()
        c = DIRECT[lang]
        if lang not in engines:
            engines[lang] = engine(lang, c)
        read = engines[lang]
        say = speakable(lang, text)
        n = units(lang, say)
        best = None
        for take in range(args.takes or c.get('takes', 3)):
            speed = c.get('speed', 1.0)
            x, sr = read(say, speed)
            x = trim(x, sr)
            rate = n / (len(x) / sr)
            # Reach the pace through the model's own durations (one corrected reading).
            if abs(rate / PACE[lang] - 1) > 0.07:
                speed = float(np.clip(speed * PACE[lang] / rate, 0.75, 1.3))
                x, sr = read(say, speed)
                x = trim(x, sr)
                rate = n / (len(x) / sr)
            wav = os.path.join(tmp, f'{cid}_{take}.wav')
            sf.write(wav, x, sr)
            segs, info = asr.transcribe(wav, beam_size=5, condition_on_previous_text=False)
            heard = ''.join(s.text for s in segs).strip()
            p = dict(info.all_language_probs).get(lang, 0.0)
            if info.language != lang:
                segs, _ = asr.transcribe(wav, language=lang, beam_size=5, condition_on_previous_text=False)
                heard = ''.join(s.text for s in segs).strip()
            s = difflib.SequenceMatcher(None, toks(lang, say), toks(lang, heard)).ratio()
            key = (round(s, 2), p)
            if not best or key > best[0]:
                best = (key, wav, heard, rate, speed, p)
            if s >= CFG['accept'].get(lang, 0.95) and p >= 0.95:
                break
        (s, _), wav, heard, rate, speed, p = best
        x, sr = sf.read(wav, dtype='float32')
        # Residual pace: at most 6 % either way, by time-stretch (pitch kept; atempo > 1 speeds up).
        f = float(np.clip(PACE[lang] / rate, 0.94, 1.06)) if abs(rate / PACE[lang] - 1) > 0.03 else 1.0
        ffmpeg('-i', wav, '-af', f'highpass=f=80,atempo={f:.3f},loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '48k', os.path.join(out, cid + '.mp3'))
        ix = load_index(idx_path)
        clips, paced = ix.get('clips', {}), set(ix.get('paced', []))
        clips[cid] = round(len(x) / sr / f, 3)
        paced.add(cid)
        json.dump({**ix, 'clips': dict(sorted(clips.items())), 'paced': sorted(paced), **AL.meta()}, open(idx_path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        stamp(out)
        line = f'{s:.2f}\t{cid}\t{text}\t{heard}\tp({lang})={p:.3f}\t{rate:.1f}/s speed {speed:.2f} x{f:.2f}\t{c["engine"]}\t{time.time() - t0:.0f}s'
        report.write(line + '\n')
        report.flush()
        print(line, flush=True)
