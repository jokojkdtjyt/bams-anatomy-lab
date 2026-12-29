import { ANATOMICAL_PATHWAYS, LEVEL_DESCRIPTIONS, RELATION_CHALLENGES, SECTIONS, SETS, TEACH_BACK_POINTS } from "../content";
import type { Lesson, LessonStructure } from "../types";

const ARTERY = "#c9342f";
const VEIN = "#3f6fb5";
const COLON = "#c98a72";
const TAENIA = "#e3bfa6";

const STRUCTURES: LessonStructure[] = [
  { id: "jejunum", label: "Jejunum", group: "Jejuno-ileum", description: "Proximal part of the jejuno-ileum, following the duodenojejunal angle.", color: "#e39a8b", front: true, ct: 18 },
  { id: "duodenum", label: "Duodenum", group: "Neighbouring structures", description: "The fixed first part of the small intestine, ending at the duodenojejunal angle.", color: "#d98a5f", ct: 19 },
  { id: "pancreas", label: "Pancreas", group: "Mesenteric root relations", description: "The root of the mesentery crosses the region of the uncinate process.", color: "#e0b36a", ct: 7 },
  { id: "greater-omentum", label: "Greater omentum", group: "Peritoneal relations", description: "An anterior relation of the jejuno-ileum.", color: "#ecd28c", front: true, rest: 0.1 },
  { id: "transverse-colon", label: "Transverse colon", group: "Peritoneal relations", description: "Superior relation of the jejuno-ileum, with its mesocolon.", color: COLON, front: true, ct: 20 },
  { id: "ascending-colon", label: "Ascending colon", group: "Peritoneal relations", description: "Right-sided relation of the jejuno-ileum.", color: COLON, front: true, ct: 20 },
  { id: "descending-colon", label: "Descending colon", group: "Peritoneal relations", description: "Left-sided relation of the jejuno-ileum.", color: COLON, front: true, ct: 20 },
  { id: "sigmoid-colon", label: "Sigmoid colon", group: "Peritoneal relations", description: "Inferior relation, with the pelvic organs.", color: COLON, front: true, ct: 20 },
  { id: "appendix", label: "Appendix", group: "Neighbouring structures", description: "Narrow diverticulum arising from the caecum.", color: "#c98a72" },
  { id: "mesocolic-taenia", label: "Mesocolic taenia", group: "Large intestine", description: "One of the longitudinal muscle bands of the colon.", color: TAENIA, front: true },
  { id: "omental-taenia", label: "Omental taenia", group: "Large intestine", description: "Longitudinal muscle band associated with the omental attachment.", color: TAENIA, front: true },
  { id: "free-taenia", label: "Free taenia", group: "Large intestine", description: "Free longitudinal muscle band of the colon.", color: TAENIA, front: true },
  { id: "aorta", label: "Abdominal aorta", group: "Posterior relations", description: "A major retroperitoneal structure posterior to the jejuno-ileum.", color: ARTERY },
  { id: "ivc", label: "Inferior vena cava", group: "Mesenteric root relations", description: "Crossed by the root of the mesentery, posterior to the duodenum.", color: VEIN },
  { id: "right-ureter", label: "Right ureter", group: "Mesenteric root relations", description: "One of the retroperitoneal structures crossed by the mesenteric root.", color: "#d8b13a" },
  { id: "sma", label: "Superior mesenteric artery", group: "Vascularisation", description: "Main arterial supply of the jejuno-ileum; its intestinal branches form arcades.", color: ARTERY },
  { id: "smv", label: "Superior mesenteric vein", group: "Vascularisation", description: "Venous drainage follows the arterial arrangement toward the portal system.", color: VEIN },
  { id: "portal-vein", label: "Hepatic portal vein", group: "Vascularisation", description: "Receives venous blood from the mesenteric drainage.", color: "#5a58a8" },
  { id: "ileal-branch", label: "Ileal branch of ileocolic artery", group: "Vascularisation", description: "A terminal ileal arterial branch represented in the source model.", color: ARTERY },
  { id: "right-gonadal-artery", label: "Right testicular artery", group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal artery.", color: ARTERY },
  { id: "right-gonadal-vein", label: "Right testicular vein", group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal vein.", color: VEIN },
];

/** What each topic points at in the 3D model, and what the model does not contain. */
const FOCUS: { ids: string[]; missing?: string }[] = [
  { ids: ["jejunum"], missing: "The model draws the small bowel as one piece, named jejunum. The ileum is not separate." },
  { ids: ["jejunum", "duodenum"] },
  { ids: ["duodenum", "pancreas", "ivc", "right-ureter", "right-gonadal-artery", "right-gonadal-vein"], missing: "Shown: the structures the root crosses. The mesentery itself is not in the model." },
  { ids: ["greater-omentum", "transverse-colon", "ascending-colon", "descending-colon", "sigmoid-colon", "aorta", "ivc", "right-ureter"] },
  { ids: ["sma", "smv", "portal-vein", "ileal-branch"], missing: "The arcades and vasa recta are not in the model." },
  { ids: [], missing: "Lymph nodes and nerves are not in the model." },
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
