# =====================================================================  remote in the viewer's hand (foreground), pointing at the TV
RT = 158                       # tip (far end)
def r_left(y):
    return 338 - (y - RT) // 6
def r_right(y):
    return 359 + (y - RT) // 12
rem = np.zeros((H, W), bool)
for y in range(RT, H):
    rem[y, r_left(y):r_right(y)] = True
for (x, y) in ((338, RT), (339, RT), (358, RT), (357, RT), (338, RT + 1), (358, RT + 1)):   # round the tip
    rem[y, x] = False
SIL = ['#5D646F', '#7F8690', '#B2B7BF', '#C6CAD0', '#EDE9E1']
cv.fill(rem, SIL[2])
for y in range(RT, H):
    l, r = r_left(y), r_right(y)
    cv.px(l, y, SIL[4]); cv.px(l + 1, y, SIL[3]); cv.px(l + 2, y, SIL[3])        # lit left side
    cv.px(r - 1, y, SIL[0]); cv.px(r - 2, y, SIL[1]); cv.px(r - 3, y, SIL[1])    # shaded right side
# IR window at the tip
cv.fill(rem & cv.rect(0, RT, W, RT + 3), '#232832')
cv.fill(rem & cv.rect(0, RT, W, RT + 1) & ~cv.rect(0, 0, 341, H), '#4C5566')
cv.px(347, RT + 1, '#CC7156')


def btn(x0, y0, w_, h_, col, hl, dk, round_=1):
    m = cv.rrect(x0, y0, x0 + w_, y0 + h_, round_)
    cv.fill(m, col)
    cv.fill(m & cv.rect(0, y0, W, y0 + 1), hl)
    cv.fill(m & cv.rect(0, y0 + h_ - 1, W, y0 + h_), dk)
    cv.fill(edge_out(m) & rem, '#727984')
    return m


def cx(y):
    return (r_left(y) + r_right(y)) // 2


# power (top right) + small input button (top left)
y = RT + 5
btn(cx(y) + 4, y, 6, 4, '#CC7156', '#CC917F', '#8D4E3B')
btn(cx(y) - 9, y, 5, 3, '#99A8C2', '#C8CFDB', '#7183A3')
# d-pad ring with OK button
y = RT + 13
c0 = cx(y + 5)
ring = cv.ell(c0 + 0.5, y + 5.5, 7, 6.2)
cv.fill(ring, '#7188B0')
cv.fill(ring & ~sh(ring, 0, 1), '#8DA0C2')
cv.fill(ring & ~sh(ring, 0, -1), '#566786')
for (dx, dy) in ((0, -4), (0, 4), (-5, 0), (5, 0)):
    cv.px(c0 + dx, y + 5 + dy, '#A8B2C2')
ok = cv.ell(c0 + 0.5, y + 5.5, 3.2, 2.8)
cv.fill(ok, '#C6CAD0')
cv.fill(ok & ~sh(ok, 0, 1), '#EDE9E1')
cv.fill(ok & ~sh(ok, 0, -1), '#898E98')
cv.fill(edge_out(ring) & rem, '#727984')
# number pad: 3 x 3 pastel buttons, growing slightly toward the viewer
COLS = ['#CC8B77', '#A6C498', '#91C8CA']
HLS = ['#CCAA9F', '#BECCB8', '#D2FAFF']
DKS = ['#A66B59', '#7C996E', '#65A3A5']
for r_ in range(3):
    y = RT + 27 + r_ * 6
    for c_ in range(3):
        btn(cx(y) - 10 + c_ * 7, y, 6, 4, COLS[c_], HLS[c_], DKS[c_])
# channel + volume rockers
y = RT + 46
btn(cx(y) - 10, y, 7, 10, '#959AA3', '#EDE9E1', '#727984')
btn(cx(y) + 4, y, 7, 10, '#959AA3', '#EDE9E1', '#727984')
cv.pts([(cx(y) - 7, y + 2), (cx(y) - 7, y + 7)], '#4E5561')
cv.pts([(cx(y) + 7, y + 2), (cx(y) + 7, y + 7)], '#4E5561')
cv.fill(edge_out(rem), OUT)

