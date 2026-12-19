"""Mixed track envelope landmarks. Run after analyze.py. Only numeric summaries leave the private source directory."""
import sys,json,csv
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,find_peaks

tmp=Path(sys.argv[1])
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow('take source range_first range_last audio_offset_s peak_s nearest_frame delta_ms transient_db low_db body_db edge_db drop30_db drop65_db'.split())
for i,a,b,name in [(1,3358,3417,'hip'),(1,7032,7047,'aim'),(1,7160,7207,'reload'),(3,3288,3305,'door'),(3,2621,2656,'bedroom')]:
    data=json.load(open(tmp/f'V{i}.json'))
    offset=float(data['audio']['start_time'])-data['first']
    s=np.load(tmp/f'V{i}.audio.npy',mmap_mode='r')
    start=round((a/30-offset)*16000)-1600
    raw=s[start:round((b/30-offset)*16000)+1600]
    def level(x):
        rms=np.convolve(x**2,np.ones(128)/128,'same')
        return 10*np.log10(1e-11+rms)
    levels=[level(sosfilt(butter(3,[lo,hi],fs=16000,btype='band',output='sos'),raw)) for lo,hi in [(60,220),(220,1200),(1200,6600)]]
    total=level(raw)
    # 8 ms energy. A single attack may contribute to several bands.
    peaks,_=find_peaks(levels[-1],distance=round(16000*.055),prominence=6)
    for k in peaks:
        t=(k+start)/16000+offset
        if t<a/30 or t>b/30:continue
        j=round(t*30)
        out.writerow([name,'V'+str(i),a,b,offset,round(t,6),j,round(1000*(t-j/30),3)]+[round(x,2) for x in
                      [total[k],*(v[k] for v in levels),total[k+480]-total[k],total[k+1040]-total[k]]])
