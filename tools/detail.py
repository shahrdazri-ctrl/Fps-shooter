"""Print presentation-time key and assemble consecutive native frames at 1:1.
For example, python tools/detail.py ../sources ../analysis 1 1130 1213
"""
from pathlib import Path
import sys
import av
import cv2 as cv
import numpy as np
root,out=map(Path,sys.argv[1:3])
i,start,end=map(int,sys.argv[3:6])
dest=out/f'detail{i}'
dest.mkdir(exist_ok=True,parents=True)
src=next(root.rglob('videoplayback'+(f' ({i})' if i else '')+'.mp4'))
with av.open(str(src)) as media:
    frames=[]
    for j,f in enumerate(media.decode(video=0)):
        if j<start: continue
        img=f.to_ndarray(format='bgr24')
        strip=np.zeros((22,img.shape[1],3),np.uint8)
        cv.putText(strip,f'V{i}     {j}       {f.time:.6f} s',(8,16),cv.FONT_HERSHEY_SIMPLEX,.5,(243,235,213),1,cv.LINE_AA)
        frames.append(np.vstack([img,strip]))
        if len(frames)==9 or j==end:
            name=f'{j+1-len(frames):05d}-{j:05d}.jpg'
            while len(frames)%3:frames.append(np.zeros_like(frames[0]))
            composite=np.vstack([np.hstack(frames[k:k+3]) for k in range(0,len(frames),3)])
            cv.imwrite(str(dest/name),composite,[cv.IMWRITE_JPEG_QUALITY,96])
            print(name,flush=True)
            frames=[]
        if j==end:break
