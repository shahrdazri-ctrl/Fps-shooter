"""Estimate approach distance and height in V2 from the far turquoise rail.
Run python tools/planter.py ../media >docs/reference/planter.csv.
Save both the scale-free solution and an example using a 1.095 m railing.
"""
import csv
import sys
from math import radians, cos, sin, tan, atan
from pathlib import Path
import av
import cv2 as cv
import numpy as np
from eyeline import tilt
from perspective import lines
cv.setNumThreads(1)
# Near edge at mid-height of rim, deck contact of iron post. Nearest ends
# behind the support hand in 2881/82. Deck under HUD or offscreen by 2886.
front={2772:(257,332,214,258),2877:(280,340,211,249),2878:(270,329,202,239),
       2879:(267,328,196,233),2880:(266,332,195,235),
       2883:(248,336,213,259),2884:(239,338,220,270),
       2885:(228,340,249,296)}
f=187
def observe(k,image):
    left,right,top,base=front[k]
    a,b,num=tilt(lines(image),f)
    p,r=radians(a),radians(b)
    def vertical(y):
        v=(y-180)*cos(r)-((left+right)/2-320)*sin(r)
        return tan(atan(v/f)-p)
    t,g=vertical(top),vertical(base)
    distance=1/(g-t)
    span=(right-left)/(f*cos(p)+(top-180)*sin(p))
    return [k,k/30,left,right,top,base,a,b,num,distance*span,distance,g*distance,1/span,t/span]
if __name__=='__main__':
    src=next(Path(sys.argv[1]).rglob("videoplayback (2).mp4"))
    rows=[]
    with av.open(str(src)) as stream:
        v=stream.streams.video[0]
        stream.seek(int((min(front)/30)/v.time_base),stream=v)
        for frame in stream.decode(video=0):
            k=round(frame.time*30)
            if k>max(front):break
            if k in front:rows.append(observe(k,frame.to_ndarray(format='bgr24')))
    w=csv.writer(sys.stdout,lineterminator='\n')
    w.writerow('frame pts_s left_px right_px lip_px floor_px pitch_deg roll_deg lines width_in_rails range_in_rails eye_in_rails range_in_widths over_lip_in_widths median_scale_range_m median_scale_eye_m'.split())
    span=np.median([r[9] for r in rows])*1.095
    for row in rows:
        w.writerow([round(x,5) for x in row+[row[12]*span,row[13]*span+1.095]])
    print('width',span,file=sys.stderr)
