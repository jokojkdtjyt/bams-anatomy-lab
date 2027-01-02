"""Lesson pictures from the 3D lessons: our own parts, rendered by Blender with soft light.

  python3 tools/pictures/render.py <meta.json> <pictures.json> <out folder> [--only name,name] [--draft]

For each picture it writes, in <out>/raw:
  <name>.png       the picture, transparent around it
  <name>.id.png    the same view, one flat colour per named part (to find each part under the mouse)
  <name>.json      the named parts, in the order of their colours
labels.py turns these into the files used by the lessons. See README.md.
"""
import json, math, os, sys, time
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get("MODELS") or os.path.join(HERE, "..", "..", "bams-anatomy-lab", "public", "models")
W, H = 1200, 900
FOV = math.radians(22)


def rgb(text):
    out = []
    for i in (1, 3, 5):
        v = int(text[i:i + 2], 16) / 255
        out.append(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
    return out


def look(s, focus, book, veil):
    """Same rules as look() in ZAnatomyLessonViewer: how solid is a part when `focus` is studied. 0 hides it."""
    i, on = s["id"], s["id"] in focus
    rest = s.get("rest", 1)
    pieces = any(book[f].get("piece") for f in focus)
    if on: return 1
    if s.get("scene") and s["scene"] != next((book[f].get("scene") for f in focus if book[f].get("scene")), None): return 0
    if s.get("word"): return 0
    if s.get("onDemand") and not any(book[f].get("onDemand") and book[f]["group"] == s["group"] for f in focus): return 0
    if s.get("onDemand"): return 0
    if s.get("piece"): return 0
    if (s.get("whole") or s.get("swap")) and pieces: return 0
    return min(.2 if s.get("front") or "one" in s["group"] else .34, rest * .6) * veil


def tissue(name, color, group):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    g = group.lower()
    hard = "bone" in g or "teeth" in g
    wet = any(w in g for w in ("arter", "vein", "vessel", "nerve", "duct", "lymph"))
    at = n.new("ShaderNodeTexCoord"); tex = n.new("ShaderNodeTexNoise"); tex.inputs["Detail"].default_value = 6
    size = n.new("ShaderNodeMapping"); l.new(at.outputs["Object"], size.inputs["Vector"]); l.new(size.outputs["Vector"], tex.inputs["Vector"])
    muscle = any(w in g for w in ("muscle", "sphincter", "wall")) and not wet
    tex.inputs["Scale"].default_value = SCALE * (5 if not muscle else 7)
    if muscle: size.inputs["Scale"].default_value = (1.8, 1.8, .16)
    c = rgb(color)
    ramp = n.new("ShaderNodeMix"); ramp.data_type = "RGBA"
    k = .72 if muscle else .84
    ramp.inputs[6].default_value = (c[0] * k, c[1] * k * .94, c[2] * k * .94, 1)
    ramp.inputs[7].default_value = (min(1, c[0] * 1.14), min(1, c[1] * 1.14), min(1, c[2] * 1.12), 1)
    l.new(tex.outputs["Fac"], ramp.inputs["Factor"]); l.new(ramp.outputs[2], b.inputs["Base Color"])
    bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .3 if not hard else .35
    bump.inputs["Distance"].default_value = .02 / SCALE * 3
    l.new(tex.outputs["Fac"], bump.inputs["Height"]); l.new(bump.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = .7 if hard else .34 if wet else .46
    b.inputs["Specular IOR Level"].default_value = .25 if hard else .5
    return m


def glass(name, color, amount):
    """A part around the subject: seen like glass, clearer in the middle than at its edges."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial"); mix = n.new("ShaderNodeMixShader")
    clear = n.new("ShaderNodeBsdfTransparent"); body = n.new("ShaderNodeBsdfDiffuse")
    c = rgb(color); body.inputs["Color"].default_value = (*[v * .55 + .42 for v in c], 1)
    edge = n.new("ShaderNodeLayerWeight"); edge.inputs["Blend"].default_value = .35
    m1 = n.new("ShaderNodeMapRange"); m1.inputs["To Min"].default_value = amount * .35; m1.inputs["To Max"].default_value = min(.75, amount * 4)
    l.new(edge.outputs["Facing"], m1.inputs["Value"]); l.new(m1.outputs["Result"], mix.inputs["Fac"])
    l.new(clear.outputs[0], mix.inputs[1]); l.new(body.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs["Surface"])
    return m


def flat(name, color):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    e = n.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (*color, 1)
    o = n.new("ShaderNodeOutputMaterial"); l.new(e.outputs[0], o.inputs["Surface"])
    return m


def dress(o, m):
    # Cells carry a tint for their nucleus: it multiplies the colour of the cell.
    if len(o.data.color_attributes) and "Principled BSDF" in m.node_tree.nodes:
        n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"].inputs["Base Color"]; old = b.links[0].from_socket
        t = n.new("ShaderNodeVertexColor"); t.layer_name = o.data.color_attributes[0].name; mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1
        l.new(old, mix.inputs[6]); l.new(t.outputs["Color"], mix.inputs[7]); l.new(mix.outputs[2], b)
    o.data.materials.clear(); o.data.materials.append(m)


def key(i):
    """A colour that is easy to read back: 5 levels per channel, never black."""
    i += 1
    return [(i % 5) / 4, (i // 5 % 5) / 4, (i // 25 % 5) / 4]


def stage():
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = W, H
    s.cycles.transparent_max_bounces = 24; s.cycles.max_bounces = 2; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .06
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.use_persistent_data = False
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.93, .97, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam
    cam.data.sensor_fit = "HORIZONTAL"; cam.data.angle = FOV
    lights = []
    for power, size in ((1, 1.1), (.3, 2)):
        d = bpy.data.lights.new("l", "AREA"); o = bpy.data.objects.new("l", d); s.collection.objects.link(o); d["p"] = power; d["s"] = size; lights.append(o)
    return s, cam, lights


def aim(cam, lights, side, points, room, shift):
    d = Vector((side[0], -side[2], side[1])).normalized()
    q = (-d).to_track_quat("-Z", "Y")
    if abs(d.z) > .97: q = (-d).to_track_quat("-Z", "Y")
    right, up = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
    xs = [p.dot(right) for p in points]; ys = [p.dot(up) for p in points]; zs = [p.dot(d) for p in points]
    mid = right * ((min(xs) + max(xs)) / 2) + up * ((min(ys) + max(ys)) / 2) + d * ((min(zs) + max(zs)) / 2)
    half = max((max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2 * W / H) * room
    far = half / math.tan(FOV / 2) + (max(zs) - min(zs)) / 2
    mid = mid - right * shift[0] * half - up * shift[1] * half
    cam.location = mid + d * far; cam.rotation_euler = q.to_euler()
    cam.data.clip_start = far * .01; cam.data.clip_end = far * 10
    for o, at in zip(lights, ((-.9, 1.1, 1.3), (1.5, -.1, .8))):
        o.location = mid + (right * at[0] + up * at[1] + d * at[2]) * half * 2.4
        o.rotation_euler = (mid - o.location).to_track_quat("-Z", "Y").to_euler()
        o.data.size = half * 1.6 * o.data["s"]; o.data.energy = o.data["p"] * 190 * half * half
    return half


def main():
    global SCALE
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = next((a.split("=")[1].split(",") for a in sys.argv if a.startswith("--only=")), None)
    draft = "--draft" in sys.argv
    meta = {l["id"]: l for l in json.load(open(args[0]))}
    jobs = [j for j in json.load(open(args[1])) if not only or j["name"] in only]
    raw = os.path.join(args[2], "raw"); os.makedirs(raw, exist_ok=True)
    jobs.sort(key=lambda j: j["lesson"])
    loaded = None
    for job in jobs:
        t = time.time(); lesson = meta[job["lesson"]]; book = {s["id"]: s for s in lesson["structures"]}
        if loaded != job["lesson"]:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            s, cam, lights = stage(); loaded = job["lesson"]
            bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, job["lesson"] + ".glb"))
            parts = {o.name: o for o in s.objects if o.type == "MESH"}
            cloud = {}
            for i, o in parts.items():
                v = o.data.vertices; step = max(1, len(v) // 400)
                cloud[i] = [o.matrix_world @ v[k].co for k in range(0, len(v), step)]
                for p in o.data.polygons: p.use_smooth = True
        section = next((x for x in lesson["sections"] if x["title"] == job.get("section")), {})
        ids = [i for i in job.get("ids", section.get("ids", [])) + job.get("add", []) if i not in job.get("drop", [])]
        bad = [i for i in ids if i not in parts]
        if bad: print("NOT IN THE 3D", job["name"], bad); ids = [i for i in ids if i in parts]
        points = [p for i in job.get("frame", ids) for p in cloud[i]]
        side = job.get("side", section.get("side", (lesson.get("scenes") or {}).get(book[ids[0]].get("scene"), [0, 0, 1])))
        half = aim(cam, lights, side, points, job.get("room", 1.16), job.get("shift", [0, 0]))
        SCALE = 1 / half * 2
        ghosts = job.get("ghosts"); veil = job.get("veil", 1) * lesson.get("veil", 1) ** .5
        glassy = job.get("glass", {})
        for i, o in parts.items():
            a = look(book[i], ids, book, veil) if i in book else 0
            # Around the subject: the main organs of the lesson only, unless the picture says otherwise.
            if i not in ids: a = (max(a, .3) if i in ghosts else 0) if ghosts is not None else a if i in lesson["home"] else 0
            if i in job.get("hide", []): a = 0
            o.hide_render = a == 0
            if a == 0: continue
            # Vessels and nerves are a little thicker than in the 3D, to stay visible on a phone.
            for m in list(o.modifiers): o.modifiers.remove(m)
            if i in ids and any(w in book[i]["group"].lower() for w in ("arter", "vein", "vessel", "nerve")) and job.get("thick", 1):
                d = o.modifiers.new("thick", "DISPLACE"); d.strength = half * .0035 * job.get("thick", 1); d.mid_level = 0
            c = job.get("colors", {}).get(i, book[i]["color"])
            if i in glassy: dress(o, glass(i, c, glassy[i]))
            else: dress(o, tissue(i, c, book[i]["group"]) if a == 1 else glass(i, c, a))
        s.cycles.samples = 12 if draft else 56; s.cycles.use_denoising = True
        s.render.resolution_percentage = 50 if draft else 100
        s.render.filepath = os.path.join(raw, job["name"] + ".png"); s.render.image_settings.color_mode = "RGBA"
        s.render.filter_size = 1.5; s.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
        bpy.ops.render.render(write_still=True)
        # The same view in flat colours.
        named = [i for i in ids if i not in job.get("quiet", [])]
        if draft: s.render.resolution_percentage = 50
        for i, o in parts.items():
            o.hide_render = i not in ids or i in glassy
            if i in ids: dress(o, flat("k-" + i, key(named.index(i)) if i in named else (0, 0, 0)))
        s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.pixel_filter_type = "BOX"; s.render.filter_size = .01
        s.view_settings.view_transform = "Raw"; s.render.filepath = os.path.join(raw, job["name"] + ".id.png")
        bpy.ops.render.render(write_still=True)
        # Parts seen like glass have their own copy: they count only where nothing solid is behind them.
        if any(i in named for i in glassy):
            for i, o in parts.items(): o.hide_render = not (i in glassy and i in named)
            s.render.filepath = os.path.join(raw, job["name"] + ".id2.png"); bpy.ops.render.render(write_still=True)
        s.view_settings.view_transform = "Standard"
        for m in list(bpy.data.materials): bpy.data.materials.remove(m)
        json.dump({"parts": [{"id": i, "label": job.get("labels", {}).get(i, book[i]["label"])} for i in named]}, open(os.path.join(raw, job["name"] + ".json"), "w"))
        print("DONE", job["name"], round(time.time() - t), "s", flush=True)


if __name__ == "__main__":
    main()
