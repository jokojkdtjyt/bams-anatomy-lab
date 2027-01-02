# draft.sh pictures.json [columns]: rebuild the lesson models, draw quick pictures, one sheet in /tmp/g0.png to compare with the plates.
cd "$(dirname "$0")/../.."; cp tools/parts/9*.glb /tmp/za/un/
python3 tools/make_lesson_models.py /tmp/za/un bams-anatomy-lab/src/lesson/models.json /tmp/models_raw 2>&1 | grep -v PASS
node --experimental-strip-types --no-warnings tools/pictures/meta.mjs /tmp/meta.json; rm -rf /tmp/p5
MODELS=/tmp/models_raw python3 tools/pictures/render.py /tmp/meta.json "$1" /tmp/p5 --draft 2>&1 | grep -E "NOT|Error"; python3 tools/pictures/labels.py /tmp/p5
cd /tmp/p5; montage 3d-*.webp -tile ${2:-1}x -geometry +4+4 -resize 900x /tmp/g0.png
