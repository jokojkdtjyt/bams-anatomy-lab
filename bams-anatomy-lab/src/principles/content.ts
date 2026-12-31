import type { Question } from "@/lesson/content";
import type { Lesson } from "@/lesson/types";
import { name, pick } from "@/lesson/lessons/make";
import type { Drive } from "./sim";

// Written from "General principles of digestive physiology", Physiology Laboratory, Algiers, Prof. Graine.
// The exam questions themselves stay in BAMS.

export type View = "map" | "wall" | "rhythm" | "post" | "guard";
export type Show = { view?: View; drive?: Partial<Drive>; focus?: string[] };
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Show; after: Show };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string; note?: string };
export type Goal = { id: string; title: string; hint: string; done: string; view: View; drive?: Partial<Drive> };
export type PrinciplesLesson = Lesson & { chapters: Chapter[]; goals: Goal[]; viewFor: Record<string, View> };

const BODY = "The digestive system", WALL = "The wall", BEAT = "The rhythm", POST = "Messengers", GUARD = "Defence";

const basics: Question[] = [
  name("b-stomach", "stomach", "Stomach", ["the stomach"], "It stores and kneads", "Food and gastric juice become chyme here.", "A bag."),
  name("b-small", "small-intestine", "Jejunum and ileum", ["jejunum", "ileum", "small intestine", "small bowel"], "The main place of digestion and absorption", "With the duodenum, they form the small intestine.", "The longest part."),
  name("b-liver", "liver", "Liver", ["the liver"], "It makes bile", "Bile salts help to digest fat.", "The biggest gland."),
  name("b-gall", "gallbladder", "Gallbladder", ["gall bladder", "the gallbladder"], "It stores and concentrates bile", "Between meals. CCK makes it contract.", "A small green bag."),
  name("b-vagus", "vagus", "Vagus nerve", ["vagus", "x", "cranial nerve x", "nerve x", "vagus nerves"], "The parasympathetic nerve of the gut", "It carries long reflexes up and down.", "The wanderer."),
  name("b-mucosa", "mucosa", "Mucosa", ["the mucosa"], "The layer that touches the food", "Epithelium, lamina propria, muscularis mucosae, endocrine cells.", "The first layer."),
  pick("b-four", "Which list gives the four jobs of the gut?", ["Motility, secretion, digestion, absorption", "Motility, storage, filtration, absorption", "Secretion, respiration, digestion, excretion", "Digestion, circulation, secretion, storage"], "The big picture", "Move, pour, cut, let in.", "Move first."),
  pick("b-layers", "From the lumen outwards, the layers are…", ["mucosa, submucosa, muscularis, serosa", "serosa, muscularis, submucosa, mucosa", "submucosa, mucosa, serosa, muscularis", "mucosa, muscularis, submucosa, serosa"], "The wall", "The same four layers all along the tube.", "The mucosa touches the food."),
  pick("b-circ", "When the circular layer contracts, the tube…", ["gets narrower", "gets shorter", "gets longer", "does not change"], "Asked in the last exam", "The longitudinal layer makes it shorter.", "A ring that closes."),
  pick("b-abs", "Proteins are absorbed as…", ["amino acids, mostly", "whole proteins", "monoglycerides", "fatty acids"], "Digestion", "Small peptides enter too. Carbohydrates enter as single sugars, lipids as monoglycerides and fatty acids.", "The smallest pieces."),
  pick("b-pace", "Which cells are the pacemaker of the gut?", ["The interstitial cells of Cajal", "The goblet cells", "The Paneth cells", "The parietal cells"], "Comes back almost every year", "They make the slow waves.", "Named after a Spanish scientist."),
];
const detailed: Question[] = [
  name("d-sub", "submucosa", "Submucosa", ["the submucosa"], "Vessels and nerves of the wall", "Connective tissue under the mucosa.", "Under the first layer."),
  name("d-meis", "meissner", "Meissner's plexus", ["meissner", "submucosal plexus", "meissner plexus"], "It controls secretion and blood flow", "In the submucosa, near the glands.", "M, like submucosa."),
  name("d-auer", "auerbach", "Auerbach's plexus", ["auerbach", "myenteric plexus", "auerbach plexus", "myenteric"], "It controls motility", "Between the two muscle layers.", "Between the muscles."),
  name("d-cajal", "cajal", "Cells of Cajal", ["cajal cells", "cajal", "interstitial cells of cajal", "cajal cell"], "They do not contract, they give the beat", "Between the circular and the longitudinal layers.", "The pacemaker."),
  name("d-long", "longitudinal", "Longitudinal muscle", ["longitudinal layer", "longitudinal"], "It shortens the tube", "The outer muscle layer.", "Along the tube."),
  name("d-nexus", "nexus", "Nexus", ["gap junction", "gap junctions", "nexuses"], "Electricity passes from cell to cell here", "This makes the muscle a functional syncytium.", "A contact with low resistance."),
  name("d-thr", "threshold", "Threshold", ["the threshold"], "The line to cross", "Above it, spikes appear and the muscle contracts.", "A limit."),
  name("d-m", "m-cell", "M cell", ["m cells"], "It takes up antigens", "By endocytosis. It gives them to the dendritic cells.", "One letter."),
  name("d-plasma", "plasma-cell", "Plasma cells", ["plasma cell", "plasmocyte", "plasmocytes"], "They secrete IgA", "They come from activated B lymphocytes.", "Activated B cells."),
  name("d-paneth", "paneth", "Paneth cells", ["paneth cell", "paneth"], "They hold antibacterial substances", "At the base of the crypts.", "At the bottom."),
  pick("d-3", "Slow waves in the stomach: how many a minute?", ["3", "12", "6 to 9", "30"], "Numbers", "12 in the duodenum, 6 to 9 in the ileum.", "The slowest of the three."),
  pick("d-short", "A short reflex passes through…", ["the plexuses of the wall only", "the vagus and the brainstem", "the spinal cord only", "the blood"], "Reflexes", "The long reflex goes to the CNS and comes back.", "It stays at home."),
  pick("d-ghr", "Ghrelin is made mostly in…", ["the fundus of the stomach", "the ileum", "the pancreas", "the liver"], "Asked in the last exam", "In the oxyntic glands of the fundus.", "Where hunger starts."),
];
const advanced: Question[] = [
  pick("a-cut", "All extrinsic nerves are cut. The slow waves…", ["persist", "disappear", "become spikes", "stop in the stomach only"], "Comes back almost every year", "They come from the cells of Cajal, inside the wall.", "Who makes them?"),
  pick("a-oes", "Where are there no slow waves?", ["Oesophagus and proximal stomach", "Duodenum and jejunum", "Distal stomach", "Ileum"], "Comes back almost every year", "The muscle there is multi-unit: each fibre waits for its nerve.", "Multi-unit muscle."),
  pick("a-spike", "What makes the smooth muscle contract?", ["Spike potentials on top of the slow waves", "Any slow wave", "The contraction of the Cajal cells", "The end of the slow wave"], "Comes back often", "A slow wave prepares. A spike acts.", "The threshold must be crossed."),
  pick("a-striated", "Which one is striated muscle?", ["The external anal sphincter", "The lower oesophageal sphincter", "The antrum", "The internal anal sphincter"], "Course", "Also the upper oesophageal sphincter and the upper third of the oesophagus.", "You command it."),
  pick("a-nanc", "NANC fibres of the vagus…", ["relax, by NO and VIP", "contract, by acetylcholine", "relax, by noradrenaline", "belong to the sympathetic"], "Comes back often", "They act on the lower oesophageal sphincter and the proximal stomach.", "Neither adrenaline nor acetylcholine."),
  pick("a-para", "In general, the parasympathetic…", ["stimulates motility and relaxes sphincters", "inhibits motility and closes sphincters", "stimulates motility and closes sphincters", "has no effect on motility"], "Nerves", "The sympathetic does the opposite.", "Rest and digest."),
  pick("a-gastroc", "The gastrocolic reflex starts with…", ["the distension of the stomach", "the distension of the colon", "acid in the duodenum", "hunger"], "Reflexes", "Then the colon moves.", "Read the first half of the name."),
  pick("a-entero", "Acid chyme in the duodenum…", ["slows the stomach", "speeds up the stomach", "relaxes the upper oesophageal sphincter", "stops the pancreas"], "Reflexes", "Enterogastric reflex: movement and secretion fall.", "Please wait."),
  pick("a-hist", "Histamine from the ECL cells acts in a…", ["paracrine way", "endocrine way", "neurocrine way", "exocrine way"], "Messengers", "On its neighbours, the parietal cells.", "The cell next door."),
  pick("a-ghr", "Ghrelin…", ["stimulates appetite and growth hormone", "inhibits growth hormone", "increases fat catabolism", "empties the gallbladder"], "Asked in the last exam", "It also stimulates gastric secretion and motility, and decreases fat catabolism.", "The hormone of hunger."),
  pick("a-malt", "Which sentence about the lymphoid tissue of the gut is true?", ["The appendix belongs to it", "Antibacterial substances are in Peyer's patches", "It has 1 lymphoid cell for 100 enterocytes", "M cells secrete IgA"], "Asked in the last exam", "Paneth cells hold the antibacterial substances. The ratio is 1 for 6. Plasma cells secrete IgA.", "A small organ of the caecum."),
  pick("a-flora", "Where is the flora the most dense?", ["In the distal colon, 10¹² per gram", "In the duodenum", "In the stomach", "The same everywhere"], "Asked in the last exam", "It rises from the duodenum to the distal colon.", "At the end."),
];

const show = (view: View) => (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view, drive, focus });
const map = show("map"), wall = show("wall"), rhythm = show("rhythm"), post = show("post"), guard = show("guard");

export const principles: PrinciplesLesson = {
  id: "digestive-principles", title: "General principles of digestive physiology", short: "General principles", eyebrow: "3 questions in the last exam",
  home: ["tongue", "oesophagus", "stomach", "small-intestine", "colon", "rectum"],
  viewFor: { mucosa: "wall", "muscularis-mucosae": "wall", submucosa: "wall", meissner: "wall", circular: "wall", auerbach: "wall", cajal: "wall", longitudinal: "wall", serosa: "wall", extrinsic: "wall",
    "muscle-cell": "rhythm", nexus: "rhythm", threshold: "rhythm", "slow-wave": "rhythm", spikes: "rhythm", contraction: "rhythm", endocrine: "post", paracrine: "post", neurocrine: "post",
    flora: "guard", mucus: "guard", "tight-junction": "guard", "m-cell": "guard", peyer: "guard", dendritic: "guard", "plasma-cell": "guard", iga: "guard", paneth: "guard" },
  structures: [
    { id: "tongue", label: "Mouth", group: BODY, color: "#d9736a", description: "Chewing, saliva, swallowing. Salivary amylase starts to cut starch." },
    { id: "salivary-glands", label: "Salivary glands", group: BODY, color: "#e2b87e", description: "They pour saliva into the mouth." },
    { id: "oesophagus", label: "Oesophagus", group: BODY, color: "#d98f83", description: "Transport only. No chemical digestion." },
    { id: "stomach", label: "Stomach", group: BODY, color: "#dd9a86", description: "Fills, stores, kneads and empties at a rate that it controls. Makes acid, pepsinogen, mucus, intrinsic factor." },
    { id: "duodenum", label: "Duodenum", group: BODY, color: "#e2a077", description: "Bile and pancreatic juice arrive here." },
    { id: "small-intestine", label: "Jejunum and ileum", group: BODY, color: "#dd8579", description: "With the duodenum, the main place of digestion and absorption." },
    { id: "colon", label: "Colon", group: BODY, color: "#d6956a", description: "Absorbs water and salts, stores what is left. Home of the flora." },
    { id: "rectum", label: "Rectum", group: BODY, color: "#c9786a", description: "The way out." },
    { id: "liver", label: "Liver", group: BODY, color: "#a5523f", description: "Makes bile. Bile salts help the digestion of lipids." },
    { id: "gallbladder", label: "Gallbladder", group: BODY, color: "#7f9a35", description: "Stores and concentrates bile between meals." },
    { id: "pancreas", label: "Pancreas", group: BODY, color: "#e0a85a", description: "Enzymes for the three nutrients, and bicarbonate against the acid." },
    { id: "brainstem", label: "Brainstem", group: BODY, color: "#d9c39a", description: "The long reflexes of the vagus turn round here." },
    { id: "vagus", label: "Vagus nerve", group: BODY, color: "#e8c12e", description: "Parasympathetic. It moves the gut and relaxes the sphincters. It also holds NANC fibres." },
    { id: "sympathetic", label: "Sympathetic trunk", group: BODY, color: "#c79a4a", description: "The sympathetic inhibits motility and strengthens the sphincters." },
    { id: "mucosa", label: "Mucosa", group: WALL, color: "#dd7f74", description: "Epithelium, lamina propria, muscularis mucosae and endocrine cells. The epithelium is renewed every 2 to 5 days." },
    { id: "muscularis-mucosae", label: "Muscularis mucosae", group: WALL, color: "#b8554b", description: "A thin sheet of smooth muscle that belongs to the mucosa." },
    { id: "submucosa", label: "Submucosa", group: WALL, color: "#f1d0bd", description: "Connective tissue with blood vessels, lymph vessels and nerves." },
    { id: "meissner", label: "Meissner's plexus", group: WALL, color: "#e3bf45", description: "Submucosal plexus. Secretion and blood flow." },
    { id: "circular", label: "Circular muscle", group: WALL, color: "#cf6d61", description: "The inner layer. It makes the tube narrower." },
    { id: "auerbach", label: "Auerbach's plexus", group: WALL, color: "#e3bf45", description: "Myenteric plexus, between the two muscle layers. Motility." },
    { id: "cajal", label: "Cells of Cajal", group: WALL, color: "#5f8fd0", description: "The pacemaker. They look like muscle cells but do not contract." },
    { id: "longitudinal", label: "Longitudinal muscle", group: WALL, color: "#e0a08c", description: "The outer layer. It makes the tube shorter." },
    { id: "serosa", label: "Serosa", group: WALL, color: "#cbdcd6", description: "Connective tissue that protects the tube and holds it." },
    { id: "extrinsic", label: "Extrinsic nerves and CNS", group: WALL, color: "#e6cdb0", description: "They come from outside and adjust the work of the wall." },
    { id: "muscle-cell", label: "Smooth muscle cell", group: BEAT, color: "#d9786c", description: "Spindle-shaped. Joined to its neighbours, or alone in multi-unit muscle." },
    { id: "nexus", label: "Nexus", group: BEAT, color: "#f0c63a", description: "A contact with very low electrical resistance. The signal passes from cell to cell." },
    { id: "threshold", label: "Threshold", group: BEAT, color: "#8a5fc0", description: "Above this line, spikes appear." },
    { id: "slow-wave", label: "Slow waves", group: BEAT, color: "#3f86c9", description: "The basic electrical rhythm. It persists after denervation." },
    { id: "spikes", label: "Spike potentials", group: BEAT, color: "#d05340", description: "Action potentials on top of a slow wave. They cause the contraction." },
    { id: "contraction", label: "Contraction", group: BEAT, color: "#1d7a57", description: "It follows the spikes, not the slow waves." },
    { id: "endocrine", label: "Endocrine way", group: POST, color: "#e2574c", description: "By the blood, to a distant organ. Example: secretin." },
    { id: "paracrine", label: "Paracrine way", group: POST, color: "#3f86c9", description: "To the cell next door. Example: histamine." },
    { id: "neurocrine", label: "Neurocrine way", group: POST, color: "#2c9a6c", description: "Released by a neuron. Example: VIP." },
    { id: "flora", label: "Useful flora", group: GUARD, color: "#6fa84a", description: "It takes the place, ferments fibre and trains the immune system." },
    { id: "mucus", label: "Mucus", group: GUARD, color: "#ecdca0", description: "A sticky layer made of mucin. Microbes cross it badly." },
    { id: "tight-junction", label: "Tight junctions", group: GUARD, color: "#1d4f8a", description: "They close the space between the epithelial cells." },
    { id: "m-cell", label: "M cell", group: GUARD, color: "#f0a63a", description: "It swallows antigens and gives them to the dendritic cells." },
    { id: "peyer", label: "Peyer's patch", group: GUARD, color: "#d9cdf0", description: "A group of lymphoid nodules. The immune response starts here." },
    { id: "dendritic", label: "Dendritic cell", group: GUARD, color: "#e0785a", description: "It shows the antigen to the B lymphocytes." },
    { id: "plasma-cell", label: "Plasma cells", group: GUARD, color: "#8fb6e0", description: "Activated B lymphocytes that secrete IgA." },
    { id: "iga", label: "Secretory IgA", group: GUARD, color: "#7a4fc0", description: "The antibody of the mucosa. The newborn receives it from maternal milk." },
    { id: "paneth", label: "Paneth cells", group: GUARD, color: "#f29a8a", description: "At the base of the crypts. They hold antibacterial substances." },
  ],
  sections: [],
  chapters: [
    { id: "jobs", title: "One meal, four jobs", bets: [
      { id: "jobs-1", ask: "You swallow a sandwich. In which place does most of it enter the body?", options: ["The small intestine", "The stomach", "The colon"], why: "Digestion and absorption happen mostly in the small intestine. The stomach mostly stores and kneads.", before: map(), after: map({ act: "meal" }, "duodenum", "small-intestine") },
      { id: "jobs-2", ask: "Which organ only transports, without any chemical digestion?", options: ["The oesophagus", "The mouth", "The stomach"], why: "Pharynx and oesophagus only carry the food. The mouth already has amylase.", before: map({ act: "meal" }), after: map({ act: "meal" }, "oesophagus") },
      { id: "jobs-3", ask: "Two glands pour their juice into the duodenum. Which ones?", options: ["Liver and pancreas", "Salivary glands and pancreas", "Liver and thyroid"], why: "Bile for fat, pancreatic juice for everything, with bicarbonate against the acid.", before: map(), after: map({ act: "juices" }, "liver", "gallbladder", "pancreas", "duodenum") },
      { id: "jobs-4", ask: "Digestion means that…", options: ["enzymes cut big molecules by hydrolysis", "food enters the blood", "food is moved along"], why: "Then absorption lets the small pieces in: single sugars, amino acids, monoglycerides and fatty acids.", before: map({ act: "juices" }), after: map({ act: "juices" }, "small-intestine") },
    ], keep: ["Motility, secretion, digestion, absorption.", "Mouth: starts. Oesophagus: carries. Stomach: stores. Small intestine: digests and absorbs. Colon: dries.", "The colours of the juices show where they come from."], note: "The meal of the screen takes 20 seconds. A real one takes a day or more." },
    { id: "wall", title: "Four layers, two plexuses", bets: [
      { id: "wall-1", ask: "Which layer touches the food?", options: ["The mucosa", "The submucosa", "The serosa"], why: "Then come the submucosa, the muscularis and the serosa.", before: wall(), after: wall({}, "mucosa") },
      { id: "wall-2", ask: "The circular layer contracts. The tube becomes…", options: ["narrower", "shorter", "wider"], why: "Circular: narrower. Longitudinal: shorter.", before: wall(), after: wall({ food: true }, "circular") },
      { id: "wall-3", ask: "A net of neurons lies between the two muscle layers. What does it control?", options: ["Movement", "Secretion", "Absorption of fat"], why: "Auerbach is between the muscles: movement. Meissner is under the mucosa, near the glands: secretion and blood flow.", before: wall(), after: wall({}, "auerbach") },
      { id: "wall-4", ask: "How long does an epithelial cell of the gut live?", options: ["2 to 5 days", "2 to 3 months", "One year"], why: "The mucosa is attacked all day, so it is renewed all the time. Chief cells live 2 to 3 months, parietal cells 5 to 6 months or more.", before: wall(), after: wall({}, "mucosa") },
    ], keep: ["Mucosa, submucosa, muscularis, serosa.", "Circular inside, longitudinal outside.", "Meissner: secretion. Auerbach: motility.", "Epithelium: new every 2 to 5 days."], exam: "The last exam asked what the circular layer does: it narrows the lumen." },
    { id: "beat", title: "The gut has its own beat", bets: [
      { id: "beat-1", ask: "All the nerves that come to the gut are cut. What happens to its slow waves?", options: ["They go on", "They stop", "They become faster and faster"], why: "The cells of Cajal make them, inside the wall. They need nobody.", before: rhythm(), after: rhythm({ cut: true }, "slow-wave", "cajal") },
      { id: "beat-2", ask: "Slow waves pass. Does the muscle contract?", options: ["No, the threshold is not crossed", "Yes, at each wave", "Yes, but only at night"], why: "A slow wave only brings the membrane closer to the threshold.", before: rhythm(), after: rhythm({}, "slow-wave", "threshold") },
      { id: "beat-3", ask: "Food stretches the wall. Now the tops of the waves cross the line. What appears?", options: ["Spikes, then a contraction", "Nothing", "Faster slow waves"], why: "Spikes ride on the slow wave, and the muscle contracts. The rhythm itself does not change.", before: rhythm(), after: rhythm({ nerves: ["stretch"] }, "spikes", "contraction") },
      { id: "beat-4", ask: "One muscle cell receives a spike. What do its neighbours do?", options: ["They contract with it", "They wait for their own nerve", "They relax"], why: "The nexus let electricity pass. Hundreds of cells work like one: a functional syncytium.", before: rhythm({ place: "duodenum" }), after: rhythm({ place: "duodenum", nerves: ["stretch"] }, "nexus", "muscle-cell") },
      { id: "beat-5", ask: "Stomach: 3 waves a minute. And the duodenum?", options: ["12 a minute", "3 a minute", "1 a minute"], why: "Each segment has its rhythm. In the ileum: 6 to 9.", before: rhythm(), after: rhythm({ place: "duodenum" }, "slow-wave") },
      { id: "beat-6", ask: "Now look at the oesophagus. Where are its slow waves?", options: ["It has none", "They are hidden", "They come at night"], why: "Its muscle is multi-unit. Each fibre is alone and waits for its nerve. The proximal stomach is the same.", before: rhythm({ place: "duodenum" }), after: rhythm({ place: "oesophagus", nerves: ["vagus"] }, "muscle-cell") },
    ], keep: ["Cajal cells: pacemaker, no contraction.", "Slow waves persist after denervation.", "Spikes on the waves make the contraction.", "3, 12, then 6 to 9 a minute.", "Oesophagus and proximal stomach: no slow waves."], exam: "This chapter comes back almost every year.", note: "The values of the voltage are an example. The course gives none." },
    { id: "nerves", title: "The boss inside, the boss outside", bets: [
      { id: "nerves-1", ask: "You are stressed: the sympathetic fires. The contractions…", options: ["fade", "get stronger", "do not change"], why: "The sympathetic takes the membrane away from the threshold. It also strengthens the sphincters.", before: rhythm({ nerves: ["stretch"] }), after: rhythm({ nerves: ["stretch", "sympathetic"] }, "spikes", "contraction") },
      { id: "nerves-2", ask: "And the parasympathetic?", options: ["It stimulates, and relaxes the sphincters", "It stimulates, and closes the sphincters", "It inhibits"], why: "It pushes the food and opens the doors in front of it. Logical.", before: rhythm(), after: rhythm({ nerves: ["vagus"] }, "spikes", "contraction") },
      { id: "nerves-3", ask: "The extrinsic nerves are cut. Food arrives. Does the wall still answer?", options: ["Yes, by itself", "No", "Only in the stomach"], why: "The enteric nervous system is enough for a short reflex.", before: wall({ cut: true }), after: wall({ cut: true, food: true }, "auerbach", "meissner", "circular") },
      { id: "nerves-4", ask: "The vagus also has fibres that relax. Which messengers do they use?", options: ["NO and VIP", "Acetylcholine", "Noradrenaline"], why: "These are the NANC fibres: non-adrenergic, non-cholinergic. They relax the lower oesophageal sphincter and the proximal stomach.", before: map(), after: map({ act: "fundus" }, "vagus", "stomach") },
    ], keep: ["Enteric system: in the wall, from the oesophagus to the anal canal.", "Parasympathetic: moves, opens. Sympathetic: stops, closes.", "NANC: vagus, NO and VIP, relaxation."], exam: "NANC fibres belong to the parasympathetic. If a sentence says that they contract, it is false." },
    { id: "reflex", title: "Short way, long way", bets: [
      { id: "reflex-1", ask: "Food touches the wall, and the muscle answers without the brain. This is…", options: ["a short reflex", "a long reflex", "a hormone"], why: "Receptor, plexus, muscle or gland: everything stays in the wall.", before: wall(), after: wall({ food: true }) },
      { id: "reflex-2", ask: "Your stomach fills. A message goes up the vagus and comes down. The fundus…", options: ["relaxes", "contracts", "empties"], why: "The vagovagal reflex: the stomach makes room for the meal.", before: map(), after: map({ act: "fundus" }, "brainstem", "vagus", "stomach") },
      { id: "reflex-3", ask: "After breakfast you feel the need to go. Which reflex is it?", options: ["Gastrocolic", "Enterogastric", "Vagovagal"], why: "The stomach is stretched, the colon moves.", before: map(), after: map({ act: "colon" }, "stomach", "colon") },
      { id: "reflex-4", ask: "Acid chyme arrives in the duodenum. What does the stomach do?", options: ["It slows down", "It speeds up", "It makes bile"], why: "The enterogastric reflex: the intestine asks for time.", before: map(), after: map({ act: "brake" }, "duodenum", "stomach") },
      { id: "reflex-5", ask: "Cut the vagus. Which reflex disappears?", options: ["The long one", "The short one", "Both"], why: "The long reflex must go through the CNS. The short one stays.", before: map({ act: "fundus" }), after: map({ act: "fundus", cut: true }, "vagus") },
    ], keep: ["Short: inside the wall, fast.", "Long: to the CNS and back, mostly by the vagus.", "Gastrocolic, vagovagal, enterogastric.", "Triggers: stretch, acid, osmolarity, products of digestion."], note: "The path of the signal to the colon is simplified." },
    { id: "post", title: "Three ways to send a message", bets: [
      { id: "post-1", ask: "Secretin leaves the duodenum and acts on the pancreas. By which road?", options: ["The blood", "The next cell", "A neuron"], why: "Endocrine: the message travels in the blood.", before: post(), after: post({ mail: ["secretin"] }, "endocrine") },
      { id: "post-2", ask: "Histamine leaves an ECL cell. Who receives it?", options: ["The cell next door", "A distant organ", "The brain"], why: "Paracrine: the message only crosses a small space.", before: post({ mail: ["secretin"] }), after: post({ mail: ["histamine"] }, "paracrine") },
      { id: "post-3", ask: "VIP is released by a neuron of the wall. This way is called…", options: ["neurocrine", "endocrine", "exocrine"], why: "The neuron releases its message on the target.", before: post({ mail: ["histamine"] }), after: post({ mail: ["vip"] }, "neurocrine") },
      { id: "post-4", ask: "One messenger uses all three ways. Which one?", options: ["Somatostatin", "Secretin", "Histamine"], why: "D cells: antrum, intestine, pancreas.", before: post(), after: post({ mail: ["somatostatin"] }) },
      { id: "post-5", ask: "Your stomach is empty. The fundus releases ghrelin. What does it do?", options: ["It makes you hungry", "It gives satiety", "It burns fat"], why: "Ghrelin: appetite, growth hormone, gastric secretion and motility go up. Fat breakdown goes down.", before: map(), after: map({}, "stomach") },
    ], keep: ["Endocrine: blood. Paracrine: neighbour. Neurocrine: neuron.", "Somatostatin: all three.", "Ghrelin: fundus, hunger, growth hormone, less fat breakdown."], exam: "Ghrelin was in the last exam. The false sentences turn one effect round." },
    { id: "guard", title: "A wall full of guards", bets: [
      { id: "guard-1", ask: "The mucus disappears. What can the microbes do?", options: ["Touch the cells", "Enter the blood at once", "Nothing new"], why: "Mucus keeps them at a distance. The tight junctions still close the wall.", before: guard(), after: guard({ mucus: false }, "mucus") },
      { id: "guard-2", ask: "Now the tight junctions open too. And?", options: ["Microbes pass between the cells", "The mucus comes back", "The flora leaves"], why: "The tight junctions close the space between two cells.", before: guard({ mucus: false }), after: guard({ mucus: false, tight: false }, "tight-junction") },
      { id: "guard-3", ask: "One cell swallows antigens on purpose. Why?", options: ["To show them to the immune system", "To digest them for energy", "By mistake"], why: "The M cell gives the antigen to a dendritic cell. The B lymphocyte becomes a plasma cell and makes IgA.", before: guard({ mcell: false }), after: guard({}, "m-cell", "dendritic", "plasma-cell", "iga") },
      { id: "guard-4", ask: "Which cells hold the antibacterial substances?", options: ["Paneth cells", "M cells", "Peyer's patches"], why: "Paneth cells, at the base of the crypts. The exam likes to give them to Peyer's patches.", before: guard({ paneth: false }), after: guard({}, "paneth") },
      { id: "guard-5", ask: "Where do most of our bacteria live?", options: ["In the distal colon", "In the stomach", "In the duodenum"], why: "10¹² per gram. They take the place, ferment fibre and train the immune system.", before: map(), after: map({}, "colon") },
      { id: "guard-6", ask: "A newborn has a young immune system. What protects its gut?", options: ["The IgA of maternal milk", "Its own plasma cells", "Its Paneth cells only"], why: "The mother gives her antibodies with the milk.", before: guard(), after: guard({}, "iga") },
    ], keep: ["Mucosa: tight junctions and mucus.", "Flora: densest in the distal colon.", "M cell, dendritic cell, B lymphocyte, plasma cell, IgA.", "Paneth cells: antibacterial substances.", "The appendix belongs to the lymphoid tissue. 1 lymphoid cell for 6 enterocytes."], exam: "Two questions in the last exam: the lymphoid tissue and the flora." },
  ],
  goals: [
    { id: "meal", title: "Follow one meal", hint: "From the mouth to the end", done: "The whole road.", view: "map" },
    { id: "room", title: "Make room for the meal", hint: "Start the reflex that relaxes the fundus", done: "The message went up and down the vagus.", view: "map" },
    { id: "alone", title: "The wall alone", hint: "Cut the extrinsic nerves, then make the wall answer", done: "A short reflex needs no brain.", view: "wall" },
    { id: "cross", title: "Cross the line", hint: "Make the stomach contract", done: "Spikes on top of the slow waves.", view: "rhythm" },
    { id: "three", title: "One molecule, three roads", hint: "Find the messenger that uses all of them", done: "Somatostatin.", view: "post" },
    { id: "breach", title: "Open the wall", hint: "Let the microbes pass between the cells", done: "No mucus, no tight junctions.", view: "guard" },
    { id: "iga", title: "Call the antibodies", hint: "Put the right cell back to work", done: "The M cell started the chain.", view: "guard", drive: { mcell: false } },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "Organs, layers, the four jobs.", Detailed: "Plexuses, rhythm, cells of the defence.", Advanced: "The traps that come back in exams." },
  relations: [],
  pathways: [
    { id: "meal", title: "The road of a meal", note: "One place, one job.", steps: [["Mouth: chewing and saliva", "tongue"], ["Oesophagus: transport", "oesophagus"], ["Stomach: storage, chyme", "stomach"], ["Duodenum: bile and pancreatic juice", "duodenum"], ["Jejunum and ileum: absorption", "small-intestine"], ["Colon: water, storage", "colon"], ["Rectum: the way out", "rectum"]].map(([label, structureId]) => ({ label, structureId })) },
    { id: "contraction", title: "From the beat to the contraction", note: "Who does what.", steps: [["Cells of Cajal", "cajal"], ["Slow waves", "slow-wave"], ["Threshold", "threshold"], ["Spike potentials", "spikes"], ["Contraction", "contraction"]].map(([label, structureId]) => ({ label, structureId })) },
    { id: "iga", title: "From the microbe to the antibody", note: "The chain of defence.", steps: [["M cell", "m-cell"], ["Dendritic cell", "dendritic"], ["Peyer's patch", "peyer"], ["Plasma cells", "plasma-cell"], ["Secretory IgA", "iga"]].map(([label, structureId]) => ({ label, structureId })) },
  ],
  teach: { prompt: "Explain to a friend how the gut can work alone, and who can still give it orders.", points: ["Cells of Cajal give slow waves: 3, 12, 6 to 9 a minute. They persist when the nerves are cut.", "Spikes on top of them make the contraction. Nexus make the cells work together.", "Enteric nervous system: Auerbach for motility, Meissner for secretion. Short reflexes.", "Orders from outside: parasympathetic moves and opens, sympathetic stops and closes, NANC relaxes.", "Hormones by the blood, by the neighbour or by a neuron."] },
  reviewKey: "digestive-principles",
};

const up = "Goes up", down = "Goes down", same = "Does not change";
export type Arrow = { id: string; ask: string; way: string; other: string; why: string; hint: string; level: 1 | 2; before: Show; after: Show };
const arrow = (id: string, level: 1 | 2, ask: string, way: string, other: string, why: string, hint: string, before: Show, after: Show): Arrow => ({ id, ask, way, other, why, hint, level, before, after });
export const ARROWS: Arrow[] = [
  arrow("p-symp", 1, "The sympathetic fires. The force of the contractions…", down, up, "It inhibits motility.", "Stress.", rhythm({ nerves: ["stretch"] }), rhythm({ nerves: ["stretch", "sympathetic"] })),
  arrow("p-para", 1, "The parasympathetic fires. The number of contractions…", up, down, "The waves cross the threshold.", "Rest and digest.", rhythm(), rhythm({ nerves: ["vagus"] })),
  arrow("p-cut", 1, "The extrinsic nerves are cut. The frequency of the slow waves…", same, down, "The cells of Cajal are in the wall.", "Who makes them?", rhythm(), rhythm({ cut: true }, "slow-wave")),
  arrow("p-acid", 1, "Acid chyme arrives in the duodenum. The motility of the stomach…", down, up, "Enterogastric reflex.", "The intestine asks for time.", map(), map({ act: "brake" })),
  arrow("p-eat", 1, "The stomach is stretched. The motility of the colon…", up, down, "Gastrocolic reflex.", "After breakfast.", map(), map({ act: "colon" })),
  arrow("p-fund", 1, "The stomach fills. The tone of the fundus…", down, up, "Vagovagal reflex: it relaxes.", "It makes room.", map(), map({ act: "fundus" })),
  arrow("p-place", 1, "From the stomach to the duodenum, the frequency of the slow waves…", up, down, "3, then 12 a minute.", "Not the same beat.", rhythm(), rhythm({ place: "duodenum" })),
  arrow("p-mcell", 2, "There are no M cells. The production of IgA…", down, up, "Nobody brings the antigen.", "The first step of the chain.", guard(), guard({ mcell: false })),
  arrow("p-flora", 2, "From the duodenum to the distal colon, the number of bacteria…", up, down, "Up to 10¹² per gram.", "Think of the end.", map(), map({}, "colon")),
  arrow("p-ghrfat", 2, "Ghrelin rises. The breakdown of fat…", down, up, "Ghrelin helps to store.", "Eat and store.", map(), map({}, "stomach")),
  arrow("p-ghrgh", 2, "Ghrelin rises. The secretion of growth hormone…", up, down, "Its name comes from there.", "Gh…", map(), map({}, "stomach")),
  arrow("p-oes", 2, "The nerves of the oesophagus are cut. The activity of its smooth muscle…", down, up, "Multi-unit muscle works only with its nerve.", "No beat of its own.", rhythm({ place: "oesophagus", nerves: ["vagus"] }), rhythm({ place: "oesophagus", nerves: ["vagus"], cut: true })),
  arrow("p-nanc", 2, "NANC fibres fire. The tone of the lower oesophageal sphincter…", down, up, "NO and VIP relax it.", "They always relax.", map(), map({ act: "fundus" }, "vagus", "oesophagus")),
];
