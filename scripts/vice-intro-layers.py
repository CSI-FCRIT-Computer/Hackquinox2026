"""Split the supplied GTA VI artwork into two depth planes for the intro camera.

type plane : a black wall with the letter windows cut out of it: the letter structure (black gaps, outline
             rim, a thin band of each window's edge) plus everything outside the logo. RGBA.
art plane  : the illustration seen through the windows, with the lettering inpainted away; opaque under the
             whole logo, fading softly outside it (the wall hides that fade until the camera is through).

Usage (from the repo root):
    python scripts/vice-intro-layers.py art-source/gta-vi-logo-artwork.jpg public
Writes public/intro/vice-type.webp and public/scenes/vice-characters.webp, and prints the crop size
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

# ---- art plane: inpaint everything that is not clean illustration
hole = ((typec > 0) | (silc == 0)).astype(np.uint8) * 255
hole = cv2.dilate(hole, ell(1))
art = cv2.inpaint(imc, hole, 9, cv2.INPAINT_TELEA)
# Soften the inpainted regions a touch more so they read as paint, not smears
soft = cv2.GaussianBlur(art, (0, 0), 2.2)
hm = cv2.GaussianBlur((hole > 0).astype(np.float32), (0, 0), 1.5)[..., None]
art = (art * (1 - hm) + soft * hm).astype(np.uint8)
# Outside the logo there is no real picture, only extrapolated colour: render it as atmosphere (heavy blur),
# blending in over the first few units beyond the outline.
d_sil = cv2.distanceTransform((silc == 0).astype(np.uint8), cv2.DIST_L2, 5)
haze = cv2.GaussianBlur(art, (0, 0), 14)
hz = np.clip((d_sil - 2) / 14.0, 0, 1)[..., None]
art = (art * (1 - hz) + haze * hz).astype(np.uint8)

# alpha: opaque under the logo, then a long soft fade around a rounded hull of it, so in the hero the
# illustration dissolves into the ink instead of showing the letter-shaped outline
hull = cv2.GaussianBlur(silc.astype(np.float32), (0, 0), 34) > 0.3
core = (hull | (silc > 0)).astype(np.uint8)
d_out = cv2.distanceTransform(1 - core, cv2.DIST_L2, 5)
FADE = 44.0
t = np.clip(d_out / FADE, 0, 1)
a_core = (1 - t * t * (3 - 2 * t)).astype(np.float32)
# never reach the crop edge
yy, xx = np.mgrid[0:ch, 0:cw]
edge = np.minimum.reduce([xx, yy, cw - 1 - xx, ch - 1 - yy]).astype(np.float32)
a_core *= np.clip(edge / 10.0, 0, 1)

def up(img, s, interp=cv2.INTER_LANCZOS4):
    return cv2.resize(img, (cw * s, ch * s), interpolation=interp)

def unsharp(img, r, amt):
    b = cv2.GaussianBlur(img, (0, 0), r)
    return cv2.addWeighted(img, 1 + amt, b, -amt, 0)

ART_S = 3
art_up = unsharp(up(art, ART_S), 1.6, 0.35)
alpha = np.clip(up(a_core, ART_S, cv2.INTER_LINEAR), 0, 1)
art_rgba = np.dstack([art_up, (alpha * 255).astype(np.uint8)])

# ---- type plane: crisp, upscaled mask (smooth-upscale then re-threshold = vector-like edges)
TYPE_S = 4
wall = ((typec > 0) | (silc == 0)).astype(np.float32)  # everything but the letter windows
m = up(wall, TYPE_S, cv2.INTER_CUBIC)
m = cv2.GaussianBlur(m, (0, 0), 1.2)
m = np.clip((m - 0.5) * 2.2 + 0.5, 0, 1)
# colour: original pixels for the band/rim, pure black for the gaps
col = unsharp(up(imc, TYPE_S), 2, 0.4)
s = up(structc.astype(np.float32), TYPE_S, cv2.INTER_CUBIC)
s = np.clip((cv2.GaussianBlur(s, (0, 0), 1.2) - 0.5) * 2.2 + 0.5, 0, 1)[..., None]
rimc = up(((cv2.distanceTransform(silc, cv2.DIST_L2, 3) <= 5) & (silc > 0)).astype(np.float32), TYPE_S, cv2.INTER_LINEAR)[..., None]
# inside the black gaps (not rim, not band) force true black so JPEG noise does not shimmer when enlarged
outside = up((silc == 0).astype(np.float32), TYPE_S, cv2.INTER_LINEAR)[..., None]
blackness = np.clip(np.maximum(s, outside) - rimc, 0, 1)
col = (col * (1 - blackness)).astype(np.uint8)
type_rgba = np.dstack([col, (m * 255).astype(np.uint8)])

# ---- write assets
def save_webp(bgra, path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)).save(path, 'WEBP', method=6, **kw)
    print(path, os.path.getsize(path) // 1024, 'KiB')

save_webp(type_rgba, out + '/intro/vice-type.webp', quality=88, alpha_quality=100)
save_webp(art_rgba, out + '/scenes/vice-characters.webp', quality=86, alpha_quality=90)
print(json.dumps({'width': int(cw), 'height': int(ch), 'artScale': ART_S, 'typeScale': TYPE_S,
                  'crop': [int(x0), int(y0), int(x1), int(y1)]}))

if DEBUG:
    vis = imc.copy()
    vis[structc > 0] = (0, 0, 255)
    vis[(typec > 0) & (structc == 0)] = (0, 255, 255)
    cv2.imwrite(out + '/layers_vis.png', cv2.resize(vis, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST))
