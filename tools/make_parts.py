"""BAMS's own parts: small structures that Z-Anatomy does not have, each one fixed on the organs it touches.

Writes parts/91 BAMS parts.glb, which is kept in the repository and used by make_lesson_models.py like any source file.
Needs numpy, scipy, networkx, rtree and trimesh. Run only after changing a part:
  python make_parts.py <folder of the unzipped models>
Space: metres, x to the patient's left, y up, z to the front. Shapes and exact paths are simplified.
"""
import glob, json, math, os, struct, sys
import numpy as np
import trimesh
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter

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
