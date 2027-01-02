"""The two pictures of the villus (Intestinal digestion and absorption), from public model of tools/make_villus.py. Same files as render.py.
  VILLUS=/tmp/villus/villus.glb python3 tools/make_villus.py ; python3 tools/pictures/villus.py /tmp/villus OUT [--draft]"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); folder, out = sys.argv[1:3]; text = open(os.path.join(HERE, "..", "..", "bams-anatomy-lab", "src", "gut", "villus.ts")).read()
parts = [{"id": i, "label": l, "group": "x", "color": c} for i, l, c in re.findall(r'\["([\w-]+)", "([^"]+)", (?:INSIDE|UNDER), "(#\w+)"', text)]; ids = [p["id"] for p in parts]
low = ["muscularis-mucosae", "submucosa", "submucosal-artery", "submucosal-vein", "submucosal-lymph", "circular-muscle", "longitudinal-muscle", "serosa"]
json.dump([{"id": "villus", "structures": parts, "home": ids, "sections": []}], open(folder + "/meta.json", "w"))
json.dump([{"name": "3d-ia-wall", "lesson": "villus", "ids": ids, "side": [.28, .30, 1], "ghosts": [], "quiet": ["cell-nuclei", "villus-capillaries", "villus-artery", "villus-vein", "villus-brush", "goblet-cells"]},
  {"name": "3d-ia-villus", "lesson": "villus", "ids": ids, "side": [.10, .10, 1], "ghosts": [], "frame": ["epithelium"], "room": .96, "quiet": low}], open(folder + "/pictures.json", "w"))
subprocess.run([sys.executable, os.path.join(HERE, "render.py"), folder + "/meta.json", folder + "/pictures.json", out, *sys.argv[3:]], check=True, env={**os.environ, "MODELS": folder})
