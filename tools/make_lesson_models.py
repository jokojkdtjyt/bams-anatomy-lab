"""Cut one small 3D file per lesson out of the full anatomy models.

Usage: python make_lesson_models.py <folder with the full .glb files> <models.json> <output folder>
Shapes and positions are not changed. Each structure becomes one node named after its id in models.json.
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


def main(source, listing, output):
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
            points, normals, faces, count = [], [], [], 0
            for item in wanted:
                key, title = item.split(":", 1)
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
            v, n, f = np.concatenate(points).astype(np.float32), np.concatenate(normals).astype(np.float32), np.concatenate(faces)
            small = count < 65536
            doc["meshes"].append({"primitives": [{"attributes": {"POSITION": add(v, "VEC3", 5126, 34962, True), "NORMAL": add(n, "VEC3", 5126, 34962)}, "indices": add(f.reshape(-1, 1).astype(np.uint16 if small else np.uint32), "SCALAR", 5123 if small else 5125, 34963)}]})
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
