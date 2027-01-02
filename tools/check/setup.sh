# Once in a new chat: download the source shapes, install the tools, build the lesson models. Run from the lab repository.
set -e; cd "$(dirname "$0")/../.."; mkdir -p /tmp/za/un
if [ ! -f /tmp/za/models.zip ]; then curl -fL --retry 5 -s https://github.com/MJunJunJun/anatomy-digital-models/releases/download/v1.0/anatomy-digital-models-v1.0-quest.zip -o /tmp/za/models.zip; fi
echo "9a61f80873b55fec0634cda6a5e6e721dab856661eb8ae18a7c17b8a729bc348  /tmp/za/models.zip" | sha256sum --check
unzip -qo /tmp/za/models.zip -d /tmp/za/un
pip install -q --break-system-packages bpy trimesh scipy scikit-image opencv-python-headless pillow fast-simplification rtree 2>&1 | tail -1
python3 tools/make_mesentery.py /tmp/za/un; cp tools/parts/9*.glb /tmp/za/un/
(cd bams-anatomy-lab && [ -d node_modules ] || npm install --silent)
ls /tmp/za/un | head
