"""Cut a backdrop painting into two planes, so the sky moves slower than the town when the camera moves.

  python social/tools/split_backdrop.py nubia-street nubia-street-sunset nubia-street-night --mask nubia-street-night nubia-street --town 600,915,641,1100

Writes <id>-town.png (sky see-through) and <id>-sky.jpg (sky carried on behind the houses) next to the painting.
All ids share one outline, found on --mask (sky is only what every painting named there agrees on).
"""
import argparse
from multiprocessing.pool import ThreadPool
from pathlib import Path
import cv2, numpy as np
IMG = Path(__file__).resolve().parents[1] / 'assets/images'

def sky_mask(im):
    h, w = im.shape[:2]; m = np.zeros((h + 2, w + 2), np.uint8); blur = cv2.bilateralFilter(im, 7, 18, 5)
    for x in range(20, w, 60): 
        if not m[21, x + 1]: cv2.floodFill(blur.copy(), m, (x, 20), 0, (5,) * 3, (5,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    m = cv2.morphologyEx(m[1:-1, 1:-1], cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # moon, stars and clouds are islands in the sky: anything not joined to the bottom belongs to it
    # unless it reaches down to the rooftops
    n, lb, st, _ = cv2.connectedComponentsWithStats((m == 0).astype(np.uint8))
    return ~np.isin(lb, [i for i in range(1, n) if st[i, 1] + st[i, 3] > a.roof])

ap = argparse.ArgumentParser(); ap.add_argument('ids', nargs='+'); ap.add_argument('--mask', nargs='+', required=True); ap.add_argument('--roof', type=int, default=700, help='y of the highest rooftop, px'); ap.add_argument('--town', nargs='*', default=[], help='boxes x0,y0,x1,y1 that are never sky'); a = ap.parse_args()
sky = np.all([sky_mask(cv2.imread(str(IMG / f'{m}.png'))) for m in a.mask], 0)
for b in a.town: x0, y0, x1, y1 = map(int, b.split(',')); sky[y0:y1, x0:x1] = False
n, lb, st, _ = cv2.connectedComponentsWithStats((~sky).astype(np.uint8)); sky |= np.isin(lb, [i for i in range(1, n) if st[i, 4] < 4000])   # stray stars
soft = cv2.GaussianBlur(cv2.erode(sky.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .9)
def split(i):
    im = cv2.imread(str(IMG / f'{i}.png')).astype(np.float32); h, w = sky.shape; town = np.dstack([im, 255 * (1 - soft)]); cv2.imwrite(str(IMG / f'{i}-town.png'), town.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 6])
    # behind the houses: each row carries on in its own colour, taken from the sky next to it
    safe = cv2.erode(sky.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32); f = im * safe[..., None]; num, den = np.zeros_like(im), np.zeros((h, w), np.float32)
    for sx, sy, g in ((40, 12, 1), (260, 20, 1e-3), (700, 200, 1e-7)):
        k = .25; q = lambda z: cv2.resize(cv2.GaussianBlur(cv2.resize(z, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (0, 0), sx * k, sigmaY=sy * k), (w, h)); num += q(f) * g; den += q(safe) * g
    fill = num / np.maximum(den, 1e-12)[..., None]; out = im * safe[..., None] + fill * (1 - safe[..., None]); cv2.imwrite(str(IMG / f'{i}-sky.jpg'), out.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
with ThreadPool(3) as t: t.map(split, a.ids)
print('sky', round(sky.mean(), 3))
