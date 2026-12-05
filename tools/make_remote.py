import json, math
import numpy as np
from PIL import Image
from pxlib import Canvas, C, sh, dil, edge_out, edge_in, cel
W, H = 400, 225
OUT = '#232832'
cv = Canvas(W, H)
code = open('remote_code.py').read()
exec(code, dict(globals(), cv=cv, np=np))
ys, xs = np.nonzero(cv.alpha)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
rgba = np.zeros((H, W, 4), np.uint8)
rgba[..., :3] = np.clip(cv.img, 0, 255).astype(np.uint8)
rgba[..., 3] = cv.alpha * 255
spr = Image.fromarray(rgba[y0:y1, x0:x1], 'RGBA')
sw, shh = spr.size
print('sprite', sw, shh)
spr.save('site_assets/remote.png')
# rotated frames around the bottom-center pivot (RotSprite-lite: 8x nearest, rotate, sample block centers)
FW, FH = 112, shh + 6
PX, PY = FW // 2, FH - 1
pad = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
pad.paste(spr, (PX - sw // 2, PY - shh + 1))
K = 8
big = pad.resize((FW * K, FH * K), Image.NEAREST)
angles = list(range(-28, 29, 4))
sheet = Image.new('RGBA', (FW * len(angles), FH), (0, 0, 0, 0))
tips = []
tip0 = (x0 + (338 + 359) / 2 - x0 - sw / 2 + PX, PY - shh + 1)   # tip center in padded frame coords
for i, a in enumerate(angles):
    r = big.rotate(-a, resample=Image.NEAREST, center=(PX * K + K / 2, PY * K + K / 2))
    arr = np.array(r)
    small = arr[K // 2::K, K // 2::K]
    small[..., 3] = np.where(small[..., 3] > 127, 255, 0)
    sheet.paste(Image.fromarray(small, 'RGBA'), (i * FW, 0))
    th = math.radians(a)
    dx, dy = tip0[0] - PX, tip0[1] - PY
    tips.append([round(PX + dx * math.cos(th) - dy * math.sin(th), 1), round(PY + dx * math.sin(th) + dy * math.cos(th), 1)])
sheet.save('site_assets/remote_sheet.png', optimize=True)
json.dump({'fw': FW, 'fh': FH, 'pivot': [PX, PY], 'angles': angles, 'tips': tips}, open('site_assets/remote.json', 'w'))
sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save('z_remote_sheet.png')
print('frames', len(angles))
