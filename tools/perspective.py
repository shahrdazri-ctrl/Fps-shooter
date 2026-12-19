"""Estimate focal length on supplied, unzoomed interior views from architectural lines.
Run with a local directory of MP4s and one or more inclusive index ranges, e.g.
python tools/perspective.py ../media 1 1132-1210 2370-2432 > fits.csv
Needs av, scipy, numpy, opencv-python-headless. No frames written.
"""
import csv
import sys
from pathlib import Path

import av
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

def axes(params):
    """Three perpendicular axes projected into the camera. Heading modulo 90."""
    f,yaw,pitch,roll=np.asarray(params).T
    y,p,r=np.deg2rad([yaw,pitch,roll])
    sy,cy,sp,cp,sr,cr=np.sin(y),np.cos(y),np.sin(p),np.cos(p),np.sin(r),np.cos(r)
    a=np.array([-sy,cy,0*sy])
    b=np.array([sp*cy,sp*sy,-cp])
    c=np.array([cp*cy,cp*sy,sp])
    return ((a*cr-b*sr)*f).T,((b*cr+a*sr)*f).T,c.T

def lines(image):
    """Mask HUD, lower right weapon and short segments."""
    gray=cv.cvtColor(image,cv.COLOR_BGR2GRAY)
    values=cv.createLineSegmentDetector(cv.LSD_REFINE_STD,.8,.6,2).detect(gray)[0]
    if values is None:return np.zeros((0,4))
    x,y,a,b=values.reshape(-1,4).astype(float).T
    X,Y=(x+a)/2,(y+b)/2
    d=np.hypot(a-x,b-y)
    good=(Y>5)&(Y<305)&(X>7)&(X<633)&((Y>153)|(X>100))&((X<315)|(Y<227))&(d>=29)
    return np.column_stack((X-320,Y-180,a-x,b-y))[good]

def residual(points,params,details=False):
    X,Y,dx,dy=points.T[:,:,None]
    u,v,w=axes(params)
    u=u[...,None,:]-X*w[...,None,:]
    v=v[...,None,:]-Y*w[...,None,:]
    # Perpendicular endpoint error in pixels. Vanishing points at infinity are fine.
    dist=(dy*u-dx*v)/np.maximum(1e-4,np.hypot(u,v))
    choice=np.argmin(np.abs(dist),axis=-1)
    err=np.take_along_axis(dist,choice[...,None],axis=-1)[...,0]
    if details:return err,choice
    return err

grid=np.stack(np.meshgrid(np.arange(178,321,34),np.arange(0,90,3),[-9,-4,0,4,9],[-2,1]),axis=-1).reshape(-1,4)
def estimate(points):
    if len(points)<7:return None
    val=residual(points,grid)
    score=np.log1p((val/2.3)**2).sum(axis=-1)
    initial=grid[np.argmin(score)]
    r=least_squares(lambda x:residual(points,x),initial,loss='cauchy',f_scale=1.45,
                     bounds=([140,-8,-22,-12],[382,97,22,12]),max_nfev=65)
    err,choice=residual(points,r.x,True)
    ok=np.abs(err)<2.1
    q=np.bincount(choice[ok],minlength=3)
    f,y,p,b=r.x
    # Restrict speed inference to views with evidence for two horizontal VPs.
    qualified=q.min()>=3 and min(y%90,90-y%90)>13 and ok.mean()>.45 and 143<f<378
    return [round(n,3) for n in (f,np.rad2deg(2*np.arctan(320/f)),np.rad2deg(2*np.arctan(180/f)),y%90,p,b)]+[len(err),*q,int(qualified)]

if __name__=='__main__':
    root=Path(sys.argv[1])
    source=int(sys.argv[2])
    desired=set()
    for section in sys.argv[3:]:
        ab=list(map(int,section.split('-')))
        desired.update(range(ab[0],ab[-1]+1))
    dest=csv.writer(sys.stdout,lineterminator='\n')
    dest.writerow('index pts_s focal hfov vfov yaw90 pitch roll lines depth width vertical usable'.split())
    src=next(root.rglob('videoplayback'+(f' ({source})' if source else '')+'.mp4'))
    cv.setNumThreads(1)
    with av.open(str(src)) as media:
        for j,frame in enumerate(media.decode(video=0)):
            if j>max(desired):break
            if j not in desired:continue
            fit=estimate(lines(frame.to_ndarray(format='bgr24')))
            if fit:dest.writerow([j,round(frame.time,7),*fit])
