import type { Question } from "@/lesson/content";
import type { Lesson } from "@/lesson/types";
import { name, pick } from "@/lesson/lessons/make";
import type { Drive } from "./sim";

// Written from "Intestinal phase - small intestine and colon", Physiology Laboratory, Algiers.
// The exam questions themselves stay in BAMS.

export type View = "map" | "wave" | "crypt" | "glp" | "rectum";
export type Show = { view?: View; drive?: Partial<Drive>; focus?: string[] };
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Show; after: Show };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string; note?: string };
export type Goal = { id: string; title: string; hint: string; done: string; view: View; drive?: Partial<Drive> };
export type TransitLesson = Lesson & { chapters: Chapter[]; goals: Goal[]; viewFor: Record<string, View> };

const PLACE = "Places", WALL = "The wall that moves", CRYPT = "Crypt and villus", HORMONE = "Hormones", RECTUM = "Rectum and anal canal";

const basics: Question[] = [
  name("b-small", "small-intestine", "Jejunum and ileum", ["jejunum", "ileum", "small intestine", "small bowel", "jejunoileum"], "5 to 6 m with the duodenum", "Its length and its slowness give time to absorb.", "The longest part."),
  name("b-valve", "ileocaecal", "Ileocaecal valve", ["ileocecal valve", "ileo-caecal valve", "ileocaecal junction", "ileocaecal sphincter"], "A one-way door", "It stops the contents of the caecum from going back.", "Between two parts, and named after both."),
  name("b-caecum", "caecum", "Caecum", ["cecum", "the caecum"], "When it is full, the door closes", "It receives the contents of the ileum.", "The first part of the colon."),
  name("b-transverse", "transverse-colon", "Transverse colon", ["transverse"], "Mass movements start here", "They run quickly to the rectum.", "It crosses the belly."),
  name("b-circ", "circular", "Circular muscle", ["circular layer", "circular"], "It makes the rings", "Segmentation is made by this layer.", "It goes around the tube."),
  pick("b-seg", "What is segmentation for?", ["Mixing the chyme", "Emptying the colon", "Sending chyme back to the stomach", "Closing the pylorus"], "Motility", "Rings knead the chyme and bring it to the mucosa.", "It hardly moves forward."),
  pick("b-per", "Peristalsis moves the chyme…", ["away from the mouth", "towards the mouth", "in both directions equally", "nowhere"], "Motility", "Contraction above, relaxation below: the content moves in the aboral direction.", "Aboral."),
  pick("b-mmc", "When does the migrating motor complex appear?", ["Between meals", "During a meal", "Only during the night", "During defaecation"], "Comes back almost every year", "Food interrupts it.", "Nothing to digest."),
  pick("b-mass", "How many mass movements are there in a day?", ["3 to 4", "9 to 12", "30", "One a week"], "Comes back often", "Mostly after a meal.", "Few."),
  pick("b-fibre", "What does the flora of the colon do with fibre?", ["It ferments it", "It absorbs it", "It turns it into bile", "Nothing"], "Flora", "Fermentation gives gases and short-chain fatty acids.", "Bacteria."),
  pick("b-cont", "At rest, the pressure in the anal canal is…", ["higher than in the rectum", "lower than in the rectum", "zero", "the same as in the stomach"], "Continence", "This difference keeps us continent.", "The door is closed."),
];
const detailed: Question[] = [
  name("d-pace", "pacemaker", "Pacemaker cells", ["pacemaker", "pacemaker cell", "interstitial cells of cajal", "cajal cells", "cells of cajal"], "They give the rhythm", "They trigger segmentation. The enteric nervous system keeps a background excitation.", "Like in the heart."),
  name("d-plexus", "plexus", "Myenteric plexus", ["auerbach plexus", "auerbach's plexus", "myenteric"], "Between the two muscle layers", "The gastro-ileal reflex passes through it.", "Nerve cells of the wall."),
  name("d-paneth", "paneth", "Paneth cells", ["paneth cell", "paneth"], "At the bottom of the crypt", "They make antimicrobial peptides.", "The guards."),
  name("d-goblet", "goblet", "Goblet cells", ["goblet cell", "goblet"], "They make mucus", "Scattered in the wall.", "A cup."),
  name("d-cftr", "cftr", "CFTR channel", ["cftr"], "The way out of chloride", "Water follows by osmosis.", "Four letters."),
  name("d-l", "l-cell", "L cell", ["l cells"], "It makes GLP-1", "In the ileum and the colon.", "One letter."),
  name("d-beta", "beta", "Beta cells", ["beta cell", "b cells", "b cell", "β cells", "beta"], "GLP-1 pushes them to make insulin", "In the islets of the pancreas.", "The most numerous cells of the islet."),
  name("d-int", "internal-sphincter", "Internal anal sphincter", ["internal sphincter"], "It makes most of the resting pressure", "It relaxes in the inhibitory rectoanal reflex.", "The one you do not command."),
  name("d-ext", "external-sphincter", "External anal sphincter", ["external sphincter"], "Striated and voluntary", "It contracts when you cough or hold back.", "The one you command."),
  name("d-lev", "levator-ani", "Levator ani", ["levator ani muscle"], "It works with the external sphincter", "It protects continence during effort.", "The floor of the pelvis."),
  pick("d-freq", "Segmentation in the duodenum: how many contractions a minute?", ["12", "9", "3", "30"], "Numbers", "10 to 11 in the jejunum, 9 at the end of the ileum.", "The fastest place."),
  pick("d-phase", "What happens in phase I of the migrating motor complex?", ["Slow waves without action potentials", "Strong regular contractions", "Irregular contractions", "Mass movements"], "Comes back often", "Phase I: calm, 45 to 60 min. Phase II: irregular. Phase III: intense and regular.", "Quiet."),
  pick("d-ek", "Enterokinase…", ["turns trypsinogen into trypsin", "turns trypsin into trypsinogen", "cuts lactose", "cuts triglycerides"], "Comes back often", "It sits on the brush border. The exam likes to turn the sentence round.", "-ogen comes first."),
];
const advanced: Question[] = [
  pick("a-door", "The caecum is distended. What follows?", ["The sphincter contracts more and the ileum slows down", "The sphincter relaxes and the ileum speeds up", "The stomach empties faster", "Nothing: there is no reflex"], "Asked in the last exam", "A negative feedback that delays the emptying of the ileum.", "The room is full."),
  pick("a-gi", "The gastro-ileal reflex…", ["speeds up the ileum when the stomach is distended", "closes the ileocaecal sphincter after a meal", "slows the ileum when the stomach is distended", "starts from the rectum"], "Reflexes", "It also relaxes the ileocaecal sphincter.", "Make room for the meal."),
  pick("a-motilin", "Which hormone is essential to the migrating motor complex?", ["Motilin", "Secretin", "GLP-1", "Somatostatin"], "Comes back almost every year", "Made by endocrine cells of the duodenum.", "Its name says it."),
  pick("a-end", "The migrating motor complex runs from the stomach to…", ["the end of the ileum", "the rectum", "the transverse colon", "the jejunum only"], "Comes back often", "90 to 120 minutes. It does not sweep the colon.", "It stops at the door."),
  pick("a-bact", "If the migrating motor complex fails, there is a risk of…", ["bacterial overgrowth in the small intestine", "too much bile", "faster absorption", "gastric ulcer"], "Comes back often", "It normally prevents stagnation. The exam writes that it favours bacteria: false.", "No sweeping."),
  pick("a-haus", "Haustral contractions are…", ["slow mixing movements, about one every 30 min", "fast waves that empty the colon", "3 to 4 a day, from the transverse colon", "movements of the ileum"], "Comes back often", "They look like segmentation, 30 times slower.", "Mixing."),
  pick("a-na", "In the proximal colon, sodium is absorbed…", ["together with chloride", "in exchange for potassium", "with glucose only", "with bicarbonate only"], "Comes back often", "The exchange with potassium, under aldosterone, is in the distal colon.", "Proximal: a couple."),
  pick("a-aldo", "Which hormone controls the exchange of sodium and potassium in the distal colon?", ["Aldosterone", "Insulin", "Gastrin", "Motilin"], "Colon", "Same hormone as in the kidney.", "Adrenal gland."),
  pick("a-scfa", "Butyrate comes from…", ["the fermentation of carbohydrates", "the putrefaction of proteins", "the digestion of lipids by lipase", "the bile"], "Comes back often", "It feeds the colonocytes and helps them renew.", "Fibre."),
  pick("a-putr", "Putrefaction concerns…", ["protein residues", "cellulose", "lipids", "starch"], "Comes back often", "It gives ammonia, branched fatty acids and amines.", "Nitrogen."),
  pick("a-glp", "Which one is not an effect of GLP-1?", ["It speeds up gastric emptying", "It stimulates insulin", "It inhibits glucagon", "It gives satiety"], "Asked in the last years", "It slows gastric emptying.", "Which one makes blood sugar rise?"),
  pick("a-dpp", "Why does natural GLP-1 act so briefly?", ["DPP-IV degrades it very fast", "The kidney stores it", "The liver turns it into insulin", "Glucagon blocks it"], "Asked in the last years", "Drugs either resist DPP-IV or block it.", "An enzyme."),
  pick("a-raar", "In the inhibitory rectoanal reflex…", ["the internal sphincter relaxes", "the internal sphincter contracts", "the external sphincter relaxes", "the rectum relaxes"], "Continence", "The external sphincter contracts: this is the excitatory rectoanal reflex.", "Smooth muscle gives way."),
];

const show = (view: View) => (drive?: Partial<Drive>, ...focus: string[]): Show => ({ view, drive, focus });
const map = show("map"), wall = show("wave"), crypt = show("crypt"), glp = show("glp"), rectum = show("rectum");

export const transit: TransitLesson = {
  id: "intestinal-phase", title: "Intestinal phase - small intestine and colon", short: "Intestinal phase", eyebrow: "1 question in the last exam",
  home: ["duodenum", "caecum", "ascending-colon", "transverse-colon", "descending-colon", "sigmoid-colon", "rectum"],
  viewFor: { circular: "wave", longitudinal: "wave", pacemaker: "wave", plexus: "wave", "slow-wave": "wave", spikes: "wave", stem: "crypt", paneth: "crypt", goblet: "crypt", cftr: "crypt", villus: "crypt", mucus: "crypt",
    "l-cell": "glp", "k-cell": "glp", beta: "glp", alpha: "glp", dpp4: "glp", "internal-sphincter": "rectum", "external-sphincter": "rectum", "levator-ani": "rectum", "stretch-receptors": "rectum", "contact-receptors": "rectum",
    canal: "rectum", "rectal-lining": "rectum", puborectalis: "rectum", "pectinate-line": "rectum", fat: "rectum", skin: "rectum" },
  structures: [
    { id: "stomach", label: "Stomach", group: PLACE, color: "#dd9a86", description: "When it is distended, it speeds up the ileum and the colon." },
    { id: "duodenum", label: "Duodenum", group: PLACE, color: "#e2a077", description: "About 25 cm. Segmentation at 12 a minute. Its endocrine cells make motilin." },
    { id: "small-intestine", label: "Jejunum and ileum", group: PLACE, color: "#dd8579", description: "About 2.5 m and 3.5 m. Chyme needs 3 to 5 hours from the pylorus to the ileocaecal valve." },
    { id: "terminal-ileum", label: "End of the ileum", group: PLACE, color: "#b5738f", description: "Segmentation at 9 a minute. The migrating complex stops here." },
    { id: "ileocaecal", label: "Ileocaecal valve", group: PLACE, color: "#c23a4a", description: "A valve and a sphincter. A one-way door, which also keeps the chyme longer in the ileum." },
    { id: "caecum", label: "Caecum", group: PLACE, color: "#d9a066", description: "When it is distended, the sphincter contracts and the ileum slows down." },
    { id: "ascending-colon", label: "Ascending colon", group: PLACE, color: "#d6956a", description: "Proximal colon: sodium is absorbed with chloride." },
    { id: "transverse-colon", label: "Transverse colon", group: PLACE, color: "#dba377", description: "Mass movements start here." },
    { id: "descending-colon", label: "Descending colon", group: PLACE, color: "#cf8f62", description: "Distal colon: sodium is exchanged for potassium. Faeces wait here and in the sigmoid colon." },
    { id: "sigmoid-colon", label: "Sigmoid colon", group: PLACE, color: "#c78457", description: "Faeces wait here between two defaecations." },
    { id: "rectum", label: "Rectum", group: PLACE, color: "#c9786a", description: "Empty outside defaecation." },
    { id: "circular", label: "Circular muscle", group: WALL, color: "#cf6d61", description: "Its rings make segmentation." },
    { id: "longitudinal", label: "Longitudinal muscle", group: WALL, color: "#e0a08c", description: "It works with the circular layer in peristalsis." },
    { id: "pacemaker", label: "Pacemaker cells", group: WALL, color: "#5f8fd0", description: "They set the rhythm of the contractions." },
    { id: "plexus", label: "Myenteric plexus", group: WALL, color: "#e3bf45", description: "Nerve cells between the two muscle layers. The gastro-ileal reflex uses it." },
    { id: "slow-wave", label: "Slow waves", group: WALL, color: "#5f8fd0", description: "The basic electrical rhythm. Alone, they do not contract the wall." },
    { id: "spikes", label: "Action potentials", group: WALL, color: "#d05340", description: "When they ride on a slow wave, the muscle contracts." },
    { id: "stem", label: "Stem cells", group: CRYPT, color: "#9a6fb0", description: "At the bottom of the crypt. They renew the lining." },
    { id: "paneth", label: "Paneth cells", group: CRYPT, color: "#f29a8a", description: "They make antimicrobial peptides." },
    { id: "goblet", label: "Goblet cells", group: CRYPT, color: "#d9e6bd", description: "They make mucus." },
    { id: "cftr", label: "CFTR channel", group: CRYPT, color: "#7cc06f", description: "Chloride leaves the cell here. Water follows by osmosis: 1.5 to 2 litres a day." },
    { id: "villus", label: "Villus", group: CRYPT, color: "#3f9a95", description: "It takes back most of the water. The final balance is absorption." },
    { id: "mucus", label: "Mucus", group: CRYPT, color: "#e2cf8e", description: "Two layers: the inner one is sterile, the outer one holds the friendly bacteria." },
    { id: "l-cell", label: "L cell", group: HORMONE, color: "#f0a63a", description: "In the ileum and the colon. It makes GLP-1." },
    { id: "k-cell", label: "K cell", group: HORMONE, color: "#a68bcb", description: "In the duodenum. It makes GIP." },
    { id: "beta", label: "Beta cells", group: HORMONE, color: "#b9d6ae", description: "GLP-1 pushes them to release and to make insulin." },
    { id: "alpha", label: "Alpha cells", group: HORMONE, color: "#f29a8a", description: "They make glucagon. GLP-1 holds them back." },
    { id: "dpp4", label: "DPP-IV", group: HORMONE, color: "#c9533f", description: "An enzyme that degrades GLP-1 and GIP very fast." },
    { id: "internal-sphincter", label: "Internal anal sphincter", group: RECTUM, color: "#e08a5a", description: "Smooth muscle, not voluntary. It makes most of the resting pressure." },
    { id: "external-sphincter", label: "External anal sphincter", group: RECTUM, color: "#b8433c", description: "Striated muscle, voluntary. It protects during effort, cough or laughter." },
    { id: "levator-ani", label: "Levator ani", group: RECTUM, color: "#c9665a", description: "It works together with the external sphincter." },
    { id: "stretch-receptors", label: "Stretch receptors", group: RECTUM, color: "#e0b01f", description: "In the wall of the rectum. They feel the filling." },
    { id: "contact-receptors", label: "Anal canal receptors", group: RECTUM, color: "#3f86c9", description: "At the top of the anal canal. They tell gas from liquid from solid." },
  ],
  sections: [],
  chapters: [
    { id: "move", title: "Mix, then push", bets: [
      { id: "move-1", ask: "Rings close on the small intestine, then open, and new rings close in between. What does the chyme do?", options: ["It is kneaded and hardly moves on", "It runs to the colon", "It goes back to the stomach"], why: "This is segmentation. The circular muscle mixes the chyme with the juices and presses it against the mucosa.", before: map(), after: map({ act: "mix" }, "duodenum", "small-intestine") },
      { id: "move-2", ask: "Where are these rings the fastest?", options: ["In the duodenum, 12 a minute", "At the end of the ileum, 12 a minute", "The same everywhere"], why: "12 in the duodenum, 10 to 11 in the jejunum, 9 at the end of the ileum. Pacemaker cells give the rhythm.", before: wall({ place: "ileum" }), after: wall({ place: "duodenum" }, "pacemaker") },
      { id: "move-3", ask: "Now the chyme must move on. Where does the wall contract?", options: ["Behind the chyme", "In front of the chyme", "Everywhere at once"], why: "Peristalsis: the part above contracts, the part below relaxes. The chyme can only go down.", before: wall(), after: wall({ move: "push" }, "circular", "longitudinal") },
      { id: "move-4", ask: "You are frightened. The sympathetic nerves fire. The gut…", options: ["slows down", "speeds up", "does not notice"], why: "Sympathetic: inhibits. Vagus: stimulates. The slow waves are still there, but few of them carry action potentials.", before: wall(), after: wall({ nerves: ["sympathetic"] }, "spikes") },
      { id: "move-5", ask: "Which group stimulates motility?", options: ["CCK, gastrin, serotonin, substance P, motilin", "Secretin, VIP, glucagon, somatostatin", "Peptide YY and secretin"], why: "The second group inhibits. Peptide YY inhibits too: it is the ileal brake.", before: wall(), after: wall({ nerves: ["cck", "motilin"] }) },
    ], keep: ["Segmentation: mixes. Circular muscle.", "12, then 10 to 11, then 9 a minute.", "Peristalsis: pushes, away from the mouth.", "Pylorus to ileocaecal valve: 3 to 5 hours.", "Vagus stimulates, sympathetic inhibits."], exam: "\"The hormones have no effect on motility\" is false.", note: "On the screen, one minute lasts about 14 seconds." },
    { id: "night", title: "The cleaner between meals", bets: [
      { id: "night-1", ask: "The last meal is far away. The intestine is empty. What does it do?", options: ["It sweeps itself clean", "It stops until the next meal", "It fills with bile"], why: "The migrating motor complex: a wave from the stomach to the end of the ileum, every 90 to 120 minutes.", before: map(), after: map({ act: "clean" }, "duodenum", "small-intestine", "terminal-ileum") },
      { id: "night-2", ask: "Phase I. There are slow waves on the trace. Does the wall contract?", options: ["No, there are no action potentials", "Yes, strongly", "Yes, but only in the ileum"], why: "Phase I is calm and lasts 45 to 60 minutes. Slow waves alone do not contract the muscle.", before: wall({ move: "mix" }), after: wall({ move: "one" }, "slow-wave") },
      { id: "night-3", ask: "Which phase really cleans?", options: ["Phase III: strong and regular, 5 to 10 min", "Phase I: calm, 45 to 60 min", "Phase II: irregular, 30 to 45 min"], why: "In phase III every slow wave carries action potentials.", before: wall({ move: "two" }), after: wall({ move: "three" }, "spikes") },
      { id: "night-4", ask: "You take a bite of bread. The migrating complex…", options: ["stops", "gets stronger", "moves to the colon"], why: "Food interrupts it. Segmentation and peristalsis take over.", before: map({ act: "clean" }), after: map({ act: "mix" }, "duodenum", "small-intestine") },
      { id: "night-5", ask: "A patient has almost no motilin. What may happen in his small intestine?", options: ["Bacteria multiply", "The villi grow", "Food is absorbed twice"], why: "Motilin, from the duodenum, is essential to the complex. No sweeping, stagnation, bacterial overgrowth.", before: map({ act: "clean" }), after: map({}, "duodenum") },
    ], keep: ["Between meals. Food stops it.", "From the stomach to the end of the ileum, in 90 to 120 min.", "Three phases: calm, irregular, intense.", "Motilin is essential.", "It prevents stagnation and bacterial overgrowth."], exam: "This is the most repeated point of the lesson. False sentences: two phases, started by food, reaches the colon, favours bacteria." },
    { id: "door", title: "The door to the colon", bets: [
      { id: "door-1", ask: "Chyme waits at the end of the ileum. Is this waiting useful?", options: ["Yes, it gives time to absorb", "No, it is a defect", "Yes, it lets bacteria come in"], why: "The ileocaecal junction keeps the chyme longer in the ileum.", before: map(), after: map({ act: "door" }, "terminal-ileum", "ileocaecal") },
      { id: "door-2", ask: "The caecum is now full and distended. What does the door do?", options: ["It closes more, and the ileum slows down", "It opens wide", "Nothing"], why: "A negative feedback: the sphincter contracts, the peristalsis of the ileum is inhibited, emptying waits.", before: map({ act: "door" }), after: map({ act: "door", caecum: true }, "ileocaecal", "caecum") },
      { id: "door-3", ask: "Can the contents of the caecum go back to the ileum?", options: ["No, the door works one way", "Yes, all the time", "Yes, at night"], why: "This keeps the bacteria of the colon out of the ileum.", before: map({ act: "door", caecum: true }), after: map({ act: "door", caecum: true }, "ileocaecal") },
      { id: "door-4", ask: "You sit down to eat and your stomach fills. What happens at the end of the ileum?", options: ["It pushes, and the door relaxes", "It stops, and the door closes", "It sends chyme to the stomach"], why: "The gastro-ileal reflex: it makes room for the new meal.", before: map({ act: "door" }), after: map({ act: "door", stomach: true }, "terminal-ileum", "ileocaecal") },
    ], keep: ["A valve and a sphincter: one way.", "Keeps the ileum clean, gives time to absorb.", "Full caecum: closed door, slow ileum.", "Full stomach: open door, fast ileum."], exam: "Last exam. The two false friends were \"it allows reflux\" and \"it shortens transit\"." },
    { id: "water", title: "Water out, water in", bets: [
      { id: "water-1", ask: "A crypt cell sends chloride into the lumen. What follows it?", options: ["Water", "Glucose", "Blood"], why: "Chloride leaves by the CFTR channel. Water follows by osmosis: 1.5 to 2 litres a day.", before: crypt({ chyme: false }), after: crypt({}, "cftr") },
      { id: "water-2", ask: "Then most of this water…", options: ["is taken back by the villi", "leaves with the stools", "goes to the stomach"], why: "Crypts secrete, villi absorb. The final balance is absorption.", before: crypt({ villi: false }), after: crypt({}, "villus") },
      { id: "water-3", ask: "The CFTR channel does not work. The mucus will be…", options: ["dry and thick", "more liquid", "unchanged"], why: "No chloride, no water. This is what happens in cystic fibrosis.", before: crypt(), after: crypt({ cftr: false }, "cftr") },
      { id: "water-4", ask: "Two cells live at the bottom of the crypt. One renews the lining. And the other?", options: ["It makes antimicrobial peptides", "It makes insulin", "It absorbs fat"], why: "Stem cells renew. Paneth cells defend.", before: crypt(), after: crypt({}, "stem", "paneth") },
      { id: "water-5", ask: "Which one slows this secretion?", options: ["Somatostatin", "VIP", "Secretin"], why: "Secretin, CCK, VIP and the parasympathetic stimulate. Somatostatin and the sympathetic inhibit.", before: crypt(), after: crypt({ mods: ["somatostatin"] }) },
    ], keep: ["Crypt: chloride by CFTR, water by osmosis, 1.5 to 2 L a day.", "Villus: takes most of it back.", "Stem cells, Paneth cells, goblet cells.", "Mucus: sterile inside, bacteria outside.", "More chyme, more secretion."], exam: "Brunner's glands, in the duodenum, make an alkaline mucus. The exam writes acid.", note: "Cystic fibrosis is an example added here. Brunner's glands are not drawn." },
    { id: "sugar", title: "GLP-1, the talkative gut", bets: [
      { id: "sugar-1", ask: "Food reaches the ileum. The L cell sends GLP-1. What does the pancreas do?", options: ["More insulin, less glucagon", "Less insulin, more glucagon", "More of both"], why: "GLP-1 stimulates the beta cells and holds back the alpha cells.", before: glp(), after: glp({ sugar: true }, "beta", "alpha") },
      { id: "sugar-2", ask: "And the stomach?", options: ["It empties more slowly", "It empties faster", "It makes GLP-1 too"], why: "Slow emptying and satiety: you eat less, and sugar arrives slowly.", before: glp({ sugar: true }), after: glp({ sugar: true }) },
      { id: "sugar-3", ask: "Natural GLP-1 disappears very quickly. Who cuts it?", options: ["DPP-IV", "Enterokinase", "Insulin"], why: "DPP-IV cuts GIP as well.", before: glp({ sugar: true }), after: glp({ sugar: true }, "dpp4") },
      { id: "sugar-4", ask: "A tablet blocks DPP-IV. Insulin after the meal will…", options: ["rise", "fall", "stay the same"], why: "GLP-1 lives longer. The other idea is an analogue of GLP-1 that resists DPP-IV.", before: glp({ sugar: true }), after: glp({ sugar: true, dpp: false }, "beta") },
    ], keep: ["GLP-1: L cells, ileum and colon. GIP: K cells, duodenum.", "Insulin up, glucagon down, stomach slower, satiety.", "DPP-IV destroys both, very fast.", "Drugs: analogues that resist it, or inhibitors of DPP-IV."], exam: "A new favourite. False sentences: \"stimulates appetite\", \"speeds up gastric emptying\", \"made by the pancreas\"." },
    { id: "colon", title: "The slow colon", bets: [
      { id: "colon-1", ask: "The colon also makes mixing rings. How often?", options: ["About one every 30 minutes", "About 12 a minute", "Once a day"], why: "Haustral contractions: slow, back and forth. They give time to absorb water and salts.", before: map(), after: map({ act: "haustra" }, "ascending-colon", "transverse-colon") },
      { id: "colon-2", ask: "After breakfast, something stronger starts in the transverse colon. What is it?", options: ["A mass movement towards the rectum", "Segmentation", "A migrating motor complex"], why: "3 to 4 times a day, mostly after a meal. The distended stomach triggers it: gastrocolic reflex.", before: map({ act: "haustra" }), after: map({ act: "mass" }, "transverse-colon", "descending-colon", "sigmoid-colon", "rectum") },
      { id: "colon-3", ask: "Sodium enters the wall of the proximal colon. With whom?", options: ["With chloride", "Against potassium", "With glucose"], why: "Proximal: with chloride. Distal: exchanged for potassium, under the control of aldosterone.", before: map(), after: map({}, "ascending-colon", "caecum") },
      { id: "colon-4", ask: "You eat lentils. Bacteria ferment the fibre. What do your colon cells gain?", options: ["Short-chain fatty acids, their fuel", "Amino acids", "Nothing but gas"], why: "Acetate, propionate, butyrate. Butyrate also helps the lining to renew.", before: map({ act: "haustra" }), after: map({ act: "haustra" }, "caecum", "ascending-colon") },
      { id: "colon-5", ask: "And the remains of proteins?", options: ["They putrefy: ammonia and amines", "They ferment into butyrate", "The colon digests them with its enzymes"], why: "Fermentation is for carbohydrates, putrefaction for proteins. The colon itself secretes only mucus.", before: map(), after: map({ act: "haustra" }, "descending-colon") },
    ], keep: ["About 20 hours, up to 72.", "Haustra: mix, one every 30 min.", "Mass movements: 3 to 4 a day, from the transverse colon.", "Sodium: with chloride, then against potassium.", "Fermentation: carbohydrates. Putrefaction: proteins.", "Vitamins K and B come from the flora."], exam: "The usual trap swaps the two movements, or the two halves of the colon.", note: "The flora is told here, not drawn." },
    { id: "hold", title: "Hold on, let go", bets: [
      { id: "hold-1", ask: "At rest nothing leaks. Which muscle does most of the work?", options: ["The internal anal sphincter", "The external anal sphincter", "The rectum"], why: "It is smooth muscle and works without you. Anal pressure stays above rectal pressure.", before: rectum(), after: rectum({}, "internal-sphincter") },
      { id: "hold-2", ask: "You cough. Who saves you?", options: ["The external sphincter and the levator ani", "The internal sphincter", "The stretch receptors"], why: "Striated muscles. They contract at once, so anal pressure rises with abdominal pressure.", before: rectum(), after: rectum({ cough: true }, "external-sphincter", "levator-ani") },
      { id: "hold-3", ask: "Faeces reach the rectum and stretch it. What do the two sphincters do?", options: ["Internal relaxes, external contracts", "Both relax", "Both contract"], why: "The top of the canal opens for a moment and its receptors taste the content: gas, liquid or solid. The external sphincter guards.", before: rectum(), after: rectum({ hold: "stretch" }, "internal-sphincter", "external-sphincter", "contact-receptors") },
      { id: "hold-4", ask: "It is not the moment. You wait. What does the rectum do?", options: ["It adapts, and the urge fades", "It pushes harder and harder", "It sends everything to the ileum"], why: "The accommodation reflex. The rectum is still full, but its pressure falls.", before: rectum({ hold: "stretch" }), after: rectum({ hold: "wait" }, "stretch-receptors") },
      { id: "hold-5", ask: "What starts defaecation?", options: ["The distension of the rectum", "The voluntary opening of the external sphincter", "The internal sphincter alone"], why: "First distension. Then you allow it: the external sphincter opens, the pelvic floor goes down, the belly pushes.", before: rectum({ hold: "stretch" }), after: rectum({ hold: "go" }) },
      { id: "hold-6", ask: "Which receptors tell gas from stool?", options: ["Those at the top of the anal canal", "Those of the wall of the rectum", "Those of the sigmoid colon"], why: "The rectum feels the filling. The anal canal feels the nature.", before: rectum({ hold: "stretch" }), after: rectum({ hold: "stretch" }, "contact-receptors") },
    ], keep: ["Rest: anal pressure above rectal pressure, internal sphincter.", "Effort: external sphincter and levator ani.", "Distension: rectum contracts, internal relaxes, external contracts.", "Waiting: accommodation.", "Defaecation starts with distension."], exam: "\"Defaecation starts with the voluntary relaxation of the external sphincter\" is false.", note: "The bars of pressure show the direction, not measured values." },
  ],
  goals: [
    { id: "sweep", title: "Sweep the house", hint: "Start the cleaner and follow it to the end", done: "The wave reached the end of the ileum.", view: "map" },
    { id: "shut", title: "Shut the door", hint: "Make the ileocaecal door close completely", done: "A full caecum closes it.", view: "map", drive: { act: "door" } },
    { id: "mass", title: "Send a mass movement", hint: "Push the content from the transverse colon to the rectum", done: "It reached the rectum.", view: "map" },
    { id: "silent", title: "Rhythm without contraction", hint: "Find the phase with slow waves and no action potentials", done: "Phase I.", view: "wave", drive: { move: "three" } },
    { id: "flood", title: "Flood the intestine", hint: "Let water leave the crypt and not come back", done: "Without the villi, the water stays in the lumen.", view: "crypt" },
    { id: "save", title: "Save GLP-1", hint: "Feed the gut, then make GLP-1 live longer", done: "Without DPP-IV, GLP-1 stays active.", view: "glp" },
    { id: "wait", title: "Not now", hint: "Fill the rectum, then make the urge fade", done: "Accommodation.", view: "rectum" },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "Places, movements, simple ideas.", Detailed: "Muscles, cells, reflexes and numbers.", Advanced: "The traps that come back in exams." },
  relations: [],
  pathways: [
    { id: "meal", title: "One meal, from the pylorus to the exit", note: "The whole road.", steps: [{ label: "Duodenum: mixed with the juices, 12 rings a minute", structureId: "duodenum" }, { label: "Jejunum and ileum: 3 to 5 hours", structureId: "small-intestine" }, { label: "It waits at the ileocaecal valve", structureId: "ileocaecal" }, { label: "Right colon: water and salts, fermentation", structureId: "ascending-colon" }, { label: "Transverse colon: a mass movement starts", structureId: "transverse-colon" }, { label: "Sigmoid colon: it waits again", structureId: "sigmoid-colon" }, { label: "Rectum: distension, then defaecation", structureId: "rectum" }] },
    { id: "urge", title: "The urge, step by step", note: "Hold on or let go.", steps: [{ label: "The rectum is stretched", structureId: "stretch-receptors" }, { label: "The internal sphincter relaxes", structureId: "internal-sphincter" }, { label: "The canal feels gas, liquid or solid", structureId: "contact-receptors" }, { label: "The external sphincter contracts", structureId: "external-sphincter" }, { label: "Wait: the rectum adapts. Go: everything opens", structureId: null }] },
  ],
  teach: { prompt: "Tell the journey of a meal from the pylorus to the exit, and what happens when no meal comes.", points: ["Segmentation mixes: 12, 10 to 11, then 9 a minute. Peristalsis pushes. 3 to 5 hours.", "Between meals: migrating motor complex, three phases, 90 to 120 min, motilin, no bacterial overgrowth.", "Ileocaecal junction: one way. Full caecum: closed door, slow ileum. Full stomach: the opposite.", "Crypts secrete water after chloride, villi take it back. GLP-1: insulin up, glucagon down, stomach slower, satiety.", "Colon: haustral mixing every 30 min, 3 to 4 mass movements a day, fermentation, putrefaction.", "Continence: internal sphincter at rest, external sphincter and levator ani during effort, accommodation if you wait."] },
  reviewKey: "intestinal-phase",
};

const up = "Goes up", down = "Goes down";
export type Arrow = { id: string; ask: string; way: string; other: string; why: string; hint: string; level: 1 | 2; before: Show; after: Show };
const arrow = (id: string, level: 1 | 2, ask: string, way: string, why: string, hint: string, before: Show, after: Show): Arrow => ({ id, ask, way, other: way === up ? down : up, why, hint, level, before, after });
export const ARROWS: Arrow[] = [
  arrow("p-symp", 1, "The sympathetic nerves fire. Contractions of the small intestine…", down, "The sympathetic inhibits motility.", "Fight or flight.", wall(), wall({ nerves: ["sympathetic"] })),
  arrow("p-vagus", 1, "The vagus nerve fires. Contractions of the small intestine…", up, "The parasympathetic stimulates.", "Rest and digest.", wall({ nerves: ["sympathetic"] }), wall({ nerves: ["vagus"] })),
  arrow("p-caecum", 1, "The caecum is distended. The tone of the ileocaecal sphincter…", up, "Negative feedback.", "The room is full.", map({ act: "door" }), map({ act: "door", caecum: true }, "ileocaecal")),
  arrow("p-meal", 1, "The stomach fills. Peristalsis of the ileum…", up, "Gastro-ileal reflex.", "Make room.", map({ act: "door" }), map({ act: "door", stomach: true }, "terminal-ileum")),
  arrow("p-cftr", 1, "The CFTR channel is blocked. Water in the crypt…", down, "Water only follows chloride.", "Osmosis.", crypt(), crypt({ cftr: false }, "cftr")),
  arrow("p-glp", 1, "GLP-1 rises. Glucagon…", down, "GLP-1 inhibits its secretion.", "The opposite of insulin.", glp(), glp({ sugar: true }, "alpha")),
  arrow("p-cough", 1, "You cough. The pressure in the anal canal…", up, "The external sphincter and the levator ani contract.", "Nothing leaks.", rectum(), rectum({ cough: true }, "external-sphincter")),
  arrow("p-pyy", 2, "Peptide YY is released. Contractions of the intestine…", down, "It is the ileal brake.", "A brake.", wall(), wall({ nerves: ["pyy"] })),
  arrow("p-vip", 2, "VIP rises. Secretion of water…", up, "VIP stimulates water and electrolytes.", "V for very wet.", crypt({ mods: ["somatostatin"] }), crypt({ mods: ["vip"] })),
  arrow("p-freq", 2, "From the duodenum to the end of the ileum, the frequency of segmentation…", down, "12, then 10 to 11, then 9.", "Fast first.", wall(), wall({ place: "ileum" })),
  arrow("p-dpp", 2, "DPP-IV is blocked. Active GLP-1…", up, "It is no longer degraded so fast.", "The scissors are gone.", glp({ sugar: true }), glp({ sugar: true, dpp: false }, "dpp4")),
  arrow("p-int", 2, "The rectum is distended. The tone of the internal sphincter…", down, "Inhibitory rectoanal reflex.", "Inhibitory.", rectum(), rectum({ hold: "stretch" }, "internal-sphincter")),
  arrow("p-wait", 2, "You defer. The pressure in the rectum…", down, "Accommodation reflex.", "The urge fades.", rectum({ hold: "stretch" }), rectum({ hold: "wait" })),
];
