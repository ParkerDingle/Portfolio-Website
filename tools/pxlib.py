"""Small pixel-art helper library: a Canvas with masks, cel shading and outlines."""
import numpy as np
from PIL import Image

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def C(h):
    if not isinstance(h, str):
        return np.array(h, np.float32)
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


class Canvas:
    def __init__(self, w, h, bg=None):
        self.W, self.H = w, h
        self.img = np.zeros((h, w, 3), np.float32)
        self.alpha = np.zeros((h, w), bool)
        if bg is not None:
            self.img[:] = C(bg)
            self.alpha[:] = True
        self.YY, self.XX = np.mgrid[0:h, 0:w]
        self.BM = BAYER[self.YY % 4, self.XX % 4]

    # ---------------- masks
    def rect(self, x0, y0, x1, y1):
        return (self.XX >= x0) & (self.XX < x1) & (self.YY >= y0) & (self.YY < y1)

    def ell(self, cx, cy, rx, ry):
        return ((self.XX + 0.5 - cx) / rx) ** 2 + ((self.YY + 0.5 - cy) / ry) ** 2 <= 1.0

    def poly(self, pts):
        xx = self.XX + 0.5
        yy = self.YY + 0.5
        m = np.zeros((self.H, self.W), bool)
        n = len(pts)
        for i in range(n):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % n]
            if y1 == y2:
                continue
            cond = ((y1 > yy) != (y2 > yy)) & (xx < (x2 - x1) * (yy - y1) / (y2 - y1) + x1)
            m ^= cond
        return m

    def rrect(self, x0, y0, x1, y1, r=1):
        x0, y0, x1, y1 = (int(round(v)) for v in (x0, y0, x1, y1))
        m = self.rect(x0, y0, x1, y1)
        for i in range(r):
            for j in range(r - i):
                for (cx, cy, sx, sy) in ((x0, y0, 1, 1), (x1 - 1, y0, -1, 1), (x0, y1 - 1, 1, -1), (x1 - 1, y1 - 1, -1, -1)):
                    xx, yy = cx + sx * i, cy + sy * j
                    if 0 <= xx < self.W and 0 <= yy < self.H:
                        m[yy, xx] = False
        return m

    def thick_line(self, pts, w):
        """mask of a polyline with half-width w"""
        m = np.zeros((self.H, self.W), bool)
        px_, py_ = self.XX + 0.5, self.YY + 0.5
        for (x1, y1), (x2, y2) in zip(pts[:-1], pts[1:]):
            dx, dy = x2 - x1, y2 - y1
            L2 = dx * dx + dy * dy or 1e-9
            t = np.clip(((px_ - x1) * dx + (py_ - y1) * dy) / L2, 0, 1)
            d = np.hypot(px_ - (x1 + t * dx), py_ - (y1 + t * dy))
            m |= d <= w
        return m

    # ---------------- painting
    def fill(self, m, c):
        self.img[m] = C(c)
        self.alpha[m] = True

    def px(self, x, y, c):
        if 0 <= x < self.W and 0 <= y < self.H:
            self.img[y, x] = C(c)
            self.alpha[y, x] = True

    def pts(self, lst, c):
        for (x, y) in lst:
            self.px(x, y, c)

    def hline(self, x0, x1, y, c):
        self.fill(self.rect(x0, y, x1 + 1, y + 1), c)

    def vline(self, x, y0, y1, c):
        self.fill(self.rect(x, y0, x + 1, y1 + 1), c)

    def line(self, x0, y0, x1, y1, c):
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        while True:
            self.px(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def blend(self, m, c, a):
        self.img[m] = self.img[m] * (1 - a) + C(c) * a

    def darken(self, m, f=0.75, tint='#3A2C6A', ta=0.18):
        self.img[m] = self.img[m] * f
        self.img[m] = self.img[m] * (1 - ta) + C(tint) * ta * f

    def dith(self, m, c, level):
        self.fill(m & (self.BM < level), c)

    def sprite(self, x0, y0, rows, pal):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in pal:
                    self.px(x0 + i, y0 + j, pal[ch])

    def paste(self, other, x0, y0, flip=False):
        src, a = other.img, other.alpha
        if flip:
            src, a = src[:, ::-1], a[:, ::-1]
        h, w = a.shape
        for j in range(h):
            yy = y0 + j
            if not (0 <= yy < self.H):
                continue
            for i in range(w):
                xx = x0 + i
                if 0 <= xx < self.W and a[j, i]:
                    self.img[yy, xx] = src[j, i]
                    self.alpha[yy, xx] = True

    def save(self, path, scale=1, bg=None):
        im = self.img.copy()
        if bg is not None:
            im[~self.alpha] = C(bg)
        out = Image.fromarray(np.clip(np.round(im), 0, 255).astype(np.uint8))
        if scale != 1:
            out = out.resize((self.W * scale, self.H * scale), Image.NEAREST)
        out.save(path)
        return out


# ---------------- mask utilities
def sh(m, dx, dy):
    """shift mask so that out[y, x] = m[y-dy, x-dx]"""
    out = np.zeros_like(m)
    H, W = m.shape
    ys = slice(max(0, dy), H + min(0, dy))
    yd = slice(max(0, -dy), H + min(0, -dy))
    xs = slice(max(0, dx), W + min(0, dx))
    xd = slice(max(0, -dx), W + min(0, -dx))
    out[ys, xs] = m[yd, xd]
    return out


def dil(m):
    return m | sh(m, 1, 0) | sh(m, -1, 0) | sh(m, 0, 1) | sh(m, 0, -1)


def dil8(m):
    d = dil(m)
    return d | sh(m, 1, 1) | sh(m, -1, -1) | sh(m, 1, -1) | sh(m, -1, 1)


def ero(m):
    return ~dil(~m)


def edge_out(m):
    return dil(m) & ~m


def edge_in(m):
    return m & ~ero(m)


def cel(cv, m, ramp, light=(-1, -1), hi=1, mid=3, sh_=2, shade_only=None):
    """Cel-shade mask m with ramp [darkest, dark, base, light, highlight].
    light = direction the light comes FROM (dx, dy) in pixel steps."""
    lx, ly = light
    tgt = m if shade_only is None else (m & shade_only)
    base = ramp[2]
    cv.fill(tgt, base)
    # shadow side (away from light)
    if sh_:
        s2 = m & ~sh(m, lx * sh_, ly * sh_)
        cv.fill(tgt & s2, ramp[1])
        s1 = m & ~sh(m, lx, ly)
        cv.fill(tgt & s1, ramp[0])
    # lit side
    if mid:
        l2 = m & ~sh(m, -lx * mid, -ly * mid)
        cv.fill(tgt & l2, ramp[3])
    if hi:
        l1 = m & ~sh(m, -lx * hi, -ly * hi)
        cv.fill(tgt & l1, ramp[4])
