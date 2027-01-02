"""Parts redone from real plates (Netter, Gray, Kenhub, dissection photos): looked at, never copied.

Groin in layers, omental bursa, spaces around liver and spleen, liver ligaments, fusion fasciae, sphincter of Oddi,
windows in the walls of stomach and colon, ear canal, floor of the mouth. Writes parts/96 BAMS atlas parts.glb:
  python make_atlas_parts.py <folder of the unzipped models, with the files 90 to 93 inside> [groin liver bursa ...]
Space: metres, x to the patient's left, y up, z to the front.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BASE = open(os.path.join(HERE, "make_cloths.py")).read(); __file__ = os.path.join(HERE, "make_cloths.py")
exec(compile(BASE[:BASE.index("# ---------------------------------------------------------------- inside of the anterior")], "cloth helpers", "exec"))
import fast_simplification as fs
OUT.clear(); ONLY = set(sys.argv[2:]); do = lambda k: not ONLY or k in ONLY; TAU = 2 * np.pi
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


def put(name, V, F, N=None, light=None):
    """Adds a closed or open mesh. light: how many triangles to keep at most."""
    V, F = np.asarray(V, float), np.asarray(F, int)
    if light and len(F) > light: V, F = fs.simplify(V.astype(np.float32), F.astype(np.int32), 1 - light / len(F)); V = V.astype(float); N = None
    if N is None: N = np.asarray(trimesh.Trimesh(V, F, process=False).vertex_normals)
    OUT.setdefault(name, []).append((V, N, F))


def slab(name, V, F, thick, light=None):
    """A sheet made into a real layer: two faces and a rim. V is the middle surface; the front face is where the normals go."""
    m = trimesh.Trimesh(V, F, process=False); n = np.asarray(m.vertex_normals); V = np.asarray(m.vertices); k = len(V); t = thick[:, None] if np.ndim(thick) else thick
    A, B = V + n * t / 2, V - n * t / 2; e = np.sort(m.edges, 1); u, c = np.unique(e, axis=0, return_counts=True); rim = {tuple(x) for x in u[c == 1]}
    R = np.array([(b, a, a + k) for a, b in m.edges if (min(a, b), max(a, b)) in rim] + [(b, a + k, b + k) for a, b in m.edges if (min(a, b), max(a, b)) in rim], int).reshape(-1, 3)
    put(name, np.vstack([A, B]), np.vstack([F, np.asarray(F)[:, ::-1] + k]), np.vstack([n, -n]), light)
    used, back = np.unique(R, return_inverse=True)
    if len(R): put(name, np.vstack([A, B])[used], back.reshape(-1, 3))


def net(U, W, f):
    """A grid of points as a mesh: f(u, w) gives the points."""
    a, b = np.meshgrid(U, W, indexing="ij"); P = f(a, b).reshape(-1, 3); r, c = a.shape; i = np.arange(r * c).reshape(r, c); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    return P, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def trimmed(V, F, g): return cut(V, np.zeros_like(V), F, g)[::2]


def path(P, n=80):
    t, _ = splprep(np.array(P, float).T, s=0, k=min(3, len(P) - 1)); return np.array(splev(np.linspace(0, 1, n), t)).T


def frames(C):
    T = unit(np.gradient(C, axis=0)); a = np.cross(T[0], [.3, .2, 1.]); N = [unit(a)]
    for t in T[1:]: a = N[-1] - t * (N[-1] @ t); N.append(unit(a))
    return T, np.array(N), np.cross(T, np.array(N))


def hose(name, P, r, n=80, k=20, shape=None, caps=True, light=None, span=(0, TAU)):
    """A tube. r: radius, or radii along it. shape(t, a): added to the radius, to give fibres or folds."""
    C = path(P, n); T, N, B = frames(C); t = np.linspace(0, 1, n); R = np.interp(t, np.linspace(0, 1, len(r)), r) if np.ndim(r) else np.full(n, float(r)); a = np.linspace(*span, k + 1); tt, aa = np.meshgrid(t, a, indexing="ij")
    rad = R[:, None] + (shape(tt, aa) if shape else 0); V = (C[:, None] + N[:, None] * (np.cos(aa) * rad)[..., None] + B[:, None] * (np.sin(aa) * rad)[..., None]).reshape(-1, 3); i = np.arange(n * (k + 1)).reshape(n, k + 1)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); F = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); put(name, V, F, light=light)
    if caps:
        for e, s in ((0, 1), (n - 1, -1)): ring = V[i[e]]; W = np.vstack([ring, ring.mean(0)]); f = np.array([(j, k + 1, j + 1) if s > 0 else (j, j + 1, k + 1) for j in range(k)]); put(name, W, f[:, ::-1])
    return C


def surface_z(mesh, x, y, front=True):
    """The front (or back) of an organ seen along z; nan outside it."""
    p = np.stack([np.ravel(x), np.ravel(y), np.full(np.size(x), 1. if front else -1.)], 1); d = np.tile([0, 0, -1. if front else 1.], (len(p), 1)); loc, ray, _ = mesh.ray.intersects_location(p, d, multiple_hits=True); z = np.full(len(p), np.nan)
    for l, i in zip(loc, ray): z[i] = l[2] if np.isnan(z[i]) else (max(z[i], l[2]) if front else min(z[i], l[2]))
    return z.reshape(np.shape(x))


# ================================================================ the groin, opened layer by layer (patient's left)
if do("groin"):
    TUB, ALONG, UP = np.array([.0215, .8475]), np.array([.7145, .6996]), np.array([-.6996, .7145])
    sd = lambda v: ((v[:, :2] - TUB) @ ALONG, (v[:, :2] - TUB) @ UP)
    sh = source("91:peritoneum").vertices; sh = sh[(sh[:, 2] > .004) & (sh[:, 1] < 1.03)]; inner = NearestNDInterpolator(sh[:, :2], sh[:, 2]); gx, gy = np.meshgrid(np.arange(-.02, .14, .002), np.arange(.83, 1.02, .002), indexing="ij")
    from scipy.interpolate import RegularGridInterpolator
    grid_ = gaussian_filter(inner(gx, np.maximum(gy, .892)), 4.); inner = RegularGridInterpolator((gx[:, 0], gy[0]), grid_, bounds_error=False, fill_value=None)
    def base(x, y, off):
        """Depth of a layer. All the layers come together on the inguinal ligament."""
        d = np.maximum(0, (x - TUB[0]) * UP[0] + (y - TUB[1]) * UP[1]); k = ramp(d, 0, .034); return (.0480 + off * .55) * (1 - k) + (inner(np.stack([x, y], -1)).reshape(np.shape(x)) + off) * k
    def layer(off, fibre, amp, wave, h=.00095):
        """A whole layer on the groin, with its fibres. fibre: their angle with the horizontal."""
        def f(s, d):
            x, y = TUB[0] + ALONG[0] * s + UP[0] * d, TUB[1] + ALONG[1] * s + UP[1] * d; a = np.radians(fibre(s, d)) if callable(fibre) else np.radians(fibre)
            w = (-np.sin(a) * x + np.cos(a) * y) / wave * TAU; z = base(x, y, off) + amp * (np.sin(w) * .6 + .4 * np.sin(w * 2.3 + 1.7 * np.sin(s * 140) + 9 * d * 30)); return np.stack([x, y, z], -1)
        return net(np.arange(-.030, .1521, h), np.arange(-.001, .0901, h), f)
    frame_ = lambda v, step_: np.minimum(v[:, 0] - .0012, np.minimum(.0880 - .0085 * step_ - sd(v)[1] + .0022 * np.sin(sd(v)[0] * 60 + step_), .1490 - .0075 * step_ - sd(v)[0] + .0016 * np.sin(sd(v)[1] * 110 + 2 * step_)))
    arch = lambda s, hi, lat: np.where(s > lat, -.002, hi * np.sin(np.pi * np.clip((lat - s) / (lat + .020), 0, 1))**.72 - .002)
    hole = lambda v, s0, d0, a, b, rot=0: (lambda s, d: 1 - (((s - s0) * np.cos(rot) + (d - d0) * np.sin(rot)) / a)**2 - ((-(s - s0) * np.sin(rot) + (d - d0) * np.cos(rot)) / b)**2)(*sd(v))
    # deep to superficial: transversalis fascia, with its opening; transversus; internal oblique; external oblique
    RING = (.0715, .0125)
    V, F = layer(.0005, 20, .00010, .0045); V, F = trimmed(V, F, lambda v: frame_(v, 0)); V, F = trimmed(V, F, lambda v: -hole(v, *RING, .0066, .0054)); gutter = lambda v: np.minimum(arch(sd(v)[0], .0190, .100) + .0010 - sd(v)[1], np.minimum(sd(v)[0] - .006, .081 - sd(v)[0]))
    slab("inguinal-canal", *trimmed(V, F, gutter), .0007); slab("groin-fascia", *trimmed(V, F, lambda v: -gutter(v)), .0007, 30000)
    # the two muscles are cut from the outer part of the ligament, so that the deep ring can be seen
    V, F = layer(.0040, lambda s, d: -4 - 20 * ramp(-s, -.05, .01), .00046, .0042); V, F = trimmed(V, F, lambda v: frame_(v, 1)); V, F = trimmed(V, F, lambda v: sd(v)[1] - arch(sd(v)[0], .0215, .118) - .0006 * np.sin(sd(v)[0] * 420))
    joint = lambda v: np.minimum(.0230 - sd(v)[0] - .30 * sd(v)[1], .0330 - sd(v)[1]); slab("conjoint-tendon", *trimmed(V, F, joint), .0022); slab("groin-transversus", *trimmed(V, F, lambda v: -joint(v)), .0024)
    V, F = layer(.0078, lambda s, d: 34 - 62 * ramp(-s, -.075, .0), .00052, .0044); V, F = trimmed(V, F, lambda v: frame_(v, 2)); V, F = trimmed(V, F, lambda v: sd(v)[1] - arch(sd(v)[0], .0265, .124) - .0007 * np.sin(sd(v)[0] * 380 + 1)); V, F = trimmed(V, F, lambda v: sd(v)[0] + .32 * sd(v)[1] - .0120)
    slab("groin-internal", V, F, .0030)
    # the external oblique is slit along its fibres from the superficial ring, and its two edges are turned back
    V, F = layer(.0128, -40, .00022, .0030); V, F = trimmed(V, F, lambda v: frame_(v, 3)); window = lambda v: (lambda s, d: np.minimum(d - .0052 - .0008 * np.sin(s * 150), .0480 * np.clip(np.sin(np.pi * np.clip((s - .0200) / .1160, 0, 1)), 0, 1)**.62 - d))(*sd(v))
    V, F = trimmed(V, F, lambda v: -window(v)); w = ramp(window(V), -.0085, 0); lift = np.where(sd(V)[1] > .0085, .0085, .0024) * w**1.6; pull = .0042 * w**2 * np.where(sd(V)[1] > .0085, 1, -.4); V[:, 2] += lift * (1 + .18 * np.sin(sd(V)[0] * 260)); V[:, :2] += UP * pull[:, None]
    slit = lambda v: (lambda s, d: np.minimum(np.minimum(d - .0016 - .02 * s, s + .0040), .0098 * (1 - ((s + .002) / .030)) - (d - .0030)))(*sd(v)); V, F = trimmed(V, F, lambda v: -slit(v))
    near = lambda v: np.minimum(np.minimum(slit(v) * 3 + .0052, .0240 - sd(v)[0]), .0200 - sd(v)[1]); slab("ring-pillars", *trimmed(V, F, near), .0016); slab("groin-external", *trimmed(V, F, lambda v: -near(v)), .0013)
    at = lambda s, d, z: [*(TUB + ALONG * s + UP * d), z]; edge = np.array([at(s, d, base(*(TUB + ALONG * s + UP * d), .0130) + .0012) for s, d in ((.0265, .0052), (.018, .0075), (.008, .0110), (-.001, .0135), (-.0045, .0080), (-.0035, .0025), (.006, .0016), (.018, .0026))])
    hose("superficial-ring", np.vstack([edge, edge[:1]]), .0009, 90, 10, caps=False)
    lig = [at(s, d, z) for s, d, z in ((.1480, .0005, .0560), (.120, -.0010, .0555), (.090, -.0018, .0550), (.060, -.0020, .0548), (.030, -.0014, .0550), (.010, -.0006, .0552), (-.004, .0004, .0545))]
    hose("groin-ligament", lig, [.0030, .0024, .0022, .0023, .0026, .0030, .0034], 110, 22, lambda t, a: .00022 * np.sin(a * 9 + 14 * t))
    # the cord: it leaves by the deep ring, lies in the gutter, comes out between the pillars, and its covers are cut low down
    z_ = lambda s, d, o: float(base(*(TUB + ALONG * s + UP * d), o)); C = [at(.0880, .0200, .0330), at(.0790, .0160, .0430), at(.0715, .0125, z_(*RING, .0015)), at(.060, .0105, z_(.06, .0105, .0052)), at(.044, .0090, z_(.044, .009, .0062)), at(.028, .0078, z_(.028, .0078, .0078)), at(.013, .0062, z_(.013, .0062, .0125)), at(.002, .0035, .0655), [.0232, .8330, .0660], [.0215, .8150, .0630], [.0205, .7960, .0585]]
    full = path(C, 240); outside = full[np.linalg.norm(full - np.array(C[2]), axis=1).argmin() + 3:196]
    hose("spermatic-cord", outside, [.0050, .0046, .0045, .0046, .0050, .0056, .0060], 150, 30, lambda t, a: .00030 * np.sin(5 * a + 34 * t) + .00018 * np.sin(11 * a - 20 * t), caps=False)
    here = int(np.linalg.norm(full - np.array(C[2]), axis=1).argmin()); hose("deep-ring", full[here - 2:here + 20], [.0098, .0074, .0060, .0054, .0051], 40, 32, lambda t, a: .00035 * np.sin(6 * a + 8 * t) * (1 - t), caps=False)
    T, N, B = frames(full); t = np.linspace(0, 1, len(full)); spread = lambda k: 1 + 1.6 * ramp(-t, -.20, -.02) + 1.3 * ramp(t, .84, 1)
    strand = lambda r, ph, tw, k=0: full + (N * np.cos(ph + tw * t)[:, None] + B * np.sin(ph + tw * t)[:, None]) * (r * spread(k))[:, None]
    hose("groin-ductus", strand(.0013, .6, 1.2)[::4], .00135, 120, 12); hose("groin-testicular-artery", strand(.0016, 2.9, 5)[::4], .00075, 140, 8)
    for j in range(5): w = strand(.0021, j * TAU / 5, 7 + 2 * (-1)**j) + .0005 * np.stack([np.sin(t * 60 + j), np.cos(t * 52 + 2 * j), np.sin(t * 47 + j)], 1); hose("groin-veins", w[::2], .00075, 200, 7)
    fas = lambda s, d: at(s, d, z_(s, d, .0016)); hose("groin-epigastric", [[.0560, .8975, .0060], [.0575, .8990, .0250], at(.0610, .0075, .0455), fas(.0592, .0125), fas(.0590, .0200), fas(.0610, .0300), fas(.0650, .0420), fas(.0710, .0560)], .00150, 90, 12)
    for n, kind in (("05:External iliac artery.l", 0), ("05:Femoral artery.l", 1)):
        g = source(n).vertices; c = [g[np.abs(g[:, 1] - y) < .006].mean(0) for y in np.arange(.984, .812, -.014) if (np.abs(g[:, 1] - y) < .006).sum() > 3]; trunk = c if not kind else trunk + [q for q in c if q[1] < trunk[-1][1] - .008]
    hose("groin-artery", trunk, .0046, 70, 18)

# ================================================================ the liver: its ligaments are folds that leave its surface, cut where they met the diaphragm
LIV = source("08:Liver")
if do("liver"):
    fine = LIV.copy(); fine.merge_vertices(merge_norm=True); fine = fine.subdivide().subdivide(); trimesh.smoothing.filter_taubin(fine, lamb=.5, nu=.53, iterations=6); TL = cKDTree(fine.vertices); NL = np.asarray(fine.vertex_normals)
    def on_liver(P, lift=0.):
        """Puts a path down on the skin of the liver. Returns the points and the directions out of it."""
        P = np.array(P, float); d, i = TL.query(P, k=10); w = 1 / (d + .0008); q = (fine.vertices[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; n = unit((NL[i] * w[..., None]).sum(1)); q = gaussian_filter(q, (1.5, 0)); n = unit(gaussian_filter(n, (3, 0))); return q + n * lift, n
    def frill(name, P, high, lean, n=130, m=9, wave=.0010, turns=26, seed=0):
        """A double fold of peritoneum standing on the liver, with a free cut edge. high: its height along it; lean: which way it leans."""
        C, N = on_liver(path(P, n)); T = unit(np.gradient(C, axis=0)); S = unit(np.cross(T, N)); t = np.linspace(0, 1, n); H = np.interp(t, np.linspace(0, 1, len(high)), high); u = np.linspace(0, 1, m)
        G = C[:, None] - N[:, None] * .0010 + (N[:, None] * u[None, :, None] + S[:, None] * (lean * u**1.6)[None, :, None]) * H[:, None, None] + S[:, None] * (wave * u[None]**1.5 * np.sin(turns * t + seed + 2 * np.sin(9 * t))[:, None])[..., None]
        i = np.arange(n * m).reshape(n, m); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); slab(name, G.reshape(-1, 3), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), .0011)
    c = source("91:coronary").vertices; tr = source("91:triangular").vertices; top = lambda x, z: [x, 1.30, z]
    # two layers that run apart on the right: the bare area lies between them; they join in the triangular ligaments
    frill("coronary", [[.0015, 1.254, .020], [-.010, 1.256, .012], [-.024, 1.257, .008], [-.040, 1.262, .013], [-.060, 1.258, .010], [-.080, 1.246, -.004], [-.092, 1.236, -.016]], [.011, .010, .009, .008, .007], .55)
    frill("coronary", [[-.020, 1.214, -.040], [-.040, 1.212, -.050], [-.062, 1.214, -.046], [-.082, 1.222, -.034], [-.092, 1.231, -.022]], [.008, .008, .008, .007, .007], -.55, seed=3)
    frill("coronary", [[.0030, 1.254, .019], [.006, 1.252, .010], [.016, 1.250, -.002], [.030, 1.246, -.006]], [.010, .009, .008], .4, 70, seed=5)
    frill("triangular", [[-.090, 1.236, -.017], [-.099, 1.226, -.022], [-.106, 1.212, -.024]], [.009, .012, .003], .2, 60, turns=10); frill("triangular", [[.030, 1.246, -.006], [.046, 1.240, -.006], [.062, 1.232, -.003]], [.009, .011, .002], .3, 60, turns=10)
    # bare area: the liver itself, without peritoneum, rough, between the two layers
    b_ = np.array([[-.022, 1.256, .006], [-.040, 1.260, .010], [-.060, 1.256, .007], [-.079, 1.244, -.006], [-.088, 1.233, -.018], [-.080, 1.223, -.032], [-.062, 1.216, -.043], [-.041, 1.214, -.047], [-.022, 1.216, -.037]]); poly = on_liver(path(np.vstack([b_, b_[:1]]), 90))[0][:, [0, 2]]
    from matplotlib.path import Path as Ring_
    R_ = Ring_(poly); E_ = cKDTree(poly); inside_ = lambda v: np.where(R_.contains_points(v[:, [0, 2]]), 1, -1) * E_.query(v[:, [0, 2]])[0] - 1.2 * np.maximum(0, 1.205 - v[:, 1])
    V, N, F = cut(np.asarray(fine.vertices), NL, np.asarray(fine.faces), inside_); rough_ = .0005 * np.sin(V[:, 0] * 900) * np.sin(V[:, 2] * 1100) ; slab("bare-area", V + N * (.0007 + rough_)[:, None], F, .0006)
    # falciform: a sickle from the liver to the inside of the anterior wall, with the round ligament in its free edge
    wall_ = source("91:falciform").vertices; x0 = .002; sec = fine.section(plane_origin=[x0, 1.18, .03], plane_normal=[1, 0, 0]); pl = sec.vertices; pl = pl[(pl[:, 2] > .012)]; ys = np.linspace(1.024, 1.252, 90)
    front = np.array([pl[np.abs(pl[:, 1] - y) < .004][:, 2].max() if (np.abs(pl[:, 1] - y) < .004).any() else np.nan for y in ys]); far = np.array([wall_[np.abs(wall_[:, 1] - y) < .012][:, 2].max() for y in ys]); low = pl[pl[:, 2] > .02][:, 1].min(); rl = source("91:round-ligament").vertices
    edge = np.where(np.isnan(front), np.nan, front - .0015); good = np.where(~np.isnan(edge))[0]; first = good[0]; front[first:] = np.interp(np.arange(first, 90), good, front[good]); edge[first:] = front[first:] - .0015; far = gaussian_filter(np.maximum(far, np.nanmax(front) * 0 + np.where(np.isnan(front), 0, front + .004)), 2.)
    for i in range(first): k_ = i / max(first, 1); edge[i] = far[i] - .0015 - (far[first] - edge[first] - .0015) * k_**1.5
    edge = gaussian_filter(edge, 1.5); V, F = net(np.arange(90), np.linspace(0, 1, 16), lambda a, w: np.stack([x0 + .0018 * np.sin(ys[a.astype(int)] * 60) * np.sin(np.pi * w) + .0010 * np.sin(ys[a.astype(int)] * 190) * w, ys[a.astype(int)], edge[a.astype(int)] * (1 - w) + far[a.astype(int)] * w], -1)); slab("falciform", V, F, .0011)
    free = np.stack([np.full(first + 6, x0), ys[:first + 6], edge[:first + 6]], 1); hose("round-ligament", np.vstack([free[::4], [[x0 - .001, ys[first + 6] + .010, edge[first + 6] - .012], [x0 - .003, ys[first + 6] + .016, edge[first + 6] - .030]]]), [.0026, .0027, .0026, .0022], 90, 16, lambda t, a: .00020 * np.sin(4 * a + 40 * t))
    # the spaces: thin slits between the liver and its neighbours, shown as the wet skin that lines them
    def skin(name, g, lift, src=fine, normals=NL, thick=.0009): V, N, F = cut(np.asarray(src.vertices), normals, np.asarray(src.faces), g); slab(name, V + N * lift, F, thick)
    ahead = lambda v: v[:, 2] - .020 + .9 * np.maximum(0, v[:, 1] - 1.235)
    nz = lambda v: NL[TL.query(v)[1]]
    wav = lambda v, a=.0025: a * np.sin(v[:, 0] * 130 + v[:, 1] * 70)
    skin("right-subphrenic", lambda v: np.minimum(np.minimum(-.0045 - v[:, 0], (nz(v) @ np.array([0, .80, .60]) - .30) * .02), np.minimum(v[:, 1] - 1.160 + wav(v), v[:, 2] - .010 + .7 * (v[:, 1] - 1.245))), .0030)
    skin("left-subphrenic", lambda v: np.minimum(np.minimum(v[:, 0] - .0085, (nz(v) @ np.array([0, .80, .60]) - .30) * .02), np.minimum(v[:, 1] - 1.172 + wav(v), v[:, 2] - .006)), .0030)
    skin("subhepatic-space", lambda v: np.minimum(np.minimum(-.020 - v[:, 0], (-.15 - nz(v)[:, 1]) * .02), np.minimum(.060 - v[:, 2] + wav(v), v[:, 1] - 1.100)), .0030)
    sp = source("06:Spleen").copy(); sp.merge_vertices(merge_norm=True); sp = sp.subdivide().subdivide(); trimesh.smoothing.filter_taubin(sp, lamb=.5, nu=.53, iterations=5); NS = np.asarray(sp.vertex_normals); TS = cKDTree(sp.vertices)
    skin("splenic-space", lambda v: np.minimum((NS[TS.query(v)[1]] @ unit(np.array([.9, .25, -.15])) - .25) * .02, .060 + wav(v)), .0028, sp, NS)

# ================================================================ behind the stomach: the omental bursa, its entrance and its inner door
STO = source("08:Stomach"); dense = lambda m, n=2: (lambda q: (q.merge_vertices(merge_norm=True), [q := q.subdivide() for _ in range(n)], trimesh.smoothing.filter_taubin(q, lamb=.5, nu=.53, iterations=6), q)[-1])(m.copy())
if do("bursa"):
    X, Y = np.arange(-.034, .1121, .0013), np.arange(1.085, 1.2301, .0013); gx, gy = np.meshgrid(X, Y, indexing="ij"); behind = []
    for n in ("08:Pancreas", "91:kidneys", "05:Abdominal aorta", "05:Inferior vena cava (abdominal part)", "91:posterior-peritoneum"): behind.append(surface_z(source(n), gx, gy))
    zb = np.nanmax(np.where(np.isnan(np.array(behind)), -.5, np.array(behind)), 0); ok = zb > -.4; zb = NearestNDInterpolator(np.stack([gx[ok], gy[ok]], 1), zb[ok])(gx, gy); zb = gaussian_filter(np.minimum(zb, .046), 3.2) + .0012
    zs = surface_z(STO, gx, gy, False); ok = ~np.isnan(zs); front_ = gaussian_filter(NearestNDInterpolator(np.stack([gx[ok], gy[ok]], 1), zs[ok])(gx, gy), 3.); zb = np.minimum(zb, front_ - .004)
    from matplotlib.path import Path as Ring_
    shape_ = path([[-.0160, 1.163], [-.0100, 1.1845], [.0080, 1.1960], [.0300, 1.2120], [.0560, 1.2190], [.0830, 1.2080], [.0975, 1.1840], [.0960, 1.1560], [.0800, 1.1300], [.0520, 1.1120], [.0240, 1.1120], [.0040, 1.1290], [-.0090, 1.1440], [-.0160, 1.163]], 260); R_, E_ = Ring_(shape_), cKDTree(shape_)
    inn = lambda p: np.where(R_.contains_points(p), 1, -1) * E_.query(p)[0]; g_ = inn(np.stack([gx.ravel(), gy.ravel()], 1)).reshape(gx.shape)
    rise = np.clip(1 - g_ / .0125, 0, 1)**2.4; lip = np.clip(front_ - .0010 - zb, .006, .030); z = zb + lip * rise
    # two folds, raised by the common hepatic artery and by the left gastric artery: the inner door is between them
    def bump(P, w, h): d = cKDTree(path(P, 200)).query(np.stack([gx.ravel(), gy.ravel()], 1))[0].reshape(gx.shape); return h * np.exp(-(d / w)**1.8), d
    b1, d1 = bump([[.0110, 1.1570], [.0040, 1.1500], [-.0050, 1.1455], [-.0120, 1.1470]], .0030, .0105); b2, d2 = bump([[.0110, 1.1600], [.0150, 1.1680], [.0170, 1.1770], [.0120, 1.1870], [.0060, 1.1920]], .0030, .0115); z = np.maximum(z, z + b1 + b2 - .3 * np.minimum(b1, b2)) + .0004 * np.sin(gx * 260 + 2 * np.sin(gy * 90)) * np.sin(gy * 170)
    i = np.arange(gx.size).reshape(gx.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); V, F = np.stack([gx, gy, gaussian_filter(z, .8)], -1).reshape(-1, 3), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); V, F = trimmed(V, F, lambda v: inn(v[:, :2]) + .0006 * np.sin(v[:, 0] * 300) * np.sin(v[:, 1] * 260))
    T1, T2 = cKDTree(path([[.0110, 1.1570], [.0040, 1.1500], [-.0050, 1.1455], [-.0120, 1.1470]], 200)), cKDTree(path([[.0110, 1.1600], [.0150, 1.1680], [.0170, 1.1770], [.0120, 1.1870], [.0060, 1.1920]], 200)); door = lambda v: .0031 - np.minimum(T1.query(v[:, :2])[0], T2.query(v[:, :2])[0])
    slab("bursa-door", *trimmed(V, F, door), .0008); V, F = trimmed(V, F, lambda v: -door(v)); P2 = path([[.0110, 1.1585], [.0150, 1.1680], [.0170, 1.1770], [.0120, 1.1870], [.0060, 1.1920]], 200); left_ = lambda v: np.where(v[:, 1] > 1.1585, v[:, 0] - np.interp(v[:, 1], P2[:, 1], np.maximum.accumulate(P2[:, 0]) * 0 + P2[:, 0]), np.where(v[:, 0] > .0110, 1, v[:, 1] * 0 + np.where(v[:, 1] < 1.1500 - .25 * (v[:, 0] - .004), 1, -1)) * .01)
    slab("bursa-vestibule", *trimmed(V, F, lambda v: -left_(v)), .0008); slab("omental-bursa", *trimmed(V, F, left_), .0008)
    oval = lambda a, b: (lambda c: a * b / np.sqrt((b * np.cos(c))**2 + (a * np.sin(c))**2))
    hose("winslow", [[-.0290, 1.1625, .0262], [-.0215, 1.1625, .0262], [-.0150, 1.1630, .0262], [-.0090, 1.1640, .0265]], [0, 0], 30, 40, lambda t, a: oval(.0098 * (1 + .55 * (1 - t)**3), .0044 * (1 + .9 * (1 - t)**3))(a), caps=False)

# ================================================================ fusion fasciae: thin areolar sheets between the back wall and what lies on it
if do("fascia"):
    p = source("91:posterior-peritoneum").vertices; p = p[np.abs(p[:, 0]) < .088]; Q = NearestNDInterpolator(p[:, :2], p[:, 2]); X, Y = np.arange(-.110, .1101, .0018), np.arange(.930, 1.150, .0018); gx, gy = np.meshgrid(X, Y, indexing="ij"); b = gaussian_filter(Q(np.clip(gx, -.084, .084), gy), 5.); k_ = ramp(np.abs(gx), .060, .088); b = b * (1 - k_) + (-.0165 + .0030 * np.cos((gy - 1.02) * 25)) * k_ - .0012
    web = .0005 * np.sin(gx * 420 + 3 * np.sin(gy * 130)) * np.sin(gy * 380 + 2 * np.sin(gx * 150)); i = np.arange(gx.size).reshape(gx.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); F = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); V = np.stack([gx, gy, b + web], -1).reshape(-1, 3)
    wob = lambda v, s: .0022 * np.sin(v[:, 1] * 130 + s) + .0012 * np.sin(v[:, 0] * 210 + s); dr = source("90:mesentery-root").vertices; rx = lambda y: np.interp(y, [.967, .98, .995, 1.01, 1.025, 1.04, 1.055], [-.073, -.058, -.041, -.027, -.018, -.012, -.009])
    slab("toldt", *trimmed(V, F, lambda v: np.minimum(np.minimum(v[:, 0] + .1060 + wob(v, 0), rx(v[:, 1]) - .006 - v[:, 0] + wob(v, 1)), np.minimum(v[:, 1] - .960 + wob(v, 2), np.where(v[:, 0] < -.068, 1.100, 1.048) - v[:, 1] + wob(v, 3)))), .0006)
    slab("toldt", *trimmed(V, F, lambda v: np.minimum(np.minimum(.1060 - v[:, 0] + wob(v, 4), v[:, 0] - .0250 + wob(v, 5)), np.minimum(v[:, 1] - .962 - .25 * np.maximum(0, .060 - v[:, 0]) + wob(v, 6), 1.100 - v[:, 1] + wob(v, 7)))), .0006)
    back = np.fmin(surface_z(source("08:Duodenum"), gx, gy, False), surface_z(source("08:Pancreas"), gx, gy, False)); ok = ~np.isnan(back); zt = gaussian_filter(NearestNDInterpolator(np.stack([gx[ok], gy[ok]], 1), back[ok])(gx, gy), 3.) - .0016; V = np.stack([gx, gy, zt + web], -1).reshape(-1, 3)
    slab("treitz-fascia", *trimmed(V, F, lambda v: np.minimum(1 - ((v[:, 0] + .030) / .037)**4 - ((v[:, 1] - 1.090) / .044)**4, 1) * .02 + wob(v, 2)), .0006)

# ================================================================ where bile and pancreatic juice enter the gut
if do("oddi"):
    g = source("08:Duodenum").vertices; ys = np.linspace(1.066, 1.126, 8); mid = np.array([(lambda s: [(s[:, 0].min() + s[:, 0].max()) / 2, y, (s[:, 2].min() + s[:, 2].max()) / 2])(g[(np.abs(g[:, 1] - y) < .0065) & (g[:, 0] < -.036)]) for y in ys]); rad = np.array([(lambda s: (np.ptp(s[:, 0]) + np.ptp(s[:, 2])) / 4)(g[(np.abs(g[:, 1] - y) < .0065) & (g[:, 0] < -.036)]) for y in ys]); mid = gaussian_filter(mid, (1, 0)); rad = gaussian_filter(rad, 1.) - .0016
    c_ = lambda y: np.array([np.interp(y, ys, mid[:, 0]), y, np.interp(y, ys, mid[:, 2])]); rr = lambda y: np.interp(y, ys, rad); ray = lambda a: np.array([np.cos(a), 0, np.sin(a)]); spot = lambda y, o=0, a=-.45: c_(y) + ray(a) * (rr(y) - o)
    # the duodenum opened: its inside, with the circular folds
    def wall_(y, a): c = np.stack([np.interp(y, ys, mid[:, 0]), y, np.interp(y, ys, mid[:, 2])], -1); w = np.sin(y * 1500 + .9 * np.sin(a * 2 + y * 300) + .5 * np.sin(a * 5)); rf = np.interp(y, ys, rad) - .0020 * np.clip(w, 0, 1)**2.2 * (1 - .8 * np.exp(-(((a + .45) / .34)**2 + ((y - 1.0975) / .006)**2))); return c + np.stack([np.cos(a) * rf, 0 * y, np.sin(a) * rf], -1)
    V, F = net(np.linspace(1.068, 1.125, 120), np.linspace(-3.30, .62, 64), wall_); V, F = trimmed(V, F, lambda v: np.minimum(v[:, 1] - 1.0695 - .0010 * np.sin(v[:, 0] * 500), 1.1235 + .0010 * np.sin(v[:, 2] * 400) - v[:, 1])); slab("opened-duodenum", V, F, .0014)
    def nipple(name, y, size, at_):
        D = ray(at_); spot = lambda y_, o_=0: c_(y_) + D * (rr(y_) - o_); a, o = spot(y, -.0006), -D; hose(name, [a - o * .0015, a + o * .25 * size, a + o * .62 * size, a + o * .92 * size + [0, -.10 * size, 0], a + o * .70 * size + [0, -.12 * size, 0]], [.60 * size, .56 * size, .43 * size, .26 * size, .13 * size], 46, 26, lambda t, q: .035 * size * np.sin(q * 7) * np.sin(np.pi * np.clip(t, 0, 1)), caps=False)
        up = np.array([0, 1., 0]); sidew = np.cross(D, up); hood = [spot(y + .55 * size, .05 * size) + sidew * s * size * .95 + up * (-.55 * size * abs(s)**2) for s in (-1, -.5, 0, .5, 1)]; hose(name, hood, [.08 * size, .20 * size, .26 * size, .20 * size, .08 * size], 30, 12)
        hose(name, [spot(y - k * size, .05 * size) for k in (.55, 1.1, 1.8, 2.5)], [.22 * size, .17 * size, .13 * size, .05 * size], 26, 10)
    nipple("papilla-major", 1.0950, .0078, -.45); nipple("papilla-minor", 1.1135, .0034, .18)
    take = lambda n, axis, at_, w=.003: (lambda g: g[np.abs(g[:, axis] - at_) < w].mean(0))(source(n).vertices)
    door_ = spot(1.0950, -.0004); bd = take("08:Bile duct", 1, 1.1190); way_ = path([bd + [.0035, .0025, 0], bd, bd + [-.0055, -.0050, -.0060], (bd + door_) / 2 + [.0010, .0005, -.0020], door_ + [.0042, .0032, -.0012], door_], 120)
    hose("bile-duct-end", way_, .0015, 90, 14); rings = lambda t, a: .00010 * np.sin(t * 210 + .8 * np.sin(2 * a)) + .00016 * np.sin(5 * a + 22 * t)
    hose("sphincter", way_[74:], [.0021, .0029, .0034, .0036, .0031], 120, 28, rings, caps=False)
    wd = source("08:Pancreatic duct").vertices; w0 = wd[np.abs(wd[:, 0] + .0410) < .0016].mean(0); way2 = path([w0 + [.0030, .0006, 0], w0, w0 + [-.0015, .0012, -.0070], door_ + [.0052, -.0030, -.0010], door_ + [.0012, -.0006, 0]], 90); hose("pancreatic-duct-end", way2, .0011, 70, 12)
    hose("sphincter", way2[52:], [.0014, .0020, .0023], 60, 20, rings, caps=False); ad = take("08:Accessory pancreatic duct", 0, -.0410, .0018); d2 = spot(1.1135, -.0004, .18); hose("accessory-duct-end", [ad + [.0030, -.0004, 0], ad, (ad + d2) / 2, d2], .0009, 40, 10)

# ================================================================ walls opened in steps: each layer is cut further back than the one under it
def steps_(name_list, surf, out_, span, fibres, deep=.0013, edge=.0011, thick=None, seeds=0):
    """surf(u, w, depth): a point under the skin of the organ. u runs along the steps from 0 to 1, w across."""
    n = len(name_list)
    for j, name in enumerate(name_list):
        a0 = span * (n - 1 - j) / n; U, W = np.linspace(0, 1, 128), np.linspace(0, 1, 78); base_d = deep * j; cutline = lambda u, w: a0 + .018 * np.sin(w * 9 + j * 2 + seeds) + .010 * np.sin(w * 23 + j)
        def f(u, w): h_ = fibres[j](u, w); curl = np.exp(-np.maximum(0, u - cutline(u, w)) / .030) * (0 if j == n - 1 else edge); return surf(u, w, base_d - h_ - curl)
        V, F = net(U, W, f); uu, ww = np.meshgrid(U, W, indexing="ij"); m = np.minimum(uu - cutline(uu, ww), out_(uu, ww)).ravel(); look_ = cKDTree(V); G = lambda v: (lambda d, i: (m[i] / (d + 1e-6)).sum(1) / (1 / (d + 1e-6)).sum(1))(*look_.query(v, k=3)); slab(name, *trimmed(V, F, G), (thick or [.0011] * n)[j])
bag = lambda u, w, k=5: 1.0 - np.abs(2 * u - 1)**k - np.abs(2 * w - 1)**k
fib = lambda a, n, h: lambda u, w: h * (.6 * np.sin(TAU * n * (np.cos(a) * w + np.sin(a) * u) + 1.5 * np.sin(u * 9 + w * 5)) + .4 * np.sin(TAU * n * 1.9 * (np.cos(a) * w + np.sin(a) * u) + 2 * np.sin(u * 14)))
if do("walls"):
    sm = dense(STO, 2); zg = surface_z(sm, *np.meshgrid(np.arange(.0, .106, .001), np.arange(1.11, 1.226, .001), indexing="ij")); ok = ~np.isnan(zg); mx, my = np.meshgrid(np.arange(.0, .106, .001), np.arange(1.11, 1.226, .001), indexing="ij"); zg = gaussian_filter(NearestNDInterpolator(np.stack([mx[ok], my[ok]], 1), zg[ok])(mx, my), 2.); from scipy.interpolate import RegularGridInterpolator as RGI
    Zs = RGI((mx[:, 0], my[0]), zg, bounds_error=False, fill_value=None); O, A_, B_ = np.array([.0900, 1.1960]), np.array([-.0600, -.0400]), np.array([-.0230, .0345])
    def on_stomach(u, w, d): x, y = O[0] + A_[0] * u + B_[0] * (w - .5), O[1] + A_[1] * u + B_[1] * (w - .5); return np.stack([x, y, Zs(np.stack([x, y], -1)) + .0076 - d], -1)
    rugae = lambda u, w: .0011 * np.clip(np.sin(TAU * 4.6 * w + 1.9 * np.sin(u * 11) + .9 * np.sin(u * 27 + w * 7)) + .35 * np.sin(u * 37 + 9 * np.sin(w * 8)), -.3, 1.2)
    vess = lambda u, w: .00045 * np.clip(np.sin(TAU * 3 * w + 3 * np.sin(u * 15)) * 3 - 2, 0, 1)
    steps_(["wall-serosa", "wall-longitudinal", "wall-circular", "wall-oblique", "wall-submucosa", "wall-mucosa"], on_stomach, lambda u, w: bag(u, w) * .12, .80, [lambda u, w: 0 * u, fib(0, 17, .00033), fib(np.pi / 2, 26, .00033), fib(.9, 20, .00033), vess, rugae], .0012)
    ac = np.array([(lambda s: [(s[:, 0].min() + s[:, 0].max()) / 2, y, (s[:, 2].min() + s[:, 2].max()) / 2, np.ptp(s[:, 0]) / 2, np.ptp(s[:, 2]) / 2])((lambda g: g[np.abs(g[:, 1] - y) < .007])(source("08:Ascending colon").vertices)) for y in np.linspace(.992, 1.082, 12)]); ac = gaussian_filter(ac, (1.2, 0))
    def on_colon(u, w, d): y = 1.0735 - .0720 * u; a = np.radians(200 + 155 * (w - .5) * -1 + 70) ; a = np.pi / 2 + (w - .5) * 2.75; c = [np.interp(y, ac[:, 1], ac[:, k]) for k in (0, 2, 3, 4)]; bulge = .0014 * np.abs(np.sin(y * 190)); return np.stack([c[0] + np.cos(a) * (c[2] + .0010 + bulge - d), y, c[1] + np.sin(a) * (c[3] + .0010 + bulge - d)], -1)
    tape = lambda u, w: .0007 * np.exp(-((w - .5) / .055)**4) + fib(0, 30, .00028)(u, w); lace = lambda u, w: .0006 * np.sin(u * 60 + 4 * np.sin(w * 9)) * np.sin(w * 40 + 3 * np.sin(u * 20))
    names = ["colon-serosa", "colon-longitudinal", "colon-circular", "colon-submucosa", "colon-mucosa"]; steps_(names, on_colon, lambda u, w: np.minimum(np.minimum(u - .004, .996 - u), np.minimum(w - .004, .996 - w)), .80, [lambda u, w: 0 * u, tape, fib(np.pi / 2, 40, .00034), vess, lace], .0014, thick=[.0010, .0013, .0015, .0012, .0012])
    def nerves(name, u0, u1, d, cells, knots, size, seed):
        """A net of fine nerves with small ganglia at its knots, lying on a layer."""
        from scipy.spatial import Voronoi
        rg = np.random.default_rng(seed); p = rg.uniform([u0 - .05, -.05], [u1 + .05, 1.05], (cells, 2)); vor = Voronoi(p * [1, .8]); q = vor.vertices / [1, .8]; good = (q[:, 0] > u0) & (q[:, 0] < u1) & (q[:, 1] > .03) & (q[:, 1] < .97)
        for a, b in vor.ridge_vertices:
            if a < 0 or b < 0 or not (good[a] and good[b]): continue
            s = np.linspace(0, 1, 5)[:, None]; l = q[a] * (1 - s) + q[b] * s + rg.normal(size=2) * .012 * np.sin(np.pi * s); P = on_colon(l[:, 0], l[:, 1], d); hose(name, P, size, 8, 6)
        for a in np.where(good)[0][::knots]: P = on_colon(np.array([q[a, 0] - .006, q[a, 0], q[a, 0] + .006]), np.array([q[a, 1]] * 3), d); hose(name, P, [size * 1.1, size * 2.5, size * 1.1], 8, 8)
    nerves("auerbach", .335, .465, .0017, 85, 2, .00034, 3); nerves("meissner", .175, .305, .0031, 110, 3, .00024, 5)

# ================================================================ around the salivary glands: ear canal and floor of the mouth
if do("mouth"):
    hose("ear-canal", [[.0735, 1.5750, -.0030], [.0700, 1.5765, -.0022], [.0630, 1.5795, -.0030], [.0560, 1.5785, -.0008], [.0490, 1.5755, .0002], [.0445, 1.5735, .0002]], [.0078, .0060, .0046, .0042, .0036, .0039], 90, 30, lambda t, a: .00022 * np.sin(3 * a + 11 * t) + .0006 * np.cos(2 * a) * (1 - t), caps=False)
    hose("ear-canal", [[.0452, 1.5737, .0002], [.0446, 1.5736, .0002], [.0436, 1.5734, .0002]], [.0038, .0026, .0003], 12, 30, caps=False)
    for s in (1, -1):
        k_ = np.array([s, 1, 1]); hose("sublingual-caruncle", np.array([[.0026, 1.5142, .0668], [.0027, 1.5162, .0668], [.0029, 1.5177, .0671], [.0031, 1.5186, .0676], [.0031, 1.5181, .0676]]) * k_, [.0026, .0019, .0015, .0009, .0004], 40, 20, lambda t, a: .00010 * np.sin(5 * a + 9 * t), caps=False)
        fold = path(np.array([[.0036, 1.5172, .0660], [.0060, 1.5186, .0636], [.0092, 1.5202, .0600], [.0122, 1.5212, .0555], [.0146, 1.5212, .0505], [.0158, 1.5204, .0455]]) * k_, 90); hose("sublingual-fold", fold, [.0010, .0018, .0023, .0023, .0017, .0008], 120, 18, lambda t, a: 0 * t + .00012 * np.sin(3 * a + 30 * t))

# ================================================================ the last small ones: folds of the spleen, sheets of the pelvis, ileocaecal lips, nerves on the carotid
def curtain(name, A, B, bow=(0, 0, 0), m=12, n=64, wave=.0012, turns=6, thick=.0009):
    """A double sheet hung between two edges, with soft pleats."""
    A, B = path(A, n), path(B, n); t, u = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing="ij"); G = A[:, None] * (1 - u[..., None]) + B[:, None] * u[..., None]; nrm = unit(np.cross(np.gradient(A, axis=0), B - A)); G = G + (nrm[:, None] * (wave * np.sin(TAU * turns * t + 2 * u))[..., None] + np.array(bow)) * np.sin(np.pi * u)[..., None]
    i = np.arange(n * m).reshape(n, m); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); slab(name, G.reshape(-1, 3), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), thick)
if do("last"):
    SP, ST_, DI = dense(source("06:Spleen")), dense(STO), dense(source("04:Diaphragm"), 1); CF = dense(source("08:Descending colon"), 1)
    def skin_at(m, P, lift=0.): d, i = cKDTree(m.vertices).query(np.array(P, float)); return m.vertices[i] + np.asarray(m.vertex_normals)[i] * lift
    ys = np.linspace(1.140, 1.196, 7); near = lambda m, y, z: (lambda v: v[np.argmax(v[:, 0] - 40 * np.abs(v[:, 2] - z)**1.2)])(m.vertices[np.abs(m.vertices[:, 1] - y) < .004]); lead = lambda y: (lambda v: v[np.argmax(v[:, 2])])(SP.vertices[np.abs(SP.vertices[:, 1] - y) < .004])
    curtain("gastrosplenic", gaussian_filter(np.array([near(ST_, y, .052) for y in ys]), (.8, 0)) + [.0006, 0, 0], gaussian_filter(np.array([lead(y) for y in ys]), (.8, 0)) + [.0012, 0, .0004], (.0045, 0, .003), turns=7)
    curtain("pancreaticosplenic", [[.0690, 1.1350, .0050], [.0725, 1.1420, .0062], [.0720, 1.1500, .0052], [.0690, 1.1560, .0010]], skin_at(SP, [[.0700, 1.1300, -.0120], [.0650, 1.1420, -.0140], [.0600, 1.1540, -.0160], [.0570, 1.1660, -.0180]], .0006), (-.0015, 0, .003), turns=5)
    top_ = skin_at(SP, [[.066, 1.196, -.046], [.078, 1.198, -.044], [.090, 1.197, -.040], [.100, 1.190, -.034]], -.0005); curtain("phrenosplenic", top_, skin_at(DI, top_ + np.array([.004, .018, -.010])), (0, 0, -.002), turns=5)
    low_ = skin_at(SP, [[.088, 1.128, .024], [.096, 1.126, .016], [.104, 1.127, .006], [.108, 1.131, -.006]], -.0005); curtain("splenocolic", low_, skin_at(CF, low_ + np.array([-.002, -.020, .002])), (.002, 0, .002), turns=5)
    gx, gy = np.meshgrid(np.arange(-.036, .0361, .0012), np.arange(.866, .978, .0012), indexing="ij"); z = surface_z(source("01:Sacrum"), gx, gy); ok = ~np.isnan(z); z = gaussian_filter(NearestNDInterpolator(np.stack([gx[ok], gy[ok]], 1), z[ok])(gx, gy), 3.); raw = surface_z(source('01:Sacrum'), gx, gy); z = np.fmax(z, np.nan_to_num(raw, nan=-9)); z = gaussian_filter(z, 2.2) + .0022; i = np.arange(gx.size).reshape(gx.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    slab("presacral-fascia", *trimmed(np.stack([gx, gy, z], -1).reshape(-1, 3), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), lambda v: np.minimum(.0150 + .0170 * ramp(v[:, 1], .870, .935) + .0010 * np.sin(v[:, 1] * 210) - np.abs(v[:, 0]), np.minimum(v[:, 1] - .8695 - 9 * v[:, 0]**2, .9690 + .0015 * np.sin(v[:, 0] * 160) - v[:, 1]))), .0008)
    for s in (1, -1):
        k_ = np.array([s, 1, 1.]); curtain("lateral-ligaments", np.array([[.0172, .8470, -.0500], [.0185, .8530, -.0505], [.0185, .8590, -.0505], [.0172, .8650, -.0500]]) * k_, np.array([[.0440, .8490, -.0560], [.0470, .8600, -.0575], [.0475, .8710, -.0570], [.0450, .8810, -.0530]]) * k_, (0, .002, -.002), wave=.0011, turns=4, thick=.0016)
        hose("lateral-ligaments", np.array([[.0172, .8560, -.0492], [.0270, .8585, -.0505], [.0380, .8640, -.0530], [.0470, .8690, -.0555]]) * k_, [.0008, .0011, .0013, .0015], 40, 10)
    v0 = np.array([-.0735, .9665, .0185])
    def lips(a, t): e = ramp(t, 0, 1); y = np.sin(a) * (.0078 * (1 - e) + .0011 * e); zz = np.cos(a) * (.0098 * (1 - e) + .0088 * e); return v0 + np.stack([.0030 - .0100 * t + .0016 * np.abs(np.sin(a)) * t, y + .0004 * np.sin(5 * a) * (1 - e), zz], -1)
    V, F = net(np.linspace(0, TAU, 65), np.linspace(0, 1, 22), lips); slab("ileocaecal-valve", V, F, .0016)
    for s in (1, -1): hose("ileocaecal-valve", v0 + np.array([[-.0062, 0, s * .0086], [-.0070, .0004, s * .0120], [-.0078, .0010, s * .0155], [-.0095, .0018, s * .0185]]), [.0010, .0011, .0009, .0004], 26, 10)
    ca = source("05:External carotid artery.l").vertices; yy = np.linspace(ca[:, 1].min() + .006, ca[:, 1].max() - .004, 12); eca = path(gaussian_filter(np.array([(ca[np.abs(ca[:, 1] - y) < .006].min(0) + ca[np.abs(ca[:, 1] - y) < .006].max(0)) / 2 * [1, 0, 1] + [0, y, 0] for y in yy]), (.8, 0)), 160); T, N, B = frames(eca); t = np.linspace(0, 1, 160)
    for j in range(7): w = (1 if j % 2 else -1) * (9 + 1.3 * j); ph = j * TAU / 7 + .5 * np.sin(t * 19 + j); R = .0030 + .0003 * np.sin(t * 40 + j); hose("external-carotid-plexus", eca + (N * np.cos(ph + w * t)[:, None] + B * np.sin(ph + w * t)[:, None]) * R[:, None], .00030, 190, 6)

write(os.path.join(HERE, "parts", "96 BAMS atlas parts.glb"))
