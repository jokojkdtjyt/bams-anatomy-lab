"""A lobule of the pancreas, cut: acini, their cells and the ducts that leave them, for "Bilio-pancreatic secretion".

Sculpted by BAMS after histology plates and medical illustrations (looked at, never copied). Shares the helpers of make_villus.py. Sizes are not to scale.
x across, y up, z to the reader: everything is cut at z = 0.
  PANCREAS=/tmp/pancreas/pancreas.glb python3 tools/make_pancreas.py
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__)); T = open(os.path.join(HERE, "make_villus.py")).read(); __file__ = os.path.join(HERE, "make_villus.py")
exec(compile(T[:T.index("# ------------------------------------------------------------ the shape of the mucosa")], "helpers", "exec"))
R, LUMEN = .0185, .0052

def surface(name, f, O, h, light=None, smooth=3):
    V, F, _, _ = marching_cubes(np.pad(f, 1, constant_values=-1.), 0); m = trimesh.Trimesh((V - 1) * h + O, F, process=False); m.fix_normals()
    if smooth: trimesh.smoothing.filter_taubin(m, lamb=.4, nu=.43, iterations=smooth)
    put(name, m.vertices, m.faces, light=light)
def ball(name, c, r, sub=2): s = trimesh.creation.icosphere(subdivisions=sub, radius=1); put(name, np.array(c) + s.vertices * r, s.faces)
def line(P, n):
    P = np.array(P, float); t, _ = splprep(P.T, s=0, k=min(3, len(P) - 1)); C = np.array(splev(np.linspace(0, 1, 400), t)).T; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = n or max(3, int(s[-1] / .0006)); u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, C[:, k]) for k in range(3)], 1), s[-1]

# ------------------------------------------------------------ the roads: every duct as a line in the plane of the cut
BIG = [[-.128, -.0700, 0], [-.06, -.0735, 0], [.01, -.0720, 0], [.07, -.0745, 0], [.136, -.0720, 0]]
MID = [[.0035, -.0640, 0], [.0020, -.046, 0], [-.0035, -.026, 0], [.0010, -.006, 0], [-.0010, .0100, 0]]
ACINI = {"a": (-.066, -.026), "b": (-.064, .020), "c": (-.029, .054), "d": (.020, .056), "e": (.062, .026), "f": (.062, -.022)}
SMALL = [  # from the acinus to the bigger duct
    ("a", [[-.046, -.019, 0], [-.030, -.009, 0], [-.013, -.0115, 0], [.0000, -.016, 0]]), ("b", [[-.0455, .010, 0], [-.036, .0005, 0], [-.027, -.008, 0]]),
    ("c", [[-.0210, .036, 0], [-.0150, .022, 0], [-.0015, .0080, 0]]), ("d", [[.0135, .038, 0], [.0080, .024, 0], [-.0005, .0090, 0]]),
    ("e", [[.0445, .015, 0], [.034, .0045, 0], [.0265, -.005, 0]]), ("f", [[.0425, -.0175, 0], [.029, -.008, 0], [.014, -.0075, 0], [.0010, -.0090, 0]])]
DUCTS = [("interlobular", BIG, .0105, .0052, .0042), ("intralobular", MID, .0044, .0036, .0040)] + [("intercalated", [[*ACINI[k], 0]] + P, .0020, .0023, .0046) for k, P in SMALL]
ROAD = [(n, line(P, None)[0], r, w, c) for n, P, r, w, c in DUCTS]
def tube(p, road, r):
    """How deep is p inside a duct of radius r (negative: outside)."""
    return r - cKDTree(road).query(p)[0]

# ------------------------------------------------------------ an acinus: wedge-shaped cells around a small lumen
def acinus(c, r, seed, cut=True, h=None, near=()):
    g = np.random.default_rng(seed); h = h or r / 30; n = int(1.18 * r / h) + 1; a = np.arange(-n, n + 1) * h; O = np.array(c) - n * h
    q = np.stack(np.meshgrid(a, a, a, indexing="ij"), -1); q = q / [1.06, .97, 1]; d = np.linalg.norm(q, axis=-1); u = q / (d[..., None] + 1e-9)
    D = [[np.cos(t), np.sin(t), 0] for t in np.linspace(0, TAU, 9, endpoint=False) + g.uniform(0, TAU) + g.uniform(-.10, .10, 9)]
    for z_, m in ((-.68, 6), (.68, 6)): D += [[np.cos(t) * np.sqrt(1 - z_**2), np.sin(t) * np.sqrt(1 - z_**2), z_] for t in np.linspace(0, TAU, m, endpoint=False) + g.uniform(0, TAU) + g.uniform(-.14, .14, m)]
    D = np.array(D + [[0, 0, -1], [0, 0, 1]]); k = cKDTree(D); dist, who = k.query(u.reshape(-1, 3), k=2); gap = ((dist[:, 1]**2 - dist[:, 0]**2) / 2 / np.linalg.norm(D[who[:, 0]] - D[who[:, 1]], axis=1)).reshape(d.shape) * d; who = who[:, 0].reshape(d.shape)
    bulge = r * (1 + .055 * np.sqrt(np.clip(gap / (.30 * r), 0, 1))); wall = np.minimum(bulge - d, d - LUMEN * r / R * (1 + .22 * np.sin(5 * np.arctan2(u[..., 1], u[..., 0]) + seed)))
    for road, w in near: wall = np.minimum(wall, -tube((q * [1.06, .97, 1] + c).reshape(-1, 3), road, w).reshape(d.shape))
    if not cut:   # whole acini: one skin, with a shallow groove between the cells
        f = r * (1 + .050 * np.sqrt(np.clip(gap / (.16 * r), 0, 1)) + .02 * np.sin(u[..., 0] * 3 + seed) * np.sin(u[..., 1] * 4)) - d; surface("deep-acini", gaussian_filter(f, .5), O, h, light=9000, smooth=1); return
    for i in range(len(D)):
        side = np.where(who == i, gap, -np.abs(gap)) - .00016; f = np.minimum(wall, side); e = .0011; f = np.where((wall < e) & (side < e), e - np.sqrt(np.maximum(0, e - wall)**2 + np.maximum(0, e - side)**2), f)
        if cut: f = np.minimum(f, -(q[..., 2] + c[2]) + .00035 * np.sin(i * 2.3) * (q[..., 2] > -.0012))
        if (f > 0).sum() < 60: continue
        surface("acinar-cell" if cut else "deep-acini", f, O, h, light=2600 if cut else 420, smooth=2)
        if not cut: continue
        if i < 9:   # cut through its middle: the nucleus at the foot, the granules near the lumen
            ang = np.arctan2(D[i][1], D[i][0]); out = np.array([np.cos(ang), np.sin(ang), 0]); tw = np.array([-out[1], out[0], 0]); top = np.array([0, 0, 1.]); at = np.array(c) + out * r * .76
            if any(tube([at], road, w + .0030)[0] > 0 for road, w in near): continue
            ball("acinar-nuclei", at, np.array([.00275, .00275, .0016])); ball("nucleoli", at + top * .0015 + tw * .0006, .0007, 1)
            for j in range(26):
                v = .36 + .26 * g.uniform()**1.3; w_ = g.uniform(-.5, .5) * .56 * v; p = np.array(c) + out * r * v + tw * r * w_
                if not any(tube([p], road, w + .0006)[0] > 0 for road, w in near): ball("zymogen-granules", p + top * .0002, .00068 + .00018 * ((j * .29) % 1), 1)

# ------------------------------------------------------------ a duct: small bricks around a tube, the front half taken away
def duct(n, road, r, w, size, k):
    step = size; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(road, axis=0), axis=1))]; cells = max(2, int(s[-1] / step)); ring = max(3, int(round(np.pi * (r + w / 2) / size)))
    Tg = unit(np.gradient(road, axis=0)); ball_ = trimesh.creation.icosphere(subdivisions=3, radius=1); p_ = 5.; B = ball_.vertices; B = B / (np.abs(B)**p_).sum(1, keepdims=True)**(1 / p_)
    for i in range(cells):
        for j in range(ring):
            s0 = (i + .5) * s[-1] / cells; th0 = np.pi + (j + .5) * np.pi / ring   # pi to 2 pi is behind the cut
            def at(ds, dth, rho):
                u = np.clip(s0 + ds, 0, s[-1]); C = np.stack([np.interp(u, s, road[:, q]) for q in range(3)], -1); Q = unit(np.stack([np.interp(u, s, Tg[:, q]) for q in range(3)], -1)); S = np.stack([-Q[..., 1], Q[..., 0], 0 * Q[..., 0]], -1); th = th0 + dth; return C + S * (np.cos(th) * rho)[..., None] + np.array([0, 0, 1.]) * (np.sin(th) * rho)[..., None]
            mid = at(np.zeros(1), np.zeros(1), np.full(1, r + w * .5))[0]
            clash = [a for a, (_, other, r2, w2, _) in enumerate(ROAD) if a != k and tube([mid], other, r2 + (w2 * .9 if r2 > r else .0004))[0] > 0]
            if clash: continue
            inside = n == "intercalated" and min(np.linalg.norm(mid - np.array([*c, 0])) for c in ACINI.values()) < R * .80
            if inside and s0 < .0015: continue
            name = "centroacinar-cell" if inside else "ductal-cell"; thin = .74 if inside else 1
            V = at(B[:, 0] * s[-1] / cells * .47, B[:, 1] * np.pi / ring * .48, r + w * .5 + B[:, 2] * w * .5 * thin); m = trimesh.Trimesh(V, ball_.faces, process=False); m.fix_normals(); put(name, V, m.faces)
            if j in (0, ring - 1):
                c_ = at(np.zeros(1), np.array([(-.5 if j == 0 else .5) * np.pi / ring * .96]), np.full(1, r + w * (.5 if r < .008 else .62)))[0]; ball("duct-nuclei", c_ + [0, 0, -.0002], np.array([.30 * size, .30 * size, .0009]) if r < .008 else np.array([.0011, .0016, .0009]), 2)

for k, (n, road, r, w, size) in enumerate(ROAD): duct(n, road, r, w, size, k)
for q, (key, c) in enumerate(ACINI.items()): acinus((*c, 0), R, q + 3, near=[(road, r + w + .0005) for n, road, r, w, _ in ROAD if n == "intercalated"])
# more cut acini at the edge of the lobule: their duct is not in the plane of the cut
for q, (x, y, r) in enumerate(((-.106, .002, .0175), (-.103, .044, .0165), (-.070, .0625, .0160), (.064, .066, .0165), (.103, .050, .0170), (-.107, -.038, .0165))): acinus((x, y, 0), r, q + 20)

# ------------------------------------------------------------ whole acini behind, like a bunch of grapes
CUT = [(*c, R) for c in ACINI.values()]; count = 0; g = np.random.default_rng(5)
for row, z in enumerate((-.030, -.056)):
    for j, y in enumerate(np.arange(-.040, .082, .0285)):
        for x in np.arange(-.112, .125, .0325):
            c = np.array([x + (.016 if (j + row) % 2 else 0) + g.uniform(-.003, .003), y + g.uniform(-.003, .003), z + g.uniform(-.003, .003)])
            if (c[0] / .128)**2 + (max(0, c[1]) / .088)**4 > 1: continue
            if row == 0 and ((c[0] - .100) / .030)**2 + ((c[1] + .008) / .030)**2 < 1: continue    # the place of the islet
            acinus(c, g.uniform(.0158, .0176), 50 + count, cut=False); count += 1
print("deep acini", count)

# ------------------------------------------------------------ an islet of Langerhans: small pale cells in cords, full of capillaries, without a duct
IC = np.array([.1010, -.0080, -.004]); pts = []
while len(pts) < 210:
    p = g.uniform(-1, 1, 3) * [.0235, .0215, .0190]
    if ((p / [.0235, .0215, .0190])**2).sum() < 1 and all(np.linalg.norm(p - o) > .0042 for o in pts) and abs(np.sin(p[0] * 210 + 1.6 * np.sin(p[1] * 130))) > .16: pts.append(p)
    elif g.uniform() < .00002: break
for i, p in enumerate(pts):
    c = IC + p
    if c[2] > .0022: continue
    s_ = trimesh.creation.icosphere(subdivisions=2, radius=1); w_ = s_.vertices * (1 + .07 * np.sin(s_.vertices @ g.uniform(-4, 4, 3)))[:, None]; V = c + w_ * .0029; V[:, 2] = np.minimum(V[:, 2], .0003 * np.sin(i)); put("islet", V, s_.faces)
    if c[2] > -.0026: ball("islet-nuclei", [c[0], c[1], .0000], np.array([.00125, .00125, .0007]), 1)
for k in range(5):
    x0 = -.0165 + k * .0085; hose("capillaries", [[IC[0] + x0 + .0030 * np.sin(v * 2.2 + k), IC[1] + v / 3 * .0215 * np.sqrt(max(.05, 1 - (x0 / .0235)**2)), .0002] for v in (-3, -1.8, -.6, .6, 1.8, 3)], .00070, 50, 9)

# ------------------------------------------------------------ capillaries around the acini, and the vessels of the septum
for k, (x, y) in enumerate(ACINI.values()):
    a0 = np.arctan2(y, x); hose("capillaries", [[x + np.cos(a) * R * 1.155 * 1.05, y + np.sin(a) * R * 1.115 + .0006 * np.sin(a * 5), -.0035 - .0012 * np.sin(a * 3) - .024 * (abs(a - a0) / 1.9)**6] for a in np.linspace(a0 - 1.9, a0 + 1.9, 15)], .00100, 70, 9)
run = lambda y, z, ph: [[x, y + .0016 * np.sin(x * 30 + ph), z] for x in np.linspace(-.1265, .1265, 9)]
hose("lobular-artery", run(-.0960, -.0020, 0), .0036, 120, 16); hose("lobular-vein", run(-.1085, -.0030, 1), .0050, 120, 16)
# loose connective tissue: the septum that holds the big duct and the vessels, and a thin veil behind the lobule
h = .0016; X, Y, Z = np.arange(-.134, .1341, h), np.arange(-.126, .098, h), np.arange(-.078, .003, h); gx, gy, gz = np.meshgrid(X, Y, Z, indexing="ij"); P = np.stack([gx, gy, gz], -1).reshape(-1, 3)
top = -.0505 + .0028 * np.sin(gx * 95 + 1) + .0016 * np.sin(gx * 210) + .010 * ramp(-gz, .01, .05); fibre = .0005 * np.sin(gy * 900 + 6 * np.sin(gx * 40) + gz * 300) + .0004 * np.sin(gy * 520 + 5 * np.sin(gx * 23))
sep = np.minimum(np.minimum(top - gy, gy + .1210 + .0010 * np.sin(gx * 50)), np.minimum(.1265 - np.abs(gx), np.minimum(-.0030 - gz, gz + .072))) + fibre
for n, road, r, w, _ in ROAD[:2]: sep = np.minimum(sep, -tube(P, road, r + w + .0003).reshape(gx.shape))
surface("septum", sep, np.array([X[0], Y[0], Z[0]]), h, light=60000)
veil = np.minimum(.0026 - np.abs(gz + .069 - .008 * (gx / .13)**2 - .010 * ramp(gy, .03, .09)), 1 - np.sqrt((gx / .124)**4 + (np.maximum(0, gy) / .086)**4)) ; veil = np.minimum(veil, np.minimum(gy + .060, .1))
surface("lobule-veil", veil, np.array([X[0], Y[0], Z[0]]), h, light=12000)

# ------------------------------------------------------------ the juice: enzymes from the acini, water and bicarbonate from the ducts
for k, (n, road, r, w, _) in enumerate(ROAD):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(road, axis=0), axis=1))]; Tg = unit(np.gradient(road, axis=0)); space = {"intercalated": .0058, "intralobular": .0068, "interlobular": .0125}[n]
    for i, u in enumerate(np.arange(.001, s[-1], space)):
        j = np.searchsorted(s, u); j = min(j, len(road) - 1); S = np.array([-Tg[j][1], Tg[j][0], 0]); wide = r * .62
        if n == "interlobular" and not -.10 < road[j][0] < .120: continue
        for b in range({"intercalated": 1, "intralobular": 2, "interlobular": 4}[n]):
            off = (((i * .618 + b * .41) % 1) - .5) * 2 * wide; blue = n != "intercalated" and (i + b) % 3 != 0 or n == "intercalated" and i % 2 == 1 and np.linalg.norm(road[j] - road[0]) > R; ball("juice-bicarbonate" if blue else "juice-enzymes", road[j] + S * off + Tg[j] * (b % 2) * space * .4 + [0, 0, -.0006 - .2 * r * (b % 2)], (.00115 if blue else .00095) * (1.5 if n == 'interlobular' else 1), 2)
for c in ACINI.values():
    for a in np.linspace(0, TAU, 5, endpoint=False): ball("juice-enzymes", [c[0] + np.cos(a) * LUMEN * .62, c[1] + np.sin(a) * LUMEN * .62, -.0012], .0008, 1)
for name, x0_, x1_, y0_, y1_ in (("frame-cells", -.090, -.020, -.046, .004),): put(name, [[x0_, y0_, 0], [x1_, y0_, 0], [x1_, y1_, 0], [x0_, y1_, 0]], [(0, 1, 2), (0, 2, 3)])
end_ = T[T.index('doc = {"asset"'):]; exec(end_[:end_.index("json.dump({k")].replace('"VILLUS", "/tmp/villus.glb"', '"PANCREAS", "/tmp/pancreas.glb"'))
