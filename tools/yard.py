"""Compare the same surfaces from V6 across westbound roof traversals.
Usage: python tools/yard.py viewer-directory old-directory new-directory
"""
import csv
from pathlib import Path
from statistics import median
import sys
import cv2 as cv
import numpy as np

# Coordinates are x, y, width, height at 640 by 360, read by eye.
# Keep regions off the visible weapon, rail and lamp in both game takes.
regions = [
    (8636, 10, 'door sun', (380, 122, 16, 28), (365, 132, 25, 27)),
    (8636, 10, 'side left', (135, 111, 72, 46), (9, 65, 50, 31)),
    (8636, 10, 'side right', (531, 105, 28, 46), (560, 173, 43, 24)),
    (8636, 10, 'sky', (354, 25, 39, 27), (260, 37, 46, 27)),
    (8652, 80, 'door shadow', (341, 124, 20, 35), (232, 144, 41, 28)),
    (8652, 80, 'door sun', (466, 116, 44, 47), (375, 140, 17, 27)),
    (8652, 80, 'side left', (76, 74, 49, 57), (24, 27, 79, 30)),
    (8652, 80, 'shutters', (593, 125, 30, 51), (418, 146, 20, 28)),
    (8664, 115, 'door sun', (386, 78, 22, 55), (376, 128, 19, 30)),
    (8664, 115, 'door shadow', (207, 97, 37, 54), (200, 134, 40, 46)),
    (8664, 115, 'corner tile', (452, 164, 84, 17), (430, 204, 53, 14)),
    (8664, 115, 'shutters', (466, 89, 28, 46), (434, 129, 22, 37)),
    (8674, 176, 'door sun', (416, 92, 43, 69), (370, 135, 13, 52)),
    (8674, 176, 'door shadow', (130, 153, 32, 30), (75, 189, 68, 52)),
    (8674, 176, 'shutters', (589, 104, 36, 76), (486, 151, 38, 47)),
]

def sample(path, rect):
    im = cv.imread(str(path))
    assert im is not None and im.shape == (360, 640, 3), path
    x, y, w, h = rect
    return np.median(im[y:y+h, x:x+w, ::-1].reshape(-1, 3), axis=0)

def show(values):
    return ' '.join(f'{x:g}' for x in values)

def compare(dirs):
    out = csv.writer(sys.stdout, lineterminator='\n')
    out.writerow(['V6_index', 'tick', 'area', 'V6_xywh', 'game_xywh',
                  'V6_RGB', 'before_RGB', 'after_RGB', 'before_MAE', 'after_MAE'])
    scores = []
    for k, tick, area, src, dest in regions:
        ref = sample(dirs[0] / f'{k/30:.9f}.png', src)
        runs = [sample(d / f'west-{tick}.png', dest) for d in dirs[1:]]
        err = [round(float(np.abs(rgb - ref).mean()), 2) for rgb in runs]
        out.writerow([k, tick, area, show(src), show(dest), show(ref),
                      *map(show, runs), *err])
        scores.append(err)
    for col in zip(*scores):
        print('median', median(col), 'worst', max(col), 'mean', round(sum(col)/len(col), 2), file=sys.stderr)

if __name__ == '__main__':
    assert len(sys.argv) == 4, __doc__
    compare(list(map(Path, sys.argv[1:])))
