import type { Question } from "../content";
import type { Lesson, LessonStructure } from "../types";
import { name, part, pick } from "./make";

// Written from "Generalities on the digestive tube", Histology and Embryology, Algiers.
// The wall, the cells and the embryo are drawn by BAMS (tools/make_wall.py). The organs come from Z-Anatomy.
// The exam questions themselves stay in BAMS.

type View = [number, number, number];
const ARTERY = "#c9342f", VEIN = "#3f6fb5", NERVE = "#e3b91f", FORE = "#e39a4c", MID = "#5aa78c", HIND = "#5b86c4";
const SIDE: View = [1, 0.1, 0.15], WALL: View = [0.55, 0.72, 1], FLAT: View = [0.05, 0.12, 1];
/** Parts of one scene. */
const inScene = (scene: string, group: string, list: [id: string, label: string, color: string, description: string, more?: Partial<LessonStructure>][]): LessonStructure[] =>
  list.map(([id, label, color, description, more]) => part(id, label, group, color, description, { scene, ...more }));

const structures: LessonStructure[] = [
  ...inScene("wall", "Layers of the wall", [
    ["epithelium", "Lining epithelium", "#e58f8a", "The first thing food touches. One layer of cells from the stomach to the rectum."],
    ["crypts", "Glands of the mucosa", "#b5566b", "Small tubes of epithelium that go down into the lamina propria. In the intestine they are called crypts."],
    ["lamina-propria", "Lamina propria", "#efc3a6", "Loose connective tissue under the epithelium. It feeds and protects it."],
    ["lymph-follicle", "Lymphoid follicle", "#8e78b8", "A round group of lymphocytes in the lamina propria."],
    ["mm-inner", "Inner circular layer of the muscularis mucosae", "#c46a6c", "The thin muscle of the mucosa, inner layer."],
    ["mm-outer", "Outer longitudinal layer of the muscularis mucosae", "#a34a52", "The thin muscle of the mucosa, outer layer."],
    ["submucosa", "Submucosa", "#f0dcc0", "Dense connective tissue, rich in vessels, with Meissner's plexus."],
    ["circular-muscle", "Inner circular muscle", "#cf7561", "Its fibres go round the tube. When they shorten, the tube gets narrower."],
    ["longitudinal-muscle", "Outer longitudinal muscle", "#b9584a", "Its fibres go along the tube. When they shorten, the tube gets shorter."],
    ["serosa", "Serosa", "#e9d9a8", "The outer cover where there is peritoneum: a smooth, slippery sheet."],
    ["mesentery", "Mesentery", "#eed48a", "The double sheet of peritoneum that carries the vessels to the gut.", { side: [0.3, -0.9, 0.7] }],
  ]),
  ...inScene("wall", "Vessels of the wall", [
    ["submucosal-artery", "Submucosal arteries", ARTERY, "They branch in the submucosa and feed the whole wall."],
    ["submucosal-vein", "Submucosal veins", VEIN, "They run beside the arteries."],
    ["lymph-vessel", "Lymph vessels", "#7fa552", "They take the lymph, and the fat from a meal, out of the wall."],
    ["mesenteric-artery", "Artery of the mesentery", ARTERY, "It reaches the gut along the mesentery.", { side: [0.3, -0.9, 0.7] }],
    ["mesenteric-vein", "Vein of the mesentery", VEIN, "It leaves the gut along the mesentery.", { side: [0.3, -0.9, 0.7] }],
  ]),
  ...inScene("wall", "Nerve nets of the wall", [
    ["meissner-plexus", "Meissner's plexus", NERVE, "The submucosal plexus. It looks after secretion and blood flow."],
    ["auerbach-plexus", "Auerbach's plexus", "#f0c928", "The myenteric plexus, between the two muscle layers. It looks after movement."],
  ]),
  ...inScene("lining", "Epithelium", [
    ["columnar-cells", "Columnar cells", "#f0b6a2", "Tall cells in one layer. All the nuclei stand near the base."],
    ["brush-border", "Brush border", "#d98d80", "Microvilli on top of the cells. They make the surface much larger."],
    ["goblet-cells", "Goblet cells", "#d9dfe8", "They make mucus and let it out at the top."],
    ["goblet-mucus", "Mucus", "#6fb2cf", "A slippery gel. It protects the wall and keeps the microbes at a distance."],
    ["lymphocyte", "Lymphocytes", "#b9c7ea", "Some sit between the epithelial cells, some in the lamina propria."],
    ["basement-membrane", "Basement membrane", "#a2552f", "The thin sheet that holds the epithelium on the connective tissue."],
  ]),
  ...inScene("lining", "Connective tissue of the mucosa", [
    ["loose-tissue", "Loose connective tissue", "#f5e2cf", "This is the lamina propria seen close: fine fibres, vessels and free cells."],
    ["blood-capillary", "Blood capillaries", "#d0564c", "They take away sugars and amino acids."],
    ["lymph-capillary", "Lymph capillary", "#7fa552", "A thin wall and no red cells. It takes away fat."],
    ["plasma-cells", "Plasma cells", "#b58fc9", "Free cells that make antibodies. The nucleus is pushed to one side."],
    ["mast-cells", "Mast cells", "#d7a8c8", "Free cells full of grains."],
    ["nerve-fibres", "Nerve fibres of the lamina propria", NERVE, "Thin fibres that run under the epithelium."],
  ]),
  ...inScene("lining", "Muscularis mucosae, close up", [
    ["mm-circular-cells", "Circular cells of the muscularis mucosae", "#cc6f66", "Cut across here, so they look like dots."],
    ["mm-longitudinal-cells", "Longitudinal cells of the muscularis mucosae", "#b65a58", "Cut along here, so they look like spindles."],
  ]),
  ...inScene("squamous", "Epithelium of the oesophagus", [
    ["basal-cells", "Basal cells", "#c9798c", "The deepest row. These cells divide and replace the others."],
    ["middle-cells", "Middle cells", "#e6a7a4", "Several rows of cells that move up and get flatter."],
    ["surface-cells", "Surface cells", "#f3cdbd", "Flat cells that still have a nucleus: the epithelium is not keratinised."],
    ["squamous-membrane", "Basement membrane of the oesophagus", "#a2552f", "It makes waves under the epithelium."],
    ["squamous-tissue", "Lamina propria of the oesophagus", "#f5e2cf", "Loose connective tissue that pushes up into the epithelium."],
    ["squamous-vessels", "Capillaries of the oesophagus", "#d0564c", "They come close to the epithelium, which has no vessels of its own."],
  ]),
  ...inScene("nerves", "Between the two muscle layers", [
    ["c-longitudinal", "Longitudinal smooth muscle cells", "#b9584a", "The outer layer, cut along its cells."],
    ["c-circular", "Circular smooth muscle cells", "#cf7561", "The inner layer, cut across its cells."],
    ["c-bed", "Connective tissue between the muscles", "#f3dfc8", "The thin space where Auerbach's plexus lies."],
    ["ganglion", "Ganglion of Auerbach's plexus", "#ead9a0", "A small group of nerve cells."],
    ["neurons", "Enteric neurons", "#f0c43a", "Large cells with a pale nucleus and a clear nucleolus."],
    ["glial-cells", "Enteric glial cells", "#b7a7d6", "Small cells that support the neurons."],
    ["nerve-endings", "Nerve endings with varicosities", "#d9a514", "Thin fibres with swellings, like beads. Each bead lets out its messenger."],
    ["icc-myenteric", "Interstitial cells of Cajal of the plexus", "#2f9e93", "Star-shaped cells around Auerbach's plexus (ICC-MY). They give the slow waves."],
    ["icc-muscle", "Interstitial cells of Cajal inside the muscle", "#3f86b8", "Long cells among the muscle cells (ICC-IM)."],
    ["gap-junctions", "Gap junctions", "#e2574c", "Tiny doors between cells. The wave passes through them."],
  ]),
  ...inScene("outside", "With peritoneum", [
    ["mesothelium", "Mesothelium", "#a8cfd8", "One layer of flat cells. It makes the serosa smooth and lets it slide."],
    ["serosa-tissue", "Connective tissue of the serosa", "#f5e2cf", "A thin sheet under the mesothelium."],
  ]),
  ...inScene("outside", "Without peritoneum", [
    ["adventitia-tissue", "Adventitia", "#f0dcc0", "Loose connective tissue that goes on into the neighbours. No mesothelium."],
    ["fat-cells", "Fat cells", "#f0cf63", "Often found in the adventitia."],
  ]),
  ...inScene("outside", "In both", [
    ["o-muscle", "Muscularis externa", "#b9584a", "The same muscle lies under the two covers."],
    ["o-artery", "Arteries of the outer coat", ARTERY, "They pass through the outer coat to reach the wall."],
    ["o-vein", "Veins of the outer coat", VEIN, "They leave through the outer coat."],
    ["o-nerve", "Nerve of the outer coat", NERVE, "It comes from outside the wall."],
  ]),
  ...inScene("embryo", "Primitive gut", [
    ["pharyngeal-gut", "Pharyngeal gut", "#e8a33c", "The first part. It gives the pharynx."],
    ["caudal-foregut", "Caudal foregut", "#e07a5a", "From the pharyngeal gut to the start of the midgut."],
    ["midgut", "Midgut", MID, "The middle part. The vitelline duct opens in it."],
    ["hindgut", "Hindgut", HIND, "The last part. It opens into the cloaca."],
    ["cloaca", "Cloaca", "#7a63b5", "A common room for the gut and the urinary tract. It is divided later."],
  ]),
  ...inScene("embryo", "Around the primitive gut", [
    ["stomodeum", "Stomodeum", "#f3cdbd", "The future mouth: a hollow in the ectoderm."],
    ["pharyngeal-membrane", "Pharyngeal membrane", "#c9342f", "It closes the gut at the top. It disappears at day 27."],
    ["cloacal-membrane", "Cloacal membrane", "#b0303c", "It closes the gut at the bottom."],
    ["yolk-sac", "Yolk sac", "#f0d16a", "Its roof is the part that became the primitive gut."],
    ["vitelline-duct", "Vitelline duct", "#c9a13f", "It joins the midgut to the yolk sac."],
    ["allantois", "Allantois", "#b58fc9", "A small finger that also opens into the cloaca."],
    ["respiratory-bud", "Respiratory diverticulum", "#7fc4e0", "It leaves the foregut and gives the airways."],
    ["liver-bud", "Liver bud", "#a5523f", "It gives the liver, the gallbladder and the bile ducts."],
    ["pancreas-bud", "Pancreatic bud", "#e0b36a", "It gives the pancreas. Only the one behind is drawn here."],
  ]),
  ...inScene("body", "Mouth and glands", [
    ["tongue", "Tongue", "#d98a90", "In the oral cavity, the entrance of the tract."],
    ["salivary-glands", "Salivary glands", "#d9b36a", "Glands that lie outside the tube and send their juice into it."],
    ["pharynx", "Pharynx", "#e8b55c", "It comes from the pharyngeal gut."],
  ]),
  ...inScene("body", "From the foregut", [
    ["oesophagus", "Oesophagus", FORE, "From the caudal foregut."],
    ["stomach", "Stomach", "#e8ab62", "From the caudal foregut.", { front: true }],
    ["upper-duodenum", "Proximal duodenum", "#d17f3a", "The first part of the duodenum still belongs to the foregut."],
    ["liver", "Liver", "#c27a4a", "From a bud of the foregut.", { front: true }],
    ["gallbladder", "Gallbladder and bile duct", "#9fa04a", "From the same bud as the liver.", { front: true }],
    ["pancreas", "Pancreas", "#eec27e", "From buds of the foregut."],
  ]),
  ...inScene("body", "From the midgut", [
    ["lower-duodenum", "Distal duodenum", "#3f8f76", "From the midgut."],
    ["jejunum", "Jejunum", MID, "From the midgut."],
    ["ileum", "Ileum", "#7cc0a6", "From the midgut."],
    ["right-colon", "Caecum, appendix and ascending colon", "#4f9a7f", "From the midgut."],
    ["transverse-right", "Right part of the transverse colon", "#6fb598", "From the midgut.", { front: true }],
  ]),
  ...inScene("body", "From the hindgut", [
    ["transverse-left", "Left part of the transverse colon", "#7aa0d6", "From the hindgut."],
    ["left-colon", "Descending and sigmoid colon", HIND, "From the hindgut."],
    ["rectum", "Rectum", "#466fae", "From the hindgut and the back of the cloaca."],
  ]),
];

const basics: Question[] = [
  name("dw-b-epithelium", "epithelium", "Lining epithelium", ["epithelium", "the epithelium", "surface epithelium", "epithelial lining"], "First layer from the lumen", "The epithelium lines the lumen. With the lamina propria it makes the mucosa.", "The layer that food touches."),
  name("dw-b-submucosa", "submucosa", "Submucosa", ["sub mucosa", "the submucosa"], "Under the muscularis mucosae", "Dense connective tissue with large vessels and Meissner's plexus.", "Its name says that it is under the mucosa."),
  name("dw-b-circular", "circular-muscle", "Inner circular muscle", ["circular muscle", "circular layer", "inner circular layer", "inner circular"], "First layer of the muscularis externa", "Inside circular, outside longitudinal.", "Its fibres make rings."),
  name("dw-b-longitudinal", "longitudinal-muscle", "Outer longitudinal muscle", ["longitudinal muscle", "longitudinal layer", "outer longitudinal layer", "outer longitudinal"], "Second layer of the muscularis externa", "Its fibres run along the tube.", "Its fibres are parallel to the tube."),
  name("dw-b-serosa", "serosa", "Serosa", ["the serosa", "visceral peritoneum"], "The outer cover", "It is the visceral peritoneum. Parts without peritoneum have an adventitia.", "Smooth and slippery."),
  name("dw-b-midgut", "midgut", "Midgut", ["mid gut", "the midgut"], "The part where the vitelline duct opens", "It gives the small intestine, except the proximal duodenum, and most of the colon.", "Neither the first nor the last."),
  name("dw-b-goblet", "goblet-cells", "Goblet cells", ["goblet cell", "goblet"], "A cell of the intestinal epithelium", "They make the mucus.", "They look like a wine glass."),
  pick("dw-b-layers", "How many layers does your course count in the wall?", ["Five", "Two", "Three", "Nine"], "The wall", "Mucosa, muscularis mucosae, submucosa, muscularis externa, then serosa or adventitia.", "As many as the fingers of one hand."),
  pick("dw-b-first", "From the lumen outwards, which layer comes first?", ["The mucosa", "The submucosa", "The serosa", "The muscularis externa"], "The wall", "The mucosa is in contact with the lumen.", "The one that touches the food."),
  pick("dw-b-tissue", "The lamina propria is made of", ["loose connective tissue", "striated muscle", "cartilage", "mesothelium"], "The mucosa", "It is loose, with vessels, nerve fibres and free cells. The submucosa is denser.", "Soft and full of cells."),
  pick("dw-b-gut", "The primitive gut comes from", ["the endoderm", "the ectoderm", "the neural crest", "the chorion"], "Development", "It is made from the roof of the yolk sac when the embryo folds in the fourth week.", "The inner sheet."),
  pick("dw-b-brain", "Why is the digestive tube called the second brain?", ["It has its own network of neurons in its wall", "It is as heavy as the brain", "It is made of white matter", "It comes from the same bud as the brain"], "Nervous system", "The plexuses of Meissner and Auerbach can work by themselves, and they talk with the brain.", "Think of the two plexuses."),
];
const detailed: Question[] = [
  name("dw-d-auerbach", "auerbach-plexus", "Auerbach's plexus", ["auerbach", "auerbach plexus", "myenteric plexus", "auerbachs plexus", "plexus of auerbach"], "Between the two layers of the muscularis externa", "It is the myenteric plexus. It looks after movement.", "Also called myenteric."),
  name("dw-d-meissner", "meissner-plexus", "Meissner's plexus", ["meissner", "meissner plexus", "submucosal plexus", "meissners plexus", "plexus of meissner"], "In the submucosa", "It is the submucosal plexus.", "Also called submucosal."),
  name("dw-d-follicle", "lymph-follicle", "Lymphoid follicle", ["lymphatic follicle", "lymph follicle", "follicle", "lymphoid nodule"], "In the lamina propria", "Lymphocytes can be scattered or grouped in follicles.", "A round group of lymphocytes."),
  name("dw-d-brush", "brush-border", "Brush border", ["microvilli", "the brush border"], "On top of the columnar cells", "It is made of microvilli.", "It looks like a brush."),
  name("dw-d-plasma", "plasma-cells", "Plasma cells", ["plasma cell", "plasmocytes", "plasmocyte"], "A free cell of the lamina propria", "They make antibodies.", "Its nucleus is on one side."),
  name("dw-d-mast", "mast-cells", "Mast cells", ["mast cell", "mastocyte", "mastocytes"], "A free cell of the lamina propria", "They are full of grains.", "Full of grains."),
  name("dw-d-mesothelium", "mesothelium", "Mesothelium", ["the mesothelium"], "What the adventitia does not have", "One layer of flat cells. It makes the serosa smooth and lets it slide.", "The epithelium of the peritoneum."),
  name("dw-d-cloaca", "cloaca", "Cloaca", ["the cloaca"], "Where the hindgut ends", "The allantois also opens into it. It is divided into a urogenital sinus in front and the rectum behind.", "A common room for two systems."),
  name("dw-d-vitelline", "vitelline-duct", "Vitelline duct", ["omphalomesenteric duct", "vitellin duct", "yolk stalk"], "Between the midgut and the yolk sac", "It shows which part is the midgut.", "Vitellus means yolk."),
  pick("dw-d-oesophagus", "Which part has a stratified squamous epithelium that is not keratinised?", ["The oesophagus", "The stomach", "The ileum", "The colon"], "Epithelium", "All the other parts from the stomach to the rectum have one single layer of cells.", "Food is still rough there."),
  pick("dw-d-adventitia", "Which organ is covered by an adventitia?", ["The thoracic oesophagus", "The jejunum", "The transverse colon", "The ileum"], "Outer cover", "The oesophagus, the rectum and the anal canal have an adventitia for most of their length.", "An organ with no peritoneum around it."),
  pick("dw-d-foregut", "Which of these comes from the foregut?", ["The pancreas", "The ileum", "The appendix", "The sigmoid colon"], "Development", "The foregut gives the oesophagus, the stomach, the proximal duodenum, the liver, the gallbladder and the pancreas.", "A gland near the stomach."),
  pick("dw-d-mmrole", "What does the muscularis mucosae do?", ["It moves the mucosa and helps the glands to empty", "It pushes food along the whole tube", "It makes mucus", "It anchors the tube to its neighbours"], "Muscularis mucosae", "It is a thin muscle that belongs to the mucosa. The large movements come from the muscularis externa.", "A small muscle for a thin layer."),
];
const advanced: Question[] = [
  name("dw-a-iccmy", "icc-myenteric", "Interstitial cells of Cajal", ["interstitial cell of cajal", "cajal cells", "cells of cajal", "icc", "icc my", "cajal", "interstitial cells of cajal of the plexus"], "Star-shaped, around Auerbach's plexus", "They are the pacemakers of the gut. They are not neurons.", "They have the name of a Spanish scientist."),
  name("dw-a-gap", "gap-junctions", "Gap junctions", ["gap junction", "nexus", "communicating junctions"], "Where two cells of the network touch", "The slow wave passes from cell to cell through them, and on to the muscle.", "Doors between cells."),
  name("dw-a-endings", "nerve-endings", "Varicosities", ["nerve endings", "nerve varicosities", "varicosity", "nerve endings with varicosities", "axon varicosities"], "Close to the cells of Cajal", "The swellings of the nerve fibres let out the messengers next to the cells of Cajal.", "Like beads on a thread."),
  name("dw-a-pharyngeal", "pharyngeal-membrane", "Pharyngeal membrane", ["oropharyngeal membrane", "buccopharyngeal membrane"], "At the bottom of the stomodeum", "It disappears at day 27, and the mouth opens into the pharynx.", "It closes the upper end."),
  name("dw-a-allantois", "allantois", "Allantois", ["the allantois"], "It opens into the cloaca with the hindgut", "It leaves the front of the cloaca.", "A thin finger of endoderm."),
  name("dw-a-upper", "upper-duodenum", "Proximal duodenum", ["upper duodenum", "proximal part of the duodenum", "first part of the duodenum", "duodenum"], "The only part of the small intestine that comes from the foregut", "The rest of the small intestine comes from the midgut.", "It starts after the pylorus."),
  pick("dw-a-ckit", "How do you show the cells of Cajal under the microscope?", ["With an antibody against c-kit (CD117)", "With haematoxylin and eosin alone", "With a stain for mucus", "With a stain for fat"], "Cells of Cajal", "In ordinary staining they look like their neighbours. The marker c-kit, or CD117, shows them.", "A receptor with a number."),
  pick("dw-a-origin", "The cells of Cajal come from", ["the mesenchyme", "the neural crest", "the endoderm", "the ectoderm"], "Cells of Cajal", "They are not neurons. The neurons of the plexuses come from the neural crest.", "Like the muscle cells beside them."),
  pick("dw-a-ens", "The neurons of the two plexuses come from", ["the neural crest", "the endoderm", "the mesoderm", "the yolk sac"], "Origins", "Endoderm gives the epithelium, mesoderm the connective tissue and muscle, neural crest the nervous system of the gut.", "Cells that travel far."),
  pick("dw-a-endoderm", "Which of these comes from the endoderm?", ["The epithelial cells of the liver", "The circular muscle", "The submucosa", "Auerbach's plexus"], "Origins", "The endoderm gives the lining, the glands of the wall, and the epithelial cells of the liver, pancreas and gallbladder.", "Endoderm makes epithelium."),
  pick("dw-a-hind", "A newborn has no anal opening. Which part did not develop well?", ["The hindgut and the cloaca", "The foregut", "The midgut", "The stomodeum"], "Malformations", "The end of the hindgut opens at weeks 9 to 10, once the cloaca is divided.", "The last part of the gut."),
  pick("dw-a-atresia", "An atresia of the oesophagus is often found with", ["a fistula with the trachea", "an imperforate anus by definition", "a missing ileum", "a second stomach"], "Malformations", "The airways grow from the foregut. If the two tubes do not separate well, a fistula stays between them.", "Which tube grows out of the foregut?"),
  pick("dw-a-range", "Along the tube, the cells of Cajal are found", ["from the distal oesophagus to the internal anal sphincter", "only in the stomach", "only in the colon", "from the mouth to the stomach"], "Cells of Cajal", "They are found wherever smooth muscle has to follow a rhythm.", "Almost the whole smooth muscle tube."),
];
const steps = (items: [string, string][]) => items.map(([label, structureId]) => ({ label, structureId }));

export const digestiveWall: Lesson = {
  id: "digestive-wall", title: "Generalities on the digestive tube", short: "The digestive wall", eyebrow: "4 questions in the last exam", structures, side: WALL, slide: "slides/wall", module: "histology",
  scenes: { wall: WALL, lining: [0.22, 0.3, 1], squamous: [0.22, 0.3, 1], nerves: FLAT, outside: [0.12, 0.5, 1], embryo: SIDE, body: [0, 0.05, 1] },
  home: ["epithelium", "lamina-propria", "submucosa", "circular-muscle", "longitudinal-muscle", "serosa"],
  sections: [
    { title: "One tube, many glands", ids: ["tongue", "salivary-glands", "pharynx", "oesophagus", "stomach", "upper-duodenum", "lower-duodenum", "jejunum", "ileum", "right-colon", "transverse-right", "transverse-left", "left-colon", "rectum", "liver", "gallbladder", "pancreas"], summary: "A mouth, a tube, and glands beside it", detail: "The digestive system has three parts: the oral cavity, the digestive tube and the glands beside it. The glands are the salivary glands, the liver with the gallbladder, and the pancreas. The tube digests food, takes in what is useful and pushes out the rest. It also protects the body, because food brings microbes." },
    { title: "The gut of the embryo", ids: ["stomodeum", "pharyngeal-membrane", "pharyngeal-gut", "caudal-foregut", "respiratory-bud", "liver-bud", "pancreas-bud", "midgut", "vitelline-duct", "yolk-sac", "hindgut", "allantois", "cloaca", "cloacal-membrane"], summary: "A closed tube of endoderm, in week 4", detail: "In the fourth week the embryo folds. The roof of the yolk sac is caught inside and becomes the primitive gut. It is closed at both ends, by the pharyngeal membrane and the cloacal membrane. The pharyngeal membrane disappears at day 27 and the mouth opens. The lower end opens much later, at weeks 9 to 10. By then the cloaca has been divided: a urogenital sinus in front, the rectum behind.", missing: "Seen from the left side. Drawn by BAMS and simplified." },
    { title: "Who gives what", ids: ["pharynx", "oesophagus", "stomach", "upper-duodenum", "liver", "gallbladder", "pancreas", "lower-duodenum", "jejunum", "ileum", "right-colon", "transverse-right", "transverse-left", "left-colon", "rectum"], summary: "Orange foregut, green midgut, blue hindgut", detail: "The foregut gives the oesophagus, the stomach, the proximal duodenum, the liver, the gallbladder and the pancreas. It also gives the airways. The midgut gives the rest of the small intestine and most of the colon. The hindgut gives the end of the colon and the rectum.", exam: "The jejunum and the ileum come from the midgut. The liver and the pancreas come from the foregut.", missing: "The borders are approximate. Your course only says \"most of the colon\" for the midgut. Anatomy books put the border at the last third of the transverse colon." },
    { title: "When a step fails", ids: ["oesophagus", "stomach", "upper-duodenum", "gallbladder", "jejunum", "ileum", "left-colon", "rectum"], summary: "Closed, narrow, or joined to a neighbour", detail: "An atresia is a tube that is closed. A stenosis is a tube that is too narrow. A fistula is a passage that should not be there. Foregut: atresia of the oesophagus, often with a fistula to the trachea, stenosis of the pylorus, atresia of the duodenum or of the bile ducts. Midgut: atresia or stenosis of the small intestine, so the newborn has an obstruction. Hindgut: no anal opening, atresia of the rectum, or a fistula between the rectum and the peritoneum or the genital tract." },
    { title: "Three origins in one wall", ids: ["epithelium", "crypts", "lamina-propria", "submucosa", "circular-muscle", "longitudinal-muscle", "serosa", "meissner-plexus", "auerbach-plexus"], summary: "Endoderm, mesoderm, neural crest", detail: "The endoderm gives the lining epithelium and the glands of the mucosa. It also gives the epithelial cells of the liver, the pancreas and the gallbladder. The mesoderm gives the connective tissue, the muscles and the serosa. The neural crest gives the two nerve nets: Meissner's plexus and Auerbach's plexus.", exam: "Endoderm makes epithelium, also in the liver and the pancreas. It never makes muscle." },
    { title: "The five layers", ids: ["epithelium", "lamina-propria", "crypts", "lymph-follicle", "mm-inner", "mm-outer", "submucosa", "submucosal-artery", "submucosal-vein", "lymph-vessel", "meissner-plexus", "circular-muscle", "auerbach-plexus", "longitudinal-muscle", "serosa"], summary: "The same plan from the oesophagus to the rectum", detail: "From the lumen outwards: the mucosa, the muscularis mucosae, the submucosa, the muscularis externa, and the serosa or adventitia. Each coat here stops a little earlier than the one inside it, so you can see them all. Press Slide to see the same layers under the microscope.", missing: "Drawn by BAMS. The thin layers are made thicker, to be seen. Another reference may count four layers: it puts the muscularis mucosae inside the mucosa." },
    { title: "The mucosa, close up", ids: ["columnar-cells", "brush-border", "goblet-cells", "goblet-mucus", "lymphocyte", "basement-membrane", "loose-tissue", "blood-capillary", "lymph-capillary", "plasma-cells", "mast-cells", "nerve-fibres"], summary: "One layer of cells on a loose tissue", detail: "The epithelium has one single layer of columnar cells, except in the oesophagus. Under it, the lamina propria is a loose connective tissue. It holds blood capillaries, lymph capillaries, nerve fibres and free cells: plasma cells, mast cells, a few granulocytes and many lymphocytes. Lymphocytes also slip between the epithelial cells, or gather in follicles." },
    { title: "The oesophagus is different", ids: ["surface-cells", "middle-cells", "basal-cells", "squamous-membrane", "squamous-tissue", "squamous-vessels"], summary: "Many layers, not keratinised", detail: "Food is still rough when it goes down the oesophagus, so the lining is thick: a stratified squamous epithelium. The basal cells divide, the middle cells move up, the surface cells are flat and fall off. The surface cells keep their nucleus. This is how you know that the epithelium is not keratinised, unlike the skin." },
    { title: "Muscularis mucosae", ids: ["mm-circular-cells", "mm-longitudinal-cells", "loose-tissue", "columnar-cells", "goblet-cells"], summary: "A thin muscle for the mucosa alone", detail: "It has two thin layers of smooth muscle: an inner circular one and an outer one, usually longitudinal. It moves the mucosa by itself. This helps the contact with food and helps the glands to empty.", exam: "Do not mix it up with the muscularis externa, which is thick and pushes the food." },
    { title: "Submucosa", ids: ["submucosa", "submucosal-artery", "submucosal-vein", "lymph-vessel", "meissner-plexus"], summary: "Dense tissue, large vessels, Meissner's plexus", detail: "It is denser than the lamina propria. The larger arteries, veins and lymph vessels branch here before they go to the other layers. It has free cells too. Meissner's plexus is its nerve net: it looks after secretion and blood flow." },
    { title: "Muscularis externa", ids: ["circular-muscle", "auerbach-plexus", "longitudinal-muscle"], summary: "Circular inside, longitudinal outside", detail: "The inner circular muscle makes the tube narrower. The outer longitudinal muscle makes it shorter. Together they mix the food and push it. Auerbach's plexus lies between the two and gives the orders.", exam: "Inner circular, outer longitudinal. The exam likes to swap them." },
    { title: "Serosa or adventitia", ids: ["mesothelium", "serosa-tissue", "adventitia-tissue", "fat-cells", "o-muscle", "o-artery", "o-vein", "o-nerve"], summary: "One slides, the other holds", detail: "Left: the serosa. It is the visceral peritoneum, with a mesothelium on top. It is smooth and shiny, and lets the gut slide. Right: the adventitia. It is a connective tissue with no mesothelium. It is rough and holds the organ to its neighbours. You find it on the oesophagus, the rectum and the anal canal." },
    { title: "The cells of Cajal", ids: ["icc-myenteric", "icc-muscle", "gap-junctions", "nerve-endings", "neurons", "ganglion", "glial-cells", "c-circular", "c-longitudinal", "c-bed"], summary: "The pacemakers of the gut", detail: "The interstitial cells of Cajal start the slow waves, the basic rhythm of the gut. They are not neurons: they come from the mesenchyme. They are long or star-shaped and make a net. Gap junctions join them to each other and to the muscle cells. Nerve endings come very close to them. You find them from the distal oesophagus to the internal anal sphincter: around Auerbach's plexus, inside the muscle, at the edge of the submucosa (mostly in the colon) and under the serosa.", exam: "You cannot tell them apart with ordinary staining. The marker is c-kit, also called CD117.", missing: "Only the cells around the plexus and inside the muscle are drawn. They have been coloured to be seen." },
    { title: "The second brain", ids: ["neurons", "glial-cells", "ganglion", "nerve-endings", "icc-myenteric", "c-circular", "c-longitudinal"], summary: "A nervous system inside the wall", detail: "Meissner's plexus and Auerbach's plexus make the enteric nervous system. It can work by itself. It also talks with the brain in both directions, mostly along the vagus nerve. They share messengers such as serotonin. This is the gut-brain axis." },
    { title: "Mucus and microbes", ids: ["goblet-mucus", "goblet-cells", "brush-border", "lymphocyte", "plasma-cells", "columnar-cells"], summary: "Good neighbours, kept at a distance", detail: "The gut is home to a very large number of microbes: the microbiota. They help digestion and train the defences. The mucus made by the goblet cells keeps them away from the epithelium. Under it, lymphocytes and plasma cells keep watch. When the balance between the microbes is lost, it is called a dysbiosis." },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "Recognise the layers and the main words of the development.", Detailed: "The plexuses, the free cells, the covers and who comes from where.", Advanced: "The cells of Cajal, the three origins, the membranes and the malformations." },
  relations: [
    { prompt: "What lies between the circular and the longitudinal muscle?", options: ["Auerbach's plexus", "Meissner's plexus", "The lamina propria", "The mesothelium"], answer: 0, why: "Auerbach's plexus is between the two muscle layers. Meissner's plexus is in the submucosa." },
    { prompt: "What separates the mucosa from the submucosa?", options: ["The serosa", "The muscularis mucosae", "The circular muscle", "The brush border"], answer: 1, why: "The muscularis mucosae is the thin muscle under the lamina propria." },
    { prompt: "What is just under the epithelium?", options: ["The submucosa", "The mesothelium", "The lamina propria", "The longitudinal muscle"], answer: 2, why: "The basement membrane, then the lamina propria." },
    { prompt: "What is the last layer of the wall of the jejunum?", options: ["The adventitia", "The submucosa", "The muscularis mucosae", "The serosa"], answer: 3, why: "The jejunum is covered by peritoneum, so it has a serosa." },
  ],
  pathways: [
    { id: "layers", title: "Layers, from the lumen out", note: "Say each name before you press it.", steps: steps([["Lining epithelium", "epithelium"], ["Lamina propria", "lamina-propria"], ["Muscularis mucosae, inner", "mm-inner"], ["Muscularis mucosae, outer", "mm-outer"], ["Submucosa", "submucosa"], ["Inner circular muscle", "circular-muscle"], ["Auerbach's plexus", "auerbach-plexus"], ["Outer longitudinal muscle", "longitudinal-muscle"], ["Serosa", "serosa"]]) },
    { id: "gut", title: "Embryo, from top to bottom", note: "The primitive gut of week 4.", steps: steps([["Stomodeum", "stomodeum"], ["Pharyngeal membrane", "pharyngeal-membrane"], ["Pharyngeal gut", "pharyngeal-gut"], ["Caudal foregut", "caudal-foregut"], ["Midgut", "midgut"], ["Hindgut", "hindgut"], ["Cloaca", "cloaca"], ["Cloacal membrane", "cloacal-membrane"]]) },
    { id: "wave", title: "Wave, from Cajal to muscle", note: "How the slow wave reaches the muscle.", steps: steps([["Cells of Cajal of the plexus", "icc-myenteric"], ["Gap junctions", "gap-junctions"], ["Cells of Cajal inside the muscle", "icc-muscle"], ["Circular smooth muscle", "c-circular"]]) },
  ],
  teach: { prompt: "Draw the wall from the lumen outwards, and say what each layer is made of.", points: ["Mucosa: epithelium on a loose lamina propria.", "Muscularis mucosae: inner circular, outer longitudinal, both thin.", "Submucosa: dense, with the vessels and Meissner's plexus.", "Muscularis externa: inner circular, Auerbach's plexus, outer longitudinal.", "Serosa with a mesothelium, or adventitia without one."] },
  reviewKey: "digestive-wall-lesson",
};
