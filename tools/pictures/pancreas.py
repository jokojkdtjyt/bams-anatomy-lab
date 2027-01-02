"""The two pictures of the lobule of the pancreas (Bilio-pancreatic secretion), from the model of tools/make_pancreas.py. Same files as render.py.
  mkdir /tmp/pancreas; PANCREAS=/tmp/pancreas/pancreas.glb python3 tools/make_pancreas.py ; python3 tools/pictures/pancreas.py /tmp/pancreas OUT [--draft]"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); folder, out = sys.argv[1:3]
P = [("acinar-cell", "Acinar cells", "#dd9db4"), ("ductal-cell", "Ductal cells", "#8fc1de"), ("centroacinar-cell", "Centroacinar cells", "#4f86c6"), ("zymogen-granules", "Granules of enzymes", "#c8452f"), ("acinar-nuclei", "Nuclei of the acinar cells", "#6e4a86"), ("nucleoli", "Nucleoli", "#3d2350"), ("duct-nuclei", "Nuclei of the ductal cells", "#35567f"),
  ("deep-acini", "Acini", "#cf8ea6"), ("islet", "Islet of Langerhans", "#f0d9a0"), ("islet-nuclei", "Nuclei of the islet", "#9a7a52"), ("capillaries", "Capillaries", "#c9303f"), ("lobular-artery", "Artery", "#c9342f"), ("lobular-vein", "Vein", "#3f6fb5"), ("septum", "Connective tissue between the lobules", "#f1dfc6"), ("lobule-veil", "Connective tissue behind", "#f1dfc6"),
  ("juice-enzymes", "Enzymes", "#e8622c"), ("juice-bicarbonate", "Water and bicarbonate", "#2f9fd0")]
parts = [{"id": i, "label": l, "group": "x", "color": c} for i, l, c in P]; ids = [i for i, *_ in P]
fine = ["acinar-nuclei", "nucleoli", "duct-nuclei", "islet-nuclei", "lobule-veil"]
json.dump([{"id": "pancreas", "structures": parts, "home": ids, "sections": []}], open(folder + "/meta.json", "w"))
json.dump([{"name": "3d-bp-lobule", "lesson": "pancreas", "ids": ids, "side": [-.16, .20, 1], "ghosts": [], "quiet": fine + ["zymogen-granules", "centroacinar-cell"]},
  {"name": "3d-bp-cells", "lesson": "pancreas", "ids": ids + ["frame-cells"][:0], "side": [-.06, .10, 1], "ghosts": [], "frame": ["frame-cells"], "room": 1.0, "quiet": ["nucleoli", "duct-nuclei", "islet-nuclei", "lobule-veil", "islet", "lobular-artery", "lobular-vein", "septum", "deep-acini"]}], open(folder + "/pictures.json", "w"))
subprocess.run([sys.executable, os.path.join(HERE, "render.py"), folder + "/meta.json", folder + "/pictures.json", out, *sys.argv[3:]], check=True, env={**os.environ, "MODELS": folder})
