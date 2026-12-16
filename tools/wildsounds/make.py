#!/usr/bin/env python3
# Builds assets/sounds/wild/*.mp3, the Open hill's real recorded wild sounds (Jack, round 2: the
# made-up ones "sound terrible and fake"), from free recordings on Freesound. Each is a short cut
# from one recording, trimmed, eased in and out so nothing clicks, and brought to one loudness.
# Needs ffmpeg and numpy. Run: python3 tools/wildsounds/make.py (downloads into /tmp/wildsounds).
import json, os, subprocess, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'sounds', 'wild')
TMP = '/tmp/wildsounds'
SRC = json.load(open(os.path.join(HERE, 'sources.json')))
RATE = 44100

def fetch(sid):
    s = SRC['recordings'][sid]
    wav = os.path.join(TMP, sid + '.wav')
    if not os.path.exists(wav):
        mp3 = os.path.join(TMP, sid + '.mp3')
        subprocess.run(['curl', '-s', '-L', '-m', '120', '-o', mp3, s['preview']], check=True)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(RATE), wav], check=True)
    w = wave.open(wav)
    return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768

def lowpass(x, cut):
    a = np.exp(-2 * np.pi * cut / RATE); y = np.zeros_like(x); v = 0.0
    for i in range(len(x)): v = (1 - a) * x[i] + a * v; y[i] = v
    return y

def highpass(x, cut):
    return x - lowpass(x, cut)

def cut(part):
    x = fetch(part['from'])[int(part['at'][0] * RATE):int(part['at'][1] * RATE)].copy()
    if part.get('high'): x = highpass(x, part['high'])
    if part.get('low'): x = lowpass(x, part['low'])
    n = len(x); fi = int(part.get('in', 0.01) * RATE); fo = int(part.get('out', 0.08) * RATE)
    x[:fi] *= np.linspace(0, 1, fi) ** 2; x[n - fo:] *= np.linspace(1, 0, fo) ** 2
    return x * part.get('gain', 1), int(part.get('delay', 0) * RATE)

os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
for name, s in SRC['sounds'].items():
    parts = [cut(p) for p in s['parts']]
    n = max(len(x) + d for x, d in parts); y = np.zeros(n)
    for x, d in parts: y[d:d + len(x)] += x
    # one loudness: the loud part of it (its top tenth, 50 ms at a time) to s['level'] RMS
    h = int(0.05 * RATE); e = np.array([np.sqrt(np.mean(y[k:k + h] ** 2)) for k in range(0, max(1, n - h), h)])
    loud = np.mean(np.sort(e)[-max(1, len(e) // 10):])
    y *= s.get('level', 0.2) / max(loud, 1e-6)
    peak = np.abs(y).max()
    if peak > 0.95: y *= 0.95 / peak
    tmp = os.path.join(TMP, name + '.wav')
    with wave.open(tmp, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((y * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], check=True)
    print(name, round(n / RATE, 2), 's')
