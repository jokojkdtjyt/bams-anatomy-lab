"""Builds the living rectum and anal canal of the intestinal phase, cut in half from the front (coronal section).

    python3 tools/make_rectum.py bams-anatomy-lab/public/door/rectum.glb [picture.png]

Needs Blender's Python module (pip install bpy), or run it inside Blender. Drawn by BAMS. The layout follows Gray's
coronal section of the anal canal (public domain): the internal sphincter is the end of the circular muscle, thickened;
the external sphincter surrounds it and goes lower; the levator ani comes down like a funnel, with the puborectalis sling
behind the junction. Sizes in metres. Each shape key is one thing the organ can do.
"""
import math, random, sys
import bpy
import numpy as np

KEYS = ["fill", "inner", "open", "squeeze", "push"]
REST = dict.fromkeys(KEYS, 0.0)
TOP, END = .086, -.041
pi = math.pi
lerp = lambda a, b, t: a + (b - a) * t
def sm(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def bell(x, c, w): return math.exp(-((x - c) / w) ** 2)

# --- one description of the tube, shared by every layer --------------------------------------------------------
def lumen(s, y):
    """Radius of the inside, without its folds. src/transit/door.ts has the same rule for what travels in it."""
    top = sm(-.004, .012, y)
    r = lerp(.0011, .0085 - .0015 * sm(.05, .086, y), top)
    r += s["fill"] * (.0245 * math.exp(-abs((y - .034) / .034) ** 2.6) + .004 * top)
    r += s["inner"] * .0062 * bell(y, -.003, .0095)
    r += s["open"] * .0098 * (1 - sm(.002, .02, y))
    return r
def axis(s, y):
    """The rectum leans back above the junction. The sling keeps this angle, and it opens on the toilet."""
    lean = lerp(.62, .3, s["open"]) + .1 * s["squeeze"]
    return lean * (math.sqrt(max(0, y + .002) ** 2 + .012 ** 2) - .012 if y > -.002 else 0) - .0022 * s["squeeze"] * bell(y, .001, .012)
def down(s, y, r):
    """Pushing lowers the floor; holding on lifts it."""
    near = 1 - sm(.022, .066, r)
    return (-.0085 * s["push"] + .0022 * s["squeeze"]) * near * (1 - sm(.012, .07, y))
def wrinkle(s, y, a):
    flat = 1 - .85 * min(1, s["fill"])
    r = .0011 * flat * math.sin(a * 9 + 2.2 * math.sin(y * 95)) * sm(.004, .02, y)
    # Three transverse folds, left, right, left. They stay when the rectum fills.
    for c, side, big in ((.021, 1, .8), (.043, -1, 1.15), (.064, 1, .75)):
        turn = max(0, math.cos(a) * side * .75 + .35)
        r -= (.0035 + .0062 * s["fill"]) * big * bell(y - .0025 * math.cos(a) * side, c, .0028) * turn ** .8
    # The anal columns, and the small valves that join them at the pectinate line.
    if y < .004:
        up = sm(-.019, -.0165, y) * (1 - sm(-.002, .004, y)); wide = .16 + s["inner"] * .5 + s["open"] * .75
        r -= .0021 * wide * up * abs(math.cos(a * 5)) ** 1.4
        r -= .0013 * wide * bell(y, -.0178 + .0011 * abs(math.cos(a * 5)), .0009)
    return r
def at(s, y, a, r):
    """a runs behind the canal from the left of the picture's right (0) to its left (pi)."""
    return (math.cos(a) * r, math.sin(a) * r + axis(s, y), y + down(s, y, r))
LINING = lambda y: lerp(.0021, .0026, sm(-.004, .02, y))
def r_in(s, y, a): return max(.0005, lumen(s, y) + wrinkle(s, y, a))
def r_lining(s, y): return lumen(s, y) + LINING(y) * (1 - .22 * s["fill"] * sm(0, .02, y))
def sphincter(s, y):
    """Thickness of the internal sphincter: the circular muscle, five times thicker."""
    u = 1 - sm(-.008, .005, y)
    return .0054 * u * sm(-.0318, -.027, y) * (1 - .3 * s["inner"] - .16 * s["open"])
def coat(s, y): return lerp(.0014, .0046, sm(-.006, .008, y)) * (1 - .34 * s["fill"] * sm(0, .02, y))
def r_ias(s, y): return r_lining(s, y) + .0002 + sphincter(s, y)
def r_wall(s, y): return r_ias(s, y) + coat(s, y) * sm(-.0385, -.031, y)

# --- making a mesh with its shape keys --------------------------------------------------------------------------
objects = {}
def state(key): return {**REST, key: 1.0} if key else dict(REST)
class Build:
    def __init__(self, name): self.name, self.verts, self.faces, self.tints, self.fns = name, [], [], [], []
    def sheet(self, nu, nv, fn, tint, out):
        """fn(state, u, v) gives a point. out(u, v) gives a point outside the surface, to turn the faces the right way."""
        base = len(self.fns)
        for i in range(nu):
            for j in range(nv):
                u, v = i / (nu - 1), j / (nv - 1)
                self.fns.append(lambda s, u=u, v=v: fn(s, u, v)); self.tints.append(tint(u, v))
        r = dict(REST); i, j = nu // 2, nv // 2
        p = [np.array(fn(r, a / (nu - 1), b / (nv - 1))) for a, b in ((i - 1, j), (i, j), (i, j - 1))]
        flip = np.dot(np.cross(p[1] - p[0], p[1] - p[2]), np.array(out(i / (nu - 1), j / (nv - 1))) - p[1]) < 0
        for i in range(nu - 1):
            for j in range(nv - 1):
                q = [base + i * nv + j, base + (i + 1) * nv + j, base + (i + 1) * nv + j + 1, base + i * nv + j + 1]
                self.faces.append(q[::-1] if flip else q)
    def shell(self, nu, na, nw, y_of, inner, outer, tint, a0=0, a1=pi, point=at):
        """A half tube with two cut faces and two ends. tint(kind, y, a, w)."""
        def p(s, u, a, w):
            y = y_of(u); lo, hi = inner(s, y, a), outer(s, y, a); return point(s, y, a, lerp(lo, max(lo + .00005, hi), w))
        A = lambda v: lerp(a0, a1, v)
        self.sheet(nu, na, lambda s, u, v: p(s, u, A(v), 0), lambda u, v: tint("in", y_of(u), A(v), 0), lambda u, v: p(REST, u, A(v), -1))
        self.sheet(nu, na, lambda s, u, v: p(s, u, A(v), 1), lambda u, v: tint("out", y_of(u), A(v), 1), lambda u, v: p(REST, u, A(v), 2))
        for a, d in ((a0, -.2), (a1, .2)):
            self.sheet(nu, nw, lambda s, u, v, a=a: p(s, u, a, v), lambda u, v, a=a: tint("cut", y_of(u), a, v), lambda u, v, a=a, d=d: p(REST, u, a + d, v))
        for u0, d in ((0, .01), (1, -.01)):
            self.sheet(na, nw, lambda s, u, v, u0=u0: p(s, u0, A(u), v), lambda u, v, u0=u0: tint("end", y_of(u0), A(u), v), lambda u, v, u0=u0, d=d: tuple(np.array(p(REST, u0, A(u), v)) + (0, 0, d)))
    def tube(self, path, r0, r1, carry, n=5, tint=(1, 1, 1), ball=0):
        """A thin branch. It keeps its shape and is carried by a point of the wall."""
        base = len(self.fns); path = [np.array(q, float) for q in path]
        for k, q in enumerate(path):
            t = path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]; t /= np.linalg.norm(t) + 1e-12
            x = np.cross(t, (0, 1, 0.01)); x /= np.linalg.norm(x) + 1e-12; z = np.cross(t, x)
            r = lerp(r0, r1, k / (len(path) - 1)); own = carry[k] if isinstance(carry, list) else carry
            for i in range(n):
                g = q + r * (math.cos(2 * pi * i / n) * x + math.sin(2 * pi * i / n) * z)
                self.fns.append(lambda s, g=g, own=own, home=np.array(own(REST)): tuple(g + np.array(own(s)) - home)); self.tints.append(tint)
        for k in range(len(path) - 1):
            for i in range(n):
                j = (i + 1) % n; self.faces.append([base + k * n + i, base + k * n + j, base + (k + 1) * n + j, base + (k + 1) * n + i])
        if ball: self.ball(path[-1], ball, carry, tint)
    def ball(self, c, r, carry, tint=(1, 1, 1), squash=(1, 1, 1), nu=5, nv=7):
        base = len(self.fns); home = np.array(carry(REST)); c = np.array(c)
        for i in range(nu):
            for j in range(nv):
                a, b = pi * i / (nu - 1), 2 * pi * j / nv
                g = c + r * np.array([math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)]) * squash
                self.fns.append(lambda s, g=g: tuple(g + np.array(carry(s)) - home)); self.tints.append(tint)
        for i in range(nu - 1):
            for j in range(nv):
                k = (j + 1) % nv; self.faces.append([base + i * nv + j, base + (i + 1) * nv + j, base + (i + 1) * nv + k, base + i * nv + k])
    def done(self):
        points = {key: np.array([fn(state(key)) for fn in self.fns]) for key in [None, *KEYS]}
        mesh = bpy.data.meshes.new(self.name); mesh.from_pydata(points[None].tolist(), [], self.faces); mesh.update()
        for face in mesh.polygons: face.use_smooth = True
        item = bpy.data.objects.new(self.name, mesh); bpy.context.collection.objects.link(item)
        item.shape_key_add(name="Basis")
        for key in KEYS:
            block = item.shape_key_add(name=key); block.data.foreach_set("co", points[key].astype("f4").ravel()); block.value = 0
        color = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        color.data.foreach_set("color", np.c_[np.array(self.tints, "f4"), np.ones(len(self.tints), "f4")].ravel())
        mesh.color_attributes.active_color = color
        objects[self.name] = item

random.seed(7)
hue = lambda base, k: tuple(min(1.25, c * k) for c in base)
noise = lambda *p: __import__("mathutils").noise.noise(__import__("mathutils").Vector(p))

def build():
    # Lining of the rectum, then of the canal: wet and folded, redder on the columns, pale below the pectinate line.
    def pink(kind, y, a, w):
        k = 1 + .1 * noise(y * 260, a * 5, 1)
        if kind == "cut": return hue((1.02, .93, .9), lerp(1.06, .9, w))
        if y > .002: return hue((1, .93, .92), k)
        if y > -.0175: return hue((.98, .74, .74), k * lerp(.8, 1.05, abs(math.cos(a * 5))))
        return hue((1.12, 1.12, 1.06), k)
    b = Build("rectal-lining"); b.shell(74, 40, 3, lambda u: lerp(TOP, .0005, u), r_in, lambda s, y, a: r_lining(s, y), pink); b.done()
    b = Build("canal"); b.shell(48, 56, 3, lambda u: lerp(.0005, END, u), r_in, lambda s, y, a: r_lining(s, y), pink); b.done()
    # The muscle of the rectum: circular inside, longitudinal outside.
    def wall(kind, y, a, w):
        if kind == "cut": return hue((1, .88, .86), .78 if .56 < w < .7 else (1.0 if w < .6 else 1.13)) if y > -.004 else hue((1.05, .95, .9), 1)
        return hue((1, .92, .9), .9 + .16 * abs(math.sin(a * 16 + noise(y * 40, a, 3) * 2)) + .08 * noise(y * 90, a * 3, 2))
    b = Build("rectum"); b.shell(62, 38, 8, lambda u: lerp(TOP, -.0372, u), lambda s, y, a: r_ias(s, y) + .0001, lambda s, y, a: r_wall(s, y) + .00025 * math.sin(a * 16) * sm(.004, .02, y), wall); b.done()
    b = Build("internal-sphincter")
    b.shell(36, 34, 6, lambda u: lerp(.0045, -.0318, u), lambda s, y, a: r_lining(s, y) + .00015, lambda s, y, a: r_ias(s, y),
        lambda kind, y, a, w: hue((1, .97, .94), 1.02 + .13 * math.sin(y * 3400) if kind == "cut" else 1 + .1 * math.sin(y * 2600 + noise(a * 3, y * 60, 5) * 2))); b.done()
    # The external sphincter: three rings one above the other. The lowest one turns in, under the internal sphincter.
    E0, E1 = -.0065, -.0418
    def ext_in(s, y, a): return lerp(r_wall(s, y) + .0004, lumen(s, y) + .0026, 1 - sm(-.0368, -.0322, y))
    def ext_out(s, y, a):
        u = (y - E0) / (E1 - E0); ring = abs(math.sin(pi * min(.999, max(.001, u)) * 3)) ** .45
        thick = (.0066 + .0026 * sm(0, .35, u)) * (.72 + .28 * ring) * sm(-.02, .1, u) * (1 - sm(.93, 1.06, u) * .75)
        return r_wall(s, max(y, -.034)) + .0004 + thick * (1 + .24 * s["squeeze"] - .16 * s["open"])
    def striped(kind, y, a, w):
        if kind == "cut": return hue((1, .9, .88), .92 + .28 * noise(y * 1500, w * 9, a) + .1 * math.sin(y * 2400))
        return hue((1, .92, .9), .95 + .2 * math.sin(y * 3600 + noise(a * 4, y * 80, 1) * 2.4))
    b = Build("external-sphincter"); b.shell(50, 38, 8, lambda u: lerp(E0, E1, u), ext_in, ext_out, striped); b.done()
    # The sling behind the junction. Its two ends run forward to the pubis, so they are cut here.
    b = Build("puborectalis")
    def sling(s, u, v, grow=1):
        a, t = lerp(-.06, pi + .06, u), 2 * pi * v; y0 = -.0015
        c = r_wall(s, y0) + .0052 - .0012 * s["squeeze"]; r = (.0041 + .0006 * s["squeeze"]) * grow
        x, d, y = at(s, y0, max(0, min(pi, a)), c + r * .92 * math.cos(t)); return (x, d - (.0006 if u in (0, 1) else 0), y + r * 1.15 * math.sin(t))
    b.sheet(46, 19, sling, lambda u, v: hue((1, .9, .87), .95 + .22 * math.sin(v * 2 * pi * 9)), lambda u, v: sling(REST, u, v, 2))
    for e in (0, 1): b.sheet(5, 19, lambda s, u, v, e=e: tuple(lerp(np.array(sling(s, e, v)), np.array(sling(s, e, v, .001)), u)), lambda u, v: hue((1, .85, .82), .9 + .3 * noise(u * 9, v * 14, 2)), lambda u, v, e=e: tuple(np.array(sling(REST, e, v, .5)) + (0, -.02, 0)))
    b.done()
    # The levator ani: a funnel from the wall of the pelvis down to the sphincter.
    def lev(s, u, a, w):
        near = r_wall(REST, .0) + .0098 + (r_wall(s, 0) - r_wall(REST, 0)); back = math.sin(a) ** 2
        far, high = lerp(.064, .057, back), lerp(.036, .019, back)
        r = lerp(near, far, u); y = lerp(-.0035, high, u ** .92 * (1 + .1 * math.sin(pi * u))) + (w - .5) * lerp(.0082, .0056, u)
        return (math.cos(a) * r, math.sin(a) * r - .0007 * (1 if a in (0, pi) else 0), y + down(s, 0, r))
    def radial(kind):
        return lambda u, v: hue((1, .9, .88), (1.22 + .34 * noise(u * 30, v * 20, 4)) if kind == "cut" else .94 + .2 * math.sin(v * 190 + noise(u * 5, v * 9, 1) * 3))
    b = Build("levator-ani")
    b.sheet(26, 64, lambda s, u, v: lev(s, u, pi * v, 1), radial(""), lambda u, v: lev(REST, u, pi * v, 3)); b.sheet(26, 64, lambda s, u, v: lev(s, u, pi * v, 0), radial(""), lambda u, v: lev(REST, u, pi * v, -3))
    for a, d in ((0, -.2), (pi, .2)): b.sheet(40, 6, lambda s, u, v, a=a: lev(s, u, a, v), radial("cut"), lambda u, v, a=a, d=d: lev(REST, u, a + d, v))
    for e, o in ((0, -.4), (1, 1.4)): b.sheet(64, 4, lambda s, u, v, e=e: lev(s, e, pi * u, v), radial("cut"), lambda u, v, e=e, o=o: lev(REST, o, pi * u, v))
    b.done()
    # Skin around the anus, with its small radial folds.
    def skin(s, r, a, w):
        verge = lumen(s, END); q = verge + .0008 + r * (1 - (verge - lumen(REST, END)) / .0615)
        y = END - .0008 - .0062 * sm(0, .024, r) + .0022 * sm(.03, .055, r) - (0 if w else .0017) + .0004 * math.sin(a * 26) * (1 - sm(.002, .014, r))
        x, d, yy = math.cos(a) * q, math.sin(a) * q, y; return (x, d, yy + down(s, -.04, q))
    R = lambda u: .0615 * u ** 1.25
    tone = lambda u, v: hue((1, 1, 1), lerp(.68, 1.03, sm(.0, .26, u)) * (1 + .05 * math.sin(v * pi * 26) * (1 - sm(.05, .3, u))))
    b = Build("skin")
    b.sheet(34, 84, lambda s, u, v: skin(s, R(u), pi * v, 0), tone, lambda u, v: tuple(np.array(skin(REST, R(u), pi * v, 0)) - (0, 0, .01))); b.sheet(34, 40, lambda s, u, v: skin(s, R(u), pi * v, 1), tone, lambda u, v: tuple(np.array(skin(REST, R(u), pi * v, 1)) + (0, 0, .01)))
    for a, d in ((0, -.01), (pi, -.01)): b.sheet(34, 3, lambda s, u, v, a=a: skin(s, R(u), a, v), lambda u, v: (1.05, .97, .92), lambda u, v, a=a, d=d: tuple(np.array(skin(REST, R(u), a, v)) + (0, d, 0)))
    b.sheet(40, 3, lambda s, u, v: skin(s, R(1), pi * u, v), lambda u, v: (1, 1, 1), lambda u, v: skin(REST, .08, pi * u, v))
    b.done()
    # The fat of the ischio-anal fossa fills the room between the levator, the sphincter and the skin. Lobules on its surface.
    from mathutils import noise as N, Vector
    def fat(s, u, a, w, lump=True):
        """u from the sphincter to the wall of the pelvis, w from the skin up to the levator."""
        y0 = lerp(E1 + .001, .002, w); lo_r = r_wall(s, max(y0, -.034)) + .0004; r = lerp(lo_r, lerp(.0625, .056, math.sin(a) ** 2), u)
        near = r_wall(REST, .0) + .0098 + (r_wall(s, 0) - r_wall(REST, 0)); far = lerp(.064, .057, math.sin(a) ** 2)
        under = lev(s, max(0, min(1, (r - near) / (far - near))), a, 0)[2] + .0004; over = skin(s, max(0, r - lumen(s, END) - .0008), a, 1)[2] - .0002
        return (math.cos(a) * r, math.sin(a) * r, lerp(over, max(over + .0004, under), w))
    def cells(p, k=230):
        d = N.voronoi(Vector(p) * k)[0]; return d[1] - d[0]
    def lobe(u, v, a): c = cells(fat(REST, u, a, v)); return hue((1, .97, .86), lerp(.7, 1.1, sm(0, .32, c)))
    def bump(s, u, v, a, sign):
        p = np.array(fat(s, u, a, v)); c = cells(fat(REST, u, a, v)); return tuple(p - np.array([0, sign * (.0011 * sm(0, .4, c) - .0014), 0]))
    b = Build("fat")
    for a in (0, pi): b.sheet(64, 60, lambda s, u, v, a=a: bump(s, u, v, a, 1), lambda u, v, a=a: lobe(u, v, a), lambda u, v, a=a: tuple(np.array(fat(REST, u, a, v)) - (0, .01, 0)))
    b.sheet(74, 28, lambda s, u, v: fat(s, 1, pi * u, v), lambda u, v: lobe(1, v, pi * u), lambda u, v: tuple(np.array(fat(REST, 1, pi * u, v)) * (1.3, 1.3, 1)))
    b.sheet(44, 10, lambda s, u, v: fat(s, v, pi * u, 1), lambda u, v: (1, .95, .85), lambda u, v: tuple(np.array(fat(REST, v, pi * u, 1)) + (0, 0, .01)))
    b.done()
    # The pectinate line: it follows the edge of the valves.
    b = Build("pectinate-line")
    def line(s, u, v):
        a = lerp(.02, pi - .02, u); y = -.0178 + .0011 * abs(math.cos(a * 5)); t = 2 * pi * v; r = max(.0004, r_in(s, y, a) - .0001)
        x, d, yy = at(s, y, a, r - .00045 * math.cos(t)); return (x, d, yy + .00045 * math.sin(t))
    b.sheet(90, 7, line, lambda u, v: (1, 1, 1), lambda u, v: at(REST, -.0178, pi * u, .0001)); b.done()
    # Stretch receptors: free endings in the muscle of the rectum, and the nerve that carries the message up.
    b = Build("stretch-receptors")
    for side, a in ((1, 0), (-1, pi)):
        outer = []
        for y in (.018, .032, .046, .06):
            # On the cut face, so that they are always in sight.
            carry = lambda s, y=y, a=a: (lambda p: (p[0], p[1], p[2]))(at(s, y, a, r_wall(s, y) - coat(s, y) * .5))
            c = np.array(carry(REST)) + (0, -.0009, 0); exit = c + np.array([side * .0052, 0, .003]); outer.append((exit, carry))
            b.tube([exit, c + np.array([side * .0024, 0, .0009]), c], .00055, .0005, carry)
            for dx, dy in ((-.0012, .0036), (.0004, .0043), (-.0016, .0002), (-.0011, -.0034), (.0006, -.004)):
                b.tube([c, c + np.array([dx * .8, -.0002, dy * .45]), c + np.array([dx, -.0002, dy])], .0004, .00024, carry, ball=.00068)
        # One nerve collects them and runs up to the sacral roots.
        path, carries = [], []
        for (p, c1), (q, c2) in zip(outer, outer[1:]):
            both = lambda s, c1=c1, c2=c2: tuple((np.array(c1(s)) + np.array(c2(s))) / 2)
            path += [p, (p + q) / 2 + np.array([side * .0012, 0, 0])]; carries += [c1, both]
        p, c1 = outer[-1]; path += [p, p + np.array([side * .0022, .003, .010]), p + np.array([side * .0055, .010, .024])]; carries += [c1] * 3
        b.tube(path, .00062, .0009, carries)
    b.done()
    # Receptors of the canal, just above the pectinate line: they taste what comes.
    b = Build("contact-receptors")
    for a in (.0, .55, 1.05, pi / 2, pi - 1.05, pi - .55, pi):
        for y in (-.0035, -.0085, -.0135):
            carry = lambda s, y=y, a=a: at(s, y, a, r_in(s, y, a) + .0002)
            c = np.array(carry(REST)) + ((0, -.0009, 0) if a in (0, pi) else (0, 0, 0)); b.ball(c, .00085 if a in (0, pi) else .0007, carry, squash=(1, 1, 1.25), nu=6, nv=8)
    b.done()
    # One lump of stool. The page strings several together.
    b = Build("stool")
    def lump(s, u, v):
        a, t = pi * u, 2 * pi * v; d = Vector((math.sin(a) * math.cos(t), math.sin(a) * math.sin(t), math.cos(a))); r = 1 + .13 * N.noise(d * 1.7) + .07 * N.noise(d * 4.4 + Vector((3, 1, 2)))
        return tuple(d * r)
    b.sheet(22, 33, lump, lambda u, v: hue((1, .95, .88), 1 + .5 * N.noise(Vector(lump(REST, u, v)) * 3.4)), lambda u, v: tuple(np.array(lump(REST, u, v)) * 2)); b.done()

COLORS = {"rectal-lining": "#eda08f", "canal": "#dd8d84", "rectum": "#c9786a", "internal-sphincter": "#e08a5a", "external-sphincter": "#b8433c", "puborectalis": "#a83a3a", "levator-ani": "#c9665a", "skin": "#d9a88c",
    "fat": "#efcf7f", "pectinate-line": "#f7f1e4", "stretch-receptors": "#e0b01f", "contact-receptors": "#3f86c9", "stool": "#7a4d28"}
def shade():
    """Soft shadows in the corners, baked into the colour of each point. And the colours, for Blender itself."""
    stool = objects["stool"]; stool.hide_render = True
    scene = bpy.context.scene; scene.render.engine = "CYCLES"; scene.cycles.samples = 48; scene.cycles.device = "CPU"
    if not scene.world: scene.world = bpy.data.worlds.new("World")
    scene.world.light_settings.distance = .012
    for name, item in objects.items():
        mat = bpy.data.materials.new(name); mat.use_nodes = True; nodes = mat.node_tree.nodes; bsdf = nodes["Principled BSDF"]
        c = [((int(COLORS[name][k:k + 2], 16) / 255 + .055) / 1.055) ** 2.4 for k in (1, 3, 5)]
        att = nodes.new("ShaderNodeVertexColor"); att.layer_name = "Color"; mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; mix.inputs[6].default_value = (*c, 1)
        mat.node_tree.links.new(att.outputs[0], mix.inputs[7]); mat.node_tree.links.new(mix.outputs[2], bsdf.inputs["Base Color"]); bsdf.inputs["Roughness"].default_value = .45; bsdf.inputs["Coat Weight"].default_value = .25
        item.data.materials.append(mat)
    for name, item in objects.items():
        if name in ("stool", "stretch-receptors", "contact-receptors", "pectinate-line"): continue
        mesh = item.data; soft = mesh.color_attributes.new("AO", "FLOAT_COLOR", "POINT"); mesh.color_attributes.active_color = soft
        bpy.ops.object.select_all(action="DESELECT"); item.select_set(True); bpy.context.view_layer.objects.active = item
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        n = len(mesh.vertices); ao = np.empty(n * 4, "f4"); mesh.color_attributes["AO"].data.foreach_get("color", ao); ao = ao.reshape(-1, 4)[:, :1]
        tint = np.empty(n * 4, "f4"); mesh.color_attributes["Color"].data.foreach_get("color", tint); tint = tint.reshape(-1, 4)
        # The closed canal opens later: its inside must not stay black.
        low = .62 if name in ("canal", "rectal-lining") else .42
        tint[:, :3] *= low + (1 - low) * ao; mesh.color_attributes["Color"].data.foreach_set("color", tint.ravel())
        mesh.color_attributes.remove(mesh.color_attributes["AO"]); mesh.color_attributes.active_color = mesh.color_attributes["Color"]

def pose(**s):
    for item in objects.values():
        for key in KEYS: item.data.shape_keys.key_blocks[key].value = s.get(key, 0)

def picture(path, poses):
    """A contact sheet of the poses, to check the shapes."""
    from mathutils import Vector
    scene = bpy.context.scene; scene.cycles.samples = 24; scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = 620, 620; scene.view_settings.view_transform = "Standard"
    scene.world.use_nodes = True; scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .58, .56, 1); scene.world.node_tree.nodes["Background"].inputs[1].default_value = .8
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam; cam.data.lens = 70
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); scene.collection.objects.link(sun); sun.data.energy = 3; sun.rotation_euler = (.9, -.35, .3)
    for i, (turn, s) in enumerate(poses):
        pose(**s); d = Vector((math.sin(turn), -math.cos(turn), .12)).normalized(); cam.location = Vector((0, .01, .018)) + d * .33; cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = path.replace(".png", f"_{i}.png"); bpy.ops.render.render(write_still=True)
    pose()

def main(argv):
    for item in list(bpy.data.objects): bpy.data.objects.remove(item)
    build(); shade()
    print({k: len(v.data.vertices) for k, v in objects.items()}, sum(len(v.data.vertices) for v in objects.values()))
    if len(argv) > 1: picture(argv[1], [(0, {"squeeze": .35}), (0, {"fill": .8, "inner": .62, "squeeze": .95}), (0, {"fill": .7, "inner": 1, "open": 1, "push": 1}), (.7, {"fill": .8, "inner": .3, "squeeze": .5}), (2.6, {"squeeze": .35})])
    bpy.ops.object.select_all(action="DESELECT")
    for item in objects.values(): item.hide_render = False; item.select_set(True)
    bpy.ops.export_scene.gltf(filepath=argv[0], export_format="GLB", use_selection=True, export_materials="NONE", export_vertex_color="ACTIVE", export_morph=True, export_morph_normal=True, export_animations=False, export_texcoords=False)

if __name__ == "__main__" and len(sys.argv) > 1: main(sys.argv[1:])
