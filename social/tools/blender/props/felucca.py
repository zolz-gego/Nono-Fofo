"""A toy felucca (Nile sailing boat) that rocks on the water. See ../kit.py for how to run it."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import kit

kit.start()
boat = kit.group("felucca")

# hull: rings from stern to bow, open at the top
N, M = 24, 12
half = lambda u: 0.34 * (1 - abs(2 * u - 1) ** 2.6) + 0.015  # half its width
rim = lambda u: 0.42 + 0.3 * abs(2 * u - 1) ** 2.4  # height of its edge
verts = [(-1.25 + 2.5 * i / N, -math.cos(math.pi * j / M) * half(i / N), rim(i / N) * (1 - math.sin(math.pi * j / M) * (0.95 - 0.6 * abs(2 * i / N - 1) ** 3))) for i in range(N + 1) for j in range(M + 1)]
faces = [(a, a + 1, a + M + 2, a + M + 1) for i in range(N) for a in range(i * (M + 1), i * (M + 1) + M)]
kit.add("hull", verts, faces, "coral", boat, round=0, thick=0.05)
for side in (0, M):  # the yellow edge
    pts = [verts[i * (M + 1) + side] for i in range(N + 1)]
    for a, b in zip(pts, pts[1:]):
        kit.rod(a, b, 0.036, "sunYellow", boat)
for x in (-0.6, 0.62):  # benches
    kit.rod((x, -0.27, 0.36), (x, 0.27, 0.36), 0.05, "palmTrunk", boat)

# mast, the long slanting yard and its sail
kit.rod((0.12, 0, 0.1), (0.12, 0, 2.0), 0.045, "palmTrunk", boat)
low, top = (0.95, 0, 0.72), (-0.62, 0, 3.1)
kit.rod(low, top, 0.035, "palmTrunk", boat)
tack = (-0.95, 0, 0.82)
K = 14
sail, tris, index = [], [], {}
for i in range(K + 1):
    for j in range(K + 1 - i):
        a, b = i / K, j / K
        c = 1 - a - b
        index[i, j] = len(sail)
        belly = 9 * a * b * c + 0.55 * a * b
        sail.append(tuple(low[n] * a + top[n] * b + tack[n] * c + (0, -0.42 * belly, 0)[n] for n in range(3)))
for i in range(K):
    for j in range(K - i):
        tris.append((index[i, j], index[i + 1, j], index[i, j + 1]))
        if i + j < K - 1:
            tris.append((index[i + 1, j], index[i + 1, j + 1], index[i, j + 1]))
kit.add("sail", sail, tris, "cream", boat, round=0, thick=0.03, rough=0.8, coat=0)
kit.add("flag", [(-0.62, 0, 3.08), (-0.62, 0, 3.32), (-1.0, 0.04, 3.2)], [(0, 1, 2)], "leafGreen", boat, round=0, smooth=False, thick=0.03)


def rock(o, a):
    o.location.z = 0.08 + 0.05 * math.sin(a * 2)
    o.rotation_euler = (math.radians(3) * math.sin(a), math.radians(4) * math.sin(a * 2 + 0.8), math.radians(-14))


kit.loop(boat, 4, rock)
kit.stage(3.2, 3.6, px=800)
kit.save()
