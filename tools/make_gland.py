"""The mucosa of the body of the stomach, cut, with its glands opened: for "Gastric physiology".

Sculpted by BAMS after histology plates and medical illustrations (looked at, never copied). Shares the helpers of make_villus.py. Sizes are not to scale.
  GLAND=/tmp/gland.glb python make_gland.py      then: npx @gltf-transform/cli meshopt /tmp/gland.glb bams-anatomy-lab/public/door/gland.glb
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__)); T = open(os.path.join(HERE, "make_villus.py")).read(); __file__ = os.path.join(HERE, "make_villus.py")
exec(compile(T[:T.index("# ------------------------------------------------------------ the shape of the mucosa")], "helpers", "exec")); face_ = T[T.index("def face(name"):T.index('layer("muscularis-mucosae"')]
ZF, h = .050, .00125; X, Y, Z = np.arange(-.1040, .1041, h), np.arange(-.1500, .0161, h), np.arange(-.088, .0551, h); gx, gy, gz = np.meshgrid(X, Y, Z, indexing="ij")
# pits and glands: one pit, then two tubes that go down, slightly winding, a little wider at the base
STEP = .0500; PITS = [(k * STEP, ZF - .0005, 0 if k == 0 else rng.uniform(-.5, .5)) for k in (-1.5, -.5, .5, 1.5)]
for r, z in enumerate((ZF - .045, ZF - .090)): PITS += [((k + (0 if r % 2 == 0 else .5)) * STEP + rng.uniform(-.003, .003), z, rng.uniform(-1, 1)) for k in ((-1, 0, 1, 2) if r % 2 else (-1.0, 0, 1.0, 1.9))]
top = -.0035 * np.cos(gx * TAU / STEP + np.pi) * np.exp(-((gz - ZF) / .06)**2) + .0012 * np.sin(gx * 60 + gz * 40); field = top - gy
def tubes(x, z, ph, front):
    """Centres of the two branches at each height."""
    d = ramp(-gy, .034, .060); s = .0086 * d + .0018 * np.sin(gy * 75 + ph) * d; return (x - s + .0010 * np.sin(gy * 60 + ph), x + s + .0010 * np.sin(gy * 52 + ph + 1)), z
LOW = -.1290
for x, z, ph in PITS:
    (c1, c2), cz = tubes(x, z, ph, True); pit = .0016 + .0052 * ramp(gy, -.040, -.004) + .0060 * ramp(gy, -.010, .006)
    for c in (c1, c2):
        lumen = np.where(gy > -.036, pit, .0016 + .0006 * ramp(-gy, .100, .122)); d = np.sqrt((gx - c)**2 + (gz - cz)**2 + np.minimum(0, gy - LOW)**2) - lumen; k_ = .0026; e = np.clip(.5 + .5 * (-d + field) / k_, 0, 1); field = field * (1 - e) + d * e - k_ * e * (1 - e)
THIN = .0062; dist = gaussian_filter(field, .6); inner = dist - THIN - .0016 * ramp(-gy, .036, .050); mm = lambda x, z: -.1420 + .0012 * np.sin(x * 70) + .0008 * np.sin(z * 90 + 1)
pit_ = .00042 * (np.sin(gx * 1900) * np.sin(gz * 1900 + 1) + .6 * np.sin(gy * 1700 + 2 * np.sin(gx * 300))); box = np.minimum(np.minimum(.0995 - np.abs(gx), gz + .0845), ZF - .0030 - gz)
def solid(name, f, light):
    V, F, _, _ = marching_cubes(np.pad(f, 1, constant_values=-1.), 0); V = (V - 1) * h + [X[0], Y[0], Z[0]]; m = trimesh.Trimesh(V, F, process=False); m.fix_normals(); trimesh.smoothing.filter_taubin(m, lamb=.4, nu=.43, iterations=3); put(name, m.vertices, m.faces, light=light)
solid("gastric-pits", np.minimum(np.minimum(dist + pit_, .0006 - inner), np.minimum(box, gy + .0420)), 70000)
solid("gland-wall", np.minimum(np.minimum(dist + pit_ * .5, .0006 - inner), np.minimum(box, -.0424 - gy)), 60000)
solid("gland-lamina", np.minimum(np.minimum(inner, np.minimum(.0993 - np.abs(gx), gz + .0843)), np.minimum(ZF - .0052 - gz, gy - mm(gx, gz))), 30000)

# every cell on the cut edge: mucous cells above, neck cells, then parietal cells (large, triangular) and chief cells (at the base)
iz = int(round((ZF - .0005 - Z[0]) / h)); ACID, PEPSIN, count = [], [], {}
for c in [c for c in find_contours(dist[:, :, iz], 0) if len(c) > 60]:
    P = c * h + [X[0], Y[0]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, s[-1], int(s[-1] / .0004) + 1); P = np.stack([gaussian_filter(np.interp(u, s, P[:, k]), 2.) for k in (0, 1)], 1); N = unit(np.gradient(P, axis=0)); N = np.stack([-N[:, 1], N[:, 0]], 1)
    q = P + N * .002; val = [dist[min(len(X) - 1, max(0, int(round((a - X[0]) / h)))), min(len(Y) - 1, max(0, int(round((b - Y[0]) / h)))), iz] for a, b in q]; N *= 1 if np.median(val) > 0 else -1; i, turn = 0, 0
    while i < len(P) - 30:
        y = P[i][1]; turn += 1
        if y > -.034: kind, w = "mucous-cell", 7
        elif y > -.052: kind, w = ("parietal-cell", 17) if turn % 5 == 0 else ("neck-cells", 8)
        elif y > -.096: kind, w = ("parietal-cell", 18) if turn % 5 in (0, 2) else ("ecl-cell", 9) if turn % 23 == 7 else ("chief-cell", 9) if y < -.072 else ("neck-cells", 8)
        else: kind, w = ("parietal-cell", 17) if turn % 7 == 0 else ("ecl-cell", 9) if turn % 19 == 4 else ("d-cell", 9) if turn % 23 == 11 else ("chief-cell", 9)
        j = min(i + w, len(P) - 1); mid = P[(i + j) // 2]
        if abs(mid[0]) > .0985 or mid[1] < -.1405: i = j; continue
        nm = unit(N[(i + j) // 2]); tw = np.array([-nm[1], nm[0]]); tw *= np.sign(tw @ (P[j] - P[i]) or 1); wide = np.linalg.norm(P[j] - P[i]) / 2; big = kind == "parietal-cell"; deep = THIN + (.0016 if y < -.040 else 0) + (.0026 if big else 0); count[kind] = count.get(kind, 0) + 1
        # outline of the cell in its own axes: a = across, b = depth (0 at the lumen, 1 at the foot)
        a = np.linspace(0, TAU, 22, endpoint=False)
        if big: b = .5 - .5 * np.cos(a); pts = np.stack([np.sin(a) * wide * (.34 + .82 * b) * 1.02, b * deep], 1)          # a fat triangle with its foot outside
        else: k_ = 3.4; r_ = (np.abs(np.cos(a))**k_ + np.abs(np.sin(a))**k_)**(-1 / k_); pts = np.stack([np.sin(a) * r_ * wide * .96, (.5 - .5 * np.cos(a) * r_) * deep], 1)
        if kind in ('ecl-cell', 'd-cell'): pts[:, 1] = deep * .34 + pts[:, 1] * .66   # closed cells: they do not reach the lumen
        lift = ZF + .0005 * np.sin(turn * 2.1) + (.0010 if big else 0); place = lambda p, z, k: np.c_[mid + nm * (deep / 2 + (p[:, 1:] - deep / 2) * k) + tw * p[:, :1] * k, np.full(len(p), z)]; n = len(a)
        V = np.vstack([place(pts, ZF - .0055, 1), place(pts, lift - .0010, 1), place(pts, lift, .86), place(pts[:1] * 0 + [0, pts[:, 1].mean()], lift + .0006, 1)]); F = [(r * n + k, r * n + (k + 1) % n, (r + 1) * n + (k + 1) % n) for r in (0, 1) for k in range(n)] + [(r * n + k, (r + 1) * n + (k + 1) % n, (r + 1) * n + k) for r in (0, 1) for k in range(n)] + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n) for k in range(n)]
        F = np.array(F); m = trimesh.Trimesh(V, F, process=False); F = F[:, ::-1] if m.face_normals[-n:, 2].mean() < 0 else F; put(kind, V, F)
        def bead(name, at_, r, z=.0006): s_ = trimesh.creation.icosphere(subdivisions=1 if 'nuclei' in name else 0, radius=1); o = mid + nm * deep * at_[1] + tw * wide * at_[0]; put(name, np.array([*o, lift + z]) + s_.vertices * [r[0], r[1], .0006], s_.faces)
        if big:
            bead("gland-nuclei", (0, .66), (.00125, .00125), .0009)
            for side in (-1, 1):   # the canaliculi, by which the acid leaves
                road = [mid + nm * deep * v + tw * wide * x_ for x_, v in ((0, .04), (side * .16, .22), (side * .42, .46), (side * .52, .74))]; hose("canaliculi", [[*p, lift + .0006] for p in road], [.00055, .00050, .00045, .0002], 9, 6)
            if -.110 < mid[1] < -.040: ACID.append([[*(mid + nm * deep * .5), lift + .0012], [*(mid + nm * deep * .12), lift + .0012], [*(mid - nm * .0012), ZF + .0006]])
        elif kind in ("chief-cell", "ecl-cell", "d-cell"):
            bead("gland-nuclei", (0, .74 if kind == "chief-cell" else .56), (.00085, .00085))
            for g in range(7): bead({"chief-cell": "chief-granules", "ecl-cell": "ecl-granules", "d-cell": "d-granules"}[kind], (((g * .618) % 1 - .5) * 1.0, (.10 + .44 * ((g * .377) % 1)) if kind == "chief-cell" else .74 + .20 * ((g * .377) % 1)), (.00040, .00040), .0007)
            if kind == "chief-cell" and turn % 2: PEPSIN.append([[*(mid + nm * deep * .3), lift + .0010], [*(mid - nm * .0010), ZF + .0006]])
        else: bead("gland-nuclei", (0, .80), (.00085, .00060))
        i = j
print(count)
# the way out: each drop joins the tube of its gland and goes up to the pit, then to the lumen of the stomach
def up_(start):
    x, y, z = start[-1]; k = min(PITS[:4], key=lambda p: abs(p[0] - x)); way = lambda v: (lambda d: k[0] + (1 if x > k[0] else -1) * (.0086 * d + .0018 * np.sin(v * 75 + k[2]) * d * (1 if x > k[0] else 1)) + .0010 * np.sin(v * 56 + k[2]))(float(ramp(-v, .034, .060)))
    ys = [v for v in (-.110, -.092, -.075, -.058, -.042, -.028, -.012) if v > y + .006]; return start + [[way(v), v, ZF + .0008] for v in ys] + [[k[0] + .002 * np.sin(y * 900), .006, ZF + .001], [k[0] + .010 * np.sin(y * 1700), .0240, ZF + .001]]
ROADS = {"acid": [up_(p) for p in ACID], "pepsin": [up_(p) for p in PEPSIN]}

# vessels between the glands, then the layers under them
for k, x in enumerate((-.0960, -.0500, 0, .0500, .0960)):
    hose("gland-capillaries", [[x - .0022, -.1385, ZF - .0035], [x - .0026, -.100, ZF - .0038], [x - .0016, -.060, ZF - .0038], [x - .0022, -.030, ZF - .0040], [x, -.0160, ZF - .0040], [x + .0022, -.030, ZF - .0040]], .00085, 90, 9); hose("gland-vein", [[x + .0022, -.030, ZF - .0040], [x + .0028, -.060, ZF - .0038], [x + .0020, -.100, ZF - .0038], [x + .0028, -.1385, ZF - .0035], [x + .0050, -.1560, ZF + .0008]], .00125, 90, 10)
    hose("gland-capillaries", [[x - .0022, -.1385, ZF - .0035], [x - .0045, -.1520, ZF + .0008]], .0010, 20, 9)
run = lambda y, ph, z: [[x, y + .0014 * np.sin(x * 26 + ph), z] for x in np.linspace(-.0992, .0992, 9)]; hose("gland-artery", run(-.1535, 0, ZF - .0006), .0026, 120, 14); hose("gland-deep-vein", run(-.1610, 1, ZF - .0008), .0034, 120, 14)
exec(face_.replace("L, D = .1990, .1385", "L, D = .1990, .1345"))
layer("gland-mm", -.1480, -.1412, waves(3, .0008), waves(3, .0006), 200, 20); layer("gland-submucosa", -.1690, -.1475, loose, loose)
# the mucus that covers the surface
V, F, _, _ = marching_cubes(np.pad(np.minimum(np.minimum(-dist - .0004, dist + .0058), np.minimum(np.minimum(.0990 - np.abs(gx), gz + .0840), np.minimum(ZF - .0036 - gz, gy + .020))), 1, constant_values=-1.), 0); m = trimesh.Trimesh((V - 1) * h + [X[0], Y[0], Z[0]], F, process=False); m.fix_normals(); m = max(m.split(only_watertight=False), key=lambda q: len(q.faces)); put("mucus-coat", m.vertices, m.faces, light=14000)
for name, x0_, x1_, y0_, y1_ in (("frame-gland", -.052, .002, -.146, .012), ("frame-cells", -.0420, -.0080, -.098, -.064)): put(name, [[x0_, y0_, ZF], [x1_, y0_, ZF], [x1_, y1_, ZF], [x0_, y1_, ZF]], [(0, 1, 2), (0, 2, 3)])
end_ = T[T.index('doc = {"asset"'):]; exec(end_[:end_.index("json.dump({k")].replace('"VILLUS", "/tmp/villus.glb"', '"GLAND", "/tmp/gland.glb"'))
json.dump({k: [np.round(np.array(p), 4).tolist() for p in v] for k, v in ROADS.items()}, open(os.path.join(HERE, "..", "bams-anatomy-lab", "src", "physiology", "roads.json"), "w"), separators=(",", ":")); print({k: len(v) for k, v in ROADS.items()}, len(out))
