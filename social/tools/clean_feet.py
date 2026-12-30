#!/usr/bin/env python3
"""Remove the pale floor disc (or white gap) a cut-out pose kept near its feet.

The scenes draw their own shadow, so a leftover disc shows up as a grey plate.
App poses are never edited: the cleaned copy goes to assets/images/clean/<who>-<pose>.png
and scripts/sync-assets.mjs uses it for the videos. Social poses get a copy the same way.

    python3 clean_feet.py nono/surprised nono/wave nono/wrong nono/shy fofo/shy othmana/talk othmana/shout
"""
import json, sys
from pathlib import Path
import cv2, numpy as np

SOCIAL = Path(__file__).resolve().parents[1]
APP = SOCIAL.parent / 'app/assets/characters'
OUT = SOCIAL / 'assets/images/clean'
extra = json.loads((SOCIAL / 'assets/manifest.json').read_text())['characters']
OUT.mkdir(parents=True, exist_ok=True)
for item in sys.argv[1:]:
    who, _, rest = item.partition('/')
    pose, *gaps = rest.split('@')   # fofo/rest@178,365: also empties the white gap at that point
    p = extra.get(who, {}).get('poses', {}).get(pose)
    src = SOCIAL / 'assets' / p['file'] if p else APP / who / f'{pose}.png'
    im = cv2.imread(str(src), -1)
    if gaps:
        for g in gaps:
            x, y = map(int, g.split(','))
            pale = ((im[..., :3].min(2) > 205) & (im[..., 3] > 0)).astype(np.uint8)
            _, lab = cv2.connectedComponents(pale)
            assert lab[y, x], f'{item}: not a white gap'
            im[..., 3][cv2.dilate((lab == lab[y, x]).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
        cv2.imwrite(str(OUT / f'{who}-{pose}.png'), im)
        print(item)
        continue
    h, w = im.shape[:2]
    c = im[..., :3].astype(int)
    grey = (c.max(2) - c.min(2) < 34) & (c.min(2) > 120) & (im[..., 3] > 0)
    grey[:int(h * .72)] = False
    n, lab, st, _ = cv2.connectedComponentsWithStats(grey.astype(np.uint8))
    # shoes and socks are small, closed shapes; the leftover is the big one
    discs = [i for i in range(1, n) if st[i][2] > 2.5 * st[i][3] and st[i][4] > .006 * h * w]
    k = max(discs or range(1, n), key=lambda i: st[i][4])
    hit = (lab == k).astype(np.uint8)
    near = cv2.dilate(hit, np.ones((5, 5), np.uint8)) > 0
    im[..., 3][(hit > 0) | (near & (c.min(2) > 105) & (c.max(2) - c.min(2) < 48))] = 0
    x, y, bw, bh = st[k][:4]
    if bw > 2.5 * bh:   # a disc: follow it to its soft rim, stopping at the shoes' dark outline
        box = np.zeros((h, w), bool); box[max(0, y - 8):y + bh + 10, max(0, x - 130):x + bw + 130] = True
        pale = (c.max(2) - c.min(2) < 62) & (c.min(2) > 95)
        rim = box & (im[..., 3] > 0) & (pale | (im[..., 3] < 170))
        _, lab2 = cv2.connectedComponents((rim | (hit > 0)).astype(np.uint8), connectivity=8)
        # a foot can split the disc: take the loose pieces at the same height too
        seed = hit > 0
        for i in range(1, n):
            if st[i][1] >= y - 4 and st[i][1] + st[i][3] <= y + bh + 6 and st[i][4] > 40:
                piece = lab == i
                if (im[..., 3][cv2.dilate(piece.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] < 170).any():
                    seed |= piece
        ids = np.unique(lab2[seed])
        im[..., 3][np.isin(lab2, ids[ids > 0]) | (box & (im[..., 3] < 170))] = 0
    cv2.imwrite(str(OUT / f'{who}-{pose}.png'), im)
    print(item, st[k].tolist())
