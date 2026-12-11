"""Narrates a lesson video script with Kokoro, one scene at a time.

    python video/tools/narrate.py ds28            (uses video/.venv-tts)

Reads  video/lessons/<id>/scenes.json   {voice, speed, pause_after_s, scenes: [{id, text, ...}]}
Writes video/lessons/<id>/audio/<scene>.wav, audio/narration.wav (all scenes joined) and timings.json
(start and duration of every scene in the joined file, in seconds). A scene whose text, voice and speed did not
change is not narrated again, so editing one scene costs one scene.
"""
import hashlib, json, os, re, sys, time
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

lesson = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lessons', lesson)
cfg = json.load(open(os.path.join(root, 'scenes.json'), encoding='utf-8'))
adir = os.path.join(root, 'audio'); os.makedirs(adir, exist_ok=True)
home = os.path.expanduser('~')
k = Kokoro(os.path.join(home, '.cache', 'hyperframes', 'tts', 'models', 'kokoro-v1.0.onnx'),
           os.path.join(home, '.cache', 'hyperframes', 'tts', 'voices', 'voices-v1.0.bin'))
voice, speed, pause = cfg['voice'], float(cfg['speed']), float(cfg.get('pause_after_s', 0.7))
SR = 24000
GAP = 0.28  # seconds of silence between sentence groups inside a scene

def groups(text, target=22):
    sents = re.split(r'(?<=[.!?:])\s+', text.strip())
    out, cur = [], ''
    for s in sents:
        cur = (cur + ' ' + s).strip()
        if len(cur.split()) >= target:
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return out

cache_file = os.path.join(adir, 'cache.json')
cache = json.load(open(cache_file)) if os.path.exists(cache_file) else {}
pieces, timings, t = [], [], 0.0
for sc in cfg['scenes']:
    h = hashlib.sha1(f"{voice}|{speed}|{GAP}|{sc['text']}".encode()).hexdigest()
    path = os.path.join(adir, sc['id'] + '.wav')
    if cache.get(sc['id']) != h or not os.path.exists(path):
        t0 = time.time(); parts = []
        for g in groups(sc['text']):
            lang = 'en-us'
            samples, sr = k.create(g, voice=voice, speed=speed, lang=lang)
            assert sr == SR
            parts += [samples.astype(np.float32), np.zeros(int(GAP * SR), dtype=np.float32)]
        audio = np.concatenate(parts[:-1])
        sf.write(path, audio, SR)
        cache[sc['id']] = h
        json.dump(cache, open(cache_file, 'w'))
        print(f"{sc['id']}: narrated {len(audio)/SR:.1f}s in {time.time()-t0:.0f}s", flush=True)
    else:
        print(f"{sc['id']}: cached", flush=True)
    audio, sr = sf.read(path, dtype='float32')
    padded = np.concatenate([audio, np.zeros(int(pause * SR), dtype=np.float32)])
    timings.append({'id': sc['id'], 'start': round(t, 3), 'speech': round(len(audio) / SR, 3), 'duration': round(len(padded) / SR, 3)})
    pieces.append(padded); t += len(padded) / SR
sf.write(os.path.join(adir, 'narration.wav'), np.concatenate(pieces), SR)
json.dump({'lesson': lesson, 'voice': voice, 'speed': speed, 'total': round(t, 3), 'scenes': timings}, open(os.path.join(root, 'timings.json'), 'w'), indent=1)
print(f'total {t:.1f}s ({t/60:.1f} min), {len(timings)} scenes')
