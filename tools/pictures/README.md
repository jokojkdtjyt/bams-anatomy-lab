# Pictures for the written lessons

Every picture comes from our own 3D lessons, rendered by Blender. No image from a book is ever copied.

1. `node --experimental-strip-types tools/pictures/meta.mjs /tmp/meta.json` writes the 3D lessons as data.
2. Add one line per picture in `list.py` (lesson of the 3D, its section, written lesson, number of its section), then run it: it writes `pictures.json`. Add a caption in `captions.json`.
3. `python3 tools/pictures/render.py /tmp/meta.json tools/pictures/pictures.json OUT --draft --only=3d-x` gives a draft in a few seconds. Look at it. Without `--draft`: about 40 seconds each. Needs the lesson `.glb` files, not compressed (`MODELS=folder`).
4. `python3 tools/pictures/labels.py OUT` writes the names. "HIDDEN" means that a part cannot be seen: turn the view, or make what hides it glass.
5. Copy `OUT/3d-*.webp` to `bams/img/` and `OUT/3d/*` to `bams/img/3d/`, and push BAMS first.
6. Read the lessons (`id`, `title`, `body` of `lesson_articles`) into `lessons.json`, then `META=/tmp/meta.json python3 tools/pictures/places.py lessons.json tools/pictures/pictures.json tools/pictures/captions.json OUT bams/img/3d/places.json`. BAMS reads this list and adds the pictures when it shows a lesson. The texts in the database are not changed.

Settings of a picture: `ids` or `section`, `add`, `drop`, `side` (x patient's left, y up, z front), `frame` (what fills the picture), `room` (space around), `glass` (`{"stomach": .25}`), `ghosts` (pale parts around), `hide`, `quiet` (shown without a name), `labels`, `colors`, `replaces`, `under` (title it goes under).

In BAMS, any image named `img/3d-*.webp` becomes alive by itself (last block of `src/v9.js`): nothing to write in the lesson.

## Rule for every shape that we draw ourselves

Open the real plates first (Netter, Gray, Kenhub, laparoscopy), then draw, then compare side by side before publishing. A fold, a fossa, a space or a gutter is never an object: it is a region of one continuous tissue (`tools/make_cloths.py`). No tubes, balls, ovals or plates laid on a surface. Natural tissue colours, with the cut edge of the wall around it.

The biochemistry pictures (`3d-te-*`) were made from a lab lesson that is no longer in the lab (owner's choice, 2 January 2027). Its files are in commit 7fe477d: take `trace-elements.ts` and its part of `models.json` from there before rendering them again.

The histology pictures of the wall and the cells (`3d-hw-wall`, `-submucosa`, `-mucosa`, `-squamous`, `-outside`, `-cajal`) use parts that are no longer in the lab lesson: take `digestive-wall.ts` and its part of `models.json` from commit f305534 before rendering them again.

Bilio-pancreatic secretion: `bile.py` (organs, bile ducts redrawn as one tree) and `pancreas.py` (lobule and acinus, shape in `tools/make_pancreas.py`). Same way for a salivary gland: acini and ducts.
