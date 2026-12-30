import { ANATOMICAL_PATHWAYS, LEVEL_DESCRIPTIONS, RELATION_CHALLENGES, SECTIONS, SETS, TEACH_BACK_POINTS } from "../content";
import type { Lesson, LessonStructure } from "../types";

const ARTERY = "#c9342f";
const VEIN = "#3f6fb5";
const COLON = "#c98a72";
const TAENIA = "#e3bfa6";

const STRUCTURES: LessonStructure[] = [
  { id: "jejunum", label: "Jejuno-ileum", group: "Jejuno-ileum", description: "The loops of the small intestine, in their usual place.", color: "#e39a8b", front: true, swap: true, ct: 18 },
  { id: "duodenum", label: "Duodenum", group: "Neighbouring structures", description: "The fixed first part of the small intestine, ending at the duodenojejunal angle.", color: "#d98a5f", ct: 19 },
  { id: "pancreas", label: "Pancreas", group: "Mesenteric root relations", description: "The root of the mesentery crosses the region of the uncinate process.", color: "#e0b36a", ct: 7 },
  { id: "greater-omentum", label: "Greater omentum", group: "Peritoneal relations", description: "An anterior relation of the jejuno-ileum.", color: "#ecd28c", front: true, rest: 0.1 },
  { id: "transverse-colon", label: "Transverse colon", group: "Peritoneal relations", description: "Superior relation of the jejuno-ileum, with its mesocolon.", color: COLON, front: true, ct: 20 },
  { id: "ascending-colon", label: "Ascending colon", group: "Peritoneal relations", description: "Right-sided relation of the jejuno-ileum.", color: COLON, front: true, ct: 20 },
  { id: "descending-colon", label: "Descending colon", group: "Peritoneal relations", description: "Left-sided relation of the jejuno-ileum.", color: COLON, front: true, ct: 20 },
  { id: "sigmoid-colon", label: "Sigmoid colon", group: "Peritoneal relations", description: "Inferior relation, with the pelvic organs.", color: COLON, front: true, ct: 20 },
  { id: "rectum", label: "Rectum", group: "Neighbouring structures", description: "Follows the sigmoid colon at S3.", color: "#a5607f", rest: 0.5 },
  { id: "appendix", label: "Appendix", group: "Neighbouring structures", description: "Narrow diverticulum arising from the caecum.", color: "#c98a72" },
  { id: "mesocolic-taenia", label: "Mesocolic taenia", group: "Large intestine", description: "One of the longitudinal muscle bands of the colon.", color: TAENIA, front: true },
  { id: "omental-taenia", label: "Omental taenia", group: "Large intestine", description: "Longitudinal muscle band associated with the omental attachment.", color: TAENIA, front: true },
  { id: "free-taenia", label: "Free taenia", group: "Large intestine", description: "Free longitudinal muscle band of the colon.", color: TAENIA, front: true },
  { id: "aorta", label: "Abdominal aorta", group: "Posterior relations", description: "A major retroperitoneal structure posterior to the jejuno-ileum.", color: ARTERY },
  { id: "ivc", label: "Inferior vena cava", group: "Mesenteric root relations", description: "Crossed by the root of the mesentery, posterior to the duodenum.", color: VEIN },
  { id: "right-ureter", label: "Right ureter", group: "Mesenteric root relations", description: "One of the retroperitoneal structures crossed by the mesenteric root.", color: "#d8b13a" },
  { id: "sma", label: "Superior mesenteric artery", group: "Vascularisation", description: "Main arterial supply of the jejuno-ileum; its intestinal branches form arcades.", color: ARTERY, swap: true },
  { id: "smv", label: "Superior mesenteric vein", group: "Vascularisation", description: "Venous drainage follows the arterial arrangement toward the portal system.", color: VEIN, swap: true },
  { id: "portal-vein", label: "Hepatic portal vein", group: "Vascularisation", description: "Receives venous blood from the mesenteric drainage.", color: "#5a58a8" },
  { id: "ileal-branch", label: "Ileal branch of ileocolic artery", group: "Vascularisation", description: "A terminal ileal arterial branch represented in the source model.", color: ARTERY, swap: true },
  { id: "right-gonadal-artery", label: "Right testicular artery", group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal artery.", color: ARTERY },
  { id: "right-gonadal-vein", label: "Right testicular vein", group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal vein.", color: VEIN },
  // Opened like a fan by BAMS (tools/make_mesentery.py). These replace the loops while one of them is studied.
  { id: "mesentery", label: "Mesentery", group: "Mesentery", description: "Double fold of peritoneum that ties the loops to the posterior wall. A window in the front layer shows the vessels between the two.", color: "#e9c46f", piece: true, side: [0.22, 0.05, 1] },
  { id: "mesentery-root", label: "Root of the mesentery", group: "Mesentery", description: "The fixed edge, from the duodenojejunal angle to the ileocaecal junction.", color: "#7a4a1c", piece: true, side: [-0.35, 0.1, 1] },
  { id: "fan-jejunum", label: "Jejunum", group: "Jejuno-ileum", description: "The proximal part, after the duodenojejunal angle.", color: "#d97b6c", piece: true },
  { id: "fan-ileum", label: "Ileum", group: "Jejuno-ileum", description: "The distal part, ending at the ileocaecal junction.", color: "#ecaa98", piece: true },
  { id: "fan-artery", label: "Intestinal branches", group: "Vessels in the mesentery", description: "They leave the left side of the superior mesenteric artery and run between the two layers.", color: ARTERY, piece: true },
  { id: "fan-arcades", label: "Arterial arcades", group: "Vessels in the mesentery", description: "Arches that join one intestinal branch to the next.", color: "#d8453d", piece: true },
  { id: "fan-straight", label: "Straight vessels", group: "Vessels in the mesentery", description: "They leave the last arcades and split into an anterior and a posterior branch on the loop.", color: "#e2665a", piece: true },
  { id: "fan-veins", label: "Mesenteric veins", group: "Vessels in the mesentery", description: "They follow the arteries to the superior mesenteric vein.", color: VEIN, piece: true },
  { id: "fan-nodes-wall", label: "Juxta-intestinal nodes", group: "Lymph nodes of the mesentery", description: "The first group, close to the bowel.", color: "#8fbf3a", piece: true },
  { id: "fan-nodes-mid", label: "Intermediate mesenteric nodes", group: "Lymph nodes of the mesentery", description: "The second group, along the arcades and the intestinal branches.", color: "#7fa552", piece: true },
  { id: "fan-nodes-root", label: "Central mesenteric nodes", group: "Lymph nodes of the mesentery", description: "The third group, along the trunk of the superior mesenteric artery.", color: "#4f7f3c", piece: true },
  { id: "fan-nerves", label: "Nerves of the mesentery", group: "Vessels in the mesentery", description: "From the superior mesenteric plexus, along the vessels.", color: "#e3c93f", piece: true },
  // Drawn by BAMS (tools/make_parts.py), or taken from the source files.
  { id: "aortic-nodes", label: "Pre-aortic and lateral aortic nodes", group: "Lymph", description: "On the front and the side of the aorta.", color: "#6f9a55" },
  { id: "cisterna-chyli", label: "Cisterna chyli", group: "Lymph", description: "The start of the thoracic duct, in front of L1 and L2, to the right of the aorta.", color: "#a5c26a", side: [-0.4, 0.1, -1] },
  { id: "coeliac-plexus", label: "Coeliac plexus", group: "Nerves", description: "Around the coeliac trunk, with its two ganglia.", color: "#e8c83a" },
  { id: "mesenteric-plexus", label: "Superior mesenteric plexus", group: "Nerves", description: "An extension of the coeliac plexus, around the superior mesenteric artery.", color: "#f0d85a" },
  { id: "liver", label: "Liver", group: "Liver", description: "The portal vein brings it the blood of the intestine.", color: "#a5523f", onDemand: true },
  { id: "splenic-vein", label: "Splenic vein", group: "Vascularisation", description: "Joins the superior mesenteric vein to form the portal vein.", color: "#4f86c6" },
  { id: "coeliac-trunk", label: "Coeliac trunk", group: "Vascularisation", description: "Leaves the aorta just above the superior mesenteric artery.", color: "#c9342f" },
];

/** What each topic points at in the 3D model, and what the model does not contain. */
const FOCUS: { ids: string[]; side?: [number, number, number]; missing?: string }[] = [
  { ids: ["fan-jejunum", "fan-ileum", "mesentery"], missing: "The bowel is shortened and spread out like a fan. The change of colour is only a guide: there is no real border." },
  { ids: ["jejunum", "duodenum"] },
  { ids: ["mesentery", "mesentery-root", "duodenum", "pancreas", "ivc", "right-ureter", "right-gonadal-artery", "right-gonadal-vein"], side: [-0.35, 0.1, 1], missing: "The mesentery is drawn by BAMS and opened like a fan. Its root bends over the organs, so it measures a little more than 15 cm here, and it passes just under the uncinate process." },
  { ids: ["greater-omentum", "transverse-colon", "ascending-colon", "descending-colon", "sigmoid-colon", "aorta", "ivc", "right-ureter"] },
  { ids: ["fan-artery", "fan-arcades", "fan-straight", "fan-veins", "mesentery", "portal-vein"], side: [0.22, 0.05, 1], missing: "As in the atlases: one or two rows of arcades and long straight vessels in the jejunum, three rows or more and short ones in the ileum." },
  { ids: ["fan-nodes-wall", "fan-nodes-mid", "fan-nodes-root", "aortic-nodes", "cisterna-chyli", "coeliac-plexus", "mesenteric-plexus", "fan-nerves", "mesentery"], side: [0.22, 0.05, 1], missing: "Drawn by BAMS and simplified: the nodes of the mesentery, the cisterna chyli, the plexuses and the nerves. Their exact places are only a guide." },
];

export const smallIntestine: Lesson = {
  id: "small-intestine",
  title: "Jejuno-ileum and mesentery",
  short: "Small intestine",
  eyebrow: "Digestive, lesson 7",
  structures: STRUCTURES,
  home: ["jejunum", "transverse-colon", "ascending-colon", "descending-colon", "sigmoid-colon"],
  sections: SECTIONS.map((section, index) => ({ ...section, ...FOCUS[index] })),
  sets: SETS,
  levels: LEVEL_DESCRIPTIONS,
  relations: RELATION_CHALLENGES,
  pathways: ANATOMICAL_PATHWAYS,
  teach: { prompt: "Explain the mesentery and its root in your own words. Include its attachments, direction and the structures it crosses.", points: TEACH_BACK_POINTS.slice(1, 4) },
  reviewKey: "jejunum-lesson",
};
