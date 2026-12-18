from cut import *
import json, numpy as np
meta=json.load(open('meta.json'))
L={}
def add(cat,name,x,src,note=''):
    save(x,name); L[name]=dict(cat=cat,src=src,note=note,dur=round(len(x)/R,2))
RMS={'carve':-24,'edge':-20,'swish':-22,'thwack':-18,'miss':-20,'fall':-20,'air':-22,'land':-19,'beep':-20,'finish':-20,'tick':-26}
def one(cat,i,maxlen=1.0,th=-40,note=''):
    x=trim(load(i),th,maxlen=maxlen); x=level(fade(x),-1,RMS[cat]); add(cat,f'{cat}-{i}',x,i,note)
for i,t in [('567839',103.0),('788589',10.0),('667729',91.5)]:
    x=load(i); a=int(t*R); seg=x[a:a+int(6.25*R)]; seg=loopify(seg,0.25); seg=level(seg,-1,RMS['carve']); add('carve',f'carve-{i}',seg,i,'loops')
for i,cnt in [('567839',2),('592379',1)]:
    for seg,t in peaks(i,cnt,0.7,3.0):
        add('edge',f'edge-{i}-{int(t)}',level(fade(seg,0.01,0.15),-1,RMS['edge']),i,f'from {t:.1f} s')
for i in ['683101','244982','701104']: one('swish',i,0.9,th=-55)
for i in ['797821','151466','455196']: one('thwack',i,0.6)
for seg,t in peaks('411598',1,0.5,2): add('thwack','thwack-411598',level(fade(seg,0.002,0.1),-1,RMS['thwack']),'411598',f'from {t:.1f} s')
for i in ['653370','879272','512241']: one('miss',i,0.8)
one('fall','675895',1.4,th=-35)
for i,ln in [('683789',1.2),('775014',1.6)]:
    for seg,t in peaks(i,1,ln,2): add('fall',f'fall-{i}',level(fade(seg,0.005,0.3),-1,RMS['fall']),i,f'from {t:.1f} s')
# (the jump is cut by vary.py now: Jack's round 2 pick, 'jump' from 592379)
# for seg,t in peaks('730959',1,1.1,2): add('air','air-730959',level(fade(seg,0.05,0.3),-1,RMS['air']),'730959',f'from {t:.1f} s')
for i in ['877980','719636']: one('air',i,1.4,th=-55)
for i in ['450848','384424']: one('land',i,0.6)
for seg,t in [p for p in peaks('683789',3,0.5,2) if abs(p[1]-10.4)>1][:1]: add('land','land-683789',level(fade(seg,0.003,0.1),-1,RMS['land']),'683789',f'from {t:.1f} s')
for i,sh,lo in [('385928',(0.0,0.4),(3.0,0.95)),('653956',(0.02,0.36),(3.5,1.05)),('368779',(0.0,0.55),(3.0,0.55))]:
    x=load(i); s=fade(x[int(sh[0]*R):int((sh[0]+sh[1])*R)],0.002,0.02); l=fade(x[int(lo[0]*R):int((lo[0]+lo[1])*R)],0.002,0.04)
    g=10**(RMS['beep']/20)/rms(s); s*=g; l*=g
    seq=np.zeros(int(4.2*R))
    for k in range(3): seq[int(k*R):int(k*R)+len(s)]+=s
    seq[int(3*R):int(3*R)+len(l)]+=l
    save(s,f'beep-{i}-short'); save(l,f'beep-{i}-long')
    add('beep',f'beep-{i}',level(seq,-1),i,'3, 2, 1, GO')
for i in ['668985','447761','875010']: one('finish',i,0.9)
for i in ['528561','384187','478197']: one('tick',i,0.3)
json.dump(L,open('clips.json','w'),indent=1)
for k,v in L.items(): print(k,v['dur'],v['note'])
