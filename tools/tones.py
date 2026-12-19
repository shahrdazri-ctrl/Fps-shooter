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
if '--watch' in sys.argv:
    cases=[
    ('50',root/'v4ref6581.png','V4-6581',[
     ('upper landing',173,53,258,113),('window',478,48,533,95),('floor by rack',467,209,500,238),
     ('equipment',545,110,631,149),('ladder wall',71,26,118,108)]),
    ('51',root/'v4ref6585.png','V4-6585',[
     ('left screen',172,71,205,98),('file drawers',327,61,383,151),('rack',280,64,320,153),
     ('ceiling return',326,6,394,50),('right wall',596,13,636,69),('window two',500,9,551,63),
     ('light on floor',127,229,164,238),('floor shadow',153,261,210,279),('floor right',535,307,626,342)]),
    ('52',root/'v4ref6600.png','V4-6600',[
     ('board left',228,75,273,134),('skyline',390,77,436,135),('right wall',496,27,531,106),
     ('floor light',137,286,184,302),('wall at floor',112,146,145,178)]),
    ('53',root/'v4ref6420.png','V4-6420',[
     ('duct',399,111,495,170),('floor low',154,321,205,348),('left wall',80,26,135,65)])]
if '--court' in sys.argv:
    cases=[
    ('54',root/'v5ref598.png','V5-598',[
     ('wall',119,100,207,192),('plant',264,255,304,287),('tile',308,321,372,346),
     ('street',525,153,592,175),('rail',489,199,565,228)]),
    ('55',root/'reference2/2772.png','V2-2772',[
     ('sky',104,16,183,61),('opposite',99,158,133,206),('planter',269,212,310,225),
     ('siding',349,130,384,188),('shutter',438,65,537,122)]),
    ('56',root/'reference2/5408.png','V2-5408',[
     ('door',274,142,306,189),('north wall',489,131,603,211),('shutter',403,135,424,179),
     ('wall left',198,128,227,176),('lantern wall',346,126,375,170),('tile',492,228,586,256)]),
    ('57',root/'reference1/4729.png','V1-4729',[
     ('sunlit wall',211,30,265,61),('wall shadow',55,163,132,207),('shutter',420,127,473,173),
     ('tiles',480,226,592,250),('shaft',485,298,585,345)])]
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
