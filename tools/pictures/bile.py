"""The three pictures of the organs in "Bilio-pancreatic secretion": the two roads, the gate, the round trip of bile salts. Same files as render.py.
  python3 tools/pictures/bile.py models /tmp/za/un /tmp/bm        builds the shapes from the atlas
  python3 tools/pictures/bile.py /tmp/bm OUT [--draft]"""
import json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); LAB = os.path.join(HERE, "..", "..", "bams-anatomy-lab", "src", "lesson")
if sys.argv[1] == "models":
    m = json.load(open(LAB + "/models.json")); d, b = m["duodenum-pancreas-spleen"], m["bilio-pancreatic"]; to = sys.argv[3]; os.makedirs(to, exist_ok=True)
    json.dump({"bile": {**b, **{k: d[k] for k in ("bile-duct", "pancreatic-duct", "opened-duodenum", "sphincter")}, "papilla": d["papilla-major"]}}, open(to + "/list.json", "w")); shutil.copy(LAB + "/cuts.json", to)
    subprocess.run([sys.executable, os.path.join(HERE, "..", "make_lesson_models.py"), sys.argv[2], to + "/list.json", to], check=True)
    # the ducts of the bile as one tree: in the atlas files they come from two places and do not join well. The line is the one of the atlas.
    import numpy as np, trimesh
    T = open(os.path.join(HERE, "..", "make_villus.py")).read(); space = {"__file__": os.path.join(HERE, "..", "make_villus.py")}; exec(compile(T[:T.index("# ------------------------------------------------------------ the shape of the mucosa")], "helpers", "exec"), space); hose = space["hose"]
    hose("hepatic-ducts", [[-.0425, 1.1915, .0465], [-.033, 1.1895, .0440], [-.0225, 1.1845, .0410], [-.0150, 1.1775, .0390], [-.0138, 1.1740, .0388]], [.0016, .0019, .0021, .0023], 60, 20); hose("hepatic-ducts", [[.0110, 1.1925, .0495], [.0040, 1.1895, .0460], [-.0055, 1.1845, .0420], [-.0118, 1.1780, .0392], [-.0138, 1.1740, .0388]], [.0016, .0019, .0021, .0023], 60, 20)
    hose("common-hepatic-duct", [[-.0137, 1.1760, .0387], [-.0142, 1.1655, .0393], [-.0151, 1.1566, .0395], [-.0154, 1.1480, .0394]], .0026, 50, 24)
    hose("bile-duct", [[-.0154, 1.1490, .0394], [-.0143, 1.1390, .0389], [-.0152, 1.1310, .0378], [-.0213, 1.1236, .0381], [-.0289, 1.1177, .0362], [-.0337, 1.1110, .0300], [-.0359, 1.1041, .0190], [-.0400, 1.0975, .0130], [-.0430, 1.0945, .0108]], [.0026, .0027, .0028, .0027, .0026, .0024, .0017, .0012, .0011], 140, 24)
    hose("cystic-duct", [[-.0315, 1.1565, .0400], [-.0285, 1.1595, .0398], [-.0258, 1.1592, .0402], [-.0235, 1.1603, .0393], [-.0210, 1.1582, .0399], [-.0188, 1.1550, .0392], [-.0168, 1.1500, .0393], [-.0154, 1.1462, .0393]], [.0026, .0019, .0016, .0017, .0016, .0017, .0019], 90, 20)
    old = trimesh.load(to + "/bile.glb"); new = trimesh.Scene()
    for node in old.graph.nodes_geometry:
        M, g = old.graph[node]; mesh = old.geometry[g].copy(); mesh.apply_transform(M)
        if node in space["OUT"]: continue
        new.add_geometry(mesh, node_name=node, geom_name=node)
    for name, K in space["OUT"].items(): new.add_geometry(trimesh.util.concatenate([trimesh.Trimesh(V, F, process=False) for V, _, F in K]), node_name=name, geom_name=name)
    new.export(to + "/bile.glb"); sys.exit()
folder, out = sys.argv[1:3]
P = [("liver", "Liver", "Organ", "#a5523f"), ("hepatic-ducts", "Right and left hepatic ducts", "Duct", "#8a9a35"), ("common-hepatic-duct", "Common hepatic duct", "Duct", "#7d9a3f"), ("cystic-duct", "Cystic duct", "Duct", "#6f8f4a"), ("gallbladder", "Gallbladder", "Organ", "#7fa552"), ("bile-duct", "Common bile duct", "Duct", "#93a53a"), ("sphincter", "Sphincter of Oddi", "Sphincter", "#a8405a"), ("papilla", "Ampulla of Vater, on the major papilla", "Organ", "#b1493f"),
  ("duodenum", "Duodenum", "Organ", "#dd9a86"), ("opened-duodenum", "Duodenum, opened", "Organ", "#e5a996"), ("stomach", "Stomach", "Organ", "#dd9a86"), ("pancreas", "Pancreas", "Organ", "#e2b87e"), ("pancreatic-duct", "Duct of Wirsung", "Duct", "#d98a2b"), ("small-intestine", "Small intestine", "Organ", "#e3a693"), ("terminal-ileum", "End of the ileum", "Organ", "#c25f7a"), ("portal-vein", "Portal vein", "Vein", "#4f78c4"), ("colon", "Colon", "Organ", "#d9a066")]
meta = [{"id": "bile", "structures": [{"id": i, "label": l, "group": g, "color": c} for i, l, g, c in P], "home": [], "sections": []}]; json.dump(meta, open(folder + "/meta.json", "w"))
ROAD = ["hepatic-ducts", "common-hepatic-duct", "cystic-duct", "gallbladder", "bile-duct"]
json.dump([
  {"name": "3d-bp-ducts", "lesson": "bile", "ids": ROAD + ["sphincter", "papilla", "duodenum", "pancreas", "pancreatic-duct", "liver"], "side": [0, .05, 1], "ghosts": [], "frame": ["gallbladder", "duodenum", "pancreas", "hepatic-ducts"], "room": 1.2, "glass": {"liver": .10, "pancreas": .45, "duodenum": .35}},
  {"name": "3d-bp-gate", "lesson": "bile", "ids": ["bile-duct", "pancreatic-duct", "sphincter", "papilla", "opened-duodenum", "gallbladder", "cystic-duct", "common-hepatic-duct"], "side": [.10, .05, 1], "ghosts": [], "frame": ["opened-duodenum", "gallbladder"], "room": 1.12},
  {"name": "3d-bp-cycle", "lesson": "bile", "ids": ["liver", "gallbladder", "common-hepatic-duct", "bile-duct", "duodenum", "small-intestine", "terminal-ileum", "portal-vein", "colon"], "side": [0, .05, 1], "ghosts": [], "room": 1.08, "glass": {"liver": .28, "small-intestine": .16, "colon": .12}},
], open(folder + "/pictures.json", "w"))
subprocess.run([sys.executable, os.path.join(HERE, "render.py"), folder + "/meta.json", folder + "/pictures.json", out, *sys.argv[3:]], check=True, env={**os.environ, "MODELS": folder})
