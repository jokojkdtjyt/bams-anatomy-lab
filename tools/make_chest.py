"""Third year prototype: one chest, used both as a patient to examine and as a body to X-ray.
Usage: python3 make_chest.py <folder of the Z-Anatomy glb files> <out.glb>
Soft organs are made solid on a 1.25 mm grid, so every piece is closed and a ray can be summed through it.
Lung diseases are cut out of the real lobes. Z-Anatomy, CC BY-SA 4.0. The diseases are drawn by BAMS."""
import sys, glob, re
import numpy as np, trimesh, numba as nb, fast_simplification as fs
from scipy import ndimage as nd
from skimage.measure import marching_cubes
SRC, OUT = sys.argv[1], sys.argv[2]
FILES = {f.split('/')[-1][:2]: f for f in glob.glob(SRC + '/**/*.glb', recursive=True)}
H = .00125; LO = np.array([-.23, 1.06, -.17]); DIM = np.array([368, 360, 272])
def load(k):
    s = trimesh.load(FILES[k]); G = {}
    for n in s.graph.nodes_geometry:
        T, g = s.graph[n]; m = s.geometry[g].copy(); m.apply_transform(T); G[n] = (np.asarray(m.vertices), np.asarray(m.faces))
    return G
def join(D, rx, no=None):
    L = [trimesh.Trimesh(*D[n], process=False) for n in D if re.search(rx, n) and not (no and re.search(no, n))]
    assert L, rx
    m = trimesh.util.concatenate(L); m = trimesh.Trimesh(m.vertices, m.faces, process=False); m.merge_vertices(merge_norm=True, merge_tex=True, digits_vertex=5); return m
@nb.njit(cache=True)
def cross(v, f, a, b, c, na, nb_, nc, out):
    """Signed crossings of rays along axis c, added to the grid cell where they happen."""
    for i in range(len(f)):
        p, q, r = v[f[i, 0]], v[f[i, 1]], v[f[i, 2]]
        area = (q[a] - p[a]) * (r[b] - p[b]) - (q[b] - p[b]) * (r[a] - p[a])
        if abs(area) < 1e-12: continue
        s = 1 if area > 0 else -1
        for x in range(max(0, int(np.ceil(min(p[a], q[a], r[a]) - .4137))), min(na, int(np.floor(max(p[a], q[a], r[a]) - .4137)) + 1)):
            for y in range(max(0, int(np.ceil(min(p[b], q[b], r[b]) - .5711))), min(nb_, int(np.floor(max(p[b], q[b], r[b]) - .5711)) + 1)):
                X, Y = x + .4137, y + .5711
                w1 = ((X - p[a]) * (r[b] - p[b]) - (Y - p[b]) * (r[a] - p[a])) / area; w2 = ((q[a] - p[a]) * (Y - p[b]) - (q[b] - p[b]) * (X - p[a])) / area
                if w1 < 0 or w2 < 0 or w1 + w2 > 1: continue
                z = int(p[c] + w1 * (q[c] - p[c]) + w2 * (r[c] - p[c]))
                out[x, y, min(nc, max(0, z))] += s
def solid(m):
    v = (m.vertices - LO) / H; votes = np.zeros(DIM, np.uint8)
    for a, b, c in ((1, 2, 0), (2, 0, 1), (0, 1, 2)):
        g = np.zeros((DIM[a], DIM[b], DIM[c] + 1), np.int16); cross(v, m.faces.astype(np.int64), a, b, c, DIM[a], DIM[b], DIM[c], g)
        w = np.cumsum(g, axis=2)[:, :, :-1]; inside = np.abs(w) >= 1
        inside &= (np.abs(g.sum(axis=2)) == 0)[:, :, None]
        votes += np.transpose(inside, np.argsort((a, b, c))).astype(np.uint8)
    return votes >= 2
def ball(r): k = int(np.ceil(r / H)); g = np.mgrid[-k:k + 1, -k:k + 1, -k:k + 1] * H; return (g ** 2).sum(0) <= r * r
def grow(a, r): return nd.distance_transform_edt(~a) * H <= r
def shrink(a, r): return nd.distance_transform_edt(a) * H > r
def close(a, r): return shrink(grow(a, r), r) | a
def big(a): l, n = nd.label(a); return a if n < 2 else l == 1 + np.argmax(nd.sum(a, l, range(1, n + 1)))
def mesh(a, faces, blur=1.0, pull=0):
    f = nd.gaussian_filter(np.pad(a.astype(np.float32), 3), blur); v, t, _, _ = marching_cubes(f, .5 - pull)
    v = (v - 3 + .5) * H + LO; t = t[:, ::-1]; m = trimesh.Trimesh(v, t, process=True)
    if len(m.faces) > faces: q = fs.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_count=faces, agg=2); m = trimesh.Trimesh(*q[:2], process=True)
    if m.volume < 0: m.invert()
    return m
P = {}
V, C, B, R = load('08'), load('05'), load('01'), load('09')
yy, xx, zz = None, None, None
X, Y, Z = np.meshgrid(*[LO[i] + (np.arange(DIM[i]) + .5) * H for i in range(3)], indexing='ij')
# ---- lungs, cut in segments
SEG = {'rul-apical': ('Superior lobe of right lung_', '2'), 'rul-posterior': ('Superior lobe of right lung_', '3'), 'rul-anterior': ('Superior lobe of right lung_', '4'), 'ml': ('Middle lobe of right lung_', ''), 'rll': ('Inferior lobe of right lung_', ''), 'lul': ('Superior lobe of left lung_', ''), 'lll': ('Inferior lobe of left lung_', '')}
lobe = {k: big(nd.binary_fill_holes(solid(join(V, '^' + SEG[k][0])))) for k in ('ml', 'rll', 'lul', 'lll')}; lobe['rul'] = big(nd.binary_fill_holes(solid(join(V, '^Superior lobe of right lung_'))))
heartparts = join(C, r'^(Left|Right) (atrium|ventricle)$|^Ascending aorta$|^Pulmonary trunk$')
pts = heartparts.vertices; occ = np.zeros(DIM, bool)
dense = np.vstack([trimesh.sample.sample_surface(heartparts, 400000, seed=1)[0], pts]); i = ((dense - LO) / H).astype(int); i = i[((i >= 0) & (i < DIM)).all(1)]; occ[tuple(i.T)] = True
heart = nd.binary_fill_holes(close(occ, .012)); heart = big(heart)
aorta = np.zeros(DIM, bool)
for n in ('^Ascending aorta$', '^Aortic arch$', '^Thoracic aorta$'):
    s = trimesh.sample.sample_surface(join(C, n), 200000, seed=1)[0]; i = ((s - LO) / H).astype(int); i = i[((i >= 0) & (i < DIM)).all(1)]; a = np.zeros(DIM, bool); a[tuple(i.T)] = True; aorta |= nd.binary_fill_holes(close(a, .006))
right = close(lobe['rul'] | lobe['ml'] | lobe['rll'], .004) & ~heart & ~aorta; left = close(lobe['lul'] | lobe['lll'], .004) & ~heart & ~aorta
right, left = big(right), big(left); lung = right | left
print('lungs, ml', [round(a.sum() * H ** 3 * 1e6) for a in (right, left)], 'heart', round(heart.sum() * H ** 3 * 1e6))
# every voxel of a lung goes to its nearest lobe or segment
near = {}
def share(inside, names, masks):
    d = np.stack([nd.distance_transform_edt(~m) for m in masks]); who = d.argmin(0)
    return {n: big(inside & (who == k)) for k, n in enumerate(names)}
RS = share(right, ['rul', 'ml', 'rll'], [lobe['rul'], lobe['ml'], lobe['rll']]); LS = share(left, ['lul', 'lll'], [lobe['lul'], lobe['lll']])
def patch(k): a = np.zeros(DIM, bool); s = trimesh.sample.sample_surface(join(V, '^' + k + '$'), 60000, seed=1)[0]; i = ((s - LO) / H).astype(int); a[tuple(i.T)] = True; return a
u = 'Superior lobe of right lung_'; w = 'Superior lobe of left lung_'
R3 = share(RS['rul'], ['rul-apical', 'rul-posterior', 'rul-anterior'], [patch(u + '2'), patch(u + '3'), patch(u + '4')])
L3 = share(LS['lul'], ['lul-apicoposterior', 'lul-anterior', 'lingula'], [patch(w + '2'), patch(w + '3'), patch(w + '[45]')])
SOLID = {'ml': RS['ml'], 'rll': RS['rll'], 'lll': LS['lll'], **R3, **L3}
for k, a in SOLID.items(): P['seg-' + k] = mesh(a, 3000); print(k, round(a.sum() * H ** 3 * 1e6))
P['lung-right'] = mesh(right, 9000, .9); P['lung-left'] = mesh(left, 9000, .9); P['heart'] = mesh(heart, 5000, 1.5); P['aorta'] = mesh(aorta, 4000, 1.2)
# ---- pleura: water and air
def water(side, sgn, top, name):
    # The line of Damoiseau: high near the armpit, low in the middle.
    ys = np.where(side.any((0, 2)))[0]; y0, y1 = LO[1] + ys[0] * H, LO[1] + ys[-1] * H
    lateral = np.clip((np.abs(X) - .035) / .085, 0, 1) ** 1.9; level = y0 + (y1 - y0) * (top + .3 * (lateral - .3)) - .012 * np.clip(Z / .06, -1, 1)
    a = big(side & (Y < level)); P[name] = mesh(a, 3500); print(name, round(a.sum() * H ** 3 * 1e6))
water(left, 1, .13, 'water-left-small'); water(left, 1, .42, 'water-left'); water(right, -1, .42, 'water-right')
def flat(side, top, name):
    ys = np.where(side.any((0, 2)))[0]; y0, y1 = LO[1] + ys[0] * H, LO[1] + ys[-1] * H; P[name] = mesh(big(side & (Y < y0 + (y1 - y0) * top)), 3000, .6)
flat(right, .3, 'level-right')
hil = np.array([-.03, 1.325, -.012]); q = trimesh.Trimesh(P['lung-right'].vertices.copy(), P['lung-right'].faces.copy(), process=False); q.vertices = hil + (q.vertices - hil) * np.array([.4, .52, .5]); P['stump-right'] = q
# ---- upper lobe that has lost its air (atelectasis): it shrinks towards the top and the middle
# ---- the abdomen, the body
def sheet(m, n=600000): a = np.zeros(DIM, bool); s = trimesh.sample.sample_surface(m, n, seed=1)[0]; i = ((s - LO) / H).astype(int); i = i[((i >= 0) & (i < DIM)).all(1)]; a[tuple(i.T)] = True; return a
def full(m, r):
    a = close(sheet(m), r); v = np.zeros(DIM, np.uint8)
    for ax in range(3):
        for j in range(DIM[ax]): k = tuple(j if i == ax else slice(None) for i in range(3)); v[k] += nd.binary_fill_holes(a[k])
    return big((v >= 2) | a)
skin = join(R, 'thorax|Mammary|Pectoral reg|Presternal|Deltop|Infraclav|Inframam|Epigas|Hypoch|Umbil|abdomen|capular|Vertebral|supraclav|Lumbar|neck|Muscular tri|Carotid|auscult|Deltoid|xill|Sternocleid|Laryng|Hyoid|ubmental', 'Femoral|Inguinal')
s = close(sheet(skin, 1500000), .006); body = np.zeros(DIM, bool)
for j in range(DIM[1]):
    q = s[:, j]; body[:, j] = (np.maximum.accumulate(q, 1) & np.maximum.accumulate(q[:, ::-1], 1)[:, ::-1])
body = big(body | grow(lung | heart, .008)); arms = (np.abs(X) > .172) & (Y < 1.33); body &= ~arms
stump = ((np.abs(X) - .168) / .056) ** 2 + ((Y - 1.392) / .058) ** 2 + ((Z + .022) / .062) ** 2 < 1; body &= (np.abs(X) < .168) | stump | (Y < 1.33) # A bust, with round shoulders.
body = big(nd.gaussian_filter(body.astype(np.float32), 5) > .5); body |= grow(lung | heart, .008); body = nd.gaussian_filter(body.astype(np.float32), 2) > .5; print('body', round(body.sum() * H ** 3 * 1e3, 1), 'litres')
P['body'] = mesh(body, 16000, 2.2)
bag = big(nd.binary_fill_holes(close(full(join(V, '^Stomach'), .005), .016))); print('stomach', round(bag.sum() * H ** 3 * 1e6)); ys = np.where(bag.any((0, 2)))[0]; top = LO[1] + ys[-1] * H
P['stomach-air'] = mesh(big((nd.gaussian_filter(shrink(bag, .004).astype(np.float32), 4) > .5) & (Y > top - .034)), 1200)
P['liver'] = mesh(full(join(V, '^Liver'), .004), 4000)
# ---- air of the big tubes, vessels, bones: from the original surfaces
def tidy(m, faces=None):
    trimesh.repair.fill_holes(m); trimesh.repair.fix_normals(m)
    if faces and len(m.faces) > faces: q = fs.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_count=faces, agg=1); m = trimesh.Trimesh(*q[:2], process=True); trimesh.repair.fill_holes(m)
    return m
air = shrink(nd.binary_fill_holes(close(sheet(join(V, '^Trachea$|bronchus|bronchi', None), 900000), .0026)), .0006)
P['air-out'] = mesh(big(air & ~lung), 5000, .7)
ves = sheet(join(C, r'(artery|vein) of (right|left) lung|pulmonary (artery|vein)'), 1500000); ves = nd.binary_fill_holes(close(ves, .0024))
def tubes(paths):
    v, f = [], []
    for a, b, ra, rb in paths:
        d = b - a; L = np.linalg.norm(d)
        if L < 1e-5: continue
        d /= L; u = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); k = len(v); n = 5
        for c, r in ((a, ra), (b, rb)): v += [c + r * (np.cos(t) * u + np.sin(t) * w) for t in np.arange(n) * 2 * np.pi / n]
        for j in range(n): q = (j + 1) % n; f += [[k + j, k + q, k + n + q], [k + j, k + n + q, k + n + j]]
        for j in range(1, n - 1): f += [[k, k + j + 1, k + j], [k + n, k + n + j, k + n + j + 1]]
    return trimesh.Trimesh(np.array(v), np.array(f), process=False)
def twigs(seg, start, seed, count=210):
    """Small vessels: drawn by BAMS. They branch from the real ones and thin out towards the pleura."""
    rng = np.random.default_rng(seed); deep = nd.distance_transform_edt(seg) * H; ok = np.argwhere(deep > .007); goal = (ok[rng.choice(len(ok), count, replace=False)] + rng.random((count, 3))) * H + LO
    nodes, up, far = [start], [-1], [0.]
    for g in goal[np.argsort(np.linalg.norm(goal - start, axis=1))]:
        N = np.array(nodes); d = np.linalg.norm(N - g, axis=1); i = int(np.argmin(d + .35 * np.array(far) + .02 * (d < .006)))
        a = N[i]; mid = (a + g) / 2 + rng.normal(0, .06, 3) * np.linalg.norm(g - a)
        nodes.append(mid); up.append(i); far.append(far[i] + np.linalg.norm(mid - a)); nodes.append(g); up.append(len(nodes) - 2); far.append(far[-1] + np.linalg.norm(g - mid))
    leaves = np.zeros(len(nodes)); kids = np.zeros(len(nodes), int)
    for i in range(len(nodes) - 1, 0, -1): leaves[i] = max(1, leaves[i]); leaves[up[i]] += leaves[i]
    r = np.minimum(.00042 * leaves ** .4, .0026); return tubes([(nodes[up[i]], nodes[i], min(r[up[i]], r[i] * 1.35), r[i]) for i in range(1, len(nodes))])
for k, (n, seg) in enumerate(SOLID.items()):
    inside = ves & seg; side = np.array([-.035 if n[0] in 'rm' else .035, 1.315, -.01]); at = np.argwhere(inside if inside.sum() > 30 else seg) * H + LO; start = at[np.argmin(np.linalg.norm(at - side, axis=1))]
    real = mesh(inside, 3000, .6) if inside.sum() > 60 else None; small = twigs(seg, start, k + 1, 150 if seg.sum() * H ** 3 < 3e-4 else 260)
    P['ves-' + n] = trimesh.util.concatenate([m for m in (real, small) if m is not None])
    a = air & seg
    if a.sum() > 60: P['air-' + n] = mesh(a, 1500, .6)
def bone(name, rx, no=None, faces=2600, per=True):
    base = sorted({re.sub(r'_\d+$', '', n) for n in B if re.search(rx, n) and not (no and re.search(no, n))}); L = [tidy(join(B, '^' + re.escape(b) + r'(_\d+)?$'), faces) for b in base]
    L = [m if m.is_watertight else mesh(full(join(B, '^' + re.escape(b) + r'(_\d+)?$'), .003), faces, .7) for m, b in zip(L, base)]
    P[name] = trimesh.util.concatenate(L); print(name, len(base), 'open', sum(not m.is_watertight for m in L))
for side in 'lr': bone('ribs-' + side, r'^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib\.' + side, None, 1500); bone('clavicle-' + side, r'^Clavicle\.' + side); bone('scapula-' + side, r'^Scapula\.' + side, None, 5000); P['humerus-' + side] = mesh(big(full(join(B, r'^Humerus\.' + side), .003) & shrink(body, .012) & (np.abs(X) > .13)), 1800, .8)
bone('spine', r'^Vertebra (C[567]|T\d+|L[123])(_|$)', None, 2600); bone('sternum', r'^(Body of sternum|Manubrium of sternum|Xiphoid)')
def write(parts, path):
    """A small glb: positions in 16 bits (a step is under 0.01 mm), short indices."""
    import json, struct
    blob, views, acc, meshes, nodes = b'', [], [], [], []
    for n, m in parts.items():
        v = np.asarray(m.vertices, np.float64); lo, size = v.min(0), (v.max(0) - v.min(0)).max(); q = np.round((v - lo) / size * 65535).astype(np.uint16); f = np.asarray(m.faces, np.uint32).ravel(); f = f.astype(np.uint16) if len(v) < 65536 else f
        for data, target, stride in ((np.pad(q, ((0, 0), (0, 1))).tobytes(), 34962, 8), (f.tobytes(), 34963, None)):
            views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target, **({'byteStride': stride} if stride else {})}); blob += data + b'\0' * (-len(data) % 4)
        acc += [{'bufferView': len(views) - 2, 'componentType': 5123, 'normalized': True, 'count': len(q), 'type': 'VEC3', 'min': (q.min(0)).tolist(), 'max': (q.max(0)).tolist()}, {'bufferView': len(views) - 1, 'componentType': 5123 if f.dtype == np.uint16 else 5125, 'count': len(f), 'type': 'SCALAR'}]
        meshes.append({'name': n, 'primitives': [{'attributes': {'POSITION': len(acc) - 2}, 'indices': len(acc) - 1}]}); nodes.append({'name': n, 'mesh': len(meshes) - 1, 'translation': lo.tolist(), 'scale': [size] * 3})
    j = json.dumps({'asset': {'version': '2.0', 'copyright': 'Z-Anatomy, CC BY-SA 4.0, changed by BAMS'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
write(P, OUT); import os; print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', sum(len(m.faces) for m in P.values()), 'faces')
