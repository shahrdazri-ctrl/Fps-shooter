"""Paired medians in 640 by 360 color patches. Exclude HUD, subjects, weapon and sunlight bloom.
Example: python tools/tones.py ../work ../work/old ../work/new
"""
import cv2 as cv
import numpy as np
import sys,csv
from pathlib import Path

root,earlier,latest=map(Path,sys.argv[1:4])
cases=[
('00',root/'native0/0.000000000.png','V0-0',[
 ('west wall',101,116,176,155),('ceiling left',123,18,202,61),('ceiling glow',415,25,470,64),
 ('living floor',268,245,300,263),('cabinet',143,225,203,244),('shade',139,176,151,184),
 ('window',501,141,535,155),('panel',269,210,282,230)]),
('38',root/'native0/2.469133333.png','V0-74',[
 ('ceiling',226,21,393,51),('service jamb',209,104,224,142),('splash',79,139,114,156),
 ('return',200,188,251,208),('hall',260,87,365,107),('wainscot',465,185,548,224),
 ('glass',106,89,124,108),('tiles',135,259,216,286)]),
('46',root/'v4ref1815.png','V4-1815',[
 ('green wall',372,76,420,94),('arch inside',278,52,389,70),('panel',374,150,422,183),
 ('floor',415,211,493,236),('foreground',57,175,100,214),('kitchen upper',178,92,214,113)]),
('47',root/'v4ref1833.png','V4-1833',[
 ('leaf',235,133,256,183),('sill',272,331,307,343),('bath mat',319,265,351,288),('back wall',370,66,389,137)]),
('48',root/'v4ref1860.png','V4-1860',[
 ('door',475,112,580,214),('switch wall',90,115,153,153),('far arch',322,90,389,112),
 ('foyer',256,228,290,242)])]
def patch(image,x,y,w,h):
    return np.median(image[y:h,x:w,::-1].reshape((-1,3)),axis=0).astype(int)
def fmt(m):return ' '.join(map(str,m))
def err(a,b):return round(float(np.mean(np.abs(a-b))),2)
csvout=csv.writer(sys.stdout,lineterminator='\n')
csvout.writerow('cam source patch x0 y0 x1 y1 source_RGB prior_RGB latest_RGB prior_mae latest_mae'.split())
for cam,path,src,boxes in cases:
    ims=[cv.imread(str(f)) for f in [path,earlier/(cam+'.jpg'),latest/(cam+'.jpg')]]
    for name,*bounds in boxes:
        a,b,c=[patch(im,*bounds) for im in ims]
        csvout.writerow([cam,src,name,*bounds,fmt(a),fmt(b),fmt(c),err(a,b),err(a,c)])
