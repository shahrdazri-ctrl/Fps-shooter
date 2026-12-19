"""Fit the physical tile repeat and orientation using the moving counter as scale.
Input viewer samples at 640x360 named by seconds, e.g. 2.202200000.png.
python tools/checkers.py ../native0 docs/reference/counter.csv > docs/reference/kitchen.csv
"""
from pathlib import Path
import sys, csv
import numpy as np
import cv2 as cv

files={round(float(p.stem)*30000/1001):p for p in Path(sys.argv[1]).glob('*.png')}
rows=list(csv.DictReader(open(sys.argv[2])))
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow('grid depth_m eye_m yaw_deg period_a_m period_b_m edge_m strength_a strength_b est_x_m est_z_m'.split())
# Find the two fundamental spatial frequencies on a rectified patch, in cycles/m.
# The checker pattern is the product of two square waves and has orthogonal
# fundamentals with period sqrt(2) times the tile side.
scale=64
x,z=np.mgrid[0:6:1/64,-4:4:1/64]
x+=.0078125
f=187
for row in rows:
    if row['start_grid']!='60':continue
    j=int(row['grid'])
    gray=cv.imread(str(files[j]),0)
    p,r,h,u,foot=map(float,(row[k] for k in ('pitch_deg','roll_deg','estimated_m','edge_u','foot_v')))
    p,r=np.deg2rad([p,r])
    depth=x*np.cos(p)-h*np.sin(p)
    u0,v0=f*z/depth,f*(x*np.sin(p)+h*np.cos(p))/depth
    U=u0*np.cos(r)-v0*np.sin(r)+320
    V=u0*np.sin(r)+v0*np.cos(r)+180
    m=(V>222)&(V<348)&(U>55)&(U<576)&((U<262)|((U>390)&(V<245)))&(depth>.1)
    tex=cv.remap(gray,U.astype('f'),V.astype('f'),cv.INTER_LINEAR).astype(float)
    patch=m*(tex-cv.GaussianBlur(tex,(0,0),6))
    n=2048
    A=np.abs(np.fft.rfft2(patch,(n,n),axes=(0,1)))
    s=A[np.r_[-96:97],:97]/np.sqrt((patch**2).sum()*m.sum())
    fx,fz=np.mgrid[-96:97,0:97]*scale/n
    freq=np.hypot(fx,fz)
    valid=(freq>1.3)&(freq<2.92)
    a0=np.degrees(np.arctan2(fz,fx))
    i=np.unravel_index((s*valid).argmax(),s.shape)
    second=valid&(np.abs(np.abs(a0-a0[i])-90)<7)
    k=np.unravel_index((s*second).argmax(),s.shape)
    theta=(a0[i]+((a0[k]-a0[i]+45)%90-45)*.5+45)%90-45
    # Approximate yaw is within 45 degrees of east here.
    yaw=np.deg2rad(90-theta)
    du,dv=(u-320)*np.cos(r)+(foot-180)*np.sin(r),(foot-180)*np.cos(r)-(u-320)*np.sin(r)
    D=h/((dv*np.cos(p)-f*np.sin(p))/f)
    forward,right=D*(np.cos(p)+dv*np.sin(p)/f),D*du/f
    X=-14.58-forward*np.sin(yaw)-right*np.cos(yaw)
    Z=-7.56+forward*np.cos(yaw)-right*np.sin(yaw)
    vals=[D,h,np.rad2deg(yaw),1/freq[i],1/freq[k],np.sqrt(2)/(freq[i]+freq[k]),s[i],s[k],X,Z]
    out.writerow([j,*[f'{v:.4f}' for v in vals]])
