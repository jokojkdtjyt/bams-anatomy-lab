"""Finer versions of the small parts that first looked like balls, tubes and strips.

Same places, real shapes: lymph nodes are beans joined by lymph vessels, glands are clusters, the anal canal is one
sculpted lining with its columns, valves and sinuses, the peritoneum is a cloth that falls on the organs.
Writes parts/92 BAMS fine parts.glb. models.json points to it with "92:name". Run after changing a shape:
  python make_fine_parts.py <folder of the unzipped models, with the files 90 and 91 inside>
Space: metres, x to the patient's left, y up, z to the front.
"""
import os, re, sys
import numpy as np, trimesh, glob, json, math, struct
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, minimum_spanning_tree
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist

HERE = os.path.dirname(os.path.abspath(__file__))
TEXT = open(os.path.join(HERE, "make_parts.py")).read()
# The helpers and the axis of the rectum are those of make_parts.py, so that both files stay in step.
helpers = TEXT[TEXT.index("FOLDER ="):TEXT.index("def beads(")]
helpers = re.split(r"\n# =+", helpers)[0]
exec(compile(helpers, "make_parts helpers", "exec"))
exec(TEXT[TEXT.index("def along("):TEXT.index("\n", TEXT.index("def along("))])
exec(TEXT[TEXT.index("AX = along("):TEXT.index("def shell(")])
PARTS.clear(); REC = "08:Sigmoid colon"
rng = np.random.default_rng(8)


def pieces(mesh):
    """Centre, radius and long axis of each separate blob."""
    v = np.round(mesh.vertices, 6); _, back = np.unique(v, axis=0, return_inverse=True); back = back.ravel(); f = back[mesh.faces]; n = back.max() + 1
    _, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), directed=False)
    lab = lab[back]; out = []
    for k in np.unique(lab):
        p = mesh.vertices[lab == k]
        if len(p) < 6: continue
        lo, hi = p.min(0), p.max(0); out.append(((lo + hi) / 2, np.sort(hi - lo)[1] / 2))
    return out


def noise(U, k=3., seed=0):
    a = np.random.default_rng(seed).uniform(0, 6.3, 9)
    return (np.sin(k * U[..., 0] * 2.1 + a[0] + 1.3 * np.sin(k * U[..., 1] + a[1])) + np.sin(k * U[..., 1] * 2.3 + a[2] + 1.1 * np.sin(k * U[..., 2] + a[3])) + np.sin(k * U[..., 2] * 1.9 + a[4] + 1.2 * np.sin(k * U[..., 0] + a[5]))) / 3


def nodes(name, mesh, grow=1.):
    """A chain of lymph nodes: beans with a hollow side, joined by thin vessels."""
    P = pieces(mesh); C = np.array([c for c, _ in P]); r = np.array([max(x, .0011) for _, x in P]) * grow
    link = []
    if len(C) > 1:
        d = cdist(C, C); near = np.partition(d + np.eye(len(C)) * 9, 0, 1)[:, 0]; t = minimum_spanning_tree(d).tocoo()
        link = [(i, j) for i, j, x in zip(t.row, t.col, t.data) if x < 3.2 * np.median(near) + .004 and (C[i, 0] * C[j, 0] > 0 or abs(C[i, 0]) + abs(C[j, 0]) < .03)]
    for i, (c, q) in enumerate(zip(C, r)):
        way = [C[b if a == i else a] - c for a, b in link if i in (a, b)]
        u = sum((w if w @ way[0] > 0 else -w) / np.linalg.norm(w) for w in way) if way else rng.normal(size=3)
        u = u + rng.normal(size=3) * .25; u /= np.linalg.norm(u); h = np.cross(u, rng.normal(size=3)); h /= np.linalg.norm(h); w = np.cross(u, h)
        nu, nv = 22, 15; la, lo = np.linspace(-np.pi/2, np.pi/2, nv), np.linspace(0, 2*np.pi, nu, endpoint=False)
        U = np.array([[np.sin(a), np.cos(a)*np.cos(b), np.cos(a)*np.sin(b)] for a in la for b in lo])
        k = 1 + .06 * noise(U, 3, i); L = U * k[:, None] * np.array([1.42, .98, .86]) * q
        L[:, 1] -= .42 * q * np.exp(-((L[:, 0] / q)**2 / .32 + (L[:, 2] / q)**2 / .5)) * (U[:, 1] > 0) * U[:, 1]
        L[:, 1] -= .16 * (L[:, 0]**2) / q
        add(name, c + L @ np.stack([u, h, w]), [(a*nu+b, a*nu+(b+1) % nu, (a+1)*nu+(b+1) % nu, (a+1)*nu+b) for a in range(nv-1) for b in range(nu)])
    for i, j in link:
        a, b = C[i], C[j]; n = np.linalg.norm(b - a); side = np.cross(b - a, rng.normal(size=3)); side /= np.linalg.norm(side); s = rng.uniform(-.13, .13)
        q = min(r[i], r[j]); tube(name, [a, a*.68 + b*.32 + side*n*s, a*.34 + b*.66 - side*n*s*.6, b], [q*.30, q*.17, q*.21, q*.17, q*.30], 16, 6)


def cluster(name, c, size, n=9, out=None):
    """A small gland: grains pressed together, like a bunch of grapes."""
    for k in range(n):
        d = rng.normal(size=3); d /= np.linalg.norm(d); d = d * np.array([1, .75, .75]) * size * rng.uniform(.35, .8)
        q = size * rng.uniform(.34, .55); blob(name, c + d, (q, q * .92, q * .88), None, .05, 7, 6)


def sheet_part(name, O, pick):
    """The faces of a fine grid that belong to one part."""
    n, m = O.shape[:2]; f = [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(n-1) for j in range(m-1) if pick[i, j]]
    if not f: raise SystemExit(name + " is empty")
    used = np.unique(np.array(f)); new = -np.ones(n*m, int); new[used] = np.arange(len(used)); add(name, O.reshape(-1, 3)[used], [tuple(new[list(q)]) for q in f])


def sleeve(name, i, a, inner, outer):
    """A closed cut sleeve from two fields of distance to the wall."""
    I, A = np.broadcast_arrays(i, a); O, Q = spot(I, A, rad(I) + outer), spot(I, A, rad(I) + inner)
    grid(name, O); grid(name, Q[:, ::-1]); grid(name, np.stack([Q[:, 0], O[:, 0]], 1)); grid(name, np.stack([O[:, -1], Q[:, -1]], 1)); grid(name, np.stack([O[0], Q[0]], 0)); grid(name, np.stack([Q[-1], O[-1]], 0))


step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)**2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

# ---------------------------------------------------------------- lymph nodes
GROUPS = {"91": ["nodes-epicolic", "nodes-paracolic", "nodes-intermediate", "nodes-principal", "nodes-central", "pararectal-nodes", "superior-rectal-nodes", "internal-iliac-nodes"],
          "90": ["fan-nodes-wall", "fan-nodes-mid", "fan-nodes-root"],
          "06": ["Pre-aortic nodes", "Lateral aortic nodes", "Coeliac nodes", "Splenic nodes", "Right gastric nodes", "Paratracheal cervical nodes", "Inferior tracheobronchial nodes", "Superior tracheobronchial nodes", "Juxta-oesophageal nodes"]
          + [x + s for s in (".l", ".r") for x in ("Submandibular nodes", "Submental nodes", "Lateral superior jugular node", "Anterior inferior jugular nodes", "Jugulodigastric node", "Retropharyngeal nodes", "Superomedial superficial inguinal nodes", "Superolateral superficial inguinal nodes", "Inferior superficial inguinal nodes", "Intraglandular parotid nodes", "Superficial parotid nodes")]}
for key_, names in GROUPS.items():
    for title in names:
        try: mesh = source(key_ + ":" + title)
        except StopIteration: print("not in the atlas:", title); continue
        nodes(title, mesh)

# ---------------------------------------------------------------- small salivary glands
for title, size in (("minor-glands", .00125),):
    for c, _ in pieces(source("91:" + title)): cluster(title, c + rng.normal(size=3) * .0005, size * rng.uniform(.8, 1.25), 7)

# ---------------------------------------------------------------- rectum, opened: one lining with its folds
n, m = 130, 100; i = np.linspace(0, canal(0), n)[:, None]; deg = np.linspace(-12, 192, m)[None]; a = np.radians(deg)
lift = np.zeros((n, m)); crest = np.zeros((n, m))
for at, side, high in ((26, 0, .0108), (52, 180, .0125), (73, 0, .0105)):
    far = np.abs(deg - side); w = np.cos(np.clip(far / 112, 0, 1) * np.pi / 2)**.8 * step(-far, -112, -60)
    lean = at + 1.5 * (1 - w); prof = np.exp(-np.abs((i - lean) / 1.9)**2.6); lift += high * w * prof; crest = np.maximum(crest, w * prof)
wr = gaussian_filter(rng.normal(size=(n, m)), (9, 1.6), mode="nearest"); wr /= wr.std(); fine = gaussian_filter(rng.normal(size=(n, m)), 1.4, mode="nearest"); fine /= fine.std()
depth = lift + .00032 * wr * (1 - crest) + .00010 * fine
I, A = np.broadcast_arrays(i, a); IN = spot(I, A, rad(I) - depth); OUT = spot(I, A, rad(I) + .0030)
on = (crest[:-1, :-1] + crest[1:, 1:]) / 2 > .22
sheet_part("rectal-folds", IN[:, ::-1], on[:, ::-1]); sheet_part("opened-rectum", IN[:, ::-1], ~on[:, ::-1]); grid("opened-rectum", np.concatenate([OUT[:, ::6], OUT[:, -1:]], 1))
grid("opened-rectum", np.stack([IN[:, 0], OUT[:, 0]], 1)); grid("opened-rectum", np.stack([OUT[:, -1], IN[:, -1]], 1)); grid("opened-rectum", np.stack([OUT[0], IN[0]], 0)); grid("opened-rectum", np.stack([IN[-1], OUT[-1]], 0))

# ---------------------------------------------------------------- anal canal: columns, valves, sinuses, lines, zones
PEC, WHITE = .50, .76; n, m = 190, 250; t = np.linspace(0, 1, n)[:, None]; deg = np.linspace(-10, 190, m)[None]; a = np.radians(deg); i = canal(t)
mid = np.linspace(6, 174, 7); gap = mid[1] - mid[0]; x = (deg - mid[0]) / gap; off = np.abs(x - np.round(x)) * 2            # 0 on a column, 1 between two
inside = (deg > mid[0] - gap / 2) & (deg < mid[-1] + gap / 2)
line_t = PEC - .030 * np.cos(np.clip(off, 0, 1) * np.pi)                                                                        # the toothed line: up at the columns' feet
up = step(t, .06, .24) * (1 - step(t, line_t - .035, line_t + .012)); col = np.exp(-(off / .46)**2.4) * up * inside
pit = np.exp(-((off - 1) / .50)**2) * np.exp(-((t - (line_t - .050)) / .030)**2) * inside
lip = np.exp(-((off - 1) / .62)**4) * np.exp(-((t - (line_t - .004)) / .012)**2) * inside
fine = gaussian_filter(rng.normal(size=(n, m)), (2, 1.1), mode="nearest"); fine /= fine.std()
rays = np.sin(deg / 200 * 2 * np.pi * 13 + .6 * np.sin(t * 9)); skin = step(t, .86, 1.)
depth = .0026 * col - .0016 * pit + .0015 * lip + .00006 * fine - .00045 * np.exp(-((t - WHITE) / .010)**2) + .0006 * rays * skin + .0011 * (1 - step(t, line_t - .01, line_t + .10)) * 0
I, A = np.broadcast_arrays(i, a); IN = spot(I, A, rad(I) - depth); mean = lambda F: (F[:-1, :-1] + F[1:, 1:] + F[:-1, 1:] + F[1:, :-1]) / 4
T, LT = mean(np.broadcast_to(t, (n, m))), mean(np.broadcast_to(line_t, (n, m))); zone = np.full(T.shape, "anal-canal-wall", object)
zone[mean(col) > .34] = "anal-columns"; zone[mean(pit) > .45] = "anal-sinuses"; zone[mean(lip) > .40] = "anal-valves"
zone[T > LT + .010] = "pectinate-line"; zone[T > LT + .034] = "anal-pecten"; zone[T > WHITE - .009] = "white-line"; zone[T > WHITE + .009] = "cutaneous-zone"
for name in ("anal-canal-wall", "anal-columns", "anal-sinuses", "anal-valves", "pectinate-line", "anal-pecten", "white-line", "cutaneous-zone"): sheet_part(name, IN[:, ::-1], (zone == name)[:, ::-1])
for name, k0, k1 in (("anal-canal-wall", 0, PEC), ("anal-pecten", PEC, WHITE), ("cutaneous-zone", WHITE, 1)):
    q = slice(int(k0 * (n - 1)), int(k1 * (n - 1)) + 1); O = spot(I[q], A[q], rad(I[q]) + .0024); J = IN[q]
    grid(name, O[:, ::6] if (O.shape[1] - 1) % 6 == 0 else np.concatenate([O[:, ::6], O[:, -1:]], 1)); grid(name, np.stack([J[:, 0], O[:, 0]], 1)); grid(name, np.stack([O[:, -1], J[:, -1]], 1))
    if k0 == 0: grid(name, np.stack([O[0], J[0]], 0))
    if k1 == 1: grid(name, np.stack([J[-1], O[-1]], 0))


def muscle(name, t0, t1, inner, outer, n=62, m=90, bundles=9, top=.16, a0=-10, a1=190):
    """A ring muscle cut open: round edges and circular fibres."""
    u = np.linspace(0, 1, n)[:, None]; i = canal(t0 + (t1 - t0) * u); a = np.radians(np.linspace(a0, a1, m))[None]
    e = np.sqrt(np.clip(1 - np.abs(2 * u - 1)**(1 / top * .8), .0004, 1)); w = gaussian_filter(rng.normal(size=(n, m)), (1.1, 22), mode="nearest"); w /= w.std()
    f = (np.abs(np.sin(u * np.pi * bundles + .5 * gaussian_filter1d(w, 9, axis=1)))**.6 - .6) * .00075 + .00016 * w
    mid_, h = (inner + outer) / 2, (outer - inner) / 2; sleeve(name, i, a, mid_ - h * e, mid_ + h * e + f * e)


muscle("internal-sphincter", -.06, .80, .0028, .0060, bundles=12, top=.10)
muscle("es-deep", -.02, .31, .0072, .0142, bundles=6); muscle("es-superficial", .335, .675, .0072, .0136, bundles=6); muscle("es-subcutaneous", .83, 1.02, .0030, .0112, bundles=4, n=44)
# the sling: a flat striped band, from the pubis, behind the canal, and back
P = [(.0110, .8330, .0180), (.0150, .8320, -.0050), (.0172, .8340, -.0300), (.0160, .8358, -.0480), (.0092, .8362, -.0640), (0, .8362, -.0685)]; P = P + [(-x_, y, z) for x_, y, z in P[-2::-1]]
C = line(P, 110); Tn = np.gradient(C, axis=0); Tn /= np.linalg.norm(Tn, axis=1)[:, None]; Y = np.tile([0., 1, 0], (110, 1)); Y -= Tn * (Y * Tn).sum(1)[:, None]; Y /= np.linalg.norm(Y, axis=1)[:, None]; X = np.cross(Tn, Y); th = np.linspace(0, 2*np.pi, 44, endpoint=False)
end_ = np.minimum(1, np.minimum(np.arange(110), np.arange(110)[::-1]) / 14)[:, None] * .45 + .55; w = gaussian_filter(rng.normal(size=(110, 44)), (26, .9), mode=("nearest", "wrap")); w /= w.std()
V = C[:, None] + (Y[:, None] * (np.cos(th)[None, :, None] * .0062) + X[:, None] * (np.sin(th)[None, :, None] * .0026)) * (end_ * (1 + .09 * w))[..., None]
add("puborectalis", V.reshape(-1, 3), [(p*44+q, p*44+(q+1) % 44, (p+1)*44+(q+1) % 44, (p+1)*44+q) for p in range(109) for q in range(44)]); [add("puborectalis", V[k], [tuple(range(44))[::d]]) for k, d in ((0, -1), (-1, 1))]

# ---------------------------------------------------------------- the fat beside the anal canal
from skimage.measure import marching_cubes
h = .0013; gx, gy, gz = np.arange(.008, .050, h), np.arange(.790, .852, h), np.arange(-.078, -.002, h); G = np.stack(np.meshgrid(gx, gy, gz, indexing="ij"), -1)
ceil = .8500 - .62 * np.clip(.046 - G[..., 0], 0, 1) - .10 * np.abs(G[..., 2] + .042); floor_ = .7985 + .16 * (G[..., 0] - .010) * 0 + .0016 * np.cos(G[..., 0] * 190)
tree = cKDTree(AX[int(canal(-.2)):]); near, at = tree.query(G.reshape(-1, 3)); near = near.reshape(G.shape[:3])
inner_ = near - .0245
body = np.minimum.reduce([ceil - G[..., 1], G[..., 1] - floor_, inner_, .0470 - G[..., 0], G[..., 2] + .0735, -.008 - G[..., 2]])
seeds = np.stack([rng.uniform(.008, .050, 420), rng.uniform(.79, .852, 420), rng.uniform(-.078, -.002, 420)], 1); d2, _ = cKDTree(seeds).query(G.reshape(-1, 3), k=2); cell = (d2[:, 1] - d2[:, 0]).reshape(G.shape[:3])
field = gaussian_filter(np.clip(body, -.004, .004), 1.6) - .0009 * np.exp(-(cell / .0011)**2)
V, F, _, _ = marching_cubes(np.pad(field, 1, constant_values=-.004), 0); V = (V - 1) * h + [gx[0], gy[0], gz[0]]
fat = trimesh.Trimesh(V, F); fat = max(fat.split(only_watertight=False), key=lambda q: len(q.faces)); trimesh.smoothing.filter_taubin(fat, iterations=8)
add("ischioanal-fat", fat.vertices, [tuple(q[::-1]) for q in fat.faces]); add("ischioanal-fat", fat.vertices * [-1, 1, 1], [tuple(q) for q in fat.faces])
for s in (1, -1):
    k = np.array([s, 1, 1.]); tube("pudendal-canal", [np.array(p) * k for p in ((.0480, .8340, -.0560), (.0482, .8260, -.0500), (.0440, .8175, -.0390), (.0360, .8125, -.0240))], .0026, 40, 14, flat=.6)
sy = np.array([0, .8130, -.0350]); g_ = np.stack(np.meshgrid(*[np.linspace(-.009, .009, 30)]*3, indexing="ij"), -1); R = np.linalg.norm(g_ / [.0052, .0062, .0050], axis=-1); V, F, _, _ = marching_cubes(1 - R + .14 * noise(g_ / .005, 2.2, 4), 0); add("perineal-body", V * (.018 / 29) - .009 + sy, [tuple(q[::-1]) for q in F])

# ---------------------------------------------------------------- around the auditory tube
tubes = source("07:Auditory tube.l"); end = tubes.vertices[np.argsort(tubes.vertices[:, 0])[:8]].mean(0)
for s in (1, -1):
    k = np.array([s, 1, 1.]); q = np.linspace(-.72*np.pi, .78*np.pi, 15); P_ = np.stack([q*0 - .0006, .0050*np.cos(q) - .0015 - .0030*(np.abs(q) > 2.0), .0038*np.sin(q)], 1)
    tube("torus", (end + P_) * k, [.0006, .0015, .0021, .0024, .0021, .0014, .0005], 50, 14, flat=.8)
    tube("pharyngeal-recess", [(end + np.array(p_)) * k for p_ in ((.0016, .0075, -.0070), (.0022, .0030, -.0092), (.0022, -.0040, -.0095), (.0012, -.0115, -.0075))], [.0005, .0021, .0026, .0020, .0005], 40, 14, flat=.45)
nu, nv = 46, 28; la, lo = np.linspace(-np.pi/2, np.pi/2, nv), np.linspace(0, 2*np.pi, nu, endpoint=False); U = np.array([[np.cos(x_)*np.cos(b), np.sin(x_), np.cos(x_)*np.sin(b)] for x_ in la for b in lo]); ax = np.array([(1, 0, 0), (0, .894, -.447), (0, .447, .894)])
add("pharyngeal-tonsil", np.array([0, 1.5870, .0150]) + (U * (1 + .10 * np.abs(np.sin(U[:, 0] * 9)) + .05 * noise(U, 6, 1))[:, None] * [.0082, .0030, .0064]) @ ax, [(p*nu+q, (p+1)*nu+q, (p+1)*nu+(q+1) % nu, p*nu+(q+1) % nu) for p in range(nv-1) for q in range(nu)])

# ---------------------------------------------------------------- the fascia behind the colon: a soft leaf, not a strip
old = source("91:toldt"); cut_ = old.vertices[:, 0] > 0
for side_ in (cut_, ~cut_):
    p_ = old.vertices[side_]; y0, y1, x0, x1 = p_[:, 1].min(), p_[:, 1].max(), p_[:, 0].min(), p_[:, 0].max(); t_ = cKDTree(p_[:, :2]); u_, v_ = np.linspace(-1, 1, 20), np.linspace(-1, 1, 50); wide = np.clip(1 - np.abs(v_)**3, 0, 1)**.5 * .5 + .02
    Q = np.stack([np.stack([(x0 + x1) / 2 + u_ * (x1 - x0) * w_, np.full(20, (y0 + y1) / 2 + q_ * (y1 - y0) / 2)], 1) for q_, w_ in zip(v_, wide)]); d_, j_ = t_.query(Q.reshape(-1, 2), k=6); z_ = (p_[j_, 2] / (d_ + .001)).sum(1) / (1 / (d_ + .001)).sum(1)
    grid("toldt", np.concatenate([Q, gaussian_filter(z_.reshape(50, 20), 2, mode="nearest")[..., None]], 2))

# ---------------------------------------------------------------- female organs
def pear(name, path, width, deep, n=70, m=56, rough=.02, seed=3):
    C = along(path, n); T, N, B = frames_(C); q = np.linspace(0, 1, n); w = np.interp(q, *width); d = np.interp(q, *deep); w, d = gaussian_filter1d(w, 2.2, mode="nearest"), gaussian_filter1d(d, 2.2, mode="nearest"); th = np.linspace(0, 2*np.pi, m, endpoint=False)
    U = np.stack([np.broadcast_to(np.cos(th), (n, m)), np.broadcast_to(np.sin(th), (n, m)), np.broadcast_to(q[:, None] * 3, (n, m))], -1); k = 1 + rough * noise(U, 2.5, seed)
    V = C[:, None] + ((w[:, None] * np.cos(th)[None])[..., None] * N[:, None] + (d[:, None] * np.sin(th)[None])[..., None] * B[:, None]) * k[..., None]
    add(name, V.reshape(-1, 3), [(i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j) for i in range(n-1) for j in range(m)]); add(name, V[0], [tuple(range(m))[::-1]]); add(name, V[-1], [tuple(range(m))])


def frames_(C, a0=(1., 0, 0)):
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.array(a0) - T * (T @ np.array(a0))[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]; return T, N, np.cross(T, N)


pear("uterus", [(0, .8862, .0262), (0, .8885, .0100), (0, .8790, -.0070), (0, .8660, -.0172), (0, .8560, -.0210)], ([0, .03, .09, .2, .34, .52, .68, .8, .95, 1], [.002, .0095, .0160, .0208, .0205, .0145, .0100, .0102, .0100, .0062]), ([0, .03, .09, .2, .34, .52, .68, .8, .95, 1], [.002, .0070, .0110, .0132, .0128, .0100, .0084, .0090, .0092, .0058]))
pear("vagina", [(0, .8625, -.0232), (0, .8470, -.0203), (0, .8300, -.0152), (0, .8130, -.0080)], ([0, .06, .2, .6, .9, 1], [.0060, .0118, .0138, .0130, .0112, .0100]), ([0, .06, .2, .6, .9, 1], [.0050, .0078, .0062, .0042, .0040, .0038]), rough=.05, seed=5)
pear("female-bladder", [(0, .8490, -.0035), (0, .8500, .0100), (0, .8505, .0260), (0, .8520, .0430)], ([0, .06, .2, .45, .75, .93, 1], [.004, .0165, .0245, .0278, .0225, .0110, .002]), ([0, .06, .2, .45, .75, .93, 1], [.003, .0095, .0138, .0155, .0130, .0065, .0015]), rough=.03, seed=9)
TUBE = np.array([(.0165, .8880, .0135), (.0240, .8912, .0105), (.0330, .8925, .0040), (.0415, .8900, -.0030), (.0452, .8840, -.0110), (.0425, .8790, -.0155)])
for s in (1, -1):
    k = np.array([s, 1, 1.]); tube("uterine-tubes", TUBE * k, [.0014, .0013, .0017, .0026, .0034, .0042], 60, 16); e, d = TUBE[-1], TUBE[-1] - TUBE[-2]; d /= np.linalg.norm(d); u = np.cross(d, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
    for q in np.linspace(0, 2*np.pi, 11, endpoint=False):
        o = np.cos(q) * u + np.sin(q) * v; tube("uterine-tubes", [(e + o * .0034 - d * .001) * k, (e + o * .0048 + d * .0028) * k, (e + o * (.0062 + .0012 * np.sin(q * 3)) + d * (.0058 + .0014 * np.cos(q * 2))) * k], [.0011, .0009, .0004], 10, 6)
    nu, nv = 34, 22; la, lo = np.linspace(-np.pi/2, np.pi/2, nv), np.linspace(0, 2*np.pi, nu, endpoint=False); U = np.array([[np.sin(x_), np.cos(x_)*np.cos(b), np.cos(x_)*np.sin(b)] for x_ in la for b in lo]); L = U * (1 + .05 * noise(U, 4.5, 2) + .03 * noise(U, 9, 3))[:, None] * [.0092, .0060, .0050]; ax = np.array([(.86, .45, -.2), (-.45, .88, .1), (.2, 0, .97)])
    add("ovaries", (np.array([.0335, .8800, -.0108]) + L @ ax) * k, [(p*nu+q, p*nu+(q+1) % nu, (p+1)*nu+(q+1) % nu, (p+1)*nu+q)[::s] for p in range(nv-1) for q in range(nu)])


def cloth(name, things, x0, x1, path, lift=.0011, nx=40, ns=110, sag=5., grow=.0, side_up=.010):
    """The peritoneum: a sheet laid on the organs along the line `path` (its course on the midline), then pushed out of them and relaxed."""
    F = along(path, ns); X = np.linspace(x0, x1, nx); S = np.stack([np.stack([np.full(ns, x_), F[:, 1] + side_up * (abs(x_) / .05)**2.2, F[:, 2]], 1) for x_ in X], 0)
    T = np.gradient(F, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = np.stack([T[:, 0]*0, -T[:, 2], T[:, 1]], 1); up *= np.sign((up * [0, .8, .6]).sum(1))[:, None]; up = gaussian_filter1d(up, 5, axis=0, mode="nearest"); up /= np.linalg.norm(up, axis=1)[:, None]
    tests = []
    for q in things:
        pts, tri = trimesh.sample.sample_surface(q, 60000, seed=1); tests.append((cKDTree(pts), pts, q.face_normals[tri]))
    for _ in range(4):
        push = np.zeros((nx, ns))
        for near_, pts, out_ in tests:
            d, at_ = near_.query(S.reshape(-1, 3)); d = (d * -np.sign(((S.reshape(-1, 3) - pts[at_]) * out_[at_]).sum(1))).reshape(nx, ns); push = np.maximum(push, np.where(d > -lift, d + lift, 0))
        push = gaussian_filter(push, 1.0, mode="nearest"); S = S + up[None] * push[..., None]; S = np.stack([gaussian_filter(S[..., c], (1.4, 1.4), mode="nearest") for c in range(3)], -1); S[:, :, 0] = X[:, None] + (S[:, :, 0] - X[:, None]) * .5
    thick = .0007; grid(name, S + up[None] * thick / 2, True); grid(name, S - up[None] * thick / 2); A_, B_ = S + up[None] * thick / 2, S - up[None] * thick / 2
    for j in (0, -1): grid(name, np.stack([A_[j], B_[j]], 0), j == 0)
    return S


body_ = lambda *names: [trimesh.Trimesh(np.vstack([v for v, _ in PARTS[q]]), np.vstack([np.array([(f[0], f[k], f[k+1]) for f in fs for k in range(1, len(f)-1)]) + sum(len(v) for v, _ in PARTS[q][:z]) for z, (_, fs) in enumerate(PARTS[q])]), process=True) for q in names]
blad = source("08:Urinary bladder")
M = cloth("pelvic-peritoneum", [blad, rectum_ := source(REC)], -.0015, .0500, [(0, .9080, .0610), (0, .8940, .0500), (0, .8860, .0300), (0, .8820, .0080), (0, .8760, -.0140), (0, .8680, -.0270), (0, .8635, -.0335), (0, .8690, -.0365), (0, .8820, -.0325), (0, .9000, -.0270), (0, .9260, -.0220)])
W = cloth("female-peritoneum", body_("uterus", "female-bladder") + [rectum_], -.0015, .0500, [(0, .9080, .0610), (0, .8820, .0520), (0, .8690, .0360), (0, .8660, .0180), (0, .8660, .0040), (0, .8740, .0120), (0, .8800, .0260), (0, .8890, .0360), (0, .9000, .0250), (0, .9020, .0080), (0, .8910, -.0100), (0, .8740, -.0255), (0, .8600, -.0320), (0, .8680, -.0370), (0, .8840, -.0320), (0, .9260, -.0220)], ns=140)
# the broad ligament: two leaves that hang from the tube to the floor, on each side of the uterus
for s in (1, -1):
    k = np.array([s, 1, 1.]); top = line(TUBE[:5], 50); foot = line([(.0125, .8600, -.0150), (.0220, .8560, -.0165), (.0330, .8560, -.0170), (.0430, .8585, -.0165), (.0500, .8640, -.0150)], 50); v = np.linspace(0, 1, 26)[None, :, None]
    G_ = top[:, None] * (1 - v) + foot[:, None] * v; G_[..., 2] += .0030 * np.sin(np.pi * v[..., 0]) * np.sin(np.linspace(0, 9, 50))[:, None] * .35; d = np.array([0, .35, .93])
    for o, fl in ((.0006, False), (-.0006, True)): grid("broad-ligament", (G_ + d * o) * k, fl ^ (s < 0))


if __name__ == "__main__":
    for name in list(PARTS):
        V = np.vstack([v for v, _ in PARTS[name]])
        if not np.isfinite(V).all(): raise SystemExit("Not finite: " + name)
    exec(TEXT[TEXT.index("def write(path):"):TEXT.index("\nwrite(os.path")])
    write(os.path.join(HERE, "parts", "92 BAMS fine parts.glb"))
