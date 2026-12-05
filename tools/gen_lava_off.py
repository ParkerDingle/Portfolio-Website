"""Crop the lava lamp's glow area from the lamp-off renders (room_<mode>_nolava.png) and record the boxes in layout.json."""
import json, os
import numpy as np
from PIL import Image
OUTD = os.environ.get('OUTD', 'site_assets')
SITE = os.environ.get('SITE', '/home/claude/site/assets')
L = json.load(open(f'{OUTD}/layout.json'))
lx0, ly0, lx1, ly1 = L['lava']
boxes = {}
for m in ('day', 'golden', 'night', 'day_off', 'golden_off', 'night_off'):
    a = np.array(Image.open(f'{OUTD}/room_{m}.png').convert('RGB')).astype(int)
    b = np.array(Image.open(f'{OUTD}/room_{m}_nolava.png').convert('RGB')).astype(int)
    diff = np.abs(a - b).sum(2) > 0
    diff[ly0:ly1, lx0:lx1] = False
    ys, xs = np.nonzero(diff)
    box = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    crop = np.zeros((box[3] - box[1], box[2] - box[0], 4), np.uint8)
    crop[..., :3] = b[box[1]:box[3], box[0]:box[2]]
    crop[..., 3] = np.where(diff[box[1]:box[3], box[0]:box[2]], 255, 0)
    Image.fromarray(crop, 'RGBA').save(f'{SITE}/lava_off_{m}.png', optimize=True)
    boxes[m] = box
L['lava_off'] = boxes
json.dump(L, open(f'{OUTD}/layout.json', 'w'))
print(boxes)
