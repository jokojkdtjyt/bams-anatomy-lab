"""The peritoneum of the walls, as in the atlases (Netter, Gray, Kenhub and laparoscopy used as references, nothing copied).

One continuous skin of tissue. A fold is a ridge of that skin, a fossa is the hollow between two ridges: every named part
is a region of the same surface, edge to edge, never an object laid on it.
Writes parts/93 BAMS cloths.glb:  python make_cloths.py <folder of the unzipped models, with the files 90 to 92 inside>
Space: metres, x to the patient's left, y up, z to the front.
"""
import os, re, sys, json, struct, math, glob
import numpy as np, trimesh
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator, splprep, splev
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

HERE = os.path.dirname(os.path.abspath(__file__)); TEXT = open(os.path.join(HERE, "make_parts.py")).read()
helpers = re.split(r"\n# =+", TEXT[TEXT.index("FOLDER ="):TEXT.index("def beads(")])[0]; exec(compile(helpers, "helpers", "exec"))
OUT = {}


def cut(V, N, F, g):
    """Keeps the side where g is positive, with a clean edge. Normals follow."""
    V, N, F_ = list(V), list(N), []; v = g(np.array(V)); new = {}
    def at(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: t = v[a] / (v[a] - v[b]); new[k] = len(V); V.append(V[a] * (1 - t) + V[b] * t); N.append(N[a] * (1 - t) + N[b] * t)
        return new[k]
    for f in F:
        q = []
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            if v[a] >= 0: q.append(a)
            if (v[a] >= 0) != (v[b] >= 0): q.append(at(a, b))
        F_ += [(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)]
    V, N, F_ = np.array(V), np.array(N), np.array(F_, int).reshape(-1, 3); used, back = np.unique(F_, return_inverse=True); return V[used], N[used], back.reshape(-1, 3)


def keep(name, V, N, F, thick=.0007):
    """A region of the cloth, with its two faces."""
    N = N / np.linalg.norm(N, axis=1)[:, None]; n = len(V); OUT.setdefault(name, []).append((np.vstack([V + N * thick / 2, V - N * thick / 2]), np.vstack([N, -N]), np.vstack([F, F[:, ::-1] + n])))


def split(S, name, g, thick=.0007):
    """Gives the region where g is positive to this name. Returns what is left."""
    keep(name, *cut(*S, g), thick); return cut(*S, lambda v: -g(v) - 1e-9)


def write(path):
    doc = {"asset": {"version": "2.0", "copyright": "BAMS, CC BY-SA 4.0. Shaped on Z-Anatomy, CC BY-SA 4.0."}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "accessors": [], "bufferViews": []}; out = bytearray()
    def put(a, kind, comp, target, bounds=False):
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(out), "byteLength": a.nbytes, "target": target}); e = {"bufferView": len(doc["bufferViews"]) - 1, "componentType": comp, "count": len(a), "type": kind}
        if bounds: e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        doc["accessors"].append(e); out.extend(a.tobytes()); out.extend(b"\0" * (-len(out) % 4)); return len(doc["accessors"]) - 1
    for name, L in OUT.items():
        k = np.cumsum([0] + [len(v) for v, _, _ in L]); V, N, F = np.vstack([v for v, _, _ in L]), np.vstack([n for _, n, _ in L]), np.vstack([f + a for (_, _, f), a in zip(L, k)]); assert np.isfinite(V).all() and np.isfinite(N).all(), name
        doc["meshes"].append({"primitives": [{"attributes": {"POSITION": put(V.astype(np.float32), "VEC3", 5126, 34962, True), "NORMAL": put(N.astype(np.float32), "VEC3", 5126, 34962)}, "indices": put(F.reshape(-1, 1).astype(np.uint32), "SCALAR", 5125, 34963), "mode": 4}]}); doc["nodes"].append({"name": name, "mesh": len(doc["meshes"]) - 1}); doc["scenes"][0]["nodes"].append(len(doc["nodes"]) - 1); print(name, len(F))
    doc["buffers"] = [{"byteLength": len(out)}]; head = json.dumps(doc, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(out)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(out), 0x004E4942) + out)


def iso(field, axes, h, smooth=8):
    V, F, _, _ = marching_cubes(field, 0); V = V * h + [a[0] for a in axes]; m = trimesh.Trimesh(V, F, process=False); m = max(m.split(only_watertight=False), key=lambda q: len(q.faces)); trimesh.smoothing.filter_taubin(m, lamb=.5, nu=.53, iterations=smooth); return m


ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)**2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

# ---------------------------------------------------------------- inside of the anterior wall, seen from the cavity
sheet = source("91:peritoneum").vertices; sheet = sheet[(sheet[:, 2] > .004) & (sheet[:, 1] < 1.09)]
_, one = np.unique(np.round(sheet[:, :2], 4), axis=0, return_index=True); sheet = sheet[one]; A, B = LinearNDInterpolator(sheet[:, :2], sheet[:, 2]), NearestNDInterpolator(sheet[:, :2], sheet[:, 2])
h = .0014; X, Y, Z = np.arange(-.100, .1001, h), np.arange(.856, 1.062, h), np.arange(-.030, .104, h)
gx, gy = np.meshgrid(X, Y, indexing="ij"); wall = A(gx, np.maximum(gy, .892)); wall = np.where(np.isfinite(wall), wall, B(gx, np.maximum(gy, .892))); wall -= .012 * ramp(-gy, -.895, -.862); wall = gaussian_filter(wall, 3.)
bladder = source("08:Urinary bladder"); print("bladder", bladder.bounds.round(3).tolist(), "wall z", wall[len(X)//2, ::20].round(3))
# paths of the folds: x for each height. The cords run from the sides of the bladder to the umbilicus.
MEDIAL = lambda y: np.interp(y, [.86, .885, .905, .930, .965, 1.000, 1.018], [.0440, .0405, .0345, .0250, .0135, .0045, .0010]) + .0009 * np.sin(y * 210)
LATERAL = lambda y: np.interp(y, [.86, .890, .908, .924, .955, .985, 1.03], [.0600, .0565, .0525, .0475, .0390, .0355, .0345]) + .0007 * np.sin(y * 170 + 1)
ridge = lambda d, w: np.exp(-(np.abs(d) / w)**1.7)
AMP = {"median": lambda y: .0050 * ramp(-y, -1.020, -.985), "medial": lambda y: .0092 * ramp(-y, -1.020, -.960), "lateral": lambda y: .0062 * ramp(-y, -1.000, -.960) * ramp(y, .888, .906)}
WIDE = {"median": .0036, "medial": .0044, "lateral": .0050}
way = lambda x, y, k: np.abs(x) - {"median": 0 * y, "medial": MEDIAL(y), "lateral": LATERAL(y)}[k]
relief = sum(AMP[k](gy) * ridge(way(gx, gy, k), WIDE[k]) for k in AMP)
hollow = lambda x, a, b: np.clip(1 - ((x - (a + b) / 2) / ((b - a) / 2))**2, 0, 1); ax = np.abs(gx)
relief -= .0042 * hollow(ax, 0 * gy, MEDIAL(gy)) * ramp(-gy, -.955, -.915) + .0050 * hollow(ax, MEDIAL(gy), LATERAL(gy)) * ramp(-gy, -.965, -.925) + .0058 * hollow(ax, LATERAL(gy), LATERAL(gy) + .034) * ramp(-gy, -.965, -.925)
relief += .0005 * np.sin(gx * 190 + 2 * np.sin(gy * 60)) * np.sin(gy * 130 + 1.5 * np.sin(gx * 70))
# the floor: over the bladder, with a hollow on each side, then up on the iliac vessels
bx, bz = np.meshgrid(X, Z, indexing="ij"); up = bladder.vertices[bladder.vertices[:, 1] > bladder.bounds[0][1] + .35 * np.ptp(bladder.bounds[:, 1])]
T = cKDTree(up[:, [0, 2]]); d, i = T.query(np.stack([bx.ravel(), bz.ravel()], 1), k=6); near = (up[i, 1] / (d + .0015)).sum(1) / (1 / (d + .0015)).sum(1); near = (near - 1.6 * np.maximum(0, d[:, 0] - .004)).reshape(bx.shape)
side = .8690 + .036 * ramp(np.abs(bx), .046, .092) + .0055 * ridge(np.abs(bx) - .0415, .0050); k_ = .004; floor = gaussian_filter(k_ * np.logaddexp((near + .0020) / k_, side / k_), 1.6)
P = np.minimum(Y[None, :, None] - floor[:, None, :], (wall - relief)[:, :, None] - Z[None, None, :]); P = gaussian_filter(np.clip(P, -.006, .006), 1.15)
M = iso(P, (X, Y, Z), h)
if (M.face_normals * (np.array([0, .96, 0]) - M.triangles_center)).sum(1).mean() < 0: M.invert()
S = (M.vertices, M.vertex_normals, M.faces)
S = cut(*S, lambda v: np.minimum(np.minimum(1.050 + .006 * np.cos(v[:, 0] * 32) - v[:, 1], .0935 + .0015 * np.sin(v[:, 1] * 90) - np.abs(v[:, 0])), v[:, 2] - (.004 + .0035 * np.sin(v[:, 0] * 60) + .020 * ramp(np.abs(v[:, 0]), .05, .09))))
MED = lambda v: np.minimum(np.minimum(.0031 - np.abs(v[:, 0]), 1.008 - v[:, 1]), v[:, 2] - .034)
S = split(S, "median-fold", MED)
S = split(S, "medial-folds", lambda v: np.minimum(.0040 - np.abs(way(v[:, 0], v[:, 1], "medial")), 1.005 - v[:, 1]))
S = split(S, "lateral-folds", lambda v: np.minimum(np.minimum(.0043 - np.abs(way(v[:, 0], v[:, 1], "lateral")), .992 - v[:, 1]), v[:, 1] - .893))
ahead = lambda v: v[:, 2] - .040
S = split(S, "supravesical-fossae", lambda v: np.minimum(np.minimum(-way(v[:, 0], v[:, 1], "medial"), .9340 - 6 * (np.abs(v[:, 0]) - .012)**2 - v[:, 1]), ahead(v)))
S = split(S, "medial-inguinal-fossae", lambda v: np.minimum(np.minimum(-way(v[:, 0], v[:, 1], "lateral"), .9500 - .020 * np.abs(2 * (np.abs(v[:, 0]) - MEDIAL(v[:, 1])) / (LATERAL(v[:, 1]) - MEDIAL(v[:, 1])) - 1)**2 - v[:, 1]), np.minimum(way(v[:, 0], v[:, 1], "medial"), v[:, 1] - .884)))
S = split(S, "lateral-inguinal-fossae", lambda v: np.minimum(way(v[:, 0], v[:, 1], "lateral"), 1 - ((np.abs(v[:, 0]) - LATERAL(v[:, 1]) - .004) / .026)**2 - ((v[:, 1] - .922) / .024)**2))
keep("anterior-wall-inside", *S)
# the thickness of the wall: muscle, cut along the edge as on the plates
wx, wy = np.linspace(-.0935, .0935, 90), np.linspace(0, 1, 70); qx, qt = np.meshgrid(wx, wy, indexing="ij"); foot = .8760 + .0340 * ramp(np.abs(qx), .046, .092); qy = foot + qt * (1.050 + .006 * np.cos(qx * 32) - foot)
back_ = gaussian_filter(wall + np.maximum(0, -relief), 2.); W = LinearNDInterpolator(np.stack([gx.ravel(), gy.ravel()], 1), back_.ravel())(qx, qy)
base = np.stack([qx, qy, W], -1); n = np.cross(np.gradient(base, axis=0), np.gradient(base, axis=1)); n /= np.linalg.norm(n, axis=-1)[..., None]
layers = [(.0016, .0042, "wall-transversus"), (.0042, .0082, "wall-muscle"), (.0082, .0140, "wall-fat")]
for a, b, name in layers:
    I_, O_ = base + n * a, base + n * b * (1 + .06 * np.sin(qx * 140 + qy * 90))[..., None]; r, c = qx.shape; idx = np.arange(r * c).reshape(r, c); quad = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4); tri = np.vstack([quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]]); e = np.concatenate([idx[:, 0], idx[-1, 1:], idx[-2::-1, -1], idx[0, -2:0:-1]])
    V = np.vstack([O_.reshape(-1, 3), I_.reshape(-1, 3)]); F = np.vstack([tri, tri[:, ::-1] + r * c]); N = np.vstack([n.reshape(-1, 3), -n.reshape(-1, 3)]); OUT.setdefault("anterior-wall-cut" if name != "wall-fat" else "anterior-wall-fat", []).append((V, N, F))
    a_, b_ = O_.reshape(-1, 3)[e], I_.reshape(-1, 3)[e]; m = len(e); RV, RF = [], []
    for j in range(m): q = (j + 1) % m; RV += [a_[j], a_[q], b_[q], b_[j]]; RF += [(4 * j, 4 * j + 2, 4 * j + 1), (4 * j, 4 * j + 3, 4 * j + 2)]
    RV, RF = np.array(RV), np.array(RF); rn = np.cross(RV[RF[:, 1]] - RV[RF[:, 0]], RV[RF[:, 2]] - RV[RF[:, 0]]); rn = np.repeat(rn[::2], 4, 0); rn /= np.linalg.norm(rn, axis=1)[:, None] + 1e-12
    out_ = np.sign((rn * (RV - np.array([0, .965, .05]))).sum(1))[:, None]; rn = rn * np.where(out_ == 0, 1, out_); fl = (out_[RF[:, 0], 0] < 0); RF[fl] = RF[fl][:, ::-1]; OUT["anterior-wall-cut" if name != "wall-fat" else "anterior-wall-fat"].append((RV, rn, RF))

# ---------------------------------------------------------------- the back wall, once the intestine is lifted away
p = source("91:posterior-peritoneum").vertices; p = p[np.abs(p[:, 0]) < .088]; Q = NearestNDInterpolator(p[:, :2], p[:, 2])
X, Y, Z = np.arange(-.136, .1361, .0016), np.arange(.930, 1.122, .0016), np.arange(-.050, .075, .0016); gx, gy = np.meshgrid(X, Y, indexing="ij")
flank = lambda y: .1270 + .0030 * np.sin((y - .93) * 17); back = gaussian_filter(Q(np.clip(gx, -.084, .084), gy), 5.)
behind = ramp(np.abs(gx), .060, .088); back = back * (1 - behind) + (-.0150 + .0030 * np.cos((gy - 1.02) * 25)) * behind   # behind the colon
back += .0090 * ramp(np.abs(gx), .096, .104) - .0120 * np.exp(-((np.abs(gx) - .1140) / .0065)**2)                          # the groove beside it
r_ = source("90:mesentery-root").vertices; ys = np.linspace(.967, 1.084, 26); line_ = np.array([r_[np.abs(r_[:, 1] - y) < .005].mean(0) for y in ys]); line_[:, 1] = ys; line_ = np.vstack([line_, [[.0100, 1.0870, .0500], [.0190, 1.0885, .0495], [.0260, 1.0890, .0480]]]); line_ = gaussian_filter(line_, (1.2, 0))
fine = np.array([np.interp(np.linspace(0, len(line_) - 1, 400), np.arange(len(line_)), line_[:, i]) for i in range(3)]).T; fine[:, :2] += .0007 * np.stack([np.sin(np.linspace(0, 26, 400)), np.cos(np.linspace(0, 22, 400))], 1); TR = cKDTree(fine[:, :2]); tg = np.gradient(fine[:, :2], axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]


def root(xy):
    """Distance to the root of the mesentery, and its side: positive on the left of the patient."""
    d, i = TR.query(xy); w = xy - fine[i, :2]; return d, tg[i, 1] * w[:, 0] - tg[i, 0] * w[:, 1], i


d, s_, i = root(np.stack([gx.ravel(), gy.ravel()], 1)); d = d.reshape(gx.shape); top_ = fine[i, 2].reshape(gx.shape); crest_ = ridge(d, .0042); soft = np.exp(-(d / .020)**2)
back = back * (1 - soft) + np.maximum(back, top_ - .0110) * soft; back = back * (1 - crest_) + np.maximum(back, top_ + .0010) * crest_
pit = np.exp(-(((gx - .0290) / .0060)**2 + ((gy - .9700) / .0085)**2)**1.3); back -= .0120 * pit                                 # the intersigmoid recess
back += .0005 * np.sin(gx * 170 + 2 * np.sin(gy * 60)) * np.sin(gy * 120 + 1.5 * np.sin(gx * 60))
P = np.minimum(Z[None, None, :] - back[:, :, None], (flank(gy) - np.abs(gx))[:, :, None]); P = gaussian_filter(np.clip(P, -.006, .006), 1.1); M = iso(P, (X, Y, Z), .0016)
if (M.face_normals * (np.array([0, 1.02, .09]) - M.triangles_center)).sum(1).mean() < 0: M.invert()
rim = lambda x, y: .0300 + .0030 * np.sin(y * 45) ; S = cut(M.vertices, M.vertex_normals, M.faces, lambda v: np.minimum(np.minimum(v[:, 1] - .936 - .004 * np.sin(v[:, 0] * 50), 1.1120 + .003 * np.sin(v[:, 0] * 40) - v[:, 1]), np.where(np.abs(v[:, 0]) > .100, rim(v[:, 0], v[:, 1]) - v[:, 2], .05)))
S = split(S, "mesentery-root", lambda v: .0030 - root(v[:, :2])[0])
S = split(S, "intersigmoid-recess", lambda v: 1 - ((v[:, 0] - .0290) / .0070)**2 - ((v[:, 1] - .9700) / .0100)**2)
long_ = lambda v: np.minimum(v[:, 1] - .9500, 1.0960 - v[:, 1])
for s, name in ((-1, "right-gutter"), (1, "left-gutter")): S = split(S, name, lambda v: np.minimum(np.minimum(s * v[:, 0] - .1010, .0120 - v[:, 2]), long_(v)))
between = lambda v: np.minimum(.0800 - np.abs(v[:, 0]), 1.0930 - v[:, 1])
S = split(S, "right-mesenteric-space", lambda v: np.minimum(between(v), -root(v[:, :2])[1]))
S = split(S, "left-mesenteric-space", lambda v: np.minimum(between(v), np.minimum(root(v[:, :2])[1], v[:, 1] - .9480 - .004 * np.cos(v[:, 0] * 50))))
keep("posterior-wall-inside", *S)
# the flanks, cut: muscle, then fat
for s in (1, -1):
    ys, zs = np.linspace(.938, 1.111, 70), np.linspace(0, 1, 26); qy, qt = np.meshgrid(ys, zs, indexing="ij")
    for a, b, name in ((.0022, .0072, "flank-muscles"), (.0072, .0140, "flank-fat")):
        bend = .0035 * (1 - qt)**2.2; qz = -.0120 + qt * (rim(0, qy) + .0120); F_ = [np.stack([s * (flank(qy) + o * (1 + .05 * np.sin(qy * 160 + qz * 120)) - bend), qy, qz - o * .55 * (1 - qt)], -1) for o in (b, a)]
        r, c = qy.shape; idx = np.arange(r * c).reshape(r, c); quad = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4); tri = np.vstack([quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]]); e = np.concatenate([idx[:, 0], idx[-1, 1:], idx[-2::-1, -1], idx[0, -2:0:-1]])
        for G_, sg in ((F_[0], 1), (F_[1], -1)):
            V = G_.reshape(-1, 3); n = np.cross(np.gradient(G_, axis=0), np.gradient(G_, axis=1)).reshape(-1, 3); n /= np.linalg.norm(n, axis=1)[:, None]; want = np.sign((n * [s * sg, 0, 0]).sum(1).mean()); n *= want; fc = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]]); ok = (fc * n[tri[:, 0]]).sum(1).mean() > 0; OUT.setdefault(name, []).append((V, n, tri if ok else tri[:, ::-1]))
        a_, b_ = F_[0].reshape(-1, 3)[e], F_[1].reshape(-1, 3)[e]; mid = F_[0].reshape(-1, 3).mean(0)
        for j in range(len(e)):
            q = (j + 1) % len(e); V = np.array([a_[j], a_[q], b_[q], b_[j]]); n = np.cross(V[1] - V[0], V[3] - V[0]); n /= np.linalg.norm(n) + 1e-12; g = np.sign(n @ (V.mean(0) - mid)) or 1; T_ = np.array([(0, 1, 2), (0, 2, 3)]); OUT[name].append((V, np.repeat((n * g)[None], 4, 0), T_ if g > 0 else T_[:, ::-1]))
write(os.path.join(HERE, "parts", "93 BAMS cloths.glb"))
