# The sounds for REAL (2026-12-18, Jack: "go with your read"): the wind rushing past at speed (E1)
# and the finish area's people (B2). Cut from Freesound previews (CC0 only, sources in real.json)
# into assets/sounds/sfx/<name>.mp3 (mono, 96k). Expects the previews as raw/<id>.wav (44.1 kHz mono).
# All stay low and dull (no bright top end: EASE in js/core/sfx.js), and the game plays them soft.
import numpy as np, soundfile as sf, json, os, subprocess
from scipy.signal import butter, sosfiltfilt
R = 44100
def load(i): x, sr = sf.read(f'raw/{i}.wav'); return x.astype(np.float64)
def band(x, lo, hi): return sosfiltfilt(butter(4, [lo, hi], 'bandpass', fs=R, output='sos'), x)
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def peakrms(x, w=0.05):
    n = int(w * R); return max(rms(x[i:i + n]) for i in range(0, max(1, len(x) - n), n // 2))
def loopify(x, xf=0.25):
    n = int(xf * R); body = x[:-n].copy(); tail = x[-n:]
    t = np.linspace(0, np.pi / 2, n); body[:n] = body[:n] * np.sin(t) + tail * np.cos(t)
    return body
def fade(x, a, b):
    x = x.copy(); na = int(R * a); nb = int(R * b)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb) ** 2
    return x
# name: (source, start s, length s, band lo-hi Hz, loop (crossfade s) or fades (in, out), level dB (rms for loops, peak rms for one-shots))
CUTS = {
    # E1: air over a microphone, steady: the rush past her ears (the rumble under 250 Hz is gone, a phone can't play it)
    'rush':    ('20108', 2.0, 8.5, (250, 5000), 0.5, -24),
    # B2: a crowd at the finish egging the racer on (a bed under the rest), cowbells shaken, a cheer as she crosses, an "ohh" when she falls near the end
    'crowd':   ('486215', 3.0, 10.5, (180, 6000), 0.5, -27),
    'cowbell': ('673973', 1.0, 6.8, (300, 6000), 0.3, -27),
    'cheer':   ('675102', 23.9, 3.4, (180, 6500), (0.02, 1.2), -23),
    'ohh':     ('264499', 5.75, 2.1, (150, 5000), (0.05, 0.8), -24),
}
meta = {}
os.makedirs('real', exist_ok=True)
for name, (i, t, ln, (lo, hi), lp, db) in CUTS.items():
    x = band(load(i), lo, hi); a = int(t * R); seg = x[a:a + int(ln * R)]
    if isinstance(lp, tuple): seg = fade(seg, *lp); seg *= 10 ** (db / 20) / peakrms(seg)
    else: seg = loopify(seg, lp); seg *= 10 ** (db / 20) / rms(seg)
    seg *= min(1, 0.89 / np.abs(seg).max())
    sf.write(f'real/{name}.wav', seg, R)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'real/{name}.wav', '-ac', '1', '-b:a', '96k', f'../../assets/sounds/sfx/{name}.mp3'])
    meta[name] = dict(id=i, start=t, dur=round(len(seg) / R, 2), loop=not isinstance(lp, tuple))
json.dump(meta, open('real/meta.json', 'w'), indent=1)
print({n: os.path.getsize(f'../../assets/sounds/sfx/{n}.mp3') // 1024 for n in CUTS}, 'KB')
