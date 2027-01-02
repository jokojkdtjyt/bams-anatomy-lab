"""Scenes for the biochemistry lesson on minerals: real proteins and sculpted cells. Writes parts/94 BAMS minerals.glb.
  python make_minerals.py <folder of the unzipped models>
The folds come from the Protein Data Bank (tools/proteins, public domain): 1FHA ferritin, 1A8E transferrin, 2CBA carbonic
anhydrase, 4INS insulin, 1SPD superoxide dismutase, 1GP1 glutathione peroxidase. Everything else is drawn by BAMS.
Scenes: salts (a membrane, in and out), door (iron through the gut cell), macro (the macrophage), copper, ferritin, transferrin, enzymes.
Metals are drawn much larger than they are.
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__)); W = open(os.path.join(HERE, "make_wall.py")).read()
exec(compile(W[:W.index("# ================================================================= T: the tube")], "wall helpers", "exec"))
def simpler(v, t, target_count, agg=3):
    return raw_simplify(v, t, target_count=target_count, agg=agg) if len(t) > target_count else (v, t)
raw_simplify = fs.simplify
rng = np.random.default_rng(3); n3 = lambda *v: np.array(v, float); mesh = lambda *v: np.stack(np.broadcast_arrays(*v), -1)
ball = lambda name, c, r, k=(16, 11): blob(name, n3(*c), (r,) * 3, None, 0, *k)

# ================================================================= proteins
def atoms(code):
    A, H, E = [], {}, {}
    for l in open(os.path.join(HERE, "proteins", code + ".pdb")):
        if l[:5] == "HELIX": H.setdefault(l[19], []).append((int(l[21:25]), int(l[33:37])))
        if l[:5] == "SHEET": E.setdefault(l[21], []).append((int(l[22:26]), int(l[33:37])))
        if l[:4] in ("ATOM", "HETA") and l[16] in " A": A.append((l[:4] == "HETA", l[12:16].strip(), l[17:20].strip(), l[21], int(l[22:26]), n3(float(l[30:38]), float(l[38:46]), float(l[46:54]))))
    return A, H, E
def chain(A, c): return [a for a in A if a[3] == c and a[2] != "HOH"]
def turn(a, b):
    """The rotation that brings direction a onto b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v, c = np.cross(a, b), a @ b
    if c < -.9999: return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def skin(name, P, M, faces, res=1.5, s=1.35):
    """A soft surface around atoms. M maps angstroms to the scene."""
    lo = P.min(0) - 6; n = np.ceil((P.max(0) + 6 - lo) / res).astype(int); G = np.zeros(n); np.add.at(G, tuple(((P - lo) / res).round().astype(int).T), 1.); G = gaussian_filter(G, s); v, t, _, _ = marching_cubes(G, G.max() * .17); v, t = simpler((v * res + lo).astype(np.float32), t.astype(np.int32), target_count=faces, agg=7); m = trimesh.Trimesh(M(v), t, process=True)
    if m.volume < 0: m.invert()
    add(name, m.vertices, m.faces)
def ribbon(name, A, c, H, E, M):
    """The fold of a chain: coils, flat arrows (.s) and helices."""
    R = {}
    for a in chain(A, c):
        if a[1] in ("CA", "C", "O") : R.setdefault(a[4], {})[a[1]] = a[5]
    ids = [i for i in sorted(R) if "CA" in R[i]]; P = np.array([R[i]["CA"] for i in ids]); N = []; last = None
    for i in ids: o = R[i].get("O", R[i]["CA"] + [0, 1, 0]) - R[i].get("C", R[i]["CA"]); o = o if last is None or o @ last >= 0 else -o; last = o; N.append(o / np.linalg.norm(o))
    N = gaussian_filter(np.array(N), (1.2, 0)); D = lambda k: np.r_[np.linalg.norm(P[k:] - P[:-k], axis=1), np.zeros(k)]; d2, d3 = D(2), D(3); K = np.zeros(len(ids), int)
    for j, i in enumerate(ids):
        if H or E: K[j] = 1 if any(a <= i <= b for a, b in H.get(c, [])) else 2 if any(a <= i <= b for a, b in E.get(c, [])) else 0
        elif 4.6 < d3[j] < 6.1: K[j:j + 4] = 1
    if not (H or E):
        for j in range(len(ids) - 3):
            if d2[j] > 6.1 and d2[j + 1] > 6.1 and not K[j:j + 4].any(): K[j:j + 4] = 2
    q = np.linspace(0, len(ids) - 1, len(ids) * 5); S = gaussian_filter(P, (.55, 0)); C = np.stack([np.interp(q, range(len(ids)), x) for x in S.T], 1); tck, _ = splprep(S.T, s=0, k=3); C = np.array(splev(np.linspace(0, 1, len(q)), tck)).T; U = np.stack([np.interp(q, range(len(ids)), x) for x in N.T], 1); T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); B = np.cross(T_, U); B /= np.linalg.norm(B, axis=1, keepdims=True); U = np.cross(B, T_); kq = K[np.clip(q.round().astype(int), 0, len(ids) - 1)]
    w = np.where(kq == 1, 2.1, np.where(kq == 2, 1.9, .55)); t = np.where(kq == 0, .55, .42); t = gaussian_filter(t, 2)
    for j in np.flatnonzero((kq[:-1] == 2) & (kq[1:] != 2)): a = max(0, j - 9); w[a:j + 1] = np.linspace(3.1, .5, j + 1 - a)
    wide = np.where(kq == 2, w, gaussian_filter(w, 2)); th = np.linspace(0, TAU, 11)
    # helices lie flat against their axis, strands follow their plane
    V = C[:, None] + wide[:, None, None] * np.cos(th)[None, :, None] * np.where((kq == 1)[:, None, None], U[:, None], U[:, None]) + t[:, None, None] * np.sin(th)[None, :, None] * B[:, None]; V = M(V.reshape(-1, 3)).reshape(V.shape); cut = np.flatnonzero(np.diff(kq != 2)) + 1; a = 0
    for b in [*cut, len(q) - 1]:
        if b > a: grid(name + (".s" if kq[a] == 2 else ""), V[a:b + 1]); a = b
    return dict(zip(ids, P))
def sticks(name, A, c, residues, M, r=.00055):
    for i in residues:
        L = [a for a in chain(A, c) if a[4] == i and a[1] not in ("N", "C", "O")]
        for x in range(len(L)):
            for y in range(x):
                if np.linalg.norm(L[x][5] - L[y][5]) < 1.95: tube(name, M(np.array([L[x][5], (L[x][5] + L[y][5]) / 2, L[y][5]])), r, 5, 6)
def near(A, c, p, d=2.9): return sorted({a[4] for a in chain(A, c) if not a[0] and a[1][0] in "NOS" and len(a[1]) > 1 and np.linalg.norm(a[5] - p) < d})
def clear_view(P, site, keep=None, r=6.5):
    """The direction from which the fewest atoms hide the metal. With keep, only directions across this axis."""
    g = np.random.default_rng(1).normal(size=(900, 3)); g = g - (g @ keep)[:, None] * keep if keep is not None else g; g /= np.linalg.norm(g, axis=1, keepdims=True); D = P - site; best = None
    for u in g: a = D @ u; n_ = np.sum((a > 1) & (np.linalg.norm(D - a[:, None] * u, axis=1) < r)); best = (n_, u) if best is None or n_ < best[0] else best
    return best[1]
def place(center, scale, at, R=np.eye(3)): return lambda P: (np.asarray(P, float) - center) @ np.asarray(R).T * scale + at

ORG = dict(salts=n3(2.5, 1.2, 0), door=n3(3.1, 1.2, 0), macro=n3(3.7, 1.2, 0), copper=n3(2.5, .7, 0), ferritin=n3(3.1, .7, 0), transferrin=n3(3.7, .7, 0), enzymes=n3(3.1, .25, 0))
# ----------------------------------------------------------------- ferritin: 24 copies, four of them taken away to see inside
A, H_, E_ = atoms("1fha"); body = np.array([a[5] for a in A if a[3] == "A" and not a[0] and a[2] != "HOH"]); BIO = {}
for l in open(os.path.join(HERE, "proteins", "1fha.pdb")):
    if l.startswith("REMARK 350   BIOMT"): BIO.setdefault(int(l[19:23]), []).append([float(x) for x in l[23:].split()])
OPS = [np.array(BIO[k]) for k in sorted(BIO)]; copies = [body @ m[:, :3].T + m[:, 3] for m in OPS]; mid = np.vstack(copies).mean(0); cen = np.array([c.mean(0) - mid for c in copies]); cen /= np.linalg.norm(cen, axis=1, keepdims=True); eye = n3(.25, .25, 1); eye /= np.linalg.norm(eye); order = np.argsort(-(cen @ eye)); gone = set(order[:5])
def shell(name, M, faces, open_=True):
    for i, c in enumerate(copies):
        if not (open_ and i in gone): skin(name + ("-h" if i % 2 else "-l"), c, M, faces)
def core(name, c, r, k, g=(8, 6)):
    for i in range(k): u = rng.normal(size=3); u *= rng.uniform(0, 1)**(1 / 3) / np.linalg.norm(u); ball(name, c + u * r, r * .17, g)
shell("ferritin", place(mid, .00150, ORG["ferritin"]), 1500); core("ferritin-core", ORG["ferritin"], .042, 190, (9, 7))
def mini(name, c, size, faces=170):
    """The same shape, small, for the cells."""
    M = place(mid, size / 125, c)
    for i, q in enumerate(copies):
        if i not in gone: skin(name, q, M, faces, 2.6, 1.2)
    core(name + ".c", n3(*c), size * .30, 40, (7, 5))
# ----------------------------------------------------------------- transferrin: one lobe is known here, the other is its twin
A, _, _ = atoms("1a8e"); A = [a[:3] + ("A",) + a[4:] for a in A]; P = np.array([a[5] for a in A if not a[0]]); m0 = P.mean(0); site = np.mean([a[5] for a in A if (a[4], a[1]) in ((63, "OD1"), (95, "OH"), (188, "OH"), (249, "NE2"))], 0); u, s_, vt = np.linalg.svd(P - m0, full_matrices=False); R0 = vt if np.linalg.det(vt) > 0 else vt * n3(1, 1, -1)[:, None]
u = clear_view(P, site, vt[0]); R0 = np.array([vt[0], np.cross(u, vt[0]), u])
def lobes(c, k, f): a = place(m0, k, c + n3(-29 * k, 0, 0), R0); b = place(m0, k, c + n3(29 * k, 0, 0), np.diag([-1, -1, 1]) @ R0); return f(a), f(b)
c = ORG["transferrin"]; lobes(c, .0021, lambda M: [ribbon("transferrin", A, "A", {}, {}, M), ball("transferrin-iron", M(site), .0095, (22, 15)), sticks("transferrin-hands", A, "A", (63, 95, 188, 249), M, .0011)]); tube("transferrin", [c + [-.010, -.030, 0], c + [0, -.040, .004], c + [.010, -.030, 0]], .0014, 20, 8)
def carrier(name, c, k, iron): lobes(n3(*c), k, lambda M: (skin(name, P, M, 900, 2., 1.2), iron and ball(iron, M(site) + [0, 0, .0028], .0027)))
# ----------------------------------------------------------------- enzymes and hormone, each with its metal
def show(code, chains, name, at, k, look=(0, 0, 1)):
    A, H, E = atoms(code); Q = np.array([a[5] for a in A if a[3] in chains and not a[0]]); M = place(Q.mean(0), k, at, turn(n3(*look), n3(0, 0, 1)))
    for c in chains: ribbon(name, A, c, H, E, M)
    return A, M, Q.mean(0)
c = ORG["enzymes"]; dx = .128; seats = [c + n3(x * dx, y * dx, 0) for x, y in ((-.5, .5), (.5, .5), (-.5, -.5), (.5, -.5))]
A, H, E = atoms("2cba"); zn = next(a[5] for a in A if a[1] == "ZN"); ctr = np.mean([a[5] for a in A if not a[0]], 0); cone = 0; A, M, _ = show("2cba", "A", "carbonic-anhydrase", seats[0], .0021, clear_view(np.array([a[5] for a in A if not a[0]]), zn)); ball("anhydrase-zinc", M(zn), .0060, (22, 15)); sticks("carbonic-anhydrase.k", A, "A", near(A, "A", zn), M, .0010)
A, M, ctr = show("4ins", "ABCD", "insulin", seats[1], .0023)
for a in A:
    if a[0] and a[2] == "ZN": zn = a[5]
PARTS.pop("insulin"); PARTS.pop("insulin.s", 0); A, H, E = atoms("4ins"); ops = [np.array([[np.cos(t), -np.sin(t), 0, 0], [np.sin(t), np.cos(t), 0, 0], [0, 0, 1, 0]]) for t in (0, TAU / 3, 2 * TAU / 3)]; Q = np.vstack([np.array([a[5] for a in A if not a[0]]) @ m[:, :3].T + m[:, 3] for m in ops]); M = place(Q.mean(0), .0019, seats[1], turn(n3(0, 0, 1), n3(.25, .35, 1)))
for m in ops:
    B_ = [a[:5] + (m[:, :3] @ a[5] + m[:, 3],) for a in A]
    for k in "ABCD": ribbon("insulin", B_, k, H, E, M)
for a in A:
    if a[0] and a[2] == "ZN": ball("insulin-zinc", M(ops[0][:, :3] @ a[5] + ops[0][:, 3]), .0056, (22, 15))
A, H, E = atoms("1spd"); cu = next(a[5] for a in A if a[2] == "CU"); zz = next(a[5] for a in A if a[2] == "ZN"); ctr = np.mean([a[5] for a in A if not a[0]], 0); A, M, _ = show("1spd", "A", "superoxide-dismutase", seats[2], .0026, clear_view(np.array([a[5] for a in A if not a[0]]), (cu + zz) / 2, r=8)); ball("dismutase-copper", M(cu), .0058, (22, 15)); ball("dismutase-zinc", M(zz), .0058, (22, 15)); sticks("superoxide-dismutase.k", A, "A", near(A, "A", cu) + near(A, "A", zz), M, .0010)
A, H, E = atoms("1gp1"); se = next(a[5] for a in A if a[1] == "SEG" and a[3] == "A"); A, M, _ = show("1gp1", "A", "glutathione-peroxidase", seats[3], .0024, clear_view(np.array([a[5] for a in A if not a[0]]), se)); ball("peroxidase-selenium", M(se), .0060, (22, 15))

# ================================================================= membranes and the proteins that cross them
def membrane(name, o, ex, ez, a, b, s=.0050, half=.0062, holes=(), g=(8, 6)):
    """Two layers of lipids. ex and ez are its directions, holes the places of proteins (along ex, along ez, radius)."""
    ex, ez = n3(*ex), n3(*ez); up = np.cross(ez, ex)
    for i, z in enumerate(np.arange(-b + s / 2, b, s * .87)):
        for x in np.arange(-a + s / 2 + (s / 2 if i % 2 else 0), a, s):
            if any(np.hypot(x - h[0], z - h[1]) < h[2] for h in holes): continue
            p = o + ex * (x + rng.normal() * .0003) + ez * (z + rng.normal() * .0003)
            for q in (1, -1):
                h = p + up * q * (half + rng.normal() * .0003); ball(name, h, s * .47, g)
                if z > b - s * 1.6:
                    for d in (-1, 1): tube(name + ".t", [h - up * q * s * .3 + ex * d * s * .12, p + up * q * half * .45 + ex * d * s * .22 + ez * rng.normal() * .0003, p + up * q * .0006 + ex * d * s * .16], s * .09, 6, 5)
def bundle(name, o, up, r, half, k=9, tilt=.35, rod_=.0023, seed=1, cap=.0, faces=5200):
    """A transporter: helices standing side by side through the membrane, with a way in the middle."""
    up = n3(*up); e = np.cross(up, [0, 0, 1]) if abs(up[2]) < .9 else n3(1, 0, 0); e /= np.linalg.norm(e); f = np.cross(up, e); g = np.random.default_rng(seed); pad = r + rod_ * 3 + .004; X, lo = space(np.array([-pad, -half - .006, -pad]), np.array([pad, half + .006, pad]), .00085); F = np.full(X.shape[:-1], 9.)
    for i in range(k): a = i / k * TAU; t = a + tilt * g.uniform(.6, 1.3); q = r * g.uniform(.9, 1.1); F = melt(F, rod(X, [(q * np.cos(a), -half * g.uniform(.95, 1.15), q * np.sin(a)), (q * .86 * np.cos((a + t) / 2), 0, q * .86 * np.sin((a + t) / 2)), (q * np.cos(t), half * g.uniform(.95, 1.15), q * np.sin(t))], rod_), .0011)
    for i in range(k): a, b = i / k * TAU, (i + 1) / k * TAU; y = half * (1 if i % 2 else -1); F = melt(F, rod(X, [(r * np.cos(a), y, r * np.sin(a)), (r * 1.1 * np.cos((a + b) / 2), y * 1.25, r * 1.1 * np.sin((a + b) / 2)), (r * np.cos(b), y, r * np.sin(b))], .0011), .0008)
    if cap: F = melt(F, np.linalg.norm((X - [0, np.sign(cap) * (half + .003), 0]) / [1.15, .75, 1.15], axis=-1) - abs(cap), .004)
    v, t, _, _ = marching_cubes(np.pad(F, 1, constant_values=9.), 0); v = (v - 1) * .00085 + lo; v, t = simpler(v.astype(np.float32), t.astype(np.int32), target_count=faces, agg=3); m = trimesh.Trimesh(o + v[:, :1] * e + v[:, 1:2] * up + v[:, 2:] * f, t, process=True)
    if m.volume < 0: m.invert()
    add(name, m.vertices, m.faces)
def lump(name, o, r, seed, k=6, faces=2200):
    """A folded protein that floats: a few joined lobes."""
    g = np.random.default_rng(seed); X, lo = space((-r * 1.7,) * 3, (r * 1.7,) * 3, r / 11); F = np.linalg.norm(X, axis=-1) - r * .62
    for _ in range(k): u = g.normal(size=3); u /= np.linalg.norm(u); F = melt(F, np.linalg.norm(X - u * r * .62, axis=-1) - r * g.uniform(.34, .5), r * .22)
    solid(name, F + .03 * r * np.sin(X[..., 0] * 9 / r) * np.sin(X[..., 1] * 8 / r) * np.sin(X[..., 2] * 9 / r), lo + o, r / 11, faces)
def ions(name, pts, r): [ball(name, p, r, (14, 10)) for p in pts]
def nucleus(name, o, r): blob(name, o, r, None, .03, 34, 22)

# ----------------------------------------------------------------- salts: outside above, inside below
o = ORG["salts"]; a, b = .105, .026; membrane("cell-membrane", o, (1, 0, 0), (0, 0, 1), a, b, holes=((-.045, .006, .0150), (.040, .006, .0105)))
bundle("sodium-pump", o + [-.045, 0, .006], (0, 1, 0), .0084, .0100, 10, seed=4, cap=-.0098, rod_=.0026); bundle("potassium-channel", o + [.040, 0, .006], (0, 1, 0), .0060, .0095, 8, seed=7, rod_=.0021)
def scatter(k, lo, hi, gap, seed, avoid=()):
    g = np.random.default_rng(seed); out = []
    for _ in range(9000):
        p = g.uniform(lo, hi)
        if all(np.linalg.norm(p - q) > gap for q in [*out, *avoid]): out.append(p)
        if len(out) == k: break
    return out
up, dn = (o + [-a, .019, -b], o + [a, .066, b]), (o + [-a, -.066, -b], o + [a, -.024, b]); pump = [o + [-.045, -.020, .006]]
Oo = scatter(14 + 10 + 1 + 3, *up, .0112, 5); Ii = scatter(15 + 1 + 5 + 7, *dn, .0112, 6, pump)
ions("sodium", Oo[:14] + Ii[15:16], .0044); ions("chloride", Oo[14:24], .0050); ions("potassium", Ii[:15] + Oo[24:25] + [o + [.040, .002, .006]], .0054); ions("calcium", Oo[25:28], .0046); ions("magnesium", Ii[16:21], .0038)
for p in Ii[21:28]:                                                            # phosphate: one phosphorus and four oxygens
    R_ = np.linalg.qr(rng.normal(size=(3, 3)))[0]; ball("phosphate", p, .0030)
    for q in ((1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)): ball("phosphate.o", p + R_ @ n3(*q) * .0021, .0021, (10, 7))

# ----------------------------------------------------------------- door: iron through a cell of the duodenum
o = ORG["door"]; a, b, T_, B_ = .088, .024, .060, -.046
membrane("apical-membrane", o + [0, T_, 0], (1, 0, 0), (0, 0, 1), a, b, holes=((-.052, .008, .0125), (-.004, .008, .0130))); membrane("basal-membrane", o + [0, B_, 0], (1, 0, 0), (0, 0, 1), a, b, holes=((-.004, .008, .0130), (-.050, .008, .0120)))
for x in np.arange(.022, a, .0125):                                             # a few microvilli of the brush border
    for z in (-.012, .002, .016): tube("microvilli", [o + [x, T_ + .004, z], o + [x + .0005, T_ + .020, z], o + [x, T_ + .034, z]], [.0050, .0050, .0044], 12, 12); ball("microvilli", o + [x, T_ + .034, z], .0044, (12, 8))
box("gut-cell", o + [-a, B_ + .007, -b - .003], o + [a, T_ - .007, -b], (40, 24, 2), .0006, 4, (70, 70, 70)); nucleus("gut-cell-nucleus", o + [.060, -.012, -.012], (.019, .016, .012))
bundle("dcytb", o + [-.052, T_, .008], (0, 1, 0), .0060, .0092, 6, seed=11, rod_=.0027, cap=.0070); bundle("dmt1", o + [-.004, T_, .008], (0, 1, 0), .0072, .0098, 11, seed=12, rod_=.0022); bundle("ferroportin", o + [-.004, B_, .008], (0, 1, 0), .0074, .0100, 12, seed=13, rod_=.0021)
bundle("hephaestin", o + [-.050, B_, .008], (0, 1, 0), .0034, .0085, 3, seed=14, rod_=.0022); lump("hephaestin", o + [-.048, B_ - .0175, .008], .0118, 15, 7)
mini("door-ferritin", o + [.026, .012, .004], .040); carrier("door-transferrin", o + [.008, B_ - .050, .006], .00040, "iron-3")
xs = np.linspace(-a, a, 50)[:, None]; th = np.linspace(-np.pi * .98, -np.pi * .02, 26)[None]                # a capillary, its front taken away
G = mesh(xs, B_ - .050 + .0285 * np.cos(th) * 1., -.004 + .024 * np.sin(th)); grid("door-vessel", o + G); G2 = G.copy(); G2[..., 1] = B_ - .050 + .0305 * np.cos(th); G2[..., 2] = -.004 + .0262 * np.sin(th); grid("door-vessel", o + G2, True); [grid("door-vessel", o + np.stack([G[:, j], G2[:, j]], 1), j == 0) for j in (0, -1)]
def disc(name, c, r, t=0, s=.36): e1 = n3(np.cos(t), np.sin(t), 0); blob(name, c, (r, r * s, r), [e1, n3(-np.sin(t), np.cos(t), 0), n3(0, 0, 1)], 0, 24, 15, shape=lambda U, L: L * np.stack([np.ones(len(U)), 1 - .62 * np.exp(-((U[:, 0]**2 + U[:, 2]**2) / .22)), np.ones(len(U))], 1))
for x, y, t in ((-.066, -.046, .7), (.058, -.058, -.5), (.074, -.040, .3)): disc("door-blood", o + [x, B_ + y, -.006], .0105, t)
for p in ((-.074, .024, .010), (-.060, .032, -.006), (-.052, .0205, .012), (-.040, .030, .004), (-.030, .038, .012)): ball("iron-3", o + [p[0], T_ + p[1], p[2]], .0046)
for p in ((-.026, T_ + .017, .010), (-.012, T_ + .021, .008), (-.004, T_ + .002, .008), (-.006, T_ - .020, .010), (.006, .030, .010), (-.010, .018, .008), (-.014, -.006, .010), (-.004, B_ + .022, .010), (-.004, B_ + .001, .008)): ball("iron-2", o + n3(*p), .0044)
ball("iron-3", o + [-.030, B_ - .024, .012], .0044); ball("iron-3", o + [-.018, B_ - .036, .014], .0044)
for c, s in (((.014, B_ - .0165, .010), 1), ((.034, B_ - .022, .008), -1)):      # hepcidin: a small folded peptide with four bridges
    H1 = line([(-.0060, .002, 0), (-.002, .0052, .001), (.0035, .0036, 0), (.0052, -.0005, .0015), (.0010, -.0028, 0), (-.0035, -.0034, .001), (-.0062, -.0062, 0)], 40); tube("hepcidin", o + n3(*c) + H1 * [s, 1, 1], .0013, 50, 8); [tube("hepcidin.b", o + n3(*c) + np.array([H1[i], (H1[i] + H1[j]) / 2 + [0, 0, .0012], H1[j]]) * [s, 1, 1], .0006, 8, 6) for i, j in ((6, 34), (12, 29), (17, 26), (3, 36))]
blob("lysosome", o + [.040, -.026, .010], (.0105, .0095, .009), None, .05, 24, 16)
# ----------------------------------------------------------------- macro: the macrophage that recycles red cells
o = ORG["macro"]; X, lo = space((-.088, -.078, -.060), (.088, .078, .020), .0022); q = np.arctan2(X[..., 1], X[..., 0]); rr = np.linalg.norm(X / [1.18, 1, .95], axis=-1); F = rr - .062 - (.0035 * np.sin(5 * q + 1) + .0028 * np.sin(8 * q) * np.cos(40 * X[..., 2])) * step(np.hypot(X[..., 0], X[..., 1]), .012, .05)
for t in (.5, 1.5, 2.45, 3.4, 4.4, 5.6): F = melt(F, rod(X, [(.055 * np.cos(t), .05 * np.sin(t), -.014), (.074 * np.cos(t + .08), .066 * np.sin(t + .08), -.010), (.086 * np.cos(t + .18), .074 * np.sin(t + .18), -.008)], [.0115, .0070, .0030]), .012)
solid("macrophage", np.maximum(np.maximum(F, -(F + .0032)), X[..., 2] - .004), lo + o, .0022, 16000)
nucleus("macrophage-nucleus", o + [.018, .030, -.022], (.021, .016, .013))
X, lo = space((-.060, -.036, -.03), (-.004, .020, .012), .0014); F = np.linalg.norm((X - [-.032, -.008, -.008]) / [1.08, .95, .85], axis=-1) - .0215; solid("phagosome", np.maximum(np.maximum(F, -(F + .0020)), X[..., 2] - .001), lo + o, .0014, 6000)
disc("old-red-cell", o + [-.034, -.006, -.006], .0150, .6, .40); disc("old-red-cell", o + [-.098, -.022, .004], .0150, -.5, .40); disc("old-red-cell", o + [-.104, .022, -.004], .0150, .9, .40)
lump("haem-oxygenase", o + [-.008, -.010, .004], .0078, 31, 5); mini("macro-ferritin", o + [.014, -.032, -.002], .030, 130); mini("macro-ferritin", o + [-.016, .030, -.004], .026, 110)
bundle("macro-ferroportin", o + [.0660, -.004, -.004], (1, 0, 0), .0066, .0095, 11, seed=13, rod_=.0020); lump("ceruloplasmin", o + [.0930, .006, -.002], .0120, 33, 8)
for k in range(6): t = k / 6 * TAU; ball("ceruloplasmin.c", o + [.0930 + .0085 * np.cos(t), .006 + .0085 * np.sin(t), .0075], .0026)
for p in ((.006, -.008, .006), (.020, -.006, .004), (.034, -.008, .006), (.049, -.005, .002), (.066, -.004, -.002), (.008, -.020, .006), (-.004, .010, .006)): ball("iron-2b", o + n3(*p), .0038)
for p in ((.108, -.014, .002), (.100, -.026, .004)): ball("iron-3b", o + n3(*p), .0038)
carrier("macro-transferrin", o + [.098, -.044, .0], .00033, "iron-3b")
# ----------------------------------------------------------------- copper: gut cell, blood, liver cell
o = ORG["copper"]; b = .022; h = .058
for x in (-.036, .034): membrane("copper-membranes", o + [x, 0, 0], (0, 1, 0), (0, 0, 1), h, b, holes=((.004, .006, .0125),) if x < 0 else ((.018, .006, .0100),))
box("copper-gut-cell", o + [-.118, -h, -b - .003], o + [-.043, h, -b], (24, 24, 2), .0006, 4, (70, 70, 70)); box("liver-cell", o + [.041, -h, -b - .003], o + [.135, h, -b], (26, 24, 2), .0006, 5, (70, 70, 70)); box("portal-blood", o + [-.0295, -h, -b - .003], o + [.0275, h, -b], (16, 24, 2), .0006, 6, (70, 70, 70))
bundle("atp7a", o + [-.036, .004, .006], (1, 0, 0), .0072, .0100, 8, seed=41, rod_=.0026, cap=-.0088); bundle("ctr1", o + [.034, .018, .006], (1, 0, 0), .0054, .0095, 6, seed=42, rod_=.0022)
for k in range(5):                                                              # the Golgi, a stack of curved sacks
    t = np.linspace(-1, 1, 26)[:, None]; w = np.linspace(-1, 1, 10)[None]; y = .004 + k * .0068; L_ = .026 - .0022 * abs(k - 2)
    for s in (1, -1): grid("golgi", o + mesh(.088 + L_ * t, y + .010 * t**2 + s * .0020 * np.sqrt(np.clip(1 - np.maximum(abs(t), abs(w))**4, 0, 1)) + .0012 * t**2 * s, .0 + .016 * w), s < 0)
bundle("atp7b", o + [.090, .0340, .010], (0, 1, 0), .0064, .0085, 8, seed=43, rod_=.0024, cap=-.0076)
xs = np.linspace(-b, b, 14)[:, None]; th = np.linspace(.3, TAU - .3, 30)[None]
for r_, fl in ((.0135, True), (.0160, False)): grid("bile-canaliculus", o + mesh(.124 + r_ * np.cos(th + np.pi), -.030 + r_ * np.sin(th + np.pi), xs), fl)
rr = np.linspace(.0135, .0160, 4)[:, None]; grid("bile-canaliculus", o + mesh(.124 + rr * np.cos(th + np.pi), -.030 + rr * np.sin(th + np.pi), b))
def cerulo(name, c, r, seed): lump(name, n3(*c), r, seed, 8); [ball(name + ".c", n3(*c) + [r * .70 * np.cos(t), r * .70 * np.sin(t), r * .66], r * .21) for t in np.arange(6) / 6 * TAU]
cerulo("copper-ceruloplasmin", o + [.0, -.038, .004], .0118, 33); cerulo("copper-ceruloplasmin", o + [.060, -.016, .006], .0105, 34)
lump("albumin", o + [-.006, .034, .0], .0125, 44, 7); ball("copper", o + [-.003, .037, .0115], .0036)
lump("copper-store", o + [.070, -.042, .004], .0085, 45, 4); [ball("copper", o + [.070 + .0052 * np.cos(t), -.042 + .0052 * np.sin(t), .0105], .0030) for t in np.arange(4) / 4 * TAU]
for p in ((-.108, .030, .006), (-.094, .020, .010), (-.080, .012, .006), (-.064, .006, .010), (-.050, .004, .006), (-.036, .004, .008), (-.020, .008, .010), (.012, .022, .010), (.022, .018, .008), (.034, .018, .008), (.050, .016, .010), (.062, .012, .010), (.092, .022, .012), (.090, .046, .012), (.100, -.018, .008), (.112, -.024, .010), (.122, -.030, .008), (.127, -.034, .014)): ball("copper", o + n3(*p), .0036)

if __name__ == "__main__":
    for name in PARTS:
        if not np.isfinite(np.vstack([v for v, _ in PARTS[name]])).all(): raise SystemExit("Not finite: " + name)
    exec(TEXT[TEXT.index("def write(path):"):TEXT.index("\nwrite(os.path")]); p = os.path.join(HERE, "parts", "94 BAMS minerals.glb"); write(p)
    print(len(PARTS), "parts", sum(len(f) for q in PARTS.values() for _, f in q), "faces", sorted(((sum(len(f) for _, f in q), n) for n, q in PARTS.items()), reverse=True)[:9], round(os.path.getsize(p) / 1e6, 1), "MB")
