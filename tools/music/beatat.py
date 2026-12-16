import json,sys,numpy as np,librosa
d=json.load(open(sys.argv[1])); fine=json.load(open(sys.argv[2])); src=sys.argv[3]
res={}
for k,v in d.items():
    y,sr=librosa.load(f'{src}/{k}.wav',sr=22050,mono=True)
    bpm=fine.get(k,v['bpm'])
    o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=256)
    # phase of a steady grid at bpm that best fits the onsets inside the loop
    E=60/bpm; t=librosa.frames_to_time(np.arange(len(o)),sr=sr,hop_length=256)
    m=(t>v['loopStart'])&(t<v['loopEnd'])
    best=max(((np.sum(o[m]*np.cos(2*np.pi*(t[m]-ph)/E)),ph) for ph in np.arange(0,E,0.005)))
    ph=best[1]; A=v['loopStart']; beat=A+((ph-A)%E)
    if beat-A>E/2: beat-=E
    res[k]=round(beat,4); print(k,bpm,'loopStart',A,'beat at',round(beat,3),'offset ms',round((beat-A)*1000))
json.dump(res,open(sys.argv[4],'w'))
