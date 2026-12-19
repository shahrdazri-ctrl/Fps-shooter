"""Reduce contiguous video viewer PNG grids. Input lines: seconds, space, PNG in base64.
This is a research grid. Never assign a display index or a stream PTS to a viewer sample.
"""
import sys, base64, csv
from pathlib import Path
import cv2 as cv
import numpy as np
root=Path(sys.argv[1])
fps=float(sys.argv[2])
prev=None
seen=set()
with open(root/'samples.csv','w') as f:
    w=csv.writer(f)
    w.writerow('grid time_s gap same edit luma sharpness bg_dx bg_dy hand optic hud'.split())
    for file in sorted(root.glob('*.txt'),key=lambda a:int(a.stem)):
        for line in file.open():
            time,s=line.split()
            t=float(time)
            j=round(t*fps)
            if j in seen:continue
            seen.add(j)
            b=cv.imdecode(np.frombuffer(base64.b64decode(s),np.uint8),0)
            if prev is None:prev=b;last=j-1
            diff=cv.absdiff(prev,b)
            edit=diff.mean()>42 and np.mean(diff>44)>.41
            same=not diff.any() and len(seen)>1
            d=(0,0)
            if not same and not edit:
                m=cv.calcOpticalFlowFarneback(prev,b,None,.5,2,11,2,5,1.1,0)
                d=np.median(m[8:27,18:80],(0,1))
            w.writerow([j,t,j-last-1,int(same),int(edit),round(b.mean(),2),round(cv.Laplacian(b,cv.CV_32F).var(),1),*np.round(d,2),round(diff[30:50,25:50].mean(),2),round(diff[24:40,49:75].mean(),2),round(diff[47:52,75:93].mean(),2)])
            prev=b;last=j
        print(file.stem,len(seen),j)
