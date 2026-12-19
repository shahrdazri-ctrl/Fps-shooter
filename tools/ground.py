"""Infer short sighted movement from adjacent floor patches, on V1 only.
python tools/ground.py ../sources > docs/reference/ground.csv
Angles supplied by perspective.estimate are noisy priors around end-on views.
Never assume floor or camera motion where features fail the round-trip test.
"""
from perspective import estimate as axes_fit, lines
from pathlib import Path
import csv, cv2 as cv, numpy as np, av,sys
from math import *
from scipy.optimize import least_squares
cv.setNumThreads(1)
def ray(UV,f,yaw,p,r,eye=1.62):
    yaw,p,r=map(radians,(yaw,p,r))
    x,y=(UV-[320,180]).T
    u=x*cos(r)+y*sin(r)
    v=y*cos(r)-x*sin(r)
    d=eye/(v*cos(p)-f*sin(p))
    right=d*u
    depth=d*(f*cos(p)+v*sin(p))
    return np.stack((depth*sin(yaw)+right*cos(yaw),depth*cos(yaw)-right*sin(yaw)),axis=1)
def image(world,f,yaw,p,r,eye=1.62):
    yaw,p,r=map(radians,(yaw,p,r))
    x,z=world.T
    d=x*sin(yaw)+z*cos(yaw)
    u=x*cos(yaw)-z*sin(yaw)
    v=d*sin(p)+eye*cos(p)
    k=f/(d*cos(p)-eye*sin(p))
    return np.stack((320+(u*cos(r)-v*sin(r))*k,180+(u*sin(r)+v*cos(r))*k),axis=1)
def points(a,b,mask):
    g=cv.goodFeaturesToTrack(a,500,.0015,5,mask=mask,blockSize=5)
    if g is None:return None,None
    kw=dict(winSize=(17,17),maxLevel=3,minEigThreshold=.00001)
    u,s,e=cv.calcOpticalFlowPyrLK(a,b,g,None,**kw)
    v,t,q=cv.calcOpticalFlowPyrLK(b,a,u,None,**kw)
    ok=(s&t).ravel().astype(bool)&(np.linalg.norm(v-g,axis=2).ravel()<1.05)&(e.ravel()<15)
    return g[ok,0],u[ok,0]
def estimate(a,b,mask,f,p1,r1,t1,p2,r2,t2,h):
    g,u=points(a,b,mask)
    if g is None or len(g)<12:return None
    dr=(t2-t1+45)%90-45
    X=ray(g,f,0,p1,r1,h)
    Y=ray(u,f,dr,p2,r2,h)
    delta=np.median(X-Y,0)
    def fun(v,details=False):
        x,z,dy,dp,dr2=v
        err=image(X-[x,z],f,dr+dy,p2+dp,r2+dr2,h)-u
        if details:return err
        return np.r_[err.ravel(),dy*6,dp*8,dr2*8]
    res=least_squares(fun,[*delta,0,0,0],loss='cauchy',f_scale=1.9,max_nfev=24)
    v=res.x
    error=np.linalg.norm(fun(v,True),axis=1)
    return np.r_[v[:2],delta,v[2:],len(g),np.mean(error<1.75),np.median(error),dr]
def run(root):
    # Mid zoom assumed constant on each interval. Repeat at ±10% focal
    # length. Scale in metres is directly proportional to assumed eye height.
    conditions=[("landing",206,248,4,300),("terrace",1399,1456,3,300),("heavy",2451,2473,4,256)]
    src=next(root.rglob('videoplayback (1).mp4'))
    out,data={},{}
    with av.open(str(src)) as s:
        s.streams.video[0].codec_context.thread_type='AUTO'
        for j,frame in enumerate(s.decode(video=0)):
            if j>max(c[2] for c in conditions):break
            if not any(a<=j<=b for _,a,b,*rest in conditions):continue
            out[j]=frame.to_ndarray(format='gray')
            params=axes_fit(lines(frame.to_ndarray(format='bgr24')))
            if params is not None:data[j]=params
    V,U=np.mgrid[0:360,0:640]
    report=csv.writer(sys.stdout,lineterminator='\n')
    report.writerow('scene start end time_s assumed_focal eye_m fitted_focal yaw90_deg pitch_deg roll_deg pairs inlier_share median_px right_m_s forward_m_s speed_m_s quality'.split())
    for name,start,end,gap,f0 in conditions:
        mask=((U<224)&(U>63)&(V>264)&(V<348)|((U>421)&(U<592)&(V>268)&(V<318))).astype('uint8')
        if name=="terrace":mask=((U<224)&(U>95)&(V>245)&(V<346)).astype('uint8')
        for f in [f0,round(.9*f0),round(1.1*f0)]:
            h=1.62
            for j in range(start,end-gap+1):
                f1,_,_,t1,p1,r1=data[j][:6]
                t2,p2,r2=data[j+gap][3:6]
                q=estimate(out[j],out[j+gap],mask,f,p1,r1,t1,p2,r2,t2,h)
                row=[name,j,j+gap,round((j+gap/2)/30,7),f,h,f1,t1,p1,r1]
                if q is None:
                    report.writerow(row+[0,'','','','','','sparse'])
                    continue
                vx,vz=q[:2]*30/gap
                grade='retained' if q[8]>.53 else 'weak'
                report.writerow(row+[int(q[7]),*[round(n,4) for n in (q[8],q[9],vx,vz,hypot(vx,vz))],grade])
if __name__=='__main__':run(Path(sys.argv[1]))
