"""A drawn microscope slide of the wall of the gut, stained like haematoxylin and eosin (nuclei violet, the rest pink).
Drawn by BAMS, cell by cell: no photograph is copied. Cut along the tube, so the circular muscle is cut across.
  python make_slide.py OUT   writes OUT/slide.svg and OUT/zones.json (then make_slide.mjs turns it into slide.webp)
"""
import json, sys, os
import numpy as np
g = np.random.default_rng(5); W, H = 1500, 1180; out, Z = [], {}
TAU = 2 * np.pi; U, N = g.uniform, g.normal
def d(P, close=True):
    """A smooth line through points."""
    P = np.array(P, float); n = len(P); s = f"M{P[0][0]:.1f} {P[0][1]:.1f}"
    for i in range(n if close else n - 1):
        a, b, c, e = (P[(i + k) % n] if close else P[min(max(i + k, 0), n - 1)] for k in (-1, 0, 1, 2)); u, v = b + (c - a) / 6, c - (e - b) / 6; s += f"C{u[0]:.1f} {u[1]:.1f} {v[0]:.1f} {v[1]:.1f} {c[0]:.1f} {c[1]:.1f}"
    return s + ("Z" if close else "")
def put(s): out.append(s)
def path(P, fill, op=1, more="", close=True): put(f'<path d="{d(P, close)}" fill="{fill}" opacity="{op:.2f}" {more}/>')
def line(P, col, w, op=1): put(f'<path d="{d(P, False)}" fill="none" stroke="{col}" stroke-width="{w:.1f}" opacity="{op:.2f}" stroke-linecap="round"/>')
def blobP(x, y, a, b, t=0, k=9, j=.08): q = np.linspace(0, TAU, k, endpoint=False); r = 1 + N(size=k) * j; X, Y = a * r * np.cos(q), b * r * np.sin(q); return np.stack([x + X * np.cos(t) - Y * np.sin(t), y + X * np.sin(t) + Y * np.cos(t)], 1)
VIO = ["#5b3a86", "#6a4593", "#4f2f78", "#73509c", "#5f3c8c"]
def nucleus(x, y, a, b, t=0, op=.92, pale=False):
    c = g.choice(VIO); path(blobP(x, y, a, b, t, 8, .05), c if not pale else "#8d6bb0", op)
    if a > 4:
        for _ in range(3): u, w = U(-.5, .5, 2); put(f'<circle cx="{x + u * a:.1f}" cy="{y + w * b:.1f}" r="{max(.7, b * .17):.1f}" fill="#35195c" opacity=".55"/>')
def zone(i, P): Z.setdefault(i, []).append(np.array(P))
xs = np.linspace(-20, W + 20, 60)
wob = lambda y, a, f, p=0: np.stack([xs, y + a * np.sin(xs / f + p) + a * .4 * np.sin(xs / f * 2.7 + 1)], 1)
L = {"mmi": wob(508, 5, 170), "mmo": wob(524, 5, 170), "sub": wob(541, 5, 170), "circ": wob(742, 6, 210, 1), "gap": wob(918, 4, 260, 2), "long": wob(946, 4, 260, 2), "ser": wob(1066, 5, 240, .6), "end": wob(1098, 6, 200, .2)}
yat = lambda k, x: np.interp(x, L[k][:, 0], L[k][:, 1]); band = lambda a, b: np.vstack([L[a], L[b][::-1]])
def straight(P): return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in P) + "Z"
# ---- grounds
put(f'<rect width="{W}" height="{H}" fill="#fbf7f8"/>')
lp = np.vstack([[[-20, 250]], [[W + 20, 250]], L["mmi"][::-1]])
TOPS = []; x = 24
while x < W + 30: w = U(84, 102); TOPS.append((x + w / 2, w, U(40, 92))); x += w + U(14, 24)
BASEY = 312
def finger(cx, w, top, lean, inn=0):
    """The outline of a villus, from its left foot round its tip to its right foot."""
    t = np.linspace(0, 1, 15); hw = (w / 2 - inn) * np.array([1.02, .96, .93, .92, .93, .95, .97, .98, .97, .95, .92, .86, .74, .52, .20]); y = BASEY + (top + inn - BASEY) * t; c = cx + lean * t**2 * 26 + 3.5 * np.sin(t * 7 + cx); l = np.stack([c - hw, y], 1); r = np.stack([c + hw, y], 1); return np.vstack([l, r[::-1]])
LEAN = U(-1, 1, len(TOPS)); VILLI = [finger(c, w, t, l, 24) for (c, w, t), l in zip(TOPS, LEAN)]
# one floor under the villi and one path for all
floor = np.array([[-20, BASEY - 6], [W + 20, BASEY - 6], [W + 20, 530], [-20, 530]]); put(f'<path d="{straight(floor)}" fill="#f6d5de"/>')
zone("lamina-propria", [[-20, BASEY], [W + 20, BASEY], [W + 20, 506], [-20, 506]])
for V in VILLI: path(V, "#f6d5de"); zone("lamina-propria", V)
for _ in range(420): x, y = U(0, W), U(BASEY - 10, 505); t = U(0, TAU); line([[x, y], [x + 11 * np.cos(t), y + 7 * np.sin(t)], [x + 22 * np.cos(t + .4), y + 13 * np.sin(t + .4)]], g.choice(["#e9a9bb", "#eebccb", "#f2c9d5"]), U(1, 2.2), .6)
def cell_row(P, h, side, goblet=.17, w=11.5, close=False, small=1.):
    """Columnar cells standing on a line. `side` is the way their tops look."""
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at = lambda q: np.stack([np.interp(q, s, P[:, k]) for k in (0, 1)], -1); n = max(3, int(s[-1] / w)); q = np.linspace(0, s[-1], n + 1); A = at(q); T = at(np.clip(q + 4, 0, s[-1])) - at(np.clip(q - 4, 0, s[-1])); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; Nn = np.stack([T[:, 1], -T[:, 0]], 1) * side; B = A + Nn * h
    for i in range(n):
        a, b, c, e = A[i], A[i + 1], B[i + 1], B[i]; m = (a + b) / 2; up = (e + c) / 2 - m; L_ = np.linalg.norm(up) + 1e-6; ang = np.arctan2(up[1], up[0]); gob = g.random() < goblet; fill = g.choice(["#eeb3c8", "#ebabc2", "#f0bdcf", "#e9a6be"])
        put(f'<path d="M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}L{c[0]:.1f} {c[1]:.1f}L{e[0]:.1f} {e[1]:.1f}Z" fill="{fill}" stroke="#d98aa8" stroke-width=".7"/>')
        if gob: path(blobP(*(m + up * .66), L_ * .31, min(w * .56, 7), ang, 10, .03), "#f4f0fa", .97, 'stroke="#c9b9df" stroke-width="1"'); nucleus(*(m + up * .18), 3.1 * small, 4.1 * small, ang); zone("goblet-cells", blobP(*(m + up * .5), L_ * .5, w * .55, ang, 10, 0))
        else: nucleus(*(m + up * (.34 + N() * .035)), 7.2 * small, 3.6 * small, ang)
    return A, B
for V in VILLI:
    core = V.copy(); A, B = cell_row(core, 24, 1, .16)
    put(f'<path d="{d(B, False)}" fill="none" stroke="#c45f86" stroke-width="3.2" opacity=".75"/>'); line(A, "#d08aa2", 1.4, .7); zone("epithelium", np.vstack([A, B[::-1]]))
    x0, x1 = core[:, 0].min(), core[:, 0].max(); cx = (x0 + x1) / 2
    for _ in range(24):
        y = U(core[:, 1].min() + 26, BASEY); k = np.argmin(abs(core[:15, 1] - y)); a, b = core[k, 0] + 4, core[-1 - k, 0] - 4; nucleus(U(a, b), y, U(2.2, 3.5), U(2, 3.1), U(0, 3))
    for _ in range(2):
        y = U(core[:, 1].min() + 60, BASEY - 10); k = np.argmin(abs(core[:15, 1] - y)); a, b = core[k, 0] + 10, core[-1 - k, 0] - 10
        if b > a: c = blobP(U(a, b), y, 6, 8); path(c, "#fdf3f5", 1, 'stroke="#c76f8d" stroke-width="2"'); m = c.mean(0); [path(blobP(m[0] + N() * 2.4, m[1] + N() * 3, 2.6, 2.3), "#e0526a", .95) for _ in range(3)]; zone("blood-capillary", c)
# ---- crypts
CR = []
for i in range(len(TOPS) - 1):
    cx = (TOPS[i][0] + TOPS[i][1] / 2 + TOPS[i + 1][0] - TOPS[i + 1][1] / 2) / 2; CR.append((cx, 0)); CR.append((cx + 50, 1))
fx = 905
for cx, kind in CR:
    if abs(cx - fx) < 128 and not (kind == 0 and abs(cx - fx) > 112): continue
    if kind == 0:
        b = U(470, 486); t = np.linspace(0, 1, 9); mid = np.stack([cx + 4 * np.sin(t * 4 + cx), BASEY - 4 + (b - BASEY + 4) * t], 1); hw = np.r_[np.full(8, 20.), 17]; Lf = mid - np.c_[hw, 0 * hw]; Rt = mid + np.c_[hw, 0 * hw]; q = np.linspace(np.pi, 0, 7)[1:-1]; bot = np.stack([mid[-1, 0] + 17 * np.cos(q), b + 12 * np.sin(q)], 1); P = np.vstack([Lf, bot, Rt[::-1]]); path(P, "#fbf1f5"); A, B = cell_row(P, 16.5, -1 * -1, .12, 9.5, small=.78); zone("crypts", P); line(A, "#c98099", 1.3, .7)
    else:
        for y in (U(372, 384), U(436, 452)):
            P = blobP(cx, y, 21, 20, 0, 22, .025); P = np.vstack([P, P[:1]]); path(P[:-1], "#fbf1f5"); cell_row(P, 15, -1, .12, 9, small=.78); zone("crypts", P[:-1])
for _ in range(330):
    x, y = U(0, W), U(BASEY, 500)
    if all(abs(x - c) > 27 for c, _ in CR) or g.random() < .25: nucleus(x, y, U(2.1, 3.3), U(2, 3), U(0, 3), .85)
# ---- a follicle
F = blobP(fx, 432, 112, 64, 0, 16, .03); path(F, "#cbb4dd", 1); path(blobP(fx, 428, 62, 36, 0, 12, .03), "#dccbe8", 1); zone("lymph-follicle", F)
for _ in range(900):
    a, r = U(0, TAU), np.sqrt(U(0, 1)); x, y = fx + 110 * r * np.cos(a), 432 + 62 * r * np.sin(a)
    if g.random() < (.45 if r < .55 else 1): nucleus(x, y, 3.1 if r > .55 else 3.8, 2.9 if r > .55 else 3.3, 0, .9, r < .55)
# ---- muscularis mucosae
def muscle_long(a, b, fill, edge, hgt, lw=92, nuc=.9, zone_id=None, dens=1.):
    put(f'<path d="{straight(band(a, b))}" fill="{fill}"/>'); top = L[a]; th = (L[b][:, 1] - L[a][:, 1]).mean(); rows = max(1, int(th / hgt))
    for r in range(rows):
        x = U(-60, 0)
        while x < W:
            w = lw * U(.85, 1.15); y = yat(a, x + w / 2) + (r + .5) * th / rows + N() * .8; s = (yat(a, x + w) - yat(a, x)) / w; t = np.arctan(s); P = np.array([[-.5, 0], [-.2, -.42], [.05, -.5], [.28, -.38], [.5, 0], [.22, .4], [0, .5], [-.26, .4]]) * [w, th / rows * 1.02]; P = P @ np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]]) + [x + w / 2, y]; path(P, g.choice(edge), .8, 'stroke="#c4607f" stroke-width=".6" stroke-opacity=".6"')
            if g.random() < nuc: nucleus(x + w / 2 + N() * 8, y, min(w * .15, 11), max(1.5, th / rows * .2), t)
            x += w * .93
    zone(zone_id, band(a, b))
def muscle_round(a, b, fill, edge, size, zone_id, nuc=.3, bundle=True):
    put(f'<path d="{straight(band(a, b))}" fill="{fill}"/>'); y0 = L[a][:, 1].min(); y1 = L[b][:, 1].max(); r = 0; y = y0
    while y < y1 + size:
        x = -size + (size * .5 if r % 2 else 0)
        while x < W + size:
            q = size * U(.40, .5); X, Y = x + N() * .8, y + N() * .8
            if yat(a, X) + q * .7 < Y < yat(b, X) - q * .7 and not (bundle and abs(((X + 22 * np.sin(Y / 47)) % 172) - 86) < 4.2):
                path(blobP(X, Y, q, q * .94, U(0, 3), 7, .06), g.choice(edge), .95, 'stroke="#f7d3dc" stroke-width="1"')
                if g.random() < nuc: nucleus(X, Y, q * .36, q * .36)
            x += size
        y += size * .87; r += 1
    zone(zone_id, band(a, b))
muscle_round("mmi", "mmo", "#eab0bd", ["#dd7c95", "#e08aa0", "#d97490"], 6.6, "mm-inner", .25, False); muscle_long("mmo", "sub", "#eab0bd", ["#dd7c95", "#e0879d", "#d6708c"], 5.6, 60, .8, "mm-outer")
# ---- submucosa: wavy collagen, vessels, a ganglion
put(f'<path d="{straight(band("sub", "circ"))}" fill="#fbe9ed"/>'); zone("submucosa", band("sub", "circ"))
for _ in range(560):
    x = U(-60, W); y = U(yat("sub", x) + 5, yat("circ", x) - 5); n = 7; l = U(70, 170); k = np.linspace(0, 1, n); p = U(0, 6); Y = y + U(2, 6) * np.sin(k * U(6, 12) + p) + N() * 8 * k; X = x + l * k; line(np.stack([X, np.clip(Y, yat("sub", X) + 4, yat("circ", X) - 4)], 1), g.choice(["#eda9ba", "#f0b9c7", "#e898ad", "#f4c8d3"]), U(1.3, 4.2), U(.5, .9))
for _ in range(130): x = U(0, W); nucleus(x, U(yat("sub", x) + 8, yat("circ", x) - 8), U(5, 8), U(1.3, 2), N() * .4, .85)
def vessel(name, x, y, a, b, wall, cells, kind):
    O = blobP(x, y, a + wall, b + wall, 0, 16, .025 if kind != "v" else .07); I = blobP(x, y, a, b, 0, 16, .03 if kind != "v" else .08)
    path(O, {"a": "#dd7f97", "v": "#eba9b9", "l": "#f3c9d4"}[kind], 1, 'stroke="#c96a86" stroke-width="1"')
    if kind == "a": [line(blobP(x, y, a + wall * f, b + wall * f, 0, 18, .01), "#c9607f", 1, .55) for f in (.35, .65)]; [nucleus(x + (a + wall * .55) * np.cos(t), y + (b + wall * .55) * np.sin(t), 5, 1.6, t + 1.57) for t in np.linspace(0, TAU, 12)[:-1]]
    path(I, "#fffafb"); [nucleus(x + a * 1.02 * np.cos(t), y + b * 1.02 * np.sin(t), 4.6, 1.5, t + 1.57) for t in np.linspace(.3, TAU + .3, 7 if kind == "a" else 9)[:-1]]
    for _ in range(cells): t, r = U(0, TAU), np.sqrt(U(0, .72)); path(blobP(x + a * r * np.cos(t), y + b * r * np.sin(t), 4.4, 4, 0, 8, .03), g.choice(["#e2566c", "#dc4a63", "#e7677a"]), .95)
    zone(name, O)
vessel("submucosal-artery", 250, 652, 25, 23, 15, 34, "a"); vessel("submucosal-vein", 352, 660, 46, 30, 5, 120, "v"); vessel("lymph-vessel", 468, 640, 32, 17, 2.4, 2, "l"); vessel("submucosal-artery", 1215, 630, 18, 17, 11, 18, "a"); vessel("submucosal-vein", 1296, 640, 34, 20, 4, 62, "v")
def ganglion(name, x, y, a, b, cells, t=0):
    P = blobP(x, y, a, b, t, 18, .05); path(P, "#e9d0e2", 1, 'stroke="#cf9fbd" stroke-width="1.6"'); zone(name, P)
    for _ in range(int(a * .5)): u, r = U(0, TAU), np.sqrt(U(0, .8)); X, Y = x + a * r * np.cos(u), y + b * r * np.sin(u); line([[X - 11, Y + N() * 2], [X, Y], [X + 11, Y + N() * 2]], "#d8b3cf", 1.6, .8); nucleus(X, Y, 3.2, 1.9, N() * .5, .85)
    for u, r in cells: X, Y = x + u * a, y + r * b; q = min(b * .46, 15); path(blobP(X, Y, q * 1.15, q, 0, 11, .06), "#c995c1", 1, 'stroke="#b57fae" stroke-width="1"'); path(blobP(X + q * .2, Y, q * .46, q * .46, 0, 9, .02), "#f0e0f0", 1, 'stroke="#8c5d9c" stroke-width="1"'); put(f'<circle cx="{X + q * .2:.1f}" cy="{Y:.1f}" r="{q * .15:.1f}" fill="#4b2673"/>')
ganglion("meissner-plexus", 690, 690, 46, 19, [(-.52, .1), (.02, -.15), (.52, .12)]); ganglion("meissner-plexus", 1050, 694, 38, 17, [(-.35, .05), (.4, -.1)])
# ---- muscularis externa
muscle_round("circ", "gap", "#f6ccd6", ["#dc7792", "#e0859c", "#d76d8a", "#de7f97"], 14.5, "circular-muscle", .34)
put(f'<path d="{straight(band("gap", "long"))}" fill="#fae3e9"/>')
for _ in range(120): x = U(0, W); y = (yat("gap", x) + yat("long", x)) / 2 + N() * 5; line([[x, y], [x + 24, y + N() * 3], [x + 52, y + N() * 3]], "#eeb4c3", U(1, 2.6), .8)
muscle_long("long", "ser", "#f2bfcb", ["#dc7792", "#e0859c", "#d76d8a", "#e28ba1"], 15, 124, .85, "longitudinal-muscle")
for x, a, c in ((215, 84, [(-.68, 0), (-.3, .1), (.1, -.1), (.55, .05)]), (720, 104, [(-.74, .05), (-.42, -.1), (-.08, .1), (.28, -.05), (.64, .08)]), (1248, 78, [(-.6, 0), (-.1, .1), (.42, -.08)])): ganglion("auerbach-plexus", x, (yat("gap", x) + yat("long", x)) / 2, a, 21, c)
# ---- serosa
put(f'<path d="{straight(band("ser", "end"))}" fill="#fbe6eb"/>'); zone("serosa", band("ser", "end"))
for _ in range(170): x = U(-50, W); y = U(yat("ser", x) + 3, yat("end", x) - 4); X = np.array([x, x + 30, x + 64, x + 96]); line(np.stack([X, np.clip(y + N(size=4) * 2.5, yat("ser", X) + 2, yat("end", X) - 3)], 1), g.choice(["#eda9ba", "#f0b9c7", "#e898ad"]), U(1, 2.6), .8)
line(L["end"], "#d5819c", 3, .95); [nucleus(x, yat("end", x) - .5, 8, 2.1, 0) for x in np.arange(18, W, 37)]
# ---- the soft look of a real section
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 14 {W - 28} {H - 28}" width="{W - 28}" height="{H - 28}"><defs>
<filter id="tissue" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .016" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="11" xChannelSelector="R" yChannelSelector="G" result="w"/><feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="2" seed="9" result="f"/><feColorMatrix in="f" values="0 0 0 0 .55  0 0 0 0 .25  0 0 0 0 .45  0 0 0 .26 -.06" result="grain"/><feComposite in="grain" in2="w" operator="in" result="gr"/><feMerge><feMergeNode in="w"/><feMergeNode in="gr"/></feMerge></filter>
<radialGradient id="light" cx="50%" cy="46%" r="75%"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#a58a9c" stop-opacity=".18"/></radialGradient></defs>
<g filter="url(#tissue)">{''.join(out)}</g><rect width="{W}" height="{H}" fill="url(#light)"/></svg>'''
os.makedirs(sys.argv[1], exist_ok=True); open(os.path.join(sys.argv[1], "slide.svg"), "w").write(svg)
short = lambda P: "M" + "L".join(f"{min(max(x - 14, 0), W - 28):.0f} {min(max(y - 14, 0), H - 28):.0f}" for x, y in P) + "Z"
json.dump({"w": W - 28, "h": H - 28, "parts": [{"id": k, "d": "".join(short(P) for P in v)} for k, v in Z.items()]}, open(os.path.join(sys.argv[1], "zones.json"), "w"), separators=(",", ":"))
print("PASS:", round(len(svg) / 1e6, 1), "MB,", {k: len(v) for k, v in Z.items()})
