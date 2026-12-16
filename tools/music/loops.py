# Find phrase-aligned loop points; write intro+body files with an equal-power seam.
import sys, os, json, numpy as np, librosa, soundfile as sf
SRC=sys.argv[1]; OUT=sys.argv[2]; names=sys.argv[3:]
HINT={'Lodge':96,'Green':117,'Blue':126,'Black':136,'Double':144,'Backcountry':100,'Spring':112,'Open':118,'Dawn':126,'Dusk':136,'Night':144}
FINE={'Double black (A minor)':144.85,'Night remix':144.82}
hint=lambda nm: HINT.get(nm.split(' ')[0],120)
FIX={  # Jack already approved these seams (2026-12-14 takes page)
 'Lodge':(45.07,144.24),'Green run (Take 2)':(38.27,137.14),'Blue run':(35.67,127.04)}
XF=0.08
import os as _o
if _o.environ.get('FIXSET'):
    FIX=json.loads(_o.environ['FIXSET'])
if _o.environ.get('FIXJSON'):
    _d=json.load(open(_o.environ['FIXJSON']))
    FIX={v['name']+' (Take 1)':(v['start'],v['end']+v.get('shift_ms',0)/1000) for v in _d.values()}
def feats(y,sr,bt):
    C=librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y),sr=sr)
    M=librosa.feature.mfcc(y=y,sr=sr,n_mfcc=13)
    R=librosa.amplitude_to_db(librosa.feature.rms(y=y)[0]+1e-6)
    S=librosa.feature.spectral_centroid(y=y,sr=sr)[0]
    f=lambda X: librosa.util.sync(np.atleast_2d(X),bt,aggregate=np.mean)
    return f(C),f(M),f(R)[0],f(S)[0]
res=json.load(open(f'{OUT}/loops.json')) if os.path.exists(f'{OUT}/loops.json') else {}
for nm in names:
    path=f"{SRC}/Slalom - {nm}.wav"
    y48,sr48=sf.read(path,always_2d=True)
    y=librosa.to_mono(y48.T); y=librosa.resample(y,orig_sr=sr48,target_sr=22050); sr=22050
    dur=len(y)/sr
    if nm in FIX:
        ts,te=FIX[nm]; info={'fixed':True}
        tempo,bt=librosa.beat.beat_track(y=y,sr=sr,tightness=400,start_bpm=hint(nm))
        bts=librosa.frames_to_time(bt,sr=sr)
        nb=int(round((te-ts)/np.median(np.diff(bts))))
    else:
        tempo,bt=librosa.beat.beat_track(y=y,sr=sr,tightness=400,start_bpm=hint(nm))
        bts=librosa.frames_to_time(bt,sr=sr)
        C,M,R,S=feats(y,sr,bt)
        C=C/ (np.linalg.norm(C,axis=0,keepdims=True)+1e-9)
        nB=len(bts); W=8; best=[]
        minlen=40 if 'Open' in nm else 60
        for i in range(16,nB):
            if bts[i]<6: continue
            for j in range(i+32,nB):
                if not FINE.get(nm) and (j-i)%16: continue
                if j+W+16>=nB or bts[j]>dur-10: break
                L=bts[j]-bts[i]
                if L<minlen: continue
                if FINE.get(nm) and abs(L*FINE[nm]/60/16-round(L*FINE[nm]/60/16))>0.01: continue
                a=slice(i-W,i+W); b=slice(j-W,j+W)
                cs=np.mean(np.sum(C[:,a]*C[:,b],axis=0))
                md=np.mean(np.linalg.norm(M[1:,a]-M[1:,b],axis=0))
                A=slice(i-16,i+16); B=slice(j-16,j+16)
                ld=abs(R[A].mean()-R[B].mean()); cd=abs(S[A].mean()-S[B].mean())
                # local: last 2 beats before end vs before start, first 2 after
                ld2=abs(R[j-2:j+2].mean()-R[i-2:i+2].mean())
                score=cs - md/60 - ld/4 - cd/1500 - ld2/4 + min(L,130)/2000
                best.append((score,i,j,L,cs,md,ld,cd,ld2))
        best.sort(reverse=True)
        s=best[0]; ts,te=bts[s[1]],bts[s[2]]; nb=s[2]-s[1]
        info={'score':round(s[0],3),'chroma':round(s[4],3),'mfcc':round(s[5],1),'loud_dB':round(s[6],2),'bright_Hz':round(s[7]),'edge_dB':round(s[8],2),
              'alts':[(round(b[0],3),round(bts[b[1]],2),round(bts[b[2]],2)) for b in best[1:4]]}
    # refine end so its waveform lines up with the start (±15 ms), on 48k
    a0=int(ts*sr48); w=int(0.03*sr48); m=librosa.to_mono(y48.T)
    ref=m[a0-w:a0+w]; bestd,bestc=0,-9
    rng=[0] if (nm in FIX and not _o.environ.get('REFINE')) else range(-int(.015*sr48),int(.015*sr48)+1,4)
    for d in rng:#,int(.015*sr48)+1,4):
        b0=int(te*sr48)+d; seg=m[b0-w:b0+w]
        c=np.dot(ref,seg)/(np.linalg.norm(ref)*np.linalg.norm(seg)+1e-9)
        if c>bestc: bestc,bestd=c,d
    s0=a0; e0=int(te*sr48)+bestd; x=int(XF*sr48)
    out=y48[:e0+int(.25*sr48)].copy()
    t=np.linspace(0,1,x)[:,None]
    out[e0-x:e0]=y48[e0-x:e0]*np.cos(t*np.pi/2)+y48[s0-x:s0]*np.sin(t*np.pi/2)
    out[e0:e0+int(.25*sr48)]=y48[s0:s0+int(.25*sr48)]
    key=nm.split(' (')[0]
    sf.write(f"{OUT}/{key}.wav",out,sr48,subtype='PCM_16')
    L=(e0-s0)/sr48
    res[key]=json.loads(json.dumps({'file':key,'loopStart':round(s0/sr48,5),'loopEnd':round(e0/sr48,5),'beats':int(nb),'bpm':round(nb*60/L,3),'len':round(L,2),'dur':round(dur,1),'align':round(float(bestc),3),**info},default=float))
    print(key,json.dumps(res[key]),flush=True)
json.dump(res,open(f"{OUT}/loops.json",'w'),indent=1)
