# Attribution and third-party licences

## 3D anatomy model assets

This application uses parts of these GLB model files from the public release:

- `01_skeletal.glb`
- `04_muscles.glb`
- `05_cardiovascular.glb`
- `06_lymphoid.glb`
- `07_nervous_sense.glb`
- `08_visceral.glb`

Change made by BAMS: `tools/make_lesson_models.py` copies only the structures of each lesson (listed in `src/lesson/models.json`) into one small file per lesson. Positions are not changed. Some organs are cut into the parts the course names (duodenum, pancreas, stomach), the window in the front of the stomach is closed, and the heaviest shapes of the abdominal wall have fewer points (`src/lesson/cuts.json`). The stretch of the source's "Anterior inferior pancreaticoduodenal artery" that runs along the greater curvature is shown as the right gastro-omental artery. These files stay under CC BY-SA 4.0.

Change made by BAMS while the page runs, only for the gastric physiology lesson (`src/physiology/`): the stomach and the duodenum are smoothed, the window cut in the front of the stomach is closed, the stomach is divided into five parts, and the shapes move to show relaxation and contraction.

Source package: **Anatomy Digital models v1.0**, adapted by Arjun Technology for Anatomy Digital and published under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**.

Release:
https://github.com/MJunJunJun/anatomy-digital-models/releases/tag/v1.0

Package source and change notes:
https://github.com/MJunJunJun/anatomy-digital-models

The package README identifies its underlying sources as:

- **Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0**
  https://github.com/Z-Anatomy/Models-of-human-anatomy
- **BodyParts3D — The Database Center for Life Science — CC BY-SA 2.1 Japan**
  https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html

Suggested attribution:

> Z-Anatomy – The libre 3D atlas of anatomy – CC BY-SA 4.0  
> BodyParts3D – The Database Center for Life Science – CC BY-SA 2.1 Japan  
> Adapted by Arjun Technology for Anatomy Digital – CC BY-SA 4.0

The source package explicitly says it is not an official Z-Anatomy or BodyParts3D release and that neither project endorses the package.

The package's v1.0 change notes say that the non-commercial inner-ear and kidney models were removed. This application fetches only the visceral and cardiovascular GLBs required for the jejuno-ileum lesson. Kidney and inner-ear assets are not included.

## Our changes

BAMS Anatomy Lab uses a subset of the provided visceral and cardiovascular structures, renders them through an original Three.js viewer, and adds camera framing, structure highlighting, 3D picking, learning prompts and practice interactions. The app's source code is provided under CC BY-SA 4.0 in this repository.

The opened mesentery of the jejuno-ileum lesson (mesentery, root, arcades, straight vessels, mesenteric veins, nodes and nerves) is drawn by BAMS with `tools/make_mesentery.py` and placed on the Z-Anatomy organs. It is not part of Z-Anatomy. CC BY-SA 4.0.

The small parts missing from Z-Anatomy (ligaments of the liver, layers of the stomach wall, kidneys, tonsils, sigmoid loop, inside of the rectum and anal canal with its sphincters, spaces of the peritoneum, pelvic pouches and fasciae, layers of the colon and rectum wall, female pelvic organs, small salivary ducts, missing arteries, nerves, lymph vessels, the landmarks and spaces named in the texts, and others) are drawn by BAMS with `tools/make_parts.py` and fixed on the Z-Anatomy organs. The third molars are copies of the Z-Anatomy second molars. CC BY-SA 4.0.

## Third-party software

React, Three.js, Vite and other dependencies retain their respective upstream licences. Their licences are not replaced by this repository's CC BY-SA licence.

## Cells of the physiology lessons

- **Human Reference Atlas (HRA), 2D functional tissue units, HuBMAP, CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://humanatlas.io/2d-ftu-illustrations
  - Rachel Bajema, *2D Acinus FTU for Pancreas, v1.0*, https://doi.org/10.48539/HBM627.NNCW.688
  - Rachel Bajema, *2D Intestinal Villus FTU for Small Intestine, v1.0*, https://doi.org/10.48539/HBM974.XQDB.889
  - Rachel Bajema, *2D Submandibular Gland Ducto-Acinar for Mouth, v1.1*, https://doi.org/10.48539/HBM658.LDKL.689 (bucco-oesophageal phase: labels and connective tissue removed, mirrored, separated by kind of cell)
  - Rachel Bajema, *2D Crypt of Lieberkuhn FTU for Large Intestine, v1.3*, https://doi.org/10.48539/HBM344.NWFX.797 (intestinal phase: labels removed, turned, cropped; the original shows the large intestine, and the cells it names neuroendocrine at the bottom of the crypt stand here for the Paneth cells of the small intestine)
  - Rachel Bajema, *2D Islets of Langerhans FTU for Pancreas, v1.4*, https://doi.org/10.48539/HBM354.HHRL.928 (intestinal phase: labels removed)

In "Intestinal digestion and absorption", the wall of the villus and the capillary come from the same drawings; the large enterocyte is drawn by BAMS.

The gastric cells (parietal, chief, mucous, G, D, ECL) are drawn by BAMS.

The finer parts in `tools/parts/92 BAMS fine parts.glb` (lymph nodes and their vessels, minor salivary glands, anal canal, sphincters, fat beside the canal, pelvic peritoneum, female organs, parts around the auditory tube) are drawn by BAMS with `tools/make_fine_parts.py`, at the places given by Z-Anatomy. The pictures of the written lessons are made from these 3D lessons with `tools/pictures`. CC BY-SA 4.0.

The rectum and anal canal of "Intestinal phase" (`public/door/rectum.glb`) are drawn by BAMS with `tools/make_rectum.py`. The layout follows the coronal plate of Gray's Anatomy (1918, public domain). No plate was copied. CC BY-SA 4.0.

Changes made by BAMS: labels removed, the acinus turned and separated from its granules, a part of the wall of the villus cut out, S and I cells coloured on it, moving grains added. HuBMAP does not endorse BAMS.

Z-Anatomy names two groups of lymph nodes the other way round: the nodes it calls submandibular lie in the midline under the chin, and the ones it calls submental lie along the mandible. BAMS shows them under the right names.

## Third year prototypes (chest)

`public/clinic/chest.glb` is made with `tools/make_chest.py` from Z-Anatomy (skin, lungs, heart, vessels, bones, liver, stomach), CC BY-SA 4.0. Changes made by BAMS: every organ closed and simplified, the arms removed, the upper lobes cut into segments, small lung vessels added, pleural fluid, a collapsed lung and stomach gas drawn. The X-rays are worked out in the browser from this body. They are not images of patients. The heart, breath and percussion sounds are made by calculation in `src/clinic/sounds.ts`. They are not recordings.

"Generalities on the digestive tube" (histology): the wall, the cells and the embryo in `tools/parts/95 BAMS wall.glb` are drawn by BAMS with `tools/make_wall.py`, and the microscope slide of the written lesson with `tools/make_slide.py`. No photograph or plate was copied. The organs come from Z-Anatomy. CC BY-SA 4.0.

"Macro and trace elements" (biochemistry, pictures of the written lesson in BAMS only): the folds of the proteins in `tools/parts/94 BAMS minerals.glb` come from the Protein Data Bank (CC0): 1FHA (human H ferritin, Lawson et al. 1991), 1A8E (human transferrin, N-lobe, MacGillivray et al. 1998), 2CBA (human carbonic anhydrase II, Hakansson et al. 1992), 4INS (pig insulin, Baker et al. 1988), 1SPD (human superoxide dismutase, Deng et al. 1993), 1GP1 (bovine glutathione peroxidase, Epp et al. 1983). The second lobe of transferrin is a copy of the first. The cells, the membranes and the other proteins are drawn by BAMS with `tools/make_minerals.py`. CC BY-SA 4.0.

The folds of the abdominal walls (`tools/make_cloths.py`, file 93), the groin opened in layers, the omental bursa, the ligaments and spaces of the liver, the fusion fasciae, the opened duodenum with its papillae, the walls of the stomach and the colon, the ear canal and the floor of the mouth (`tools/make_atlas_parts.py`, file 96) are drawn by BAMS on the organs of Z-Anatomy, CC BY-SA 4.0. Atlas plates and dissection photos were looked at for shape and position. Nothing was copied from them.

The wall of the small intestine with its opened villi (`public/door/villus.glb`, `tools/make_villus.py`) is drawn entirely by BAMS, CC BY-SA 4.0.

The lobule of the pancreas (`tools/make_pancreas.py`) is drawn entirely by BAMS, CC BY-SA 4.0. In the pictures `3d-bp-*`, the bile ducts are redrawn by BAMS on the line given by Z-Anatomy.
The wall of the stomach with its opened glands (`public/door/gland.glb`, `tools/make_gland.py`) is drawn entirely by BAMS, CC BY-SA 4.0.
