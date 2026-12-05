"""Parker's portfolio bedroom, pixel-art v3 (400x225 native, shown at 4x = 1600x900)."""
import math
import random
import numpy as np
from pxlib import Canvas, C, sh, dil, dil8, ero, edge_out, edge_in, cel
from whiskey_sprite import make_whiskey

import os, json
W, H = 400, 225
MODE = os.environ.get('MODE', 'day')          # day | golden | night
LAVA_OFF = os.environ.get('LAVA_OFF') == '1'   # render without the lava lamp's glow
LIGHTS_ON = os.environ.get('LIGHTS', 'on') != 'off'   # the room's ceiling light (the wall switch)
SUFFIX = '' if LIGHTS_ON else '_off'
cv = Canvas(W, H, bg='#000000')
HIT = np.zeros((H, W), np.uint8)
HIT_IDS = {}
EMIT = np.zeros((H, W), bool)
LAYOUT = {'native': [W, H]}


def tag(name, mask, grow=True):
    if name not in HIT_IDS:
        HIT_IDS[name] = len(HIT_IDS) + 1
    m = dil(mask) if grow else mask
    HIT[m] = HIT_IDS[name]

XX, YY = cv.XX, cv.YY
rng = random.Random(7)

VPX, VPY = 200.0, 92.0
BWL, BWR = 52, 348          # back wall x range
CEIL, FLOOR = 8, 140        # back wall top / bottom
OUT = '#232832'             # general object outline (dark plum)
WOUT = '#52607A'            # outline for things on the periwinkle wall


def side_y(yb, x):
    """screen y on a side wall at column x for a point at back-wall height yb"""
    if x < BWL:
        s = (VPX - x) / (VPX - BWL)
    elif x > BWR:
        s = (x - VPX) / (BWR - VPX)
    else:
        s = 1.0
    return VPY + (yb - VPY) * s


def colmask(fn_top, fn_bot, x0, x1):
    m = np.zeros((H, W), bool)
    for x in range(x0, x1):
        t, b = fn_top(x), fn_bot(x)
        m[max(0, int(math.ceil(t - 0.5))):max(0, int(math.ceil(b - 0.5))), x] = True
    return m


# =====================================================================  ceiling
cv.fill(cv.rect(0, 0, W, H), '#A8AFBB')
cv.fill(cv.rect(0, 0, W, 4), '#C4CAD5')

# =====================================================================  walls
BANDS = [  # (from, to, back, left, right)
    (CEIL, 99, '#7C8CA9', '#71809D', '#687894'),
    (99, 103, '#96B686', '#88A679', '#7E9B70'),
    (103, 134, '#56678A', '#4D5D7F', '#465676'),
    (134, 140, '#CBCFD5', '#C2C6CE', '#B7BDC7'),
]
for (a, b, cb, cl, cr) in BANDS:
    cv.fill(cv.rect(BWL, a, BWR, b), cb)
    cv.fill(colmask(lambda x: side_y(a, x), lambda x: side_y(b, x), 0, BWL), cl)
    cv.fill(colmask(lambda x: side_y(a, x), lambda x: side_y(b, x), BWR, W), cr)

backwall = cv.rect(BWL, CEIL, BWR, FLOOR)
leftwall = colmask(lambda x: side_y(CEIL, x), lambda x: side_y(FLOOR, x), 0, BWL)
rightwall = colmask(lambda x: side_y(CEIL, x), lambda x: side_y(FLOOR, x), BWR, W)

# ceiling contact shadow
cv.fill(cv.rect(BWL, CEIL, BWR, CEIL + 2), '#6D7C99')
cv.fill(cv.rect(BWL, CEIL + 2, BWR, CEIL + 3), '#7584A1')
for x in range(0, BWL):
    y = int(side_y(CEIL, x) + 0.5)
    cv.fill(cv.rect(x, max(0, y), x + 1, max(0, y + 2)), '#66758F')
for x in range(BWR, W):
    y = int(side_y(CEIL, x) + 0.5)
    cv.fill(cv.rect(x, max(0, y), x + 1, max(0, y + 2)), '#5E6D88')

# wallpaper: tiny four-point sparkles, staggered
for j, y in enumerate(range(CEIL + 10, 96, 14)):
    for x in range(BWL + 8 + (j % 2) * 9, BWR - 4, 18):
        cv.px(x, y, '#8E9DB6')
        cv.pts([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], '#8594AF')
for x in range(4, BWL - 2, 12):
    for yb in range(CEIL + 16, 96, 14):
        y = int(side_y(yb, x))
        cv.px(x, y, '#7A89A5')
for x in range(BWR + 6, W, 12):
    for yb in range(CEIL + 16, 96, 14):
        y = int(side_y(yb, x))
        cv.px(x, y, '#71809C')

# chair rail detail (lime): highlight + shadow + drop shadow
cv.fill(cv.rect(BWL, 99, BWR, 100), '#B2C6A7')
cv.fill(cv.rect(BWL, 102, BWR, 103), '#739065')
cv.fill(cv.rect(BWL, 103, BWR, 105), '#44547A')
# beadboard grooves on wainscot
for x in range(BWL + 3, BWR, 7):
    cv.fill(cv.rect(x, 105, x + 1, 134), '#485879')
    cv.fill(cv.rect(x + 1, 105, x + 2, 134), '#64759A')
# baseboard: cap + shadow
cv.fill(cv.rect(BWL, 134, BWR, 135), '#EDE9E1')
cv.fill(cv.rect(BWL, 135, BWR, 136), '#B6BCC6')
cv.fill(cv.rect(BWL, 139, BWR, 140), '#969CA6')
# side-wall versions (column-wise)
for x in list(range(0, BWL)) + list(range(BWR, W)):
    left = x < BWL
    for yb, c in ((99, '#A4BD98' if left else '#97B18A'), (102, '#68825B' if left else '#607854'),
                  (134, '#E9E6DE' if left else '#C7CAD1'), (139, '#8A919C' if left else '#838995')):
        y0 = int(side_y(yb, x) + 0.5)
        y1 = max(y0 + 1, int(side_y(yb + 1, x) + 0.5))
        cv.fill(cv.rect(x, y0, x + 1, y1), c)
    # drop shadow under the rail
    y0 = int(side_y(103, x) + 0.5)
    cv.fill(cv.rect(x, y0, x + 1, y0 + 2), '#63738F' if left else '#5C6C87')
for x in range(3, BWL, 6):
    cv.fill(cv.rect(x, int(side_y(105, x) + .5), x + 1, int(side_y(134, x) + .5)), '#657590')
for x in range(BWR + 4, W, 6):
    cv.fill(cv.rect(x, int(side_y(105, x) + .5), x + 1, int(side_y(134, x) + .5)), '#5D6D89')

# wall corners
cv.fill(cv.rect(BWL, CEIL, BWL + 1, FLOOR), '#6C7D99')
cv.fill(cv.rect(BWR - 1, CEIL, BWR, FLOOR), '#6C7D99')

# =====================================================================  floor (boards converge to the vanishing point)
floor = (cv.rect(BWL, FLOOR, BWR, H)) | colmask(lambda x: side_y(FLOOR, x), lambda x: H, 0, BWL) \
    | colmask(lambda x: side_y(FLOOR, x), lambda x: H, BWR, W)
u = (XX + 0.5 - VPX) * (FLOOR - VPY) / np.maximum(YY + 0.5 - VPY, 1)   # x on the back-wall baseline
BOARD = 11.0
bidx = np.floor((u + 1000) / BOARD).astype(int)
BCOL = ['#A97546', '#A16D40', '#AD7C4D', '#9F6B3E', '#A87445', '#A36F42']
for k in range(bidx.min(), bidx.max() + 1):
    cv.fill(floor & (bidx == k), BCOL[(k * 7) % len(BCOL)])
gap = floor & (np.concatenate([np.zeros((H, 1), bool), bidx[:, 1:] != bidx[:, :-1]], 1))
cv.fill(gap, '#603928')
cv.fill(floor & sh(gap, 1, 0) & ~gap, '#B58352')
# end joints: staggered across boards, spaced in depth
v = 1.0 / np.maximum(YY + 0.5 - VPY, 1)
offs = {k: rng.random() for k in range(bidx.min(), bidx.max() + 1)}
offarr = np.vectorize(lambda k: offs[k])(bidx)
jv = np.floor(v * 150 + offarr * 3)
joint = floor & (jv != np.concatenate([jv[:1], jv[:-1]], 0)) & ~gap
cv.fill(joint, '#693F2B')
cv.fill(floor & sh(joint, 0, 1) & ~joint & ~gap, '#B88957')
# a few knots / grain dashes
for _ in range(70):
    x = rng.randrange(0, W)
    y = rng.randrange(FLOOR + 3, H)
    if floor[y, x] and not gap[y, x]:
        L = 1 + int((y - VPY) / 30)
        dx = (x - VPX) / (y - VPY)
        for i in range(L):
            xx, yy = int(round(x + dx * i)), y + i
            if 0 <= xx < W and yy < H and floor[yy, xx] and not gap[yy, xx]:
                cv.darken(cv.rect(xx, yy, xx + 1, yy + 1), 0.9, '#5A3020', 0.1)
# ambient occlusion along the walls
cv.darken(floor & cv.rect(0, FLOOR, W, FLOOR + 3), 0.8)
cv.darken(floor & cv.rect(0, FLOOR + 3, W, FLOOR + 5) & (cv.BM < 0.5), 0.88)
for x in range(0, BWL):
    y = side_y(FLOOR, x)
    cv.darken(cv.rect(x, int(y), x + 1, int(y) + 3), 0.8)
for x in range(BWR, W):
    y = side_y(FLOOR, x)
    cv.darken(cv.rect(x, int(y), x + 1, int(y) + 3), 0.8)

# warm sunlight patch from the window (with window-cross shadow)
patch = cv.poly([(80, 142), (132, 142), (186, 194), (122, 194)]) & floor
mull_v = cv.poly([(105, 142), (108, 142), (155, 194), (151, 194)])
mull_h = cv.rect(0, 160, W, 163)
lit = patch & ~mull_v & ~mull_h
if MODE == 'day':
    cv.blend(lit, '#FFD9A0', 0.42)
    cv.blend(lit & ero(ero(lit)), '#FFE9C2', 0.18)
    cv.blend(edge_in(lit) & (cv.BM < 0.5), '#A97546', 0.4)
    warm = cv.ell(96, 70, 80, 70) & (backwall | leftwall)
    cv.blend(warm, '#FFE2B8', 0.07)
    cv.blend(cv.ell(96, 70, 55, 50) & (backwall | leftwall), '#FFE2B8', 0.05)
elif MODE == 'golden':
    lit = cv.poly([(84, 142), (132, 142), (214, 190), (150, 190)]) & floor & ~cv.poly([(106, 142), (109, 142), (184, 190), (179, 190)]) & ~cv.rect(0, 158, W, 161)
    cv.blend(lit, '#FFA45C', 0.42)
    cv.blend(lit & ero(ero(lit)), '#FFC07A', 0.16)
    cv.blend(edge_in(lit) & (cv.BM < 0.5), '#A0603A', 0.4)
    warm = cv.ell(96, 70, 90, 80) & (backwall | leftwall)
    cv.blend(warm, '#FFB070', 0.10)


# =====================================================================  window (left of center), curtains, sill
WX0, WY0, WX1, WY1 = 64, 22, 128, 88
glass = cv.rect(WX0 + 4, WY0 + 4, WX1 - 4, WY1 - 4)
# sky by time of day
if MODE == 'day':
    SKY = ['#78C0F0', '#8CCBF3', '#A3D7F7', '#BCE4FA', '#D2EEFB']
    CLOUD, CLOUD_SH = '#FFFFFF', '#DDEEFB'
    HILL, HILL_HL = '#8FCB7A', '#B4E290'
    TREE = ['#2F6E48', '#3E8452', '#4F9A5A', '#6DB565', '#8FCE74']
    FENCE, FENCE_SH, GROUND = '#F7F4FF', '#DAD6EE', '#7DBF6A'
elif MODE == 'golden':
    SKY = ['#C9737A', '#E08A70', '#F0A574', '#F8BF82', '#FBD49A']
    CLOUD, CLOUD_SH = '#FFD6B8', '#E9A890'
    HILL, HILL_HL = '#7C9A5E', '#A7B86E'
    TREE = ['#2C4A34', '#3A5C3C', '#4D7044', '#6B8A4E', '#8FA65C']
    FENCE, FENCE_SH, GROUND = '#F6DCC6', '#D9B49E', '#6E8E50'
else:
    SKY = ['#10162C', '#141C36', '#192342', '#1E2B4E', '#24345C']
    CLOUD, CLOUD_SH = '#27335A', '#222C4E'
    HILL, HILL_HL = '#1B2E24', '#24392C'
    TREE = ['#0C1912', '#112219', '#162B1F', '#1C3426', '#223D2C']
    FENCE, FENCE_SH, GROUND = '#55607A', '#465068', '#16261C'
for (y0, y1, c) in zip((WY0, 36, 48, 60, 72), (36, 48, 60, 72, WY1), SKY):
    cv.fill(glass & cv.rect(0, y0, W, y1), c)
if MODE == 'golden':
    sun = cv.ell(110, 64, 5, 5) & glass
    cv.blend(dil8(dil8(sun)) & glass, '#FFE2A0', 0.45)
    cv.fill(sun, '#FFF0C2')
if MODE == 'night':
    srng = random.Random(3)
    for _ in range(26):
        x = srng.randrange(WX0 + 5, WX1 - 5)
        y = srng.randrange(WY0 + 5, 66)
        cv.px(x, y, srng.choice(['#C9D4F2', '#8C9AC8', '#FFFFFF']))
    moon = cv.ell(84, 34, 4, 4) & glass
    cv.blend(dil8(dil8(moon)) & glass, '#C9D4F2', 0.18)
    cv.fill(moon, '#F2EED8')
    cv.fill(moon & ~sh(moon, -1, -1), '#D6D0B4')
    cv.px(83, 33, '#DCD6BC')
# clouds
for (cx, cy, rx, ry) in ((82 if MODE != 'night' else 104, 36, 7, 3), (88 if MODE != 'night' else 110, 34, 5, 3.5),
                         (93 if MODE != 'night' else 115, 37, 6, 2.6), (110 if MODE != 'golden' else 86, 46, 6, 2.6), (115 if MODE != 'golden' else 91, 44.5, 4, 2.8)):
    m = cv.ell(cx, cy, rx, ry) & glass
    cv.fill(m, CLOUD)
    cv.fill(m & ~sh(m, 0, -1), CLOUD_SH)
# hills + trees
hills = cv.poly([(60, 76), (80, 70), (100, 73), (118, 68), (132, 72), (132, 90), (60, 90)]) & glass
cv.fill(hills, HILL)
cv.fill(hills & ~sh(hills, 0, 1), HILL_HL)
for (cx, cy, r) in ((73, 72, 5), (79, 70, 6), (86, 73, 4), (113, 69, 5), (119, 71, 6), (124, 73, 4)):
    m = cv.ell(cx, cy, r, r * 1.1) & glass
    cel(cv, m, TREE, mid=1, sh_=1)
fence = glass & cv.rect(0, 78, W, 84)
cv.fill(fence & cv.rect(0, 79, W, 80), FENCE)
cv.fill(fence & cv.rect(0, 82, W, 83), FENCE)
for x in range(WX0 + 5, WX1 - 4, 4):
    cv.fill(glass & cv.rect(x, 77, x + 2, 84), FENCE)
    cv.px(x, 77, FENCE_SH)
cv.fill(glass & cv.rect(0, 84, W, 90), GROUND)
if MODE == 'night':   # a neighbor's lit window far away
    cv.fill(glass & cv.rect(116, 75, 119, 77), '#FFD27A')
GLASS = glass.copy()
# glass sheen
for i in range(0, 14):
    cv.blend(glass & cv.rect(WX0 + 8 + i, WY0 + 6 + i * 2 - 0, WX0 + 10 + i, WY0 + 8 + i * 2), '#FFFFFF', 0.28 if MODE != 'night' else 0.08)
# frame + mullions
frame = cv.rect(WX0, WY0, WX1, WY1) & ~glass
mull = cv.rect(94, WY0, 98, WY1) | cv.rect(WX0, 53, WX1, 56)
fr = frame | (mull & cv.rect(WX0, WY0, WX1, WY1))
GLASS &= ~fr
cel(cv, fr, ['#A9A7CE', '#C9C7E6', '#F1F0FB', '#FFFFFF', '#FFFFFF'], mid=0, hi=1, sh_=1)
cv.fill(edge_in(glass) & sh(frame, 1, 1) & glass, {'day': '#5D8FC0', 'golden': '#B7685E', 'night': '#0B1022'}[MODE])   # inner shadow of frame on glass (top/left), matched to the sky
cv.fill(edge_out(cv.rect(WX0, WY0, WX1, WY1)), WOUT)
# sill
sill = cv.rect(WX0 - 6, WY1, WX1 + 6, WY1 + 3)
cv.fill(sill, '#F4F3FC')
cv.fill(sill & cv.rect(0, WY1, W, WY1 + 1), '#FFFFFF')
cv.fill(cv.rect(WX0 - 6, WY1 + 3, WX1 + 6, WY1 + 5), '#CFCDEA')
cv.fill(edge_out(cv.rect(WX0 - 6, WY1, WX1 + 6, WY1 + 5)) & ~cv.rect(0, 0, W, WY1), WOUT)
cv.fill(cv.rect(WX0 - 5, WY1 + 6, WX1 + 5, WY1 + 7), '#7F8AD8')   # shadow on wall under sill

# pothos in a pink pot on the sill (left) + green glass orb (right)
pot = cv.poly([(73, 79), (85, 79), (84, 88), (74, 88)])
cel(cv, pot, ['#905746', '#A76C5A', '#C08675', '#CCA092', '#CCAA9F'], mid=2, sh_=2)
cv.fill(cv.rect(72, 78, 86, 80), '#CCA89E')
cv.fill(cv.rect(72, 80, 86, 81), '#A76C5A')
cv.fill(edge_out(pot | cv.rect(72, 78, 86, 81)), OUT)
LEAF = ['#2C6B42', '#3D8650', '#55A55D', '#7BC66A', '#A9E486']


def leaf(x, y, d=1, s=1.0):
    """small heart-ish pothos leaf pointing in direction d (-1 left, 1 right)"""
    m = cv.ell(x, y, 2.4 * s, 1.8 * s) | cv.ell(x + d * 1.6 * s, y + 0.4, 1.6 * s, 1.3 * s)
    return m


leaves = np.zeros((H, W), bool)
for (x, y, d) in ((75, 76, -1), (79, 74, 1), (83, 76, 1), (77, 72, -1), (81, 71, 1), (86, 78, 1), (71, 78, -1)):
    leaves |= leaf(x, y, d)
vine = cv.thick_line([(73, 81), (69, 86), (68, 92), (70, 98), (68, 103)], 0.5) | cv.thick_line([(85, 81), (88, 87), (88, 94)], 0.5)
cv.fill(vine, '#3D8650')
for (x, y, d) in ((68, 90, -1), (70, 96, 1), (67, 101, -1), (89, 90, 1), (87, 95, -1)):
    leaves |= leaf(x, y, d, 0.85)
cel(cv, leaves, LEAF, mid=1, sh_=1)
cv.fill(edge_out(leaves) & ~pot & ~vine, '#1E4A30')
for (x, y) in ((75, 76), (79, 74), (83, 76), (81, 71)):
    cv.px(x, y, '#2C6B42')
orb = cv.ell(118, 85, 3.2, 3.2)
cel(cv, orb, ['#4F9A1F', '#779568', '#8CAF7B', '#A6C498', '#BECCB8'], mid=1, sh_=1)
cv.fill(edge_out(orb) & ~sill, '#2E5A18')
cv.px(117, 83, '#EDE9E1')

# curtain rod + pink curtains tied back with lime ties
cv.fill(cv.rect(56, 16, 137, 18), '#CACED4')
cv.fill(cv.rect(56, 18, 137, 19), '#888F9B')
for (cx) in (55, 137):
    b = cv.ell(cx, 17, 2.2, 2.2)
    cel(cv, b, ['#6B7380', '#888F9B', '#C1C5CD', '#EDE9E1', '#EDE9E1'], mid=1, sh_=1)
    cv.fill(edge_out(b), WOUT)
PINK = ['#874D3B', '#A66653', '#BE8573', '#C69E91', '#CCAA9F']


def curtain(pts, folds, tie_y, tie_x0, tie_x1):
    m = cv.poly(pts)
    cel(cv, m, PINK, mid=2, sh_=1)
    for (x0, y0, x1, y1) in folds:
        cv.line(x0, y0, x1, y1, PINK[1])
        cv.line(x0 + 1, y0, x1 + 1, y1, PINK[3])
    cv.fill(edge_out(m), '#583125')
    tie = cv.rect(tie_x0, tie_y, tie_x1, tie_y + 3) & dil(m)
    cv.fill(tie, '#96B686')
    cv.fill(tie & cv.rect(0, tie_y, W, tie_y + 1), '#B2C6A7')
    cv.fill(tie & cv.rect(0, tie_y + 2, W, tie_y + 3), '#6F8B61')
    return m


cur1 = curtain([(56, 19), (73, 19), (70, 40), (66, 60), (67, 64), (71, 86), (73, 100), (55, 100), (56, 64), (57, 60)],
        [(60, 21, 60, 58), (65, 21, 63, 58), (69, 22, 66, 56), (60, 66, 60, 98), (64, 66, 66, 98)], 59, 55, 69)
cur2 = curtain([(119, 19), (136, 19), (136, 60), (137, 64), (138, 100), (120, 100), (122, 86), (126, 64), (127, 60), (123, 40)],
        [(132, 21, 132, 58), (127, 21, 129, 58), (123, 22, 126, 56), (132, 66, 132, 98), (128, 66, 126, 98)], 59, 124, 138)

tag('window', cv.rect(WX0 - 6, WY0, WX1 + 6, WY1 + 5) | cur1 | cur2 | cv.rect(56, 15, 138, 19) | leaves | vine | orb | pot)
LAYOUT['window'] = [WX0 + 4, WY0 + 4, WX1 - 4, WY1 - 4]
# light switch
sw = cv.rect(141, 90, 147, 99)
cel(cv, sw, ['#969CA6', '#C1C6CE', '#EAE6DF', '#EDE9E1', '#EDE9E1'], mid=0, sh_=1)
cv.fill(edge_out(sw), WOUT)
cv.fill(cv.rect(143, 93, 145, 96), '#B6BCC6')
tag('switch', sw | cv.rect(140, 89, 148, 100), grow=False)
cv.px(143, 93, '#EDE9E1')

# =====================================================================  string lights along the ceiling
hooks = [54, 102, 152, 200, 248, 298, 346]
BULBS = ['#FFC979', '#FFE6B0', '#F2A65E', '#FFD58A', '#FFF1CF']
bi = 0
for a, b in zip(hooks[:-1], hooks[1:]):
    pts = []
    for i in range(0, 25):
        t = i / 24
        x = a + (b - a) * t
        y = CEIL + 3 + 7 * 4 * t * (1 - t)
        pts.append((x, y))
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        cv.line(x0, y0, x1, y1, '#383F4A')
    for i in range(2, 24, 5):
        x, y = pts[i]
        x, y = int(round(x)), int(round(y)) + 1
        c = BULBS[bi % len(BULBS)]
        bi += 1
        glow = cv.ell(x + 0.5, y + 1.5, 3.6, 3.6)
        cv.blend(glow & ~cv.rect(x - 1, y, x + 2, y + 3), c, 0.22)
        cv.px(x, y, '#383F4A')
        cv.fill(cv.rect(x - 1, y + 1, x + 2, y + 3), c)
        cv.px(x - 1, y + 1, '#EDE9E1')
        EMIT[y + 1:y + 3, x - 1:x + 2] = True
        LAYOUT.setdefault('bulbs', []).append([x, y + 1, c])

# =====================================================================  posters (original designs in the spirit of his two favorite films)
def poster_frame(x0, y0, x1, y1, frame='#15181D', hl='#3D434E'):
    m = cv.rect(x0, y0, x1, y1)
    cv.fill(cv.rect(x0 + 2, y1, x1 + 2, y1 + 2), '#7384A0')   # drop shadow on wall
    cv.fill(cv.rect(x1, y0 + 2, x1 + 2, y1), '#7384A0')
    cv.fill(m & ~cv.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1), frame)
    cv.fill(cv.rect(x0, y0, x1, y0 + 1), hl)
    return cv.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1)


# ---- Poster 1: neon-noir rain, a gold coin, a lone figure walking his dog (John Wick spirit)
P1 = poster_frame(139, 22, 171, 66)
tag('poster_noir', cv.rect(139, 22, 171, 66))
x0, y0 = 140, 23
for (a, b, c) in ((0, 8, '#120B2A'), (8, 16, '#1A0F38'), (16, 24, '#251246'), (24, 30, '#371552'), (30, 43, '#1B0E30')):
    cv.fill(P1 & cv.rect(0, y0 + a, W, y0 + b), c)
cv.dith(P1 & cv.rect(0, y0 + 7, W, y0 + 9), '#1A0F38', 0.5)
cv.dith(P1 & cv.rect(0, y0 + 15, W, y0 + 17), '#251246', 0.5)
cv.dith(P1 & cv.rect(0, y0 + 23, W, y0 + 25), '#371552', 0.5)
# gold coin (generic: ring + star)
coin = cv.ell(155.5, 36, 7.2, 7.2)
cel(cv, coin, ['#7A4E14', '#B07A26', '#E2AE45', '#F6D47A', '#FFF0B8'], mid=2, sh_=1)
ring = cv.ell(155.5, 36, 5.2, 5.2) & ~cv.ell(155.5, 36, 4.2, 4.2)
cv.fill(ring, '#B07A26')
star = [(155, 32), (156, 32), (155, 33), (156, 33), (153, 34), (154, 34), (155, 34), (156, 34), (157, 34), (158, 34),
        (154, 35), (155, 35), (156, 35), (157, 35), (154, 36), (157, 36), (153, 37), (158, 37)]
cv.pts(star, '#8A5A18')
cv.pts([(154, 31), (152, 33)], '#FFF6D0')
cv.blend(dil8(dil8(coin)) & ~coin & P1, '#F0B848', 0.18)
# skyline
sky_m = np.zeros((H, W), bool)
for (bx, bw, bh) in ((140, 5, 12), (145, 4, 17), (149, 6, 10), (155, 3, 20), (158, 5, 14), (163, 4, 18), (167, 4, 11)):
    sky_m |= cv.rect(bx, y0 + 43 - 8 - bh, bx + bw, y0 + 43 - 8)
sky_m &= P1
sky_m &= ~cv.rect(150, y0 + 18, 161, y0 + 35) & ~dil(coin)
cv.fill(sky_m, '#0C0818')
alley = P1 & cv.rect(150, y0 + 18, 161, y0 + 35) & ~cv.ell(155.5, y0 + 13, 7.2, 7.2)
for (a_, b_, c_) in ((18, 23, '#4A1A56'), (23, 27, '#6E2068'), (27, 31, '#9A2C78'), (31, 35, '#C23A86')):
    cv.fill(alley & cv.rect(0, y0 + a_, W, y0 + b_), c_)
cv.dith(alley & cv.rect(0, y0 + 22, W, y0 + 24), '#4A1A56', 0.5)
cv.dith(alley & cv.rect(0, y0 + 26, W, y0 + 28), '#6E2068', 0.5)
cv.dith(alley & cv.rect(0, y0 + 30, W, y0 + 32), '#9A2C78', 0.5)
for _ in range(26):
    x = rng.randrange(140, 170)
    y = rng.randrange(y0 + 15, y0 + 35)
    if sky_m[y, x] and sky_m[y, x - 1] and sky_m[y, x + 1]:
        cv.px(x, y, rng.choice(['#F2B655', '#FF5FA8', '#F2B655', '#7FE7F0']))
# wet street + reflections
street = P1 & cv.rect(0, y0 + 35, W, y0 + 43)
cv.fill(street, '#140B26')
for x in range(141, 170, 3):
    cv.px(x, y0 + 37 + (x % 2), '#5A1E5E')
cv.fill(P1 & cv.rect(0, y0 + 35, W, y0 + 36), '#FF5FA8')
# lone figure in a dark suit with his dog, backlit by a magenta neon sign (original composition)
neon = cv.rect(164, y0 + 14, 166, y0 + 27)
cv.blend(dil8(dil8(neon)) & P1, '#FF5FA8', 0.35)
cv.fill(neon, '#FF8FC8')
cv.fill(neon & cv.rect(164, 0, 165, H), '#FFD6EA')
cv.blend(cv.ell(155.5, y0 + 31, 9, 5) & P1, '#FF5FA8', 0.18)
FIG = ['.##.',
       '####',
       '###.',
       '.##.',
       '####',
       '####',
       '####',
       '####',
       '.##.',
       '.##.',
       '.##.',
       '.#.#',
       '.#.#']
for j, row in enumerate(FIG):
    for i, ch in enumerate(row):
        if ch == '#':
            cv.px(153 + i, y0 + 22 + j, '#05030A')
# magenta rim light on the figure's right edge
cv.pts([(157, y0 + 23), (157, y0 + 26), (157, y0 + 27), (157, y0 + 28), (157, y0 + 29), (156, y0 + 31), (156, y0 + 33)], '#C23A86')
# the dog
DOG = ['.....##',
       '#....###',
       '.######.',
       '.######.',
       '.#.#..#.']
for j, row in enumerate(DOG):
    for i, ch in enumerate(row):
        if ch == '#':
            cv.px(158 + i, y0 + 30 + j, '#05030A')
cv.pts([(164, y0 + 30), (165, y0 + 31)], '#C23A86')
cv.pts([(154, y0 + 36), (155, y0 + 37), (159, y0 + 36), (162, y0 + 36)], '#3A1544')
# rain
for _ in range(40):
    x = rng.randrange(140, 170)
    y = rng.randrange(y0, y0 + 34)
    cv.blend(cv.rect(x, y, x + 1, y + 2) & P1 & ~coin, '#B07CFF', 0.35)
# title bars (abstract, no real title)
cv.fill(P1 & cv.rect(145, y0 + 38, 166, y0 + 40), '#F3EEFF')
cv.fill(P1 & cv.rect(149, y0 + 41, 162, y0 + 42), '#FF5FA8')
for x in range(146, 166, 3):
    cv.px(x, y0 + 38, '#140B26')

# ---- Poster 2: glowing grid horizon, a halo ring and two light trails (Tron: Legacy spirit)
P2 = poster_frame(229, 22, 261, 66, frame='#1A1626', hl='#4A4466')
tag('poster_grid', cv.rect(229, 22, 261, 66))
x0, y0 = 230, 23
cv.fill(P2, '#03060E')
hz = y0 + 24
cv.fill(P2 & cv.rect(0, hz - 6, W, hz), '#071526')
cv.fill(P2 & cv.rect(0, hz - 3, W, hz), '#0B2236')
cv.dith(P2 & cv.rect(0, hz - 8, W, hz - 6), '#071526', 0.5)
# perspective grid
gm = P2 & cv.rect(0, hz, W, y0 + 36)
cv.fill(gm, '#020910')
gcx = 245.5
for k in range(-9, 10):
    for y in range(hz, y0 + 36):
        x = int(round(gcx + k * 1.6 * (y - hz + 1.2)))
        if P2[y, x] if 0 <= x < W else False:
            cv.px(x, y, '#1689A8' if abs(k) > 2 else '#24B5D6')
yy_ = hz + 0.5
step = 1.0
while yy_ < y0 + 36:
    cv.fill(P2 & cv.rect(0, int(yy_), W, int(yy_) + 1), '#1C9EC2')
    step *= 1.45
    yy_ += step
cv.fill(P2 & cv.rect(0, hz, W, hz + 1), '#9FF6FF')
cv.fill(P2 & cv.rect(241, hz - 1, 251, hz), '#FF9A3C')
# halo ring
ring = cv.ell(245.5, y0 + 12, 7.5, 7.5) & ~cv.ell(245.5, y0 + 12, 6.2, 6.2)
cv.blend(dil8(dil8(ring)) & P2, '#2AC6E6', 0.3)
cv.fill(ring, '#7DF9FF')
cv.fill(ring & cv.rect(0, 0, 245, y0 + 12), '#D8FFFF')
cv.fill(cv.ell(245.5, y0 + 12, 2.5, 2.5), '#0E3C52')
cv.px(245, y0 + 12, '#7DF9FF')
# two light trails racing toward the horizon
for (pts, c, glow) in (([(233, y0 + 35), (240, y0 + 30), (244, hz + 2)], '#7DF9FF', '#2AC6E6'),
                       ([(259, y0 + 34), (251, y0 + 29), (247, hz + 2)], '#FFB066', '#FF7A1A')):
    m = cv.thick_line(pts, 0.6) & P2
    cv.blend(dil(m) & P2, glow, 0.5)
    cv.fill(m, c)
# a lone figure standing on the grid, outlined in cyan
FIG2 = ['.#.', '###', '###', '###', '.#.', '#.#', '#.#']
for j, row in enumerate(FIG2):
    for i, ch in enumerate(row):
        if ch == '#':
            cv.px(244 + i, hz - 4 + j, '#020408')
f2 = np.zeros((H, W), bool)
for j, row in enumerate(FIG2):
    for i, ch in enumerate(row):
        if ch == '#':
            f2[hz - 4 + j, 244 + i] = True
cv.blend(dil8(dil8(f2)) & ~f2 & P2, '#2AC6E6', 0.35)
cv.fill(edge_out(f2) & P2 & ~f2, '#7DF9FF')
cv.fill(f2, '#020408')
# stars
for (x, y) in ((233, y0 + 3), (238, y0 + 7), (253, y0 + 4), (257, y0 + 9), (235, y0 + 15), (258, y0 + 17)):
    cv.px(x, y, '#9FB8D8')
# title bars
cv.fill(P2 & cv.rect(234, y0 + 38, 257, y0 + 40), '#BFFBFF')
cv.fill(P2 & cv.rect(239, y0 + 41, 252, y0 + 42), '#FF9A3C')
for x in range(235, 257, 3):
    cv.px(x, y0 + 39, '#03060E')

# =====================================================================  clock (lime Y2K)
clk = cv.ell(200.5, 33.5, 11, 11)
cv.fill(cv.ell(202, 35.5, 11, 11) & ~clk, '#7786A1')
cel(cv, clk, ['#5B7250', '#739065', '#96B686', '#AEC4A3', '#BECCB8'], mid=2, sh_=1)
face = cv.ell(200.5, 33.5, 8.2, 8.2)
cv.fill(face, '#EDE9E1')
cv.fill(face & ~sh(face, -1, -1), '#C6CAD0')
for ang in range(0, 360, 30):
    r = 6.6
    x = int(round(200 + r * math.sin(math.radians(ang))))
    y = int(round(33 - r * math.cos(math.radians(ang))))
    cv.px(x, y, '#5B6880' if ang % 90 else '#232832')
cv.fill(edge_out(clk), OUT)
tag('clock', clk)
LAYOUT['clock'] = [200, 33]

# =====================================================================  shelf with certification trophies (right)
SH_Y = 52
shelf = cv.rect(280, SH_Y, 342, SH_Y + 4)
cv.fill(cv.rect(282, SH_Y + 4, 342, SH_Y + 7), '#7384A0')
cv.fill(shelf, '#CCD0D7')
cv.fill(shelf & cv.rect(0, SH_Y, W, SH_Y + 1), '#EDE9E1')
cv.fill(shelf & cv.rect(0, SH_Y + 3, W, SH_Y + 4), '#98A0AC')
cv.fill(edge_out(shelf), WOUT)
for bx in (288, 333):
    br = cv.poly([(bx, SH_Y + 4), (bx + 3, SH_Y + 4), (bx + 3, SH_Y + 11), (bx, SH_Y + 7)])
    cv.fill(br, '#96B686')
    cv.fill(edge_out(br) & ~shelf, '#5B7250')

GOLD = ['#69410C', '#97661A', '#E2AE45', '#F6D47A', '#FFF0B8']
# trophy 1: classic cup (Front-End Coding)
base1 = cv.rect(286, SH_Y - 6, 302, SH_Y)
cel(cv, base1, ['#151920', '#1E232C', '#2A313D', '#3D4554', '#515B6A'], mid=1, sh_=1)
cv.fill(cv.rect(290, SH_Y - 4, 298, SH_Y - 2), '#E2AE45')
cv.px(290, SH_Y - 4, '#FFF0B8')
stem = cv.poly([(292, SH_Y - 6), (296, SH_Y - 6), (295, SH_Y - 11), (293, SH_Y - 11)]) | cv.rect(290, SH_Y - 8, 298, SH_Y - 6)
cup = cv.poly([(286, SH_Y - 26), (302, SH_Y - 26), (301, SH_Y - 19), (297, SH_Y - 13), (291, SH_Y - 13), (287, SH_Y - 19)])
handles = (cv.ell(286, SH_Y - 21, 3.6, 4) & ~cv.ell(286, SH_Y - 21, 2, 2.4)) | (cv.ell(302, SH_Y - 21, 3.6, 4) & ~cv.ell(302, SH_Y - 21, 2, 2.4))
handles &= ~cup
cel(cv, handles, GOLD, mid=1, sh_=1)
cel(cv, stem, GOLD, mid=1, sh_=1)
cel(cv, cup, GOLD, mid=2, sh_=2)
cv.fill(cv.rect(287, SH_Y - 26, 302, SH_Y - 25), '#FFF0B8')
cv.fill(cv.rect(288, SH_Y - 24, 301, SH_Y - 23), '#97661A')
cv.pts([(289, SH_Y - 22), (289, SH_Y - 21), (290, SH_Y - 20)], '#EDE9E1')
cv.fill(edge_out(base1 | stem | cup | handles), OUT)
tag('trophy_cup', base1 | stem | cup | handles)
# trophy 2: star on a clear acrylic column (Office Suite)
base2 = cv.rect(310, SH_Y - 5, 324, SH_Y)
cel(cv, base2, ['#151920', '#1E232C', '#2A313D', '#3D4554', '#515B6A'], mid=1, sh_=1)
cv.fill(cv.rect(313, SH_Y - 3, 321, SH_Y - 2), '#B7BDC8')
col = cv.rect(314, SH_Y - 19, 320, SH_Y - 5)
cv.blend(col, '#E8F6FF', 0.55)
cv.fill(col & cv.rect(314, 0, 315, H), '#EDE9E1')
cv.fill(col & cv.rect(319, 0, 320, H), '#929DAF')
cx_, cy_ = 317, SH_Y - 25
pts = []
for i in range(10):
    r = 7.2 if i % 2 == 0 else 3.1
    a = -math.pi / 2 + i * math.pi / 5
    pts.append((cx_ + 0.5 + r * math.cos(a), cy_ + 0.5 + r * math.sin(a)))
star_m = cv.poly(pts)
cel(cv, star_m, GOLD, mid=2, sh_=1)
cv.pts([(316, cy_ - 3), (316, cy_ - 2)], '#EDE9E1')
cv.fill(edge_out(base2 | col | star_m), OUT)
tag('trophy_star', base2 | col | star_m)
# trophy 3: a gold bar-chart trophy (Data Analysis Certification)
base3 = cv.rect(327, SH_Y - 4, 342, SH_Y)
cel(cv, base3, ['#15122A', '#211D3A', '#2E2950', '#433D6E', '#5D578C'], mid=1, sh_=1)
cv.fill(cv.rect(330, SH_Y - 3, 339, SH_Y - 2), '#E2AE45')
bars3 = cv.rect(328, SH_Y - 9, 332, SH_Y - 4) | cv.rect(332, SH_Y - 14, 336, SH_Y - 4) | cv.rect(336, SH_Y - 19, 341, SH_Y - 4)
cel(cv, bars3, GOLD, mid=1, sh_=1)
for (x0, top) in ((328, SH_Y - 9), (332, SH_Y - 14), (336, SH_Y - 19)):
    cv.fill(cv.rect(x0, top, x0 + 1, SH_Y - 4), '#FFF0B8')
cv.fill(cv.rect(331, SH_Y - 9, 332, SH_Y - 4) | cv.rect(335, SH_Y - 14, 336, SH_Y - 4), '#B07A26')
arrow3 = np.zeros((H, W), bool)
for i in range(10):
    arrow3[SH_Y - 12 - i, 329 + i] = True
for (x, y) in ((337, SH_Y - 21), (336, SH_Y - 21), (338, SH_Y - 20), (338, SH_Y - 19)):
    arrow3[y, x] = True
cv.fill(edge_out(base3 | bars3 | arrow3) & ~shelf, OUT)
cv.fill(arrow3, '#F6D47A')
tag('trophy_chart', base3 | bars3 | cv.rect(328, SH_Y - 23, 341, SH_Y - 11))

# =====================================================================  Georgia Southern letterman jacket on a wall hook
# Based on GS colors: navy wool body (GS Navy), white leather sleeves, navy knit trim with white + gold stripes,
# chenille block "GS" letters (generic varsity block type, not the university's logo).
NAVY = ['#081230', '#0E1B43', '#152655', '#1F3470', '#2D4690']
LEATHER = ['#8D8AA6', '#B9B6CB', '#DEDCE8', '#F4F3F8', '#FFFFFF']
GSGOLD = '#C4A564'
GSGOLD_D = '#8E7440'
JX = 311   # center
JY = 61    # hanger hook
cv.fill(cv.rect(JX - 1, JY - 4, JX + 2, JY), '#9A9AB8')         # wall hook
cv.px(JX, JY - 4, '#E6E6F4')
cv.fill(cv.rect(JX, JY, JX + 1, JY + 3), '#5A5A7A')
# sleeves (hang beside the body, slightly flared, with creases)
sl_l = cv.poly([(JX - 18, JY + 8), (JX - 13, JY + 6), (JX - 11, JY + 28), (JX - 12, JY + 46), (JX - 23, JY + 47), (JX - 23, JY + 28)])
sl_r = cv.poly([(JX + 14, JY + 6), (JX + 19, JY + 8), (JX + 24, JY + 28), (JX + 24, JY + 47), (JX + 13, JY + 46), (JX + 12, JY + 28)])
cel(cv, sl_l, LEATHER, mid=2, sh_=2)
cel(cv, sl_r, LEATHER, mid=1, sh_=3)
for (x0, y0, x1, y1) in ((JX - 21, JY + 20, JX - 15, JY + 21), (JX - 22, JY + 36, JX - 15, JY + 37), (JX + 16, JY + 19, JX + 21, JY + 20),
                         (JX + 15, JY + 35, JX + 22, JY + 36)):
    cv.line(x0, y0, x1, y1, LEATHER[1])
    cv.line(x0, y0 + 1, x1, y1 + 1, LEATHER[3])
# class year "27" in navy felt on the left sleeve, with a gold felt shadow like the chest letter
yr = np.zeros((H, W), bool)
for (dx, dy) in ((0, 0), (1, 0), (2, 0), (2, 1), (1, 2), (0, 3), (0, 4), (1, 4), (2, 4),
                 (4, 0), (5, 0), (6, 0), (6, 1), (5, 2), (5, 3), (5, 4)):
    yr[JY + 25 + dy, JX - 21 + dx] = True
cv.fill(sh(yr, 1, 1) & ~yr & sl_l, GSGOLD)
cv.fill(yr, NAVY[2])
cv.fill(yr & ~sh(yr, 0, 1), NAVY[3])
# cuffs: navy knit with white + gold stripes
for (x0, x1) in ((JX - 23, JX - 12), (JX + 13, JX + 24)):
    cuff = cv.rect(x0, JY + 46, x1, JY + 52)
    cv.fill(cuff, NAVY[2])
    cv.fill(cuff & cv.rect(0, JY + 48, W, JY + 49), '#F4F3F8')
    cv.fill(cuff & cv.rect(0, JY + 50, W, JY + 51), GSGOLD)
    cv.fill(cuff & (cv.XX % 2 == 0) & ((cv.YY == JY + 46) | (cv.YY == JY + 47) | (cv.YY == JY + 51)), NAVY[1])
# body
body = cv.poly([(JX - 13, JY + 6), (JX - 4, JY + 4), (JX + 5, JY + 4), (JX + 14, JY + 6), (JX + 15, JY + 30), (JX + 14, JY + 50),
                (JX - 13, JY + 50), (JX - 14, JY + 30)])
cel(cv, body, NAVY, mid=2, sh_=2)
cv.fill(body & ((cv.XX * 3 + cv.YY * 5) % 7 == 0) & ~edge_in(body), NAVY[3])   # wool texture
cv.fill(body & ((cv.XX * 5 + cv.YY * 3) % 11 == 0) & ~edge_in(body), NAVY[1])
# front placket + snaps
cv.fill(body & cv.rect(JX, JY + 9, JX + 1, JY + 46), NAVY[0])
cv.fill(body & cv.rect(JX + 1, JY + 9, JX + 2, JY + 46), NAVY[3])
for y in range(JY + 12, JY + 45, 6):
    cv.px(JX + 1, y, '#E6E6F4')
    cv.px(JX + 1, y + 1, '#8F92B8')
# collar (knit, striped) around a peek of quilted lining
collar = cv.poly([(JX - 8, JY + 3), (JX + 9, JY + 3), (JX + 7, JY + 10), (JX + 1, JY + 12), (JX - 6, JY + 10)]) & ~cv.ell(JX + 0.5, JY + 4.5, 4.2, 4.2)
cv.fill(collar, NAVY[2])
cv.fill(collar & (cv.YY == JY + 6), '#F4F3F8')
cv.fill(collar & (cv.YY == JY + 8), GSGOLD)
inner = cv.ell(JX + 0.5, JY + 4.5, 4.2, 4.2) & cv.rect(0, JY + 3, W, H)
cv.fill(inner, '#3A2F5E')
cv.fill(inner & cv.rect(0, JY + 3, W, JY + 4), '#55498A')
cv.fill(cv.thick_line([(JX - 13, JY + 6), (JX + 0.5, JY + 3), (JX + 14, JY + 6)], 0.6) & ~body & ~collar, '#C99360')  # wooden hanger tips
# waistband
wb = body & cv.rect(0, JY + 45, W, JY + 51)
cv.fill(wb, NAVY[2])
cv.fill(wb & (cv.YY == JY + 47), '#F4F3F8')
cv.fill(wb & (cv.YY == JY + 49), GSGOLD)
cv.fill(wb & ((cv.XX % 2) == 0) & ((cv.YY == JY + 45) | (cv.YY == JY + 46) | (cv.YY == JY + 50)), NAVY[1])
# leather-trimmed welt pockets
for (x0, d) in ((JX - 10, 1), (JX + 8, -1)):
    for i in range(7):
        x = x0 + (i // 3) * d
        cv.px(x, JY + 32 + i, '#F4F3F8')
        cv.px(x + d, JY + 32 + i, NAVY[0])
# chenille "GS" (generic block letters) on the wearer's left chest: white chenille, gold felt, navy edge
G = ['.####', '##...', '##...', '##.##', '##..#', '##..#', '.####']
S = ['.####', '##...', '##...', '.###.', '...##', '...##', '####.']
lx, ly = JX + 3, JY + 13
lm = np.zeros((H, W), bool)
for gi, glyph in enumerate((G, S)):
    for j, row in enumerate(glyph):
        for i, ch in enumerate(row):
            if ch == '#':
                lm[ly + j, lx + gi * 6 + i] = True
shadow3d = (sh(lm, 1, 1) | sh(lm, 1, 0) | sh(lm, 0, 1)) & ~lm
cv.fill(shadow3d, GSGOLD)
cv.fill(sh(shadow3d, 1, 1) & ~shadow3d & ~lm & body, NAVY[0])
cv.fill(lm, '#F6F4EC')
cv.fill(lm & ~sh(lm, 0, 1), '#FFFFFF')
# club patches, stacked on the right chest and kept inside the body panel (clear of the sleeve seam and the placket)
def patch(x0, y0, rows, pal):
    m = np.zeros((H, W), bool)
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                m[y0 + j, x0 + i] = True
    cv.fill(edge_out(m) & body, NAVY[0])        # a dark seam so the patch sits on the wool
    cv.sprite(x0, y0, rows, pal)
    return m
# Tech Developers Association: a little code-editor patch with a "</>" mark
TDA = ['.wwwwwwww.',
       'wddddddddw',
       'wdddddgddw',
       'wddgddgdgw',
       'wdgddgdddW',
       'wddgdgddgW',
       'wdddddddtW',
       '.WWWWWWWW.']
TDA = ['.wwwwwwww.',
       'wddddddddw',
       'wddddgdddw',
       'wdgddgdgdW',
       'wgddgdddgW',
       'wdgdgddgdW',
       'wddddddddW',
       '.WWWWWWWW.']
PATCH_TDA = (JX - 11, JY + 12)
m_tda = patch(*PATCH_TDA, TDA, {'w': '#F4F3F8', 'W': '#B9B6CB', 'd': '#1D2A3E', 'g': '#7FE3B4', 't': '#3E5A6E'})
# Pickleball Club: round court-green patch, navy paddle with a gold grip, yellow ball
PBP = ['..wwwww..',
       '.wfpppfw.',
       'wffpmpffw',
       'wffppplfw',
       'wfffpyyfw',
       'wfffkyhfW',
       'wfffkfffW',
       '.WFFFFFW.',
       '..WWWWW..']
PATCH_PB = (JX - 11, JY + 21)
m_pb = patch(*PATCH_PB, PBP, {'w': '#F4F3F8', 'W': '#B9B6CB', 'f': '#7FBF8E', 'F': '#5E9C70', 'p': '#1F3470', 'm': '#4D6BC4',
                              'k': '#C4A564', 'y': '#EEF06A', 'h': '#9AA032', 'l': '#B9DD9A'})
cv.fill(edge_out(body | sl_l | sl_r | cv.rect(JX - 23, JY + 46, JX - 12, JY + 52) | cv.rect(JX + 13, JY + 46, JX + 24, JY + 52)), OUT)
cv.fill(cv.rect(JX - 21, JY + 53, JX + 26, JY + 54) & ~body, '#66758F')
tag('jacket', body | sl_l | sl_r | cv.rect(JX - 23, JY + 46, JX - 12, JY + 52) | cv.rect(JX + 13, JY + 46, JX + 24, JY + 52) | cv.rect(JX - 1, JY - 4, JX + 2, JY + 4))
LAYOUT['jacket'] = [JX - 25, JY - 5, JX + 27, JY + 55]



# =====================================================================  calendar on the left wall (in perspective)
def lw(s_, t_, x0=12, x1=38, y0b=36, y1b=66):
    x = x0 + (x1 - x0) * s_
    return (x, side_y(y0b + (y1b - y0b) * t_, x))


calm = cv.poly([lw(0, 0), lw(1, 0), lw(1, 1), lw(0, 1)])
cv.darken(sh(calm, -1, 2) & ~calm & leftwall, 0.85)
cv.fill(calm, '#EDE9E1')
hdrm = cv.poly([lw(0, 0), lw(1, 0), lw(1, 0.3), lw(0, 0.3)])
cv.fill(hdrm, '#C08675')
cv.fill(cv.poly([lw(0.08, 0.06), lw(0.92, 0.06), lw(0.92, 0.22), lw(0.08, 0.22)]), '#CCA89E')
for r_ in range(4):
    for c_ in range(5):
        x, y = lw(0.12 + c_ * 0.19, 0.42 + r_ * 0.15)
        cv.px(int(x), int(y), '#969CA6' if (r_, c_) != (1, 2) else '#CC7156')
x, y = lw(0.5, -0.06)
cv.px(int(x), int(y), '#7E838C')
cv.fill(edge_out(calm), WOUT)
tag('calendar', calm)

# =====================================================================  closet door on the right wall
def rw_pt(x, yb):
    return (x, side_y(yb, x))


door_x0, door_x1 = 360, 393
dframe = cv.poly([rw_pt(door_x0 - 2, 44), rw_pt(door_x1 + 3, 44), rw_pt(door_x1 + 3, FLOOR), rw_pt(door_x0 - 2, FLOOR)])
dpanel = cv.poly([rw_pt(door_x0, 47), rw_pt(door_x1, 47), rw_pt(door_x1, FLOOR), rw_pt(door_x0, FLOOR)])
cv.fill(dframe, '#C7CAD1')
cv.fill(dpanel, '#A2A9B3')
cv.fill(dpanel & ~sh(dpanel, 2, 0), '#8F98A7')
for (a, b) in ((52, 88), (95, 132)):
    ip = cv.poly([rw_pt(door_x0 + 4, a), rw_pt(door_x1 - 4, a), rw_pt(door_x1 - 4, b), rw_pt(door_x0 + 4, b)])
    cv.fill(ip, '#9AA1AE')
    cv.fill(edge_in(ip) & ~sh(ip, 1, 1), '#8690A0')
    cv.fill(edge_in(ip) & ~sh(ip, -1, -1), '#C4CAD3')
kn = cv.ell(door_x0 + 4, side_y(94, door_x0 + 4), 1.8, 1.8)
cel(cv, kn, ['#5A5F69', '#7E838C', '#B4B8BF', '#EDE9E1', '#EDE9E1'], mid=1, sh_=1)
cv.fill(edge_out(dframe), '#505E77')
tag('door', dframe)

# =====================================================================  TV glow on the back wall
tv_glow1 = cv.ell(200, 96, 52, 34) & backwall
tv_glow2 = cv.ell(200, 96, 44, 28) & backwall
cv.blend(tv_glow1, '#A6D5D6', 0.08)
cv.blend(tv_glow2, '#A6D5D6', 0.08)

# =====================================================================  lava lamp glow
if not LAVA_OFF:
    cv.blend(cv.ell(244, 106, 11, 13) & backwall, '#CC8B77', 0.12)

# =====================================================================  TV stand (smoky glass + chrome), VHS tapes, console
STX0, STX1 = 150, 250
GL = ['#13171E', '#1C2028', '#262C36', '#353D4A', '#4E5869']
post_c = ['#5A5F69', '#7E838C', '#B9BDC4', '#EAE6DF', '#EDE9E1']
# floor shadow
cv.darken(cv.ell(200, 152, 54, 3.5) & floor, 0.72)
# back posts (shorter, behind)
for x in (STX0 + 4, STX1 - 6):
    cv.fill(cv.rect(x, 122, x + 2, 146), '#6A707B')
for y, h_ in ((122, 4), (134, 3), (146, 3)):
    shelf_m = cv.rect(STX0, y, STX1, y + h_)
    cv.fill(shelf_m, GL[2])
    cv.fill(shelf_m & cv.rect(0, y, W, y + 1), GL[4])
    cv.fill(shelf_m & cv.rect(0, y + h_ - 1, W, y + h_), GL[0])
    cv.fill(edge_out(shelf_m), OUT)
# front chrome posts
for x in (STX0 + 1, STX1 - 3):
    pm = cv.rect(x, 122, x + 2, 152)
    cv.fill(pm, post_c[2])
    cv.fill(pm & cv.rect(x, 0, x + 1, H), post_c[4])
    cv.fill(edge_out(pm) & ~cv.rect(STX0, 122, STX1, 149), OUT)
    cv.fill(cv.rect(x - 1, 151, x + 3, 153), post_c[1])

# middle shelf: translucent purple console + controller, and a CD stack
con = cv.rrect(160, 127, 190, 134, 1)
cv.blend(con, '#7C96C2', 0.85)
cv.fill(con & cv.rect(0, 127, W, 128), '#A0ADC2')
cv.fill(con & cv.rect(0, 133, W, 134), '#566786')
cv.fill(cv.rect(164, 130, 172, 131), '#364255')
cv.px(185, 130, '#7FFFB0')
EMIT[130, 185] = True
cv.fill(edge_out(con) & ~cv.rect(STX0, 134, STX1, 137), '#28303E')
ctl = cv.rrect(193, 130, 202, 134, 1)
cv.fill(ctl, '#8C9FC2')
cv.fill(ctl & cv.rect(0, 130, W, 131), '#ACB4C2')
cv.fill(edge_out(ctl) & ~cv.rect(STX0, 134, STX1, 137), '#28303E')
tag('console', con | ctl)
cv.px(195, 132, '#566786')
cv.px(199, 131, '#CC8B77')
cv.px(200, 132, '#91C8CA')
for i, c in enumerate(('#91C8CA', '#CC8B77', '#A6C498', '#FFE08A', '#99A8C2')):
    cd = cv.rect(212, 132 - i, 240, 133 - i)
    cv.fill(cd, '#C7CBD2')
    cv.fill(cd & cv.rect(212, 0, 216, H), c)
cv.fill(edge_out(cv.rect(212, 128, 240, 133)) & ~cv.rect(STX0, 134, STX1, 137), OUT)

# bottom shelf: three VHS tapes (work experience) standing spine-out
VHS = [('#CC8B77', 'GCA'), ('#96B686', 'SFC'), ('#91C8CA', 'TOSA')]
for i, (stripe, _) in enumerate(VHS):
    x0 = 160 + i * 10
    tape = cv.rect(x0, 138, x0 + 9, 146)
    cv.fill(tape, '#191D24')
    cv.fill(tape & cv.rect(x0, 0, x0 + 1, H), '#353C49')
    lab = cv.rect(x0 + 2, 139, x0 + 8, 145)
    cv.fill(lab, '#F4F1E6')
    cv.fill(lab & cv.rect(0, 139, W, 141), stripe)
    cv.fill(cv.rect(x0 + 3, 142, x0 + 7, 143), '#707680')
    cv.fill(cv.rect(x0 + 3, 144, x0 + 6, 145), '#90949B')
    cv.fill(edge_out(tape) & ~cv.rect(STX0, 146, STX1, 149), OUT)
    tag('vhs', tape)
    LAYOUT.setdefault('vhs', []).append([x0, 138, x0 + 9, 146])
# a couple of DVD cases lying flat on the bottom shelf
for i, c in enumerate(('#596C8C', '#C08675')):
    dvd = cv.rect(204, 144 - i * 2, 236, 146 - i * 2)
    cv.fill(dvd, c)
    cv.fill(dvd & cv.rect(0, 144 - i * 2, W, 145 - i * 2), '#EDE9E1' if i else '#7589AA')
cv.fill(edge_out(cv.rect(204, 142, 236, 146)) & ~cv.rect(STX0, 146, STX1, 149), OUT)

# =====================================================================  TV (pearl-silver Y2K CRT)
TV0, TY0, TV1, TY1 = 162, 70, 238, 122
SILV = ['#686E7A', '#888E98', '#B8BDC4', '#C8CCD3', '#EDE9E1']
tvb = cv.rrect(TV0, TY0, TV1, TY1, 3)
cel(cv, tvb, SILV, mid=2, sh_=2)
cv.fill(cv.rect(TV0 + 3, TY0 + 1, TV1 - 3, TY0 + 2), '#EDE9E1')
# bezel
bez = cv.rrect(TV0 + 5, TY0 + 5, TV1 - 5, TY1 - 12, 3)
cv.fill(bez, '#888E98')
cv.fill(bez & ~sh(bez, 1, 1), '#686E7A')
cv.fill(bez & ~sh(bez, -1, -1), '#E8E5DD')
scr = cv.rrect(TV0 + 8, TY0 + 8, TV1 - 8, TY1 - 15, 3)
SX0, SY0, SX1, SY1 = TV0 + 8, TY0 + 8, TV1 - 8, TY1 - 15
cv.fill(scr, '#1F2631')
# --- TV guide on the screen
hdr = scr & cv.rect(0, SY0, W, SY0 + 7)
cv.fill(hdr, '#687EA3')
cv.fill(hdr & cv.rect(0, SY0, W, SY0 + 1), '#7E97C2')
FONT = {
    'C': ['111', '100', '100', '100', '111'], 'H': ['101', '101', '111', '101', '101'], '0': ['111', '101', '101', '101', '111'],
    '3': ['111', '001', '011', '001', '111'], 'G': ['111', '100', '101', '101', '111'], 'U': ['101', '101', '101', '101', '111'],
    'I': ['111', '010', '010', '010', '111'], 'D': ['110', '101', '101', '101', '110'], 'E': ['111', '100', '110', '100', '111'],
    ' ': ['000'] * 5, '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], ':': ['0', '1', '0', '1', '0'],
    '5': ['111', '100', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], 'P': ['110', '101', '110', '100', '100'],
    'M': ['10001', '11011', '10101', '10001', '10001'], 'T': ['111', '010', '010', '010', '010'], 'V': ['101', '101', '101', '101', '010'],
}


def text(x, y, s, c):
    for ch in s:
        g = FONT[ch]
        for j, r in enumerate(g):
            for i, b in enumerate(r):
                if b == '1':
                    cv.px(x + i, y + j, c)
        x += len(g[0]) + 1


text(SX0 + 3, SY0 + 1, 'TV GUIDE', '#EDE9E1')
text(SX1 - 18, SY0 + 1, '4:20', '#A6C498')
rows = [('#CC8B77', 22), ('#A6C498', 30), ('#91C8CA', 18), ('#FFE08A', 26)]
for i, (c, wbar) in enumerate(rows):
    y = SY0 + 9 + i * 6
    sel = i == 0
    cv.fill(scr & cv.rect(SX0 + 2, y, SX0 + 9, y + 5), c)
    cv.fill(scr & cv.rect(SX0 + 10, y, SX1 - 2, y + 5), '#526380' if sel else '#394559')
    cv.fill(scr & cv.rect(SX0 + 12, y + 2, SX0 + 12 + wbar, y + 3), '#EDE9E1' if sel else '#8C99B0')
    cv.px(SX0 + 4, y + 2, '#272F3D')
    cv.px(SX0 + 6, y + 2, '#272F3D')
    if sel:
        cv.fill(edge_out(cv.rect(SX0 + 10, y, SX1 - 2, y + 5)) & scr, '#FFE08A')
# scanlines + glass sheen + vignette
cv.darken(scr & (cv.YY % 2 == 1), 0.9, '#101318', 0.0)
cv.blend(scr & cv.poly([(SX0, SY0), (SX0 + 22, SY0), (SX0, SY0 + 14)]), '#EDE9E1', 0.13)
cv.darken(edge_in(scr), 0.7)
# lower panel: speaker grille, power LED, buttons, badge
for x in range(TV0 + 8, TV0 + 30, 2):
    cv.fill(cv.rect(x, TY1 - 10, x + 1, TY1 - 4), '#737984')
for (bx) in (TV1 - 26, TV1 - 20, TV1 - 14):
    b = cv.rrect(bx, TY1 - 9, bx + 4, TY1 - 6, 1)
    cv.fill(b, '#959AA3')
    cv.fill(b & cv.rect(0, TY1 - 9, W, TY1 - 8), '#EDE9E1')
    cv.fill(edge_out(b), '#686E7A')
cv.fill(cv.rect(TV1 - 9, TY1 - 8, TV1 - 7, TY1 - 6), '#7FFFB0')
EMIT[TY1 - 8:TY1 - 6, TV1 - 9:TV1 - 7] = True
LAYOUT['tv_led'] = [TV1 - 9, TY1 - 8]
cv.px(TV1 - 9, TY1 - 8, '#E8FFF0')
cv.fill(cv.rect(196, TY1 - 9, 205, TY1 - 6), '#737984')
cv.fill(cv.rect(197, TY1 - 8, 204, TY1 - 7), '#C8CCD3')
cv.fill(edge_out(tvb), OUT)
EMIT |= scr
LAYOUT['screen'] = [SX0, SY0, SX1, SY1]
LAYOUT['tv'] = [TV0, TY0, TV1, TY1]
# TV feet
for fx in (TV0 + 10, TV1 - 16):
    cv.fill(cv.rect(fx, TY1, fx + 6, TY1 + 1), '#686E7A')
tag('tv', tvb)

# lava lamp on the stand
LX = 243
lb = cv.poly([(LX - 4, 122), (LX + 5, 122), (LX + 3, 112), (LX - 2, 112)])
cel(cv, lb, post_c, mid=1, sh_=1)
bottle = cv.poly([(LX - 2, 112), (LX + 3, 112), (LX + 4, 104), (LX + 2, 98), (LX - 1, 98), (LX - 3, 104)])
cv.fill(bottle, '#CC785F')
cv.fill(bottle & ~sh(bottle, 1, 0), '#CCA092')
for (bx, by, r) in ((LX, 108, 1.8), (LX + 1, 102, 1.3)):
    cv.fill(cv.ell(bx + 0.5, by + 0.5, r, r * 1.2) & bottle, '#FFE08A')
cv.px(LX - 1, 100, '#EDE9E1')
cap = cv.rect(LX - 1, 95, LX + 3, 98)
cel(cv, cap, post_c, mid=1, sh_=1)
cv.fill(edge_out(lb | bottle | cap), OUT)
EMIT |= bottle
tag('lava', lb | bottle | cap)
ys_, xs_ = np.nonzero(bottle)
LAYOUT['lava'] = [int(xs_.min()), int(ys_.min()), int(xs_.max()) + 1, int(ys_.max()) + 1]

# =====================================================================  rug (pink/cream checks, converging to the VP)
RU0, RU1 = -40.0, 40.0   # back-wall units
RY0, RY1 = 158, 200
rug = cv.poly([(VPX + RU0 * (RY0 - VPY) / 48, RY0), (VPX + RU1 * (RY0 - VPY) / 48, RY0),
               (VPX + RU1 * (RY1 - VPY) / 48, RY1), (VPX + RU0 * (RY1 - VPY) / 48, RY1)])
cv.darken(sh(rug, 0, 2) & ~rug & floor, 0.75)
cu = np.floor((u - RU0) / 10).astype(int)
cz = np.floor((v - 1 / (RY0 - VPY)) / ((1 / (RY1 - VPY) - 1 / (RY0 - VPY)) / 5)).astype(int)
chk = ((cu + cz) % 2 == 0)
cv.fill(rug & chk, '#8E A38A'.replace(' ', ''))
cv.fill(rug & ~chk, '#E2DACA')
# pile texture
cv.fill(rug & chk & (cv.BM < 0.12), '#7F947B')
cv.fill(rug & ~chk & (cv.BM < 0.12), '#D3CAB8')
border = rug & ~ero(ero(rug))
cv.fill(border, '#6E8469')
cv.fill(edge_in(rug), '#55684F')
for x in range(int(VPX + RU0 * (RY1 - VPY) / 48) + 1, int(VPX + RU1 * (RY1 - VPY) / 48), 2):
    cv.fill(cv.rect(x, RY1, x + 1, RY1 + 3), '#E2DACA')
    cv.px(x, RY1 + 3, '#B9AF9C')
for x in range(int(VPX + RU0 * (RY0 - VPY) / 48) + 2, int(VPX + RU1 * (RY0 - VPY) / 48), 2):
    cv.px(x, RY0 - 1, '#E2DACA')

# =====================================================================  plant: leafy monstera in a woven basket (left corner)
PX = 26


def rot_ell(cx, cy, rx, ry, ang):
    a = math.radians(ang)
    dx, dy = XX + 0.5 - cx, YY + 0.5 - cy
    xr = dx * math.cos(a) + dy * math.sin(a)
    yr = -dx * math.sin(a) + dy * math.cos(a)
    return (xr / rx) ** 2 + (yr / ry) ** 2 <= 1.0


cv.darken(cv.ell(PX + 1, 158, 13, 3) & floor, 0.72)
MON = ['#1C4A33', '#276343', '#337D50', '#4C9C5E', '#74BF72']
# (cx, cy, rx, ry, angle deg, slit side count)
mleaves = [(13, 125, 8.5, 5.6, -35), (40, 122, 8.5, 5.6, 32), (17, 107, 9.5, 6.6, -20), (37, 104, 9.5, 6.6, 22),
           (27, 93, 9, 6.6, -4), (27, 118, 7.5, 5.4, 8)]
# (stems and leaves are drawn live in the browser by js/app.js, which grows the plant each time it's watered)

# woven basket pot
bk = cv.poly([(PX - 11, 140), (PX + 12, 140), (PX + 9, 158), (PX - 8, 158)])
cel(cv, bk, ['#774B23', '#905F2E', '#AD7C46', '#C29864', '#F2D3A0'], mid=2, sh_=2)
for y in range(142, 158, 3):
    cv.fill(bk & cv.rect(0, y, W, y + 1), '#865727')
for y in range(143, 158, 3):
    for x in range(PX - 12, PX + 13, 4):
        cv.fill(bk & cv.rect(x + (y // 3 % 2) * 2, y, x + 2 + (y // 3 % 2) * 2, y + 2), '#B98E57')
rimb = cv.rect(PX - 12, 138, PX + 13, 142)
cel(cv, rimb, ['#774B23', '#905F2E', '#B58752', '#C8A16E', '#F7DDB0'], mid=1, sh_=1)
cv.fill(cv.rect(PX - 10, 138, PX + 11, 139), '#32231C')
cv.fill(edge_out(bk | rimb), OUT)
plant_m = bk | rimb
tag('plant', plant_m)

# =====================================================================  sneakers (white, lime side panel, pink laces) + backpack
def sneaker(x, y, flip=False):
    rows = ['....oooo........',
            '...owwwwo.......',
            '...okkkwo.......',
            '..owwwwppoo.....',
            '..owwwwwppwoo...',
            '.owwllwwwwwwwoo.',
            'owwlllllwwwwwwwo',
            'owwwwwwwwwwwwwwo',
            'osssssssssssssso',
            '.oooooooooooooo.']
    rows = [r.replace('о', 'o') for r in rows]
    pal = {'o': OUT, 'w': '#EAE6DF', 'p': '#CC8B77', 'l': '#96B686', 's': '#BCC1C9', 'k': '#4A505B'}
    if flip:
        rows = [r[::-1] for r in rows]
    cv.darken(cv.ell(x + 8, y + 10, 9, 1.8) & floor, 0.7)
    cv.sprite(x, y, rows, pal)
    m = np.zeros((H, W), bool)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.':
                m[y + j, x + i] = True
    tag('sneakers', m)
    # toe highlight
    cv.px(x + (12 if not flip else 3), y + 6, '#EDE9E1')


sneaker(284, 160)
sneaker(301, 165, flip=True)

bpx, bpy = 367, 147
cv.darken(cv.ell(bpx + 13, bpy + 27, 15, 3) & floor, 0.7)
bag = cv.rrect(bpx, bpy + 2, bpx + 26, bpy + 28, 5)
cel(cv, bag, NAVY, mid=2, sh_=2)
flap = cv.rrect(bpx + 1, bpy + 2, bpx + 25, bpy + 11, 4)
cel(cv, flap, NAVY[1:] + ['#566786'], mid=1, sh_=1)
cv.fill(edge_out(flap) & bag, NAVY[0])
pocket = cv.rrect(bpx + 5, bpy + 15, bpx + 21, bpy + 26, 3)
cel(cv, pocket, NAVY, mid=1, sh_=2)
cv.fill(edge_out(pocket), NAVY[0])
cv.fill(cv.rect(bpx + 6, bpy + 16, bpx + 20, bpy + 17), '#96B686')
cv.fill(cv.rect(bpx + 12, bpy + 17, bpx + 13, bpy + 20), '#B2C6A7')
handle = cv.ell(bpx + 13, bpy + 1, 4, 3) & ~cv.ell(bpx + 13, bpy + 1.5, 2.4, 1.8)
cv.fill(handle, NAVY[2])
pin = cv.ell(bpx + 7, bpy + 7, 2, 2)
cv.fill(pin, '#CC8B77')
cv.px(bpx + 6, bpy + 6, '#EDE9E1')
pin2 = cv.ell(bpx + 19, bpy + 7, 1.6, 1.6)
cv.fill(pin2, '#A6C498')
cv.fill(edge_out(bag | handle), OUT)
tag('backpack', bag | handle)

# =====================================================================  dog bed + Whiskey
BX, BY = 98, 172
cv.darken(cv.ell(BX + 2, BY + 6, 44, 10) & floor, 0.72)
outer = cv.ell(BX, BY, 42, 13)
inner = cv.ell(BX, BY - 1.5, 33, 8.5)
BED = ['#5E6C86', '#707E96', '#8491A8', '#97A1B3', '#A8AFBC']
cel(cv, outer, BED, mid=3, sh_=3)
# plush texture on rim
cv.fill(outer & ~inner & ((cv.XX + cv.YY * 2) % 5 == 0) & (cv.BM < 0.5), BED[3])
cv.fill(edge_in(inner) & ~sh(inner, 0, -1), '#6A7992')
cv.fill(inner, '#9FA8B8')
cv.fill(inner & ~sh(inner, 0, 2), '#919CB0')
cv.fill(inner & ~sh(inner, 0, -2), '#C3CBD7')
cv.fill(edge_out(outer), OUT)

wh = make_whiskey()
WXP, WYP = BX - 41, BY - 33
# soft contact shadow under him on the cushion
cv.blend(cv.ell(BX + 2, BY + 2, 30, 3.2) & inner, '#6A7992', 0.8)
cv.paste(wh, WXP, WYP)
WH_MASK = np.zeros((H, W), bool)
WH_MASK[WYP:WYP + wh.H, WXP:WXP + wh.W] = wh.alpha
# front rim of the bed overlaps his lower edge slightly
front_rim = outer & ~inner & (cv.YY >= BY + 4)
tmp = cv.img.copy()
cel(cv, outer, BED, mid=3, sh_=3)
cv.fill(outer & ~inner & ((cv.XX + cv.YY * 2) % 5 == 0) & (cv.BM < 0.5), BED[3])
keep = ~front_rim
cv.img[keep] = tmp[keep]
cv.fill(edge_out(outer) & cv.rect(0, BY + 4, W, H), OUT)
cv.fill(front_rim & edge_in(front_rim) & ~sh(front_rim, 0, 1), BED[4])
tag('whiskey', outer | WH_MASK)
LAYOUT['whiskey'] = [WXP, WYP, WXP + wh.W, WYP + wh.H]

# =====================================================================  magazine on the rug + flip phone on the floor by the viewer
# open flip phone (graphite/silver), lying flat on its side on the floor by the viewer
GPH = ['#3A4152', '#535C70', '#79839A', '#A3ACBE', '#CDD3DE']
PH0, PY0 = 36, 198
cv.darken(cv.rrect(PH0 + 1, PY0 + 3, PH0 + 43, PY0 + 15, 3) & floor, 0.66)
ant = cv.rect(PH0 - 5, PY0 + 2, PH0, PY0 + 4)
cv.fill(ant, '#535C70')
cv.fill(cv.rect(PH0 - 6, PY0 + 2, PH0 - 4, PY0 + 4), '#A3ACBE')
topm = cv.rrect(PH0, PY0, PH0 + 19, PY0 + 12, 2)           # screen half
cel(cv, topm, GPH, mid=1, sh_=1)
cv.fill(cv.rect(PH0 + 2, PY0 + 4, PH0 + 3, PY0 + 8), '#3A4152')   # earpiece
scrm = cv.rect(PH0 + 4, PY0 + 2, PH0 + 17, PY0 + 10)
cv.fill(scrm, '#1E2738')
glow = cv.rect(PH0 + 5, PY0 + 3, PH0 + 16, PY0 + 9)
cv.fill(glow, '#4F7FA0')
cv.fill(cv.rect(PH0 + 5, PY0 + 3, PH0 + 16, PY0 + 4), '#7FAFC8')
cv.pts([(PH0 + 6, PY0 + 8), (PH0 + 7, PY0 + 7), (PH0 + 7, PY0 + 8)], '#B9DCE6')       # signal bars
ENV = ['#####', '##.##', '#.#.#', '#####']
cv.sprite(PH0 + 9, PY0 + 4, ENV, {'#': '#EEF4F6', '.': '#9CC3D9'})
cv.px(PH0 + 15, PY0 + 4, '#E0936E')                                                   # new-message dot
hinge = cv.rect(PH0 + 19, PY0 - 1, PH0 + 22, PY0 + 13)
cv.fill(hinge, '#535C70')
cv.fill(cv.rect(PH0 + 19, PY0 - 1, PH0 + 20, PY0 + 13), '#A3ACBE')
cv.fill(cv.rect(PH0 + 21, PY0 - 1, PH0 + 22, PY0 + 13), '#3A4152')
botm = cv.rrect(PH0 + 22, PY0, PH0 + 42, PY0 + 12, 2)       # keypad half
cel(cv, botm, GPH, mid=1, sh_=1)
nav = cv.rrect(PH0 + 24, PY0 + 4, PH0 + 28, PY0 + 8, 1)
cv.fill(nav, '#C97A5C')
cv.fill(nav & cv.rect(0, PY0 + 4, W, PY0 + 5), '#E8A587')
cv.fill(cv.rect(PH0 + 25, PY0 + 2, PH0 + 27, PY0 + 3), '#8FB08A')     # call
cv.fill(cv.rect(PH0 + 25, PY0 + 9, PH0 + 27, PY0 + 10), '#C46A5C')    # end
for c_ in range(4):
    for r_ in range(3):
        k = cv.rect(PH0 + 30 + c_ * 3, PY0 + 2 + r_ * 3, PH0 + 32 + c_ * 3, PY0 + 4 + r_ * 3)
        cv.fill(k, '#E4E8EE')
        cv.fill(k & cv.rect(0, PY0 + 3 + r_ * 3, W, PY0 + 4 + r_ * 3), '#AEB6C6')
cv.fill(edge_out(topm | botm | hinge | ant), OUT)
EMIT |= glow
tag('phone', topm | botm | hinge | ant)
LAYOUT['phone'] = [PH0 - 6, PY0 - 1, PH0 + 42, PY0 + 13]
# =====================================================================  subtle vignette for coziness
d = ((XX - 200) / 230.0) ** 2 + ((YY - 110) / 150.0) ** 2
cv.darken(d > 1.0, 0.93, '#232832', 0.1)
cv.darken(d > 1.25, 0.94, '#232832', 0.1)


BASE = cv.img.copy()


def glow(img, cx, cy, rx, ry, col, alphas, mask=None):
    d = ((XX + 0.5 - cx) / rx) ** 2 + ((YY + 0.5 - cy) / ry) ** 2
    c = C(col)
    for k, a in enumerate(alphas):
        m = d <= (1 - k / len(alphas))           # banded rings, pixel-art style
        if mask is not None:
            m &= mask
        img[m] = img[m] * (1 - a) + c * a


def lamp_glows(img, k=1.0):
    """light from the things that glow on their own: string lights, TV, lava lamp, phone screen"""
    for (bx_, by_, bc) in LAYOUT['bulbs']:
        glow(img, bx_ + 0.5, by_ + 1, 9, 8, bc, [0.05 * k, 0.06 * k, 0.08 * k])
    sx0, sy0, sx1, sy1 = LAYOUT['screen']
    tvc = ((sx0 + sx1) / 2, (sy0 + sy1) / 2)
    glow(img, tvc[0], tvc[1], 95, 62, '#7FB8E8', [0.05 * k, 0.06 * k, 0.07 * k, 0.08 * k])
    glow(img, tvc[0], 168, 95, 30, '#7FB8E8', [0.04 * k, 0.05 * k, 0.06 * k], floor)
    lx0, ly0, lx1, ly1 = LAYOUT['lava']
    if not LAVA_OFF:
        glow(img, (lx0 + lx1) / 2, (ly0 + ly1) / 2, 16, 16, '#E8935A', [0.06 * k, 0.08 * k, 0.10 * k])
    px0, py0, px1, py1 = LAYOUT['phone']
    glow(img, px0 + 16, py0 + 6, 14, 8, '#7FAFC8', [0.05 * k, 0.07 * k])


def grade(img):
    """Lighting for the time of day (MODE) and the ceiling light (LIGHTS). The window always shows the real sky."""
    img = img.copy()
    if MODE == 'golden':
        img *= np.array([1.0, 0.95, 0.87], np.float32)
        img = img * 0.92 + C('#FF9A50') * 0.08
        img[GLASS] = BASE[GLASS]
    if MODE == 'night' and LIGHTS_ON:
        # warm ceiling light on a dark night: the room is lit, the window stays dark
        img *= np.array([0.80, 0.72, 0.62], np.float32)
        img += np.array([10, 6, 2], np.float32)
        lamp_glows(img, 0.6)
        keep = EMIT | GLASS
        img[keep] = BASE[keep]
    elif MODE == 'night':
        # lights off at night: moonlight, string lights, TV and lava lamp only
        img *= np.array([0.30, 0.34, 0.50], np.float32)
        img += np.array([6, 7, 14], np.float32)
        lamp_glows(img, 1.0)
        moon = cv.poly([(80, 142), (132, 142), (186, 194), (122, 194)]) & floor & ~cv.poly([(105, 142), (108, 142), (155, 194), (151, 194)]) & ~cv.rect(0, 160, W, 163)
        img[moon] = img[moon] * 0.88 + C('#8FA6D8') * 0.12
        keep = EMIT | GLASS
        img[keep] = BASE[keep]
    elif not LIGHTS_ON:
        # lights off during the day: the room dims, but the window and the sunbeam stay bright
        sunny = img[GLASS].copy(), img[lit].copy()
        img *= np.array([0.66, 0.68, 0.76], np.float32)
        img += np.array([4, 5, 10], np.float32)
        img[lit] = sunny[1] * 0.93
        img[GLASS] = sunny[0]
        lamp_glows(img, 0.5)
        img[EMIT] = BASE[EMIT]
    return img


def vignette(img):
    d = ((XX - 200) / 230.0) ** 2 + ((YY - 110) / 150.0) ** 2
    for lim, f in ((1.0, 0.93), (1.25, 0.94)):
        m = d > lim
        img[m] = img[m] * f
        img[m] = img[m] * 0.9 + C('#232832') * 0.1 * f
    return img


def save_arr(arr, path):
    from PIL import Image
    Image.fromarray(np.clip(np.round(arr), 0, 255).astype(np.uint8)).save(path, optimize=True)


OUTD = os.environ.get('OUTD', 'site_assets')
os.makedirs(OUTD, exist_ok=True)
room = vignette(grade(BASE))
if LAVA_OFF:
    save_arr(room, f'{OUTD}/room_{MODE}{SUFFIX}_nolava.png')
    print('saved', MODE, 'without lava glow')
    raise SystemExit
save_arr(room, f'{OUTD}/room_{MODE}{SUFFIX}.png')

# lighting map for the live plant: graded = A + M * colour, per pixel, over its corner of the room
PR = (0, 0, 64, 196)                        # x0, y0, x1, y1 (the corner, up to the ceiling, for the climbing vine)


def _graded_region(v):
    t = BASE.copy()
    t[PR[1]:PR[3], PR[0]:PR[2]] = v
    return vignette(grade(t))[PR[1]:PR[3], PR[0]:PR[2]]


gA = _graded_region(0.0)
gM = (_graded_region(255.0) - gA) / 255.0
save_arr(np.concatenate([gA, np.clip(gM, 0, 1) * 255.0], axis=0), f'{OUTD}/plant_grade_{MODE}{SUFFIX}.png')
LAYOUT['plant_region'] = list(PR)

# happy Whiskey frame: paste only the pixels that differ, grade the same way, save the crop
hw = make_whiskey(True)
diff = np.zeros((H, W), bool)
happy = BASE.copy()
for j in range(hw.H):
    for i in range(hw.W):
        y_, x_ = WYP + j, WXP + i
        a1 = hw.alpha[j, i]
        a0 = wh.alpha[j, i]
        if a1 and (not a0 or np.any(hw.img[j, i] != wh.img[j, i])):
            happy[y_, x_] = hw.img[j, i]
            diff[y_, x_] = True
hroom = vignette(grade(happy))
ys_, xs_ = np.nonzero(diff)
x0_, y0_, x1_, y1_ = int(xs_.min()), int(ys_.min()), int(xs_.max()) + 1, int(ys_.max()) + 1
crop = np.zeros((y1_ - y0_, x1_ - x0_, 4), np.uint8)
crop[..., :3] = np.clip(np.round(hroom[y0_:y1_, x0_:x1_]), 0, 255).astype(np.uint8)
crop[..., 3] = 255
from PIL import Image
Image.fromarray(crop, 'RGBA').save(f'{OUTD}/whiskey_happy_{MODE}{SUFFIX}.png')
LAYOUT['whiskey_happy'] = [x0_, y0_, x1_, y1_]

if MODE == 'day' and LIGHTS_ON:
    hm = np.zeros((H, W, 3), np.uint8)
    hm[..., 0] = HIT
    Image.fromarray(hm).save(f'{OUTD}/hitmap.png')
    LAYOUT['ids'] = HIT_IDS
    json.dump(LAYOUT, open(f'{OUTD}/layout.json', 'w'))
print('saved', MODE)
