"""Last step: where BAMS shows each picture. Lesson texts in the database are never changed.

  META=meta.json python3 tools/pictures/places.py lessons.json tools/pictures/pictures.json tools/pictures/captions.json OUT bams/img/3d/places.json

lessons.json: [{"id", "title", "body"}] read from lesson_articles. Runs insert.py on a copy, then keeps only the places:
{lesson title: [[picture, block it follows or "@old picture" it replaces, caption]]}.
"""
import json, os, re, subprocess, sys, tempfile
lessons, pictures, captions, out, to = sys.argv[1:6]; tmp = tempfile.mkdtemp()
known = {x["title"] for x in json.load(open(lessons))}; mine = [p for p in json.load(open(pictures)) if p["in"] in known]   # lessons whose text holds its own pictures are left alone
pictures = tmp + "/pictures.json"; json.dump(mine, open(pictures, "w"))
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "insert.py"), lessons, pictures, captions, out, tmp], check=True)
after = {x["title"]: x for x in json.load(open(tmp + "/after.json"))}; places = {}
for p in json.load(open(pictures)):
    text = after[p["in"]]["body"]["sections"][p["at"]]["html"]
    m = re.search(r'<div class="fig"><img alt="[^"]*" src="[^"]*/' + p["name"] + r'\.webp"><p[^>]*>(.*?)</p></div>', text)
    if not m: continue
    if p.get("replaces"): at = "@" + p["replaces"]
    else:
        before = re.sub(r'<div class="fig"><img alt="[^"]*" src="[^"]*/3d-[^"]*">.*?</div>', "", text[:m.start()])
        at = re.findall(r'<(?:p|h3)[^>]*data-block-id="(b\d+)"[^>]*>(?:(?!</p>|</h3>).)*</(?:p|h3)>$', before, re.S)[-1]
    places.setdefault(p["in"].lower(), []).append([p["name"], at, m[1]])
# made by villus.py: that lesson is not in the list of the anatomy pictures
if os.path.exists(os.path.join(out, "3d", "3d-ia-wall.json")): places["intestinal digestion and absorption"] = [["3d-ia-wall", "b4", "The wall of the small intestine, cut: villi above, muscles below"], ["3d-ia-villus", "b50", "Inside the villi: sugars go to the capillaries, chylomicrons go to the lacteal"]]
# made by gland.py
if os.path.exists(os.path.join(out, "3d", "3d-gp-wall.json")): places["gastric physiology"] = [["3d-gp-wall", "b10", "The wall of the body of the stomach, cut: the fundic glands open at the bottom of the pits"], ["3d-gp-cells", "b11", "Inside a fundic gland: parietal cells make the acid, chief cells make pepsinogen"]]
# made by bile.py and pancreas.py
if os.path.exists(os.path.join(out, "3d", "3d-bp-cells.json")): places["bilio-pancreatic secretion"] = [["3d-bp-ducts", "@bp-ducts", "Bile and pancreatic juice reach the duodenum by the same gate. Seen from the front. Made from our 3D lesson (Z-Anatomy, CC BY-SA 4.0), bile ducts redrawn by BAMS."], ["3d-bp-cycle", "b17", "The round trip of bile salts: liver, bile ducts, intestine, end of the ileum, then the portal vein back to the liver. Seen from the front. Made from our 3D lesson (Z-Anatomy, CC BY-SA 4.0), bile ducts redrawn by BAMS."], ["3d-bp-gate", "b42", "The gallbladder and its gate. When the gallbladder contracts, the sphincter of Oddi relaxes. Seen from the front, duodenum opened. Made from our 3D lesson (Z-Anatomy, CC BY-SA 4.0), bile ducts redrawn by BAMS."], ["3d-bp-lobule", "b47", "A lobule of the pancreas, cut. Each acinus opens into a small duct, and the ducts get bigger. The islet of Langerhans has no duct: its hormones go into the blood. Drawn by BAMS, sizes are not to scale."], ["3d-bp-cells", "b50", "One acinus, cut. Acinar cells (CCK) release the enzymes, ductal cells (secretin) add water and bicarbonate. Drawn by BAMS, sizes are not to scale."]]
json.dump(places, open(to, "w"), ensure_ascii=False, indent=0); print(sum(map(len, places.values())), "pictures in", len(places), "lessons")
