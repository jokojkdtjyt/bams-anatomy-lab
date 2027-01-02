"""BAMS's own parts: small structures that Z-Anatomy does not have, each one fixed on the organs it touches.

Writes parts/91 BAMS parts.glb, which is kept in the repository and used by make_lesson_models.py like any source file.
Needs numpy, scipy, networkx, rtree, shapely and trimesh. Run only after changing a part:
  python make_parts.py <folder of the unzipped models>
Space: metres, x to the patient's left, y up, z to the front. Shapes and exact paths are simplified.
"""
import glob, json, math, os, struct, sys
import numpy as np
import trimesh
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter, median_filter

FOLDER = sys.argv[1]
rng = np.random.default_rng(3)
FILES, PARTS = {}, {}
TYPES = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}


def source(name):
    """One shape of a source file, in body space."""
    key, title = name.split(":", 1)
    if key not in FILES:
        raw = open(next(p for p in glob.glob(os.path.join(FOLDER, "**", key + "*.glb"), recursive=True)), "rb").read()
        n = struct.unpack("<I", raw[12:16])[0]
        FILES[key] = json.loads(raw[20:20 + n]), raw[28 + n:]
    doc, blob = FILES[key]
    parent = {c: i for i, x in enumerate(doc["nodes"]) for c in x.get("children", [])}
    i = next(i for i, x in enumerate(doc["nodes"]) if x.get("name") == title and "mesh" in x)
    mesh, m = doc["nodes"][i]["mesh"], np.eye(4)
    while i is not None:
        node = doc["nodes"][i]
        if "matrix" in node: own = np.array(node["matrix"]).reshape(4, 4).T
        else:
            own = np.eye(4); x, y, z, w = node.get("rotation", [0, 0, 0, 1])
            own[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * np.array(node.get("scale", [1, 1, 1]))
            own[:3, 3] = node.get("translation", [0, 0, 0])
        m = own @ m; i = parent.get(i)
    def read(a, width):
        a = doc["accessors"][a]; v = doc["bufferViews"][a["bufferView"]]; t = np.dtype(TYPES[a["componentType"]]); at = v.get("byteOffset", 0) + a.get("byteOffset", 0); step = v.get("byteStride", t.itemsize * width)
        return np.ndarray((a["count"], width), t, blob, at, (step, t.itemsize)).copy()
    V, F, n = [], [], 0
    for p in doc["meshes"][mesh]["primitives"]:
        v = read(p["attributes"]["POSITION"], 3).astype(float); V.append(v @ m[:3, :3].T + m[:3, 3]); F.append(read(p["indices"], 1).reshape(-1, 3).astype(int) + n); n += len(v)
    out = trimesh.Trimesh(np.vstack(V), np.vstack(F), process=False); out.merge_vertices(merge_norm=True, merge_tex=True)
    return out


def add(name, V, F): PARTS.setdefault(name, []).append((np.asarray(V, float), [tuple(map(int, f)) for f in F]))
def both(name, make):
    """The same part on both sides of the body."""
    for s in (1, -1): make(np.array([s, 1, 1.]))
def line(P, n=24):
    P = np.array(P, float)
    if len(P) == 2: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
    return np.array(splev(np.linspace(0, 1, n), splprep(P.T, s=0, k=min(3, len(P) - 1))[0])).T
def tube(name, P, r, n=24, k=8, r2=None, flat=1.0):
    C = line(P, n); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    a = np.cross(T[0], [.3, .2, 1.]); N = [a / np.linalg.norm(a)]
    for t in T[1:]: a = N[-1] - t * (N[-1] @ t); N.append(a / np.linalg.norm(a))
    N = np.array(N); B = np.cross(T, N); th = np.linspace(0, 2 * np.pi, k, endpoint=False); R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r) if np.ndim(r) else np.linspace(r, r if r2 is None else r2, n)
    V = (C[:, None] + (np.cos(th)[None, :, None] * N[:, None] + flat * np.sin(th)[None, :, None] * B[:, None]) * R[:, None, None]).reshape(-1, 3)
    F = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(n-1) for j in range(k)]
    V = np.vstack([V, C[:1], C[-1:]]); F += [(n*k, (j+1) % k, j) for j in range(k)] + [(n*k+1, (n-1)*k+j, (n-1)*k+(j+1) % k) for j in range(k)]
    add(name, V, F)
def ring(name, c, axis, r, w, squash=1.0, up=(0, 1, 0), arc=2*np.pi, start=0.):
    axis = np.array(axis, float); axis /= np.linalg.norm(axis); u = np.array(up, float); u -= axis * (u @ axis); u /= np.linalg.norm(u); v = np.cross(axis, u); th = np.linspace(start, start + arc, 33)
    tube(name, np.array(c) + r * (np.cos(th)[:, None] * u + squash * np.sin(th)[:, None] * v), w, 40, 7)
def blob(name, c, r, axes=None, bump=0., nu=20, nv=13, shape=None):
    A = np.eye(3) if axes is None else np.array(axes, float); A = A / np.linalg.norm(A, axis=1)[:, None]
    la, lo = np.linspace(-np.pi/2, np.pi/2, nv), np.linspace(0, 2*np.pi, nu, endpoint=False)
    U = np.array([[np.cos(a)*np.cos(b), np.sin(a), np.cos(a)*np.sin(b)] for a in la for b in lo]); k = 1 + bump * np.sin(7*U[:, 0:1]) * np.sin(6*U[:, 1:2]+1) * np.sin(7*U[:, 2:3]+2)
    L = U * k * np.array(r)
    if shape is not None: L = shape(U, L)
    add(name, np.array(c) + L @ A, [(i*nu+j, (i+1)*nu+j, (i+1)*nu+(j+1) % nu, i*nu+(j+1) % nu) for i in range(nv-1) for j in range(nu)])
def grid(name, G, flip=False):
    n, m = G.shape[:2]; F = [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(n-1) for j in range(m-1)]
    add(name, G.reshape(-1, 3), [f[::-1] for f in F] if flip else F)
def ribbon(name, A, B, n=30, m=6, bow=(0, 0, 0)):
    A, B = line(A, n), line(B, n); t = np.linspace(0, 1, m)[None, :, None]
    grid(name, A[:, None] * (1-t) + B[:, None] * t + np.array(bow) * np.sin(np.pi * t))
def onto(mesh, P, off=0.):
    q, _, f = trimesh.proximity.closest_point(mesh, np.atleast_2d(np.array(P, float))); return q + mesh.face_normals[f] * off
def shoot(mesh, O, D, last=False):
    """Where rays touch a mesh. nan when they miss."""
    O, D = np.atleast_2d(O).astype(float), np.atleast_2d(D).astype(float); D = D / np.linalg.norm(D, axis=1)[:, None]
    p, i, f = mesh.ray.intersects_location(O, D, multiple_hits=True); out = np.full(O.shape, np.nan); best = np.full(len(O), -np.inf if last else np.inf)
    for q, a in zip(p, i):
        d = (q - O[a]) @ D[a]
        if (d > best[a]) if last else (d < best[a]): best[a] = d; out[a] = q
    return out
def fill(G, s=1.5):
    """Closes the misses of a grid and smooths it."""
    bad = np.isnan(G[..., 0]); ii, jj = np.where(~bad)
    for i, j in zip(*np.where(bad)):
        k = np.argmin((ii-i)**2 + (jj-j)**2); G[i, j] = G[ii[k], jj[k]]
    return np.stack([gaussian_filter(G[..., c], s, mode="nearest") for c in range(3)], -1)
def join(*names): return trimesh.util.concatenate([source(n) for n in names])


# ================================================================ abdomen
stomach, pancreas, duodenum, spleen, diaphragm, liver = (source(n) for n in ("08:Stomach", "08:Pancreas", "08:Duodenum", "06:Spleen", "04:Diaphragm", "08:Liver"))
spine = join(*[f"01:Vertebra {v}" for v in ("L3", "L2", "L1", "T12", "T11", "T10", "T9", "T8", "T7", "T6", "T5", "T4", "T3", "T2", "T1", "C7")])
def front_of_spine(x, y, off): return np.array([x, y, shoot(spine, [x, y, .2], [0, 0, -1])[0, 2] + off])

# kidneys: around the source's own renal vessels
def kidney(c, s):
    a, b, d = .054, .029, .019
    axis = np.array([-.20*s, 1, .10]); med = np.array([-s*.80, 0, .55]); med -= axis * (med @ axis) / (axis @ axis); back = np.cross(axis, med)
    def shape(U, L):
        L = L.copy(); hit = np.clip(U[:, 0], 0, 1)**2 * np.exp(-(U[:, 1]/.42)**2); L[:, 0] -= .017 * hit; L[:, 0] -= .004 * U[:, 1]**2 * -1; return L
    blob("kidneys", c, (b, a, d), (med, axis, back), nu=30, nv=22, shape=shape)
kidney((.060, 1.111, -.021), 1); kidney((-.054, 1.096, -.013), -1)

# liver: ligaments
mid = np.array([.004, 1.200, .030]); fi = np.radians(np.linspace(-22, 78, 26))
D = np.stack([fi*0, np.sin(fi), np.cos(fi)], 1); A = shoot(liver, np.tile(mid, (26, 1)), D, True); A = A[~np.isnan(A[:, 0])]; D = D[-len(A):]
grid("falciform", np.stack([A + D * h for h in np.linspace(-.001, .011, 5)], 1))
navel = np.array([0, 1.018, .108]); notch = A[0]  # the umbilicus of the source's own skin
cord = line([notch + [0, .004, -.012], notch + [0, -.004, -.001], notch + (navel - notch) * .5 + [0, 0, -.004], navel], 26); tube("round-ligament", cord, .0021, 30)
wall = line([A[4] + D[4]*.011, A[2] + D[2]*.012, notch + (navel - notch) * .5 + [0, .004, .006], navel + [0, .002, 0]], 26); ribbon("falciform", cord, wall, 26, 6)
def leaf(name, xs, up, h=.0075):
    O = np.stack([xs, np.full(len(xs), 1.207), np.full(len(xs), .018)], 1); e = np.radians(up); D = np.stack([e*0, np.sin(e), -np.cos(e)], 1); P = shoot(liver, O, D, True); ok = ~np.isnan(P[:, 0]); P, D = P[ok], D[ok]
    P = np.stack([gaussian_filter(P[:, c], 1.2, mode="nearest") for c in range(3)], 1); P = onto(liver, P); grid(name, np.stack([P + D * t for t in np.linspace(-.0015, h, 4)], 1)); return P, D
x = np.linspace(-.016, -.088, 24); t = np.linspace(0, 1, 24)
up, _ = leaf("coronary", x, 72 - 34*t**1.6); low, _ = leaf("coronary", np.linspace(-.026, -.088, 24), 12 + 26*t**1.5)
leaf("triangular", np.linspace(-.088, -.101, 8), np.full(8, 38.), .011); leaf("triangular", np.linspace(.018, .078, 22), np.linspace(70, 62, 22), .009)

# liver: ducts and arterial branches
tube("cystic-duct", [(-.0400, 1.1590, .0415), (-.0330, 1.1610, .0405), (-.0265, 1.1590, .0395), (-.0200, 1.1570, .0393), (-.0160, 1.1520, .0392)], .0021, 26)
tube("common-hepatic-duct", [(-.0155, 1.1500, .0392), (-.0150, 1.1580, .0395), (-.0140, 1.1680, .0392), (-.0135, 1.1780, .0385)], .0026, 20)
tube("hepatic-ducts", [(-.0135, 1.1775, .0385), (-.0200, 1.1840, .0390), (-.0300, 1.1890, .0400), (-.0420, 1.1920, .0410)], .0021, 18, r2=.0013); tube("hepatic-ducts", [(-.0135, 1.1775, .0385), (-.0080, 1.1840, .0405), (.0010, 1.1890, .0440), (.0100, 1.1920, .0490)], .0021, 18, r2=.0013)
tube("hepatic-branches", [(-.0330, 1.1610, .0640), (-.0250, 1.1690, .0560), (-.0170, 1.1780, .0500), (-.0060, 1.1860, .0500), (.0080, 1.1910, .0560)], .0017, 22, r2=.0010); tube("hepatic-branches", [(-.0330, 1.1610, .0640), (-.0320, 1.1710, .0560), (-.0360, 1.1810, .0480), (-.0460, 1.1880, .0450)], .0017, 20, r2=.0010)
tube("splenomesenteric-trunk", [(.0270, 1.1470, .0262), (.0180, 1.1470, .0315), (.0100, 1.1470, .0350), (.0030, 1.1475, .0345), (-.0020, 1.1480, .0325)], .0044, 20, 12)

# stomach: missing arteries of the two circles, attachments, wall
mids = onto(stomach, [(-.013, 1.147, .061), (-.004, 1.145, .062), (.006, 1.150, .060), (.014, 1.160, .058), (.019, 1.170, .057)], .0016)
tube("right-gastric-artery", np.vstack([[(-.0215, 1.1470, .0605)], mids, [(.0210, 1.1755, .0560)]]), .0013, 34, r2=.0010)
tube("left-go-artery", [(.0935, 1.1560, -.0055), (.0880, 1.1580, .0040), (.0790, 1.1530, .0110), (.0690, 1.1455, .0160), (.0610, 1.1385, .0235)], .0014, 28, r2=.0011)
hilum = [(.0935, 1.1580, -.0060), (.0950, 1.1600, -.0060), (.0950, 1.1620, -.0050), (.0940, 1.1640, -.0040), (.0920, 1.1650, -.0040)]
for h, e in zip(hilum, onto(stomach, [(.108, 1.166, .012), (.108, 1.178, .008), (.104, 1.190, .002), (.098, 1.202, -.004), (.088, 1.212, -.010)], .0008)):
    tube("short-gastric-arteries", [h, (np.array(h) + e)/2 + [.003, .003, -.002], e, onto(stomach, e + [-.007, .003, .010], .0008)[0]], .0010, 18, 6, r2=.0005)
ys = np.linspace(1.140, 1.200, 9); a = onto(stomach, np.stack([ys*0+.112, ys, np.linspace(.030, -.004, 9)], 1), .0004); ribbon("gastrosplenic", a, onto(spleen, a + [.004, 0, -.004], .0002), 30, 6, (0, 0, .002))
xs = np.linspace(.035, .088, 9); a = onto(stomach, np.stack([xs, xs*0+1.245, np.linspace(.020, -.012, 9)], 1), .0002); b = onto(diaphragm, a + [0, .006, -.006]); d = b - a; L = np.linalg.norm(d, axis=1)[:, None]; ribbon("gastrophrenic", a, a + d * np.minimum(1, .022/np.maximum(L, 1e-6)), 30, 5)
gullet = source("08:Oesophagus")
# anterior vagal trunk: down the front of the oesophagus, then along the lesser curvature to the antrum
V0 = onto(gullet, [(.012, 1.325, -.012), (.007, 1.290, -.006), (.004, 1.255, .012), (.008, 1.225, .022), (.014, 1.206, .034)], .0011)
V1 = onto(stomach, [(.024, 1.190, .070), (.025, 1.178, .080), (.023, 1.166, .082), (.018, 1.155, .084), (.009, 1.145, .086), (.000, 1.139, .086)], .0010)
tube("left-vagus-below", np.vstack([[(.0095, 1.3500, -.0310)], V0]), .0013, 34); tube("left-vagus-below", np.vstack([V0[-1:], V1]), .0012, 34, r2=.0008)
for k, e in ((1, (.044, 1.186, .090)), (2, (.044, 1.172, .092)), (3, (.036, 1.157, .092)), (4, (.026, 1.142, .092)), (5, (-.008, 1.146, .086)), (5, (-.008, 1.136, .086)), (5, (-.002, 1.128, .086))):
    tube("left-vagus-below", np.vstack([V1[k:k+1], onto(stomach, [V1[k]*.5 + np.array(e)*.5 + [0, 0, .01], e], .0009)]), .0008, 14, 6, r2=.0004)
tube("left-vagus-below", np.vstack([V0[-1:], [(.0050, 1.2010, .0440), (-.0060, 1.1920, .0460), (-.0125, 1.1800, .0430)]]), .0008, 20, 6, r2=.0005)
# the wall as a staircase: each layer is cut a little shorter than the one under it
gx, gy = np.meshgrid(np.linspace(.040, .088, 49), np.linspace(1.180, 1.208, 37), indexing="ij"); G = shoot(stomach, np.stack([gx, gy, gx*0+.2], -1).reshape(-1, 3), np.tile([0, 0, -1.], (gx.size, 1))).reshape(49, 37, 3); G = fill(G, 1.5)
n = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); n /= np.linalg.norm(n, axis=-1)[..., None]; n *= np.sign(n[..., 2:3])
for k, (name, wave) in enumerate([("wall-mucosa", lambda x, y: .0005*np.sin(x*1500+2*np.sin(y*260))), ("wall-submucosa", lambda x, y: x*0), ("wall-oblique", lambda x, y: .0003*np.sin((x+y)*2600)), ("wall-circular", lambda x, y: .0003*np.sin((x*.35+y*.05)*7000)), ("wall-longitudinal", lambda x, y: .0003*np.sin((y-x*.2)*3600)), ("wall-serosa", lambda x, y: x*0)]):
    g = G[k*8:] + n[k*8:] * (.0012 + .0013*k + wave(gx[k*8:], gy[k*8:]))[..., None]; e = G[k*8:] + n[k*8:] * (.0001 + .0013*k - .0004)
    g = np.concatenate([e[:, :1], g, e[:, -1:]], 1); e2 = np.concatenate([e[:, :1], e, e[:, -1:]], 1); grid(name, np.concatenate([e2[:1], g, e2[-1:]], 0))

# duodenum and pancreas
for c, s, ax in (((-.0505, 1.0975, .0362), .0028, (1, .2, .2)), ((-.0500, 1.1135, .0255), .0020, (1, 0, .2))): blob("papilla-major" if s > .0025 else "papilla-minor", c, (s*1.25, s*1.1, s), (ax, (-ax[1], 1, 0), (0, 0, 1)))
ring("sphincter", (-.0420, 1.1085, .0388), (.55, .85, .1), .0036, .0011); ring("sphincter", (-.0440, 1.1060, .0385), (.55, .85, .15), .0037, .0011); ring("sphincter", (-.0460, 1.1035, .0380), (.5, .85, .3), .0038, .0011)
tube("posterior-arcade", np.vstack([[(-.0240, 1.1450, .0560), (-.0290, 1.1440, .0400)], onto(pancreas, [(-.036, 1.134, .000), (-.043, 1.120, -.002), (-.041, 1.104, .000), (-.030, 1.090, .006), (-.018, 1.086, .016)], .0014), [(-.0085, 1.0950, .0330), (-.0040, 1.1065, .0420)]]), .0012, 44)
both_ = trimesh.util.concatenate([duodenum, pancreas]); m = np.array([(-.0615, 1.103), (-.052, 1.104), (-.042, 1.105), (-.030, 1.106), (-.018, 1.108), (-.006, 1.112), (.008, 1.117), (.024, 1.122), (.042, 1.130), (.060, 1.138)])
m = shoot(both_, np.c_[m, m[:, 0]*0 + .2], np.tile([0, 0, -1.], (len(m), 1))); m = m[~np.isnan(m[:, 0])]; m[:, 2] = gaussian_filter(m[:, 2], .8, mode="nearest") + .0030; tube("mesocolon-root", m, .0017, 50)

# small intestine: roads of lymph and nerves
cis = [front_of_spine(-.002, y, .0040) for y in (1.080, 1.092, 1.106, 1.120, 1.132)]
cis = np.array(cis); cis[:, 2] = np.polyval(np.polyfit(cis[:, 1], cis[:, 2], 1), cis[:, 1]) + .001
tube("cisterna-chyli", cis, [.0012, .0026, .0040, .0044, .0036, .0024, .0016], 34, 12, flat=.8)
coeliac = np.array([.0095, 1.1470, .0230])
for s in (-1, 1): blob("coeliac-plexus", coeliac + [s*.0115, -.001, -.004], (.0052, .0075, .0022), ((1, .3*s, .4*s), (-.3*s, 1, 0), (0, 0, 1)), .12, 16, 11)
for k in range(7):
    a = k*2*np.pi/7; tube("coeliac-plexus", [coeliac + [-.0115, -.001, -.004], coeliac + [-.005*np.cos(a)-.002, .007*np.sin(a), .006+.003*np.cos(a)], coeliac + [.005, .006*np.sin(a+1), .006], coeliac + [.0115, -.001, -.004]], .00055, 18, 5)
C = line([(.0085, 1.1420, .0240), (.0072, 1.1300, .0215), (.0028, 1.1215, .0281), (-.0022, 1.1082, .0355), (-.0052, 1.0967, .0432), (-.0070, 1.0846, .0500), (-.0072, 1.0710, .0525), (-.0085, 1.0560, .0510)], 60)
T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T, [1, 0, 0]); N /= np.linalg.norm(N, axis=1)[:, None]; M = np.cross(T, N)
blob("mesenteric-plexus", C[6] + [.0055, .0010, -.0020], (.0030, .0052, .0018), None, .10, 14, 9); blob("mesenteric-plexus", C[6] + [-.0055, .0010, -.0020], (.0030, .0052, .0018), None, .10, 14, 9)
for k in range(5):
    for s in (1, -1):
        a = s*np.linspace(0, 7, 60) + k*2*np.pi/5; tube("mesenteric-plexus", C + (np.cos(a)[:, None]*N + np.sin(a)[:, None]*M)*.0040, .00050, 60, 4)

# ================================================================ chest
duct = [cis[4]] + [front_of_spine(x, y, .0028) for x, y in ((-.001, 1.155), (.000, 1.180), (.001, 1.215), (.001, 1.250), (.000, 1.285), (.001, 1.315), (.004, 1.340), (.008, 1.362), (.0115, 1.385), (.0140, 1.405))] + [(.0175, 1.4240, .0020), (.0225, 1.4290, .0100), (.0262, 1.4230, .0170), (.0265, 1.4140, .0205)]
tube("thoracic-duct", duct, .0015, 90)
tube("recurrent-nerves", [(.0185, 1.3850, .0020), (.0195, 1.3640, .0100), (.0170, 1.3530, .0060), (.0120, 1.3530, -.0040), (.0085, 1.3640, -.0120), (.0080, 1.3900, -.0085), (.0080, 1.4250, -.0020), (.0085, 1.4500, .0020), (.0100, 1.4640, .0050)], .0011, 56)
tube("recurrent-nerves", [(-.0225, 1.4320, .0060), (-.0245, 1.4120, .0085), (-.0225, 1.4055, .0010), (-.0165, 1.4090, -.0060), (-.0105, 1.4230, -.0050), (-.0085, 1.4450, .0005), (-.0100, 1.4640, .0050)], .0011, 44)
# left: two, straight from the aorta. right: one, from the third right posterior intercostal artery
tube("bronchial-arteries", [(.0190, 1.3785, -.0370), (.0050, 1.3780, -.0268), (-.0090, 1.3788, -.0262), (-.0151, 1.3784, -.0301)], .0012, 22)
for P in ([(.0165, 1.3480, -.0310), (.0150, 1.3500, -.0235), (.0220, 1.3440, -.0215), (.0330, 1.3320, -.0255), (.0430, 1.3230, -.0230)], [(.0165, 1.3260, -.0300), (.0190, 1.3270, -.0250), (.0290, 1.3230, -.0265), (.0400, 1.3150, -.0230)], [(-.0140, 1.3785, -.0290), (-.0165, 1.3700, -.0262), (-.0155, 1.3600, -.0245), (-.0205, 1.3500, -.0260)]): tube("bronchial-arteries", P, .0012, 26, r2=.0008)
low = onto(gullet, [(.016, 1.206, .024), (.010, 1.222, .020), (.007, 1.242, .010)], .0009)
tube("left-gastric-vein", np.vstack([[(-.0055, 1.1560, .0330), (.0040, 1.1590, .0400), (.0110, 1.1670, .0440), (.0185, 1.1760, .0500)], onto(stomach, [(.018, 1.190, .044)], .0014), low]), .0017, 44, r2=.0009)
for e in ((.018, 1.224, .008), (-.004, 1.224, .008)): tube("left-gastric-vein", np.vstack([low[:1], onto(gullet, [e, np.array(e) + [0, .020, -.008]], .0009)]), .0009, 18, 6, r2=.0005)

# ================================================================ throat and mouth
tongue = source("08:Tongue"); bone = source("01:Temporal bone.l"); v = bone.vertices; low = v[(v[:, 0] < .045) & (v[:, 2] > -.02)]; styloid = low[np.argmin(low[:, 1])]
print("styloid tip", styloid.round(4))
def sides(s):
    f = lambda *P: [np.array(p) * s for p in P]
    tube("styloglossus", f(styloid, (.0255, 1.5400, .0190), (.0185, 1.5270, .0320), (.0155, 1.5200, .0450), (.0125, 1.5180, .0600)), .0026, 28, 8, r2=.0015, flat=.6)
    tube("palatoglossus", f((.0080, 1.5500, .0300), (.0160, 1.5470, .0320), (.0190, 1.5380, .0350), (.0175, 1.5280, .0385), (.0140, 1.5220, .0420)), .0022, 26, 8, flat=.6)
    tube("chondroglossus", f((.0075, 1.5060, .0290), (.0080, 1.5120, .0320), (.0075, 1.5190, .0370)), .0018, 14, 8, r2=.0024, flat=.5)
    tube("lingual-artery", f((.0325, 1.5000, .0020), (.0290, 1.5070, .0100), (.0205, 1.5040, .0220), (.0120, 1.5050, .0330), (.0055, 1.5080, .0420), (.0045, 1.5130, .0540), (.0040, 1.5190, .0680)), .0012, 40, r2=.0007)
    blob("palatine-tonsils", np.array([.0205, 1.5365, .0255])*s, (.0040, .0095, .0062), None, .10)
    tube("superior-thyroid-artery", f((.0310, 1.4900, .0010), (.0325, 1.4935, .0085), (.0305, 1.4880, .0150), (.0245, 1.4820, .0165), (.0200, 1.4760, .0190), (.0160, 1.4680, .0230)), .0012, 30, r2=.0008)
    tube("ascending-palatine", f((.0355, 1.5215, .0070), (.0320, 1.5290, .0110), (.0290, 1.5400, .0150), (.0235, 1.5510, .0200), (.0140, 1.5530, .0260)), .0010, 26, r2=.0007)
    tube("pterygopalatine", f((.0290, 1.5750, .0440), (.0235, 1.5800, .0370), (.0160, 1.5850, .0290), (.0080, 1.5870, .0200)), .0011, 22, r2=.0007)
    ring("choanae", np.array([.0072, 1.5670, .0270])*s, (0, 0, 1), .0110, .0009, .50)
both("", sides)
tubes = source("07:Auditory tube.l"); end = tubes.vertices[np.argsort(tubes.vertices[:, 0])[:8]].mean(0); print("tube opening", end.round(4))
for s in (np.array([1, 1, 1.]), np.array([-1, 1, 1.])):
    ring("torus", (end + [-.0005, -.002, 0])*s, (1, 0, 0), .0048, .0017, .75, arc=1.45*np.pi, start=-.75*np.pi); blob("pharyngeal-recess", (end + [.0010, -.002, -.0085])*s, (.0016, .0070, .0030))
blob("pharyngeal-tonsil", (0, 1.5870, .0150), (.0085, .0030, .0065), ((1, 0, 0), (0, 1, -.5), (0, .5, 1)), .16, 26, 13)
# third molars: the second molar, one step further back
for side in "lr":
    for jaw in ("Upper", "Lower"):
        a, b = source(f"01:{jaw} first molar tooth.{side}"), source(f"01:{jaw} second molar tooth.{side}"); ca, cb = a.vertices.mean(0), b.vertices.mean(0); add("third-molars", (b.vertices - cb)*.92 + cb + (cb - ca)*.95 + [0, .001 if jaw == "Upper" else .002, 0], b.faces)
# the muscles inside the tongue: three directions of fibres
for x in np.linspace(-.009, .009, 7):
    P = shoot(tongue, [(x, 1.6, z) for z in np.linspace(.034, .070, 7)], np.tile([0, -1., 0], (7, 1))); P = P[~np.isnan(P[:, 0])]
    if len(P) > 3: tube("tongue-intrinsic", P - [0, .0022, 0], .0007, 20, 5)
for z in np.linspace(.038, .066, 7):
    P = shoot(tongue, [(x, 1.6, z) for x in (-.010, -.005, 0, .005, .010)], np.tile([0, -1., 0], (5, 1))); P = P[~np.isnan(P[:, 0])]
    if len(P) > 3:
        tube("tongue-intrinsic", P - [0, .0050, 0], .0007, 14, 5)
        for p in P[1:-1]: tube("tongue-intrinsic", [p - [0, .0030, 0], p - [0, .0130, 0]], .0006, 4, 5)

# ================================================================ abdominal wall
rectus = join("04:Rectus abdominis muscle.l", "04:Rectus abdominis muscle.r"); inner = join("04:Transversus abdominis muscle.l", "04:Transversus abdominis muscle.r", "04:Rectus abdominis muscle.l", "04:Rectus abdominis muscle.r", "04:Linea alba")
print("rectus", rectus.bounds.round(3).tolist())
ARCUATE = .955  # between the umbilicus (1.018) and the pubis (.850), about a third to half of the way
def sheet(name, y0, y1, side, off, arch=0.):
    ys = np.linspace(y0, y1, 60); xs = np.linspace(-1, 1, 41); half = np.interp(ys, [.85, .90, 1.0, 1.1, 1.24], [.022, .042, .062, .070, .074])
    X = xs[None]*half[:, None]; Y = np.repeat(ys[:, None], 41, 1); Y = Y + arch*(1-xs[None]**2)*((y1-Y)/(y1-y0))**4; P = shoot(rectus, np.stack([X, Y, X*0 + (.3 if side > 0 else -.1)], -1).reshape(-1, 3), np.tile([0, 0, -1. if side > 0 else 1.], (X.size, 1))).reshape(60, 41, 3); P = fill(P, 2.); P[..., 0], P[..., 1] = X, Y; P[..., 2] += off; grid(name, P, side < 0)
sheet("sheath-front", .860, 1.235, 1, .0022); sheet("sheath-back", ARCUATE, 1.235, -1, -.0016, .016)
th = np.radians(np.linspace(-112, 112, 81)); ys = np.linspace(.885, 1.215, 56); TH, Y = np.meshgrid(th, ys, indexing="ij"); D = np.stack([np.sin(TH), TH*0, np.cos(TH)], -1); O = np.stack([TH*0, Y, TH*0 + .005], -1)
W = shoot(inner, O.reshape(-1, 3), D.reshape(-1, 3)).reshape(81, 56, 3); R = np.linalg.norm(np.where(np.isnan(W), 0, W - O), axis=-1); W[R < .045] = np.nan; W = fill(W, 2.2); r = np.linalg.norm((W - O)[..., [0, 2]], axis=-1); r = gaussian_filter(r, 1.5, mode="nearest")
grid("transversalis-fascia", O + D * (r - .0022)[..., None]); grid("peritoneum", O + D * (r - .0062)[..., None])
def groin(s):
    f = lambda *P: [np.array(p) * s for p in P]
    a, b = np.array([.0655, .9050, .0480]), np.array([.0300, .8570, .0580]); tube("inguinal-canal", f(a, a*.65+b*.35+[.002, .001, .002], a*.3+b*.7+[.002, 0, .002], b), .0068, 24, 14, flat=.75)
    ring("deep-ring", a*s, (b-a)*s, .0074, .0012, .8); ring("superficial-ring", b*s, (b-a)*s, .0074, .0012, .8)
    tube("superficial-circumflex", f((.0545, .8640, .0440), (.0600, .8630, .0540), (.0720, .8720, .0600), (.0880, .8900, .0620), (.1040, .9110, .0620), (.1190, .9350, .0610)), .0011, 34, r2=.0007)
both("", groin)


# ================================================================ large bowel
ASC, TRA, DES, REC = "08:Ascending colon", "08:Transverse colon", "08:Descending colon", "08:Sigmoid colon"
colon = join(ASC, TRA, DES)
def beads(name, P, r, bump=.08):
    for i, p in enumerate(P): k = 1 + .18*math.sin(i*2.1); blob(name, p, (r*k, r*.8*k, r*.75*k), None, bump, 12, 8)
def along(P, n): L = line(P, 200); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; t = np.linspace(0, s[-1], n); return np.stack([np.interp(t, s, L[:, i]) for i in range(3)], 1)
def frames(C, a0=(1., 0, 0)):
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; a = np.array(a0); a = a - T[0]*(a @ T[0]); N = [a/np.linalg.norm(a)]
    for t in T[1:]: a = N[-1] - t*(N[-1] @ t); N.append(a/np.linalg.norm(a))
    N = np.array(N); return T, N, np.cross(T, N)
# the sigmoid loop: from the medial border of the left psoas to S3, with haustra and two bands only
SIG = along([(.0640, .9330, .0100), (.0520, .9190, .0200), (.0330, .9090, .0300), (.0090, .9110, .0370), (-.0130, .9250, .0380), (-.0240, .9430, .0300), (-.0180, .9560, .0150), (-.0020, .9580, -.0030), (.0070, .9450, -.0170), (.0070, .9290, -.0290), (.0040, .9130, -.0400)], 150)
ST, SN, SB = frames(SIG); s = np.linspace(0, 1, 150); th = np.linspace(0, 2*np.pi, 20, endpoint=False); size = np.interp(s, [0, .1, .9, 1], [.0195, .0155, .0140, .0150])
wave = 1 - .13*(1 - np.abs(np.sin(s*np.pi*17))**.6)
V = SIG[:, None] + (size*wave)[:, None, None]*(np.cos(th)[None, :, None]*SN[:, None] + np.sin(th)[None, :, None]*SB[:, None])
V = np.concatenate([V, V[:, :1]], 1); grid("sigmoid", V)
for a in (0, np.pi): tube("sigmoid-bands", SIG + (size*wave*1.0 + .0002)[:, None]*(np.cos(a)*SN + np.sin(a)*SB), .0016, 150, 6)
sigmoid = trimesh.Trimesh(*[np.vstack([v for v, _ in PARTS["sigmoid"]]), [t for _, F in PARTS["sigmoid"] for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]], process=False)
bowel = trimesh.util.concatenate([colon, sigmoid])
# omental appendages, along the bands
bands = join("08:Omental taenia", "08:Free taenia").vertices
for k, p in enumerate(bands[rng.choice(len(bands), 70, replace=False)]):
    if p[0] < .062 and p[0] > -.03 and p[1] < 1.0: continue
    c = onto(colon, p, .0028)[0]; blob("omental-appendages", c + [0, -.0015, 0], (.0021, .0042, .0019), None, .15, 9, 7)
for i in range(8, 145, 11): blob("omental-appendages", SIG[i] + SN[i]*(size[i] + .0022) + [0, -.0015, 0], (.0021, .0040, .0019), None, .15, 9, 7)
# marginal artery (paracolic arcades) and its straight vessels
MARG = along([(-.0570, .9600, .0200), (-.0600, .9850, .0170), (-.0595, 1.0200, .0160), (-.0600, 1.0550, .0170), (-.0590, 1.0830, .0200), (-.0540, 1.1060, .0230), (-.0400, 1.1140, .0320), (-.0150, 1.1120, .0420), (.0150, 1.1090, .0430), (.0380, 1.1130, .0340), (.0560, 1.1180, .0180), (.0650, 1.1050, .0100), (.0640, 1.0800, .0080), (.0660, 1.0500, .0050), (.0680, 1.0200, .0030), (.0670, .9900, .0050), (.0600, .9640, .0070), (.0470, .9450, .0090), (.0250, .9370, .0140), (.0030, .9420, .0200), (-.0090, .9520, .0200), (-.0050, .9590, .0150), (.0010, .9500, .0020), (-.0010, .9360, -.0140)], 160)
tube("marginal-artery", MARG, .0011, 160, 7)
for i in range(3, 158, 4):
    e = onto(bowel, MARG[i], .0002)[0]; d = e - MARG[i]
    if np.linalg.norm(d) < .001: continue
    f = onto(bowel, e + d*.6 + [0, 0, .010], .0004)[0]; g = onto(bowel, e + d*.6 - [0, 0, .010], .0004)[0]; m = MARG[i]*.35 + e*.65
    tube("straight-vessels", [MARG[i], m, (e+f)/2 + [0, 0, .001], f], .0006, 12, 5, r2=.0003); tube("straight-vessels", [m, (e+g)/2 - [0, 0, .001], g], .0005, 10, 5, r2=.0003)
tube("riolan", [(-.0065, 1.0960, .0480), (.0080, 1.1010, .0440), (.0260, 1.1050, .0360), (.0420, 1.1020, .0260), (.0500, 1.0920, .0200)], .0015, 34)
# end of the ileum, its valve and the opening of the appendix
tube("terminal-ileum", [(-.0290, .9620, .0290), (-.0420, .9590, .0290), (-.0540, .9620, .0260), (-.0660, .9660, .0210), (-.0720, .9665, .0190)], .0072, 34, 14, r2=.0060)
v0 = np.array([-.0740, .9665, .0185])
for sgn in (1, -1): tube("ileocaecal-valve", [v0 + [.004, 0, .0085], v0 + [-.0015, .0022*sgn, .0050], v0 + [-.0030, .0026*sgn, 0], v0 + [-.0015, .0022*sgn, -.0050], v0 + [.004, 0, -.0085]], .0017, 26, 8)
ring("appendix-orifice", (-.0800, .9535, .0165), (1, .1, -.2), .0030, .0008)
base = np.array([-.0775, .9500, .0160])
for P in ([(-.0850, .9570, -.0120), (-.0880, .9750, -.0190), (-.0860, 1.0000, -.0190)], [(-.0800, .9320, .0060), (-.0880, .9150, .0080), (-.1000, .9150, .0140)], [(-.0600, .9400, .0340), (-.0680, .9560, .0480), (-.0720, .9800, .0480)], [(-.0600, .9560, .0060), (-.0450, .9750, .0060), (-.0330, .9930, .0120)], [(-.0950, .9380, .0100), (-.1120, .9420, .0100), (-.1190, .9620, .0110)]): tube("appendix-positions", [base] + P, .0026, 30, 8)
# landmarks on the skin
def on_skin(x, y): return np.array([x, y, .110 - .046*(abs(x)/.118)**2])
asis = {s: np.array([s*.118, .945]) for s in (1, -1)}; um = np.array([0, 1.018])
for a, b in ((asis[-1], um), (asis[-1], asis[1])): tube("skin-lines", [on_skin(*(a*(1-t) + b*t)) + [0, 0, .002] for t in np.linspace(0, 1, 13)], .0008, 60, 6)
blob("mcburney", on_skin(*(asis[-1]*2/3 + um/3)) + [0, 0, .002], (.0050, .0050, .0028)); blob("lanz", on_skin(*(asis[-1]*2/3 + asis[1]/3)) + [0, 0, .002], (.0050, .0050, .0028))
for p in (asis[-1], asis[1], um): blob("skin-lines", on_skin(*p) + [0, 0, .001], (.0030, .0030, .0020))
# attachments
for side, xa, xb, y0, y1 in ((-1, -.060, -.106, .935, 1.085), (1, .064, .106, .965, 1.090)):
    ys = np.linspace(y0, y1, 26); G = np.stack([np.stack([shoot(colon, [x, y, -.2], [0, 0, 1])[0] for x in np.linspace(xa, xb, 9)]) for y in ys]); G = fill(G, 1.4); G[..., 0] = np.linspace(xa, xb, 9)[None]; G[..., 1] = ys[:, None]; G[..., 2] = gaussian_filter(G[..., 2], 3, mode="nearest") - .0050; grid("toldt", G)
ROOT = np.array([(.0400, .9330, -.0020), (.0355, .9540, .0050), (.0310, .9790, .0130), (.0240, .9680, .0080), (.0130, .9480, -.0060), (.0050, .9280, -.0330)]); tube("sigmoid-root", ROOT, .0013, 50)
edge = SIG[8:142] - 0*SIG[8:142]; edge = np.array([onto(sigmoid, p, 0)[0] for p in along(np.vstack([SIG[8:142:10]*1 + (np.array([.012, .950, .012]) - SIG[8:142:10])*.28]), 40)]); rt = along(ROOT, 40)
ribbon("sigmoid-mesocolon", rt, edge, 40, 8)
a = [(.098, 1.096, .012), (.104, 1.094, .002), (.108, 1.092, -.010)]; wall = onto(diaphragm, [(.118, 1.094, .014), (.122, 1.092, .000), (.120, 1.090, -.014)]); ribbon("phrenicocolic", a, wall, 14, 5, (0, -.003, 0))
a = [(-.096, 1.104, .024), (-.099, 1.100, .012), (-.100, 1.096, .002)]; wall = onto(diaphragm, [(-.118, 1.102, .026), (-.121, 1.098, .012), (-.120, 1.094, .000)]); ribbon("phrenicocolic", a, wall, 14, 5, (0, -.003, 0))
gut = join("08:Ascending colon", "08:Transverse colon", "08:Descending colon")
# the five groups of nodes
beads("nodes-epicolic", [onto(bowel, MARG[i] + [0, 0, .012], .0008)[0] for i in range(4, 157, 9)], .0019)
beads("nodes-paracolic", MARG[6:156:9] + [0, 0, .0022], .0022)
trunks = {"icol": [(-.0075, 1.0550, .0510), (-.0230, 1.0250, .0400), (-.0420, .9950, .0290)], "rcol": [(-.0095, 1.0650, .0520), (-.0330, 1.0610, .0420), (-.0560, 1.0660, .0240)], "mcol": [(-.0080, 1.0950, .0490), (-.0250, 1.1040, .0450), (-.0480, 1.1110, .0320)], "lcol": [(.0170, 1.0480, .0370), (.0350, 1.0560, .0290), (.0500, 1.0650, .0190)], "sig": [(.0190, 1.0300, .0370), (.0330, 1.0050, .0290), (.0500, .9800, .0180)]}
for P in trunks.values(): L = along(P, 9); beads("nodes-principal", L[1:3] + [0, .0024, .0020], .0024); beads("nodes-intermediate", L[4:8:2] + [0, .0024, .0015], .0024)
beads("nodes-central", [(.0050, 1.1290, .0330), (-.0010, 1.1220, .0390), (.0060, 1.1180, .0350), (.0020, 1.0600, .0400), (.0130, 1.0620, .0370), (.0110, 1.0530, .0430)], .0030)
# intermesenteric plexus, between the roots of the two mesenteric arteries
C = line([(.0085, 1.1250, .0290), (.0080, 1.1000, .0330), (.0075, 1.0800, .0360), (.0085, 1.0620, .0370), (.0150, 1.0480, .0390), (.0180, 1.0300, .0375)], 50); T, N, B = frames(C)
for k in range(5):
    for sg in (1, -1): a = sg*np.linspace(0, 6, 50) + k*2*np.pi/5; tube("intermesenteric-plexus", C + (np.cos(a)[:, None]*N*1.5 + np.sin(a)[:, None]*B*.6)*.0045, .0005, 50, 4)
blob("inferior-mesenteric-ganglion", (.0125, 1.0600, .0400), (.0034, .0040, .0018), None, .1, 14, 9)
for P in ([(.0110, 1.0500, .0420), (.0330, 1.0580, .0320), (.0560, 1.0680, .0150)], [(.0170, 1.0350, .0400), (.0350, 1.0050, .0310), (.0560, .9750, .0150)], [(-.0050, 1.0750, .0540), (-.0330, 1.0640, .0440), (-.0580, 1.0700, .0230)], [(-.0050, 1.0550, .0530), (-.0250, 1.0240, .0420), (-.0560, .9800, .0230)]): tube("colic-nerves", P, .0007, 30, 5)

# ================================================================ rectum and anal canal
sacrum = join("01:Sacrum", "01:Coccyx"); rectum = source(REC)
AX = along([(.0030, .9180, -.0400), (.0070, .9020, -.0460), (.0075, .8860, -.0490), (.0010, .8720, -.0540), (-.0055, .8600, -.0535), (-.0035, .8480, -.0510), (0, .8380, -.0475), (0, .8280, -.0480), (0, .8180, -.0510), (0, .8090, -.0555), (0, .8010, -.0600)], 121)
AT = np.gradient(AX, axis=0); AT /= np.linalg.norm(AT, axis=1)[:, None]; LAT = np.tile([1., 0, 0], (121, 1)); LAT -= AT*(LAT*AT).sum(1)[:, None]; LAT /= np.linalg.norm(LAT, axis=1)[:, None]; BACK = np.cross(AT, LAT); BACK *= np.sign(-BACK[:, 2:3])
arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(AX, axis=0), axis=1))]; ARJ = arc[-1] - .040; canal = lambda t: np.interp(ARJ + t*.040, arc, np.arange(121))
RAD = np.interp(np.arange(121), [0, 20, 45, 62, 74, canal(0), canal(.25), canal(.6), canal(1)], [.0135, .0165, .0190, .0200, .0170, .0125, .0092, .0082, .0092])
def spot(i, a, r):
    i = np.asarray(i, float); g = lambda A: np.stack([np.interp(i, np.arange(121), A[:, k]) for k in range(3)], -1)
    return g(AX) + (np.cos(a)[..., None]*g(LAT) + np.sin(a)[..., None]*g(BACK))*np.asarray(r)[..., None]
rad = lambda i: np.interp(i, np.arange(121), RAD)
def shell(name, i0, i1, inner, outer, a0=-12, a1=192, n=40, m=41, wob=0.):
    """A cut sleeve around the canal, open in front."""
    i = np.linspace(i0, i1, n)[:, None]; a = np.radians(np.linspace(a0, a1, m))[None]; I, A = np.broadcast_arrays(i, a); u = np.linspace(0, 1, n)[:, None]; b = 1 - .9*np.abs(2*u - 1)**6 if wob else 1
    mid = (inner + outer)/2; r1 = rad(I) + mid + (outer - mid)*b; r0 = rad(I) + mid - (mid - inner)*b; O, Q = spot(I, A, r1), spot(I, A, r0)
    grid(name, O); grid(name, Q[:, ::-1]); grid(name, np.stack([Q[:, 0], O[:, 0]], 1)); grid(name, np.stack([O[:, -1], Q[:, -1]], 1)); grid(name, np.stack([O[0], Q[0]], 0)); grid(name, np.stack([Q[-1], O[-1]], 0))
shell("opened-rectum", 0, canal(0), 0, .0028, n=70)
# transverse folds: upper and lower from the left, middle from the right
for at_, side in ((26, 0), (52, 180), (73, 0)):
    a = np.radians(np.linspace(side - 12 if side == 0 else side + 12, 118 if side == 0 else 62, 26)); w = np.sin(np.linspace(.35, np.pi, 26))**.7
    for d, flip in ((-.8, 0), (.8, 1)):
        G = np.stack([spot(np.full(26, at_ + d*2*(1-t)), a, rad(at_) + .0002 - .0125*w*t) for t in np.linspace(0, 1, 6)], 1); grid("rectal-folds", G, bool(flip))
PEC = .50; WHITE = .76
shell("anal-canal-wall", canal(0), canal(PEC), .0004, .0022, n=24)
ang = np.radians(np.linspace(4, 176, 6))
for a in ang:
    i = np.linspace(canal(.10), canal(PEC - .02), 16); tube("anal-columns", spot(i, np.full(16, a), rad(i) - .0002), [.0005, .0011, .0015, .0016, .0014], 20, 8)
for a, b in zip(ang[:-1], ang[1:]):
    t = np.linspace(0, 1, 9); i = canal(PEC) + 3.2*(np.sin(np.pi*t))*1.0 - 1.6; tube("anal-valves", spot(i, a + (b-a)*t, rad(i) - .0010), .0008, 16, 7); m = (a+b)/2; blob("anal-sinuses", spot(np.array(canal(PEC) - 1.6), np.array(m), rad(canal(PEC)) + .0004), (.0012, .0016, .0012))
t = np.linspace(0, 1, 90); A = np.radians(-10 + 200*t); i = canal(PEC) + .8 + 1.5*np.abs(np.sin(np.radians(-10 + 200*t - 4)*180/34.4*np.pi/180*np.pi)); tube("pectinate-line", spot(i, A, rad(i) - .0016), .0011, 120, 7)
shell("anal-pecten", canal(PEC) + 2.0, canal(WHITE), .0004, .0022, n=16); shell("cutaneous-zone", canal(WHITE), 120, .0004, .0022, n=14)
i = np.full(60, canal(WHITE)); tube("white-line", spot(i, np.radians(np.linspace(-11, 191, 60)), rad(i) - .0001), .0008, 60, 7)
shell("internal-sphincter", canal(-.06), canal(.80), .0026, .0056, n=30, wob=1)
shell("es-deep", canal(-.02), canal(.30), .0070, .0132, n=16, wob=1); shell("es-superficial", canal(.33), canal(.66), .0070, .0128, n=16, wob=1); shell("es-subcutaneous", canal(.84), canal(1.02), .0024, .0105, n=14, wob=1)
P = [(.0110, .8330, .0180), (.0150, .8320, -.0050), (.0165, .8340, -.0300), (.0150, .8360, -.0480), (.0085, .8365, -.0620), (0, .8365, -.0660)]; P = P + [(-x, y, z) for x, y, z in P[-2::-1]]; tube("puborectalis", P, .0040, 70, 10, flat=.55)
tube("anococcygeal-ligament", [(0, .8395, -.0820), (0, .8300, -.0760), (0, .8180, -.0690)], .0030, 16, 10, r2=.0022, flat=.6)
blob("perineal-body", (0, .8130, -.0350), (.0050, .0060, .0048), None, .05)
# upper third: peritoneum; the pouch; the fascia in front
def pelvic(name, front, xs=(-.040, .040), w=17):
    F = along(front, 46); X = np.linspace(*xs, w); G = np.stack([np.stack([np.full(46, x), F[:, 1] + .018*(x/.04)**2*np.exp(-((F[:, 1]-F[:, 1].min())/.02)**2), F[:, 2]], 1) for x in X], 1); grid(name, G)
pelvic("pelvic-peritoneum", [(0, .9060, .0600), (0, .8900, .0480), (0, .8850, .0250), (0, .8840, .0000), (0, .8790, -.0220), (0, .8690, -.0310), (0, .8640, -.0345), (0, .8720, -.0350), (0, .8860, -.0290), (0, .9040, -.0260), (0, .9260, -.0220)])
ribbon("rectoprostatic-fascia", [(-.016, .8640, -.0345), (0, .8630, -.0345), (.016, .8640, -.0345)], [(-.011, .8220, -.0335), (0, .8200, -.0335), (.011, .8220, -.0335)], 14, 12, (0, 0, .0006))
shell("rectal-fascia", 46, canal(-.12), .0070, .0078, -20, 200, n=26)
# vessels
back = lambda x, y, off: shoot(rectum, [x, y, -.2], [0, 0, 1])[0] - [0, 0, off]
sra = [(.0060, .9760, .0150), (.0045, .9560, .0040), (.0035, .9400, -.0200), (.0030, .9260, -.0480), back(.003, .912, .003)]
tube("superior-rectal-artery", sra, .0017, 40)
for s_, x in ((1, 1), (-1, -1)):
    P = [np.array(sra[-1])] + [onto(rectum, spot(np.array(i, float), np.array(np.radians(90 - s_*g)), rad(i) + .004), .0014)[0] for i, g in ((18, 22), (34, 42), (50, 55), (66, 62), (80, 66))]
    tube("rectal-artery-branches", P, .0013, 40, r2=.0008)
    for i, g in ((58, 30), (58, 88), (70, 40), (70, 92)): tube("rectal-artery-branches", [P[3], onto(rectum, spot(np.array(i, float), np.array(np.radians(90 - s_*g)), rad(i) + .004), .0010)[0]], .0007, 10, 6, r2=.0004)
def pelvis(s_):
    f = lambda *P: [np.array(p)*s_ for p in P]; m = np.array([s_[0], 1, 1.]); hit = lambda y, z: onto(rectum, np.array([.03, y, z])*m, .0006)[0]
    tube("middle-rectal-artery", f((.0335, .9240, -.0170), (.0350, .8950, -.0260), (.0330, .8680, -.0370)) + [hit(.856, -.048)], .0012, 28, r2=.0008); tube("middle-rectal-artery", f((.0330, .8680, -.0370)) + [hit(.846, -.040)], .0008, 10, 6)
    tube("middle-rectal-vein", [hit(.859, -.054)] + f((.0320, .8720, -.0420), (.0320, .8980, -.0320), (.0265, .9440, -.0160)), .0015, 28)
    tube("inferior-rectal-artery", f((.0465, .8260, -.0510), (.0330, .8230, -.0560), (.0190, .8180, -.0560), (.0115, .8150, -.0540)), .0011, 22, r2=.0006); tube("inferior-rectal-artery", f((.0330, .8230, -.0560), (.0220, .8090, -.0580), (.0120, .8060, -.0580)), .0008, 14, 6, r2=.0005)
    tube("inferior-rectal-vein", f((.0118, .8100, -.0530), (.0210, .8130, -.0530), (.0340, .8190, -.0510), (.0490, .8280, -.0520)), .0013, 22)
    tube("inferior-rectal-nerve", f((.0265, .8460, -.0650), (.0290, .8300, -.0610), (.0200, .8160, -.0600), (.0115, .8120, -.0570)), .0009, 22, r2=.0005); tube("inferior-rectal-nerve", f((.0290, .8300, -.0610), (.0180, .8060, -.0610), (.0100, .8030, -.0610)), .0007, 14, 5)
    # inferior hypogastric plexus: a flat net beside the rectum
    g = lambda u, v: np.array([.0275 + .002*np.sin(3*v), .8520 + .030*v, -.0560 + .036*u])*m
    for q in np.linspace(0, 1, 5): tube("hypogastric-plexus", [g(q + .07*np.sin(9*t + 5*q), t) for t in np.linspace(0, 1, 9)], .0007, 26, 5); tube("hypogastric-plexus", [g(t, q + .07*np.sin(8*t + 4*q)) for t in np.linspace(0, 1, 9)], .0007, 26, 5)
    for y0 in (.905, .893, .881): p = shoot(sacrum, np.array([.0185*m[0], y0, .1]), [0, 0, -1])[0]; p = p if not np.isnan(p[0]) else np.array([.0185*m[0], y0, -.074]); tube("splanchnic-nerves", [p, (p + g(.1, .75))/2 + [.004*m[0], .001, .002], g(.1, .75)], .0009, 18, 6)
    tube("hypogastric-plexus", f((.0060, .9850, .0140), (.0180, .9500, -.0100), (.0275, .8820, -.0400)), .0009, 24, 5)
    blob("ischioanal-fat", np.array([.0270, .8160, -.0440])*m, (.0125, .0170, .0230), ((1, .55*m[0], 0), (-.55*m[0], 1, 0), (0, 0, 1)), .07, 26, 17)
    tube("pudendal-canal", f((.0480, .8340, -.0560), (.0480, .8260, -.0500), (.0410, .8170, -.0390), (.0320, .8120, -.0240)), .0044, 26, 12)
both("", pelvis)
i = np.linspace(canal(-.2), canal(.45), 5)
for k in i: tube("rectal-venous-plexus", onto(rectum, spot(np.full(60, k), np.linspace(0, 2*np.pi, 60), rad(k) + .0060), .0011), .0010, 70, 6)
for a in np.linspace(0, 2*np.pi, 12, endpoint=False): tube("rectal-venous-plexus", onto(rectum, spot(np.linspace(i[0], i[-1], 9), a + .18*np.sin(np.arange(9)*1.6), rad(np.linspace(i[0], i[-1], 9)) + .0060), .0011), .0009, 24, 6)
vsup = np.array(sra) + [-.0045, 0, -.0010]; tube("superior-rectal-vein", np.vstack([[onto(rectum, spot(np.array(76.), np.array(np.radians(118)), rad(76) + .005), .0020)[0], onto(rectum, spot(np.array(46.), np.array(np.radians(112)), rad(46) + .005), .0020)[0]], vsup[::-1], [(.0060, .9850, .0210)]]), .0018, 60)
beads("pararectal-nodes", [onto(rectum, spot(np.array(float(i)), np.array(np.radians(a)), rad(i) + .008), .0040)[0] for i, a in ((40, 60), (46, 125), (55, 45), (58, 100), (66, 140), (72, 65), (78, 110))], .0026)
beads("superior-rectal-nodes", np.array([sra[1], (np.array(sra[1]) + sra[2])/2, sra[2], (np.array(sra[2]) + sra[3])/2, sra[3]]) + [.0055, 0, 0], .0026)
beads("internal-iliac-nodes", [(s_*x, y, z) for s_ in (1, -1) for x, y, z in ((.0400, .9500, -.0060), (.0400, .9340, -.0130), (.0390, .9180, -.0200), (.0390, .9020, -.0290))], .0030)
# women: simplified, in the place of the male organs
U = along([(0, .8850, .0240), (0, .8880, .0070), (0, .8770, -.0080), (0, .8640, -.0180), (0, .8560, -.0210)], 30); T, N, B = frames(U); q = np.linspace(0, 1, 30); w = np.interp(q, [0, .08, .3, .55, .7, .92, 1], [.001, .014, .021, .013, .0095, .0095, .004]); d = np.interp(q, [0, .08, .3, .55, .7, .92, 1], [.001, .010, .0125, .0095, .0085, .0085, .004]); th = np.linspace(0, 2*np.pi, 25)
grid("uterus", U[:, None] + w[:, None, None]*np.cos(th)[None, :, None]*N[:, None] + d[:, None, None]*np.sin(th)[None, :, None]*B[:, None])
G = along([(0, .8620, -.0230), (0, .8470, -.0200), (0, .8300, -.0150), (0, .8130, -.0080)], 26); T, N, B = frames(G); q = np.linspace(0, 1, 26); w = np.interp(q, [0, .15, .8, 1], [.010, .0135, .0120, .0100]); d = np.interp(q, [0, .15, .8, 1], [.0080, .0065, .0040, .0040]); grid("vagina", G[:, None] + w[:, None, None]*np.cos(th)[None, :, None]*N[:, None] + d[:, None, None]*np.sin(th)[None, :, None]*B[:, None])
blob("female-bladder", (0, .8500, .0200), (.0270, .0150, .0215))
for s_ in (1, -1):
    tube("uterine-tubes", [np.array(p)*[s_, 1, 1] for p in ((.0150, .8880, .0120), (.0300, .8920, .0050), (.0420, .8900, -.0030), (.0450, .8830, -.0120), (.0400, .8770, -.0170))], [.0016, .0017, .0022, .0034, .0052], 34, 10)
    blob("ovaries", (s_*.0330, .8790, -.0110), (.0075, .0055, .0045), None, .05)
    A = [np.array(p)*[s_, 1, 1] for p in ((.0150, .8860, .0120), (.0300, .8900, .0050), (.0420, .8880, -.0030))]; Z = [np.array(p)*[s_, 1, 1] for p in ((.0090, .8600, -.0150), (.0260, .8540, -.0160), (.0440, .8560, -.0160))]; ribbon("broad-ligament", A, Z, 20, 8)
pelvic("female-peritoneum", [(0, .9100, .0580), (0, .8860, .0500), (0, .8720, .0340), (0, .8665, .0170), (0, .8640, .0040), (0, .8740, .0140), (0, .8760, .0290), (0, .8870, .0390), (0, .9000, .0270), (0, .9010, .0080), (0, .8890, -.0100), (0, .8720, -.0260), (0, .8580, -.0310), (0, .8700, -.0350), (0, .8860, -.0250), (0, .9260, -.0220)], (-.016, .016), 9)

# ================================================================ peritoneum
gx, gy = np.meshgrid(np.linspace(.022, .096, 34), np.linspace(1.122, 1.208, 40), indexing="ij"); H = shoot(stomach, np.stack([gx, gy, gx*0 - .2], -1).reshape(-1, 3), np.tile([0, 0, 1.], (gx.size, 1))).reshape(34, 40, 3); ok = ~np.isnan(H[..., 0]); H = fill(H, 2.); H[..., 0], H[..., 1] = gx, gy
u = np.linspace(-1, 1, 34)[:, None]; v = np.linspace(-1, 1, 40)[None]; e = np.clip(1 - (np.abs(u)**3.2 + np.abs(v)**3.2), 0, 1)**.45; X = np.sign(u)*np.abs(u); R = np.sqrt(np.clip(np.maximum(np.abs(u), np.abs(v)), 1e-6, 1)); K = np.maximum(1, (np.abs(u)**3.2 + np.abs(v)**3.2)**(1/3.2))
from scipy.ndimage import map_coordinates
ii, jj = (u/K + 1)/2*33, (v/K + 1)/2*39; ii, jj = np.broadcast_to(ii, K.shape), np.broadcast_to(jj, K.shape); H = np.stack([map_coordinates(H[..., c], [ii, jj], order=1) for c in range(3)], -1)
f_, b_ = H - [0, 0, .0030], H - np.stack([e*0, e*0, .0030 + .0080*e], -1); grid("omental-bursa", f_); grid("omental-bursa", b_[::-1])
blob("bursa-vestibule", (.0040, 1.1700, .0300), (.0175, .0170, .0045), ((1, .15, .1), (-.15, 1, -.25), (0, .25, 1)))
A = line([(-.0620, 1.1520, .0200), (-.0400, 1.1560, .0245), (-.0200, 1.1610, .0268), (.0000, 1.1650, .0280)], 30); tube("winslow-arrow", A[:26], .0018, 26, 10); tube("winslow-arrow", A[24:], .0044, 8, 14, r2=.0002)
ring("winslow", (-.0150, 1.1620, .0268), (1, .2, .05), .0085, .0010, .42); ring("bursa-door", (.0180, 1.1660, .0330), (1, 0, .1), .0120, .0010, .55)
t_ = [(.0660, 1.1500, .0100), (.0690, 1.1430, .0060), (.0700, 1.1380, .0020)]; tail = onto(pancreas, t_, .0002); ribbon("pancreaticosplenic", tail, onto(spleen, tail + [.012, .006, -.010], .0002), 16, 6)
def slab(name, c, r, axes=None): blob(name, c, r, axes, 0, 26, 17, shape=lambda U, L: np.sign(U)*np.abs(U)**.75*np.array(r))
wallx = lambda s_, y, z: shoot(inner, [0, y, z], [s_, 0, 0])[0, 0]
for name, s_, y0, y1 in (("right-gutter", -1, .945, 1.095), ("left-gutter", 1, .955, 1.085)):
    G = []
    for y in np.linspace(y0, y1, 24):
        c = shoot(colon, [s_*.2, y, .008], [-s_, 0, 0])[0, 0]; c = s_*.110 if np.isnan(c) else c; G.append([[c + s_*.0040 + s_*k*.0055, y, .008 + .016*math.sin(a)] for k, a in [((1+math.cos(a))/2, a) for a in np.linspace(0, 2*np.pi, 15)]])
    G = np.array(G); G[..., 0] = gaussian_filter(G[..., 0], (2, 0), mode="nearest"); grid(name, G); add(name, np.vstack([G[0], G[-1]]), [tuple(range(14))[::-1], tuple(range(15, 29))])
RT = along([(0.026, 1.086, 0.044), (0.0029, 1.0872, 0.0521), (-0.0082, 1.0692, 0.0514), (-0.0147, 1.0313, 0.0446), (-0.0411, 0.9943, 0.0339), (-0.078, 0.966, 0.023)], 20)
def space(name, E, dz):
    G = np.stack([RT*(1-k) + E*k for k in np.linspace(.12, .92, 10)], 1); G[..., 2] += dz; e = np.sin(np.linspace(.05, np.pi-.05, 20))[:, None]*np.sin(np.linspace(.05, np.pi-.05, 10))[None]; O = G + np.stack([e*0, e*0, .007*e**.5], -1); grid(name, O); grid(name, G[::-1])
space("right-mesenteric-space", along([(.020, 1.0700, .046), (-.020, 1.0680, .040), (-.050, 1.0700, .026), (-.060, 1.0400, .018), (-.060, 1.0000, .018), (-.062, .9750, .020)], 20), -.004)
space("left-mesenteric-space", along([(.050, 1.0750, .030), (.062, 1.0400, .014), (.062, .9900, .012), (.048, .9600, .012), (.010, .9550, .010), (-.040, .9500, .014)], 20), -.004)
tube("intersigmoid-recess", [(.0300, .9620, .0120), (.0300, .9720, .0100), (.0300, .9820, .0140)], [.0050, .0040, .0018], 16, 12)
def under(name, mesh, xs, ys, off, thick):
    """A thin space on top of an organ, seen as a cushion."""
    X, Z = np.meshgrid(np.linspace(*xs, 22), np.linspace(*ys, 22), indexing="ij"); P = shoot(mesh, np.stack([X, X*0 + 1.4, Z], -1).reshape(-1, 3), np.tile([0, -1., 0], (X.size, 1))).reshape(22, 22, 3); P = fill(P, 1.2); a = np.linspace(-1, 1, 22); K = np.maximum(1, np.sqrt(a[:, None]**2 + a[None]**2)); ii, jj = (a[:, None]/K+1)/2*21, (a[None]/K+1)/2*21; P = np.stack([map_coordinates(P[..., c], [ii, jj], order=1) for c in range(3)], -1); e = np.sqrt(np.clip(1 - np.minimum(1, a[:, None]**2 + a[None]**2), 0, 1)); n_ = np.stack([e*0, e*0 + 1, e*0], -1); grid(name, P + n_*(off + thick*e)[..., None]); grid(name, (P + n_*off)[::-1])
under("right-subphrenic", liver, (-.090, -.024), (-.012, .066), .0008, .0045); under("left-subphrenic", trimesh.util.concatenate([liver, stomach]), (.020, .078), (-.002, .056), .0008, .0045)
blob("subhepatic-space", (-.0540, 1.1220, .0230), (.0240, .0170, .0060), ((1, 0, .1), (0, 1, .35), (-.1, -.35, 1)))
blob("splenic-space", (.1100, 1.1650, -.0060), (.0050, .0300, .0260), ((1, .12, .12), (-.12, 1, 0), (-.12, 0, 1)))
# folds behind the wall below the umbilicus
back_wall = lambda x, y: np.array([x, y, np.interp(y, [.90, .93, .96, .99, 1.018], [.058, .066, .074, .082, .087]) - .35*abs(x)])
tube("median-fold", [(0, .8560, .0420), (0, .8800, .0500), back_wall(0, .905), back_wall(0, .95), back_wall(0, .985), back_wall(0, 1.015)], .0019, 40)
for s_ in (1, -1):
    tube("medial-folds", [(s_*.0380, .9000, .0050), (s_*.0380, .9000, .0300), back_wall(s_*.0240, .925), back_wall(s_*.0130, .965), back_wall(s_*.0030, 1.012)], .0017, 44)
    tube("lateral-folds", [(s_*.0520, .9080, .0140), (s_*.0470, .9240, .0420), back_wall(s_*.0370, .955), back_wall(s_*.0350, .985), back_wall(s_*.0340, 1.010)], .0017, 44)
    for name, x, y, r in (("supravesical-fossae", .0100, .9200, .0075), ("medial-inguinal-fossae", .0320, .9280, .0070), ("lateral-inguinal-fossae", .0570, .9250, .0085)): p = back_wall(s_*x, y) if x < .05 else np.array([s_*x, y, .0360]); blob(name, p, (r, r*1.15, .0018), ((1, 0, .35*s_), (0, 1, .3), (-.35*s_, -.3, 1)))

# ================================================================ salivary glands
def glands(s):
    f = lambda *P: [np.array(p)*s for p in P]
    tube("auriculotemporal-nerve", f((.0300, 1.5700, .0165), (.0400, 1.5660, .0080), (.0470, 1.5620, .0040), (.0560, 1.5680, .0030), (.0640, 1.5860, .0030), (.0690, 1.6050, .0040)), .0011, 44, r2=.0006); tube("auriculotemporal-nerve", f((.0470, 1.5620, .0040), (.0500, 1.5570, .0080), (.0510, 1.5520, .0120)), .0007, 14, 5)
    blob("otic-ganglion", np.array([.0275, 1.5680, .0145])*s, (.0018, .0026, .0014)); blob("submandibular-ganglion", np.array([.0215, 1.5230, .0370])*s, (.0018, .0014, .0020))
    tube("lesser-petrosal", f((.0275, 1.5690, .0145), (.0285, 1.5790, .0080), (.0300, 1.5830, .0000)), .0006, 16, 5)
    for x0, x1 in ((.0150, .0135), (.0132, .0118), (.0114, .0102), (.0098, .0088), (.0082, .0074)):
        k = (x0 - .0082)/.0068; tube("rivinus-ducts", f((x0, 1.5150, .0650 - .0110*k), (x1, 1.5215, .0640 - .0115*k)), .0006, 8, 6)
    tube("bartholin-duct", f((.0090, 1.5120, .0610), (.0065, 1.5130, .0640), (.0040, 1.5150, .0665)), .0008, 14, 6); blob("sublingual-caruncle", np.array([.0034, 1.5165, .0670])*s, (.0024, .0026, .0024))
    tube("sublingual-artery", f((.0120, 1.5050, .0330), (.0125, 1.5060, .0460), (.0110, 1.5080, .0580), (.0080, 1.5080, .0660)), .0009, 26, r2=.0005)
    tube("external-carotid-plexus", [np.array(p)*s + [.0016*math.cos(k*1.9), 0, .0016*math.sin(k*1.9)] for k, p in enumerate(along([(.0330, 1.4860, .0030), (.0350, 1.5050, .0060), (.0380, 1.5210, .0040), (.0430, 1.5460, .0050), (.0450, 1.5550, .0030)], 30))], .0005, 120, 5)
    ribbon("buccinator", f((.0270, 1.5560, .0300), (.0345, 1.5540, .0530), (.0230, 1.5400, .0780)), f((.0290, 1.5210, .0300), (.0345, 1.5200, .0530), (.0230, 1.5290, .0780)), 26, 8)
    blob("superior-cervical-ganglion", np.array([.0180, 1.5130, -.0060])*s, (.0022, .0110, .0020))
    tube("superior-cervical-ganglion", f((.0180, 1.5060, -.0060), (.0260, 1.4960, -.0010), (.0330, 1.4920, .0030)), .0007, 16, 5)
    r = np.random.default_rng(5)
    for _ in range(16): blob("minor-glands", np.array([r.uniform(.002, .014), 1.5530 + r.uniform(-.0008, .0008), r.uniform(.034, .062)])*s, (.0009, .0006, .0009), None, 0, 8, 6)
    for k in range(9): a = math.radians(6 + k*9); blob("minor-glands", np.array([.0200*math.sin(a), 1.5250, .0600 + .0160*math.cos(a)])*s, (.0009, .0009, .0009), None, 0, 8, 6); blob("minor-glands", np.array([.0200*math.sin(a), 1.5410, .0600 + .0170*math.cos(a)])*s, (.0009, .0009, .0009), None, 0, 8, 6)
both("", glands)


# ================================================================ second pass on the last four lessons
def patch(name, G, flip=False):
    """A grid that keeps its real edge: cells with a miss are left out."""
    n, m = G.shape[:2]; ok = np.isfinite(G).all(-1); F = [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(n-1) for j in range(m-1) if ok[i:i+2, j:j+2].all()]
    used = np.unique(np.array(F)); at_ = -np.ones(n*m, int); at_[used] = np.arange(len(used)); add(name, G.reshape(-1, 3)[used], [tuple(at_[list(f[::-1] if flip else f)]) for f in F])
def soft(Z, s=1.5):
    """Smooths a height map without filling its misses."""
    w = (~np.isnan(Z)).astype(float); q = gaussian_filter(np.nan_to_num(Z)*w, s) / np.maximum(gaussian_filter(w, s), 1e-6); return np.where(w > 0, q, np.nan)
def drape(name, mesh, xs, ys, z0, dz, off, s=1.5, flip=False):
    X, Y = np.meshgrid(xs, ys, indexing="ij"); P = shoot(mesh, np.stack([X, Y, X*0 + z0], -1).reshape(-1, 3), np.tile([0, 0, float(dz)], (X.size, 1))).reshape(*X.shape, 3); patch(name, np.stack([X, Y, soft(P[..., 2], s) + off], -1), flip)

def disc(name, mask, height, c, rmax, off, flip=False, na=96, nr=26):
    """A sheet with a smooth rim. mask(x, z) says where it exists, height(x, z) gives the third coordinate."""
    a = np.linspace(0, 2*np.pi, na, endpoint=False); r = np.linspace(0, rmax, 90); X = c[0] + r[:, None]*np.cos(a); Z = c[1] + r[:, None]*np.sin(a); ok = mask(X, Z)
    rim = np.array([r[np.flatnonzero(ok[:, j]).max()] if ok[:, j].any() else 0 for j in range(na)]); rim = gaussian_filter(rim, 2.5, mode="wrap"); a = np.r_[a, a[:1]]; rim = np.r_[rim, rim[:1]]
    t = np.linspace(.004, 1, nr)[:, None]; X = c[0] + t*rim*np.cos(a); Z = c[1] + t*rim*np.sin(a); H = fill(height(X, Z), 1.2); return X, Z, H

# colon: the grooves between the haustra, where the source's own bowel is narrowest
right, across, left_ = source("08:Ascending colon"), source("08:Transverse colon"), source("08:Descending colon")
def grooves(mesh, axis, lo, hi):
    v = np.linspace(lo, hi, 150); n = np.eye(3)[axis]; size = []; rings = []
    for x in v:
        sec = mesh.section(n, n*x); loops = [] if sec is None else [np.array(l) for l in sec.discrete]; loops = [l for l in loops if len(l) > 8]
        rings.append(max(loops, key=lambda l: np.ptp(l, axis=0).sum()) if loops else None); size.append(np.nan if not loops else np.linalg.norm(np.diff(rings[-1], axis=0), axis=1).sum())
    size = gaussian_filter(np.nan_to_num(np.array(size), nan=np.nanmean(size)), 1.2)
    for i in range(3, 147):
        if rings[i] is not None and size[i] == size[max(0, i-10):i+11].min() and size[i] < size[max(0, i-10):i+11].mean() - .0006:
            L = along(rings[i], 40); c = L.mean(0); d = L - c; d /= np.linalg.norm(d, axis=1)[:, None]; tube("haustral-grooves", L + d*.0004, .0007, 44, 5)
grooves(right, 1, .950, 1.095); grooves(across, 0, -.070, .080); grooves(left_, 1, .985, 1.100)
# colon: wall as a staircase, with its two nerve nets, on the front of the ascending colon
gx, gy = np.meshgrid(np.linspace(-.099, -.076, 25), np.linspace(1.010, 1.066, 71), indexing="ij"); G = fill(shoot(right, np.stack([gx, gy, gx*0 + .2], -1).reshape(-1, 3), np.tile([0, 0, -1.], (gx.size, 1))).reshape(25, 71, 3), 2.2)
n = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); n /= np.linalg.norm(n, axis=-1)[..., None]; n *= np.sign(n[..., 2:3]); step = 14
for k, (name, wave) in enumerate([("colon-mucosa", lambda x, y: .0003*np.sin(y*1500)), ("colon-submucosa", lambda x, y: x*0), ("colon-circular", lambda x, y: .00025*np.sin(y*3600)), ("colon-longitudinal", lambda x, y: .00025*np.sin(x*3600)), ("colon-serosa", lambda x, y: x*0)]):
    g = G[:, k*step:] + n[:, k*step:]*(.0012 + .0014*k + wave(gx[:, k*step:], gy[:, k*step:]))[..., None]; e = G[:, k*step:] + n[:, k*step:]*(.0001 + .0014*k - .0004)
    g = np.concatenate([e[:, :1], g, e[:, -1:]], 1); e2 = np.concatenate([e[:, :1], e, e[:, -1:]], 1); grid(name, np.concatenate([e2[:1], g, e2[-1:]], 0))
for name, k in (("meissner", 1), ("auerbach", 2)):
    lift = .0012 + .0014*k + .0005; H = G + n*lift; j0, j1 = k*step + 1, (k+1)*step - 1
    for i in range(1, 24, 4): tube(name, [H[i + (1 if (j//3) % 2 else -1), j] for j in range(j0, j1 + 1, 3)], .00032, 24, 5)
    for j in range(j0, j1 + 1, 3): tube(name, [H[i, min(j + (i//4) % 2, j1)] for i in range(0, 25, 4)], .00028, 26, 5)
    for i in range(1, 24, 4):
        for j in range(j0, j1 + 1, 3): blob(name, H[i, j], (.0006, .0006, .0004), None, 0, 7, 5)
# colon: arteries of the caecum, and the fold to the gallbladder
ic = join("05:Ileocolic artery", "05:Ileal branch of ileocolic artery", "05:Colic branch of ileocolic artery").vertices; o = ic[np.argmin(np.linalg.norm(ic - [-.070, .972, .018], axis=1))]; print("caecal start", o.round(4))
tube("caecal-arteries", np.vstack([[o], onto(right, [(-.074, .968, .040), (-.086, .960, .045), (-.094, .950, .040)], .0010)]), .0010, 26, r2=.0005); tube("caecal-arteries", np.vstack([[o], onto(right, [(-.074, .966, .000), (-.086, .958, -.010), (-.095, .950, -.005)], .0010)]), .0010, 26, r2=.0005)
gb = source("08:Gallbladder"); q = gb.vertices[np.argsort(gb.vertices[:, 1])[:12]].mean(0); A = onto(gb, [q + [-.006, .004, 0], q + [0, 0, 0], q + [.006, .005, 0]], .0002); ribbon("cystocolic", A, onto(trimesh.util.concatenate([right, across]), A - [0, .012, 0], .0002), 18, 6)

# peritoneum: the back and the roof of the sac, and the fascia of Treitz
wall_ = join("04:Psoas major.l", "04:Psoas major.r", "04:Iliacus muscle.l", "04:Iliacus muscle.r", "04:Quadratus lumborum muscle.l", "04:Quadratus lumborum muscle.r", "04:Transversus abdominis muscle.l", "04:Transversus abdominis muscle.r", *[f"01:Vertebra {v}" for v in ("L5", "L4", "L3", "L2", "L1", "T12")])
kid = [trimesh.Trimesh(np.asarray(V), [t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))], process=False) for V, F in PARTS["kidneys"]]
wall_ = trimesh.util.concatenate([wall_] + kid + [source("05:Abdominal aorta"), source("05:Inferior vena cava (abdominal part)")])
X, Y = np.meshgrid(np.linspace(-.100, .100, 61), np.linspace(.935, 1.165, 70), indexing="ij"); P = shoot(wall_, np.stack([X, Y, X*0 + .055], -1).reshape(-1, 3), np.tile([0, 0, -1.], (X.size, 1))).reshape(61, 70, 3); P = fill(P, 2.4); grid("posterior-peritoneum", np.stack([X, Y, P[..., 2] + .0045], -1))
top = lambda X, Z: shoot(diaphragm, np.stack([X, X*0 + 1.40, Z], -1).reshape(-1, 3), np.tile([0, -1., 0], (X.size, 1))).reshape(*X.shape, 3)
X, Z, H = disc("", lambda X, Z: np.nan_to_num(top(X, Z)[..., 1]) > 1.150, lambda X, Z: np.where(top(X, Z)[..., 1:2] > 1.150, top(X, Z), np.nan), (0, .020), .14, 0); H = gaussian_filter(median_filter(np.pad(H[:, :-1, 1], ((0, 0), (20, 20)), mode="wrap"), (3, 25), mode="nearest"), 1.4, mode="nearest")[:, 20:-20]; H = np.c_[H, H[:, :1]]; grid("diaphragm-peritoneum", np.stack([X, H - .0048, Z], -1))
dp = trimesh.util.concatenate([duodenum, pancreas]); rear = lambda X, Y: shoot(dp, np.stack([X, Y, X*0 - .2], -1).reshape(-1, 3), np.tile([0, 0, 1.], (X.size, 1))).reshape(*X.shape, 3)
X, Y, H = disc("", lambda X, Y: np.isfinite(rear(X, Y)[..., 2]) & (X < .010) & (Y < 1.132), rear, (-.026, 1.090), .07, 0); grid("treitz-fascia", np.stack([X, Y, gaussian_filter(H[..., 2], 1.4) - .0020], -1))
tilt = np.array([(1, 0, 0), (0, .93, .36), (0, -.36, .93)])
blob("rectovesical-pouch", (0, .8800, -.0275), (.0170, .0135, .0032), tilt); blob("rectouterine-pouch", (0, .8800, -.0235), (.0125, .0190, .0048), ((1, 0, 0), (0, .86, .50), (0, -.50, .86))); blob("vesicouterine-pouch", (0, .8715, .0105), (.0120, .0052, .0044))

# rectum: ampulla, wall, fasciae and ligaments
i, A = np.meshgrid(np.linspace(48, canal(-.04), 26), np.linspace(0, 2*np.pi, 49), indexing="ij"); C = spot(i, A, i*0); Q = onto(rectum, spot(i, A, rad(i) + .004).reshape(-1, 3), .0011).reshape(26, 49, 3); r = np.linalg.norm(Q - C, axis=-1)[:, :-1]
r = gaussian_filter(median_filter(np.pad(r, ((0, 0), (9, 9)), mode="wrap"), 9, mode="nearest")[:, 9:-9].clip(rad(i)[:, :-1] + .002, rad(i)[:, :-1] + .0075), 2.6, mode=("nearest", "wrap")) + .0006; grid("rectal-ampulla", spot(i, A, np.c_[r, r[:, :1]]))
for k, name in enumerate(("rectum-mucosa", "rectum-submucosa", "rectum-circular", "rectum-longitudinal", "rectum-adventitia")): shell(name, 6, 42, .0030 + .0016*k, .0044 + .0016*k, -12 + 26*k, 192, n=26, m=36)
for a in np.radians(np.linspace(17, 38, 4)): tube("rectum-submucosa", spot(np.linspace(8, 40, 9), a + .05*np.sin(np.arange(9)*2.), rad(np.linspace(8, 40, 9)) + .0061), .0005, 30, 5)
grid("rectovaginal-septum", np.stack([np.stack([np.linspace(-w, w, 11), np.full(11, y), np.full(11, z) - 6*np.linspace(-w, w, 11)**2], 1) for y, z, w in zip(np.linspace(.8560, .8180, 14), np.linspace(-.0275, -.0215, 14), np.linspace(.0120, .0085, 14))]))
v = np.linspace(.850, .966, 46); w = np.interp(v, [.85, .88, .92, .966], [.009, .018, .026, .030]); X = np.linspace(-1, 1, 25)[:, None]*w; Y = np.tile(v, (25, 1)); P = shoot(sacrum, np.stack([X, Y, X*0 + .1], -1).reshape(-1, 3), np.tile([0, 0, -1.], (X.size, 1))).reshape(25, 46, 3); P = fill(P, 1.); m = median_filter(P[..., 2], 9, mode="nearest"); grid("presacral-fascia", np.stack([X, Y, gaussian_filter(m, 2, mode="nearest") + .0030], -1))
def sides2(s):
    ribbon("lateral-ligaments", np.array([(.0190, .8600, -.0480), (.0195, .8560, -.0505), (.0185, .8520, -.0520)])*s, np.array([(.0430, .8690, -.0520), (.0440, .8640, -.0545), (.0430, .8590, -.0560)])*s, 12, 9, (0, .0012, 0))
both("", sides2)
blob("posterior-fornix", (0, .8600, -.0275), (.0085, .0036, .0024), ((1, 0, 0), (0, .95, .2), (0, -.2, .95)))

# salivary glands: ear canal, parapharyngeal space, sublingual fold
ear = source("09:Tragus.l").vertices.mean(0); print("tragus", ear.round(4))
def face(s):
    tube("ear-canal", np.array([ear + [-.002, .001, -.004], ear + [-.010, .002, -.006], ear + [-.018, .001, -.005], ear + [-.024, -.001, -.003]])*s, [.0042, .0036, .0033, .0036], 26, 22)
    tube("parapharyngeal-space", np.array([(.0270, 1.5720, .0085), (.0262, 1.5600, .0095), (.0250, 1.5450, .0110), (.0235, 1.5300, .0135), (.0225, 1.5180, .0155)])*s, [.0088, .0086, .0068, .0042, .0012], 34, 16, flat=.55)
    tube("sympathetic-trunk", np.array([(.0182, 1.5040, -.0055), (.0190, 1.4930, -.0035), (.0190, 1.4810, -.0020), (.0186, 1.4690, -.0015)])*s, .0011, 26, 8)
    tube("sublingual-fold", np.array([(.0140, 1.5212, .0520), (.0118, 1.5218, .0575), (.0090, 1.5216, .0625), (.0060, 1.5195, .0655)])*s, [.0008, .0015, .0016, .0010], 24, 8)
both("", face)

# ================================================================ what the texts name: landmarks, spaces and borders to light up from a word
from scipy.spatial import ConvexHull
def hull(mesh, off):
    h = mesh.convex_hull.subdivide().subdivide(); c = h.vertices.mean(0); d = h.vertices - c; return h.vertices + d/np.linalg.norm(d, axis=1)[:, None]*off, h.faces
def sheet_on(name, mesh, C, u, v, look_, off, back=.12, s=1.6):
    """A patch laid on a surface. C: centre, u and v: half sides (or a list of outline points), look_: from where it is seen."""
    n, m = 25, 25; A, B = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, m), indexing="ij"); r = np.sqrt(np.maximum(A**2, 0)*(1 - B**2/2)); X = A*np.sqrt(1 - B**2/2); Y = B*np.sqrt(1 - A**2/2)
    look_ = np.array(look_, float); look_ /= np.linalg.norm(look_); P = np.array(C) + X[..., None]*np.array(u) + Y[..., None]*np.array(v); H = shoot(mesh, (P + look_*back).reshape(-1, 3), np.tile(-look_, (n*m, 1))).reshape(n, m, 3); d = fill(np.repeat(((H - P) @ look_)[..., None], 3, -1), s)[..., 0]; grid(name, P + (d + off)[..., None]*look_)
def triangle_on(name, mesh, A, B, C, look_, off, back=.12):
    look_ = np.array(look_, float); look_ /= np.linalg.norm(look_); s, t = np.meshgrid(np.linspace(0, 1, 22), np.linspace(0, 1, 22), indexing="ij"); P = np.array(A)*(1 - s)[..., None] + (np.array(B)*(1 - t)[..., None] + np.array(C)*t[..., None])*s[..., None]
    H = shoot(mesh, (P + look_*back).reshape(-1, 3), np.tile(-look_, (P.shape[0]*P.shape[1], 1))).reshape(*P.shape); d = fill(np.repeat(((H - P) @ look_)[..., None], 3, -1), 1.6)[..., 0]; grid(name, P + (d + off)[..., None]*look_)

# mouth
top_ = lambda x, z, off=0.: shoot(tongue, [x, 1.6, z], [0, -1, 0])[0] + [0, off, 0]
V_ = [top_(x, .0335 + .55*abs(x), .0004) for x in np.linspace(-.0135, .0135, 15)]; V_ = [p for p in V_ if not np.isnan(p[0])]
tube("lingual-v", V_, .0009, 40, 7); blob("foramen-cecum", top_(0, .0312, .0002), (.0015, .0010, .0015))
r = np.random.default_rng(11)
for _ in range(34):
    x, z = r.uniform(-.0115, .0115), r.uniform(.0225, .0300); p = top_(x, z, .0002)
    if not np.isnan(p[0]): blob("lingual-tonsil", p, (.0016, .0010, .0016), None, .1, 9, 7)
G = np.stack([np.stack([[0, y, z] for y in np.linspace(a, b, 8)]) for z, a, b in zip(np.linspace(.0580, .0700, 14), np.linspace(1.5060, 1.5120, 14), np.linspace(1.5110, 1.5225, 14))]); grid("frenulum", G); grid("frenulum", G + [.0009, 0, 0], True)
G = np.stack([np.stack([[0, y, z] for y in np.linspace(a, b, 12)]) for z, a, b in zip(np.linspace(.0330, .0660, 22), np.interp(np.linspace(0, 1, 22), [0, .3, 1], [1.5085, 1.5120, 1.5230]), np.interp(np.linspace(0, 1, 22), [0, .5, 1], [1.5250, 1.5330, 1.5310]))]); grid("lingual-septum", G)
G = np.stack([np.stack([[x, y, .0300 + .0030*(y - 1.5075)/.016] for y in np.linspace(1.5075, 1.5235 - 14*x*x, 8)]) for x in np.linspace(-.0105, .0105, 15)]); grid("hyoglossal-membrane", G)
tube("isthmus", [(0, 1.5455, .0260), (.0085, 1.5475, .0290), (.0160, 1.5450, .0320), (.0182, 1.5370, .0350), (.0168, 1.5270, .0380), (.0100, 1.5320, .0365), (0, 1.5375, .0350), (-.0100, 1.5320, .0365), (-.0168, 1.5270, .0380), (-.0182, 1.5370, .0350), (-.0160, 1.5450, .0320), (-.0085, 1.5475, .0290), (0, 1.5455, .0260)], .0010, 110, 7)
arch_ = [(.0350, .0420), (.0345, .0560), (.0310, .0720), (.0215, .0855), (.0100, .0925), (0, .0940)]; arch_ = arch_ + [(-x, z) for x, z in arch_[-2::-1]]; C = line([(x, 1.5330, z) for x, z in arch_], 60); T = np.gradient(C, axis=0); N_ = np.cross(T, [0, 1., 0]); N_ /= np.linalg.norm(N_, axis=1)[:, None]; q = np.linspace(0, 2*np.pi, 13)
grid("mouth-vestibule", C[:, None] + .0012*np.cos(q)[None, :, None]*N_[:, None] + .0125*np.sin(q)[None, :, None]*np.array([0, 1., 0]))
A_, B_ = np.meshgrid(np.linspace(-1, 1, 17), np.linspace(.040, .074, 21), indexing="ij"); W_ = np.interp(B_, [.040, .060, .074], [.0165, .0150, .0095]); X_ = A_*W_; low_ = shoot(tongue, np.stack([X_, X_*0 + 1.6, B_], -1).reshape(-1, 3), np.tile([0, -1., 0], (X_.size, 1))).reshape(*X_.shape, 3); low_ = fill(low_, 1.4); low_[..., 0], low_[..., 2] = X_, B_; low_[..., 1] += .0010; hi_ = low_.copy(); hi_[..., 1] = low_[..., 1] + np.maximum(.0015, 1.5458 - 14*X_**2 - low_[..., 1])*(1 - A_**6)*(1 - np.abs((B_ - .057)/.017)**6); grid("mouth-space", hi_); grid("mouth-space", low_, True)
def mouth(s):
    blob("maxillary-sinus", np.array([.0270, 1.5735, .0600])*s, (.0085, .0110, .0120), ((1, .25*s[0], 0), (-.25*s[0], 1, 0), (0, 0, 1)), .03); blob("retromolar", np.array([.0275, 1.5370, .0340])*s, (.0022, .0085, .0026))
    # throat
    blob("piriform-recess", np.array([.0145, 1.4760, .0085])*s, (.0030, .0145, .0062), ((1, .12*s[0], 0), (-.12*s[0], 1, .18), (0, -.18, 1)), 0, 18, 15)
both("", mouth)
constr = join("04:Superior pharyngeal constrictor.l", "04:Superior pharyngeal constrictor.r", "04:Middle pharyngeal constrictor.l", "04:Middle pharyngeal constrictor.r", "04:Inferior pharyngeal constrictor.l", "04:Inferior pharyngeal constrictor.r")
ys = np.linspace(1.4640, 1.5710, 40); bk = np.array([constr.vertices[(abs(constr.vertices[:, 1] - y) < .005) & (abs(constr.vertices[:, 0]) < .012)][:, 2].min(initial=9) for y in ys]); bk = np.where(bk > 5, np.nan, bk); bk = gaussian_filter(np.interp(ys, ys[~np.isnan(bk)], bk[~np.isnan(bk)]), 2.5); print("back of the pharynx", bk[::8].round(4))
tube("median-raphe", np.stack([ys*0, ys, bk - .0006], 1), .0009, 50, 7)
G = np.stack([np.stack([[x, y, z - .0032 + 9*x*x] for x in np.linspace(-.0170, .0170, 13)]) for y, z in zip(ys, bk)]); grid("retropharyngeal-space", G); grid("retropharyngeal-space", G - [0, 0, .0022], True)
sc = join("04:Superior pharyngeal constrictor.l", "04:Superior pharyngeal constrictor.r"); a = np.radians(np.linspace(-120, 120, 33)); G = []
for h in np.linspace(0, 1, 7): G.append(np.stack([.0165*np.sin(a), 1.5700 + .0150*h - .004*np.cos(a)*(1-h)*0, .0230 - (.0230 - bk[-1] - .0002)*np.cos(a)], 1))
grid("pharyngobasilar", np.stack(G))
gullet = source("08:Oesophagus"); gv, _ = trimesh.remesh.subdivide_to_size(gullet.vertices, gullet.faces, .0035); gc = lambda y: gv[abs(gv[:, 1] - y) < .006].mean(0)
def around_gullet(name, y, off, w):
    p, d = gc(y), gc(y + .007) - gc(y - .007); q = gv[abs(gv[:, 1] - y) < .006] - p; d /= np.linalg.norm(d); rr = np.percentile(np.linalg.norm(q - (q @ d)[:, None]*d, axis=1), 85); ring(name, p, d, rr + off, w, 1., (0, 0, 1))
around_gullet("killian", 1.4640, .0012, .0014); around_gullet("hiatus", 1.2190, .0022, .0018)

# chest
gl = gv[np.argsort(gv[:, 1])[:24]].mean(0); st0 = onto(stomach, [gl])[0]; print("cardia", gl.round(4), st0.round(4)); d = gc(1.206) - gl; ring("cardia", gl + [.0012, .0012, 0], d, .0100, .0014, 1., (0, 0, 1))
heart = join("05:Left atrium", "05:Right atrium", "05:Left ventricle", "05:Right ventricle"); V, F = hull(heart, .0035); add("pericardium", V, F)
ys = np.linspace(1.3950, 1.4620, 22); th_ = np.linspace(0, 2*np.pi, 37); grid("visceral-sheath", np.stack([np.stack([.0290*np.cos(th_), th_*0 + y, .0105 + .0245*np.sin(th_) + (y - 1.43)*.35], 1) for y in ys]))
G = []
for y in np.linspace(1.3950, 1.4680, 18):
    z = gv[abs(gv[:, 1] - y) < .006][:, 2].min() - .0016; G.append(np.stack([[x, y, z + 8*x*x] for x in np.linspace(-.0130, .0130, 11)]))
G = np.stack(G); grid("retrovisceral-space", G); grid("retrovisceral-space", G - [0, 0, .0020], True)

# stomach: the two curvatures follow its own outline seen from the front
from shapely.geometry import Polygon
out_ = max(trimesh.path.polygons.projected(stomach, normal=[0, 0, 1.]).geoms, key=lambda g: g.area) if hasattr(trimesh.path.polygons.projected(stomach, normal=[0, 0, 1.]), "geoms") else trimesh.path.polygons.projected(stomach, normal=[0, 0, 1.])
E = np.array(out_.exterior.coords)[:-1]; E = E if (E[:, 0].min() < -.02) else E*[-1, 1]; print("outline", E.min(0).round(3), E.max(0).round(3))
i0 = np.argmin(np.linalg.norm(E - (st0[:2]), axis=1)); i1 = np.argmin(E[:, 0]); arcs = [np.take(E, range(min(i0, i1), max(i0, i1) + 1), 0), np.roll(E, -max(i0, i1), 0)[:len(E) - abs(i1 - i0) + 1]]; arcs = [a if np.linalg.norm(a[0] - st0[:2]) < np.linalg.norm(a[-1] - st0[:2]) else a[::-1] for a in arcs]; arcs.sort(key=lambda a: np.linalg.norm(np.diff(a, axis=0), axis=1).sum())
def edge(a, trim, name, w):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]; t = np.linspace(trim*s[-1], s[-1]*.985, 60); a = np.stack([np.interp(t, s, a[:, k]) for k in range(2)], 1); a = gaussian_filter(a, (2, 0), mode="nearest"); sv = stomach.vertices; Q = []
    for p in a: k = np.argsort(np.linalg.norm(sv[:, :2] - p, axis=1))[:14]; Q.append(sv[k].mean(0))
    Q = gaussian_filter(np.array(Q), (2, 0), mode="nearest"); Q[:, :2] = a; tube(name, Q, w, 90, 8); return Q
les = edge(arcs[0], .06, "lesser-curvature", .0021); gre = edge(arcs[1], .04, "greater-curvature", .0021); print("curves", len(les), np.linalg.norm(np.diff(les, axis=0), axis=1).sum().round(3), np.linalg.norm(np.diff(gre, axis=0), axis=1).sum().round(3))
blob("cardiac-notch", gre[1], (.0050, .0050, .0060)); u = np.gradient(les, axis=0); u /= np.linalg.norm(u, axis=1)[:, None]; k = 12 + np.argmin([u[i-6] @ u[i+6] for i in range(12, 48)]); print("angular fold at", les[k].round(4)); blob("angular-fold", les[k], (.0052, .0052, .0070))
cage = join(*[f"01:{n} rib.l" for n in ("Sixth", "Seventh", "Eighth", "Ninth", "Tenth")], *[f"01:Costal cartilage of {n} rib.l" for n in ("sixth", "seventh", "eighth", "ninth")]).convex_hull
sheet_on("traube", cage, (.0850, 1.1720, .0700), np.array([.62, .0, -.78])*.040, np.array([0, .036, 0]), (.70, .0, .71), .0030)
nl, nr = (source(f"01:Costal cartilage of ninth rib.{k}").vertices for k in "lr"); nl, nr = nl[np.argmin(abs(nl[:, 0]))], nr[np.argmin(abs(nr[:, 0]))]; print("ninth cartilages", nl.round(3), nr.round(3)); tube("ninth-line", [nl, (nl + nr)/2 + [0, -.002, .018], nr], .0011, 30, 7)
triangle_on("labbe", rectus, (.0230, 1.1650, .1), nl*[.88, 1, 1], (-.0300, nr[1], .1), (0, 0, 1), -.0090)

# spleen, pancreas, liver
hp = np.array([(.0935, 1.1560, -.0050), (.0950, 1.1620, -.0050), (.0930, 1.1690, -.0040), (.0900, 1.1750, -.0040)]); hp = onto(spleen, hp, .0006); tube("splenic-hilum", hp, [.0018, .0036, .0036, .0018], 26, 10, flat=.6)
a = onto(spleen, [(.0900, 1.1880, -.0280), (.0940, 1.1930, -.0240), (.0980, 1.1960, -.0180)], .0002); ribbon("phrenosplenic", a, onto(diaphragm, a + [-.004, .010, -.006], -.0004), 16, 6)
lc = join("08:Descending colon", "08:Transverse colon"); sv = spleen.vertices; k = sv[np.argsort(sv[:, 1])[:30]]; k = k.mean(0); a = onto(spleen, [k + [-.010, .004, 0], k, k + [.010, .004, 0]], .0002); ribbon("splenocolic", a, onto(lc, a - [0, .012, 0], .0002), 16, 6)
tube("dorsal-pancreatic", onto(pancreas, [(.0180, 1.1500, .0180), (.0190, 1.1420, .0160), (.0170, 1.1330, .0180)], .0010), .0010, 18, 6, r2=.0006)
dv = duodenum.vertices; dj = dv[(dv[:, 0] > .012)]; dj = dj[np.argsort(-dj[:, 1])[:12]].mean(0); print("duodenojejunal", dj.round(4)); blob("duodenojejunal-angle", dj, (.0135, .0120, .0125), None, 0, 22, 15)
tube("liver-hilum", [(-.0440, 1.1900, .0410), (-.0300, 1.1860, .0410), (-.0140, 1.1830, .0410), (.0000, 1.1870, .0450), (.0120, 1.1910, .0510)], [.0035, .0062, .0070, .0062, .0035], 34, 12, flat=.75)
a = onto(liver, [(.0100, 1.1930, .0480), (.0060, 1.2050, .0320), (.0010, 1.2200, .0180), (-.0040, 1.2330, .0120)], .0004); tube("arantius", a, .0018, 30)
t = np.linspace(0, 1, 26); xs = np.linspace(-.020, -.086, 26); G = []
for k in np.linspace(.06, .94, 12):
    e = np.radians((12 + 26*t**1.5)*(1 - k) + (72 - 34*t**1.6)*k); H = shoot(liver, np.stack([xs, xs*0 + 1.207, xs*0 + .018], 1), np.stack([e*0, np.sin(e), -np.cos(e)], 1), True); G.append(H)
G = fill(np.stack(G, 1), 1.3); d = G - [0, 1.207, .018]; d[..., 0] = 0; grid("bare-area", G + d/np.linalg.norm(d, axis=-1)[..., None]*.0008)

# abdominal wall
hipv = source("01:Hip bone.l").vertices; io = join("04:Internal abdominal oblique muscle.l", "04:Transversus abdominis muscle.l")
fr = hipv[(hipv[:, 2] > .02) & (hipv[:, 1] > .92)]; sp = fr[np.argmax(fr[:, 2])]; pb = hipv[(hipv[:, 0] < .036) & (hipv[:, 0] > .018) & (hipv[:, 1] > .83)]; pb = pb[np.argmax(pb[:, 1] + pb[:, 2])]; print("iliac spine", sp.round(4), "pubic tubercle", pb.round(4))
def lower_wall(s):
    blob("iliac-spines", sp*s, (.0065, .0070, .0065)); blob("pubic-tubercle", pb*s, (.0042, .0042, .0042))
    A = np.array([(.0480, .8960, .0540), (.0380, .8860, .0560), (.0280, .8780, .0560), (.0180, .8740, .0560)])*s; B = np.array([(.0330, .8620, .0510), (.0280, .8580, .0520), (.0220, .8560, .0530), (.0150, .8560, .0540)])*s; ribbon("conjoint-tendon", A, B, 18, 9, (0, 0, .0010))
    b = np.array([.0300, .8570, .0580]); ribbon("ring-pillars", np.array([b + [-.0080, .0030, .0020], b + [-.0040, .0100, .0020], b + [.0060, .0180, .0010]])*s, np.array([b + [-.0130, .0010, .0020], b + [-.0080, .0110, .0020], b + [.0030, .0210, .0010]])*s, 14, 4); ribbon("ring-pillars", np.array([b + [-.0040, -.0070, .0020], b + [.0060, -.0050, .0020], b + [.0170, .0050, .0010]])*s, np.array([b + [-.0040, -.0110, .0020], b + [.0070, -.0095, .0020], b + [.0200, .0010, .0010]])*s, 14, 4)
    tube("femoral-canal", np.array([(.0390, .8530, .0400), (.0385, .8430, .0430), (.0390, .8310, .0470)])*s, [.0048, .0044, .0030], 18, 10)
both("", lower_wall)
xs = np.linspace(-.052, .052, 41); H = shoot(rectus, np.stack([xs, xs*0 + .966, xs*0 - .1], 1), np.tile([0, 0, 1.], (41, 1))); zz = gaussian_filter(np.interp(xs, xs[~np.isnan(H[:, 0])], H[~np.isnan(H[:, 0]), 2]), 3); tube("arcuate-line", np.stack([xs, ARCUATE + .016*(1 - (xs/.052)**2), zz - .0024], 1), .0014, 50, 7)
eo = join("04:External abdominal oblique muscle.l", "04:Latissimus dorsi muscle.l", "04:Internal abdominal oblique muscle.l", "01:Hip bone.l"); eo2 = join("04:External abdominal oblique muscle.r", "04:Latissimus dorsi muscle.r", "04:Internal abdominal oblique muscle.r", "01:Hip bone.r")
hc = hipv[(hipv[:, 2] < -.01) & (hipv[:, 0] > .09)]; hc = hc[np.argmax(hc[:, 1])]; print("top of the crest", hc.round(4))
for s, m_ in ((1, eo), (-1, eo2)):
    k = np.array([s, 1, 1.]); triangle_on("lumbar-triangle", m_, (hc + [-.004, .038, -.010])*k, (hc + [-.016, -.001, -.018])*k, (hc + [.004, -.003, .012])*k, (.75*s, 0, -.66), .0030)
i_ = np.linspace(66, 92, 14); tube("perineal-curve", spot(i_, np.full(14, np.radians(-90.)), rad(i_) + .0030), .0020, 30, 8)

def write(path):
    doc = {"asset": {"version": "2.0", "copyright": "BAMS, CC BY-SA 4.0. Third molars from Z-Anatomy, CC BY-SA 4.0."}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "accessors": [], "bufferViews": []}; out = bytearray()
    def put(a, kind, comp, target, bounds=False):
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(out), "byteLength": a.nbytes, "target": target}); e = {"bufferView": len(doc["bufferViews"])-1, "componentType": comp, "count": len(a), "type": kind}
        if bounds: e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        doc["accessors"].append(e); out.extend(a.tobytes()); out.extend(b"\0" * (-len(out) % 4)); return len(doc["accessors"])-1
    for name, items in PARTS.items():
        Vs, Fs, n = [], [], 0
        for V, F in items: Vs.append(V); Fs += [(f[0]+n, f[i]+n, f[i+1]+n) for f in F for i in range(1, len(f)-1)]; n += len(V)
        V = np.vstack(Vs); F = np.array(Fs)
        assert np.isfinite(V).all(), name
        c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); keep = np.linalg.norm(c, axis=1) > 1e-14; F, c = F[keep], c[keep]; N = np.zeros_like(V); [np.add.at(N, F[:, i], c) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-20)[:, None]; N[np.linalg.norm(N, axis=1) < .5] = [0, 0, 1]
        doc["meshes"].append({"primitives": [{"attributes": {"POSITION": put(V.astype(np.float32), "VEC3", 5126, 34962, True), "NORMAL": put(N.astype(np.float32), "VEC3", 5126, 34962)}, "indices": put(F.reshape(-1, 1).astype(np.uint16 if n < 65536 else np.uint32), "SCALAR", 5123 if n < 65536 else 5125, 34963)}]}); doc["nodes"].append({"name": name, "mesh": len(doc["meshes"])-1}); doc["scenes"][0]["nodes"].append(len(doc["nodes"])-1)
    doc["buffers"] = [{"byteLength": len(out)}]; head = json.dumps(doc, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4); os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28+len(head)+len(out)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(out), 0x004E4942) + out); print(f"PASS: {len(PARTS)} parts, {os.path.getsize(path)} bytes")
write(os.path.join(os.path.dirname(os.path.abspath(__file__)), "parts", "91 BAMS parts.glb"))
