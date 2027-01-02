# Checks before publishing

Run from the lab repository. In a new chat, start with `bash tools/check/setup.sh`.

1. `bash tools/check/draft.sh list.json 3`: quick pictures of some parts, in `/tmp/g0.png`. Compare with the real plates. A line of the list: `{"name":"3d-a","lesson":"colon","section":"Attachments"}`, or `ids`, `side`, `ghosts` (see `tools/pictures/README.md`).
2. `node --experimental-strip-types --no-warnings tools/check/content.mjs`: questions, answers, names.
3. `bash tools/check/site.sh`: builds the lab and opens it on port 5211.
4. The robots. First: `export CH=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1)`
   - `node tools/check/sections.mjs "colon|Attachments|The wall"`: pictures of sections, `/tmp/v0.png`...
   - `node tools/check/pages.mjs colon stomach`: every section, in `/tmp/aud`.
   - `node tools/check/find.mjs colon Detailed`: plays Find it with real clicks, from the front only. Takes minutes: change one lesson, test one lesson.
   - `node tools/check/study.mjs`: study tools. `node tools/check/gland.mjs`: the gastric gland.

The full test on GitHub starts by itself after a push and sends an email if it fails. Do not wait for it or schedule a check. Put `[skip ci]` in the message of a commit that does not change the site.
