"""The wall of the digestive tract, for the histology lessons: sculpted by BAMS, no picture copied.

Writes parts/95 BAMS wall.glb (models.json points to it with "95:name"). Run after changing a shape:
  python make_wall.py <folder of the unzipped models>
Five scenes, far from each other so that each one can be looked at alone:
  T  the tube, opened along a quarter, each layer shorter than the one inside it
  S  a piece of mucosa with its simple epithelium        Q  the squamous epithelium of the oesophagus
  C  between the two muscle layers: Auerbach's plexus and the cells of Cajal
  O  serosa beside adventitia                            E  the gut of an embryo of four weeks
Sizes are not to scale: thin layers are made thicker so that they can be seen.
"""
import os, re, sys
import numpy as np, trimesh, glob, json, math, struct
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.spatial import Voronoi, cKDTree
from skimage.measure import marching_cubes
import fast_simplification as fs

HERE = os.path.dirname(os.path.abspath(__file__)); TEXT = open(os.path.join(HERE, "make_parts.py")).read()
exec(compile(re.split(r"\n# =+", TEXT[TEXT.index("FOLDER ="):TEXT.index("def beads(")])[0].split("\ndef fill(")[0], "helpers", "exec"))
PARTS.clear(); rng = np.random.default_rng(21); TAU = 2 * np.pi
step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)**2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def rough(shape, s, seed=0):
    g = gaussian_filter(np.random.default_rng(seed).normal(size=shape), s, mode="nearest"); return g / g.std()
def solid(name, F, lo, h, faces, level=0.):
    """A smooth skin around a field: negative inside."""
    v, t, _, _ = marching_cubes(np.pad(F, 1, constant_values=9.), level); v = (v - 1) * h + lo
    if len(t) > faces: v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces, agg=3)
    m = trimesh.Trimesh(v, t, process=True)
    if m.volume < 0: m.invert()
    add(name, m.vertices, m.faces)
def space(lo, hi, h): lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; return np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing="ij"), -1), lo
def melt(a, b, k): w = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - w) + a * w - k * w * (1 - w)
def rod(X, P, r):
    """Distance to a bent rod."""
    P = np.array(P, float); r = np.broadcast_to(r, len(P)); d = np.full(X.shape[:-1], 9.)
    for a, b, p, q in zip(P[:-1], P[1:], r[:-1], r[1:]):
        t = np.clip(((X - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(X - a - t[..., None] * (b - a), axis=-1) - (p + (q - p) * t))
    return d
def box(name, lo, hi, n=(2, 2, 2), bump=0., seed=0, k=(40, 40, 40)):
    """A block with a slightly uneven skin."""
    lo, hi = np.array(lo, float), np.array(hi, float); a = np.random.default_rng(seed).uniform(0, 6, 6)
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3
        for side in (0, 1):
            U, W = np.meshgrid(np.linspace(0, 1, n[u]), np.linspace(0, 1, n[w]), indexing="ij"); G = np.zeros((*U.shape, 3)); G[..., ax] = side; G[..., u] = U; G[..., w] = W; P = lo + G * (hi - lo)
            edge = np.minimum.reduce([U, 1 - U, W, 1 - W]); P[..., ax] += bump * np.sin(P[..., u] * k[u] + a[ax]) * np.sin(P[..., w] * k[w] + a[ax + 3]) * step(edge, 0, .08) * (1 if side else -1)
            grid(name, P, side == 0)

# ================================================================= T: the tube
T = np.array([2.5, 1.2, 0.]); OPEN = (20, 118)      # degrees taken away, 0 is the front, 90 the top
A0, A1 = np.radians(OPEN[1]), np.radians(OPEN[0] + 360)
def at(x, a, r): x, a, r = np.broadcast_arrays(x, a, r); return T + np.stack([x, r * np.sin(a), r * np.cos(a)], -1)
R = dict(serosa=(.0752, .0728), long=(.0728, .0655), circ=(.0650, .0545), sub=(.0545, .0425), mm_o=(.0425, .0408), mm_i=(.0408, .0390), lp=(.0390, .0300), ep=(.0300, .0285))
END = dict(serosa=-.060, long=-.022, circ=.022, sub=.064, mm_o=.083, mm_i=.096, lp=.135, ep=.135); X0 = -.135
def sleeve(name, key, outer=None, inner=None, nx=120, na=150, x0=X0, x1=None, r=None):
    ro, ri = r or R[key]; x1 = END[key] if x1 is None else x1; x = np.linspace(x0, x1, nx)[:, None]; a = np.linspace(A0, A1, na)[None]
    o = np.broadcast_to(ro + (outer(x, a) if outer else 0), (nx, na)); k, l = np.unique(np.linspace(0, nx - 1, 26).astype(int)), np.unique(np.linspace(0, na - 1, 56).astype(int))
    i = np.broadcast_to(ri + (inner(x, a) if inner else 0), (nx, na)); O, I = at(x, a, o), at(x, a, i); grid(name, O, True); grid(name, I[np.ix_(k, l)])
    for j, fl in ((0, False), (-1, True)): grid(name, np.stack([O[k, j], (O[k, j] + I[k, j]) / 2, I[k, j]], 1), fl)
    for j, fl in ((0, True), (-1, False)): grid(name, np.stack([O[j], (O[j] + I[j]) / 2, I[j]], 1), fl)
ridge = lambda t, p: np.abs(np.sin(t))**p
wob = rough((120, 150), (5, 5), 1)
sleeve("serosa", "serosa", lambda x, a: .00025 * rough((40, 110), (2, 4), 1), nx=40, na=110)
def bundles(name, key, along, count, deep, nx, na, seed):
    """A muscle coat made of bundles. `along`: the bundles run along the tube."""
    w = rough((nx, na), (14, 3) if along else (3, 14), seed)
    f = lambda x, a: -deep * (1 - ridge((a * count / 2 + .35 * w) if along else ((x - X0) * count / 2 + .35 * w), .55))
    sleeve(name, key, f, None, nx, na)
bundles("longitudinal-muscle", "long", True, 46, .0013, 26, 300, 2); bundles("circular-muscle", "circ", False, 560, .0015, 150, 64, 3)
# the cut faces of the circular coat: the bundles are seen from their ends
for a, s in ((A0, -1), (A1, 1)):
    for x in np.arange(X0 + .003, END["circ"] - .002, .0062):
        for r in (.0573, .0624):
            e = np.array([1, 0, 0]); u = at(0, a, 1.) - T; blob("circular-muscle", at(x + rng.normal() * .0003 + (.003 if r > .06 else 0), a, r) + 0, (.0027, .0023, .0006), [e, u, np.cross(e, u)], 0, 12, 7)
sub = rough((90, 110), (1.5, 4), 4); sub2 = rough((90, 110), (5, 1.6), 5)
sleeve("submucosa", "sub", lambda x, a: .00055 * sub + .0004 * sub2, None, 90, 110)
bundles("mm-outer", "mm_o", True, 90, .0005, 14, 380, 6); bundles("mm-inner", "mm_i", False, 900, .0005, 230, 50, 7)
sleeve("lamina-propria", "lp", None, nx=30, na=90)
deg = np.radians
# ---- vessels, nerves of the submucosa, on its bare surface and in its cut face
def road(name, pts, r, n=40, k=8, lift=.0008, rad=.0545): tube(name, [at(x, a, rad + lift) for x, a in pts], r, n, k)
def tree(name, a, r, seed, lift, lo=.0235, hi=.0625, twigs=5):
    """One vessel that runs along the tube, and its branches that turn around it."""
    g = np.random.default_rng(seed); x = np.linspace(lo, hi, 9); w = a + .035 * np.sin(x * 190 + seed) ; road(name, list(zip(x, w)), [r, r * .95, r * .85, r * .7], 50, 9, lift)
    for k in range(twigs):
        i = 1 + k * 7 // twigs; s_ = 1 if k % 2 else -1; d = g.uniform(.20, .30); e = (x[i] + g.uniform(.003, .007), w[i] + s_ * d); m = (x[i] + .0022, w[i] + s_ * d * .5); road(name, [(x[i], w[i]), m, e], [r * .62, r * .48, r * .26], 24, 7, lift)
        road(name, [m, (m[0] + .0030, m[1] + s_ * d * .22), (m[0] + .0075, m[1] + s_ * d * .26)], [r * .40, r * .30, r * .17], 16, 6, lift)
for k, a in enumerate((-150, -98, -44, 4)):
    tree("submucosal-artery", deg(a), .0015, 11 + k, .0009); tree("submucosal-vein", deg(a + 8), .0019, 31 + k, .0008)
for k, a in enumerate((-124, -70, -18)): tree("lymph-vessel", deg(a), .0011, 51 + k, .0007, twigs=3)
for a, s in ((A0, 1), (A1, -1)):
    for x, c, q in ((-.110, "submucosal-artery", .0024), (-.1035, "submucosal-vein", .0030), (-.052, "submucosal-vein", .0028), (-.046, "submucosal-artery", .0022), (.030, "lymph-vessel", .0022), (.046, "submucosal-artery", .0021), (.0525, "submucosal-vein", .0026)):
        n = np.cross([1, 0, 0], at(0, a, 1.) - T) * (-s); ring(c, at(x, a, .0487) + n * .0002, n, q, q * .34)
def net(name, rad, lo, hi, da, dx, r, node, seed, skip=.12, cut=None, lift=.0006):
    """A nerve net wrapped around the tube: knots joined by cords."""
    g = np.random.default_rng(seed); a = np.arange(A0 + .05, A1 - .04, da); x = np.arange(lo, hi, dx); K = {}
    for i, u in enumerate(a):
        for j, w in enumerate(x): K[i, j] = (np.clip(w + dx * (.5 * (i % 2)) + g.normal() * dx * .13, lo, hi), u + g.normal() * da * .13)
    for (i, j), p in K.items():
        q = r * g.uniform(1.5, 2.3); e = at(0, p[1], 1.) - T; c = at(*p, rad + lift); blob(node, c, (q * 1.9, q * .75, q * 1.25), [[1, 0, 0], e, np.cross([1, 0, 0], e)], .09, 14, 9)
        for m in ((i, j + 1), (i + 1, j), (i + 1, j + (1 if i % 2 else -1))):
            if m in K and g.random() > skip: o = K[m]; h = ((p[0] + o[0]) / 2 + g.normal() * dx * .08, (p[1] + o[1]) / 2 + g.normal() * da * .08); road(name, [p, h, o], [r * .9, r * .55, r * .9], 12, 6, lift, rad)
net("meissner-plexus", .0545, .027, .061, .17, .0125, .00055, "meissner-plexus", 5, .2, lift=.0010)
net("auerbach-plexus", .0652, -.018, .019, .135, .0125, .00085, "auerbach-plexus", 6, .1)
for a, s in ((A0, 1), (A1, -1)):       # the two plexuses in the cut faces
    u = at(0, a, 1.) - T; n = np.cross([1, 0, 0], u) * (-s)
    for x in np.arange(-.125, .018, .0215): blob("auerbach-plexus", at(x + rng.normal() * .002, a, .0652) + n * .0003, (.0042, .0011, .0010), [[1, 0, 0], u, n], .08, 14, 9)
    for x in np.arange(-.120, .060, .0295): blob("meissner-plexus", at(x + rng.normal() * .002, a, .0523) + n * .0003, (.0024, .0011, .0009), [[1, 0, 0], u, n], .08, 12, 8)
# ---- the lining: villi and crypts
def villus(x, a, h, w, seed):
    """One finger, slightly bent, with a soft groove pattern."""
    g = np.random.default_rng(seed); nt, na_ = 8, 8; t = np.linspace(0, 1, nt); base = at(x, a, .0287); up = T + np.array([x, 0, 0]) - base; up /= np.linalg.norm(up); e = np.array([1., 0, 0]); f = np.cross(up, e); bend = g.normal(size=2) * .16
    r = w * np.array([1.32, .98, .93, .95, .93, .80, .52, .04]); th = np.linspace(0, TAU, na_, endpoint=False); C = base + up * (t * h)[:, None] + (e * bend[0] + f * bend[1]) * (t**2 * h)[:, None]
    V = C[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * e * 1.18 + np.sin(th)[None, :, None] * f * .86) * (1 + .05 * np.sin(3 * th + 7 * t[:, None] + seed))[..., None]
    add("epithelium", V.reshape(-1, 3), [(i*na_+j, i*na_+(j+1) % na_, (i+1)*na_+(j+1) % na_, (i+1)*na_+j)[::-1] for i in range(nt-1) for j in range(na_)])
sleeve("epithelium", "ep", nx=40, na=90)
da = .135; rows = np.arange(A0 + .07, A1 - .04, da)
for i, a in enumerate(rows):
    for x in np.arange(X0 + .003 + (.0031 if i % 2 else 0), END["ep"] - .002, .0062): villus(x + rng.normal() * .0005, a + rng.normal() * .015, rng.uniform(.0105, .0135), .00195, int(rng.integers(9999)))
# crypts seen in the two cut faces, and the front rim
for a, s in ((A0, 1), (A1, -1)):
    u = at(0, a, 1.) - T; n = np.cross([1, 0, 0], u) * (-s)
    for i, x in enumerate(np.arange(X0 + .004, END["lp"] - .003, .0066)):
        if -.088 < x < -.066: continue
        d = rng.uniform(.0062, .0074); P = [at(x, a, .0296) + n * .0002, at(x + rng.normal() * .0003, a, .0296 + d * .6) + n * .0002, at(x, a, .0296 + d) + n * .0002]
        tube("crypts", P, [.00175, .0017, .0019], 12, 10)
    # a lymphoid follicle in the lamina propria
    c = at(-.077, a, .0345) + n * .0004; blob("lymph-follicle", c, (.0080, .0042, .0012), [[1, 0, 0], u, n], .04, 26, 13)
    for _ in range(150):
        q = rng.uniform(-1, 1, 2)
        if q @ q < .93: blob("lymph-follicle", c + np.array([1, 0, 0]) * q[0] * .0076 + u * q[1] * .0039 + n * .0011 * np.sqrt(1 - q @ q), (.00043, .00043, .0003), [[1, 0, 0], u, n], 0, 6, 5)
# ---- the mesentery that carries the vessels
xs = np.linspace(X0, END["serosa"], 50)[:, None]; v = np.linspace(0, 1, 16)[None]; am = deg(-90)
for o in (.0009, -.0009):
    G = at(xs, am, .0750 + v * .034); G[..., 2] += o + .0035 * np.sin(xs * 60 + 1) * v**2 + .0014 * np.sin(xs * 150) * v; grid("mesentery", G, o > 0)
for k, x in enumerate((-.118, -.092, -.070)):
    for nme, dx, q in (("mesenteric-artery", 0, .0016), ("mesenteric-vein", .0042, .0020)):
        tube(nme, [at(x + dx, am, .109) + [0, 0, .0016], at(x + dx + .002, am, .092) + [0, 0, .0022], at(x + dx + .001, am + .03, .0768) + [0, 0, .0010], at(x + dx + .002, am + .45, .0762), at(x + dx + .004, am + .85, .0758)], [q, q * .95, q * .8, q * .6, q * .35], 40, 8)
        tube(nme, [at(x + dx + .002, am, .092) + [0, 0, .0022], at(x + dx + .004, am, .084) + [0, 0, .0016], at(x + dx + .006, am, .0768) + [0, 0, .0006]], [q * .7, q * .6, q * .5], 18, 7)

# ================================================================= cells
def prism(name, c, poly, y0, y1, dome=.0, pinch=.94, ny=6, cut=None):
    """A tall cell: a rounded polygon pushed along y."""
    poly = np.array(poly, float); m = poly.mean(0); k = len(poly); P = []
    for i in range(k):                                                        # round the corners
        a, b, d = poly[i - 1], poly[i], poly[(i + 1) % k]
        for t in (.0, .35, .65, 1.): P.append((1 - t)**2 * (b + (a - b) * .28) + 2 * t * (1 - t) * b + t * t * (b + (d - b) * .28))
    P = np.array(P); n = len(P); ys = np.array([0, .03, .5, .97, 1.]); s = np.array([.86, pinch, pinch * .985, pinch, .84]); V = []
    for y, q in zip(ys, s): w = m + (P - m) * q; V.append(np.stack([w[:, 0], np.full(n, y0 + (y1 - y0) * y), w[:, 1]], 1))
    top = np.array([[m[0], y1 + dome, m[1]]]); V = np.vstack([*V, top, [[m[0], y0, m[1]]]]) + c
    F = [(i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n) for i in range(len(ys)-1) for j in range(n)] + [((len(ys)-1)*n+j, len(ys)*n, (len(ys)-1)*n+(j+1) % n) for j in range(n)] + [(j, (j+1) % n, len(ys)*n+1) for j in range(n)]
    add(name, V, F)
def cells(xs, zs, size, seed, jit=.22):
    """A tiling of cells seen from above, cut straight at the front."""
    g = np.random.default_rng(seed); P = []
    for i, z in enumerate(np.arange(zs[0] - 2 * size, zs[1] + 2 * size, size * .87)):
        for x in np.arange(xs[0] - 2 * size + (size / 2 if i % 2 else 0), xs[1] + 2 * size, size): P.append((x + g.normal() * size * jit * .4, z + g.normal() * size * jit * .4))
    V = Voronoi(P); out = []
    for p, r in zip(P, V.point_region):
        q = V.regions[r]
        if -1 in q or not q: continue
        poly = V.vertices[q]
        for ax, lim, sg in ((0, xs[0], 1), (0, xs[1], -1), (1, zs[0], 1), (1, zs[1], -1)):            # clip by the block
            res = []
            for a, b in zip(poly, np.roll(poly, -1, 0)):
                ia, ib = (a[ax] - lim) * sg >= 0, (b[ax] - lim) * sg >= 0
                if ia: res.append(a)
                if ia != ib: t = (lim - a[ax]) / (b[ax] - a[ax]); res.append(a + (b - a) * t)
            poly = np.array(res)
            if len(poly) < 3: break
        if len(poly) < 3: continue
        ang = np.arctan2(*(poly - poly.mean(0)).T[::-1]); poly = poly[np.argsort(ang)]; area = .5 * abs(np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - poly[:, 1] * np.roll(poly[:, 0], -1)))
        if area > size**2 * .16: out.append((np.array(p), poly))
    return out
ORG = dict(S=np.array([2.5, .55, 0.]), Q=np.array([3.0, .55, 0.]), C=np.array([2.5, .15, 0.]), O=np.array([3.0, .15, 0.]))
# ----------------------------------------------------------------- S: simple columnar epithelium on its lamina propria
o = ORG["S"]; XS, ZS = (-.070, .070), (-.030, .030); BASE, TOP = .012, .048
for p, poly in cells(XS, ZS, .0098, 2):
    front = poly[:, 1].max() > ZS[1] - 1e-6; gob = np.random.default_rng(int(abs(p[0]) * 1e5) + int(abs(p[1]) * 1e6)).random() < .17
    if front and abs(p[0] - .030) < .0052: gob = True
    if front and abs(p[0] + .0300) < .0052: gob = True
    if front and -.055 < p[0] < -.036 or front and -.022 < p[0] < .02: gob = False
    top = TOP + rng.normal() * .0005; m = poly.mean(0)
    prism("goblet-cells" if gob else "columnar-cells", o, poly, BASE, top, .0008)
    if not gob:                                                                # brush border
        prism("brush-border", o, m + (poly - m) * .95, top + .0003, top + .0024, .0002, .99)
    z = ZS[1] + .0002 if front else None
    if front:
        w = poly[:, 0].max() - poly[:, 0].min(); cx = (poly[:, 0].max() + poly[:, 0].min()) / 2; y = BASE + (.0055 if gob else .0100) + rng.normal() * .0011
        if w > .005: blob("goblet-cells.n" if gob else "columnar-cells.n", o + [cx, y, z], (min(w * .30, .0031), .0032 if gob else .0052, .0018), None, .03, 14, 9)
        if gob:
            blob("goblet-mucus", o + [cx, TOP - .0115, z], (w * .40, .0122, .0020), None, .0, 20, 15)
            for _ in range(46):
                q = rng.uniform(-1, 1, 2)
                if q @ q < .8: blob("goblet-mucus", o + [cx + q[0] * w * .36, TOP - .0115 + q[1] * .0112, z + .0018 * np.sqrt(1 - q @ q)], (.0011, .0012, .0006), None, 0, 8, 6)
            blob("goblet-mucus", o + [m[0], TOP + .0016, min(m[1], ZS[1] - .002)], (.0030, .0022, .0030), None, .08, 14, 9)
for x, y in ((-.0125, .0175), (.0500, .0190)):                                   # lymphocytes between the cells
    blob("lymphocyte", o + [x, y, ZS[1] + .0008], (.0036, .0036, .0020), None, .02, 18, 12); blob("lymphocyte.n", o + [x, y, ZS[1] + .0019], (.0029, .0029, .0017), None, .05, 16, 10)
box("basement-membrane", o + [XS[0], BASE - .0016, ZS[0]], o + [XS[1], BASE - .0002, ZS[1]], (60, 2, 20), .0002, 1, (300, 1, 300))
LP0 = -.030; box("loose-tissue", o + [XS[0], LP0, ZS[0]], o + [XS[1], BASE - .0018, ZS[1] - .0008], (70, 24, 26), .0007, 3, (230, 260, 240))
for _ in range(120):                                                            # fine fibres of the loose tissue
    x, y = rng.uniform(*XS) * .96, rng.uniform(LP0 + .002, BASE - .004); d = rng.normal(size=2) * [.010, .005]; z = ZS[1] - .0006
    P = [np.clip([x - d[0], y - d[1], z], [XS[0], LP0 + .001, -1], [XS[1], BASE - .003, 1]), [x, y + rng.normal() * .0016, z + .0002], np.clip([x + d[0], y + d[1], z], [XS[0], LP0 + .001, -1], [XS[1], BASE - .003, 1])]; tube("loose-tissue.f", o + np.array(P), .00028, 10, 5)
def capillary(name, c, q, core=None, red=True):
    ring(name, o + [*c, ZS[1] - .0002], (0, 0, 1), q, q * .17)
    if core: blob(name + ".n", o + [c[0] - q * .95, c[1] + q * .2, ZS[1] + .0002], (q * .16, q * .42, .0009), None, 0, 12, 8)
    if red:
        for a in (0, 2.2, 4.2): blob(name + ".r", o + [c[0] + q * .42 * np.cos(a), c[1] + q * .42 * np.sin(a), ZS[1] + .0001], (q * .33, q * .30, .0010), None, 0, 14, 8, shape=lambda U, L: L * (1 - .25 * np.exp(-((U[:, :1]**2 + U[:, 1:2]**2) / .25))))
capillary("blood-capillary", (-.045, -.004), .0062, "cell-nuclei"); capillary("blood-capillary", (.012, .0005), .0052, "cell-nuclei"); capillary("blood-capillary", (.060, -.010), .0048, "cell-nuclei")
ring("lymph-capillary", o + [-.016, -.012, ZS[1] - .0002], (0, 0, 1), .0075, .0006, .72)
def free(name, core, c, r, off=(0, 0), grain=0):
    blob(name, o + [*c, ZS[1] + .0002], (r[0], r[1], .0022), None, .05, 20, 13); blob(name + ".n", o + [c[0] + off[0], c[1] + off[1], ZS[1] + .0015], (min(r) * .48, min(r) * .48, .0014), None, .05, 14, 9)
    for _ in range(grain):
        q = rng.uniform(-1, 1, 2)
        if q @ q < .85: blob("mast-cells.g", o + [c[0] + q[0] * r[0] * .9, c[1] + q[1] * r[1] * .9, ZS[1] + .0002 + .0021 * np.sqrt(1 - q @ q)], (.00045,) * 3, None, 0, 6, 5)
free("plasma-cells", "cell-nuclei", (.0300, -.0060), (.0056, .0044), (.0019, .0006)); free("plasma-cells", "cell-nuclei", (.0400, .0015), (.0050, .0042), (-.0016, .0005)); free("plasma-cells", "cell-nuclei", (-.0630, .0035), (.0048, .0040), (.0016, 0))
free("mast-cells", "cell-nuclei", (-.0300, -.0190), (.0060, .0048), (0, 0), 110); free("mast-cells", "cell-nuclei", (.0480, -.0200), (.0056, .0046), (0, 0), 100)
for c in ((-.056, -.018), (.003, -.0085), (.022, .0040)): free("lymphocyte", "lymphocyte-core", c, (.0034, .0034))
for k in range(3): tube("nerve-fibres", o + np.array([[XS[0], -.0235 + k * .0009, ZS[1] + .0004], [-.035, -.0255 + k * .0009, ZS[1] + .0010], [0, -.0215 + k * .0010, ZS[1] + .0006], [.035, -.0265 + k * .0009, ZS[1] + .0010], [XS[1], -.0235 + k * .0009, ZS[1] + .0004]]), .0005, 60, 6)
def spindles(name, core, y0, y1, along, o=o, xs=XS, z1=ZS[1], z0=ZS[0], size=(.0030, .024), every=.28, seed=1):
    """A coat of smooth muscle: long spindles, or their round cuts."""
    g = np.random.default_rng(seed); dy = size[0] * 1.55; rows = np.arange(y0 + size[0] * .8, y1 - size[0] * .5, dy)
    box(name, o + [xs[0], y0, z0], o + [xs[1], y1, z1 - .0010], (50, 6, 16), .0003, 4, (300, 300, 300))
    for i, y in enumerate(rows):
        if along:
            for x in np.arange(xs[0] + size[1] * .2 + (size[1] * .5 if i % 2 else 0), xs[1], size[1] * 1.02):
                L = min(size[1] * .56, x - xs[0] + .0005, xs[1] - x + .0005)
                if L < size[1] * .2: continue
                blob(name, o + [x, y + g.normal() * .0002, z1 - .0006], (L, size[0] * .76, .0019), None, 0, 14, 7, shape=lambda U, V: V * np.stack([np.ones(len(U)), (1 - np.abs(U[:, 0])**2.2 * .7), np.ones(len(U))], 1)); blob(name + ".n", o + [x, y, z1 + .0007], (L * .26, size[0] * .30, .0008), None, 0, 12, 7)
        else:
            for x in np.arange(xs[0] + size[0] + (size[0] * .8 if i % 2 else 0), xs[1] - size[0] * .6, size[0] * 1.72):
                q = size[0] * g.uniform(.70, .92); blob(name, o + [x, y, z1 - .0005], (q, q * .93, .0016), None, .04, 13, 8)
                if g.random() < every: blob(name + ".n", o + [x, y, z1 + .0006], (q * .42, q * .42, .0007), None, 0, 9, 6)
spindles("mm-circular-cells", "cell-nuclei", -.0390, LP0 - .0004, False, size=(.0026, .02), seed=3); spindles("mm-longitudinal-cells", "cell-nuclei", -.0480, -.0394, True, size=(.0025, .026), seed=4)
# ----------------------------------------------------------------- Q: stratified squamous epithelium, not keratinised
o = ORG["Q"]; levels = [(.0095, .0070, .0), (.0100, .0072, .1), (.0110, .0068, .2), (.0125, .0062, .35), (.0150, .0054, .5), (.0185, .0044, .65), (.0230, .0034, .8), (.0280, .0026, .9), (.0320, .0021, 1.)]
wave = lambda x: .0052 * np.cos(x * 118 + .6) + .0016 * np.cos(x * 260)
def under(x, t): return wave(x) * (1 - step(t, .15, .9))
y = .000
for i, (w, h, t) in enumerate(levels):
    name = "basal-cells" if i == 0 else "middle-cells" if i < 5 else "surface-cells"; off = (i * .41 % 1) * w
    for iz, z in enumerate((ZS[1] - .0042, ZS[1] - .0130, ZS[1] - .0220, ZS[0] + .0080)):
        for x in np.arange(XS[0] - w + off + iz * w * .3, XS[1] + w, w):
            a, b = max(x - w / 2, XS[0]), min(x + w / 2, XS[1])
            if b - a < w * .22: continue
            cx, hw = (a + b) / 2, (b - a) / 2; yc = y + h / 2 + under(cx, t) + .004; slope = (under(cx + .002, t) - under(cx - .002, t)) / .004; ax = np.array([1, slope, 0]) / np.hypot(1, slope); e = .55 if i < 5 else .42
            blob(name, o + [cx, yc, z], (hw * 1.03, h * .535, .0050), [ax, [-ax[1], ax[0], 0], [0, 0, 1]], 0, 16, 11, shape=lambda U, L, e=e, r=(hw * 1.03, h * .535, .0050): np.sign(U) * np.abs(U)**e * np.array(r) / np.maximum(1, .0))
            if iz == 0 and b - a > w * .5: q = (min(.0030, hw * .55), min(.0030, h * .36), .0012) if i < 5 else (min(.0052, hw * .42), h * .27, .0009); blob(name + ".n", o + [cx + rng.normal() * .0004, yc, z + .0046], q, [ax, [-ax[1], ax[0], 0], [0, 0, 1]], .03, 14, 9)
    y += h * .985
X = np.linspace(*XS, 90)[:, None]
def slab(name, top, bot, z0=ZS[0], z1=ZS[1]):
    n = X.shape[0]; zz = np.linspace(z0, z1, 12)[None]; t_, b_ = top(X) + 0 * zz, bot(X) + 0 * zz; A = o + np.stack([X + 0 * zz, t_, 0 * X + zz], -1); B = o + np.stack([X + 0 * zz, b_, 0 * X + zz], -1)
    grid(name, A); grid(name, B, True)
    for j, f in ((-1, False), (0, True)): u = np.linspace(0, 1, 9)[None, :, None]; G = A[:, j][:, None] * (1 - u) + B[:, j][:, None] * u; G[..., 2] += .0004 * np.sin(G[..., 0] * 400) * np.sin(G[..., 1] * 420) * (1 if j else -1); grid(name, G, not f)
    for i, f in ((0, False), (-1, True)): grid(name, np.stack([A[i], B[i]], 1), not f)
slab("squamous-membrane", lambda x: wave(x) + .0040, lambda x: wave(x) + .0028); slab("squamous-tissue", lambda x: wave(x) + .0027, lambda x: 0 * x - .036, z1=ZS[1] - .0006)
for c, q in (((-.0345, -.0050), .0040), ((.0180, -.0055), .0036), ((-.055, -.022), .0052), ((.045, -.021), .0056)):
    ring("squamous-vessels", o + [*c, ZS[1] - .0002], (0, 0, 1), q, q * .18)
    for a in (0, 2.2, 4.2): blob("squamous-vessels.r", o + [c[0] + q * .42 * np.cos(a), c[1] + q * .42 * np.sin(a), ZS[1] + .0001], (q * .32, q * .30, .0009), None, 0, 12, 7)
for _ in range(90):
    x, y_ = rng.uniform(*XS) * .96, rng.uniform(-.034, -.006); d = rng.normal(size=2) * [.010, .004]; z = ZS[1] - .0003
    if y_ < wave(x) - .002: tube("squamous-tissue.f", o + np.array([np.clip([x - d[0], y_ - d[1], z], [XS[0], -.035, -1], [XS[1], 9, 1]), [x, y_ + rng.normal() * .001, z + .0003], np.clip([x + d[0], min(y_ + d[1], wave(x + d[0]) - .0005), z], [XS[0], -.035, -1], [XS[1], 9, 1])]), .00027, 10, 5)
# ----------------------------------------------------------------- C: Auerbach's plexus and the cells of Cajal
o = ORG["C"]; XC, ZC = (-.085, .085), (-.030, .030)
spindles("c-circular", "c-nuclei", -.062, -.0240, False, o, XC, ZC[1], ZC[0], (.0044, .03), .32, 11); spindles("c-longitudinal", "c-nuclei", .0240, .058, True, o, XC, ZC[1], ZC[0], (.0042, .046), 1, 12)
box("c-bed", o + [XC[0], -.0236, ZC[0]], o + [XC[1], .0236, ZC[1] - .021], (60, 20, 10), .0008, 5, (150, 170, 150))
G0, lo = space((-.052, -.018, -.006), (.020, .018, .034), .0011)                 # the ganglion, one soft capsule
NEU = [(-.036, .001, .018, .0078), (-.019, -.005, .020, .0086), (-.0185, .0095, .013, .0066), (-.002, .003, .019, .0080), (.0085, -.006, .015, .0064)]
F = np.full(G0.shape[:-1], 9.)
for a in NEU: F = melt(F, np.linalg.norm(G0 - np.array(a[:3]), axis=-1) - a[3] * 1.05, .010)
F = melt(F, rod(G0, [(-.052, .002, .012), (-.036, 0, .014), (.02, 0, .012)], .0048), .008)
cutz = G0[..., 2] - .0165; solid("ganglion", np.maximum(F, cutz), lo + o, .0011, 9000)
for a in NEU:
    c = o + np.array(a[:3]) + [0, 0, 0]; c[2] = o[2] + .0165; blob("neurons", c, (a[3] * .94, a[3] * .84, a[3] * .62), None, .05, 26, 17); blob("neurons.n", c + [a[3] * .18, a[3] * .08, a[3] * .46], (a[3] * .40, a[3] * .40, a[3] * .26), None, .0, 18, 11); blob("neurons.m", c + [a[3] * .22, a[3] * .10, a[3] * .70], (a[3] * .11,) * 3, None, 0, 10, 7)
for c in ((-.0275, .0085), (-.0285, -.0095), (-.0095, -.0125), (-.0085, .0120), (.0030, -.0085), (.0060, .0095), (-.0455, -.0035)):
    blob("glial-cells", o + [*c, .0170], (.0031, .0017, .0016), [[1, rng.normal() * .5, 0], [0, 1, 0], [0, 0, 1]], .05, 14, 9)
    for k in range(3): a = rng.uniform(0, TAU); tube("glial-cells", o + np.array([[c[0], c[1], .0170], [c[0] + .0030 * np.cos(a), c[1] + .0024 * np.sin(a), .0176], [c[0] + .0056 * np.cos(a + .3), c[1] + .0044 * np.sin(a + .3), .0170]]), [.0008, .0005, .0002], 9, 5)
def nerve(P, seed, r=.00085):
    P = np.array(P); tube("nerve-endings", o + P, r, 80, 7); L = line(P, 200)
    for i in range(70, 196, 11): blob("nerve-endings", o + L[i], (r * 2.1, r * 1.9, r * 1.9), None, 0, 10, 7)
nerve([(.008, .002, .019), (.022, .004, .021), (.038, -.002, .022), (.056, .003, .023), (.084, -.001, .022)], 1); nerve([(.006, -.006, .018), (.020, -.012, .021), (.036, -.0165, .024), (.058, -.0195, .026), (.083, -.0205, .027)], 2); nerve([(.002, .008, .018), (.016, .0135, .021), (.036, .0175, .024), (.060, .0195, .026), (.083, .0200, .027)], 3); nerve([(-.040, .004, .018), (-.052, .010, .020), (-.066, .0165, .024), (-.084, .0185, .026)], 4)
def star(name, c, arms, r, seed, core="icc-nuclei", h=.00085):
    """One interstitial cell: a small body with long thin arms."""
    g = np.random.default_rng(seed); c = np.array(c, float); ends = np.array([c + [a[0], a[1], a[2] if len(a) > 2 else 0] for a in arms]); pad = .004; X_, lo = space(np.minimum(ends.min(0), c) - pad, np.maximum(ends.max(0), c) + pad, h); F = np.linalg.norm((X_ - c) / np.array([1.5, 1, .8]), axis=-1) - r
    for e in ends:
        m = c + (e - c) * .5 + np.array([-(e - c)[1], (e - c)[0], 0]) * g.normal() * .13; F = melt(F, rod(X_, line([c, m, e], 9), np.linspace(r * .62, r * .20, 9)), r * .9)
    solid(name, F, lo + o, h, 2600); blob(name + ".n", o + c + [0, 0, r * .62], (r * .86, r * .52, r * .34), None, .03, 16, 11)
star("icc-myenteric", (.034, .0075, .0235), [(-.020, .002), (-.012, .0095, .001), (.004, .0125, .002), (.019, .006, .002), (.014, -.009), (-.008, -.010)], .0031, 1)
star("icc-myenteric", (.063, -.0085, .0245), [(-.019, .004), (-.014, -.0075, .001), (.001, -.0125, .002), (.017, -.006, .001), (.018, .005), (-.002, .0125)], .0031, 2)
star("icc-myenteric", (-.064, .0020, .0225), [(-.018, .004), (-.014, -.010), (.002, -.0165, .002), (.016, -.008), (.015, .005), (.000, .0165, .003)], .0031, 3)
star("icc-muscle", (.030, -.0395, .0315), [(-.030, .002, 0), (.032, -.002, 0), (-.012, .007, 0), (.013, -.007, 0)], .0024, 4); star("icc-muscle", (-.040, -.0470, .0315), [(-.032, -.002, 0), (.030, .002, 0), (.010, .008, 0), (-.010, -.006, 0)], .0024, 5); star("icc-muscle", (-.012, .0405, .0325), [(-.036, .001, 0), (.038, -.001, 0), (.012, .006, 0), (-.012, -.006, 0)], .0024, 6)
for c in ((.0380, .0200), (.0220, .0172), (.0620, -.0215), (.0490, -.0162), (-.0630, -.0150), (-.0640, .0190), (.0480, .0005)):   # where the cells touch
    for k in range(7): a = k / 7 * TAU; blob("gap-junctions", o + [c[0] + .0011 * np.cos(a), c[1] + .0011 * np.sin(a), .0272 if abs(c[1]) > .015 else .0262], (.00052,) * 3, None, 0, 7, 5)
# ----------------------------------------------------------------- O: serosa (left) and adventitia (right)
o = ORG["O"]; gap = .010
for s, name in ((-1, "serosa-tissue"), (1, "adventitia-tissue")):
    a, b = (-.085, -gap) if s < 0 else (gap, .085); spindles("o-muscle", "o-nuclei", -.050, -.016, True, o, (a, b), ZS[1], ZS[0], (.0042, .036), 1, 21 + s); box(name, o + [a, -.0156, ZS[0]], o + [b, .004 if s < 0 else .012, ZS[1] - .0006], (46, 14, 24), .0006, 7 + s, (250, 260, 240))
    for _ in range(90 if s > 0 else 46):
        x, y_ = rng.uniform(a + .004, b - .004), rng.uniform(-.0140, .002 if s < 0 else .034); d = rng.normal(size=2) * ([.009, .0016] if s < 0 else [.009, .0075]); top = .003 if s < 0 else .0420 - .012 * abs(x - .0475) / .0375 - .003 * np.sin(x * 300); q = np.array([[x - d[0], y_ - d[1], ZS[1] + .0001], [x, y_ + rng.normal() * .0014, ZS[1] + .0005], [x + d[0], y_ + d[1], ZS[1] + .0001]]); q[:, 0] = np.clip(q[:, 0], a, b); q[:, 1] = np.clip(q[:, 1], -.0150, top); tube(name + ".f", o + q, .0005 if s > 0 else .0004, 12, 5)
# the adventitia has no clean border: fibres, fat and vessels go on into the neighbours
for _ in range(210):
    x, y_, z = rng.uniform(gap + .003, .082), .012 + abs(rng.normal()) * .013, rng.uniform(*ZS); d = rng.normal(size=3) * [.011, .006, .010]; P = np.array([[x - d[0], y_ - abs(d[1]) * .6, z - d[2]], [x, y_ + rng.normal() * .002, z], [x + d[0], y_ + d[1], z + d[2]]]); P[:, 0] = np.clip(P[:, 0], gap, .085); P[:, 2] = np.clip(P[:, 2], *ZS); P[:, 1] = np.clip(P[:, 1], .010, .046); tube("adventitia-tissue.f", o + P, rng.uniform(.0004, .0009), 12, 5)
for _ in range(95):
    q = rng.uniform(.0040, .0060); c = (rng.uniform(gap + .006, .079), .010 + rng.uniform(0, 1)**1.5 * .022, rng.uniform(ZS[0] + .005, ZS[1] - .003)); blob("fat-cells", o + c, (q, q * .95, q), None, .03, 16, 11)
for y_, x, c, q in ((-.0055, -.060, "o-artery", .0036), (-.0060, -.0505, "o-vein", .0042), (.0010, .030, "o-artery", .0046), (.0010, .0425, "o-vein", .0054)):
    ring(c, o + [x, y_, ZS[1] + .0004], (0, 0, 1), q, q * .26)
tube("o-nerve", o + np.array([[.060, -.006, ZS[1] + .001], [.068, -.002, ZS[1] + .0016], [.076, .004, ZS[1] + .0012], [.084, .006, ZS[1] + .0008]]), .0016, 30, 8)
for p, poly in cells((-.085, -gap), ZS, .0158, 9, .3):                            # the mesothelium: one layer of flat cells
    prism("mesothelium", o, poly, .0044, .0062, .0006, .965); m = poly.mean(0); blob("mesothelium.n", o + [m[0], .0068, min(m[1], ZS[1] - .003)], (.0032, .0011, .0026), None, 0, 16, 9)

# ================================================================= E: the gut of an embryo of four weeks, seen from its left side
o = np.array([-1.6, 1.15, 0.]); h = .0022; X_, lo = space((-.030, -.12, -.095), (.030, .125, .115), h); D = lambda c, r, k=(1, 1, 1): np.linalg.norm((X_ - np.array(c)) / np.array(k), axis=-1) - r
Y, Z, XX = X_[..., 1], X_[..., 2], X_[..., 0]
gut = np.array([(.0, .083, .050), (.0, .084, .030), (.0, .072, .006), (.0, .050, -.014), (.0, .022, -.026), (.0, -.008, -.030), (.0, -.036, -.027), (.0, -.062, -.014), (.0, -.078, .006), (.0, -.076, .024)]); C_ = line(gut, 60)
wide = np.interp(np.linspace(0, 1, 60), [0, .12, .24, .34, .46, .52, .60, .72, .86, .94, 1], [.0090, .0125, .0105, .0062, .0085, .0100, .0105, .0078, .0080, .0115, .0105]); tubeF = rod(X_, C_, wide)
stalk = rod(X_, [(0, .006, -.026), (0, .004, .006), (0, .004, .030), (0, .002, .052)], [.0125, .0078, .0060, .0075]); yolk = D((0, .000, .083), .0290, (.82, 1, .96)); tubeF = melt(tubeF, stalk, .008)
bud = rod(X_, [(0, .054, -.010), (0, .048, .010), (0, .034, .019)], [.0050, .0048, .0052]); bud = melt(bud, melt(D((.0085, .029, .021), .0062), D((-.0085, .029, .021), .0062), .004), .005)
liver = melt(rod(X_, [(0, .019, -.024), (0, .022, -.004)], .0044), D((0, .024, .006), .0112, (1.05, .85, .9)), .007); panc = melt(rod(X_, [(0, .013, -.026), (0, .018, -.046)], .0046), D((0, .0195, -.049), .0062, (1, 1.2, .9)), .005)
alla = rod(X_, [(0, -.070, .020), (0, -.058, .040), (0, -.044, .056), (0, -.030, .070)], [.0062, .0048, .0040, .0032])
# the tube is cut by three borders
n = np.array; side = lambda p, d: (X_ - n(p)) @ (n(d) / np.linalg.norm(d)); cA, cB, cC = side((0, .058, -.008), (0, .8, .6)), side((0, .0135, -.027), (0, 1, .1)), side((0, -.046, -.024), (0, .85, -.5)); g_ = .0006
solid("pharyngeal-gut", np.maximum(tubeF, -cA + g_), lo + o, h, 6000); solid("caudal-foregut", np.maximum.reduce([tubeF, cA + g_, -cB + g_, -np.maximum(Y - .024, -.010 - Z)]), lo + o, h, 6000); solid("midgut", np.maximum.reduce([tubeF, cB + g_, -cC + g_, Z - .0052]), lo + o, h, 9000); solid("hindgut", np.maximum.reduce([tubeF, cC + g_, -(side((0, -.0745, .010), (0, -.35, -1))) - 0 * Y]), lo + o, h, 6000); solid("cloaca", np.maximum.reduce([tubeF, side((0, -.0745, .010), (0, -.35, -1)) + g_, Y + .050]), lo + o, h, 5000)
solid("yolk-sac", yolk, lo + o, h, 7000); solid("vitelline-duct", np.maximum(np.maximum(stalk - .0004, -(Z - .004)), Z - .058), lo + o, h, 3000); solid("respiratory-bud", np.maximum(bud, -tubeF + .0004), lo + o, h, 4500); solid("liver-bud", np.maximum(liver, -tubeF + .0004), lo + o, h, 4500); solid("pancreas-bud", np.maximum(panc, -tubeF + .0004), lo + o, h, 3000); solid("allantois", np.maximum(alla, -tubeF + .0004), lo + o, h, 3000)
disc_ = lambda name, c, d, r: blob(name, o + n(c), (r, .0021, r), [np.cross(d, [1, 0, 0]) if abs(d[0]) < .9 else [0, 0, 1], d, [1, 0, 0]], 0, 26, 9)
disc_("pharyngeal-membrane", (0, .083, .0605), (0, 0, 1.), .0122); disc_("cloacal-membrane", (0, -.0755, .0365), (0, .1, 1.), .0118)
grid("stomodeum", o + np.stack([(.0095 + .0085 * u**1.6) * np.cos(a) for u in [np.linspace(0, 1, 9)[:, None]] for a in [np.linspace(0, TAU, 33)[None]]][:1] + [.083 + (.0095 + .0085 * u**1.6) * np.sin(a) for u in [np.linspace(0, 1, 9)[:, None]] for a in [np.linspace(0, TAU, 33)[None]]] + [.0620 + .0100 * u + 0 * a for u in [np.linspace(0, 1, 9)[:, None]] for a in [np.linspace(0, TAU, 33)[None]]], -1))
# the body of the embryo, as a pale shape around its gut
back = line([(0, .083, .040), (0, .097, .010), (0, .080, -.026), (0, .045, -.048), (0, 0, -.058), (0, -.048, -.050), (0, -.084, -.022), (0, -.094, .010), (0, -.082, .030)], 50); body = rod(X_, back, np.interp(np.linspace(0, 1, 50), [0, .2, .5, .8, 1], [.0190, .0200, .0165, .0120, .0070])); inner = rod(X_, C_, np.interp(np.linspace(0, 1, 60), [0, .2, .5, .8, 1], [.0160, .0185, .0200, .0165, .0120])); heartB = D((0, .047, .030), .0150, (1, 1.1, .9))
solid("embryo-body", melt(melt(body, inner, .016), heartB, .014), lo + o, h, 12000)

if __name__ == "__main__":
    for name in PARTS:
        if not np.isfinite(np.vstack([v for v, _ in PARTS[name]])).all(): raise SystemExit("Not finite: " + name)
    exec(TEXT[TEXT.index("def write(path):"):TEXT.index("\nwrite(os.path")]); p = os.path.join(HERE, "parts", "95 BAMS wall.glb"); write(p)
    print(len(PARTS), "parts", sum(len(f) for q in PARTS.values() for _, f in q), "faces", sorted(((sum(len(f) for _, f in q), n) for n, q in PARTS.items()), reverse=True)[:9], round(os.path.getsize(p) / 1e6, 1), "MB")
