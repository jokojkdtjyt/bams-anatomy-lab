import type { Lesson, LessonStructure } from "../types";

/**
 * Names in the texts of the living lessons (physiology).
 * marks: parts of the 3D model that are only named in the texts. Their pieces are in ../models.json.
 * zones: places in a flat picture that have no part of their own, as boxes [x, y, width, height] in the units of the drawing.
 * words: other names, as in words.ts. "name | other name": "id id". {Words in braces} are the context.
 */
export type Zone = { label: string; view: string; boxes: [number, number, number, number][] };
type Mark = [id: string, label: string, color: string, description: string];
type Living = { marks: Mark[]; zones: Record<string, Zone>; words: Record<string, string> };

export const LIVING: Record<string, Living> = {
  "digestive-principles": {
    marks: [
      ["pharynx", "Pharynx", "#d98a80", "The common road of food and air."],
      ["los", "Lower oesophageal sphincter", "#b1493f", "The gate between the oesophagus and the stomach."],
      ["fundus", "Fundus", "#e8b39f", "The dome of the stomach. It relaxes to make room for the meal."],
      ["antrum", "Antrum", "#d27a62", "The last part of the stomach before the pylorus."],
      ["pylorus", "Pylorus", "#b1493f", "The gate between the stomach and the duodenum."],
      ["jejunum", "Jejunum", "#e39a8c", "The first part of the small intestine after the duodenum."],
      ["ileum", "Ileum", "#b5738f", "The last part of the small intestine."],
      ["ileocaecal", "Ileocaecal valve", "#c23a4a", "The gate between the ileum and the colon."],
      ["appendix", "Appendix", "#c77f6a", "Rich in lymphoid tissue."],
      ["distal-colon", "Distal colon", "#cf8f62", "The descending and the sigmoid colon."],
      ["anal-canal", "Anal canal", "#c9786a", "The end of the tube, with its two sphincters."],
    ],
    zones: {
      "cns": { label: "Central nervous system", view: "wall", boxes: [[628, 148, 120, 124]] },
      "lumen": { label: "Lumen", view: "wall", boxes: [[16, 140, 548, 66]] },
      "blood": { label: "Blood", view: "post", boxes: [[16, 292, 240, 78]] },
      "enterocytes": { label: "Enterocytes", view: "guard", boxes: [[182, 250, 576, 92]] },
      "crypt": { label: "Crypt", view: "guard", boxes: [[30, 256, 148, 252]] },
      "microbes": { label: "Pathogens", view: "guard", boxes: [[40, 194, 700, 40]] },
    },
    words: {
      "small intestine | intestine": "duodenum small-intestine", "jejunum": "jejunum", "ileum": "ileum", "pharynx": "pharynx",
      "muscularis | two muscle layers | {between the} muscles": "circular longitudinal", "circular layer": "circular", "longitudinal layer": "longitudinal",
      "auerbach": "auerbach", "meissner": "meissner", "plexus | plexuses | enteric nervous system | enteric system": "auerbach meissner",
      "epithelium | epithelial cell | epithelial cells | lamina propria": "mucosa",
      "cajal cells | cajal cell | pacemaker": "cajal", "spikes | spike | spike potential": "spikes", "contractions": "contraction",
      "muscle | its muscle | muscle cell | smooth muscle": "muscle-cell", "syncytium": "muscle-cell nexus",
      "sympathetic | sympathetic nerves": "sympathetic", "parasympathetic | nanc fibres | nanc | vagus | vagal": "vagus",
      "lower oesophageal sphincter": "los", "sphincters | doors": "los pylorus ileocaecal", "proximal stomach | fundus": "fundus", "antrum": "antrum",
      "cns | brain": "cns", "extrinsic nerves | nerves that come to the gut | extrinsic nerve": "extrinsic", "neuron | neurons": "neurocrine",
      "endocrine": "endocrine", "paracrine": "paracrine", "neurocrine": "neurocrine", "blood": "blood", "ecl cell": "paracrine",
      "b lymphocyte | b lymphocytes | lymphoid tissue | peyer's patches | lymphoid nodules | lymphoid cell": "peyer", "crypts | crypt": "crypt", "enterocytes | enterocyte": "enterocytes",
      "appendix": "appendix", "distal colon": "distal-colon", "microbes | microbe | pathogens": "microbes", "flora | bacteria": "flora", "iga": "iga",
      "lumen": "lumen", "anal canal": "anal-canal", "pylorus": "pylorus", "bile": "gallbladder", "pancreatic juice": "pancreas", "saliva | salivary amylase": "salivary-glands",
      "blood flow | blood vessels": "", "action potentials": "spikes", "submucosal plexus": "meissner", "myenteric plexus": "auerbach",
    },
  },
  "gastric-physiology": {
    marks: [
      ["cardia", "Cardia", "#b1493f", "Where the oesophagus opens into the stomach."],
      ["small-intestine", "Jejunum and ileum", "#dd8579", "Vitamin B12 is absorbed at the end of the ileum, with the intrinsic factor of the stomach."],
      ["pancreas", "Pancreas", "#e5b567", "It does most of the digestion of fat."],
      ["sympathetic", "Sympathetic trunk", "#c9a227", "It slows emptying."],
    ],
    zones: {
      "mucus-layer": { label: "Layer of mucus", view: "wall", boxes: [[8, 142, 764, 32]] },
      "inside": { label: "Inside the stomach", view: "wall", boxes: [[8, 38, 764, 100]] },
    },
    words: {
      "stomach": "fundus upper-body lower-body antrum pylorus", "proximal stomach | reservoir": "fundus upper-body", "distal stomach | pump": "lower-body antrum",
      "antral waves | antral peristalsis | antral": "antrum", "cardia": "cardia",
      "{hits a shut} door": "pylorus", "vagus | vagal | cholinergic stimulation | parasympathetic": "vagus",
      "sympathetic | sympathetic system | sympathetic nerves": "sympathetic", "ileum | intestine | small intestine": "small-intestine", "pancreas": "pancreas",
      "barrier | mucus": "mucus-layer",
      "parietal cells": "parietal-cell", "chief cells": "chief-cell",
    },
  },
  "bucco-oesophageal": {
    marks: [
      ["motor-cortex", "Primary motor cortex", "#d9b99a", "In the frontal lobe. It starts chewing, adjusts the force and can stop it."],
      ["frontal-lobe", "Frontal lobe", "#e2c7ae", "The front part of the brain. The motor cortex is at its back."],
      ["buccinator", "Buccinator", "#c9665a", "The muscle of the cheek. Its nerve is the facial nerve (VII)."],
      ["digastric", "Digastric", "#c9665a", "Its anterior belly lowers the mandible when the food resists."],
      ["mylohyoid", "Mylohyoid", "#b9554b", "The floor of the mouth. It helps to lower the mandible."],
      ["geniohyoid", "Geniohyoid", "#d57a6b", "Above the mylohyoid. It helps to lower the mandible."],
      ["jaw-disc", "Disc of the jaw joint", "#8fb8c9", "Between the mandible and the temporal bone. It slides with the jaw."],
      ["teeth", "Teeth", "#f2ead6", "Receptors around them feel the pressure of the bite."],
      ["gums", "Gums", "#dd8f8f", "They hold pressure receptors."],
      ["facial-nerve", "Facial nerve (VII)", "#e0b01f", "It moves the lips and the buccinator, and commands the submandibular and sublingual glands."],
      ["glossopharyngeal", "Glossopharyngeal nerve (IX)", "#e0b01f", "It commands the parotid gland."],
      ["sympathetic", "Sympathetic trunk", "#c9a227", "It gives little saliva, and viscous."],
      ["choanae", "Posterior nares", "#7fb0c9", "The way from the pharynx to the nose. The soft palate closes it."],
      ["nasal-cavity", "Nasal cavity", "#d9a6a0", "Food must not go up there."],
    ],
    zones: {
      "acinus": { label: "Acini", view: "duct", boxes: [[66, 146, 302, 212], [18, 318, 212, 166], [290, 516, 196, 162]] },
      "duct": { label: "Duct", view: "duct", boxes: [[456, 358, 296, 220]] },
      "vessels": { label: "Vessels", view: "duct", boxes: [[424, 236, 148, 104]] },
    },
    words: {
      "jaw | jaws | lower jaw | mandible": "mandible", "upper jaw": "maxilla", "mouth": "tongue lips maxilla mandible",
      "pterygoids | two pterygoids": "medial-pterygoid lateral-pterygoid", "medial pterygoids": "medial-pterygoid", "{Gliding:} lateral": "lateral-pterygoid", "elevators | muscles of mastication": "masseter temporalis medial-pterygoid",
      "digastric": "digastric", "mylohyoid": "mylohyoid", "geniohyoid": "geniohyoid", "buccinator | cheeks | cheek": "buccinator", "disc | disc of the joint": "jaw-disc", "depressors": "depressors",
      "primary motor cortex | motor cortex | cortex": "motor-cortex", "frontal lobe": "frontal-lobe", "pattern generator | central pattern generator": "pons",
      "brain stem | brainstem": "pons medulla", "gums": "gums", "teeth": "teeth", "trigeminal | trigeminal (V)": "trigeminal",
      "facial nerve | {sublingual (} VII": "facial-nerve", "{parotid (} IX": "glossopharyngeal",
      "superior nucleus": "pons", "inferior nucleus | breathing centre": "medulla",
      "posterior nares": "choanae", "nose": "nasal-cavity", "glottis": "larynx", "palate": "soft-palate",
      "upper sphincter | cricopharyngeus": "uos", "lower sphincter": "los", "sphincters": "uos los", "oesophagus | tube": "upper-oesophagus lower-oesophagus los",
      "upper third": "upper-oesophagus", "lower two thirds": "lower-oesophagus", "vagus | nanc fibres": "vagus", "vagus nerve": "vagus", "airway | wrong way": "larynx trachea", "throat": "pharynx",
      "parasympathetic | parasympathetic system": "facial-nerve glossopharyngeal", "sympathetic | sympathetic system | sympathetic nerves": "sympathetic", "duct": "duct", "acinus | acini": "acinus", "vessels": "vessels", "salivary glands | salivary gland": "parotid submandibular sublingual",
      "submandibular": "submandibular", "sublingual": "sublingual", "parotid": "parotid", "zymogen cells": "zymogen-cell", "mucous cells": "mucous-cell",
    },
  },
  "bilio-pancreatic": {
    marks: [
      ["papilla", "Ampulla of Vater", "#b1493f", "The two ducts meet here and open into the duodenum, on the major papilla."],
      ["jejunum", "Jejunum", "#e39a8c", "Not the place where bile salts are taken back."],
      ["colon", "Colon", "#d9a066", "The bile salts that are not taken back leave with the stools."],
      ["vagus", "Vagus nerve", "#e3bf45", "It contracts the gallbladder, relaxes the sphincter and helps the pancreas."],
      ["sympathetic", "Sympathetic trunk", "#c9a227", "It narrows the vessels of the pancreas and slows its juice."],
    ],
    zones: {
      "acinus": { label: "Acinus", view: "gland", boxes: [[20, 146, 288, 320]] },
      "ducts": { label: "Ducts", view: "gland", boxes: [[236, 290, 354, 222]] },
      "vessel": { label: "Blood vessel", view: "gland", boxes: [[336, 188, 102, 104]] },
      "wall": { label: "Wall of the duodenum", view: "gland", boxes: [[636, 146, 122, 384]] },
      "asleep": { label: "Proenzymes, asleep", view: "cascade", boxes: [[34, 172, 200, 170]] },
    },
    words: {
      "ampulla of vater": "papilla", "gate | sphincter": "sphincter", "terminal ileum | ileum": "terminal-ileum", "jejunum": "jejunum", "intestine": "duodenum small-intestine",
      "duodenal wall": "wall", "ducts": "ducts", "main duct": "pancreatic-duct", "gland | exocrine part": "pancreas", "pancreatic juice": "pancreatic-duct",
      "vagus | vagal reflexes | vagus nerve": "vagus", "sympathetic | sympathetic nerves": "sympathetic", "vessels": "vessel", "lipase": "lipase",
      "trypsinogen": "trypsin", "chymotrypsinogen": "chymotrypsin", "carboxypeptidases": "carboxypeptidase", "procarboxypeptidase": "carboxypeptidase", "procolipase": "colipase", "prophospholipase a2 | phospholipases": "phospholipase", "amylase": "amylase",
      "proenzymes | dotted boxes": "asleep", "bag": "gallbladder", "portal circulation": "portal-vein", "stools": "colon",
      "drops | drop | droplet | big drops | drop of fat": "fat-drop", "ampulla": "papilla", "acinus": "acinus", "gallbladder": "gallbladder",
      "{two} halves of the liver": "liver", "s cells": "s-cell", "wall": "",
    },
  },
  "intestinal-absorption": {
    marks: [
      ["colon", "Colon", "#d9a066", "What the small intestine does not take goes on to the colon."],
      ["thoracic-duct", "Thoracic duct", "#d8c24a", "The lymph of the intestine goes up this way to the blood of the neck."],
    ],
    zones: {
      "lumen": { label: "Lumen", view: "cell", boxes: [[16, 140, 168, 402]] },
      "enterocyte": { label: "Enterocyte", view: "cell", boxes: [[226, 172, 334, 338]] },
      "brush-border": { label: "Brush border", view: "cell", boxes: [[188, 172, 48, 338]] },
      "blood": { label: "Blood", view: "cell", boxes: [[590, 250, 172, 178]] },
      "edge": { label: "Brush border", view: "sugar", boxes: [[640, 140, 124, 402]] },
      "disaccharidases": { label: "Disaccharidases", view: "sugar", boxes: [[590, 180, 84, 320]] },
    },
    words: {
      "villi | villus": "epithelium",
      "small intestine | intestine | gut": "duodenum jejunum ileum", "colon": "colon", "lymph": "lymphatic thoracic-duct", "blood capillaries | portal blood": "capillary", "blood | blood side": "blood",
      "{planted in the} brush border | {} brush border {:}": "edge", "brush border": "brush-border", "lumen": "lumen", "enterocyte": "enterocyte", "saccharase": "saccharase", "disaccharidases": "disaccharidases",
      "pump": "sodium-pump", "{the} cell | {pass the} wall": "enterocyte", "{The} membrane": "brush-border", "pancreatic": "pancreas", "bile salts": "bile-duct", "{Two ways through a} wall": "enterocyte",
      "short fatty acids {: blood}": "capillary", "chylomicrons": "chylomicron", "stomach": "stomach",
    },
  },
  "intestinal-phase": {
    marks: [
      ["pylorus", "Pylorus", "#b1493f", "The gate of the stomach. Chyme needs 3 to 5 hours from here to the ileocaecal valve."],
      ["jejunum", "Jejunum", "#e39a8c", "Segmentation at 10 to 11 a minute."],
      ["ileum", "Ileum", "#b5738f", "Segmentation falls to 9 a minute at its end. Most L cells are here and in the colon."],
      ["haustra", "Grooves between the haustra", "#8a4b2f", "The rings of the colon form here. The pockets between them are the haustra."],
      ["pancreas", "Pancreas", "#e5b567", "Its islets hold the beta and the alpha cells."],
      ["vagus", "Vagus nerve", "#e3bf45", "Parasympathetic. It stimulates motility and secretion."],
      ["sympathetic", "Sympathetic trunk", "#c9a227", "It inhibits motility and secretion."],
      ["anal-canal", "Anal canal", "#b85a4c", "Its pressure stays above the pressure of the rectum: this is continence."],
      // These are in the 3D rectum (tools/make_rectum.py).
      ["canal", "Anal canal", "#dd8d84", "About 4 cm. Closed at rest. Its lining is folded into columns at the top."],
      ["rectal-lining", "Lining of the rectum", "#eda08f", "Its transverse folds stay when the rectum fills."],
      ["puborectalis", "Puborectalis", "#a83a3a", "A sling of the levator ani behind the junction. It keeps the rectum bent, and lets go on the toilet."],
      ["pectinate-line", "Pectinate line", "#f7f1e4", "The edge of the anal valves, at the foot of the columns."],
      ["fat", "Ischio-anal fat", "#efcf7f", "It gives the canal room to open."],
      ["skin", "Skin around the anus", "#d9a88c", "Folded when the canal is closed."],
    ],
    zones: {
      "crypt": { label: "Crypt", view: "crypt", boxes: [[26, 384, 502, 122]] },
      "islet": { label: "Islet of the pancreas", view: "glp", boxes: [[368, 146, 250, 238]] },
      "blood": { label: "Blood", view: "glp", boxes: [[214, 140, 96, 402]] },
      "lumen": { label: "Lumen", view: "wave", boxes: [[24, 196, 732, 132]] },
    },
    words: {
      "small intestine": "duodenum small-intestine terminal-ileum", "jejunum": "jejunum", "ileum": "ileum terminal-ileum", "pylorus": "pylorus",
      "colon": "caecum ascending-colon transverse-colon descending-colon sigmoid-colon", "proximal colon": "caecum ascending-colon", "distal colon": "descending-colon sigmoid-colon",
      "gut": "duodenum small-intestine terminal-ileum", "vagus | parasympathetic": "vagus", "sympathetic | sympathetic nerves": "sympathetic",
      "ileocaecal junction | ileocaecal sphincter | sphincter | door | valve": "ileocaecal", "haustra | haustral contractions": "haustra",
      "internal sphincter | {} internal {relaxes}": "internal-sphincter", "external sphincter | {} external {contracts}": "external-sphincter",
      "sphincters | two sphincters | both sphincters": "internal-sphincter external-sphincter", "striated muscles": "external-sphincter levator-ani", "smooth muscle": "internal-sphincter", "pelvic floor": "levator-ani",
      "crypts | crypt | crypt cell": "crypt", "villi": "villus", "cftr": "cftr", "pancreas": "islet pancreas", "{glands, in the} duodenum": "duodenum", "anal canal": "canal anal-canal", "{top of the} canal": "canal",
      "receptors": "contact-receptors", "muscle": "circular", "{which} muscle": "", "puborectalis": "puborectalis", "pectinate line": "pectinate-line", "striated muscle": "external-sphincter", "proximal {: with}": "caecum ascending-colon", "distal {: exchanged}": "descending-colon sigmoid-colon", "muscle layers": "circular longitudinal", "plexus": "plexus", "lumen": "lumen", "l cells": "l-cell", "k cells": "k-cell",
      "pacemaker": "pacemaker", "bacteria": "", "caecum": "caecum", "ileal brake": "ileum terminal-ileum", "wall of the rectum": "rectum", "blood": "blood",
    },
  },
};

export const zonesOf = (lesson: string) => LIVING[lesson]?.zones ?? {};

const book = new Map<string, Lesson>();
/** The lesson with the parts that only its texts name. They are never asked in the questions. */
export function named<T extends Lesson>(lesson: T): T {
  const known = book.get(lesson.id);
  if (known) return known as T;
  const word = { group: "Named in the text", word: true };
  const { marks = [], zones = {} } = LIVING[lesson.id] ?? {};
  const more: LessonStructure[] = [
    ...marks.map(([id, label, color, description]) => ({ id, label, color, description, ...word })),
    ...Object.entries(zones).map(([id, { label }]) => ({ id, label, color: "#1d9a6c", description: "", ...word })),
  ];
  const made = { ...lesson, structures: [...lesson.structures, ...more] };
  book.set(lesson.id, made);
  return made;
}
