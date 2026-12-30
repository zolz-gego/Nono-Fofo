"""Living faces: talking mouths and blinks for the characters, bent out of their own drawings.

For every pose in FACES this finds the mouth and eyes near the given points and writes one sprite strip,
social/assets/faces/<who>-<pose>.png, plus faces.json with the cells and where they sit on the pose.
Nothing is redrawn except closed eyelids, and a small talking mouth on poses whose mouth is shut.

  ~/.local/share/cinetic-venv/bin/python social/tools/make_faces.py [--debug folder]

Points are px in the pose's own PNG. Mouth: (x, y), or a box (x0, y0, x1, y1) if finding it goes wrong.
`draw`: the pose's mouth is shut, so paint one. Leave `eyes` out when they are already closed.
"""
import argparse, json, re
from multiprocessing import Pool
from pathlib import Path
import cv2, numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'social/assets/faces'
APP, SOC = 'app/assets/characters/{who}/{pose}.png', 'social/assets/images/{who}-{pose}.png'
# mouth shapes: (how open, how wide). The first is shut, the last two are the round "ooo".
SHAPES = [(.16, .96), (.42, .97), (.72, 1), (1.0, 1), (1.16, 1), (.95, .7), (1.22, .66)]
FACES = {
 'fofo': {'cheer': dict(m=(199, 234)), 'dance': dict(m=(369, 455)), 'encourage': dict(m=(188, 239), draw=30, eyes=[(145, 190), (231, 192)]),
  'fall': dict(m=(322, 294), draw=40, eyes=[(276, 233), (389, 236)]), 'hint': dict(m=(194, 411), eyes=[(152, 360), (239, 371)]), 'hold': dict(m=(214, 233), eyes=[(159, 192), (237, 161)]),
  'hush': dict(m=(160, 236, 236, 282), eyes=[(156, 201), (245, 194)]), 'idle': dict(m=(125, 244), eyes=[(85, 186), (180, 200)]), 'kick': dict(m=(383, 358), eyes=[(328, 277), (454, 274)]),
  'lift': dict(m=(438, 445), eyes=[(345, 328), (531, 330)]), 'lookup': dict(m=(367, 445), eyes=[(260, 339), (434, 311)]), 'rest': dict(m=(204, 267)), 'shy': dict(m=(121, 226)),
  'surprised': dict(m=(138, 255), eyes=[(99, 196), (182, 197)]), 'tired': dict(m=(226, 259)), 'wrong': dict(m=(110, 239), draw=27, eyes=[(80, 180), (165, 198)]), 'run': dict(eyes=[(155, 194), (240, 194)])},
 'nono': {'banana': dict(eyes=[(212, 298), (361, 338)]), 'cheer': dict(m=(242, 285)), 'dance': dict(m=(358, 410)), 'encourage': dict(m=(220, 271), draw=36, eyes=[(169, 219), (269, 218)]),
  'hint': dict(m=(232, 284), eyes=[(185, 218), (279, 218)]), 'idle': dict(m=(215, 285), eyes=[(179, 215), (274, 231)]), 'jump': dict(m=(275, 300), eyes=[(209, 243), (309, 203)]),
  'lift': dict(m=(405, 430), eyes=[(329, 326), (484, 326)]), 'lookup': dict(m=(333, 388), eyes=[(244, 305), (376, 263)]), 'run': dict(eyes=[(389, 225), (487, 223)]),
  'shy': dict(m=(136, 195), eyes=[(94, 148), (167, 149)]), 'surprised': dict(m=(292, 285), eyes=[(252, 222), (342, 222)]), 'wrong': dict(m=(207, 287))},
 'othmana': {'idle': dict(m=(140, 306), eyes=[(78, 224), (198, 229)]), 'nervous': dict(m=(148, 303), eyes=[(82, 222), (203, 224)]), 'run': dict(m=(460, 312), eyes=[(403, 227), (526, 229)]),
  'secret': dict(m=(141, 306), eyes=[(83, 223), (205, 229)]), 'shout': dict(m=(268, 312), eyes=[(206, 224), (324, 224)]), 'smile': dict(m=(229, 317)),
  'talk': dict(m=(292, 313), eyes=[(231, 226), (351, 228)]), 'wave': dict(m=(263, 306), eyes=[(211, 223), (327, 227)])},
 'banana-man': {'idle': dict(m=(232, 311, 338, 356), eyes=[(258, 225), (356, 250)]), 'quiz': dict(m=(228, 313, 332, 360), eyes=[(252, 230), (349, 252)]),
  'shout': dict(m=(236, 303, 346, 392), eyes=[(276, 219), (367, 252)]), 'smile': dict(m=(232, 305, 342, 394))},
}

def skin_at(rgb, box):
    x0, y0, x1, y1 = [int(max(0, v)) for v in box]
    px = rgb[y0:y1, x0:x1].reshape(-1, 3).astype(np.float32)
    hsv = cv2.cvtColor(px[None].astype(np.uint8), cv2.COLOR_BGR2HSV)[0]
    ok = (hsv[:, 1] > 90) & (hsv[:, 2] > 120) & (hsv[:, 0] > 4) & (hsv[:, 0] < 22)
    return np.median(px[ok] if ok.sum() > 20 else px, axis=0)

def blob(rgb, skin, c, r, thr):
    """the filled shape near c that isn't skin"""
    h, w = rgb.shape[:2]
    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32); s = cv2.cvtColor(skin[None, None].astype(np.uint8), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)
    d = np.linalg.norm((lab - s) * [1, 1.0, 1.0], axis=2); yy, xx = np.mgrid[:h, :w]
    m = ((d > thr) & (np.hypot(xx - c[0], yy - c[1]) < r)).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
    near = [(np.hypot(xx[lb == i] - c[0], yy[lb == i] - c[1]).min() - .002 * st[i, 4], i) for i in range(1, n) if st[i, 4] > 12]
    if not near: return None
    k = (lb == min(near)[1]).astype(np.uint8); cs, _ = cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(k); cv2.drawContours(out, cs, -1, 1, -1); return out

smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))

def below(rgb, mask, skin):
    """True where something that isn't face starts (the jaw line, clothes); small creases don't count"""
    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32); s = cv2.cvtColor(skin[None, None].astype(np.uint8), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)
    non = ((np.linalg.norm(lab - s, axis=2) > 38) & (mask == 0)).astype(np.uint8); n, lb, st, _ = cv2.connectedComponentsWithStats(non, connectivity=8)
    for i in range(1, n):
        if st[i, 4] < mask.sum() * .14: non[lb == i] = 0
    return non

def bend(im, mask, wall, skin, open_, wide):
    """squeeze or stretch the mouth in `mask`; the lip above stays where it is, the jaw follows"""
    # take the drawn outline under the mouth along, or it smears when the mouth closes
    rgb8 = np.clip(im[..., :3], 0, 255).astype(np.uint8); g0 = max(3, int((np.nonzero(mask)[1].max() - np.nonzero(mask)[1].min()) * .09)); lab = cv2.cvtColor(rgb8, cv2.COLOR_BGR2LAB).astype(np.float32)
    dark = lab[..., 0] < cv2.cvtColor(skin[None, None].astype(np.uint8), cv2.COLOR_BGR2LAB)[0, 0, 0] - 14.
    down = np.zeros((2 * g0 + 1,) * 2, np.uint8); cv2.ellipse(down, (g0, g0), (g0, g0), 0, 0, 180, 1, -1); near = cv2.dilate(mask, down[::-1]) > 0
    mask = ((mask > 0) | (near & dark & (np.arange(mask.shape[0])[:, None] > np.nonzero(mask)[0].min() + 4) & (wall == 0))).astype(np.uint8)
    h, w = mask.shape; ys, xs = np.nonzero(mask); pts = np.float32(np.stack([xs, ys], 1)); c = (np.array([xs.min() + xs.max(), ys.min() + ys.max()]) / 2)
    l, r = pts[xs <= xs.min() + 3].mean(0), pts[xs >= xs.max() - 3].mean(0); a = np.arctan2(r[1] - l[1], r[0] - l[0]); a = np.clip(a, -.45, .45); ca, sa = np.cos(a), np.sin(a)
    U = lambda x, y: ((x - c[0]) * ca + (y - c[1]) * sa, -(x - c[0]) * sa + (y - c[1]) * ca)
    pu, pv = U(pts[:, 0], pts[:, 1]); hw = np.abs(pu).max(); H = pv.max() - pv.min()
    bins = np.arange(-int(hw) - 1, int(hw) + 2); top, bot = np.full(len(bins), np.nan), np.full(len(bins), np.nan); idx = np.round(pu).astype(int) + int(hw) + 1
    for i in np.unique(idx):
        v = pv[idx == i]; top[i], bot[i] = v.min(), v.max()
    ok = ~np.isnan(top); top = np.interp(bins, bins[ok], top[ok]); bot = np.interp(bins, bins[ok], bot[ok])
    g = cv2.getGaussianKernel(9, 2)[:, 0]; pad = lambda q: np.convolve(np.pad(q, 4, 'edge'), g, 'valid'); top, bot = pad(top), pad(bot)
    # how much face there is under each bit of the mouth
    room = np.zeros(len(bins)); far = max(H * 1.1, hw * .9)
    for i, b in enumerate(bins):
        d = np.arange(2, far); px = np.clip(np.round(c[0] + b * ca - (bot[i] + d) * sa).astype(int), 0, w - 1); py = np.clip(np.round(c[1] + b * sa + (bot[i] + d) * ca).astype(int), 0, h - 1)
        hit = np.nonzero(wall[py, px])[0]; room[i] = (d[hit[0]] if len(hit) else far) - 3
    kr = max(3, int(hw * .25)); room = np.array([room[max(0, i - kr):i + kr + 1].min() for i in range(len(room))]); room = np.maximum(3, pad(room))
    yy, xx = np.mgrid[:h, :w].astype(np.float32); u, v = U(xx, yy)
    # sideways first: which column of the mouth shows here
    inner, outer = wide * hw, hw * 1.32; au = np.abs(u); su = np.where(au < inner, au / wide, np.where(au < outer, hw + (au - inner) * (outer - hw) / (outer - inner), au)) * np.sign(u)
    t0, b0, r0 = (np.interp(u, bins, q) for q in (top, bot, room))
    fv = np.minimum(1 - smooth((t0 - 1 - v) / (H * .22)), 1 - smooth((v - b0) / np.maximum(r0 * .95, 2))); su = u + (su - u) * fv
    T, B = np.interp(su, bins, top), np.interp(su, bins, bot); hh = np.maximum(B - T, 1.0); k = smooth((hw * 1.3 - np.abs(su)) / (hw * .3)); s = 1 + (open_ - 1) * k
    rm = np.interp(su, bins, room); nb = np.minimum(T + s * hh, B + rm * .6); s = (nb - T) / hh; end = B + rm
    sv = np.where(v < T, v, np.where(v < nb, T + (v - T) / s, np.where(v < end, B + (v - nb) * (end - B) / np.maximum(end - nb, 1), v)))
    sx, sy = c[0] + su * ca - sv * sa, c[1] + su * sa + sv * ca
    out = cv2.remap(im, sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return np.clip(out, 0, 255)

def aa(shape, f, S=4):
    """draw at 4x and shrink, for soft edges"""
    m = np.zeros((shape[0] * S, shape[1] * S), np.uint8); f(m, S); return cv2.resize(m, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

def over(im, m, col): im[..., :3] = im[..., :3] * (1 - m[..., None]) + np.float32(col) * m[..., None]

def wipe(im, mask, grow):
    """paint skin over `mask`, taking its colour only from the skin around it"""
    k = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow * 2 + 1,) * 2)); u8 = np.clip(im[..., :3], 0, 255).astype(np.uint8); ys, xs = np.nonzero(k); R = max(xs.max() - xs.min(), ys.max() - ys.min())
    skin = skin_at(u8, (xs.min() - R * .3, ys.max(), xs.max() + R * .3, ys.max() + R * .5)); ok = ((np.linalg.norm(im[..., :3] - skin, axis=2) < 40) & (k == 0) & (im[..., 3] > 250)).astype(np.float32)
    sg = R * .22; f = cv2.GaussianBlur(im[..., :3] * ok[..., None], (0, 0), sg); n = cv2.GaussianBlur(ok, (0, 0), sg)[..., None]; f = (f + np.float32(skin) * .004) / (n + .004)
    a = cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.2)[..., None]; r = im.copy(); r[..., :3] = im[..., :3] * (1 - a) + f * a; return r

LINE, DARK, PINK = (20, 45, 92), (28, 22, 92), (92, 98, 226)   # BGR, as in the drawings
def paint_mouth(im, c, hw, open_, wide):
    W, H = (hw * .46, hw * .5 * open_) if wide < .8 else (hw * .74, hw * .56 * open_)
    def ell(g): return lambda m, S: cv2.ellipse(m, (int(c[0] * S), int((c[1] + H * .35) * S)), (max(1, int((W + g) * S)), max(1, int((H + g) * S))), 0, 0, 360, 255, -1)
    lw = max(1.6, hw * .085); body = aa(im.shape[:2], ell(0)); over(im, aa(im.shape[:2], ell(lw)), LINE); over(im, body, DARK)
    tongue = aa(im.shape[:2], lambda m, S: cv2.ellipse(m, (int(c[0] * S), int((c[1] + H * 1.05) * S)), (max(1, int(W * .72 * S)), max(1, int(H * .55 * S))), 0, 0, 360, 255, -1)) * body
    if open_ > .3: over(im, tongue, PINK)
    return im

def lids(im, eyes, shut):
    r = im.copy()
    for mask in eyes:
        ys, xs = np.nonzero(mask); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); hw, hh, cx = (x1 - x0) / 2, (y1 - y0) / 2, (x0 + x1) / 2
        clean = wipe(r, mask, max(3, int(hh * .2))); drop = 1.0 if shut else .52; yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
        edge = y0 + 2 * hh * (drop - .1 + .24 * ((xx - cx) / hw) ** 2) if not shut else np.full(yy.shape, y1 + 9.)
        a = np.clip(edge - yy + .5, 0, 1)[..., None]; r = r * (1 - a) + clean * a
        n = np.linspace(-1, 1, 25); base = y0 + 2 * hh * (.62 if shut else drop - .1); arc = [(cx + t * hw * .98, base + (hh * .30 * (1 - t * t) if shut else 2 * hh * .24 * t * t)) for t in n]
        over(r, aa(im.shape[:2], lambda m, S: cv2.polylines(m, [np.int32(np.array(arc) * S)], False, 255, int(max(2.2, hh * .17) * S), cv2.LINE_AA)), (18, 24, 44))
    return r

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--debug'); dbg = ap.parse_args().debug; OUT.mkdir(exist_ok=True); data = {}
    with Pool(4) as pool:
        for d in pool.starmap(build, [(who, dbg) for who in FACES]): data.update(d)
    (OUT / 'faces.json').write_text(json.dumps(data, indent=1)); print(sum(len(v) for v in data.values()), 'faces')

def build(who, dbg):
    data = {}; poses = FACES[who]
    if True:
        sheet = []
        for pose, f in poses.items():
            p = ROOT / APP.format(who=who, pose=pose); p = p if p.exists() else ROOT / SOC.format(who=who, pose=pose)
            im = cv2.imread(str(p), -1).astype(np.float32); rgb = np.where(im[..., 3:] > 8, im[..., :3], 200).astype(np.uint8); entry = {'w': im.shape[1], 'h': im.shape[0]}; cells = []
            scale = im.shape[1] / 100
            def cell(name, frames, mask):
                """keep only the pixels that change, in one box for all frames"""
                d = np.max([np.abs(q - im).max(2) for q in frames], 0) > 3; ys, xs = np.nonzero(d); x0, x1, y0, y1 = max(0, xs.min() - 4), min(im.shape[1], xs.max() + 5), max(0, ys.min() - 4), min(im.shape[0], ys.max() + 5)
                a = cv2.GaussianBlur(cv2.dilate(d.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1)
                a = np.minimum(a, im[..., 3] / 255)
                for q in frames:
                    t = q.copy(); t[..., 3] = 255 * a; cells.append(t[y0:y1, x0:x1])
                entry[name] = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), n=len(frames))
            show = [im]
            if 'm' in f:
                m = f['m']
                if len(m) == 4:
                    x0, y0, x1, y1 = m; hsv = cv2.cvtColor(rgb, cv2.COLOR_BGR2HSV); q = np.zeros(rgb.shape[:2], np.uint8); q[y0:y1, x0:x1] = 1
                    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(int); red = (hsv[..., 2] < 125) & (lab[..., 1] > 140) | (hsv[..., 2] > 225) & (hsv[..., 1] < 60) | (lab[..., 1] > 172)
                    k = cv2.morphologyEx((q & red).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(k); k = (lb == 1 + st[1:, 4].argmax()).astype(np.uint8)
                    cs, _ = cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); mask = np.zeros_like(k); cv2.drawContours(mask, cs, -1, 1, -1)
                else:
                    r = f.get('draw', 0) * 1.1 or 26 + scale * 9; skin = skin_at(rgb, (m[0] - r * 1.4, m[1] - r * .9, m[0] + r * 1.4, m[1] + r * 1.1)); mask = blob(rgb, skin, m, r * 1.5, 34 if 'draw' in f else 52)
                if 'draw' in f:
                    base = wipe(im, mask, 4); fr = [im if i == 0 else paint_mouth(base.copy(), m, f['draw'], o, w) for i, (o, w) in enumerate(SHAPES)]
                else:
                    ys, xs = np.nonzero(mask); q = (xs.max() - xs.min()) / 2; skin = skin_at(rgb, (xs.min() - q * .3, ys.min() - q * .3, xs.max() + q * .3, ys.max() + q * .4)); wall = below(rgb, mask, skin)
                    fr = [im if o == w == 1 else bend(im, mask, wall, skin, o, w) for o, w in SHAPES]
                cell('mouth', fr, mask); show += fr
            if 'eyes' in f:
                es = []
                for e in f['eyes']:
                    r = scale * 11 if who not in ('banana-man',) else 44; skin = skin_at(rgb, (e[0] - r * 1.6, e[1] - r, e[0] + r * 1.6, e[1] + r * 2)); b = blob(rgb, skin, e, r * 1.05, 45)
                    b = cv2.morphologyEx(b, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r * .16) + 1,) * 2)); es.append(b)
                fr = [lids(im, es, False), lids(im, es, True)]; cell('eyes', fr, None); show += fr
            H = max(c.shape[0] for c in cells); strip = np.zeros((H, sum(c.shape[1] for c in cells), 4), np.float32); x = 0; first = {}
            for c in cells: strip[:c.shape[0], x:x + c.shape[1]] = c; x += c.shape[1]
            ex = 0
            for k in ('mouth', 'eyes'):
                if k in entry: entry[k]['sx'] = ex; ex += entry[k]['w'] * entry[k]['n']
            entry['sw'], entry['sh'] = strip.shape[1], H
            cv2.imwrite(str(OUT / f'{who}-{pose}.png'), np.clip(strip, 0, 255).astype(np.uint8)); data.setdefault('banana' if who == 'banana-man' else who, {})[pose] = {'file': f'faces/{who}-{pose}.png', **entry}
            if dbg:
                bx = [entry[k] for k in ('mouth', 'eyes') if k in entry]; x0 = max(0, min(b['x'] for b in bx) - 20); x1 = max(b['x'] + b['w'] for b in bx) + 20; y0 = max(0, min(b['y'] for b in bx) - 20); y1 = max(b['y'] + b['h'] for b in bx) + 20
                t = [cv2.resize(q[y0:y1, x0:x1, :3] * (im[y0:y1, x0:x1, 3:] / 255) + 200 * (1 - im[y0:y1, x0:x1, 3:] / 255), (170, 170)).clip(0, 255).astype(np.uint8) for q in show]
                while len(t) < 10: t.append(np.full((170, 170, 3), 255, np.uint8))
                t[0] = np.ascontiguousarray(t[0]); cv2.putText(t[0], pose, (4, 16), 0, .5, (0, 0, 200), 1); sheet.append(np.hstack(t))
        if dbg:
            for i in range(0, len(sheet), 9): cv2.imwrite(f'{dbg}/faces_{who}_{i // 9}.png', np.vstack(sheet[i:i + 9]))
    return data

if __name__ == '__main__': main()
