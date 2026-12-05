import os
import json
import numpy as np
from PIL import Image
from pxlib import Canvas, sh
L = json.load(open(os.environ.get('OUTD', 'site_assets') + '/layout.json'))
R = json.load(open(os.environ.get('OUTD', 'site_assets') + '/remote.json'))
hit = np.array(Image.open(os.environ.get('OUTD', 'site_assets') + '/hitmap.png'))[..., 0].astype(int).ravel()
# run-length encode: [value, count, value, count, ...]
rle = []
cur, n = hit[0], 0
for v in hit:
    if v == cur:
        n += 1
    else:
        rle += [int(cur), n]
        cur, n = v, 1
rle += [int(cur), n]
# bounding boxes per id
H, W = 225, 400
hm = hit.reshape(H, W)
boxes = {}
for name, i in L['ids'].items():
    ys, xs = np.nonzero(hm == i)
    boxes[name] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
# lava bottle pixels (for the animated blobs)
cv = Canvas(W, H)
LX = 243
bottle = cv.poly([(LX - 2, 112), (LX + 3, 112), (LX + 4, 104), (LX + 2, 98), (LX - 1, 98), (LX - 3, 104)])
hl = bottle & ~sh(bottle, 1, 0)
ys, xs = np.nonzero(bottle)
L['lava_px'] = [[int(x), int(y), int(hl[y, x])] for y, x in zip(ys, xs)]
L['lava_colors'] = {'base': '#CC785F', 'hl': '#CCA092', 'blob': '#FFE08A', 'spec': '#EDE9E1', 'off': '#4A3A36', 'offhl': '#5E4C46'}
L['boxes'] = boxes
L['hit_rle'] = rle
L['remote'] = R
out = 'window.LAYOUT = ' + json.dumps(L, separators=(',', ':')) + ';\n'
open('../js/layout.js', 'w').write(out)
print(len(out), 'bytes', 'runs', len(rle) // 2, list(L['ids'].keys()))
