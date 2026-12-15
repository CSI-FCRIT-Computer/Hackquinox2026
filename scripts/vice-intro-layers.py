"""Cut the lettering plane for the intro camera out of the supplied GTA VI logo artwork.

type plane : a black wall with the letter windows cut out of it: the letter structure (black gaps, a thin
             band of each window's edge) plus everything outside the logo, with a violet-to-pink outline on
             the outer rim. RGBA. It is redrawn flat from the masks rather than from the source pixels, which
             are too low-res to enlarge. Through the windows the intro shows the hero key art.

Usage (from the repo root):
    python scripts/vice-intro-layers.py art-source/gta-vi-logo-artwork.jpg public
Writes public/intro/vice-type.webp and prints the crop size
(VICE_ART.width/height in src/components/intro/viceArt.js must match it).
Requires opencv-python-headless, numpy and Pillow.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
DEBUG = '--debug' in sys.argv
im = cv2.imread(src)
H, W = im.shape[:2]
mx = im.max(axis=2)

def ell(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

# Silhouette
bright = (mx > 40).astype(np.uint8)
closed = cv2.morphologyEx(bright, cv2.MORPH_CLOSE, ell(7))
ff = closed * 255
cv2.floodFill(ff, np.zeros((H + 2, W + 2), np.uint8), (0, 0), 128)
sil = (ff != 128).astype(np.uint8)

dist = cv2.distanceTransform(sil, cv2.DIST_L2, 3)
rim = ((dist <= 5) & (sil > 0)).astype(np.uint8)

dark = ((mx <= 30) & (sil > 0)).astype(np.uint8)
dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, ell(1))  # thin ink lines are illustration, not type
structure = (dark | rim).astype(np.uint8)

# Keep only the connected type network (gaps + rim); isolated dark blobs belong to the illustration.
n, lab, stats, _ = cv2.connectedComponentsWithStats(structure, 8)
main = np.argmax(stats[1:, cv2.CC_STAT_AREA]) + 1
structure = (lab == main).astype(np.uint8)
# Isolated pure-black counters (the slots inside g, R, a, d, o ...) are type too: solid, near-rectangular, truly black.
for i in range(1, n):
    if i == main:
        continue
    x, y, w, h, a = stats[i]
    comp = lab == i
    m_ = mx[comp].mean()
    if a >= 25 and min(w, h) >= 3 and ((m_ < 18 and a / float(w * h) > 0.55) or (m_ < 12 and a > 300)):
        structure[comp] = 1
# The VI glyphs are outlined with a thin dark violet line instead of black.
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
violet = ((hsv[..., 0] >= 132) & (hsv[..., 0] <= 168) & (hsv[..., 1] > 140) & (hsv[..., 2] < 120) & (sil > 0)).astype(np.uint8)
violet = cv2.morphologyEx(violet, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2)))
n2, lab2, st2, _ = cv2.connectedComponentsWithStats(violet, 8)
for i in range(1, n2):
    x, y, w, h, a = st2[i]
    if max(w, h) >= 30:  # long strokes only, not illustration detail
        structure[lab2 == i] = 1
# Smooth the type edges a little (JPEG ragged edges) without eating real gaps.
structure = cv2.morphologyEx(structure, cv2.MORPH_CLOSE, ell(1))
structure &= sil

fill = (sil > 0) & (structure == 0)
# drop specks of fill inside black bars
n, lab, stats, _ = cv2.connectedComponentsWithStats(fill.astype(np.uint8), 8)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] < 60:
        structure[lab == i] = 1
fill = ((sil > 0) & (structure == 0)).astype(np.uint8)

# Edge band: the first few px of every window (holds the letters' coloured inner strokes).
band = (cv2.dilate(structure, ell(3)) & fill).astype(np.uint8)
type_mask = (structure | band).astype(np.uint8)

# ---- crop to the logo with margin
ys, xs = np.where(sil > 0)
PAD = 64
x0, x1 = max(0, xs.min() - PAD), min(W, xs.max() + PAD + 1)
y0, y1 = max(0, ys.min() - PAD), min(H, ys.max() + PAD + 1)
crop = lambda a: a[y0:y1, x0:x1]
imc, silc, typec, fillc, structc = map(crop, (im, sil, type_mask, fill, structure))
ch, cw = imc.shape[:2]

# ---- type plane: the letter windows and the outer outline traced as straight-edged polygons (the letters are
# blocky), drawn anti-aliased at TYPE_S x. Stray illustration specks inside windows are dropped; the letters'
# real counters (solid, near-rectangular) are kept.
TYPE_S = 4
SHIFT = 4  # sub-pixel precision for fillPoly
win = ((silc > 0) & (typec == 0)).astype(np.uint8)
ART_SPECK = int(os.environ.get('ART_SPECK', 20))
ART_RATIO = float(os.environ.get('ART_RATIO', 0.5))
CLOSE_K = int(os.environ.get('CLOSE_K', 9))
RECT = lambda k: cv2.getStructuringElement(cv2.MORPH_RECT, (k, k))

def artefact(st, speck=ART_SPECK, ratio=ART_RATIO):
    # a speck, or an irregular (diagonal, ragged) patch: illustration lines that crossed the lettering.
    # The letters' real cuts and counters are square-cut, so they fill their bounding box.
    x, y, w, h, a = st
    return a < speck or (a < 900 and a / float(w * h) < ratio)

def patch(mask, changed, value):
    n, lab, st, _ = cv2.connectedComponentsWithStats(changed.astype(np.uint8), 8)
    for k in range(1, n):
        if artefact(st[k]):
            mask[lab == k] = value

def repair(win):
    """Each letter window on its own: fill bites, then trim spurs, keeping square-cut letter details."""
    out = np.zeros_like(win)
    n, lab = cv2.connectedComponents(win, 8)
    for k in range(1, n):
        m = (lab == k).astype(np.uint8)
        if m.sum() < 60:
            continue
        patch(m, cv2.morphologyEx(m, cv2.MORPH_CLOSE, RECT(CLOSE_K)) & (1 - m), 1)
        patch(m, m & (1 - cv2.morphologyEx(m, cv2.MORPH_OPEN, RECT(5))), 0)
        out |= m
    return out

win = repair(win)
contours, hier = cv2.findContours(win, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)

def snap(p, tol=np.tan(np.radians(14))):
    """Square up near-horizontal and near-vertical edges (the V's diagonals are left alone)."""
    p = p.reshape(-1, 2).astype(np.float32)
    for _ in range(3):
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            dx, dy = b - a
            if abs(dy) <= abs(dx) * tol:
                a[1] = b[1] = (a[1] + b[1]) / 2
            elif abs(dx) <= abs(dy) * tol:
                a[0] = b[0] = (a[0] + b[0]) / 2
    return p

def poly(c, eps=1.6, square=True):
    p = cv2.approxPolyDP(c, eps, True)
    p = snap(p) if square else p.reshape(-1, 2).astype(np.float32)
    return np.round((p + 0.5) * TYPE_S * (1 << SHIFT)).astype(np.int32)

outer, holes = [], []
for idx, c in enumerate(contours):
    if hier[0][idx][3] < 0:
        if cv2.contourArea(c) >= 30:
            outer.append(poly(c))
        continue
    # holes inside a window: keep the letters' counters (square-cut), drop leftover illustration marks
    x, y, w, h = cv2.boundingRect(c)
    if not artefact((x, y, w, h, cv2.contourArea(c)), speck=40, ratio=0.6):
        holes.append(poly(c))

HS, WS = ch * TYPE_S, cw * TYPE_S
windows = np.zeros((HS, WS), np.uint8)
cv2.fillPoly(windows, outer, 255, cv2.LINE_AA, SHIFT)
cv2.fillPoly(windows, holes, 0, cv2.LINE_AA, SHIFT)

# Letters the illustration crossed too heavily to trace (Jason's face on the d, his jacket on the V, which also
# merged with the o behind it): redrawn by hand, in crop px measured against the source. Specific to this crop.
def hand(pts):
    return np.round(np.array(pts, np.float32) * TYPE_S * (1 << SHIFT)).astype(np.int32)

D_AREA = [(378, 70), (452, 70), (452, 196), (378, 196)]
D_SHAPE = [(420, 78), (443, 78), (443, 187), (385, 187), (385, 105), (420, 105)]
D_COUNTER = [(408, 122), (418, 122), (418, 164), (408, 164)]
V_AREA = [(332, 316), (514, 316), (421, 520)]  # the V letter, arms included: it sits over the o
V_SHAPE = [(354, 322), (497, 322), (421, 494)]
cv2.fillPoly(windows, [hand(D_AREA), hand(V_AREA)], 0, cv2.LINE_AA, SHIFT)
cv2.fillPoly(windows, [hand(D_SHAPE), hand(V_SHAPE)], 255, cv2.LINE_AA, SHIFT)
cv2.fillPoly(windows, [hand(D_COUNTER)], 0, cv2.LINE_AA, SHIFT)
alpha = 255 - windows

# outline: a thin line along the logo's outer edge, violet at the top to pink at the bottom
sil_c, _ = cv2.findContours(silc.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
edge = max(sil_c, key=cv2.contourArea)
rim = np.zeros((HS, WS), np.uint8)
cv2.polylines(rim, [poly(edge, 0.8, square=False)], True, 255, int(2.2 * TYPE_S), cv2.LINE_AA, SHIFT)
rim = (rim.astype(np.float32) / 255)[..., None]
k = np.linspace(0, 1, HS, dtype=np.float32)[:, None, None]
grad = np.array([214, 107, 155], np.float32) * (1 - k) + np.array([168, 95, 255], np.float32) * k  # BGR
col = (grad * rim).astype(np.uint8)
type_rgba = np.dstack([col, alpha])

# ---- write assets
def save_webp(bgra, path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)).save(path, 'WEBP', method=6, **kw)
    print(path, os.path.getsize(path) // 1024, 'KiB')

save_webp(type_rgba, out + '/intro/vice-type.webp', quality=88, alpha_quality=100)
print(json.dumps({'width': int(cw), 'height': int(ch), 'typeScale': TYPE_S,
                  'crop': [int(x0), int(y0), int(x1), int(y1)]}))

if DEBUG:
    vis = imc.copy()
    vis[structc > 0] = (0, 0, 255)
    vis[(typec > 0) & (structc == 0)] = (0, 255, 255)
    cv2.imwrite(out + '/layers_vis.png', cv2.resize(vis, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST))
