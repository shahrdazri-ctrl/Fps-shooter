"""Short burst background displacement. Native 30 Hz images, no resampling.
python tools/kick.py ../attachments > docs/reference/kick.csv
"""
from pathlib import Path
import av, csv, cv2 as cv, numpy as np, sys
cv.setNumThreads(1)
cv.setRNGSeed(1)
# V1 edge observations at y ~171 for the outer case above the knobs.
# Unreliable in/out transition or motion blur has no observation.
edges={7034:(266,371,138),7035:(251,352,143),7036:(274,346,152),7037:(264,357,141),7038:(254,355,145),7039:(263,353,146),7040:(264,361,144),7041:(269,360,144),7042:(274,363,138),7043:(274,364,138),7044:(285,365,141),7045:(271,365,137),7046:(265,370,135)}
rounds=[3361,3364,3366,3369,3371,3374,3377,3379,3381,3384,3387,3390,3392,3394,3397,3400,3402,3405,3407,3410,3413,7033,7036,7039,7041,7044,7047,2849,2852,2855,2857,2860,2862]
def track(im,jm):
    mask=np.zeros_like(im)
    mask[15:142,119:534]=1
    mask[98:,220:409]=0
    p=cv.goodFeaturesToTrack(im,260,.003,5,mask=mask)
    if p is None or len(p)<6:return []
    opt=dict(winSize=(17,17),maxLevel=2)
    q,s,_=cv.calcOpticalFlowPyrLK(im,jm,p,None,**opt)
    r,t,_=cv.calcOpticalFlowPyrLK(jm,im,q,None,**opt)
    ok=((s*t).ravel()>0)&(np.linalg.norm(p[:,0]-r[:,0],axis=1)<1)
    p=p[ok,0];q=q[ok,0]
    if len(p)<6:return []
    a,m=cv.estimateAffinePartial2D(p,q,ransacReprojThreshold=1.8)
    if a is None:return []
    dx,dy=(a@np.array([320,180,1]))-[320,180]
    err=np.linalg.norm(p@a[:,:2].T+a[:,2]-q,axis=1)
    return [len(p),int(m.sum()),*[round(k,3) for k in (np.median(err),dx,dy)]]
def measure(root):
    out=csv.writer(sys.stdout,lineterminator='\n')
    out.writerow('video frame t_s decrement housing_left right top width pairs inliers mederr dx_px dy_px'.split())
    for i,start,end in [(1,3355,3416),(1,7029,7048),(2,2844,2863)]:
        with av.open(str(next(root.rglob(f'videoplayback ({i}).mp4')))) as src:
            v=src.streams.video[0]
            src.seek(int(start/30/v.time_base),stream=v)
            prev=None
            for b in src.decode(video=0):
                j=round(b.time*30)
                if j<start:continue
                im=b.to_ndarray(format='gray')
                e=edges.get(j)
                edge=[*e,e[1]-e[0]] if e else ['']*4
                d=track(prev,im) if prev is not None else []
                out.writerow([i,j,round(b.time,6),int(j in rounds),*edge,*(d or ['']*5)])
                prev=im
                if j==end:break
if __name__=='__main__':measure(Path(sys.argv[1]))
