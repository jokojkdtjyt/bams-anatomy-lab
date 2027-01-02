import type { Question } from "../content";
import type { Lesson, LessonStructure } from "../types";
import { name, part, pick } from "./make";

// Written from "Generalities on the digestive tube", Histology and Embryology, Algiers.
// Only what gains from being turned is here: organs and embryo. The wall, the cells and the slide are hover pictures in the written lesson of BAMS.
// The embryo is drawn by BAMS (tools/make_wall.py). The organs come from Z-Anatomy.
// The exam questions themselves stay in BAMS.

type View = [number, number, number];
const FORE = "#e39a4c", MID = "#5aa78c", HIND = "#5b86c4";
const SIDE: View = [1, 0.12, 0.24];
/** Parts of one scene. */
const inScene = (scene: string, group: string, list: [id: string, label: string, color: string, description: string, more?: Partial<LessonStructure>][]): LessonStructure[] =>
  list.map(([id, label, color, description, more]) => part(id, label, group, color, description, { scene, ...more }));

const structures: LessonStructure[] = [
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
  ...inScene("embryo", "Primitive gut", [
    ["pharyngeal-gut", "Pharyngeal gut", "#e8a33c", "The first part. It gives the pharynx."],
    ["caudal-foregut", "Caudal foregut", "#e07a5a", "From the pharyngeal gut to the start of the midgut."],
    ["midgut", "Midgut", MID, "The middle part. The vitelline duct opens in it."],
    ["hindgut", "Hindgut", HIND, "The last part. It opens into the cloaca."],
    ["cloaca", "Cloaca", "#7a63b5", "A common room for the gut and the urinary tract. It is divided later."],
  ]),
  ...inScene("embryo", "Around the primitive gut", [
    ["stomodeum", "Stomodeum", "#f3cdbd", "The future mouth: a hollow in the ectoderm.", { front: true }],
    ["pharyngeal-membrane", "Pharyngeal membrane", "#c9342f", "It closes the gut at the top. It disappears at day 27."],
    ["cloacal-membrane", "Cloacal membrane", "#b0303c", "It closes the gut at the bottom."],
    ["yolk-sac", "Yolk sac", "#f0d16a", "Its roof is the part that became the primitive gut."],
    ["vitelline-duct", "Vitelline duct", "#c9a13f", "It joins the midgut to the yolk sac."],
    ["allantois", "Allantois", "#b58fc9", "A small finger that also opens into the cloaca."],
    ["respiratory-bud", "Respiratory diverticulum", "#7fc4e0", "It leaves the foregut and gives the airways."],
    ["liver-bud", "Liver bud", "#a5523f", "It gives the liver, the gallbladder and the bile ducts."],
    ["pancreas-bud", "Pancreatic bud", "#e0b36a", "It gives the pancreas. Only the one behind is drawn here."],
  ]),
];

const basics: Question[] = [
  name("dw-b-midgut", "midgut", "Midgut", ["mid gut", "the midgut"], "The part where the vitelline duct opens", "It gives the small intestine, except the proximal duodenum, and most of the colon.", "Neither the first nor the last."),
  name("dw-b-hindgut", "hindgut", "Hindgut", ["hind gut", "the hindgut"], "The last part of the primitive gut", "It gives the end of the colon and the rectum. It opens into the cloaca.", "The one at the back."),
  name("dw-b-foregut", "caudal-foregut", "Caudal foregut", ["foregut", "the foregut"], "Between the pharyngeal gut and the midgut", "It gives the oesophagus, the stomach and the proximal duodenum, with the liver and the pancreas.", "The buds of the liver and the pancreas leave from it."),
  name("dw-b-yolk", "yolk-sac", "Yolk sac", ["the yolk sac", "vitelline sac"], "Joined to the midgut by a duct", "Its roof is caught inside the embryo and becomes the primitive gut.", "The largest ball here."),
  name("dw-b-stomach", "stomach", "Stomach", ["the stomach"], "An organ from the foregut", "Like the oesophagus, the proximal duodenum, the liver and the pancreas.", "It stores the meal."),
  name("dw-b-liver", "liver", "Liver", ["the liver"], "A gland beside the tube", "It grows as a bud of the foregut.", "The largest gland."),
  pick("dw-b-gut", "The primitive gut comes from", ["the endoderm", "the ectoderm", "the neural crest", "the chorion"], "Development", "It is made from the roof of the yolk sac when the embryo folds in the fourth week.", "The inner sheet."),
  pick("dw-b-week", "When does the primitive gut appear?", ["In the fourth week", "In the first week", "In the third month", "At birth"], "Development", "The embryo folds in the fourth week.", "About one month."),
  pick("dw-b-duct", "Which part of the gut is joined to the yolk sac?", ["The midgut", "The foregut", "The hindgut", "The cloaca"], "Development", "The vitelline duct opens in the midgut.", "The middle one."),
];
const detailed: Question[] = [
  name("dw-d-cloaca", "cloaca", "Cloaca", ["the cloaca"], "Where the hindgut ends", "The allantois also opens into it. It is divided into a urogenital sinus in front and the rectum behind.", "A common room for two systems."),
  name("dw-d-vitelline", "vitelline-duct", "Vitelline duct", ["omphalomesenteric duct", "vitellin duct", "yolk stalk"], "Between the midgut and the yolk sac", "It shows which part is the midgut.", "Vitellus means yolk."),
  name("dw-d-stomodeum", "stomodeum", "Stomodeum", ["the stomodeum", "stomodaeum", "stomatodeum"], "The future mouth", "A hollow in the ectoderm, closed by the pharyngeal membrane until day 27.", "Stoma means mouth."),
  name("dw-d-pharyngeal", "pharyngeal-gut", "Pharyngeal gut", ["pharyngeal intestine", "the pharyngeal gut"], "The first part of the primitive gut", "It gives the pharynx.", "It has the name of what it becomes."),
  name("dw-d-rectum", "rectum", "Rectum", ["the rectum"], "From the hindgut and the back of the cloaca", "The front of the cloaca gives the urogenital sinus.", "The end of the bowel."),
  pick("dw-d-foregut", "Which of these comes from the foregut?", ["The pancreas", "The ileum", "The appendix", "The sigmoid colon"], "Development", "The foregut gives the oesophagus, the stomach, the proximal duodenum, the liver, the gallbladder and the pancreas.", "A gland near the stomach."),
  pick("dw-d-midgut", "Which of these comes from the midgut?", ["The ileum", "The stomach", "The gallbladder", "The rectum"], "Development", "The midgut gives the distal duodenum, the jejunum, the ileum and most of the colon.", "A part of the small intestine."),
  pick("dw-d-sinus", "Once the cloaca is divided, what lies behind?", ["The rectum", "The urogenital sinus", "The allantois", "The yolk sac"], "Development", "The urogenital sinus is in front, the rectum behind.", "Think of the adult pelvis."),
];
const advanced: Question[] = [
  name("dw-a-pharyngeal", "pharyngeal-membrane", "Pharyngeal membrane", ["oropharyngeal membrane", "buccopharyngeal membrane"], "At the bottom of the stomodeum", "It disappears at day 27, and the mouth opens into the pharynx.", "It closes the upper end."),
  name("dw-a-cloacal", "cloacal-membrane", "Cloacal membrane", ["the cloacal membrane"], "At the lower end", "It closes the cloaca. The lower end opens at weeks 9 to 10.", "It has the name of the room it closes."),
  name("dw-a-allantois", "allantois", "Allantois", ["the allantois"], "It opens into the cloaca with the hindgut", "It leaves the front of the cloaca.", "A thin finger of endoderm."),
  name("dw-a-lung", "respiratory-bud", "Respiratory diverticulum", ["lung bud", "respiratory bud", "lung buds", "tracheobronchial diverticulum"], "It leaves the foregut", "It gives the airways. If it does not separate well, a fistula stays with the oesophagus.", "It will carry air."),
  name("dw-a-pancreas", "pancreas-bud", "Pancreatic bud", ["pancreas bud", "dorsal pancreatic bud", "dorsal pancreas"], "Behind the foregut", "Only the bud behind is drawn here. A smaller one grows in front, near the liver.", "A gland that ends behind the stomach."),
  name("dw-a-upper", "upper-duodenum", "Proximal duodenum", ["upper duodenum", "proximal part of the duodenum", "first part of the duodenum", "duodenum"], "The only part of the small intestine that comes from the foregut", "The rest of the small intestine comes from the midgut.", "It starts after the pylorus."),
  pick("dw-a-open", "Which end of the gut opens first?", ["The upper end, at day 27", "The lower end, at day 27", "Both on the same day", "The upper end, at week 10"], "Development", "The pharyngeal membrane disappears at day 27. The lower end opens at weeks 9 to 10.", "The mouth is early."),
  pick("dw-a-hind", "A newborn has no anal opening. Which part did not develop well?", ["The hindgut and the cloaca", "The foregut", "The midgut", "The stomodeum"], "Malformations", "The end of the hindgut opens at weeks 9 to 10, once the cloaca is divided.", "The last part of the gut."),
  pick("dw-a-atresia", "An atresia of the oesophagus is often found with", ["a fistula with the trachea", "an imperforate anus by definition", "a missing ileum", "a second stomach"], "Malformations", "The airways grow from the foregut. If the two tubes do not separate well, a fistula stays between them.", "Which tube grows out of the foregut?"),
];
const steps = (items: [string, string][]) => items.map(([label, structureId]) => ({ label, structureId }));

export const digestiveWall: Lesson = {
  id: "digestive-wall", title: "Generalities on the digestive tube", short: "Embryo and organs of the gut", eyebrow: "4 questions in the last exam", structures, side: [0, 0.05, 1], module: "histology",
  scenes: { body: [0, 0.05, 1], embryo: SIDE },
  home: ["oesophagus", "stomach", "liver", "pancreas", "jejunum", "ileum", "right-colon", "left-colon", "rectum"],
  sections: [
    { title: "One tube, many glands", ids: ["tongue", "salivary-glands", "pharynx", "oesophagus", "stomach", "upper-duodenum", "lower-duodenum", "jejunum", "ileum", "right-colon", "transverse-right", "transverse-left", "left-colon", "rectum", "liver", "gallbladder", "pancreas"], summary: "A mouth, a tube, and glands beside it", detail: "The digestive system has three parts: the oral cavity, the digestive tube and the glands beside it. The glands are the salivary glands, the liver with the gallbladder, and the pancreas. The tube digests food, takes in what is useful and pushes out the rest. It also protects the body, because food brings microbes." },
    { title: "The gut of the embryo", ids: ["stomodeum", "pharyngeal-membrane", "pharyngeal-gut", "caudal-foregut", "respiratory-bud", "liver-bud", "pancreas-bud", "midgut", "vitelline-duct", "yolk-sac", "hindgut", "allantois", "cloaca", "cloacal-membrane"], summary: "A closed tube of endoderm, in week 4", detail: "In the fourth week the embryo folds. The roof of the yolk sac is caught inside and becomes the primitive gut. It is closed at both ends, by the pharyngeal membrane and the cloacal membrane. The pharyngeal membrane disappears at day 27 and the mouth opens. The lower end opens much later, at weeks 9 to 10. By then the cloaca has been divided: a urogenital sinus in front, the rectum behind.", missing: "Seen from the left side. Drawn by BAMS and simplified." },
    { title: "Who gives what", ids: ["pharynx", "oesophagus", "stomach", "upper-duodenum", "liver", "gallbladder", "pancreas", "lower-duodenum", "jejunum", "ileum", "right-colon", "transverse-right", "transverse-left", "left-colon", "rectum"], summary: "Orange foregut, green midgut, blue hindgut", detail: "The foregut gives the oesophagus, the stomach, the proximal duodenum, the liver, the gallbladder and the pancreas. It also gives the airways. The midgut gives the rest of the small intestine and most of the colon. The hindgut gives the end of the colon and the rectum.", exam: "The jejunum and the ileum come from the midgut. The liver and the pancreas come from the foregut.", missing: "The borders are approximate. Your course only says \"most of the colon\" for the midgut. Anatomy books put the border at the last third of the transverse colon." },
    { title: "When a step fails", ids: ["oesophagus", "stomach", "upper-duodenum", "gallbladder", "jejunum", "ileum", "left-colon", "rectum"], summary: "Closed, narrow, or joined to a neighbour", detail: "An atresia is a tube that is closed. A stenosis is a tube that is too narrow. A fistula is a passage that should not be there. Foregut: atresia of the oesophagus, often with a fistula to the trachea, stenosis of the pylorus, atresia of the duodenum or of the bile ducts. Midgut: atresia or stenosis of the small intestine, so the newborn has an obstruction. Hindgut: no anal opening, atresia of the rectum, or a fistula between the rectum and the peritoneum or the genital tract." },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "Foregut, midgut, hindgut, and the yolk sac.", Detailed: "The ends of the gut, and who comes from where.", Advanced: "The membranes, the buds and the malformations." },
  relations: [
    { prompt: "What lies between the foregut and the hindgut?", options: ["The midgut", "The cloaca", "The stomodeum", "The allantois"], answer: 0, why: "The midgut is where the vitelline duct opens." },
    { prompt: "What closes the bottom of the stomodeum?", options: ["The cloacal membrane", "The pharyngeal membrane", "The yolk sac", "The liver bud"], answer: 1, why: "It disappears at day 27." },
    { prompt: "What opens into the cloaca with the hindgut?", options: ["The liver bud", "The vitelline duct", "The allantois", "The respiratory diverticulum"], answer: 2, why: "The cloaca is a common room for the gut and the urinary tract." },
    { prompt: "Where does the respiratory diverticulum leave from?", options: ["The midgut", "The hindgut", "The cloaca", "The foregut"], answer: 3, why: "This is why a fistula can join the oesophagus and the trachea." },
  ],
  pathways: [
    { id: "gut", title: "Embryo, from top to bottom", note: "The primitive gut of week 4.", steps: steps([["Stomodeum", "stomodeum"], ["Pharyngeal membrane", "pharyngeal-membrane"], ["Pharyngeal gut", "pharyngeal-gut"], ["Caudal foregut", "caudal-foregut"], ["Midgut", "midgut"], ["Hindgut", "hindgut"], ["Cloaca", "cloaca"], ["Cloacal membrane", "cloacal-membrane"]]) },
    { id: "adult", title: "Adult, one organ from each part", note: "Orange, green, blue.", steps: steps([["Pharynx, from the pharyngeal gut", "pharynx"], ["Stomach, from the foregut", "stomach"], ["Proximal duodenum, still the foregut", "upper-duodenum"], ["Jejunum, from the midgut", "jejunum"], ["Left colon, from the hindgut", "left-colon"], ["Rectum, from the hindgut", "rectum"]]) },
  ],
  teach: { prompt: "Explain how a flat embryo makes a gut, and what each part becomes.", points: ["Week 4: the roof of the yolk sac is caught inside.", "Foregut: oesophagus, stomach, proximal duodenum, liver, gallbladder, pancreas.", "Midgut: the rest of the small intestine and most of the colon.", "Hindgut: the end of the colon and the rectum.", "Top opens at day 27, bottom at weeks 9 to 10."] },
  reviewKey: "digestive-wall-lesson",
};
