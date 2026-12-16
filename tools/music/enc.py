import json,subprocess,sys,os,numpy as np,soundfile as sf
src,outd,setid,finale=sys.argv[1:5]
os.makedirs(outd,exist_ok=True)
d=json.load(open(f'{src}/loops.json'))
IDS={'Lodge':'lodge','Green run':'green','Blue run':'blue','Black run':'black','Double black':'double','Backcountry':'back','Spring':'spring','Open hill':'open','Dawn remix':'dawn','Dusk remix':'dusk','Night remix':'night'}
FINE=json.load(open(f'{src}/fine.json')) if os.path.exists(f'{src}/fine.json') else {}
def aac(wav,mp4):
    subprocess.run(['ffmpeg','-v','error','-y','-i',wav,'-c:a','aac','-b:a','160k','-movflags','+faststart','-f','mp4',mp4],check=True)
tracks={}
for k,v in d.items():
    i=IDS[k]; aac(f'{src}/{k}.wav',f'{outd}/{i}.mp4')
    bpm=FINE.get(k,v['bpm'])
    tracks[i]={'file':i+'.mp4','loopStart':v['loopStart'],'loopEnd':v['loopEnd'],'bpm':round(bpm,2),'kb':os.path.getsize(f'{outd}/{i}.mp4')//1024}
if finale=='-': json.dump(tracks,open(f'{outd}/tracks.json','w'),indent=1); print('total KB',sum(t['kb'] for t in tracks.values())); sys.exit()
# finale and stings: stings start on the finale's downbeats and run to its end
y,sr=sf.read(finale,always_2d=True)
end=len(y)
sf.write('/tmp/fin.wav',y,sr); aac('/tmp/fin.wav',f'{outd}/finale.mp4')
tracks['finale']={'file':'finale.mp4','kb':os.path.getsize(f'{outd}/finale.mp4')//1024}
starts=json.loads(sys.argv[5])
for tier,s in starts.items():
    a=int(s*sr); seg=y[a:end].copy(); f=int(.02*sr); seg[:f]*=np.linspace(0,1,f)[:,None]
    sf.write('/tmp/st.wav',seg,sr); aac('/tmp/st.wav',f'{outd}/sting{tier}.mp4')
    tracks['sting'+tier]={'file':f'sting{tier}.mp4','secs':round(len(seg)/sr,2),'kb':os.path.getsize(f'{outd}/sting{tier}.mp4')//1024}
json.dump(tracks,open(f'{outd}/tracks.json','w'),indent=1)
print(json.dumps(tracks,indent=0)); print('total KB',sum(t['kb'] for t in tracks.values()))
