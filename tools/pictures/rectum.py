"""The two pictures of the rectum (Intestinal phase): at rest, and filled. Same files as render.py.
  python3 tools/pictures/rectum.py <out folder> [--draft]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "..")]
out = sys.argv[1]; draft = "--draft" in sys.argv; sys.argv = sys.argv[:1]
import bpy, make_rectum as m, render as R
NAMES = [("rectal-lining", "Lining of the rectum"), ("rectum", "Muscle of the rectum"), ("canal", "Anal canal"), ("internal-sphincter", "Internal anal sphincter"), ("external-sphincter", "External anal sphincter"), ("puborectalis", "Puborectalis"), ("levator-ani", "Levator ani"), ("fat", "Ischio-anal fat"), ("skin", "Skin around the anus"), ("pectinate-line", "Pectinate line"), ("stretch-receptors", "Stretch receptors"), ("contact-receptors", "Anal canal receptors")]
bpy.ops.wm.read_factory_settings(use_empty=True)
m.build(); m.shade(); s = bpy.context.scene
for o in list(s.objects):
    if o.type in ("LIGHT", "CAMERA"): bpy.data.objects.remove(o)
s, cam, lights = R.stage(); parts = m.objects; stool = parts["stool"]; stool.hide_render = True
for name, state, full in (("3d-ip-rectum", {}, 0), ("3d-ip-rectum-full", {"fill": 1}, 8)):
    m.pose(**state); bpy.context.view_layer.update()
    for i, o in parts.items(): o.hide_render = i == "stool"
    points = []
    for i in ("fat", "levator-ani", "rectal-lining"):
        e = parts[i].evaluated_get(bpy.context.evaluated_depsgraph_get()); points += [parts[i].matrix_world @ v.co for v in list(e.data.vertices)[::20]]
    R.aim(cam, lights, [0, .03, 1], points, 1.06, [0, 0]); mine = {i: o.data.materials[0] for i, o in parts.items()}
    lumps = []; top = max(p.z for p in points); size = max(stool.dimensions) / 2; shape = {**m.REST, **state}; y = .004
    for k in range(full):
        r = m.lumen(shape, y) * .62; y += r * .62; r = m.lumen(shape, y) * .62
        o = bpy.data.objects.new(f"lump{k}", stool.data); s.collection.objects.link(o); o.location = ((-1) ** k * r * .16, -.001, y); o.rotation_euler = (k * 1.7, k * 2.3, k); o.scale = [r / size] * 3; lumps.append(o); y += r * .62
        if y > top - .012: break
    raw = os.path.join(out, "raw"); os.makedirs(raw, exist_ok=True)
    s.cycles.samples = 12 if draft else 90; s.cycles.use_denoising = True; s.render.resolution_percentage = 50 if draft else 100; s.cycles.pixel_filter_type = "BLACKMAN_HARRIS"; s.render.filter_size = 1.5; s.render.image_settings.color_mode = "RGBA"
    s.render.filepath = os.path.join(raw, name + ".png"); bpy.ops.render.render(write_still=True)
    names = NAMES + ([("stool", "Stools")] if full else [])
    for n, (i, _) in enumerate(names): R.dress(parts[i], R.flat("k" + i, R.key(n)))
    s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.pixel_filter_type = "BOX"; s.render.filter_size = .01; s.view_settings.view_transform = "Raw"
    s.render.filepath = os.path.join(raw, name + ".id.png"); bpy.ops.render.render(write_still=True); s.view_settings.view_transform = "Standard"
    json.dump({"parts": [{"id": i, "label": t} for i, t in names]}, open(os.path.join(raw, name + ".json"), "w"))
    for i, o in parts.items(): R.dress(o, mine[i])
    for o in lumps: bpy.data.objects.remove(o)
    print("DONE", name, flush=True)
