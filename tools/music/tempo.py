import sys,json,numpy as np,librosa,soundfile as sf
d=json.load(open('out/loops.json'))
for k,v in d.items():
    y,sr=librosa.load(f'out/{k}.wav',sr=22050,mono=True)
    a,b=int(v['loopStart']*sr),int(v['loopEnd']*sr)
    seg=y[a:b]; hop=64
    o=librosa.onset.onset_strength(y=seg,sr=sr,hop_length=hop); o=o-o.mean()
    bpm0=v['bpm']; res=[]
    for cand in np.arange(bpm0*0.96,bpm0*1.04,0.02):
        lag=16*60/cand*sr/hop   # 4 bars
        i=int(lag); f=lag-i
        if i+1>=len(o): continue
        c=(1-f)*np.dot(o[:-i],o[i:])/len(o[i:])+f*np.dot(o[:-i-1],o[i+1:])/len(o[i+1:])
        res.append((c,cand))
    c,best=max(res)
    beats=v['len']*best/60
    print(f"{k:12s} bpm(beats) {bpm0:7.2f}  fine {best:7.2f}  loop beats {beats:6.1f}  bars {beats/4:5.2f}")
