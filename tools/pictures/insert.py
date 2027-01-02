"""Third step: where each picture goes in the written lessons.

  python3 tools/pictures/insert.py <lessons.json> <pictures.json> <captions.json> <out folder with the .webp> <sql folder>

lessons.json: [{"id", "title", "body"}] as read from lesson_articles. Writes one SQL file per lesson, to run after the pictures are online.
A picture replaces the old one named in "replaces", or goes under the title "under" (a regular expression), or after the first paragraph.
It touches only the text it adds: every change is a replace() on the exact words found, so an edit made meanwhile is never lost.
"""
import html, json, math, os, re, sys

lessons, pictures, captions, out, folder = sys.argv[1:6]
L = {x["title"]: x for x in json.load(open(lessons))}; P = json.load(open(pictures)); C = json.load(open(captions))
META = {m["id"]: m for m in json.load(open(os.environ["META"]))}
SITE = "https://jokojkdtjyt.github.io/bams/img/"


def view(side):
    x, y, z = side; n = math.sqrt(x * x + y * y + z * z); x, y, z = x / n, y / n, z / n
    names = [(abs(x), "the patient's left" if x > 0 else "the patient's right"), (abs(y), "above" if y > 0 else "below"), (abs(z), "the front" if z > 0 else "behind")]
    names.sort(reverse=True); text = names[0][1]
    return text + (" and " + names[1][1] if names[1][0] > .5 else "")


quote = lambda t: "'" + t.replace("'", "''") + "'"
os.makedirs(folder, exist_ok=True); done = {}
for p in P:
    if not os.path.exists(f"{out}/{p['name']}.webp"): print("no picture yet:", p["name"]); continue
    lesson = L[p["in"]]; body = lesson["body"]; i = p["at"]; text = body["sections"][i]["html"]
    if p["name"] + ".webp" in text: print("already in:", p["name"]); continue
    section = next((s for s in META[p["lesson"]]["sections"] if s["title"] == p.get("section")), {}) if p["lesson"] in META else {}
    what = C[p["name"]]; names = [x["n"] for x in json.load(open(f"{out}/3d/{p['name']}.json"))["parts"]]
    note = f"{what}. Seen from {view(p.get('side', section.get('side', [0, 0, 1])))}. Made from our 3D lesson (Z-Anatomy, CC BY-SA 4.0)."
    alt = f"{what}: {', '.join(names)}"
    body["bn"] = body.get("bn", 0) + 1; block = f"b{body['bn']}"
    fig = f'<div class="fig"><img alt="{html.escape(alt, True)}" src="{SITE}{p["name"]}.webp"><p data-block-id="%s" class="small">{html.escape(note, False)}</p></div>'
    old = re.search(r'<div class="fig[^"]*"><img[^>]*/img/' + p["replaces"] + r'\.webp[^>]*>.*?</div>', text, re.S) if p.get("replaces") else None
    if old:
        keep = re.search(r'data-block-id="(b\d+)"', old[0]); a, b = old[0], fig % (keep[1] if keep else block)
    else:
        if p.get("replaces"): print("OLD PICTURE NOT FOUND", p["name"])
        m = None
        if p.get("under"):
            m = next((x for x in re.finditer(r"<h3[^>]*>(.*?)</h3>", text) if re.search(p["under"], re.sub("<[^>]+>", "", x[1]), re.I)), None)
            if not m: print("TITLE NOT FOUND", p["name"], p["under"])
        m = m or next((x for x in re.finditer(r"<p(?![^>]*small)[^>]*>.*?</p>", text, re.S) if x.start() < 900), None) or re.search(r"<p[^>]*>.*?</p>", text, re.S)
        a = m[0] if m else text[:200]; b = a + fig % block if m else fig % block + a
    if text.count(a) != 1: print("NOT UNIQUE", p["name"], text.count(a)); continue
    body["sections"][i]["html"] = text.replace(a, b)
    done.setdefault(p["in"], []).append((i, body["sections"][i]["h"], a, b, p["name"]))
for title, rows in done.items():
    lesson = L[title]; sql = ["do $do$ declare b jsonb; h text; begin", f"select body into b from public.lesson_articles where lesson_id={quote(lesson['id'])} for update;"]
    for i, head, a, b, name in rows:
        sql.append(f"h := b #>> '{{sections,{i},html}}'; if (b #>> '{{sections,{i},h}}') is distinct from {quote(head)} or position({quote(a)} in h)=0 then raise exception 'changed: {name}'; end if; b := jsonb_set(b, '{{sections,{i},html}}', to_jsonb(replace(h, {quote(a)}, {quote(b)})));")
    sql.append(f"b := jsonb_set(b, '{{bn}}', to_jsonb({lesson['body']['bn']})); update public.lesson_articles set body=b where lesson_id={quote(lesson['id'])}; end $do$;")
    open(f"{folder}/{re.sub('[^a-z]+', '-', title.lower())}.sql", "w").write("\n".join(sql)); print(title, len(rows))
json.dump(list(L.values()), open(f"{folder}/after.json", "w"))
