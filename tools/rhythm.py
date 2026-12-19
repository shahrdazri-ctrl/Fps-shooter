"""Match wrist motion to footstep *candidates* in V1 in presentation order.
Run python tools/rhythm.py ../sources ../analysis >docs/reference/rhythm.csv
after tools/analyze.py. Reads the mono reduction and the private original.
"""
import csv
import json
from pathlib import Path
import sys
import av
import cv2 as cv
import numpy as np
from scipy.signal import butter, find_peaks, sosfilt

root,tmp=map(Path,sys.argv[1:3])
meta=json.load(open(tmp/'V1.json'))
offset=float(meta['audio']['start_time'])-meta['first']
s=np.load(tmp/'V1.audio.npy',mmap_mode='r')
low=sosfilt(butter(3,[125,310],fs=16000,btype='band',output='sos'),s)
rms=np.mean(low[:len(s)//80*80].reshape(-1,80)**2,axis=1)
env=10*np.log10(np.convolve(rms,np.ones(6)/6,'same')+1e-10)
peaks,_=find_peaks(env,distance=32,prominence=6)
centers=peaks/200+offset
# Track a gold metal band against dark gloves, suppress wooden furniture.
def bracelet(im):
    h,a,v=cv.split(cv.cvtColor(im,cv.COLOR_BGR2HSV))
    rows=np.arange(360)[:,None]
    cols=np.arange(640)[None,:]
    crop=(rows>190)&(cols>255)&(cols<560)&(rows<357)
    accent=crop&(h>=7)&(h<=27)&(a>=168)&(v>=55)
    contrast=v.astype('f')-cv.blur(v,(93,65))
    score=accent*np.clip(contrast/75,0,1)*np.clip((145-cv.blur(v,(61,61)).astype('f'))/94,0,1)
    block=cv.boxFilter(score,cv.CV_32F,(60,30),normalize=False)
    _,strength,_,(x,y)=cv.minMaxLoc(block)
    return round(x/640,5),round(y/360,5),round(strength,2)

dest=csv.writer(sys.stdout,lineterminator='\n')
dest.writerow('source index pts_s band_u band_v weight clipped candidate_audio_s db wrist_crest delta_ms'.split())
with av.open(str(next(root.rglob('videoplayback (1).mp4')))) as media:
    v=media.streams.video[0]
    times={int(r['pts']):int(r['index']) for r in csv.DictReader(open(tmp/'V1.csv'))}
    media.seek(min(k for k,j in times.items() if j==5488),stream=v)
    rows=[]
    for frame in media.decode(video=0):
        j=times[frame.pts]
        if j<5488:continue
        if j>5527:break
        rows.append((j,float(frame.time)-meta['first'],*bracelet(frame.to_ndarray(format='bgr24'))))
    vs=[r[3] for r in rows]
    high=set(find_peaks(-np.array(vs),distance=6,prominence=.024)[0])
    # Last visible rise before lowering the rifle, no full next half-cycle.
    for k,(j,t,x,y,w) in enumerate(rows):
        near=int(np.argmin(np.abs(centers-t)))
        timing=centers[near]
        valid=abs(timing-t)<.5/30 or k in high
        dest.writerow(['V1',j,round(t,6),x,y,w,int(y>.95),
                       round(timing,5) if valid else '',round(env[peaks[near]],2) if valid else '',
                       int(k in high),round(1000*(t-timing),1) if k in high else ''])
