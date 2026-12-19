"""Width of the west counter face from the orientation of the floor.
Run python tools/return.py > docs/reference/return.csv at the repo root.
For each view, the lower tip and inside corner are on the same x plane.
"""
import csv
from math import radians,tan,atan,sin,cos
import sys
from statistics import median
from pathlib import Path
src=Path("docs/reference")
samples={66:(228,204),68:(196,205),69:(174,209),70:(151,215),71:(153,217),72:(164,219),73:(175,220),74:(181,222),75:(185,225)}
w=csv.writer(sys.stdout,lineterminator='\n')
w.writerow('id grid inside_u inside_v tip_u tip_v yaw_deg pitch_deg roll_deg plane_range_m inferred_m'.split())
def width(vid,key,inside,tip,yaw,pitch,roll,d):
 p,r=radians(pitch),radians(roll)
 def z(pair):
  u,v=pair[0]-320,pair[1]-180
  x,y=u*cos(r)+v*sin(r),v*cos(r)-u*sin(r)
  return d*tan(radians(yaw-90)+atan(x/(187*cos(p)+y*sin(p))))
 m=z(tip)-z(inside)
 w.writerow([vid,key,*inside,*tip,yaw,pitch,roll,round(d,4),round(m,4)])
 return m
poses={int(r['grid']):r for r in csv.DictReader(open(src/'kitchen.csv'))}
train=[]
for r in csv.DictReader(open(src/'counter.csv')):
 k=int(r['grid'])
 if r['start_grid']!='60' or k not in samples:continue
 a=poses[k]
 train.append(width('V0',k,samples[k],(int(r['edge_u']),int(r['foot_v'])),float(a['yaw_deg']),float(r['pitch_deg']),float(r['roll_deg']),-14.58-float(a['est_x_m'])))
# V2 independent check. Repeat the checker alignment on PTS k/30. Discard
# the turn with a body on the floor and the onset of aiming after 4129.
check=[width('V2',4125,(157,202),(230,211),66.8376,-6.35,-.05,2.6856),
       width('V2',4126,(173,202),(249,209),67.8216,-5.5,.50,2.8486),
       width('V2',4129,(181,215),(289,218),71.103,-2.49,.02,3.411)]
print(median(train),median(check),file=sys.stderr)
