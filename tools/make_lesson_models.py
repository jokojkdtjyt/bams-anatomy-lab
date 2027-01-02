"""Cut one small 3D file per lesson out of the full anatomy models.

Usage: python make_lesson_models.py <folder with the full .glb files> <models.json> <output folder>
Positions are not changed. Each structure becomes one node named after its id in models.json.
"93:cells.n % .4 .3 .8" adds a piece with its own tint (it multiplies the colour of the structure): the nucleus of a cell.
"08:Duodenum | D2" takes only the part D2 of an organ, cut along the planes written in cuts.json next to models.json.
"""
import glob, json, os, struct, sys
import numpy as np

KINDS = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
SIZES = {"SCALAR": 1, "VEC3": 3}


def read(path):
    data = open(path, "rb").read()
    n = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + n]), data[28 + n:]


def accessor(doc, blob, index):
    a = doc["accessors"][index]
    if "sparse" in a or a.get("normalized"):
        raise SystemExit("Unsupported data in the source model")
    v = doc["bufferViews"][a["bufferView"]]
    kind, size = np.dtype(KINDS[a["componentType"]]), SIZES[a["type"]]
    start, stride = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride", kind.itemsize * size)
    raw = np.ndarray((a["count"], size), kind, blob, start, (stride, kind.itemsize))
    return np.array(raw)


def matrix(node):
    if "matrix" in node:
        return np.array(node["matrix"], float).reshape(4, 4).T
    x, y, z, w = node.get("rotation", [0, 0, 0, 1])
    r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m = np.eye(4)
    m[:3, :3] = r * np.array(node.get("scale", [1, 1, 1]))
    m[:3, 3] = node.get("translation", [0, 0, 0])
    return m


def close(v, n, f):
    """Fills a window cut in the source shape with a gentle dome. Small natural openings stay."""
    keys, back = np.unique(np.round(v, 6), axis=0, return_inverse=True)
    w = back.ravel()[f]
    edges = {(int(a), int(b)) for t in w for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}
    follow = {b: a for a, b in edges if (b, a) not in edges}
    first = {int(k): i for i, k in reversed(list(enumerate(back.ravel())))}
    while follow:
        start = next(iter(follow)); loop = [start]; i = follow.pop(start)
        while i != start:
            loop.append(i); i = follow.pop(i)
        ring = keys[loop]
        if np.linalg.norm(ring.max(0) - ring.min(0)) < 0.05:
            continue
        middle = ring.mean(0)
        out = np.cross(ring - middle, np.roll(ring, -1, 0) - middle).sum(0); out /= np.linalg.norm(out)
        rim, normal = [first[i] for i in loop], n[[first[i] for i in loop]]
        for scale, rise in ((0.66, 0.0045), (0.33, 0.0072)):
            base = len(v)
            blend = normal * scale + out * (1 - scale)
            v = np.vstack([v, middle + (ring - middle) * scale + out * rise]); n = np.vstack([n, blend / np.linalg.norm(blend, axis=1, keepdims=True)])
            inner = list(range(base, base + len(ring)))
            f = np.vstack([f] + [[[a, rim[(k + 1) % len(rim)], inner[(k + 1) % len(rim)]], [a, inner[(k + 1) % len(rim)], inner[k]]] for k, a in enumerate(rim)])
            rim = inner
        v, n = np.vstack([v, middle + out * 0.008]), np.vstack([n, out])
        f = np.vstack([f, [[a, rim[(k + 1) % len(rim)], len(v) - 1] for k, a in enumerate(rim)]])
    # One smooth surface again: every point takes the mean direction of the faces around it.
    _, same = np.unique(np.round(v, 6), axis=0, return_inverse=True)
    same = same.ravel(); face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    total = np.zeros((same.max() + 1, 3))
    for k in range(3):
        np.add.at(total, same[f[:, k]], face)
    n = total[same]
    return v, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12), f.astype(np.uint32)


def lighten(v, n, f, grid):
    """Joins points that lie in the same tiny cube. The outline does not change visibly."""
    _, group = np.unique(np.floor(v / grid).astype(np.int64), axis=0, return_inverse=True)
    group = group.ravel(); many = np.bincount(group)[:, None]
    points = np.stack([np.bincount(group, v[:, k]) for k in range(3)], 1) / many
    normals = np.stack([np.bincount(group, n[:, k]) for k in range(3)], 1)
    f = group[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    f = f[np.unique(np.sort(f, 1), axis=0, return_index=True)[1]]
    return points, normals / np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9), f.astype(np.uint32)


def cut(v, n, f, planes):
    """Keeps the part of a shape on the positive side of every plane, with a clean edge."""
    for a, b, c, d in planes:
        length = (a * a + b * b + c * c) ** 0.5
        points, normals, faces = [], [], []
        side = (v @ np.array([a, b, c]) - d) / length
        for t in f:
            s, p, q = side[t], v[t], n[t]
            if (s < 0).all():
                continue
            shape = []
            for i in range(3):
                j = (i + 1) % 3
                if s[i] >= 0:
                    shape.append((p[i], q[i]))
                if (s[i] >= 0) != (s[j] >= 0):
                    k = s[i] / (s[i] - s[j])
                    shape.append((p[i] + (p[j] - p[i]) * k, q[i] + (q[j] - q[i]) * k))
            base = len(points)
            points += [x[0] for x in shape]; normals += [x[1] for x in shape]
            faces += [[base, base + i, base + i + 1] for i in range(1, len(shape) - 1)]
        if not faces:
            raise SystemExit("A cut leaves nothing")
        v, n, f = np.array(points), np.array(normals), np.array(faces, np.uint32)
    return v, n, f


def tinted(tints, count):
    """One colour per point, white where no tint was asked."""
    c = np.ones((count, 3), np.float32)
    for start, tint in tints:
        c[start:] = tint
    return c


def main(source, listing, output):
    cuts = json.load(open(os.path.join(os.path.dirname(os.path.abspath(listing)), "cuts.json")))
    files = {os.path.basename(p)[:2]: read(p) for p in glob.glob(os.path.join(source, "**", "*.glb"), recursive=True)}
    os.makedirs(output, exist_ok=True)
    for lesson, structures in json.load(open(listing)).items():
        doc = {"asset": {"version": "2.0", "copyright": "Z-Anatomy, CC BY-SA 4.0. BodyParts3D, CC BY-SA 2.1 Japan. Cut by BAMS."}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "accessors": [], "bufferViews": []}
        out = bytearray()

        def add(array, kind, component, target, bounds=False):
            doc["bufferViews"].append({"buffer": 0, "byteOffset": len(out), "byteLength": array.nbytes, "target": target})
            entry = {"bufferView": len(doc["bufferViews"]) - 1, "componentType": component, "count": len(array), "type": kind}
            if bounds:
                entry["min"], entry["max"] = array.min(0).tolist(), array.max(0).tolist()
            doc["accessors"].append(entry)
            out.extend(array.tobytes())
            out.extend(b"\0" * (-len(out) % 4))
            return len(doc["accessors"]) - 1

        for name, wanted in structures.items():
            points, normals, faces, count, tints = [], [], [], 0, []
            for item in wanted:
                item, _, tint = (x.strip() for x in item.partition("%"))
                item, _, part = (x.strip() for x in item.partition("|"))
                key, title = item.split(":", 1)
                own = len(points), count
                src, blob = files[key]
                parent = {c: i for i, n in enumerate(src["nodes"]) for c in n.get("children", [])}
                found = [i for i, n in enumerate(src["nodes"]) if n.get("name") == title and "mesh" in n]
                if len(found) != 1:
                    raise SystemExit(f"{lesson}/{name}: {title!r} found {len(found)} times")
                m, i = np.eye(4), found[0]
                while i is not None:
                    m, i = matrix(src["nodes"][i]) @ m, parent.get(i)
                turn = np.linalg.inv(m[:3, :3]).T
                for p in src["meshes"][src["nodes"][found[0]]["mesh"]]["primitives"]:
                    v = accessor(src, blob, p["attributes"]["POSITION"]) @ m[:3, :3].T + m[:3, 3]
                    n = accessor(src, blob, p["attributes"]["NORMAL"]) @ turn.T
                    f = accessor(src, blob, p["indices"]).reshape(-1, 3).astype(np.uint32)
                    if np.linalg.det(m[:3, :3]) < 0:
                        f = f[:, ::-1]
                    points.append(v); normals.append(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)); faces.append(f + count)
                    count += len(v)
                if tint or tints:
                    tints.append((own[1], [float(x) for x in tint.split()] if tint else [1, 1, 1]))
                grid = cuts["lighter"].get(item) or (cuts["lighter"].get(key) if lesson == "abdominal-wall" else None)
                if part or grid or item in cuts["close"]:
                    at, before = own
                    v, n, f = np.concatenate(points[at:]), np.concatenate(normals[at:]), np.concatenate(faces[at:]) - before
                    if item in cuts["close"]:
                        v, n, f = close(v, n, f)
                    if grid:
                        v, n, f = lighten(v, n, f, grid)
                    if part:
                        v, n, f = cut(v, n, f, cuts["parts"][part])
                    points[at:], normals[at:], faces[at:], count = [v], [n / np.linalg.norm(n, axis=1, keepdims=True)], [f + before], before + len(v)
            v, n, f = np.concatenate(points).astype(np.float32), np.concatenate(normals).astype(np.float32), np.concatenate(faces)
            small = count < 65536
            doc["meshes"].append({"primitives": [{"attributes": {"POSITION": add(v, "VEC3", 5126, 34962, True), "NORMAL": add(n, "VEC3", 5126, 34962), **({"COLOR_0": add(tinted(tints, len(v)), "VEC3", 5126, 34962)} if tints else {})}, "indices": add(f.reshape(-1, 1).astype(np.uint16 if small else np.uint32), "SCALAR", 5123 if small else 5125, 34963)}]})
            doc["nodes"].append({"name": name, "mesh": len(doc["meshes"]) - 1})
            doc["scenes"][0]["nodes"].append(len(doc["nodes"]) - 1)
        doc["buffers"] = [{"byteLength": len(out)}]
        head = json.dumps(doc, separators=(",", ":")).encode()
        head += b" " * (-len(head) % 4)
        path = os.path.join(output, lesson + ".glb")
        with open(path, "wb") as file:
            file.write(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(out)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(out), 0x004E4942) + out)
        print(f"PASS: {lesson}: {len(structures)} structures, {os.path.getsize(path)} bytes")


main(*sys.argv[1:4])
