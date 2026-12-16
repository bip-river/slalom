import sys, glob, os, numpy as np, librosa
maj=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); mn=np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
N=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
def key(c):
    best=[]
    for i in range(12):
        best.append((np.corrcoef(c,np.roll(maj,i))[0,1],N[i]+' major'))
        best.append((np.corrcoef(c,np.roll(mn,i))[0,1],N[i]+' minor'))
    best.sort(reverse=True); return best[:2]
for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    y,sr=librosa.load(f,sr=22050,mono=True)
    d=len(y)/sr
    yh=librosa.effects.harmonic(y)
    c=librosa.feature.chroma_cqt(y=yh,sr=sr).mean(1)
    oenv=librosa.onset.onset_strength(y=y,sr=sr)
    t=librosa.feature.tempo(onset_envelope=oenv,sr=sr,aggregate=None)
    tg=librosa.feature.tempo(onset_envelope=oenv,sr=sr)[0]
    rms=librosa.feature.rms(y=y)[0]; db=20*np.log10(rms+1e-9)
    tail=db[-int(3*sr/512):].mean()
    k=key(c)
    print(f"{os.path.basename(f)[9:]:32s} {d:6.1f}s key {k[0][1]} ({k[0][0]:.2f}; next {k[1][1]} {k[1][0]:.2f}) tempo {tg:.1f} (p10-90 {np.percentile(t,10):.0f}-{np.percentile(t,90):.0f}) last3s {tail:.0f} dB")
