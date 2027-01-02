"""Last step: where BAMS shows each picture. Lesson texts in the database are never changed.

  META=meta.json python3 tools/pictures/places.py lessons.json tools/pictures/pictures.json tools/pictures/captions.json OUT bams/img/3d/places.json

lessons.json: [{"id", "title", "body"}] read from lesson_articles. Runs insert.py on a copy, then keeps only the places:
{lesson title: [[picture, block it follows or "@old picture" it replaces, caption]]}.
"""
import json, os, re, subprocess, sys, tempfile
lessons, pictures, captions, out, to = sys.argv[1:6]; tmp = tempfile.mkdtemp()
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
json.dump(places, open(to, "w"), ensure_ascii=False, indent=0); print(sum(map(len, places.values())), "pictures in", len(places), "lessons")
