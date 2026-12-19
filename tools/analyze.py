"""Run with Python 3.12, av, numpy, opencv-python-headless, ffprobe and ffmpeg.
Usage: python tools/analyze.py path/containing/recordings path/outside/git
"""
import av, cv2 as cv, numpy as np, hashlib, csv, json, subprocess, sys
from pathlib import Path
cv.setNumThreads(1)
root, out = map(Path, sys.argv[1:])
out.mkdir(exist_ok=True, parents=True)
def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-count_frames','-show_streams','-of','json',str(path)]))['streams']
def flow(a,b,mask):
    p=cv.goodFeaturesToTrack(a,90,0.035,6,mask=mask)
    if p is None or len(p)<8: return (0,)*6
    q,ok,err=cv.calcOpticalFlowPyrLK(a,b,p,None,winSize=(13,13),maxLevel=2)
    keep=(ok.ravel()==1)&(err.ravel()<24)
    x,y=p[keep].reshape(-1,2),q[keep].reshape(-1,2)
    if len(x)<8: return (0,)*6
    M,inliers=cv.estimateAffinePartial2D(x,y,ransacReprojThreshold=1.7)
    if M is None or inliers.sum()<7: return (0,)*6
    d=(M@np.array([160,90,1])-[160,90])*2
    residual=np.linalg.norm(x@M[:,:2].T+M[:,2]-y,axis=1)*2
    return (*d,M[1,0],np.hypot(*M[0,:2]),np.percentile(residual,80),inliers.sum())
def analyze(s,path):
    name=f'V{s}'
    raw=probe(path)
    v,a=[next(t for t in raw if t['codec_type']==k) for k in ['video','audio']]
    meta=dict(file=path.name,sha=hashlib.sha256(path.read_bytes()).hexdigest(),video=v,audio=a)
    for t in [v,a]: print(name,t['time_base'],t['start_time'],t['duration'],t['nb_read_frames'],flush=True)
    audio=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),'-vn','-ac','1','-ar','16000','-f','f32le','-']),np.float32)
    np.save(out/(name+'.audio.npy'),audio)
    mask=np.zeros((180,320),np.uint8)
    mask[16:130,12:303]=255
    mask[0:67,0:60]=mask[65:,124:202]=mask[89:,91:]=0
    gun=np.zeros_like(mask)
    gun[94:168,138:246]=255
    prev=None
    cuts=duplicates=0
    with av.open(str(path)) as c,open(out/(name+'.csv'),'w') as table:
        w=csv.writer(table)
        w.writerow('source index pts tb sec dt duplicate cut status segment mean sharp hud_delta ammo_delta left_hand_delta muzzle_delta receiver_delta audio_peak bgX bgY roll scale parallax support gunX gunY gunRoll gunScale residual features'.split())
        for i,f in enumerate(c.decode(video=0)):
            full=f.to_ndarray(format='gray')
            b=cv.resize(full,(320,180),interpolation=cv.INTER_AREA)
            now=float(f.time)
            if prev is None: first=last=now;prev=b;prevfull=full
            diff=cv.absdiff(prev,b)
            # High differences are candidates only. A full-screen flash can be continuous.
            cut=bool(i and diff.mean()>49 and np.mean(diff>45)>.45)
            duplicate=bool(i and np.array_equal(full,prevfull))
            cuts+=cut;duplicates+=duplicate
            k=int((now-float(a['start_time']))*16000)
            peak=np.abs(audio[max(k,0):max(0,k+530)]).max(initial=0)
            bg,rig=((0,)*6,)*2 if cut or duplicate else (flow(prev,b,mask),flow(prev,b,gun))
            label='blackout' if b.mean()<8 else 'uncertain'
            metrics=[b.mean(),cv.Laplacian(b,cv.CV_32F).var(),diff[:50,:50].mean(),diff[155:172,255:285].mean(),diff[117:172,95:158].mean(),diff[76:106,145:175].mean(),diff[98:170,158:250].mean(),peak,*bg,*rig]
            w.writerow([name,i,f.pts,str(f.time_base),round(now-first,7),round(now-last,7),int(duplicate),int(cut),'code',label,*[round(float(d),5) for d in metrics]])
            if i%600==0:
                table.flush()
                (out/(name+'.checkpoint')).write_text(json.dumps(dict(sha=meta['sha'],last=i,pts=f.pts,next=i+1,pose=label,flow=list(map(float,rig)))))
            prev=b;prevfull=full;last=now
    meta.update(decoded=i+1,analyzed=i+1,first=first,last=last,cuts=cuts,duplicates=duplicates)
    (out/(name+'.json')).write_text(json.dumps(meta,indent=2))
    (out/(name+'.checkpoint')).write_text(json.dumps(dict(sha=meta['sha'],last=i,next=None,pose=label)))
    print(name,i+1,cuts,duplicates,last,flush=True)
for s in range(7):
    paths=list(root.rglob('videoplayback'+(f' ({s})' if s else '')+'.mp4'))
    if paths: analyze(s,paths[0])
    else: print('No local stream',s,flush=True)
