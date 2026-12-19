"""Contact sequences outside Git for reviewing transitions. Each sheet has a
one-row overlap, time runs to the right, then down. No skipping or averaging."""
import av, base64, sys
import numpy as np
import cv2 as cv
from pathlib import Path
cv.setNumThreads(1)
root,out=map(Path,sys.argv[1:3])
dest=out/'review'
dest.mkdir(exist_ok=True)
def stream(i):
    if i in [0,6]:
        fps=30000/1001 if i==0 else 30
        files=sorted((out/f'grid{i}').glob('*.txt'),key=lambda f:int(f.stem))
        last=-1
        for file in files:
            for line in file.open():
                t,data=line.split()
                j=round(float(t)*fps)
                if j<=last:continue
                if j!=last+1:print('grid gap',i,last,j)
                last=j
                yield j,float(t),cv.imdecode(np.frombuffer(base64.b64decode(data),np.uint8),1)
    else:
        path=next(root.rglob(f'videoplayback ({i}).mp4'))
        with av.open(str(path)) as media:
            for j,frame in enumerate(media.decode(video=0)):
                yield j,float(frame.time),frame.to_ndarray(format='bgr24')
def save(i,chunk):
    if not chunk:return
    stem=f'V{i}_{chunk[0][0]:05}_{chunk[-1][0]:05}'
    fn=dest/(stem+'.jpg')
    if fn.is_file():return
    sheet=np.zeros(((len(chunk)+15)//16*56,1598,3),dtype='uint8')
    for k,(j,t,f) in enumerate(chunk):
        r,c=divmod(k,16)
        if not c:
            cv.putText(sheet,str(j),(1,r*56+22),0,.411,(255,244,210),1,cv.LINE_AA)
            cv.putText(sheet,'%.2f'%t,(1,r*56+39),0,.36,(215,221,180),1,cv.LINE_AA)
        x=46+c*97
        sheet[r*56:r*56+54,x:x+96]=f
    cv.imwrite(str(fn),sheet,[cv.IMWRITE_JPEG_QUALITY,94])
def contact(i):
    batch=[]
    for j,t,b in stream(i):
        batch.append((j,t,cv.resize(b,(96,54),interpolation=cv.INTER_AREA)))
        if len(batch)==320:
            save(i,batch)
            batch=batch[-16:]
    if len(batch)>16:save(i,batch)
for i in map(int,sys.argv[3:]):contact(i)
