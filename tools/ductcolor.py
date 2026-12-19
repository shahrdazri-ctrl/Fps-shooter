"""Matched neutral surfaces in the east crawl at a 640x360 free camera."""
from pathlib import Path
import sys, csv
import numpy as np
import cv2 as cv
ref, before, after=map(Path,sys.argv[1:4])
def rgb(path,rect):
    a,b,x,y=rect
    patch=cv.imread(str(path))[b:y,a:x,::-1].reshape(-1,3)
    return np.median(patch,axis=0).astype(int)
def fmt(v):
    return ' '.join(map(str,v))
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow('V6_grid tick surface reference_patch sim_patch reference_RGB prior_RGB new_RGB prior_error new_error'.split())
for k,tick,name,r,g in [
    (4504,4,'inside wall',(60,150,169,225),(60,150,169,225)),
    (4504,4,'outside wall',(472,126,571,195),(472,126,571,195)),
    (4504,4,'end wall',(273,156,342,189),(273,156,342,189)),
    (4504,4,'floor',(249,270,277,310),(249,270,277,310)),
    (4537,136,'return wall',(450,124,561,207),(450,124,561,207)),
    (4537,136,'ceiling',(166,49,263,80),(197,11,258,30)),
    (4537,136,'floor',(128,264,206,306),(207,316,282,353)),
    (4552,188,'storage',(32,183,130,211),(99,174,246,206)),
    (4552,188,'pin board',(126,115,148,149),(309,136,331,156))
]:
    a=rgb(ref/f'{k/30:.9f}.png',r)
    b,c=[rgb(p/f'0-{tick}.png',g) for p in [before,after]]
    err=lambda v: round(float(np.mean(abs(a-v))),2)
    out.writerow([k,tick,name,*map(fmt,[r,g,a,b,c]),err(b),err(c)])
