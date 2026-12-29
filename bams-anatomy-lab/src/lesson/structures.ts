export type LessonStructure = {
  id: string;
  label: string;
  aliases: string[];
  group: string;
  description: string;
  /** Natural colour, following the usual atlas code: red arteries, blue veins, pink bowel. */
  color: string;
  /** Lies in front of the deep structures, so it turns see-through when one of them is studied. */
  front?: boolean;
};

const ARTERY = "#c9342f";
const VEIN = "#3f6fb5";
const COLON = "#c98a72";
const TAENIA = "#e3bfa6";

export const LESSON7_STRUCTURES: LessonStructure[] = [
  { id: "jejunum", label: "Jejunum", aliases: ["Jejunum"], group: "Jejuno-ileum", description: "Proximal part of the jejuno-ileum, following the duodenojejunal angle.", color: "#e39a8b", front: true },
  { id: "duodenum", label: "Duodenum", aliases: ["Duodenum"], group: "Neighbouring structures", description: "The fixed first part of the small intestine, ending at the duodenojejunal angle.", color: "#d98a5f" },
  { id: "pancreas", label: "Pancreas", aliases: ["Pancreas"], group: "Mesenteric root relations", description: "The root of the mesentery crosses the region of the uncinate process.", color: "#e0b36a" },
  { id: "greater-omentum", label: "Greater omentum", aliases: ["Greater omentum"], group: "Peritoneal relations", description: "An anterior relation of the jejuno-ileum.", color: "#ecd28c", front: true },
  { id: "transverse-colon", label: "Transverse colon", aliases: ["Transverse colon"], group: "Peritoneal relations", description: "Superior relation of the jejuno-ileum, with its mesocolon.", color: COLON, front: true },
  { id: "ascending-colon", label: "Ascending colon", aliases: ["Ascending colon"], group: "Peritoneal relations", description: "Right-sided relation of the jejuno-ileum.", color: COLON, front: true },
  { id: "descending-colon", label: "Descending colon", aliases: ["Descending colon"], group: "Peritoneal relations", description: "Left-sided relation of the jejuno-ileum.", color: COLON, front: true },
  { id: "sigmoid-colon", label: "Sigmoid colon", aliases: ["Sigmoid colon"], group: "Peritoneal relations", description: "Inferior relation, with the pelvic organs.", color: COLON, front: true },
  { id: "ileum", label: "Ileum", aliases: ["Ileum"], group: "Jejuno-ileum", description: "Distal part of the small intestine, joining the caecum at the ileocecal junction.", color: "#dc8d92", front: true },
  { id: "appendix", label: "Appendix", aliases: ["Appendix"], group: "Neighbouring structures", description: "Narrow diverticulum arising from the caecum.", color: "#c98a72" },
  { id: "rectum", label: "Rectum", aliases: ["Rectum"], group: "Peritoneal relations", description: "Terminal pelvic part of the large intestine.", color: "#b9755f" },
  { id: "mesocolic-taenia", label: "Mesocolic taenia", aliases: ["Mesocolic taenia"], group: "Large intestine", description: "One of the longitudinal muscle bands of the colon.", color: TAENIA, front: true },
  { id: "omental-taenia", label: "Omental taenia", aliases: ["Omental taenia"], group: "Large intestine", description: "Longitudinal muscle band associated with the omental attachment.", color: TAENIA, front: true },
  { id: "free-taenia", label: "Free taenia", aliases: ["Free taenia"], group: "Large intestine", description: "Free longitudinal muscle band of the colon.", color: TAENIA, front: true },
  { id: "aorta", label: "Abdominal aorta", aliases: ["Abdominal aorta"], group: "Posterior relations", description: "A major retroperitoneal structure posterior to the jejuno-ileum.", color: ARTERY },
  { id: "ivc", label: "Inferior vena cava", aliases: ["Inferior vena cava (abdominal part)", "Inferior vena cava"], group: "Mesenteric root relations", description: "Crossed by the root of the mesentery, posterior to the duodenum.", color: VEIN },
  { id: "right-ureter", label: "Right ureter", aliases: ["Ureter.r", "Right ureter"], group: "Mesenteric root relations", description: "One of the retroperitoneal structures crossed by the mesenteric root.", color: "#d8b13a" },
  { id: "sma", label: "Superior mesenteric artery", aliases: ["Superior mesenteric artery"], group: "Vascularisation", description: "Main arterial supply of the jejuno-ileum; its intestinal branches form arcades.", color: ARTERY },
  { id: "smv", label: "Superior mesenteric vein", aliases: ["Superior mesenteric vein"], group: "Vascularisation", description: "Venous drainage follows the arterial arrangement toward the portal system.", color: VEIN },
  { id: "portal-vein", label: "Hepatic portal vein", aliases: ["Hepatic portal vein"], group: "Vascularisation", description: "Receives venous blood from the mesenteric drainage.", color: "#5a58a8" },
  { id: "ileal-branch", label: "Ileal branch of ileocolic artery", aliases: ["Ileal branch of ileocolic artery"], group: "Vascularisation", description: "A terminal ileal arterial branch represented in the source model.", color: ARTERY },
  { id: "right-gonadal-artery", label: "Right testicular artery", aliases: ["Right testicular artery.r", "Right testicular artery"], group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal artery.", color: ARTERY },
  { id: "right-gonadal-vein", label: "Right testicular vein", aliases: ["Right testicular vein"], group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal vein.", color: VEIN },
];

export const STRUCTURE = new Map(LESSON7_STRUCTURES.map((item) => [item.id, item]));
