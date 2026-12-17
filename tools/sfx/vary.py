# Cut the varying-effects clips: name -> (source id, start s, length s, fade in, fade out, rms dB)
# Tiers of one family keep a few dB apart on purpose (a light hit is quieter AND duller in the
# recording itself), and the game's gain by force rides on top.
import numpy as np, soundfile as sf, json, os, subprocess
from scipy.signal import butter, sosfiltfilt
HP={'thud1':40,'thud2':40,'thud3':40,'grunt':70,'trunk3':60,'log2':60}
def hp(x,f): return sosfiltfilt(butter(4,f,'highpass',fs=44100,output='sos'),x)
R=44100
def load(i): x,sr=sf.read(f'raw/{i}.wav'); return x.astype(np.float64)
def rms(x): return float(np.sqrt(np.mean(x**2))+1e-12)
def fade(x,a,b):
    x=x.copy(); na=min(int(R*a),len(x)//4); nb=min(int(R*b),len(x)//2)
    if na: x[:na]*=np.linspace(0,1,na)
    if nb: x[-nb:]*=np.linspace(1,0,nb)**2
    return x
def onset(x,a,look=0.25):
    # move the cut to 8 ms before the first sample within 20 dB of the local peak
    seg=x[a:a+int(look*R)]; pk=np.abs(seg).max(); j=np.argmax(np.abs(seg)>pk*0.1); return max(0,a+j-int(0.008*R))
def peakrms(x, w=0.05):
    n=int(w*R); return max(rms(x[i:i+n]) for i in range(0,max(1,len(x)-n),n//2))
C={
 # bodies into snow (one performer, one surface: craigsmith), light -> hard, and a long collapse
 'body1':('675895',7.65,0.55,0.004,0.25,-30),
 'body2':('675895',22.38,0.7,0.004,0.3,-24),
 'body3':('675895',10.6,0.85,0.004,0.35,-20),
 'tumble':('775014',29.4,2.2,0.01,0.6,-21),
 'slide':('775014',19.5,2.6,0.08,0.8,-27),
 # skis and poles knocking together
 'clatter1':('411598',13.38,0.3,0.002,0.15,-27),
 'clatter2':('411598',29.82,0.5,0.002,0.2,-24),
 'poletick':('411598',7.04,0.14,0.002,0.08,-30),
 # a tree trunk, light -> hard (5 variants, one recording), and a skier into a tree
 'trunk1':('550918',9.34,0.4,0.003,0.2,-27),
 'trunk2':('550918',5.97,0.5,0.003,0.25,-23),
 'trunk3':('550918',0.72,0.6,0.003,0.3,-20),
 'treehit':('751711',0.0,0.55,0.003,0.2,-22),
 # branches: needles brushed, a shake, twigs and a branch snapping, snow off the boughs
 'needles':('538891',25.85,1.3,0.05,0.5,-30),
 'shake':('733731',3.35,0.75,0.01,0.3,-26),
 'twigs':('683793',0.6,0.45,0.002,0.2,-28),
 'snap':('695976',2.18,0.5,0.002,0.25,-24),
 'plop1':('116136',14.27,0.55,0.01,0.25,-30),
 'plop2':('116136',15.24,1.3,0.01,0.5,-26),
 # rock: a glancing scrape, a knock, a hard crack
 'scrape':('667283',0.0,1.2,0.005,0.4,-28),
 'rock1':('179360',29.23,0.3,0.002,0.15,-27),
 'rock2':('179360',3.9,0.4,0.002,0.2,-22),
 # a log, light and hard
 'log1':('521675',0.04,0.35,0.002,0.2,-27),
 'log2':('521675',3.13,0.5,0.002,0.25,-21),
 # a big animal: body thuds light -> hard, a grunt, hooves scrambling
 'thud1':('669883',34.48,0.35,0.003,0.2,-26),
 'thud2':('669883',14.09,0.45,0.003,0.25,-22),
 'thud3':('332668',0.02,0.45,0.003,0.25,-19),
 'grunt':('486554',6.53,0.85,0.01,0.3,-24),
 'hooves':('434811',5.9,2.4,0.05,0.6,-30),
 # water and slush
 'splash1':('703511',21.9,0.65,0.003,0.3,-25),
 'splash2':('807961',0.0,1.3,0.003,0.5,-21),
 'slush':('450856',0.43,1.2,0.005,0.45,-26),
 # a skid: snow sprayed off the edges (wobbles, a caught edge, a sudden stop)
 'skid':('667729',17.87,1.1,0.01,0.45,-26),
}
os.makedirs('vary',exist_ok=True); meta={}
for name,(i,t,ln,fa,fb,db) in C.items():
    x=hp(load(i),HP.get(name,140)); a=onset(x,int(t*R)); seg=x[a:a+int(ln*R)]
    seg=fade(seg,fa,fb); g=10**(db/20)/peakrms(seg); seg=seg*g
    p=np.abs(seg).max()
    if p>0.89: seg*=0.89/p
    sf.write(f'vary/{name}.wav',seg,R)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'vary/{name}.wav','-ac','1','-b:a','96k',f'vary/{name}.mp3'])
    meta[name]=dict(id=i,start=round(a/R,3),dur=round(len(seg)/R,2))
json.dump(meta,open('vary/meta.json','w'),indent=1)
print(sum(os.path.getsize(f'vary/{n}.mp3') for n in C)//1024,'KB', len(C),'clips')

# ---- round 2 (Jack 2026-12-17: the jump sounded like a room, the pond plunge echoey or underwater;
# the skis should sound different on each surface). Candidates measured dry (little tail after the peak).
from cut import loopify
R2={
 'jumpA':('592379',0.2,1.25,0.08,0.45,-24),    # a real skier passing: skis off the snow into the air
 'jumpC':('568834',0.3,1.0,0.12,0.4,-24),      # a bright swish
 'plungeA':('524524',3.3,0.9,0.003,0.35,-22),   # a splash in a lake, outdoors
 'plungeB':('444018',0.15,1.3,0.003,0.45,-21),  # a big dry splash and the water falling back
 'plungeC':('637974',0.47,0.8,0.003,0.3,-22),   # a hard slap into water with spray
}
for name,(i,t,ln,fa,fb,db) in R2.items():
    x=hp(load(i),HP.get(name,140)); a=int(t*R); seg=fade(x[a:a+int(ln*R)],fa,fb); seg*=10**(db/20)/peakrms(seg)
    p=np.abs(seg).max(); seg*= min(1,0.89/p); sf.write(f'vary/{name}.wav',seg,R)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'vary/{name}.wav','-ac','1','-b:a','96k',f'vary/{name}.mp3']); meta[name]=dict(id=i,start=t,dur=ln)
# jumpB: the edges' pop leaving the snow (the edge-bite recording) into a short dry whoosh
pop=load('edgecut')[:int(0.18*R)]; pop=fade(pop,0.002,0.08)
wh=hp(load('60013'),140); wh=fade(wh[:int(0.4*R)],0.004,0.15)
jb=np.zeros(int(0.6*R)); jb[:len(pop)]+=pop/peakrms(pop)*10**(-24/20); o=int(0.06*R); jb[o:o+len(wh)]+=wh/peakrms(wh)*10**(-23/20)
jb*=min(1,0.89/np.abs(jb).max()); sf.write('vary/jumpB.wav',jb,R)
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','vary/jumpB.wav','-ac','1','-b:a','96k','vary/jumpB.mp3']); meta['jumpB']=dict(id='567839+60013',start=0,dur=0.6)
# the skis on each surface: loops, cut where the recording is steadiest, blended to loop
LOOPS={'carveice':('379329',1.0,3.25,140,-26),'carveslush':('66048',72.0,4.25,400,-27),'carvewater':('411811',0.25,2.75,200,-27)}
for name,(i,t,ln,f,db) in LOOPS.items():
    x=hp(load(i),f); a=int(t*R); seg=loopify(x[a:a+int(ln*R)],0.25); seg*=10**(db/20)/rms(seg)
    seg*=min(1,0.89/np.abs(seg).max()); sf.write(f'vary/{name}.wav',seg,R)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'vary/{name}.wav','-ac','1','-b:a','96k',f'vary/{name}.mp3']); meta[name]=dict(id=i,start=t,dur=ln,loop=True)
json.dump(meta,open('vary/meta.json','w'),indent=1)
