"""Estimate eye height from the near jamb in two west gallery runs.
Run python tools/eyeline.py ../media >docs/reference/eyeline.csv.
Inputs are hand readings (u, top, foot) in original 640 x 360 frames.
Indices in the two lists are consecutive. No image data is written.
"""
import csv
import sys
from pathlib import Path
from math import atan, cos, radians, sin, tan

import av
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from perspective import lines

# V1 unzoomed sprint. The jamb is no longer entirely visible after 1177.
rush=[
 (289,125,232),(286,123,233),(283,120,235),(281,119,240),
 (279,114,244),(277,109,249),(275,103,257),(271,96,266),
 (266,86,276),(260,70,288),(251,57,305),(238,40,329)]
# A second pass. Different rifle. Use for evaluation only.
repeat=[
 (268,150,218),(285,151,220),(289,151,222),(289,151,224),(287,150,226),(283,150,229),
 (282,148,232),(282,146,234),(284,143,236),(288,141,239),(291,137,242),(291,133,245),
 (289,128,250),(285,124,255),(281,120,260),(277,115,267),(271,109,274),(265,99,286),
 (256,86,301),(246,77,316),(235,60,335)]
# V2 the first 5 lintels are indistinct behind rewards and have higher errors.
slide=[
 (312,159,218),(301,159,219),(300,159,220),(302,158,221),(300,158,222),(296,158,223),
 (287,158,224),(279,156,225),(270,156,225),(263,153,226),(255,148,227),(251,145,229),
 (250,139,232),(259,133,234),(271,127,237),(269,121,240),(267,119,238),(267,120,236),
 (268,123,234),(268,126,233),(268,129,236),(267,129,239),(266,129,244),(264,130,248),
 (264,128,253),(262,126,260),(257,121,266),(252,115,272),(244,107,280),(237,99,287)]

def tilt(points, focal):
    # Minimize error against *vertical* lines only. The hall is nearly head on.
    # A free solve over three vanishing points is poorly conditioned here.
    x,y,dx,dy=points.T
    vertical=points[np.abs(dx)<.23*np.abs(dy)]
    def cost(pr):
        p,r=pr
        u,v,du,dv=vertical.T
        a,b=radians(p),radians(r)
        vx=focal*sin(b)*cos(a)-u*sin(a)
        vy=-focal*cos(b)*cos(a)-v*sin(a)
        return (dv*vx-du*vy)/np.hypot(vx,vy)
    tries=(least_squares(cost,[a,b],loss='cauchy',f_scale=.98,bounds=([-16,-10],[16,10]))
           for a,b in ((0,0),(5,2),(-5,0),(9,0)))
    p,r=min(tries,key=lambda t:t.cost).x
    return float(p),float(r),int((np.abs(cost([p,r]))<2).sum())

def estimate(jamb,f,pitch,roll):
    u,top,foot=jamb
    # Rotate about principal point, then undo pitch. Both endpoints have
    # the same horizontal coordinates, so unknown depth cancels in the ratio.
    def slope(y):
        h=((y-180)*cos(radians(roll))-(u-320)*sin(radians(roll)))/f
        return tan(atan(h)-radians(pitch))
    a,b=slope(top),slope(foot)
    return 2.4*b/(b-a)

def run(root,source,index,jambs):
    src=next(root.rglob(f'videoplayback ({source}).mp4'))
    with av.open(str(src)) as media:
        for j,frame in enumerate(media.decode(video=0)):
            if j>=index+len(jambs):break
            if j<index:continue
            jamb=jambs[j-index]
            pts=lines(frame.to_ndarray(format='bgr24'))
            # Treat the short apparent zoom as an uncertainty interval.
            f=189 if source==1 else [187,191,200,212,219,218,211,202,193,187][max(0,min(j-1141,9))]
            p,r,n=tilt(pts,f)
            eye=estimate(jamb,f,p,r)
            flat=estimate(jamb,187,*tilt(pts,187)[:2])
            status='occluded' if source==2 and j<1136 else 'weak' if n<20 else 'estimate'
            yield [f'V{source}',j,round(frame.time,7),*jamb,f,round(p,3),round(r,3),n,round(eye,4),round(flat,4),status]

if __name__=='__main__':
    cv.setNumThreads(1)
    dest=csv.writer(sys.stdout,lineterminator='\n')
    dest.writerow('source index pts_s left_px top_px bottom_px assumed_f_px pitch_deg roll_deg verticals eye_m unzoomed_eye_m quality'.split())
    for spec in [(1,1166,rush),(2,1131,slide),(1,5508,repeat)]:
        dest.writerows(run(Path(sys.argv[1]),*spec))
