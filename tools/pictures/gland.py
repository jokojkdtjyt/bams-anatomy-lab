"""The two pictures of the gastric gland (Gastric physiology), from the model of tools/make_gland.py. Same files as render.py.
  mkdir /tmp/gland; GLAND=/tmp/gland/gland.glb python3 tools/make_gland.py ; python3 tools/pictures/gland.py /tmp/gland OUT [--draft]"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); folder, out = sys.argv[1:3]; text = open(os.path.join(HERE, "..", "..", "bams-anatomy-lab", "src", "physiology", "gland.ts")).read()
parts = [{"id": i, "label": l, "group": "x", "color": c} for i, l, c in re.findall(r'\["([\w-]+)", "([^"]+)", (?:INSIDE|UNDER), "(#\w+)"', text)] + [{"id": i, "label": "ECL cell" if i == "ecl-cell" else i.replace("-", " ").capitalize(), "group": "x", "color": c} for i, c in re.findall(r'"([\w-]+-cell)": "(#\w+)"', text)]; ids = [p["id"] for p in parts]
fine = ["gland-nuclei", "chief-granules", "ecl-granules", "d-granules", "canaliculi", "gland-wall"]; low = ["gland-artery", "gland-deep-vein", "gland-mm", "gland-submucosa", "gastric-pits", "mucus-coat", "gland-capillaries", "gland-vein", "gland-lamina", "mucous-cell", "gland-wall"]
json.dump([{"id": "gland", "structures": parts, "home": ids, "sections": []}], open(folder + "/meta.json", "w"))
json.dump([{"name": "3d-gp-wall", "lesson": "gland", "ids": ids, "side": [.28, .30, 1], "ghosts": [], "quiet": fine + ["ecl-cell", "d-cell"], "glass": {"mucus-coat": .5}},
  {"name": "3d-gp-cells", "lesson": "gland", "ids": ids, "side": [.10, .10, 1], "ghosts": [], "frame": ["d-granules", "parietal-cell"], "room": .55, "quiet": low, "glass": {"mucus-coat": .5}}], open(folder + "/pictures.json", "w"))
subprocess.run([sys.executable, os.path.join(HERE, "render.py"), folder + "/meta.json", folder + "/pictures.json", out, *sys.argv[3:]], check=True, env={**os.environ, "MODELS": folder})
