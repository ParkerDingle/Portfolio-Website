"""Whiskey: black pit/lab mix lying down, head up, facing right. Hand-shaped parts + cel shading."""
import numpy as np
from pxlib import Canvas, C, sh, dil, edge_out, edge_in, cel

OUTL = '#09070D'
FUR = ['#121019', '#1A1723', '#24202E', '#322C3F', '#463F58']   # darkest .. highlight
RIM = '#665E80'
BRN = ['#17121A', '#201820', '#2A2029', '#382B33', '#4B3A40']   # subtle dark-brown side sheen


def make_whiskey(happy=False):
    W, H = 76, 38
    cv = Canvas(W, H)
    ox = 6  # room for the tail on the left

    def E(cx, cy, rx, ry):
        return cv.ell(cx + ox, cy, rx, ry)

    def P(pts):
        return cv.poly([(x + ox, y) for x, y in pts])

    def R(x0, y0, x1, y1, r=1):
        return cv.rrect(x0 + ox, y0, x1 + ox, y1, r)

    # ---------------- parts (back to front)
    tail = cv.thick_line([(ox + 4, 30.5), (ox + 1.5, 33.2), (ox + 4, 35.4), (ox + 10, 36.0), (ox + 16, 35.6)], 1.25)
    body = P([(3, 31), (2.4, 26), (3.6, 20), (6.6, 15.6), (11.5, 13.0), (18, 12.7), (24.5, 13.2), (31, 14.0),
              (36, 13.2), (40, 11), (43, 7.6), (49, 5.2), (52.4, 10), (52.2, 20.4), (49.8, 24.5), (48.4, 30.5),
              (45.5, 33.8), (30, 34.0), (12, 34.0), (5.4, 33.2)])
    haunch = E(13.2, 24.2, 9.6, 9.2) & body
    neck = P([(38, 15), (42, 7.5), (48, 5), (52.5, 10), (51.5, 20.5), (41, 22.5)]) & body
    chest = E(44, 24, 6, 9.5) & body
    far_leg = R(44, 27, 61, 30, 1) | E(60.5, 28.6, 3.3, 1.9)
    hind_paw = E(26.5, 32.4, 5.6, 2.1)
    skull = E(51.2, 8.6, 8.4, 7.4)
    jaw = E(55.5, 13.2, 6, 4)
    muzzle = P([(56, 5.4), (61, 6.3), (65, 7.2), (67.4, 8.8), (67.4, 12.4), (65.6, 14.6), (58, 16.6), (55, 12)])
    head = skull | jaw | muzzle
    ear = P([(44.2, 3.2), (49, 1.6), (52.2, 3.6), (52.2, 8.2), (50.8, 13.6), (48.2, 15.8), (45.2, 13.8), (43.6, 8.2)])
    near_leg = R(42, 29.5, 63, 33.5, 1) | E(62.4, 31.5, 3.8, 2.3) | E(43, 28.4, 5.6, 4.6)

    sil = tail | body | far_leg | hind_paw | head | ear | near_leg

    # ---------------- base shading per part (light from upper-left / window side)
    cel(cv, tail, FUR, mid=0, sh_=1)
    cel(cv, far_leg, FUR[:2] + FUR[1:4], mid=1, sh_=1)          # far leg sits a shade darker
    cel(cv, body, FUR, mid=3, sh_=2)
    # subtle dark-brown sheen along his side (barrel + haunch), as in the photos
    side = (E(27, 26.2, 9.5, 3.4) | E(14.5, 26.5, 5, 4)) & body
    cel(cv, body, BRN, mid=3, sh_=2, shade_only=side)
    cel(cv, hind_paw, FUR, mid=1, sh_=1)
    cel(cv, head, FUR, mid=2, sh_=1)
    cel(cv, near_leg, FUR, mid=2, sh_=1)
    cel(cv, ear, ['#0E0C14', '#15121C', '#1B1824', '#262130', '#363046'], mid=1, sh_=1)

    # muscle/form lines: separations between overlapping parts
    def sep(front, back, c='#100D16'):
        cv.fill(edge_out(front) & back & ~front, c)

    # thigh line: only the front/lower arc of the haunch, like a real lying dog's hip
    thigh_edge = edge_out(haunch) & body & ~haunch & (cv.XX >= ox + 14) & (cv.YY >= 19)
    cv.fill(thigh_edge, '#110E18')
    sep(near_leg, body | far_leg)
    sep(far_leg, body, '#0F0C15')
    sep(hind_paw, body)
    sep(ear, head)
    sep(head, neck | body)
    sep(jaw & ~muzzle, neck)
    # elbow / shoulder hint
    cv.pts([(ox + 39, 20), (ox + 39, 21), (ox + 38, 22), (ox + 38, 23)], '#15121C')

    # topline rim light (cool window light catching the short coat)
    top = sil & ~sh(sil, 0, 1)
    rim = top & ~sh(sil, 1, 0) | top & cv.rect(0, 0, 70, 22)
    cv.fill(rim & (body | head) & ~ear & cv.rect(ox + 8, 0, ox + 58, 20), RIM)
    # shoulder + haunch specular glints (sleek coat)
    cv.pts([(ox + 10, 15), (ox + 11, 15), (ox + 12, 15), (ox + 8, 16), (ox + 9, 16), (ox + 7, 17)], '#5A5374')
    cv.pts([(ox + 37, 13), (ox + 38, 13), (ox + 36, 14)], '#4E4766')
    cv.pts([(ox + 51, 2), (ox + 52, 2), (ox + 53, 2), (ox + 54, 3)], '#5A5374')     # skull top
    cv.pts([(ox + 59, 6), (ox + 60, 6), (ox + 61, 7), (ox + 62, 7), (ox + 63, 7)], '#4E4766')      # bridge of nose

    # ---------------- face details
    # brow + eye (amber-brown, with catchlight)
    cv.pts([(ox + 55, 5), (ox + 56, 5), (ox + 57, 5)], '#3E3752')
    cv.pts([(ox + 55, 6), (ox + 56, 6), (ox + 57, 6)], '#0B0810')
    cv.pts([(ox + 55, 7)], '#3B1E0C')
    cv.pts([(ox + 56, 7)], '#7A4618')
    cv.pts([(ox + 57, 7)], '#3B1E0C')
    cv.pts([(ox + 56, 6)], '#DCD8EA')
    cv.pts([(ox + 55, 8), (ox + 56, 8), (ox + 57, 8)], '#14111B')
    # nose
    cv.pts([(ox + 65, 8), (ox + 66, 8), (ox + 67, 9), (ox + 66, 9), (ox + 65, 9), (ox + 67, 10), (ox + 66, 10)], '#060509')
    cv.pts([(ox + 65, 8)], '#4A4560')
    cv.pts([(ox + 66, 11)], '#0E0B13')
    # mouth line + lip
    cv.pts([(ox + 66, 12), (ox + 65, 13), (ox + 64, 13), (ox + 63, 14), (ox + 62, 14), (ox + 61, 14), (ox + 60, 14), (ox + 59, 13)], '#0B0910')
    # whisker dots
    cv.pts([(ox + 62, 11), (ox + 63, 12), (ox + 61, 12)], '#3A344A')

    # ---------------- collar (mint) + blue tag
    nx = cv.XX + 0.5 - ox
    ny = cv.YY + 0.5
    # band across the neck, slanting from behind the ear down to the throat
    a = np.array([44.0, 13.5])
    b = np.array([51.8, 20.0])
    d = b - a
    t = ((nx - a[0]) * d[0] + (ny - a[1]) * d[1]) / (d @ d)
    dist = ((nx - a[0]) * d[1] - (ny - a[1]) * d[0]) / np.linalg.norm(d)
    collar = (dist > -1.0) & (dist < 1.25) & (t > -0.4) & (t < 1.3) & (neck | chest | jaw) & ~ear
    collar &= ~(muzzle)
    cv.fill(collar, '#55341F')
    cv.fill(collar & ~sh(collar, 1, 1), '#86593A')
    cv.fill(collar & ~sh(collar, -1, -1) & ~(collar & ~sh(collar, 1, 1)), '#33200F')
    tag = cv.rect(ox + 51, 21, ox + 53, 24)
    cv.fill(tag, '#3A5FB0')
    cv.pts([(ox + 51, 21)], '#8FB0F0')
    cv.pts([(ox + 52, 23)], '#203A78')

    # ---------------- paws: toe lines
    cv.pts([(ox + 64, 31), (ox + 64, 32), (ox + 62, 32)], '#0C0A11')
    cv.pts([(ox + 65, 30), (ox + 63, 30)], '#3A3449')
    cv.pts([(ox + 62, 29)], '#0C0A11')
    cv.pts([(ox + 30, 32), (ox + 28, 33)], '#0C0A11')

    if happy:
        # eyes closed in a happy squint + tongue out
        cv.pts([(ox + 55, 6), (ox + 56, 6), (ox + 57, 6), (ox + 55, 7), (ox + 56, 7), (ox + 57, 7), (ox + 55, 8), (ox + 56, 8), (ox + 57, 8)], FUR[3])
        cv.pts([(ox + 54, 7), (ox + 55, 6), (ox + 56, 6), (ox + 57, 6), (ox + 58, 7)], '#0B0810')
        cv.pts([(ox + 59, 14), (ox + 60, 14)], '#3A1820')
        tongue = cv.rect(ox + 60, 14, ox + 63, 18)
        tongue[17, ox + 60] = False
        cv.fill(tongue, '#D9707A')
        cv.pts([(ox + 61, 15), (ox + 61, 16)], '#A94F5C')
        cv.pts([(ox + 62, 14)], '#F2A0A8')
        sil = sil | tongue
    # ---------------- outline
    cv.fill(edge_out(sil), OUTL)
    # soften outline on the lit top edge: use a dark plum instead of near-black where it meets light
    return cv


if __name__ == '__main__':
    cv = make_whiskey()
    cv.save('whiskey_preview.png', scale=10, bg='#B7A6E8')
