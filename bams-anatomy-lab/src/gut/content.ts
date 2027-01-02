import type { Question } from "@/lesson/content";
import type { Lesson } from "@/lesson/types";
import { name, pick } from "@/lesson/lessons/make";
import type { Drive } from "./sim";
import { VILLUS } from "./villus";

// Written from "Intestinal digestion and absorption", Physiology Laboratory, Algiers, Prof. Kadim.
// The exam questions themselves stay in BAMS.

export type View = "map" | "villus" | "sugar" | "fat" | "cell";
export type Show = { view?: View; drive?: Partial<Drive>; focus?: string[] };
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Show; after: Show };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string; note?: string };
export type Goal = { id: string; title: string; hint: string; done: string; view: View };
export type GutLesson = Lesson & { chapters: Chapter[]; goals: Goal[]; viewFor: Record<string, View> };

const PLACE = "Places", DOOR = "Doors of the enterocyte", SUGAR = "Digestion of sugars", FATS = "Absorption of fat";

const basics: Question[] = [
  name("b-duo", "duodenum", "Duodenum", ["the duodenum"], "The mixing place", "Chyme, bile and pancreatic juice meet here.", "The first part."),
  name("b-jej", "jejunum", "Jejunum", ["the jejunum"], "The main place of absorption", "Sugars, lipids, peptides, water and electrolytes.", "The middle part."),
  name("b-ile", "ileum", "Ileum", ["the ileum"], "The specialist", "It takes vitamin B12.", "The last part."),
  name("b-portal", "portal-vein", "Portal vein", ["hepatic portal vein", "portal"], "The road of sugars and amino acids", "It brings them to the liver.", "It feeds the liver."),
  name("b-lymph", "lymphatic", "Lymph vessel", ["lymphatic", "lymph", "lacteal", "lymphatic vessel"], "The road of chylomicrons", "They reach the blood later, through the lymph.", "Not a blood vessel."),
  pick("b-monosacc", "Which sugar can be absorbed as it is?", ["Glucose", "Starch", "Sucrose", "Lactose"], "Sugars", "Only single sugars cross: glucose, galactose, fructose.", "One ring only."),
  pick("b-lactose", "Lactose is cut into…", ["glucose and galactose", "two glucose", "glucose and fructose", "galactose and fructose"], "Comes back often", "Sucrose gives glucose and fructose.", "Think of milk."),
  pick("b-starch", "Which sugar is cut inside the lumen, before the brush border?", ["Starch", "Lactose", "Sucrose", "Cellulose"], "Sugars", "Salivary and pancreatic amylase cut starch. The others wait for the brush border.", "Bread."),
  pick("b-vit", "Which vitamins need fat to be absorbed?", ["A, D, E and K", "B1 and B2", "B12 and C", "B6 and C"], "Vitamins", "They are fat-soluble, so they travel in the micelles.", "ADEK."),
  pick("b-water", "How is water absorbed?", ["By osmosis", "By its own pump", "By endocytosis", "It is not absorbed"], "Comes back often", "Sodium, sugars and amino acids enter first. Water follows.", "It follows the salts."),
  pick("b-iron", "Which form of iron leaves the cell towards the blood?", ["Fe²⁺", "Fe³⁺ in the stools", "Ferritin", "Haem"], "Iron", "Fe²⁺ leaves and is bound by serum apotransferrin.", "The ferrous form."),
];
const detailed: Question[] = [
  name("d-sglt", "sglt1", "SGLT1", ["sglt 1", "sglt"], "The door of glucose and galactose", "Sodium and glucose enter together.", "S is for sodium, G for glucose."),
  name("d-glut5", "glut5", "GLUT5", ["glut 5"], "The door of fructose", "Passive, on the brush border.", "A passive door with a number."),
  name("d-glut2", "glut2", "GLUT2", ["glut 2"], "The way out of the three sugars", "On the blood side, passive.", "On the other side of the cell."),
  name("d-pump", "sodium-pump", "Sodium pump", ["na/k pump", "na k pump", "sodium potassium pump", "na/k atpase"], "It keeps sodium low in the cell", "This difference pulls glucose in.", "It needs energy."),
  name("d-junction", "tight-junction", "Tight junction", ["tight junctions", "junction"], "Between two cells", "The paracellular road passes here.", "Not in the cell, beside it."),
  name("d-amylase", "amylase", "Amylase", ["pancreatic amylase"], "It cuts starch", "It gives maltose, maltotriose and limit dextrins.", "Saliva has one too."),
  name("d-lactase", "lactase", "Lactase", [], "It cuts milk sugar", "Lactose gives glucose and galactose.", "Milk."),
  name("d-sacc", "saccharase", "Saccharase-isomaltase", ["saccharase isomaltase", "saccharase", "sucrase", "sucrase isomaltase", "sucrase-isomaltase"], "It cuts table sugar", "It also cuts maltose and dextrins.", "Two names in one enzyme."),
  name("d-chylo", "chylomicron", "Chylomicron", ["chylomicrons"], "The parcel of fat", "Made only by the intestine, with apoprotein B48.", "It leaves by the lymph."),
  name("d-micelle", "micelle", "Micelle", ["micelles"], "It brings fat to the brush border", "3 to 5 nm in this course.", "Bile salts outside, fat inside."),
  pick("d-prot", "Where are most digested proteins absorbed?", ["In the jejunum, 60 %", "In the duodenum, 60 %", "In the ileum, 60 %", "In the colon"], "Proteins", "10 to 20 % in the duodenum, 60 % in the jejunum, the rest in the ileum.", "The main place of absorption."),
  pick("d-pept", "Di and tripeptides enter together with…", ["a proton, H⁺", "sodium", "chloride", "calcium"], "Proteins", "Amino acids use sodium. Small peptides use a proton.", "Acid."),
  pick("d-b48", "Which apoprotein is made by the intestine for chylomicrons?", ["B48", "B100", "A1", "E"], "Fat", "VLDL contain B100.", "The smaller number."),
];
const advanced: Question[] = [
  pick("a-ca", "Which sentence about calcium is true?", ["Active and saturable in the duodenum, with 1,25(OH)₂D₃", "Active all along the digestive tract", "Passive and saturable everywhere", "Passive in the duodenum, controlled by 1,25(OH)₂D₃"], "Comes back almost every year", "The passive way is not saturable, passes between the cells and exists everywhere.", "Active means controlled."),
  pick("a-ca2", "The passive absorption of calcium is…", ["paracellular and not saturable", "paracellular and saturable", "transcellular and not saturable", "only in the ileum"], "Comes back almost every year", "It exists all along the digestive tract.", "Between the cells, no limit."),
  pick("a-b6", "Which vitamin enters by facilitated diffusion, without sodium?", ["B6", "B1", "B2", "C"], "Comes back often", "B1, B2 and C need sodium. B12 needs intrinsic factor and endocytosis.", "Not B1, not B2."),
  pick("a-b12", "Vitamin B12 is absorbed…", ["in the ileum, by endocytosis, with intrinsic factor", "in the jejunum, with sodium", "in the duodenum, by diffusion", "in the stomach, with intrinsic factor"], "Comes back almost every year", "The exam likes to write jejunum.", "The specialist."),
  pick("a-glut5", "Which transporter carries fructose through the brush border?", ["GLUT5", "SGLT1", "GLUT2", "SGLT2"], "Comes back often", "GLUT2 is on the blood side.", "Five letters with the number."),
  pick("a-lumen", "Which one is never found in the lumen of the intestine?", ["Chylomicrons", "Micelles", "Monoglycerides", "Lysolecithins"], "Asked in the exam", "Chylomicrons are built inside the enterocyte.", "Where is it built?"),
  pick("a-digly", "Which lipid must be cut again before it can enter?", ["Diglycerides", "Monoglycerides", "Free cholesterol", "Lysolecithins"], "Comes back often", "Monoglycerides, fatty acids, free cholesterol and lysolecithins diffuse through the membrane.", "Two fatty acids left."),
  pick("a-na", "How does sodium enter the enterocyte?", ["Passive diffusion, neutral transport and cotransport", "Only with glucose", "Only between the cells", "By endocytosis"], "Asked in the exam", "Three transcellular ways.", "More than one."),
  pick("a-vldl", "VLDL made in the enterocyte leave by…", ["the portal blood", "the lymph", "the lumen", "the bile"], "Fat", "Chylomicrons take the lymph. VLDL take the portal blood.", "Not like chylomicrons."),
  pick("a-short", "Short-chain fatty acids travel…", ["in the blood, bound to albumin", "in chylomicrons", "in the lymph, with B48", "in micelles to the liver"], "Fat", "They are not built into triglycerides again.", "The direct road."),
  pick("a-hco3", "Bicarbonate is absorbed in the jejunum thanks to…", ["the active secretion of H⁺", "intrinsic factor", "vitamin D", "SGLT1"], "Electrolytes", "Potassium is essentially passive.", "Acid meets base."),
  pick("a-fer", "In the enterocyte, iron is stored as…", ["ferritin", "transferrin", "haemoglobin", "apotransferrin"], "Iron", "Apoferritin plus iron gives ferritin. Transferrin carries it in blood.", "Apo- without iron."),
];

const send = (...cargo: Drive["cargo"]): Partial<Drive> => ({ cargo }), load = (...loads: Drive["loads"]): Partial<Drive> => ({ loads }), eat = (...sweet: Drive["sweet"]): Partial<Drive> => ({ sweet });
const map = (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view: "map", drive, focus }), cell = (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view: "cell", drive, focus }), sugar = (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view: "sugar", drive, focus }), fat = (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view: "fat", drive, focus });

export const gut: GutLesson = {
  id: "intestinal-absorption", title: "Intestinal digestion and absorption", short: "Intestinal absorption", eyebrow: "3 questions in the last exam",
  home: ["duodenum", "jejunum", "ileum"],
  viewFor: { sglt1: "cell", glut5: "cell", glut2: "cell", "amino-gate": "cell", "peptide-gate": "cell", "iron-gate": "cell", "b12-gate": "cell", "sodium-pump": "cell", "tight-junction": "cell", transferrin: "cell",
    amylase: "sugar", saccharase: "sugar", glucoamylase: "sugar", lactase: "sugar", micelle: "fat", "acyl-transferase": "fat", chylomicron: "fat", vldl: "fat", lymphatic: "fat", capillary: "fat", ...Object.fromEntries(VILLUS.map((item) => [item.id, "villus" as View])) },
  structures: [
    { id: "stomach", label: "Stomach", group: PLACE, color: "#dd9a86", description: "Sends the chyme, a little at a time." },
    { id: "duodenum", label: "Duodenum", group: PLACE, color: "#e2a077", description: "Chyme meets bile and pancreatic juice. Fast absorption, by osmosis." },
    { id: "jejunum", label: "Jejunum", group: PLACE, color: "#dd7f74", description: "The main place: sugars, lipids, peptides, water and electrolytes." },
    { id: "ileum", label: "Ileum", group: PLACE, color: "#a9719c", description: "The specific absorptions, such as vitamin B12." },
    { id: "pancreas", label: "Pancreas", group: PLACE, color: "#e2b87e", description: "Sends the enzymes." },
    { id: "bile-duct", label: "Bile duct", group: PLACE, color: "#93a53a", description: "Brings the bile salts." },
    { id: "liver", label: "Liver", group: PLACE, color: "#a5523f", description: "Receives what comes by the portal vein." },
    { id: "portal-vein", label: "Portal vein", group: PLACE, color: "#5a7fc0", description: "Sugars, amino acids and short fatty acids go to the liver by this road." },
    { id: "cisterna-chyli", label: "Cisterna chyli", group: PLACE, color: "#d9b83a", description: "The lymph of the intestine gathers here, with the chylomicrons." },
    { id: "sglt1", label: "SGLT1", group: DOOR, color: "#5f93cf", description: "Glucose or galactose enters together with sodium." },
    { id: "glut5", label: "GLUT5", group: DOOR, color: "#5fb27b", description: "Fructose enters alone. Passive." },
    { id: "glut2", label: "GLUT2", group: DOOR, color: "#7fa3b8", description: "The three sugars leave here towards the blood. Passive." },
    { id: "amino-gate", label: "Amino acid transporters", group: DOOR, color: "#b58bd0", description: "Some need sodium, some do not." },
    { id: "peptide-gate", label: "Peptide transporter", group: DOOR, color: "#c9a0dc", description: "Di and tripeptides enter with a proton." },
    { id: "iron-gate", label: "Iron transporter", group: DOOR, color: "#d08a6a", description: "Free iron enters by specific carriers." },
    { id: "b12-gate", label: "Endocytosis of vitamin B12", group: DOOR, color: "#e0528c", description: "Only in the ileum, and only with intrinsic factor." },
    { id: "sodium-pump", label: "Sodium pump", group: DOOR, color: "#c9453c", description: "Throws sodium out of the cell. This keeps the pull for glucose." },
    { id: "tight-junction", label: "Tight junction", group: DOOR, color: "#3a5f5a", description: "The paracellular road passes between two cells." },
    { id: "transferrin", label: "Transferrin", group: DOOR, color: "#c56b45", description: "Carries iron in the blood." },
    { id: "amylase", label: "Amylase", group: SUGAR, color: "#8f77bd", description: "Cuts starch in the lumen: maltose, maltotriose, limit dextrins." },
    { id: "saccharase", label: "Saccharase-isomaltase", group: SUGAR, color: "#d98a4a", description: "Cuts sucrose, maltose and dextrins." },
    { id: "glucoamylase", label: "Glucoamylase", group: SUGAR, color: "#6aa0c9", description: "Cuts small chains into glucose." },
    { id: "lactase", label: "Lactase", group: SUGAR, color: "#d9b23a", description: "Cuts lactose into glucose and galactose." },
    { id: "micelle", label: "Micelle", group: FATS, color: "#8aa52f", description: "Brings the products of fat to the brush border." },
    { id: "acyl-transferase", label: "Acyl transferases", group: FATS, color: "#7fa3b8", description: "Join fatty acids and monoglycerides into triglycerides again." },
    { id: "chylomicron", label: "Chylomicron", group: FATS, color: "#d08a2a", description: "Made only by the intestine, with apoprotein B48. Leaves by the lymph." },
    { id: "vldl", label: "VLDL", group: FATS, color: "#7a8fc0", description: "Leaves by the portal blood. The liver makes them too, with B100." },
    { id: "lymphatic", label: "Lymph vessel", group: FATS, color: "#e6d58a", description: "The road of chylomicrons." },
    { id: "capillary", label: "Portal capillary", group: FATS, color: "#e08f8f", description: "The road of sugars, amino acids, VLDL and short fatty acids." },
    ...VILLUS,
  ],
  sections: [],
  chapters: [
    { id: "place", title: "Three parts, three jobs", bets: [
      { id: "place-1", ask: "You eat rice with butter. Where does most of it cross the wall?", options: ["In the jejunum", "In the stomach", "In the ileum"], why: "The jejunum is the main place for sugars, lipids and peptides, and for water. Follow the blue and yellow grains.", before: map(), after: map(send("sugar", "fat"), "jejunum") },
      { id: "place-2", ask: "Vitamin B12 enters the jejunum. What does it do there?", options: ["Nothing, it passes", "It is absorbed with sodium", "It is destroyed"], why: "Only the ileum can take it. The exam writes jejunum almost every time.", before: map(), after: map(send("b12"), "ileum", "jejunum") },
      { id: "place-3", ask: "The stomach stops making intrinsic factor. What happens to B12?", options: ["It leaves with the stools", "The colon takes it", "The jejunum takes it"], why: "No intrinsic factor, no endocytosis. B12 reaches the end of the ileum and is lost.", before: map(send("b12")), after: map({ cargo: ["b12"], factor: false }, "ileum", "stomach") },
      { id: "place-4", ask: "Sugars and fats leave the jejunum. Do they take the same road?", options: ["No: sugars by the portal vein, fats by the lymph", "Yes, the portal vein", "Yes, the lymph"], why: "Chylomicrons are too big for the blood capillaries. They go up with the lymph.", before: map(), after: map(send("sugar", "fat"), "portal-vein", "cisterna-chyli") },
    ], keep: ["Duodenum: mixing, fast absorption by osmosis.", "Jejunum: the main place.", "Ileum: the specialist, vitamin B12.", "Portal vein for sugars and amino acids. Lymph for chylomicrons."], exam: "Vitamin B12 in the jejunum is always false.", note: "The border between jejunum and ileum is drawn for learning. In the body there is no line. The reason why chylomicrons take the lymph is general knowledge, not a sentence of the course." },
    { id: "wall", title: "Two ways through a wall", bets: [
      { id: "wall-1", ask: "A molecule wants to go from the lumen to the blood. How many roads exist?", options: ["Two: through the cell, or between the cells", "One: through the cell", "Three"], why: "Transcellular: through the cell. Paracellular: between two cells, through the tight junction.", before: cell(), after: cell(load("calcium"), "tight-junction") },
      { id: "wall-2", ask: "Glucose, amino acids and sodium enter. What does water do?", options: ["It follows them", "It goes the other way", "It waits for a pump"], why: "Osmosis. Look at the blue drops: they pass when the solutes pass.", before: cell(), after: cell(load("glucose", "amino")) },
      { id: "wall-3", ask: "More water leaves the blood than enters it. The net flow is…", options: ["negative: secretion", "positive: absorption", "zero"], why: "Net flow = inflow minus outflow. Positive means absorption, negative means the gut loses water: this is diarrhoea.", after: cell() },
      { id: "wall-4", ask: "Active transport is different from passive transport because…", options: ["it needs energy", "it is always between the cells", "it only moves water"], why: "Passive: simple diffusion, downhill. Active: energy, and it can be saturated.", after: cell(load("glucose"), "sodium-pump", "sglt1") },
    ], keep: ["Transcellular or paracellular.", "Passive or active.", "Net flow = in minus out.", "Water follows by osmosis."], note: "Diarrhoea is an example added here. The course only gives the formula." },
    { id: "sugar", title: "Scissors for sugars", bets: [
      { id: "sugar-1", ask: "A long chain of starch enters the duodenum. Who cuts it first?", options: ["Pancreatic amylase, in the lumen", "Lactase", "Saccharase-isomaltase"], why: "Amylase works in the lumen. It gives maltose, maltotriose and limit dextrins. Not yet glucose alone.", before: sugar({ sweet: ["starch"], amylase: false }), after: sugar(eat("starch"), "amylase") },
      { id: "sugar-2", ask: "These small pieces still cannot enter. Where are they finished?", options: ["On the brush border", "In the blood", "In the stomach"], why: "The disaccharidases are planted in the brush border. They free single sugars right next to the doors.", after: sugar(eat("starch"), "saccharase", "glucoamylase") },
      { id: "sugar-3", ask: "Table sugar is cut into…", options: ["glucose and fructose", "two glucose", "glucose and galactose"], why: "Saccharase cuts sucrose. Blue and green.", before: sugar(eat("sucrose")), after: sugar(eat("sucrose"), "saccharase") },
      { id: "sugar-4", ask: "An adult without lactase drinks milk. What happens?", options: ["Lactose stays in the lumen and keeps water", "Amylase cuts the lactose", "Lactose enters whole"], why: "Only lactase cuts lactose. What stays in the lumen keeps water by osmosis.", before: sugar(eat("lactose")), after: sugar({ sweet: ["lactose"], lactase: false }, "lactase") },
      { id: "sugar-5", ask: "Cellulose is also a chain of glucose. Why does it not feed you?", options: ["No enzyme of ours can cut it", "It is too small", "It is absorbed too fast"], why: "It is a dietary fibre. It goes on to the colon.", after: sugar(eat("fibre")) },
    ], keep: ["Lumen: only starch, by amylase.", "Brush border: saccharase-isomaltase, glucoamylase, lactase.", "Sucrose: glucose and fructose. Lactose: glucose and galactose.", "Only single sugars enter."], exam: "Disaccharidases are not in the lumen. Carboxylic ester hydrolase and hexokinase do not digest sugars.", note: "The effect of a missing lactase is a conclusion from osmosis, not a sentence of the course." },
    { id: "doors", title: "Three sugars, two doors", bets: [
      { id: "doors-1", ask: "Glucose arrives at SGLT1. What must come with it?", options: ["Sodium", "A proton", "Insulin"], why: "Sodium wants to enter. It pulls glucose with it.", before: cell(), after: cell(load("glucose"), "sglt1") },
      { id: "doors-2", ask: "The sodium pump stops. What happens to glucose?", options: ["It stays outside", "It enters faster", "It uses GLUT5"], why: "Without the pump, sodium fills the cell and no longer pulls. This is why the entry of glucose counts as active.", before: cell(load("glucose")), after: cell({ loads: ["glucose"], pump: false }, "sodium-pump", "sglt1") },
      { id: "doors-3", ask: "Does fructose stop too?", options: ["No, GLUT5 needs no sodium", "Yes, it uses the same door", "Yes, it needs a proton"], why: "Fructose has its own passive door.", before: cell({ loads: ["glucose", "fructose"], pump: false }), after: cell({ loads: ["glucose", "fructose"], pump: false }, "glut5") },
      { id: "doors-4", ask: "How do the three sugars leave the cell?", options: ["All by GLUT2", "Each by its own door", "By SGLT1, backwards"], why: "One passive exit on the blood side.", after: cell(load("glucose", "fructose"), "glut2") },
    ], keep: ["Glucose and galactose: SGLT1, with sodium.", "Fructose: GLUT5, passive.", "Exit: GLUT2, passive, for the three."], exam: "\"Fructose enters the blood by GLUT5\" is false: it enters the cell by GLUT5 and leaves it by GLUT2.", note: "The course does not name the sodium pump. It is the usual explanation of the pull." },
    { id: "fat", title: "The long road of fat", bets: [
      { id: "fat-1", ask: "There are no bile salts. What do you see at the brush border?", options: ["Fat stays outside", "Fat enters faster", "Nothing changes"], why: "Without micelles, fat cannot cross the watery layer.", before: fat(), after: fat({ micelles: false }) },
      { id: "fat-2", ask: "Fatty acids and monoglycerides touch the membrane. How do they enter?", options: ["They diffuse, helped by binding proteins", "By endocytosis of the micelle", "With sodium"], why: "The membrane is made of fat, so they slip through. FABP and the sterol transport protein help.", after: fat({}, "micelle") },
      { id: "fat-3", ask: "Inside the cell, what happens to the pieces?", options: ["They are joined again into triglycerides", "They are burnt", "They go out as they are"], why: "Acyl transferases build the triglyceride again. We cut it only to pass the wall.", before: fat({ rebuild: false }), after: fat({}, "acyl-transferase") },
      { id: "fat-4", ask: "The new fat is packed in a chylomicron. By which road does it leave?", options: ["The lymph", "The portal vein", "It goes back to the lumen"], why: "Chylomicrons carry apoprotein B48 and are made only by the intestine.", after: fat({}, "chylomicron", "lymphatic") },
      { id: "fat-5", ask: "A child cannot make apoprotein B48. Where does the fat stay?", options: ["In the enterocyte", "In the lumen", "In the liver"], why: "The fat is built, but the parcel cannot be closed. The cell fills with fat.", before: fat(), after: fat({ b48: false }, "chylomicron") },
      { id: "fat-6", ask: "Coconut and butter also hold short fatty acids. Their road?", options: ["Straight to the blood, on albumin", "Chylomicrons", "The lymph"], why: "They are small. No rebuilding, no parcel.", after: fat({ short: true }, "capillary") },
    ], keep: ["Enter by diffusion, as small pieces.", "Built again by acyl transferases.", "Chylomicrons: B48, only intestine, lymph.", "VLDL: portal blood, B100, liver too.", "Short fatty acids: blood, albumin."], exam: "Chylomicrons are never in the lumen. Diglycerides and whole triglycerides do not enter.", note: "The child without B48 is a conclusion added here, not a case from the course." },
    { id: "protein", title: "Proteins in pieces", bets: [
      { id: "protein-1", ask: "The protein of your meat is cut into amino acids and…", options: ["di and tripeptides", "monoglycerides", "disaccharides"], why: "Pancreatic endopeptidases and exopeptidases leave both. Both can enter.", before: cell(), after: cell(load("amino", "peptides"), "amino-gate", "peptide-gate") },
      { id: "protein-2", ask: "Small peptides enter with…", options: ["a proton", "sodium", "a vitamin"], why: "A cotransport coupled to H⁺. It carries a charge: it is electrogenic.", after: cell(load("peptides"), "peptide-gate") },
      { id: "protein-3", ask: "There is no sodium in the lumen. Do amino acids still enter?", options: ["A few, by facilitated diffusion", "All of them", "None"], why: "There are two systems: one needs sodium, the other does not.", before: cell(load("amino")), after: cell({ loads: ["amino"], sodium: false }, "amino-gate") },
      { id: "protein-4", ask: "How much of the digested protein is absorbed in the jejunum?", options: ["60 %", "10 to 20 %", "95 %"], why: "10 to 20 % in the duodenum, 60 % in the jejunum, the rest in the ileum.", after: map(send("amino"), "jejunum", "duodenum", "ileum") },
    ], keep: ["Products: amino acids, di and tripeptides.", "Amino acids: with or without sodium.", "Small peptides: with H⁺.", "Duodenum 10 to 20 %, jejunum 60 %, ileum the rest."] },
    { id: "salts", title: "Calcium, iron, vitamins", bets: [
      { id: "salts-1", ask: "A patient has no vitamin D. Can he still absorb calcium?", options: ["Yes, a little, between the cells", "No, not at all", "Yes, as well as before"], why: "The active way stops. The passive way does not need vitamin D and exists everywhere.", before: cell(load("calcium")), after: cell({ loads: ["calcium"], vitaminD: false }, "tight-junction") },
      { id: "salts-2", ask: "Where is the active way for calcium?", options: ["In the duodenum", "In the ileum", "Everywhere"], why: "Active, saturable, controlled by 1,25(OH)₂D₃: duodenum. Passive, not saturable: everywhere.", after: map(send("calcium"), "duodenum") },
      { id: "salts-3", ask: "Iron has entered the cell. In what form is it kept?", options: ["Ferritin", "Transferrin", "Haemoglobin"], why: "Apoferritin takes the iron and becomes ferritin. On the blood side, transferrin takes it away.", before: cell(), after: cell(load("iron"), "iron-gate", "transferrin") },
      { id: "salts-4", ask: "Vitamins C, B1 and B2 share one thing. Which?", options: ["They need sodium", "They need intrinsic factor", "They need fat"], why: "B6 is the exception: facilitated diffusion. B12: endocytosis with intrinsic factor.", after: cell({}, "sodium-pump") },
      { id: "salts-5", ask: "How does vitamin B12 pass through the membrane of the ileum?", options: ["The cell swallows it", "It diffuses", "It goes between the cells"], why: "Endocytosis: the membrane closes around it.", before: cell(), after: cell(load("b12"), "b12-gate") },
    ], keep: ["Calcium: active in the duodenum with vitamin D, passive everywhere.", "Iron: ferritin in the cell, transferrin in the blood.", "Vitamins C, B1, B2: sodium. B6: facilitated diffusion. B12: endocytosis, ileum.", "Potassium: passive. Bicarbonate: thanks to H⁺ secretion in the jejunum."], exam: "Calcium comes back almost every year. Look for the wrong pair: \"passive and controlled by vitamin D\", or \"active everywhere\"." },
  ],
  goals: [
    { id: "b12", title: "Bring B12 home", hint: "Send vitamin B12 and wait for the ileum", done: "Three grains reached the liver.", view: "map" },
    { id: "lymph", title: "The other road", hint: "Send something that avoids the portal vein", done: "Fat went up with the lymph.", view: "map" },
    { id: "milk", title: "Digest a glass of milk", hint: "Put milk sugar on the plate", done: "Glucose and galactose are free.", view: "sugar" },
    { id: "noLactase", title: "Milk that stays", hint: "Take away the right enzyme", done: "Lactose stays and keeps water.", view: "sugar" },
    { id: "locked", title: "Glucose at a locked door", hint: "Send glucose, then remove its pull", done: "No sodium pull, no glucose.", view: "cell" },
    { id: "parcel", title: "Post a parcel of fat", hint: "Let the cell do its whole job", done: "The chylomicrons are in the lymph.", view: "fat" },
    { id: "full", title: "A cell full of fat", hint: "Build the fat, but forbid the exit", done: "Without B48, the fat stays in the cell.", view: "fat" },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "Places, single sugars and the two roads.", Detailed: "The doors, the enzymes and the parcel of fat.", Advanced: "Calcium, vitamins and the traps of every year." },
  relations: [],
  pathways: [
    { id: "glucose", title: "The road of glucose", note: "From starch to the liver.", steps: [["Amylase", "amylase"], ["Saccharase-isomaltase", "saccharase"], ["SGLT1", "sglt1"], ["GLUT2", "glut2"], ["Portal vein", "portal-vein"], ["Liver", "liver"]].map(([label, structureId]) => ({ label, structureId })) },
    { id: "fat", title: "The road of fat", note: "From the micelle to the lymph.", steps: [["Micelle", "micelle"], ["Acyl transferases", "acyl-transferase"], ["Chylomicron", "chylomicron"], ["Lymph vessel", "lymphatic"], ["Cisterna chyli", "cisterna-chyli"]].map(([label, structureId]) => ({ label, structureId })) },
  ],
  teach: { prompt: "Tell the journey of a glass of milk with bread and butter, from the lumen to the blood.", points: ["Starch: amylase, then saccharase-isomaltase and glucoamylase. Lactose: lactase.", "Glucose and galactose by SGLT1 with sodium, fructose by GLUT5, exit by GLUT2.", "Fat: micelles, diffusion, triglycerides again, chylomicrons with B48, lymph.", "Proteins: amino acids, and small peptides with H⁺.", "Calcium in the duodenum with vitamin D, B12 in the ileum with intrinsic factor.", "Water follows by osmosis."] },
  reviewKey: "intestinal-absorption",
};

/** Up or down. */
export const ARROWS: { id: string; ask: string; way: string; other: string; why: string; hint: string; level: 1 | 2; before: Show; after: Show }[] = [
  { id: "p.water", ask: "Glucose and sodium are absorbed. The absorption of water…", way: "rises", other: "falls", why: "Water follows by osmosis.", hint: "It follows.", level: 1, before: cell(), after: cell(load("glucose")) },
  { id: "p.pump", ask: "The sodium pump stops. The entry of glucose…", way: "falls", other: "rises", why: "Nothing pulls glucose any more.", hint: "Who gives the pull?", level: 1, before: cell(load("glucose")), after: cell({ loads: ["glucose"], pump: false }) },
  { id: "p.lact", ask: "Lactase is missing. The water in the lumen after milk…", way: "rises", other: "falls", why: "Lactose stays and keeps water.", hint: "What stays, holds water.", level: 1, before: sugar(eat("lactose")), after: sugar({ sweet: ["lactose"], lactase: false }) },
  { id: "p.bile", ask: "No bile reaches the intestine. The absorption of vitamins A, D, E and K…", way: "falls", other: "rises", why: "They travel in the micelles.", hint: "Fat-soluble.", level: 1, before: fat(), after: fat({ micelles: false }) },
  { id: "p.if", ask: "Intrinsic factor is missing. The absorption of B12…", way: "falls", other: "rises", why: "No endocytosis in the ileum.", hint: "The key of the ileum.", level: 1, before: map(send("b12")), after: map({ cargo: ["b12"], factor: false }) },
  { id: "p.fatmeal", ask: "After a fatty meal, the chylomicrons in the lymph…", way: "rise", other: "fall", why: "This is their road.", hint: "The other road.", level: 1, before: fat({ micelles: false }), after: fat({}, "lymphatic") },
  { id: "p.vitd", ask: "Vitamin D rises. The active absorption of calcium in the duodenum…", way: "rises", other: "falls", why: "1,25(OH)₂D₃ controls it.", hint: "Sun and bones.", level: 2, before: cell({ loads: ["calcium"], vitaminD: false }), after: cell(load("calcium")) },
  { id: "p.fruc", ask: "There is no sodium in the lumen. The entry of fructose…", way: "does not change", other: "falls", why: "GLUT5 needs no sodium.", hint: "Its own door.", level: 2, before: cell(load("fructose")), after: cell({ loads: ["fructose"], sodium: false }) },
  { id: "p.amino", ask: "There is no sodium in the lumen. The entry of amino acids…", way: "falls", other: "rises", why: "Only the part without sodium is left.", hint: "Two systems.", level: 2, before: cell(load("amino")), after: cell({ loads: ["amino"], sodium: false }) },
  { id: "p.b48", ask: "B48 cannot be made. The fat inside the enterocyte…", way: "rises", other: "falls", why: "The parcels cannot leave.", hint: "No parcel, no exit.", level: 2, before: fat(), after: fat({ b48: false }) },
  { id: "p.acyl", ask: "The acyl transferases stop. The production of chylomicrons…", way: "falls", other: "rises", why: "No triglyceride, nothing to pack.", hint: "Nothing to put in the box.", level: 2, before: fat(), after: fat({ rebuild: false }) },
  { id: "p.ileum", ask: "The end of the ileum is removed. Vitamin B12 in the body…", way: "falls", other: "rises", why: "No other part can take it.", hint: "The specialist is gone.", level: 2, before: map(send("b12")), after: map({ cargo: ["b12"], factor: false }, "ileum") },
];
