# Self-similarity loop search: the audio around the end must match the audio around the start.
import sys,json,numpy as np,librosa,soundfile as sf
SR=22050;HOP=256;W=int(3*SR/HOP)
def mel(path):
    y,_=librosa.load(path,sr=SR,mono=True)
    M=librosa.power_to_db(librosa.feature.melspectrogram(y=y,sr=SR,hop_length=HOP,n_mels=64),ref=np.max).astype(np.float32)
    return y,M
def score_at(M,ts,te,w=W):
    a=int(ts*SR/HOP);b=int(te*SR/HOP)
    return float(np.mean(np.abs(M[:,a-w:a+w]-M[:,b-w:b+w])))
def search(M,dur,minlen,maxlen,top=5):
    N=M.shape[1];f=lambda s:int(s*SR/HOP)
    best=[]
    for L in range(f(minlen),f(min(maxlen,dur-20))):
        d=np.mean(np.abs(M[:,:N-L]-M[:,L:]),axis=0)
        c=np.concatenate([[0],np.cumsum(d)])
        t=np.arange(max(W,f(8)),min(N-L-W,f(dur-12)-L))
        if len(t)==0: continue
        s=(c[t+W]-c[t-W])/(2*W)
        i=np.argmin(s); best.append((float(s[i]),int(t[i]),L))
    best.sort()
    out=[]
    for sc,t,L in best:
        if all(abs(t-o[1])>f(4) or abs(L-o[2])>f(4) for o in out): out.append((sc,t,L))
        if len(out)>=top: break
    return [(round(sc,2),round(t*HOP/SR,3),round((t+L)*HOP/SR,3),round(L*HOP/SR,1)) for sc,t,L in out]
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='calib':
        d=json.load(open('out/loops.json'))
        src="/mnt/user-data/uploads/Desktop/Slalom music/Snow Pop/Slalom - "
        files={'Lodge':'Lodge','Green run':'Green run (Take 2)','Blue run':'Blue run','Black run':'Black run (G minor)','Open hill':'Open hill (G major)','Dawn remix':'Dawn remix','Dusk remix':'Dusk remix','Double black':'Double black (A minor)','Backcountry':'Backcountry (E minor)','Spring':'Spring (F major)','Night remix':'Night remix'}
        for k,fn in files.items():
            y,M=mel(src+fn+'.wav'); v=d[k]
            print(f"{k:13s} cut {score_at(M,v['loopStart'],v['loopEnd']):5.2f}",flush=True)
    else:
        fn=sys.argv[2]; y,M=mel(fn); dur=len(y)/SR
        print(fn.split('/')[-1], search(M,dur,float(sys.argv[3]),float(sys.argv[4])),flush=True)
