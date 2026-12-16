# Freesound website search -> results (id, user, title, dur, downloads, rating, license, mp3)
import re, sys, json, subprocess, urllib.parse
def search(q, page=1, cc0=True):
    url = 'https://freesound.org/search/?q=' + urllib.parse.quote_plus(q) + f'&page={page}'
    if cc0: url += '&f=' + urllib.parse.quote('license:"Creative Commons 0"')
    s = subprocess.run(['curl','-s','-m','40',url],capture_output=True,text=True).stdout
    out=[]
    parts = s.split('class="bw-search__result"')[1:]
    for b in parts:
        g=lambda p: (re.search(p,b) or [None,None])[1]
        lic=g(r'title="License: ([^"]*)"')
        out.append(dict(id=g(r'data-sound-id="(\d+)"'), user=g(r'data-username="([^"]*)"'), title=g(r'data-title="([^"]*)"'),
          dur=float(g(r'data-duration="([\d.]+)"') or 0), dl=int(g(r'title="(\d+) downloads"') or 0),
          rating=g(r'Average rating of ([\d.]+)'), lic=lic, mp3=(g(r'data-mp3="([^"]*)"') or '').replace('-lq.mp3','-hq.mp3')))
    return out
if __name__=='__main__':
    for q in sys.argv[1:]:
        r=search(q)
        print(f'## {q}: {len(r)}')
        for x in r[:15]: print(f"  {x['id']:>7} {x['dur']:6.1f}s dl{x['dl']:>6} r{x['rating']} {x['lic'][:22] if x['lic'] else '?':22} {x['user'][:16]:16} {x['title'][:60]}")
