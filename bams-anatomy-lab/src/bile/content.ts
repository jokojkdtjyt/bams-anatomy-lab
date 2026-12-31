import type { Question } from "@/lesson/content";
import type { Lesson } from "@/lesson/types";
import { name, pick } from "@/lesson/lessons/make";
import type { Drive } from "./sim";

// Written from "Bilio-pancreatic secretion", Physiology Laboratory, Algiers, Prof. Graine.
// Exam points: UEI 2 exam of 03/12/2026 (3 questions) and earlier years. The exam questions themselves stay in BAMS.

export type View = "ducts" | "gland" | "fat" | "cascade";
export type Show = { view?: View; drive?: Partial<Drive>; focus?: string[] };
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Show; after: Show };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string; note?: string };
export type Goal = { id: string; title: string; hint: string; done: string; view: View };
export type BileLesson = Lesson & { chapters: Chapter[]; goals: Goal[]; viewFor: Record<string, View> };

const WAY = "The road of bile", PANC = "Pancreas", CELL = "Cells", FAT = "Digestion of fat", ENZ = "Enzymes";

const basics: Question[] = [
  name("b-liver", "liver", "Liver", ["the liver"], "It makes bile", "The liver secretes bile all the time. This is its exocrine function.", "The largest organ of the abdomen."),
  name("b-gall", "gallbladder", "Gallbladder", ["gall bladder", "the gallbladder"], "It stores bile", "It stores and concentrates bile between meals, then empties at mealtimes.", "A small bag under the liver."),
  name("b-panc", "pancreas", "Pancreas", ["the pancreas"], "A mixed gland", "Exocrine for 90 % of its mass, and endocrine.", "It makes insulin too."),
  name("b-duo", "duodenum", "Duodenum", ["the duodenum"], "Bile and pancreatic juice meet here", "Both juices enter through the ampulla of Vater.", "The first part of the small intestine."),
  name("b-bile-duct", "bile-duct", "Bile duct", ["common bile duct", "choledochus", "choledoch"], "It brings bile to the duodenum", "It opens with the duct of Wirsung.", "It carries bile."),
  name("b-wirsung", "pancreatic-duct", "Duct of Wirsung", ["wirsung", "pancreatic duct", "main pancreatic duct", "wirsung duct"], "It drains the pancreas", "The small ducts of the acini join to form it.", "It has the name of an anatomist."),
  name("b-oddi", "sphincter", "Sphincter of Oddi", ["oddi", "oddi sphincter"], "The gate", "Closed between meals, open during meals.", "A ring of muscle at the end of the two ducts."),
  pick("b-when", "When does the liver secrete bile?", ["All the time", "Only during meals", "Only at night", "Only when CCK arrives"], "Asked in the exam", "The liver never stops. It is the gallbladder that empties from time to time.", "Making is not the same as releasing."),
  pick("b-volume", "How much pancreatic juice is made in a day?", ["1.5 to 2.5 litres", "150 to 250 ml", "0.25 to 1 litre", "6 to 7 litres"], "Volume", "It is the most abundant digestive secretion in this course. Bile: 250 ml to 1 litre.", "More than bile."),
  pick("b-salt", "What are bile salts made from?", ["Cholesterol", "Glucose", "Amino acids", "Haemoglobin"], "Composition of bile", "They are cholesterol derivatives. The pigments (bilirubin) come from haem.", "A lipid."),
  pick("b-hco", "Which ion matters most in pancreatic juice?", ["HCO₃⁻", "H⁺", "Cl⁻", "Ca²⁺"], "Comes back often", "Bicarbonate makes the juice alkaline and neutralises the acid of the stomach.", "It fights acid."),
];
const detailed: Question[] = [
  name("d-acinar", "acinar-cell", "Acinar cell", ["acinar", "acinar cells", "zymogen cell", "zymogen cells"], "It makes the enzymes", "It answers to CCK with a small juice rich in enzymes.", "It is full of granules."),
  name("d-ductal", "ductal-cell", "Ductal cell", ["ductal", "duct cell", "ductal cells"], "It makes water and bicarbonate", "It answers to secretin with a large alkaline juice.", "It lines the duct."),
  name("d-s", "s-cell", "S cell", ["s", "s cells"], "It feels acid", "It releases secretin when acid chyme arrives.", "One letter, the first of its hormone."),
  name("d-i", "i-cell", "I cell", ["i", "i cells"], "It feels fats and peptides", "It releases CCK.", "One letter, and not the first of its hormone."),
  name("d-cystic", "cystic-duct", "Cystic duct", ["cystic"], "Between the gallbladder and the main bile road", "Bile goes in and out through it.", "Named after the bag."),
  name("d-hep", "common-hepatic-duct", "Common hepatic duct", ["hepatic duct"], "It leaves the liver", "It joins the cystic duct to form the bile duct.", "Named after the liver."),
  name("d-ileum", "terminal-ileum", "End of the ileum", ["terminal ileum", "ileum"], "It takes the bile salts back", "Active reabsorption, about 95 % of the bile salts.", "The last part of the small intestine."),
  name("d-portal", "portal-vein", "Portal vein", ["hepatic portal vein", "portal"], "It brings the bile salts home", "Bile salts go back to the liver by the portal circulation.", "It feeds the liver."),
  name("d-coat", "bile-salt", "Bile salts", ["bile salt", "bile acids"], "They cover the fat", "Their hydrophobic face touches the fat, their hydrophilic face touches the water.", "Two faces."),
  name("d-micelle", "micelle", "Micelle", ["micelles", "mixed micelle"], "It carries fat to the wall", "4 to 7 nm, much smaller than a droplet (about 1 µm).", "A very small ball."),
  name("d-entero", "enterocyte", "Enterocyte", ["enterocytes", "intestinal cell"], "It absorbs", "It takes the content of the micelles.", "The cell of the intestinal wall."),
  pick("d-active", "Which of these enzymes leaves the pancreas already active?", ["Amylase", "Trypsin", "Chymotrypsin", "Phospholipase A2"], "Comes back often", "Amylase, lipase and the carboxylic ester hydrolase are active. The gland has no starch to protect.", "It cuts starch."),
  pick("d-kinase", "What wakes trypsinogen first?", ["Enterokinase", "Bile salts", "Secretin", "Colipase"], "Comes back often", "Enterokinase is in the duodenum. After that, trypsin wakes more trypsinogen.", "An enzyme of the intestine."),
];
const advanced: Question[] = [
  pick("a-choleretic", "What is the strongest choleretic?", ["Bile salts", "Gastrin", "Secretin", "CCK"], "Asked in the exam", "Bile salts that come back to the liver make it secrete more bile. Secretin only adds water and bicarbonate.", "They come back by the portal vein."),
  pick("a-cck-not", "Which effect does CCK NOT have?", ["A large watery alkaline juice", "Contraction of the gallbladder", "Relaxation of the sphincter of Oddi", "A juice rich in enzymes"], "Comes back almost every year", "Water and bicarbonate belong to secretin.", "Think of the ductal cells."),
  pick("a-secretin-not", "Which effect does secretin NOT have?", ["Contraction of the gallbladder", "A large alkaline pancreatic juice", "More watery and alkaline bile", "It is released by acid"], "Comes back almost every year", "The gallbladder belongs to CCK.", "One hormone for water, one for squeezing."),
  pick("a-inhibit", "Which one inhibits the pancreas?", ["Somatostatin", "Gastrin", "The vagus nerve", "CCK"], "Comes back often", "Somatostatin, glucagon and the sympathetic nerves inhibit it.", "It inhibits the stomach too."),
  pick("a-gall-inhibit", "Which pair inhibits the emptying of the gallbladder?", ["VIP and pancreatic polypeptide", "CCK and gastrin", "The vagus nerve and CCK", "Gastrin and secretin"], "Comes back often", "CCK, gastrin and the vagus nerve empty it. VIP and pancreatic polypeptide stop it.", "Two peptides with P in their name."),
  pick("a-lost", "How much of the bile salts is lost in the stools at each cycle?", ["About 5 %", "About 50 %", "About 95 %", "None"], "Comes back often", "The liver makes new salts from cholesterol to replace this small part.", "Almost everything comes back."),
  pick("a-where", "Where are the bile salts taken back?", ["In the terminal ileum, actively", "In the jejunum, passively", "In the colon, actively", "In the duodenum, actively"], "Comes back almost every year", "Active reabsorption at the end of the ileum. The exam writes jejunum.", "At the end."),
  pick("a-endo", "Which one is an exopeptidase?", ["Carboxypeptidase", "Trypsin", "Chymotrypsin", "Elastase"], "Asked in the exam", "Carboxypeptidases cut the end of the chain. The three others cut inside.", "It works from the tip."),
  pick("a-trypsin", "Which one does trypsin NOT activate?", ["Amylase", "Chymotrypsinogen", "Procolipase", "Trypsinogen"], "Comes back often", "Amylase is already active. Trypsin wakes the proenzymes, trypsinogen too.", "It never slept."),
  pick("a-colipase", "What does colipase do?", ["It anchors lipase on the drop", "It cuts triglycerides", "It makes micelles", "It activates trypsin"], "Lipids", "It is a cofactor. Procolipase is activated by trypsin.", "A hook."),
  pick("a-phase", "Which phase of pancreatic secretion is the most important?", ["The intestinal phase", "The cephalic phase", "The gastric phase", "They are equal"], "Comes back often", "Cephalic phase: about 30 % of the maximal secretion. Intestinal phase: the largest, by secretin and CCK.", "The hormones come from there."),
  pick("a-ph", "Below which pH is secretin released best?", ["About 4.5", "About 7.4", "About 8", "About 6.5"], "Secretin", "The more acid the duodenum, the more secretin. Enzymes prefer 6.5 to 8.", "Acid."),
];

const eat = (...foods: Drive["foods"]): Partial<Drive> => ({ foods });
export const bile: BileLesson = {
  id: "bilio-pancreatic", title: "Bilio-pancreatic secretion", short: "Bilio-pancreatic secretion", eyebrow: "3 questions in the last exam",
  home: ["gallbladder", "bile-duct", "duodenum", "pancreas"],
  viewFor: { "acinar-cell": "gland", "ductal-cell": "gland", "s-cell": "gland", "i-cell": "gland", "fat-drop": "fat", "bile-salt": "fat", lipase: "fat", colipase: "fat", micelle: "fat", enterocyte: "fat",
    enterokinase: "cascade", trypsin: "cascade", chymotrypsin: "cascade", carboxypeptidase: "cascade", phospholipase: "cascade", amylase: "cascade", "ester-hydrolase": "cascade", "trypsin-inhibitor": "cascade" },
  structures: [
    { id: "liver", label: "Liver", group: WAY, color: "#a5523f", description: "Makes bile all the time: 250 ml to 1 litre a day." },
    { id: "hepatic-ducts", label: "Right and left hepatic ducts", group: WAY, color: "#8a9a35", description: "Collect the bile of the two halves of the liver." },
    { id: "common-hepatic-duct", label: "Common hepatic duct", group: WAY, color: "#7d9a3f", description: "Brings bile out of the liver." },
    { id: "cystic-duct", label: "Cystic duct", group: WAY, color: "#6f8f4a", description: "The way in and out of the gallbladder." },
    { id: "gallbladder", label: "Gallbladder", group: WAY, color: "#7fa552", description: "Stores and concentrates bile. Empties at mealtimes." },
    { id: "bile-duct", label: "Bile duct", group: WAY, color: "#93a53a", description: "Brings bile to the duodenum." },
    { id: "sphincter", label: "Sphincter of Oddi", group: WAY, color: "#a8405a", description: "The gate of both juices. Closed at rest, open during a meal." },
    { id: "duodenum", label: "Duodenum", group: WAY, color: "#dd9a86", description: "Acid, fats, bile and pancreatic juice meet here." },
    { id: "stomach", label: "Stomach", group: WAY, color: "#dd9a86", description: "Sends the acid chyme, a little at a time." },
    { id: "small-intestine", label: "Small intestine", group: WAY, color: "#e3a693", description: "Fats are digested and absorbed here." },
    { id: "terminal-ileum", label: "End of the ileum", group: WAY, color: "#c25f7a", description: "Takes the bile salts back, actively." },
    { id: "portal-vein", label: "Portal vein", group: WAY, color: "#5a7fc0", description: "Brings the bile salts back to the liver." },
    { id: "pancreas", label: "Pancreas", group: PANC, color: "#e2b87e", description: "Its exocrine part is 90 % of its mass. 1.5 to 2.5 litres of juice a day." },
    { id: "pancreatic-duct", label: "Duct of Wirsung", group: PANC, color: "#c98a3a", description: "The main duct of the pancreas." },
    { id: "acinar-cell", label: "Acinar cell", group: CELL, color: "#dba468", description: "Makes the enzymes. Its hormone is CCK." },
    { id: "ductal-cell", label: "Ductal cell", group: CELL, color: "#8fb8d6", description: "Makes water and bicarbonate. Its hormone is secretin." },
    { id: "s-cell", label: "S cell", group: CELL, color: "#4f9ad8", description: "Feels acid, releases secretin." },
    { id: "i-cell", label: "I cell", group: CELL, color: "#e8862a", description: "Feels fats and peptides, releases CCK." },
    { id: "fat-drop", label: "Drop of fat", group: FAT, color: "#f2cf45", description: "Fat hates water, so the drops melt together." },
    { id: "bile-salt", label: "Bile salts", group: FAT, color: "#93a51f", description: "One face for fat, one face for water. They keep the drops small." },
    { id: "lipase", label: "Pancreatic lipase", group: FAT, color: "#d8603a", description: "Cuts triglycerides into fatty acids and monoglycerides. Secreted active." },
    { id: "colipase", label: "Colipase", group: FAT, color: "#2f9a8a", description: "Anchors lipase on the drop. Secreted as procolipase, activated by trypsin." },
    { id: "micelle", label: "Micelle", group: FAT, color: "#6f9a2f", description: "4 to 7 nm. Carries the products of fat to the wall." },
    { id: "enterocyte", label: "Enterocyte", group: FAT, color: "#dd9a86", description: "Absorbs the content of the micelles." },
    { id: "enterokinase", label: "Enterokinase", group: ENZ, color: "#1d7a57", description: "Enzyme of the duodenum. Turns trypsinogen into trypsin." },
    { id: "trypsin", label: "Trypsin", group: ENZ, color: "#c9342f", description: "Activates the other proenzymes, and more trypsinogen. An endopeptidase." },
    { id: "chymotrypsin", label: "Chymotrypsin", group: ENZ, color: "#d8603a", description: "An endopeptidase: it cuts inside the chain." },
    { id: "carboxypeptidase", label: "Carboxypeptidase", group: ENZ, color: "#b9553f", description: "An exopeptidase: it cuts the end of the chain." },
    { id: "phospholipase", label: "Phospholipase A2", group: ENZ, color: "#a5607f", description: "Cuts phospholipids. Activated by trypsin." },
    { id: "amylase", label: "Pancreatic amylase", group: ENZ, color: "#7a62a8", description: "Cuts starch into dextrins and maltose. Secreted active." },
    { id: "ester-hydrolase", label: "Carboxylic ester hydrolase", group: ENZ, color: "#5f7fb0", description: "Acts on cholesterol esters and on esters of fat-soluble vitamins. Secreted active." },
    { id: "trypsin-inhibitor", label: "Trypsin inhibitor", group: ENZ, color: "#3f7fb5", description: "Blocks trypsin if it wakes too early, inside the gland." },
  ],
  sections: [],
  chapters: [
    { id: "wait", title: "Where bile waits", bets: [
      { id: "wait-1", ask: "You have not eaten for five hours. What is your liver doing?", options: ["Making bile", "Nothing, it waits for food", "Storing bile"], why: "The liver never stops. Follow the green grains: they leave the liver all day and all night.", before: { view: "ducts" }, after: { view: "ducts", focus: ["liver", "common-hepatic-duct"] } },
      { id: "wait-2", ask: "Between meals, where does this bile go?", options: ["Into the gallbladder", "Straight into the duodenum", "Back into the liver"], why: "The sphincter of Oddi is closed, so bile turns back into the cystic duct. The gallbladder stores it and concentrates it.", after: { view: "ducts", focus: ["cystic-duct", "gallbladder", "sphincter"] } },
      { id: "wait-3", ask: "What is bile mostly made of?", options: ["Water, 95 %", "Bile salts, 60 %", "Enzymes"], why: "95 % water, 4 % organic compounds (bile salts, conjugated bilirubin), 1 % ions. No enzyme at all.", after: { view: "ducts", focus: ["bile-duct"] } },
      { id: "wait-4", ask: "Which two ducts end at the same gate?", options: ["The bile duct and the duct of Wirsung", "The cystic duct and the portal vein", "The two hepatic ducts"], why: "They open together at the ampulla of Vater, behind the sphincter of Oddi.", after: { view: "ducts", focus: ["bile-duct", "pancreatic-duct", "sphincter"] } },
    ], keep: ["Liver: makes bile all the time, 250 ml to 1 litre a day.", "Gallbladder: stores, concentrates, empties at meals.", "Bile: 95 % water, 4 % organic, 1 % ions. No enzyme.", "Sphincter of Oddi: one gate for two juices."], exam: "The liver is continuous, the gallbladder is intermittent. The exam gives the liver the word \"discontinuously\"." },
    { id: "fat", title: "One drop of fat", bets: [
      { id: "fat-1", ask: "Fat falls into water. What do the drops do when they are left alone?", options: ["They melt into big drops", "They dissolve", "They go to the wall"], why: "Fat hates water. Big drops offer very little surface to the enzymes.", before: { view: "fat", drive: { salts: true, lipase: false } }, after: { view: "fat", drive: { salts: false, lipase: false }, focus: ["fat-drop"] } },
      { id: "fat-2", ask: "Bile arrives. What do the bile salts do?", options: ["They cover small drops and keep them apart", "They cut the fat", "They carry lipase from the pancreas"], why: "One face in the fat, one face in the water. This is emulsification. Bile salts are not enzymes: they cut nothing.", before: { view: "fat", drive: { salts: false, lipase: false } }, after: { view: "fat", drive: { salts: true, lipase: false }, focus: ["bile-salt"] } },
      { id: "fat-3", ask: "Lipase arrives alone, without colipase. What happens?", options: ["It cannot hold on to the drop", "It digests faster", "It cuts the bile salts"], why: "The coat of bile salts keeps it away. Colipase is its hook.", before: { view: "fat", drive: { salts: true, lipase: false } }, after: { view: "fat", drive: { salts: true, lipase: true, colipase: false }, focus: ["lipase", "fat-drop"] } },
      { id: "fat-4", ask: "Now colipase is there. What does lipase make from triglycerides?", options: ["Fatty acids and monoglycerides", "Glucose", "Amino acids"], why: "The drops shrink. Cholesterol esterase and the phospholipases do the same work on their own lipids.", before: { view: "fat", drive: { salts: true, lipase: true, colipase: false } }, after: { view: "fat", focus: ["lipase", "colipase", "fat-drop"] } },
      { id: "fat-5", ask: "How do these products cross the water to the wall?", options: ["Inside micelles", "In drops of 1 µm", "Alone"], why: "Micelles are 4 to 7 nm. Water outside, fat inside, with the fat-soluble vitamins and cholesterol in the centre.", after: { view: "fat", focus: ["micelle", "enterocyte"] } },
    ], keep: ["Emulsify: bile salts and phospholipids.", "Anchor: colipase.", "Cut: lipase, into fatty acids and monoglycerides.", "Carry: micelles, 4 to 7 nm.", "Absorb: enterocyte."], exam: "Bile salts help lipase. They do not hydrolyse triglycerides themselves, and they are not proteins.", note: "Sizes are not to scale: a micelle is more than 100 times smaller than a droplet." },
    { id: "cycle", title: "The salts come back", bets: [
      { id: "cycle-1", ask: "The fat is absorbed. What happens to the bile salts?", options: ["Most of them go back to the liver", "They leave with the stools", "They are digested"], why: "This is the enterohepatic circulation. Follow the grains: the same salts work again and again.", before: { view: "ducts", drive: { stage: "cycle" } }, after: { view: "ducts", drive: { stage: "cycle" }, focus: ["small-intestine", "liver", "portal-vein"] } },
      { id: "cycle-2", ask: "Where are they taken back?", options: ["At the end of the ileum", "In the jejunum", "In the colon"], why: "In the terminal ileum, and actively. The jejunum is the favourite trap.", after: { view: "ducts", drive: { stage: "cycle" }, focus: ["terminal-ileum", "small-intestine"] } },
      { id: "cycle-3", ask: "Which road brings them home?", options: ["The portal vein", "The lymph", "The hepatic artery"], why: "Ileum, portal circulation, liver, bile. About 5 % is lost at each turn.", after: { view: "ducts", drive: { stage: "cycle" }, focus: ["portal-vein", "liver"] } },
      { id: "cycle-4", ask: "A surgeon removes the end of the ileum. What happens to the salts?", options: ["They are lost, and fat is badly digested", "The colon saves them", "Nothing changes"], why: "The liver can make new salts from cholesterol, but not enough for such a loss.", after: { view: "ducts", drive: { stage: "cycle", noIleum: true }, focus: ["terminal-ileum", "small-intestine"] } },
    ], keep: ["Taken back in the terminal ileum, actively.", "Home by the portal vein.", "About 5 % lost in the stools.", "The liver replaces them from cholesterol."], exam: "Not the jejunum, not the general circulation, and not all lost.", note: "The effect of the operation is a conclusion from the cycle, it is not written in the course." },
    { id: "gate", title: "The gallbladder at table", bets: [
      { id: "gate-1", ask: "Butter reaches the duodenum. Which hormone is released?", options: ["CCK", "Secretin", "Insulin"], why: "The I cells feel fats and peptides and release CCK. Watch the gate open.", before: { view: "ducts" }, after: { view: "ducts", drive: eat("fat"), focus: ["gallbladder", "sphincter", "duodenum"] } },
      { id: "gate-2", ask: "What does CCK do at the two ends of the road?", options: ["Squeezes the gallbladder, relaxes the sphincter", "Squeezes both", "Relaxes both"], why: "One hormone, two opposite effects. This is why bile can flow.", after: { view: "ducts", drive: eat("fat"), focus: ["gallbladder", "sphincter"] } },
      { id: "gate-3", ask: "You only smell the food. Can the gallbladder already move?", options: ["Yes, by the vagus nerve", "No, it needs fat", "Yes, by secretin"], why: "The vagus nerve contracts the gallbladder and relaxes the sphincter. Gastrin helps too.", before: { view: "ducts" }, after: { view: "ducts", drive: { signals: ["vagus"] }, focus: ["gallbladder", "sphincter"] } },
      { id: "gate-4", ask: "VIP arrives during the meal. The gallbladder…", options: ["stops emptying", "empties faster", "makes more bile"], why: "VIP and the pancreatic polypeptide inhibit the emptying.", before: { view: "ducts", drive: eat("fat") }, after: { view: "ducts", drive: { foods: ["fat"], signals: ["vip"] }, focus: ["gallbladder", "sphincter"] } },
      { id: "gate-5", ask: "And who makes the liver secrete the most bile?", options: ["Bile salts", "CCK", "Gastrin"], why: "Two different jobs. Making bile: bile salts first, then secretin and the vagus nerve. Emptying the bag: CCK.", after: { view: "ducts", drive: { signals: ["salts"] }, focus: ["liver", "common-hepatic-duct"] } },
    ], keep: ["Emptying: CCK, vagus nerve, gastrin.", "Stopped by VIP and pancreatic polypeptide.", "Secretion by the liver: bile salts (the strongest), secretin (water and bicarbonate), vagus nerve."], exam: "Secretion and emptying are two different questions. Bile salts are the strongest choleretics." },
    { id: "juices", title: "Two juices in one gland", bets: [
      { id: "juices-1", ask: "Acid chyme enters the duodenum. Which cell feels it?", options: ["The S cell", "The I cell", "The acinar cell"], why: "The S cell releases secretin, best around pH 4.5. More acid, more secretin.", before: { view: "gland" }, after: { view: "gland", drive: eat("acid"), focus: ["s-cell", "ductal-cell"] } },
      { id: "juices-2", ask: "What does the pancreas send against the acid?", options: ["A large juice rich in bicarbonate", "A small juice rich in enzymes", "Bile"], why: "Secretin works on the ductal cells. Look at the pH: it climbs back between 6.5 and 8, where the enzymes work.", after: { view: "gland", drive: eat("acid"), focus: ["ductal-cell"] } },
      { id: "juices-3", ask: "Now fats and peptides arrive. What changes?", options: ["Enzymes, in a small volume", "Bicarbonate, in a large volume", "Nothing"], why: "The I cells release CCK. It works on the acinar cells, directly and through the vagus nerve.", before: { view: "gland" }, after: { view: "gland", drive: eat("fat", "peptides"), focus: ["i-cell", "acinar-cell"] } },
      { id: "juices-4", ask: "A real meal brings acid and fats together. What do you see?", options: ["Both juices at once", "Only enzymes", "Only bicarbonate"], why: "Secretin and CCK work together. The water of the ducts washes the enzymes down to the intestine.", after: { view: "gland", drive: eat("acid", "fat", "peptides") } },
      { id: "juices-5", ask: "Which one stops the gland?", options: ["Somatostatin", "Gastrin", "The vagus nerve"], why: "Somatostatin and glucagon inhibit it. The sympathetic nerves too, by narrowing its vessels.", before: { view: "gland", drive: eat("acid", "fat") }, after: { view: "gland", drive: { foods: ["acid", "fat"], signals: ["somatostatin"] } } },
    ], keep: ["Acid, S cell, secretin, ductal cell: water and HCO₃⁻, large volume.", "Fats and peptides, I cell, CCK, acinar cell: enzymes, small volume.", "Gastrin: like CCK, weaker. Vagus nerve: helps both.", "Stopped by somatostatin, glucagon and the sympathetic nerves."], exam: "\"Secretin gives a juice rich in enzymes\" is the false sentence of every year." },
    { id: "asleep", title: "Enzymes asleep", bets: [
      { id: "asleep-1", ask: "Trypsin digests protein. Why does it not digest the pancreas?", options: ["It leaves asleep, as trypsinogen", "The pancreas has no protein", "Bile protects the gland"], why: "The enzymes that could hurt the gland leave as proenzymes. The dotted boxes are asleep.", before: { view: "cascade", drive: { enterokinase: false } }, after: { view: "cascade", drive: { enterokinase: false }, focus: ["trypsin"] } },
      { id: "asleep-2", ask: "Who wakes the first one?", options: ["Enterokinase, in the duodenum", "Secretin", "The acid of the stomach"], why: "Enterokinase turns trypsinogen into trypsin.", before: { view: "cascade", drive: { enterokinase: false } }, after: { view: "cascade", focus: ["enterokinase", "trypsin"] } },
      { id: "asleep-3", ask: "One trypsin is awake. What does it do next?", options: ["It wakes more trypsinogen, and the other proenzymes", "It goes back to the pancreas", "It wakes amylase"], why: "First itself: this is autocatalysis. Then chymotrypsinogen, procarboxypeptidase, procolipase and prophospholipase A2.", after: { view: "cascade" } },
      { id: "asleep-4", ask: "Which group never slept?", options: ["Amylase and lipase", "Trypsin and chymotrypsin", "Colipase and phospholipase A2"], why: "Amylase, lipase and the carboxylic ester hydrolase leave active. The cells hold no starch for amylase to attack.", after: { view: "cascade", focus: ["amylase", "lipase", "ester-hydrolase"] } },
      { id: "asleep-5", ask: "Trypsin wakes too early, inside the gland. What saves the pancreas?", options: ["The trypsin inhibitor", "Enterokinase", "Colipase"], why: "The gland makes its own brake. Without it, trypsin would wake everything there and the gland would digest itself.", before: { view: "cascade", drive: { early: true, inhibitor: false } }, after: { view: "cascade", drive: { early: true, inhibitor: true }, focus: ["trypsin-inhibitor", "trypsin"] } },
      { id: "asleep-6", ask: "Trypsin cuts inside the protein. Which one cuts the end?", options: ["Carboxypeptidase", "Chymotrypsin", "Elastase"], why: "Endopeptidases: trypsin, chymotrypsin, elastase. Exopeptidases: carboxypeptidases A and B. The intestine finishes with its own peptidases.", after: { view: "cascade", focus: ["carboxypeptidase", "trypsin", "chymotrypsin"] } },
    ], keep: ["Enterokinase wakes trypsinogen. Trypsin wakes the rest, and itself.", "Active from the start: amylase, lipase, carboxylic ester hydrolase.", "Inside the chain: trypsin, chymotrypsin, elastase. At the end: carboxypeptidases.", "Trypsin inhibitor: protects the gland."], exam: "Trypsinogen activates nothing. Trypsin does." },
    { id: "phases", title: "Three phases of a meal", bets: [
      { id: "phases-1", ask: "You see and smell the food. How much of the maximal pancreatic secretion is already there?", options: ["About 30 %", "0 %", "About 90 %"], why: "The cephalic phase, under the vagus nerve.", before: { view: "gland" }, after: { view: "gland", drive: { signals: ["vagus"] } } },
      { id: "phases-2", ask: "Food stretches the stomach. What helps the vagus nerve now?", options: ["Gastrin", "Secretin", "Somatostatin"], why: "The gastric phase: stretching, vagal reflexes and gastrin.", after: { view: "gland", drive: { signals: ["vagus", "gastrin"] } } },
      { id: "phases-3", ask: "The chyme enters the duodenum. This phase is…", options: ["the most important", "the smallest", "purely nervous"], why: "Acid brings secretin, amino acids and fatty acids bring CCK. The speed of gastric emptying sets how strong and how long it is.", after: { view: "gland", drive: { foods: ["acid", "fat", "peptides"], signals: ["vagus"] } } },
    ], keep: ["Cephalic: sight, smell, taste. Vagus nerve. 30 % of the maximum.", "Gastric: stretching, vagal reflexes, gastrin.", "Intestinal: secretin and CCK. The most important."], exam: "The hormones need chyme on the duodenal wall. Without this contact there is no intestinal phase." },
  ],
  goals: [
    { id: "empty", title: "Empty the gallbladder", hint: "Send something that wakes CCK", done: "The bag squeezed and the gate opened.", view: "ducts" },
    { id: "shut", title: "A meal with a closed gate", hint: "Fats arrive, but the sphincter stays closed", done: "VIP stopped the emptying.", view: "ducts" },
    { id: "lost", title: "Break the cycle", hint: "Make the body lose its bile salts", done: "Without the end of the ileum, the salts are lost.", view: "ducts" },
    { id: "buffer", title: "Fight the acid", hint: "Send acid, and wait for the pH to come back above 6.5", done: "Secretin and bicarbonate did it.", view: "gland" },
    { id: "drop", title: "Digest a whole drop", hint: "Find the three helpers that finish the job", done: "Bile salts, lipase and colipase together.", view: "fat" },
    { id: "wake", title: "Wake every enzyme", hint: "One enzyme of the intestine is enough", done: "Enterokinase, then trypsin, then all the others.", view: "cascade" },
    { id: "fire", title: "Save the gland", hint: "Trypsin wakes too early. Hold it for two seconds", done: "The trypsin inhibitor kept it quiet.", view: "cascade" },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "The organs, the ducts and the first numbers.", Detailed: "Cells, bile salts, micelles and the first enzymes.", Advanced: "Who stimulates, who inhibits, and the traps of every year." },
  relations: [],
  pathways: [
    { id: "bile", title: "The road of bile", note: "From the liver to the duodenum, during a meal.", steps: [["Liver", "liver"], ["Common hepatic duct", "common-hepatic-duct"], ["Cystic duct", "cystic-duct"], ["Gallbladder", "gallbladder"], ["Bile duct", "bile-duct"], ["Sphincter of Oddi", "sphincter"], ["Duodenum", "duodenum"]].map(([label, structureId]) => ({ label, structureId })) },
    { id: "salts", title: "The cycle of the bile salts", note: "One turn.", steps: [["Liver", "liver"], ["Bile duct", "bile-duct"], ["Small intestine", "small-intestine"], ["End of the ileum", "terminal-ileum"], ["Portal vein", "portal-vein"], ["Liver again", "liver"]].map(([label, structureId]) => ({ label, structureId })) },
  ],
  teach: { prompt: "Tell what happens in the first minutes after a fatty and acid chyme enters the duodenum.", points: ["Acid: S cells, secretin, ductal cells, bicarbonate. The pH rises to 6.5 to 8.", "Fats and peptides: I cells, CCK, acinar cells, enzymes.", "CCK also squeezes the gallbladder and relaxes the sphincter of Oddi.", "Bile salts emulsify, colipase anchors lipase, micelles carry.", "The bile salts go back to the liver from the ileum."] },
  reviewKey: "bilio-pancreatic",
};

/** Up or down: every arrow of the course about bile and pancreatic juice. */
export const ARROWS: { id: string; ask: string; way: string; other: string; why: string; hint: string; level: 1 | 2; before: Show; after: Show }[] = [
  { id: "p.acid", ask: "Acid arrives in the duodenum. Bicarbonate from the pancreas…", way: "rises", other: "falls", why: "Acid releases secretin, and secretin drives the ductal cells.", hint: "Acid needs an answer.", level: 1, before: { view: "gland" }, after: { view: "gland", drive: eat("acid") } },
  { id: "p.fat", ask: "Fats arrive in the duodenum. Enzymes from the pancreas…", way: "rise", other: "fall", why: "Fats release CCK, and CCK drives the acinar cells.", hint: "Fats must be cut.", level: 1, before: { view: "gland" }, after: { view: "gland", drive: eat("fat") } },
  { id: "p.gall", ask: "CCK is released. The gallbladder…", way: "contracts", other: "relaxes", why: "CCK empties it.", hint: "Bile is needed now.", level: 1, before: { view: "ducts" }, after: { view: "ducts", drive: { signals: ["cck"] } } },
  { id: "p.oddi", ask: "CCK is released. The sphincter of Oddi…", way: "relaxes", other: "contracts", why: "The gate opens while the gallbladder squeezes.", hint: "Bile must get through.", level: 1, before: { view: "ducts" }, after: { view: "ducts", drive: { signals: ["cck"] } } },
  { id: "p.salts", ask: "Bile salts come back to the liver. The secretion of bile…", way: "rises", other: "falls", why: "They are the strongest choleretics.", hint: "They push the liver to work.", level: 1, before: { view: "ducts" }, after: { view: "ducts", drive: { signals: ["salts"] } } },
  { id: "p.vagus", ask: "The vagus nerve fires. The secretion of the pancreas…", way: "rises", other: "falls", why: "The parasympathetic system helps secretin and CCK.", hint: "Rest and digest.", level: 1, before: { view: "gland" }, after: { view: "gland", drive: { signals: ["vagus"] } } },
  { id: "p.som", ask: "Somatostatin arrives. The secretion of the pancreas…", way: "falls", other: "rises", why: "Somatostatin and glucagon inhibit it.", hint: "Static.", level: 2, before: { view: "gland", drive: eat("acid", "fat") }, after: { view: "gland", drive: { foods: ["acid", "fat"], signals: ["somatostatin"] } } },
  { id: "p.sym", ask: "The sympathetic nerves fire. The secretion of the pancreas…", way: "falls", other: "rises", why: "The vessels narrow and less blood reaches the gland.", hint: "Less blood.", level: 2, before: { view: "gland", drive: eat("acid", "fat") }, after: { view: "gland", drive: { foods: ["acid", "fat"], signals: ["sympathetic"] } } },
  { id: "p.vip", ask: "VIP arrives during a meal. The emptying of the gallbladder…", way: "falls", other: "rises", why: "VIP and the pancreatic polypeptide inhibit it.", hint: "It relaxes muscle.", level: 2, before: { view: "ducts", drive: eat("fat") }, after: { view: "ducts", drive: { foods: ["fat"], signals: ["vip"] } } },
  { id: "p.gastrin", ask: "Gastrin arrives. The emptying of the gallbladder…", way: "rises", other: "falls", why: "Gastrin works like CCK, but weaker.", hint: "A cousin of CCK.", level: 2, before: { view: "ducts" }, after: { view: "ducts", drive: { signals: ["gastrin"] } } },
  { id: "p.ileum", ask: "The end of the ileum is removed. The amount of bile salts in the body…", way: "falls", other: "rises", why: "They are no longer taken back.", hint: "Where do they come back?", level: 2, before: { view: "ducts", drive: { stage: "cycle" } }, after: { view: "ducts", drive: { stage: "cycle", noIleum: true } } },
  { id: "p.coli", ask: "Colipase is missing. The digestion of fat…", way: "slows down", other: "speeds up", why: "Lipase cannot hold on to the drop.", hint: "The hook is gone.", level: 2, before: { view: "fat" }, after: { view: "fat", drive: { colipase: false } } },
];
