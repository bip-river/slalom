# Cut audition clips: one-shots trimmed + leveled; long recordings -> steady loop + transients.
import numpy as np, soundfile as sf, json, sys, os
R=44100
def load(i): x,sr=sf.read(f'raw/{i}.wav'); return x.astype(np.float64)
def rms(x): return float(np.sqrt(np.mean(x**2))+1e-12)
def env(x,win=0.02):
    n=int(R*win); k=len(x)//n; return np.sqrt(np.mean(x[:k*n].reshape(k,n)**2,axis=1)+1e-12)
def fade(x,a=0.005,b=0.03):
    x=x.copy(); na=min(int(R*a),len(x)//4); nb=min(int(R*b),len(x)//2)
    if na: x[:na]*=np.linspace(0,1,na)
    if nb: x[-nb:]*=np.linspace(1,0,nb)**2
    return x
def trim(x,th_db=-40,pre=0.005,maxlen=None):
    e=env(x,0.005); pk=e.max(); on=np.where(20*np.log10(e/pk)>th_db)[0]
    a=max(0,int(on[0]*0.005*R-pre*R)); b=int((on[-1]+1)*0.005*R)
    if maxlen: b=min(b,a+int(maxlen*R))
    return x[a:b]
def level(x,peak_db=-3,rms_db=None):
    if rms_db is not None:
        x=x*(10**(rms_db/20)/rms(x))
    p=np.abs(x).max(); lim=10**(peak_db/20)
    if p>lim: x=x*lim/p
    return x
def save(x,name):
    os.makedirs('clips',exist_ok=True); sf.write(f'clips/{name}.wav',x,R)
def steady(i,length=6.0,hop=0.5):
    x=load(i); e=env(x,0.05); best=None
    n=int(length/0.05)
    for s in range(0,len(e)-n,int(hop/0.05)):
        w=20*np.log10(e[s:s+n]); m=w.mean(); v=w.std()
        # prefer loud-ish steady noise: low variance, not too quiet
        score=v - 0.08*(m)
        if best is None or score<best[0]: best=(score,s,m,v)
    _,s,m,v=best; a=int(s*0.05*R); return x[a:a+int(length*R)], s*0.05, m, v
def loopify(x,xf=0.25):
    n=int(xf*R); body=x[:-n].copy(); tail=x[-n:]
    t=np.linspace(0,np.pi/2,n); body[:n]=body[:n]*np.sin(t)+tail*np.cos(t)
    return body
def peaks(i,count=3,length=0.6,gap=1.0):
    x=load(i); e=env(x,0.01); idx=np.argsort(e)[::-1]; got=[]
    for j in idx:
        t=j*0.01
        if all(abs(t-g)>gap for g in got): got.append(t)
        if len(got)>=count: break
    out=[]
    for t in sorted(got):
        a=max(0,int((t-0.12)*R)); out.append((x[a:a+int(length*R)],t))
    return out
