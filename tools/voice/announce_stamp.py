#!/usr/bin/env python3
"""Content stamps for the announcement clips: writes "v": {clip id: first 8 hex of its SHA-1}
into web/public/audio/announce/index.json for every mp3 in the folder (voices and music).

The game fetches each clip as <id>.mp3?v=<stamp> (web/src/audio/announce.ts), so a clip that is
regenerated under the same name gets a new URL and no browser or proxy can hand back the old
sound. The index itself is small and revalidated on every visit (Cloudflare Pages default), so
nothing loads sooner or later than before.

The generators (announce_gen.py, announce_direct.py, announce_ko_direct.py) call stamp() after
each write; run it by hand after editing clips any other way:
  python3 tools/voice/announce_stamp.py [web/public/audio/announce]
"""
import hashlib, json, os, sys


def stamp(out):
    idx_path = os.path.join(out, 'index.json')
    ix = json.load(open(idx_path, encoding='utf8'))
    v = {}
    for f in sorted(os.listdir(out)):
        if f.endswith('.mp3'):
            v[f[:-4]] = hashlib.sha1(open(os.path.join(out, f), 'rb').read()).hexdigest()[:8]
    ix['v'] = v
    json.dump(ix, open(idx_path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return len(v)


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', '..', 'web', 'public', 'audio', 'announce')
    print(stamp(out), 'clips stamped')
