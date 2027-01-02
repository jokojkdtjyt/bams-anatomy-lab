"""The wall of the small intestine, cut, with one villus opened: for "Intestinal digestion and absorption".

Sculpted by BAMS after histology plates and medical illustrations (looked at, never copied). Writes bams-anatomy-lab/public/door/villus.glb
One unit is not a real size: the villi are much enlarged beside the muscles. x across, y towards the lumen, z to the reader.
  python make_villus.py
"""
import os, json, struct
import numpy as np, trimesh, fast_simplification as fs
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes, find_contours

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = {}; TAU = 2 * np.pi; rng = np.random.default_rng(7)
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12); ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)**2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def put(name, V, F, N=None, light=None):
    V, F = np.asarray(V, float), np.asarray(F, int)
    if light and len(F) > light: V, F = fs.simplify(V.astype(np.float32), F.astype(np.int32), 1 - light / len(F)); V = V.astype(float); N = None
    if N is None: N = np.asarray(trimesh.Trimesh(V, F, process=False).vertex_normals)
    OUT.setdefault(name, []).append((V, N, F))
def hose(name, P, r, n=60, k=12, caps=True):
    P = np.array(P, float); t, _ = splprep(P.T, s=0, k=min(3, len(P) - 1)); C = np.array(splev(np.linspace(0, 1, n), t)).T; T = unit(np.gradient(C, axis=0)); a = np.cross(T[0], [.3, .2, 1.]); N = [unit(a)]
    for q in T[1:]: a = N[-1] - q * (N[-1] @ q); N.append(unit(a))
    N = np.array(N); B = np.cross(T, N); R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r) if np.ndim(r) else np.full(n, float(r)); a = np.linspace(0, TAU, k, endpoint=False); D = N[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]
    V = (C[:, None] + D * R[:, None, None]).reshape(-1, 3); i = np.arange(n * k).reshape(n, k); j = np.roll(i, -1, 1); q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); F = [*q[:, [0, 1, 2]], *q[:, [0, 2, 3]]]; N_ = D.reshape(-1, 3)
    if caps:
        for e, s in ((0, -1), (n - 1, 1)):
            V = np.vstack([V, C[e] + T[e] * s * R[e] * .7]); N_ = np.vstack([N_, T[e] * s]); c = len(V) - 1; F += [(c, j[e, m], i[e, m]) if s < 0 else (c, i[e, m], j[e, m]) for m in range(k)]
    put(name, V, np.array(F), N_); return C

# ------------------------------------------------------------ the shape of the mucosa: villi that rise, crypts that go down
ZF, TALL, STEP, THIN = .050, .112, .0400, .0060; h = .00125
X, Y, Z = np.arange(-.1040, .1041, h), np.arange(-.050, .1351, h), np.arange(-.092, .0551, h); gx, gy, gz = np.meshgrid(X, Y, Z, indexing="ij")
VILLI = [(k * STEP + (0 if k == 0 else rng.uniform(-.003, .003)), ZF - .0005, TALL * (1.04 if k == 0 else rng.uniform(.84, .98)), .0152 if k == 0 else rng.uniform(.0138, .0148), 0 if k == 0 else rng.uniform(-.03, .03)) for k in range(-2, 3)]
for r, z in enumerate((ZF - .038, ZF - .074, ZF - .110, ZF - .146)):
    for k in (range(-2, 2) if r % 2 == 0 else range(-3, 2)): VILLI.append(((k + .5 + (.5 if r % 2 else 0)) * STEP + rng.uniform(-.003, .003), z + rng.uniform(-.004, .004), TALL * rng.uniform(.80, 1.02), rng.uniform(.0135, .0160), rng.uniform(-.08, .08)))
CRYPTS = [((k + .5) * STEP + rng.uniform(-.0015, .0015), ZF - .0005, rng.uniform(-.0285, -.0250)) for k in range(-2, 2)]
field = -gy
for x, z, top, r, lean in VILLI:
    t = np.clip(gy / (top - r), 0, 1); wide = r * (1.08 - .17 * t + .025 * np.sin(t * 8 + x * 90)); d = wide * (1 - .10 * np.clip((gy - top + 2.2 * r) / (2.2 * r), 0, 1)) - np.sqrt((gx - x - lean * gy - .0016 * np.sin(gy * 62 + x * 50))**2 + ((gz - z) / 1.06)**2 + np.maximum(0, gy - (top - r))**2 * 1.0 + np.minimum(0, gy + .012)**2); k_ = .0050; e = np.clip(.5 + .5 * (d - field) / k_, 0, 1); field = field * (1 - e) + d * e + k_ * e * (1 - e)
for x, z, low in CRYPTS:
    d = np.sqrt((gx - x - .0012 * np.sin(gy * 170))**2 + (gz - z)**2 + np.minimum(0, gy - low)**2) - (.0020 + .0036 * ramp(gy, -.010, .006) + .0006 * ramp(-gy, .014, .024)); k_ = .0024; e = np.clip(.5 + .5 * (-d + field) / k_, 0, 1) * (gy < .016); field = np.where(gy < .016, field * (1 - e) + d * e - k_ * e * (1 - e), field)
pit = .00042 * (np.sin(gx * 1900) * np.sin(gz * 1900 + 1) + np.sin(gy * 1700 + 2 * np.sin(gx * 300)) * .6)                     # the cells seen from above
box = np.minimum(np.minimum(.0995 - np.abs(gx), gz + .0885), ZF - .0026 - gz); mm = lambda x, z: -.0345 + .0012 * np.sin(x * 70) + .0008 * np.sin(z * 90 + 1)
def solid(name, f, light):
    V, F, _, _ = marching_cubes(np.pad(f, 1, constant_values=-1.), 0); V = (V - 1) * h + [X[0], Y[0], Z[0]]; m = trimesh.Trimesh(V, F, process=False); m.fix_normals(); trimesh.smoothing.filter_taubin(m, lamb=.4, nu=.43, iterations=3); put(name, m.vertices, m.faces, light=light)
dist = gaussian_filter(field, .6); inner = dist - THIN
solid("epithelium", np.minimum(np.minimum(dist + pit, .0006 - inner), np.minimum(box, gy - mm(gx, gz) - .0042)), 110000)
open_ = ZF - .0078 - gz; solid("lamina-propria", np.minimum(np.minimum(inner, np.minimum(.0993 - np.abs(gx), gz + .0883)), np.minimum(open_, gy - mm(gx, gz))), 34000)

# ------------------------------------------------------------ the cut edge: every cell of the epithelium, one by one
iz = int(round((ZF - .0005 - Z[0]) / h)); lines = [c for c in find_contours(dist[:, :, iz], 0) if len(c) > 200]; cells = 0
for c in lines:
    P = c * h + [X[0], Y[0]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = int(s[-1] / .00285); u = np.linspace(0, s[-1], n * 4 + 1); P = np.stack([gaussian_filter(np.interp(u, s, P[:, k]), 2.) for k in (0, 1)], 1); T = unit(np.gradient(P, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1)
    probe = P + N * .002; val = np.array([dist[int(round((a - X[0]) / h)) % len(X), min(len(Y) - 1, max(0, int(round((b - Y[0]) / h)))), iz] for a, b in probe]); N *= np.where(np.median(val) > 0, 1, -1)   # N points into the tissue
    keep = lambda p: abs(p[0]) < .0985 and p[1] > -.0305; next_goblet = 5
    for i in range(0, len(P) - 4, 4):
        if not (keep(P[i]) and keep(P[i + 4])): continue
        a, b, na, nb = P[i], P[i + 4], N[i], N[i + 4]; mid, nm = P[i + 2], unit(N[i + 2]); deep = THIN * (1 if mid[1] > .004 else .86); cells += 1; goblet = cells == next_goblet or False
        next_goblet = next_goblet + int(rng.integers(6, 11)) if goblet else next_goblet
        def block(name, lo, hi, side, front, soft=.16, wid=(1, 1)):
            """One cell, from depth lo to hi, with soft edges."""
            q0, q1 = mid + nm * deep * lo, mid + nm * deep * hi; tw = unit(b - a); w0, w1 = [np.linalg.norm((b + nb * deep * v) - (a + na * deep * v)) / 2 * side * w for v, w in ((lo, wid[0]), (hi, wid[1]))]
            ring = lambda k, z: [[*(q0 - tw * w0 * k + nm * deep * (1 - k) * .25), z], [*(q0 + tw * w0 * k + nm * deep * (1 - k) * .25), z], [*(q1 + tw * w1 * k - nm * deep * (1 - k) * .25), z], [*(q1 - tw * w1 * k - nm * deep * (1 - k) * .25), z]]
            V = np.array(ring(1, ZF - .0042) + ring(1, front - .0009) + ring(1 - soft, front) + [[*((q0 + q1) / 2), front + .0005]]); F = [(r * 4 + k, r * 4 + (k + 1) % 4, (r + 1) * 4 + (k + 1) % 4) for r in (0, 1) for k in range(4)] + [(r * 4 + k, (r + 1) * 4 + (k + 1) % 4, (r + 1) * 4 + k) for r in (0, 1) for k in range(4)] + [(8, 9, 12), (9, 10, 12), (10, 11, 12), (11, 8, 12)]
            m = trimesh.Trimesh(V, F, process=False); s_ = (np.cross(V[9] - V[8], V[10] - V[8]))[2]; F = np.array(F) if s_ > 0 else np.array(F)[:, ::-1]; put(name, V, F)
        lift = ZF + .0006 * np.sin(cells * 2.1)
        if goblet: block("goblet-cells", .02, .66, .97, lift + .0009, .22, (.72, 1.12)); block("enterocytes", .64, .99, .80, lift, .2, (1, .6))
        else: block("enterocytes", .05, .99, .95, lift)
        c3 = np.array([*(mid + nm * deep * (.80 if goblet else .70)), lift + .0002]); s_ = trimesh.creation.icosphere(subdivisions=1, radius=1); ax = np.array([nm[0], nm[1], 0]); sd = np.array([-nm[1], nm[0], 0]); V = c3 + s_.vertices[:, :1] * ax * .00105 + s_.vertices[:, 1:2] * sd * .00062 + s_.vertices[:, 2:] * np.array([0, 0, 1]) * .0006; put("cell-nuclei", V, s_.faces)
    # the brush border: one fringe along the free face of the cells
    run_ = [i for i in range(len(P)) if keep(P[i]) and P[i][1] > .0015]; cutp = np.split(np.array(run_), np.where(np.diff(run_) > 1)[0] + 1) if run_ else []
    for g in cutp:
        if len(g) < 12: continue
        ss = np.linspace(0, len(g) - 1, len(g) * 3); Q = np.stack([np.interp(ss, np.arange(len(g)), P[g, k]) for k in (0, 1)], 1); M = unit(np.stack([np.interp(ss, np.arange(len(g)), N[g, k]) for k in (0, 1)], 1)); tall = .00105 * (1 + .16 * np.where(np.arange(len(ss)) % 2, 1, -1)); zf_ = np.full(len(ss), ZF + .0007)
        rows = [np.c_[Q - M * tall[:, None], zf_ - .0040], np.c_[Q - M * tall[:, None], zf_ - .0003], np.c_[Q - M * tall[:, None] * .8, zf_], np.c_[Q + M * .0003, zf_], np.c_[Q + M * .0003, zf_ - .0040]]; V = np.array(rows).reshape(-1, 3); m_ = len(ss); i = np.arange(len(rows) * m_).reshape(len(rows), m_); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); F = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); mesh_ = trimesh.Trimesh(V, F, process=False); mid_ = (np.abs(mesh_.face_normals[:, 2]) > .9); F = F[:, ::-1] if mesh_.face_normals[mid_, 2].mean() < 0 else F; put("villus-brush", V, F)
print("cells", cells)

# ------------------------------------------------------------ vessels: in each opened villus, then in the submucosa
ROADS = {"fat": [], "sugar": []}; zi = ZF - .0052
for n, (x, z, top, r, lean) in enumerate(VILLI[:5]):
    if abs(x) > .108: continue
    at = lambda y: x + lean * y + .0016 * np.sin(y * 62 + x * 50); big = abs(x) < .001
    ly = [-.0560, -.0400, -.0270, -.006, .02, .045, top - r - .020, top - r - .008]; C = hose("lacteal", [[at(y) + .0008 * np.sin(y * 130) + (.0030 if y < -.05 else 0), y, zi - (.0012 if y < 0 else 0) + (.004 if y < -.03 else 0)] for y in ly], [.0021, .0020, .0019, .0021, .0023, .0024, .0027, .0021], 80, 14)
    hw = lambda y: (r - THIN - .0020) * (1 - .10 * np.clip(y / top, 0, 1)) * np.sqrt(np.clip(1 - np.clip((y - (top - r)) / (r - THIN - .001), 0, 1)**2, 0, 1)); tip = top - THIN - .0030
    A = [[x - .012 if y < -.05 else at(y) - hw(max(y, 0)) * (.80 if y > 0 else .62), y, zi + (.0045 if y < -.03 else .0004)] for y in (-.0520, -.0400, -.024, -.004, .018, .042, .064, top - r)]; B = [[x + .014 if y < -.06 else at(y) + hw(max(y, 0)) * (.80 if y > 0 else .62), y, zi + (.0045 if y < -.03 else .0004)] for y in (-.0655, -.0420, -.024, -.004, .018, .042, .064, top - r)]
    hose("villus-artery", A, [.00135, .0012, .0011, .0010, .00095, .0009, .00085, .0007], 70, 10); hose("villus-vein", B, [.0019, .0017, .0015, .0014, .0013, .0012, .0010, .0008], 70, 10)
    levels = np.arange(.006, top - r + .004, .0078 if big else .0100); last = None
    for j, y in enumerate(levels):
        w = hw(y) * .82; xs = np.linspace(-1, 1, 7); wav = np.array([0, .0016, -.0010, .0014, -.0012, .0010, 0]) * (1 if j % 2 else -1); row = np.stack([at(y) + xs * w, y + wav + .0022 * xs, np.full(7, zi - .0022 + .0024 * np.abs(xs)**2)], 1); hose("villus-capillaries", row, .00056, 26, 7, False)
        if last is not None:
            for k in ((1, 2), (4, 5), (2, 1), (5, 4))[j % 2 * 2:j % 2 * 2 + 2]: hose("villus-capillaries", [last[k[0]], (last[k[0]] + row[k[1]]) / 2 + [.0004, 0, .0004], row[k[1]]], .00050, 9, 7, False)
        last = row
    for q in (1, .62): hose("villus-capillaries", [[at(top - r) + np.cos(a) * hw(top - r) * .82 * q, top - r + np.sin(a) * (tip - (top - r)) * (.96 if q == 1 else .5), zi - .0004] for a in np.linspace(np.pi, 0, 7)], .00062, 34, 7, False)
    if abs(x) < .07:
        for s in (-1, 1):
            for y in (.030, .058, .084):
                if y > top - r: continue
                o = [at(y) + s * (r + .020), y + .010, ZF + .0030]; w = [at(y) + s * (r * .95), y + .002, ZF + .0026]; i_ = [at(y) + s * (r - THIN - .0008), y, ZF - .001]
                ROADS["fat"].append([o, w, i_, [at(y) + s * .003, y - .004, zi + .0030], [at(y - .02), y - .020, zi + .0032], [at(0), 0, zi + .0036], [at(-.03), -.030, zi + .0036], [at(-.05) + .003, -.0560, ZF + .0060], [x - .026, -.0570, ZF + .0060]])
                v = at(y) + hw(y) * .8; ROADS["sugar"].append([o, w, i_, [at(y) + s * hw(y) * .8, y - .002, zi + .0016], [at(y) + .2 * s * hw(y), y - .004, zi + .0010], [v, y - .010, zi + .0024], [at(0) + hw(0) * .7, 0, zi + .0030], [at(-.03) + hw(0) * .62, -.030, zi + .0040], [x + .014, -.0655, ZF + .0070], [x + .038, -.0675, ZF + .0070]])
run = lambda y, amp, ph, z: [[x, y + amp * np.sin(x * 26 + ph), z] for x in np.linspace(-.0992, .0992, 9)]
hose("submucosal-artery", run(-.0530, .0016, 0, ZF - .0006), .0032, 120, 16); hose("submucosal-vein", run(-.0668, .0016, 1, ZF - .0008), .0043, 120, 16); hose("submucosal-lymph", run(-.0590, .0014, 2.2, ZF - .0004), .0025, 120, 14)

# ------------------------------------------------------------ the layers under the mucosa, with their fibres on the cut faces
def face(name, O, U, V_, nu, nv, bump):
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij"); O, U, V_ = map(np.array, (O, U, V_)); n = unit(np.cross(U, V_)); P = (O + U * u[..., None] + V_ * v[..., None] + n * bump(u, v)[..., None]).reshape(-1, 3); i = np.arange(nu * nv).reshape(nu, nv); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); put(name, P, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))
L, D = .1990, .1385; x0, zb = -L / 2, ZF - D
def ends(n, m, amp, seed):
    p = np.random.default_rng(seed).uniform(0, 1, (n, 2)); T_ = cKDTree(p * [L, m])
    def f(u, v): d = T_.query(np.stack([u.ravel() * L, v.ravel() * m], 1), k=2)[0]; return (amp * np.sqrt(np.clip((d[:, 1] - d[:, 0]) / .0032, 0, 1))).reshape(u.shape)
    return f
waves = lambda n, amp, k=7: lambda u, v: amp * (np.abs(np.sin(np.pi * n * (v + .030 * np.sin(u * k * 2) + .015 * np.sin(u * 31))))**.6 + .25 * np.sin(u * 120 + 9 * np.sin(v * 20)))
loose = lambda u, v: .0007 * np.sin(u * 60 + 6 * np.sin(v * 9)) * np.sin(v * 30 + 5 * np.sin(u * 22)) + .0004 * np.sin(u * 170 + 9 * v) ; none = lambda u, v: 0 * u
def layer(name, y0, y1, front, side, nu=220, nv=34):
    H = y1 - y0; face(name, [x0, y0, ZF - .0012], [L, 0, 0], [0, H, 0], nu, nv, front); face(name, [x0 + L, y0, ZF - .0012], [0, 0, -D], [0, H, 0], 90, nv, side); face(name, [x0, y0, zb], [0, 0, D - .0012], [0, H, 0], 90, nv, side); face(name, [x0 + L, y0, zb], [-L, 0, 0], [0, H, 0], 8, 4, none); face(name, [x0, y1, ZF - .0012], [L, 0, 0], [0, 0, -D], 8, 8, none); face(name, [x0, y0, zb], [L, 0, 0], [0, 0, D - .0012], 8, 8, none)
layer("muscularis-mucosae", -.0405, -.0338, waves(3, .0008), waves(3, .0006), 200, 20); layer("submucosa", -.0755, -.0400, loose, loose); layer("circular-muscle", -.1060, -.0752, waves(7, .0017), ends(70, .0308, .0016, 2)); layer("longitudinal-muscle", -.1290, -.1062, ends(210, .0228, .0017, 3), waves(5, .0015), 260, 40); layer("serosa", -.1330, -.1292, none, none, 60, 8)

# empty frames, never drawn: they only tell the camera where to go
for name, x0_, x1_, y0_, y1_ in (("frame-villus", -.030, .030, -.036, .120), ("frame-cells", -.0235, .0015, .068, .094)): put(name, [[x0_, y0_, ZF], [x1_, y0_, ZF], [x1_, y1_, ZF], [x0_, y1_, ZF]], [(0, 1, 2), (0, 2, 3)])

doc = {"asset": {"version": "2.0", "copyright": "BAMS, CC BY-SA 4.0"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "accessors": [], "bufferViews": []}; out = bytearray()
def add(a, kind, comp, target, bounds=False):
    doc["bufferViews"].append({"buffer": 0, "byteOffset": len(out), "byteLength": a.nbytes, "target": target}); e = {"bufferView": len(doc["bufferViews"]) - 1, "componentType": comp, "count": len(a), "type": kind}
    if bounds: e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
    doc["accessors"].append(e); out.extend(a.tobytes()); out.extend(b"\0" * (-len(out) % 4)); return len(doc["accessors"]) - 1
for name, K in OUT.items():
    k = np.cumsum([0] + [len(v) for v, _, _ in K]); V, N, F = np.vstack([v for v, _, _ in K]), np.vstack([n for _, n, _ in K]), np.vstack([f + a for (_, _, f), a in zip(K, k)]); assert np.isfinite(V).all() and np.isfinite(N).all(), name
    doc["meshes"].append({"primitives": [{"attributes": {"POSITION": add(V.astype(np.float32), "VEC3", 5126, 34962, True), "NORMAL": add(N.astype(np.float32), "VEC3", 5126, 34962)}, "indices": add(F.reshape(-1, 1).astype(np.uint32), "SCALAR", 5125, 34963), "mode": 4}]}); doc["nodes"].append({"name": name, "mesh": len(doc["meshes"]) - 1}); doc["scenes"][0]["nodes"].append(len(doc["nodes"]) - 1); print(name, len(F))
doc["buffers"] = [{"byteLength": len(out)}]; head = json.dumps(doc, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4); path = os.environ.get("VILLUS", "/tmp/villus.glb")
open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(out)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(out), 0x004E4942) + out)
json.dump({k: np.round(v, 4).tolist() for k, v in ROADS.items()}, open(os.path.join(HERE, "..", "bams-anatomy-lab", "src", "gut", "roads.json"), "w"), separators=(",", ":")); print({k: len(v) for k, v in ROADS.items()}, len(out))
